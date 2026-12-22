// Modèle de conduite arcade, vu de dessus (plan x, z).
//
// Deux régimes :
// - Adhérence : la vitesse latérale est ramenée vers zéro, la voiture suit ses roues.
// - Glisse (drift) : déclenchée au frein à main ou par un coup de frein en virage.
//   La trajectoire tourne à une vitesse réglée par le braquage, et la caisse
//   tient un angle cible par rapport à cette trajectoire : braquer dans le virage
//   ouvre l'angle, contre-braquer le referme et fait sortir de la glisse.
//   La vitesse est en grande partie conservée : c'est un modèle d'arcade.
//
// Aucun appel à Math.sin/cos/atan : voir dmath.ts (résultat identique partout).

import { approach, clamp, datan2, dcos, dsin, sign, wrapAngle } from './dmath';
import {
  BTN_HANDBRAKE, BTN_NITRO, DT,
  type CarEntity, type CarSpec, type CarState, type Circle, type InputFrame, type WorldCollision,
} from './types';

export function createCarState(x: number, z: number, heading: number, y = 0): CarState {
  return {
    x, z, heading,
    vx: 0, vz: 0, yawRate: 0, steer: 0,
    rpm: 0, gear: 1, shiftCooldown: 0,
    slip: 0, drift: 0, driftAngle: 0,
    nitro: 0.5, boost: 0,
    chainPoints: 0, chainTicks: 0, chainIdle: 0, driftScore: 0, lastChain: 0, lastChainTick: -9999, ticks: 0,
    wheelSpin: 0, impact: 0,
    y, vy: 0, air: 0, grade: 0,
  };
}

/** Vitesse signée le long de l'axe de la voiture, m/s. */
export function forwardSpeed(s: CarState): number {
  return s.vx * dsin(s.heading) + s.vz * dcos(s.heading);
}

/** Multiplicateur de la chaîne de glisse : +1 toutes les 2 s, jusqu'à x5. */
export function chainMultiplier(s: CarState): number {
  return 1 + Math.min(4, Math.floor(s.chainTicks / 120));
}

export function stepCar(car: CarEntity, input: InputFrame, world: WorldCollision): void {
  const s = car.state;
  const spec = car.spec;
  s.ticks++;

  const steerIn = clamp(input.steer / 127, -1, 1);
  const throttle = clamp(input.throttle / 255, 0, 1);
  const brake = clamp(input.brake / 255, 0, 1);
  const handbrake = (input.buttons & BTN_HANDBRAKE) !== 0;

  // Braquage lissé : rapide vers la cible, encore plus rapide en retour au centre.
  const steerRate = (steerIn === 0 || sign(steerIn) !== sign(s.steer) ? 7 : 4.5) * DT;
  s.steer = approach(s.steer, steerIn, steerRate);

  // ---- Nitro ----
  const wantBoost = (input.buttons & BTN_NITRO) !== 0 && throttle > 0.1 && s.nitro > 0;
  s.boost = wantBoost ? 1 : 0;
  if (wantBoost) s.nitro = Math.max(0, s.nitro - DT / spec.nitroDuration);
  const topSpeed = spec.topSpeed * (1 + (s.boost ? spec.nitroTopBoost : 0));
  const boostAccel = s.boost ? spec.nitroAccel : 0;

  const fx = dsin(s.heading), fz = dcos(s.heading);
  const rx = -fz, rz = fx;
  const vf0 = s.vx * fx + s.vz * fz;
  const vr0 = s.vx * rx + s.vz * rz;
  const speed = Math.sqrt(s.vx * s.vx + s.vz * s.vz);

  // ---- Entrée en glisse ----
  if (s.drift === 0 && vf0 > 0) {
    const flick = brake > 0.3 && Math.abs(s.steer) > 0.65 && speed > 18;
    if ((handbrake && speed > 8 && Math.abs(s.steer) > 0.2) || flick) {
      s.drift = s.steer > 0 ? 1 : -1;
    }
  }

  if (s.air) {
    // En l'air : la voiture garde sa vitesse et sa rotation (léger contrôle du lacet).
    s.yawRate = s.yawRate * 0.98 - s.steer * 0.6 * DT;
    s.heading = wrapAngle(s.heading + s.yawRate * DT);
  } else if (s.drift !== 0) {
    stepDrift(s, spec, throttle, brake, handbrake, topSpeed, boostAccel, speed);
  } else {
    stepGrip(s, spec, throttle, brake, handbrake, topSpeed, boostAccel, vf0, vr0, fx, fz, rx, rz);
  }

  s.x += s.vx * DT;
  s.z += s.vz * DT;

  const vf = forwardSpeed(s);
  const vr = s.vx * -dcos(s.heading) + s.vz * dsin(s.heading);
  s.slip = clamp(Math.abs(vr) / 7 + (handbrake && Math.abs(vf) > 3 ? 0.35 : 0) + (s.drift ? 0.25 : 0), 0, 1);
  s.wheelSpin += (vf / 0.34) * DT;
  if (s.wheelSpin > 1000 || s.wheelSpin < -1000) s.wheelSpin = wrapAngle(s.wheelSpin);
  s.impact = Math.max(0, s.impact - 2.5 * DT);

  updateGearbox(s, spec, vf, throttle);
  updateVertical(s, world);
  collideCar(car, world);
  updateDriftChain(s, speed);

  // Recharge de nitro : lente en roulant, rapide en glisse.
  if (!wantBoost) s.nitro = Math.min(1, s.nitro + DT * (0.012 + (s.drift ? 0.06 + Math.abs(s.driftAngle) * 0.2 : 0)));
}

