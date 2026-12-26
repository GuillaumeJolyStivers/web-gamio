// Talents, par héros : trois spécialisations qui changent la façon de jouer. Ici : les deux
// arbres, les points (d'où ils viennent) et les règles de l'arbre (prérequis, rangs, choix
// exclusifs, sommet). Les effets d'origine sont branchés dans combat.ts, les autres sont
// décrits en données (talent-effects.ts). Redistribution gratuite, conservés à la fermeture.
// Ils ne sont pas payés en étoiles : la Carte du chef (prestige.ts) est à part.

import type { HeroId } from '../content/cosmetics';
import { IRIS_TALENTS, type IrisTalentId } from './talents-iris';
import { GASPARD_TALENTS, type TalentId } from './talents-gaspard';
import { NOE_TALENTS, type NoeTalentId } from './talents-noe';
import { SLOT_NAMES, type Branch as AnyBranch, type Talent as AnyTalent } from './talents-layout';
import { TalentRuntime, describe, type Active } from './talent-effects';
import { masteryOf, type MasteryXp } from './mastery';
import { regionBoss } from './prestige';
import { fmt } from './economy';
import type { Cleared } from './versions';

export type { TalentId } from './talents-gaspard';
export type AnyTalentId = TalentId | IrisTalentId | NoeTalentId;
/** Les héros qui ont un arbre. */
export type TalentHero = HeroId | 'noe';
export type Talent = AnyTalent<AnyTalentId>;
export type Branch = AnyBranch<AnyTalentId>;

/** Réglages chiffrés, lus par combat.ts : un seul endroit à retoucher. */
export const T = {
  brokenS: 3, // désossage : durée de la garde brisée
  /** Garde fendue : part de la réduction qui reste aux coups non lourds. */
  brokenGuard: 0.85,
  heavyCritMul: 0.2,
  billotBonus: 1.08,
  cleave: 0.25, // découpe en chaîne : part des dégâts sur le voisin
  notchBonus: 0.04,
  notchMax: 2,
  billotEvery: 3,
  billotMult: 1.1,
  billotStun: 1,
  quickRate: 1.05,
  cutBonus: 0.015,
  cutMax: 3,
  fanReach: 1.1,
  window: 4,
  seriesBonus: 0.02,
  seriesMax: 3,
  hasten: 1,
  slicesEvery: 3,
  slicesDmg: 0.2,
  /** Part des dégâts sur une cible gagnée par « En éventail » ou « Bélier ». */
  extraTarget: 0.12,
  leatherReduc: 0.2,
  leatherBase: 0.08,
  leatherS: 3,
  /** Tête dure : un coup sur `headEvery` étourdit (un coup de corps compte double). */
  headEvery: 6,
  headStunS: 0.8,
  ramDmg: 1.15,
  dazed: 1.1,
  /** Soins, en secondes de Récupération. */
  breathS: 2,
  bouncerS: 40,
  bouncerStun: 2,
};

export const TALENT_TREES: Record<TalentHero, Branch[]> = { gaspard: GASPARD_TALENTS as Branch[], iris: IRIS_TALENTS as Branch[], noe: NOE_TALENTS as Branch[] };

export const talentsOf = (hero: TalentHero): Talent[] => TALENT_TREES[hero].flatMap((b) => b.talents);

export const TALENT_BY_ID = Object.fromEntries([...talentsOf('gaspard'), ...talentsOf('iris'), ...talentsOf('noe')].map((x) => [x.id, x])) as Record<AnyTalentId, Talent>;

/** Rang de chaque talent pris : un talent à rangs figure autant de fois qu'il a de rangs. */
export function ranksOf<Id extends AnyTalentId = AnyTalentId>(ids: readonly Id[]): Map<Id, number> {
  const out = new Map<Id, number>();
  for (const id of ids) out.set(id, (out.get(id) ?? 0) + 1);
  return out;
}

