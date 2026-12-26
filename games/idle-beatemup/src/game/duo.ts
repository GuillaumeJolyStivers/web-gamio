// Iris en combat : sa place derrière Gaspard, ses jets, ses sauces sur les vrais ennemis,
// ses effets, ses sons et ses répliques. Le cerveau (tirs, réactions) est dans `iris.ts`
// et `reactions.ts` ; `combat.ts` fournit le monde (`DuoWorld`) et appelle les accroches.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Ally, AllyWorld, TeamFoe } from './team';
import { Iris } from '../render/iris';
import { coteDuTir, type IrisAction as IrisPose } from '../render/iris-poses';
import { mainDuTir, nomDuTir } from '../render/iris-tirs';
import type { IrisLook } from '../render/iris-wardrobe';
import { SauceFx, type SauceTarget, type UltimateStep } from '../render/sauce-fx';
import { FLOOR_Z_MAX, FLOOR_Z_MIN } from '../render/stage';
import { SauceSfx } from '../core/sauce-sfx';
import { StatusPills, type Pill } from '../ui/iris-status';
import {
  BOSS_TALKS, DEFEAT_TALKS, IRIS_LINES, REACTION_TALKS, VICTORY_TALKS, type IrisTone, type Speaker, type Talk,
} from '../content/lines-iris';
import { IRIS, IrisAbilities, IrisBrain, irisStats, type IrisContext, type IrisHost, type IrisKit, type IrisRule, type IrisShot } from './iris';
import { type DamageSource, type Mods, type ReactionTarget, type SauceEvent } from './reactions';
import { REACTIONS, SAUCES, sauceLevel, type ReactionId, type SauceId } from './sauces';
import { IRIS_COSMETIC_BY_ID, composeIrisLook } from '../content/cosmetics-iris';
import type { IrisProfile } from './profile';
import type { FormeFx, FormeSfx, Formes } from './formes';
import type { IrisTalentId } from './talents-iris';
import { typesOf } from './ingredients';
import type { HeroStats } from './combat';
import { fmt } from './economy';
import { talentAct } from './talents-iris-acts';
import type { Stat } from './talent-effects';

/** Ce que la sauvegarde dit d'Iris (préparé par main.ts). */
export interface DuoSetup {
  chain: SauceId[];
  known: SauceId[];
  slots: number;
  /** Sauces jouées sous leur seconde forme. */
  form: Formes;
  talents: readonly IrisTalentId[];
  rules: IrisRule[];
  levelOf: (s: SauceId) => number;
  look: IrisLook;
  /** Ses améliorations et son équipement (game/iris.ts). */
  kit?: IrisKit;
  tone: IrisTone;
  /** Gestes choisis au Vestiaire. */
  victory?: IrisPose;
  taunt?: IrisPose;
  idle?: IrisPose;
}

export type DuoFoe = TeamFoe;

/** Ce que le combat prête à Iris : le monde d'un allié, plus ce qui est à ses sauces. */
export interface DuoWorld extends AllyWorld {
  cleanInk(): void;
  cutLinks(n: number): void;
  talentLoot(mobs: number): void;
  /** Record : débloque ses capacités. */
  reached(): number;
  onSauceHit(s: SauceId): void;
  onReaction(r: ReactionId): void;
}

/** Les petits dégâts d'Iris sont regroupés en un chiffre par ennemi (s). */
const SUM_S = 0.5;

/** Le petit pas de placement de chaque sauce : [avant/arrière, fond/salle] (m). */
const PAS: Record<SauceId, [number, number]> = {
  piquante: [0.12, 0], acide: [-0.3, 0.1], grasse: [0.32, -0.05], sucree: [0, -0.3], salee: [-0.1, 0.25], mousse: [-0.18, -0.1],
  chien: [0.22, 0.12], cocoGivree: [-0.08, 0.14], boucanee: [-0.34, 0.05],
};

/** Geste joué pour chaque capacité (l'ultime a sa mise en scène à part). */
const SCENES = { doubleDose: 'capDouble', nappage: 'capNappage', bouillon: 'capBouillon', paravent: 'capParavent' } as const;

/** Un tir peut couper ces gestes ; les autres se terminent (les jets partent quand même). */
const coupable = (a: IrisPose | null) => !a || /^(tir|embout|repos|degaine|victoire)/.test(a);

