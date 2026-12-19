// Maths déterministes pour la simulation.
//
// Math.sin / Math.cos / Math.atan2 ne sont pas garantis identiques d'un moteur JS
// à l'autre. Pour qu'une partie en réseau donne le même résultat sur tous les
// navigateurs, la simulation n'utilise que + - * / et Math.sqrt (arrondi exact
// selon IEEE 754), et les fonctions ci-dessous.

export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;
const HALF_PI = 1.5707963267948966;

/** Ramène un angle dans [-PI, PI]. */
export function wrapAngle(a: number): number {
  if (a > PI || a < -PI) {
    a -= TAU * Math.floor((a + PI) / TAU);
  }
  return a;
}

// Polynôme de Taylor jusqu'à x^15 sur [-PI/2, PI/2] : erreur < 1e-12.
function sinCore(x: number): number {
  const x2 = x * x;
  return x * (1 + x2 * (-1 / 6 + x2 * (1 / 120 + x2 * (-1 / 5040 + x2 * (1 / 362880
    + x2 * (-1 / 39916800 + x2 * (1 / 6227020800 + x2 * (-1 / 1307674368000))))))));
}

export function dsin(a: number): number {
  let x = wrapAngle(a);
  if (x > HALF_PI) x = PI - x;
  else if (x < -HALF_PI) x = -PI - x;
  return sinCore(x);
}

export function dcos(a: number): number {
  return dsin(a + HALF_PI);
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Rapproche v de target d'au plus maxDelta. */
export function approach(v: number, target: number, maxDelta: number): number {
  if (v < target) return v + maxDelta > target ? target : v + maxDelta;
  return v - maxDelta < target ? target : v - maxDelta;
}

export function sign(v: number): number {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

/** Générateur pseudo-aléatoire à graine (mulberry32), entier et reproductible. */
export function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SQRT3 = 1.7320508075688772;
const TAN_PI_12 = 0.2679491924311227;

/** Arc tangente déterministe (erreur < 1e-7) : réduction d'intervalle + série. */
export function datan(x: number): number {
  let sgn = 1;
  if (x < 0) { x = -x; sgn = -1; }
  let offset = 0;
  if (x > 1) { x = 1 / x; offset = HALF_PI; }
  const inv = offset !== 0;
  let base = 0;
  if (x > TAN_PI_12) {
    x = (x * SQRT3 - 1) / (x + SQRT3);
    base = PI / 6;
  }
  const x2 = x * x;
  let r = base + x * (1 - x2 * (1 / 3 - x2 * (1 / 5 - x2 * (1 / 7 - x2 * (1 / 9 - x2 / 11)))));
  if (inv) r = HALF_PI - r;
  return sgn * r;
}

/** atan2 déterministe, résultat dans [-PI, PI]. */
export function datan2(y: number, x: number): number {
  if (x > 0) return datan(y / x);
  if (x < 0) return y >= 0 ? datan(y / x) + PI : datan(y / x) - PI;
  return y > 0 ? HALF_PI : y < 0 ? -HALF_PI : 0;
}

/**
 * Tirage aléatoire à état explicite (sérialisable dans les instantanés de la
 * simulation) : renvoie [valeur dans 0..1, nouvel état].
 */
export function rngStep(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}
