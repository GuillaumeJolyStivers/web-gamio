// Simulation : avance d'un tick fixe à partir de l'état précédent et des entrées
// de chaque joueur. Elle ne connaît ni Three.js, ni le DOM, ni l'horloge :
// avec le même état de départ et les mêmes entrées, elle donne le même résultat.
// C'est ce qui permettra plus tard de la faire tourner chez plusieurs joueurs.

import { aiInput } from './ai';
import { generateCity, groundDist, nearestRoadPoint, roadY, type CityLayout } from './city';
import { createCarState, stepCar } from './car';
import { CAR_CATALOG, carById } from './cars';
import { datan2, dcos, dsin } from './dmath';
import {
  COUNTDOWN, LINE_OFFSET, eventById, indexAt, medalFor, raceLength, raceTicks, standings, trackRacer,
  type EventDef, type EventState,
} from './events';
import { buildRoute, type Route } from './route';
import { stockTune, tunedSpec, type Tune } from './upgrades';
import { collideCars, collideWithTraffic, indexJunctions, spawnTraffic, stepTraffic, type JunctionIndex, type TrafficCar } from './traffic';
import { BTN_RESET, NEUTRAL_INPUT, TICK_RATE, type CarEntity, type CarState, type InputFrame } from './types';

/** Graine du quartier de la version 1. */
export const CITY_SEED = 20261219;

/** Nombre de voitures de trafic civil. */
export const TRAFFIC_COUNT = 18;

export interface SimSnapshot {
  tick: number;
  cars: { id: number; carId: string; tune: Tune; state: CarState }[];
  traffic: TrafficCar[];
  rng: number;
  event: EventState | null;
}

/** Talent des adversaires (du plus lent au plus rapide). */
const SKILLS = [0.9, 0.95, 1.0];

export class Simulation {
  tick = 0;
  readonly city: CityLayout;
  readonly cars: CarEntity[] = [];
  traffic: TrafficCar[] = [];
  /** État du générateur aléatoire de la simulation (trafic). */
  readonly rng = { state: 0 };
  /** Épreuve en cours, ou null en balade libre. */
  event: EventState | null = null;
  eventDef: EventDef | null = null;
  eventRoute: Route | null = null;
  private readonly junctions: JunctionIndex;
  private readonly routes = new Map<string, Route>();

  /** seed : graine de la ville (identique pour tous les joueurs d'une partie). */
  constructor(seed = CITY_SEED, carId = 'sora', tune: Tune = stockTune()) {
    this.city = generateCity(seed);
    const sp = this.city.spawn;
    this.cars.push({
      id: 0,
      carId: carById(carId).id,
      spec: tunedSpec(carById(carId).spec, tune),
      tune: { ...tune },
      state: createCarState(sp.x, sp.z, sp.heading, sp.y),
      spawn: { ...sp },
    });
    this.junctions = indexJunctions(this.city);
    this.rng.state = (seed ^ 0x5bd1e995) >>> 0;
    this.traffic = spawnTraffic(this.city, TRAFFIC_COUNT, this.rng, sp);
  }

  /** Change le modèle d'une voiture (garage, choix au départ). L'état est conservé. */
  setCar(index: number, carId: string, tune: Tune = stockTune()): void {
    const entry = carById(carId);
    this.cars[index].carId = entry.id;
    this.cars[index].tune = { ...tune };
    this.cars[index].spec = tunedSpec(entry.spec, tune);
  }

  /** Tracé d'une épreuve (construit une fois). */
  routeFor(def: EventDef): Route | null {
    if (!def.route) return null;
    let r = this.routes.get(def.id);
    if (!r) {
      r = buildRoute(this.city, def.route);
      this.routes.set(def.id, r);
    }
    return r;
  }

  /** Point de départ d'une épreuve (balise en ville). */
  eventStart(def: EventDef): { x: number; z: number; y: number; heading: number } {
    const route = this.routeFor(def);
    if (!route) {
      const pad = this.city.pads.find((p) => p.kind === 'drift')!;
      return { x: pad.x, z: pad.z, y: pad.y, heading: 0 };
    }
    const i = indexAt(route, LINE_OFFSET);
    return { x: route.x[i], z: route.z[i], y: route.y[i], heading: datan2(route.tx[i], route.tz[i]) };
  }