/** Durée d'une réplique dans un échange. */
const LINE_S = 2.4;

export class Duo implements Ally {
  readonly id = 'iris';
  get aimShare(): number {
    return IRIS.aimShare;
  }
  readonly brain: IrisBrain;
  readonly abilities: IrisAbilities;
  private view: Iris | null = null;
  private fx: SauceFx | null = null;
  private sounds: SauceSfx | null = null;
  private pills: StatusPills | null = null;
  private setup: DuoSetup | null = null;
  private x = 0;
  private z = 0;
  private placed = false;
  private wasDown = false;
  private time = 0;
  private targets_ = new Map<number, ReactionTarget>();
  private sauceTargets = new Map<number, SauceTarget>();
  private posedAt = new Map<string, number>();
  private collect: UltimateStep[] | null = null;
  /** Gaspard est en farm (talents). */
  farm = false;
  /** Secondes pendant lesquelles les projectiles sont arrêtés (paravent de mousse). */
  blocking = 0;
  private talk: Talk = [];
  private talkT = 0;
  private reactionSeen = new Set<ReactionId>();
  private bossSeen = new Set<string>();
  private reactionTalkCd = 0;
  private bannerCd = 0;
  private sums = new Map<number, { f: DuoFoe; n: number; t: number; color: string }>();
  // --- Mise en scène ---
  /** Le jet du geste en cours, pas encore parti. */
  private enJoue: { geste: IrisPose; partir: () => void } | null = null;
  private pas: [number, number] = [0, 0];
  private derniere: SauceId | null = null;
  private depuisEmbout = 0;
  private boucles = 0;
  private reactionPose = 0;
  private recharges: Partial<Record<keyof typeof SCENES, number>> = {};

  constructor(private world: DuoWorld) {
    const host: IrisHost = {
      targets: () => this.targets(),
      damage: (id, n, src) => this.damage(id, n, src),
      breakShell: (id, n) => world.breakShell(id, n),
      stun: (id, s) => world.stun(id, s),
      sauceDur: (id) => world.sauceDur?.(id) ?? 1,
      critVuln: (id) => world.critVuln?.(id) ?? 1,
      emit: (ev) => this.onEvent(ev),
      healGaspard: (hp) => world.healGaspard(hp),
      cleanInk: () => world.cleanInk(),
      cutLinks: (n) => world.cutLinks(n),
      blockShots: (s) => (this.blocking = Math.max(this.blocking, s)),
      hastenGaspard: (s) => world.hastenGaspard(s),
      ultimate: (detonate) => this.chainReaction(detonate),
    };
    this.brain = new IrisBrain(host);
    this.abilities = new IrisAbilities(this.brain);
    // L'ultime ne part pas à la première seconde.
    this.abilities.cd.chaine = 20;
    this.brain.tk.host = {
      act: (a, rank, name) => world.after(0.08, () => this.brain.tk.quiet(() => talentAct(this, this.brain, world, a, rank, name))),
      show: (name) => world.fx.combo(`${name} !`),
    };
    this.brain.onHit = (s) => world.onSauceHit(s);
  }

  get active(): boolean {
    return this.setup !== null;
  }

  /** Bonus permanent de ses talents (pièces, ingrédients, chance d'objet). */
  talentStat(s: Stat): number {
    return this.active ? this.brain.tk.stat(s) : 0;
  }

  talentEvent(ev: 'kill' | 'wave' | 'boss'): void {
    if (this.active) this.brain.tk.fire(ev);
  }

  /** La mousse arrête les projectiles pendant `seconds`. */
  block(seconds: number): void {
    if (this.active) this.blocking = Math.max(this.blocking, seconds);
  }

  /** Debout, et donc visable par les projectiles. */
  get standing(): boolean {
    return this.active && !this.brain.isDown;
  }

  /** Une conversation est en cours : Gaspard ne place pas une autre réplique. */
  get talking(): boolean {
    return this.talk.length > 0 || this.talkT > 0;
  }

  /** Sa tête (monde), quand elle est en scène. */
  get head(): Vector3 | null {
    return this.active && this.view ? this.view.anchor('head') : null;
  }

