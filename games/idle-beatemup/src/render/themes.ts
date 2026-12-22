// Décors des postes. UN THÈME = UNE FICHE (couleurs du sol et du mur, fond) + UNE
// FONCTION `build` qui habille un segment de couloir. Pour un nouveau décor, ajouter
// une entrée à la fin de THEMES : son index est celui passé à `stage.setTheme`.
//
// Repère d'un segment : x de 0 à SEG_LEN, sol à y = 0. Zone de jeu z ∈ [-2.6 ; 1.6],
// meubles du fond z ∈ [2.1 ; 3.4], mur à z = 3.4. Premier plan : z = FORE_Z, bas
// (moins de 0,75) pour ne jamais masquer Gaspard ni la mêlée.

import type { Scene } from '@babylonjs/core/scene';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Shape, V3 } from './lowpoly';
import { IZAKAYA_THEMES } from './themes-izakaya';

export const SEG_LEN = 8;
const FORE_Z = -3.95;
/** Face visible du mur du fond. */
const WALL = 3.38;

/**
 * Mouvement d'un élément : lampe qui oscille, broche qui tourne, flammes, rideau qui
 * ondule en profondeur (flap), bulle ou étincelle qui monte de `size` (bubble), poisson
 * qui va et vient de ± `size` (swim), lueur qui palpite (pulse), couvercle qui
 * tressaute (rattle), bon de commande qui volette (flutter).
 */
export type Motion = 'sway' | 'spin' | 'flicker' | 'flap' | 'bubble' | 'swim' | 'pulse' | 'rattle' | 'flutter';

/** Ce dont dispose une fonction de décor. */
export interface Deco {
  /** Géométrie fixe, éclairage précalculé. */
  s: Shape;
  /** Géométrie fixe lumineuse (flammes, vitres de four, ciel) : couleurs pures. */
  g: Shape;
  /** Élément mobile, modelé autour de son pivot `at` (`s` éclairé, `g` lumineux). */
  move(motion: Motion, at: V3, build: (s: Shape, g: Shape) => void, size?: number): void;
  /** Panache de vapeur (masqué en bas détail). */
  steam(x: number, y: number, z: number, size?: number): void;
}

export interface Theme {
  /** Sol : deux couleurs en damier et joint. */
  floor: [string, string, string];
  wall: [string, string, string];
  wallTile: number;
  /** Couleur du vide et du brouillard. */
  bg: string;
  /** `false` : le thème construit son propre mur (ouvertures). */
  flatWall?: boolean;
  /** Textures sur mesure (planches, briques), 2 m sur 2 m, à la place du carrelage. */
  floorMap?: (scene: Scene) => Texture;
  wallMap?: (scene: Scene) => Texture;
  build: (d: Deco, seg: number) => void;
}

// --- Éléments communs ---------------------------------------------------------------

/** Meuble bas continu : caisson, plateau et portes ou tiroirs. */
function counter(s: Shape, body: string, topColor: string, lip: string, front: string): void {
  s.box(SEG_LEN, 0.9, 1.15, { color: body, pos: [SEG_LEN / 2, 0.45, 2.82], shade: 0.25 });
  s.box(SEG_LEN, 0.1, 1.32, { color: topColor, pos: [SEG_LEN / 2, 0.97, 2.76], shade: 0 });
  s.box(SEG_LEN, 0.04, 0.02, { color: lip, pos: [SEG_LEN / 2, 0.9, 2.09], shade: 0 });
  for (let k = 0; k < 5; k++) {
    const x = 0.8 + k * 1.6;
    s.box(1.36, 0.6, 0.03, { color: front, pos: [x, 0.45, 2.24], shade: 0.15 });
    s.box(0.45, 0.05, 0.05, { color: lip, pos: [x, 0.66, 2.2], shade: 0 });
  }
}

/** Lampe suspendue qui oscille doucement. */
function pendant(d: Deco, x: number, z: number, bottom: number, shade: string, glow = '#ffd98a'): void {
  const top = 6.2;
  const len = top - bottom;
  d.move('sway', [x, top, z], (s, g) => {
    s.box(0.04, len - 0.3, 0.04, { color: '#2a2522', pos: [0, -(len - 0.3) / 2, 0], shade: 0 });
    s.cyl(0.34, 0.22, 0.95, 12, { color: shade, pos: [0, -len + 0.22, 0] });
    g.cyl(0.04, 0.72, 0.72, 12, { color: glow, pos: [0, -len + 0.04, 0], shade: 0 });
  });
}

/** Cadre rectangulaire posé sur le mur. */
function frame(s: Shape, x: number, y: number, w: number, h: number, t: number, color: string, z = WALL - 0.06): void {
  s.box(w + t, t, 0.14, { color, pos: [x, y + h / 2, z], shade: 0 });
  s.box(w + t, t, 0.14, { color, pos: [x, y - h / 2, z], shade: 0 });
  for (const k of [-1, 1]) s.box(t, h, 0.14, { color, pos: [x + (k * w) / 2, y, z], shade: 0 });
}

function shelf(s: Shape, x: number, y: number, w: number, color: string): void {
  s.box(w, 0.08, 0.42, { color, pos: [x, y, 3.18], shade: 0 });
  for (const k of [-1, 1]) s.box(0.08, 0.26, 0.3, { color, pos: [x + k * (w / 2 - 0.2), y - 0.16, 3.22] });
}

