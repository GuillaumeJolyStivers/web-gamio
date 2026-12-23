// Buste de Noé : taille fine, épaules d'athlète, veste courte cobalt à col écru. Le
// harnais (noe-harnais.ts) se pose sur la même surface.
// Repère du torse : origine aux hanches, +X devant, -Z côté droit (celui de la caméra).

import type { V3 } from './lowpoly';
import { type RGB, type Surface, cloche, colonne, fois, lisse, nappe, pastille, puissance, rgb, table, tube } from './hero-forme';
import type { Patron } from './noe-squelette';
import { type NoeLook, PEAU } from './noe-matiere';

/** [y, centre x, avant, arrière, demi-largeur, exposant]. */
const PROFIL = [
  [-0.09, 0.0, 0.078, 0.09, 0.115, 2.3],
  [0.0, 0.0, 0.1, 0.11, 0.146, 2.5],
  [0.09, 0.0, 0.092, 0.097, 0.134, 2.4],
  [0.18, 0.002, 0.089, 0.09, 0.13, 2.4],
  [0.28, 0.006, 0.108, 0.098, 0.157, 2.5],
  [0.38, 0.01, 0.136, 0.114, 0.19, 2.6],
  [0.46, 0.01, 0.142, 0.124, 0.232, 2.7],
  [0.54, 0.002, 0.126, 0.12, 0.264, 2.5],
  [0.59, -0.004, 0.104, 0.112, 0.268, 2.2],
  [0.63, -0.008, 0.086, 0.098, 0.208, 2],
  [0.665, -0.01, 0.07, 0.08, 0.118, 2],
  [0.7, -0.01, 0.058, 0.066, 0.068, 2],
];
export const HAUT = 0.7;

const profil = (y: number) => table(PROFIL, Math.min(HAUT, Math.max(-0.09, y)));

export function buste(a: number, y: number, e = 0): V3 {
  const [cx, av, ar, w, n] = profil(y);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [cx + puissance(c, n) * ((c >= 0 ? av : ar) + e), y, puissance(s, n) * (w + e)];
}

const profondeur = (z: number, y: number): [number, number, number] => {
  const [cx, av, ar, w, n] = profil(y);
  const u = Math.min(0.985, Math.abs(z) / w);
  const k = Math.max(0, 1 - u ** n) ** (1 / n);
  return [cx, av * k, ar * k];
};
export const devant: Surface = (z, y, e) => {
  const [cx, av] = profondeur(z, y);
  return [cx + av + e, y, z];
};
export const dos: Surface = (z, y, e) => {
  const [cx, , ar] = profondeur(z, y);
  return [cx - ar - e, y, z];
};

const RAD = Math.PI / 180;
const centreBuste = (p: V3): V3 => [0, p[1] - (p[1] > 0.6 ? 0.14 : 0), 0];

export function torse(s: Patron, look: NoeLook): void {
  s.sur('torso');
  const veste = rgb(look.veste);
  const ecru = rgb(look.col);
  const teinte = (a: number, y: number): RGB => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
    let k = 1 - 0.24 * cloche(d - 90, 36) * cloche(y - 0.44, 0.12) - 0.16 * cloche(y - 0.2, 0.07);
    k -= 0.13 * Math.max(0, Math.sin(y * 105 + a * 6)) * cloche(y - 0.2, 0.06);
    k += 0.1 * lisse(0.32, 0.6, y) - 0.1 * cloche(d, 9) * lisse(0.45, 0.3, y);
    return fois(veste, k);
  };
  // La veste, courte : elle s'arrête au-dessus de la ceinture.
  const ys = s.bas ? [0.135, 0.22, 0.34, 0.46, 0.56, 0.63, 0.695] : [0.135, 0.18, 0.25, 0.33, 0.41, 0.48, 0.545, 0.6, 0.645, 0.695];
  const seg = s.n(20, 14);
  nappe(s, seg, ys.length, (i, j) => buste((i / seg) * Math.PI * 2, ys[j], 0.012), (_p, i, j) => teinte((i / seg) * Math.PI * 2, ys[j]),
    { boucle: true, lustre: 0.12, dedans: centreBuste });
  // Bord-côte du bas.
  tube(s, Array.from({ length: seg }, (_, i) => buste((i / seg) * Math.PI * 2, 0.14, 0.014)), () => [0.017, 0.009], seg, 4, fois(veste, 0.66), { ferme: true, plat: [0, 1, 0] });
  // Plastron en V et col écru.
  const V = [0.38, 0.47, 0.55, 0.62, 0.69];
  const large = [0.004, 0.036, 0.064, 0.082, 0.07];
  nappe(s, 3, V.length, (i, j) => devant((i - 1) * large[j], V[j], 0.0165 - (j === 4 ? 0.004 : 0)),
    (_p, i, j) => (j >= 3 && i === 1 ? fois(rgb(PEAU), 0.82) : fois(ecru, 0.86 + 0.14 * (j / 4))), { dedans: (p) => [0, p[1], 0] });
  for (const c of [-1, 1]) {
    tube(s, V.map((y, j) => devant(c * large[j], y, 0.024)), (t) => [0.008 + 0.026 * Math.sin(Math.PI * Math.min(1, t * 1.05)), 0.009], s.n(6, 4), 4,
      (p) => fois(ecru, 0.9 + 0.2 * (p[1] - 0.5)), { plat: [0, 0, 1] });
  }
  // Col droit derrière la nuque.
  nappe(s, 9, 3, (i, j) => {
    const a = (55 + i * 31.25) * RAD;
    const r = [1.06, 0.98, 1.08][j];
    return [-0.012 + Math.cos(a) * 0.074 * r, [0.655, 0.69, 0.724][j], Math.sin(a) * 0.088 * r];
  }, (_p, _i, j) => fois(ecru, 0.8 + 0.1 * j), { double: true, dedans: (p) => [0, p[1], 0] });
  // Boutons de cuisine, sous la sangle.
  if (!s.bas) for (const y of [0.195, 0.27]) pastille(s, devant, -0.052, y, 0.013, 0.013, 0.015, ecru, { seg: 6, bombe: 0.008, lustre: 0.4 });
  // Taille du pantalon.
  const toile = rgb(look.pantalon);
  s.sur('hips', (p) => [Math.abs(Math.atan2(p[2], p[0])) * 0.132, p[1]]);
  // Nombre pair : la couture du motif (dos) tombe sur une arête.
  const n2 = s.n(14, 8);
  nappe(s, n2, 5, (i, j) => buste((i / n2) * Math.PI * 2, [-0.09, -0.055, 0, 0.07, 0.15][j], 0.002),
    (p) => fois(toile, 0.86 + 0.6 * Math.min(0.15, p[1] + 0.05)), { boucle: true, dedans: (p) => [0, p[1], 0] });
  // Fond de culotte, entre les deux cuisses.
  s.sur('hips');
  colonne(s, [{ y: -0.14, x: 0.035, z: 0.03 }, { y: -0.11, x: 0.07, z: 0.075 }, { y: -0.075, x: 0.082, z: 0.11 }], s.n(9, 7), [toile[0] * 0.3, toile[1] * 0.34, toile[2] * 0.48]);
}