  private flush(id: number): void {
    const s = this.sums.get(id);
    if (!s) return;
    this.sums.delete(id);
    this.world.smallNumber(s.f, s.n, s.color);
  }

  get position(): Vector3 {
    return new Vector3(this.x, 0, this.z);
  }

  /** Arrivée d'Iris, départ (`null`) ou changement de chaîne, de talents, de tenue. */
  configure(setup: DuoSetup | null, stats: HeroStats): void {
    const was = this.active;
    this.setup = setup;
    if (!setup) {
      if (was) {
        this.reset();
        this.view?.root.setEnabled(false);
        this.view?.dispose();
        this.view = null;
      }
      return;
    }
    if (!this.view) {
      this.view = new Iris(this.world.scene);
      this.fx ??= new SauceFx(this.world.scene);
      this.placed = false;
    }
    this.view.setLook(setup.look);
    this.brain.setStats(irisStats(stats, setup.kit));
    this.brain.setChain(setup.chain, setup.known, setup.slots);
    this.brain.setTalents(setup.talents);
    this.brain.forms = setup.form;
    this.brain.levelOf = setup.levelOf;
    if (JSON.stringify(setup.rules) !== JSON.stringify(this.brain.rules)) this.brain.setRules(setup.rules);
    if (!was) this.brain.hp = this.brain.stats.maxHp;
  }

  setStats(stats: HeroStats): void {
    if (this.active) this.brain.setStats(irisStats(stats, this.setup!.kit));
  }

  setLowDetail(low: boolean): void {
    this.fx?.setLowDetail(low);
  }

  /** Changement de stage ou KO de Gaspard. */
  reset(): void {
    this.brain.reset();
    this.abilities.clear();
    this.fx?.clear();
    this.pills?.clear();
    this.sauceTargets.clear();
    this.targets_.clear();
    this.posedAt.clear();
    this.blocking = 0;
    this.sums.clear();
    this.collect = null;
    this.wasDown = false;
    this.enJoue = null;
    this.derniere = null;
    this.pas = [0, 0];
    const a = this.view?.currentAction;
    if (a === 'ko' || a?.startsWith('victoire')) this.view!.stop();
  }

  // --- Chaque image -----------------------------------------------------------

  /** `playing` faux (titre, pause) : elle attend, sans tirer. `ko` : Gaspard est à terre. */
  update(dt: number, playing: boolean, ko: boolean): void {
    const view = this.view;
    if (!view || !this.setup) return;
    this.time += dt;
    this.follow(dt);
    if (playing) this.speak(dt);
    for (const [id, s] of this.sums) if ((s.t -= dt) <= 0) this.flush(id);
    if (playing && !ko) this.fight(dt);
    const foes = this.world.foes().length > 0;
    view.combat = foes && !ko ? 1 : 0;
    view.update(dt);
    // Geste coupé avant son pic (coup reçu, ultime…) : le jet part quand même.
    if (this.enJoue && view.currentAction !== this.enJoue.geste) this.enJoue.partir();
    this.fx?.update(dt);
    if (playing) this.drawPills();
  }

  /** Derrière Gaspard, à gauche et un peu au fond ; elle marche avec lui. */
  private follow(dt: number): void {
    const view = this.view!;
    const h = this.world.hero();
    const combat = this.world.foes().length > 0;
    // Téléphone debout : elle est au bord du cadre, elle serre les rangs et ne recule pas.
    const etroit = typeof window !== 'undefined' && window.innerWidth < 600 && window.innerHeight > window.innerWidth;
    const avance = combat ? this.pas[0] : 0;
    const tx = h.x + IRIS.offsetX + (etroit ? 0.16 + Math.max(0, avance) * 0.4 : avance);
    const tz = Math.max(FLOOR_Z_MIN + 0.3, Math.min(FLOOR_Z_MAX - 0.1, h.z + IRIS.offsetZ + (combat ? this.pas[1] : 0)));
    if (!this.placed || Math.abs(tx - this.x) > 6) {
      this.x = tx;
      this.z = tz;
      this.placed = true;
    }
    const k = this.brain.isDown ? 0 : Math.min(1, dt * 5);
    const dx = (tx - this.x) * k;
    const dz = (tz - this.z) * k;
    this.x += dx;
    this.z += dz;
    const speed = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
    view.walk += (Math.min(1, speed / 1.2) - view.walk) * Math.min(1, dt * 8);
    view.run += (Math.min(1, Math.max(0, speed - 2.4) / 1.6) - view.run) * Math.min(1, dt * 6);
    // Ni victoire ni bavardage en glissant : dès qu'elle repart, elle marche.
    const a = view.currentAction;
    if (speed > 1 && a && /^(repos|victoire)/.test(a)) view.stop();
    view.root.position.set(this.x, 0, this.z);
    view.root.rotation.y = -0.35;
  }