  /** Lance une épreuve : grille de départ, adversaires, compte à rebours. */
  startEvent(id: string): void {
    const def = eventById(id);
    if (!def) throw new Error(`Épreuve inconnue : ${id}`);
    this.cars.length = 1;
    const route = this.routeFor(def);
    const player = this.cars[0];
    const ev: EventState = { id, phase: 0, t: 0, racers: [], drivers: [], scoreStart: player.state.driftScore, result: null };
    const keep = player.state;

    if (route) {
      const count = def.opponents + 1;
      const others = CAR_CATALOG.filter((c) => c.id !== player.carId);
      for (let slot = 0; slot < count; slot++) {
        const row = Math.floor(slot / 2), col = slot % 2;
        const s = LINE_OFFSET - 8 - row * 11;
        const idx = indexAt(route, s);
        const lat = count === 1 ? 0 : (col === 0 ? -0.33 : 0.33) * route.hw[idx];
        const tx = route.tx[idx], tz = route.tz[idx];
        // Droite du sens de marche : (-tz, tx).
        const state = createCarState(route.x[idx] - tz * lat, route.z[idx] + tx * lat, datan2(tx, tz), this.sideY(route, idx, lat));
        const isPlayer = slot === count - 1;
        let carIndex = 0;
        if (isPlayer) {
          state.driftScore = keep.driftScore;
          state.ticks = keep.ticks;
          player.state = state;
        } else {
          const model = others[slot % others.length];
          carIndex = this.cars.length;
          this.cars.push({
            // Les adversaires reçoivent les mêmes niveaux d'amélioration que le joueur.
            id: carIndex, carId: model.id, spec: tunedSpec(model.spec, player.tune), tune: { ...player.tune }, state,
            spawn: { x: state.x, z: state.z, heading: state.heading, y: state.y },
          });
          ev.drivers.push({ car: carIndex, skill: SKILLS[slot % SKILLS.length], lane: lat > 0 ? 0.33 : -0.33, idx });
        }
        ev.racers.push({ car: carIndex, idx, progress: route.s[idx] - LINE_OFFSET, finish: -1, wrong: 0, stuck: 0 });
      }
      // Le joueur en premier dans la liste des concurrents.
      ev.racers.sort((a, b) => a.car - b.car);
      // Pas de trafic sur la grille.
      this.traffic = spawnTraffic(this.city, TRAFFIC_COUNT, this.rng, { x: route.x[0], z: route.z[0] });
    } else {
      const pad = this.city.pads.find((p) => p.kind === 'drift')!;
      const state = createCarState(pad.x, pad.z - pad.r * 0.6, 0, pad.y);
      state.driftScore = keep.driftScore;
      state.ticks = keep.ticks;
      player.state = state;
      ev.racers.push({ car: 0, idx: 0, progress: 0, finish: -1, wrong: 0, stuck: 0 });
    }
    this.event = ev;
    this.eventDef = def;
    this.eventRoute = route;
  }

  /** Quitte l'épreuve : retire les adversaires, le joueur reste où il est. */
  endEvent(): void {
    this.cars.length = 1;
    this.event = null;
    this.eventDef = null;
    this.eventRoute = null;
  }

  /** Points de glisse du joueur depuis le début de l'épreuve. */
  eventScore(): number {
    if (!this.event) return 0;
    const s = this.cars[0].state;
    return s.driftScore - this.event.scoreStart + Math.round(s.chainPoints);
  }

  /** Avance d'un tick. inputs[i] est l'entrée de la voiture d'indice i. */
  step(inputs: readonly InputFrame[]): void {
    const ev = this.event;
    const route = this.eventRoute;
    const frame: InputFrame[] = [];
    for (let i = 0; i < this.cars.length; i++) frame.push(inputs[i] ?? NEUTRAL_INPUT);
    if (ev) {
      if (ev.phase === 0) frame[0] = { steer: frame[0].steer, throttle: frame[0].throttle, brake: 0, buttons: 0 };
      if (route) {
        const me = ev.racers.find((r) => r.car === 0)!;
        for (const d of ev.drivers) {
          const r = ev.racers.find((k) => k.car === d.car)!;
          // Après l'arrivée, l'IA continue tranquillement (élastique au minimum).
          frame[d.car] = aiInput(route, d, this.cars, this.traffic, r.finish >= 0 ? 9999 : r.progress - me.progress, ev.phase === 0);
        }
      }
    }
    for (let i = 0; i < this.cars.length; i++) {
      const car = this.cars[i];
      const input = frame[i];
      if (input.buttons & BTN_RESET) {
        const r = ev && route ? ev.racers.find((k) => k.car === i) : undefined;
        if (r && route) this.resetOnRoute(car, route, r.idx);
        else this.resetOnRoad(car);
        continue;
      }
      stepCar(car, input, this.city.collision);
      if (this.isLost(car)) {
        const r = ev && route ? ev.racers.find((k) => k.car === i) : undefined;
        if (r && route) this.resetOnRoute(car, route, r.idx);
        else this.resetOnRoad(car);
      }
    }
    collideCars(this.cars);
    for (const car of this.cars) collideWithTraffic(car, this.traffic);
    stepTraffic(this.city, this.junctions, this.traffic, this.cars, this.rng);
    if (ev) {
      // Compte à rebours : les voitures restent sur la grille (on peut faire chauffer le moteur).
      if (ev.phase === 0) for (const r of ev.racers) {
        const st = this.cars[r.car].state;
        st.vx = st.vz = st.yawRate = 0;
      }
      this.updateEvent(ev);
    }
    this.tick++;
  }

