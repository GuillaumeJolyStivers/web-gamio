// Sauvegarde locale versionnée. Clés préfixées web-gamio:<slug>: (CLAUDE.md).

import { emptyLevels, type Levels } from '../game/economy';
import { DEFAULT_CHAIN, MAX_SLOTS, STARTING_MOVES, type AttackMove } from '../game/moves';
import { FAMILY_SHEET, KILL_SHEETS, cleanMoves, ensureStarting, uniqueChain } from '../game/collection';
import { convertLarder, emptyLarder, type Larder } from '../game/ingredients';
import type { MasteryXp } from '../game/mastery';
import type { GearSlot, Item } from '../game/gear';
import type { Tree } from '../game/prestige';
import type { Rule } from '../game/rules';

export const SLUG = 'idle-beatemup';
const KEY_SAVE = `web-gamio:${SLUG}:save`;
const KEY_BEST = `web-gamio:${SLUG}:best`;

export const SAVE_VERSION = 2;

export interface SaveData {
  v: number;
  /** Stage le plus avancé jamais atteint (le « meilleur score » d'un idle). */
  bestStage: number;
  prestiges: number;
  /** Stage en cours et mode d'avancée (farm si false). */
  stage: number;
  autoAdvance: boolean;
  coins: number;
  levels: Levels;
  /** Rythme mesuré en jeu (par seconde), base des gains hors ligne. */
  coinRate: number;
  killRate: number;
  totalKills: number;
  totalCoins: number;
  /** Ingrédients par type, coups cuisinés, chaîne et emplacements. */
  ingredients: Larder;
  moves: AttackMove[];
  /** Fiches-recettes obtenues et expérience de maîtrise par coup (depuis la v2). */
  sheets: AttackMove[];
  mastery: MasteryXp;
  chain: AttackMove[];
  slots: number;
  /** Équipement : objets possédés, objet porté par emplacement. */
  items: Item[];
  equipped: Partial<Record<GearSlot, number>>;
  nextItemId: number;
  /** Prestige : étoiles à dépenser, total gagné, carte du chef, meilleur stage de la partie. */
  stars: number;
  starsTotal: number;
  tree: Tree;
  runBest: number;
  /** Règles « si… alors… » (null = emplacement vide). */
  rules: (Rule | null)[];
  muted: boolean;
  /** Horodatage de la dernière sauvegarde (ms), pour les gains hors ligne. */
  lastSeen: number;
}

export function defaultSave(): SaveData {
  return { v: SAVE_VERSION, bestStage: 0, prestiges: 0, stage: 1, autoAdvance: true, coins: 0, levels: emptyLevels(), coinRate: 0, killRate: 0, totalKills: 0, totalCoins: 0, ingredients: emptyLarder(), moves: [...STARTING_MOVES], sheets: [], mastery: {}, chain: [...DEFAULT_CHAIN], slots: 3, items: [], equipped: {}, nextItemId: 1, stars: 0, starsTotal: 0, tree: {}, runBest: 1, rules: [], muted: true, lastSeen: Date.now() };
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // stockage bloqué (navigation privée stricte, iframe…)
  }
}

export function loadSave(): SaveData {
  const raw = storage()?.getItem(KEY_SAVE);
  if (!raw) return defaultSave();
  try {
    const data = JSON.parse(raw) as Partial<SaveData>;
    return migrate(data);
  } catch {
    return defaultSave();
  }
}

/** Point d'entrée des migrations : on complète avec les valeurs par défaut. */
function migrate(data: Partial<SaveData>): SaveData {
  const base = defaultSave();
  const out: SaveData = { ...base, ...data, levels: { ...base.levels, ...(data.levels ?? {}) }, v: SAVE_VERSION };
  out.ingredients = { ...emptyLarder(), ...convertLarder(out.ingredients ?? {}) };
  out.moves = ensureStarting(out.moves);
  out.sheets = cleanMoves(out.sheets);
  out.mastery = out.mastery ?? {};
  out.slots = Math.min(MAX_SLOTS, Math.max(3, Number(out.slots) || 3));
  out.chain = uniqueChain(asChain(out.chain), out.moves, out.slots);
  // v1 → v2 : les caïds déjà vaincus et les KO déjà faits donnent leurs fiches.
  if ((data.v ?? 1) < 2) {
    const earned = [
      ...FAMILY_SHEET.filter((_, i) => out.bestStage >= i + 1).map((f) => f[1]),
      ...KILL_SHEETS.filter(([, n]) => out.totalKills >= n).map(([m]) => m),
    ];
    out.sheets = cleanMoves([...out.sheets, ...earned]);
  }
  return out;
}

/** La chaîne garde ses doublons à ce stade : `uniqueChain` les remplace. */
function asChain(chain: unknown): AttackMove[] {
  return Array.isArray(chain) ? (chain as AttackMove[]) : [...DEFAULT_CHAIN];
}

export function writeSave(data: SaveData): void {
  data.lastSeen = Date.now();
  const s = storage();
  if (!s) return;
  try {
    s.setItem(KEY_SAVE, JSON.stringify(data));
    const best = Number(s.getItem(KEY_BEST) ?? 0);
    if (data.bestStage > best) s.setItem(KEY_BEST, String(data.bestStage));
  } catch {
    /* quota plein : on ignore, la partie continue */
  }
}