  private ctx(): IrisContext {
    const h = this.world.hero();
    return {
      heroX: h.x, heroZ: h.z, gaspardTarget: h.target, gaspardHpRatio: h.hpRatio, gaspardInked: h.inked,
      gaspardLinks: h.links, nextHeavy: h.nextHeavy, gaspardRegen: h.regen,
    };
  }

  private fight(dt: number): void {
    const view = this.view!;
    const ctx = this.ctx();
    this.brain.engine.env.farm = this.farm;
    this.blocking = Math.max(0, this.blocking - dt);
    this.reactionTalkCd = Math.max(0, this.reactionTalkCd - dt);
    this.bannerCd = Math.max(0, this.bannerCd - dt);
    const shots = this.brain.update(dt, ctx);
    this.abilities.reached = this.world.reached();
    this.abilities.update(dt, ctx);
    this.stageAbilities(dt);
    for (const s of shots) this.fire(s);

    if (this.brain.isDown !== this.wasDown) {
      this.wasDown = this.brain.isDown;
      view.play(this.wasDown ? 'ko' : 'releve');
      this.line('iris', this.pick(this.wasDown ? 'down' : 'revive'));
    } else if (!this.world.foes().length && !view.busy && view.walk < 0.2 && Math.random() < dt * 0.3) {
      // Attente : surtout le geste choisi au Vestiaire, parfois ses lunettes ou une fiole.
      const autres = ['reposLunettes', 'reposLunettes', 'reposFlacon', 'reposGribouille'] as const;
      view.play(this.setup!.idle && Math.random() < 0.55 ? this.setup!.idle : autres[Math.floor(Math.random() * autres.length)]);
    }
  }

  /** Une capacité vient de partir (bouton ou automatique) : son geste. */
  private stageAbilities(dt: number): void {
    this.reactionPose = Math.max(0, this.reactionPose - dt);
    for (const id of Object.keys(SCENES) as (keyof typeof SCENES)[]) {
      const cd = this.abilities.cd[id];
      if (cd > (this.recharges[id] ?? cd) + 1 && this.standing && this.view!.currentAction !== 'ultime') this.view!.play(SCENES[id]);
      this.recharges[id] = cd;
    }
  }

  private fire(s: IrisShot): void {
    const view = this.view!;
    // Le geste précédent n'a pas eu le temps de lâcher son jet.
    this.enJoue?.partir();
    view.setSauce(s.sauce);
    // Boucle terminée (retour à la première sauce) : une fois sur deux, elle change d'embout.
    this.depuisEmbout++;
    const tour = this.brain.chain.length > 1 && s.sauce === this.brain.chain[0] && this.derniere !== s.sauce && this.depuisEmbout > 2;
    this.derniere = s.sauce;
    if (tour) {
      this.depuisEmbout = 0;
      this.boucles++;
    }
    const boucle = tour && this.boucles % 2 === 0;
    // Toutes les deux boucles les mains s'échangent : chaque sauce se voit des deux côtés.
    const gauche = (s.hand === 'g') !== (this.boucles % 4 >= 2);
    // La salée tire de la gauche pour son tir de base seulement : la seconde forme alterne.
    const main = s.forme ? (gauche ? 'G' : 'D') : mainDuTir(s.sauce, gauche ? 'G' : 'D');
    this.pas = [PAS[s.sauce][0], PAS[s.sauce][1] + (main === 'G' ? 0.07 : -0.07)];

    let parti = false;
    const partir = () => {
      if (parti) return;
      parti = true;
      if (this.enJoue?.partir === partir) this.enJoue = null;
      this.launch(s, main);
    };
    if (!this.standing || !coupable(view.currentAction)) {
      this.world.after(Math.min(0.2, s.dur * 0.34), partir);
      return;
    }
    const geste: IrisPose = boucle ? `embout${main}` : nomDuTir(s.sauce, main, s.forme);
    view.rate = Math.max(0.85, Iris.duration(geste) / Math.max(0.15, s.dur));
    view.play(geste, (i) => {
      if (i === 0) return partir();
      if (s.forme) return;
      // Second bec (piquante, mousse) : le jet pour l'œil, sans dégâts.
      const t = this.sauceTarget(s.targetId);
      if (t && !s.miss) this.fx!.shoot(s.sauce, view.bec(coteDuTir(geste, i)).position, t);
    });
    this.enJoue = { geste, partir };
  }

