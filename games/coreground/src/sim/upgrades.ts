// Améliorations de performances : 4 familles, 3 niveaux chacune. Elles modifient
// la fiche technique (CarSpec) de façon déterministe : deux joueurs avec les mêmes
// réglages obtiennent exactement la même voiture.

import type { CarSpec } from './types';

export type UpgradeKey = 'engine' | 'gearbox' | 'tires' | 'nitro';

export type Tune = Record<UpgradeKey, number>;

export const MAX_LEVEL = 3;

export const UPGRADES: { key: UpgradeKey; name: string; blurb: string }[] = [
  { key: 'engine', name: 'Moteur', blurb: 'Admission, arbres à cames, cartographie : plus d’accélération.' },
  { key: 'gearbox', name: 'Transmission', blurb: 'Boîte et pont plus longs, échappement libéré : plus de vitesse de pointe.' },
  { key: 'tires', name: 'Pneus et châssis', blurb: 'Gommes tendres, suspension raffermie : adhérence, freinage, vivacité.' },
  { key: 'nitro', name: 'Nitro', blurb: 'Bouteille plus grosse et injecteurs : poussée plus forte et plus longue.' },
];

export function stockTune(): Tune {
  return { engine: 0, gearbox: 0, tires: 0, nitro: 0 };
}

/** Fiche technique après améliorations. */
export function tunedSpec(base: CarSpec, tune: Tune): CarSpec {
  const e = tune.engine, g = tune.gearbox, t = tune.tires, n = tune.nitro;
  const top = 1 + 0.045 * g;
  return {
    ...base,
    accel: base.accel * (1 + 0.08 * e),
    topSpeed: base.topSpeed * top,
    gears: base.gears.map((v) => v * top),
    grip: base.grip * (1 + 0.07 * t),
    maxSteer: base.maxSteer * (1 + 0.03 * t),
    brake: base.brake * (1 + 0.06 * t),
    driftTurn: base.driftTurn * (1 + 0.04 * t),
    nitroAccel: base.nitroAccel * (1 + 0.12 * n),
    nitroTopBoost: base.nitroTopBoost + 0.02 * n,
    nitroDuration: base.nitroDuration * (1 + 0.15 * n),
  };
}
