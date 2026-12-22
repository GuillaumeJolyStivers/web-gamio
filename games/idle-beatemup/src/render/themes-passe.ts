// Décor : 3. La Passe, le passe-plat en inox ouvert sur la salle (mode d'emploi en tête de
// themes.ts). Variantes : 0 et 1 le passe (lampes chauffantes, rail à bons, piles
// d'assiettes, salle et lustre), 2 la porte battante entre la cave et le bar à casseroles.

import { tube as courbeTube } from './hero-forme';
import {
  AVANT, MUR, bloc, brosse, bruit, carreaux, drape, faces, fois, melange, nappe, panneau, rgb, teinte, tour, tube,
} from './decor-outils';
import { Shape, type V3 } from './lowpoly';
import { plafond } from './themes-grill';
import type { Deco, Theme } from './themes';

const INOX = '#8e9aa4';
const INOX_CLAIR = '#c4ced6';
const INOX_SOMBRE = '#535d68';
const LAITON = '#b08c4c';
const LAITON_CLAIR = '#dcbc78';
const ASSIETTE = '#cfcabe';

// --- Vaisselle et accessoires --------------------------------------------------------

/** Pile d'assiettes à aile, chacune détachée de la suivante par son ombre. */
function assiettes(s: Shape, x: number, y: number, z: number, n: number, r = 0.29, seg = 10): number {
  const prof: [number, number, string][] = [[0, 0, '#6a6660']];
  for (let k = 0; k < n; k++) {
    const h = k * 0.045;
    const e = bruit(k, x) * 0.012;
    prof.push([r * 0.64 + e, h + 0.008, '#77726a'], [r + e, h + 0.042, '#dcd8cc']);
  }
  const h = n * 0.045;
  prof.push([r * 0.7, h - 0.006, '#b4453c'], [r * 0.62, h - 0.012, ASSIETTE], [0, h - 0.016, '#d8d4c8']);
  tour(s, [x, y, z], prof, seg, { lustre: 0.6 });
  return y + h;
}

/** Cloche d'inox et son bouton, sur une assiette. */
function cloche(s: Shape, x: number, y: number, z: number, r = 0.27): void {
  assiettes(s, x, y, z, 1, r * 1.22);
  tour(s, [x, y + 0.035, z], [[r, 0, INOX_CLAIR], [r * 1.02, 0.03, INOX_SOMBRE], [r * 0.95, r * 0.45, INOX], [r * 0.7, r * 0.78, '#a8b4be'], [r * 0.3, r * 0.94, INOX_CLAIR], [0.035, r * 0.98, LAITON], [0.06, r * 1.12, LAITON_CLAIR], [0, r * 1.2, LAITON]], 12, { lustre: 0.85 });
}

/** Assiette dressée : purée en dôme, garniture et trait de sauce. */
function plat(s: Shape, x: number, y: number, z: number, c: string, k: number): void {
  assiettes(s, x, y, z, 1, 0.3);
  tour(s, [x - 0.04, y + 0.03, z], [[0.14, 0, '#b89c5c'], [0.11, 0.06, '#d0b474'], [0, 0.1, '#dcc488']], 10, { lustre: 0.3, cotes: [4, 0.12] });
  for (let j = 0; j < 3; j++) tour(s, [x + 0.08 + j * 0.035, y + 0.035, z - 0.08 + j * 0.06], [[0, 0, c], [0.065, 0.04, c], [0.03, 0.09, c], [0, 0.095, c]], 7, { lustre: 0.55, rot: [0, 0, -0.5 - j * 0.2] });
  courbeTube(s, [[x - 0.2, y + 0.04, z - 0.04], [x - 0.08, y + 0.04, z - 0.18], [x + 0.14 + k * 0.01, y + 0.04, z - 0.14]], (u) => [0.018 * (1 - u * 0.6), 0.008], 8, 4, teinte('#6a2a1c'), { lustre: 0.6 });
}

