// Iris « Ravigote » : son tour de tir automatique, ses statistiques, ses règles, ses
// capacités, son KO et sa relève, et la chaîne recommandée. Aucun rendu : des ordres de
// tir en sortie, et un hôte (`IrisHost`) pour ce qui touche au reste du combat.
//
// Comment brancher (combat.ts)
// ----------------------------
// 1. `const iris = new IrisBrain(host)` : `IrisHost` = `ReactionHost` (reactions.ts) plus
//    les accroches ci-dessous. Le moteur d'états est `iris.engine` : TOUT ce que l'en-tête
//    de reactions.ts demande s'y applique, sauf `gaspardHit`, à appeler sur `iris`.
// 2. `iris.setStats(irisStats(heroStats))`, `setChain`, `setRules`, `setTalents`,
//    `levelOf` (maîtrise) ; `reset()` à chaque `startStage`.
// 3. Chaque image jouée : `for (const s of iris.update(dt, ctx)) …` : jouer le tir
//    (pistolet `s.hand`, durée `s.dur`), puis à l'arrivée du jet `iris.impact(s)`.
//    Appeler `iris.update` à la place de `engine.update` (il le fait lui-même).
// 4. Position : x = heroX + IRIS.offsetX, z = heroZ + IRIS.offsetZ.
// 5. Ennemis : seuls les projectiles et les caïds la visent. Un projectile sur
//    `IRIS.aimShare` la prend pour cible : `iris.hurt(dmg)`. Combat perdu seulement si
//    Gaspard tombe ; elle, se relève après `IRIS.downS`.
// 6. Encre et nouilles sur elle : `iris.blind()`, `iris.tie()` ; marée : `iris.wash()`.
// 7. Capacités : `new IrisAbilities(iris)`, `update(dt, ctx)`, `use(id)`, `auto`.

import type { Role } from '../content/types';
import type { HeroStats } from './combat';
import type { IngType } from './ingredients';
import { RULE_COOLDOWN } from './rules';
import {
  DEFAULT_SAUCE_CHAIN, MAX_CHAIN, MIN_CHAIN, SAUCES, sauceLevel, tunedSauce, uniqueSauceChain,
  type SauceId, type SauceMasteryXp,
} from './sauces';
import { SauceEngine, type GaspardHit, type ReactionHost, type ReactionTarget, type SauceEvent } from './reactions';
import { IT, type IrisTalentId } from './talents-iris';

export const IRIS = {
  /** Attaque d'Iris, en part de celle de Gaspard (calée pour un duo à 1,5 fois). */
  atkMul: 0.65,
  hpMul: 0.7,
  offsetX: -1.6,
  offsetZ: 0.9,
  /** Part des projectiles ennemis qui la visent. */
  aimShare: 0.25,
  downS: 8,
  reviveHp: 0.6,
  restMul: 10,
  /** Nouilles : liens au plus, durée, ralentissement du tir par lien. */
  linkMax: 3,
  linkS: 5,
  linkSlow: 0.15,
  inkS: 3,
  inkImmune: 4,
  inkMiss: 0.3,
};

/** Statistiques d'Iris tirées de celles de Gaspard (améliorations et Carte du chef communes). */
export function irisStats(g: HeroStats): HeroStats {
  return { ...g, atk: g.atk * IRIS.atkMul, maxHp: Math.round(g.maxHp * IRIS.hpMul) };
}

export interface IrisHost extends ReactionHost {
  /** Soin en PV (jamais en %). */
  healGaspard(hp: number): void;
  /** Mousse : enlève l'encre de Gaspard (`Combat.clearInk`). */
  cleanInk(): void;
  /** Grasse : les nouilles glissent (`Combat.cutLinks(n)`). */
  cutLinks(n: number): void;
  /** Paravent de mousse : les projectiles sont arrêtés pendant `seconds`. */
  blockShots(seconds: number): void;
  /** Talent « Tandem » : avance les recharges de Gaspard (`Abilities.hasten`). */
  hastenGaspard(seconds: number): void;
}

/** Ce qu'elle regarde à chaque image. */
export interface IrisContext {
  heroX: number;
  heroZ: number;
  /** Cible actuelle de Gaspard. */
  gaspardTarget: number | null;
  gaspardHpRatio: number;
  gaspardInked: boolean;
  gaspardLinks: number;
  /** Le prochain coup de la chaîne de Gaspard est lourd. */
  nextHeavy: boolean;
  /** Récupération de Gaspard (PV/s), pour les soins en PV fixes. */
  gaspardRegen: number;
}

