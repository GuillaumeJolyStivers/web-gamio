// Types communs du bestiaire (voir ENNEMIS.md).

import type { Shape } from '../render/lowpoly';

export type Role = 'sbire' | 'costaud' | 'tireur' | 'rapide' | 'soutien' | 'caid';
export type Matter = 'legume' | 'viande' | 'patisserie';

/**
 * Encombrement du corps, pour que les bras le contournent : demi-profondeur (x) et
 * demi-largeur (z) à la hauteur y, dans le repère du corps avant son pivot `turn`.
 */
export interface Hull {
  y0: number;
  y1: number;
  turn: number;
  /** Section rectangulaire (boîtes) plutôt qu'ovale. */
  box?: boolean;
  rx: (y: number) => number;
  rz: (y: number) => number;
}

export interface EnemyDef {
  id: string;
  name: string;
  role: Role;
  family: string;
  matter: Matter;
  /** Nom de l'ingrédient lâché (sinon le nom de l'ennemi). */
  ingredient?: string;

  // --- Squelette générique : corps + bras + jambes de voyou ---
  /** Hauteur des hanches (longueur des jambes). */
  legLen: number;
  legW: number;
  armLen: number;
  armW: number;
  fist: number;
  /** Position de l'épaule droite (z < 0) ; la gauche est symétrique, sauf `shoulderL`. */
  shoulder: [number, number, number];
  /** Épaule gauche quand le corps est pivoté. */
  shoulderL?: [number, number, number];
  hull?: Hull;
  hipSpread: number;
  limb: string;
  shoe: string;
  /** Corps, visage et accessoires, dans le repère du corps (origine aux hanches, avant = +X). */
  body: (s: Shape) => void;
  /** Objet tenu dans la main gauche (bouclier…), repère de la main. */
  offhand?: (s: Shape) => void;
  /** Projectile lancé par un tireur. */
  projectile?: (s: Shape) => void;
  /** Couleur des gants. */
  glove?: string;
  /** Bagues, gants… ajoutés aux poings. */
  fistDeco?: (s: Shape, side: 1 | -1) => void;

  // --- Découpe ---
  skin: string;
  flesh: string;
  juice: string;
  /** Diamètre des tranches. */
  sliceD: number;
  /** Couleur de feuilles qui volent à la découpe (fanes). */
  leaf?: string;
  /** Tache au sol qui dure (betterave). */
  stain?: number;

  // --- Combat (démo de l'étape 2, équilibrage réel à l'étape 3) ---
  hp: number;
  speed: number;
  /** Distance d'engagement devant Gaspard. */
  reach: number;
  cooldown: number;
  /** Rayon de collision au sol. */
  radius: number;
  scale?: number;
}
