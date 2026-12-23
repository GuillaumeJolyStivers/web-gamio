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
import {
  DEFAULT_SAUCE_CHAIN, MAX_CHAIN, SAUCES, SAUCE_IDS, reactionFor, sauceLevel, sensitivity, tunedSauce, uniqueSauceChain,
  type ReactionId, type SauceId, type SauceMasteryXp,
} from './sauces';
import { R, SauceEngine, type GaspardHit, type ReactionHost, type ReactionTarget, type SauceEvent } from './reactions';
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
  last: { sauce: SauceId; targetId: number } | null = null;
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

  /** Portée de la sauce depuis sa place, `sauce` au choix. */
  inRange(x: IrisContext, sauce: SauceId): ReactionTarget[] {
    const ix = x.heroX + IRIS.offsetX;
    const r = SAUCES[sauce].range;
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
    let dur = (tuned.cadence / (this.stats.rate * this.tk.buffRate)) * this.haste * (1 + IRIS.linkSlow * this.links);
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
}

/** Table précalculée (millièmes d'apport au duo), ajustée sur le banc d'équilibrage de toutes les boucles. */
const ALONE = [107, 121, 70, 71, 45, 52];
/** Valeur d'une paire : la seconde tirée juste après la première, puis à deux tirs d'écart. */
const NEXT: number[][] = [
  [0, -17, 39, 49, 20, 17], // piquante
  [-7, 0, 49, 19, 31, 29], // acide
  [53, -1, 0, 0, 13, 5], // grasse
  [83, -6, -3, 0, 4, -6], // sucree
  [-4, 29, 3, 10, 0, 7], // salee
  [-18, 116, -17, -6, -22, 0], // mousse
];
const SKIP: number[][] = [
  [0, 5, 31, 37, 17, 16], // piquante
  [17, 0, 35, 15, 28, 27], // acide
  [42, 7, 0, 10, 3, 8], // grasse
  [55, 5, 8, 0, 4, -1], // sucree
  [-1, 40, 0, 5, 0, 1], // salee
  [-6, 64, -3, 4, -7, 0], // mousse
];
const LENGTH: Record<number, number> = { 3: 74, 4: 53, 5: 21, 6: -12 };
/** Les 40 boucles de trois sauces, mesurées une à une (indices des sauces). */
const TRIOS: Record<string, number> = { '012': 443, '021': 418, '013': 471, '031': 430, '014': 339, '041': 376, '015': 381, '051': 514, '023': 582, '032': 596, '024': 389, '042': 421, '025': 367, '052': 393, '034': 454, '043': 500, '035': 421, '053': 440, '045': 231, '054': 245, '123': 404, '132': 406, '124': 480, '142': 458, '125': 545, '152': 511, '134': 383, '143': 360, '135': 429, '153': 412, '145': 631, '154': 479, '234': 287, '243': 306, '235': 260, '253': 267, '245': 254, '254': 267, '345': 255, '354': 286 };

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
  braise: { piquante: 1.5, huilePimentee: 1.3 },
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
  onctueuse: { emulsion: 1.8 },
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

/**
 * La meilleure chaîne avec les sauces connues : elle remplit tous les emplacements
 * (chaque sauce de plus rapporte), et toutes les boucles de cette longueur sont essayées.
 */
export function recommendSauces(
  known: readonly SauceId[], slots: number, xp: SauceMasteryXp, current: readonly SauceId[], talents: readonly IrisTalentId[] = [],
): SauceRecommendation {
  const size = Math.max(1, Math.min(slots, known.length, MAX_CHAIN));
  const base = uniqueSauceChain(current, known, slots);
  const before = sauceScore(base, xp, talents);
  let chain = base;
  let best = base.length === size ? before : -Infinity;
  const walk = (c: SauceId[]): void => {
    if (c.length === size) {
      const v = sauceScore(c, xp, talents);
      if (v > best * 1.005 || best === -Infinity) {
        best = v;
        chain = c;
      }
      return;
    }
    // Une boucle qui tourne reste la même : la première sauce est la première des connues.
    for (const s of known) if (!c.includes(s) && known.indexOf(s) > known.indexOf(c[0])) walk([...c, s]);
  };
  for (const s of known) walk([s]);
  const loop = sauceLoop(chain, xp, talents);
  const perLoop = (i: 0 | 1) => Object.values(loop.pairs).reduce((a, p) => a + p![i], 0) / 6;
  return {
    chain,
    full: Math.round(perLoop(0) * 10) / 10,
    reactions: Math.round((perLoop(0) + perLoop(1)) * 10) / 10,
    gain: before > 0 ? best / before - 1 : 0,
  };
}