/** Lampe chauffante : col articulé, dôme d'inox, ampoule orange. */
function chauffante(d: Deco, x: number, z = 2.6): void {
  const s = d.s;
  tube(s, [x, 3.32, 3.2], [x, 3.02, z], 0.022, INOX_SOMBRE, 0.75, 5);
  tube(s, [x, 3.02, z], [x, 2.74, z], 0.026, INOX, 0.85, 6);
  tour(s, [x, 2.4, z], [[0.33, 0, INOX_CLAIR], [0.34, 0.03, INOX], [0.29, 0.14, '#7a4434'], [0.2, 0.26, '#8e5440'], [0.08, 0.32, LAITON], [0.05, 0.38, LAITON_CLAIR], [0, 0.39, LAITON]], 12, { lustre: 0.8 });
  tour(d.g, [x, 2.34, z], [[0, 0, '#ffc868'], [0.16, 0.025, '#ffa038'], [0.27, 0.07, '#e8641c']], 10);
  d.lueur(x, 1.7, 0.75, 0.5, '#ff8a30', 0.16);
}

// --- La salle derrière le passe ------------------------------------------------------

/** Allure d'un convive : carrure, taille, inclinaison, coiffure, couleurs, geste. */
interface Allure {
  large: number;
  haut: number;
  penche: number;
  coiffure: number;
  habit: string;
  cheveux: string;
  peau: string;
  trinque: boolean;
}

const HABITS = ['#5a2e52', '#2c4470', '#6a3420', '#2a5a48', '#80642c', '#70707a', '#8a3440', '#c0b49c'];
const CHEVEUX = ['#2a1810', '#6a3c1c', '#b08840', '#8c8680', '#8a3418', '#16121a'];
const PEAUX = ['#a8765c', '#8a5a44', '#c09070', '#6e4434'];

function allure(k: number): Allure {
  const h = (n: number) => bruit(k * 2.31 + n * 7.7, n * 3.13 + k * 0.57);
  const pris = (n: number, max: number) => Math.floor(h(n) * 997) % max;
  return {
    large: 0.82 + h(1) * 0.42,
    haut: (h(2) - 0.5) * 0.34,
    penche: (h(3) - 0.5) * 0.34,
    coiffure: pris(4, 5),
    habit: HABITS[pris(5, HABITS.length)],
    cheveux: CHEVEUX[pris(6, CHEVEUX.length)],
    peau: PEAUX[pris(7, PEAUX.length)],
    trinque: h(8) > 0.62,
  };
}

/** Convive vu de loin : buste, tête, coiffure (courte, chignon, longue, crâne nu, béret). */
function convive(g: Shape, x: number, z: number, a: Allure, sens: number): void {
  const l = a.large;
  const y = 0.7 + a.haut * 0.6;
  tour(g, [x, y, z], [[0.2 * l, 0, a.habit], [0.26 * l, 0.45, a.habit], [0.34 * l, 0.76, a.habit], [0.24 * l, 0.95, a.habit], [0.09, 1.02, a.peau], [0, 1.03, a.peau]], 8, { scale: [1, 1, 0.6], rot: [0, 0, a.penche] });
  const hx = x - Math.sin(a.penche) * 1.14;
  const hy = y + 1.02 * Math.cos(a.penche);
  const calotte = a.coiffure === 3 ? a.peau : a.cheveux;
  tour(g, [hx, hy, z], [[0, 0, a.peau], [0.13, 0.07, a.peau], [0.17, 0.19, a.peau], [0.18, 0.27, calotte], [0.13, 0.37, calotte], [0, 0.4, calotte]], 8, { rot: [0, 0, a.penche] });
  if (a.coiffure === 1) g.ball(0.18, { color: a.cheveux, pos: [hx - sens * 0.04, hy + 0.44, z], shade: 0.3 });
  else if (a.coiffure === 2) tour(g, [hx, hy - 0.14, z + 0.06], [[0, 0, a.cheveux], [0.24, 0.08, a.cheveux], [0.22, 0.38, a.cheveux], [0.14, 0.54, a.cheveux], [0, 0.58, a.cheveux]], 9, { scale: [1, 1, 0.6] });
  else if (a.coiffure === 4) tour(g, [hx + sens * 0.04, hy + 0.34, z], [[0.19, 0, '#8a3040'], [0.23, 0.05, '#a03c4c'], [0.05, 0.12, '#8a3040'], [0, 0.14, '#8a3040']], 9, { rot: [0, 0, a.penche - sens * 0.2] });
  if (a.trinque) {
    const main: V3 = [x - sens * 0.56, 1.56 + a.haut * 0.4, z - 0.3];
    courbeTube(g, [[x - sens * 0.22 * l, y + 0.8, z - 0.1], [x - sens * 0.46, y + 0.54, z - 0.25], main], () => [0.065, 0.065], 6, 5, teinte(a.habit));
    tour(g, main, [[0.07, 0, a.peau], [0.015, 0.04, '#d8e0e4'], [0.015, 0.14, '#d8e0e4'], [0.08, 0.2, '#b03448'], [0.07, 0.31, '#d8e0e4']], 7);
  }
}

