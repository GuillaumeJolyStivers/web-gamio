// Sauvegarde locale versionnée. Clés préfixées web-gamio:<slug>: (CLAUDE.md).
// Tout ce qui est relu (stockage ou texte importé) passe par `sanitizeSave` : types
// vérifiés, valeurs bornées, identifiants connus, aucun balisage dans les textes.

import { MAX_VERSION, STEPS, entryStage, fromLinear, openVersion, placeOf, stageAt, type Cleared } from '../game/versions';
import { REGIONS, isRegionFree } from '../game/waves';
import { CONSIGNES, NOE } from '../game/noe-contrat';
import { GESTE_NOE } from '../game/gestes';
import { IRIS_UPGRADES, NOE_UPGRADES, UPGRADES, emptyLevels, type Levels } from '../game/economy';
import { ALL_MOVES, DEFAULT_CHAIN, MAX_SLOTS, STARTING_MOVES, type AttackMove } from '../game/moves';
import { FAMILY_SHEET, KILL_SHEETS, cleanMoves, ensureStarting, uniqueChain } from '../game/collection';
import { convertLarder, emptyLarder, type Larder } from '../game/ingredients';
import type { MasteryXp } from '../game/mastery';
import { AFFIX_LABEL, ALL_SLOTS, IRIS_ONLY, IRIS_SLOTS, NOE_ONLY, NOE_SLOTS, RARITY, SLOTS, baseCount, isIrisSlot, isNoeSlot, type Affix, type GearSlot, type Item } from '../game/gear';
import { NODE_BY_ID, PERK_IDS, regionCaids, type NodeId, type PerkId, type Tree } from '../game/prestige';
import { CONDITIONS, TARGET_ROLES, type Rule } from '../game/rules';
import { STEP_IDS, type GuideState } from '../game/guide';
import {
  CAIDS_REGION1, COSMETICS, COSMETIC_BY_ID, DEFAULT_ATTITUDES, sanitizeAttitudes, sanitizeChoice, unlocked,
} from '../content/cosmetics';
import {
  BARS, BUILD_NAME_MAX, BUILD_SLOTS, caidsBeaten, defaultIrisProfile, defaultNoeProfile, defaultProfile, grantSauceSheets, progressOf, rememberLooks, snapshot,
  type Build, type HeroProfile, type IrisBuild, type IrisProfile, type NoeBuild, type NoeProfile, type Profiles,
} from '../game/profile';
import { IRIS_COSMETICS, IRIS_COSMETIC_BY_ID, irisUnlocked as cosmeticOpen, sanitizeIrisChoice } from '../content/cosmetics-iris';
import { partirNoe } from '../game/noe-carriere';
import { NOE_COSMETIC_BY_ID } from '../content/cosmetics-noe';
import { IRIS_TONE_IDS } from '../content/lines-iris';
import { MAX_CHAIN, MIN_CHAIN, REACTION_IDS, SAUCE_IDS, STARTING_SAUCES, uniqueSauceChain, type SauceId } from '../game/sauces';
import { IRIS_CONDITIONS, type IrisRule } from '../game/iris';
import type { Formes } from '../game/formes';
import type { IrisTalentId } from '../game/talents-iris';
import { TALENT_BY_ID, TALENT_TREES, mergeHonors, pointsFor, validTalents, type AnyTalentId, type TalentId } from '../game/talents';
import { TONE_IDS } from '../game/lines';

export const SLUG = 'idle-beatemup';
export const KEY_SAVE = `web-gamio:${SLUG}:save`;
export const KEY_BEST = `web-gamio:${SLUG}:best`;

export const SAVE_VERSION = 6;