function jar(s: Shape, x: number, y: number, color: string, h = 0.42): void {
  s.cyl(h, 0.28, 0.3, 10, { color, pos: [x, y + h / 2, 3.18] });
  s.cyl(0.07, 0.24, 0.24, 10, { color: '#d8d2c4', pos: [x, y + h + 0.035, 3.18], shade: 0 });
}

// --- 0. Poste légumes : le marché du matin -------------------------------------------

const VEG: [string, string, 'ball' | 'cone' | 'leafy'][] = [
  ['#d9651a', '#f08a2a', 'cone'], // carottes
  ['#b5172f', '#e2344b', 'ball'], // radis
  ['#4f8f2e', '#8cc152', 'leafy'], // salades
  ['#c0392b', '#e74c3c', 'ball'], // tomates
  ['#6b1238', '#8a1a4a', 'ball'], // betteraves
];

/** Cagette en bois remplie de légumes (variante selon `seed`). */
function crate(s: Shape, x: number, y: number, z: number, seed: number): void {
  const w = 0.8;
  const d = 0.5;
  const h = 0.3;
  s.box(w, 0.04, d, { color: '#8a6338', pos: [x, y + 0.02, z], shade: 0 });
  for (const sy of [0.08, 0.2]) {
    s.box(w, 0.07, 0.03, { color: '#a87b48', top: '#c09060', pos: [x, y + sy, z - d / 2] });
    s.box(w, 0.07, 0.03, { color: '#a87b48', top: '#c09060', pos: [x, y + sy, z + d / 2] });
    for (const k of [-1, 1]) s.box(0.03, 0.07, d, { color: '#9a7040', pos: [x + (k * w) / 2, y + sy, z] });
  }
  const [c, top, kind] = VEG[seed % VEG.length];
  for (let k = 0; k < 6; k++) {
    const px = x - w * 0.3 + (k % 3) * w * 0.3;
    const pz = z + (k < 3 ? -0.1 : 0.1);
    const py = y + h - 0.02 + ((k * 7) % 3) * 0.015;
    if (kind === 'cone') s.cyl(0.42, 0.11, 0.02, 6, { color: c, top, pos: [px, py, pz], rot: [Math.PI / 2, 0.3 * (k - 2), 0] });
    else if (kind === 'leafy') s.ball(0.27, { color: c, top, pos: [px, py + 0.05, pz] });
    else s.ball(0.18, { color: c, top, pos: [px, py, pz] });
  }
}

/** Fenêtre à croisillons sur le jardin. */
function gardenWindow(d: Deco, x: number): void {
  const y = 2.4;
  const w = 3.2;
  const h = 2.0;
  d.g.box(w, h, 0.04, { color: '#cfeeff', top: '#6fb8ee', pos: [x, y, WALL - 0.01], shade: 0 });
  // Haie et potager derrière la vitre.
  for (let k = 0; k < 7; k++) d.g.ball(0.7, { color: k % 2 ? '#5a9a3a' : '#78b548', pos: [x - 1.35 + k * 0.45, y - 0.85 + (k % 3) * 0.1, WALL - 0.02], scale: [1, 0.9, 0.08], shade: 0 });
  d.g.ball(0.45, { color: '#fff6c8', pos: [x + 0.95, y + 0.55, WALL - 0.03], scale: [1, 1, 0.1], shade: 0 });
  frame(d.s, x, y, w, h, 0.16, '#f4f1e8');
  d.s.box(0.08, h, 0.1, { color: '#f4f1e8', pos: [x, y, WALL - 0.08], shade: 0 });
  d.s.box(w, 0.08, 0.1, { color: '#f4f1e8', pos: [x, y + 0.2, WALL - 0.08], shade: 0 });
  d.s.box(w + 0.35, 0.12, 0.34, { color: '#c09060', pos: [x, y - h / 2 - 0.1, 3.22], shade: 0 });
  // Pots d'aromates sur le rebord.
  for (const k of [-1, 0, 1]) {
    d.s.cyl(0.22, 0.26, 0.18, 8, { color: '#c0603a', pos: [x + k * 0.95, y - h / 2 + 0.07, 3.18] });
    d.s.ball(0.3, { color: '#3f7a2b', top: '#7cb342', pos: [x + k * 0.95, y - h / 2 + 0.27, 3.18] });
  }
}

