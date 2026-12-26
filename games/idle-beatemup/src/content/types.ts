// Types communs du bestiaire (voir ENNEMIS.md).

import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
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

/** Couvercle mobile d'une carapace (render/enemy-lid.ts). Repère du corps avant pivot. */
export interface LidDef {
  /** Charnière : axe parallèle à Z. */
  hinge: [number, number, number];
  /** Angles depuis l'horizontale avant, ouvert et fermé. */
  open: number;
  closed: number;
  /** Valve mobile, origine à la charnière, angle 0 (vers +X, bombé vers +Y). */
  build: (s: Shape) => void;
  /** Une fissure par cran, même repère que `build`. */
  cracks?: ((s: Shape) => void)[];
  /** Couleurs des éclats (coque, nacre, jus) ; absent = pas de particules. */
  chips?: [string, string, string];
  /** Parties fixes du corps, jamais aplaties (valve basse). */
  base?: (s: Shape) => void;
  /** Yeux qui ne paraissent que fermé, dans la fente. */
  eyes?: (s: Shape) => void;
  /** Écrasement de la chair une fois fermé, autour de la hauteur `floor`. */
  squash: { floor: number; sy: number; sx: number; sz: number };
  /** Hauteur de l'origine du corps quand la coquille est posée. */
  rest: number;
  /** Point des étincelles (x, y), largeur, hauteur de tête, sol, taille des éclats. */
  spark: [number, number];
  width: number;
  head: number;
  ground: number;
  size: number;
}

/** Pièce mobile d'un boss (voile, volet, canon…), pendue au corps à `at`. */
export interface RigPiece {
  id: string;
  at: [number, number, number];
  build: (s: Shape) => void;
  /** Cachée tant que le caïd n'a pas atteint cette phase (1 = première). */
  depuis?: number;
  /** La pièce se tourne par `rotationQuaternion`. */
  quaternion?: boolean;
  /** `etape` : phases franchies ; `depuis(n)` : secondes depuis la phase n. */
  anim: (node: TransformNode, t: number, etape: number, depuis: (n: number) => number) => void;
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
  /** Pièces mobiles (boss), animées selon la phase. */
  rig?: RigPiece[];
  /** Carapace à couvercle qui se ferme. */
  lid?: LidDef;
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
