// Collection de coups : fiches-recettes (caïds, trouvailles, progression), cuisine,
// leçons de maîtrise et règle « un seul exemplaire de chaque coup » dans la chaîne.

import { ALL_MOVES, DEFAULT_CHAIN, MOVES, RECIPE_BY_MOVE, STARTING_MOVES, type AttackMove } from './moves';
import { ING_TYPES, type IngType, type Larder } from './ingredients';
import { MAX_LEVEL, lessonCost, lessonXp, masteryOf, type MasteryXp } from './mastery';
import type { Role } from '../content/types';

export interface Collection {
  /** Coups cuisinés (utilisables). */
  moves: AttackMove[];
  /** Fiches-recettes possédées. */
  sheets: AttackMove[];
  mastery: MasteryXp;
  ingredients: Larder;
}

/** Fiche offerte par le caïd de chaque famille (première victoire), dans l'ordre des stages. */
export const FAMILY_SHEET: [family: string, move: AttackMove, boss: string][] = [
  ['racines', 'epaule', 'Big Ruta'],
  ['legumineuses', 'balayage', 'Don Flageolet'],
  ['ete', 'eclairHaut', 'la Cœur-de-Bœuf'],
  ['bulbes', 'emincer', 'Tonton Oignon'],
  ['boeuf', 'battoir', 'le Baron Entrecôte'],
  ['agneau', 'tournedos', 'la Couronne'],
  ['volaille', 'embrocher', 'Madame Magret'],
  ['charcuterie', 'torchon', 'le Vieux Sec'],
  ['choux', 'crepe', 'Saint-Honoré'],
  ['tartes', 'revers', 'Mamie Clafoutis'],
  ['cremes', 'chalumeau', 'Lady Charlotte'],
  ['fournee', 'hachage', 'l’Opéra'],
  ['passe', 'service', 'le Pot-au-feu Suprême'],
];

/**
 * Région 2, l'école du sabre. À part : la migration des vieilles sauvegardes lit
 * `FAMILY_SHEET` par rang de stage et ne doit pas offrir des caïds jamais battus.
 */
export const SABRE_SHEET: typeof FAMILY_SHEET = [
  ['poissons', 'leveeFilets', 'le Capitaine Daurade'],
  ['coquillages', 'couteauHuitre', 'la Mère Huître'],
  ['pinces', 'attendri', 'Maître Poulpe'],
  ['saumure', 'lamesTransparentes', 'le Père Saumure'],
  ['nouilles', 'ruban', 'Maître Pelote'],
  ['friture', 'courant', 'le Duc Croustillant'],
  ['piques', 'misACuit', 'le Père Binchotan'],
  ['riz', 'couteauAuRepos', 'Maman Kamameshi'],
  ['douceurs', 'trancheTiree', 'Dame Daifuku'],
  ['comptoir', 'grandPlateau', 'le Bol Sans Fond'],
];

/** Région 3, l'école du lélé. Le Grand Dessalé laisse deux fiches. */
export const LELE_SHEET: typeof FAMILY_SHEET = [
  ['morue', 'tourLele', 'le Grand Dessalé'],
  ['morue', 'chiquetaille', 'le Grand Dessalé'],
  ['recif', 'blaff', 'Vivaneau Rouge-Gueule'],
  ['ouassous', 'leleMoulinet', 'Madame la Langouste'],
  ['racines-pays', 'coupPilon', 'Barbe-Manioc'],
  ['bananes', 'roulerDombre', 'le Commandant Plantain'],
  ['fruits', 'ouvrirCoco', 'le Quartier-Maître Coco'],
  ['epices', 'roussir', 'le Sieur Bondamanjak'],
  ['frits', 'lacherCuillere', 'le Gros Bokit'],
  ['passe-cambuse', 'grandeMarmite', 'le Commodore Court-Bouillon'],
];

const ALL_SHEETS = () => [...FAMILY_SHEET, ...SABRE_SHEET, ...LELE_SHEET];

