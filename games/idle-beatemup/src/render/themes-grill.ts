// Décor : 1. Poste grill, brique noircie, fonte, cuivre et braises (mode d'emploi en tête
// de themes.ts). Variantes : 0 le coin boucherie (crochets, jambons, billot), 1 le
// brasero sous sa hotte de cuivre, 2 la rôtissoire dans son âtre en arc de brique.

import { tube as courbeTube } from './hero-forme';
import {
  AVANT, MUR, bloc, bruit, carreaux, facade, faces, fois, melange, nappe, rgb, teinte, tour, tube,
} from './decor-outils';
import type { Shape, V3 } from './lowpoly';
import type { Deco, Theme } from './themes';

const FONTE = '#3c3f49';
const FONTE_CLAIRE = '#646875';
const CUIVRE = '#a5603a';
const LAITON = '#b98d48';
const BRIQUES = ['#7c6562', '#866e6c', '#705a58', '#837067', '#675250'];

// --- Feu -----------------------------------------------------------------------------

/**
 * Langue de feu effilée qui ondule, à deux tons : enveloppe rouge orangé, âme jaune
 * en avant, et une flammèche détachée. Géométrie lumineuse.
 */
export function flamme(g: Shape, x: number, y: number, z: number, h: number, r: number, penche = 0): void {
  const sens = penche < 0 ? -1 : 1;
  const langue = (dz: number, ht: number, rr: number, plat: number, bas: string, haut: string, onde: number) => {
    const c0 = rgb(bas);
    const c1 = rgb(haut);
    const rayons = [0, 0.8, 1, 0.66, 0.36, 0.14, 0];
    const hauteurs = [0, 0.09, 0.24, 0.44, 0.64, 0.82, 1];
    nappe(g, 6, rayons.length, (i, j) => {
      const a = (i / 6) * Math.PI * 2;
      const v = hauteurs[j];
      const axe = x + penche * v * v * ht + Math.sin(v * Math.PI * 1.7) * onde * ht * sens;
      return [axe + Math.cos(a) * rayons[j] * rr, y + v * ht, z + dz + Math.sin(a) * rayons[j] * rr * plat];
    }, (_p, _i, j) => melange(c0, c1, hauteurs[j] ** 0.8), { boucle: true, dedans: (p) => [x + penche * 0.3 * h, p[1], z + dz] });
  };
  langue(0, h, r, 0.55, '#a82406', '#f08a1c', 0.11);
  langue(-r * 0.6, h * 0.62, r * 0.55, 0.3, '#f29a24', '#fbe49a', -0.14);
  // Flammèche qui se détache au-dessus de la pointe.
  const fx = x + penche * h * 1.2 - sens * r * 0.5;
  tour(g, [fx, y + h * 1.04, z], [[0, 0, '#c8420c'], [r * 0.24, h * 0.07, '#e8701a'], [0, h * 0.2, '#f4a030']], 5, { scale: [1, 1, 0.4] });
}

/** Lit de braises : charbons bosselés, certains encore noirs. */
function braises(g: Shape, x: number, y: number, z: number, w: number, d: number, n: number): void {
  const c = ['#ffb234', '#f26416', '#c02c0a', '#4a1a12', '#ff8a1e'];
  for (let k = 0; k < n; k++) {
    const u = bruit(k * 3.7, 1.3);
    const v = bruit(k * 5.9, 7.1);
    g.ball(0.13 + u * 0.08, { color: c[(k * 7 + (k >> 2)) % 5], pos: [x + (((k + 0.5) / n) - 0.5) * w, y + v * 0.04, z + (u - 0.5) * d], scale: [1.2, 0.62, 1], rot: [u, v * 3, 0], shade: 0.35 });
  }
}

// --- Fond commun ---------------------------------------------------------------------

/**
 * Au-dessus du mur (vu en portrait) : sablière, plafond de planches, solives en bout et
 * seconde poutre. `bois` = [sombre, clair], `fond` = les planches. Sert aux trois décors.
 */
export function plafond(s: Shape, bois: [string, string], fond: [string, string]): void {
  const bas = teinte(fond[0]);
  const haut = teinte(fond[1]);
  for (let k = 0; k < 8; k++) {
    const c = fois(bas, 0.92 + bruit(k, 31) * 0.16);
    faces(s, [{ p: [[k, 6, MUR], [k + 0.985, 6, MUR], [k + 0.985, 9.6, MUR], [k, 9.6, MUR]], c: [c, c, haut, haut] }]);
  }
  faces(s, [{ p: [[0, 6, MUR + 0.01], [8, 6, MUR + 0.01], [8, 9.6, MUR + 0.01], [0, 9.6, MUR + 0.01]], c: fois(bas, 0.7) }]);
  for (const [y, h] of [[6.08, 0.3], [7.7, 0.26]] as const) bloc(s, [4, y, 3.2], 8, h, 0.34, { color: bois[0], top: bois[1], c: 0.05, lustre: 0.2 });
  for (let k = 0; k < 6; k++) {
    const x = 0.667 + k * 1.333;
    bloc(s, [x, 6.88, 3.27], 0.24, 1.3, 0.2, { color: bois[0], top: bois[1], c: 0.04 });
  }
}

