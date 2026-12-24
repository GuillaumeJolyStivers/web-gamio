// Bras, mains, jambes et chaussures de Noé : avant-bras nerveux, manches retroussées
// jaunes, protège-poignets, pantalon pied-de-poule, chaussures antidérapantes.

import type { V3 } from './lowpoly';
import { type RGB, cloche, colonne, fois, lisse, melange, nappe, puissance, rgb, tube } from './hero-forme';
import type { Patron } from './noe-squelette';
import { type NoeLook, PEAU } from './noe-matiere';

export const L1 = 0.272;
export const L2 = 0.268;
export const CUISSE = 0.44;
export const TIBIA = 0.43;
/** De la cheville à la semelle. */
export const PIED_H = 0.095;

export function bras(s: Patron, look: NoeLook, side: 1 | -1): void {
  const veste = rgb(look.veste);
  const jaune = rgb(look.manchettes);
  const peau = rgb(PEAU);
  const L = side > 0;
  const z = (v: number) => v * side;
  s.sur(L ? 'shL' : 'shR');
  colonne(s, [
    { y: 0.05, x: 0.03, z: 0.028 }, { y: 0.03, x: 0.064, z: 0.056 }, { y: -0.015, x: 0.076, z: 0.068, cz: z(0.004) },
    { y: -0.07, x: 0.064, z: 0.06, cz: z(0.004) }, { y: -0.13, x: 0.054, z: 0.051 }, { y: -0.15, x: 0.04, z: 0.038 },
  ], s.n(9, 7), (p) => fois(veste, 1.08 - 0.3 * lisse(0.02, -0.06, p[2] * side) * lisse(0, -0.08, p[1]) + 0.3 * Math.min(0, p[1] + 0.02)), { lustre: 0.12 });
  // Manchette jaune, en deux plis.
  colonne(s, [
    { y: -0.105, x: 0.045, z: 0.043 }, { y: -0.115, x: 0.066, z: 0.062 }, { y: -0.14, x: 0.059, z: 0.056 },
    { y: -0.162, x: 0.066, z: 0.063 }, { y: -0.18, x: 0.052, z: 0.05 }, { y: -0.184, x: 0.04, z: 0.038 },
  ], s.n(9, 7), (p) => fois(jaune, p[1] < -0.17 ? 0.72 : p[1] > -0.125 ? 1.06 : 0.92));
  // Biceps sous la manche retroussée.
  colonne(s, [{ y: -0.14, x: 0.046, z: 0.043 }, { y: -0.2, x: 0.047, z: 0.043 }, { y: -0.262, x: 0.037, z: 0.035 }, { y: -0.29, x: 0.022, z: 0.022 }],
    s.n(8, 6), (p) => fois(peau, 0.96 - 0.2 * lisse(-0.19, -0.14, p[1])), { lustre: 0.2 });
  s.sur(L ? 'elL' : 'elR');
  colonne(s, [
    { y: 0.03, x: 0.022, z: 0.022 }, { y: 0.008, x: 0.038, z: 0.036 }, { y: -0.055, x: 0.049, z: 0.045, cx: -0.004 },
    { y: -0.12, x: 0.039, z: 0.036 }, { y: -0.17, x: 0.032, z: 0.03 },
  ], s.n(9, 6), (p) => fois(peau, 0.98 - 0.14 * lisse(0, -0.04, p[2] * side)), { lustre: 0.2 });
  // Protège-poignet matelassé et ses deux sangles.
  colonne(s, [
    { y: -0.135, x: 0.034, z: 0.032 }, { y: -0.148, x: 0.045, z: 0.042 }, { y: -0.21, x: 0.039, z: 0.036 },
    { y: -0.25, x: 0.037, z: 0.033 }, { y: -0.262, x: 0.026, z: 0.024 },
  ], s.n(9, 7), (p) => fois(rgb('#e9e2d4'), 0.94 - 0.12 * Math.max(0, Math.sin(p[1] * 210))), { lustre: 0.15 });
  for (const [y, r] of [[-0.228, 0.0385]]) {
    const n = s.n(9, 7);
    tube(s, Array.from({ length: n }, (_, i): V3 => [Math.cos((i / n) * 6.283) * r, y, Math.sin((i / n) * 6.283) * (r - 0.003)]),
      () => [0.008, 0.006], n, 3, rgb(look.harnais), { ferme: true, plat: [0, 1, 0], lustre: 0.4 });
  }
  s.sur(L ? 'handL' : 'handR');
  poing(s, side);
}