  /** Seconde forme : le rendu montre, chaque impact compte à son instant. */
  private launchForme(s: IrisShot, main: 'D' | 'G'): void {
    const cibles = (s.cibles ?? [s.targetId]).map((id) => this.sauceTarget(id)).filter((t): t is SauceTarget => !!t);
    if (!cibles.length || !this.standing) return;
    const bec = this.view!.bec(main).position;
    const son = this.sound() as (SauceSfx & FormeSfx) | null;
    if (son?.forme) son.forme(s.sauce);
    else son?.shot(s.sauce);
    if (s.miss) {
      this.world.fx.number(new Vector3(this.x + 0.6, 1.8, this.z), 'Raté !', 'miss');
      return;
    }
    const fx = this.fx as SauceFx & FormeFx;
    // Le bec en direct : le jet continu reste accroché au pistolet pendant qu'elle glisse.
    const times = fx.tirForme?.(s.sauce, bec, cibles, () => this.view?.bec(main).position ?? bec) ?? [fx.shoot(s.sauce, bec, cibles[0])];
    const dernier = times[times.length - 1] ?? 0.2;
    // La Fontaine est un jet tenu : à terre, elle ne le tient plus.
    const tenu = s.sauce === 'piquante';
    for (let k = 0; k < (s.coups ?? 1); k++) {
      this.world.after(times[k] ?? dernier + 0.1 * (k - times.length + 1), () => {
        if (tenu && !this.standing) return;
        if (son?.formeImpact) son.formeImpact(s.sauce, k);
        else son?.splat(s.sauce);
        this.brain.impact(s, k);
      });
    }
  }

  private launch(s: IrisShot, main: 'D' | 'G'): void {
    if (s.forme) return this.launchForme(s, main);
    const t = this.sauceTarget(s.targetId);
    if (!t || !this.standing) return;
    const bec = this.view!.bec(main);
    this.sound()?.shot(s.sauce);
    if (s.miss) {
      this.world.fx.number(new Vector3(this.x + 0.6, 1.8, this.z), 'Raté !', 'miss');
      return;
    }
    const flight = this.fx!.shoot(s.sauce, bec.position, t);
    this.world.after(flight, () => {
      this.sound()?.splat(s.sauce);
      this.brain.impact(s);
    });
  }

  /** « Réaction en chaîne ! » : le tour sur elle-même, puis tout saute, au ralenti. */
  private chainReaction(detonate: () => void): void {
    const view = this.view;
    if (!view) return detonate();
    view.rate = 1;
    view.play('ultime');
    const dur = Iris.duration('ultime');
    this.brain.hold = dur;
    this.world.fx.combo('Réaction en chaîne !');
    this.world.shake(0.35);
    this.sound()?.ultimate(Math.min(6, this.world.foes().length));
    this.line('iris', 'Reculez : j’expérimente !', 1.6);
    this.world.after(dur * 0.5, () => {
      this.collect = [];
      detonate();
      const steps = this.collect;
      this.collect = null;
      // Le caïd a pu tomber pendant l'explosion : `reset()` a alors vidé la liste.
      if (steps?.length) this.fx!.ultimate(steps.filter((s) => s.cible.root.isEnabled()));
      this.world.shake(0.9);
      this.world.slowMo(1.1);
    });
  }

  // --- Ennemis ----------------------------------------------------------------

  private targets(): readonly ReactionTarget[] {
    return this.world.foes().map((f) => {
      let t = this.targets_.get(f.id);
      if (!t) {
        t = { id: f.id, role: f.def.role, ing: typesOf(f.def.id)[0], x: 0, z: 0, radius: 0, hp: 0, maxHp: f.maxHp };
        this.targets_.set(f.id, t);
      }
      t.x = f.x;
      t.z = f.z;
      t.radius = f.def.radius;
      t.hp = f.hp;
      t.shell = f.shell;
      t.hidden = f.burrow !== 'none';
      return t;
    });
  }