/** Mur de briques : joints nets, suie en haut et près des feux, quelques briques saillantes. */
function mur(s: Shape, suies: [number, number, number][]): void {
  carreaux(s, 0, 8, 0.9, 6, MUR, { tw: 0.46, th: 0.19, colors: BRIQUES, joint: '#a09694', lustre: 0.05, quinconce: true });
  for (let k = 0; k < 7; k++) {
    const x = 0.5 + k * 1.13 + bruit(k, 3) * 0.3;
    const y = 1.55 + ((k * 5) % 9) * 0.3;
    bloc(s, [x, y, MUR - 0.01], 0.42, 0.16, 0.08, { color: BRIQUES[(k + 2) % 5], c: 0.02 });
  }
  s.peindre((x, y, _z, _a, _b, _c, c) => {
    let k = 1 - 0.3 * Math.min(1, Math.max(0, (y - 2.6) / 2.2));
    for (const [sx, sy, r] of suies) k *= 1 - 0.38 * Math.exp(-(((x - sx) / r) ** 2 + ((y - sy) / (r * 1.3)) ** 2));
    k *= 0.9 + bruit(x * 1.3, y * 1.7) * 0.2;
    for (let i = 0; i < 3; i++) c[i] *= k;
  });
}

/** Pilastre de brique coiffé de fonte, à cheval sur deux segments. */
function pilastre(s: Shape, x: number): void {
  const w = 0.34;
  for (let k = 0; k < 17; k++) bloc(s, [x, 1.06 + k * 0.245, 3.3], w - (k % 2) * 0.03, 0.235, 0.16, { color: BRIQUES[(k * 3) % 5], c: 0.025 });
  bloc(s, [x, 3.42, 3.24], w + 0.06, 0.14, 0.24, { color: FONTE, top: FONTE_CLAIRE, lustre: 0.55 });
}

/** Fourneau continu : plaque de fonte, barre de laiton, portes de four et foyers. */
function fourneau(d: Deco): void {
  const s = d.s;
  bloc(s, [4, 0.47, 2.86], 8, 0.82, 1.06, { color: '#30333d', top: '#474b58', c: 0.02 });
  bloc(s, [4, 0.05, 2.34], 8, 0.1, 0.1, { color: '#17151a', c: 0.02 });
  // Plaque en quatre dalles chanfreinées.
  for (let k = 0; k < 4; k++) bloc(s, [1 + k * 2, 0.95, 2.76], 1.99, 0.14, 1.32, { color: FONTE, top: '#5a5e6a', c: 0.04, lustre: 0.45 });
  for (let k = 0; k < 4; k++) {
    const x = 1 + k * 2;
    if (k % 2) {
      // Foyer : gueule grillagée sur les braises.
      bloc(s, [x, 0.44, 2.3], 1.5, 0.56, 0.08, { color: FONTE, top: FONTE_CLAIRE, lustre: 0.5 });
      d.g.box(1.18, 0.3, 0.02, { color: '#b4501a', top: '#350c06', pos: [x, 0.42, 2.25], shade: 0 });
      for (let j = -3; j <= 3; j++) tube(s, [x + j * 0.165, 0.25, 2.22], [x + j * 0.165, 0.6, 2.22], 0.022, '#211e23', 0.55, 5);
      d.lueur(x, 1.85, 0.9, 0.5, '#ff7a24', 0.08);
    } else {
      facade(s, x, 0.45, 1.62, 0.62, 2.27, '#4a4e5a', 0.5);
      tube(s, [x - 0.4, 0.62, 2.17], [x + 0.4, 0.62, 2.17], 0.028, LAITON, 0.8);
      for (const e of [-0.34, 0.34]) tube(s, [x + e, 0.62, 2.17], [x + e, 0.62, 2.27], 0.018, LAITON, 0.8, 5);
      for (const e of [-0.68, 0.68]) tour(s, [x + e, 0.3, 2.23], [[0.035, -0.0, LAITON], [0.035, 0.03, LAITON], [0, 0.05, '#e0bc70']], 6, { lustre: 0.8, rot: [-Math.PI / 2, 0, 0] });
    }
  }
  // Barre de laiton sur ses consoles, avec un torchon rayé.
  tube(s, [0, 0.86, 2.0], [8, 0.86, 2.0], 0.032, LAITON, 0.8, 7);
  for (let k = 0; k <= 4; k++) tube(s, [0.12 + k * 1.94, 0.86, 2.0], [0.12 + k * 1.94, 0.9, 2.14], 0.024, '#8a6834', 0.7, 5);
}

