// Garde-robe de Gaspard : le type d'apparence (`HeroLook`), les couleurs de base et
// l'assemblage des pièces. Les modèles sont dans wardrobe-tete.ts, wardrobe-corps.ts
// et wardrobe-lame.ts. La cicatrice au sourcil et la brûlure à l'avant-bras droit
// sont posées quoi qu'on porte : c'est Gaspard.

import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Shape } from './lowpoly';
import { buildHead } from './wardrobe-tete';
import { buildApron, buildForearm, buildHand, buildShin, buildThigh, buildTorso, buildUpperArm } from './wardrobe-corps';
import { buildKnife } from './wardrobe-lame';

/**
 * Apparence complète. Les cinq premiers champs existent depuis l'équipement ; les
 * autres sont facultatifs (identifiants de pièces du catalogue sans le préfixe de
 * catégorie, ex. `toque`) : absents, on retrouve le Gaspard d'origine.
 */
export interface HeroLook {
  /** Couleur de la coiffe. */
  bandana: string;
  /** Couleur du tablier. */
  apron: string;
  /** Métal de la lame. */
  blade: string;
  handle: string;
  /** Forme de lame de l'équipement : 0 = chef, 1 = hachoir, 2 = santoku. Ignorée si `arme`. */
  shape: number;
  coiffe?: string;
  tenue?: string;
  /** Couleur principale de la tenue (sinon celle de la pièce). */
  tenueColor?: string;
  tablier?: string;
  arme?: string;
  coiffure?: string;
  barbe?: string;
  /** Couleur des cheveux et de la barbe. */
  hairColor?: string;
  accessoire?: string;
  accColor?: string;
}

export const SKIN = '#e0a57c';
export const HAIR = '#2b1d16';
export const STEEL = '#8e979e';

export function shadeHex(hex: string, k: number): string {
  const c = Color3.FromHexString(hex);
  return new Color3(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)).toHexString();
}

/** Parties du corps à reconstruire quand l'apparence change (un maillage chacune). */
export type Part = 'torso' | 'head' | 'armR' | 'armL' | 'foreR' | 'foreL' | 'handR' | 'handL' | 'thighR' | 'thighL' | 'apronR' | 'apronL' | 'shinR' | 'shinL' | 'knife';

export const BUILDERS: Record<Part, (look: HeroLook) => Shape> = {
  torso: buildTorso,
  head: buildHead,
  armR: (l) => buildUpperArm(l, -1),
  armL: (l) => buildUpperArm(l, 1),
  foreR: (l) => buildForearm(l, true, -1),
  foreL: (l) => buildForearm(l, false, 1),
  handR: (l) => buildHand(l, -1),
  handL: (l) => buildHand(l, 1),
  thighR: (l) => buildThigh(l, -1),
  thighL: (l) => buildThigh(l, 1),
  apronR: (l) => buildApron(l, -1),
  apronL: (l) => buildApron(l, 1),
  shinR: (l) => buildShin(l, -1),
  shinL: (l) => buildShin(l, 1),
  knife: buildKnife,
};