function table(g: Shape, x: number, seed: number): void {
  const z = 5.0;
  for (const e of [-1, 1]) {
    // Une chaise reste parfois vide : toutes les tables ne sont pas pleines.
    if (bruit(seed * 5.3, e * 2.9 + 4) < 0.14) continue;
    convive(g, x + e * (0.76 + bruit(seed, e + 6) * 0.2), z + 0.1 + bruit(seed + e, 9) * 0.3, allure(seed * 2 + (e > 0 ? 1 : 0)), e);
  }
  // Nappe tombante à plis, puis bougie et verres.
  tour(g, [x, 0.3, z], [[0.62, 0, '#8a6c66'], [0.58, 0.4, '#a08478'], [0.66, 0.8, '#b8a090'], [0.62, 0.84, '#ccb6a2'], [0, 0.85, '#c8b09c']], 14, { cotes: [7, 0.1] });
  tour(g, [x, 1.15, z - 0.1], [[0.07, 0, '#8a6c30'], [0.025, 0.04, '#b89448'], [0.03, 0.2, '#d8cbb0'], [0, 0.21, '#d8cbb0']], 8);
  tour(g, [x, 1.37, z - 0.1], [[0, 0, '#ff8a20'], [0.04, 0.04, '#ffb840'], [0.02, 0.1, '#ffe8a0'], [0, 0.14, '#fff4c8']], 7);
  for (const e of [-1, 1]) tour(g, [x + e * 0.3, 1.15, z - 0.2], [[0.06, 0, '#8a98a4'], [0.012, 0.02, '#a8b8c0'], [0.012, 0.11, '#a8b8c0'], [0.07, 0.17, '#8a2838'], [0.065, 0.26, '#c0ccd4']], 8);
}

/** Fond de salle : tenture et lambris (aussi derrière la porte, vu de biais). */
function tenture(g: Shape): void {
  // Fond peint : bordeaux, plus chaud autour des appliques.
  nappe(g, 33, 9, (a, b) => [a / 4, 0.4 + (b / 8) * 3.4, 6], (p) => {
    let halo = 0;
    for (const x of [1.3, 4, 6.7]) halo = Math.max(halo, Math.exp(-(((p[0] - x) / 0.55) ** 2 + ((p[1] - 2.55) / 0.6) ** 2)));
    const c = melange(rgb('#2a0c14'), rgb('#4e1a22'), (p[1] - 0.4) / 3);
    return melange(fois(c, 0.85 + 0.3 * Math.abs(Math.sin(p[0] * 7.5))), rgb('#a8582c'), halo * 0.7);
  }, { dedans: (p) => [p[0], p[1], 7] });
  bloc(g, [4, 0.62, 5.9], 8, 1.25, 0.08, { color: '#24120c', top: '#3c2014' });
  bloc(g, [4, 1.27, 5.86], 8, 0.07, 0.1, { color: '#6a4a24', top: '#a08040' });
}

