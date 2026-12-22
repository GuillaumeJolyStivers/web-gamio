import * as THREE from 'three';
import { audio } from '../core/audio';
import { feature } from '../core/features';
import { saveMeta } from '../core/save';
import { hasResearch } from '../data/labo';
import { CELL } from '../world/levelgen';
import type { CamPose, SceneDef, Step, Vec3 } from './cinematic';
import type { Enemy } from './enemies';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import type { Game } from './game';
import { antennaReady } from './antenne';
import { localizeDeep, tr } from '../core/i18n';

// Finale de la v3.0 (bible, « La fin » et « Textes v3.0 ») : au fond du Puits, étage 25, le Dr Aurèle
// Sand. Trois phases (les câbles ; le contre-piratage ; la part de l'Auditeur que Sand retenait tire sur ses liens), puis Sand immobilisé
// attend : Varn ordonne de le prélever, Pell supplie de le détruire. La Réplique reste muette et choisit
// par un geste, devant le corps. Chaque fin se joue en deux temps : au fond du puits, puis au Berceau
// (scènes « fin:consigne » et « fin:bien », rejouables depuis les archives).
//
// En coopération (étape 6) : le choix revient à l'hôte, ou, si l'hôte l'a réglé ainsi dans le salon, au
// vote de toute l'équipe (majorité ; en cas d'égalité, le vote de l'hôte l'emporte).
//
// v3.1, étape 6 : une troisième option, « La Charte » (fin secrète), existe quand l'antenne du Berceau est
// montée et la fréquence trouvée (voir antenne.ts) : appeler le Conseil de la Charte et sauver Pell.
//
// Les dernières recherches du laboratoire sont « la clé de la descente » : Accord (pas de piratage),
// Confinement total (moins de câbles de l'Auditeur), Lecture complète (Sand prend +25 % de dégâts).

export type Ending = 'consigne' | 'bien' | 'secrete';
export const endingFlag = (e: Ending) => `fin:${e}`;
/** Fin reçue d'un autre joueur (réseau) : toute valeur inconnue vaut « la consigne ». */
export const parseEnding = (e: unknown): Ending => (e === 'bien' || e === 'secrete' ? e : 'consigne');
const ENDING_VERB: Record<Ending, string> = { consigne: tr('prélever'), bien: tr('détruire'), secrete: tr('appeler le Conseil') };

const say = (who: string, text: string): Step => ({ t: 'say', who, text });
/** Les répliques sont écrites en français dans les étapes : traduites au moment de jouer la scène. */
const loc = (steps: Step[]): Step[] => {
  localizeDeep(steps);
  return steps;
};
const cam = (pos: Vec3, look: Vec3, fov = 52): CamPose => ({ pos, look, fov });

export class Finale {
  active = false;
  private sand: Enemy | null = null;
  private introDone = false;
  private anchors: Enemy[] = [];
  private body: { group: THREE.Group; model: EnemyModel; x: number; z: number; lift: number } | null = null;
  /** Le choix : en attente (après la scène), puis fait. */
  private choice: 'none' | 'pending' | 'done' = 'none';
  private hackT = 0;
  private hackSeen = false;
  private noteT = 0;
  /** Fin en cours (scènes) : pas de bandeau « liaison perdue » si l'hôte part avant nous. */
  ending = false;
  /** Coopération, vote : votes reçus (hôte), mon vote, dernier décompte affiché. */
  private votes = new Map<number, Ending>();
  private myVote: Ending | null = null;

  constructor(private g: Game) {}

  clear() {
    if (this.body) {
      this.g.scene.remove(this.body.group);
      disposeEnemyModel(this.body.model);
    }
    this.body = null;
    this.sand = null;
    this.anchors = [];
    this.choice = 'none';
    this.introDone = false;
    this.active = false;
    this.armed = false;
    this.ending = false;
    this.sceneT = -1;
    this.votes.clear();
    this.myVote = null;
    this.hackT = 0;
    document.getElementById('hud')?.classList.remove('hacked');
  }

