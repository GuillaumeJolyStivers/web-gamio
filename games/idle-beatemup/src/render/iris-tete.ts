// Tête d'Iris : son propre crâne (joues rondes, petit menton pointu), de grands yeux
// pétillants, un sourire en coin, des taches de sauce et de rousseur, sa coiffure et
// ses lunettes de protection. Repère : base du cou à l'origine, visage vers +X,
// côté droit -Z. Bouches et paupières sont sur des os à part (expressions).

import { bandanaPont } from './iris-cambuse';
import type { V3 } from './lowpoly';
import { type RGB, type Surface, cloche, colonne, fois, lisse, melange, nappe, pastille, puissance, rgb, ruban, table, tube } from './hero-forme';
import type { Patron } from './iris-squelette';
import type { IrisLook } from './iris-wardrobe';

export const PEAU = '#e8ae86';
const RAD = Math.PI / 180;
export const SOMMET = 0.498;
const MENTON = 0.108;

/** [y, avant, arrière, demi-largeur, exposant]. */
const PROFIL = [
  [MENTON, 0.122, 0.0, 0.034, 2.2],
  [0.13, 0.155, 0.045, 0.072, 2.4],
  [0.165, 0.152, 0.085, 0.114, 2.5],
  [0.205, 0.148, 0.118, 0.143, 2.4],
  [0.25, 0.155, 0.142, 0.16, 2.4],
  [0.29, 0.152, 0.16, 0.162, 2.4],
  [0.33, 0.15, 0.172, 0.162, 2.4],
  [0.37, 0.164, 0.178, 0.164, 2.3],
  [0.41, 0.16, 0.176, 0.16, 2.3],
  [0.45, 0.136, 0.158, 0.142, 2.2],
  [0.48, 0.096, 0.116, 0.102, 2.1],
  [SOMMET, 0.02, 0.035, 0.026, 2],
];

function relief(z: number, y: number): number {
  const az = Math.abs(z);
  return (
    -0.011 * cloche(az - 0.066, 0.036) * cloche(y - 0.305, 0.028) +
    0.006 * cloche(y - 0.358, 0.022) * cloche(z, 0.1) +
    0.009 * cloche(az - 0.095, 0.034) * cloche(y - 0.245, 0.032) +
    0.004 * cloche(z, 0.045) * cloche(y - 0.196, 0.03) +
    0.007 * cloche(z, 0.028) * cloche(y - 0.135, 0.018)
  );
}

export function crane(a: number, y: number, ecart = 0): V3 {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, xb, w, n] = table(PROFIL, h);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const z = puissance(s, n) * w;
  let x = puissance(c, n) * (c >= 0 ? xf : xb);
  if (c > 0) x += relief(z, h) * lisse(0, 0.55, c);
  return ecart ? pousse([x, y, z], ecart) : [x, y, z];
}

function pousse(p: V3, ecart: number): V3 {
  const ny = (p[1] - 0.3) * (p[1] > 0.3 ? 1.35 : 0.8);
  const l = Math.hypot(p[0], ny, p[2]) || 1;
  return [p[0] + (p[0] / l) * ecart, p[1] + (ny / l) * ecart, p[2] + (p[2] / l) * ecart];
}

export const face: Surface = (z, y, ecart) => {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, , w, n] = table(PROFIL, h);
  const u = Math.min(0.995, Math.abs(z) / w);
  const sin = u ** (n / 2);
  const cos = Math.sqrt(1 - sin * sin);
  return pousse([cos ** (2 / n) * xf + relief(z, h) * lisse(0, 0.55, cos), y, Math.sign(z) * u * w], ecart);
};

const limite = (t: number[][], a: number): number => {
  const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / RAD;
  let i = 0;
  while (i < t.length - 2 && d > t[i + 1][0]) i++;
  const u = Math.min(1, Math.max(0, (d - t[i][0]) / (t[i + 1][0] - t[i][0])));
  return t[i][1] + (t[i + 1][1] - t[i][1]) * u;
};

