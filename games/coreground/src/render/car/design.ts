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
  /** Détails de style (pièces rapportées). */
  style: CarStyle;
}

export interface CarStyle {
  /** Phares : ronds doubles (années 60), escamotables (80), projecteurs (90), bandeau LED (néo-rétro). */
  headlights: 'round' | 'popup' | 'projector' | 'strip';
  /** Feux arrière : ronds, bandeau à deux blocs, fine ligne LED. */
  taillights: 'round' | 'bar' | 'strip';
  /** Aileron : aucun, becquet de coffre, grand aileron. */
  wing: 'none' | 'duck' | 'big';
  /** Pare-chocs chromés (lames avant / arrière). */
  chromeBumpers: boolean;
  /** Écope sur le capot. */
  hoodScoop: boolean;
  /** Sorties d'échappement (x), à l'arrière. */
  exhaustX: number[];
  /** Couleur de série. */
  paint: string;
  /** Texte de la plaque (fictif). */
  plate: string;
}

/** Sora R9 : coupé deux portes à hayon fuyant, esprit fin des années 90, grand aileron. */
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
  style: {
    headlights: 'projector', taillights: 'bar', wing: 'big', chromeBumpers: false, hoodScoop: false,
    exhaustX: [-0.52, -0.4], paint: '#1f8fd1', plate: 'SR9 042',
  },
};

/** Bastion 68 : muscle car des années 60, long capot, poupe courte, chromes. */
export const BASTION_DESIGN: CarDesign = {
  length: 4.95,
  frontAxle: 1.58,
  rearAxle: -1.42,
  wheelRadius: 0.345,
  track: 0.82,
  halfWidth: [[-2.475, 0.86], [-2.2, 0.93], [-1.2, 0.95], [0, 0.94], [1.4, 0.93], [2.2, 0.9], [2.475, 0.84]],
  bottom: [[-2.475, 0.42], [-2.1, 0.31], [0, 0.29], [2.1, 0.3], [2.475, 0.4]],
  belt: [[-2.475, 0.84], [-2.1, 0.9], [-1.0, 0.9], [0, 0.89], [0.4, 0.87], [1.6, 0.84], [2.2, 0.82], [2.475, 0.76]],
  cabin: [[-1.9, 0], [-1.25, 0.32], [-0.75, 0.38], [-0.05, 0.37], [0.42, 0]],
  roofHalfWidth: 0.64,
  noseRadius: 0.22,
  tailRadius: 0.2,
  fenderFlare: 0.045,
  windshieldBase: 0.42,
  windshieldTop: -0.08,
  rearWindowTop: -1.05,
  rearWindowBase: -1.85,
  bPillar: -0.72,
  doorFront: 0.3,
  doorRear: -0.95,
  style: {
    headlights: 'round', taillights: 'round', wing: 'duck', chromeBumpers: true, hoodScoop: true,
    exhaustX: [-0.6, 0.6], paint: '#a3142c', plate: 'BST 680',
  },
};

/** Pulse 84 : petite sportive anguleuse des années 80, nez en coin, phares escamotables. */
export const PULSE_DESIGN: CarDesign = {
  length: 4.1,
  frontAxle: 1.32,
  rearAxle: -1.2,
  wheelRadius: 0.31,
  track: 0.74,
  halfWidth: [[-2.05, 0.8], [-1.8, 0.83], [-0.5, 0.84], [1.0, 0.83], [1.8, 0.8], [2.05, 0.74]],
  bottom: [[-2.05, 0.4], [-1.7, 0.28], [0, 0.26], [1.8, 0.26], [2.05, 0.3]],
  belt: [[-2.05, 0.9], [-1.7, 0.95], [-0.8, 0.93], [0.2, 0.86], [0.7, 0.8], [1.5, 0.7], [1.95, 0.62], [2.05, 0.56]],
  cabin: [[-1.72, 0], [-1.25, 0.26], [-0.85, 0.34], [-0.05, 0.35], [0.78, 0]],
  roofHalfWidth: 0.62,
  noseRadius: 0.16,
  tailRadius: 0.14,
  fenderFlare: 0.02,
  windshieldBase: 0.76,
  windshieldTop: 0.02,
  rearWindowTop: -0.9,
  rearWindowBase: -1.62,
  bPillar: -0.45,
  doorFront: 0.68,
  doorRear: -0.72,
  style: {
    headlights: 'popup', taillights: 'bar', wing: 'duck', chromeBumpers: false, hoodScoop: false,
    exhaustX: [0.45], paint: '#e6e1d4', plate: 'PLS 840',
  },
};

/** Lumen S : revisite néo-rétro des années 2010, basse, large, lignes lisses, LED. */
export const LUMEN_DESIGN: CarDesign = {
  length: 4.6,
  frontAxle: 1.45,
  rearAxle: -1.35,
  wheelRadius: 0.36,
  track: 0.84,
  halfWidth: [[-2.3, 0.84], [-1.9, 0.95], [-1.3, 0.98], [0, 0.94], [1.3, 0.95], [1.95, 0.9], [2.3, 0.78]],
  bottom: [[-2.3, 0.42], [-1.95, 0.27], [0, 0.25], [1.95, 0.25], [2.3, 0.32]],
  belt: [[-2.3, 0.86], [-1.95, 0.92], [-1.3, 0.9], [0, 0.86], [0.5, 0.83], [1.5, 0.75], [2.05, 0.68], [2.3, 0.6]],
  cabin: [[-1.72, 0], [-0.98, 0.26], [-0.5, 0.3], [-0.1, 0.29], [0.62, 0]],
  roofHalfWidth: 0.6,
  noseRadius: 0.38,
  tailRadius: 0.32,
  fenderFlare: 0.06,
  windshieldBase: 0.6,
  windshieldTop: -0.12,
  rearWindowTop: -0.88,
  rearWindowBase: -1.62,
  bPillar: -0.6,
  doorFront: 0.5,
  doorRear: -0.85,
  style: {
    headlights: 'strip', taillights: 'strip', wing: 'none', chromeBumpers: false, hoodScoop: false,
    exhaustX: [-0.3, -0.18, 0.18, 0.3], paint: '#ff6a1a', plate: 'LMN 010',
  },
};