/** Torchon plié à cheval sur la barre du fourneau. */
function torchon(s: Shape, x: number): void {
  for (let k = 0; k < 3; k++) {
    bloc(s, [x + (k - 1) * 0.13, 0.66 - (k === 1 ? 0.02 : 0), 1.955 - (k === 1 ? 0.012 : 0)], 0.125, 0.42, 0.04, { color: k === 1 ? '#8e3c30' : '#c4b49a', c: 0.015 });
  }
  bloc(s, [x, 0.88, 1.99], 0.4, 0.06, 0.09, { color: '#c4b49a', c: 0.025 });
}

/** Applique en fer forgé, verre ambré. */
function applique(d: Deco, x: number, y: number): void {
  const s = d.s;
  bloc(s, [x, y, 3.33], 0.2, 0.5, 0.08, { color: FONTE, lustre: 0.5 });
  tube(s, [x, y + 0.1, 3.3], [x, y + 0.22, 3.08], 0.022, FONTE_CLAIRE, 0.6, 5);
  tour(s, [x, y + 0.14, 3.08], [[0, 0.16, FONTE], [0.17, 0.08, FONTE_CLAIRE], [0.15, 0.05, FONTE]], 8, { lustre: 0.5 });
  tour(d.g, [x, y - 0.17, 3.08], [[0.05, 0, '#c8641c'], [0.12, 0.09, '#ffac40'], [0.11, 0.24, '#ffd880'], [0.07, 0.3, '#fff0b8']], 8);
  tour(s, [x, y - 0.22, 3.08], [[0, 0, FONTE], [0.07, 0.04, FONTE_CLAIRE], [0.05, 0.06, FONTE]], 8, { lustre: 0.5 });
  d.lueur(x, 2.0, 0.7, 0.4, '#ffb060', 0.12);
}

/** Casserole en cuivre martelé avec sa queue de fer. */
function casserole(s: Shape, p: V3, r: number, h: number, couvercle = false): void {
  tour(s, p, [[0, 0, '#6a3622'], [r * 0.92, 0.01, '#8a4a2c'], [r, h * 0.3, CUIVRE], [r * 0.97, h * 0.86, '#bc7348'], [r * 1.08, h, '#d99362'], [r * 0.9, h * 0.97, '#4a2a20']], 12, { lustre: 0.75 });
  if (couvercle) tour(s, [p[0], p[1] + h, p[2]], [[r * 1.04, 0, CUIVRE], [r * 0.7, 0.06, '#c57c50'], [0.05, 0.09, '#d99362'], [0.06, 0.14, LAITON], [0, 0.16, LAITON]], 12, { lustre: 0.75 });
  tube(s, [p[0] + r * 0.9, p[1] + h * 0.75, p[2]], [p[0] + r * 2.1, p[1] + h * 1.02, p[2] - 0.05], 0.028, FONTE_CLAIRE, 0.55, 5);
}

// --- Variante 0 : la boucherie -------------------------------------------------------

/** Crochet en S. */
function crochet(s: Shape, y: number): void {
  courbeTube(s, [[0.06, y + 0.02, 0], [0.03, y + 0.07, 0], [-0.01, y, 0], [0, y - 0.14, 0], [0.01, y - 0.26, 0], [-0.04, y - 0.3, 0], [-0.07, y - 0.24, 0]], () => [0.016, 0.016], 10, 5, teinte('#8b8890'), { lustre: 0.8 });
}

/** Jambon pendu : os en haut, couenne dorée, couronne de poivre, ficelle croisée. */
function jambon(s: Shape, k = 1): void {
  crochet(s, 0);
  const t = -0.28;
  tour(s, [0, t, 0], [[0, 0.02, '#e8dcc0'], [0.075 * k, -0.02, '#d8c8a8'], [0.055 * k, -0.11, '#b8a484']], 8, { lustre: 0.3 });
  tour(s, [0, t - 0.1, 0], [
    [0.06 * k, 0, '#7a4028'], [0.12 * k, -0.12 * k, '#8e4a2e'], [0.25 * k, -0.34 * k, '#a85c36'], [0.33 * k, -0.6 * k, '#b4663a'],
    [0.31 * k, -0.78 * k, '#9a5032'], [0.19 * k, -0.93 * k, '#7a3a28'], [0, -0.98 * k, '#5a2a20'],
  ], 12, { lustre: 0.45, scale: [1, 1, 0.68] });
  for (const [y, r] of [[-0.45, 0.285], [-0.68, 0.33]] as const) {
    courbeTube(s, Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * Math.PI * 2) * r * k, t - 0.1 + y * k, Math.sin((i / 10) * Math.PI * 2) * r * 0.69 * k] as V3), () => [0.012, 0.012], 14, 4, teinte('#d8c49c'), { ferme: true });
  }
}

