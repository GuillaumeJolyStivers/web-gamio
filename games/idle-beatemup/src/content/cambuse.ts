// Région 3, La Cambuse Échouée : point d'entrée. Les 12 familles puis la Passe (CARAIBES.md).
// Chaque poste a son fichier d'entrée ; le branchement dans le jeu est dans game/waves.ts.

import type { EnemyDef, Role } from './types';
import type { IngType } from '../game/ingredients';

/** Phases déjà jouées ailleurs, plus les quatre de cette région. */
export type PhaseCambuse =
  | 'burrow' | 'summon' | 'puddle' | 'shrink' | 'burn' | 'spin' | 'volley' | 'whip' | 'root' | 'shockwave'
  | 'butin' | 'abordage' | 'canon' | 'perroquet';

export interface FamilleCambuse {
  id: string;
  name: string;
  gang: string;
  /** 0 la Criée, 1 le Jardin, 2 le Boucan, 3 la Passe. */
  poste: number;
  roster: Record<Role, EnemyDef>;
  phases: PhaseCambuse[];
  bossLines: [string, string];
  mixed?: boolean;
}

export const POSTES_CAMBUSE = ['La Criée', 'Le Jardin', 'Le Boucan', 'La Passe'];

/** Types nutritionnels, par identifiant d'ennemi : [principal, second]. */
export type TypesCambuse = Record<string, [IngType, IngType?]>;

// --- Assemblage ----------------------------------------------------------------------

import { FAMILLES_CRIEE, TYPES_CRIEE } from './cambuse-criee';
import { FAMILLES_JARDIN, TYPES_JARDIN } from './cambuse-jardin';
import { FAMILLES_BOUCAN, TYPES_BOUCAN } from './cambuse-boucan';
import { COMMODORE } from './cambuse-boss';

const PREMIERE = FAMILLES_CRIEE[0].roster;

export const FAMILLES_CAMBUSE: FamilleCambuse[] = [
  ...FAMILLES_CRIEE,
  ...FAMILLES_JARDIN,
  ...FAMILLES_BOUCAN,
  {
    id: 'passe-cambuse', name: 'La Passe', gang: 'Tout l’équipage', poste: 3,
    // Les rôles de base sont remplacés au hasard par une famille à chaque ennemi.
    roster: { ...PREMIERE, caid: COMMODORE },
    phases: ['butin', 'abordage', 'canon'],
    bossLines: ['Je suis seul maître à bord après le sel !', 'Tu baignes dans ton propre jus. Ça va pour l’autorité ?'],
    mixed: true,
  },
];

/** Ajouté à ENEMY_TYPES (game/ingredients.ts). */
export const TYPES_CAMBUSE: TypesCambuse = { ...TYPES_CRIEE, ...TYPES_JARDIN, ...TYPES_BOUCAN, commodore: ['proteine', 'glucide'] };
