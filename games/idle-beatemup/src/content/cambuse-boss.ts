// Région 3 : le boss, Le Commodore Court-Bouillon. Un canari (marmite en terre) monté
// comme une coque, un vivaneau en bicorne qui en sort jusqu'à la taille, un mât de canne
// à voile en feuille de bananier, une louche-ancre. Repère du corps : origine aux hanches,
// avant (proue) = +X, côté vu par la caméra = +Z.
//
// Les pièces mobiles (`rig`) disent la phase en cours : repos ; butin (le sabord s'ouvre,
// la cale se vide) ; abordage (grappins à la vergue) ; canon (le canon sort, mèche allumée).

import { Shape } from '../render/lowpoly';
import { face } from './face';
import type { EnemyDef, RigPiece } from './types';
import {
  cordon as cordonPlein, fois, grain, lisse, melange, miette, nappe, profil, rgb, tige, tube as tubePlein, type RGB, type Teinte, type V3,
} from './izakaya-braise-outils';
import { seg as fin } from '../render/matiere';

/** Cordon et tube allégés : le boss est grand, pas lourd (8 000 triangles au plus). */
function cordon(s: Shape, pts: V3[], r: number, teinte: Teinte, lustre = 0.3, long = 12, _tour = 4, ferme = false): void {
  cordonPlein(s, pts, r, teinte, lustre, Math.ceil(long * 0.38), 4, ferme);
}
function tube(...[s, pts, rayon, long, tour, teinte, o]: Parameters<typeof tubePlein>): void {
  tubePlein(s, pts, rayon, Math.ceil(long * 0.45), Math.min(tour, 4), teinte, o);
}

const OR = '#e2ac38';
const TERRE = '#a8482a';
const BOIS = '#6e4a2c';
const MARINE = '#1c2a4e';
const ROUGE = '#d8432f';

/** Niveau du court-bouillon. */
const NIVEAU = 1.32;

// --- La coque -------------------------------------------------------------------------

/** [y, demi-longueur avant, demi-longueur arrière, demi-largeur]. */
const COQUE: [number, number, number, number][] = [
  [-0.24, 0.62, 0.55, 0.42], [-0.08, 1.06, 0.92, 0.76], [0.2, 1.42, 1.22, 1.04], [0.55, 1.62, 1.38, 1.2],
  [0.9, 1.66, 1.4, 1.22], [1.2, 1.64, 1.38, 1.15], [1.44, 1.72, 1.44, 1.17], [1.56, 1.8, 1.5, 1.22],
];

/** Point de la coque à l'angle `a` (0 = proue, π/2 = côté caméra) et à la hauteur `y`. */
function coque(a: number, y: number, e = 0): V3 {
  let i = 0;
  while (i < COQUE.length - 2 && y > COQUE[i + 1][0]) i++;
  const [y0, av0, ar0, w0] = COQUE[i];
  const [y1, av1, ar1, w1] = COQUE[i + 1];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  const av = av0 + (av1 - av0) * t, ar = ar0 + (ar1 - ar0) * t, w = w0 + (w1 - w0) * t;
  const c = Math.cos(a), s = Math.sin(a);
  // La proue s'avance en pointe, plus haut que le reste.
  const proue = 1 + 0.2 * Math.max(0, c) ** 8 * lisse(0.2, 1.5, y);
  return [c * ((c > 0 ? av * proue : ar) + e), y, s * (w + e)];
}

/** Bande de la coque entre deux hauteurs, avec une teinte. */
function bande(s: Shape, ys: number[], e: number, teinte: (p: V3, a: number) => RGB, lustre: number, seg = 19): void {
  const n = fin(seg, 14);
  nappe(s, n, ys.length, (i, j) => coque((i / n) * Math.PI * 2, ys[j], e), (p, i) => teinte(p, (i / n) * Math.PI * 2),
    { boucle: true, lustre, dedans: (p) => [0, p[1], 0] });
}

/** Liston ou cerclage qui fait le tour de la coque. */
function liston(s: Shape, y: number, r: number, couleur: string, lustre: number, e = 0.01, long = 34): void {
  cordon(s, Array.from({ length: 16 }, (_, i) => coque((i / 16) * Math.PI * 2, y, e)), r, rgb(couleur), lustre, long, 5, true);
}

/** Disque posé sur la coque (hublot, sabord). */
function surCoque(a: number, y: number, r: number, e: number, k: number, n = 10): V3 {
  const p = coque(a, y, e);
  const t = coque(a + 0.02, y, e);
  const tx = t[0] - p[0], tz = t[2] - p[2], l = Math.hypot(tx, tz) || 1;
  const u = (k / n) * Math.PI * 2;
  return [p[0] + (tx / l) * Math.cos(u) * r, y + Math.sin(u) * r, p[2] + (tz / l) * Math.cos(u) * r];
}

function hublot(s: Shape, a: number, y: number, r: number): void {
  const centre = coque(a, y, 0.06);
  const n = 8;
  nappe(s, n, 2, (i, j) => (j ? centre : surCoque(a, y, r, 0.03, i, n)), (_p, _i, j) => rgb(j ? '#8fe0d8' : '#1c4a5a'),
    { boucle: true, lustre: 0.85, dedans: () => [0, y, 0] });
  cordon(s, Array.from({ length: 7 }, (_, i) => surCoque(a, y, r * 1.1, 0.05, i, 7)), 0.04, rgb(OR), 0.82, 12, 5, true);
}

/** Angle du sabord du butin (côté caméra, vers la proue) et du canon. */
const SABORD = 1.12;
const CANON_A = 0.3;