/** Chapelet de saucisses : deux brins pincés à chaque nœud. */
function chapelet(s: Shape): void {
  crochet(s, 0);
  for (const e of [-1, 1]) {
    for (let k = 0; k < (e < 0 ? 4 : 3); k++) {
      const y = -0.27 - k * 0.27;
      const x = e * (0.05 + 0.075 * Math.min(1, k + 0.4));
      courbeTube(s, [[x, y, 0], [x + e * 0.055, y - 0.13, -0.02], [x, y - 0.265, 0]], (u) => {
        const r = 0.018 + 0.064 * Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, u))) ** 0.6;
        return [r, r];
      }, 6, 7, (p) => fois(rgb('#93392a'), 0.8 + 0.35 * bruit(p[1] * 17, p[0] * 23)), { lustre: 0.55 });
    }
  }
}

/** Poitrine fumée : tranche épaisse, couches de maigre et de gras. */
function lard(s: Shape): void {
  crochet(s, 0);
  const couches = ['#7a3226', '#e0c8a8', '#a04636', '#d8bc9c', '#8a3a2a', '#6a3018'];
  for (let k = 0; k < couches.length; k++) {
    const x = -0.2 + k * 0.08;
    nappe(s, 2, 5, (i, j) => [x + i * 0.082 + Math.sin(j * 1.9) * 0.025, -0.3 - j * 0.24, -0.07 + (i === 0 && k === 0 ? 0.03 : 0)], (p) => fois(rgb(couches[k]), 0.85 + 0.3 * bruit(p[0] * 11, p[1] * 7)), { lustre: 0.3, dedans: (p) => [p[0], p[1], 0.1] });
  }
  bloc(s, [-0.035, -1.3, 0], 0.5, 0.08, 0.14, { color: '#5a2a18', c: 0.03 });
}

/** Billot de boucher : souche cerclée de fer, dessus aux cernes usés, couperet planté. */
function billot(s: Shape, x: number, z: number): void {
  tour(s, [x, 0, z], [[0.33, 0, '#4a2c1c'], [0.37, 0.1, '#5e3a24'], [0.34, 0.45, '#6e452a'], [0.38, 0.74, '#7a4e30'], [0.4, 0.8, '#b88a5c']], 14);
  for (const y of [0.2, 0.62]) tour(s, [x, y, z], [[0.37, 0, FONTE], [0.385, 0.035, FONTE_CLAIRE], [0.37, 0.07, FONTE]], 14, { lustre: 0.55 });
  // Cernes du dessus.
  const cernes = ['#b88a5c', '#d0a674', '#a87c50', '#caa070', '#9a6e44'];
  tour(s, [x, 0.8, z], cernes.map((c, k) => [0.4 * (1 - k / (cernes.length - 0.99)), k * 0.003, c] as [number, number, string]), 14);
  // Couperet : lame d'acier à dos épais, fil clair, manche riveté.
  const lame: V3[] = [[x - 0.26, 0.8, z - 0.05], [x + 0.1, 0.8, z - 0.05], [x + 0.14, 1.12, z - 0.05], [x - 0.3, 1.1, z - 0.05]];
  faces(s, [{ p: [lame[0], lame[1], lame[2], lame[3]], c: [rgb('#d8dce4'), rgb('#aab0ba'), rgb('#6a707a'), rgb('#8a909a')] }], 0.8);
  tube(s, [lame[3][0], 1.11, z - 0.045], [lame[2][0], 1.13, z - 0.045], 0.022, '#5a5e68', 0.8, 5);
  courbeTube(s, [[x + 0.1, 1.06, z - 0.05], [x + 0.26, 1.09, z - 0.05], [x + 0.46, 1.16, z - 0.05]], (u) => [0.042 + u * 0.012, 0.03], 6, 7, teinte('#4a2416'), { lustre: 0.45 });
}

/** Ardoise aux découpes : silhouette de bœuf tracée à la craie. */
function ardoise(s: Shape, x: number, y: number): void {
  bloc(s, [x, y, 3.35], 1.46, 1.0, 0.07, { color: '#6a4630', top: '#85603e', lustre: 0.3 });
  bloc(s, [x, y, 3.31], 1.28, 0.82, 0.03, { color: '#232b2a', top: '#2e3836', c: 0.005 });
  const trait = (pts: [number, number][]) => {
    for (let k = 0; k < pts.length - 1; k++) tube(s, [x + pts[k][0], y + pts[k][1], 3.29], [x + pts[k + 1][0], y + pts[k + 1][1], 3.29], 0.009, '#c8c4b4', 0, 4);
  };
  trait([[-0.45, 0.12], [-0.22, 0.22], [0.2, 0.18], [0.36, 0.27], [0.5, 0.14], [0.4, 0.04], [0.3, 0.02], [0.26, -0.1], [0.26, -0.28], [0.18, -0.28], [0.14, -0.1], [-0.2, -0.12], [-0.24, -0.28], [-0.32, -0.28], [-0.36, -0.06], [-0.45, 0.12]]);
  trait([[-0.18, 0.2], [-0.16, -0.11]]);
  trait([[0.1, 0.18], [0.07, -0.1]]);
}

