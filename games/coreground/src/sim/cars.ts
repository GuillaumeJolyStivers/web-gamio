// Catalogue des voitures. Une seule pour l'étape 1 : un coupé d'essai.
// Les 4 voitures fictives de la version 1 arriveront à l'étape 4.

import type { CarSpec } from './types';

export const TEST_COUPE: CarSpec = {
  name: 'Coupé d\u2019essai',
  topSpeed: 62, // ~223 km/h
  accel: 9.5,
  brake: 22,
  reverseSpeed: 9,
  wheelBase: 2.55,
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