/** Salle : tenture, appliques et tables. */
function salle(d: Deco, i: number): void {
  const g = d.g;
  const v = i % 3;
  tenture(g);
  for (const x of [1.3, 4, 6.7]) {
    courbeTube(g, [[x, 2.25, 5.95], [x, 2.28, 5.8], [x, 2.44, 5.76]], () => [0.025, 0.025], 6, 5, teinte('#a08040'));
    tour(g, [x, 2.44, 5.76], [[0.06, 0, '#ffb060'], [0.15, 0.16, '#ffdc98'], [0.11, 0.21, '#d89050']], 10);
  }
  // La salle est peinte à part, puis fondue dans la pénombre : un flou de profondeur.
  const fond = new Shape(false);
  table(fond, 2.35 + v * 0.4, i * 3 + 1);
  table(fond, 5.75 + v * 0.3, i * 3 + 8);
  const ombre = rgb('#3a1620');
  fond.peindre((_x, y, _z, _a, _b, _c, c) => {
    const k = 0.3 + 0.16 * Math.max(0, 1 - y / 1.8);
    for (let j = 0; j < 3; j++) c[j] = (c[j] + (ombre[j] - c[j]) * k) * 0.88;
  });
  g.append(fond);
}

/** Lustre à six bougies, au-dessus de la salle. */
function lustre(d: Deco, x: number): void {
  d.move('sway', [x, 4.1, 4.5], (s, g) => {
    tube(s, [0, 0, 0], [0, -1.35, 0], 0.018, '#7a6030', 0.7, 4);
    tour(s, [0, -1.75, 0], [[0, 0, LAITON], [0.12, 0.08, LAITON_CLAIR], [0.05, 0.2, LAITON], [0.09, 0.3, LAITON_CLAIR], [0, 0.42, LAITON]], 10, { lustre: 0.85 });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      const px = Math.cos(a) * 0.62;
      const pz = Math.sin(a) * 0.45;
      courbeTube(s, [[0, -1.62, 0], [px * 0.6, -1.84, pz * 0.6], [px, -1.62, pz]], () => [0.018, 0.018], 7, 4, teinte(LAITON), { lustre: 0.85 });
      tour(s, [px, -1.63, pz], [[0.07, 0, LAITON], [0.02, 0.02, LAITON], [0.025, 0.12, '#dccdb0'], [0, 0.13, '#dccdb0']], 7);
      tour(g, [px, -1.49, pz], [[0, 0, '#ff9a2a'], [0.035, 0.035, '#ffc050'], [0, 0.11, '#fff0b8']], 6);
    }
  });
}

// --- Le mur et le meuble -------------------------------------------------------------

