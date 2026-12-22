// Tête de Gaspard sculptée d'un seul volume : profil du crâne, orbites, arcades,
// pommettes, joues creuses, mâchoire carrée. Le visage (yeux, bouche, sourcils,
// cicatrice) est posé sur cette surface, et les coiffes, cheveux et barbes sont des
// coques qui en dérivent : rien ne flotte ni ne traverse.
// Repère local : origine à la base du cou, visage vers +X, côté droit -Z.

import type { Shape, V3 } from './lowpoly';
import { type RGB, type Surface, cloche, colonne, fois, lisse, melange, nappe, pastille, puissance, rgb, ruban, table, tube } from './hero-forme';
import { SKIN } from './wardrobe';

export const SOMMET = 0.488;
export const MENTON = 0.096;

/** [y, avant, arrière, demi-largeur, exposant de la section]. */
const PROFIL = [
  [0.096, 0.153, 0.0, 0.07, 2.8],
  [0.116, 0.186, 0.05, 0.112, 3.4],
  [0.15, 0.181, 0.085, 0.15, 3.5],
  [0.19, 0.163, 0.118, 0.154, 2.9],
  [0.235, 0.162, 0.14, 0.149, 2.5],
  [0.28, 0.167, 0.157, 0.161, 2.5],
  [0.325, 0.167, 0.166, 0.159, 2.4],
  [0.36, 0.177, 0.17, 0.158, 2.4],
  [0.4, 0.168, 0.168, 0.156, 2.3],
  [0.442, 0.14, 0.149, 0.138, 2.2],
  [0.47, 0.096, 0.11, 0.1, 2.1],
  [SOMMET, 0.02, 0.035, 0.026, 2],
];

/** Reliefs du visage, en profondeur (+X). */
function relief(z: number, y: number): number {
  const az = Math.abs(z);
  return (
    -0.017 * cloche(az - 0.064, 0.033) * cloche(y - 0.316, 0.024) + // orbites
    0.012 * cloche(y - 0.362, 0.02) * cloche(z, 0.1) + // arcade sourcilière
    0.01 * cloche(az - 0.108, 0.032) * cloche(y - 0.268, 0.028) - // pommettes
    0.011 * cloche(az - 0.098, 0.036) * cloche(y - 0.21, 0.034) + // joues creuses
    0.006 * cloche(z, 0.05) * cloche(y - 0.19, 0.03) + // bouche
    0.014 * cloche(z, 0.038) * cloche(y - 0.126, 0.022) - // menton
    0.004 * cloche(z, 0.01) * cloche(y - 0.13, 0.03) // fossette
  );
}

/** Point du crâne : azimut `a` (0 devant, +π/2 côté gauche), hauteur `y`. */
export function crane(a: number, y: number, ecart = 0): V3 {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, xb, w, n] = table(PROFIL, h);
  const c = Math.cos(a);
  const s = Math.sin(a);
  const z = puissance(s, n) * w;
  let x = puissance(c, n) * (c >= 0 ? xf : xb);
  if (c > 0) x += relief(z, h) * lisse(0, 0.55, c);
  if (!ecart) return [x, y, z];
  return pousse([x, y, z], ecart);
}

/** Écarte un point de la tête le long d'une normale approchée. */
function pousse(p: V3, ecart: number): V3 {
  const nx = p[0];
  const ny = (p[1] - 0.29) * (p[1] > 0.29 ? 1.35 : 0.8);
  const nz = p[2];
  const l = Math.hypot(nx, ny, nz) || 1;
  return [p[0] + (nx / l) * ecart, p[1] + (ny / l) * ecart, p[2] + (nz / l) * ecart];
}

/** Surface du visage vue de face : on donne (z, y), elle rend le point. */
export const face: Surface = (z, y, ecart) => {
  const h = Math.min(SOMMET, Math.max(MENTON, y));
  const [xf, , w, n] = table(PROFIL, h);
  const u = Math.min(0.995, Math.abs(z) / w);
  const sin = u ** (n / 2);
  const cos = Math.sqrt(1 - sin * sin);
  return pousse([cos ** (2 / n) * xf + relief(z, h) * lisse(0, 0.55, cos), y, Math.sign(z) * u * w], ecart);
};

/** Interpolation symétrique d'une limite donnée par des [degrés, hauteur]. */
export function limite(t: number[][], a: number): number {
  const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * (180 / Math.PI);
  let i = 0;
  while (i < t.length - 2 && d > t[i + 1][0]) i++;
  const u = Math.min(1, Math.max(0, (d - t[i][0]) / (t[i + 1][0] - t[i][0])));
  return t[i][1] + (t[i + 1][1] - t[i][1]) * u;
}

