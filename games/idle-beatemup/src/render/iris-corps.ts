// Corps d'Iris : silhouette élancée, chemise de travail, pantalon, bottines, gants de
// chimiste courts, foulard et long tablier cache-poussière (violet, doublure citron
// vert). Le haut du manteau suit le buste ; ses pans sont pelliculés sur quatre os
// souples (manteauA/B, gauche et droit) : ils plient et s'envolent.

import type { V3 } from './lowpoly';
import { type RGB, type Surface, cloche, colonne, fois, lisse, melange, nappe, pastille, puissance, rgb, ruban, table, tube } from './hero-forme';
import type { Patron, Poids } from './iris-squelette';
import type { IrisLook } from './iris-wardrobe';
import { lunettes } from './iris-tete';

const RAD = Math.PI / 180;
const CHEMISE = '#efe4cc';
const PANTALON = '#3d4260';
const CUIR = '#6b4330';
const GANT = '#322c44';

/** [y, centre x, avant, arrière, demi-largeur, exposant]. */
const PROFIL = [
  [-0.08, 0.0, 0.095, 0.1, 0.13, 2.4],
  [0.02, 0.0, 0.118, 0.128, 0.17, 2.5],
  [0.11, 0.002, 0.108, 0.11, 0.146, 2.4],
  [0.2, 0.004, 0.094, 0.095, 0.128, 2.4],
  [0.3, 0.006, 0.108, 0.104, 0.15, 2.5],
  [0.4, 0.008, 0.138, 0.118, 0.175, 2.6],
  [0.48, 0.008, 0.134, 0.126, 0.195, 2.6],
  [0.56, 0.0, 0.11, 0.122, 0.228, 2.5],
  [0.615, -0.005, 0.094, 0.11, 0.238, 2.2],
  [0.66, -0.008, 0.08, 0.096, 0.19, 2],
  [0.7, -0.01, 0.068, 0.078, 0.122, 2],
  [0.74, -0.01, 0.06, 0.066, 0.068, 2],
];
const HAUT = 0.74;

export function buste(a: number, y: number, e = 0): V3 {
  const [cx, av, ar, w, n] = table(PROFIL, Math.min(HAUT, Math.max(-0.08, y)));
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [cx + puissance(c, n) * ((c >= 0 ? av : ar) + e), y, puissance(s, n) * (w + e)];
}