// --- Règles « si… alors… » ------------------------------------------------------

export type IrisCondId =
  | 'caid' | 'foule' | 'soutien' | 'tireur' | 'carapace' | 'gaspardPvBas' | 'gaspardEncre' | 'gaspardFicele' | 'coupLourd' | 'toujours';

export type IrisAction = { kind: 'sauce'; sauce: SauceId } | { kind: 'target'; role: Role } | { kind: 'gaspard' };

export interface IrisRule {
  cond: IrisCondId;
  act: IrisAction;
}

export const IRIS_CONDITIONS: { id: IrisCondId; label: string }[] = [
  { id: 'caid', label: 'un caïd est là' },
  { id: 'foule', label: '3 ennemis ou plus sont à portée' },
  { id: 'soutien', label: 'un soutien est debout' },
  { id: 'tireur', label: 'un tireur est debout' },
  { id: 'carapace', label: 'une carapace tient encore' },
  { id: 'gaspardPvBas', label: 'Gaspard est sous 40 % des PV' },
  { id: 'gaspardEncre', label: 'Gaspard a de l’encre dans les yeux' },
  { id: 'gaspardFicele', label: 'Gaspard est ficelé' },
  { id: 'coupLourd', label: 'Gaspard prépare un coup lourd' },
  { id: 'toujours', label: 'toujours' },
];

export const defaultIrisRule = (): IrisRule => ({ cond: 'soutien', act: { kind: 'target', role: 'soutien' } });

export function encodeIrisAct(a: IrisAction): string {
  return a.kind === 'sauce' ? `sauce:${a.sauce}` : a.kind === 'target' ? `target:${a.role}` : 'gaspard';
}

export function decodeIrisAct(s: string): IrisAction {
  const [k, v] = s.split(':');
  if (k === 'sauce') return { kind: 'sauce', sauce: v as SauceId };
  return k === 'target' ? { kind: 'target', role: v as Role } : { kind: 'gaspard' };
}

function checkIris(c: IrisCondId, x: IrisContext, list: readonly ReactionTarget[]): boolean {
  switch (c) {
    case 'caid':
      return list.some((t) => t.role === 'caid');
    case 'foule':
      return list.length >= 3;
    case 'soutien':
      return list.some((t) => t.role === 'soutien');
    case 'tireur':
      return list.some((t) => t.role === 'tireur');
    case 'carapace':
      return list.some((t) => !!t.shell);
    case 'gaspardPvBas':
      return x.gaspardHpRatio < 0.4;
    case 'gaspardEncre':
      return x.gaspardInked;
    case 'gaspardFicele':
      return x.gaspardLinks > 0;
    case 'coupLourd':
      return x.nextHeavy;
    default:
      return true;
  }
}

// --- Tir --------------------------------------------------------------------------

export interface IrisShot {
  sauce: SauceId;
  targetId: number;
  /** Pistolet : gauche puis droit, en alternance. */
  hand: 'g' | 'd';
  /** Durée de l'animation (s de jeu). */
  dur: number;
  crit: boolean;
  /** Raté à cause de l'encre. */
  miss: boolean;
  /** Imposé par une règle. */
  rule: boolean;
}

export class IrisBrain {
  readonly engine: SauceEngine;
  stats: HeroStats = irisStats({ maxHp: 120, atk: 10, rate: 1, crit: 0.08, critMul: 2, regen: 1 });
  hp = this.stats.maxHp;
  /** Secondes avant la relève (0 : debout). */
  down = 0;
  chain: SauceId[] = [...DEFAULT_SAUCE_CHAIN];
  rules: IrisRule[] = [];
  talents: ReadonlySet<IrisTalentId> = new Set();
  levelOf: (s: SauceId) => number = () => 1;
  /** Un tir a touché : expérience de maîtrise. */
  onHit: (s: SauceId) => void = () => {};
  /** « Double dose » : multiplicateur de la durée des tirs. */
  haste = 1;
  /** Capacités d'Iris (avancées par « Tandem »). */
  abilities: IrisAbilities | null = null;