export interface SaveData {
  v: number;
  /** Niveau le plus haut jamais battu (le « meilleur score » d'un idle). */
  bestStage: number;
  prestiges: number;
  /** Stage en cours (un lieu, game/versions.ts) et mode d'avancée (farm si false). */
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
  /** Prestige : étoiles à dépenser, total gagné, carte du chef, meilleur niveau de la partie. */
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
  /** Vestiaire (depuis la v4) : fiche de chaque héros, looks trouvés, caïds battus, nouveautés déjà vues. */
  heroes: Profiles;
  looks: string[];
  caids: string[];
  seen: string[];
  /** Grande Tournée (depuis la v5) : caïds vaincus depuis la dernière (régions libérées),
   * Tournées faites et secrets de maison pris. `caids`, eux, ne se perdent jamais. */
  won: string[];
  grands: number;
  /** Droit à la Grande Tournée acquis avant la Cambuse (deux restaurants libérés) : valable une fois. */
  tourDue: boolean;
  perks: PerkId[];
  /** Stages libérés par restaurant et par version. La Fermeture les garde, la Grande Tournée les efface. */
  cleared: Cleared;
  /** Le maximum jamais libéré (la Grande Tournée ne l'efface pas) : points de talent. */
  honors: Cleared;
  /** « Le commis » achète (interrupteur du panneau Améliorer). */
  commisOn: boolean;
  /** Horodatage de la dernière sauvegarde (ms), pour les gains hors ligne. */
  lastSeen: number;
}

