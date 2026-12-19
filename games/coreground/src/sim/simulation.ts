// Simulation : avance d'un tick fixe à partir de l'état précédent et des entrées
// de chaque joueur. Elle ne connaît ni Three.js, ni le DOM, ni l'horloge :
// avec le même état de départ et les mêmes entrées, elle donne le même résultat.
// C'est ce qui permettra plus tard de la faire tourner chez plusieurs joueurs.

import { generateCity, nearestRoadPoint, type CityLayout } from './city';
import { createCarState, stepCar } from './car';
import { datan2, dcos, dsin } from './dmath';
import { carById } from './cars';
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
  constructor(seed = CITY_SEED, carId = 'sora') {
    this.city = generateCity(seed);
    const sp = this.city.spawn;
    this.cars.push({
      id: 0,
      carId: carById(carId).id,
      spec: carById(carId).spec,
      state: createCarState(sp.x, sp.z, sp.heading, sp.y),
      spawn: { ...sp },
    });
  }

  /** Change le modèle d'une voiture (garage, choix au départ). L'état est conservé. */
  setCar(index: number, carId: string): void {
    const entry = carById(carId);
    this.cars[index].carId = entry.id;
    this.cars[index].spec = entry.spec;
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
   * Remise en piste : sur le point de route le plus proche, dans le sens de la
   * route le plus proche du cap actuel, voie de droite. Garde score et nitro.
   */
  resetOnRoad(car: CarEntity): void {
    const s = car.state;
    const { road, index } = nearestRoadPoint(this.city, s.x, s.z, s.y);
    const r = this.city.roads[road];
    // Évite de réapparaître au milieu d'un carrefour : décale de quelques points.
    const n = r.points.length;
    const i = r.closed ? index : Math.max(4, Math.min(n - 5, index));
    const p = r.points[i], t = r.tangents[i];
    let fx = t.x, fz = t.z;
    if (fx * dsin(s.heading) + fz * dcos(s.heading) < 0) { fx = -fx; fz = -fz; }
    const lane = r.width * 0.22;
    // Droite du conducteur roulant vers (fx, fz) : (-fz, fx).
    const fresh = createCarState(p.x - fz * lane, p.z + fx * lane, datan2(fx, fz), r.heights[i]);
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