  private sauceTarget(id: number): SauceTarget | null {
    const f = this.world.foes().find((x) => x.id === id);
    if (!f || f.hp <= 0) return null;
    let t = this.sauceTargets.get(id);
    if (!t) {
      const cy = f.view.centerY();
      t = { root: f.view.root, center: new Vector3(f.x, cy, f.z), radius: f.def.radius * (f.def.scale ?? 1), height: 2 * cy };
      this.sauceTargets.set(id, t);
    }
    return t;
  }

  private damage(id: number, amount: number, src: DamageSource): void {
    const f = this.world.foes().find((x) => x.id === id);
    if (!f) return;
    const n = this.world.shielded(f) ? amount * (1 - 0.3 * this.brain.engine.mods(id).guardKeep) : amount;
    const color = src === 'brulure' ? '#ff9a3c' : src === 'tir' ? SAUCES[this.view!.currentSauce].color : '#d9a6ff';
    const big = src === 'reaction';
    // Un héros en plus peut rendre la cible plus sensible à ses brûlures et réactions.
    const more = src === 'tir' ? 1 : this.world.reactionTaken(id);
    const done = this.world.hurtFoe(id, Math.max(1, Math.round(n * more)), color, big, src !== 'brulure', !big);
    if (big || !done) return;
    const s = this.sums.get(id);
    if (s) {
      s.n += done;
      if (src === 'tir') s.color = color;
    } else this.sums.set(id, { f, n: done, t: SUM_S, color });
    // Tombé sur ce coup : son total s'affiche tout de suite.
    if (!this.world.foes().includes(f)) this.flush(id);
  }

  mods(id: number): Mods | null {
    return this.active ? this.brain.engine.mods(id) : null;
  }

  /** Rideau Qui Pique : l'abscisse où les projectiles s'arrêtent, ou null. */
  curtain(): number | null {
    return this.active ? this.brain.engine.curtain() : null;
  }

  curtainBlocked(): void {
    this.brain.engine.blocked();
  }

  /** Coup de Gaspard : multiplicateur et effets (caramel brisé, huile enflammée, glissade). */
  gaspardHit(id: number, tags: readonly string[], crit: boolean, suite = false): number {
    return this.active ? this.brain.gaspardHit(id, { tags, crit, suite }) : 1;
  }

  step(id: number): void {
    if (this.active) this.brain.engine.step(id);
  }

  rinse(id: number): void {
    if (this.active) this.brain.engine.rinse(id);
  }

  /** Avant de découper un ennemi : la nappe de sauce se retire (sinon les tranches la photographient). */
  release(id: number): void {
    const t = this.sauceTargets.get(id);
    if (t) this.fx?.release(t);
  }

  /** À la mort d'un ennemi, avant de le retirer. */
  foeDies(id: number): void {
    if (!this.active) return;
    this.release(id);
    this.brain.engine.kill(id);
    this.sauceTargets.delete(id);
    this.targets_.delete(id);
    if (this.standing && Math.random() < 0.025) this.line('iris', this.pick('kill'), 1.8);
  }