function boucherie(d: Deco): void {
  const s = d.s;
  tube(s, [1.0, 3.55, 2.95], [5.6, 3.55, 2.95], 0.04, '#6a666e', 0.75);
  for (const x of [1.1, 3.3, 5.5]) tube(s, [x, 3.55, 2.95], [x, 3.75, 3.36], 0.028, FONTE_CLAIRE, 0.5, 5);
  d.move('sway', [1.7, 3.55, 2.95], (m) => jambon(m));
  d.move('sway', [3.2, 3.55, 2.95], (m) => chapelet(m));
  d.move('sway', [4.65, 3.55, 2.95], (m) => lard(m));
  billot(s, 6.55, 1.92);
  d.ombre(6.55, 1.9, 0.55, 0.3);
  ardoise(s, 6.6, 2.45);
  // Sur la plaque : casseroles, pot à ustensiles, moulin à poivre.
  casserole(s, [1.1, 1.02, 2.72], 0.3, 0.34, true);
  casserole(s, [2.5, 1.02, 2.9], 0.2, 0.22);
  tour(s, [4.3, 1.02, 2.8], [[0, 0, '#2a3440'], [0.16, 0.02, '#3c4a5a'], [0.19, 0.3, '#4e5e70'], [0.17, 0.34, '#67788a']], 12, { lustre: 0.55 });
  for (let k = 0; k < 4; k++) {
    const e = (k - 1.5) * 0.09;
    tube(s, [4.3 + e * 0.4, 1.3, 2.8], [4.3 + e * 1.8, 1.72 + (k % 2) * 0.1, 2.8], 0.022, k % 2 ? '#8a6038' : '#8b8890', k % 2 ? 0.3 : 0.75, 5);
    tour(s, [4.3 + e * 1.8, 1.72 + (k % 2) * 0.1, 2.8], [[0, -0.02, '#77747c'], [0.065, 0.05, '#9a979f'], [0, 0.13, '#b0adb5']], 8, { lustre: 0.75, scale: [1, 1, 0.3] });
  }
  tour(s, [5.2, 1.02, 2.62], [[0, 0, '#3a1c10'], [0.11, 0.01, '#5a2e18'], [0.07, 0.16, '#6e3a1e'], [0.1, 0.3, '#7e4424'], [0.04, 0.36, LAITON], [0.05, 0.4, '#d0a860'], [0, 0.42, LAITON]], 10, { lustre: 0.5 });
  applique(d, 0.65, 2.55);
  torchon(s, 3.0);
}

// --- Variante 1 : le brasero sous la hotte -------------------------------------------

/** Hotte en cuivre galbée, bandeau de laiton riveté et conduit cerclé. */
function hotte(d: Deco, x: number): void {
  const s = d.s;
  const prof: [number, number, number][] = [[2.6, 1.9, 0.6], [2.8, 1.82, 0.57], [3.05, 1.45, 0.45], [3.35, 0.98, 0.34], [3.7, 0.74, 0.3], [3.95, 0.66, 0.28]];
  const n = 22;
  // Demi-coque plaquée au mur : facettes de cuivre martelé.
  nappe(s, n, prof.length, (i, j) => {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const c = Math.cos(a);
    return [x + Math.sign(c) * Math.abs(c) ** 0.45 * prof[j][1], prof[j][0], 3.36 + Math.sin(a) * prof[j][2] * 1.05];
  }, (p) => {
    const bande = 0.82 + 0.3 * bruit(p[0] * 2.6, 2) + 0.12 * bruit(p[0] * 9, p[1] * 9);
    return fois(melange(rgb('#8a4c30'), rgb('#b97048'), (p[1] - 2.6) / 1.3), bande);
  }, { lustre: 0.7, dedans: (p) => [x, p[1], 3.5] });
  for (const [y, w, z] of [[2.62, 1.93, 2.72], [3.95, 0.69, 3.06]] as const) {
    bloc(s, [x, y, z + 0.1], w * 2, 0.13, 0.36, { color: '#8a6830', top: LAITON, lustre: 0.75 });
  }
  for (let k = -6; k <= 6; k++) tour(s, [x + k * 0.29, 2.62, 2.625], [[0.035, 0, '#d8b068'], [0.025, 0.02, '#e8c880'], [0, 0.028, '#f0d898']], 6, { lustre: 0.8, rot: [-Math.PI / 2, 0, 0] });
  tour(s, [x, 4.0, 3.2], [[0.42, 0, '#8a4c30'], [0.4, 0.7, '#9c5838'], [0.45, 0.72, LAITON], [0.45, 0.82, '#d0a860'], [0.4, 0.84, '#9c5838'], [0.4, 2.1, '#6a3822']], 14, { lustre: 0.7, scale: [1, 1, 0.6] });
}

