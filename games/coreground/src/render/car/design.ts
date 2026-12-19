// Paramètres de forme d'une carrosserie. Chaque voiture fictive du jeu sera un
// jeu de paramètres différent passé au même générateur (bodyGeometry.ts).
// Repère local : x = largeur, y = hauteur, z = longueur (avant vers +z). Mètres.

export interface CarDesign {
  length: number;
  /** Position des essieux (z). */
  frontAxle: number;
  rearAxle: number;
  wheelRadius: number;
  /** Demi-voie (x du centre des roues). */
  track: number;
  /** Clés (z, valeur) des profils, de l'arrière vers l'avant. */
  halfWidth: [number, number][];
  /** Hauteur du bas de caisse. */
  bottom: [number, number][];
  /** Hauteur de la ceinture de caisse (capot, flancs, coffre). */
  belt: [number, number][];
  /** Hauteur du pavillon au-dessus de la ceinture (0 hors habitacle). */
  cabin: [number, number][];
  /** Demi-largeur du toit (rentrée de caisse). */
  roofHalfWidth: number;
  /** Rayons d'arrondi du nez et de la poupe. */
  noseRadius: number;
  tailRadius: number;
  /** Élargissement des ailes autour des roues. */
  fenderFlare: number;
  /** Limites pour la texture de détail (z). */
  windshieldBase: number;
  windshieldTop: number;
  rearWindowTop: number;
  rearWindowBase: number;
  bPillar: number;
  doorFront: number;
  doorRear: number;
}

/** Coupé d'essai : sportive deux portes à hayon fuyant, esprit fin des années 90. */
export const COUPE_DESIGN: CarDesign = {
  length: 4.45,
  frontAxle: 1.38,
  rearAxle: -1.27,
  wheelRadius: 0.335,
  track: 0.79,
  halfWidth: [[-2.225, 0.8], [-1.9, 0.875], [-1.2, 0.9], [0, 0.885], [1.3, 0.875], [1.9, 0.84], [2.225, 0.74]],
  bottom: [[-2.225, 0.44], [-1.85, 0.3], [0, 0.27], [1.85, 0.27], [2.225, 0.34]],
  belt: [[-2.225, 0.86], [-1.9, 0.94], [-1.2, 0.95], [0, 0.93], [0.55, 0.895], [1.5, 0.8], [2.0, 0.735], [2.225, 0.66]],
  cabin: [[-1.85, 0], [-1.05, 0.3], [-0.55, 0.325], [-0.15, 0.32], [0.62, 0]],
  roofHalfWidth: 0.6,
  noseRadius: 0.34,
  tailRadius: 0.3,
  fenderFlare: 0.035,
  windshieldBase: 0.6,
  windshieldTop: -0.14,
  rearWindowTop: -0.95,
  rearWindowBase: -1.75,
  bPillar: -0.62,
  doorFront: 0.52,
  doorRear: -0.78,
};
