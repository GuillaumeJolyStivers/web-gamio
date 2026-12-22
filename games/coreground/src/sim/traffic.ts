// Trafic civil léger : des voitures qui suivent les routes dans leur file de
// droite, choisissent parfois une autre route aux carrefours, ralentissent
// derrière un obstacle et s'arrêtent un instant si on les percute.
// Ce sont des corps « pilotés » (cinématiques) : le joueur rebondit dessus.
// Déterministe : les choix utilisent le générateur à état de la simulation.

import { STEP, roadY, type CityLayout } from './city';
import { clamp, datan2, dcos, dsin, rngStep } from './dmath';
import { DT, type CarEntity } from './types';

export interface TrafficCar {
  road: number;
  /** Position le long de la route, en indices de points (fractionnaire). */
  s: number;
  dir: number;
  speed: number;
  cruise: number;
  x: number;
  z: number;
  y: number;
  heading: number;
  /** Ticks d'arrêt restants après un choc. */
  stop: number;
  /** Apparence (indice dans la palette du rendu). */
  look: number;
  /** Ticks bloqué derrière un obstacle, et décalage de dépassement 0..1. */
  wait: number;
  pass: number;
}

const HALF_LEN = 2.2;
const RADIUS = 0.95;

/** Carrefours par route : indice de point -> autres routes possibles. */
export type JunctionIndex = Map<number, { road: number; index: number }[]>[];

export function indexJunctions(city: CityLayout): JunctionIndex {
  const out: JunctionIndex = city.roads.map(() => new Map());
  for (const j of city.junctions) {
    for (const l of j.links) {
      const others = j.links.filter((o) => o.road !== l.road);
      const m = out[l.road];
      m.set(l.index, [...(m.get(l.index) ?? []), ...others]);
    }
  }
  return out;
}

function cruiseFor(kind: string): number {
  return kind === 'highway' ? 19 : kind === 'boulevard' ? 15 : kind === 'avenue' ? 13 : 10.5;
}

/** Place la voiture sur sa route (file de droite) selon s et dir. */
export function placeTraffic(city: CityLayout, t: TrafficCar): void {
  const r = city.roads[t.road];
  const n = r.points.length;
  let s = t.s;
  if (r.closed) s = ((s % n) + n) % n;
  else s = clamp(s, 0, n - 1);
  const i0 = Math.floor(s), f = s - i0;
  const i1 = r.closed ? (i0 + 1) % n : Math.min(n - 1, i0 + 1);
  const a = r.points[i0], b = r.points[i1];
  const tx = r.tangents[i0].x * t.dir, tz = r.tangents[i0].z * t.dir;
  // En dépassement, la voiture se décale vers l'axe puis la file d'en face.
  const lane = Math.min(r.width * 0.22, 3.2) * (1 - 1.7 * t.pass);
  // Droite du sens de marche : (-tz, tx).
  t.x = a.x + (b.x - a.x) * f - tz * lane;
  t.z = a.z + (b.z - a.z) * f + tx * lane;
  t.y = r.kind === 'highway' ? r.heights[i0] + (r.heights[i1] - r.heights[i0]) * f : roadY(city, t.road, i0, t.x, t.z);
  t.heading = datan2(tx, tz);
}