function stepGrip(
  s: CarState, spec: CarSpec, throttle: number, brake: number, handbrake: boolean,
  topSpeed: number, boostAccel: number, vf: number, vr: number,
  fx: number, fz: number, rx: number, rz: number,
): void {
  // ---- Longitudinal ----
  let a = 0;
  const shifting = s.shiftCooldown > 0;
  if (throttle > 0 && vf > -0.5) {
    const ratio = vf / topSpeed;
    a += (spec.accel * (shifting ? 0.45 : 1) + boostAccel) * throttle * (1 - ratio * ratio);
  }
  if (brake > 0) {
    if (vf > 0.5) a -= spec.brake * brake;
    else if (vf > -spec.reverseSpeed) a -= spec.accel * 0.6 * brake;
  }
  if (throttle > 0 && vf < -0.5) a += spec.brake * throttle; // freine la marche arrière
  if (handbrake) a -= sign(vf) * 5.5;
  // Résistances : roulement, air, frein moteur quand on lâche l'accélérateur.
  a -= sign(vf) * (0.35 + 0.00045 * vf * vf + (throttle === 0 ? 1.4 : 0));
  // Pente : la gravité freine en montée et pousse en descente (atténuée, arcade).
  a -= 9.8 * 0.7 * s.grade;

  const vfBefore = vf;
  vf += a * DT;
  // Les freins et les résistances arrêtent la voiture, sans la faire repartir en arrière.
  if (brake === 0 && vfBefore !== 0 && sign(vf) !== sign(vfBefore)) vf = 0;
  if (brake > 0 && vfBefore > 0.5 && vf < 0) vf = 0;
  if (throttle === 0 && brake === 0 && Math.abs(vf) < 0.05) vf = 0;

  // ---- Adhérence latérale (plus faible au frein à main : demi-tours à basse vitesse) ----
  const grip = spec.grip * (handbrake ? 0.3 : 1);
  vr -= vr * clamp(grip * DT, 0, 1);

  // ---- Lacet ----
  const absVf = Math.abs(vf);
  const speedFactor = 1 / (1 + absVf / 16);
  const angle = spec.maxSteer * s.steer * speedFactor;
  const tanA = angle + (angle * angle * angle) / 3;
  // Tourner à droite fait diminuer le cap.
  let yawTarget = -(vf * tanA) / spec.wheelBase;
  if (handbrake && absVf > 2) yawTarget *= 1.5;
  s.yawRate += (yawTarget - s.yawRate) * clamp(10 * DT, 0, 1);
  s.heading = wrapAngle(s.heading + s.yawRate * DT);

  // Vitesse recomposée dans l'ancien repère : la rotation crée un peu de glisse.
  s.vx = fx * vf + rx * vr;
  s.vz = fz * vf + rz * vr;
  s.driftAngle = approach(s.driftAngle, 0, 3 * DT);
}

