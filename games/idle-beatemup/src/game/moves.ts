// Coups de Gaspard (24, plus les dix de l'école du sabre : moves-sabre.ts, et les dix
// de l'école du lélé : moves-lele.ts), synergies entre coups qui se suivent dans la chaîne de
// combo et recettes-coups. Les descriptions sont écrites de la voix de Gaspard.
// La chaîne n'accepte qu'un exemplaire de chaque coup.

import type { IngType } from './ingredients';
import { LELE_DEFS, LELE_FIRST, LELE_LAST, LELE_RECIPES, type LeleMove, type LeleProps } from './moves-lele';
import { SABRE_DEFS, SABRE_RECIPES, SABRE_SYNERGIES, type SabreMove, type SabreProps } from './moves-sabre';

export type MoveTag = 'lourd' | 'rapide' | 'corps' | 'projection' | 'charge' | 'balayage' | 'feu' | 'sabre' | 'lele';

/** Les sept coups d'origine : leur animation et leur bruitage servent de repli aux variantes. */
export type BaseMove = 'taille' | 'eclair' | 'pied' | 'epaule' | 'pommeau' | 'brunoise' | 'service';

export type ExtraMove =
  | 'montante' | 'fendante' | 'revers' | 'eclairBas' | 'eclairHaut' | 'retourne' | 'genou' | 'balayage' | 'crepe'
  | 'hachage' | 'ciseler' | 'emincer' | 'chalumeau' | 'torchon' | 'battoir' | 'embrocher' | 'tournedos';

export type AttackMove = BaseMove | ExtraMove | SabreMove | LeleMove;

export interface MoveDef extends SabreProps, LeleProps {
  id: AttackMove;
  name: string;
  /** Animation et bruitage de base (repli tant que hero.ts n'a pas la variante). */
  base: BaseMove;
  /** Multiplicateur de l'attaque de Gaspard, par impact. */
  dmg: number;
  /** Nombre d'impacts. */
  hits: number;
  /** Portée devant Gaspard (m). */
  reach: number;
  /** Demi-largeur de la zone touchée (profondeur du couloir). */
  width: number;
  /** Nombre maximum de cibles. */
  targets: number;
  /** Avancée de Gaspard pendant le coup (charge). */
  dash: number;
  tags: MoveTag[];
  desc: string;
  /** Étourdissement infligé (s). */
  stun?: number;
  /** Chance de critique en plus. */
  crit?: number;
  /** Brûlure : part de l'attaque infligée chaque seconde, pendant `burnS` secondes. */
  burn?: number;
  burnS?: number;
  /** Coup ultime : ralenti et réplique. */
  ultimate?: boolean;
}

type Def = Omit<MoveDef, 'id' | 'hits' | 'dash'> & { hits?: number; dash?: number };