export interface OptsCoque {
  seg?: number;
  rangs?: number;
  lustre?: number;
  /** Azimut couvert (par défaut tout le tour). */
  arc?: [number, number];
}

/**
 * Coque sur le crâne entre les hauteurs `bas(a)` et `haut(a)`, épaisse de `ecart`.
 * Son bord rentre dans la peau : pas de jour visible.
 */
export function coque(
  s: Shape, bas: (a: number) => number, haut: (a: number) => number, ecart: (a: number, v: number) => number,
  teinte: (a: number, y: number, v: number) => RGB, o: OptsCoque = {},
): void {
  const seg = o.seg ?? 24;
  const rangs = o.rangs ?? 7;
  const arc = o.arc;
  const nu = arc ? seg + 1 : seg;
  const azimut = (i: number) => (arc ? arc[0] + ((arc[1] - arc[0]) * i) / seg : (i / seg) * Math.PI * 2);
  const infos: [number, number, number][] = [];
  nappe(
    s, nu, rangs + 2,
    (i, j) => {
      const a = azimut(i);
      const y0 = bas(a);
      const y1 = Math.max(y0, haut(a));
      // Rang 0 : le bord, rentré ; dernier rang au sommet : la pointe de la calotte.
      const v = Math.max(0, j - 1) / rangs;
      const y = y0 + (y1 - y0) * (y1 >= SOMMET ? Math.sin((v * Math.PI) / 2) : v);
      infos[j * nu + i] = [a, y, v];
      const e = j === 0 || y1 - y0 < 0.004 ? 0.0005 : ecart(a, v);
      if (y >= SOMMET - 1e-4) return [0, SOMMET + e, 0];
      return crane(a, y, e);
    },
    (_p, i, j) => teinte(...infos[j * nu + i]),
    { boucle: !arc, lustre: o.lustre, dedans: (p) => [0, p[1] > 0.4 ? 0.28 : p[1], 0] },
  );
}

export interface Visage {
  cheveux: RGB;
  /** Densité de la barbe naissante peinte sur la peau (0 à 1). */
  barbe: number;
}

/** Yeux las : globe en amande, iris, pupille, reflet, paupières tombantes. */
function yeux(s: Shape, cheveux: RGB): void {
  const peau = rgb(SKIN);
  for (const cote of [-1, 1]) {
    const zc = 0.064 * cote;
    const l = 0.038;
    const dedans = (u: number) => zc + u * l * cote; // u = +1 : coin externe
    const pente = (u: number) => -0.0042 * u;
    const haut = (u: number) => 0.318 + 0.012 * Math.max(0, 1 - u * u) ** 0.6 + pente(u);
    const bas = (u: number) => 0.318 - 0.0145 * Math.max(0, 1 - u * u) + pente(u);
    const bande = (y0: (u: number) => number, y1: (u: number) => number, e: number, c: RGB, lustre = 0, col = 6, large = 1, rangs = 3) =>
      nappe(s, col, rangs, (i, j) => {
        const u = ((i / (col - 1)) * 2 - 1) * large;
        return face(dedans(u), y0(u) + ((y1(u) - y0(u)) * j) / (rangs - 1), e);
      }, c, { lustre, dedans: (p) => [0, p[1], 0] });
    bande(bas, haut, 0.0045, rgb('#f6efe6'), 0.6, 6, 1, 4);
    pastille(s, face, zc - 0.003 * cote, 0.3185, 0.0152, 0.0152, 0.0085, rgb('#4d7a62'), { seg: 10, bombe: 0.0015, lustre: 0.7 });
    pastille(s, face, zc - 0.003 * cote, 0.319, 0.0082, 0.0082, 0.0112, rgb('#14100e'), { seg: 8, lustre: 0.92 });
    pastille(s, face, zc - 0.009, 0.3235, 0.0038, 0.0038, 0.013, [1, 1, 1], { seg: 5, lustre: 1 });
    // Paupière supérieure lourde, son trait de cils, puis la paupière du bas.
    bande((u) => haut(u) - 0.0036, (u) => haut(u) + 0.0145, 0.0135, fois(peau, 0.84), 0.08, 6, 1.08);
    bande((u) => haut(u) - 0.0072, (u) => haut(u) - 0.0028, 0.0142, melange(cheveux, [0.1, 0.06, 0.05], 0.6), 0, 6, 1.1, 2);
    bande((u) => bas(u) - 0.0075, (u) => bas(u) + 0.0008, 0.009, fois(peau, 0.97), 0.1);
    // Poches sous les yeux : un pli en croissant.
    bande((u) => bas(u) - 0.0175 + 0.004 * u * u, (u) => bas(u) - 0.0135 + 0.006 * u * u, 0.0042, fois(peau, 0.74), 0, 5, 0.95, 2);
  }
}

