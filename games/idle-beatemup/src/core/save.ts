// Sauvegarde locale versionnée. Clés préfixées web-gamio:<slug>: (CLAUDE.md).

import { emptyLevels, type Levels } from '../game/economy';
import { DEFAULT_CHAIN, STARTING_MOVES, type AttackMove } from '../game/moves';
import type { GearSlot, Item } from '../game/gear';
import type { Tree } from '../game/prestige';
import type { Rule } from '../game/rules';

export const SLUG = 'idle-beatemup';
const KEY_SAVE = `web-gamio:${SLUG}:save`;
const KEY_BEST = `web-gamio:${SLUG}:best`;

export const SAVE_VERSION = 1;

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
  /** Ingrédients (id d'ennemi → quantité), coups connus, chaîne et emplacements. */
  ingredients: Record<string, number>;
  moves: AttackMove[];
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
  return { v: SAVE_VERSION, bestStage: 0, prestiges: 0, stage: 1, autoAdvance: true, coins: 0, levels: emptyLevels(), coinRate: 0, killRate: 0, totalKills: 0, totalCoins: 0, ingredients: {}, moves: [...STARTING_MOVES], chain: [...DEFAULT_CHAIN], slots: 3, items: [], equipped: {}, nextItemId: 1, stars: 0, starsTotal: 0, tree: {}, runBest: 1, rules: [], muted: true, lastSeen: Date.now() };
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

/** Point d'entrée des migrations futures : on complète avec les valeurs par défaut. */
function migrate(data: Partial<SaveData>): SaveData {
  const base = defaultSave();
  return { ...base, ...data, levels: { ...base.levels, ...(data.levels ?? {}) }, v: SAVE_VERSION };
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