const profondeur = (z: number, y: number): [number, number, number] => {
  const [cx, av, ar, w, n] = table(PROFIL, Math.min(HAUT, Math.max(-0.08, y)));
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

const ombreBuste = (base: RGB) => (a: number, y: number): RGB => {
  const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
  let k = 1 - 0.22 * cloche(d - 92, 34) * cloche(y - 0.48, 0.1) - 0.2 * cloche(y - 0.18, 0.06);
  k -= 0.14 * Math.max(0, Math.sin(y * 110 + a * 5)) * cloche(y - 0.2, 0.05);
  k += 0.05 * lisse(0.35, 0.6, y);
  return fois(base, k);
};

// --- Le manteau --------------------------------------------------------------------

interface Coupe {
  /** Bas des pans (y des hanches). */
  bas: number;
  evase: number;
  /** Manches longues avec revers, ou retroussées haut. */
  manches: 'longues' | 'courtes';
  revers: number;
  /** Col : revers de blouse, col droit haut, capuche, ou petite cape. */
  col: 'revers' | 'droit' | 'capuche' | 'cape';
  boutons: number;
  lustre: number;
}

export const COUPES: Record<string, Coupe> = {
  cache: { bas: -0.6, evase: 1, manches: 'longues', revers: 1, col: 'revers', boutons: 3, lustre: 0.12 },
  blouse: { bas: -0.47, evase: 0.82, manches: 'longues', revers: 0.6, col: 'revers', boutons: 5, lustre: 0.05 },
  veste: { bas: -0.24, evase: 0.9, manches: 'courtes', revers: 1.25, col: 'droit', boutons: 2, lustre: 0.4 },
  redingote: { bas: -0.66, evase: 1.16, manches: 'longues', revers: 1.4, col: 'cape', boutons: 2, lustre: 0.22 },
  gabiere: { bas: -0.27, evase: 0.94, manches: 'longues', revers: 0.8, col: 'droit', boutons: 3, lustre: 0.55 },
  cire: { bas: -0.56, evase: 1.04, manches: 'longues', revers: 0.75, col: 'capuche', boutons: 3, lustre: 0.62 },
};
export const coupe = (look: IrisLook): Coupe => COUPES[look.manteau] ?? COUPES.cache;

/** Pivots des os des pans (repère des hanches), gauche ; z opposé à droite. */
export const PAN_A: V3 = [-0.02, 0.04, 0.15];
export const PAN_B: V3 = [-0.05, -0.27, 0.19];

/** Poids d'un point du pan : hanches à la taille, puis os haut, puis os bas. */
const poidsPan = (cote: 1 | -1) => (p: V3): Poids => {
  const a = lisse(0.06, -0.18, p[1]);
  const b = lisse(-0.19, -0.42, p[1]);
  const L = cote > 0;
  const t = lisse(0.04, 0.18, p[1]);
  return [['torso', t], ['hips', (1 - a) * (1 - t)], [L ? 'manteauAL' : 'manteauAR', a * (1 - b)], [L ? 'manteauBL' : 'manteauBR', a * b]];
};

/** [y, avant, arrière, demi-largeur] de la jupe du manteau (du bas vers le haut). */
const JUPE = [
  [-0.66, 0.205, 0.278, 0.29],
  [-0.38, 0.172, 0.222, 0.248],
  [-0.16, 0.152, 0.184, 0.218],
  [0.02, 0.134, 0.146, 0.188],
  [0.12, 0.122, 0.127, 0.164],
  [0.2, 0.106, 0.108, 0.141],
];

function jupe(a: number, y: number, c: Coupe, e: number): V3 {
  const [av, ar, w] = table(JUPE, y);
  const v = lisse(0.1, -0.55, y);
  const pli = 1 + 0.06 * Math.sin(a * 7 + 1) * v;
  const k = (1 + (c.evase - 1) * v) * pli;
  const cs = Math.cos(a);
  return [puissance(cs, 2.3) * ((cs >= 0 ? av : ar) * k + e), y, puissance(Math.sin(a), 2.3) * (w * k + e)];
}

/** Demi-ouverture devant : les jambes passent par là. */
const ouverture = (y: number) => 56 + 18 * lisse(0.08, -0.55, y);

function pans(s: Patron, look: IrisLook): void {
  const c = coupe(look);
  const doublure = rgb(look.doublure);
  const ys = c.bas > -0.3 ? [0.19, 0.1, 0.01, -0.11, c.bas] : [0.19, 0.09, -0.04, -0.18, -0.34, c.bas + 0.08, c.bas];
  for (const cote of [1, -1] as const) {
    const lien = poidsPan(cote);
    const nu = 9;
    const az = (i: number, y: number) => cote * (ouverture(y) + ((181.5 - ouverture(y)) * i) / (nu - 1)) * RAD;
    const teinteDe = (i: number, y: number): number => {
      const pli = 1 + 0.13 * Math.sin((i / (nu - 1)) * 17 + 1) * lisse(0.05, -0.3, y);
      return pli * (0.84 + 0.2 * lisse(-0.5, 0.05, y));
    };
    // Dessus : peint en [luminance, proportion de reflet] ; le bas vire au pH.
    s.sur(lien, 'reflet');
    nappe(s, nu, ys.length, (i, j) => jupe(az(i, ys[j]), ys[j], c, 0),
      (_p, i, j) => [teinteDe(i, ys[j]), lisse(c.bas + 0.38, c.bas + 0.04, ys[j]) * 0.95, 0], { lustre: c.lustre, dedans: (p) => [0, p[1], 0] });
    s.sur(lien);
    // Doublure : vue par l'ouverture et dans les envolées.
    nappe(s, nu, ys.length, (i, j) => jupe(az(i, ys[j]), ys[j], c, -0.009),
      (_p, i, j) => fois(doublure, teinteDe(i, ys[j]) * 0.82), { dedans: (p) => [p[0] * 3, p[1], p[2] * 3] });
    // Parement retourné au bord d'ouverture, et ganse au bas.
    nappe(s, 2, ys.length, (i, j) => {
      const y = ys[j];
      const rabat = i === 0 ? 0 : 11 + 8 * lisse(0, -0.4, y);
      return jupe(cote * (ouverture(y) + rabat) * RAD, y, c, i === 0 ? 0.006 : 0.012);
    }, (p) => fois(doublure, 0.88 + 0.2 * lisse(-0.5, 0.05, p[1])), { dedans: (p) => [0, p[1], 0] });
    tube(s, Array.from({ length: 7 }, (_, i) => jupe(az((i / 6) * (nu - 1), c.bas), c.bas + 0.006, c, 0.004)), () => [0.011, 0.007], 6, 3,
      fois(doublure, 0.85), { plat: [0, 1, 0] });
    // Poche plaquée sur la hanche, avec son rabat.
    if (c.bas < -0.3) {
      ruban(s, (z, y, e) => jupe(z, y, c, e), [[cote * 118 * RAD, -0.16], [cote * 146 * RAD, -0.17]], () => 0.026, 0.012, fois(rgb(look.manteauColor), 0.68), { pas: 5 });
      pastille(s, (z, y, e) => jupe(z, y, c, e), cote * 132 * RAD, -0.168, 0.0001, 0.0001, 0.02, rgb('#d9a441'), { seg: 3 });
    }
  }
}

function hautManteau(s: Patron, look: IrisLook): void {
  const c = coupe(look);
  const base = rgb(look.manteauColor);
  const doublure = rgb(look.doublure);
  const teinte = ombreBuste(base);
  s.sur('torso');
  const ys = [0.13, 0.21, 0.32, 0.45, 0.56, 0.63, 0.69, 0.732];
  const ouv = [56, 51, 44, 40, 40, 40, 45, 52];
  for (const cote of [1, -1] as const) {
    const nu = 7;
    nappe(s, nu, ys.length, (i, j) => buste(cote * (ouv[j] + ((180 - ouv[j]) * i) / (nu - 1)) * RAD, ys[j], 0.017),
      (_p, i, j) => teinte((ouv[j] + ((180 - ouv[j]) * i) / (nu - 1)) * RAD, ys[j]), { lustre: c.lustre, dedans: (p) => [0, p[1] - (p[1] > 0.62 ? 0.12 : 0), 0] });
    // Parements : larges revers citron qui encadrent la chemise.
    const large = c.col === 'droit' ? 9 : c.col === 'capuche' ? 11 : 17;
    nappe(s, 2, ys.length, (i, j) => {
      const l = large * (j > 2 && j < 7 ? 1.5 : 0.8) * (j === 4 ? 0.75 : 1);
      return buste(cote * (ouv[j] + i * l) * RAD, ys[j], i ? 0.031 : 0.022);
    }, (p) => fois(doublure, 0.82 + 0.3 * lisse(0.15, 0.65, p[1])), { dedans: (p) => [0, p[1] - (p[1] > 0.62 ? 0.12 : 0), 0] });
  }
  // Boutons le long du bord gauche.
  for (let k = 0; k < c.boutons; k++) {
    const y = 0.5 - k * (0.32 / Math.max(2, c.boutons - 1));
    const a = (table([[0.1, 58], [0.3, 46], [0.55, 40]], y)[0] + 22) * RAD;
    const centre = buste(a, y, 0.026);
    const n: V3 = [Math.cos(a) * 0.016, 0, Math.sin(a) * 0.016];
    tube(s, [centre, [centre[0] + n[0], y, centre[2] + n[2]]], () => [0.016, 0.016], 1, 7, rgb('#d9a441'), { plat: [0, 1, 0], lustre: 0.85 });
  }
  // Col relevé derrière la nuque.
  if (c.col !== 'capuche') {
    const haut = c.col === 'droit' ? 0.815 : 0.8;
    nappe(s, 9, 3, (i, j) => {
      const a = (70 + i * 27.5) * RAD;
      const r = [1.05, 1, 1.28][j];
      return [-0.012 + Math.cos(a) * 0.082 * r, [0.68, 0.745, haut][j] - (j === 2 && (i === 0 || i === 8) ? 0.05 : 0), Math.sin(a) * 0.1 * r];
    }, (_p, i, j) => (j === 2 ? fois(doublure, 0.95) : fois(base, 0.95 + 0.05 * Math.sin(i * 2))), { double: true, lustre: c.lustre, dedans: (p) => [0, p[1], 0] });
  } else {
    tube(s, [[-0.06, 0.73, 0], [-0.14, 0.7, 0], [-0.175, 0.6, 0], [-0.14, 0.49, 0]], (t) => [0.04 + 0.11 * Math.sin(Math.PI * (0.15 + t * 0.75)), 0.02 + 0.04 * Math.sin(Math.PI * t)], 6, 8, (p) => fois(base, 0.9 + (p[1] - 0.6) * 0.8), { plat: [0, 0, 1], lustre: c.lustre });
  }
  if (c.col === 'cape') {
    const rang: [number, number][] = [[0.73, 0.03], [0.63, 0.064], [0.46, 0.05]];
    for (const cote of [1, -1]) {
      nappe(s, 5, rang.length, (i, j) => buste(cote * (58 + (i * 122) / 4) * RAD, rang[j][0] - (j === 2 ? 0.03 * cloche((i - 4) / 4, 0.4) : 0), rang[j][1]),
        (_p, _i, j) => fois(base, 1.1 - j * 0.1), { double: true, dedans: (p) => [0, p[1] - 0.1, 0] });
      tube(s, Array.from({ length: 7 }, (_, i) => buste(cote * (58 + i * 20.3) * RAD, 0.46 - 0.03 * cloche((i - 6) / 6, 0.4), 0.053)), () => [0.01, 0.007], 3, 3, doublure, { plat: [0, 1, 0] });
    }
  }
}

// --- Buste -------------------------------------------------------------------------

function ceinture(s: Patron): void {
  s.sur('torso');
  const cuir = rgb(CUIR);
  const tour = (y: number, h: number, e: number, c: RGB) =>
    tube(s, Array.from({ length: 10 }, (_, i) => buste((i / 10) * Math.PI * 2, y, e)), () => [h / 2, 0.009], 12, 3, c, { ferme: true, plat: [0, 1, 0], lustre: 0.4 });
  tour(0.115, 0.046, 0.022, cuir);
  // Seconde sangle en biais, celle des étuis.
  tube(s, Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return buste(a, 0.055 - 0.035 * Math.abs(Math.sin(a)) + 0.015 * Math.cos(a), 0.026);
  }), () => [0.016, 0.008], 12, 3, fois(cuir, 0.78), { ferme: true, plat: [0, 1, 0], lustre: 0.4 });
  pastille(s, devant, 0, 0.113, 0.036, 0.03, 0.034, rgb('#d9a441'), { seg: 4, angle: Math.PI / 4, bombe: 0.008, lustre: 0.9 });
  pastille(s, devant, 0, 0.113, 0.016, 0.013, 0.044, rgb('#bbe032'), { seg: 6, bombe: 0.004, lustre: 0.95 });
}