/** Porte de chambre froide, hublot bleuté et givre. */
function coldRoom(d: Deco, x: number): void {
  const s = d.s;
  s.box(2.5, 3.3, 0.14, { color: '#8d9aa4', pos: [x, 1.65, WALL - 0.04], shade: 0.1 });
  s.box(2.1, 3.0, 0.08, { color: '#c6d2da', pos: [x, 1.6, WALL - 0.13], shade: 0.15 });
  for (const y of [0.7, 2.7]) s.box(0.5, 0.14, 0.08, { color: '#5a6670', pos: [x - 0.8, y, WALL - 0.2], shade: 0 });
  s.box(0.14, 0.8, 0.14, { color: '#3a444c', pos: [x + 0.75, 1.75, WALL - 0.24], shade: 0 });
  s.cyl(0.1, 0.95, 0.95, 16, { color: '#5a6670', pos: [x, 2.35, WALL - 0.17], rot: [Math.PI / 2, 0, 0], shade: 0 });
  d.g.cyl(0.04, 0.7, 0.7, 16, { color: '#a8e4ff', pos: [x, 2.35, WALL - 0.23], rot: [Math.PI / 2, 0, 0], shade: 0 });
  for (let k = 0; k < 5; k++) d.g.box(0.07, 0.14 + (k % 3) * 0.08, 0.03, { color: '#eaf8ff', pos: [x - 0.9 + k * 0.45, 3.02 - (k % 3) * 0.04, WALL - 0.2], shade: 0 });
  // Thermomètre et ardoise des arrivages.
  s.box(0.2, 0.7, 0.06, { color: '#f4f1e8', pos: [x + 1.6, 2.2, WALL - 0.04], shade: 0 });
  s.box(0.05, 0.45, 0.02, { color: '#2a7ac0', pos: [x + 1.6, 2.12, WALL - 0.08], shade: 0 });
  s.box(1.2, 0.9, 0.06, { color: '#2e4a3a', pos: [x - 2.2, 2.4, WALL - 0.04], shade: 0 });
  frame(s, x - 2.2, 2.4, 1.2, 0.9, 0.09, '#a87b48', WALL - 0.08);
  for (let k = 0; k < 3; k++) s.box(0.7 - k * 0.12, 0.05, 0.01, { color: '#e8f0e0', pos: [x - 2.25, 2.62 - k * 0.22, WALL - 0.08], shade: 0 });
  for (const k of [-0.6, 0.5]) d.steam(x + k, 0.35, 2.0, 0.8);
}

/** Étals en gradins sous un auvent rayé. */
function stalls(s: Shape, x: number, seed: number): void {
  for (let row = 0; row < 3; row++) {
    const y = 1.1 + row * 0.55;
    const z = 2.7 + row * 0.24;
    s.box(3.5, 0.08, 0.3, { color: '#7a5030', pos: [x, y - 0.05, z + 0.1], shade: 0 });
    if (row) for (let k = 0; k < 3; k++) crate(s, x - 1.1 + k * 1.1, y, z, seed + row * 2 + k);
  }
  for (const k of [-1, 1]) s.box(0.1, 2.5, 0.1, { color: '#6a4426', pos: [x + k * 1.8, 2.2, 3.2] });
  for (let k = 0; k < 8; k++) {
    const c = k % 2 ? '#f4efe2' : '#c8402c';
    const px = x - 1.75 + k * 0.5;
    s.box(0.5, 0.07, 0.8, { color: c, pos: [px, 3.42, 2.98], rot: [-0.38, 0, 0], shade: 0 });
    s.extrude([[-0.25, 0], [0, -0.22], [0.25, 0]], 0.04, { color: c, pos: [px, 3.27, 2.6], shade: 0 });
  }
}

const legumes: Theme = {
  floor: ['#e8dcc4', '#b5452f', '#5b4a3e'],
  wall: ['#f1efe6', '#e4e1d6', '#9b968a'],
  wallTile: 8,
  bg: '#1d1410',
  build(d, i) {
    const s = d.s;
    counter(s, '#7a5434', '#c8a06a', '#4a3020', '#8f6a44');
    const v = i % 3;
    if (v === 1) {
      gardenWindow(d, 4);
      crate(s, 1.0, 1.02, 2.7, i);
      crate(s, 7.0, 1.02, 2.7, i + 2);
      s.box(0.9, 0.06, 0.55, { color: '#b88a55', top: '#d1a46c', pos: [3.8, 1.05, 2.5], shade: 0 });
      s.box(0.5, 0.03, 0.08, { color: '#c8ced4', pos: [3.9, 1.1, 2.45], rot: [0, 0.4, 0], shade: 0 });
      pendant(d, 6.3, 1.9, 3.5, '#2f6b4a');
    } else if (v === 2) {
      coldRoom(d, 4.6);
      crate(s, 1.0, 1.02, 2.65, i + 1);
      crate(s, 7.4, 1.02, 2.7, i + 3);
    } else {
      stalls(s, 4, i);
      crate(s, 6.9, 0, 1.95, i + 1);
      crate(s, 6.9, 0.32, 1.95, i + 4);
      pendant(d, 0.8, 1.9, 3.4, '#2f6b4a');
    }
    // Poireaux et cagette au premier plan.
    if (v === 0) {
      s.cyl(0.42, 0.55, 0.45, 10, { color: '#8a949c', pos: [2.4, 0.21, FORE_Z] });
      for (let k = 0; k < 4; k++) s.cyl(0.4, 0.09, 0.12, 6, { color: '#e8efd8', top: '#4f8a2e', pos: [2.25 + k * 0.1, 0.45, FORE_Z + (k % 2) * 0.1], rot: [0, 0, (k - 1.5) * 0.2] });
    } else if (v === 2) crate(s, 5.5, 0, FORE_Z, i + 2);
  },
};

// --- 1. Poste grill : braises, cuivre et brique ----------------------------------------