/** Coque sur le crâne entre `bas(a)` et `haut(a)`, bord rentré dans la peau. */
function coque(
  s: Patron, bas: (a: number) => number, haut: (a: number) => number, ecart: (a: number, v: number) => number,
  teinte: (a: number, y: number) => RGB, o: { seg?: number; rangs?: number; lustre?: number; arc?: [number, number] } = {},
): void {
  const seg = o.seg ?? 22;
  const rangs = o.rangs ?? 6;
  const arc = o.arc;
  const nu = arc ? seg + 1 : seg;
  const infos: [number, number][] = [];
  nappe(
    s, nu, rangs + 2,
    (i, j) => {
      const a = arc ? arc[0] + ((arc[1] - arc[0]) * i) / seg : (i / seg) * Math.PI * 2;
      const y0 = bas(a);
      const y1 = Math.max(y0, haut(a));
      const v = Math.max(0, j - 1) / rangs;
      const y = y0 + (y1 - y0) * (y1 >= SOMMET ? Math.sin((v * Math.PI) / 2) : v);
      infos[j * nu + i] = [a, y];
      const e = j === 0 || y1 - y0 < 0.004 ? 0.0005 : ecart(a, v);
      return y >= SOMMET - 1e-4 ? [0, SOMMET + e, 0] : crane(a, y, e);
    },
    (_p, i, j) => teinte(...infos[j * nu + i]),
    { boucle: !arc, lustre: o.lustre, dedans: (p) => [0, p[1] > 0.4 ? 0.29 : p[1], 0] },
  );
}

/** Point de tête en degrés (0 devant, +90 côté gauche). */
const pt = (deg: number, y: number, e = 0.012): V3 => crane(deg * RAD, y, e);

/** Mèche effilée de la racine à la pointe. */
function meche(s: Patron, pts: V3[], large: number, c: RGB, o: { epais?: number; seg?: number; tour?: number; plat?: V3 } = {}): void {
  const epais = o.epais ?? large * 0.55;
  const y0 = pts[0][1];
  tube(s, pts, (t) => {
    const k = (1 - t) ** 0.6 * (0.5 + 0.5 * Math.min(1, t * 4));
    return [large * k + 0.001, epais * k + 0.001];
  }, o.seg ?? 3, o.tour ?? 4, (p) => fois(c, 1 + (p[1] - y0) * 0.9 + 0.05), { plat: o.plat ?? [-pts[0][2], 0, pts[0][0] + 1e-3], lustre: 0.38 });
}

// --- Yeux, sourcils, nez, bouches --------------------------------------------------

const YZ = 0.067;
const YY = 0.301;
const YL = 0.045;

function yeux(s: Patron, cils: RGB, iris: RGB): void {
  const peau = rgb(PEAU);
  for (const cote of [-1, 1]) {
    const zc = YZ * cote;
    const dedans = (u: number) => zc + u * YL * cote; // u = +1 : coin externe
    const pente = (u: number) => 0.0045 * u;
    const haut = (u: number) => YY + 0.028 * Math.max(0, 1 - u * u) ** 0.55 + pente(u);
    const bas = (u: number) => YY - 0.022 * Math.max(0, 1 - u * u) ** 0.8 + pente(u);
    const bande = (y0: (u: number) => number, y1: (u: number) => number, e: number, c: RGB, lustre = 0, col = 7, large = 1, rangs = 3) =>
      nappe(s, col, rangs, (i, j) => {
        const u = ((i / (col - 1)) * 2 - 1) * large;
        return face(dedans(u), y0(u) + ((y1(u) - y0(u)) * j) / (rangs - 1), e);
      }, c, { lustre, dedans: (p) => [0, p[1], 0] });
    s.sur('head');
    bande(bas, haut, 0.005, rgb('#fbf6ef'), 0.55, 7, 1, 4);
    const zi = zc - 0.003 * cote;
    pastille(s, face, zi, YY + 0.002, 0.0225, 0.0245, 0.0082, fois(iris, 0.45), { seg: 9, lustre: 0.6 });
    pastille(s, face, zi, YY + 0.0005, 0.019, 0.021, 0.0095, iris, { seg: 9, bombe: 0.0012, lustre: 0.75 });
    pastille(s, face, zi, YY - 0.009, 0.012, 0.008, 0.0112, melange(iris, [1, 1, 0.7], 0.5), { seg: 8, lustre: 0.8 });
    pastille(s, face, zi, YY + 0.003, 0.0095, 0.0112, 0.012, rgb('#1a1020'), { seg: 9, lustre: 0.92 });
    pastille(s, face, zi - 0.0085, YY + 0.0125, 0.0068, 0.007, 0.0142, [1, 1, 1], { seg: 7, lustre: 1 });
    pastille(s, face, zi + 0.008, YY - 0.0085, 0.0032, 0.0034, 0.0142, [1, 1, 1], { seg: 5, lustre: 1 });
    // Paupière fine, trait de cils épais relevé en pointe, pli, bas de l'œil.
    bande((u) => haut(u) - 0.001, (u) => haut(u) + 0.01, 0.0095, fois(peau, 0.9), 0.1, 7, 1.04);
    bande((u) => haut(u) - 0.0055, (u) => haut(u) + 0.0035 + 0.0035 * Math.max(0, u), 0.0148, cils, 0.2, 8, 1.1);
    s.sur('head');
    tube(s, [face(dedans(0.85), haut(0.85), 0.014), face(dedans(1.22), haut(1) + 0.007, 0.012), face(dedans(1.42), haut(1) + 0.019, 0.01)],
      (t) => [0.0055 * (1 - t) + 0.001, 0.003], 2, 3, cils, { plat: [0, 1, 0] });
    bande((u) => bas(u) - 0.003, (u) => bas(u) + 0.001, 0.0095, fois(peau, 0.66), 0, 6, 0.92, 2);
    // Paupières closes (os à part, invisible les yeux ouverts).
    s.sur('paupieres');
    bande((u) => bas(u) - 0.004, (u) => haut(u) + 0.008, 0.0165, fois(peau, 0.95), 0.1, 7, 1.08);
    bande((u) => YY - 0.01 * (1 - u * u) - 0.004, (u) => YY - 0.01 * (1 - u * u) + 0.0035, 0.019, cils, 0.2, 8, 1.08, 2);
  }
}