function chemise(s: Patron): void {
  s.sur('torso');
  const tissu = rgb(CHEMISE);
  const t = ombreBuste(tissu);
  const ys = [0.11, 0.2, 0.31, 0.44, 0.55, 0.63, 0.69, 0.735];
  const seg = 14;
  nappe(s, seg, ys.length, (i, j) => buste((i / seg) * Math.PI * 2, ys[j]), (_p, i, j) => t((i / seg) * Math.PI * 2, ys[j]),
    { boucle: true, dedans: (p) => [0, p[1] - (p[1] > 0.62 ? 0.12 : 0), 0] });
  nappe(s, seg, 4, (i, j) => buste((i / seg) * Math.PI * 2, [-0.08, -0.02, 0.05, 0.13][j], 0.003), fois(rgb(PANTALON), 0.9), { boucle: true, dedans: (p) => [0, p[1], 0] });
  // Patte de boutonnage et poche à stylos.
  ruban(s, devant, [[0, 0.14], [0, 0.36], [0, 0.6]], () => 0.02, 0.005, fois(tissu, 0.86), { pas: 5 });
  for (const y of [0.21, 0.32, 0.43, 0.54]) pastille(s, devant, 0, y, 0.008, 0.008, 0.009, rgb('#6b5a70'), { seg: 5, bombe: 0.004, lustre: 0.7 });
  // Pointes du col.
  for (const c of [-1, 1]) {
    tube(s, [[0.055, 0.73, 0.012 * c], [0.085, 0.7, 0.045 * c], [0.108, 0.655, 0.075 * c]], (u) => [0.022 * (1 - u * u) + 0.002, 0.007], 3, 4, tissu, { plat: [-0.3, 0.3, c] });
  }
}

