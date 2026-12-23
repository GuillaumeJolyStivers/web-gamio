// Maîtrise des coups : chaque coup qui touche donne 1 point d'expérience (réparti sur
// ses impacts, pour que les coups multiples ne montent pas plus vite). Chaque niveau
// ajoute des dégâts ; les niveaux 3, 6 et 10 ajoutent un effet. Des épices permettent
// de prendre une « leçon » pour aller plus vite.

import { MOVES, RECIPE_BY_MOVE, type AttackMove, type MoveDef } from './moves';
import { ING_TYPES, type IngType } from './ingredients';

export const MAX_LEVEL = 10;
/** Bonus de dégâts par niveau au-delà du premier. */
export const DMG_PER_LEVEL = 0.045;
export const PERK_LEVELS = [3, 6, 10];

export type MasteryXp = Partial<Record<AttackMove, number>>;

/** Expérience pour passer du niveau `l` au suivant. */
export function xpToNext(l: number): number {
  return Math.round(40 * 1.8 ** (l - 1));
}

export interface MasteryState {
  level: number;
  /** Expérience dans le niveau en cours, et quantité nécessaire. */
  into: number;
  need: number;
}

export function masteryOf(xp: number): MasteryState {
  let level = 1;
  let rest = xp;
  while (level < MAX_LEVEL && rest >= xpToNext(level)) {
    rest -= xpToNext(level);
    level++;
  }
  const max = level >= MAX_LEVEL;
  return { level, into: max ? 1 : rest, need: max ? 1 : xpToNext(level) };
}

/** Les trois effets de palier d'un coup, dans l'ordre (niveaux 3, 6, 10). */
export function perkLabels(m: AttackMove): [string, string, string] {
  const d = MOVES[m];
  return [
    d.targets < 99 ? '+1 cible' : 'Portée +15 %',
    d.stun ? 'Étourdit 50 % plus longtemps' : d.burn ? 'Brûlure +50 %' : 'Critique +8 %',
    d.stun || d.ultimate ? 'Dégâts +15 %' : 'Étourdit 0,5 s',
  ];
}

/** Le coup tel que Gaspard le maîtrise (statistiques à appliquer en combat). */
export function tuned(m: AttackMove, level: number): MoveDef {
  const d = { ...MOVES[m] };
  d.dmg *= 1 + DMG_PER_LEVEL * (level - 1);
  if (d.finalDmg) d.finalDmg *= 1 + DMG_PER_LEVEL * (level - 1);
  if (level >= 3) {
    if (d.targets < 99) d.targets += 1;
    else d.reach *= 1.15;
  }
  if (level >= 6) {
    if (d.stun) d.stun *= 1.5;
    else if (d.burn) d.burn *= 1.5;
    else d.crit = (d.crit ?? 0) + 0.08;
  }
  if (level >= 10) {
    if (MOVES[m].stun || d.ultimate) {
      d.dmg *= 1.15;
      if (d.finalDmg) d.finalDmg *= 1.15;
    }
    else d.stun = 0.5;
  }
  return d;
}

/** Prix d'une leçon : épices + un peu du type principal du coup. */
export function lessonCost(m: AttackMove, level: number): Partial<Record<IngType, number>> {
  const needs = RECIPE_BY_MOVE[m]?.needs;
  const main = (needs && ING_TYPES.find((t) => t !== 'epice' && needs[t] === Math.max(...Object.values(needs)))) ?? 'legume';
  // À l'échelle des prix des recettes (quelques dizaines d'ingrédients).
  return { epice: Math.ceil(level / 3), [main]: 4 * level };
}

/** Une leçon apporte le quart du niveau en cours. */
export function lessonXp(level: number): number {
  return Math.ceil(xpToNext(level) * 0.25);
}
