// Décor : 2. Poste pâtisserie, émail menthe et rose, laiton et marbre (mode d'emploi en tête
// de themes.ts). Variantes : 0 le tour en marbre sous sa verrière, 1 la vitrine aux gâteaux,
// 2 le four à sole.

import { tube as courbeTube } from './hero-forme';
import {
  AVANT, MUR, bloc, bruit, carreaux, drape, enduit, facade, faces, fois, melange, nappe, rgb, teinte, tour, tube,
} from './decor-outils';
import type { Shape, V3 } from './lowpoly';
import type { Deco, Theme } from './themes';

const MENTHE = '#7fa497';
const ROSE = '#b97f8b';
const LAITON = '#b99250';
const LAITON_CLAIR = '#e2c484';
const CUIVRE = '#b06a48';
const CREME = '#dccdb4';

/** Anneau ou demi-anneau dans le plan du mur (cadres, arcs de laiton). */
function arc(s: Shape, x: number, y: number, z: number, rx: number, ry: number, a0: number, a1: number, r: number, color: string, lustre = 0.8, n = 16): void {
  const pts = Array.from({ length: n / 2 + 3 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / (n / 2 + 2);
    return [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z] as V3;
  });
  courbeTube(s, pts, () => [r, r], n, 6, teinte(color), { lustre });
}

/** Fond en plein cintre (vitrage, gueule de four, niche), peint de bas en haut. */
function cintre(s: Shape, x: number, y0: number, y1: number, rx: number, ry: number, z: number, bas: string, haut: string): void {
  const n = 16;
  const a = rgb(bas);
  const b = rgb(haut);
  const top = y1 + ry;
  nappe(s, n, 5, (i, j) => {
    const t = Math.PI * (1 - i / (n - 1));
    return [x + Math.cos(t) * rx, y0 + (j / 4) * (y1 - y0 + Math.sin(t) * ry), z];
  }, (p) => melange(a, b, (p[1] - y0) / (top - y0)), { dedans: (p) => [p[0], p[1], z + 1] });
}

// --- Fond commun ---------------------------------------------------------------------

function mur(s: Shape): void {
  // Soubassement d'émail menthe, cimaise de laiton, papier rose à larges rayures.
  carreaux(s, 0, 8, 0.9, 2.02, MUR, { tw: 0.4, th: 0.2, colors: ['#6f968a', '#7a9f92', '#668a80'], joint: '#b4b09c', lustre: 0.55, quinconce: true });
  enduit(s, 0, 8, 2.02, 6, MUR, (x, y) => {
    const raie = 0.5 + 0.5 * Math.cos(x * Math.PI * 2.5);
    const c = melange(rgb('#a6737c'), rgb('#b5858a'), Math.min(1, raie * 1.6));
    return fois(c, (0.94 + bruit(x * 2, y * 2) * 0.1) * (1 - 0.3 * Math.min(1, Math.max(0, (y - 3.4) / 1.8))));
  }, 0.2);
  bloc(s, [4, 2.04, 3.34], 8, 0.09, 0.09, { color: '#8e6c38', top: LAITON_CLAIR, lustre: 0.75, c: 0.025 });
  // Frise festonnée, comme une bordure de sucre.
  bloc(s, [4, 4.02, 3.33], 8, 0.16, 0.08, { color: CREME, lustre: 0.2 });
  for (let k = 0; k < 20; k++) {
    const x = 0.2 + k * 0.4;
    tour(s, [x, 3.95, 3.34], [[0.17, 0, '#c8b69c'], [0.13, 0.03, CREME], [0, 0.045, '#e4d8c2']], 10, { rot: [-Math.PI / 2, 0, 0], scale: [1, 1, 1], lustre: 0.2 });
  }
}

/** Plateau de marbre : veines grises et rosées, chant arrondi. */
function marbre(s: Shape): void {
  const prof: [number, number, number][] = [[0.9, 2.13, 0.62], [0.93, 2.07, 0.86], [1.0, 2.07, 1.06], [1.02, 2.11, 1.12], [1.02, 2.5, 1], [1.02, 2.95, 0.94], [1.02, 3.38, 0.86]];
  nappe(s, 57, prof.length, (i, j) => [(i * 8) / 56, prof[j][0], prof[j][1]], (p, _i, j) => {
    const veine = Math.abs(Math.sin(p[0] * 2.6 + p[2] * 3.4 + bruit(p[0] * 2.3, p[2] * 3) * 4.5));
    const c = melange(rgb('#8d828a'), rgb('#cfc4bc'), Math.min(1, veine * 2.2));
    return fois(c, prof[j][2] * (0.94 + bruit(p[0] * 7, p[2] * 7) * 0.1));
  }, { lustre: 0.45, dedans: (p) => [p[0], 0.7, 3] });
}