function foulard(s: Patron, look: IrisLook): void {
  const c = rgb(look.foulardColor);
  const id = look.foulard;
  const t = (p: V3): RGB => fois(c, 0.86 + (p[1] - 0.66) * 0.9 + 0.08 * Math.sin(p[2] * 120 + p[0] * 60));
  s.sur('torso');
  const haut = id === 'col';
  tube(s, Array.from({ length: 9 }, (_, i): V3 => {
    const a = (i / 9) * Math.PI * 2;
    return [-0.008 + Math.cos(a) * 0.08, 0.735 - 0.028 * Math.cos(a) + 0.008 * Math.sin(a * 3), Math.sin(a) * 0.092];
  }), () => [haut ? 0.052 : 0.03, haut ? 0.034 : 0.026], 10, 5, t, { ferme: true, plat: [0, 1, 0], lustre: 0.2 });
  const flotte = (pts: V3[], large: number, seg = 6) => {
    s.sur((p: V3): Poids => {
      const k = lisse(-0.06, -0.2, p[0]) + (id === 'long' ? 0 : 0);
      return [['torso', 1 - k], ['foulard', k]];
    });
    tube(s, pts, (u) => [large * (0.45 + 0.55 * Math.sin(Math.PI * (0.12 + u * 0.7))), 0.009], seg, 5, t, { plat: [0, 1, 0.6], lustre: 0.2 });
  };
  const noeud = (p: V3, r: number) => {
    s.sur('torso');
    colonne(s, [{ y: p[1] - r * 0.8, x: r * 0.7, z: r * 0.7, cx: p[0], cz: p[2] }, { y: p[1], x: r, z: r * 1.1, cx: p[0], cz: p[2] }, { y: p[1] + r * 0.7, x: r * 0.6, z: r * 0.6, cx: p[0], cz: p[2] }], 7, t, { lustre: 0.2 });
  };
  if (id === 'noue') {
    noeud([0.108, 0.665, -0.036], 0.032);
    tube(s, [[0.11, 0.665, -0.035], devant(-0.07, 0.59, 0.045), devant(-0.085, 0.52, 0.048)], (u) => [0.028 + 0.012 * u - 0.03 * u ** 6, 0.008], 4, 4, t, { plat: [0, 0, 1], lustre: 0.2 });
    tube(s, [[0.115, 0.662, -0.04], devant(-0.02, 0.6, 0.05), devant(-0.012, 0.555, 0.052)], (u) => [0.024 - 0.018 * u, 0.008], 4, 4, t, { plat: [0, 0, 1], lustre: 0.2 });
    flotte([[-0.07, 0.72, 0.05], [-0.17, 0.69, 0.1], [-0.27, 0.66, 0.11], [-0.37, 0.68, 0.14]], 0.055);
  } else if (id === 'long') {
    flotte([[-0.07, 0.72, 0.04], [-0.2, 0.68, 0.11], [-0.36, 0.62, 0.08], [-0.5, 0.65, 0.16], [-0.66, 0.6, 0.14]], 0.064, 9);
    flotte([[-0.07, 0.72, -0.04], [-0.19, 0.64, -0.1], [-0.3, 0.55, -0.08], [-0.42, 0.52, -0.13]], 0.05, 6);
  } else if (id === 'bandana') {
    nappe(s, 7, 4, (i, j) => {
      const u = (i / 6) * 2 - 1;
      const v = j / 3;
      return devant(u * 0.115 * (1 - v), 0.705 - 0.19 * v - 0.02 * (1 - u * u), 0.038 + 0.008 * Math.sin(u * 9) * v);
    }, t, { double: true, lustre: 0.2, dedans: (p) => [0, p[1], 0] });
    noeud([-0.095, 0.72, 0], 0.028);
  } else if (id === 'papillon') {
    for (const k of [-1, 1]) {
      s.sur('torso');
      tube(s, [[0.105, 0.665, 0], [0.135, 0.69, 0.07 * k], [0.14, 0.665, 0.115 * k]], (u) => [0.012 + 0.036 * u - 0.035 * u ** 8, 0.014], 4, 5, t, { plat: [0, 1, 0], lustre: 0.3 });
      tube(s, [[0.11, 0.66, 0], [0.135, 0.59, 0.035 * k], [0.135, 0.53, 0.055 * k]], (u) => [0.014 + 0.012 * u, 0.007], 3, 4, t, { plat: [0, 0, 1], lustre: 0.3 });
    }
    noeud([0.118, 0.665, 0], 0.024);
  } else if (haut) {
    flotte([[-0.07, 0.72, 0], [-0.17, 0.66, 0.02], [-0.22, 0.55, 0.03]], 0.05, 6);
  }
}