  /** Étage chargé : la finale se joue au Puits, à l'étage 25, avec le drapeau v3 (seul ou en équipe). */
  setup() {
    const g = this.g;
    const run = g.run;
    this.clear();
    if (!feature('v3') || !run || run.hub || run.zone !== 'puits' || run.floor !== 25) return;
    // en équipe, l'invité reçoit les ennemis de l'hôte après le chargement : Sand est cherché en continu
    this.armed = true;
    this.findSand();
  }

  private armed = false;

  private findSand() {
    const g = this.g;
    const sand = g.boss?.bossDef?.id === 'sand' ? g.boss : g.enemies.find(e => e.bossDef?.id === 'sand') ?? null;
    if (!sand) return;
    this.armed = false;
    this.active = true;
    this.sand = sand;
    // le paquetage : la charge de Pell (indice), quelques secondes après l'arrivée
    this.noteT = 4;
  }

  /** Invite d'interaction devant le corps (les deux gestes). */
  near(): { label: string; use(): void } | null {
    if (this.choice !== 'pending' || !this.body || this.g.state !== 'playing') return null;
    const p = this.g.p.pos;
    const b = this.body;
    const coop = this.g.coop;
    for (const s of this.spots()) {
      if (Math.hypot(p.x - s.x, p.z - s.z) > 2.6) continue;
      // équipe, choix de l'hôte : les invités regardent
      if (coop.active && !coop.vote && coop.isGuest) return { label: tr('Le choix revient à l\'hôte de la partie'), use: () => this.g.hud.notify(tr('L\'hôte décide'), '#b8a0ff', 2) };
      if (coop.active && coop.vote) {
        const mine = this.myVote === s.kind ? ' ✓' : '';
        return { label: (s.kind === 'secrete' ? tr('Voter : appeler le Conseil de la Charte') : tr('Voter : {action} le corps', { action: ENDING_VERB[s.kind] })) + mine, use: () => this.choose(s.kind) };
      }
      return s.kind === 'consigne'
        ? { label: tr('Prélever le corps de Sand (ordre de Varn)'), use: () => this.choose('consigne') }
        : s.kind === 'bien'
          ? { label: tr('Poser la charge de Pell et détruire le corps'), use: () => this.choose('bien') }
          : { label: tr('Brancher l\'antenne pirate et appeler le Conseil de la Charte'), use: () => this.choose('secrete') };
    }
    void b;
    return null;
  }

  /** Sortie verrouillée tant que la finale n'est pas jouée. */
  exitLock(): string | null {
    if (!this.active) return null;
    if (this.choice !== 'done' && !this.sand?.dead) return tr('Le fond du puits ne se quitte pas avant la fin');
    if (this.choice !== 'done') return tr('Sand attend. Choisissez, devant le corps');
    return null;
  }