function corps(s: Shape): void {
  // Terre cuite : flammée, plus sombre en bas, coulures de cuisson.
  bande(s, [-0.24, -0.08, 0.2, 0.55, 0.95, 1.44], 0, (p, a) => {
    const base = melange(rgb('#7a3018'), rgb('#e0824c'), lisse(-0.2, 1.1, p[1]));
    const flamme = melange(base, rgb('#4a1a10'), lisse(0.55, 0.85, grain(p, 2.2)) * 0.6);
    const reflet = Math.max(0, Math.cos(a - 1.0) - 0.9) * 6 * lisse(0.1, 0.9, p[1]);
    return melange(fois(flamme, 0.94 + grain(p, 7, 3) * 0.14), rgb('#f09a6a'), reflet);
  }, 0.1);
  // Quille.
  tube(s, [coque(0, 1.5, 0.05), coque(0, 0.6, 0.03), coque(0, 0.0, 0.02), [0, -0.27, 0], coque(Math.PI, 0.0, 0.02), coque(Math.PI, 1.3, 0.03)],
    () => [0.08, 0.08], 16, 5, rgb('#3c2416'), { lustre: 0.3, plat: [0, 0, 1] });
  // Bordé de bois sur le haut : planches veinées et clouées.
  bande(s, [1.12, 1.21, 1.22, 1.31, 1.32, 1.42], 0.035, (p, a) => {
    const rang = p[1] < 1.215 ? 0 : p[1] < 1.315 ? 1 : 2;
    const joint = Math.abs(Math.sin(a * 5 + rang * 1.7)) < 0.09 ? 0.6 : 1;
    return fois(melange(rgb(BOIS), rgb('#a87a4a'), grain([p[0] * 0.4, p[1] * 3, p[2] * 0.4], 4, rang * 7)), (rang === 1 ? 1.12 : 0.92) * joint);
  }, 0.25, 20);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.1;
    miette(s, coque(a, 1.265, 0.06), 0.032, '#c8a858', 0.7);
  }
  liston(s, 1.11, 0.042, '#3c2416', 0.3, 0.035);
  // Lèvre du canari : bourrelet de terre vernissée, liston d'or.
  liston(s, 1.5, 0.11, TERRE, 0.6, -0.01);
  liston(s, 1.58, 0.034, OR, 0.82, 0.05);
  // Intérieur et court-bouillon.
  bande(s, [NIVEAU - 0.05, 1.56], -0.13, () => rgb('#2c100a'), 0.3, 18);
  const n = fin(17, 12);
  nappe(s, n, 4, (i, j) => {
    const p = coque((i / n) * Math.PI * 2, 1.45, -0.14);
    const k = [1, 0.72, 0.4, 0.02][j];
    return [p[0] * k, NIVEAU + 0.02 * j + Math.sin(i * 2.1) * 0.015 * (j % 2), p[2] * k];
  }, (p) => melange(melange(rgb('#b0341c'), rgb('#e87a2a'), lisse(0.3, 0.7, grain(p, 2.6))), rgb('#f8c060'), lisse(0.66, 0.82, grain(p, 5, 9))),
  { boucle: true, lustre: 0.85, dedans: (p) => [p[0], p[1] - 1, p[2]] });
  // Le bouquet garni et les rondelles de citron vert qui flottent.
  for (const [x, z, r] of [[0.95, 0.35, 0.26], [0.75, -0.55, 0.22], [-0.35, 0.74, 0.24]]) {
    const y = NIVEAU + 0.1;
    const m = 9;
    nappe(s, m, 3, (i, j) => {
      const a = (i / m) * Math.PI * 2;
      const k = [1, 0.78, 0][j];
      return [x + Math.cos(a) * r * k, y + (j ? 0.035 : 0), z + Math.sin(a) * r * k];
    }, (_p, i, j) => rgb(j === 0 ? '#2f6a24' : j === 1 ? '#e8f4b0' : i % 2 ? '#a8d058' : '#c8e878'), { boucle: true, lustre: 0.6, dedans: (p) => [p[0], p[1] - 1, p[2]] });
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, r = 0.55 + (i % 4) * 0.2;
    miette(s, [Math.cos(a) * r * 1.2, NIVEAU + 0.08, Math.sin(a) * r * 0.85], 0.07, i % 3 === 0 ? ROUGE : '#4f9a2e', 0.4, [1.4, 0.4, 0.6]);
  }
  // Écume le long de la lèvre.
  for (let i = 0; i < 6; i++) {
    const p = coque((i / 6) * Math.PI * 2 + 0.2, 1.45, -0.2);
    miette(s, [p[0], NIVEAU + 0.08, p[2]], 0.085, '#f8dcb0', 0.5, [1.2, 0.6, 1.2]);
  }
  // Coulées qui débordent.
  for (const [a, h] of [[0.75, 0.55], [2.3, 0.5]]) {
    tube(s, [coque(a, 1.53, -0.05), coque(a, 1.62, 0.1), coque(a, 1.42, 0.12), coque(a + 0.02, 1.5 - h, 0.06)],
      (t) => [0.045 + lisse(0.7, 1, t) * 0.035, 0.035], 10, 6, rgb('#d85a22'), { lustre: 0.88 });
  }
  // Anses de terre aux deux bouts (celle de poupe, et l'écubier de proue).
  tube(s, [coque(Math.PI - 0.45, 0.8, 0), coque(Math.PI, 0.95, 0.42), coque(Math.PI + 0.45, 0.8, 0)], () => [0.1, 0.1], 10, 7, rgb('#8a3a20'), { lustre: 0.5 });
  // Frise de vagues peintes (engobe clair), comme sur la carte du restaurant.
  for (const [a0, a1] of [[0.62, 2.55]]) {
    const pts = Array.from({ length: 9 }, (_, i) => coque(a0 + ((a1 - a0) * i) / 12, 0.34 + (i % 2 ? 0.14 : 0), 0.028));
    cordon(s, pts, 0.034, rgb('#f0dcb0'), 0.5, 40, 4);
  }
  // Hublots.
  hublot(s, 1.9, 0.66, 0.22);
  // La cale : niche sombre et or, que le sabord ferme au repos.
  const m = 10;
  const fond = coque(SABORD, 0.62, 0.012);
  nappe(s, m, 2, (i, j) => (j ? fond : surCoque(SABORD, 0.62, 0.31, 0.012, i, m)), (p, _i, j) => (j ? rgb('#ffcf48') : melange(rgb('#1a0a04'), rgb('#7a4a10'), lisse(0.7, 0.35, p[1]))),
    { boucle: true, lustre: 0.5, dedans: () => [0, 0.62, 0] });
  for (let i = 0; i < 10; i++) {
    const u = ((i % 6) - 2.5) * 0.085;
    const p = coque(SABORD + u * 0.55, 0.4 + Math.floor(i / 6) * 0.1 + (i % 2) * 0.03, 0.04);
    miette(s, p, 0.062, i % 4 === 0 ? '#fff0a8' : '#f0b828', 0.85, [1, 0.6, 1]);
  }
  cordon(s, Array.from({ length: 10 }, (_, i) => surCoque(SABORD, 0.62, 0.34, 0.035, i)), 0.045, rgb('#4a2c18'), 0.3, 18, 5, true);
  // Sabord du canon (volet relevé).
  const c = coque(CANON_A, 0.62, 0.012);
  nappe(s, m, 2, (i, j) => (j ? c : surCoque(CANON_A, 0.62, 0.24, 0.012, i, m)), rgb('#140804'), { boucle: true, dedans: () => [0, 0.62, 0] });
  cordon(s, Array.from({ length: 10 }, (_, i) => surCoque(CANON_A, 0.62, 0.27, 0.035, i)), 0.042, rgb(OR), 0.8, 18, 5, true);
  // Ancre peinte à la poupe côté caméra, et guirlande de cordage.
  for (let k = 0; k < 3; k++) {
    const a = 0.45 + k * 0.66;
    cordon(s, [coque(a, 0.95, 0.05), coque(a + 0.33, 0.8, 0.09), coque(a + 0.66, 0.95, 0.05)], 0.03, rgb('#d8b884'), 0.1, 10, 4);
    miette(s, coque(a, 0.95, 0.07), 0.06, '#c8a870', 0.2);
  }
}