function sourcils(s: Shape, cheveux: RGB): void {
  const c = melange(cheveux, [0, 0, 0], 0.12);
  // Le droit (côté caméra) est haussé et arqué, le gauche pèse sur l'œil : l'ironie.
  const formes: [number, [number, number][]][] = [
    [-1, [[0.017, 0.362], [0.05, 0.376], [0.084, 0.382], [0.117, 0.364]]],
    [1, [[0.017, 0.351], [0.048, 0.354], [0.084, 0.3575], [0.116, 0.348]]],
  ];
  for (const [cote, pts] of formes) {
    ruban(s, face, pts.map(([z, y]) => [z * cote, y]), (t) => 0.025 * (1 - t * 0.62) * Math.min(1, 0.62 + t * 3), 0.0155, c, { pas: 6, travers: 3 });
  }
}

/** Rides du front, ride du lion et sillons du nez à la bouche : la quarantaine. */
function rides(s: Shape): void {
  const creux = fois(rgb(SKIN), 0.7);
  const trait = (chemin: [number, number][], large: number, e: number, pas = 6, c = creux) =>
    ruban(s, face, chemin, (t) => large * (0.2 + 0.8 * Math.sin(Math.PI * t)), e, c, { pas });
  trait([[-0.066, 0.392], [-0.03, 0.385], [0.004, 0.389]], 0.0048, 0.0032);
  trait([[0.018, 0.378], [0.05, 0.383], [0.086, 0.376]], 0.0042, 0.0032);
  trait([[-0.05, 0.415], [0.0, 0.409], [0.06, 0.417]], 0.0045, 0.0032);
  trait([[0.008, 0.352], [0.005, 0.374]], 0.004, 0.004, 3);
  for (const c of [-1, 1]) trait([[0.034 * c, 0.256], [0.063 * c, 0.229], [0.074 * c, 0.198]], 0.0068, 0.0048, 7, fois(rgb(SKIN), 0.68));
}

function bouche(s: Shape): void {
  ruban(
    s, face, [[-0.064, 0.206], [-0.042, 0.189], [-0.008, 0.183], [0.026, 0.182], [0.053, 0.174]],
    (t) => 0.0038 + 0.0058 * Math.sin(Math.PI * t), 0.0044, rgb('#56261f'), { pas: 9 },
  );
  // Lèvre inférieure, et la fossette au coin du rictus.
  ruban(s, face, [[-0.034, 0.172], [0, 0.1685], [0.03, 0.17]], (t) => 0.002 + 0.008 * Math.sin(Math.PI * t), 0.0035, rgb('#b8786a'), { pas: 6, lustre: 0.25 });
  ruban(s, face, [[-0.073, 0.219], [-0.066, 0.207], [-0.07, 0.19]], (t) => 0.0055 * Math.sin(Math.PI * (0.12 + t * 0.76)), 0.0034, rgb('#7d4230'), { pas: 4 });
}

/** Fine cicatrice qui coupe le sourcil droit et descend sur la pommette. */
function cicatrice(s: Shape): void {
  ruban(
    s, face, [[-0.083, 0.401], [-0.094, 0.37], [-0.099, 0.34], [-0.1, 0.305], [-0.111, 0.26]],
    (t) => 0.001 + 0.0058 * Math.sin(Math.PI * t) ** 0.7, 0.0172, rgb('#f0aa9a'), { pas: 10, lustre: 0.3 },
  );
}

function nez(s: Shape): void {
  const peau = rgb(SKIN);
  const teinte = (p: V3): RGB => melange(fois(peau, p[1] < 0.243 ? 0.76 : p[1] > 0.268 ? 0.82 : 0.9), rgb('#c96a52'), cloche(p[1] - 0.255, 0.022) * 0.35);
  tube(
    s, [[0.153, 0.338, 0], [0.174, 0.313, 0], [0.19, 0.284, 0], [0.211, 0.256, 0], [0.196, 0.236, 0], [0.163, 0.238, 0]],
    (t) => {
      const [z, x] = table([[0, 0.013, 0.008], [0.2, 0.018, 0.013], [0.45, 0.024, 0.019], [0.65, 0.035, 0.026], [0.82, 0.027, 0.016], [1, 0.013, 0.009]], t);
      return [z, x];
    },
    8, 8, teinte, { lustre: 0.2 },
  );
  for (const z of [-0.026, 0.026]) {
    tube(s, [[0.163, 0.251, z * 0.95], [0.187, 0.246, z * 1.16], [0.175, 0.237, z * 1.3]], (t) => {
      const r = 0.006 + 0.012 * Math.sin(Math.PI * (0.15 + t * 0.7));
      return [r, r];
    }, 3, 6, teinte, { lustre: 0.2 });
  }
}

