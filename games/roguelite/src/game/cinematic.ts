import * as THREE from 'three';
import type { Game } from './game';
import { audio } from '../core/audio';
import { saveMeta } from '../core/save';
import { paintCard, type CardId } from './cards';
import { tr } from '../core/i18n';
import { voice } from '../core/voice';

// Moteur de mise en scène (v2.0) : séquences scriptées jouées dans le moteur, caméra libre,
// bandes noires, sous-titres des personnages non joueurs (les Répliques restent muettes).
// Chaque scène est passable (Échap, bouton B, « Passer ») ; les étapes marquées `keep` sont
// quand même exécutées en cas de saut (elles posent l'état du monde).

export type Vec3 = [number, number, number];

export interface CamPose {
  pos: Vec3;
  look: Vec3;
  fov?: number;
}

export type Step =
  /** Mouvement de caméra (depuis la pose courante si `from` est omis). */
  | { t: 'cam'; to: CamPose; from?: CamPose; dur: number; ease?: 'lin' | 'doux' }
  /** Réplique sous-titrée d'un personnage ; durée calculée sur la longueur si omise. */
  | { t: 'say'; who: string; text: string; dur?: number }
  | { t: 'wait'; dur: number }
  | { t: 'sfx'; id: Parameters<typeof audio.play>[0]; vol?: number }
  /** Fondu au noir (1) ou retour à l'image (0). */
  | { t: 'fade'; to: 0 | 1; dur: number }
  | { t: 'bars'; on: boolean }
  /** Action libre sur le jeu ; `keep` : exécutée même si la scène est passée. */
  | { t: 'call'; fn: (g: Game) => void; keep?: boolean }
  /** Carton illustré plein écran (fins de la v3.0), avec légende ; `text` : titre peint au centre. */
  | { t: 'card'; id: CardId; caption?: string; text?: string; dur: number }
  /** Étapes jouées ensemble (la plus longue fixe la durée). */
  | { t: 'par'; steps: Step[] };

export interface SceneDef {
  id: string;
  title: string;
  /** Les étapes sont construites au lancement (positions relatives au niveau courant). */
  steps: (g: Game) => Step[];
  /** Rejouable depuis les archives du Berceau. */
  replayable?: boolean;
}

/** Couleur de nom par personnage. */
const SPEAKERS: Record<string, { name: string; color: string }> = {
  varn: { name: tr('Superviseure Varn'), color: '#9fb4d8' },
  pell: { name: 'Pell', color: '#ffc27a' },
  intendance: { name: tr('Intendance'), color: '#7dffc4' },
  voix: { name: '???', color: '#b44dff' },
  cortex: { name: tr('Cortex (voix de Sand)'), color: '#b8a0ff' },
  sand: { name: tr('Dr Aurèle Sand'), color: '#b8a0ff' },
  conseil: { name: tr('Conseil de la Charte'), color: '#7dffd0' },
};

interface Running {
  def: SceneDef;
  steps: Step[];
  index: number;
  t: number;
  /** États propres à l'étape en cours (pose de départ, durée…). */
  ctx: Record<string, unknown>;
  onDone?: () => void;
  prev: { state: Game['state']; fov: number; pos: THREE.Vector3; quat: THREE.Quaternion };
}

const ease = (x: number, k: 'lin' | 'doux' = 'doux') => (k === 'lin' ? x : x * x * (3 - 2 * x));

export class Cinematics {
  private run: Running | null = null;
  /** Locuteur courant (pour animer la bouche ou l'écran du personnage) ; null en fin de réplique. */
  onSpeak: ((who: string | null) => void) | null = null;
  private root: HTMLDivElement;
  private sub: HTMLDivElement;
  private fadeEl: HTMLDivElement;
  private cardEl: HTMLDivElement;
  private tmpA = new THREE.Vector3();
  private tmpB = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(private g: Game) {
    this.root = document.createElement('div');
    this.root.id = 'cine';
    this.root.innerHTML = `<div class="bar top"></div><div class="bar bottom"></div><div class="cine-sub"></div>
      <div class="cine-card"><canvas></canvas><p></p></div>
      <button class="cine-skip" type="button">${tr('Passer ›')}</button><div class="cine-fade"></div>`;
    document.body.appendChild(this.root);
    this.sub = this.root.querySelector('.cine-sub')!;
    this.fadeEl = this.root.querySelector('.cine-fade')!;
    this.cardEl = this.root.querySelector('.cine-card')!;
    this.root.querySelector('.cine-skip')!.addEventListener('click', e => {
      e.stopPropagation();
      this.skip();
    });
    // toucher / clic : réplique suivante
    this.root.addEventListener('pointerdown', () => this.next());
  }