/** Fourneau en fonte avec gueules rougeoyantes. */
function range(d: Deco): void {
  counter(d.s, '#2c2a2c', '#4a484a', '#b87a3a', '#1c1a1c');
  for (const x of [2.4, 5.6]) {
    d.g.box(0.7, 0.2, 0.02, { color: '#c8350f', top: '#ff9a2a', pos: [x, 0.36, 2.21], shade: 0 });
    for (let k = -2; k <= 2; k++) d.s.box(0.04, 0.24, 0.02, { color: '#141214', pos: [x + k * 0.14, 0.36, 2.19], shade: 0 });
  }
}

function flame(g: Shape, x: number, z: number, h: number): void {
  g.cyl(h, 0, h * 0.5, 6, { color: '#ff5a14', top: '#ffb02a', pos: [x, h / 2, z], shade: 0 });
  g.cyl(h * 0.6, 0, h * 0.28, 6, { color: '#ffd34d', top: '#fff3a8', pos: [x, h * 0.3, z - h * 0.2], shade: 0 });
}

/** Grille à braises, flammes dansantes. */
function barbecue(d: Deco, x: number): void {
  d.s.box(2.6, 0.14, 0.9, { color: '#121214', pos: [x, 1.09, 2.72], shade: 0 });
  for (let k = 0; k < 9; k++) d.g.box(0.18, 0.05, 0.3, { color: k % 2 ? '#ff6a1a' : '#ffb43a', pos: [x - 1.12 + k * 0.28, 1.17, 2.6 + (k % 3) * 0.14], shade: 0 });
  d.move('flicker', [x, 1.17, 2.75], (_s, g) => {
    for (let k = 0; k < 8; k++) flame(g, -1.05 + k * 0.3, (k % 3) * 0.14 - 0.1, 0.34 + ((k * 5) % 4) * 0.1);
  });
  for (let k = 0; k < 12; k++) d.s.box(0.05, 0.04, 0.86, { color: '#55555a', pos: [x - 1.2 + k * 0.22, 1.24, 2.72], shade: 0 });
}

/** Hotte en cuivre et son conduit. */
function hood(s: Shape, x: number): void {
  s.extrude([[-1.9, 0], [1.9, 0], [1.05, 0.85], [-1.05, 0.85]], 0.9, { color: '#9a5a2c', top: '#d08a48', pos: [x, 2.55, 2.95] });
  s.box(3.9, 0.16, 0.98, { color: '#6a3a1a', pos: [x, 2.53, 2.93], shade: 0 });
  s.box(1.2, 3, 0.6, { color: '#8a5028', top: '#b8763c', pos: [x, 4.85, 3.1] });
  for (let k = -3; k <= 3; k++) s.box(0.09, 0.09, 0.04, { color: '#f0c070', pos: [x + k * 0.55, 2.53, 2.43], shade: 0 });
}

/** Rôtissoire murale : la broche tourne devant le feu. */
function rotisserie(d: Deco, x: number): void {
  const s = d.s;
  s.box(3.3, 2.2, 0.5, { color: '#2e2c30', pos: [x, 2.15, 3.15], shade: 0.1 });
  d.g.box(2.7, 1.5, 0.02, { color: '#e8651a', top: '#5a1408', pos: [x, 2.15, 2.89], shade: 0 });
  frame(s, x, 2.15, 2.7, 1.5, 0.14, '#b87a3a', 2.86);
  for (let k = 0; k < 9; k++) flame(d.g, x - 1.15 + k * 0.29, 2.85, 0.24 + ((k * 3) % 4) * 0.07 + 0.0);
  for (const [dy, phase] of [[2.45, 0], [1.85, 1]] as const) {
    d.move('spin', [x, dy, 2.62], (m) => {
      m.cyl(2.9, 0.05, 0.05, 6, { color: '#c8ced4', rot: [0, 0, Math.PI / 2], shade: 0 });
      for (let k = 0; k < 3; k++) {
        const px = -0.8 + k * 0.8;
        m.ball(0.42, { color: '#a8581a', top: '#e0a050', pos: [px, 0.03 * (phase ? -1 : 1), 0], scale: [1.35, 0.9, 0.85] });
        for (const e of [-1, 1]) m.cyl(0.22, 0.07, 0.11, 6, { color: '#c07a30', pos: [px + e * 0.2, 0.17, 0], rot: [0, 0, -e * 0.7] });
      }
    });
  }
}

/** Barre à crochets : jambons, chapelets et casseroles qui se balancent. */
function hooks(d: Deco, x: number): void {
  d.s.box(4.6, 0.07, 0.07, { color: '#8a8e94', pos: [x, 3.55, 2.95], shade: 0 });
  const hang = (dx: number, build: (s: Shape) => void) =>
    d.move('sway', [x + dx, 3.55, 2.95], (s) => {
      s.box(0.035, 0.35, 0.035, { color: '#c8ced4', pos: [0, -0.17, 0], shade: 0 });
      build(s);
    });
  hang(-1.6, (s) => {
    s.ball(0.55, { color: '#9a3a2a', top: '#c86a4a', pos: [0, -0.85, 0], scale: [0.95, 1.45, 0.7] });
    s.cyl(0.25, 0.08, 0.14, 8, { color: '#efe6d2', pos: [0, -0.38, 0] });
  });
  hang(0, (s) => {
    for (let k = 0; k < 4; k++) {
      s.ball(0.2, { color: '#8a2a1e', top: '#c8583a', pos: [-0.12, -0.46 - k * 0.28, 0], scale: [1, 1.45, 1] });
      s.ball(0.2, { color: '#8a2a1e', top: '#c8583a', pos: [0.12, -0.6 - k * 0.28, 0], scale: [1, 1.45, 1] });
    }
  });
  hang(1.6, (s) => {
    s.cyl(0.4, 0.75, 0.62, 12, { color: '#9a5a2c', top: '#e09a54', pos: [0, -0.62, 0], rot: [1.2, 0, 0] });
  });
}