function oreilles(s: Shape): void {
  const peau = rgb(SKIN);
  for (const cote of [-1, 1]) {
    const pt = (x: number, y: number, z: number): V3 => [x, y, z * cote];
    tube(
      s, [pt(0.008, 0.306, 0.162), pt(-0.008, 0.33, 0.176), pt(-0.038, 0.322, 0.186), pt(-0.04, 0.288, 0.182), pt(-0.022, 0.252, 0.172), pt(0.002, 0.252, 0.162)],
      () => [0.0115, 0.0115], 7, 4, melange(peau, rgb('#d97f62'), 0.2), { lustre: 0.15 },
    );
    nappe(s, 8, 2, (i, j) => {
      if (j) return pt(-0.014, 0.287, 0.166);
      const a = (i / 8) * Math.PI * 2;
      return pt(-0.016 + 0.024 * Math.cos(a), 0.288 + 0.036 * Math.sin(a), 0.174 - 0.006 * Math.cos(a));
    }, fois(peau, 0.72), { boucle: true, dedans: (p) => [p[0], p[1], 0] });
  }
}

/** Couleur de la peau du crâne : barbe en dégradé, cernes, rougeurs, ombres. */
function peinture(v: Visage): (a: number, y: number, p: V3) => RGB {
  const peau = rgb(SKIN);
  const poil = melange(v.cheveux, [0.3, 0.25, 0.25], 0.55);
  return (a, y, p) => {
    const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * (180 / Math.PI);
    const z = Math.abs(p[2]);
    let c = peau;
    // Ombres : sous la mâchoire, orbites et cernes, creux des joues.
    c = fois(c, 1 - 0.2 * lisse(0.15, 0.1, y));
    c = melange(c, rgb('#8a5458'), 0.5 * cloche(z - 0.064, 0.038) * cloche(y - 0.29, 0.019) * (d < 60 ? 1 : 0));
    c = melange(c, rgb('#ac6b47'), 0.3 * cloche(z - 0.062, 0.036) * cloche(y - 0.336, 0.022) * (d < 60 ? 1 : 0));
    c = fois(c, 1 - 0.05 * cloche(z - 0.1, 0.035) * cloche(y - 0.205, 0.032) * (d < 70 ? 1 : 0));
    c = melange(c, rgb('#d87d63'), 0.2 * cloche(z - 0.11, 0.035) * cloche(y - 0.262, 0.028) * (d < 80 ? 1 : 0));
    // Barbe naissante : moustache, menton, mâchoire et pattes.
    const bord = limite([[0, 0.232], [25, 0.228], [50, 0.234], [70, 0.255], [88, 0.31], [100, 0.22], [130, 0.1]], a);
    let poils = lisse(bord + 0.016, bord - 0.012, y) * lisse(125, 95, d);
    poils *= 1 - 0.4 * cloche(z, 0.045) * cloche(y - 0.172, 0.014); // lèvre
    return melange(c, poil, poils * v.barbe);
  };
}

const AZIMUTS = [0, 8, 16, 23, 30, 39, 49, 61, 75, 92, 110, 132, 156, 180];
const HAUTEURS = [0.096, 0.11, 0.129, 0.151, 0.172, 0.189, 0.208, 0.232, 0.258, 0.283, 0.303, 0.321, 0.34, 0.362, 0.392, 0.43, 0.464, SOMMET];

/** Cou, crâne, traits du visage. */
export function visage(s: Shape, v: Visage): void {
  const peau = rgb(SKIN);
  colonne(
    s, [{ y: -0.02, x: 0.092, z: 0.102, cx: -0.02 }, { y: 0.07, x: 0.082, z: 0.09, cx: -0.012 }, { y: 0.2, x: 0.086, z: 0.095, cx: -0.005 }],
    12, (p) => fois(peau, 0.94 - 0.24 * lisse(0.02, 0.13, p[1])), { lustre: 0.15 },
  );
  const tour = [...AZIMUTS, ...AZIMUTS.slice(1, -1).reverse().map((d) => 360 - d)].map((d) => (d * Math.PI) / 180);
  const teinte = peinture(v);
  nappe(
    s, tour.length, HAUTEURS.length + 1,
    (i, j) => (j === HAUTEURS.length ? [0, SOMMET + 0.002, 0] : j === 0 ? [0, MENTON + 0.004, 0] : crane(tour[i], HAUTEURS[j])),
    (p, i, j) => teinte(tour[i], HAUTEURS[Math.min(j, HAUTEURS.length - 1)], p),
    { boucle: true, lustre: 0.18, dedans: (p) => [0, 0.29 + (p[1] - 0.29) * 0.4, 0] },
  );
  nez(s);
  oreilles(s);
  yeux(s, v.cheveux);
  sourcils(s, v.cheveux);
  rides(s);
  bouche(s);
  cicatrice(s);
}