// --- Le vivaneau ------------------------------------------------------------------------

/** [y, centre x, demi-profondeur, demi-largeur]. */
const POISSON: [number, number, number, number][] = [
  [NIVEAU - 0.12, 0.02, 0.5, 0.56], [1.62, 0.1, 0.62, 0.7], [1.98, 0.16, 0.66, 0.74], [2.36, 0.2, 0.72, 0.72],
  [2.72, 0.2, 0.72, 0.66], [3.04, 0.14, 0.6, 0.55], [3.28, 0.04, 0.4, 0.38], [3.38, 0.0, 0.14, 0.14],
];
const peau = (p: V3): RGB => {
  const ventre = lisse(0.3, 0.75, p[0]) * lisse(3.0, 1.7, p[1]);
  const dos = melange(rgb('#c22a22'), rgb('#f0603a'), lisse(1.4, 3.1, p[1]) * 0.6 + grain(p, 5) * 0.4);
  // Écailles : arcs décalés d'un rang à l'autre.
  const a = Math.atan2(p[2], p[0]);
  const rang = Math.floor(p[1] * 7);
  const u = ((a * 5.2 + (rang % 2) * 0.5) % 1 + 1) % 1;
  const v = p[1] * 7 - rang;
  const bord = v < 0.3 + 0.55 * (u - 0.5) ** 2 ? 1 : 0;
  return melange(fois(dos, bord ? 1.28 : 0.96), rgb('#f8c8a8'), ventre);
};

/** Abscisse de l'avant du poisson à (y, z). */
function avant(y: number, z: number): number {
  let i = 0;
  while (i < POISSON.length - 2 && y > POISSON[i + 1][0]) i++;
  const [y0, c0, x0, z0] = POISSON[i];
  const [y1, c1, x1, z1] = POISSON[i + 1];
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  const w = z0 + (z1 - z0) * t;
  const u = Math.min(0.97, Math.abs(z) / w);
  return c0 + (c1 - c0) * t + (x0 + (x1 - x0) * t) * Math.sqrt(1 - u * u);
}