export function corps(s: Patron, look: IrisLook): void {
  chemise(s);
  hautManteau(s, look);
  ceinture(s);
  foulard(s, look);
  if (look.lunettes !== 'aucune' && look.lunettesAuCou) lunettes(s, look.lunettes, rgb(look.monture), true);
  pans(s, look);
  for (const cote of [1, -1] as const) {
    bras(s, look, cote);
    jambe(s, cote);
  }
}

// --- Bras et jambes ----------------------------------------------------------------

function bras(s: Patron, look: IrisLook, side: 1 | -1): void {
  const c = coupe(look);
  const base = rgb(look.manteauColor);
  const doublure = rgb(look.doublure);
  const z = (v: number) => v * side;
  const L = side > 0;
  const teinte = (p: V3): RGB => fois(base, 1.04 - 0.22 * lisse(0.02, -0.07, p[2] * side) * lisse(-0.03, -0.1, p[1]) - 0.12 * Math.max(0, Math.sin(p[1] * 95)) * cloche(p[1] + 0.22, 0.04));
  s.sur(L ? 'shL' : 'shR');
  colonne(s, [
    { y: 0.046, x: 0.03, z: 0.026 }, { y: 0.03, x: 0.062, z: 0.056, cz: z(0.002) }, { y: -0.008, x: 0.078, z: 0.072, cz: z(0.006) },
    { y: -0.06, x: 0.074, z: 0.07, cz: z(0.006) }, { y: -0.14, x: 0.059, z: 0.055 }, { y: -0.22, x: 0.058, z: 0.054 }, { y: -0.27, x: 0.057, z: 0.054 }, { y: -0.295, x: 0.036, z: 0.036 },
  ], 8, teinte, { lustre: c.lustre });
  s.sur(L ? 'elL' : 'elR');
  const revers = (y: number, r: number, h: number) =>
    colonne(s, [{ y: y + h * 0.6, x: r * 0.66, z: r * 0.62 }, { y: y + h * 0.42, x: r * 0.94, z: r * 0.9 }, { y: y - h * 0.5, x: r, z: r * 0.96 }, { y: y - h * 0.56, x: r * 0.55, z: r * 0.52 }],
      9, (p) => fois(doublure, p[1] > y + h * 0.2 ? 1 : 0.86), {});
  if (c.manches === 'longues') {
    colonne(s, [{ y: 0.038, x: 0.036, z: 0.035 }, { y: 0.004, x: 0.058, z: 0.055 }, { y: -0.07, x: 0.064, z: 0.061 }, { y: -0.13, x: 0.066, z: 0.062 }, { y: -0.16, x: 0.04, z: 0.038 }], 8, teinte, { lustre: c.lustre });
    revers(-0.148, 0.066 + 0.014 * c.revers, 0.048 * c.revers);
  } else {
    colonne(s, [{ y: 0.038, x: 0.036, z: 0.035 }, { y: 0.004, x: 0.058, z: 0.055 }, { y: -0.03, x: 0.056, z: 0.053 }], 10, teinte, { lustre: c.lustre });
    revers(-0.02, 0.072, 0.05);
  }
  // Chemise sous la manche, puis gant court à manchette.
  colonne(s, [{ y: -0.02, x: 0.044, z: 0.042 }, { y: -0.1, x: 0.046, z: 0.043 }, { y: -0.18, x: 0.036, z: 0.034 }, { y: -0.2, x: 0.032, z: 0.03 }], 7, fois(rgb(CHEMISE), 0.96));
  colonne(s, [{ y: -0.178, x: 0.047, z: 0.044 }, { y: -0.2, x: 0.041, z: 0.038 }, { y: -0.245, x: 0.033, z: 0.031 }, { y: -0.278, x: 0.028, z: 0.027 }], 8, rgb(GANT), { lustre: 0.55 });
  tube(s, Array.from({ length: 8 }, (_, i): V3 => [Math.cos((i / 8) * Math.PI * 2) * 0.046, -0.178, Math.sin((i / 8) * Math.PI * 2) * 0.043]), () => [0.008, 0.008], 8, 3, rgb('#bbe032'), { ferme: true, plat: [0, 1, 0], lustre: 0.5 });
  s.sur(L ? 'handL' : 'handR');
  s.echelle = 1.2;
  main(s, side);
  s.echelle = 1;
}