function stepDrift(
  s: CarState, spec: CarSpec, throttle: number, brake: number, handbrake: boolean,
  topSpeed: number, boostAccel: number, speed: number,
): void {
  const d = s.drift; // +1 = glisse dans un virage à droite
  const into = s.steer * d; // 1 = braqué dans le virage, -1 = contre-braquage complet

  // Angle actuel caisse / trajectoire (signé : négatif quand la caisse pointe à droite).
  const psi = datan2(s.vx, s.vz);
  const beta = wrapAngle(s.heading - psi);

  // Angle visé : ouvert en braquant, refermé en contre-braquant ou en levant le pied.
  let target = spec.driftAngle + 0.32 * into + (handbrake ? 0.15 : 0);
  if (throttle < 0.3) target *= 0.55;
  target = clamp(target, 0, spec.driftMaxAngle);
  const betaNew = approach(beta, -d * target, 3.2 * DT);

  // La trajectoire tourne : plus serré en braquant, et à basse vitesse.
  const turn = spec.driftTurn * clamp(0.45 + 0.55 * into, 0, 1.1) * clamp(25 / Math.max(speed, 6), 0.65, 1.9);
  const dPsi = -d * turn * DT;

  // Vitesse : l'accélérateur entretient, l'angle frotte.
  const ratio = speed / topSpeed;
  let sp = speed;
  sp += ((spec.accel * 0.42 + boostAccel) * throttle * (1 - ratio * ratio)) * DT;
  sp -= (0.5 + 2.0 * Math.abs(betaNew) + (handbrake ? 2.5 : 0) + brake * spec.brake * 0.5 + 0.00045 * sp * sp + 9.8 * 0.7 * s.grade) * DT;
  if (sp < 0) sp = 0;

  const c = dcos(dPsi), sn = dsin(dPsi);
  const ux = speed > 1e-6 ? s.vx / speed : dsin(s.heading);
  const uz = speed > 1e-6 ? s.vz / speed : dcos(s.heading);
  // Rotation du vecteur vitesse d'un angle dPsi (même convention que le cap).
  const nux = ux * c + uz * sn;
  const nuz = -ux * sn + uz * c;
  s.vx = nux * sp;
  s.vz = nuz * sp;

  const newHeading = wrapAngle(s.heading + dPsi + (betaNew - beta));
  s.yawRate = wrapAngle(newHeading - s.heading) / DT;
  s.heading = newHeading;
  s.driftAngle = betaNew;

  // Sortie : caisse réalignée en contre-braquant, freinage franc, ou trop lent.
  if ((Math.abs(betaNew) < 0.1 && into < 0.2) || (brake > 0.5 && throttle === 0) || sp < 6) {
    s.drift = 0;
  }
}