const BISTROT: Record<BaseMove | ExtraMove, Def> = {
  // --- Taillades (lourdes) ---
  taille: {
    name: 'Taillade en arc', base: 'taille', dmg: 1.0, reach: 2.3, width: 1.1, targets: 99, tags: ['lourd'],
    desc: 'Large, lourd, honnête. Comme moi, en moins fatigué.',
  },
  montante: {
    name: 'Taillade montante', base: 'taille', dmg: 0.95, reach: 2.2, width: 1.0, targets: 4, tags: ['lourd', 'projection'],
    desc: 'De bas en haut. Ils s’envolent. Je ne les rattrape pas.',
  },
  fendante: {
    name: 'Taillade fendante', base: 'taille', dmg: 1.55, reach: 2.3, width: 0.8, targets: 2, tags: ['lourd'],
    desc: 'Droit dans l’axe. Comme une bûche. Une bûche qui râle.',
  },
  revers: {
    name: 'Revers du chef', base: 'taille', dmg: 1.15, reach: 2.4, width: 1.2, targets: 99, crit: 0.08, tags: ['lourd', 'balayage'],
    desc: 'Le même, dans l’autre sens. La créativité, ça fatigue.',
  },
  battoir: {
    name: 'Plat de la lame', base: 'taille', dmg: 1.05, reach: 2.2, width: 1.0, targets: 3, stun: 1.2, tags: ['lourd', 'corps'],
    desc: 'On aplatit l’escalope. L’escalope n’était pas prévenue.',
  },
  hachage: {
    name: 'Double hachage', base: 'brunoise', dmg: 1.0, hits: 2, reach: 2.2, width: 0.9, targets: 3, tags: ['lourd'],
    desc: 'Tchac. Tchac. La deuxième, c’est pour la route.',
  },
  tournedos: {
    name: 'Tournedos', base: 'service', dmg: 0.7, hits: 2, reach: 2.6, width: 1.8, targets: 99, tags: ['lourd', 'balayage'],
    desc: 'Je tourne sur moi-même. Le médecin avait dit non.',
  },
  // --- Coupes (rapides) ---
  eclair: {
    name: 'Coupe éclair', base: 'eclair', dmg: 1.35, reach: 2.5, width: 0.9, targets: 2, tags: ['rapide'],
    desc: 'On ne voit rien. Eux non plus. C’est le principe.',
  },
  eclairBas: {
    name: 'Éclair ras du sol', base: 'eclair', dmg: 1.05, reach: 2.6, width: 1.1, targets: 4, stun: 0.6, tags: ['rapide', 'balayage'],
    desc: 'Aux chevilles. Ce n’est pas élégant. C’est efficace.',
  },
  eclairHaut: {
    name: 'Éclair plongeant', base: 'eclair', dmg: 1.6, reach: 2.6, width: 0.8, targets: 1, dash: 0.5, crit: 0.2, tags: ['rapide', 'charge'],
    desc: 'Je saute. Je coupe. Je retombe. Mes genoux portent plainte.',
  },
  brunoise: {
    name: 'Brunoise', base: 'brunoise', dmg: 0.55, hits: 3, reach: 2.1, width: 0.9, targets: 1, tags: ['rapide'],
    desc: 'Trois coups, des petits dés. Comme à l’école. En moins poli.',
  },
  ciseler: {
    name: 'Ciseler', base: 'brunoise', dmg: 0.42, hits: 4, reach: 2.2, width: 0.9, targets: 2, crit: 0.1, tags: ['rapide'],
    desc: 'Très fin, très vite. La ciboulette s’en souvient encore.',
  },
  emincer: {
    name: 'Émincer', base: 'brunoise', dmg: 0.5, hits: 3, reach: 2.4, width: 1.2, targets: 4, tags: ['rapide'],
    desc: 'Des lamelles, à la chaîne. L’usine, mais avec du style.',
  },
  embrocher: {
    name: 'Embrochage', base: 'epaule', dmg: 1.45, reach: 2.8, width: 0.6, targets: 4, dash: 1.4, tags: ['charge', 'rapide'],
    desc: 'La pointe devant et on voit qui suit. Spoiler : tous.',
  },
  // --- Corps à corps ---
  pied: {
    name: 'Coup de pied', base: 'pied', dmg: 0.7, reach: 1.7, width: 0.8, targets: 1, tags: ['corps', 'projection'],
    desc: 'Les chaussures de sécurité, c’est pas que pour la sécurité.',
  },
  retourne: {
    name: 'Pied retourné', base: 'pied', dmg: 1.1, reach: 2.0, width: 1.1, targets: 3, tags: ['corps', 'projection', 'balayage'],
    desc: 'Vu dans un film. Le chef du film n’avait pas de lombaires.',
  },
  genou: {
    name: 'Coup de genou', base: 'pied', dmg: 0.9, reach: 1.5, width: 0.7, targets: 1, dash: 0.3, stun: 0.9, tags: ['corps'],
    desc: 'Au plus près. Là où ça fait réfléchir.',
  },
  balayage: {
    name: 'Balayage de salle', base: 'pied', dmg: 0.65, reach: 2.2, width: 1.5, targets: 99, stun: 1.0, tags: ['corps', 'balayage'],
    desc: 'On balaie la salle. Littéralement. Avec les clients.',
  },
  epaule: {
    name: 'Coup d’épaule', base: 'epaule', dmg: 0.8, reach: 1.9, width: 0.9, targets: 2, dash: 0.9, tags: ['corps', 'charge'],
    desc: 'Je fonce. Je réfléchis après. Parfois.',
  },
  pommeau: {
    name: 'Coup de pommeau', base: 'pommeau', dmg: 0.6, reach: 1.6, width: 0.8, targets: 1, dash: 0.3, stun: 1.6, tags: ['corps'],
    desc: 'Le manche, dans les dents. Ils voient des étoiles. Moi, jamais.',
  },
  crepe: {
    name: 'Saut de crêpe', base: 'epaule', dmg: 1.0, reach: 1.8, width: 0.9, targets: 2, dash: 0.4, stun: 0.8, tags: ['corps', 'projection'],
    desc: 'On soulève, on retourne, on lâche. Sans la poêle.',
  },
  torchon: {
    name: 'Claquement de torchon', base: 'eclair', dmg: 0.8, reach: 3.0, width: 1.0, targets: 3, stun: 0.6, tags: ['rapide', 'corps'],
    desc: 'Mouillé, évidemment. Je ne suis pas un monstre. Si.',
  },
  // --- Feu et ultime ---
  chalumeau: {
    name: 'Chalumeau à crème', base: 'pommeau', dmg: 0.7, reach: 2.6, width: 1.3, targets: 5, burn: 0.35, burnS: 4, tags: ['feu'],
    desc: 'Prévu pour les crèmes brûlées. Je généralise.',
  },
  service: {
    name: 'Coup de grâce du chef', base: 'service', dmg: 1.6, hits: 4, reach: 4.5, width: 3, targets: 99, tags: ['lourd', 'rapide'], ultimate: true,
    desc: 'Tout le monde à table. Enfin, sur la table. En morceaux.',
  },
};

