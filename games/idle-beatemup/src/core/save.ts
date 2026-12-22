// Sauvegarde locale versionnée. Clés préfixées web-gamio:<slug>: (CLAUDE.md).
// Tout ce qui est relu (stockage ou texte importé) passe par `sanitizeSave` : types
// vérifiés, valeurs bornées, identifiants connus, aucun balisage dans les textes.

import { UPGRADES, emptyLevels, type Levels } from '../game/economy';
import { ALL_MOVES, DEFAULT_CHAIN, MAX_SLOTS, STARTING_MOVES, type AttackMove } from '../game/moves';
import { FAMILY_SHEET, KILL_SHEETS, cleanMoves, ensureStarting, uniqueChain } from '../game/collection';
import { convertLarder, emptyLarder, type Larder } from '../game/ingredients';
import type { MasteryXp } from '../game/mastery';
import { AFFIX_LABEL, KNIVES, RARITY, SLOTS, type Affix, type GearSlot, type Item } from '../game/gear';
import { NODE_BY_ID, type NodeId, type Tree } from '../game/prestige';
import { CONDITIONS, TARGET_ROLES, type Rule } from '../game/rules';
import { STEP_IDS, type GuideState } from '../game/guide';

export const SLUG = 'idle-beatemup';
export const KEY_SAVE = `web-gamio:${SLUG}:save`;
export const KEY_BEST = `web-gamio:${SLUG}:best`;

export const SAVE_VERSION = 3;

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
  /** Rythme mesuré en jeu (par seconde de combat à ×1), base des gains hors ligne. */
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
  /** Réglages (depuis la v3) : vitesse du combat et volumes (0 à 1). */
  speed: 1 | 2;
  volSfx: number;
  volMusic: number;
  /** Prise en main progressive (depuis la v3). */
  guide: GuideState;
  /** Horodatage de la dernière sauvegarde (ms), pour les gains hors ligne. */
  lastSeen: number;
}

export function defaultSave(): SaveData {
  return {
    v: SAVE_VERSION, bestStage: 0, prestiges: 0, stage: 1, autoAdvance: true, coins: 0, levels: emptyLevels(), coinRate: 0, killRate: 0,
    totalKills: 0, totalCoins: 0, ingredients: emptyLarder(), moves: [...STARTING_MOVES], sheets: [], mastery: {}, chain: [...DEFAULT_CHAIN],
    slots: 3, items: [], equipped: {}, nextItemId: 1, stars: 0, starsTotal: 0, tree: {}, runBest: 1, rules: [], muted: true,
    speed: 1, volSfx: 1, volMusic: 1, guide: { seen: [], off: false }, lastSeen: Date.now(),
  };
}

export function storage(): Storage | null {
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
    return sanitizeSave(JSON.parse(raw), false);
  } catch {
    return defaultSave();
  }
}

// --- Validation -----------------------------------------------------------------

export class SaveError extends Error {}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Stage maximal accepté : au-delà, les multiplicateurs de difficulté débordent. */
const MAX_STAGE = 1500;

/**
 * Reconstruit une sauvegarde sûre à partir de données quelconques, et migre les
 * anciennes versions. `strict` (import) : un champ présent mais mal formé fait tout
 * refuser ; sinon (stockage local) il reprend sa valeur par défaut.
 */