  update(dt: number) {
    if (this.armed) this.findSand();
    if (!this.active) return;
    const g = this.g;
    if (this.noteT > 0 && (this.noteT -= dt) <= 0)
      g.hud.transmit(tr('Paquetage'), tr('Une charge de démolition que vous n\'avez pas équipée. Un écriteau : « au cas où — P. »'), '#7df9ff', 8);
    const s = this.sand;
    // avant le combat : Sand parle quand la Réplique arrive au bord de l'îlot
    if (s && !s.dead && !this.introDone && g.state === 'playing' && Math.hypot(g.p.pos.x - s.pos.x, g.p.pos.z - s.pos.z) < 34) {
      this.introDone = true;
      this.playIntro();
    }
    // Sand protégé par les câbles de l'Auditeur (phase 3) ; Lecture complète : on sait où frapper
    if (s && !s.dead) {
      const tied = this.anchors.some(a => !a.dead);
      s.dmgTaken = (tied ? 0.25 : 1) * (hasResearch(g.meta, 'lecture') ? 1.25 : 1);
    }
    if (this.sceneT > 0 && (this.sceneT -= dt) <= 0) this.sceneT = 0;
    if (this.sceneT === 0 && this.choice === 'none' && g.state === 'playing') {
      this.sceneT = -1;
      this.startChoiceScene();
    }
    if (this.hackT > 0 && (this.hackT -= dt) <= 0) document.getElementById('hud')?.classList.remove('hacked');
    // vote en équipe : un joueur parti ne bloque pas la décision
    const c = g.coop;
    if (this.choice === 'pending' && c.active && c.vote && c.isHost && this.votes.size && this.votes.size >= c.players.size + 1) this.tally();
    // corps immobilisé : il respire ; prélevé, il remonte dans le puits
    const b = this.body;
    if (b) {
      const t = g.time;
      if (b.lift > 0) {
        b.lift += dt;
        b.group.position.y = Math.pow(b.lift, 2) * 2.2;
        b.group.rotation.y += dt * 0.2;
      } else b.group.scale.y = 0.92 + Math.sin(t * 1.1) * 0.015;
      const mk = b.group.getObjectByName('marks');
      if (mk) mk.visible = this.choice === 'pending';
    }
  }

  /** Changement de phase de Sand (appelé par la partie). */
  onPhase(e: Enemy | null, phase: number) {
    // e = null : annonce de l'hôte reçue par un invité (pas de câbles créés de son côté)
    if (!this.active || (e && e !== this.sand)) return;
    const g = this.g;
    if (phase === 1) {
      // le contre-piratage : les ondes du signal s'accélèrent
      g.signal.speed = 1.6;
    } else if (phase === 2) {
      // la part de l'Auditeur que Sand retenait tire sur ses liens : ses câbles remontent du vide autour de l'arène
      g.signal.speed = 1.9;
      if (!g.coop.isGuest) this.spawnAnchors();
      setTimeout(() => g.hud.transmit(tr('Pell'), tr('Les câbles ! Coupe ce qui le relie à la bête, sinon tu ne l\'entameras pas !'), '#ffc27a', 7), 2500);
    }
  }

  /** Contre-piratage : interface brouillée, drones retournés contre la Réplique. L'Accord l'en empêche. */
  hack(e: Enemy | null, dur: number) {
    const g = this.g;
    if (!this.active || (e && e !== this.sand)) return;
    // en équipe : chacun subit le piratage sur son propre équipement (et son propre Accord le protège)
    if (e && g.coop.active && g.coop.isHost) g.coop.sendAll({ t: 'hack', d: dur });
    if (hasResearch(g.meta, 'accord')) {
      g.hud.notify(tr('<b>Accord</b> : le piratage glisse sur votre équipement'), '#b8a0ff', 2.5);
      return;
    }
    if (!this.hackSeen) {
      this.hackSeen = true;
      g.hud.transmit(tr('Intendance'), tr('Intrusion détectée dans l\'équipement de l\'opérateur.'), '#7dffc4', 5);
    }
    this.hackT = dur;
    document.getElementById('hud')?.classList.add('hacked');
    audio.play('shieldBreak', 0.5);
    // « tes » drones : deux drones lus surgissent à côté de la Réplique (créés par l'hôte)
    if (g.coop.isGuest) return;
    const p = g.p.pos;
    for (let k = 0; k < 2; k++) {
      const a = g.p.yaw + (k ? 1 : -1) * 1.2;
      g.spawnEnemy('flyer', p.x - Math.sin(a) * 4, p.z - Math.cos(a) * 4, false);
    }
  }

  /** Sand tombe à zéro : il ne meurt pas. Le corps immobilisé attend le choix. */
  onSandDown(e: Enemy) {
    if (!this.active || e !== this.sand) return;
    const g = this.g;
    for (const a of this.anchors) if (!a.dead) a.takeHit(a.hp + 1);
    this.body = this.buildBody(e.pos.x, e.pos.z);
    g.hud.setObjective(tr('Sand est immobilisé'));
    this.sceneT = 2.4;
  }