  private onEvent(ev: SauceEvent): void {
    const fx = this.fx;
    if (!fx) return;
    const of = (ids: number[]) => ids.map((i) => this.sauceTarget(i)).filter((t): t is SauceTarget => !!t);
    switch (ev.type) {
      case 'pose': {
        const t = this.sauceTarget(ev.id);
        if (t) fx.apply(t, ev.sauce, SAUCES[ev.sauce].duration);
        this.posedAt.set(`${ev.id}:${ev.sauce}`, this.time);
        break;
      }
      case 'reaction': {
        this.world.onReaction(ev.reaction);
        const t = this.sauceTarget(ev.id);
        if (!t) break;
        fx.remove(t);
        if (this.collect) {
          this.collect.push({ cible: t, reaction: ev.reaction, voisins: of(ev.spread) });
          break;
        }
        fx.react(ev.reaction, t, of(ev.spread), { inverse: !ev.full });
        this.sound()?.reaction(ev.reaction, !ev.full);
        if (ev.full && this.bannerCd <= 0) {
          this.bannerCd = 2.5;
          this.world.fx.combo(`${REACTIONS[ev.reaction].name} !`);
        }
        this.reactionTalk(ev.reaction);
        // De temps en temps, elle s'émerveille (ou bondit, si ça saute autour).
        if (ev.full && this.reactionPose <= 0 && this.standing && coupable(this.view!.currentAction)) {
          this.reactionPose = 7;
          this.view!.play(ev.spread.length >= 2 ? 'sursaut' : 'emerveille');
        }
        break;
      }
      case 'spread': {
        const a = this.sauceTarget(ev.from);
        const b = this.sauceTarget(ev.to);
        if (a && b) fx.spread(a, b, ev.what);
        break;
      }
      case 'shatter': {
        const t = this.sauceTarget(ev.id);
        if (t) fx.shatter(t);
        this.sound()?.shatter();
        break;
      }
      case 'flambage': {
        const [first, ...rest] = of(ev.ids);
        if (first) fx.react('huilePimentee', first, rest);
        break;
      }
      case 'rinse': {
        const t = this.sauceTarget(ev.id);
        if (t) fx.remove(t);
        break;
      }
      case 'fall':
        this.sound()?.fall();
        break;
      case 'zone':
        (fx as SauceFx & FormeFx).zone?.(ev.genre, new Vector3(ev.x, 0, ev.z), ev.r, ev.dur);
        break;
      case 'zoneFin':
        (fx as SauceFx & FormeFx).zoneFin?.(ev.genre);
        break;
      case 'bombe': {
        const t = this.sauceTarget(ev.id);
        if (t) (fx as SauceFx & FormeFx).bombe?.(t, ev.delai);
        break;
      }
      case 'eclate': {
        const t = this.sauceTarget(ev.id);
        if (t) (fx as SauceFx & FormeFx).eclate?.(t, of(ev.ids));
        (this.sound() as (SauceSfx & FormeSfx) | null)?.eclate?.();
        break;
      }
    }
  }

  private drawPills(): void {
    this.pills ??= typeof document !== 'undefined' && document.getElementById('fx') ? new StatusPills(document.getElementById('fx')!) : null;
    const pills = this.pills;
    if (!pills) return;
    for (const f of this.world.foes()) {
      const list: Pill[] = this.brain.engine.posed(f.id).map((s) => ({
        id: s, dur: SAUCES[s].duration, left: SAUCES[s].duration - (this.time - (this.posedAt.get(`${f.id}:${s}`) ?? this.time)),
      }));
      if (!list.length) continue;
      const top = new Vector3(f.x, 2 * f.view.centerY() + 0.55, f.z);
      pills.set(f.view, this.world.fx.project(top), list);
    }
    pills.end();
  }

  private sound(): SauceSfx | null {
    const a = this.world.sfx();
    if (!a) return null;
    return (this.sounds ??= new SauceSfx(a));
  }

  // --- Ce qui la vise ---------------------------------------------------------

  /** Un projectile l'atteint. */
  hurt(dmg: number, kind?: 'ink' | 'link'): void {
    if (!this.standing) return;
    const view = this.view!;
    const down = this.brain.hurt(dmg);
    this.world.fx.number(new Vector3(this.x, 1.9, this.z), `-${fmt(Math.max(1, Math.round(dmg)))}`, 'hurt');
    view.hurtFlash();
    if (down) {
      (this.fx as FormeFx | null)?.couperJet?.();
      return;
    }
    if (coupable(view.currentAction)) view.play('hit');
    if (kind === 'ink' && this.brain.blind()) this.world.fx.number(new Vector3(this.x, 2.2, this.z), 'Aveuglée !', 'miss', '#b9a8ff');
    if (kind === 'link' && this.brain.tie()) this.world.fx.number(new Vector3(this.x, 1.4, this.z), 'Attachée !', 'miss', '#ffd84a');
  }

  /** Un abordeur la bouscule : sa chaîne attend. */
  interrupt(seconds: number): void {
    if (this.standing) this.brain.hold = Math.max(this.brain.hold, seconds);
  }

