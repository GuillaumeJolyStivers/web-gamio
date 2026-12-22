// Mains et chaussures.

import type { Shape, V3 } from './lowpoly';
import { type RGB, colonne, fois, melange, nappe, puissance, rgb, table, tube } from './hero-forme';

/**
 * Main fermée, centrée sur ce qu'elle serre : le manche suit l'axe Y (lame vers
 * +Y) et le poignet arrive par -X. `cote` : -1 main droite, +1 main gauche.
 */
export function main(s: Shape, peau: RGB, cote: 1 | -1): void {
  const rose = melange(peau, rgb('#d97f62'), 0.22);
  const p = (x: number, y: number, z: number): V3 => [x, y, z * cote];
  const o = { lustre: 0.18 };
  // Paume et dos de la main, du poignet aux jointures.
  tube(
    s, [p(-0.092, 0, 0), p(-0.064, 0, 0.012), p(-0.032, 0, 0.042), p(0.008, 0, 0.062)],
    (t) => {
      const [h, e] = table([[0, 0.043, 0.036], [0.3, 0.058, 0.036], [0.65, 0.069, 0.028], [1, 0.064, 0.023]], t);
      return [h, e];
    },
    4, 8, peau, { ...o, plat: [0, 1, 0] },
  );
  // Deux blocs de doigts qui font le tour du manche.
  for (const [y, gros, fin] of [[0.031, 0.031, -0.1], [-0.033, 0.029, -0.13]]) {
    const arc = [1.45, 0.75, 0, -0.75, -1.45, -2.05].map((a, i) => {
      const r = i === 5 ? 0.058 + fin * 0.05 : 0.066;
      return p(Math.cos(a) * r, y - i * 0.0015, Math.sin(a) * r);
    });
    tube(s, arc, (t) => {
      const k = gros * (1 - 0.34 * t) * (1 + 0.1 * Math.cos(t * 16));
      return [k, k * 0.86];
    }, 6, 6, (q) => melange(peau, rose, q[0] > 0.04 ? 0.7 : 0), { ...o, plat: [0, 1, 0] });
  }
  // Pouce : part du talon de la main et revient se poser sur les doigts.
  tube(s, [p(-0.07, 0.028, -0.014), p(-0.044, 0.064, -0.048), p(0.002, 0.07, -0.064), p(0.042, 0.052, -0.05)], (t) => {
    const k = 0.034 * (1 - 0.45 * t);
    return [k, k * 0.9];
  }, 4, 6, (q) => fois(peau, 1.04 - 0.1 * Math.max(0, q[0])), { ...o, plat: [0, 1, 0] });
}

/** Stations le long du pied : [x, demi-largeur, dessus]. Le genou est à y = 0. */
const PIED = [
  [-0.116, 0.026, -0.428],
  [-0.102, 0.08, -0.41],
  [-0.045, 0.102, -0.39],
  [0.035, 0.104, -0.4],
  [0.11, 0.118, -0.434],
  [0.188, 0.114, -0.446],
  [0.232, 0.084, -0.464],
  [0.252, 0.028, -0.49],
];

export const SEMELLE = -0.522;

/** Sabot de cuisine : bout rond et relevé, talon net, semelle dans la masse. */
export function chaussure(s: Shape, cuir: RGB, semelle: RGB, couture: RGB): void {
  const seg = 10;
  const rangs = [-0.49, -0.478];
  // Semelle : débord plat sous l'empeigne.
  const tranche = (j: number, y: (bas: number) => number, gonfle: number, i: number): V3 => {
    const [x, w] = PIED[j];
    const a = (i / seg) * Math.PI * 2;
    const c = puissance(Math.cos(a), 3.2);
    const releve = x > 0.16 ? (x - 0.16) * 0.18 : 0;
    return [x + (j === 0 ? -gonfle : j === PIED.length - 1 ? gonfle : 0), y(SEMELLE + releve), c * (w + gonfle)];
  };
  nappe(s, seg, PIED.length, (i, j) => {
    const a = (i / seg) * Math.PI * 2;
    const bas = Math.sin(a) < 0;
    return tranche(j, (b) => (bas ? b : b + (rangs[1] - SEMELLE) * Math.abs(puissance(Math.sin(a), 6))), 0.008, i);
  }, (q) => (q[1] < -0.497 ? semelle : couture), { boucle: true, lustre: 0.15, dedans: (q) => [q[0], -0.5, 0] });
  // Bouts de la semelle.
  for (const j of [0, PIED.length - 1]) {
    nappe(s, seg, 2, (i, k) => (k ? [PIED[j][0], -0.497, 0] : tranche(j, (b) => (Math.sin((i / seg) * Math.PI * 2) < 0 ? b : -0.478), 0.008, i)), semelle, {
      boucle: true, dedans: (q) => [q[0] + (j ? -0.1 : 0.1), q[1], q[2]],
    });
  }
  // Empeigne.
  nappe(s, seg, PIED.length, (i, j) => {
    const [x, w, haut] = PIED[j];
    const a = (i / (seg - 1)) * Math.PI;
    return [x, -0.482 + (haut + 0.482) * puissance(Math.sin(a), 2.5), puissance(Math.cos(a), 2.5) * w];
  }, (q) => fois(cuir, 0.85 + (q[1] + 0.48) * 2.6), { lustre: 0.55, dedans: (q) => [q[0], -0.49, 0] });
  nappe(s, seg, 2, (i, k) => {
    const j = k ? PIED.length - 1 : 0;
    const a = (i / (seg - 1)) * Math.PI;
    const [x, w, haut] = PIED[j];
    return [x, -0.482 + (haut + 0.482) * puissance(Math.sin(a), 2.5), puissance(Math.cos(a), 2.5) * w];
  }, fois(cuir, 0.9), { lustre: 0.4, dedans: () => [0.06, -0.46, 0] });
  // Ouverture : un col de cuir autour de la cheville.
  colonne(s, [{ y: -0.43, x: 0.089, z: 0.093, cx: -0.02 }, { y: -0.395, x: 0.083, z: 0.087, cx: -0.014 }], 12, fois(cuir, 0.8), { lustre: 0.45 });
}