/** Meuble bas menthe à portes moulurées, boutons de laiton, plinthe rose. */
function meuble(s: Shape): void {
  bloc(s, [4, 0.46, 2.84], 8, 0.88, 1.1, { color: '#557a70', top: '#66897e', c: 0.02 });
  bloc(s, [4, 0.07, 2.25], 8, 0.14, 0.1, { color: '#7e4e5c', top: ROSE, lustre: 0.35, c: 0.03 });
  for (let k = 0; k < 6; k++) {
    const x = 0.667 + k * 1.333;
    facade(s, x, 0.52, 1.18, 0.66, 2.27, k % 3 === 1 ? '#a87682' : MENTHE, 0.45);
    tour(s, [x + (k % 2 ? -0.38 : 0.38), 0.58, 2.24], [[0.022, 0, LAITON], [0.048, 0.035, LAITON], [0.042, 0.065, LAITON_CLAIR], [0, 0.075, LAITON_CLAIR]], 8, { rot: [-Math.PI / 2, 0, 0], lustre: 0.8 });
    bloc(s, [x + 0.667, 0.5, 2.27], 0.08, 0.76, 0.06, { color: CREME, lustre: 0.3, c: 0.02 });
  }
  marbre(s);
}

/** Suspension en cloche de verre rose, liseré de laiton. */
function suspension(d: Deco, x: number): void {
  d.move('sway', [x, 6, 2.1], (m, g) => {
    tube(m, [0, 0, 0], [0, -2.2, 0], 0.016, '#6a5030', 0.7, 4);
    tour(m, [0, -2.62, 0], [[0.46, 0, LAITON_CLAIR], [0.45, 0.04, '#a86474'], [0.34, 0.22, '#bd7a88'], [0.16, 0.34, '#c88a96'], [0.09, 0.38, LAITON], [0.05, 0.46, LAITON_CLAIR], [0, 0.47, LAITON]], 16, { lustre: 0.6 });
    tour(g, [0, -2.68, 0], [[0, 0, '#fff0cc'], [0.14, 0.03, '#ffe0a8'], [0.2, 0.08, '#f4c080']], 10);
  });
}

function etagere(s: Shape, x: number, y: number, w: number): void {
  bloc(s, [x, y, 3.17], w, 0.08, 0.4, { color: '#8a5a48', top: '#b07c60', lustre: 0.35 });
  for (const e of [-1, 1]) {
    const bx = x + e * (w / 2 - 0.16);
    courbeTube(s, [[bx, y - 0.34, 3.35], [bx, y - 0.24, 3.2], [bx, y - 0.04, 3.04]], () => [0.022, 0.022], 6, 5, teinte(LAITON), { lustre: 0.8 });
  }
}

/** Moule à kouglof ou à cannelé, cuivre côtelé. */
function moule(s: Shape, p: V3, r: number): void {
  tour(s, p, [[r * 0.75, 0, '#7a4230'], [r, r * 0.3, CUIVRE], [r * 1.05, r * 1.2, '#c88058'], [r * 1.15, r * 1.3, '#e0a478'], [r * 0.5, r * 1.32, '#6a382a'], [0, r * 1.34, '#c88058']], 16, { lustre: 0.75, cotes: [8, 0.16] });
}

/** Bocal de verre garni, couvercle de laiton. */
function bocal(s: Shape, x: number, y: number, c: string, h: number, z = 3.16): void {
  tour(s, [x, y, z], [[0.11, 0, '#8a9a9c'], [0.15, 0.03, c], [0.15, h * 0.72, c], [0.13, h * 0.8, '#b8c8c8'], [0.09, h * 0.9, '#c8d8d4'], [0.12, h * 0.92, LAITON], [0.11, h, LAITON_CLAIR], [0.03, h + 0.02, LAITON], [0.04, h + 0.07, LAITON_CLAIR], [0, h + 0.08, LAITON]], 10, { lustre: 0.65 });
}