  /**
   * Filet de sécurité : au niveau du sol mais nettement hors de toute chaussée
   * (choc très violent), la voiture est remise en piste.
   */
  private isLost(car: CarEntity): boolean {
    const s = car.state;
    const g = this.city.terrain(s.x, s.z);
    if (s.y < g - 3) return true;
    return !s.air && s.y < g + 0.2 && groundDist(this.city.collision, s.x, s.z, 8) > 4;
  }

  private updateEvent(ev: EventState): void {
    const def = this.eventDef!;
    const route = this.eventRoute;
    ev.t++;
    if (ev.phase === 0) {
      if (ev.t >= COUNTDOWN) ev.phase = 1;
      return;
    }
    const time = raceTicks(ev);
    if (route) {
      const total = raceLength(def, route);
      for (const r of ev.racers) {
        if (r.finish >= 0) continue;
        const car = this.cars[r.car];
        trackRacer(route, r, car);
        if (r.progress >= total) r.finish = time;
        if (r.car !== 0) {
          const sp = Math.sqrt(car.state.vx * car.state.vx + car.state.vz * car.state.vz);
          r.stuck = sp < 2 ? r.stuck + 1 : 0;
          if (r.stuck > 2 * TICK_RATE) {
            // Un peu plus loin sur le tracé, pour ne pas retomber sur l'obstacle.
            const n = route.x.length;
            const idx = route.loop ? (r.idx + 5) % n : Math.min(n - 1, r.idx + 5);
            this.resetOnRoute(car, route, idx);
            r.stuck = 0;
          }
        }
      }
    }
    if (ev.phase !== 1) return;
    const me = ev.racers.find((r) => r.car === 0)!;
    const limit = def.timeLimit ? def.timeLimit * TICK_RATE : Infinity;
    const finished = route ? me.finish >= 0 : false;
    const timeUp = time >= limit;
    if (!finished && !timeUp) return;
    ev.phase = 2;
    const score = this.eventScore();
    const position = standings(ev).indexOf(me) + 1;
    let failed = '';
    if (def.kind === 'drift' && route && !finished) failed = 'Temps écoulé';
    ev.result = {
      position,
      time: finished ? me.finish : -1,
      score,
      medal: failed ? 0 : medalFor(def, position, score),
      failed,
    };
  }

  /** Altitude de la chaussée à `lat` mètres à droite du point idx d'un tracé. */
  sideY(route: Route, idx: number, lat: number): number {
    const x = route.x[idx], z = route.z[idx], t = this.city.terrain;
    // Sur le viaduc le tablier est plat en travers ; ailleurs on suit le terrain.
    if (route.y[idx] - t(x, z) > 0.01) return route.y[idx];
    return t(x - route.tz[idx] * lat, z + route.tx[idx] * lat);
  }

  /** Remise sur le tracé d'une épreuve, au point d'indice idx. */
  resetOnRoute(car: CarEntity, route: Route, idx: number): void {
    const s = car.state;
    const tx = route.tx[idx], tz = route.tz[idx];
    const lat = route.hw[idx] * 0.25;
    const fresh = createCarState(route.x[idx] - tz * lat, route.z[idx] + tx * lat, datan2(tx, tz), this.sideY(route, idx, lat));
    fresh.nitro = s.nitro;
    fresh.driftScore = s.driftScore;
    fresh.ticks = s.ticks;
    car.state = fresh;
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
    const fresh = createCarState(p.x - fz * lane, p.z + fx * lane, datan2(fx, fz), roadY(this.city, road, i, p.x - fz * lane, p.z + fx * lane));
    fresh.nitro = s.nitro;
    fresh.driftScore = s.driftScore;
    fresh.ticks = s.ticks;
    car.state = fresh;
  }

  /** Copie complète de l'état dynamique (sérialisable en JSON). */
  snapshot(): SimSnapshot {
    return {
      tick: this.tick,
      cars: this.cars.map((c) => ({ id: c.id, carId: c.carId, tune: { ...c.tune }, state: { ...c.state } })),
      traffic: this.traffic.map((t) => ({ ...t })),
      rng: this.rng.state,
      event: this.event ? structuredClone(this.event) : null,
    };
  }

  restore(snap: SimSnapshot): void {
    this.tick = snap.tick;
    this.cars.length = 0;
    for (const c of snap.cars) {
      const entry = carById(c.carId);
      this.cars.push({
        id: c.id, carId: entry.id, spec: tunedSpec(entry.spec, c.tune), tune: { ...c.tune }, state: { ...c.state },
        spawn: c.id === 0 ? { ...this.city.spawn } : { x: c.state.x, z: c.state.z, heading: c.state.heading, y: c.state.y },
      });
    }
    this.traffic = snap.traffic.map((t) => ({ ...t }));
    this.rng.state = snap.rng;
    this.event = snap.event ? structuredClone(snap.event) : null;
    this.eventDef = this.event ? eventById(this.event.id) ?? null : null;
    this.eventRoute = this.eventDef ? this.routeFor(this.eventDef) : null;
  }
}