function sourcils(s: Patron, c: RGB): void {
  s.sur('sourcils');
  const formes: [number, [number, number][]][] = [
    [-1, [[0.022, 0.364], [0.052, 0.384], [0.088, 0.388], [0.114, 0.372]]],
    [1, [[0.022, 0.36], [0.052, 0.373], [0.086, 0.374], [0.114, 0.361]]],
  ];
  for (const [cote, pts] of formes) {
    ruban(s, face, pts.map(([z, y]) => [z * cote, y]), (t) => 0.0155 * (1 - t * 0.6) * Math.min(1, 0.55 + t * 3), 0.016, c, { pas: 6, travers: 2 });
  }
}

function nezEtOreilles(s: Patron): void {
  const peau = rgb(PEAU);
  s.sur('head');
  const teinte = (p: V3): RGB => melange(fois(peau, p[1] < 0.243 ? 0.86 : 0.98), rgb('#dd7a62'), cloche(p[1] - 0.25, 0.018) * 0.3);
  tube(s, [[0.15, 0.3, 0], [0.163, 0.276, 0], [0.183, 0.254, 0], [0.173, 0.24, 0], [0.15, 0.24, 0]],
    (t) => {
      const [z, x] = table([[0, 0.006, 0.004], [0.35, 0.012, 0.01], [0.65, 0.022, 0.017], [1, 0.011, 0.008]], t);
      return [z, x];
    }, 5, 7, teinte, { lustre: 0.2 });
  for (const cote of [-1, 1]) {
    const p = (x: number, y: number, z: number): V3 => [x, y, z * cote];
    tube(s, [p(0.004, 0.298, 0.16), p(-0.01, 0.318, 0.176), p(-0.032, 0.304, 0.182), p(-0.028, 0.27, 0.174), p(-0.006, 0.252, 0.16)],
      () => [0.01, 0.01], 4, 4, melange(peau, rgb('#dd7a62'), 0.25), { lustre: 0.2 });
    // Puce d'oreille : une goutte de citron vert.
    tube(s, [p(-0.004, 0.254, 0.17), p(-0.004, 0.232, 0.176)], (t) => [0.004 + 0.008 * t, 0.004 + 0.008 * t], 2, 5, rgb('#b8dc30'), { lustre: 0.9 });
  }
}