/** Coups offerts tout cuisinés avec leur fiche (le premier de chaque école). */
const GIFTS: AttackMove[] = ['leveeFilets', 'tourLele'];

/** Coup offert cuisiné avec sa fiche. */
export const GIFT_MOVE: AttackMove = 'leveeFilets';

/** Caïds sans fiche à l'izakaya : ils laissent une leçon de maîtrise gratuite. */
export const LESSON_FAMILIES = ['soja', 'champignons', 'garnis', 'lambi', 'courges', 'boucaniere', 'doux-amers'];

/** Les autres fiches : trouvées sur les ennemis (rare) ou acquises au nombre de KO. */
export const KILL_SHEETS: [move: AttackMove, kills: number][] = [
  ['genou', 30],
  ['montante', 80],
  ['pommeau', 160],
  ['fendante', 300],
  ['eclairBas', 500],
  ['brunoise', 800],
  ['retourne', 1200],
  ['ciseler', 2000],
];

const FIND_CHANCE: Record<Role, number> = { sbire: 0.003, rapide: 0.003, tireur: 0.004, soutien: 0.008, costaud: 0.012, caid: 0 };

export function hasSheet(c: Collection, m: AttackMove): boolean {
  return c.sheets.includes(m) || c.moves.includes(m);
}

/** D'où vient une fiche encore inconnue (indice affiché dans l'éditeur). */
export function sheetHint(m: AttackMove): string {
  const fam = ALL_SHEETS().find((f) => f[1] === m);
  if (fam) return `Vaincre ${fam[2]}`;
  const k = KILL_SHEETS.find((x) => x[0] === m);
  return k ? `${k[1]} KO, ou trouvaille sur un ennemi` : '?';
}

function add(c: Collection, out: AttackMove[], m: AttackMove): void {
  if (hasSheet(c, m)) return;
  c.sheets.push(m);
  out.push(m);
}

/** Fiches gagnées à la mort d'un ennemi. */
export function sheetsOnKill(c: Collection, role: Role, family: string, totalKills: number): AttackMove[] {
  const out: AttackMove[] = [];
  if (role === 'caid') {
    for (const f of ALL_SHEETS().filter((x) => x[0] === family)) {
      add(c, out, f[1]);
      // Le premier coup d'une école arrive tout prêt : son premier caïd l'offre.
      if (GIFTS.includes(f[1]) && !c.moves.includes(f[1])) c.moves.push(f[1]);
    }
  }
  for (const [m, n] of KILL_SHEETS) if (totalKills >= n) add(c, out, m);
  if (Math.random() < FIND_CHANCE[role]) {
    const pool = KILL_SHEETS.filter(([m]) => !hasSheet(c, m));
    // Une trouvaille ne saute pas loin dans la liste : une des trois prochaines fiches.
    if (pool.length) add(c, out, pool[Math.floor(Math.random() * Math.min(3, pool.length))][0]);
  }
  return out;
}

export function canAfford(larder: Larder, needs: Partial<Record<IngType, number>>): boolean {
  return ING_TYPES.every((t) => larder[t] >= (needs[t] ?? 0));
}

function pay(larder: Larder, needs: Partial<Record<IngType, number>>): void {
  for (const t of ING_TYPES) larder[t] -= needs[t] ?? 0;
}

/** Cuisine un coup dont on a la fiche. */
export function cook(c: Collection, m: AttackMove): boolean {
  const r = RECIPE_BY_MOVE[m];
  if (!r || c.moves.includes(m) || !c.sheets.includes(m) || !canAfford(c.ingredients, r.needs)) return false;
  pay(c.ingredients, r.needs);
  c.moves.push(m);
  return true;
}

export interface LevelUp {
  move: AttackMove;
  level: number;
}