  get playing() {
    return !!this.run;
  }

  /** Lance une scène ; l'état du jeu est restauré à la fin. */
  play(def: SceneDef, onDone?: () => void) {
    if (this.run) this.finish(true);
    const g = this.g;
    const cam = g.camera;
    this.run = {
      def,
      steps: def.steps(g),
      index: -1,
      t: 0,
      ctx: {},
      onDone,
      prev: { state: g.state, fov: cam.fov, pos: cam.position.clone(), quat: cam.quaternion.clone() },
    };
    g.state = 'cinematic';
    g.input.mouseDown = false;
    g.input.releaseLock();
    document.body.classList.add('cine-on');
    this.root.classList.add('on');
    // toute la scène est préparée dès son lancement, pendant les plans d'ouverture
    this.prefetchAfter(64);
    if (g.viewModel) g.viewModel.root.visible = false;
    this.advance();
  }

  /**
   * Prépare la voix des `n` prochaines répliques de la scène en cours (dans le worker des voix : le jeu ne
   * gèle pas). Les deux suivantes passent en priorité, les autres derrière.
   */
  private prefetchAfter(n: number) {
    const r = this.run;
    if (!r) return;
    let left = n;
    let k0 = 0;
    const visit = (st: Step) => {
      if (left <= 0) return;
      if (st.t === 'say') {
        voice.prefetch(st.who, st.text, 'scene', k0++ < 2);
        left--;
      } else if (st.t === 'par') st.steps.forEach(visit);
    };
    for (let k = r.index + 1; k < r.steps.length && left > 0; k++) visit(r.steps[k]);
  }

  /** Passe la scène : saute à la fin en exécutant les étapes `keep`. */
  skip() {
    const r = this.run;
    if (!r) return;
    for (let k = Math.max(0, r.index); k < r.steps.length; k++) this.runKept(r.steps[k], k === r.index);
    voice.stop();
    this.finish(false);
  }

  /** Réplique suivante (ou fin d'une attente). */
  next() {
    const r = this.run;
    if (!r) return;
    const s = r.steps[r.index];
    if (s && (s.t === 'say' || s.t === 'wait' || s.t === 'card')) r.t = Number.POSITIVE_INFINITY;
    else if (s && s.t === 'par' && s.steps.some(x => x.t === 'say' || x.t === 'card')) r.t = Number.POSITIVE_INFINITY;
  }

  update(dt: number) {
    const r = this.run;
    if (!r) return;
    const g = this.g;
    const inp = g.input;
    if (inp.wasPressed('Escape', 'act:pause')) {
      this.skip();
      return;
    }
    if (inp.wasPressed('Space', 'Enter', 'act:jump', 'act:interact')) this.next();
    r.t += dt;
    const s = r.steps[r.index];
    if (s && this.tick(s, r.t, r.ctx)) this.advance();
  }

  // --- étapes
  private advance() {
    const r = this.run!;
    r.index++;
    r.t = 0;
    r.ctx = {};
    if (r.index >= r.steps.length) {
      this.finish(false);
      return;
    }
    this.start(r.steps[r.index], r.ctx);
    // les étapes instantanées s'enchaînent dans la même image
    if (this.tick(r.steps[r.index], 0, r.ctx)) this.advance();
  }