/** Sac de farine : toile affaissée, col noué, étiquette. */
function sac(s: Shape, x: number, y: number, z: number, h: number): void {
  const prof: [number, number, string][] = [[0, 0, '#8a7a5c'], [0.42, 0.04, '#a89674'], [0.46, 0.3, '#bca884'], [0.38, 0.62, '#c4b290'], [0.2, 0.82, '#b4a07c'], [0.13, 0.87, '#8a5a3a'], [0.17, 0.9, '#8a5a3a'], [0.24, 1.02, '#cabb9c'], [0.08, 1.0, '#e0d6c2'], [0, 1.04, '#e8e0d0']];
  tour(s, [x, y, z], prof.map(([r, v, c]) => [r * h, v * h, c]), 14, { cotes: [5, 0.09], scale: [1, 1, 0.82] });
  // Épi de blé sur l'étiquette.
  tour(s, [x, y + h * 0.4, z - h * 0.37], [[0.19 * h, 0, '#7e4450'], [0.17 * h, 0.02, '#a4606c'], [0, 0.025, '#a4606c']], 10, { rot: [-Math.PI / 2, 0, 0] });
  for (let k = 0; k < 3; k++)
    for (const e of [-1, 1]) tour(s, [x + e * 0.035 * h, y + h * (0.32 + k * 0.07), z - h * 0.4], [[0, 0, CREME], [0.025 * h, 0.035 * h, CREME], [0, 0.08 * h, CREME]], 5, { rot: [0, 0, -e * 0.6] });
}

// --- Gâteaux -------------------------------------------------------------------------

/** Présentoir à pied tourné. */
function presentoir(s: Shape, x: number, y: number, z: number, r: number, h = 0.22): void {
  tour(s, [x, y, z], [[r * 0.6, 0, '#8e6c38'], [r * 0.18, 0.05, LAITON], [r * 0.12, h * 0.6, LAITON_CLAIR], [r * 0.3, h - 0.03, LAITON], [r * 1.08, h, CREME], [r * 1.12, h + 0.035, '#e8dcc4'], [0, h + 0.04, '#e8dcc4']], 14, { lustre: 0.7 });
}

/** Étage de gâteau glacé : coulures, rang de perles de crème. */
function etage(s: Shape, x: number, y: number, z: number, r: number, h: number, biscuit: string, glace: string, coulures = true): void {
  tour(s, [x, y, z], [[r * 0.98, 0, biscuit], [r, h * 0.45, biscuit], [r * 0.99, h * 0.5, CREME], [r, h * 0.58, biscuit], [r, h * 0.78, glace], [r * 1.04, h, glace], [r * 0.9, h * 1.08, glace], [0, h * 1.1, glace]], 18, { lustre: 0.5 });
  if (!coulures) return;
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (1.02 + (k / 9) * 0.96);
    const px = x + Math.cos(a) * r * 0.99;
    const pz = z + Math.sin(a) * r * 0.99;
    const l = h * (0.35 + bruit(k, r * 9) * 0.45);
    tour(s, [px, y + h * 0.82 - l, pz], [[0, 0, glace], [0.03, 0.03, glace], [0.022, l, glace], [0, l + 0.03, glace]], 6, { lustre: 0.55 });
  }
}

function fraise(s: Shape, x: number, y: number, z: number, r = 0.07): void {
  tour(s, [x, y, z], [[0, 0, '#7a1c28'], [r * 0.8, r * 0.5, '#b0303a'], [r, r * 1.2, '#c4404a'], [r * 0.6, r * 1.6, '#a82c38'], [0, r * 1.65, '#4a6a34']], 8, { lustre: 0.7 });
}

/** Pièce montée de choux au caramel. */
function croquembouche(s: Shape, x: number, y: number, z: number): void {
  for (let r = 0; r < 6; r++) {
    const R = 0.3 * (1 - r / 6);
    const n = Math.max(1, 9 - r * 2 + (r > 3 ? 1 : 0));
    for (let k = 0; k < n; k++) {
      // Seule la moitié tournée vers la salle est posée.
      const a = Math.PI + (n === 1 ? Math.PI / 2 : (k / (n - 1)) * Math.PI);
      tour(s, [x + Math.cos(a) * R, y + r * 0.125, z + (n === 1 ? 0 : Math.sin(a) * R)], [[0.05, 0, '#9a6830'], [0.092, 0.06, '#c48e48'], [0.07, 0.13, '#b0742e'], [0, 0.15, '#7a4418']], 8, { lustre: 0.6 });
    }
  }
  courbeTube(s, Array.from({ length: 12 }, (_, i) => [x + Math.cos(i * 1.3) * 0.31 * (1 - i / 12), y + 0.05 + i * 0.066, z - Math.abs(Math.sin(i * 1.3)) * 0.34 * (1 - i / 14)] as V3), () => [0.008, 0.008], 24, 4, teinte('#e8b860'), { lustre: 0.8 });
}