/** Meuble inox : porte coulissante, tiroirs, étagère de casseroles. */
function meuble(s: Shape): void {
  bloc(s, [4, 0.47, 2.95], 8, 0.82, 0.9, { color: '#2e343c', c: 0.02 });
  for (let k = 0; k < 4; k++) {
    const x = 1 + k * 2;
    if (k % 2 === 0) {
      // Deux tiroirs à poignée barre.
      for (const y of [0.3, 0.66]) {
        bloc(s, [x, y, 2.42], 1.84, 0.32, 0.16, { color: INOX_SOMBRE, top: INOX, c: 0.035, lustre: 0.7 });
        tube(s, [x - 0.45, y + 0.07, 2.29], [x + 0.45, y + 0.07, 2.29], 0.024, INOX_CLAIR, 0.85, 6);
      }
    } else {
      // Niche ouverte : bacs et faitouts rangés.
      bloc(s, [x, 0.47, 2.5], 1.84, 0.05, 0.5, { color: INOX, top: INOX_CLAIR, lustre: 0.75 });
      for (const [dx, y, r, h] of [[-0.55, 0.5, 0.25, 0.24], [0.05, 0.5, 0.2, 0.19], [0.58, 0.5, 0.23, 0.29], [-0.3, 0.1, 0.3, 0.2], [0.45, 0.1, 0.27, 0.25]]) {
        tour(s, [x + dx, y, 2.5], [[r * 0.9, 0, '#4a545e'], [r, 0.04, INOX_SOMBRE], [r, h, INOX], [r * 1.1, h + 0.025, INOX_CLAIR], [0, h + 0.03, '#5a646e']], 9, { lustre: 0.8 });
      }
    }
    bloc(s, [x + 1, 0.47, 2.34], 0.09, 0.82, 0.14, { color: INOX_SOMBRE, top: INOX, lustre: 0.7 });
  }
  for (let k = 0; k <= 8; k += 2) tour(s, [Math.min(7.95, Math.max(0.05, k)), 0, 2.36], [[0.05, 0, '#3a424a'], [0.06, 0.07, INOX]], 8, { lustre: 0.7 });
  // Plan de travail brossé, nez arrondi.
  for (let k = 0; k < 4; k++) bloc(s, [1 + k * 2, 0.97, 2.74], 1.995, 0.1, 1.3, { color: '#7a858f', top: '#98a4ae', c: 0.04, lustre: 0.75 });
}

/** Cadre du passe : bandeau d'inox riveté, faïence sombre, montants. */
function encadrement(s: Shape): void {
  brosse(s, 0, 8, 3.16, 3.72, 3.36, '#76828c', 0.75);
  carreaux(s, 0, 8, 3.72, 6, MUR, { tw: 0.5, th: 0.25, colors: ['#2e4448', '#33494e', '#293e43'], joint: '#66716e', lustre: 0.55, quinconce: true });
  for (const y of [3.17, 3.72]) bloc(s, [4, y, 3.31], 8, 0.09, 0.16, { color: INOX_SOMBRE, top: INOX_CLAIR, lustre: 0.8, c: 0.025 });
  for (let k = 0; k < 16; k++) tour(s, [0.25 + k * 0.5, 3.63, 3.35], [[0.026, 0, INOX], [0, 0.022, INOX_CLAIR]], 6, { rot: [-Math.PI / 2, 0, 0], lustre: 0.8 });
  for (const x of [0.16, 7.84]) {
    brosse(s, x - 0.16, x + 0.16, 0.95, 3.16, 3.3, INOX, 0.8);
    bloc(s, [x, 1.1, 3.28], 0.4, 0.16, 0.14, { color: INOX_SOMBRE, top: INOX_CLAIR, lustre: 0.8 });
    bloc(s, [x, 3.02, 3.28], 0.4, 0.16, 0.14, { color: INOX_SOMBRE, top: INOX_CLAIR, lustre: 0.8 });
  }
}

