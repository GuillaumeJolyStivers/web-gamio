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
import { varietyMul } from './moves';
import { DMG_PER_LEVEL } from './mastery';
import type { HeroStats } from './combat';
import { BONUS_SHARE, armorReduction, sumStats, totals, type Item } from './gear';
import { irisBoost, type IrisLevels } from './economy';
import { RULE_COOLDOWN } from './rules';
import { FORMES, RF, type FormeDef, type Formes } from './formes';
import {
  DEFAULT_SAUCE_CHAIN, MAX_CHAIN, SAUCES, SAUCE_IDS, reactionFor, sauceLevel, sensitivity, tunedSauce, uniqueSauceChain,
  type ReactionId, type SauceId, type SauceMasteryXp,
} from './sauces';
import { R, SauceEngine, type GaspardHit, type ReactionHost, type Dose, type ReactionTarget, type SauceEvent } from './reactions';
import { IT, type IrisTalentId } from './talents-iris';
import { activeTalents, ranksOf } from './talents';
import { TalentRuntime } from './talent-effects';
import { withTalentStats } from './talent-stats';

export const IRIS = {
  /** Attaque d'Iris, en part de celle de Gaspard (calée pour un duo à 1,5 fois). */
  atkMul: 0.75,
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

/** Ce qu'Iris ajoute de son côté : ses améliorations et ce qu'elle porte. */
export interface IrisKit {
  levels: IrisLevels;
  worn: readonly Item[];
  /** Stage atteint dans le service en cours (bride des objets, armure). */
  cap: number;
}

export interface IrisStats extends HeroStats {
  /** Dégâts des réactions et durée des sauces en plus (0,2 = +20 %). */
  reaction: number;
  duree: number;
  /** Dégâts en plus quand la sauce vise le point faible de l'ennemi. */
  precis: number;
  /** Chance qu'un jet entame une carapace. */
  carapace: number;
  /** Secondes à terre. */
  downS: number;
}

/**
 * Statistiques d'Iris : une base commune tirée de celles de Gaspard (ses améliorations, son
 * équipement, la Carte du chef), puis son équipement à elle (valeurs fixes, puis bonus), puis
 * ses améliorations. Sans rien à elle, c'est exactement sa part de Gaspard.
 */
export function irisStats(g: HeroStats, kit?: IrisKit): IrisStats {
  const atk = g.atk * IRIS.atkMul;
  const hp = g.maxHp * IRIS.hpMul;
  if (!kit) return { ...g, atk, maxHp: Math.round(hp), reaction: 0, duree: 0, precis: 0, carapace: 0, downS: IRIS.downS };
  const t = totals([...kit.worn]);
  const f = sumStats(kit.worn, kit.cap);
  const up = irisBoost(kit.levels, IRIS.downS);
  const s = BONUS_SHARE;
  return {
    ...g,
    atk: (atk + f.atk) * (1 + s * t.atk) * up.atk,
    maxHp: Math.round((hp + f.hp) * (1 + s * t.hp) * up.hp),
    rate: (g.rate + f.rate) * (1 + t.rate) * up.rate,
    crit: Math.min(0.75, g.crit + f.crit + t.crit + up.crit),
    critMul: g.critMul + t.critMul + up.critMul,
    regen: g.regen + f.regen + up.regen,
    regenPct: (g.regenPct ?? 0) + t.regen,
    reduc: Math.min(0.5, (g.reduc ?? 0) + t.reduc + armorReduction(f.armor, kit.cap)),
    reaction: t.reaction + up.reaction,
    duree: t.duree + up.duree,
    precis: t.precis,
    carapace: t.carapace,
    downS: up.down,
  };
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
  /** Ultime mis en scène : l'hôte joue le geste puis appelle `detonate`. */
  ultimate?(detonate: () => void): void;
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
  /** Seconde forme : cibles (la principale d'abord) et nombre d'impacts (game/formes.ts). */
  forme?: 2;
  cibles?: number[];
  coups?: number;
  /** La Fontaine a changé de cible en cours de tir. */
  devie?: boolean;
}

export class IrisBrain {
  readonly engine: SauceEngine;
  stats: IrisStats = irisStats({ maxHp: 120, atk: 10, rate: 1, crit: 0.08, critMul: 2, regen: 1 });
  hp = this.stats.maxHp;
  /** Secondes avant la relève (0 : debout). */
  down = 0;
  chain: SauceId[] = [...DEFAULT_SAUCE_CHAIN];
  rules: IrisRule[] = [];
  talents: ReadonlyMap<IrisTalentId, number> = new Map();
  /** Effets des talents décrits en données (game/talent-effects.ts). */
  readonly tk = new TalentRuntime();
  /** Statistiques avant les talents : `stats` les comprend. */
  private base: IrisStats | null = null;
  /** Dernier jet arrivé (cible des effets de talents). */
  last: { sauce: SauceId; targetId: number; forme?: 2 } | null = null;
  quick = false;
  levelOf: (s: SauceId) => number = () => 1;
  /** Un tir a touché : expérience de maîtrise. */
  onHit: (s: SauceId) => void = () => {};
  /** Secondes sans tirer (geste de l'ultime). */
  hold = 0;
  /** « Double dose » : multiplicateur de la durée des tirs. */
  haste = 1;
  /** Capacités d'Iris (avancées par « Tandem »). */
  abilities: IrisAbilities | null = null;

  private ruleCd: number[] = [];
  private cool = 0.6;
  private at = 0;
  private hand: 'g' | 'd' = 'd';
  private focus: number | null = null;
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
      sauceDur: (id) => host.sauceDur?.(id) ?? 1,
      critVuln: (id) => host.critVuln?.(id) ?? 1,
      emit: (ev) => {
        this.onEvent(ev);
        host.emit(ev);
      },
    });
  }

  setStats(st: IrisStats): void {
    this.base = st;
    st = withTalentStats(st, this.tk);
    this.engine.reactionMul = 1 + st.reaction;
    const gained = st.maxHp - this.stats.maxHp;
    this.stats = st;
    if (gained > 0 && this.down <= 0) this.hp += gained;
    this.hp = Math.min(this.hp, st.maxHp);
  }

  setChain(chain: readonly SauceId[], known: readonly SauceId[] = chain, slots = MAX_CHAIN): void {
    this.chain = uniqueSauceChain(chain, known, slots);
  }

  /** Les sauces jouées sous leur seconde forme. */
  forms: Formes = {};

  setRules(rules: readonly IrisRule[]): void {
    this.rules = rules.map((r) => ({ ...r }));
    this.ruleCd = rules.map(() => 0);
  }

  setTalents(ids: readonly IrisTalentId[]): void {
    this.talents = ranksOf(ids);
    this.engine.talents = this.talents;
    this.tk.set(activeTalents(ids));
    this.engine.tk = this.tk;
    if (!this.base) return;
    const ratio = this.hp / this.stats.maxHp;
    this.setStats(this.base);
    this.hp = ratio * this.stats.maxHp;
  }

  reset(): void {
    this.engine.clear();
    this.hp = this.stats.maxHp;
    this.down = this.ink = this.inkImmune = this.links = this.linkT = this.goutezCd = this.filetCd = 0;
    this.cool = 0.6;
    this.at = 0;
    this.focus = null;
    this.quick = false;
    this.last = null;
    this.tk.clear();
    this.haste = 1;
    this.hold = 0;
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
    this.hp -= Math.max(1, Math.round(dmg * (1 - (this.stats.reduc ?? 0)) * this.tk.buffTaken));
    if (this.hp > 0) this.tk.fire('hurt');
    if (this.hp > 0) return false;
    this.hp = 0;
    this.down = this.stats.downS;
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

  /** Portée du tir de cette sauce, sous la forme choisie. */
  reach(sauce: SauceId): number {
    return this.forms[sauce] === 2 ? FORMES[sauce].range : SAUCES[sauce].range;
  }

  /** Portée de la sauce depuis sa place, `sauce` au choix (`r` : une autre portée). */
  inRange(x: IrisContext, sauce: SauceId, r = SAUCES[sauce].range): ReactionTarget[] {
    const ix = x.heroX + IRIS.offsetX;
    return this.host.targets().filter((t) => t.hp > 0 && !t.hidden && t.x - t.radius - ix < r && t.x - x.heroX > -1.5);
  }

  private onEvent(ev: SauceEvent): void {
    if (ev.type !== 'reaction') return;
    this.tk.fire('react');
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
    if (sauced) this.tk.fire('gsauce');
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
    this.engine.env.hurtHero = ctx.gaspardHpRatio < 0.5;
    this.tk.update(dt);
    if (this.tk.stat('cd')) this.abilities?.hasten(dt * this.tk.stat('cd'));
    if (ctx.gaspardHpRatio < 0.35 && this.down <= 0) this.tk.fire('lowhp');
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
    this.hold = Math.max(0, this.hold - dt);
    if (this.hold > 0 || this.cool > 0 || !this.chain.length) return [];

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
        const list = this.inRange(ctx, s, this.reach(s));
        if (!list.length || list.some((t) => !this.engine.posed(t.id).includes(s))) {
          sauce = s;
          step = k + 1;
          break;
        }
      }
    }
    let pool = this.inRange(ctx, sauce, this.reach(sauce));
    // L'Averse vise la ligne arrière, sauf si une réaction attend ailleurs.
    if (sauce === 'salee' && this.forms.salee === 2 && !role && !pool.some((t) => this.engine.wouldReact(t.id, sauce))) {
      const arriere = pool.filter((t) => t.role === 'tireur' || t.role === 'soutien');
      if (arriere.length) pool = arriere;
    }
    const target = this.choose(sauce, pool, ctx, role, onGaspard);
    if (!target) return [];

    if (rule) this.ruleCd[rule.i] = RULE_COOLDOWN;
    else this.at += step;
    this.focus = target.id;
    this.hand = this.hand === 'g' ? 'd' : 'g';
    const tuned = tunedSauce(sauce, this.levelOf(sauce));
    const second = this.forms[sauce] === 2 ? FORMES[sauce] : null;
    const cadence = second ? second.cadence * (this.levelOf(sauce) >= 10 ? 0.92 : 1) : tuned.cadence;
    let dur = (cadence / (this.stats.rate * this.tk.buffRate)) * this.haste * (1 + IRIS.linkSlow * this.links);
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
    const shot: IrisShot = { sauce, targetId: target.id, hand: this.hand, dur, crit, miss, rule: !!rule };
    if (second) {
      shot.forme = 2;
      shot.cibles = this.cibles(second, target, ctx);
      shot.coups = second.cibles === 1 ? second.dmg.length : second.dmg.length > 1 ? Math.min(second.dmg.length, shot.cibles.length) : 1;
    }
    return [shot];
  }

  /** Qui la seconde forme atteint, la cible principale en premier. */
  private cibles(f: FormeDef, main: ReactionTarget, ctx: IrisContext): number[] {
    const arriere = (t: ReactionTarget) => (t.role === 'tireur' || t.role === 'soutien' ? 1 : 0);
    const near = (t: ReactionTarget) => Math.hypot(t.x - main.x, t.z - main.z);
    let autres = this.inRange(ctx, f.sauce, f.range).filter((t) => t.id !== main.id);
    // La praline ne vise qu'elle : ses voisins sont ceux de l'instant où elle éclate.
    if (f.sauce === 'sucree') autres = [];
    else if (f.sauce === 'grasse') autres = autres.filter((t) => near(t) < RF.flaqueR + t.radius * 0.5);
    else if (f.sauce === 'cocoGivree') autres = autres.filter((t) => Math.abs(t.z - main.z) < RF.ligneZ);
    autres.sort(
      f.sauce === 'salee' ? (a, b) => arriere(b) - arriere(a) || b.x - a.x
        : f.sauce === 'mousse' || f.sauce === 'cocoGivree' ? (a, b) => a.x - b.x
          : (a, b) => near(a) - near(b),
    );
    return [main.id, ...autres.slice(0, f.cibles - 1).map((t) => t.id)];
  }

  /** Impact `k` d'une seconde forme. La sauce, la carapace, la maîtrise et les talents « à
   * chaque tir » ne comptent qu'au premier. Seule la cible principale réagit. */
  private impactForme(s: IrisShot, k: number): void {
    const f = FORMES[s.sauce];
    const tuned = tunedSauce(s.sauce, this.levelOf(s.sauce));
    const st = this.stats;
    const main = s.cibles![0];
    const find = (id: number | undefined) => this.host.targets().find((x) => x.id === id && x.hp > 0 && !x.hidden);
    // La maîtrise de la sauce vaut pour ses deux formes.
    const mastery = tuned.dmg / SAUCES[s.sauce].dmg;
    const dose = (t: ReactionTarget, i: number): Dose => ({
      atk: st.atk * varietyMul(this.chain.length),
      dmg: f.dmg[Math.min(i, f.dmg.length - 1)] * mastery * (st.precis > 0 && sensitivity(s.sauce, t.ing) > 1 ? 1 + st.precis : 1),
      duration: tuned.duration * (1 + st.duree), potency: tuned.potency,
      critMul: s.crit ? st.critMul : 1,
    });
    if (k === 0) {
      this.onHit(s.sauce);
      const t = find(main);
      if (st.carapace > 0 && t?.shell && this.rng() < st.carapace) this.host.breakShell(t.id, 1);
      this.last = { sauce: s.sauce, targetId: s.targetId, forme: 2 };
      this.tk.fire('shot');
    }

    if (s.sauce === 'piquante') {
      // Le filet passe au voisin si la cible tombe ; la sauce, elle, n'est posée qu'une fois.
      const first = find(main);
      const t = first ?? this.host.targets().filter((x) => x.hp > 0 && !x.hidden).sort((a, b) => a.x - b.x)[0];
      if (!t) return;
      if (!first) s.devie = true;
      this.engine.direct(t.id, s.sauce, dose(t, k), t.id === main);
      if (k === 0) this.engine.apply(t.id, s.sauce, dose(t, 0));
      else if (k === f.dmg.length - 1 && !s.devie) {
        this.engine.boostBurn(main, RF.fontaineBrulure);
        this.engine.tenderize(main);
      }
      return;
    }
    if (f.dmg.length > 1) {
      // Ricochet, nuage, confetti, boule : un ennemi par impact.
      const t = find(s.cibles![k]);
      if (!t) return;
      this.engine.direct(t.id, s.sauce, dose(t, k), k === 0);
      if (k === 0) this.engine.apply(t.id, s.sauce, dose(t, k));
      // La Rondelle n'a de sauce que pour ses deux premiers rebonds.
      else if (s.sauce !== 'acide' || k === 1) this.engine.coat(t.id, s.sauce, dose(t, k));
      // L'effet propre de la forme, sur chaque ennemi touché.
      if (s.sauce === 'acide') this.engine.soften(t.id);
      else if (s.sauce === 'cocoGivree') this.engine.chill(t.id);
      else if (s.sauce === 'chien') this.engine.fullBite(t.id);
      return;
    }
    const t = find(main);
    if (s.sauce === 'sucree') {
      if (t) this.engine.bomb(t.id, s.sauce, dose(t, 0), f.voisins! * mastery, RF.pralineS, RF.pralineR, f.cibles - 1);
      return;
    }
    // Flaque, averse, rideau : tous en même temps.
    const served: number[] = [];
    for (const [i, id] of s.cibles!.entries()) {
      const x = find(id);
      if (!x) continue;
      served.push(id);
      this.engine.direct(id, s.sauce, dose(x, 0), i === 0);
      if (i === 0) this.engine.apply(id, s.sauce, dose(x, 0));
      else this.engine.coat(id, s.sauce, dose(x, 0));
    }
    if (t && s.sauce === 'grasse') this.engine.layZone('flaque', t.x, t.z, RF.flaqueR, RF.flaqueS, dose(t, 0), served);
    if (t && s.sauce === 'boucanee') this.engine.layZone('rideau', t.x, t.z, RF.rideauR, RF.rideauS, dose(t, 0), served);
  }

  /** Le jet arrive (`k` : rang de l'impact d'une seconde forme). */
  impact(s: IrisShot, k = 0): void {
    if (s.miss) return;
    if (s.forme === 2) return this.impactForme(s, k);
    const tuned = tunedSauce(s.sauce, this.levelOf(s.sauce));
    this.onHit(s.sauce);
    const st = this.stats;
    const t = this.host.targets().find((x) => x.id === s.targetId);
    // « Casse-carapace » : le jet entame parfois un cran (l'acide le fait déjà de lui-même).
    if (st.carapace > 0 && t?.shell && this.rng() < st.carapace) this.host.breakShell(t.id, 1);
    this.last = { sauce: s.sauce, targetId: s.targetId };
    this.tk.fire('shot');
    this.engine.shoot(s.targetId, s.sauce, {
      // Variété : même bonus que la chaîne de Gaspard (+5 % par sauce au-delà de la 3e).
      atk: this.stats.atk * varietyMul(this.chain.length),
      dmg: tuned.dmg * (st.precis > 0 && t && sensitivity(s.sauce, t.ing) > 1 ? 1 + st.precis : 1),
      duration: tuned.duration * (1 + st.duree), potency: tuned.potency,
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
      for (const t of list) {
        const dose = tunedSauce(next, iris.levelOf(next));
        iris.engine.apply(t.id, next, { atk: iris.stats.atk, duration: dose.duration * (1 + iris.stats.duree), potency: dose.potency });
      }
    } else if (id === 'chaine') {
      if (!list.length) return false;
      const detonate = () => void iris.engine.detonate(iris.stats.atk);
      if (iris.host.ultimate) iris.host.ultimate(detonate);
      else detonate();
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
    iris.tk.fire('ability');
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
// Pas de combat simulé : chaque sauce et chaque paire de sauces voisines vaut un poids
// précalculé sur le banc d'équilibrage de toutes les boucles (dégâts et coups évités).
// Quelques millisecondes, même sur téléphone. À recalculer si les chiffres des sauces
// changent. Les talents ajoutent leur part en déroulant la boucle sur une cible.

export interface SauceRecommendation {
  chain: SauceId[];
  /** Réactions par boucle, et dont à plein effet. */
  reactions: number;
  full: number;
  /** Gain estimé sur l'apport d'Iris avec la chaîne actuelle (0,25 = +25 %). */
  gain: number;
  /** Formes conseillées : les sauces de la chaîne à tirer en seconde forme (les autres en première). */
  forms: Formes;
  /** Vrai si au moins une sauce de la chaîne devrait changer de forme. */
  formsChanged: boolean;
}

/** Table précalculée (millièmes d'apport au duo), ajustée sur le banc d'équilibrage des boucles à neuf sauces. */
const ALONE = [123, 134, 87, 80, 71, 66, 106, 17, 30];
/** Valeur d'une paire : la seconde tirée juste après la première, puis à deux tirs d'écart. */
const NEXT: number[][] = [
  [0, -22, -4, 33, -4, 6, -10, 10, -2], // piquante
  [-28, 0, 32, 2, -3, 23, -10, 5, -15], // acide
  [-2, -21, 0, -3, -2, -7, 45, -5, 0], // grasse
  [83, -19, -13, 0, -5, -9, -6, -17, -10], // sucree
  [-20, 12, -9, -4, 0, -14, -4, 2, 40], // salee
  [-26, 110, -20, -16, -16, 0, -14, -6, -9], // mousse
  [-23, -19, 19, 6, 9, 3, 0, 8, 1], // chien
  [36, -11, -3, -17, 1, -4, 2, 0, -3], // cocoGivree
  [-15, -24, 2, 3, 23, 6, 3, 4, 0], // boucanee
];
const SKIP: number[][] = [
  [0, -10, 3, 17, -7, 2, -3, 4, -1], // piquante
  [-15, 0, 15, -2, 3, 12, -3, 5, -11], // acide
  [7, -9, 0, -5, -2, -4, 24, -9, 0], // grasse
  [57, -21, -3, 0, -5, -7, -5, -6, -8], // sucree
  [-14, 24, -12, -1, 0, -8, -7, -8, 28], // salee
  [-19, 74, -10, -10, -14, 0, -7, -4, -9], // mousse
  [-19, -15, 10, 3, 8, 2, 0, 13, 3], // chien
  [24, -18, -4, -2, 0, -1, 3, 0, -1], // cocoGivree
  [-18, -21, 5, 4, 19, 6, 1, 6, 0], // boucanee
];
const LENGTH: Record<number, number> = { 3: 126, 4: 100, 5: 60, 6: 22, 7: -16, 8: -40, 9: -73 };
/** Les 168 boucles de trois sauces, mesurées une à une (indices des sauces). */
const TRIOS: Record<string, number> = { '012': 444, '013': 477, '014': 336, '015': 382, '016': 334, '017': 349, '018': 259, '021': 416, '023': 576, '024': 385, '025': 365, '026': 453, '027': 425, '028': 396, '031': 427, '032': 585, '034': 455, '035': 429, '036': 522, '037': 517, '038': 446, '041': 370, '042': 413, '043': 495, '045': 227, '046': 356, '047': 363, '048': 354, '051': 518, '052': 392, '053': 441, '054': 232, '056': 331, '057': 322, '058': 252, '061': 351, '062': 462, '063': 566, '064': 354, '065': 313, '067': 422, '068': 373, '071': 344, '072': 388, '073': 508, '074': 354, '075': 327, '076': 412, '078': 348, '081': 263, '082': 422, '083': 482, '084': 298, '085': 206, '086': 379, '087': 357, '123': 404, '124': 473, '125': 543, '126': 522, '127': 385, '128': 426, '132': 405, '134': 387, '135': 437, '136': 377, '137': 270, '138': 264, '142': 461, '143': 349, '145': 617, '146': 459, '147': 356, '148': 372, '152': 494, '153': 410, '154': 474, '156': 500, '157': 402, '158': 391, '162': 492, '163': 364, '164': 479, '165': 525, '167': 346, '168': 372, '172': 358, '173': 249, '174': 371, '175': 450, '176': 347, '178': 258, '182': 367, '183': 247, '184': 365, '185': 462, '186': 361, '187': 269, '234': 289, '235': 256, '236': 445, '237': 280, '238': 293, '243': 313, '245': 249, '246': 445, '247': 260, '248': 378, '253': 264, '254': 266, '256': 440, '257': 232, '258': 262, '263': 446, '264': 478, '265': 460, '267': 437, '268': 455, '273': 254, '274': 259, '275': 235, '276': 415, '278': 253, '283': 305, '284': 295, '285': 257, '286': 425, '287': 263, '345': 246, '346': 370, '347': 286, '348': 342, '354': 281, '356': 386, '357': 238, '358': 266, '364': 365, '365': 336, '367': 368, '368': 362, '374': 281, '375': 254, '376': 377, '378': 260, '384': 306, '385': 237, '386': 364, '387': 270, '456': 377, '457': 240, '458': 351, '465': 370, '467': 365, '468': 444, '475': 233, '476': 375, '478': 328, '485': 342, '486': 432, '487': 325, '567': 318, '568': 349, '576': 308, '578': 225, '586': 349, '587': 223, '678': 358, '687': 364 };

export interface SauceLoop {
  /** Durée mesurée (s), tirs par sauce, réactions [pleines, à demi]. */
  time: number;
  shots: Partial<Record<SauceId, number>>;
  pairs: Partial<Record<ReactionId, [number, number]>>;
  /** Tirs comptés. */
  n: number;
}

/** La boucle telle qu'elle se joue sur une seule cible. */
export function sauceLoop(chain: readonly SauceId[], xp: SauceMasteryXp = {}, talents: readonly IrisTalentId[] = []): SauceLoop {
  const out: SauceLoop = { time: 0, shots: {}, pairs: {}, n: 0 };
  const len = chain.length;
  if (!len) return out;
  const cadence = chain.map((s) => tunedSauce(s, sauceLevel(xp, s)).cadence);
  const posed: { s: SauceId; t: number }[] = [];
  const ready: Partial<Record<ReactionId, number>> = {};
  let time = 0;
  let links = 0;
  // Deux tours pour se mettre en train, six mesurés.
  for (let k = 0; k < len * 8; k++) {
    const i = k % len;
    const sauce = chain[i];
    const counted = k >= len * 2;
    time += cadence[i];
    if (counted) {
      out.time += cadence[i];
      out.shots[sauce] = (out.shots[sauce] ?? 0) + 1;
      out.n++;
    }
    let at = -1;
    let found: { id: ReactionId; full: boolean } | null = null;
    for (let j = posed.length - 1; j >= 0 && !found; j--) {
      if (posed[j].t <= time) continue;
      const r = reactionFor(posed[j].s, sauce);
      if (r && (ready[r.id] ?? 0) <= time) {
        found = r;
        at = j;
      }
    }
    let keep = true;
    if (found) {
      const full = found.full || (found.id === 'marinade' && talents.includes('marinadeExpress'));
      posed.splice(at, 1);
      ready[found.id] = time + R.cooldown;
      if (counted) (out.pairs[found.id] ??= [0, 0])[full ? 0 : 1]++;
      keep = talents.includes('liaison') && ++links % 2 === 1;
      if (found.id === 'effervescence' && talents.includes('levain')) posed.push({ s: 'mousse', t: time + SAUCES.mousse.duration });
    }
    if (keep) {
      const old = posed.findIndex((p) => p.s === sauce);
      if (old >= 0) posed.splice(old, 1);
      posed.push({ s: sauce, t: time + tunedSauce(sauce, sauceLevel(xp, sauce)).duration });
    }
    while (posed.length > R.layers) posed.shift();
  }
  return out;
}

/** Ce que les talents ajoutent à un tir ou à une réaction, pour le classement. */
const TALENT_WEIGHT: Partial<Record<IrisTalentId, Partial<Record<SauceId | ReactionId, number>>>> = {
  braise: { piquante: 1.5, huilePimentee: 1.3, boucanee: 1.08 },
  ip_espelette: { piquante: 1.03 },
  ip_artificiere: { huilePimentee: 1.16, caramelisation: 1.16, effervescence: 1.16, emulsion: 1.16 },
  ip_eruption: { huilePimentee: 1.4, caramelisation: 1.4 },
  ia_ph: { acide: 1.03 },
  ia_concentre: { acide: 1.2 },
  ia_dosage: { effervescence: 1.05, emulsion: 1.05 },
  ia_nobel: { effervescence: 1.3, emulsion: 1.3 },
  caramelCroquant: { caramelisation: 1.25 },
  grandFlambage: { huilePimentee: 1.4, caramelisation: 1.4 },
  decapant: { acide: 1.5 },
  bulles: { effervescence: 1.3 },
  geyser: { effervescence: 1.45 },
  marinadeExpress: { marinade: 1.5 },
  onctueuse: { emulsion: 1.8, cocoGivree: 1.08 },
  goutez: { chien: 1.08 },
  nappe: { grasse: 1.3, emulsion: 1.2 },
};

function sauceScore(chain: readonly SauceId[], xp: SauceMasteryXp, talents: readonly IrisTalentId[]): number {
  const n = chain.length;
  const x = chain.map((s) => SAUCE_IDS.indexOf(s));
  let v = 0;
  let trio: number | undefined;
  if (n === 3) {
    const low = x.indexOf(Math.min(...x));
    trio = TRIOS[[0, 1, 2].map((i) => x[(low + i) % 3]).join('')];
  }
  if (trio !== undefined) v = trio;
  else {
    v = LENGTH[n] ?? 0;
    for (let i = 0; i < n; i++) v += ALONE[x[i]] + (n > 1 ? NEXT[x[i]][x[(i + 1) % n]] : 0) + (n > 2 ? SKIP[x[i]][x[(i + 2) % n]] : 0);
  }
  // Maîtrise : une sauce mieux connue pèse davantage.
  for (let i = 0; i < n; i++) v += ALONE[x[i]] * DMG_PER_LEVEL * (sauceLevel(xp, chain[i]) - 1);
  // Talents : ce qu'ils ajoutent aux sauces et aux réactions que cette boucle produit vraiment.
  if (talents.length) {
    const loop = sauceLoop(chain, xp, talents);
    const more = (k: SauceId | ReactionId) => talents.reduce((m, t) => m * (TALENT_WEIGHT[t]?.[k] ?? 1), 1) - 1;
    for (const s of chain) v += ALONE[SAUCE_IDS.indexOf(s)] * more(s);
    for (const id of Object.keys(loop.pairs) as ReactionId[]) {
      const [full, half] = loop.pairs[id]!;
      // Six tours comptés ; 100 millièmes par réaction à plein effet et par tour.
      v += ((full + half / 2) / 6) * 100 * more(id);
    }
  }
  return v;
}

/** Les trois réglages de la chaîne recommandée. */
export type IrisSituation = 'caid' | 'melee' | 'defense';
export const SITUATIONS: [IrisSituation, string][] = [['caid', 'Caïd'], ['melee', 'Mêlée'], ['defense', 'Défense']];

/**
 * Les secondes formes conseillées par réglage, avec ce qu'elles apportent en combat à deux
 * (à peu près : part de dégâts en plus, ou de PV perdus en moins). Les autres sauces
 * de la chaîne restent en première forme.
 */
const FORME_GAIN: Record<IrisSituation, Partial<Record<SauceId, number>>> = {
  caid: { piquante: 0.04, cocoGivree: 0.035 },
  melee: { acide: 0.08, sucree: 0.08, chien: 0.08, piquante: 0.05 },
  defense: { boucanee: 0.09, mousse: 0.07, grasse: 0.07, cocoGivree: 0.06, acide: 0.04, salee: 0.03, chien: 0.03 },
};
/** La place que chaque sauce mérite en plus, selon le réglage (le caïd suit la table mesurée). */
const SITUATION_SAUCE: Record<IrisSituation, Partial<Record<SauceId, number>>> = {
  caid: {},
  melee: { acide: 0.06, mousse: 0.06, grasse: 0.04 },
  defense: { sucree: 0.12, mousse: 0.12, cocoGivree: 0.12, boucanee: 0.15, grasse: 0.08 },
};

const formFactor = (chain: readonly SauceId[], mode: IrisSituation, two: (s: SauceId) => boolean): number =>
  1 + chain.reduce((a, s) => a + (two(s) ? FORME_GAIN[mode][s] ?? 0 : 0), 0);
const situationFactor = (chain: readonly SauceId[], mode: IrisSituation): number =>
  1 + chain.reduce((a, s) => a + (SITUATION_SAUCE[mode][s] ?? 0), 0);

/** Au-delà, la recherche ne passe plus toutes les boucles en revue. */
const EXHAUSTIVE = 3000;
const BEAM = 120;

/**
 * La meilleure chaîne avec les sauces connues : elle remplit tous les emplacements
 * (chaque sauce de plus rapporte) ; jusqu'à six sauces, toutes les boucles sont essayées.
 */
export function recommendSauces(
  known: readonly SauceId[], slots: number, xp: SauceMasteryXp, current: readonly SauceId[], talents: readonly IrisTalentId[] = [],
  formes: { cooked: readonly SauceId[]; current: Formes } = { cooked: [], current: {} },
  mode: IrisSituation = 'caid',
): SauceRecommendation {
  const size = Math.max(1, Math.min(slots, known.length, MAX_CHAIN));
  const base = uniqueSauceChain(current, known, slots);
  // La boucle de première forme reste la base ; les formes corrigent.
  const two = (s: SauceId) => formes.cooked.includes(s) && (FORME_GAIN[mode][s] ?? 0) > 0;
  const score = (c: readonly SauceId[], t: readonly IrisTalentId[]) => sauceScore(c, xp, t) * situationFactor(c, mode) * formFactor(c, mode, two);
  const before = sauceScore(base, xp, talents) * situationFactor(base, mode) * formFactor(base, mode, (s) => !!formes.current[s]);
  let chain = base;
  let best = base.length === size ? score(base, talents) : -Infinity;
  const offer = (c: SauceId[]): void => {
    const v = score(c, talents);
    if (v > best * 1.005 || best === -Infinity) {
      best = v;
      chain = c;
    }
  };
  // Une boucle qui tourne reste la même : la première sauce est la première de ses connues.
  let count = 1;
  for (let i = 0; i < size; i++) count *= (known.length - i) / (i + 1);
  for (let i = 2; i < size; i++) count *= i;
  if (count <= EXHAUSTIVE) {
    const walk = (c: SauceId[]): void => {
      if (c.length === size) return offer(c);
      for (const s of known) if (!c.includes(s) && known.indexOf(s) > known.indexOf(c[0])) walk([...c, s]);
    };
    for (const s of known) walk([s]);
  } else {
    // Sept à neuf sauces : des dizaines de milliers de boucles. On n'en construit que les
    // plus prometteuses (table seule), puis on retouche la meilleure.
    const weigh = (c: SauceId[]) => score(c, []);
    let beam = known.map((s) => [s]);
    for (let len = 2; len <= size; len++) {
      beam = beam
        .flatMap((c) => known.filter((s) => !c.includes(s)).map((s) => [...c, s]))
        .map((c) => ({ c, v: weigh(c) }))
        .sort((a, b) => b.v - a.v)
        .slice(0, BEAM)
        .map((x) => x.c);
    }
    for (const c of beam.slice(0, talents.length ? 40 : BEAM)) offer(c);
    // Retouches : échanger deux places, ou faire entrer une sauce restée sur l'étagère.
    for (let pass = 0; pass < 4 && chain.length === size; pass++) {
      const from = chain;
      for (let i = 0; i < size; i++) {
        for (let j = i + 1; j < size; j++) {
          const c = [...from];
          [c[i], c[j]] = [c[j], c[i]];
          offer(c);
        }
        for (const s of known) if (!from.includes(s)) offer(from.map((x, k) => (k === i ? s : x)));
      }
      if (chain === from) break;
    }
  }
  const loop = sauceLoop(chain, xp, talents);
  const perLoop = (i: 0 | 1) => Object.values(loop.pairs).reduce((a, p) => a + p![i], 0) / 6;
  const forms: Formes = {};
  for (const s of chain) if (two(s)) forms[s] = 2;
  return {
    chain,
    forms,
    formsChanged: chain.some((s) => !!forms[s] !== !!formes.current[s]),
    full: Math.round(perLoop(0) * 10) / 10,
    reactions: Math.round((perLoop(0) + perLoop(1)) * 10) / 10,
    gain: before > 0 ? best / before - 1 : 0,
  };
}