/** Les talents décrits en données, avec leur rang (moteur d'effets). */
export function activeTalents(ids: readonly AnyTalentId[]): Active[] {
  return [...ranksOf(ids)].flatMap(([id, rank]) => {
    const x = TALENT_BY_ID[id];
    return x && x.fx.length ? [{ name: x.name, rank, fx: x.fx }] : [];
  });
}

/** Les effets permanents d'une liste de talents (comparaison de builds, fiche des statistiques). */
export function tkOf(ids: readonly AnyTalentId[]): TalentRuntime {
  const tk = new TalentRuntime();
  tk.set(activeTalents(ids));
  return tk;
}

/** Texte d'un talent au rang voulu : `{n}` devient les PV rendus par n secondes de Récupération. */
export const effectText = (x: Talent, regen: number, rank = 1): string =>
  (x.fx.length ? describe(x.fx, Math.max(1, rank)) : x.effect).replace(/\{(\d+)\}/g, (_, s) => fmt(Math.max(1, Math.round(regen * Number(s)))));

// --- Points -------------------------------------------------------------------

/** Somme des niveaux de maîtrise gagnés (tous coups connus) donnant un point. */
export const MASTERY_POINTS = [4, 10, 18, 28, 40, 55, 70, 90, 110, 135, 160, 190, 220, 260];
/** Iris n'a que six sauces (54 niveaux au plus). */
export const IRIS_MASTERY_POINTS = [4, 10, 18, 23, 28, 34, 40, 45, 50, 54];

/** `moves` et `mastery` : les coups de Gaspard, ou les sauces d'Iris. */
export function masteryLevels(moves: readonly string[], mastery: MasteryXp | Partial<Record<string, number>>): number {
  // Toute la maîtrise acquise compte, même d'un coup à recuisiner (Grande Tournée).
  const xp = mastery as Partial<Record<string, number>>;
  const all = new Set<string>([...moves, ...Object.keys(xp)]);
  return [...all].reduce((n, m) => n + masteryOf(xp[m] ?? 0).level - 1, 0);
}

/** La progression qui donne des points, telle que la sauvegarde la garde. */
export interface Feats {
  won?: readonly string[];
  caids?: readonly string[];
  bestStage?: number;
  prestiges?: number;
  grands?: number;
  totalKills?: number;
  /** Étapes libérées en ce moment, et le maximum jamais atteint (survit à la Grande Tournée). */
  cleared?: Cleared;
  honors?: Cleared;
}

/** Le meilleur des deux tableaux d'étapes libérées. */
export function mergeHonors(a: Cleared = [], b: Cleared = []): Cleared {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, r) => {
    const x = a[r] ?? [];
    const y = b[r] ?? [];
    return Array.from({ length: Math.max(x.length, y.length) }, (_, v) => Math.max(x[v] ?? 0, y[v] ?? 0));
  });
}

/** Points par caïd battu dans une version : 1 en V2 et V3, un demi en V4 et V5, un quart ensuite. */
const versionWorth = (version: number): number => (version <= 3 ? 1 : version <= 5 ? 0.5 : 0.25);

export function versionPoints(f: Feats): number {
  let n = 0;
  for (const row of mergeHonors(f.cleared, f.honors)) row.forEach((steps, i) => i > 0 && (n += steps * versionWorth(i + 1)));
  return Math.floor(n);
}

