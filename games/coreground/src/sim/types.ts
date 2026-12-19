// Types partagés par la simulation. Tout ici est fait de nombres simples :
// l'état se copie, se sérialise en JSON et s'enverra tel quel sur le réseau.

/** Fréquence fixe de la simulation (ticks par seconde). */
export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;

/** Boutons d'une entrée, en masque de bits. */
export const BTN_HANDBRAKE = 1;
export const BTN_NITRO = 2;
export const BTN_RESET = 4;

/**
 * Entrée d'un joueur pour UN tick, quantifiée en entiers (4 octets sur le réseau).
 * steer : -127 (gauche) .. 127 (droite). throttle et brake : 0 .. 255.
 */
export interface InputFrame {
  steer: number;
  throttle: number;
  brake: number;
  buttons: number;
}

export const NEUTRAL_INPUT: Readonly<InputFrame> = { steer: 0, throttle: 0, brake: 0, buttons: 0 };

/** Caractéristiques d'une voiture (fixes pendant une course). */
export interface CarSpec {
  name: string;
  /** Vitesse maximale en m/s. */
  topSpeed: number;
  /** Accélération à l'arrêt en m/s². */
  accel: number;
  /** Décélération au freinage en m/s². */
  brake: number;
  /** Vitesse maximale en marche arrière, m/s. */
  reverseSpeed: number;
  /** Empattement en mètres (rayon de braquage). */
  wheelBase: number;
  /** Angle de braquage maximal à basse vitesse, radians. */
  maxSteer: number;
  /** Adhérence latérale (plus grand = moins de glisse). */
  grip: number;
  /** Adhérence latérale résiduelle pendant une glisse (0..1 de grip). */
  driftGrip: number;
  /** Rapports de boîte : vitesse (m/s) à laquelle chaque rapport atteint la zone rouge. */
  gears: number[];
  /** Demi-longueur et demi-largeur de la caisse, mètres. */
  halfLength: number;
  halfWidth: number;
}

/** État dynamique d'une voiture. */
export interface CarState {
  x: number;
  z: number;
  /** Cap en radians ; 0 = vers +z, positif = vers +x. */
  heading: number;
  vx: number;
  vz: number;
  yawRate: number;
  /** Braquage lissé, -1..1. */
  steer: number;
  /** Régime moteur normalisé 0..1 (ralenti .. zone rouge). */
  rpm: number;
  /** Rapport engagé : -1 marche arrière, 1..n marche avant. */
  gear: number;
  /** Ticks restants avant le prochain changement de rapport possible. */
  shiftCooldown: number;
  /** Intensité de glisse 0..1 (fumée, crissements, score de drift plus tard). */
  slip: number;
  /** 1 pendant une glisse contrôlée (drift), 0 sinon. */
  drift: number;
  /** Rotation cumulée des roues, radians (visuel). */
  wheelSpin: number;
  /** Intensité du dernier choc 0..1, décroît (secousse caméra, son). */
  impact: number;
}

export interface CarEntity {
  id: number;
  spec: CarSpec;
  state: CarState;
  /** Point de réapparition. */
  spawn: { x: number; z: number; heading: number };
}

/** Mur ou bordure : segment de collision dans le plan (x, z). */
export interface Segment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
}

/** Obstacle circulaire (pilier, plot, lampadaire). */
export interface Circle {
  x: number;
  z: number;
  r: number;
}

/** Géométrie de collision statique d'un lieu. */
export interface WorldCollision {
  segments: Segment[];
  circles: Circle[];
}