  private ruleCd: number[] = [];
  private cool = 0.6;
  private at = 0;
  private hand: 'g' | 'd' = 'd';
  private focus: number | null = null;
  private quick = false;
  private ink = 0;
  private inkImmune = 0;
  private links = 0;
  private linkT = 0;
  private goutezCd = 0;
  private filetCd = 0;
  private ctx: IrisContext | null = null;

  constructor(readonly host: IrisHost, private rng: () => number = Math.random) {
    this.engine = new SauceEngine({
      targets: () => host.targets(),
      damage: (id, n, src) => host.damage(id, n, src),
      breakShell: (id, n) => host.breakShell(id, n),
      stun: (id, s) => host.stun(id, s),
      emit: (ev) => {
        this.onEvent(ev);
        host.emit(ev);
      },
    });
  }

  setStats(st: HeroStats): void {
    const gained = st.maxHp - this.stats.maxHp;
    this.stats = st;
    if (gained > 0 && this.down <= 0) this.hp += gained;
    this.hp = Math.min(this.hp, st.maxHp);
  }

  setChain(chain: readonly SauceId[], known: readonly SauceId[] = chain, slots = MAX_CHAIN): void {
    this.chain = uniqueSauceChain(chain, known, slots);
  }

  setRules(rules: readonly IrisRule[]): void {
    this.rules = rules.map((r) => ({ ...r }));
    this.ruleCd = rules.map(() => 0);
  }

  setTalents(ids: readonly IrisTalentId[]): void {
    this.talents = this.engine.talents = new Set(ids);
  }

  reset(): void {
    this.engine.clear();
    this.hp = this.stats.maxHp;
    this.down = this.ink = this.inkImmune = this.links = this.linkT = this.goutezCd = this.filetCd = 0;
    this.cool = 0.6;
    this.at = 0;
    this.focus = null;
    this.quick = false;
    this.haste = 1;
  }

  get inked(): boolean {
    return this.ink > 0;
  }

  get linked(): number {
    return this.links;
  }

  get isDown(): boolean {
    return this.down > 0;
  }

  /** Renvoie vrai si ce coup la met à terre. */
  hurt(dmg: number): boolean {
    if (this.down > 0) return false;
    this.hp -= Math.max(1, Math.round(dmg * (1 - (this.stats.reduc ?? 0))));
    if (this.hp > 0) return false;
    this.hp = 0;
    this.down = IRIS.downS;
    this.ink = this.links = 0;
    return true;
  }

  heal(hp: number): void {
    if (this.down <= 0) this.hp = Math.min(this.stats.maxHp, this.hp + hp);
  }

  blind(): boolean {
    if (this.ink > 0 || this.inkImmune > 0 || this.down > 0) return false;
    this.ink = IRIS.inkS;
    return true;
  }

  tie(): boolean {
    if (this.links >= IRIS.linkMax || this.down > 0) return false;
    this.links++;
    this.linkT = IRIS.linkS;
    return true;
  }

  /** La marée la débarrasse de l'encre et des nouilles. */
  wash(): void {
    this.ink = this.links = 0;
  }

  /** Portée de la sauce depuis sa place, `sauce` au choix. */
  inRange(x: IrisContext, sauce: SauceId): ReactionTarget[] {
    const ix = x.heroX + IRIS.offsetX;
    const r = SAUCES[sauce].range;
    return this.host.targets().filter((t) => t.hp > 0 && !t.hidden && t.x - t.radius - ix < r && t.x - x.heroX > -1.5);
  }

  private onEvent(ev: SauceEvent): void {
    if (ev.type !== 'reaction') return;
    if (this.talents.has('retourFlamme') && (ev.reaction === 'huilePimentee' || ev.reaction === 'caramelisation')) this.quick = true;
    if (this.talents.has('tandem')) {
      this.abilities?.hasten(IT.tandem);
      this.host.hastenGaspard(IT.tandem);
    }
  }

  /** Coup de Gaspard : à appeler à la place de `engine.gaspardHit`. */
  gaspardHit(id: number, hit: GaspardHit): number {
    const sauced = this.engine.posed(id).length > 0;
    if (sauced && this.talents.has('goutez') && this.goutezCd <= 0 && this.ctx) {
      this.goutezCd = IT.goutezCd;
      this.host.healGaspard(this.ctx.gaspardRegen * IT.goutezS);
    }
    return this.engine.gaspardHit(id, hit);
  }