export function defaultSave(): SaveData {
  return {
    v: SAVE_VERSION, bestStage: 0, prestiges: 0, stage: 1, autoAdvance: true, coins: 0, levels: emptyLevels(), coinRate: 0, killRate: 0,
    totalKills: 0, totalCoins: 0, ingredients: emptyLarder(), moves: [...STARTING_MOVES], sheets: [], mastery: {}, chain: [...DEFAULT_CHAIN],
    slots: 3, items: [], equipped: {}, nextItemId: 1, stars: 0, starsTotal: 0, tree: {}, runBest: 1, rules: [], muted: true,
    speed: 1, volSfx: 1, volMusic: 1, guide: { seen: [], off: false },
    heroes: { gaspard: defaultProfile(), iris: defaultIrisProfile(), noe: defaultNoeProfile() }, looks: [], caids: [], seen: [], won: [], grands: 0, tourDue: false, perks: [], cleared: [], honors: [], commisOn: true, lastSeen: Date.now(),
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

/** Niveau maximal accepté : au-delà, les multiplicateurs de difficulté débordent. */
const MAX_LEVEL = 1500;
/** Avant les versions, `stage` comptait des tours des deux restaurants d'alors (26 stages). */
const LEGACY_STAGES = 2 * STEPS;
/** Numéro de stage maximal (dernière version). */
const MAX_STAGE = stageAt(REGIONS.length - 1, MAX_VERSION, STEPS);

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
  out.bestStage = int(d.bestStage, 0, 'bestStage', 0, MAX_LEVEL);
  out.prestiges = int(d.prestiges, 0, 'prestiges');
  out.stage = int(d.stage, 1, 'stage', 1, MAX_STAGE);
  out.runBest = int(d.runBest, 1, 'runBest', 1, MAX_LEVEL);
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
      // Les bonus propres à Iris ne vont que sur ses objets.
      if (typeof af.k !== 'string' || !Object.hasOwn(AFFIX_LABEL, af.k) || (!isIrisSlot(String(slot)) && IRIS_ONLY.includes(af.k as Affix['k'])) || (!isNoeSlot(String(slot)) && NOE_ONLY.includes(af.k as Affix['k']))) bad('items.affixes');
      else affixes.push({ k: af.k as Affix['k'], v: num(af.v, 0, 'items.affixes', 0, 1000) });
    }
    if (
      !ALL_SLOTS.includes(slot) || id < 0 || ids.has(id) || rarity < 0 || rarity >= RARITY.length || itemBase < 0 ||
      itemBase >= baseCount(slot) || typeof color !== 'string' || !/^#[0-9a-f]{6}$/i.test(color) || !affixes.length
    ) {
      bad('items');
      continue;
    }
    ids.add(id);
    out.items.push({
      id, slot, base: itemBase, rarity, color, affixes,
      ilvl: int(it.ilvl, 1, 'items.ilvl', 1, MAX_LEVEL),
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

  const rules = (value: unknown, what: string): (Rule | null)[] =>
    list(value, what).slice(0, 8).map((raw) => {
      if (raw === null) return null;
      const r = obj(raw, what);
      const act = obj(r.act, `${what}.act`);
      const cond = CONDITIONS.find((c) => c.id === r.cond)?.id;
      if (cond && act.kind === 'move' && ALL_MOVES.includes(act.move as AttackMove)) return { cond, act: { kind: 'move', move: act.move as AttackMove } };
      const role = TARGET_ROLES.find((t) => t.role === act.role)?.role;
      if (cond && act.kind === 'target' && role) return { cond, act: { kind: 'target', role } };
      bad(what);
      return null;
    });
  out.rules = rules(d.rules, 'rules');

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

  // --- Vestiaire (v4) -----------------------------------------------------------
  /** Liste d'identifiants connus ; en import, un intrus fait tout refuser. */
  const ids4 = (value: unknown, what: string, known: (x: string) => boolean): string[] => {
    const raw = value === undefined ? [] : Array.isArray(value) && value.length <= 500 ? value : (bad(what), []);
    const ok = raw.filter((x): x is string => typeof x === 'string' && known(x));
    if (ok.length !== raw.length) bad(what);
    return [...new Set(ok)];
  };
  const caidIds = REGIONS.flatMap((r) => r.families.map((f) => f.roster.caid.id));
  out.caids = ids4(d.caids, 'caids', (x) => caidIds.includes(x));
  out.looks = ids4(d.looks, 'looks', (x) => /^((couteau|bandana|tablier|pistolets|lunettes|manteau|paire|harnais|chaussures):\d{1,2}|rarete:[0-4]|(couleur|teinte-iris|teinte-noe):#[0-9a-f]{6})$/.test(x));
  for (const it of out.items) rememberLooks(out, it);
  out.seen = ids4(d.seen, 'seen', (x) => Object.hasOwn(COSMETIC_BY_ID, x) || Object.hasOwn(IRIS_COSMETIC_BY_ID, x) || Object.hasOwn(NOE_COSMETIC_BY_ID, x) || BARS.some((b) => b.id === x));

  /** Talents relus : identifiants connus du héros, les rangs sont des répétitions. */
  const talentList = <Id extends AnyTalentId>(value: unknown, what: string, hero: 'gaspard' | 'iris'): Id[] => {
    const raw = value === undefined ? [] : Array.isArray(value) && value.length <= 500 ? value : (bad(what), []);
    const ok = raw.filter((x): x is Id => typeof x === 'string' && TALENT_TREES[hero].some((b) => b.talents.some((t) => t.id === x)));
    if (ok.length !== raw.length) bad(what);
    return ok;
  };
  const talents = (value: unknown, what: string): TalentId[] => talentList<TalentId>(value, what, 'gaspard');
  /** Objets retenus par un build : identifiant et nom. */
  const buildGear = (value: unknown, slots: GearSlot[]): Build['equipped'] => {
    const equippedRefs: Build['equipped'] = {};
    const eq = obj(value, 'builds.equipped');
    for (const sl of slots) {
      if (eq[sl] === undefined) continue;
      const ref = obj(eq[sl], 'builds.equipped');
      const id = int(ref.id, -1, 'builds.equipped.id', -1);
      if (id < 0) bad('builds.equipped');
      else equippedRefs[sl] = { id, name: text(ref.name, 'builds.equipped.name') };
    }
    return equippedRefs;
  };
  const build = (value: unknown, i: number): Build | null => {
    if (value === null || value === undefined) return null;
    const b = obj(value, 'builds');
    if (!isObj(value)) return null;
    const equippedRefs = buildGear(b.equipped, SLOTS);
    const moves = list(b.chain, 'builds.chain').slice(0, MAX_SLOTS);
    const chainOk = moves.filter((m): m is AttackMove => ALL_MOVES.includes(m as AttackMove));
    if (chainOk.length !== moves.length) bad('builds.chain');
    return {
      name: text(b.name, 'builds.name').trim().slice(0, BUILD_NAME_MAX) || `Build ${i + 1}`,
      chain: [...new Set(chainOk)],
      equipped: equippedRefs,
      rules: rules(b.rules, 'builds.rules'),
      talents: talents(b.talents, 'builds.talents'),
    };
  };
  const profile = (value: unknown): HeroProfile => {
    const h = obj(value, 'heroes');
    const p = defaultProfile();
    p.talents = talents(h.talents, 'talents');
    const builds = list(h.builds, 'builds');
    p.builds = Array.from({ length: BUILD_SLOTS }, (_, i) => build(builds[i], i));
    // Apparence et attitudes : identifiants connus seulement (content/cosmetics).
    const look = obj(h.look, 'look');
    p.look = sanitizeChoice(look);
    if (Object.keys(p.look).length !== Object.keys(look).length) bad('look');
    const attitudes = obj(h.attitudes, 'attitudes');
    p.attitudes = sanitizeAttitudes(attitudes);
    for (const [k, v] of Object.entries(attitudes)) if (p.attitudes[k as keyof typeof p.attitudes] !== v) bad('attitudes');
    if (h.tone !== undefined) {
      const tone = TONE_IDS.find((t) => t === h.tone);
      if (tone) p.tone = tone;
      else bad('tone');
    }
    if (h.bar !== undefined) {
      if (BARS.some((b) => b.id === `barre:${String(h.bar)}`)) p.bar = String(h.bar);
      else bad('bar');
    }
    return p;
  };
  // --- Iris (v6) : absente des anciennes sauvegardes, elle prend ses valeurs de départ.
  const irisRules = (value: unknown, what: string): (IrisRule | null)[] =>
    list(value, what).slice(0, 8).map((raw) => {
      if (raw === null) return null;
      const r = obj(raw, what);
      const act = obj(r.act, `${what}.act`);
      const cond = IRIS_CONDITIONS.find((c) => c.id === r.cond)?.id;
      if (cond && act.kind === 'gaspard') return { cond, act: { kind: 'gaspard' } };
      if (cond && act.kind === 'sauce' && SAUCE_IDS.includes(act.sauce as SauceId)) return { cond, act: { kind: 'sauce', sauce: act.sauce as SauceId } };
      const role = TARGET_ROLES.find((t) => t.role === act.role)?.role;
      if (cond && act.kind === 'target' && role) return { cond, act: { kind: 'target', role } };
      bad(what);
      return null;
    });
  /** Formes choisies : seulement des secondes formes cuisinées. */
  const formes = (value: unknown, cooked: readonly SauceId[], what: string): Formes => {
    const out: Formes = {};
    for (const [k, v] of Object.entries(obj(value, what))) {
      if (v === 2 && cooked.includes(k as SauceId)) out[k as SauceId] = 2;
      else bad(what);
    }
    return out;
  };
  const irisProfile = (value: unknown): IrisProfile => {
    const h = obj(value, 'heroes.iris');
    const p = defaultIrisProfile();
    const sauceList = (v: unknown, what: string) => ids4(v, what, (x) => SAUCE_IDS.includes(x as SauceId)) as SauceId[];
    p.sauces = [...new Set([...STARTING_SAUCES, ...sauceList(h.sauces, 'iris.sauces')])];
    p.sheets = sauceList(h.sheets, 'iris.sheets');
    const xp = obj(h.mastery, 'iris.mastery');
    for (const s of SAUCE_IDS) if (xp[s] !== undefined) p.mastery[s] = num(xp[s], 0, `iris.mastery.${s}`);
    p.slots = int(h.slots, MIN_CHAIN, 'iris.slots', MIN_CHAIN, MAX_CHAIN);
    if (h.chain !== undefined) p.chain = uniqueSauceChain(sauceList(h.chain, 'iris.chain'), p.sauces, p.slots);
    const herTalents = (v: unknown, what: string): IrisTalentId[] => talentList<IrisTalentId>(v, what, 'iris');
    p.talents = herTalents(h.talents, 'iris.talents');
    const builds = list(h.builds, 'iris.builds');
    p.builds = Array.from({ length: BUILD_SLOTS }, (_, i): IrisBuild | null => {
      if (builds[i] === null || builds[i] === undefined) return null;
      const b = obj(builds[i], 'iris.builds');
      if (!isObj(builds[i])) return null;
      return {
        name: text(b.name, 'iris.builds.name').trim().slice(0, BUILD_NAME_MAX) || `Build ${i + 1}`,
        chain: sauceList(b.chain, 'iris.builds.chain').slice(0, MAX_CHAIN),
        rules: irisRules(b.rules, 'iris.builds.rules'),
        talents: herTalents(b.talents, 'iris.builds.talents'),
        equipped: buildGear(b.equipped, IRIS_SLOTS),
      };
    });
    const look = obj(h.look, 'iris.look');
    p.look = sanitizeIrisChoice(look);
    if (Object.keys(p.look).length !== Object.keys(look).length) bad('iris.look');
    const attitudes = obj(h.attitudes, 'iris.attitudes');
    for (const [k, v] of Object.entries(attitudes)) {
      if ((k === 'victoire' || k === 'provocation' || k === 'repos') && typeof v === 'string' && Object.hasOwn(IRIS_COSMETIC_BY_ID, v) && IRIS_COSMETIC_BY_ID[v].category === k) p.attitudes[k] = v;
      else bad('iris.attitudes');
    }
    if (h.tone !== undefined) {
      const tone = IRIS_TONE_IDS.find((t) => t === h.tone);
      if (tone) p.tone = tone;
      else bad('iris.tone');
    }
    if (h.bar !== undefined) {
      if (BARS.some((b) => b.id === `barre:${String(h.bar)}`)) p.bar = String(h.bar);
      else bad('iris.bar');
    }
    p.rules = irisRules(h.rules, 'iris.rules');
    p.reactions = ids4(h.reactions, 'iris.reactions', (x) => (REACTION_IDS as string[]).includes(x)) as IrisProfile['reactions'];
    p.read = ids4(h.read, 'iris.read', (x) => (REACTION_IDS as string[]).includes(x) || (SAUCE_IDS as string[]).includes(x));
    p.met = bool(h.met, false, 'iris.met');
    // Secondes formes (absentes d'une partie d'avant) : fiches, cuisine, formes choisies.
    p.sheets2 = sauceList(h.sheets2, 'iris.sheets2');
    p.forms2 = sauceList(h.forms2, 'iris.forms2').filter((x) => p.sauces.includes(x));
    p.form = formes(h.form, p.forms2, 'iris.form');
    builds.forEach((b, i) => {
      const kept = p.builds[i];
      if (kept && isObj(b) && b.form !== undefined) kept.form = formes(b.form, p.forms2, 'iris.builds.form');
    });
    // Ses améliorations et son équipement : absents d'une partie d'avant, elle part de zéro.
    const levels = obj(h.levels, 'iris.levels');
    for (const u of IRIS_UPGRADES) p.levels[u.id] = int(levels[u.id], 0, `iris.levels.${u.id}`, 0, u.max);
    const worn = obj(h.equipped, 'iris.equipped');
    for (const sl of IRIS_SLOTS) {
      const id = worn[sl];
      if (id === undefined) continue;
      if (out.items.some((i) => i.id === id && i.slot === sl)) p.equipped[sl] = id as number;
      else bad('iris.equipped');
    }
    return p;
  };
  // --- Noé (l'emplacement précède le héros) : absent de toutes les parties d'avant.
  const noeProfile = (value: unknown): NoeProfile => {
    const h = obj(value, 'heroes.noe');
    const p = defaultNoeProfile();
    const ID = /^[\w:#.-]{1,40}$/;
    const ids = (v: unknown, what: string): string[] => {
      const raw = list(v, what);
      const ok = raw.filter((x): x is string => typeof x === 'string' && ID.test(x));
      if (ok.length !== raw.length) bad(what);
      return ok;
    };
    const words = (v: unknown, what: string): Record<string, string> => {
      const found: Record<string, string> = {};
      for (const [k, x] of Object.entries(obj(v, what)).slice(0, 30)) {
        if (ID.test(k) && typeof x === 'string' && ID.test(x)) found[k] = x;
        else bad(what);
      }
      return found;
    };
    p.met = bool(h.met, false, 'noe.met');
    if (h.parti !== undefined) p.parti = bool(h.parti, false, 'noe.parti');
    p.gestes = [...new Set(ids(h.gestes, 'noe.gestes'))];
    p.sheets = [...new Set(ids(h.sheets ?? [], 'noe.sheets'))];
    p.slots = int(h.slots, NOE.slotsMin, 'noe.slots', NOE.slotsMin, NOE.slotsMax);
    p.chain = [...new Set(ids(h.chain, 'noe.chain'))].slice(0, p.slots);
    p.talents = ids(h.talents, 'noe.talents');
    for (const [k, v] of Object.entries(obj(h.mastery, 'noe.mastery')).slice(0, 80)) if (ID.test(k)) p.mastery[k] = num(v, 0, 'noe.mastery');
    const consigne = (v: unknown, what: string) => {
      const found = CONSIGNES.find((c) => c === v);
      if (!found && v !== undefined) bad(what);
      return found ?? 'tireurs';
    };
    p.consigne = consigne(h.consigne, 'noe.consigne');
    const builds = list(h.builds ?? [], 'noe.builds');
    p.builds = Array.from({ length: BUILD_SLOTS }, (_, i): NoeBuild | null => {
      if (builds[i] === null || builds[i] === undefined) return null;
      const b = obj(builds[i], 'noe.builds');
      if (!isObj(builds[i])) return null;
      return {
        name: text(b.name, 'noe.builds.name').trim().slice(0, BUILD_NAME_MAX) || `Build ${i + 1}`,
        chain: [...new Set(ids(b.chain, 'noe.builds.chain'))].filter((id) => Object.hasOwn(GESTE_NOE, id)).slice(0, NOE.slotsMax),
        consigne: consigne(b.consigne, 'noe.builds.consigne'),
        talents: ids(b.talents, 'noe.builds.talents'),
        equipped: buildGear(b.equipped, NOE_SLOTS),
      };
    });
    p.look = words(h.look, 'noe.look');
    p.attitudes = words(h.attitudes, 'noe.attitudes');
    if (typeof h.tone === 'string' && (h.tone === '' || ID.test(h.tone))) p.tone = h.tone;
    else if (h.tone !== undefined) bad('noe.tone');
    if (h.bar !== undefined) {
      if (BARS.some((b) => b.id === `barre:${String(h.bar)}`)) p.bar = String(h.bar);
      else bad('noe.bar');
    }
    // Ses améliorations et son équipement : absents d'une partie d'avant, il part de zéro.
    const levels = obj(h.levels, 'noe.levels');
    for (const u of NOE_UPGRADES) p.levels[u.id] = int(levels[u.id], 0, `noe.levels.${u.id}`, 0, u.max);
    const worn = obj(h.equipped, 'noe.equipped');
    for (const sl of NOE_SLOTS) {
      const id = worn[sl];
      if (id === undefined) continue;
      if (out.items.some((i) => i.id === id && i.slot === sl)) p.equipped[sl] = id as number;
      else bad('noe.equipped');
    }
    return p;
  };
  const heroes = obj(d.heroes, 'heroes');
  out.heroes = { gaspard: profile(heroes.gaspard), iris: irisProfile(heroes.iris), noe: noeProfile(heroes.noe) };
  grantSauceSheets(out);

  dropLocked(out);

  // --- Grande Tournée (v5) --------------------------------------------------------
  // Un caïd « vaincu dans ce monde » est forcément un caïd connu et déjà battu.
  // Avant la v5 : seuls ceux du bistrot se déduisent du meilleur stage (les stages 14 et
  // suivants y rejouaient le bistrot, l'izakaya reste donc à libérer).
  const proven = new Set([...out.caids, ...CAIDS_REGION1.slice(0, Math.min(out.bestStage, CAIDS_REGION1.length))]);
  out.won = d.won === undefined || version < 5
    ? CAIDS_REGION1.slice(0, Math.min(out.bestStage, CAIDS_REGION1.length))
    : ids4(d.won, 'won', (x) => proven.has(x));
  out.grands = version < 5 ? 0 : int(d.grands, 0, 'grands', 0, 999);
  const perks = version < 5 ? [] : (ids4(d.perks, 'perks', (x) => (PERK_IDS as string[]).includes(x)) as PerkId[]);
  if (perks.length > out.grands) bad('perks');
  out.perks = perks.slice(0, out.grands);
  out.commisOn = bool(d.commisOn, true, 'commisOn');

  // --- Versions des restaurants ---------------------------------------------------
  // La présence du champ suffit (pas le numéro de sauvegarde) : sans lui, c'est une
  // partie d'avant les versions, dont `stage` compte des tours de 26 stages.
  if (d.cleared === undefined) {
    out.cleared = clearedFromOld(out);
    if (out.stage > LEGACY_STAGES) {
      // Avant la V2 (izakaya jamais libéré), tout se passait au bistrot : on y reste.
      out.stage = isRegionFree(1, out.won) ? fromLinear(out.stage) : bistrotStage(out.stage);
    }
  } else out.cleared = sanitizeCleared(d.cleared, bad);
  syncFreed(out);
  // Tournée faite avant que Noé ne reparte avec Iris : il était resté seul au stage 1-1.
  if (out.grands > 0 && !out.won.includes('pot-au-feu')) partirNoe(out.heroes.noe);
  // Sans le champ, la partie date d'avant la Cambuse : deux restaurants libérés donnaient
  // droit à la Tournée, ce droit lui reste une fois.
  out.tourDue = d.tourDue === undefined ? isRegionFree(0, out.won) && isRegionFree(1, out.won) : bool(d.tourDue, false, 'tourDue');
  out.honors = mergeHonors(d.honors === undefined ? [] : sanitizeCleared(d.honors, bad), out.cleared);
  checkTalents(out, bad);
  out.stage = openStage(out.stage, out.cleared);

  // v1, v2, v3 → v4 : la partie en cours devient « Gaspard, build 1 », et rien de ce qui
  // est déjà débloqué n'est signalé comme nouveau.
  if (version < 4) {
    out.heroes.gaspard.builds[0] = snapshot(out, 'Build 1');
    const progress = progressOf(out);
    out.seen = [...COSMETICS, ...BARS].filter((c) => unlocked(c, progress)).map((c) => c.id);
  }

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

/**
 * Talents hors budget, sans prérequis ou en trop : on ne garde que ce qui tient. Le budget
 * se calcule sur la progression réelle (caïds, versions finies, maîtrise, objectifs).
 */
function checkTalents(save: SaveData, bad: (what: string) => void): void {
  const her = save.heroes.iris;
  const him = save.heroes.noe;
  const fit = <Id extends AnyTalentId>(ids: Id[], hero: 'gaspard' | 'iris' | 'noe', what: string): Id[] => {
    const moves = hero === 'iris' ? her.sauces : hero === 'noe' ? him.gestes : save.moves;
    const xp = hero === 'iris' ? her.mastery : hero === 'noe' ? him.mastery : save.mastery;
    const budget = pointsFor(caidsBeaten(save), moves, xp, [], hero, save).total;
    const ok = validTalents<Id>(ids, budget, hero);
    if (ok.length !== ids.length || ids.some((id) => !TALENT_BY_ID[id])) bad(what);
    return ok;
  };
  const g = save.heroes.gaspard;
  g.talents = fit(g.talents, 'gaspard', 'talents');
  for (const b of g.builds) if (b) b.talents = fit(b.talents, 'gaspard', 'builds.talents');
  her.talents = fit(her.talents, 'iris', 'iris.talents');
  him.talents = fit(him.talents as AnyTalentId[], 'noe', 'noe.talents');
  for (const b of her.builds) if (b) b.talents = fit(b.talents, 'iris', 'iris.builds.talents');
}

/** Stages libérés relus : 0 à 13 par version, et une version ne s'entame qu'après la précédente. */
function sanitizeCleared(value: unknown, bad: (what: string) => void): Cleared {
  if (!Array.isArray(value) || value.length > REGIONS.length) {
    bad('cleared');
    if (!Array.isArray(value)) return [];
  }
  return (value as unknown[]).slice(0, REGIONS.length).map((row) => {
    if (row === null) return []; // trou laissé par JSON.stringify
    if (!Array.isArray(row) || row.length > MAX_VERSION) {
      bad('cleared');
      return [];
    }
    const out: number[] = [];
    for (const n of row as unknown[]) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n < 0 || n > STEPS || (n > 0 && out.length > 0 && out[out.length - 1] < STEPS)) {
        bad('cleared');
        break;
      }
      out.push(n);
    }
    return out;
  });
}

/**
 * Une V1 libérée se lit à deux endroits, qui doivent s'accorder : 13 stages dans `cleared`
 * (la carte, les versions) et le boss de sa Passe dans `won` (la Grande Tournée, les looks).
 * En cas de désaccord, la progression la plus avancée l'emporte.
 */
function syncFreed(save: SaveData): void {
  for (const r of REGIONS) {
    const i = r.index;
    const boss = regionCaids(i)[STEPS - 1];
    const won = save.won.includes(boss);
    if (!won && (save.cleared[i]?.[0] ?? 0) < STEPS) continue;
    if (!won) {
      save.won.push(boss);
      if (!save.caids.includes(boss)) save.caids.push(boss);
    }
    // Les régions d'avant gardent leur place dans le tableau (pas de trou).
    for (let k = 0; k <= i; k++) save.cleared[k] ??= [];
    save.cleared[i][0] = STEPS;
  }
}

/** Même niveau qu'un ancien numéro de stage, mais au bistrot (versions successives). */
const bistrotStage = (level: number): number =>
  stageAt(0, Math.min(MAX_VERSION, Math.floor((level - 1) / STEPS) + 1), ((level - 1) % STEPS) + 1);

/**
 * Stages libérés d'une partie d'avant les versions, à partir des caïds vaincus, du stage
 * en cours et du meilleur niveau de la partie (`stage` porte encore son ancien numéro).
 */
function clearedFromOld(save: SaveData): Cleared {
  const c: Cleared = REGIONS.map(() => [0]);
  const front = Math.max(save.stage, save.runBest);
  for (const r of REGIONS) {
    const i = r.index;
    const beaten = regionCaids(i).map((id) => save.won.includes(id)).lastIndexOf(true) + 1;
    // Étapes prouvées par la position : le stage en cours et le front, s'ils sont dans ce restaurant.
    const at = [save.stage, front].filter((s) => s <= LEGACY_STAGES && placeOf(s).region === i).map((s) => placeOf(s).step - 1);
    c[i][0] = isRegionFree(i, save.won) ? STEPS : Math.max(beaten, ...at);
  }
  // Au-delà de l'izakaya (stage 27 et plus) : tous les niveaux inférieurs au front sont battus.
  if (front <= LEGACY_STAGES) {
    if (front > STEPS) c[0][0] = STEPS;
    return c;
  }
  const done = front - 1;
  const world = isRegionFree(1, save.won);
  const frontPlace = placeOf(world ? fromLinear(front) : bistrotStage(front));
  for (const r of REGIONS) {
    // Izakaya jamais libéré (partie d'avant la V2) : il reste à faire.
    if (r.index > 1 || (r.index > 0 && !world)) continue;
    const row: number[] = [];
    for (let v = 1; v <= MAX_VERSION; v++) {
      const below = (v - 1 + r.index) * STEPS;
      if (done >= below + STEPS) row.push(STEPS);
      else {
        if (frontPlace.region === r.index && frontPlace.version === v) row.push(Math.max(0, done - below));
        break;
      }
    }
    c[r.index] = row.length ? row : [0];
  }
  c[0][0] = STEPS;
  return c;
}

/** Un stage d'une version fermée (ou d'une région inconnue) revient à une entrée ouverte. */
function openStage(stage: number, c: Cleared): number {
  const p = placeOf(stage);
  if (p.region < REGIONS.length && p.version <= openVersion(c, p.region)) return stage;
  const region = p.region < REGIONS.length && openVersion(c, p.region) > 0 ? p.region : 0;
  return entryStage(c, region, openVersion(c, region));
}

/** Retire du look, des attitudes et de la barre ce qui n'est pas (ou pas encore) débloqué. */
function dropLocked(save: SaveData): void {
  const progress = progressOf(save);
  const open = (id: string) => {
    const c = COSMETIC_BY_ID[id] ?? BARS.find((b) => b.id === id);
    return !!c && unlocked(c, progress);
  };
  // Iris : mêmes verrous sur sa propre garde-robe.
  const her = save.heroes.iris;
  const herOpen = (id: string) => {
    const c = IRIS_COSMETICS.find((x) => x.id === id);
    return !!c && cosmeticOpen(c, progress);
  };
  for (const [field, value] of Object.entries(her.look) as [keyof typeof her.look, string][]) {
    if (value.startsWith('#')) continue;
    const id = value.includes(':') ? value : `${field}:${value}`;
    if (!herOpen(id)) delete her.look[field];
  }
  for (const k of ['victoire', 'provocation', 'repos'] as const) if (!herOpen(her.attitudes[k])) her.attitudes[k] = defaultIrisProfile().attitudes[k];
  if (!open(`barre:${her.bar}`)) her.bar = defaultProfile().bar;
  for (const h of [save.heroes.gaspard]) {
    for (const [field, value] of Object.entries(h.look) as [keyof typeof h.look, string][]) {
      // Couleurs de cheveux libres (#rrggbb) ; les teintes et métaux sont des pièces.
      if (value.startsWith('#')) continue;
      const id = value.includes(':') ? value : `${field}:${value}`;
      if (!open(id)) delete h.look[field];
    }
    for (const k of ['victoire', 'provocation', 'repos'] as const) if (!open(h.attitudes[k])) h.attitudes[k] = DEFAULT_ATTITUDES[k];
    if (!open(`barre:${h.bar}`)) h.bar = defaultProfile().bar;
  }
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
  data.honors = mergeHonors(data.honors, data.cleared);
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