/**
 * Main gantée, fermée autour de ce qu'elle serre : la prise suit l'axe Y et le
 * poignet arrive par -X. `cote` : -1 main droite, +1 main gauche.
 */
function main(s: Patron, cote: 1 | -1): void {
  const gant = rgb(GANT);
  const p = (x: number, y: number, z: number): V3 => [x, y, z * cote];
  const o = { lustre: 0.55, plat: [0, 1, 0] as V3 };
  tube(s, [p(-0.072, 0, 0), p(-0.042, 0, 0.018), p(-0.012, 0, 0.042), p(0.008, 0, 0.047)], (t) => [0.034 + 0.02 * Math.sin(Math.PI * Math.min(1, t * 0.75)), 0.028 - 0.01 * t], 3, 6, gant, o);
  // Trois doigts détachés, clairs et sombres en alternance : lisibles même petits.
  for (const [y, gros, k] of [[0.033, 0.0185, 1.5], [-0.004, 0.018, 1.05], [-0.04, 0.0165, 1.4]]) {
    tube(s, [p(0.006, y, 0.05), p(0.05, y, 0.022), p(0.052, y, -0.024), p(0.008, y - 0.005, -0.052)],
      (t) => [gros * (1 - 0.2 * t), gros * (1 - 0.2 * t)], 3, 4, fois(gant, k), o);
  }
  tube(s, [p(-0.052, 0.022, -0.012), p(-0.024, 0.05, -0.042), p(0.02, 0.048, -0.042)], (t) => [0.024 - 0.008 * t, 0.022 - 0.008 * t], 2, 5, fois(gant, 1.25), o);
}