  private choose(sauce: SauceId, list: ReactionTarget[], ctx: IrisContext, role: Role | null, onGaspard: boolean): ReactionTarget | null {
    let pool = role && list.some((t) => t.role === role) ? list.filter((t) => t.role === role) : list;
    if (onGaspard) {
      const g = pool.find((t) => t.id === ctx.gaspardTarget);
      if (g) pool = [g];
    }
    const double = sauce === 'piquante' && this.talents.has('braise');
    let best: ReactionTarget | null = null;
    let score = -Infinity;
    for (const t of pool) {
      const r = this.engine.wouldReact(t.id, sauce);
      const has = this.engine.posed(t.id).includes(sauce);
      // Réaction pleine, puis demie ; ensuite on reste sur sa cible, puis celle de Gaspard.
      let s = r ? (r.full ? 100 : 60) : 0;
      if (has && !double) s -= 40;
      if (t.id === this.focus) s += 12;
      if (t.id === ctx.gaspardTarget) s += 10;
      s -= Math.abs(t.x - ctx.heroX) + Math.abs(t.z - ctx.heroZ) * 0.6;
      if (s > score) {
        score = s;
        best = t;
      }
    }
    return best;
  }

  /** Avance le temps (effets compris) ; renvoie les tirs à jouer. */
  update(dt: number, ctx: IrisContext): IrisShot[] {
    this.ctx = ctx;
    this.engine.update(dt);
    this.goutezCd = Math.max(0, this.goutezCd - dt);
    this.filetCd = Math.max(0, this.filetCd - dt);
    this.inkImmune = Math.max(0, this.inkImmune - dt);
    if (this.ink > 0 && (this.ink -= dt) <= 0) {
      this.ink = 0;
      this.inkImmune = IRIS.inkImmune;
    }
    if (this.links > 0 && (this.linkT -= dt) <= 0) this.links = 0;
    for (let i = 0; i < this.ruleCd.length; i++) this.ruleCd[i] = Math.max(0, this.ruleCd[i] - dt);

    if (this.down > 0) {
      this.down -= dt;
      if (this.down <= 0) {
        this.down = 0;
        this.hp = this.stats.maxHp * IRIS.reviveHp;
      }
      return [];
    }
    const alive = this.host.targets().some((t) => t.hp > 0);
    const perS = this.stats.regen + this.stats.maxHp * (this.stats.regenPct ?? 0);
    this.hp = Math.min(this.stats.maxHp, this.hp + perS * (alive ? 1 : IRIS.restMul) * dt);

    if (this.talents.has('filet') && this.filetCd <= 0 && ctx.gaspardHpRatio < IT.filetHp) {
      const near = this.inRange(ctx, 'mousse').filter((t) => t.x - t.radius - ctx.heroX < 2.5);
      if (near.length) {
        this.filetCd = IT.filetCd;
        for (const t of near) this.engine.apply(t.id, 'mousse', { atk: this.stats.atk });
      }
    }

    this.cool -= dt;
    if (this.cool > 0 || !this.chain.length) return [];

    let role: Role | null = null;
    let onGaspard = false;
    let forced: { sauce: SauceId; i: number } | null = null;
    const all = this.inRange(ctx, 'piquante');
    this.rules.forEach((r, i) => {
      if (!checkIris(r.cond, ctx, all)) return;
      if (r.act.kind === 'target') role ??= r.act.role;
      else if (r.act.kind === 'gaspard') onGaspard = true;
      else if (!forced && this.ruleCd[i] <= 0) forced = { sauce: r.act.sauce, i };
    });

    // La sauce suivante ; si tout le monde la porte déjà, on passe à celle d'après.
    const rule = forced as { sauce: SauceId; i: number } | null;
    const n = this.chain.length;
    let sauce = rule?.sauce ?? this.chain[this.at % n];
    let step = 1;
    if (!rule && !(sauce === 'piquante' && this.talents.has('braise'))) {
      for (let k = 0; k < n; k++) {
        const s = this.chain[(this.at + k) % n];
        const list = this.inRange(ctx, s);
        if (!list.length || list.some((t) => !this.engine.posed(t.id).includes(s))) {
          sauce = s;
          step = k + 1;
          break;
        }
      }
    }
    const target = this.choose(sauce, this.inRange(ctx, sauce), ctx, role, onGaspard);
    if (!target) return [];

    if (rule) this.ruleCd[rule.i] = RULE_COOLDOWN;
    else this.at += step;
    this.focus = target.id;
    this.hand = this.hand === 'g' ? 'd' : 'g';
    const tuned = tunedSauce(sauce, this.levelOf(sauce));
    let dur = (tuned.cadence / this.stats.rate) * this.haste * (1 + IRIS.linkSlow * this.links);
    if (this.quick) {
      dur *= IT.quickShot;
      this.quick = false;
    }
    this.cool += dur;
    if (this.cool < 0) this.cool = dur;
    const miss = this.ink > 0 && this.rng() < IRIS.inkMiss;
    const crit = !miss && this.ink <= 0 && this.rng() < this.stats.crit;

    // La mousse savonne l'encre, le gras fait glisser les nouilles : les siennes et celles de Gaspard.
    if (sauce === 'mousse') {
      this.ink = 0;
      if (ctx.gaspardInked) this.host.cleanInk();
    }
    if (sauce === 'grasse') {
      if (this.links > 0) this.links--;
      if (ctx.gaspardLinks > 0) this.host.cutLinks(1);
    }
    return [{ sauce, targetId: target.id, hand: this.hand, dur, crit, miss, rule: !!rule }];
  }