/** Rail à bons : quelques tickets écrits, pincés, qui volettent. */
function rail(d: Deco, seg: number): void {
  const s = d.s;
  tube(s, [0.3, 3.05, 3.18], [7.7, 3.05, 3.18], 0.032, INOX_CLAIR, 0.85, 6);
  for (const x of [0.5, 4, 7.5]) tube(s, [x, 3.05, 3.18], [x, 3.16, 3.3], 0.022, INOX_SOMBRE, 0.7, 4);
  const tickets = (m: Shape, x: number, k: number) => {
    const h = 0.4 + bruit(k, seg) * 0.2;
    const a = (bruit(seg, k) - 0.5) * 0.16;
    const haut = teinte('#d8d0bc');
    faces(m, [{ p: [[x - 0.13 + a * h, -h, 0], [x + 0.13 + a * h, -h, 0], [x + 0.13, 0, 0], [x - 0.13, 0, 0]], c: [fois(haut, 0.86), fois(haut, 0.9), haut, haut] }]);
    for (let j = 0; j < 4; j++) {
      const y = -0.09 - j * 0.07;
      if (y > -h + 0.04) faces(m, [{ p: [[x - 0.09, y - 0.018, -0.004], [x + 0.08 - (j % 3) * 0.03, y - 0.018, -0.004], [x + 0.08 - (j % 3) * 0.03, y, -0.004], [x - 0.09, y, -0.004]], c: teinte(j ? '#5a4a48' : '#a8362c') }]);
    }
    bloc(m, [x, 0, -0.01], 0.09, 0.1, 0.06, { color: k % 2 ? '#8e3830' : '#38506a', c: 0.015, lustre: 0.5 });
  };
  d.move('flutter', [4, 3.05, 3.12], (m) => {
    for (const [x, k] of [[-2.75, 1], [-2.4, 2], [-0.55, 3], [1.0, 4], [1.32, 5], [2.9, 6]]) tickets(m, x, k);
  });
}

function passePlat(d: Deco, i: number): void {
  const s = d.s;
  const v = i % 3;
  salle(d, i);
  rail(d, i);
  chauffante(d, 2.05);
  chauffante(d, 5.95);
  // Sous les lampes : assiettes dressées prêtes à partir.
  plat(s, 1.75, 1.02, 2.42, v ? '#a8443a' : '#4f7a34', i);
  plat(s, 2.45, 1.02, 2.68, '#c0782c', i + 1);
  cloche(s, 5.95, 1.02, 2.55);
  if (v === 0) {
    assiettes(s, 0.75, 1.02, 2.8, 9);
    plat(s, 5.15, 1.02, 2.4, '#4f7a34', 2);
    // Pics à bons : la soirée a été longue.
    tour(s, [6.95, 1.02, 2.7], [[0.14, 0, INOX_SOMBRE], [0.12, 0.04, INOX_CLAIR], [0, 0.05, INOX]], 12, { lustre: 0.8 });
    tube(s, [6.95, 1.06, 2.7], [6.95, 1.5, 2.7], 0.012, INOX_CLAIR, 0.85, 4);
    for (let k = 0; k < 6; k++) bloc(s, [6.95, 1.1 + k * 0.028, 2.7], 0.24, 0.012, 0.28, { color: k % 3 ? '#d8d0bc' : '#d0b86c', rot: [0, k * 0.7, 0.05], c: 0.004 });
  } else {
    lustre(d, 4.05);
    cloche(s, 4.5, 1.02, 2.5, 0.23);
    assiettes(s, 7.2, 1.02, 2.8, 6);
    assiettes(s, 0.7, 1.02, 2.85, 4, 0.24);
    // Sonnette du passe.
    tour(s, [3.45, 1.02, 2.3], [[0.2, 0, '#33261c'], [0.19, 0.04, '#4a3424'], [0.16, 0.05, LAITON], [0.14, 0.12, LAITON_CLAIR], [0.07, 0.17, LAITON], [0.025, 0.18, INOX_SOMBRE], [0.05, 0.22, INOX_CLAIR], [0, 0.24, INOX]], 14, { lustre: 0.85 });
  }
  d.steam(1.85, 1.2, 2.45, 0.55);
}

// --- La porte battante ---------------------------------------------------------------