function jambe(s: Patron, side: 1 | -1): void {
  const pants = rgb(PANTALON);
  const L = side > 0;
  s.sur(L ? 'legL' : 'legR');
  colonne(s, [
    { y: 0.05, x: 0.04, z: 0.04 }, { y: 0.015, x: 0.076, z: 0.072 }, { y: -0.05, x: 0.098, z: 0.09, cx: 0.002 },
    { y: -0.16, x: 0.09, z: 0.082, cx: 0.006 }, { y: -0.29, x: 0.072, z: 0.067, cx: 0.002 }, { y: -0.4, x: 0.063, z: 0.061 },
    { y: -0.43, x: 0.062, z: 0.061 }, { y: -0.46, x: 0.059, z: 0.058 }, { y: -0.475, x: 0.028, z: 0.028 },
  ], 8, (p) => fois(pants, (0.95 - 0.14 * lisse(0.015, -0.06, p[2] * side) + 0.12 * cloche(p[1] + 0.2, 0.1) * lisse(0, 0.06, p[0])) * (1 - 0.1 * Math.max(0, Math.sin(p[1] * 140 + p[2] * 30)) * cloche(p[1] + 0.39, 0.035))));
  s.sur(L ? 'kneeL' : 'kneeR');
  colonne(s, [
    { y: 0.045, x: 0.03, z: 0.03 }, { y: 0.02, x: 0.057, z: 0.056 }, { y: -0.05, x: 0.064, z: 0.062, cx: -0.004 },
    { y: -0.13, x: 0.07, z: 0.065, cx: -0.01 }, { y: -0.24, x: 0.056, z: 0.054, cx: -0.006 }, { y: -0.3, x: 0.06, z: 0.06, cx: -0.004 }, { y: -0.318, x: 0.038, z: 0.038 },
  ], 8, (p) => fois(pants, 0.93 - 0.13 * lisse(0.015, -0.05, p[2] * side) - 0.14 * Math.max(0, Math.sin(p[1] * 125 - p[2] * 40)) * cloche(p[1] + 0.27, 0.035)));
  // Bottine lacée : tige, revers, lacets citron, puis le pied.
  const cuir = rgb(CUIR);
  colonne(s, [
    { y: -0.29, x: 0.064, z: 0.062, cx: -0.004 }, { y: -0.31, x: 0.069, z: 0.066, cx: -0.004 }, { y: -0.33, x: 0.062, z: 0.06, cx: -0.004 },
    { y: -0.39, x: 0.058, z: 0.056, cx: -0.004 }, { y: -0.47, x: 0.068, z: 0.064, cx: -0.008 },
  ], 8, (p) => fois(cuir, p[1] > -0.325 ? 1.35 : 0.92 + (p[1] + 0.44) * 1.4), { lustre: 0.5 });
  for (const y of [-0.355, -0.39, -0.425]) tube(s, [[0.05, y - 0.008, -0.03], [0.064, y + 0.004, 0], [0.05, y + 0.016, 0.03]], () => [0.006, 0.005], 3, 3, rgb('#bbe032'), { plat: [0, 1, 0], lustre: 0.3 });
  pied(s, cuir);
}