/** Religieuse : deux choux glacés et collerette. */
function religieuse(s: Shape, x: number, y: number, z: number, c: string): void {
  tour(s, [x, y, z], [[0.09, 0, '#b07c38'], [0.14, 0.08, '#c49050'], [0.13, 0.13, c], [0.08, 0.18, c], [0, 0.19, c]], 12, { lustre: 0.55 });
  tour(s, [x, y + 0.17, z], [[0.07, 0, CREME], [0.085, 0.02, CREME], [0.07, 0.03, '#b07c38'], [0.085, 0.08, c], [0.05, 0.13, c], [0.015, 0.14, CREME], [0.03, 0.17, CREME], [0, 0.19, CREME]], 10, { lustre: 0.55 });
}

// --- Variante 0 : le tour en marbre --------------------------------------------------

/** Verrière en plein cintre : ciel du soir, toits, croisillons de laiton. */
function verriere(d: Deco, x: number): void {
  const s = d.s;
  cintre(d.g, x, 1.5, 2.75, 0.95, 0.9, 3.34, '#d8947c', '#4a4a72');
  for (let k = 0; k < 5; k++) {
    const px = x - 0.76 + k * 0.38;
    const h = 0.3 + bruit(k, 4) * 0.45;
    faces(d.g, [{ p: [[px - 0.19, 1.5, 3.33], [px + 0.19, 1.5, 3.33], [px + 0.19, 1.5 + h, 3.33], [px - 0.19, 1.5 + h, 3.33]], c: teinte('#4e3a52') }]);
    faces(d.g, [{ p: [[px - 0.04, 1.5 + h * 0.55, 3.32], [px + 0.04, 1.5 + h * 0.55, 3.32], [px + 0.04, 1.6 + h * 0.55, 3.32], [px - 0.04, 1.6 + h * 0.55, 3.32]], c: teinte('#ffd080') }]);
  }
  tour(d.g, [x + 0.42, 3.05, 3.335], [[0.14, 0, '#f4e0b0'], [0.1, 0.004, '#fff0c8'], [0, 0.006, '#fff0c8']], 12, { rot: [-Math.PI / 2, 0, 0] });
  arc(s, x, 2.75, 3.3, 0.99, 0.94, 0, Math.PI, 0.075, CREME, 0.35);
  arc(s, x, 2.75, 3.27, 0.9, 0.85, 0, Math.PI, 0.022, LAITON);
  for (const e of [-1, 1]) bloc(s, [x + e * 0.99, 2.12, 3.3], 0.16, 1.28, 0.14, { color: CREME, lustre: 0.35 });
  bloc(s, [x, 1.48, 3.22], 2.3, 0.11, 0.3, { color: CREME, lustre: 0.35 });
  tube(s, [x, 1.5, 3.28], [x, 3.65, 3.28], 0.024, LAITON, 0.8, 5);
  for (const y of [2.12, 2.75]) tube(s, [x - 0.95, y, 3.28], [x + 0.95, y, 3.28], 0.022, LAITON, 0.8, 5);
  for (const a of [0.79, 2.36]) tube(s, [x, 2.75, 3.28], [x + Math.cos(a) * 0.95, 2.75 + Math.sin(a) * 0.9, 3.28], 0.018, LAITON, 0.8, 4);
  d.lueur(x, 1.0, 1.4, 0.7, '#ffc890', 0.16);
}