export function spawnTraffic(city: CityLayout, count: number, rng: { state: number }, avoid: { x: number; z: number }): TrafficCar[] {
  const roads = city.roads.map((r, i) => ({ i, len: r.points.length })).filter((r) => city.roads[r.i].kind !== 'roundabout' && city.roads[r.i].kind !== 'access');
  const total = roads.reduce((a, r) => a + r.len, 0);
  const rand = () => { const [v, s] = rngStep(rng.state); rng.state = s; return v; };
  const cars: TrafficCar[] = [];
  let guard = 0;
  while (cars.length < count && guard++ < count * 20) {
    let pick = rand() * total, k = 0;
    while (pick > roads[k].len) { pick -= roads[k].len; k++; }
    const road = roads[k].i;
    const r = city.roads[road];
    const t: TrafficCar = {
      road, s: 3 + rand() * (r.points.length - 6), dir: rand() < 0.5 ? 1 : -1, speed: 0,
      cruise: cruiseFor(r.kind) * (0.85 + rand() * 0.3), x: 0, z: 0, y: 0, heading: 0, stop: 0, look: Math.floor(rand() * 1000), wait: 0, pass: 0,
    };
    placeTraffic(city, t);
    if ((t.x - avoid.x) ** 2 + (t.z - avoid.z) ** 2 < 80 * 80) continue;
    if (cars.some((o) => (o.x - t.x) ** 2 + (o.z - t.z) ** 2 < 30 * 30)) continue;
    t.speed = t.cruise;
    cars.push(t);
  }
  return cars;
}

/** Avance le trafic d'un tick. */
export function stepTraffic(city: CityLayout, junctions: JunctionIndex, traffic: TrafficCar[], racers: CarEntity[], rng: { state: number }): void {
  const rand = () => { const [v, s] = rngStep(rng.state); rng.state = s; return v; };
  for (const t of traffic) {
    const fx = dsin(t.heading), fz = dcos(t.heading);
    // Obstacle devant (voitures des joueurs / IA, autres voitures du trafic).
    let target = t.cruise;
    let near = false;
    const check = (ox: number, oz: number) => {
      const dx = ox - t.x, dz = oz - t.z;
      const along = dx * fx + dz * fz;
      const side = dx * -fz + dz * fx;
      if (along > -3 && along < 18 && side > -5 && side < 5) near = true;
      if (along > 0 && along < 16 && side > -2.6 && side < 2.6) {
        const v = along < 6.5 ? 0 : t.cruise * (along - 6.5) / 9.5;
        if (v < target) target = v;
      }
    };
    for (const c of racers) check(c.state.x, c.state.z);
    for (const o of traffic) if (o !== t) check(o.x, o.z);
    const blocked = target < t.cruise * 0.3;
    if (t.stop > 0) { t.stop--; target = 0; }
    // Bloquée longtemps (voiture arrêtée sur la file) : elle la contourne.
    t.wait = blocked && t.stop === 0 ? t.wait + 1 : 0;
    if (t.wait > 120) t.pass = Math.min(1, t.pass + DT * 0.7);
    else if (!blocked && !(near && t.pass > 0)) t.pass = Math.max(0, t.pass - DT * 0.35);
    t.speed += clamp(target - t.speed, -9 * DT, 3.5 * DT);

    const r = city.roads[t.road];
    const n = r.points.length;
    const before = t.s;
    t.s += (t.dir * t.speed * DT) / STEP;
    // Carrefour franchi pendant ce tick ?
    const a = Math.floor(Math.min(before, t.s)), b = Math.floor(Math.max(before, t.s));
    let turned = false;
    for (let i = a + 1; i <= b && !turned; i++) {
      const idx = r.closed ? ((i % n) + n) % n : i;
      const options = junctions[t.road].get(idx)?.filter((o) => city.roads[o.road].kind !== 'access');
      if (!options || !options.length) continue;
      const atEnd = !r.closed && (idx <= 1 || idx >= n - 2);
      if (atEnd || rand() < 0.3) {
        const o = options[Math.floor(rand() * options.length)];
        const or = city.roads[o.road];
        const on = or.points.length;
        let dir: number;
        if (or.closed) dir = rand() < 0.5 ? 1 : -1;
        else if (o.index <= 1) dir = 1;
        else if (o.index >= on - 2) dir = -1;
        else dir = rand() < 0.5 ? 1 : -1;
        t.road = o.road;
        t.s = o.index + dir * 0.5;
        t.dir = dir;
        t.cruise = cruiseFor(or.kind) * (0.85 + rand() * 0.3);
        turned = true;
      }
    }
    if (!turned && !r.closed && (t.s <= 0 || t.s >= n - 1)) {
      // Cul-de-sac (accès à l'aire de glisse) : demi-tour.
      t.dir = -t.dir;
      t.s = clamp(t.s, 0.5, n - 1.5);
    }
    placeTraffic(city, t);
  }
}