/** Bout de la bottine : empeigne galbée sur une semelle débordante. [x, demi-largeur, dessus]. */
const PIED = [[-0.085, 0.045, -0.435], [-0.045, 0.072, -0.415], [0.05, 0.072, -0.425], [0.125, 0.079, -0.448], [0.17, 0.052, -0.468]];
const SOL = -0.5;

function pied(s: Patron, cuir: RGB): void {
  const semelle = rgb('#3a3036');
  const seg = 8;
  const bout = [[-0.098, 0.01, -0.47], ...PIED, [0.19, 0.01, -0.482]];
  nappe(s, seg, bout.length, (i, j) => {
    const [x, w, haut] = bout[j];
    const a = (i / seg) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const base = SOL + 0.022;
    return [x, sn > 0 ? base + (haut - base) * puissance(sn, 2.4) : base, puissance(c, 2.6) * w];
  }, (p) => fois(cuir, 0.9 + (p[1] - base0) * 3.4), { boucle: true, lustre: 0.55, dedans: (p) => [p[0], -0.47, 0] });
  nappe(s, seg, 3, (i, j) => {
    const a = (i / seg) * Math.PI * 2;
    const [y, k] = [[SOL + 0.026, 1.02], [SOL + 0.012, 1.12], [SOL, 0.98]][j];
    return [0.045 + puissance(Math.cos(a), 2.8) * 0.146 * k, y, puissance(Math.sin(a), 2.8) * 0.078 * k];
  }, (p) => (p[1] > SOL + 0.02 ? melange(cuir, [1, 0.9, 0.7], 0.35) : semelle), { boucle: true, lustre: 0.2, dedans: (p) => [0.045, p[1], 0] });
}

const base0 = SOL + 0.022;