function vivaneau(s: Shape): void {
  profil(s, POISSON.map(([y, cx, x, z]) => ({ y, cx, x, z })), peau, { seg: 24, lustre: 0.6 });
  // Nageoire dorsale en crête, qui descend dans le dos.
  const rayons: [number, number, number, number][] = [[2.0, -0.45, -1.05, 2.3], [2.35, -0.48, -1.15, 2.85], [2.7, -0.45, -1.02, 3.35], [3.02, -0.38, -0.7, 3.72]];
  for (const [y, x, bx, by] of rayons) {
    tube(s, [[x, y, 0], [(x + bx) / 2, (y + by) / 2 + 0.06, 0], [bx, by, 0]], (t) => [0.17 * (1 - t) + 0.012, 0.04 * (1 - t) + 0.008], 6, 6,
      (p) => melange(rgb('#e8622c'), rgb('#ffc040'), lisse(-0.6, -1.1, p[0])), { plat: [0, 0, 1], lustre: 0.5 });
  }
  // Ouïes et nageoires pectorales.
  for (const c of [-1, 1]) {
    cordon(s, [[0.34, 3.0, 0.5 * c], [0.02, 2.56, 0.73 * c], [0.0, 2.1, 0.75 * c], [0.36, 1.72, 0.64 * c]], 0.026, rgb('#8a1c18'), 0.5, 12, 4);
    for (let k = 0; k < 2; k++) {
      tube(s, [[0.05, 2.0 - k * 0.14, 0.7 * c], [-0.28, 1.86 - k * 0.2, 0.98 * c], [-0.55, 1.86 - k * 0.24, 1.0 * c]], (t) => [0.1 * (1 - t) + 0.012, 0.022], 5, 5,
        rgb(k === 1 ? '#f08838' : '#e8622c'), { plat: [0.3, 1, 0], lustre: 0.5 });
    }
  }
  // Visage : gros yeux sous des sourcils furieux.
  face(s, { x: 1.0, y: 2.66, spread: 0.27, size: 2.55, brow: 'colere', mouth: 'dents', iris: '#e8a018', lid: '#d8432f', skinDark: '#4a0a06', surf: (y, z) => avant(y, z) + 0.012 });
  // Mâchoire en avant : lèvre épaisse et crocs qui remontent.
  cordon(s, [[avant(2.2, 0.36), 2.22, -0.36], [avant(2.02, 0.2) + 0.08, 2.0, -0.2], [avant(1.97, 0) + 0.13, 1.95, 0], [avant(2.02, 0.2) + 0.08, 2.0, 0.2], [avant(2.2, 0.36), 2.22, 0.36]], 0.085, rgb('#f07058'), 0.65, 16, 7);
  for (const z of [-0.2, 0.2, 0]) {
    const x = avant(2.04, z) + 0.1;
    tube(s, [[x, 2.02, z], [x + 0.05, 2.11, z * 1.02], [x + 0.03, 2.2, z]], (t) => [0.042 * (1 - t) + 0.004, 0.034 * (1 - t) + 0.004], 3, 5, rgb('#fdf4e0'), { lustre: 0.7 });
  }
  // Barbillons d'officier.
  for (const c of [-1, 1]) cordon(s, [[avant(2.3, 0.3) + 0.02, 2.34, 0.28 * c], [avant(2.3, 0.3) + 0.14, 2.26, 0.52 * c], [avant(2.2, 0.3) + 0.04, 2.0, 0.72 * c], [avant(2.1, 0.3) + 0.06, 1.92, 0.84 * c]], 0.028, rgb('#8a1c18'), 0.4, 12, 4);
  // Col montant, écharpe et médailles.
  const col = fin(11, 9);
  nappe(s, col, 3, (i, j) => {
    const a = 0.75 + ((Math.PI * 2 - 1.5) * i) / (col - 1);
    const y = 1.55 + j * 0.17;
    return [0.1 + Math.cos(a) * (0.66 + j * 0.05), y + (j === 2 ? 0.1 * Math.max(0, Math.cos(a)) : 0), Math.sin(a) * (0.75 + j * 0.05)];
  }, (_p, _i, j) => rgb(j === 2 ? OR : MARINE), { double: true, lustre: 0.3, dedans: (p) => [0.1, p[1], 0] });
  cordon(s, [[-0.2, 2.2, 0.72], [0.45, 1.9, 0.66], [0.82, 1.66, 0.22], [0.66, 1.45, -0.4]], 0.08, rgb('#f0dcb0'), 0.3, 18, 5);
  for (const [y, z, c] of [[1.74, 0.42, OR], [1.66, 0.22, '#c8d0d8']] as [number, number, string][]) {
    tube(s, [[avant(y, z) + 0.03, y + 0.12, z], [avant(y, z) + 0.06, y, z]], () => [0.035, 0.014], 2, 4, rgb(ROUGE), { plat: [0, 0, 1] });
    miette(s, [avant(y - 0.06, z) + 0.08, y - 0.06, z], 0.085, c, 0.85, [0.6, 1, 1]);
  }
  // Épaulettes à franges, à la racine des bras.
  for (const c of [-1, 1]) {
    profil(s, [{ y: 2.2, x: 0.34, z: 0.26, cz: 0.78 * c }, { y: 2.32, x: 0.29, z: 0.23, cz: 0.79 * c }, { y: 2.4, x: 0.12, z: 0.1, cz: 0.79 * c }], rgb(OR), { seg: 9, lustre: 0.82 });
    for (let k = 0; k < 5; k++) {
      const a = (-0.2 + k * 0.34) * Math.PI * c + (c < 0 ? Math.PI : 0) - (c < 0 ? -0.2 : 0.2);
      const x = Math.cos(a) * 0.32, z = 0.78 * c + Math.sin(a) * 0.25;
      tube(s, [[x, 2.2, z], [x * 1.08, 2.04, z + 0.03 * c]], () => [0.026, 0.026], 1, 4, rgb('#f4cc58'), { lustre: 0.8 });
    }
  }
  bicorne(s);
}