  /** Le jet arrive. */
  impact(s: IrisShot): void {
    if (s.miss) return;
    const tuned = tunedSauce(s.sauce, this.levelOf(s.sauce));
    this.onHit(s.sauce);
    this.engine.shoot(s.targetId, s.sauce, {
      atk: this.stats.atk, dmg: tuned.dmg, duration: tuned.duration, potency: tuned.potency,
      critMul: s.crit ? this.stats.critMul : 1,
    });
  }
}

// --- Capacités ----------------------------------------------------------------------

export type IrisAbilityId = 'doubleDose' | 'nappage' | 'bouillon' | 'paravent' | 'chaine';

export interface IrisAbilityDef {
  id: IrisAbilityId;
  name: string;
  cooldown: number;
  duration: number;
  /** Stage atteint (record) qui la débloque. */
  unlockStage: number;
  desc: string;
  lines: string[];
}

export const IRIS_TUNING = {
  doubleRate: 0.65,
  /** Bouillon : secondes de Récupération rendues à chacun (PV fixes). */
  bouillonS: 18,
  blockS: 5,
};

export const IRIS_ABILITIES: IrisAbilityDef[] = [
  {
    id: 'doubleDose', name: 'Double dose', cooldown: 32, duration: 8, unlockStage: 14,
    desc: '8 s : les deux pistolets tirent une fois et demie plus vite.',
    lines: ['Je double la dose ! Pour la science !', 'Les deux mains ! J’en ai deux, autant en profiter !'],
  },
  {
    id: 'nappage', name: 'Grand nappage', cooldown: 30, duration: 0, unlockStage: 14,
    desc: 'Nappe tous les ennemis à portée avec la sauce suivante de la chaîne.',
    lines: ['Nappage intégral ! Personne ne sort sec !', 'Une louche pour tout le monde.'],
  },
  {
    id: 'chaine', name: 'Réaction en chaîne !', cooldown: 60, duration: 0, unlockStage: 15,
    desc: 'Vide les deux pistolets en tournoyant : tout ce qui est posé réagit d’un coup.',
    lines: ['RÉACTION EN CHAÎNE !', 'Cahier, stylo, reculez : j’expérimente !'],
  },
  {
    id: 'bouillon', name: 'Bouillon de secours', cooldown: 45, duration: 0, unlockStage: 16,
    desc: 'Une tasse pour chacun : PV rendus selon la Récupération.',
    lines: ['Bois. C’est chaud. C’est salé. C’est médical.', 'Bouillon ! Dosé au millilitre !'],
  },
  {
    id: 'paravent', name: 'Paravent de mousse', cooldown: 38, duration: 5, unlockStage: 18,
    desc: '5 s : la mousse arrête les projectiles, gonfle les ennemis proches et savonne encre et nouilles.',
    lines: ['Derrière la mousse, tout le monde !', 'Un mur de bulles. Très solide. Pendant cinq secondes.'],
  },
];