/** Tas de bûches, cernes clairs tournés vers la salle. */
function logs(s: Shape, x: number, z: number, rows: number): void {
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < 4 - r; k++) {
      const px = x + k * 0.24 + r * 0.12;
      const y = 0.12 + r * 0.2;
      s.cyl(0.6, 0.23, 0.23, 8, { color: '#5a3a20', top: '#8a6038', pos: [px, y, z], rot: [Math.PI / 2, 0, 0] });
      s.cyl(0.02, 0.18, 0.18, 8, { color: '#d8aa70', pos: [px, y, z - 0.31], rot: [Math.PI / 2, 0, 0], shade: 0 });
      s.cyl(0.025, 0.07, 0.07, 8, { color: '#9a7040', pos: [px, y, z - 0.315], rot: [Math.PI / 2, 0, 0], shade: 0 });
    }
}

const grill: Theme = {
  floor: ['#3a3836', '#55302a', '#1e1a18'],
  wall: ['#7a2e22', '#8a3a2a', '#3a1a14'],
  wallTile: 16,
  bg: '#140c0a',
  build(d, i) {
    const s = d.s;
    range(d);
    const v = i % 3;
    if (v === 1) {
      barbecue(d, 4);
      hood(s, 4);
      d.steam(3.4, 1.6, 2.6);
      s.cyl(0.55, 0.55, 0.5, 12, { color: '#9a5a2c', top: '#d08a48', pos: [0.9, 1.3, 2.7] }); // marmite
    } else if (v === 2) {
      rotisserie(d, 4);
      logs(s, 6.4, 2.0, 3);
    } else {
      hooks(d, 4);
      // Billot et couperet.
      s.cyl(0.85, 0.7, 0.62, 10, { color: '#5a3a24', top: '#9a7048', pos: [6.9, 0.43, 1.95] });
      s.box(0.42, 0.3, 0.04, { color: '#b8c0c6', pos: [6.85, 0.98, 1.95], rot: [0, 0, 0.15], shade: 0 });
      s.box(0.3, 0.09, 0.07, { color: '#3a2418', pos: [7.2, 1.1, 1.95], rot: [0, 0, 0.3], shade: 0 });
      // Lanternes de brique.
      for (const x of [0.6, 7.4]) {
        s.box(0.34, 0.5, 0.2, { color: '#1c1a1c', pos: [x, 2.55, 3.3], shade: 0 });
        d.g.box(0.2, 0.34, 0.02, { color: '#ffb84a', top: '#fff0b0', pos: [x, 2.55, 3.19], shade: 0 });
      }
    }
    if (v === 0) {
      s.cyl(0.38, 0.62, 0.48, 10, { color: '#3a3a40', pos: [3.0, 0.19, FORE_Z] });
      for (let k = 0; k < 7; k++) d.g.ball(0.16, { color: k % 2 ? '#ff6a1a' : '#3a1a10', pos: [2.82 + (k % 4) * 0.12, 0.42, FORE_Z - 0.1 + (k % 3) * 0.1], shade: 0 });
    } else if (v === 2) logs(s, 1.6, FORE_Z, 2);
  },
};

// --- 2. Poste pâtisserie : fours, vitrine et moules -------------------------------------

function cakeStand(s: Shape, x: number, y: number, z: number, c: string, top: string): void {
  s.cyl(0.04, 0.6, 0.6, 12, { color: '#f4f1e8', pos: [x, y + 0.27, z], shade: 0 });
  s.cyl(0.26, 0.06, 0.16, 8, { color: '#e8e4dc', pos: [x, y + 0.13, z] });
  s.cyl(0.28, 0.46, 0.46, 12, { color: c, top, pos: [x, y + 0.43, z] });
  s.ball(0.12, { color: '#c01a2a', pos: [x, y + 0.62, z] });
}

function flourSack(s: Shape, x: number, z: number, h = 0.8): void {
  s.cyl(h, h * 0.62, h * 0.85, 9, { color: '#d8ccb0', top: '#f4efe0', pos: [x, h / 2, z] });
  s.ball(h * 0.6, { color: '#f4efe0', pos: [x, h, z], scale: [1, 0.35, 1] });
  s.box(h * 0.4, h * 0.3, 0.03, { color: '#b8302a', pos: [x, h * 0.55, z - h * 0.4], shade: 0 });
}