const DEFS: Record<AttackMove, Def> = { ...BISTROT, ...SABRE_DEFS, ...LELE_DEFS };

/** Un coup ultime n'est de nouveau prêt qu'après ce nombre d'autres coups. */
export const ULT_GAP = 5;
/** Bonus de dégâts par emplacement de chaîne rempli au-delà du troisième. */
export const VARIETY_BONUS = 0.05;
export const varietyMul = (length: number): number =>
  1 + VARIETY_BONUS * Math.min(3, Math.max(0, length - 3)) + VARIETY_LONG * Math.max(0, length - 6);
/** Au-delà du sixième coup, chaque coup compte davantage : une longue chaîne dilue les meilleurs. */
export const VARIETY_LONG = 0.12;

export const MOVES = Object.fromEntries(
  Object.entries(DEFS).map(([id, d]) => [id, { hits: 1, dash: 0, ...d, id: id as AttackMove }]),
) as Record<AttackMove, MoveDef>;

export const ALL_MOVES = Object.keys(MOVES) as AttackMove[];

export const TAGS: MoveTag[] = ['lourd', 'rapide', 'corps', 'projection', 'charge', 'balayage', 'feu', 'sabre', 'lele'];

export interface Synergy {
  name: string;
  /** Tag du coup précédent → tag du coup suivant. */
  from: MoveTag;
  /** Le coup précédent doit porter aussi cette étiquette. */
  fromAlso?: MoveTag;
  to: MoveTag;
  mult: number;
  /** Coup critique garanti. */
  crit?: boolean;
}