/** Objectifs marquants : ce qu'il faut atteindre, combien de points. */
export const FEATS: { label: string; points: number; done: (f: Feats) => boolean }[] = [
  ...[0, 1].map((r) => ({
    label: r ? 'Libérer l’izakaya' : 'Libérer le bistrot', points: 2,
    done: (f: Feats) => !!f.won?.includes(regionBoss(r)) || !!f.caids?.includes(regionBoss(r)),
  })),
  ...[[20, 1], [39, 1], [52, 1], [78, 1]].map(([n, points]) => ({ label: `Atteindre le niveau ${n}`, points, done: (f: Feats) => (f.bestStage ?? 0) >= n })),
  ...[[1000, 1], [5000, 1], [20000, 1], [50000, 1]].map(([n, points]) => ({ label: `Vaincre ${n.toLocaleString('fr-FR')} ennemis`, points, done: (f: Feats) => (f.totalKills ?? 0) >= n })),
  ...[1, 3, 6, 10].map((n) => ({ label: n > 1 ? `Fermer le restaurant ${n} fois` : 'Fermer le restaurant une fois', points: 1, done: (f: Feats) => (f.prestiges ?? 0) >= n })),
  ...[1, 2, 3].map((n) => ({ label: n > 1 ? `Faire ${n} Grandes Tournées` : 'Faire une Grande Tournée', points: 2, done: (f: Feats) => (f.grands ?? 0) >= n })),
];

export interface Points {
  total: number;
  spent: number;
  free: number;
  fromCaids: number;
  fromVersions: number;
  fromMastery: number;
  fromFeats: number;
  /** Niveaux de maîtrise gagnés et palier suivant (0 : plus de palier). */
  levels: number;
  next: number;
  masterySteps: number;
  /** Objectifs pas encore atteints, les prochains d'abord. */
  todo: { label: string; points: number }[];
}

export function costOf(ids: readonly AnyTalentId[]): number {
  return ids.reduce((n, id) => n + (TALENT_BY_ID[id]?.cost ?? 0), 0);
}

/** `caids` : nombre de caïds différents déjà battus ; `feats` : le reste de la progression. */
export function pointsFor(
  caids: number, moves: readonly string[], mastery: MasteryXp | Partial<Record<string, number>>, taken: readonly AnyTalentId[],
  hero: TalentHero = 'gaspard', feats: Feats = {},
): Points {
  const levels = masteryLevels(moves, mastery);
  const steps = hero === 'iris' ? IRIS_MASTERY_POINTS : MASTERY_POINTS;
  const fromMastery = steps.filter((p) => levels >= p).length;
  const fromVersions = versionPoints(feats);
  const fromFeats = FEATS.reduce((n, x) => n + (x.done(feats) ? x.points : 0), 0);
  const total = caids + fromVersions + fromMastery + fromFeats;
  const spent = costOf(taken);
  return {
    total, spent, free: total - spent, fromCaids: caids, fromVersions, fromMastery, fromFeats, levels,
    next: steps.find((p) => levels < p) ?? 0, masterySteps: steps.length,
    todo: FEATS.filter((x) => !x.done(feats)).map(({ label, points }) => ({ label, points })),
  };
}

// --- Règles de l'arbre --------------------------------------------------------

export const branchOf = (id: AnyTalentId, hero: TalentHero): Branch | undefined => TALENT_TREES[hero].find((b) => b.talents.some((t) => t.id === id));

/** Points dépensés dans une branche, sans compter `skip`. */
export function spentIn(b: Branch, ranks: ReadonlyMap<AnyTalentId, number>, skip?: AnyTalentId): number {
  return b.talents.reduce((n, t) => n + (t.id === skip ? 0 : (ranks.get(t.id) ?? 0) * t.cost), 0);
}

/** Ce qui empêche le premier rang, hors prix : `null` si rien. */
export function blockedBy(x: Talent, ranks: ReadonlyMap<AnyTalentId, number>, hero: TalentHero): 'exclu' | 'bloque' | null {
  if (x.excl && talentsOf(hero).some((o) => o.id !== x.id && o.excl === x.excl && ranks.get(o.id))) return 'exclu';
  if (x.req.length && !x.req.some((id) => ranks.get(id))) return 'bloque';
  if (x.gate && spentIn(branchOf(x.id, hero)!, ranks, x.id) < x.gate) return 'bloque';
  return null;
}

/**
 * Ne garde que des talents connus, dans la limite de leurs rangs, avec leurs prérequis (tous
 * reliés à une racine), un seul choix par groupe exclusif, et dans le budget.
 */