  /** Délai avant la scène du choix (elle attend la fin d'une autre scène ou d'un menu). */
  private sceneT = -1;

  private startChoiceScene() {
    const g = this.g;
    {
      g.cine.play(this.choiceScene(), () => {
        if (this.choice === 'done') return;
        this.choice = 'pending';
        const c = g.coop;
        const third = antennaReady(g.meta);
        g.hud.setObjective(!c.active ? (third ? tr('Choisir : prélever le corps, le détruire, ou appeler le Conseil de la Charte') : tr('Choisir : prélever le corps, le détruire'))
          : c.vote ? (third ? tr('Voter : prélever le corps, le détruire, ou appeler le Conseil de la Charte (majorité ; égalité : l\'hôte)') : tr('Voter : prélever le corps, le détruire (majorité ; égalité : l\'hôte)'))
            : c.isHost ? tr('Vous êtes l\'hôte : à vous de choisir') : tr('L\'hôte de la partie choisit'));
      });
    }
  }

  // ---------------------------------------------------------------- scènes du fond du puits

  private playIntro() {
    const g = this.g;
    const s = this.sand!;
    const c = { x: s.pos.x, z: s.pos.z };
    const p = g.p.pos;
    const a = Math.atan2(p.z - c.z, p.x - c.x);
    const look: Vec3 = [c.x, 3.6, c.z];
    const steps: Step[] = [
      { t: 'bars', on: true },
      { t: 'cam', to: cam([c.x + Math.cos(a) * 16, 2.2, c.z + Math.sin(a) * 16], look, 50), dur: 0.01 },
      { t: 'par', steps: [{ t: 'cam', to: cam([c.x + Math.cos(a + 0.5) * 9, 4.2, c.z + Math.sin(a + 0.5) * 9], look, 44), dur: 5, ease: 'doux' }, say('sand', 'Encore une. Ils impriment plus vite que je ne lis.')] },
      { t: 'par', steps: [{ t: 'cam', to: cam([c.x + Math.cos(a - 0.2) * 5, 4.5, c.z + Math.sin(a - 0.2) * 5], [c.x, 4.4, c.z], 38), dur: 5.5, ease: 'doux' }, say('sand', 'Tu ne sais pas pourquoi tu es là. C\'est voulu. Alors je vais me défendre. Ne le prends pas mal.')] },
      { t: 'par', steps: [{ t: 'cam', to: cam([c.x + Math.cos(a - 0.4) * 5, 4.8, c.z + Math.sin(a - 0.4) * 5], [c.x, 4.4, c.z], 36), dur: 5.5, ease: 'doux' }, say('sand', 'Lui n\'est pas un monstre. Il a façonné la Dérive pour voir et se copier, partout où il y a de la vie. Elle ne mord que si on veut le tuer.')] },
      { t: 'bars', on: false },
    ];
    g.cine.play({ id: 'finale:avant', title: tr('Le fond du puits'), steps: () => loc(steps) }, () => {
      g.hud.transmit(tr('Dr Aurèle Sand'), tr('« Ces câbles étaient à lui. Maintenant ce sont mes bras. »'), '#b8a0ff', 7);
    });
  }