/** Four à pain à deux soles, vitres chaudes. */
function ovens(d: Deco, x: number): void {
  const s = d.s;
  s.box(3.8, 2.3, 0.5, { color: '#8a94a0', top: '#c8d0d8', pos: [x, 2.18, 3.15] });
  for (const y of [1.6, 2.7]) {
    for (const k of [-0.9, 0.9]) {
      d.g.box(1.4, 0.58, 0.02, { color: '#ffb040', top: '#8a3008', pos: [x + k, y, 2.89], shade: 0 });
      frame(s, x + k, y, 1.4, 0.58, 0.11, '#4a525c', 2.86);
      s.box(1.2, 0.07, 0.08, { color: '#e8ecf0', pos: [x + k, y + 0.44, 2.8], shade: 0 });
      for (let b = -1; b <= 1; b++) d.g.ball(0.34, { color: '#a85a14', top: '#e8a040', pos: [x + k + b * 0.4, y - 0.2, 2.87], scale: [1, 0.7, 0.15], shade: 0 });
    }
  }
  for (let k = 0; k < 5; k++) s.cyl(0.12, 0.16, 0.16, 10, { color: '#f4f1e8', pos: [x - 0.6 + k * 0.3, 3.17, 2.88], rot: [Math.PI / 2, 0, 0], shade: 0 });
  d.steam(x + 1.5, 3.4, 2.8);
}

/** Vitrine à gâteaux sur le comptoir. */
function showcase(d: Deco, x: number): void {
  const s = d.s;
  s.box(3.8, 1.9, 0.12, { color: '#5a2a3a', pos: [x, 2.1, 3.3], shade: 0.1 });
  d.g.box(3.5, 0.08, 0.3, { color: '#fff4c8', pos: [x, 2.93, 3.05], shade: 0 });
  for (const y of [1.95]) s.box(3.6, 0.05, 0.6, { color: '#e8f4f8', pos: [x, y, 2.95], shade: 0 });
  for (const k of [-1, -0.33, 0.33, 1]) s.box(0.07, 2.0, 0.07, { color: '#d8b060', top: '#f6dc7a', pos: [x + k * 1.85, 2.02, 2.55], shade: 0 });
  s.box(3.8, 0.12, 0.85, { color: '#d8b060', top: '#f6dc7a', pos: [x, 3.06, 2.9] });
  const cakes: [string, string][] = [['#f4c8d8', '#ffffff'], ['#5a2e1a', '#f0d8a0'], ['#c8e0a0', '#f4f8e0']];
  cakes.forEach(([c, t], k) => cakeStand(s, x - 1.2 + k * 1.2, 1.0, 2.75, c, t));
  for (let k = 0; k < 9; k++) {
    const c = ['#d9a04a', '#c85070', '#7a4a2a'][k % 3];
    s.ball(0.26, { color: c, top: '#f8e0c0', pos: [x - 1.5 + k * 0.37, 2.1, 2.95], scale: [1, 0.8, 1] });
  }
}

/** Œil-de-bœuf, étagères de moules et de pots en cuivre. */
function pantry(d: Deco, x: number): void {
  const s = d.s;
  s.cyl(0.1, 1.7, 1.7, 20, { color: '#c8707a', pos: [x, 2.55, WALL - 0.02], rot: [Math.PI / 2, 0, 0], shade: 0 });
  d.g.cyl(0.03, 1.4, 1.4, 20, { color: '#ffd8b0', top: '#f08ab0', pos: [x, 2.55, WALL - 0.09], rot: [Math.PI / 2, 0, 0], shade: 0 });
  s.box(0.07, 1.45, 0.05, { color: '#c8707a', pos: [x, 2.55, WALL - 0.12], shade: 0 });
  s.box(1.45, 0.07, 0.05, { color: '#c8707a', pos: [x, 2.55, WALL - 0.12], shade: 0 });
  for (const k of [-1, 1]) {
    const cx = x + k * 2.4;
    for (const y of [1.85, 2.75]) shelf(s, cx, y, 2.0, '#a86a50');
    for (let j = 0; j < 4; j++) {
      s.cyl(0.3, 0.4, 0.28, 10, { color: '#9a5a2c', top: '#e8a060', pos: [cx - 0.68 + j * 0.45, 2.94, 3.18] });
      jar(s, cx - 0.68 + j * 0.45, 1.89, ['#f4a8c0', '#f8e0a0', '#a8d8c8', '#8a5a3a'][(j + (k > 0 ? 2 : 0)) % 4]);
    }
  }
}