export function validTalents<T extends AnyTalentId = TalentId>(ids: readonly unknown[], budget: number, hero: TalentHero = 'gaspard'): T[] {
  const want = ranksOf(ids as readonly AnyTalentId[]);
  const got = new Map<AnyTalentId, number>();
  const out: T[] = [];
  let left = budget;
  const all = talentsOf(hero);
  for (let more = true; more; ) {
    more = false;
    for (const x of all) {
      const max = Math.min(x.ranks, want.get(x.id) ?? 0);
      while ((got.get(x.id) ?? 0) < max && x.cost <= left && !blockedBy(x, got, hero)) {
        got.set(x.id, (got.get(x.id) ?? 0) + 1);
        out.push(x.id as T);
        left -= x.cost;
        more = true;
      }
    }
  }
  return out;
}

export type TalentState = 'pris' | 'libre' | 'cher' | 'bloque' | 'exclu';

/** « libre » : un rang de plus est possible ; « pris » : talent pris, rien à ajouter pour l'instant. */
export function talentState(id: AnyTalentId, taken: readonly AnyTalentId[], free: number, hero: TalentHero = 'gaspard'): TalentState {
  const x = talentsOf(hero).find((t) => t.id === id);
  if (!x) return 'bloque';
  const ranks = ranksOf(taken);
  const rank = ranks.get(id) ?? 0;
  if (rank >= x.ranks) return 'pris';
  const why = rank ? null : blockedBy(x, ranks, hero);
  if (why) return why;
  return x.cost <= free ? 'libre' : rank ? 'pris' : 'cher';
}

/** Retire un rang (gratuit), et tous les talents qui ne tiennent plus sans lui. */
export function removeTalent<T extends AnyTalentId>(id: AnyTalentId, taken: readonly T[], hero: TalentHero = 'gaspard'): T[] {
  const i = taken.lastIndexOf(id as T);
  if (i < 0) return [...taken];
  return validTalents<T>(taken.filter((_, k) => k !== i), Infinity, hero);
}

/**
 * Répartition conseillée : d'abord la colonne vertébrale (les talents d'origine, les plus
 * solides) de la branche choisie puis de ses voisines, ensuite tout le reste de la branche
 * choisie, puis des autres. Les rangs sont pris un à un.
 */
const SPINE: [string, number][] = [['s1', 1], ['s2', 1], ['s3', 1], ['s4', 1], ['s5', 1], ['s6', 1]];
const ADVICE: [string, number][] = [
  ['a', 2], ['b', 2], ['d', 1], ['e', 1], ['a', 4], ['M2', 1], ['b', 4], ['k', 1], ['a', 5], ['b', 5], ['g', 1], ['h', 1], ['l', 1],
  ['i', 3], ['j', 3], ['C', 1], ['z', 5], ['c', 4], ['S', 1], ['f', 4], ['m', 3], ['n', 3], ['D', 1], ['M3', 1], ['S', 1],
];
export function suggestTalents(hero: TalentHero, branch: number, budget: number): AnyTalentId[] {
  const trees = TALENT_TREES[hero];
  const order = [branch, ...trees.map((_, i) => i).filter((i) => i !== branch).sort((a, b) => Math.abs(a - branch) - Math.abs(b - branch))];
  const steps = [...order.map((i) => [i, SPINE] as const), ...order.map((i) => [i, ADVICE] as const)];
  let out: AnyTalentId[] = [];
  for (const [bi, list] of steps) {
    for (const [slot, target] of list) {
      const id = trees[bi].talents[SLOT_NAMES.indexOf(slot)].id;
      for (let r = out.filter((x) => x === id).length; r < target; r++) {
        const next = validTalents<AnyTalentId>([...out, id], budget, hero);
        if (next.length <= out.length) break;
        out = next;
      }
    }
  }
  return out;
}