  private choiceScene(): SceneDef {
    const b = this.body!;
    const look: Vec3 = [b.x, 3.2, b.z];
    const orbit = (k: number, r: number, y: number, fov = 46) => cam([b.x + Math.cos(k) * r, y, b.z + Math.sin(k) * r], look, fov);
    const lines: [string, string][] = [
      ['sand', 'Voilà. Ils vont me remonter. Et après moi, ils en feront d\'autres.'],
      ['varn', 'Actif neutralisé. Procédez au prélèvement. Intact.'],
      ['pell', 'Réplique, c\'est Pell. Tu as tout vu. Tu sais ce qu\'ils feront de lui. La charge est dans ton sac.'],
      ['pell', 'La Directive ne choisit pas pour toi. Elle te force seulement à regarder.'],
      ['varn', 'Pell, coupez ce canal. C\'est un ordre.'],
      ['pell', 'Trop tard, Superviseure. C\'est elle qui décide, maintenant.'],
    ];
    // v3.1 : l'antenne du Berceau écoute, la fréquence est réglée (fin secrète)
    if (antennaReady(this.g.meta)) lines.splice(5, 0,
      ['pell', 'Et il y a une troisième porte, Réplique. L\'antenne tient, le canal est réglé. Le Conseil de la Charte écoute, si on lui parle. Ça se paie, mais pas en vies.'],
      ['sand', 'Une troisième porte. Je n\'avais pas prévu d\'avoir le choix. Vous aurez le mien : je vous prête ma voix.']);
    const steps: Step[] = [{ t: 'bars', on: true }, { t: 'cam', to: orbit(0.4, 13, 3), dur: 0.01 }];
    lines.forEach(([who, text], k) => steps.push({ t: 'par', steps: [{ t: 'cam', to: orbit(0.4 + (k + 1) * 0.5, 12 - k, 3 + k * 0.4, 46 - k * 2), dur: 4.6, ease: 'lin' }, say(who, text)] }));
    steps.push({ t: 'bars', on: false });
    return { id: 'finale:choix', title: tr('Le choix'), steps: () => loc(steps) };
  }

  /** Geste devant le corps : décision (seul, ou hôte), ou vote (équipe en mode démocratique). */
  private choose(kind: Ending) {
    const g = this.g;
    const c = g.coop;
    if (this.choice !== 'pending') return;
    if (!c.active) return this.resolve(kind);
    if (!c.vote) {
      if (!c.isHost) return;
      c.sendAll({ t: 'fin', e: kind });
      return this.resolve(kind);
    }
    this.myVote = kind;
    audio.play('ui', 0.6);
    g.hud.notify(tr('Vote enregistré : {action}', { action: ENDING_VERB[kind] }), '#b8a0ff', 2);
    if (c.isHost) this.onVote(0, kind);
    else c.send(0, { t: 'vote', e: kind });
  }

  /** Hôte : un vote arrive (0 = l'hôte). Quand toute l'équipe a voté, la majorité décide. */
  onVote(id: number, kind: Ending) {
    const c = this.g.coop;
    if (!c.isHost || this.choice === 'done') return;
    this.votes.set(id, kind);
    this.tally();
  }

  private tally() {
    const g = this.g;
    const c = g.coop;
    const ids = [0, ...c.players.keys()];
    for (const k of [...this.votes.keys()]) if (!ids.includes(k)) this.votes.delete(k);
    const count = (k: Ending) => [...this.votes.values()].filter(v => v === k).length;
    const nc = count('consigne');
    const nb = count('bien');
    const ns = count('secrete');
    c.sendAll({ t: 'votes', c: nc, b: nb, s: ns, n: this.votes.size, tot: ids.length });
    this.onTally(nc, nb, this.votes.size, ids.length, ns);
    if (this.votes.size < ids.length) return;
    // tout le monde a voté : majorité (relative) ; en cas d'égalité en tête, le vote de l'hôte
    const top = Math.max(nc, nb, ns);
    const leaders = ([['consigne', nc], ['bien', nb], ['secrete', ns]] as [Ending, number][]).filter(([, n]) => n === top).map(([k]) => k);
    const kind: Ending = leaders.length === 1 ? leaders[0] : (leaders.includes(this.votes.get(0)!) ? this.votes.get(0)! : leaders[0]);
    c.sendAll({ t: 'fin', e: kind });
    g.hud.notify(leaders.length > 1 ? tr('Décision de l\'équipe : {action} (égalité : vote de l\'hôte)', { action: ENDING_VERB[kind] }) : tr('Décision de l\'équipe : {action}', { action: ENDING_VERB[kind] }), '#b8a0ff', 4);
    this.resolve(kind);
  }