  /** La marée l'atteint : rincée (elle ne perd pas de PV, Gaspard encaisse pour deux). */
  wash(): void {
    if (this.active) this.brain.wash();
  }

  // --- Répliques --------------------------------------------------------------

  private pick(key: 'down' | 'revive' | 'kill' | 'idle' | 'stageClear' | 'bossStart'): string {
    const list = IRIS_LINES[this.setup?.tone ?? 'exaltee'][key];
    return list[Math.floor(Math.random() * list.length)];
  }

  private at(who: Speaker): () => Vector3 {
    return who === 'iris' ? () => new Vector3(this.x + 0.1, 2.3, this.z) : () => {
      const h = this.world.hero();
      return new Vector3(h.x + 0.1, 2.45, h.z);
    };
  }

  /** Une réplique isolée : abandonnée si une conversation est en cours. */
  private line(who: Speaker, text: string, dur = 2.2): void {
    if (this.talking) return;
    this.world.say(text, this.at(who), dur);
  }

  /** Une conversation, une bulle à la fois (il n'y a qu'une bulle : jamais superposées). */
  converse(talk: Talk): void {
    if (this.talking) return;
    this.talk = [...talk];
  }

  private speak(dt: number): void {
    this.talkT = Math.max(0, this.talkT - dt);
    if (this.talkT > 0 || !this.talk.length) return;
    const l = this.talk.shift()!;
    this.talkT = LINE_S;
    this.world.say(l.text, this.at(l.who), LINE_S);
  }

  /** Se taire `seconds` (la scène d'arrivée a la parole). */
  quiet(seconds: number): void {
    this.talk = [];
    this.talkT = seconds;
  }

  hush(): void {
    this.talk = [];
    this.talkT = 0;
  }

  private reactionTalk(id: ReactionId): void {
    const first = !this.reactionSeen.has(id);
    this.reactionSeen.add(id);
    if (this.reactionTalkCd > 0 || (!first && Math.random() > 0.05)) return;
    this.reactionTalkCd = 40;
    const list = REACTION_TALKS[id];
    this.converse(list[Math.floor(Math.random() * list.length)]);
  }

  /** Avant un caïd. Vrai si la conversation remplace la réplique de Gaspard. */
  bossTalk(family: string): boolean {
    if (!this.active) return false;
    const talk = BOSS_TALKS[family];
    const first = !this.bossSeen.has(family);
    this.bossSeen.add(family);
    if (this.setup!.taunt && this.standing) this.view!.play(this.setup!.taunt);
    if (!talk || (!first && Math.random() > 0.35)) return false;
    this.hush();
    this.converse(talk);
    return true;
  }

  /** Après un caïd (vrai si l'échange remplace la réplique de Gaspard). */
  victory(): boolean {
    if (!this.active) return false;
    if (this.standing && this.setup!.victory) this.view!.play(this.setup!.victory);
    this.hush();
    if (Math.random() > 0.3) return false;
    this.converse(VICTORY_TALKS[Math.floor(Math.random() * VICTORY_TALKS.length)]);
    return true;
  }

  defeat(): boolean {
    if (!this.active) return false;
    this.hush();
    if (Math.random() > 0.4) return false;
    this.converse(DEFEAT_TALKS[Math.floor(Math.random() * DEFEAT_TALKS.length)]);
    return true;
  }

  /** Son entrée en scène (geste). Le dialogue est joué par l'écran d'arrivée. */
  enter(): void {
    this.view?.play('arrivee');
  }
}


/** La fiche d'Iris (`heroes.iris`) telle que le combat la lit. */
export function duoSetup(p: IrisProfile, ruleSlots: number, kit?: IrisKit): DuoSetup {
  const gesture = (id: string) => IRIS_COSMETIC_BY_ID[id]?.action;
  return {
    chain: p.chain,
    known: p.sauces,
    form: p.form,
    slots: p.slots,
    talents: p.talents,
    rules: p.rules.slice(0, ruleSlots).filter((r): r is IrisRule => !!r),
    levelOf: (s) => sauceLevel(p.mastery, s),
    look: composeIrisLook(p.look, kit?.worn),
    kit,
    tone: p.tone,
    victory: gesture(p.attitudes.victoire),
    taunt: gesture(p.attitudes.provocation),
    idle: gesture(p.attitudes.repos),
  };
}
