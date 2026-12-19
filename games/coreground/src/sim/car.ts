// Modèle de conduite arcade : une voiture vue de dessus (plan x, z).
// La vitesse est gardée en repère monde ; à chaque tick on la décompose selon
// l'axe de la voiture (avant / côté). L'adhérence ramène la vitesse latérale
// vers zéro : forte en conduite normale, faible pendant une glisse, ce qui
// donne le drift. Aucun appel à Math.sin/cos : voir dmath.ts.

import { approach, clamp, dcos, dsin, sign, wrapAngle } from './dmath';
import {
  BTN_HANDBRAKE, DT,
  type CarEntity, type CarSpec, type CarState, type InputFrame, type WorldCollision,
} from './types';

export function createCarState(x: number, z: number, heading: number): CarState {
  return {
    x, z, heading,
    vx: 0, vz: 0, yawRate: 0, steer: 0,
    rpm: 0, gear: 1, shiftCooldown: 0,
    slip: 0, drift: 0, wheelSpin: 0, impact: 0,
  };
}

/** Vitesse signée le long de l'axe de la voiture, m/s. */
export function forwardSpeed(s: CarState): number {
  return s.vx * dsin(s.heading) + s.vz * dcos(s.heading);
}

export function stepCar(car: CarEntity, input: InputFrame, world: WorldCollision): void {
  const s = car.state;
  const spec = car.spec;

  const steerIn = clamp(input.steer / 127, -1, 1);
  const throttle = clamp(input.throttle / 255, 0, 1);
  const brake = clamp(input.brake / 255, 0, 1);
  const handbrake = (input.buttons & BTN_HANDBRAKE) !== 0;

  // Braquage lissé : rapide vers la cible, encore plus rapide en retour au centre.
  const steerRate = (steerIn === 0 || sign(steerIn) !== sign(s.steer) ? 7 : 4.5) * DT;
  s.steer = approach(s.steer, steerIn, steerRate);

  // Repère de la voiture. Avant = (sin h, cos h). Droite = (-cos h, sin h).
  const fx = dsin(s.heading), fz = dcos(s.heading);
  const rx = -fz, rz = fx;
  let vf = s.vx * fx + s.vz * fz;
  let vr = s.vx * rx + s.vz * rz;
  const speed = Math.sqrt(vf * vf + vr * vr);

  // ---- Longitudinal ----
  let a = 0;
  const shifting = s.shiftCooldown > 0;
  if (throttle > 0 && vf > -0.5) {
    const ratio = vf / spec.topSpeed;
    a += spec.accel * throttle * (1 - ratio * ratio) * (shifting ? 0.45 : 1);
  }
  if (brake > 0) {
    if (vf > 0.5) a -= spec.brake * brake;
    else if (vf > -spec.reverseSpeed) a -= spec.accel * 0.6 * brake;
  }
  if (throttle > 0 && vf < -0.5) a += spec.brake * throttle; // freine la marche arrière
  if (handbrake) a -= sign(vf) * 5.5;
  // Résistances : roulement, air, frein moteur quand on lâche l'accélérateur.
  a -= sign(vf) * (0.35 + 0.00045 * vf * vf + (throttle === 0 ? 1.4 : 0));

  const vfBefore = vf;
  vf += a * DT;
  // Les freins et les résistances arrêtent la voiture, sans la faire repartir en arrière.
  if (brake === 0 && vfBefore !== 0 && sign(vf) !== sign(vfBefore)) vf = 0;
  if (brake > 0 && vfBefore > 0.5 && vf < 0) vf = 0;
  if (throttle === 0 && brake === 0 && Math.abs(vf) < 0.05) vf = 0;

  // ---- Glisse ----
  const absVf = Math.abs(vf);
  if (s.drift === 0) {
    // Entrée en glisse : frein à main en virage, ou braquage sec à haute vitesse.
    if (handbrake && absVf > 7 && Math.abs(s.steer) > 0.15) s.drift = 1;
    else if (absVf > 24 && Math.abs(s.steer) > 0.85 && brake > 0.3) s.drift = 1;
  } else {
    // Sortie : la voiture s'est réalignée, ou elle est trop lente.
    const slipRatio = Math.abs(vr) / (absVf + 1);
    if ((slipRatio < 0.08 && !handbrake) || speed < 4) s.drift = 0;
  }

  // Adhérence latérale.
  let grip = spec.grip;
  if (s.drift) grip *= spec.driftGrip * (throttle > 0.3 ? 1 : 1.7);
  if (handbrake) grip *= 0.35;
  vr -= vr * clamp(grip * DT, 0, 1);

  // Angle de glisse plafonné (~45°) : on ne part pas en tête-à-queue par accident.
  const maxVr = absVf * 1.0 + 1;
  if (vr > maxVr) vr = maxVr;
  else if (vr < -maxVr) vr = -maxVr;

  // Pendant une glisse, l'accélérateur entretient la vitesse (sensation arcade).
  if (s.drift && throttle > 0) vf += Math.abs(vr) * 0.6 * throttle * DT;

  // ---- Lacet (rotation) ----
  const speedFactor = 1 / (1 + absVf / 16);
  const angle = spec.maxSteer * s.steer * speedFactor;
  const tanA = angle + (angle * angle * angle) / 3;
  // Tourner à droite fait diminuer le cap (voir le repère ci-dessus).
  let yawTarget = -(vf * tanA) / spec.wheelBase;
  let yawResponse = 10;
  if (s.drift) {
    yawTarget *= 1.3;
    yawResponse = 4.5;
  }
  if (handbrake && absVf > 3) yawTarget *= 1.35;
  s.yawRate += (yawTarget - s.yawRate) * clamp(yawResponse * DT, 0, 1);
  s.heading = wrapAngle(s.heading + s.yawRate * DT);

  // Recompose la vitesse monde (avec l'ancien repère : la rotation crée la glisse).
  s.vx = fx * vf + rx * vr;
  s.vz = fz * vf + rz * vr;
  s.x += s.vx * DT;
  s.z += s.vz * DT;

  s.slip = clamp(Math.abs(vr) / 9 + (handbrake && absVf > 3 ? 0.35 : 0), 0, 1);
  s.wheelSpin += (vf / 0.34) * DT;
  if (s.wheelSpin > 1000 || s.wheelSpin < -1000) s.wheelSpin = wrapAngle(s.wheelSpin);
  s.impact = Math.max(0, s.impact - 2.5 * DT);

  updateGearbox(s, spec, vf, throttle);
  collideCar(car, world);
}