/** Pièce de viande marquée par la grille. */
function steak(s: Shape, x: number, y: number, z: number, a: number): void {
  tour(s, [x, y, z], [[0.15, 0, '#4a1e14'], [0.2, 0.04, '#6e2e1e'], [0.18, 0.09, '#8a402a'], [0, 0.1, '#9a4a30']], 10, { lustre: 0.45, rot: [0, a, 0], scale: [1.25, 1, 0.8] });
  for (let k = -1; k <= 1; k++) tube(s, [x - 0.13 + k * 0.08, y + 0.105, z - 0.1], [x + 0.02 + k * 0.08, y + 0.105, z + 0.1], 0.013, '#2a100c', 0.2, 4);
}

function brasero(d: Deco): void {
  const s = d.s;
  hotte(d, 4);
  // Cuve en fonte à bords rivetés.
  bloc(s, [4, 1.12, 2.22], 2.9, 0.22, 0.08, { color: '#29262c', top: FONTE_CLAIRE, lustre: 0.55 });
  for (const e of [-1.45, 1.45]) bloc(s, [4 + e, 1.14, 2.68], 0.1, 0.26, 0.96, { color: '#29262c', top: FONTE_CLAIRE, lustre: 0.55 });
  for (let k = -6; k <= 6; k++) tour(s, [4 + k * 0.22, 1.12, 2.17], [[0.028, 0, '#7a767e'], [0, 0.022, '#a09ca4']], 6, { lustre: 0.75, rot: [-Math.PI / 2, 0, 0] });
  braises(d.g, 4, 1.13, 2.55, 2.66, 0.46, 34);
  braises(d.g, 4, 1.14, 2.9, 2.6, 0.3, 20);
  for (let g = 0; g < 3; g++) {
    d.move('flicker', [4, 1.18, 2.96 + g * 0.03], (_s, lum) => {
      for (let k = g; k < 10; k += 3) flamme(lum, -1.17 + k * 0.26, 0, bruit(k, 2) * 0.14 - 0.07, 0.3 + bruit(k * 3, 5) * 0.5, 0.11 + bruit(k, 8) * 0.05, (bruit(k, 4) - 0.5) * 0.5);
    });
  }
  for (let k = 0; k < 14; k++) tube(s, [2.66 + k * 0.206, 1.27, 2.24], [2.66 + k * 0.206, 1.27, 3.02], 0.018, '#6a666e', 0.7, 4);
  steak(s, 3.15, 1.29, 2.5, 0.3);
  steak(s, 4.8, 1.29, 2.55, -0.4);
  // Saucisses alignées.
  for (let k = 0; k < 3; k++) {
    const x = 3.8 + k * 0.2;
    courbeTube(s, [[x, 1.33, 2.32], [x + 0.06, 1.34, 2.52], [x, 1.33, 2.72]], (u) => {
      const r = 0.075 * Math.sin(Math.PI * Math.min(0.92, Math.max(0.08, u))) ** 0.35;
      return [r, r];
    }, 7, 7, (p) => fois(rgb('#93402a'), 0.7 + 0.4 * Math.abs(Math.sin(p[2] * 26))), { lustre: 0.6 });
  }
  d.steam(3.2, 1.4, 2.5, 0.8);
  d.lueur(4, 1.5, 2.1, 0.8, '#ff7a24', 0.13);
  casserole(s, [1.15, 1.02, 2.75], 0.34, 0.46, true);
  // Seau de gros sel et huilier.
  tour(s, [6.65, 1.02, 2.7], [[0, 0, '#4a2c1c'], [0.2, 0.01, '#6a4228'], [0.24, 0.3, '#8a5c38'], [0.22, 0.32, '#cfc6b4'], [0, 0.4, '#e0d8c8']], 12);
  tour(s, [7.2, 1.02, 2.65], [[0, 0, '#3a4420'], [0.12, 0.02, '#55662a'], [0.12, 0.28, '#6e8434'], [0.035, 0.4, '#7a9040'], [0.035, 0.52, '#8aa048'], [0, 0.54, LAITON]], 10, { lustre: 0.75 });
  // Poêles pendues de part et d'autre.
  for (const [x, r] of [[0.95, 0.34], [6.95, 0.3]] as const) {
    tube(s, [x, 3.1, 3.3], [x, 2.72, 3.26], 0.03, FONTE_CLAIRE, 0.55, 5);
    // Cul de cuivre tourné vers la salle, cerclé comme il sort du feu.
    tour(s, [x, 2.72 - r, 3.34], [[r, 0, '#d99362'], [r * 0.9, 0.11, '#c07a4e'], [r * 0.8, 0.14, '#7a4430'], [r * 0.55, 0.15, CUIVRE], [r * 0.3, 0.155, '#7a4430'], [0, 0.16, '#b87048']], 14, { lustre: 0.75, rot: [-Math.PI / 2, 0, 0] });
    tour(s, [x, 3.1, 3.3], [[0.05, 0, LAITON], [0, 0.05, '#e0bc70']], 8, { lustre: 0.8 });
  }
  torchon(s, 6.2);
}