  /** Décompte des votes, affiché à toute l'équipe. */
  onTally(nc: number, nb: number, n: number, tot: number, ns = 0) {
    if (this.choice === 'done') return;
    this.g.hud.setObjective(ns || antennaReady(this.g.meta) ? tr('Votes : prélever {nc} · détruire {nb} · Conseil {ns} ({n}/{tot})', { nc, nb, ns, n, tot }) : tr('Votes : prélever {nc} · détruire {nb} ({n}/{tot})', { nc, nb, n, tot }));
  }

  /** La décision est prise : scène de fin au fond du puits, puis retour au Berceau. */
  resolve(kind: Ending) {
    const g = this.g;
    if (this.choice === 'done' || !this.body || !this.active) return;
    if (g.cine.playing) g.cine.skip();
    this.choice = 'done';
    this.ending = true;
    const b = this.body;
    const look: Vec3 = [b.x, 3, b.z];
    const p = g.p.pos;
    const a = Math.atan2(p.z - b.z, p.x - b.x);
    const steps: Step[] = [{ t: 'bars', on: true }, { t: 'cam', to: cam([b.x + Math.cos(a) * 11, 2.4, b.z + Math.sin(a) * 11], look, 50), dur: 0.01 }];
    if (kind === 'consigne') {
      // la capsule remonte avec le corps : on le regarde partir vers la Cité
      steps.push(
        { t: 'sfx', id: 'servo', vol: 0.7 },
        { t: 'call', fn: () => (b.lift = 0.001), keep: true },
        { t: 'sfx', id: 'elevator', vol: 0.8 },
        { t: 'cam', to: cam([b.x + Math.cos(a) * 9, 1.4, b.z + Math.sin(a) * 9], [b.x, 22, b.z], 60), dur: 6, ease: 'doux' },
        { t: 'fade', to: 1, dur: 1.6 },
      );
    } else if (kind === 'secrete') {
      // l'antenne pirate : Pell ouvre la ligne, le siège la coupe, Sand prête sa voix (la roche la porte), le Conseil répond
      const orbit = (k: number, r: number, y: number, fov = 44) => cam([b.x + Math.cos(a + k) * r, y, b.z + Math.sin(a + k) * r], [b.x, 3.6, b.z], fov);
      steps.push(
        { t: 'sfx', id: 'ui', vol: 0.8 },
        { t: 'par', steps: [{ t: 'cam', to: orbit(0.3, 8, 3.2), dur: 5, ease: 'doux' }, say('pell', 'Antenne alignée, canal tenu. Conseil de la Charte, ici une antenne pirate du Berceau. Vous m\'entendez ?')] },
        { t: 'par', steps: [{ t: 'cam', to: orbit(0.1, 7, 3.6), dur: 3.6, ease: 'doux' }, say('varn', 'Pell, coupez ça. Coupez ça immédiatement.')] },
        { t: 'sfx', id: 'shieldBreak', vol: 0.7 },
        { t: 'par', steps: [{ t: 'cam', to: orbit(-0.1, 7, 3), dur: 4.2, ease: 'doux' }, say('intendance', 'Émission non autorisée. Liaison du Berceau coupée.')] },
        { t: 'par', steps: [{ t: 'cam', to: cam([b.x + Math.cos(a - 0.2) * 5, 4.4, b.z + Math.sin(a - 0.2) * 5], [b.x, 4.4, b.z], 36), dur: 5.4, ease: 'doux' }, say('sand', 'Elle ne passera pas par leurs câbles. Par les miens, si. Ma voix traverse la roche. Tenez-moi la ligne.')] },
        { t: 'call', fn: () => { g.trauma = 1; g.signal.speed = 2.2; }, keep: true },
        { t: 'sfx', id: 'boss', vol: 0.6 },
        { t: 'par', steps: [{ t: 'cam', to: orbit(0.5, 9, 5.2, 50), dur: 4.2, ease: 'doux' }, say('sand', 'Le chant glisse. Il se réveille. Vite, le temps que je le tienne !')] },
        { t: 'sfx', id: 'ui', vol: 1 },
        { t: 'par', steps: [{ t: 'cam', to: orbit(0.2, 11, 3.4, 48), dur: 5.6, ease: 'doux' }, say('conseil', 'Ici le Conseil de la Charte. Directive d\'action pour le bien commun reçue, avec ses pièces. Nous avons tout entendu. Ne touchez à rien. Nous venons.')] },
        { t: 'par', steps: [{ t: 'cam', to: cam([b.x + Math.cos(a) * 5.5, 4.2, b.z + Math.sin(a) * 5.5], [b.x, 4.2, b.z], 38), dur: 5.4, ease: 'doux' }, say('sand', 'Ils ne détruisent pas. Ils conservent. Je ne sortirai plus d\'ici : on m\'y laissera un fauteuil, un contrat et un chant. Dis à Pell que c\'est un meilleur marché que le leur.')] },
        { t: 'call', fn: () => { g.signal.speed = 1; }, keep: true },
        { t: 'wait', dur: 1 },
        { t: 'fade', to: 1, dur: 1.8 },
      );
    } else {
      // la charge de Pell : trois bips, un merci, et le signal s'arrête pour de bon
      steps.push(
        { t: 'sfx', id: 'ui', vol: 0.8 },
        { t: 'wait', dur: 0.6 },
        { t: 'sfx', id: 'ui', vol: 0.8 },
        { t: 'par', steps: [{ t: 'cam', to: cam([b.x + Math.cos(a + 0.3) * 6, 3.4, b.z + Math.sin(a + 0.3) * 6], [b.x, 4.2, b.z], 40), dur: 5, ease: 'doux' }, say('sand', 'Merci. Dis à ton technicien que la berceuse est finie.')] },
        { t: 'par', steps: [{ t: 'cam', to: cam([b.x + Math.cos(a + 0.1) * 6, 4.2, b.z + Math.sin(a + 0.1) * 6], [b.x, 4.2, b.z], 38), dur: 3.5, ease: 'doux' }, say('sand', 'Lui et moi, nous sommes trop liés. Il s\'éteint avec moi.')] },
        { t: 'sfx', id: 'ui', vol: 1 },
        { t: 'call', fn: () => this.explode(), keep: true },
        { t: 'cam', to: cam([b.x + Math.cos(a) * 18, 6, b.z + Math.sin(a) * 18], look, 55), dur: 2.5, ease: 'doux' },
        { t: 'wait', dur: 1.5 },
        { t: 'fade', to: 1, dur: 1.8 },
      );
    }
    g.cine.play({ id: `fin:${kind}:puits`, title: kind === 'consigne' ? tr('Prélèvement') : kind === 'secrete' ? tr('L\'antenne') : tr('La charge'), steps: () => loc(steps) }, () => this.finish(kind));
  }