/** Bicorne porté en travers : deux ailes relevées, galon d'or, cocarde et plume. */
function bicorne(s: Shape): void {
  const n = fin(10, 8);
  const aile = (dos: number) => {
    nappe(s, n, 3, (i, j) => {
      const u = (i / (n - 1)) * 2 - 1;
      const bas = 3.08 + 0.02 * u + 0.16 * u * u;
      const haut = 3.14 + 0.82 * (1 - Math.abs(u) ** 1.7);
      const v = j / 2;
      return [0.14 - 0.02 * Math.abs(u) + dos * (0.34 * (1 - v) + 0.02) * (1 - u * u * 0.85), bas + (haut - bas) * v, u * 1.14];
    }, (p, _i, j) => fois(rgb(MARINE), 0.85 + j * 0.1 + grain(p, 6) * 0.14), { double: true, lustre: 0.35, dedans: (p) => [p[0] - dos, p[1], p[2]] });
  };
  aile(1);
  aile(-1);
  const bord = (dx: number, v: number) => Array.from({ length: 9 }, (_, i): V3 => {
    const u = i / 4 - 1;
    const bas = 3.08 + 0.02 * u + 0.16 * u * u;
    const haut = 3.14 + 0.82 * (1 - Math.abs(u) ** 1.7);
    return [0.14 + dx * (0.34 * (1 - v) + 0.02) * (1 - u * u * 0.85), bas + (haut - bas) * v, u * 1.14];
  });
  cordon(s, bord(0, 1), 0.052, rgb(OR), 0.82, 24, 5);
  cordon(s, bord(1.04, 0.02), 0.045, rgb(OR), 0.82, 24, 5);
  // Cocarde et macaron.
  for (const [r, c, x] of [[0.2, ROUGE, 0.47], [0.13, '#f4ecdc', 0.5], [0.07, OR, 0.53]] as [number, string, number][]) {
    const m = 8;
    nappe(s, m, 2, (i, j) => (j ? [x + 0.03, 3.48, 0] : [x - 0.04, 3.48 + Math.sin((i / m) * Math.PI * 2) * r, Math.cos((i / m) * Math.PI * 2) * r]),
      rgb(c), { boucle: true, lustre: 0.6, dedans: () => [0, 3.48, 0] });
  }
  // Plume blanche et rouge.
  tube(s, [[0.14, 3.75, 0.25], [0.05, 4.18, 0.42], [-0.2, 4.34, 0.72], [-0.5, 4.2, 0.95]], (t) => [0.02 + Math.sin(Math.PI * t) * 0.13, 0.025], 10, 6,
    (p) => (p[2] > 0.62 ? rgb(ROUGE) : rgb('#f4ecdc')), { plat: [1, 0, 0.3], lustre: 0.2 });
}

// --- Le mât ------------------------------------------------------------------------------

const MAT_X = -0.95;

function mat(s: Shape): void {
  // Canne à sucre : entre-nœuds et bagues.
  for (let k = 0; k < 6; k++) {
    const y = 1.1 + k * 0.52;
    tige(s, [MAT_X - k * 0.012, y, 0], [MAT_X - (k + 1) * 0.012, y + 0.5, 0], 0.11 - k * 0.006, 0.104 - k * 0.006, melange(rgb('#8aa832'), rgb('#d8c860'), k / 7), 0.45, 6);
    tige(s, [MAT_X - (k + 1) * 0.012, y + 0.47, 0], [MAT_X - (k + 1) * 0.012, y + 0.54, 0], 0.125 - k * 0.006, 0.122 - k * 0.006, rgb('#5c5a1c'), 0.4, 6);
  }
}

/** La vergue et la feuille de bananier : modelées autour de la vergue (pivot). */
function voile(s: Shape): void {
  // Vergue de bambou.
  tige(s, [0, 0, -1.62], [0, 0, 1.62], 0.06, 0.06, rgb('#a8883a'), 0.45, 6);
  for (const z of [-1.55, -0.5, 0.5, 1.55]) tige(s, [0, 0, z - 0.04], [0, 0, z + 0.04], 0.082, 0.082, rgb('#5c4a1c'), 0.3, 6);
  // La feuille : large, nervurée, déchirée comme une vraie.
  const n = 12;
  nappe(s, n, 7, (i, j) => {
    const u = (i / (n - 1)) * 2 - 1;
    const v = j / 6;
    const fente = i % 3 === 1 ? 0.6 : 1;
    const long = (1.28 - 0.5 * u * u) * fente * (j > 3 ? 1 : 1);
    return [-0.04 - Math.sin(Math.PI * Math.min(1, v * 1.05)) * 0.34 * (1 - u * u * 0.6) - 0.02 * (i % 2), -v * long, u * 1.55 * (1 - 0.12 * v)];
  }, (p, i, j) => {
    const nerv = i % 3 === 0 ? 1.22 : 0.96;
    return fois(melange(rgb('#24561c'), rgb('#68a834'), 0.35 + grain(p, 2.4) * 0.6), nerv * (1 - j * 0.022));
  }, { double: true, lustre: 0.35, dedans: (p) => [p[0] - 1, p[1], p[2]] });
  cordon(s, [[-0.06, 0, 0], [-0.34, -0.4, 0], [-0.4, -0.85, 0], [-0.22, -1.24, 0]], 0.05, rgb('#c8d868'), 0.4, 10, 5);
}

/** Flamme au sommet du mât : un torchon à la croix de couverts. */
function pavillon(s: Shape): void {
  tige(s, [0, -0.1, 0], [0, 0.82, 0], 0.035, 0.025, rgb('#6a4a24'), 0.3, 6);
  nappe(s, 7, 4, (i, j) => [Math.sin(i * 1.4) * 0.07 * (i / 6), 0.78 - (j / 3) * (0.54 - i * 0.028), (i / 6) * 0.92],
    (_p, i, j) => fois(rgb('#2a2430'), 0.9 + 0.25 * Math.sin(i * 1.1) + j * 0.02), { double: true, dedans: (p) => [p[0] - 1, p[1], p[2]] });
  for (const x of [0.085, -0.085]) {
    cordon(s, [[x, 0.68, 0.14], [x, 0.38, 0.55]], 0.028, rgb('#f4ecdc'), 0.5, 4, 4);
    cordon(s, [[x, 0.68, 0.55], [x, 0.38, 0.14]], 0.028, rgb('#f4ecdc'), 0.5, 4, 4);
    miette(s, [x, 0.69, 0.56], 0.07, '#f4ecdc', 0.5);
    miette(s, [x, 0.69, 0.13], 0.055, '#f4ecdc', 0.5, [0.5, 1.4, 1]);
  }
  miette(s, [0, 0.85, 0], 0.07, OR, 0.85);
}

// --- Pièces de phase ----------------------------------------------------------------------

