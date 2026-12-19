// Simulation : avance d'un tick fixe à partir de l'état précédent et des entrées
// de chaque joueur. Elle ne connaît ni Three.js, ni le DOM, ni l'horloge :
// avec le même état de départ et les mêmes entrées, elle donne le même résultat.
// C'est ce qui permettra plus tard de la faire tourner chez plusieurs joueurs.

import { createArena, type ArenaLayout } from './arena';
import { createCarState, stepCar } from './car';
import { TEST_COUPE } from './cars';
import { BTN_RESET, NEUTRAL_INPUT, type CarEntity, type CarState, type InputFrame } from './types';

export interface SimSnapshot {
  tick: number;
  cars: { id: number; state: CarState }[];
}

export class Simulation {
  tick = 0;
  readonly arena: ArenaLayout;
  readonly cars: CarEntity[] = [];

  constructor() {
    this.arena = createArena();
    const sp = this.arena.spawn;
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
        car.state = createCarState(car.spawn.x, car.spawn.z, car.spawn.heading);
        continue;
      }
      stepCar(car, input, this.arena.collision);
    }
    this.tick++;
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