  private explode() {
    const g = this.g;
    const b = this.body;
    if (!b) return;
    g.combat.explosion(new THREE.Vector3(b.x, 2.5, b.z), 9, 0, new THREE.Color('#ffa8d0'), false);
    g.trauma = 1;
    b.group.visible = false;
    // plus d'impulsions : le puits se tait
    g.signal.active = false;
    g.visuals?.setSignal(0, 0);
  }

  private finish(kind: Ending) {
    const g = this.g;
    const flags = g.meta.story.flags;
    flags[endingFlag(kind)] = Date.now();
    flags['finale:vue'] = flags['finale:vue'] ?? Date.now();
    saveMeta(g.meta);
    this.active = false;
    if (g.run) g.endRun('extraction');
  }

  // ---------------------------------------------------------------- éléments

  /** Les deux gestes : prélever (côté ouest) ou détruire (côté est), devant le corps. */
  private spots() {
    const b = this.body!;
    const spots: { kind: Ending; x: number; z: number }[] = [
      { kind: 'consigne', x: b.x - 5, z: b.z + 6.5 },
      { kind: 'bien', x: b.x + 5, z: b.z + 6.5 },
    ];
    // v3.1 : côté nord, derrière le corps, le branchement de l'antenne pirate (si elle est prête)
    if (antennaReady(this.g.meta)) spots.push({ kind: 'secrete', x: b.x, z: b.z - 7.5 });
    return spots;
  }