/** Volet du sabord, charnière en bas : repère au point de charnière. */
function volet(s: Shape): void {
  const p0 = coque(SABORD, 0.3, 0.07);
  const rel = (p: V3): V3 => [p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]];
  const n = 12;
  const c = rel(coque(SABORD, 0.62, 0.1));
  nappe(s, n, 2, (i, j) => (j ? c : rel(surCoque(SABORD, 0.62, 0.33, 0.065, i, n))), (p) => fois(rgb(BOIS), 0.95 + (Math.floor(p[0] * 9) % 2) * 0.25 + grain(p, 6) * 0.2),
    { boucle: true, double: true, lustre: 0.3, dedans: (p) => [p[0] - 1, p[1], p[2] - 1] });
  cordon(s, Array.from({ length: 9 }, (_, i) => rel(surCoque(SABORD, 0.62, 0.33, 0.08, i, 9))), 0.032, rgb('#3c2416'), 0.3, 14, 4, true);
  for (const y of [0.5, 0.74]) cordon(s, [-0.26, 0, 0.26].map((u) => rel(coque(SABORD + u * 0.62, y, 0.11))), 0.035, rgb('#3a3e44'), 0.8, 8, 4);
  miette(s, rel(coque(SABORD, 0.84, 0.14)), 0.055, OR, 0.85);
}

/** La cale qui se vide : tas de bourses et de pièces répandu devant la coque. */
function magot(s: Shape): void {
  const bourse = (x: number, z: number, r: number, c: string) => {
    profil(s, [{ y: 0, x: r * 0.7, z: r * 0.7, cx: x, cz: z }, { y: r * 0.5, x: r, z: r, cx: x, cz: z }, { y: r * 1.25, x: r * 0.66, z: r * 0.66, cx: x, cz: z }, { y: r * 1.6, x: r * 0.22, z: r * 0.22, cx: x, cz: z }, { y: r * 1.95, x: r * 0.42, z: r * 0.42, cx: x, cz: z }], rgb(c), { seg: 10, lustre: 0.2 });
    cordon(s, Array.from({ length: 7 }, (_, i): V3 => [x + Math.cos(i * 0.9) * r * 0.26, r * 1.6, z + Math.sin(i * 0.9) * r * 0.26]), r * 0.09, rgb('#8a3a1e'), 0.3, 10, 4, true);
  };
  bourse(0.02, 0.0, 0.2, '#c8a46a');
  bourse(0.42, -0.14, 0.15, '#b08850');
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, r = 0.16 + (i % 4) * 0.12;
    miette(s, [0.14 + Math.cos(a) * r * 1.4, 0.035 + (i % 3) * 0.018, Math.sin(a) * r], 0.075, i % 3 === 0 ? '#ffe680' : '#eeb428', 0.88, [1, 0.3, 1]);
  }
}

/** Jet de pièces qui bondissent hors du sabord. */
function pieces(s: Shape): void {
  for (let i = 0; i < 5; i++) miette(s, [(i - 2) * 0.09, (i % 2) * 0.12, (i % 3) * 0.08], 0.07, i % 2 ? '#ffe680' : '#eeb428', 0.9, [1, 1, 0.4]);
}

/** Un grappin au bout de sa corde, pendu à la vergue (pivot en haut). */
function grappin(s: Shape): void {
  cordon(s, [[0, 0, 0], [0.05, -0.55, 0.02], [0, -1.15, 0], [0.02, -1.7, 0]], 0.035, (p: V3) => rgb(Math.sin(p[1] * 60) > 0 ? '#d8b884' : '#a8845a'), 0.1, 20, 5);
  tige(s, [0.02, -1.66, 0], [0.02, -1.98, 0], 0.045, 0.045, rgb('#7a848e'), 0.85, 7);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + 0.4;
    const c = Math.cos(a), sn = Math.sin(a);
    tube(s, [[0.02, -1.96, 0], [0.02 + c * 0.16, -2.04, sn * 0.16], [0.02 + c * 0.25, -1.92, sn * 0.25], [0.02 + c * 0.22, -1.8, sn * 0.22]],
      (t) => [0.038 * (1 - t) + 0.01, 0.038 * (1 - t) + 0.01], 6, 6, rgb('#aab4bc'), { lustre: 0.85 });
  }
  cordon(s, Array.from({ length: 8 }, (_, i): V3 => [0.02 + Math.cos(i * 0.785) * 0.07, -1.66, Math.sin(i * 0.785) * 0.07]), 0.025, rgb('#3a3e44'), 0.8, 10, 4, true);
}

/** Les deux grappins, écartés de part et d'autre du mât. */
function grappins(s: Shape): void {
  for (const c of [1, -1]) {
    const un = new Shape();
    grappin(un);
    s.greffer(un, [0, 0, 1.5 * c]);
  }
}

/** Le canon de fonte, bouche vers +X (tourné vers l'extérieur de la coque). */
function canon(s: Shape): void {
  const fut = (x: number, r: number) => ({ x, r });
  const table = [fut(-0.2, 0.19), fut(0.05, 0.2), fut(0.1, 0.17), fut(0.55, 0.14), fut(0.6, 0.185), fut(0.72, 0.19), fut(0.74, 0.11)];
  const n = fin(16, 10);
  nappe(s, n, table.length, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    return [table[j].x, Math.cos(a) * table[j].r, Math.sin(a) * table[j].r];
  }, (p) => fois(rgb('#2e343c'), 0.9 + p[1] * 1.8 + grain(p, 8) * 0.15), { boucle: true, lustre: 0.82, dedans: (p) => [p[0], 0, 0] });
  nappe(s, n, 2, (i, j) => (j ? [0.68, 0, 0] : [0.742, Math.cos((i / n) * Math.PI * 2) * 0.11, Math.sin((i / n) * Math.PI * 2) * 0.11]), rgb('#0a0806'), { boucle: true, dedans: () => [0, 0, 0] });
  for (const x of [0.12, 0.53]) cordon(s, Array.from({ length: 10 }, (_, i): V3 => [x, Math.cos(i * 0.628) * 0.175, Math.sin(i * 0.628) * 0.175]), 0.028, rgb(OR), 0.82, 14, 4, true);
  // Mèche.
  cordon(s, [[-0.02, 0.19, 0], [0, 0.34, 0.03], [0.1, 0.4, 0.06], [0.16, 0.34, 0.08]], 0.022, rgb('#d8b884'), 0.1, 8, 4);
}