/** Points de glisse : une chaîne continue tant qu'on enchaîne les glisses. */
function updateDriftChain(s: CarState, speed: number): void {
  if (s.impact > 0.35 && s.chainPoints > 0) {
    // Choc : la chaîne est perdue.
    s.lastChain = -Math.round(s.chainPoints);
    s.lastChainTick = s.ticks;
    s.chainPoints = 0;
    s.chainTicks = 0;
    s.chainIdle = 0;
    s.drift = 0;
    return;
  }
  if (s.drift !== 0 && speed > 8) {
    s.chainPoints += speed * Math.abs(s.driftAngle) * 0.15 * chainMultiplier(s);
    s.chainTicks++;
    s.chainIdle = 0;
  } else if (s.chainPoints > 0) {
    s.chainIdle++;
    if (s.chainIdle > 90) {
      const pts = Math.round(s.chainPoints);
      s.driftScore += pts;
      s.lastChain = pts;
      s.lastChainTick = s.ticks;
      s.chainPoints = 0;
      s.chainTicks = 0;
      s.chainIdle = 0;
    }
  }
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

// ---- Altitude : suivre la chaussée, décoller, retomber ----

const GRAVITY = 20; // un peu plus que la réalité : des sauts nerveux
const STEP_UP = 0.9; // marche maximale franchie vers le haut
const MAX_DROP = 0.35; // chute maximale « collée » à la route en un tick

/** Chaussée sous la voiture : la plus haute qui n'est pas au-dessus d'elle. */
function surfaceUnder(world: WorldCollision, s: CarState): { h: number; grade: number; smooth: boolean } {
  // Rampes et viaduc : le tronçon le plus proche en plan (altitude continue,
  // même dans les virages où plusieurs tronçons se chevauchent).
  let best = -Infinity, grade = 0, near = Infinity;
  const fx = dsin(s.heading), fz = dcos(s.heading);
  // Rues, carrefours et aires épousent le terrain : même surface partout, sans marche.
  let onGround = false, smooth = false;
  world.grid.forEachNear(s.x, s.z, 1,
    (l) => {
      const dx = l.bx - l.ax, dz = l.bz - l.az;
      const len2 = dx * dx + dz * dz;
      if (len2 <= 0) return;
      const t = clamp(((s.x - l.ax) * dx + (s.z - l.az) * dz) / len2, 0, 1);
      const px = s.x - (l.ax + dx * t), pz = s.z - (l.az + dz * t);
      const d2 = px * px + pz * pz;
      if (d2 > l.hw * l.hw) return;
      if (l.follow) { onGround = true; return; }
      const h = l.ya + (l.yb - l.ya) * t;
      if (h > s.y + STEP_UP || d2 >= near) return;
      near = d2;
      best = h;
      const len = Math.sqrt(len2);
      grade = ((l.yb - l.ya) / len) * ((dx * fx + dz * fz) / len);
    },
    (a) => {
      const px = s.x - a.x, pz = s.z - a.z;
      if (px * px + pz * pz <= a.r * a.r) onGround = true;
    },
    () => {},
  );
  if (onGround) {
    const h = world.terrain(s.x, s.z);
    if (h <= s.y + STEP_UP && h > best) {
      best = h;
      smooth = true;
      const e = 1.4;
      grade = (world.terrain(s.x + fx * e, s.z + fz * e) - world.terrain(s.x - fx * e, s.z - fz * e)) / (2 * e);
    }
  }
  if (best === -Infinity) {
    best = world.terrain(s.x, s.z);
    grade = 0;
  }
  return { h: best, grade, smooth };
}

function updateVertical(s: CarState, world: WorldCollision): void {
  const sup = surfaceUnder(world, s);
  if (!s.air) {
    // Trajectoire balistique si la voiture quittait la route maintenant.
    const ballistic = s.y + s.vy * DT - 0.5 * GRAVITY * DT * DT;
    // Décolle si la route passe nettement sous cette trajectoire (sommet de bosse,
    // fin de rampe) ou si elle chute brutalement.
    // Le terrain est lisse : un seuil fin suffit. Le tablier du viaduc est fait de
    // tronçons droits : seuil plus large, pour ne pas sautiller à chaque joint.
    if (sup.h < ballistic - (sup.smooth ? 0.005 : 0.04) || sup.h < s.y - MAX_DROP) {
      s.air = 1;
    } else {
      // Au sol : on suit la chaussée (les petites marches sont absorbées) ;
      // la vitesse verticale vient de la pente, pas de l'écart d'altitude.
      const speedF = s.vx * dsin(s.heading) + s.vz * dcos(s.heading);
      s.y = sup.h;
      s.grade = sup.grade;
      s.vy = clamp(sup.grade * speedF, -20, 20);
      return;
    }
  }
  s.vy -= GRAVITY * DT;
  s.y += s.vy * DT;
  if (s.y <= sup.h) {
    // Réception : choc selon la vitesse de chute.
    s.impact = Math.max(s.impact, clamp((-s.vy - 5) / 14, 0, 1));
    s.y = sup.h;
    s.vy = 0;
    s.air = 0;
    s.grade = sup.grade;
  }
}

// ---- Collisions ----
// La caisse est approchée par trois cercles alignés sur son axe. Chaque cercle
// doit rester dans la zone roulable (union des rubans de route et des zones
// circulaires) ; les plots sont des obstacles.

const RESTITUTION = 0.25;

function collideCar(car: CarEntity, world: WorldCollision): void {
  const s = car.state;
  const r = car.spec.halfWidth;
  const off = car.spec.halfLength - r;
  // Seules les chaussées à ce niveau (± 2,2 m) comptent. En plein saut, celles
  // situées jusqu'à 6 m plus bas aussi : on retombe toujours sur la route.
  const LEVEL = 2.2;
  const BELOW = s.air ? 6 : LEVEL;
  for (let iter = 0; iter < 2; iter++) {
    const fx = dsin(s.heading), fz = dcos(s.heading);
    for (let k = -1; k <= 1; k++) {
      const cx = s.x + fx * off * k;
      const cz = s.z + fz * off * k;
      // Dépassement minimal hors de la zone roulable (négatif = à l'intérieur).
      let best = Infinity, gx = 0, gz = 0;
      world.grid.forEachNear(cx, cz, r + 30,
        (l) => {
          const dx = l.bx - l.ax, dz = l.bz - l.az;
          const len2 = dx * dx + dz * dz;
          let t = len2 > 0 ? ((cx - l.ax) * dx + (cz - l.az) * dz) / len2 : 0;
          t = clamp(t, 0, 1);
          const yl = l.ya + (l.yb - l.ya) * t;
          if (yl - s.y > LEVEL || s.y - yl > BELOW) return;
          const px = cx - (l.ax + dx * t), pz = cz - (l.az + dz * t);
          const d = Math.sqrt(px * px + pz * pz);
          const pen = d - l.hw + r;
          if (pen < best) {
            best = pen;
            if (d > 1e-9) { gx = px / d; gz = pz / d; } else { gx = 0; gz = 0; }
          }
        },
        (c) => {
          const cy = world.terrain(cx, cz);
          if (cy - s.y > LEVEL || s.y - cy > BELOW) return;
          const px = cx - c.x, pz = cz - c.z;
          const d = Math.sqrt(px * px + pz * pz);
          const pen = d - c.r + r;
          if (pen < best) {
            best = pen;
            if (d > 1e-9) { gx = px / d; gz = pz / d; } else { gx = 0; gz = 0; }
          }
        },
        (c) => { if (s.y < 1.5 + world.terrain(c.x, c.z)) hitCircle(s, cx, cz, c, r); },
      );
      if (best > 0 && best !== Infinity && (gx !== 0 || gz !== 0)) {
        pushBack(s, -gx, -gz, Math.min(best, 3));
      }
    }
  }
}

/** Repousse la voiture de `amount` mètres selon la normale (nx, nz), avec rebond. */
function pushBack(s: CarState, nx: number, nz: number, amount: number): void {
  s.x += nx * amount;
  s.z += nz * amount;
  const vn = s.vx * nx + s.vz * nz;
  if (vn < 0) {
    s.vx -= (1 + RESTITUTION) * vn * nx;
    s.vz -= (1 + RESTITUTION) * vn * nz;
    s.vx *= 0.985;
    s.vz *= 0.985;
    s.yawRate *= 0.8;
    s.impact = Math.max(s.impact, clamp(-vn / 18, 0, 1));
    if (-vn > 9) s.drift = 0;
  }
}

function hitCircle(s: CarState, cx: number, cz: number, c: Circle, r: number): void {
  const ddx = cx - c.x, ddz = cz - c.z;
  const d = Math.sqrt(ddx * ddx + ddz * ddz);
  if (d < r + c.r && d > 1e-6) {
    resolve(s, cx, cz, c.x + (ddx / d) * c.r, c.z + (ddz / d) * c.r, r);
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
    if (-vn > 9) s.drift = 0;
  }
}