// --- Variante 2 : la rôtissoire ------------------------------------------------------

/** Bûche : écorce, puis bois clair cerné sur la tranche tournée vers la salle. */
function buche(s: Shape, x: number, y: number, z: number, r: number): void {
  tour(s, [x, y, z + 0.3], [[r, 0, '#3e2818'], [r * 1.06, 0.3, '#5a3a22'], [r, 0.6, '#4a2e1c'], [r * 0.84, 0.605, '#c89a64'], [r * 0.55, 0.61, '#a87a4a'], [r * 0.3, 0.615, '#d4a870'], [0, 0.62, '#8a5c34']], 9, { rot: [-Math.PI / 2, 0, 0] });
}

function tas(s: Shape, x: number, z: number, rangs: number, r = 0.12): void {
  for (let j = 0; j < rangs; j++)
    for (let k = 0; k < rangs + 1 - j; k++) buche(s, x + (k + j / 2) * r * 2.1, r + j * r * 1.8, z + bruit(k, j) * 0.08, r * (0.9 + bruit(j, k) * 0.18));
}

/** Volaille dorée bridée : corps, deux cuisses et leurs manchons. */
function volaille(m: Shape, x: number): void {
  tour(m, [x - 0.27, 0, 0], [[0, 0, '#8a4216'], [0.13, 0.05, '#a85a1c'], [0.21, 0.2, '#c9762a'], [0.2, 0.36, '#d68a36'], [0.11, 0.5, '#b8661e'], [0, 0.54, '#8a4216']], 10, { lustre: 0.6, rot: [0, 0, -Math.PI / 2] });
  for (const e of [-1, 1]) {
    courbeTube(m, [[x + 0.05, e * 0.13, -0.1], [x + 0.2, e * 0.2, -0.07], [x + 0.29, e * 0.14, -0.02]], (u) => [0.085 * (1 - u * 0.7), 0.075 * (1 - u * 0.7)], 5, 7, (p) => fois(rgb('#c06c22'), 0.85 + bruit(p[0] * 9, p[1] * 9) * 0.3), { lustre: 0.6 });
    m.ball(0.07, { color: '#e8dcc0', pos: [x + 0.3, e * 0.13, -0.02] });
  }
}

