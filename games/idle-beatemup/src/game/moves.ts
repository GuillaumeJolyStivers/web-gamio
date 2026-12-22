// Coups de Gaspard et synergies entre coups qui se suivent dans la chaîne de combo.
// Les descriptions sont écrites de la voix de Gaspard (DESIGN.md).

import type { HeroAction } from '../render/hero';

export type MoveTag = 'lourd' | 'rapide' | 'corps' | 'projection' | 'charge';
export type AttackMove = 'taille' | 'eclair' | 'pied' | 'epaule';

export interface MoveDef {
  id: AttackMove;
  name: string;
  /** Multiplicateur de l'attaque de Gaspard. */
  dmg: number;
  /** Portée devant Gaspard (m). */
  reach: number;
  /** Demi-largeur de la zone touchée (profondeur du couloir). */
  width: number;
  /** Nombre maximum de cibles. */
  targets: number;
  /** Recul infligé. */
  kb: number;
  /** Avancée de Gaspard pendant le coup (charge). */
  dash: number;
  tags: MoveTag[];
  desc: string;
}

export const MOVES: Record<AttackMove, MoveDef> = {
  taille: {
    id: 'taille', name: 'Taillade en arc', dmg: 1.0, reach: 2.3, width: 1.1, targets: 99, kb: 0.35, dash: 0,
    tags: ['lourd'],
    desc: 'Large, lourd, honnête. Comme moi, en moins fatigué.',
  },
  eclair: {
    id: 'eclair', name: 'Coupe éclair', dmg: 1.35, reach: 2.5, width: 0.9, targets: 2, kb: 0.2, dash: 0,
    tags: ['rapide'],
    desc: "On ne voit rien. Eux non plus. C'est le principe.",
  },
  pied: {
    id: 'pied', name: 'Coup de pied', dmg: 0.7, reach: 1.7, width: 0.8, targets: 1, kb: 1.7, dash: 0,
    tags: ['corps', 'projection'],
    desc: "Les chaussures de sécurité, c'est pas que pour la sécurité.",
  },
  epaule: {
    id: 'epaule', name: "Coup d'épaule", dmg: 0.8, reach: 1.9, width: 0.9, targets: 2, kb: 1.8, dash: 0.9,
    tags: ['corps', 'charge'],
    desc: 'Je fonce. Je réfléchis après. Parfois.',
  },
};

export interface Synergy {
  name: string;
  /** Tag du coup précédent → tag du coup suivant. */
  from: MoveTag;
  to: MoveTag;
  mult: number;
  /** Coup critique garanti. */
  crit?: boolean;
}

/** Synergies : le coup précédent prépare le suivant. */
export const SYNERGIES: Synergy[] = [
  { name: 'Écrasé au sol', from: 'projection', to: 'lourd', mult: 1.6 },
  { name: 'Ouverture', from: 'charge', to: 'rapide', mult: 1.4, crit: true },
  { name: 'Ciseaux', from: 'rapide', to: 'rapide', mult: 1.3 },
  { name: 'Retour de manche', from: 'lourd', to: 'corps', mult: 1.25 },
];

export function synergyFor(prev: AttackMove | null, next: AttackMove): Synergy | null {
  if (!prev) return null;
  const a = MOVES[prev].tags;
  const b = MOVES[next].tags;
  return SYNERGIES.find((s) => a.includes(s.from) && b.includes(s.to)) ?? null;
}

/** Chaîne de départ (3 emplacements ; l'éditeur de combos arrive à l'étape 5). */
export const DEFAULT_CHAIN: AttackMove[] = ['pied', 'taille', 'eclair'];

export function isAttack(a: HeroAction): a is AttackMove {
  return a in MOVES;
}
