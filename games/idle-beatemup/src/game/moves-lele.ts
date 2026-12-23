// « L'école du lélé » : les dix coups au bois lélé de la région 3 (CARAIBES.md, § 4).
// Données et petites fonctions pures, sur le modèle de moves-sabre.ts.
//
// Branchements : moves.ts (coups, étiquette, synergies, recettes), moveAnim.ts
// (coupes), collection.ts (fiches des caïds), combat.ts (`launch` joue `LELE_SFX`,
// répartit `LELE_DASH` et pilote render/lele-fx.ts ; `strike` lit `LeleProps`).
// Aucun de ces coups ne repousse.
//
// Butin de la Cambuse (game/mecaniques-cambuse.ts) : un coup `balayage` ou `charge`
// ramasse les bourses de sa zone (`reach`, `width`, `dash`) ; un coup qui porte
// `grogne` remplit autant de cases du pavillon (`Combat.onGrogne`).

import type { IngType } from './ingredients';
import type { BaseMove, MoveDef, MoveTag } from './moves';

export type LeleMove =
  | 'tourLele' | 'chiquetaille' | 'lacherCuillere' | 'blaff' | 'roussir'
  | 'coupPilon' | 'ouvrirCoco' | 'roulerDombre' | 'leleMoulinet' | 'grandeMarmite';

/** Propriétés propres à l'école du lélé. */
export interface LeleProps {
  /** Dégâts en plus sur une cible étourdie (0,5 = ×1,5). */
  vsStunned?: number;
  /** Le dernier impact est toujours critique. */
  lastCrit?: boolean;
  /** Cases de Grogne remplies, une fois, à la fin du coup. */
  grogne?: number;
}

export type LeleDef = Omit<MoveDef, 'id' | 'hits' | 'dash' | 'tags' | 'base'> &
  LeleProps & { base: BaseMove; tags: MoveTag[]; hits?: number; dash?: number };

// Réglage mesuré avec « Combo recommandé » : à dix emplacements, le meilleur mélange
// prend des coups du lélé ET du sabre ; une chaîne tout lélé reste proche du mélange.
export const LELE_DEFS: Record<LeleMove, LeleDef> = {
  tourLele: {
    name: 'Tour de lélé', base: 'brunoise', dmg: 0.87, hits: 5, reach: 2.3, width: 0.9, targets: 1,
    nick: { perHit: 0.04, max: 0.2, duration: 4 }, tags: ['lele', 'rapide'],
    desc: 'Entre les paumes. Ça monte. C’est la seule chose qui monte dans ma carrière.',
  },
  chiquetaille: {
    name: 'Chiquetaille', base: 'brunoise', dmg: 0.8, hits: 4, reach: 2.5, width: 1.1, targets: 3,
    nick: { perHit: 0.1, max: 0.1, duration: 4 }, tags: ['lele', 'rapide'],
    desc: 'On effiloche. La morue n’avait rien demandé.',
  },
  lacherCuillere: {
    name: 'Lâcher à la cuillère', base: 'pommeau', dmg: 3.35, reach: 2.5, width: 1.0, targets: 2, stun: 0.8, dash: 0.5,
    tags: ['lele', 'lourd', 'projection'],
    desc: 'Une boule de pâte, de haut, dans l’huile. Reculez.',
  },
  blaff: {
    name: 'Blaff !', base: 'taille', dmg: 5.1, reach: 2.4, width: 0.9, targets: 1, vsStunned: 0.5,
    tags: ['lele', 'lourd'],
    desc: 'Le poisson dans le bouillon, d’un coup. Le bruit est dans le nom.',
  },
  roussir: {
    name: 'Roussir', base: 'eclair', dmg: 2.0, reach: 3.4, width: 0.9, targets: 99, burn: 0.5, burnS: 3,
    tags: ['lele', 'feu', 'balayage'],
    desc: 'On frotte le fond. Les épices parlent. Elles jurent, surtout.',
  },
  coupPilon: {
    name: 'Coup de pilon', base: 'pied', dmg: 2.45, reach: 2.1, width: 1.6, targets: 4, stun: 1.1,
    tags: ['lele', 'corps', 'balayage'],
    desc: 'Piment et ail, pilés. Mes pieds étaient trop près.',
  },
  ouvrirCoco: {
    name: 'Ouvrir la coco', base: 'brunoise', dmg: 1.3, hits: 3, reach: 2.3, width: 0.9, targets: 1, lastCrit: true, vsBig: 0.5,
    tags: ['lele', 'lourd', 'corps'],
    desc: 'Trois coups secs sur la ligne. Le troisième, c’est le bon. Toujours.',
  },
  roulerDombre: {
    name: 'Rouler le dombré', base: 'epaule', dmg: 2.75, reach: 3.2, width: 1.1, targets: 99, dash: 2.6,
    tags: ['lele', 'charge'],
    desc: 'On roule la pâte. Là, la pâte, c’est moi.',
  },
  leleMoulinet: {
    name: 'Lélé en moulinet', base: 'service', dmg: 0.87, hits: 4, reach: 2.4, width: 2.0, targets: 99,
    tags: ['lele', 'balayage', 'rapide'],
    desc: 'Je fouette tout ce qui dépasse. Y compris la conversation.',
  },
  grandeMarmite: {
    name: 'La grande marmite', base: 'service', dmg: 2.15, hits: 4, reach: 4.5, width: 3, targets: 99, ultimate: true,
    grogne: 1, tags: ['lele', 'lourd', 'balayage'],
    desc: 'Court-bouillon pour tout le monde. Personne n’a le droit de sortir.',
  },
};