function tourDeMarbre(d: Deco): void {
  const s = d.s;
  verriere(d, 4);
  for (const e of [-1, 1]) {
    const cx = 4 + e * 2.45;
    etagere(s, cx, 2.45, 1.9);
    etagere(s, cx, 3.22, 1.9);
    for (let j = 0; j < 4; j++) {
      const x = cx - 0.66 + j * 0.44;
      if ((j + (e > 0 ? 1 : 0)) % 4 === 3) sac(s, x, 3.26, 3.16, 0.36);
      else moule(s, [x, 3.26, 3.16], 0.15 - (j % 2) * 0.025);
      bocal(s, x, 2.49, ['#b06c80', '#c49a52', '#6a9a88', '#7a4c3a'][(j + (e > 0 ? 2 : 0)) % 4], 0.38 + (j % 3) * 0.06);
    }
    // Fouets et cuillères sous l'étagère basse.
    for (let j = 0; j < 3; j++) {
      const x = cx - 0.45 + j * 0.45;
      tube(s, [x, 2.38, 3.25], [x, 2.02, 3.25], 0.022, '#a87c58', 0.3, 5);
      if (j === 1) tour(s, [x, 1.72, 3.25], [[0, 0, '#a87c58'], [0.085, 0.09, '#b88c64'], [0.04, 0.26, '#b88c64'], [0, 0.3, '#a87c58']], 8, { scale: [1, 1, 0.4], lustre: 0.3 });
      else for (let w = 0; w < 3; w++) {
        const rr = 0.085 - w * 0.03;
        courbeTube(s, [[x, 2.03, 3.25], [x - rr, 1.84, 3.25 - w * 0.02], [x, 1.68, 3.25], [x + rr, 1.84, 3.25 - w * 0.02], [x, 2.03, 3.25]], () => [0.007, 0.007], 10, 3, teinte('#a8b0b4'), { lustre: 0.8 });
      }
    }
  }
  // Sur le marbre : farine, pâton, rouleau, œufs, bol.
  tour(s, [3.55, 1.02, 2.55], [[0.5, 0, '#c4b8a4'], [0.28, 0.025, '#d8ceba'], [0.1, 0.07, '#e4dcc8'], [0, 0.085, '#e4dcc8']], 14, { cotes: [7, 0.18], scale: [1, 1, 0.7] });
  tour(s, [3.45, 1.03, 2.55], [[0.16, 0, '#b89668'], [0.24, 0.07, '#d0b080'], [0.17, 0.16, '#dcc090'], [0, 0.19, '#e0c696']], 14, { lustre: 0.25, scale: [1.15, 1, 0.85] });
  tour(s, [3.95, 1.13, 2.4], [[0, 0, '#6a3c24'], [0.035, 0.02, '#8a5434'], [0.03, 0.17, '#8a5434'], [0.09, 0.19, '#a8744a'], [0.095, 0.75, '#b88458'], [0.09, 0.91, '#a8744a'], [0.03, 0.93, '#8a5434'], [0.035, 1.08, '#8a5434'], [0, 1.1, '#6a3c24']], 12, { rot: [0, 0.25, -Math.PI / 2], lustre: 0.35 });
  for (const [x, z] of [[5.25, 2.4], [5.45, 2.52], [5.3, 2.6]]) tour(s, [x, 1.02, z], [[0, 0, '#b08060'], [0.07, 0.035, '#c89878'], [0.075, 0.08, '#d4a684'], [0.045, 0.13, '#d8ac8c'], [0, 0.15, '#d8ac8c']], 10, { lustre: 0.45 });
  tour(s, [2.3, 1.02, 2.7], [[0.14, 0, '#8a949a'], [0.3, 0.09, '#a8b4b8'], [0.38, 0.28, '#bcc8cc'], [0.4, 0.29, '#d8e0e0'], [0.34, 0.27, '#8a949a']], 18, { lustre: 0.8 });
  tour(s, [2.3, 1.2, 2.7], [[0.35, 0, '#d8c8ac'], [0.26, 0.1, '#e4d8c0'], [0.13, 0.18, '#e8dec8'], [0, 0.28, '#ece4d0']], 14, { cotes: [6, 0.2], lustre: 0.35 });
  presentoir(s, 6.5, 1.02, 2.65, 0.34);
  etage(s, 6.5, 1.27, 2.65, 0.31, 0.24, '#6a3c2a', '#4a2418');
  for (let k = 0; k < 5; k++) fraise(s, 6.5 + Math.cos(k * 1.26) * 0.18, 1.53, 2.65 + Math.sin(k * 1.26) * 0.18, 0.055);
  suspension(d, 1.4);
}

// --- Variante 1 : la vitrine ---------------------------------------------------------