/** Synergies : le coup précédent prépare le suivant. La première qui convient l'emporte. */
export const SYNERGIES: Synergy[] = [
  ...LELE_FIRST,
  { name: 'Écrasé au sol', from: 'projection', to: 'lourd', mult: 1.6 },
  { name: 'Embrasement', from: 'rapide', to: 'feu', mult: 1.5 },
  { name: 'Au tapis', from: 'balayage', to: 'lourd', mult: 1.45 },
  { name: 'Ouverture', from: 'charge', to: 'rapide', mult: 1.4, crit: true },
  { name: 'Saisi à vif', from: 'feu', to: 'rapide', mult: 1.35 },
  { name: 'Ciseaux', from: 'rapide', to: 'rapide', mult: 1.3 },
  { name: 'Élan', from: 'corps', to: 'charge', mult: 1.3 },
  { name: 'Retour de manche', from: 'lourd', to: 'corps', mult: 1.25 },
  // École du sabre : après les huit d'origine (la première qui convient l'emporte).
  ...SABRE_SYNERGIES,
  ...LELE_LAST,
];

export function synergyFor(prev: AttackMove | null, next: AttackMove): Synergy | null {
  if (!prev) return null;
  const a = MOVES[prev].tags;
  const b = MOVES[next].tags;
  // « Fil continu » demande deux coups qui se suivent, pas le même coup répété.
  return SYNERGIES.find((s) => a.includes(s.from) && (!s.fromAlso || a.includes(s.fromAlso)) && b.includes(s.to) && !(prev === next && s.name === 'Fil continu')) ?? null;
}

/** Coups connus au départ, et chaîne de départ (3 emplacements). */
export const STARTING_MOVES: AttackMove[] = ['taille', 'eclair', 'pied'];
export const DEFAULT_CHAIN: AttackMove[] = ['pied', 'taille', 'eclair'];

/** Emplacements de chaîne : 3 au départ, jusqu'à 10. Prix en pièces du 4e au 10e. */
export const MAX_SLOTS = 10;
export const SLOT_COSTS = [400, 12_000, 400_000, 5e6, 40e6, 200e6, 600e6];

export interface Recipe {
  move: AttackMove;
  /** Ingrédients par type → quantité. */
  needs: Partial<Record<IngType, number>>;
}

/** Recettes-coups : une fois la fiche obtenue, on cuisine le coup. */
export const RECIPES: Recipe[] = [
  { move: 'genou', needs: { legume: 15 } },
  { move: 'epaule', needs: { legume: 20 } },
  { move: 'montante', needs: { legume: 20 } },
  { move: 'pommeau', needs: { proteine: 25, legume: 5 } },
  { move: 'balayage', needs: { proteine: 20 } },
  { move: 'fendante', needs: { glucide: 10, lipide: 8 } },
  { move: 'eclairHaut', needs: { fruit: 20 } },
  { move: 'eclairBas', needs: { legume: 25, fruit: 6 } },
  { move: 'brunoise', needs: { legume: 35, fruit: 10 } },
  { move: 'emincer', needs: { legume: 10, fruit: 10 } },
  { move: 'battoir', needs: { proteine: 25, lipide: 6 } },
  { move: 'retourne', needs: { proteine: 40, fruit: 10 } },
  { move: 'tournedos', needs: { proteine: 30, lipide: 5, epice: 2 } },
  { move: 'embrocher', needs: { proteine: 30, lipide: 8 } },
  { move: 'torchon', needs: { lipide: 20, proteine: 10 } },
  { move: 'ciseler', needs: { legume: 45, fruit: 12, epice: 3 } },
  { move: 'crepe', needs: { glucide: 15, lipide: 12 } },
  { move: 'revers', needs: { glucide: 20, fruit: 8 } },
  { move: 'chalumeau', needs: { glucide: 25, lipide: 8, epice: 2 } },
  { move: 'hachage', needs: { glucide: 30, proteine: 10, lipide: 6 } },
  { move: 'service', needs: { proteine: 20, glucide: 10, legume: 5, epice: 4 } },
  ...SABRE_RECIPES,
  ...LELE_RECIPES,
];

export const RECIPE_BY_MOVE = Object.fromEntries(RECIPES.map((r) => [r.move, r])) as Partial<Record<AttackMove, Recipe>>;