/** Battant de bois gainé d'inox, hublot cerclé de laiton. */
function battant(d: Deco, x: number, sens: number): void {
  const s = d.s;
  bloc(s, [x, 1.56, 3.32], 1.22, 3.08, 0.1, { color: '#54302a', top: '#7a4a38', c: 0.04, lustre: 0.35 });
  for (const [y, h] of [[1.36, 0.66], [0.48, 0.7]] as const) {
    brosse(s, x - 0.52, x + 0.52, y - h / 2, y + h / 2, 3.25, y < 1 ? '#7c8892' : '#687078', 0.8);
    for (const e of [-1, 1]) for (const f of [-1, 1]) tour(s, [x + e * 0.45, y + f * (h / 2 - 0.08), 3.235], [[0.028, 0, INOX_SOMBRE], [0, 0.022, INOX_CLAIR]], 6, { rot: [-Math.PI / 2, 0, 0], lustre: 0.85 });
  }
  // Hublot : on devine la salle et sa lumière.
  tour(s, [x, 2.34, 3.27], [[0.4, 0, '#8a6c38'], [0.38, 0.05, LAITON_CLAIR], [0.3, 0.07, LAITON], [0.28, 0.02, '#6a5028']], 20, { rot: [-Math.PI / 2, 0, 0], lustre: 0.85 });
  tour(d.g, [x, 2.34, 3.23], [[0.29, 0, '#7a2c20'], [0.17, 0.004, '#d88c44'], [0, 0.006, '#ffd088']], 20, { rot: [-Math.PI / 2, 0, 0] });
  courbeTube(d.g, [[x - 0.2, 2.4, 3.21], [x - 0.13, 2.53, 3.21], [x, 2.58, 3.21]], (u) => [0.022 * Math.sin(Math.PI * (0.1 + u * 0.8)), 0.006], 8, 4, teinte('#f4e4c8'));
  tube(s, [x - sens * 0.46, 1.5, 3.17], [x - sens * 0.46, 1.95, 3.17], 0.035, LAITON, 0.85, 7);
  for (const y of [1.53, 1.92]) tube(s, [x - sens * 0.46, y, 3.17], [x - sens * 0.46, y, 3.28], 0.025, LAITON, 0.8, 5);
  d.lueur(x, 1.6, 0.6, 0.45, '#ffb060', 0.14);
}

function bouteille(s: Shape, x: number, y: number, z: number, c: string): void {
  tour(s, [x, y, z], [[0.095, 0, '#141a14'], [0.1, 0.25, c], [0.035, 0.34, c], [0.032, 0.42, c], [0.042, 0.425, LAITON], [0, 0.47, LAITON_CLAIR]], 6, { lustre: 0.7 });
  tour(s, [x, y + 0.08, z], [[0.104, 0, '#c4b89c'], [0.104, 0.12, '#d4c8ac']], 6);
}

