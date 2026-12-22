// Décor : 3. La Passe : le passe-plat ouvert sur la salle (voir le mode d'emploi en tête de themes.ts).

import type { Shape } from './lowpoly';
import type { Deco, Theme } from './themes';
import { SEG_LEN, FORE_Z, counter, shelf } from './themes-commun';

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

export const passe: Theme = {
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