function updateGearbox(s: CarState, spec: CarSpec, vf: number, throttle: number): void {
  if (s.shiftCooldown > 0) s.shiftCooldown--;
  if (vf < -0.5) {
    s.gear = -1;
  } else if (s.gear < 1) {
    s.gear = 1;
  } else if (s.shiftCooldown === 0) {
    const top = spec.gears[s.gear - 1];
    const prevTop = s.gear > 1 ? spec.gears[s.gear - 2] : 0;
    if (vf > top * 0.96 && s.gear < spec.gears.length && throttle > 0) {
      s.gear++;
      s.shiftCooldown = 14;
    } else if (s.gear > 1 && vf < prevTop * 0.62) {
      s.gear--;
      s.shiftCooldown = 8;
    }
  }
  const g = s.gear < 1 ? 1 : s.gear;
  const top = spec.gears[g - 1];
  const low = g > 1 ? spec.gears[g - 2] * 0.55 : 0;
  const target = 0.12 + 0.88 * clamp((Math.abs(vf) - low) / (top - low), 0, 1);
  // Au point mort / à l'arrêt, l'accélérateur fait monter le régime.
  const idle = Math.abs(vf) < 1 ? 0.12 + throttle * 0.55 : target;
  s.rpm += (Math.max(target, idle) - s.rpm) * clamp(12 * DT, 0, 1);
}

// ---- Collisions ----
// La caisse est approchée par trois cercles alignés sur son axe.

const RESTITUTION = 0.25;

function collideCar(car: CarEntity, world: WorldCollision): void {
  const s = car.state;
  const r = car.spec.halfWidth;
  const off = car.spec.halfLength - r;
  for (let iter = 0; iter < 2; iter++) {
    const fx = dsin(s.heading), fz = dcos(s.heading);
    for (let k = -1; k <= 1; k++) {
      const cx = s.x + fx * off * k;
      const cz = s.z + fz * off * k;
      for (const seg of world.segments) {
        const dx = seg.bx - seg.ax, dz = seg.bz - seg.az;
        const len2 = dx * dx + dz * dz;
        let t = len2 > 0 ? ((cx - seg.ax) * dx + (cz - seg.az) * dz) / len2 : 0;
        t = clamp(t, 0, 1);
        resolve(s, cx, cz, seg.ax + dx * t, seg.az + dz * t, r);
      }
      for (const c of world.circles) {
        const ddx = cx - c.x, ddz = cz - c.z;
        const d = Math.sqrt(ddx * ddx + ddz * ddz);
        const min = r + c.r;
        if (d < min && d > 1e-6) {
          resolve(s, cx, cz, c.x + (ddx / d) * c.r, c.z + (ddz / d) * c.r, r);
        }
      }
    }
  }
}

/** Repousse le cercle (cx, cz, r) hors du point de contact (px, pz). */
function resolve(s: CarState, cx: number, cz: number, px: number, pz: number, r: number): void {
  const dx = cx - px, dz = cz - pz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r || d2 < 1e-12) return;
  const d = Math.sqrt(d2);
  const nx = dx / d, nz = dz / d;
  const push = r - d;
  s.x += nx * push;
  s.z += nz * push;
  const vn = s.vx * nx + s.vz * nz;
  if (vn < 0) {
    s.vx -= (1 + RESTITUTION) * vn * nx;
    s.vz -= (1 + RESTITUTION) * vn * nz;
    // Frottement le long du mur.
    s.vx *= 0.985;
    s.vz *= 0.985;
    s.yawRate *= 0.8;
    s.impact = Math.max(s.impact, clamp(-vn / 18, 0, 1));
    if (-vn > 6) s.drift = 0;
  }
}