/**
 * Poing fermé autour du manche (axe Y, lame vers +Y), le poignet arrive par -X :
 * le repère de `main` (hero-membres), en plus fin et plus léger.
 */
function poing(s: Patron, cote: 1 | -1): void {
  const peau = rgb(PEAU);
  const rose = melange(peau, rgb('#d97f62'), 0.24);
  const p = (x: number, y: number, z: number): V3 => [x, y, z * cote];
  const o = { lustre: 0.18, plat: [0, 1, 0] as V3 };
  tube(s, [p(-0.07, 0, 0), p(-0.045, 0, 0.012), p(-0.018, 0, 0.034), p(0.008, 0, 0.046)], (t) => [0.032 + 0.018 * Math.sin(Math.PI * Math.min(1, t * 0.8)), 0.028 - 0.01 * t], 3, s.n(8, 6), peau, o);
  // Deux blocs de doigts qui font le tour du manche.
  for (const [y, g] of [[0.023, 0.0235], [-0.025, 0.022]]) {
    tube(s, [p(0.004, y, 0.047), p(0.044, y, 0.022), p(0.045, y - 0.002, -0.022), p(0.006, y - 0.004, -0.047)],
      (t) => [g * (1 - 0.28 * t) * (1 + 0.1 * Math.cos(t * 16)), g * (0.9 - 0.2 * t)], 4, s.n(6, 5), (q) => melange(peau, rose, q[0] > 0.03 ? 0.7 : 0), o);
  }
  tube(s, [p(-0.05, 0.022, -0.012), p(-0.022, 0.046, -0.038), p(0.022, 0.042, -0.038)], (t) => [0.025 - 0.01 * t, 0.022 - 0.008 * t], 2, 5, fois(peau, 1.05), o);
}

/**
 * Main gauche à l'index tendu (pour compter ses couteaux) : même repère que le poing,
 * le poignet arrive par -X et l'index file vers +X.
 */
export function index(s: Patron): void {
  const peau = rgb(PEAU);
  const o = { lustre: 0.18, plat: [0, 1, 0] as V3 };
  s.sur('index');
  tube(s, [[-0.07, 0, 0], [-0.045, 0, 0.004], [-0.012, 0, 0.008], [0.014, 0, 0.01]], (t) => [0.03 + 0.016 * Math.sin(Math.PI * Math.min(1, t * 0.8)), 0.027 - 0.008 * t], 3, s.n(8, 6), peau, o);
  tube(s, [[0.0, 0.022, 0.012], [0.05, 0.024, 0.01], [0.092, 0.022, 0.004]], (t) => [0.015 - 0.005 * t, 0.015 - 0.005 * t], s.n(4, 3), s.n(6, 5), melange(peau, rgb('#d97f62'), 0.2), o);
  for (const [y, g] of [[-0.004, 0.0145], [-0.028, 0.0135]]) {
    tube(s, [[0.008, y, 0.02], [0.028, y, 0.004], [0.012, y, -0.022], [-0.012, y, -0.022]], () => [g, g], 3, 4, fois(peau, 0.92), o);
  }
  tube(s, [[-0.045, 0.014, -0.012], [-0.016, 0.024, -0.034], [0.018, 0.008, -0.034]], (t) => [0.017 - 0.006 * t, 0.017 - 0.006 * t], 2, 5, fois(peau, 1.06), o);
}