export class IrisAbilities {
  auto = true;
  readonly cd: Record<IrisAbilityId, number> = { doubleDose: 0, nappage: 0, bouillon: 0, paravent: 0, chaine: 0 };
  readonly left: Record<IrisAbilityId, number> = { doubleDose: 0, nappage: 0, bouillon: 0, paravent: 0, chaine: 0 };
  reached = 14;
  private ctx: IrisContext | null = null;
  private autoT = 0;

  constructor(private iris: IrisBrain) {
    iris.abilities = this;
  }

  unlocked(a: IrisAbilityDef): boolean {
    return this.reached >= a.unlockStage;
  }

  hasten(s: number): void {
    for (const a of IRIS_ABILITIES) this.cd[a.id] = Math.max(0, this.cd[a.id] - s);
  }

  /** Changement de stage ou KO de Gaspard : les effets s'arrêtent, les recharges restent. */
  clear(): void {
    for (const a of IRIS_ABILITIES) this.left[a.id] = 0;
    this.iris.haste = 1;
  }

  use(id: IrisAbilityId): boolean {
    const a = IRIS_ABILITIES.find((x) => x.id === id)!;
    const iris = this.iris;
    const ctx = this.ctx;
    if (!ctx || !this.unlocked(a) || this.cd[id] > 0 || iris.isDown) return false;
    const next = iris.chain[0];
    const list = iris.inRange(ctx, 'piquante');
    if (id === 'doubleDose') iris.haste = IRIS_TUNING.doubleRate;
    else if (id === 'nappage') {
      if (!list.length || !next) return false;
      for (const t of list) iris.engine.apply(t.id, next, { atk: iris.stats.atk, potency: tunedSauce(next, iris.levelOf(next)).potency });
    } else if (id === 'chaine') {
      if (!list.length) return false;
      iris.engine.detonate(iris.stats.atk);
    } else if (id === 'bouillon') {
      if (ctx.gaspardHpRatio >= 0.999 && iris.hp >= iris.stats.maxHp) return false;
      iris.host.healGaspard(ctx.gaspardRegen * IRIS_TUNING.bouillonS);
      iris.heal(iris.stats.regen * IRIS_TUNING.bouillonS);
    } else {
      iris.host.blockShots(IRIS_TUNING.blockS);
      iris.host.cleanInk();
      iris.host.cutLinks(IRIS.linkMax);
      iris.wash();
      for (const t of list) if (t.x - t.radius - ctx.heroX < 2.5) iris.engine.apply(t.id, 'mousse', { atk: iris.stats.atk });
    }
    this.cd[id] = a.cooldown;
    this.left[id] = a.duration;
    return true;
  }

  private autoCast(ctx: IrisContext): void {
    const list = this.iris.inRange(ctx, 'piquante');
    const boss = list.some((t) => t.role === 'caid');
    if (ctx.gaspardHpRatio < 0.45) this.use('bouillon');
    if (boss || list.length >= 3) {
      this.use('doubleDose');
      this.use('nappage');
    }
    if (ctx.gaspardInked || ctx.gaspardLinks >= 2 || (ctx.gaspardHpRatio < 0.3 && list.some((t) => t.role === 'tireur'))) this.use('paravent');
    // L'ultime attend qu'il y ait de quoi faire réagir.
    const sauced = list.filter((t) => this.iris.engine.posed(t.id).length).length;
    if (sauced >= 3 || (boss && sauced >= 1)) this.use('chaine');
  }

  update(dt: number, ctx: IrisContext): void {
    this.ctx = ctx;
    for (const a of IRIS_ABILITIES) {
      this.cd[a.id] = Math.max(0, this.cd[a.id] - dt);
      if (this.left[a.id] > 0) {
        this.left[a.id] = Math.max(0, this.left[a.id] - dt);
        if (this.left[a.id] === 0 && a.id === 'doubleDose') this.iris.haste = 1;
      }
    }
    if (this.auto && (this.autoT -= dt) <= 0) {
      this.autoT = 0.3;
      this.autoCast(ctx);
    }
  }
}

// --- Chaîne recommandée --------------------------------------------------------------

export interface SauceRecommendation {
  chain: SauceId[];
  /** Réactions par boucle, et dont à plein effet. */
  reactions: number;
  full: number;
  /** Gain estimé sur la chaîne actuelle (0,25 = +25 %). */
  gain: number;
}