function vitrine(d: Deco): void {
  const s = d.s;
  const x = 4;
  // Niche prune, montants de laiton et store à festons.
  cintre(s, x, 1.02, 2.95, 2.2, 0.36, 3.335, '#6a3c4a', '#43232f');
  arc(s, x, 2.95, 3.28, 2.24, 0.4, 0, Math.PI, 0.06, LAITON);
  for (const e of [-1, -0.34, 0.34, 1]) {
    tube(s, [x + e * 2.2, 1.02, 2.44], [x + e * 2.2, 2.98, 2.44], Math.abs(e) === 1 ? 0.045 : 0.022, LAITON, 0.85, 7);
    tour(s, [x + e * 2.2, 2.98, 2.44], [[0.04, 0, LAITON], [0.075, 0.07, LAITON_CLAIR], [0, 0.14, LAITON_CLAIR]], 8, { lustre: 0.85 });
  }
  tube(s, [x - 2.2, 2.98, 2.44], [x + 2.2, 2.98, 2.44], 0.035, LAITON, 0.85, 7);
  drape(s, x, 3.66, 2.9, 4.9, 0.4, { plis: 12, amp: 0.035, colors: ['#a8606c', '#d0c0a8'], rayures: 12, feston: 0.16, pente: 0.32 });
  bloc(s, [x, 3.7, 3.27], 5.1, 0.13, 0.2, { color: '#8e6c38', top: LAITON_CLAIR, lustre: 0.75 });
  // Tablette haute éclairée.
  d.g.box(4.1, 0.05, 0.1, { color: '#ffe8b8', pos: [x, 2.91, 2.86], shade: 0 });
  bloc(s, [x, 2.12, 3.08], 4.3, 0.06, 0.52, { color: '#9ab8b4', top: '#cfdcd4', lustre: 0.8 });
  for (let k = 0; k < 11; k++) {
    const px = x - 1.85 + k * 0.37;
    if (k % 4 === 1) religieuse(s, px, 2.15, 2.98, k > 5 ? '#b86a7c' : '#5a3020');
    else if (k % 4 === 3) {
      // Colonne de macarons.
      for (let m = 0; m < 3; m++) {
        const c = ['#b86a7c', '#7aa488', '#c4944c'][(m + k) % 3];
        tour(s, [px, 2.15 + m * 0.11, 2.98], [[0.09, 0, c], [0.125, 0.03, c], [0.09, 0.045, CREME], [0.125, 0.06, c], [0.07, 0.1, c], [0, 0.105, c]], 10, { lustre: 0.35 });
      }
    } else {
      // Tartelette.
      tour(s, [px, 2.15, 2.98], [[0.11, 0, '#9a6630'], [0.165, 0.08, '#b8823e'], [0.14, 0.09, '#d0a060'], [0.12, 0.075, CREME], [0, 0.09, CREME]], 12, { cotes: [10, 0.07], lustre: 0.3 });
      fraise(s, px, 2.22, 2.98, 0.065);
    }
  }
  // Les grandes pièces sur le marbre.
  presentoir(s, x, 1.02, 2.72, 0.44, 0.14);
  etage(s, x, 1.2, 2.72, 0.42, 0.24, '#c49a6c', '#c8868e');
  etage(s, x, 1.46, 2.72, 0.3, 0.2, '#c49a6c', '#d8cab0');
  etage(s, x, 1.68, 2.72, 0.19, 0.17, '#c49a6c', '#c8868e', false);
  fraise(s, x, 1.87, 2.72, 0.085);
  presentoir(s, x - 1.45, 1.02, 2.72, 0.34, 0.1);
  croquembouche(s, x - 1.45, 1.16, 2.72);
  presentoir(s, x + 1.45, 1.02, 2.72, 0.38, 0.28);
  etage(s, x + 1.45, 1.33, 2.72, 0.33, 0.26, '#5e3424', '#3c1c14');
  for (let k = 0; k < 6; k++) religieuse(s, x + 1.45 + Math.cos(k * 1.05) * 0.21, 1.6, 2.72 + Math.sin(k * 1.05) * 0.21, '#7aa488');
  d.lueur(x, 1.1, 2.3, 0.6, '#ffc890', 0.14);
  // Ardoise à la craie et pile de boîtes sur les côtés.
  bloc(s, [0.85, 2.65, 3.33], 0.9, 1.0, 0.07, { color: '#8a6040', top: '#a87c58', lustre: 0.3 });
  bloc(s, [0.85, 2.65, 3.29], 0.74, 0.84, 0.03, { color: '#283432', c: 0.005 });
  for (let k = 0; k < 4; k++) tube(s, [0.6, 2.9 - k * 0.18, 3.27], [1.1 - bruit(k, 2) * 0.2, 2.9 - k * 0.18, 3.27], 0.012, '#c8c2b0', 0, 4);
  boites(s, 7.2, 1.02, 2.75, 0.8);
  suspension(d, 0.7);
}