export function jambe(s: Patron, look: NoeLook, side: 1 | -1): void {
  const toile = rgb(look.pantalon);
  const L = side > 0;
  const motif = (decal: number) => (p: V3): [number, number] => [Math.abs(Math.atan2(p[2], p[0])) * 0.074, p[1] + decal];
  const teinte = (pli: number) => (p: V3): RGB =>
    fois(toile, (0.98 - 0.22 * lisse(0.01, -0.06, p[2] * side) + 0.05 * cloche(p[1] + 0.18, 0.1)) * (1 - 0.14 * Math.max(0, Math.sin(p[1] * 130 + p[2] * 30)) * cloche(p[1] - pli, 0.04)));
  s.sur(L ? 'legL' : 'legR', motif(0));
  colonne(s, [
    { y: 0.045, x: 0.044, z: 0.044 }, { y: 0.015, x: 0.084, z: 0.077 }, { y: -0.055, x: 0.098, z: 0.090, cx: 0.002 },
    { y: -0.16, x: 0.091, z: 0.084, cx: 0.006 }, { y: -0.29, x: 0.073, z: 0.068, cx: 0.002 }, { y: -0.4, x: 0.065, z: 0.063 },
    { y: -0.445, x: 0.064, z: 0.062 }, { y: -0.475, x: 0.033, z: 0.033 },
  ], 10 - (s.bas ? 2 : 0), teinte(-0.4), { lustre: 0.04 });
  s.sur(L ? 'kneeL' : 'kneeR', motif(-CUISSE));
  colonne(s, [
    { y: 0.04, x: 0.033, z: 0.033 }, { y: 0.015, x: 0.062, z: 0.059 }, { y: -0.05, x: 0.067, z: 0.064, cx: -0.004 },
    { y: -0.13, x: 0.073, z: 0.066, cx: -0.009 }, { y: -0.26, x: 0.057, z: 0.055, cx: -0.004 }, { y: -0.33, x: 0.054, z: 0.053 },
    { y: -0.365, x: 0.061, z: 0.059 }, { y: -0.385, x: 0.037, z: 0.037 },
  ], 10 - (s.bas ? 2 : 0), teinte(-0.31), { lustre: 0.04 });
  // Chaussette sombre jusqu'à la chaussure.
  s.sur(L ? 'kneeL' : 'kneeR');
  colonne(s, [{ y: -0.34, x: 0.042, z: 0.041 }, { y: -0.41, x: 0.042, z: 0.041 }, { y: -0.45, x: 0.044, z: 0.044 }], s.n(8, 6), rgb('#2b2833'));
  chaussure(s, look, side);
}

/** Stations le long du pied : [x, demi-largeur, dessus] (cheville à l'origine). */
const PIED = [
  [-0.082, 0.026, -0.012],
  [-0.068, 0.058, 0.02],
  [-0.02, 0.066, 0.03],
  [0.045, 0.068, -0.008],
  [0.105, 0.072, -0.035],
  [0.152, 0.062, -0.047],
  [0.18, 0.024, -0.062],
];

function chaussure(s: Patron, look: NoeLook, side: 1 | -1): void {
  const cuir = rgb('#2e2a33');
  const safran = rgb(look.semelle);
  s.sur(side > 0 ? 'footL' : 'footR');
  const seg = s.n(11, 8);
  const sol = -PIED_H;
  // Empeigne.
  nappe(s, seg, PIED.length, (i, j) => {
    const [x, w, haut] = PIED[j];
    const a = (i / (seg - 1)) * Math.PI;
    return [x, -0.062 + (haut + 0.062) * puissance(Math.sin(a), 2.4), puissance(Math.cos(a), 2.6) * w];
  }, (q) => fois(cuir, 0.85 + (q[1] + 0.06) * 3.2), { lustre: 0.55, dedans: (q) => [q[0], -0.075, 0] });
  for (const j of [0, PIED.length - 1]) {
    const [x, w, haut] = PIED[j];
    nappe(s, seg, 2, (i, k) => {
      const a = (i / (seg - 1)) * Math.PI;
      return k ? [x, -0.062, 0] : [x, -0.062 + (haut + 0.062) * puissance(Math.sin(a), 2.4), puissance(Math.cos(a), 2.6) * w];
    }, fois(cuir, 0.9), { lustre: 0.4, dedans: () => [0.05, -0.05, 0] });
  }
  // Semelle épaisse safran, crantée.
  const rangs = [[-0.058, 1.02], [-0.072, 1.12], [sol + 0.008, 1.1], [sol, 0.96]];
  const n = s.n(13, 10);
  nappe(s, n, rangs.length, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    const [y, k] = rangs[j];
    const c = Math.cos(a);
    return [0.049 + puissance(c, 2.8) * 0.137 * k, y + (c > 0.8 ? (c - 0.8) * 0.045 : 0), puissance(Math.sin(a), 2.8) * 0.07 * k];
  }, (_q, i, j) => (j === 3 ? fois(safran, 0.45) : fois(safran, j === 2 && i % 2 ? 0.66 : j === 0 ? 1.06 : 0.96)), { boucle: true, lustre: 0.2, dedans: (q) => [0.049, q[1], 0] });
  // Col rembourré et languette claire.
  const m = s.n(8, 7);
  tube(s, Array.from({ length: m }, (_, i): V3 => [-0.022 + Math.cos((i / m) * 6.283) * 0.045, 0.024, Math.sin((i / m) * 6.283) * 0.045]),
    () => [0.012, 0.012], m, 4, fois(cuir, 1.5), { ferme: true, plat: [0, 1, 0], lustre: 0.3 });
  tube(s, [[0.02, 0.03, 0], [0.066, 0.0, 0], [0.112, -0.028, 0]], () => [0.006, 0.022], 3, 4, rgb('#e9e2d4'), { plat: [0, 1, 0] });
}