/** Valeur, en multiples de l'attaque d'Iris, d'une seconde sans que l'ennemi agisse. */
const CONTROL_VALUE = 0.6;
/** Dégâts par seconde de Gaspard sur une cible, en multiples de l'attaque d'Iris. */
const GASPARD_DPS = 2.4;

/** Banc d'essai déterministe d'une chaîne : un caïd et trois petits, 30 s. */
function rate(chain: SauceId[], xp: SauceMasteryXp, talents: readonly IrisTalentId[]): { score: number; reactions: number; full: number } {
  const roles: [Role, IngType, number][] = [['caid', 'proteine', 1.6], ['costaud', 'legume', 3], ['sbire', 'glucide', 2.4], ['sbire', 'fruit', 3.8]];
  const list: ReactionTarget[] = roles.map(([role, ing, x], i) => ({ id: i, role, ing, x, z: i === 0 ? 0 : (i - 2) * 0.8, radius: 0.5, hp: 1e9, maxHp: 1e9 }));
  let dmg = 0;
  let control = 0;
  let reactions = 0;
  let full = 0;
  const host: IrisHost = {
    targets: () => list,
    damage: (_, n) => (dmg += n),
    breakShell: () => {},
    stun: (_, s) => (control += s),
    emit: (ev) => {
      if (ev.type !== 'reaction') return;
      reactions++;
      if (ev.full) full++;
    },
    healGaspard: () => {},
    cleanInk: () => {},
    cutLinks: () => {},
    blockShots: () => {},
    hastenGaspard: () => {},
  };
  const iris = new IrisBrain(host, () => 0.99);
  iris.setStats({ maxHp: 100, atk: 100, rate: 1, crit: 0, critMul: 2, regen: 1 });
  iris.chain = chain;
  iris.setTalents(talents);
  iris.levelOf = (s) => sauceLevel(xp, s);
  const ctx: IrisContext = { heroX: 0, heroZ: 0, gaspardTarget: 0, gaspardHpRatio: 1, gaspardInked: false, gaspardLinks: 0, nextHeavy: false, gaspardRegen: 1 };
  const dt = 0.1;
  let blow = 0;
  for (let k = 0; k < 300; k++) {
    for (const s of iris.update(dt, ctx)) iris.impact(s);
    // Gaspard frappe la première cible : un coup lourd sur deux.
    if (k % 10 === 9) {
      const tags = ++blow % 2 ? ['lourd'] : ['rapide'];
      const bonus = iris.engine.mods(0).critBonus;
      dmg += (iris.gaspardHit(0, { tags }) * (1 + bonus) - 1) * GASPARD_DPS * 100;
    }
    for (const t of list) {
      const m = iris.engine.mods(t.id);
      control += ((1 - m.attack) + (1 - m.move) * 0.3) * dt;
      dmg += (1 - m.guardKeep) * (t.role === 'costaud' || t.role === 'caid' ? 0.2 : 0) * GASPARD_DPS * 100 * dt;
    }
  }
  return { score: dmg + control * CONTROL_VALUE * 100, reactions: (reactions * chain.length) / Math.max(1, iris['at']), full: (full * chain.length) / Math.max(1, iris['at']) };
}

/** La meilleure chaîne avec les sauces connues (tous les ordres sont essayés : 1 920 au plus). */
export function recommendSauces(
  known: readonly SauceId[], slots: number, xp: SauceMasteryXp, current: readonly SauceId[], talents: readonly IrisTalentId[] = [],
): SauceRecommendation {
  const max = Math.min(slots, known.length, MAX_CHAIN);
  const min = Math.min(MIN_CHAIN, max);
  const base = uniqueSauceChain(current, known, slots);
  const before = rate(base, xp, talents);
  let best = before;
  let chain = base;
  const walk = (c: SauceId[]): void => {
    if (c.length >= min) {
      const r = rate(c, xp, talents);
      if (r.score > best.score * 1.005) {
        best = r;
        chain = c;
      }
    }
    if (c.length >= max) return;
    for (const s of known) if (!c.includes(s)) walk([...c, s]);
  };
  for (const s of known) walk([s]);
  return { chain, reactions: Math.round(best.reactions * 10) / 10, full: Math.round(best.full * 10) / 10, gain: best.score / before.score - 1 };
}
