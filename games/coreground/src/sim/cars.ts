// Catalogue des voitures (fictives, aucune marque réelle). Chaque fiche fixe la
// conduite ; l'apparence correspondante est dans render/car/catalog.ts.

import type { CarSpec } from './types';

export interface CarEntry {
  id: string;
  name: string;
  /** Époque d'inspiration, affichée dans le garage. */
  era: string;
  /** Description courte. */
  blurb: string;
  spec: CarSpec;
}

const SORA_R9: CarSpec = {
  name: 'Sora R9',
  topSpeed: 62, // ~223 km/h
  accel: 9.5,
  brake: 22,
  reverseSpeed: 9,
  wheelBase: 2.65,
  maxSteer: 0.62,
  grip: 11,
  gears: [13, 23, 33, 43, 53, 63],
  driftTurn: 0.95,
  driftAngle: 0.4,
  driftMaxAngle: 0.72,
  nitroAccel: 6,
  nitroTopBoost: 0.22,
  nitroDuration: 4,
  halfLength: 2.2,
  halfWidth: 0.92,
};

const BASTION_68: CarSpec = {
  name: 'Bastion 68',
  topSpeed: 60, // ~216 km/h
  accel: 10.8, // gros moteur : arrachage puissant
  brake: 18,
  reverseSpeed: 9,
  wheelBase: 3.0,
  maxSteer: 0.55,
  grip: 9, // pneus étroits : la poupe décroche facilement
  gears: [15, 27, 40, 52, 61],
  driftTurn: 0.85,
  driftAngle: 0.5,
  driftMaxAngle: 0.8,
  nitroAccel: 5.5,
  nitroTopBoost: 0.2,
  nitroDuration: 4.5,
  halfLength: 2.45,
  halfWidth: 0.98,
};

const PULSE_84: CarSpec = {
  name: 'Pulse 84',
  topSpeed: 55, // ~198 km/h
  accel: 9.2,
  brake: 24,
  reverseSpeed: 9,
  wheelBase: 2.52,
  maxSteer: 0.7, // très agile
  grip: 12,
  gears: [11, 20, 29, 38, 47, 56],
  driftTurn: 1.08,
  driftAngle: 0.42,
  driftMaxAngle: 0.75,
  nitroAccel: 7, // petite voiture, gros coup de nitro
  nitroTopBoost: 0.26,
  nitroDuration: 3.6,
  halfLength: 2.02,
  halfWidth: 0.86,
};

const LUMEN_S: CarSpec = {
  name: 'Lumen S',
  topSpeed: 70, // ~252 km/h
  accel: 11,
  brake: 26,
  reverseSpeed: 10,
  wheelBase: 2.8,
  maxSteer: 0.6,
  grip: 13.5,
  gears: [14, 26, 38, 49, 60, 71],
  driftTurn: 0.98,
  driftAngle: 0.36,
  driftMaxAngle: 0.68,
  nitroAccel: 6,
  nitroTopBoost: 0.2,
  nitroDuration: 4.2,
  halfLength: 2.28,
  halfWidth: 0.99,
};

export const CAR_CATALOG: CarEntry[] = [
  { id: 'sora', name: 'Sora R9', era: 'Années 90', blurb: 'Coupé équilibré, grand aileron. La valeur sûre.', spec: SORA_R9 },
  { id: 'bastion', name: 'Bastion 68', era: 'Années 60', blurb: 'Muscle car : couple énorme, poupe joueuse, chromes.', spec: BASTION_68 },
  { id: 'pulse', name: 'Pulse 84', era: 'Années 80', blurb: 'Petite et vive, phares escamotables. Reine des virages.', spec: PULSE_84 },
  { id: 'lumen', name: 'Lumen S', era: 'Néo-rétro', blurb: 'Revisite moderne : la plus rapide et la plus accrocheuse.', spec: LUMEN_S },
];

export function carById(id: string): CarEntry {
  return CAR_CATALOG.find((c) => c.id === id) ?? CAR_CATALOG[0];
}

/** Notes 0..1 pour l'affichage (vitesse, accélération, tenue, glisse). */
export function carRatings(spec: CarSpec): { speed: number; accel: number; grip: number; drift: number } {
  const n = (v: number, lo: number, hi: number) => Math.max(0.08, Math.min(1, (v - lo) / (hi - lo)));
  return {
    speed: n(spec.topSpeed, 50, 80),
    accel: n(spec.accel + spec.nitroAccel * 0.3, 10, 16.5),
    grip: n(spec.grip + spec.maxSteer * 6, 12, 21),
    drift: n(spec.driftMaxAngle * 10 + spec.driftTurn * 3 - spec.grip * 0.25, 6.5, 9.5),
  };
}

/** Compatibilité : voiture par défaut. */
export const TEST_COUPE = SORA_R9;
