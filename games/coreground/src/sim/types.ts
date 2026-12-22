import type { CollisionGrid } from './collisionGrid';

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
  /** Rapports de boîte : vitesse (m/s) à laquelle chaque rapport atteint la zone rouge. */
  gears: number[];
  /** Glisse : vitesse de rotation de la trajectoire (rad/s, à 25 m/s). */
  driftTurn: number;
  /** Glisse : angle de caisse de base et angle maximal (radians). */
  driftAngle: number;
  driftMaxAngle: number;
  /** Nitro : accélération ajoutée (m/s²), gain de vitesse maxi (ratio), durée d'une réserve pleine (s). */
  nitroAccel: number;
  nitroTopBoost: number;
  nitroDuration: number;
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
  /** Glisse contrôlée : 0 = non, -1 / +1 = côté (+1 = virage à droite). */
  drift: number;
  /** Angle de caisse par rapport à la trajectoire (radians, signé). */
  driftAngle: number;
  /** Réserve de nitro 0..1 et 1 si la nitro est active. */
  nitro: number;
  boost: number;
  /** Chaîne de glisse en cours : points, durée (ticks), ticks depuis la dernière glisse. */
  chainPoints: number;
  chainTicks: number;
  chainIdle: number;
  /** Points de glisse encaissés (chaînes terminées sans choc). */
  driftScore: number;
  /** Dernière chaîne encaissée (points) et tick où elle l'a été (pour l'affichage). */
  lastChain: number;
  lastChainTick: number;
  /** Compteur de ticks propre à la voiture. */
  ticks: number;
  /** Rotation cumulée des roues, radians (visuel). */
  wheelSpin: number;
  /** Intensité du dernier choc 0..1, décroît (secousse caméra, son). */
  impact: number;
  /** Altitude de la voiture (m) et vitesse verticale (m/s). */
  y: number;
  vy: number;
  /** 1 en l'air (saut), 0 au sol. */
  air: number;
  /** Pente de la chaussée dans le sens de la voiture (montée positive, sans unité). */
  grade: number;
}

export interface CarEntity {
  id: number;
  /** Modèle du catalogue (sim/cars.ts). */
  carId: string;
  /** Fiche technique effective (modèle + améliorations). */
  spec: CarSpec;
  /** Niveaux d'amélioration (moteur, transmission, pneus, nitro), 0..3. */
  tune: { engine: number; gearbox: number; tires: number; nitro: number };
  state: CarState;
  /** Point de réapparition. */
  spawn: { x: number; z: number; heading: number; y: number };
}

/** Segment de l'axe d'une route : la chaussée s'étend à hw mètres de part et d'autre. */
export interface LaneSegment {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  hw: number;
  /** Altitude de la chaussée aux deux extrémités. */
  ya: number;
  yb: number;
  /** Indice de la route. */
  road: number;
  /** La chaussée épouse le terrain (toutes les rues) ; faux sur les rampes et le viaduc. */
  follow: boolean;
  /** Au niveau du sol : découpe le trottoir (rues et pied des rampes). */
  ground: boolean;
}

/** Zone roulable circulaire et plate (carrefour, aire de glisse) à l'altitude y. */
export interface DrivableArea {
  x: number;
  z: number;
  r: number;
  y: number;
}

/** Cercle (zone roulable ou obstacle). */
export interface Circle {
  x: number;
  z: number;
  r: number;
}

/**
 * Géométrie de collision du monde. La zone roulable est l'union des rubans de
 * route (lanes) et des zones circulaires (areas : carrefours, aire de glisse) ;
 * la voiture est retenue dedans. Les obstacles (plots) se heurtent.
 */
export interface WorldCollision {
  lanes: LaneSegment[];
  areas: DrivableArea[];
  obstacles: Circle[];
  grid: CollisionGrid;
  /** Altitude du terrain naturel (hors chaussées), pour les chutes hors route. */
  terrain: (x: number, z: number) => number;
}