  private buildBody(x: number, z: number) {
    const g = this.g;
    const group = new THREE.Group();
    const model = buildEnemyModel('boss', g.zone, false, 'sand');
    model.root.rotation.x = 0.12;
    model.glowMat.color.set('#703a3a');
    // il tombe dans les couleurs de sa dernière phase (rouge)
    model.setPhase?.(2, Infinity, false);
    // corps vaincu : ses lueurs s'éteignent presque (le halo ne tourne plus : pas d'animation ici)
    for (const m of model.materials) if (m.userData.glow) m.emissiveIntensity = (m.userData.glow as number) * 0.2;
    group.add(model.root);
    // les deux repères au sol : harnais de prélèvement (bleu Corporation) et charge de Pell (ambre)
    const marks = new THREE.Group();
    marks.name = 'marks';
    const mk = (dx: number, color: number, dz = 6.5) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 24), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(dx, 0.04, dz);
      marks.add(ring);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), new THREE.MeshBasicMaterial({ color }));
      beam.position.set(dx, 1.1, dz);
      marks.add(beam);
    };
    mk(-5, 0x25d8ff);
    mk(5, 0xffae35);
    if (antennaReady(g.meta)) mk(0, 0x7dffd0, -7.5);
    marks.visible = false;
    group.add(marks);
    group.position.set(x, 0, z);
    g.scene.add(group);
    return { group, model, x, z, lift: 0 };
  }

  /** Un ennemi devient un câble de l'Auditeur (modèle, cible fixe, zones de touche). */
  asAnchor(e: Enemy) {
    const g = this.g;
    g.scene.remove(e.model.root);
    disposeEnemyModel(e.model);
    e.model = buildEnemyModel('boss', g.zone, false, 'cable');
    e.model.stutter = false;
    g.scene.add(e.model.root);
    e.anchor = true;
    e.speed = 0;
    e.name = tr('Câble de l\'Auditeur');
    e.def = { ...e.def, bodyY: 2.4, bodyR: 0.9, headY: 3.6, headR: 0.7, headF: 0.1, radius: 0.9 };
    e.shotColor.set('#ff7ab8');
    e.model.root.position.set(e.pos.x, 0, e.pos.z);
    this.anchors.push(e);
  }

  /** Câbles de l'Auditeur : 4 (3 avec le Confinement total) sur l'anneau extérieur, en diagonale. */
  private spawnAnchors() {
    const g = this.g;
    const s = this.sand!;
    const v = g.level?.void;
    const cx = v ? v.ci * CELL : s.pos.x;
    const cz = v ? v.cj * CELL : s.pos.z;
    const n = hasResearch(g.meta, 'confinement') ? 3 : 4;
    for (let k = 0; k < n; k++) {
      const ang = Math.PI / 4 + (k * Math.PI * 2) / 4;
      const r = (v ? v.r + 1.2 : 6.5) * CELL;
      const e = g.spawnEnemy('heavy', cx + Math.cos(ang) * r, cz + Math.sin(ang) * r, false);
      e.maxHp = e.hp = s.maxHp * 0.02;
      this.asAnchor(e);
      // les invités transforment leur copie (créée par le message « spawn » juste avant)
      if (g.coop.active) g.coop.sendAll({ t: 'anchor', id: e.id, hp: Math.round(e.hp) });
    }
    g.hud.notify(tr('<b>Câbles de l\'Auditeur</b> : {n} faisceaux le relient à Sand. Tant qu\'ils tiennent, Sand encaisse à peine.', { n }), '#ff7ab8', 6);
  }
}