/** Repousse une voiture (joueur ou IA) hors des voitures du trafic. */
export function collideWithTraffic(car: CarEntity, traffic: TrafficCar[]): void {
  const s = car.state;
  if (s.air) return;
  const r = car.spec.halfWidth;
  const off = car.spec.halfLength - r;
  const cfx = dsin(s.heading), cfz = dcos(s.heading);
  for (const t of traffic) {
    if ((t.x - s.x) ** 2 + (t.z - s.z) ** 2 > 64 || Math.abs(t.y - s.y) > 2) continue;
    const tfx = dsin(t.heading), tfz = dcos(t.heading);
    for (let k = -1; k <= 1; k++) {
      const cx = s.x + cfx * off * k, cz = s.z + cfz * off * k;
      for (const m of [-1, 1]) {
        const ox = t.x + tfx * (HALF_LEN - RADIUS) * m, oz = t.z + tfz * (HALF_LEN - RADIUS) * m;
        const dx = cx - ox, dz = cz - oz;
        const d2 = dx * dx + dz * dz;
        const min = r + RADIUS;
        if (d2 >= min * min || d2 < 1e-9) continue;
        const d = Math.sqrt(d2);
        const nx = dx / d, nz = dz / d;
        s.x += nx * (min - d);
        s.z += nz * (min - d);
        // Vitesse relative au véhicule percuté.
        const tvx = tfx * t.speed, tvz = tfz * t.speed;
        const vn = (s.vx - tvx) * nx + (s.vz - tvz) * nz;
        if (vn < 0) {
          s.vx -= 1.3 * vn * nx;
          s.vz -= 1.3 * vn * nz;
          s.impact = Math.max(s.impact, clamp(-vn / 18, 0, 1));
          if (-vn > 6) s.drift = 0;
          // Vrai choc : la voiture percutée s'arrête un moment (pas pour un simple frottement).
          if (-vn > 3 && t.stop === 0) {
            t.stop = 75;
            t.speed *= 0.3;
          }
        }
      }
    }
  }
}

/** Collisions entre voitures pilotées (joueurs, IA) : masses égales. */
export function collideCars(cars: CarEntity[]): void {
  for (let a = 0; a < cars.length; a++) {
    for (let b = a + 1; b < cars.length; b++) {
      const A = cars[a].state, B = cars[b].state;
      if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 > 64 || Math.abs(A.y - B.y) > 2 || A.air || B.air) continue;
      const ra = cars[a].spec.halfWidth, rb = cars[b].spec.halfWidth;
      const oa = cars[a].spec.halfLength - ra, ob = cars[b].spec.halfLength - rb;
      const afx = dsin(A.heading), afz = dcos(A.heading), bfx = dsin(B.heading), bfz = dcos(B.heading);
      for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
          const ax = A.x + afx * oa * i, az = A.z + afz * oa * i;
          const bx = B.x + bfx * ob * j, bz = B.z + bfz * ob * j;
          const dx = ax - bx, dz = az - bz;
          const d2 = dx * dx + dz * dz;
          const min = ra + rb;
          if (d2 >= min * min || d2 < 1e-9) continue;
          const d = Math.sqrt(d2);
          const nx = dx / d, nz = dz / d;
          const push = (min - d) / 2;
          A.x += nx * push; A.z += nz * push;
          B.x -= nx * push; B.z -= nz * push;
          const vn = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz;
          if (vn < 0) {
            const jimp = -(1 + 0.3) * vn / 2;
            A.vx += jimp * nx; A.vz += jimp * nz;
            B.vx -= jimp * nx; B.vz -= jimp * nz;
            const hit = clamp(-vn / 20, 0, 1);
            A.impact = Math.max(A.impact, hit);
            B.impact = Math.max(B.impact, hit);
          }
        }
      }
    }
  }
}