  private start(s: Step, ctx: Record<string, unknown>) {
    const g = this.g;
    switch (s.t) {
      case 'cam': {
        const cam = g.camera;
        const from = s.from;
        ctx.p0 = from ? new THREE.Vector3(...from.pos) : cam.position.clone();
        ctx.l0 = from ? new THREE.Vector3(...from.look) : cam.position.clone().add(new THREE.Vector3(0, 0, -5).applyQuaternion(cam.quaternion));
        ctx.f0 = from?.fov ?? cam.fov;
        break;
      }
      case 'say': {
        const sp = SPEAKERS[s.who] ?? { name: s.who, color: '#dde8ff' };
        this.sub.innerHTML = `<b style="color:${sp.color}">${sp.name}</b><span>${s.text}</span>`;
        this.sub.classList.add('on');
        ctx.dur = s.dur ?? Math.min(7, 1.6 + s.text.length * 0.045);
        this.onSpeak?.(s.who);
        audio.play('ui', 0.25);
        voice.say(s.who, s.text, 'scene');
        // les deux répliques suivantes sont calculées pendant que celle-ci est dite
        this.prefetchAfter(2);
        break;
      }
      case 'sfx':
        audio.play(s.id, s.vol ?? 1);
        break;
      case 'card': {
        paintCard(this.cardEl.querySelector('canvas')!, s.id, s.text);
        // typographie : pas de guillemet seul en bout de ligne
        (this.cardEl.querySelector('p') as HTMLElement).textContent = (s.caption ?? '').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
        this.cardEl.classList.remove('on');
        void this.cardEl.offsetWidth; // relance le lent zoom
        this.cardEl.style.setProperty('--dur', `${s.dur}s`);
        this.cardEl.classList.add('on');
        break;
      }
      case 'bars':
        this.root.classList.toggle('bars', s.on);
        break;
      case 'call':
        s.fn(g);
        break;
      case 'fade':
        ctx.o0 = Number(this.fadeEl.style.opacity || 0);
        break;
      case 'par':
        ctx.sub = s.steps.map(x => {
          const c: Record<string, unknown> = {};
          this.start(x, c);
          return { s: x, c, done: false };
        });
        break;
      default:
        break;
    }
  }

  /** Avance une étape ; renvoie true quand elle est terminée. */
  private tick(s: Step, t: number, ctx: Record<string, unknown>): boolean {
    const g = this.g;
    switch (s.t) {
      case 'cam': {
        const k = ease(Math.min(1, t / Math.max(0.001, s.dur)), s.ease);
        const cam = g.camera;
        cam.position.lerpVectors(ctx.p0 as THREE.Vector3, this.tmpA.set(...s.to.pos), k);
        this.look.lerpVectors(ctx.l0 as THREE.Vector3, this.tmpB.set(...s.to.look), k);
        cam.lookAt(this.look);
        const f = (ctx.f0 as number) + ((s.to.fov ?? (ctx.f0 as number)) - (ctx.f0 as number)) * k;
        if (Math.abs(f - cam.fov) > 0.01) {
          cam.fov = f;
          cam.updateProjectionMatrix();
        }
        return t >= s.dur;
      }
      case 'say':
        // la voix a le dernier mot : on attend la fin de la réplique (sans dépasser 3× la durée prévue)
        if (t >= (ctx.dur as number) && !(voice.busy() && t < (ctx.dur as number) * 3)) {
          this.sub.classList.remove('on');
          this.onSpeak?.(null);
          return true;
        }
        return false;
      case 'wait':
        return t >= s.dur;
      case 'card':
        if (t >= s.dur) {
          this.cardEl.classList.remove('on');
          return true;
        }
        return false;
      case 'fade': {
        const k = Math.min(1, t / Math.max(0.001, s.dur));
        this.fadeEl.style.opacity = String((ctx.o0 as number) + (s.to - (ctx.o0 as number)) * k);
        return k >= 1;
      }
      case 'par': {
        const subs = ctx.sub as { s: Step; c: Record<string, unknown>; done: boolean }[];
        for (const x of subs) if (!x.done) x.done = this.tick(x.s, t, x.c);
        return subs.every(x => x.done);
      }
      default:
        return true;
    }
  }

  private runKept(s: Step, started: boolean) {
    if (s.t === 'call' && s.keep && !started) s.fn(this.g);
    if (s.t === 'par') for (const x of s.steps) this.runKept(x, started);
  }

  private finish(interrupted: boolean) {
    const r = this.run;
    if (!r) return;
    this.run = null;
    const g = this.g;
    const cam = g.camera;
    cam.position.copy(r.prev.pos);
    cam.quaternion.copy(r.prev.quat);
    cam.fov = r.prev.fov;
    cam.updateProjectionMatrix();
    g.state = r.prev.state === 'cinematic' ? 'playing' : r.prev.state;
    this.onSpeak?.(null);
    if (g.viewModel) g.viewModel.root.visible = true;
    this.sub.classList.remove('on');
    this.cardEl.classList.remove('on');
    this.root.classList.remove('on', 'bars');
    this.fadeEl.style.opacity = '0';
    document.body.classList.remove('cine-on');
    if (!interrupted) {
      const st = g.meta.story;
      if (!st.scenes.includes(r.def.id)) {
        st.scenes.push(r.def.id);
        saveMeta(g.meta);
      }
    }
    r.onDone?.();
  }
}