export function sanitizeSave(raw: unknown, strict: boolean): SaveData {
  const base = defaultSave();
  const bad = (what: string): void => {
    if (strict) throw new SaveError(`Champ invalide : ${what}.`);
  };
  if (!isObj(raw)) throw new SaveError('Ce n’est pas une sauvegarde.');
  const d = raw;
  const version = d.v ?? 1;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) throw new SaveError('Version de sauvegarde illisible.');
  if (strict && version > SAVE_VERSION) throw new SaveError('Sauvegarde d’une version plus récente du jeu.');
  if (strict && (d.levels === undefined || d.stage === undefined || d.coins === undefined)) throw new SaveError('Sauvegarde incomplète.');

  const num = (value: unknown, def: number, what: string, min = 0, max = Number.MAX_VALUE): number => {
    if (value === undefined) return def;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      bad(what);
      return def;
    }
    return Math.min(max, Math.max(min, value));
  };
  const int = (value: unknown, def: number, what: string, min = 0, max = Number.MAX_SAFE_INTEGER) => Math.floor(num(value, def, what, min, max));
  const bool = (value: unknown, def: boolean, what: string): boolean => {
    if (value === undefined) return def;
    if (typeof value !== 'boolean') {
      bad(what);
      return def;
    }
    return value;
  };
  const obj = (value: unknown, what: string): Record<string, unknown> => {
    if (value === undefined) return {};
    if (!isObj(value)) {
      bad(what);
      return {};
    }
    return value;
  };
  const list = (value: unknown, what: string): unknown[] => {
    if (value === undefined) return [];
    if (!Array.isArray(value) || value.length > 500) {
      bad(what);
      return [];
    }
    return value;
  };
  const text = (value: unknown, what: string): string => {
    if (typeof value !== 'string') {
      bad(what);
      return '';
    }
    // eslint-disable-next-line no-control-regex
    return value.replace(/[<>\u0000-\u001f]/g, '').slice(0, 200);
  };

  const out = defaultSave();
  out.bestStage = int(d.bestStage, 0, 'bestStage', 0, MAX_STAGE);
  out.prestiges = int(d.prestiges, 0, 'prestiges');
  out.stage = int(d.stage, 1, 'stage', 1, MAX_STAGE);
  out.runBest = int(d.runBest, 1, 'runBest', 1, MAX_STAGE);
  out.autoAdvance = bool(d.autoAdvance, true, 'autoAdvance');
  out.coins = num(d.coins, 0, 'coins');
  out.coinRate = num(d.coinRate, 0, 'coinRate');
  out.killRate = num(d.killRate, 0, 'killRate');
  out.totalKills = num(d.totalKills, 0, 'totalKills');
  out.totalCoins = num(d.totalCoins, 0, 'totalCoins');
  const levels = obj(d.levels, 'levels');
  for (const u of UPGRADES) out.levels[u.id] = int(levels[u.id], 0, `levels.${u.id}`, 0, u.max ?? 5000);

  // Ingrédients : par type, ou par ennemi dans les très anciennes sauvegardes.
  const larder: Record<string, number> = {};
  for (const [k, n] of Object.entries(obj(d.ingredients, 'ingredients'))) larder[k] = num(n, 0, 'ingredients');
  out.ingredients = { ...emptyLarder(), ...convertLarder(larder) };

  out.moves = ensureStarting(list(d.moves, 'moves'));
  out.sheets = cleanMoves(list(d.sheets, 'sheets'));
  const mastery = obj(d.mastery, 'mastery');
  for (const m of ALL_MOVES) if (mastery[m] !== undefined) out.mastery[m] = num(mastery[m], 0, `mastery.${m}`);
  out.slots = int(d.slots, 3, 'slots', 3, MAX_SLOTS);
  const chain = d.chain === undefined ? [...DEFAULT_CHAIN] : (list(d.chain, 'chain') as AttackMove[]);
  out.chain = uniqueChain(chain, out.moves, out.slots);

  const ids = new Set<number>();
  for (const value of list(d.items, 'items')) {
    const it = obj(value, 'items');
    const slot = it.slot as GearSlot;
    const id = int(it.id, -1, 'items.id', -1);
    const rarity = int(it.rarity, -1, 'items.rarity', -1);
    const itemBase = int(it.base, -1, 'items.base', -1);
    const color = it.color;
    const affixes: Affix[] = [];
    for (const a of list(it.affixes, 'items.affixes')) {
      const af = obj(a, 'items.affixes');
      if (typeof af.k !== 'string' || !Object.hasOwn(AFFIX_LABEL, af.k)) bad('items.affixes');
      else affixes.push({ k: af.k as Affix['k'], v: num(af.v, 0, 'items.affixes', 0, 1000) });
    }
    if (
      !SLOTS.includes(slot) || id < 0 || ids.has(id) || rarity < 0 || rarity >= RARITY.length || itemBase < 0 ||
      (slot === 'couteau' && itemBase >= KNIVES.length) || typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color) || !affixes.length
    ) {
      bad('items');
      continue;
    }
    ids.add(id);
    out.items.push({
      id, slot, base: itemBase, rarity, color, affixes,
      ilvl: int(it.ilvl, 1, 'items.ilvl', 1, MAX_STAGE),
      name: text(it.name, 'items.name'),
      desc: text(it.desc, 'items.desc'),
      isNew: bool(it.isNew, false, 'items.isNew'),
    });
  }
  const equipped = obj(d.equipped, 'equipped');
  for (const sl of SLOTS) {
    const id = equipped[sl];
    if (id === undefined) continue;
    if (out.items.some((i) => i.id === id && i.slot === sl)) out.equipped[sl] = id as number;
    else bad('equipped');
  }
  out.nextItemId = Math.max(int(d.nextItemId, 1, 'nextItemId', 1), ...out.items.map((i) => i.id + 1));

  out.stars = int(d.stars, 0, 'stars');
  out.starsTotal = int(d.starsTotal, 0, 'starsTotal');
  const tree = obj(d.tree, 'tree');
  for (const id of Object.keys(NODE_BY_ID) as NodeId[]) if (tree[id] !== undefined) out.tree[id] = int(tree[id], 0, `tree.${id}`, 0, NODE_BY_ID[id].max);

  out.rules = list(d.rules, 'rules').slice(0, 8).map((value) => {
    if (value === null) return null;
    const r = obj(value, 'rules');
    const act = obj(r.act, 'rules.act');
    const cond = CONDITIONS.find((c) => c.id === r.cond)?.id;
    if (cond && act.kind === 'move' && ALL_MOVES.includes(act.move as AttackMove)) return { cond, act: { kind: 'move', move: act.move as AttackMove } };
    const role = TARGET_ROLES.find((t) => t.role === act.role)?.role;
    if (cond && act.kind === 'target' && role) return { cond, act: { kind: 'target', role } };
    bad('rules');
    return null;
  });

  out.muted = bool(d.muted, true, 'muted');
  out.speed = d.speed === 2 ? 2 : 1;
  out.volSfx = num(d.volSfx, 1, 'volSfx', 0, 1);
  out.volMusic = num(d.volMusic, 1, 'volMusic', 0, 1);
  if (d.guide === undefined) {
    // v1, v2 → v3 : une partie déjà lancée voit tout, sans présentations.
    out.guide.off = out.bestStage >= 1 || out.totalKills >= 40 || out.prestiges > 0 || Object.values(out.levels).some((n) => n > 0);
  } else {
    const g = obj(d.guide, 'guide');
    out.guide.off = bool(g.off, false, 'guide.off');
    out.guide.seen = STEP_IDS.filter((s) => list(g.seen, 'guide.seen').includes(s));
  }
  out.lastSeen = num(d.lastSeen, base.lastSeen, 'lastSeen', 0, base.lastSeen);

  // v1 → v2 : les caïds déjà vaincus et les KO déjà faits donnent leurs fiches.
  if (version < 2) {
    const earned = [
      ...FAMILY_SHEET.filter((_, i) => out.bestStage >= i + 1).map((f) => f[1]),
      ...KILL_SHEETS.filter(([, n]) => out.totalKills >= n).map(([m]) => m),
    ];
    out.sheets = cleanMoves([...out.sheets, ...earned]);
  }
  return out;
}

// --- Écriture -----------------------------------------------------------------

let frozen = false;

/** Avant un import ou un effacement : plus rien n'écrit jusqu'au rechargement. */
export function freezeSaves(): void {
  frozen = true;
}

export function savesFrozen(): boolean {
  return frozen;
}

export function writeSave(data: SaveData): void {
  if (frozen) return;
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