function bouches(s: Patron): void {
  const levre = rgb('#a33b42');
  const trait = (chemin: [number, number][], large: (t: number) => number, e: number, c: RGB, lustre = 0, travers = 2, pas = 8) =>
    ruban(s, face, chemin, large, e, c, { pas, travers, lustre });
  // Sourire en coin, dents visibles : le coin droit (côté caméra) monte plus haut.
  s.sur('bouche');
  const coins: [number, number][] = [[-0.062, 0.216], [-0.03, 0.195], [0, 0.19], [0.028, 0.193], [0.05, 0.205]];
  const creux: [number, number][] = [[-0.055, 0.205], [-0.028, 0.176], [0, 0.17], [0.026, 0.178], [0.046, 0.2]];
  const rang = [coins, creux];
  nappe(s, 5, 4, (i, j) => {
    const v = j / 3;
    return face(rang[0][i][0] + (rang[1][i][0] - rang[0][i][0]) * v, rang[0][i][1] + (rang[1][i][1] - rang[0][i][1]) * v, 0.0042);
  }, rgb('#59161f'), { dedans: (p) => [0, p[1], 0] });
  trait([[-0.054, 0.209], [-0.028, 0.19], [0, 0.1845], [0.027, 0.188], [0.043, 0.198]], (t) => 0.003 + 0.0085 * Math.sin(Math.PI * t), 0.0064, rgb('#fff8ee'), 0.5);
  trait(coins, (t) => 0.0025 + 0.0035 * Math.sin(Math.PI * t), 0.0075, levre, 0.25);
  trait(creux, (t) => 0.002 + 0.008 * Math.sin(Math.PI * t), 0.0062, rgb('#c4605c'), 0.35);
  trait([[-0.072, 0.227], [-0.064, 0.216], [-0.066, 0.203]], (t) => 0.005 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.0042, rgb('#a5503c'), 0, 2, 4);
  // « Ooh ! » : bouche ronde.
  s.sur('boucheO');
  pastille(s, face, 0, 0.188, 0.028, 0.032, 0.005, levre, { seg: 9, lustre: 0.3 });
  pastille(s, face, 0, 0.188, 0.0205, 0.0245, 0.0068, rgb('#4a0f18'), { seg: 9 });
  pastille(s, face, 0, 0.175, 0.014, 0.009, 0.008, rgb('#d8606a'), { seg: 8, lustre: 0.4 });
  // Touchée : dents serrées.
  s.sur('boucheAie');
  // Une bouche ouverte et de travers, un coin qui tombe : « aïe-aïe-aïe ».
  const hautA: [number, number][] = [[-0.052, 0.181], [-0.028, 0.202], [-0.002, 0.196], [0.022, 0.205], [0.047, 0.197]];
  const basA: [number, number][] = [[-0.052, 0.181], [-0.028, 0.167], [-0.002, 0.174], [0.022, 0.176], [0.047, 0.197]];
  nappe(s, 5, 3, (i, j) => {
    const v = j / 2;
    return face(hautA[i][0] + (basA[i][0] - hautA[i][0]) * v, hautA[i][1] + (basA[i][1] - hautA[i][1]) * v, 0.0044);
  }, rgb('#59161f'), { dedans: (p) => [0, p[1], 0] });
  trait([[-0.04, 0.188], [-0.026, 0.195], [-0.002, 0.19], [0.022, 0.199], [0.036, 0.196]], (t) => 0.004 + 0.008 * Math.sin(Math.PI * t), 0.0066, rgb('#fff8ee'), 0.5);
  trait([[-0.024, 0.174], [0, 0.18], [0.02, 0.18]], (t) => 0.003 + 0.009 * Math.sin(Math.PI * t), 0.0062, rgb('#d8606a'), 0.3, 2, 4);
  trait(hautA, () => 0.0048, 0.0076, levre, 0.25);
  trait(basA, (t) => 0.003 + 0.006 * Math.sin(Math.PI * t), 0.0068, rgb('#c4605c'), 0.3);
}

function taches(s: Patron): void {
  s.sur('head');
  const rousseur = fois(rgb(PEAU), 0.74);
  for (const [z, y, r] of [[-0.094, 0.262, 0.0045], [-0.11, 0.25, 0.0036], [-0.08, 0.25, 0.0034], [-0.098, 0.238, 0.003], [0.092, 0.26, 0.0042], [0.108, 0.248, 0.0036], [0.078, 0.249, 0.0032]]) {
    pastille(s, face, z, y, r, r, 0.0022, rousseur, { seg: 4 });
  }
  // Une giclée de sauce piquante sur la joue gauche, et une goutte au menton.
  const sauce = rgb('#d8341c');
  pastille(s, face, 0.11, 0.214, 0.015, 0.009, 0.003, sauce, { seg: 9, bombe: 0.004, lustre: 0.7, angle: 0.5 });
  pastille(s, face, 0.088, 0.208, 0.006, 0.006, 0.003, sauce, { seg: 6, bombe: 0.003, lustre: 0.7 });
  pastille(s, face, 0.13, 0.236, 0.005, 0.005, 0.003, sauce, { seg: 6, bombe: 0.003, lustre: 0.7 });
}