export const LELE_MOVES = Object.keys(LELE_DEFS) as LeleMove[];

export const isLele = (id: string): id is LeleMove => Object.prototype.hasOwnProperty.call(LELE_DEFS, id);

export interface LeleSynergy {
  name: string;
  from: MoveTag;
  /** Le coup précédent doit porter aussi cette étiquette. */
  fromAlso?: MoveTag;
  to: MoveTag;
  mult: number;
}

/** Avant les synergies d'origine : sinon « Ciseaux » (rapide → rapide) la masquerait toujours. */
export const LELE_FIRST: LeleSynergy[] = [{ name: 'Monter la sauce', from: 'lele', fromAlso: 'rapide', to: 'rapide', mult: 1.35 }];
/** Après toutes les autres : « Embrasement » et « Mi-cuit » (×1,5) restent prioritaires. */
export const LELE_LAST: LeleSynergy[] = [{ name: 'Au fond de la marmite', from: 'balayage', to: 'feu', mult: 1.4 }];

/**
 * Recettes, dans l'ordre des caïds. « Tour de lélé » est offert tout prêt par le Grand
 * Dessalé, qui laisse aussi la fiche de « Chiquetaille ».
 */
export const LELE_RECIPES: { move: LeleMove; needs: Partial<Record<IngType, number>> }[] = [
  { move: 'tourLele', needs: { proteine: 30 } },
  { move: 'chiquetaille', needs: { proteine: 36, legume: 8, epice: 1 } },
  { move: 'blaff', needs: { proteine: 40, fruit: 6, epice: 2 } },
  { move: 'leleMoulinet', needs: { proteine: 34, lipide: 14, legume: 12, epice: 2 } },
  { move: 'coupPilon', needs: { glucide: 36, legume: 16, epice: 2 } },
  { move: 'roulerDombre', needs: { glucide: 40, fruit: 14, epice: 2 } },
  { move: 'ouvrirCoco', needs: { fruit: 36, lipide: 12, epice: 2 } },
  { move: 'roussir', needs: { legume: 40, lipide: 10, epice: 3 } },
  { move: 'lacherCuillere', needs: { glucide: 34, lipide: 24, proteine: 12, epice: 3 } },
  { move: 'grandeMarmite', needs: { proteine: 36, glucide: 20, legume: 18, epice: 4 } },
];

/** Bruitages, au même format que `SABRE_SFX` (sons déjà écrits dans core/audio.ts). */
export type LeleCue =
  | { t: number; son: 'slash'; arg: string }
  | { t: number; son: 'ui'; arg: number }
  | { t: number; son: 'guard' | 'burn' | 'splash' | 'shockwave' | 'combo' | 'coin' };

const ui = (arg: number, ...ts: number[]): LeleCue[] => ts.map((t) => ({ t, son: 'ui', arg }));
const trait = (arg: string, ...ts: number[]): LeleCue[] => ts.map((t) => ({ t, son: 'slash', arg }));

export const LELE_SFX: Record<LeleMove, LeleCue[]> = {
  // Des « toc » qui montent.
  tourLele: [...ui(0.7, 0.24), ...ui(0.85, 0.36), ...ui(1.0, 0.48), ...ui(1.2, 0.6), ...ui(1.45, 0.72), { t: 0.74, son: 'splash' }],
  chiquetaille: trait('ciseler', 0.26, 0.4, 0.54, 0.7),
  lacherCuillere: [{ t: 0.2, son: 'slash', arg: 'crepe' }, { t: 0.56, son: 'splash' }, { t: 0.6, son: 'burn' }],
  blaff: [{ t: 0.56, son: 'slash', arg: 'fendante' }, { t: 0.58, son: 'splash' }, { t: 0.6, son: 'shockwave' }],
  roussir: [{ t: 0.3, son: 'burn' }, { t: 0.5, son: 'slash', arg: 'chalumeau' }, { t: 0.66, son: 'burn' }],
  coupPilon: [{ t: 0.54, son: 'guard' }, { t: 0.56, son: 'shockwave' }],
  ouvrirCoco: [{ t: 0.24, son: 'guard' }, { t: 0.46, son: 'guard' }, { t: 0.76, son: 'slash', arg: 'genou' }, { t: 0.78, son: 'splash' }],
  roulerDombre: [{ t: 0.22, son: 'slash', arg: 'epaule' }, { t: 0.44, son: 'ui', arg: 0.55 }, { t: 0.62, son: 'slash', arg: 'embrocher' }],
  leleMoulinet: [...trait('tournedos', 0.24), ...trait('revers', 0.5), ...trait('montante', 0.76)],
  grandeMarmite: [
    { t: 0.12, son: 'guard' }, { t: 0.26, son: 'splash' }, { t: 0.4, son: 'slash', arg: 'tournedos' },
    { t: 0.56, son: 'splash' }, { t: 0.7, son: 'slash', arg: 'revers' }, { t: 0.84, son: 'shockwave' }, { t: 0.9, son: 'combo' },
  ],
};