const patisserie: Theme = {
  floor: ['#f4dce4', '#cfe8ec', '#b8a8ac'],
  wall: ['#f8dce2', '#fff0ea', '#d8b4b8'],
  wallTile: 8,
  bg: '#2a1a20',
  build(d, i) {
    const s = d.s;
    counter(s, '#8ab8b4', '#f4f0ec', '#d8b060', '#b0d8d0');
    const v = i % 3;
    if (v === 1) {
      showcase(d, 4);
      pendant(d, 6.9, 1.9, 3.45, '#d86a8a', '#ffe8c0');
      s.cyl(0.35, 0.72, 0.5, 12, { color: '#c0c8ce', pos: [0.8, 1.2, 2.6] }); // cul-de-poule
      s.ball(0.52, { color: '#ffffff', pos: [0.8, 1.38, 2.6], scale: [1, 0.55, 1] });
    } else if (v === 2) {
      ovens(d, 4);
      flourSack(s, 6.9, 1.95);
      flourSack(s, 7.45, 2.0, 0.6);
      cakeStand(s, 1.0, 1.02, 2.75, '#f4c8d8', '#ffffff');
    } else {
      pantry(d, 4);
      cakeStand(s, 3.3, 1.02, 2.7, '#5a2e1a', '#f0d8a0');
      s.cyl(0.14, 0.14, 0.14, 8, { color: '#c89058', pos: [4.8, 1.09, 2.55], rot: [0, 0, Math.PI / 2] }); // rouleau
      s.cyl(0.9, 0.07, 0.07, 8, { color: '#a87040', pos: [4.8, 1.09, 2.55], rot: [0, 0, Math.PI / 2] });
      pendant(d, 1.4, 1.9, 3.5, '#d86a8a', '#ffe8c0');
    }
    if (v === 0) {
      flourSack(s, 2.6, FORE_Z, 0.55);
      flourSack(s, 3.05, FORE_Z - 0.1, 0.4);
    } else if (v === 2) {
      // Boîtes à gâteaux empilées.
      for (let k = 0; k < 3; k++) {
        s.box(0.8 - k * 0.14, 0.2, 0.5, { color: k % 2 ? '#f4f1e8' : '#e8a0b8', pos: [5.6, 0.1 + k * 0.21, FORE_Z], rot: [0, k * 0.2, 0] });
        s.box(0.09, 0.21, 0.52, { color: '#c8405a', pos: [5.6, 0.1 + k * 0.21, FORE_Z], rot: [0, k * 0.2, 0], shade: 0 });
      }
    }
  },
};

// --- 3. La Passe : le passe-plat ouvert sur la salle ------------------------------------

const INOX = '#aab4bc';
const INOX_DARK = '#6e7880';

/** Table ronde de la salle avec bougie et convives en silhouette. */
function table(d: Deco, x: number, seed: number): void {
  const s = d.s;
  const z = 5.0;
  s.cyl(1.2, 0.14, 0.14, 8, { color: '#2a1410', pos: [x, 0.5, z] });
  s.cyl(0.14, 1.35, 1.35, 16, { color: '#c8b8a8', top: '#f4ece0', pos: [x, 1.12, z] });
  d.g.ball(0.14, { color: '#ffb83a', top: '#fff6c0', pos: [x, 1.46, z], scale: [1, 1.5, 1], shade: 0 });
  s.cyl(0.18, 0.06, 0.06, 6, { color: '#f4f1e8', pos: [x, 1.28, z], shade: 0 });
  for (const k of [-1, 1]) {
    const c = ['#3a2238', '#1e2a44', '#402018', '#203a30'][(seed + (k > 0 ? 1 : 0)) % 4];
    s.ball(0.75, { color: c, pos: [x + k * 0.85, 1.25, z + 0.15], scale: [0.8, 1.2, 0.6] });
    s.ball(0.4, { color: c, top: '#8a5a48', pos: [x + k * 0.8, 1.9, z + 0.15] });
  }
}

/** La salle derrière l'ouverture : tentures chaudes et lambris. */
function diningRoom(d: Deco): void {
  d.g.box(SEG_LEN, 4.4, 0.05, { color: '#3a1018', top: '#6a2028', pos: [SEG_LEN / 2, 2.0, 5.95], shade: 0 });
  for (let k = 0; k < 6; k++) d.g.box(0.35, 3.0, 0.04, { color: '#4a141e', pos: [0.6 + k * 1.36, 2.5, 5.9], shade: 0 });
  d.s.box(SEG_LEN, 1.3, 0.1, { color: '#3a2014', pos: [SEG_LEN / 2, 0.55, 5.85], shade: 0 });
  d.s.box(SEG_LEN, 0.08, 0.14, { color: '#c09050', pos: [SEG_LEN / 2, 1.24, 5.8], shade: 0 });
  for (const x of [1.3, 4, 6.7]) {
    d.g.ball(0.16, { color: '#ffd890', pos: [x, 2.55, 5.8], shade: 0 });
    d.s.box(0.06, 0.3, 0.06, { color: '#c09050', pos: [x, 2.33, 5.83], shade: 0 });
  }
}

/** Mur de la Passe autour de l'ouverture (piliers et linteau en inox). */
function passWall(s: Shape): void {
  s.box(SEG_LEN, 3.0, 0.3, { color: '#7d868e', top: '#b8c0c6', pos: [SEG_LEN / 2, 4.7, 3.55] });
  for (let k = 1; k < 4; k++) s.box(SEG_LEN, 0.025, 0.02, { color: '#5a6268', pos: [SEG_LEN / 2, 3.2 + k * 0.6, 3.39], shade: 0 });
  s.box(SEG_LEN, 0.14, 0.5, { color: INOX_DARK, pos: [SEG_LEN / 2, 3.2, 3.45], shade: 0 });
  s.box(0.6, 3.3, 0.45, { color: INOX_DARK, top: INOX, pos: [0.3, 1.65, 3.5] });
  s.box(0.6, 3.3, 0.45, { color: INOX_DARK, top: INOX, pos: [SEG_LEN - 0.3, 1.65, 3.5] });
}