/** Boîtes à gâteaux rondes empilées, rubans et nœud. */
function boites(s: Shape, x: number, y: number, z: number, k = 1): void {
  let h = y;
  const tons: [string, string][] = [['#b8737f', '#d8c8ac'], ['#7aa090', '#a85868'], ['#d0c0a4', '#6a9082']];
  tons.forEach(([c, r], j) => {
    const R = (0.42 - j * 0.085) * k;
    const H = (0.22 - j * 0.02) * k;
    const px = x + (j - 1) * 0.03;
    tour(s, [px, h, z], [[R * 0.97, 0, c], [R, H * 0.7, c], [R * 1.07, H * 0.72, r], [R * 1.07, H, r], [R * 0.9, H * 1.04, c], [0, H * 1.08, c]], 20, { lustre: 0.3 });
    bloc(s, [px, h + H * 0.45, z - R], 0.09 * k, H * 0.9, 0.03, { color: r, c: 0.01 });
    h += H * 1.08;
  });
  for (const e of [-1, 1]) courbeTube(s, [[x, h, z], [x + e * 0.14 * k, h + 0.1 * k, z - 0.02], [x + e * 0.18 * k, h + 0.01, z], [x + e * 0.02, h, z]], () => [0.032 * k, 0.014 * k], 10, 5, teinte('#a85868'), { lustre: 0.45, plat: [0, 0, 1] });
}

// --- Variante 2 : le four à sole -----------------------------------------------------

/** Miche dorée, grignes claires. */
function miche(s: Shape, x: number, y: number, z: number, r: number): void {
  tour(s, [x, y, z], [[r * 0.8, 0, '#7a4418'], [r, r * 0.35, '#a86428'], [r * 0.82, r * 0.72, '#c08038'], [0, r * 0.9, '#c88c44']], 12, { lustre: 0.3, scale: [1.3, 1, 0.9] });
  for (const e of [-1, 0, 1]) tube(s, [x + e * r * 0.5 - r * 0.2, y + r * 0.82 - Math.abs(e) * 0.1 * r, z - r * 0.35], [x + e * r * 0.5 + r * 0.2, y + r * 0.9 - Math.abs(e) * 0.1 * r, z], r * 0.07, '#e0b878', 0.2, 4);
}