// --- Cheveux -----------------------------------------------------------------------

/** Naissance des cheveux. */
const LIGNE = [[0, 0.425], [30, 0.425], [52, 0.39], [68, 0.33], [78, 0.28], [90, 0.318], [104, 0.3], [125, 0.215], [180, 0.182]];

/** Poids de la queue de cheval : de la tête aux deux os souples. */
export const QUEUE1: V3 = [-0.14, 0.5, 0];
export const QUEUE2: V3 = [-0.33, 0.44, 0];
const souple = (p: V3) => {
  const t1 = lisse(-0.13, -0.24, p[0]);
  const t2 = lisse(-0.26, -0.34, p[0]) * lisse(0.56, 0.4, p[1]);
  return [['head', 1 - t1], ['meche1', t1 * (1 - t2)], ['meche2', t1 * t2]] as ['head' | 'meche1' | 'meche2', number][];
};

export function cheveux(s: Patron, id: string, poil: RGB, meche2: RGB): void {
  const teinte = (a: number, y: number): RGB => fois(poil, 0.93 + 0.16 * Math.sin(a * 13 + y * 22) * Math.sin(a * 5) + (y - 0.34) * 0.75);
  const volume = id === 'carre' ? 0.03 : id === 'pixie' ? 0.022 : 0.016;
  s.sur('head');
  coque(s, (a) => limite(LIGNE, a), () => SOMMET, (a, v) => 0.006 + volume * Math.min(1, v * 2.6) + 0.005 * Math.sin(a * 7 + v * 6) * v, teinte, { seg: 14, rangs: 4, lustre: 0.38 });
  // La grande frange balayée vers la droite, avec sa mèche citron.
  const frange: [V3[], number, RGB][] = [
    [[pt(46, 0.485, 0.03), pt(18, 0.488, 0.062), pt(-14, 0.445, 0.05), pt(-44, 0.37, 0.028)], 0.05, poil],
    [[pt(40, 0.475, 0.03), pt(8, 0.462, 0.062), pt(-20, 0.415, 0.046), pt(-32, 0.355, 0.03)], 0.036, meche2],
    [[pt(52, 0.47, 0.03), pt(28, 0.47, 0.05), pt(6, 0.44, 0.04), pt(-10, 0.39, 0.022)], 0.038, fois(poil, 0.9)],
    [[pt(54, 0.48, 0.03), pt(48, 0.45, 0.045), pt(48, 0.4, 0.03), pt(56, 0.35, 0.022)], 0.04, fois(poil, 1.08)],
  ];
  for (const [pts, l, c] of frange) meche(s, pts, l, c, { epais: l * 0.42, seg: 5, tour: 4, plat: [0, 1, 0] });
  // Deux mèches libres devant les oreilles.
  const long = id === 'carre' ? 0.05 : 0;
  for (const c of [-1, 1]) {
    meche(s, [pt(58 * c, 0.42, 0.024), pt(70 * c, 0.33, 0.034), pt(68 * c, 0.23, 0.03), pt(56 * c, 0.155 - long, 0.035)], 0.026 + long * 0.3, poil, { seg: 5 });
    meche(s, [pt(72 * c, 0.41, 0.018), pt(84 * c, 0.34, 0.03), pt(88 * c, 0.27, 0.035)], 0.02, fois(poil, 0.86));
  }
  if (id === 'pixie') {
    for (const [d, y] of [[100, 0.4], [135, 0.44], [180, 0.46], [225, 0.44], [260, 0.4], [120, 0.3], [180, 0.32], [240, 0.3]]) {
      meche(s, [pt(d, y, 0.02), pt(d * 1.03 - 5, y + 0.02, 0.07), pt(d * 1.05 - 9, y - 0.05, 0.1)], 0.05, poil, { seg: 4, tour: 4 });
    }
    meche(s, [pt(0, 0.492, 0.02), [-0.02, 0.6, 0.02], [-0.13, 0.62, -0.01]], 0.05, poil, { seg: 6 });
    return;
  }
  if (id === 'carre') {
    for (const d of [96, 126, 156, 186, 216, 246, 274]) {
      meche(s, [pt(d, 0.42, 0.024), pt(d, 0.29, 0.062), pt(d, 0.19, 0.072), pt(d - (d > 180 ? -10 : 10), 0.14, 0.035)], 0.066, fois(poil, d % 60 ? 1 : 0.93), { seg: 4, tour: 4, epais: 0.022 });
    }
    meche(s, [pt(0, 0.492, 0.02), [-0.03, 0.61, -0.02], [-0.11, 0.57, -0.07]], 0.038, poil, { seg: 6 });
    return;
  }
  if (id === 'chignons') {
    s.sur('head');
    for (const c of [-1, 1]) {
      const centre: V3 = [-0.07, 0.525, 0.13 * c];
      colonne(s, [[-0.085, 0.045], [-0.06, 0.085], [0, 0.104], [0.055, 0.082], [0.088, 0.035]].map(([dy, r]) => ({ y: centre[1] + dy, x: r, z: r, cx: centre[0], cz: centre[2] })), 10,
        (p) => fois(poil, 0.95 + (p[1] - centre[1]) * 1.6 + 0.12 * Math.sin(Math.atan2(p[2] - centre[2], p[0] - centre[0]) * 3 + p[1] * 60)), { lustre: 0.38 });
      meche(s, [[-0.1, 0.56, 0.17 * c], [-0.19, 0.55, 0.25 * c], [-0.22, 0.44, 0.29 * c]], 0.034, c > 0 ? poil : meche2);
    }
    return;
  }
  if (id === 'houppe') {
    // Une houppe montée comme à la poche à douille, et une petite couette derrière.
    const spirale = Array.from({ length: 16 }, (_, i): V3 => {
      const t = i / 15;
      const r = 0.085 * (1 - t);
      return [-0.02 + Math.cos(t * 13) * r + 0.05 * t, 0.51 + t * 0.19, Math.sin(t * 13) * r];
    });
    tube(s, spirale, (t) => [0.075 * (1 - t) + 0.006, 0.062 * (1 - t) + 0.005], 24, 6, (p) => fois(poil, 0.85 + (p[1] - 0.5) * 1.6), { plat: [1, 0, 0], lustre: 0.4 });
    meche(s, [pt(180, 0.4, 0.02), [-0.26, 0.4, 0], [-0.29, 0.29, 0.02], [-0.24, 0.2, 0.01]], 0.07, poil, { seg: 8, tour: 6 });
    return;
  }
  // « Tornade » (d'origine) et « tresse » : un panache haut qui retombe en volute.
  s.sur('head');
  tube(s, [[-0.125, 0.468, 0], [-0.17, 0.506, 0]], () => [0.062, 0.062], 2, 9, rgb('#b8dc30'), { plat: [0, 0, 1], lustre: 0.5 });
  s.sur(souple);
  if (id === 'tresse') {
    const fil: V3[] = [[-0.15, 0.49, 0], [-0.245, 0.53, 0], [-0.32, 0.45, 0], [-0.32, 0.3, 0], [-0.29, 0.14, 0], [-0.3, 0.0, 0]];
    for (const [ph, c] of [[0, poil], [2.1, fois(poil, 0.85)], [4.2, fois(poil, 1.14)]] as [number, RGB][]) {
      const brin = Array.from({ length: 16 }, (_, i): V3 => {
        const t = i / 15;
        const k = Math.min(4, Math.floor(t * 5));
        const u = t * 5 - k;
        const r = 0.032 * (1 - t * 0.5);
        return [0, 1, 2].map((d) => fil[k][d] + (fil[k + 1][d] - fil[k][d]) * u + (d === 2 ? Math.sin(t * 17 + ph) * r : d === 0 ? Math.cos(t * 17 + ph) * r : 0)) as V3;
      });
      tube(s, brin, (t) => [0.04 * (1 - t * 0.45), 0.036 * (1 - t * 0.45)], 15, 4, (p) => fois(c, 0.9 + (p[1] - 0.25) * 0.5), { lustre: 0.4 });
    }
    meche(s, [[-0.3, 0.01, 0], [-0.31, -0.06, 0.02], [-0.27, -0.12, 0.03]], 0.045, poil);
    return;
  }
  const panache: V3[] = [[-0.14, 0.485, 0], [-0.21, 0.59, 0], [-0.33, 0.6, 0.012], [-0.43, 0.5, 0.025], [-0.43, 0.36, 0.035], [-0.35, 0.27, 0.03], [-0.29, 0.29, 0.02], [-0.3, 0.355, 0.012]];
  const rayon = (t: number): [number, number] => {
    const [l, e] = table([[0, 0.055, 0.052], [0.18, 0.112, 0.094], [0.45, 0.12, 0.092], [0.7, 0.08, 0.06], [0.88, 0.043, 0.034], [1, 0.004, 0.004]], t);
    return [l, e];
  };
  tube(s, panache, rayon, 12, 8, (p) => fois(poil, 0.9 + (p[1] - 0.42) * 0.7 + 0.2 * Math.sin(p[2] * 85 + p[0] * 30) * Math.sin(p[1] * 9 + 1)), { plat: [0, 0, 1], lustre: 0.4 });
  // Mèches qui s'échappent du panache : elles cassent le contour.
  meche(s, [[-0.22, 0.6, 0.05], [-0.34, 0.66, 0.08], [-0.45, 0.6, 0.11], [-0.49, 0.5, 0.1]], 0.046, poil, { seg: 5 });
  meche(s, [[-0.25, 0.6, -0.04], [-0.37, 0.64, -0.08], [-0.47, 0.53, -0.1], [-0.51, 0.4, -0.08]], 0.04, fois(poil, 1.12), { seg: 5 });
  meche(s, [[-0.3, 0.57, -0.07], [-0.44, 0.48, -0.075], [-0.46, 0.35, -0.04], [-0.43, 0.25, -0.01]], 0.028, meche2, { seg: 5 });
  // La mèche teinte court au revers du panache.
  meche(s, [[-0.2, 0.64, 0.01], [-0.36, 0.64, -0.035], [-0.47, 0.5, -0.03], [-0.455, 0.34, 0]], 0.03, meche2, { seg: 6, plat: [0, 0, 1] });
  meche(s, [[-0.3, 0.45, 0.08], [-0.39, 0.36, 0.11], [-0.38, 0.23, 0.1]], 0.034, fois(poil, 0.85), { seg: 4 });
}

