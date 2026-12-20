// Pilotes IA : ils produisent une entrée (InputFrame) par tick, comme un joueur,
// et conduisent avec la même physique. Tout est déterministe (dmath).
//
// - Direction : poursuite d'un point situé devant sur le tracé (plus loin à haute vitesse),
//   décalé sur la file choisie.
// - Vitesse : la plus petite vitesse permise par les virages à venir
//   (v = racine(adhérence x rayon)), avec un coefficient de talent.
// - Dépassement : change de file si une voiture lente est juste devant.
// - Élastique léger : plus vif s'il est loin derrière le joueur, plus sage devant.

import { clamp, datan2, dcos, dsin, wrapAngle } from './dmath';
import { projectOnRoute, type Route } from './route';
import type { TrafficCar } from './traffic';
import { BTN_NITRO, type CarEntity, type InputFrame } from './types';

/** Files possibles, en fraction de demi-largeur (+ = à droite). */
const LANES = [-0.6, -0.3, 0, 0.3, 0.6];

export interface AiDriver {
  /** Indice de la voiture pilotée. */
  car: number;
  /** Talent 0.8 .. 1.05 (vitesse en virage). */
  skill: number;
  /** File visée (décalage latéral en fraction de demi-largeur, -0.5 .. 0.5). */
  lane: number;
  /** Indice de tracé courant (aide à la projection). */
  idx: number;
}

/** Distance de tracé (m) entre deux indices, dans le sens de marche. */
function aheadDist(route: Route, from: number, to: number): number {
  let d = route.s[to] - route.s[from];
  if (route.loop) {
    if (d < -route.length / 2) d += route.length;
    if (d > route.length / 2) d -= route.length;
  }
  return d;
}

export function aiInput(
  route: Route, driver: AiDriver, cars: CarEntity[], traffic: readonly TrafficCar[], gapToPlayer: number, countdown: boolean,
): InputFrame {
  const car = cars[driver.car];
  const s = car.state;
  const n = route.x.length;
  if (countdown) return { steer: 0, throttle: 0, brake: 0, buttons: 0 };

  const proj = projectOnRoute(route, s.x, s.z, driver.idx, 30);
  driver.idx = proj.i;
  const speed = Math.sqrt(s.vx * s.vx + s.vz * s.vz);

  // Choix de file : pour chaque file candidate, distance « effective » au premier
  // obstacle (voiture lente ou venant en face), et on garde la plus dégagée.
  const fx = dsin(s.heading), fz = dcos(s.heading);
  const ri = proj.i;
  const rx = -route.tz[ri], rz = route.tx[ri];
  const hw = route.hw[ri];
  const reach = 30 + speed * 1.6;
  const clear = [999, 999, 999, 999, 999];
  const consider = (ox: number, oz: number, ovx: number, ovz: number) => {
    const dx = ox - s.x, dz = oz - s.z;
    const along = dx * fx + dz * fz;
    if (along < 1 || along > reach) return;
    const close = speed - (ovx * fx + ovz * fz);
    if (close < 0.5) return; // plus rapide que nous : pas un obstacle
    const eff = along * speed / close;
    const lat = (ox - route.x[ri]) * rx + (oz - route.z[ri]) * rz;
    for (let k = 0; k < LANES.length; k++) {
      if (Math.abs(LANES[k] * hw - lat) < 2.7 && eff < clear[k]) clear[k] = eff;
    }
  };
  for (let k = 0; k < cars.length; k++) {
    if (k === driver.car) continue;
    const o = cars[k].state;
    consider(o.x, o.z, o.vx, o.vz);
  }
  for (const t of traffic) consider(t.x, t.z, dsin(t.heading) * t.speed, dcos(t.heading) * t.speed);
  let cur = 0, bestK = 0;
  for (let k = 0; k < LANES.length; k++) if (Math.abs(LANES[k] - driver.lane) < Math.abs(LANES[cur] - driver.lane)) cur = k;
  bestK = cur;
  for (let k = 0; k < LANES.length; k++) {
    // Préfère les files proches de l'actuelle (moins de zigzags).
    const score = clear[k] - Math.abs(k - cur) * 6;
    if (score > clear[bestK] + 12) bestK = k;
  }
  driver.lane = LANES[bestK];
  const blocked = clear[bestK];

  // Point visé devant, décalé sur la file.
  const look = 9 + speed * 0.55;
  let i = proj.i, acc = 0;
  while (acc < look) {
    const j = route.loop ? (i + 1) % n : Math.min(n - 1, i + 1);
    if (j === i) break;
    acc += aheadDist(route, i, j);
    i = j;
  }
  const off = driver.lane * route.hw[i];
  // Droite du sens de marche : (-tz, tx).
  const px = route.x[i] - route.tz[i] * off, pz = route.z[i] + route.tx[i] * off;
  const want = datan2(px - s.x, pz - s.z);
  const err = wrapAngle(want - s.heading);
  // Tourner à droite = braquage positif = cap qui diminue.
  const steer = clamp(-err * 2.6, -1, 1);

  // Vitesse cible : virages des 120 prochains mètres.
  const grip = 7.5 * driver.skill;
  let vmax = 80;
  let k2 = proj.i, dist = 0;
  while (dist < 120) {
    const j = route.loop ? (k2 + 1) % n : Math.min(n - 1, k2 + 1);
    if (j === k2) break;
    dist += aheadDist(route, k2, j);
    k2 = j;
    // On peut encore freiner sur la distance qui reste (décélération ~14 m/s²).
    const v = Math.sqrt(grip * route.radius[j]) ;
    const reach = Math.sqrt(v * v + 2 * 14 * dist);
    if (reach < vmax) vmax = reach;
  }
  // Fin d'un tracé ouvert : s'arrêter en douceur au bout.
  if (!route.loop) {
    const left = route.length - route.s[proj.i];
    vmax = Math.min(vmax, Math.sqrt(2 * 7 * Math.max(0, left - 8)));
  }
  // Élastique : gap > 0 = l'IA est devant le joueur (mètres de tracé).
  const rubber = clamp(1 - gapToPlayer / 900, 0.88, 1.1);
  vmax *= rubber;
  // Obstacle très proche dans la file : on lève le pied le temps de changer de file.
  if (blocked < 25) vmax = Math.min(vmax, speed * (0.6 + blocked / 70));
  const throttle = speed < vmax - 1 ? 1 : speed < vmax ? 0.4 : 0;
  const brake = speed > vmax + 2 ? clamp((speed - vmax) / 6, 0.2, 1) : 0;
  // Nitro : en ligne droite, quand il est derrière le joueur.
  const straight = route.radius[k2] > 250 && route.radius[proj.i] > 250;
  const nitro = straight && gapToPlayer < -15 && speed > 20 && s.nitro > 0.2;
  return {
    steer: Math.round(steer * 127),
    throttle: Math.round(throttle * 255),
    brake: Math.round(brake * 255),
    buttons: nitro ? BTN_NITRO : 0,
  };
}