/** Âtre en arc de brique, foyer profond, deux broches qui tournent. */
function rotissoire(d: Deco): void {
  const s = d.s;
  const cx = 3.6;
  const cy = 2.35;
  const R = 1.62;
  // Fond du foyer : du rouge sombre en haut à l'orange en bas, coupé en ogive.
  const n = 20;
  nappe(d.g, n, 5, (i, j) => {
    const a = Math.PI * (1 - i / (n - 1));
    const v = j / 4;
    return [cx + Math.cos(a) * R * (j ? 1 : 1), 1.02 + v * (cy - 1.02 + Math.sin(a) * R * 0.82), 3.31];
  }, (p) => {
    const t = (p[1] - 1.02) / 2.2;
    return fois(melange(rgb('#d2540f'), rgb('#1e0c08'), t ** 0.6), 0.85 + bruit(p[0] * 2.5, p[1] * 4) * 0.3);
  }, { dedans: (p) => [p[0], p[1], 4] });
  // Claveaux et piédroits.
  const claveaux = 15;
  for (let k = 0; k < claveaux; k++) {
    const a = Math.PI * ((k + 0.5) / claveaux);
    const rr = R + 0.19;
    bloc(s, [cx - Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.82, 3.2 - (k === 7 ? 0.05 : 0)], 0.34, k === 7 ? 0.5 : 0.39, 0.34, { color: k === 7 ? '#8a7a6a' : BRIQUES[(k * 2) % 5], rot: [0, 0, Math.PI / 2 - a], c: 0.035 });
  }
  for (const e of [-1, 1]) {
    for (let k = 0; k < 6; k++) bloc(s, [cx + e * (R + 0.19), 1.13 + k * 0.232, 3.2], 0.4 - (k % 2) * 0.05, 0.222, 0.34, { color: BRIQUES[(k + (e > 0 ? 2 : 0)) % 5], c: 0.03 });
    // Landiers de fer qui portent les broches.
    tube(s, [cx + e * 1.33, 1.02, 2.66], [cx + e * 1.33, 2.55, 2.66], 0.045, FONTE_CLAIRE, 0.55);
    tour(s, [cx + e * 1.33, 2.55, 2.66], [[0.07, 0, FONTE], [0.09, 0.08, LAITON], [0, 0.16, '#e0bc70']], 8, { lustre: 0.8 });
    for (const y of [2.32, 1.72]) bloc(s, [cx + e * 1.33, y, 2.62], 0.14, 0.09, 0.1, { color: FONTE, top: FONTE_CLAIRE, lustre: 0.55, c: 0.02 });
  }
  bloc(s, [cx, 1.06, 2.66], 2.9, 0.08, 0.62, { color: '#232127', top: FONTE_CLAIRE, lustre: 0.55 });
  braises(d.g, cx, 1.14, 3.05, 2.6, 0.34, 26);
  for (let k = 0; k < 7; k++) flamme(d.g, cx - 1.02 + k * 0.34, 1.14, 3.25, 0.22 + bruit(k, 21) * 0.2, 0.09, (bruit(k, 23) - 0.5) * 0.6);
  d.move('flicker', [cx, 1.14, 3.16], (_s, g) => {
    for (let k = 0; k < 8; k++) flamme(g, -1.2 + k * 0.34, 0, bruit(k, 12) * 0.1, 0.3 + bruit(k * 2, 9) * 0.6, 0.12, (bruit(k, 14) - 0.5) * 0.5);
  });
  for (const [y, dec] of [[2.34, 0], [1.74, 0.22]] as const) {
    d.move('spin', [cx, y, 2.6], (m) => {
      tube(m, [-1.45, 0, 0], [1.45, 0, 0], 0.024, '#b8bcc4', 0.8, 6);
      tube(m, [1.45, 0, 0], [1.56, -0.12, 0], 0.024, '#b8bcc4', 0.8, 5);
      volaille(m, -0.62 + dec);
      volaille(m, 0.36 + dec);
    });
  }
  d.lueur(cx, 1.5, 2.2, 0.8, '#ff7a24', 0.14);
  tas(s, 5.75, 2.02, 3);
  d.ombre(6.2, 2.05, 0.7, 0.3);
  // Serviteur : pelle et tisonnier.
  tube(s, [6.0, 1.02, 3.0], [7.3, 1.02, 3.0], 0.03, FONTE_CLAIRE, 0.55, 5);
  for (let k = 0; k < 3; k++) {
    const x = 6.2 + k * 0.45;
    tube(s, [x, 2.25, 3.3], [x + 0.03, 1.15, 3.2], 0.024, FONTE_CLAIRE, 0.6, 5);
    courbeTube(s, [[x - 0.06, 2.3, 3.3], [x, 2.4, 3.3], [x + 0.06, 2.3, 3.3], [x, 2.22, 3.3]], () => [0.018, 0.018], 10, 5, teinte(LAITON), { ferme: true, lustre: 0.8 });
    if (k === 1) bloc(s, [x + 0.03, 1.15, 3.18], 0.22, 0.26, 0.04, { color: FONTE, top: FONTE_CLAIRE, lustre: 0.6 });
    else tube(s, [x + 0.03, 1.17, 3.2], [x + 0.14, 1.1, 3.16], 0.022, FONTE_CLAIRE, 0.6, 5);
  }
  applique(d, 6.75, 2.85);
}

export const grill: Theme = {
  floor: ['#7e828c', '#888a92', '#54555c'],
  wall: ['#6f4136', '#7a4a3a', '#3a1a14'],
  wallTile: 16,
  bg: '#140c0a',
  flatWall: false,
  ambiance: { brume: '#4c4650', desat: 0.16, fondu: 0.1, ton: '#f8f4f6', haut: 0.35, sol: 0.98 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    mur(s, v === 1 ? [[4, 3.9, 1.6]] : v === 2 ? [[3.6, 4.2, 1.3]] : []);
    pilastre(s, 0.01);
    pilastre(s, 7.99);
    plafond(s, ['#3e2a20', '#6a4a34'], ['#4a3a36', '#2c2224']);
    fourneau(d);
    if (v === 0) boucherie(d);
    else if (v === 1) brasero(d);
    else rotissoire(d);
    // Premier plan, bas : seau à braises ou fagot et hachette.
    if (v === 0) {
      tour(s, [2.4, 0, AVANT], [[0.22, 0, '#232127'], [0.25, 0.04, FONTE], [0.31, 0.36, FONTE_CLAIRE], [0.34, 0.39, '#8b8890'], [0.28, 0.37, '#1a1014']], 14, { lustre: 0.55 });
      for (const y of [0.1, 0.27]) tour(s, [2.4, y, AVANT], [[0.262 + y * 0.18, 0, LAITON], [0.27 + y * 0.19, 0.035, '#d0a860']], 14, { lustre: 0.75 });
      braises(d.g, 2.4, 0.37, AVANT, 0.4, 0.3, 9);
      d.lueur(2.4, AVANT, 0.8, 0.6, '#ff7a24', 0.2);
    } else if (v === 2) {
      tas(s, 1.5, AVANT - 0.1, 2, 0.13);
      tube(s, [2.5, 0.03, AVANT + 0.1], [2.95, 0.36, AVANT], 0.03, '#8a6038', 0.3);
      bloc(s, [2.98, 0.38, AVANT], 0.2, 0.14, 0.07, { color: '#6a707a', top: '#b0b6c0', lustre: 0.8, rot: [0, 0, 0.65] });
    }
  },
};
