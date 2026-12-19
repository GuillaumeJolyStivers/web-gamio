// Simulation : avance d'un tick fixe à partir de l'état précédent et des entrées
// de chaque joueur. Elle ne connaît ni Three.js, ni le DOM, ni l'horloge :
// avec le même état de départ et les mêmes entrées, elle donne le même résultat.
// C'est ce qui permettra plus tard de la faire tourner chez plusieurs joueurs.

import { generateCity, type CityLayout } from './city';
import { createCarState, stepCar } from './car';
import { PI, dcos, dsin, wrapAngle } from './dmath';
import { TEST_COUPE } from './cars';
import { BTN_RESET, NEUTRAL_INPUT, type CarEntity, type CarState, type InputFrame } from './types';

/** Graine du quartier de la version 1. */
export const CITY_SEED = 20261219;

export interface SimSnapshot {
  tick: number;
  cars: { id: number; state: CarState }[];
}

export class Simulation {
  tick = 0;
  readonly city: CityLayout;
  readonly cars: CarEntity[] = [];

  /** seed : graine de la ville (identique pour tous les joueurs d'une partie). */
  constructor(seed = CITY_SEED) {
    this.city = generateCity(seed);
    const sp = this.city.spawn;
    this.cars.push({
      id: 0,
      spec: TEST_COUPE,
      state: createCarState(sp.x, sp.z, sp.heading),
      spawn: { ...sp },
    });
  }

  /** Avance d'un tick. inputs[i] est l'entrée de la voiture d'indice i. */
  step(inputs: readonly InputFrame[]): void {
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const input = inputs[i] ?? NEUTRAL_INPUT;
      if (input.buttons & BTN_RESET) {
        this.resetOnRoad(car);
        continue;
      }
      stepCar(car, input, this.city.collision);
    }
    this.tick++;
  }

  /**
   * Remise en piste : sur l'axe de route le plus proche, dans le sens de route
   * le plus proche du cap actuel. Garde le score et la nitro.
   */
  resetOnRoad(car: CarEntity): void {
    const s = car.state;
    let best = Infinity, bx = car.spawn.x, bz = car.spawn.z, alongZ = true;
    for (const e of this.city.edges) {
      const a = this.city.nodes[e.a], b = this.city.nodes[e.b];
      const dx = b.x - a.x, dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      let t = ((s.x - a.x) * dx + (s.z - a.z) * dz) / len2;
      t = t < 0.15 ? 0.15 : t > 0.85 ? 0.85 : t; // hors des carrefours
      const px = a.x + dx * t, pz = a.z + dz * t;
      const d = (px - s.x) * (px - s.x) + (pz - s.z) * (pz - s.z);
      if (d < best) { best = d; bx = px; bz = pz; alongZ = dx === 0; }
    }
    // Cap aligné sur la route : 0 / PI (axe z) ou ±PI/2 (axe x), le plus proche du cap actuel.
    const options = alongZ ? [0, PI] : [PI / 2, -PI / 2];
    let heading = options[0];
    if (Math.abs(wrapAngle(s.heading - options[1])) < Math.abs(wrapAngle(s.heading - options[0]))) heading = options[1];
    // Voie de droite : décalage de 2,5 m vers la droite du sens de marche.
    const fresh = createCarState(bx - dcos(heading) * 2.5, bz + dsin(heading) * 2.5, heading);
    fresh.nitro = s.nitro;
    fresh.driftScore = s.driftScore;
    fresh.ticks = s.ticks;
    car.state = fresh;
  }

  /** Copie complète de l'état dynamique (sérialisable en JSON). */
  snapshot(): SimSnapshot {
    return {
      tick: this.tick,
      cars: this.cars.map((c) => ({ id: c.id, state: { ...c.state } })),
    };
  }

  restore(snap: SimSnapshot): void {
    this.tick = snap.tick;
    for (const c of snap.cars) {
      const car = this.cars.find((k) => k.id === c.id);
      if (car) car.state = { ...c.state };
    }
  }
}
