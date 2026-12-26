// Animation jouée pour un coup : la sienne si hero.ts la connaît, sinon celle du
// coup d'origine le plus proche (`MoveDef.base`), avec les vraies statistiques.

import { CUT_OF, Hero, type HeroAction } from '../render/hero';
import { EXTRA_CUTS } from '../render/moveAnims';
import { SABRE_CUTS } from '../render/moveAnims-sabre';
import type { SabreMove } from './moves-sabre';
import { LELE_CUTS } from '../render/moveAnims-lele';
import type { LeleMove } from './moves-lele';
import { MOVES, type AttackMove, type BaseMove, type ExtraMove } from './moves';

/** Nombre d'impacts des animations d'origine. */
const BASE_HITS: Partial<Record<BaseMove, number>> = { brunoise: 3, service: 4 };

export interface MoveAnim {
  action: HeroAction;
  /** Impacts que déclenchera l'animation. */
  hits: number;
}

export function moveAnim(id: AttackMove): MoveAnim {
  try {
    Hero.duration(id as HeroAction); // lève une erreur si l'action n'existe pas
    return { action: id as HeroAction, hits: MOVES[id].hits };
  } catch {
    const base = MOVES[id].base;
    return { action: base, hits: BASE_HITS[base] ?? 1 };
  }
}

export function cutOf(id: AttackMove): 'tranches' | 'julienne' | 'des' {
  return LELE_CUTS[id as LeleMove] ?? SABRE_CUTS[id as SabreMove] ?? EXTRA_CUTS[id as ExtraMove] ?? CUT_OF[id as BaseMove] ?? 'tranches';
}