// --- Lunettes de protection ------------------------------------------------------

/** Verres ronds cerclés, sur le front (`front`) ou autour du cou (`cou`, torse). */
export function lunettes(s: Patron, id: string, couleur: RGB, cou: boolean): void {
  // « Bandana de pont » : il prend la place des lunettes (iris-cambuse.ts).
  if (id === 'pont') return bandanaPont(s);
  const verre = rgb(id === 'soudeur' ? '#2d4a3a' : '#9fe3ee');
  const sangle = rgb('#2c2430');
  const rond = id === 'ronde' || id === 'soudeur' || id === 'visiere' || !id;
  const lentille = (centre: V3, u: V3, v: V3, n: V3, r: number) => {
    const p = (a: number, k: number, d: number): V3 => {
      const c = rond ? Math.cos(a) : puissance(Math.cos(a), 4) * 1.15;
      const w = rond ? Math.sin(a) : puissance(Math.sin(a), 4) * 0.82;
      return [0, 1, 2].map((i) => centre[i] + (u[i] * c + v[i] * w) * r * k + n[i] * d) as V3;
    };
    const dedans = (): V3 => [centre[0] - n[0], centre[1] - n[1], centre[2] - n[2]];
    const n10 = cou ? 6 : 10;
    nappe(s, n10, 3, (i, j) => p((i / n10) * Math.PI * 2, [1, 0.6, 0.02][j], [0.008, 0.018, 0.022][j]), (q) => {
      const h = (q[1] - centre[1]) / r + ((q[2] - centre[2]) / r) * 0.6;
      return melange(fois(verre, 0.62 + 0.3 * h), [1, 1, 1], lisse(0.35, 0.75, h) * 0.75);
    }, { boucle: true, lustre: 0.95, dedans });
    tube(s, Array.from({ length: n10 }, (_, i) => p((i / n10) * Math.PI * 2, 1.04, 0.01)), () => [0.011, 0.012], n10, 3, couleur, { ferme: true, plat: n, lustre: 0.82 });
  };
  if (cou) {
    s.sur('torso');
    for (const c of [-1, 1]) lentille([0.135, 0.585, 0.055 * c], [0, 0, 1], [-0.35, 0.93, 0], [0.93, 0.35, 0], 0.042);
    tube(s, [[0.15, 0.59, -0.016], [0.165, 0.595, 0], [0.15, 0.59, 0.016]], () => [0.008, 0.008], 3, 4, couleur, { lustre: 0.8 });
    for (const c of [-1, 1]) tube(s, [[0.13, 0.6, 0.095 * c], [0.05, 0.69, 0.11 * c], [-0.03, 0.74, 0.075 * c]], () => [0.012, 0.005], 2, 3, sangle, { plat: [0, 1, 0] });
    return;
  }
  s.sur('head');
  for (const c of [-1, 1]) {
    const a = 25 * c * RAD;
    const centre = crane(a, 0.452, id === 'visiere' ? 0.075 : 0.062);
    const n: V3 = [Math.cos(a) * 0.82, 0.56, Math.sin(a) * 0.82];
    const u: V3 = [-Math.sin(a), 0, Math.cos(a)];
    const v: V3 = [-Math.cos(a) * 0.56, 0.82, -Math.sin(a) * 0.56];
    lentille(centre, u, v, n, 0.05);
  }
  s.sur('head');
  tube(s, [-0.2, 0, 0.2].map((z): V3 => crane(z * 0.6, 0.458, 0.072)), () => [0.009, 0.008], 3, 4, couleur, { lustre: 0.8 });
  tube(s, [48, 80, 120, 180, 240, 280, 312].map((d) => pt(d, 0.44 - 0.07 * Math.min(1, Math.abs(d - 180) < 90 ? 1 : 0.2), 0.03)), () => [0.017, 0.005], 12, 3, sangle, { plat: [0, 1, 0] });
  if (id === 'visiere') {
    coque(s, () => 0.415, () => 0.44, () => 0.07, () => couleur, { arc: [-70 * RAD, 70 * RAD], seg: 8, rangs: 1, lustre: 0.8 });
  }
}

