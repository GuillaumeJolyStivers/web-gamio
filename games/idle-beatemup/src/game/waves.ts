// Structure de la progression : stages (1 stage = 1 famille), 10 vagues par stage,
// caïd à la 10e, mise à l'échelle des statistiques.

import type { EnemyDef, Role } from '../content/types';
import { RACINES } from '../content/racines';

export type Phase2 = 'burrow';

export interface Family {
  id: string;
  name: string;
  gang: string;
  poste: string;
  roster: Record<Role, EnemyDef>;
  bossLines: string[];
  phase2: Phase2;
}

export const WAVES_PER_STAGE = 10;

/**
 * Familles disponibles. Région 1 prévue : 12 familles (ENNEMIS.md) ; tant
 * qu'elles ne sont pas modélisées, les stages suivants réutilisent les Racines
 * avec des statistiques plus fortes.
 */
export const FAMILIES: Family[] = [
  {
    id: 'racines',
    name: 'Racines',
    gang: 'Les Enracinés',
    poste: 'Poste légumes',
    roster: {
      sbire: RACINES.CAROTTE,
      rapide: RACINES.RADIS,
      tireur: RACINES.PANAIS,
      costaud: RACINES.BETTERAVE,
      soutien: RACINES.CELERI,
      caid: RACINES.BIG_RUTA,
    },
    bossLines: ['Big Ruta. Évidemment qu’il a des chevalières.', 'Un rutabaga en fourrure. J’aurai tout vu.'],
    phase2: 'burrow',
  },
];

/** Composition des vagues 1 à 10 (par rôle). La 10e est celle du caïd. */
const WAVE_ROLES: Role[][] = [
  ['sbire', 'sbire'],
  ['sbire', 'rapide', 'sbire'],
  ['sbire', 'tireur', 'sbire'],
  ['costaud', 'sbire', 'sbire'],
  ['soutien', 'sbire', 'rapide', 'tireur'],
  ['sbire', 'sbire', 'rapide', 'sbire'],
  ['costaud', 'tireur', 'sbire', 'soutien'],
  ['rapide', 'rapide', 'sbire', 'tireur', 'sbire'],
  ['costaud', 'costaud', 'soutien', 'sbire'],
  ['caid', 'sbire', 'sbire'],
];

export function familyOf(stage: number): Family {
  return FAMILIES[(stage - 1) % FAMILIES.length];
}

export function waveRoles(wave: number): Role[] {
  return WAVE_ROLES[Math.min(WAVES_PER_STAGE, Math.max(1, wave)) - 1];
}

/** Libellé « 1-1 » : poste - famille dans le poste (4 familles par poste). */
export function stageLabel(stage: number): string {
  return `${Math.floor((stage - 1) / 4) + 1}-${((stage - 1) % 4) + 1}`;
}

/** Multiplicateurs de difficulté. Courbe longue (plusieurs jours) : exponentielle douce. */
export function enemyHpMul(stage: number, wave: number): number {
  return 1.55 ** (stage - 1) * (1 + 0.07 * (wave - 1));
}

export function enemyDmgMul(stage: number): number {
  return 1.32 ** (stage - 1);
}

/** Points de vie de base (avant multiplicateurs) : `def.hp` × 10. */
export const HP_UNIT = 10;

/** Dégâts de base par rôle. */
export const ROLE_DMG: Record<Role, number> = {
  sbire: 4,
  rapide: 3,
  tireur: 5,
  costaud: 10,
  soutien: 0,
  caid: 9,
};

/** Chance qu'un ennemi lâche son ingrédient, selon son rôle. */
export const DROP_CHANCE: Record<Role, number> = { sbire: 0.35, rapide: 0.4, tireur: 0.5, costaud: 1, soutien: 0.6, caid: 1 };

const ALL_DEFS: EnemyDef[] = FAMILIES.flatMap((f) => Object.values(f.roster));

/** Nom affiché d'un ingrédient (identifiant = id de l'ennemi). */
export function ingredientName(id: string): string {
  const d = ALL_DEFS.find((x) => x.id === id);
  return d ? (d.ingredient ?? d.name) : id;
}