/** Étincelle de la mèche (repère : bout de la mèche). */
function etincelle(s: Shape): void {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    tube(s, [[0, 0, 0], [Math.cos(a * 2.2) * 0.13, Math.sin(a) * 0.14, Math.cos(a) * 0.12]], (t) => [0.035 * (1 - t) + 0.004, 0.035 * (1 - t) + 0.004], 2, 4, rgb(i % 2 ? '#fff0a0' : '#ff8a20'), { lustre: 0.9 });
  }
  miette(s, [0, 0, 0], 0.075, '#fff8d0', 0.9);
}

/** Bouffée de vapeur parfumée. */
function bouffee(s: Shape): void {
  for (const [x, y, z, r] of [[0, 0, 0, 0.15], [0.12, 0.11, 0.04, 0.1]]) {
    profil(s, [{ y: y - r, x: r * 0.3, z: r * 0.3, cx: x, cz: z }, { y: y - r * 0.6, x: r * 0.82, z: r * 0.82, cx: x, cz: z }, { y, x: r, z: r, cx: x, cz: z }, { y: y + r * 0.66, x: r * 0.76, z: r * 0.76, cx: x, cz: z }, { y: y + r, x: r * 0.2, z: r * 0.2, cx: x, cz: z }],
      (p) => fois(rgb('#f4ecdc'), 0.9 + (p[1] - y) * 0.6), { seg: 6, lustre: 0.1 });
  }
}

const cote = coque(SABORD, 0.3, 0.07);
/** Direction vers l'extérieur au sabord du canon (angle autour de Y). */
const sortie = coque(CANON_A, 0.62, 0.5);
const bord = coque(CANON_A, 0.62, 0);
const CAP_CANON = -Math.atan2(sortie[2] - bord[2], sortie[0] - bord[0]);

const vapeurRig = (x: number, z: number, decalage: number): RigPiece => ({
  id: `vapeur${decalage}`, at: [x, NIVEAU + 0.25, z], build: bouffee,
  anim: (n, t, etape) => {
    const u = (t * (0.32 + etape * 0.07) + decalage) % 1;
    n.position.set(x + Math.sin(t * 1.4 + decalage * 7) * 0.12, NIVEAU + 0.2 + u * 0.95, z);
    n.scaling.setAll(0.02 + Math.sin(Math.PI * u) * (0.75 + etape * 0.12));
  },
});

const RIG: RigPiece[] = [
  {
    id: 'voile', at: [MAT_X - 0.07, 3.92, 0], build: voile,
    anim: (n, t, etape) => {
      const k = 1 + etape * 0.5;
      n.rotation.set(Math.sin(t * 1.3 * k) * 0.035 * k, Math.sin(t * 0.8) * 0.09, Math.sin(t * 1.9 * k) * 0.06 * k);
    },
  },
  // Phase 1, le butin : le volet bascule, les pièces giclent.
  {
    id: 'volet', at: cote, build: volet,
    anim: (n, t, etape, depuis) => {
      const k = etape >= 1 ? Math.min(1, depuis(1) * 3) : 0;
      const ouvert = k * (2.3 + Math.sin(t * 7) * 0.05 * Math.exp(-depuis(1)));
      // Charnière : la tangente de la coque au sabord.
      const a = coque(SABORD + 0.1, 0.3), b = coque(SABORD - 0.1, 0.3);
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      n.rotationQuaternion!.copyFromFloats(((b[0] - a[0]) / l) * Math.sin(ouvert / 2), 0, ((b[2] - a[2]) / l) * Math.sin(ouvert / 2), Math.cos(ouvert / 2));
    },
    quaternion: true,
  },
  {
    id: 'magot', at: [cote[0] + 0.05, -0.68, cote[2] + 0.42], build: magot, depuis: 1,
    anim: (n, _t, _etape, depuis) => {
      const k = Math.min(1, depuis(1) * 2);
      n.scaling.setAll(k * (1 + Math.sin(Math.PI * k) * 0.3));
    },
  },
  {
    id: 'pieces', at: cote, build: pieces, depuis: 1,
    anim: (n, t) => {
      const u = (t * 0.9) % 1;
      n.position.set(cote[0] + u * 0.3, cote[1] + 0.35 + u * 0.9 - u * u * 1.9, cote[2] + u * 0.55);
      n.rotation.set(t * 6, t * 4, 0);
      n.scaling.setAll(u < 0.9 ? 1 : (1 - u) * 10);
    },
  },
  // Phase 2, l'abordage : deux grappins se balancent sous la vergue (un seul maillage).
  {
    id: 'grappins', at: [MAT_X, 3.92, 0], build: grappins, depuis: 2,
    anim: (n, t, _etape, depuis) => {
      n.scaling.set(1, Math.min(1, depuis(2) * 2.5), 1);
      n.rotation.set(Math.sin(t * 2.1) * 0.13, 0, Math.sin(t * 1.6) * 0.16);
    },
  },
  // Phase 3, le canon : il sort, tressaute, la mèche crépite.
  {
    id: 'canon', at: bord, build: canon, depuis: 3,
    anim: (n, t, _etape, depuis) => {
      const sort = Math.min(1, depuis(3) * 2);
      const recul = Math.max(0, 1 - ((t % 3) * 6)) * 0.22;
      const d = 0.16 * sort - 0.3 * (1 - sort) - recul;
      n.position.set(bord[0] + Math.cos(CAP_CANON) * d, bord[1], bord[2] - Math.sin(CAP_CANON) * d);
      n.rotation.set(0, CAP_CANON, 0.06);
    },
  },
  {
    id: 'etincelle', at: [bord[0] + 0.3, bord[1] + 0.34, bord[2] + 0.1], build: etincelle, depuis: 3,
    anim: (n, t) => {
      const c = Math.cos(CAP_CANON), sn = Math.sin(CAP_CANON);
      const x = 0.32, z = 0.08;
      n.position.set(bord[0] + x * c + z * sn, bord[1] + 0.34, bord[2] - x * sn + z * c);
      n.rotation.set(t * 11, t * 7, t * 13);
      n.scaling.setAll(0.85 + Math.abs(Math.sin(t * 23)) * 0.55);
    },
  },
  vapeurRig(-0.15, 0.7, 0.1),
];