function porte(d: Deco): void {
  const s = d.s;
  tenture(d.g);
  carreaux(s, 0, 8, 0.95, 3.16, MUR + 0.04, { tw: 0.4, th: 0.2, colors: ['#8d9590', '#96a099', '#858e89'], joint: '#565e5c', lustre: 0.55, quinconce: true });
  // Chambranle d'inox et enseigne.
  for (const x of [3.55, 6.25]) brosse(s, x - 0.13, x + 0.13, 0, 3.16, 3.24, INOX, 0.8);
  bloc(s, [4.9, 3.14, 3.22], 2.96, 0.16, 0.18, { color: INOX_SOMBRE, top: INOX_CLAIR, lustre: 0.8 });
  battant(d, 4.27, -1);
  battant(d, 5.53, 1);
  // Cave : casiers de bois et bouteilles.
  for (const e of [0.42, 2.98]) bloc(s, [e, 2.0, 3.2], 0.12, 1.96, 0.36, { color: '#4a2c1c', top: '#74482c', lustre: 0.3 });
  for (let r = 0; r < 3; r++) {
    const y = 1.3 + r * 0.6;
    bloc(s, [1.7, y, 3.18], 2.68, 0.08, 0.42, { color: '#5a3622', top: '#8a5c38', lustre: 0.35 });
    for (let k = 0; k < 8; k++) if ((k + r * 3) % 11 !== 5) bouteille(s, 0.66 + k * 0.3, y + 0.04, 3.16, ['#2a4c32', '#5a1c28', '#2a4c32', '#6a4a1c'][(k * 3 + r) % 4]);
  }
  // Barre à casseroles et ardoise des réservations.
  tube(s, [6.55, 2.95, 3.16], [7.6, 2.95, 3.16], 0.026, INOX_CLAIR, 0.85, 5);
  for (const [x, r] of [[6.8, 0.22], [7.36, 0.17]]) {
    tube(s, [x, 2.94, 3.16], [x, 2.6, 3.22], 0.025, INOX_SOMBRE, 0.7, 5);
    tour(s, [x, 2.6 - r, 3.34], [[r, 0, '#d09468'], [r * 0.9, 0.12, '#b4704a'], [r * 0.75, 0.15, '#7a4430'], [r * 0.4, 0.155, '#a86440'], [0, 0.16, '#b87048']], 14, { rot: [-Math.PI / 2, 0, 0], lustre: 0.75 });
  }
  bloc(s, [7.05, 1.6, 3.32], 0.92, 0.78, 0.07, { color: '#6a4630', top: '#8a6440', lustre: 0.3 });
  bloc(s, [7.05, 1.6, 3.28], 0.76, 0.62, 0.03, { color: '#263230', c: 0.005 });
  for (let k = 0; k < 4; k++) tube(s, [6.78, 1.8 - k * 0.14, 3.26], [7.34 - bruit(k, 5) * 0.2, 1.8 - k * 0.14, 3.26], 0.01, '#c4beac', 0, 4);
  // Sur le plan : assiettes propres et torchon.
  assiettes(s, 1.0, 1.02, 2.6, 7);
  assiettes(s, 1.65, 1.02, 2.75, 4, 0.26);
  drape(s, 7.1, 1.04, 2.07, 0.42, 0.45, { plis: 2, amp: 0.025, colors: ['#c4bca8', '#98463c'], rayures: 5 });
  brosse(s, 0, 8, 3.16, 3.72, 3.36, '#76828c', 0.75);
  carreaux(s, 0, 8, 3.72, 6, MUR, { tw: 0.5, th: 0.25, colors: ['#2e4448', '#33494e', '#293e43'], joint: '#66716e', lustre: 0.55, quinconce: true });
  for (const y of [3.17, 3.72]) bloc(s, [4, y, 3.31], 8, 0.09, 0.16, { color: INOX_SOMBRE, top: INOX_CLAIR, lustre: 0.8, c: 0.025 });
  chauffante(d, 2.2, 2.7);
  // Plinthe sous le meuble, visible derrière les pieds.
  panneau(s, 4, 0.47, MUR, 8, 0.95, teinte('#2a3036'));
}

export const passe: Theme = {
  floor: ['#7d868c', '#959da0', '#535a60'],
  wall: ['#8a949c', '#7d868e', '#4a5258'],
  wallTile: 8,
  bg: '#101418',
  flatWall: false,
  ambiance: { brume: '#38404a', desat: 0.1, fondu: 0.08, ton: '#fff6ee', haut: 0.45, sol: 0.86 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    meuble(s);
    plafond(s, ['#3c444c', '#7c8892'], ['#27383c', '#1a2428']);
    if (v === 2) porte(d);
    else {
      encadrement(s);
      passePlat(d, i);
    }
    // Premier plan : la vaisselle sale du service.
    if (v === 1) {
      assiettes(s, 2.75, 0, AVANT, 8, 0.34);
      assiettes(s, 3.4, 0, AVANT - 0.1, 3, 0.3);
      tour(s, [3.4, 0.14, AVANT - 0.1], [[0.16, 0, '#7a3020'], [0.1, 0.025, '#9a4430'], [0, 0.03, '#a85038']], 9, { lustre: 0.7, scale: [1.2, 1, 0.8] });
      tube(s, [3.3, 0.17, AVANT - 0.2], [3.85, 0.3, AVANT - 0.05], 0.022, INOX_CLAIR, 0.85, 5);
    }
  },
};