function four(d: Deco): void {
  const s = d.s;
  const x = 3.75;
  // Corps d'émail rose à dôme, cerclé de laiton.
  bloc(s, [x, 1.73, 3.12], 3.3, 1.42, 0.5, { color: '#8e5662', top: '#a86c78', c: 0.07, lustre: 0.55 });
  tour(s, [x, 2.44, 3.3], [[1.66, 0, '#a86c78'], [1.56, 0.3, '#b47884'], [1.2, 0.62, '#bc828e'], [0.55, 0.84, '#c48c96'], [0.2, 0.9, LAITON], [0.14, 1.02, LAITON_CLAIR], [0, 1.04, LAITON]], 28, { scale: [1, 1, 0.34], lustre: 0.6 });
  for (const y of [1.06, 2.44]) bloc(s, [x, y, 3.08], 3.4, 0.1, 0.62, { color: '#8e6c38', top: LAITON_CLAIR, lustre: 0.8 });
  // Gueule en arc : sole rougeoyante et miches.
  cintre(d.g, x, 1.16, 1.78, 0.98, 0.48, 2.85, '#ee8c2c', '#4a1606');
  arc(s, x, 1.78, 2.83, 1.04, 0.54, 0, Math.PI, 0.085, LAITON);
  for (const e of [-1, 1]) bloc(s, [x + e * 1.04, 1.46, 2.83], 0.17, 0.68, 0.1, { color: '#8e6c38', top: LAITON, lustre: 0.8 });
  bloc(s, [x, 1.15, 2.72], 2.3, 0.08, 0.3, { color: '#3a2a2c', top: '#5a4648', lustre: 0.5 });
  miche(s, x - 0.55, 1.19, 2.76, 0.17);
  miche(s, x, 1.19, 2.78, 0.2);
  miche(s, x + 0.55, 1.19, 2.75, 0.16);
  d.move('flicker', [x, 1.19, 2.84], (_m, g) => {
    for (let k = 0; k < 7; k++) {
      const h = 0.16 + bruit(k, 3) * 0.3;
      tour(g, [-0.72 + k * 0.24, 0, 0], [[0.04, 0, '#ffa030'], [0.085, h * 0.3, '#ffb840'], [0.035, h * 0.7, '#ffd870'], [0, h, '#fff0b0']], 6, { scale: [1, 1, 0.2] });
    }
  });
  // Manomètres.
  for (const e of [-1, 0, 1]) {
    tour(s, [x + e * 0.42, 2.72, 2.8 + Math.abs(e) * 0.03], [[0.13, 0, LAITON], [0.14, 0.05, LAITON_CLAIR], [0.1, 0.055, CREME], [0, 0.06, CREME]], 14, { rot: [-Math.PI / 2, 0, 0], lustre: 0.7 });
    tube(s, [x + e * 0.42, 2.72, 2.72 + Math.abs(e) * 0.03], [x + e * 0.42 + 0.06, 2.77 + e * 0.02, 2.72 + Math.abs(e) * 0.03], 0.012, '#3a2024', 0, 4);
  }
  d.steam(x + 1.3, 3.2, 3.0, 0.8);
  d.lueur(x, 1.3, 2.0, 0.8, '#ff9438', 0.22);
  // Pelle à pain appuyée contre le four.
  tube(s, [1.55, 1.05, 2.5], [1.85, 2.75, 3.1], 0.032, '#9a7048', 0.3, 6);
  tour(s, [1.82, 2.6, 3.0], [[0, 0, '#a87c50'], [0.2, 0.1, '#b88c5c'], [0.22, 0.45, '#c49a68'], [0.1, 0.56, '#b88c5c'], [0, 0.57, '#a87c50']], 12, { scale: [1, 1, 0.12], rot: [0.33, 0, -0.17], lustre: 0.25 });
  // Clayettes à pain.
  for (let r = 0; r < 3; r++) {
    const y = 1.55 + r * 0.6;
    for (const e of [-1, 1]) tube(s, [6.6 + e * 0.85, 1.02, 3.2], [6.6 + e * 0.85, 3.15, 3.2], 0.028, LAITON, 0.8, 5);
    for (const z of [2.98, 3.28]) tube(s, [5.75, y, z], [7.45, y, z], 0.022, LAITON, 0.8, 5);
    for (let k = 0; k < 3; k++) {
      const px = 6.1 + k * 0.5;
      if (r === 1) courbeTube(s, [[px - 0.14, y + 0.06, 3.22], [px, y + 0.34, 3.14], [px + 0.14, y + 0.66 - 0.5, 3.05]], (u) => [0.075 * Math.sin(Math.PI * (0.08 + u * 0.84)) ** 0.5, 0.065], 7, 7, (p) => fois(rgb('#b07030'), 0.8 + 0.45 * Math.abs(Math.sin(p[1] * 26 + p[0] * 9))), { lustre: 0.3 });
      else miche(s, px, y + 0.02, 3.14, 0.17);
    }
  }
  sac(s, 0.75, 1.02, 2.75, 0.72);
  suspension(d, 6.55);
}

export const patisserie: Theme = {
  floor: ['#b79098', '#8aa59c', '#6a585c'],
  wall: ['#b5858a', '#a6737c', '#d8b4b8'],
  wallTile: 8,
  bg: '#2a1a20',
  flatWall: false,
  ambiance: { brume: '#7a525c', desat: 0.14, fondu: 0.1, ton: '#fff6f2', haut: 0.4, sol: 0.84 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    mur(s);
    meuble(s);
    if (v === 0) tourDeMarbre(d);
    else if (v === 1) vitrine(d);
    else four(d);
    // Premier plan, bas.
    if (v === 0) {
      sac(s, 2.55, 0, AVANT, 0.58);
      sac(s, 3.1, 0, AVANT - 0.15, 0.4);
    } else if (v === 2) boites(s, 5.6, 0, AVANT, 0.9);
  },
};