/** Manche et louche-ancre tenus dans le poing droit (repère du gant, ramené à l'échelle). */
function loucheAncre(s: Shape, side: 1 | -1): void {
  if (side < 0) return;
  const metal = (p: V3): RGB => fois(rgb('#b8c4cc'), 0.86 + grain(p, 7) * 0.3);
  // Manche : il dépasse au-dessus du poing et descend vers l'ancre.
  tige(s, [0.12, 0.44, 0], [0.34, -0.42, 0], 0.052, 0.064, rgb('#6a3a18'), 0.45, 8);
  cordon(s, Array.from({ length: 6 }, (_, i): V3 => [0.1 + Math.cos(i * 1.047) * 0.1, 0.52 + Math.sin(i * 1.047) * 0.1, 0]), 0.032, rgb(OR), 0.82, 10, 5, true);
  // Bol de louche, au cœur de l'ancre.
  profil(s, [{ y: -0.82, x: 0.06, z: 0.06, cx: 0.44 }, { y: -0.76, x: 0.2, z: 0.2, cx: 0.44 }, { y: -0.6, x: 0.26, z: 0.26, cx: 0.44 }, { y: -0.48, x: 0.27, z: 0.27, cx: 0.44 }],
    metal, { seg: 10, lustre: 0.88, ouvertHaut: true });
  nappe(s, 10, 2, (i, j) => (j ? [0.44, -0.53, 0] : [0.44 + Math.cos((i / 10) * Math.PI * 2) * 0.26, -0.49, Math.sin((i / 10) * Math.PI * 2) * 0.26]), rgb('#d8682a'), { boucle: true, lustre: 0.85, dedans: () => [0.44, -2, 0] });
  // Les bras et les pattes de l'ancre.
  tube(s, [[0.36, -0.42, 0], [0.5, -0.9, 0], [0.54, -1.02, 0]], () => [0.06, 0.06], 4, 8, metal, { lustre: 0.85 });
  for (const c of [-1, 1]) {
    tube(s, [[0.54, -1.02, 0], [0.54, -1.02, 0.3 * c], [0.5, -0.82, 0.5 * c]], (t) => [0.065 - t * 0.015, 0.065 - t * 0.015], 8, 8, metal, { lustre: 0.85 });
    tube(s, [[0.51, -0.9, 0.47 * c], [0.47, -0.72, 0.53 * c], [0.45, -0.6, 0.5 * c]], (t) => [0.14 * (1 - t) + 0.006, 0.035], 4, 6, metal, { plat: [1, 0, 0], lustre: 0.85 });
  }
  tige(s, [0.33, -0.36, -0.26], [0.33, -0.36, 0.26], 0.036, 0.036, rgb(OR), 0.82, 7);
}

export const COMMODORE: EnemyDef = {
  id: 'commodore', name: 'Le Commodore Court-Bouillon', role: 'caid', family: 'passe-cambuse', matter: 'viande', ingredient: 'Court-bouillon du Commodore',
  legLen: 0.68, legW: 0.22, armLen: 1.12, armW: 0.19, fist: 0.36,
  shoulder: [0.08, 2.16, -0.82], shoulderL: [0.08, 2.16, 0.82],
  hull: { y0: -0.24, y1: 1.6, turn: 0, rx: (y) => coque(0, Math.min(1.5, Math.max(0, y)))[0], rz: (y) => coque(Math.PI / 2, Math.min(1.5, Math.max(0, y)))[2] },
  hipSpread: 0.52,
  limb: '#c23a28', shoe: '#2a1a12', glove: '#f4ecdc',
  body: (s) => {
    corps(s);
    mat(s);
    vivaneau(s);
    // La flamme au sommet du mât, un peu de biais.
    const flamme = new Shape();
    pavillon(flamme);
    flamme.turn(-0.5);
    s.greffer(flamme, [MAT_X - 0.075, 4.27, 0]);
  },
  fistDeco: loucheAncre,
  projectile: (s) => {
    // Noix de coco fumante.
    profil(s, [{ y: -0.17, x: 0.05, z: 0.05 }, { y: -0.12, x: 0.15, z: 0.15 }, { y: 0, x: 0.19, z: 0.19 }, { y: 0.12, x: 0.15, z: 0.15 }, { y: 0.17, x: 0.05, z: 0.05 }],
      (p) => fois(rgb('#6a4420'), 0.8 + grain(p, 20) * 0.5), { seg: 14, lustre: 0.2 });
  },
  rig: RIG,
  skin: '#c2502e', flesh: '#f8d0b0', juice: '#e8702a', sliceD: 1.0, stain: 16,
  hp: 30, speed: 0.8, reach: 1.5, cooldown: 2.5, radius: 1.3, scale: 0.8,
};