// --- Assemblage ------------------------------------------------------------------

const AZIMUTS = [0, 11, 23, 37, 54, 76, 105, 142, 180];
const HAUTEURS = [MENTON, 0.125, 0.15, 0.18, 0.21, 0.245, 0.28, 0.31, 0.345, 0.39, 0.435, 0.475, SOMMET];

export function tete(s: Patron, look: IrisLook): void {
  const peau = rgb(PEAU);
  const poil = rgb(look.cheveux);
  s.sur('head');
  colonne(s, [{ y: -0.04, x: 0.07, z: 0.078, cx: -0.014 }, { y: 0.06, x: 0.057, z: 0.063, cx: -0.008 }, { y: 0.2, x: 0.064, z: 0.072 }],
    8, (p) => fois(peau, 0.96 - 0.26 * lisse(0.02, 0.13, p[1])), { lustre: 0.18 });
  const tour = [...AZIMUTS, ...AZIMUTS.slice(1, -1).reverse().map((d) => 360 - d)].map((d) => d * RAD);
  nappe(
    s, tour.length, HAUTEURS.length + 1,
    (i, j) => (j === HAUTEURS.length ? [0, SOMMET + 0.002, 0] : j === 0 ? [0, MENTON + 0.004, 0] : crane(tour[i], HAUTEURS[j])),
    (p) => {
      const z = Math.abs(p[2]);
      const devantK = p[0] > 0 ? 1 : 0;
      let c = fois(peau, 1 - 0.18 * lisse(0.16, 0.11, p[1]));
      c = melange(c, rgb('#f0766a'), 0.42 * cloche(z - 0.1, 0.036) * cloche(p[1] - 0.238, 0.028) * devantK);
      c = melange(c, rgb('#b06a58'), 0.24 * cloche(z - 0.066, 0.04) * cloche(p[1] - 0.342, 0.018) * devantK);
      return c;
    },
    { boucle: true, lustre: 0.2, dedans: (p) => [0, 0.3 + (p[1] - 0.3) * 0.4, 0] },
  );
  nezEtOreilles(s);
  yeux(s, melange(poil, rgb('#1c0e14'), 0.72), rgb(look.yeux));
  sourcils(s, fois(poil, 0.62));
  bouches(s);
  taches(s);
  cheveux(s, look.coiffure, poil, rgb(look.mecheColor));
  if (look.lunettes !== 'aucune') lunettes(s, look.lunettes, rgb(look.monture), look.lunettesAuCou);
}