/** Rail à tickets et lampes chauffantes. */
function pass(d: Deco, seg: number): void {
  const s = d.s;
  s.box(6.8, 0.05, 0.05, { color: INOX, pos: [4, 3.04, 3.15], shade: 0 });
  for (let k = 0; k < 5; k++) s.box(0.24, 0.34, 0.012, { color: '#fffaf0', pos: [1.2 + k * 1.35 + (seg % 3) * 0.14, 2.84, 3.14], rot: [0, 0, k % 2 ? 0.06 : -0.05], shade: 0 });
  for (const x of [2.2, 5.8]) {
    s.box(0.05, 0.55, 0.05, { color: INOX_DARK, pos: [x, 2.86, 2.6], shade: 0 });
    s.cyl(0.28, 0.2, 0.62, 12, { color: INOX, pos: [x, 2.48, 2.6] });
    d.g.cyl(0.04, 0.5, 0.5, 12, { color: '#ff7a2a', pos: [x, 2.33, 2.6], shade: 0 });
  }
}

function plates(d: Deco, x: number, food: string): void {
  for (let k = 0; k < 4; k++) d.s.cyl(0.04, 0.55, 0.45, 12, { color: '#f8f6f0', pos: [x, 1.05 + k * 0.05, 2.55], shade: 0 });
  d.s.ball(0.3, { color: food, pos: [x, 1.25, 2.55], scale: [1, 0.55, 1] });
}

function chandelier(d: Deco, x: number): void {
  d.move('sway', [x, 5.0, 4.6], (s, g) => {
    s.box(0.04, 1.8, 0.04, { color: '#c09050', pos: [0, -0.9, 0], shade: 0 });
    s.cyl(0.08, 1.3, 1.3, 16, { color: '#c09050', top: '#f6dc7a', pos: [0, -1.9, 0] });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      g.ball(0.16, { color: '#ffd890', top: '#fff8d8', pos: [Math.cos(a) * 0.6, -1.76, Math.sin(a) * 0.6], shade: 0 });
    }
  });
}

const passe: Theme = {
  floor: ['#9aa2a8', '#c0c8ce', '#5a6068'],
  wall: ['#c8ced4', '#b8c0c6', '#7d858c'],
  wallTile: 8,
  bg: '#101418',
  flatWall: false,
  build(d, i) {
    const s = d.s;
    counter(s, INOX_DARK, '#d0d8de', '#e8eef2', INOX);
    const v = i % 3;
    if (v === 2) {
      // Portes battantes à hublots et casier à bouteilles.
      s.box(SEG_LEN, 3.2, 0.2, { color: '#8a949c', top: '#c0c8ce', pos: [SEG_LEN / 2, 1.6, 3.55] });
      for (const k of [-1, 1]) {
        const x = 4.9 + k * 0.72;
        s.box(1.36, 2.9, 0.1, { color: '#6a3a24', top: '#8a5434', pos: [x, 1.45, 3.4] });
        s.cyl(0.08, 0.62, 0.62, 16, { color: '#c09050', pos: [x, 2.35, 3.33], rot: [Math.PI / 2, 0, 0], shade: 0 });
        d.g.cyl(0.03, 0.46, 0.46, 16, { color: '#ffc870', pos: [x, 2.35, 3.28], rot: [Math.PI / 2, 0, 0], shade: 0 });
        s.box(0.09, 0.55, 0.08, { color: '#c09050', pos: [x - k * 0.5, 1.6, 3.3], shade: 0 });
      }
      for (let row = 0; row < 3; row++) {
        shelf(s, 1.7, 1.45 + row * 0.55, 2.2, '#5a3424');
        for (let k = 0; k < 7; k++) s.cyl(0.3, 0.07, 0.17, 8, { color: k % 3 ? '#2a5a34' : '#6a1a28', pos: [0.85 + k * 0.29, 1.64 + row * 0.55, 3.18] });
      }
      passWall(s);
      plates(d, 1.2, '#c07a2a');
    } else {
      diningRoom(d);
      passWall(s);
      pass(d, i);
      table(d, 2.3 + v * 0.4, i);
      table(d, 5.8 + v * 0.3, i + 2);
      if (v === 1) chandelier(d, 4.2);
      plates(d, 1.3, '#4f8a2e');
      plates(d, 4.0 + v * 0.5, '#a8443a');
      d.steam(1.3, 1.4, 2.5, 0.6);
      // Sonnette de la Passe.
      s.ball(0.3, { color: '#d8b060', top: '#f6dc7a', pos: [6.7, 1.06, 2.35], scale: [1, 0.8, 1] });
      s.ball(0.08, { color: '#3a2a1a', pos: [6.7, 1.2, 2.35] });
    }
    if (v === 1) {
      // Pile d'assiettes sales au premier plan.
      for (let k = 0; k < 7; k++) s.cyl(0.05, 0.66, 0.55, 12, { color: k % 2 ? '#e8e4dc' : '#f8f6f0', pos: [2.8 + (k % 3) * 0.02, 0.03 + k * 0.065, FORE_Z], shade: 0 });
    }
  },
};

/**
 * Index = poste. Bistrot : 0 légumes, 1 grill, 2 pâtisserie, 3 la Passe. Izakaya
 * (themes-izakaya.ts) : 4 comptoir cru, 5 bouillons, 6 friture et braise, 7 la Passe.
 */
export const THEMES: Theme[] = [legumes, grill, patisserie, passe, ...IZAKAYA_THEMES];