/** Ajoute de l'expérience ; renvoie le nouveau niveau s'il change. */
export function gainXp(c: Collection, m: AttackMove, xp: number): LevelUp | null {
  const before = masteryOf(c.mastery[m] ?? 0).level;
  if (before >= MAX_LEVEL) return null;
  c.mastery[m] = (c.mastery[m] ?? 0) + xp;
  const level = masteryOf(c.mastery[m]!).level;
  return level > before ? { move: m, level } : null;
}

/** Leçon payante : de l'expérience contre des épices. */
export function lesson(c: Collection, m: AttackMove): LevelUp | null | false {
  const level = masteryOf(c.mastery[m] ?? 0).level;
  if (level >= MAX_LEVEL || !c.moves.includes(m)) return false;
  const cost = lessonCost(m, level);
  if (!canAfford(c.ingredients, cost)) return false;
  pay(c.ingredients, cost);
  return gainXp(c, m, lessonXp(level));
}

/**
 * Leçon offerte par le caïd d'une famille sans fiche : elle va au coup connu le moins
 * maîtrisé de l'école de la région (sabre ou lélé ; à défaut, de tous les coups connus).
 */
export function freeLesson(c: Collection, family: string): { move: AttackMove; up: LevelUp | null } | null {
  if (!LESSON_FAMILIES.includes(family)) return null;
  const open = c.moves.filter((m) => masteryOf(c.mastery[m] ?? 0).level < MAX_LEVEL);
  // L'école de la région d'abord : lélé à la Cambuse, sabre à l'izakaya.
  const school = open.filter((m) => MOVES[m].tags.includes(['lambi', 'courges', 'boucaniere', 'doux-amers'].includes(family) ? 'lele' : 'sabre'));
  const move = [...(school.length ? school : open)].sort((a, b) => (c.mastery[a] ?? 0) - (c.mastery[b] ?? 0))[0];
  if (!move) return null;
  return { move, up: gainXp(c, move, lessonXp(masteryOf(c.mastery[move] ?? 0).level)) };
}

/** Premier coup connu absent de la chaîne. */
export function spareMove(chain: AttackMove[], moves: AttackMove[]): AttackMove | null {
  return moves.find((m) => !chain.includes(m)) ?? null;
}

/**
 * Un seul exemplaire de chaque coup : un doublon (ancienne sauvegarde) est remplacé
 * par un coup connu inutilisé, sinon l'emplacement reste vide.
 */
export function uniqueChain(chain: AttackMove[], moves: AttackMove[], slots: number): AttackMove[] {
  const known = chain.filter((m) => moves.includes(m));
  const firsts = new Set(known);
  const spare = moves.filter((m) => !firsts.has(m));
  const seen = new Set<AttackMove>();
  const out: AttackMove[] = [];
  for (const m of known) {
    const pick = seen.has(m) ? spare.shift() : m;
    if (!pick) continue;
    seen.add(pick);
    out.push(pick);
  }
  if (!out.length) out.push(...DEFAULT_CHAIN);
  return out.slice(0, slots);
}

/** Pose un coup sur un emplacement ; s'il est déjà ailleurs, les deux s'échangent. */
export function placeMove(chain: AttackMove[], i: number, m: AttackMove): AttackMove[] {
  const out = [...chain];
  const j = out.indexOf(m);
  const at = Math.min(i, out.length);
  if (j >= 0) {
    if (at < out.length) [out[j], out[at]] = [out[at], out[j]];
    else out.push(...out.splice(j, 1)); // vers un emplacement vide : passe à la fin
  } else out[at] = m;
  return out;
}

/** Nettoie des listes venues d'une sauvegarde (ids inconnus, doublons). */
export function cleanMoves(list: unknown, base: AttackMove[] = []): AttackMove[] {
  const ids = Array.isArray(list) ? (list as AttackMove[]).filter((m) => ALL_MOVES.includes(m)) : [];
  return [...new Set([...base, ...ids])];
}

export function ensureStarting(moves: unknown): AttackMove[] {
  return cleanMoves(moves, STARTING_MOVES);
}
