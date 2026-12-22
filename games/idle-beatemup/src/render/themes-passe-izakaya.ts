// Décor : 7. La Passe de l'izakaya : salle de nuit, lanternes rouges, bois laqué (voir le mode d'emploi en tête de themes.ts).

import type { Shape } from './lowpoly';
import type { Deco, Theme } from './themes';
import { LEN, FORE_Z, bond, bar, bowl, bowls, lantern, curtain } from './themes-izakaya-commun';

// --- 7. La Passe de l'izakaya : salle de nuit, lanternes rouges, bois laqué ------------

/** Convive en silhouette, à genoux devant une table basse. */
function guest(s: Shape, x: number, z: number, robe: string, skin: string): void {
  s.cyl(0.85, 0.5, 0.82, 8, { color: robe, pos: [x, 0.92, z] });
  s.ball(0.42, { color: skin, pos: [x, 1.56, z] });
  s.ball(0.45, { color: '#140e0c', pos: [x, 1.64, z + 0.06], scale: [1, 0.85, 1] });
  s.box(0.95, 0.14, 0.7, { color: '#8a2a22', pos: [x, 0.45, z] });
}

/** La salle : mur bleu nuit, porte coulissante ouverte sur la nuit, tablées. */
function room(d: Deco, seg: number): void {
  const s = d.s;
  d.g.box(LEN, 4.6, 0.05, { color: '#16203a', top: '#2a3a60', pos: [LEN / 2, 2.1, 5.95], shade: 0 });
  // Porte coulissante : treillis de bois, un vantail ouvert sur le ciel.
  const x = seg % 3 === 1 ? 2.2 : 5.7;
  d.g.box(2.6, 2.9, 0.03, { color: '#f0c878', top: '#f8e4b0', pos: [x, 1.9, 5.88], shade: 0 });
  d.g.box(1.2, 2.8, 0.02, { color: '#0a1024', top: '#1c2a54', pos: [x + 0.62, 1.9, 5.85], shade: 0 });
  for (let k = 0; k < 7; k++) d.g.box(0.035, 0.035, 0.01, { color: '#ffffff', pos: [x + 0.2 + ((k * 5) % 9) * 0.1, 2.1 + ((k * 4) % 7) * 0.17, 5.83], shade: 0 });
  for (let k = 0; k <= 3; k++) s.box(0.05, 2.9, 0.04, { color: '#4a2a18', pos: [x - 1.3 + k * 0.4, 1.9, 5.84], shade: 0 });
  for (let k = 0; k < 6; k++) s.box(1.25, 0.05, 0.04, { color: '#4a2a18', pos: [x - 0.68, 0.8 + k * 0.52, 5.83], shade: 0 });
  for (const k of [-1.33, 0, 1.33]) s.box(0.1, 3.0, 0.08, { color: '#2a160c', pos: [x + k, 1.9, 5.82], shade: 0 });
  s.box(LEN, 1.0, 0.1, { color: '#4a2a1c', pos: [LEN / 2, 0.5, 5.8], shade: 0 });
  const tx = seg % 3 === 1 ? 5.5 : 2.2;
  guest(s, tx - 0.95, 5.0, '#5a3a68', '#a8704e');
  guest(s, tx + 0.95, 5.1, '#2e6a5a', '#c89070');
  s.box(1.0, 0.1, 0.7, { color: '#c89058', pos: [tx, 1.05, 4.7], shade: 0 });
  bowl(s, tx - 0.2, 1.1, 4.7, 0.3, '#e8e4d8', '#c22a22');
  d.g.ball(0.12, { color: '#ffd878', pos: [tx + 0.25, 1.22, 4.7], shade: 0 });
}

/** Encadrement du passe-plat : linteau et montants de bois laqué noir, bande d'inox. */
function hatch(s: Shape): void {
  s.box(LEN, 2.6, 0.3, { color: '#171416', top: '#2a2428', pos: [LEN / 2, 4.75, 3.55] });
  s.box(LEN, 0.12, 0.44, { color: '#c22a22', pos: [LEN / 2, 3.45, 3.48], shade: 0 });
  s.box(LEN, 0.07, 0.46, { color: '#aab4ba', top: '#e0e8ee', pos: [LEN / 2, 3.34, 3.47], shade: 0 });
  for (const x of [0.22, LEN - 0.22]) {
    s.box(0.44, 3.4, 0.44, { color: '#171416', top: '#2a2428', pos: [x, 1.7, 3.48] });
    for (const y of [1.3, 3.1]) s.box(0.47, 0.1, 0.47, { color: '#c22a22', pos: [x, y, 3.48], shade: 0 });
  }
}

/** Rail à bons : les bons volettent (deux maillages, en décalé). */
function tickets(d: Deco, x: number): void {
  d.s.box(3.4, 0.05, 0.05, { color: '#aab4ba', pos: [x, 3.02, 3.0], shade: 0 });
  for (const half of [0, 1]) {
    d.move('flutter', [x, 3.0, 2.98], (s) => {
      for (let k = half; k < 4; k += 2) {
        const px = -1.25 + k * 0.82;
        s.box(0.28, 0.42, 0.012, { color: '#fffaf0', pos: [px, -0.23, 0], shade: 0 });
        for (let j = 0; j < 2 + half; j++) s.box(0.17 - j * 0.03, 0.025, 0.014, { color: '#8a8a92', pos: [px - 0.01, -0.14 - j * 0.09, -0.002], shade: 0 });
        s.box(0.07, 0.07, 0.04, { color: '#c22a22', pos: [px, -0.01, 0], shade: 0 });
      }
    });
  }
}

function heatLamp(d: Deco, x: number): void {
  d.s.box(0.05, 1.1, 0.05, { color: '#8a949c', pos: [x, 2.85, 2.55], shade: 0 });
  d.s.cyl(0.3, 0.18, 0.66, 12, { color: '#aab4ba', top: '#e0e8ee', pos: [x, 2.22, 2.55] });
  d.g.cyl(0.04, 0.52, 0.52, 12, { color: '#f2b040', pos: [x, 2.06, 2.55], shade: 0 });
}

/** Pot de service et ses baguettes (jamais plantées dans la nourriture). */
function chopstickPot(s: Shape, x: number, z: number): void {
  s.cyl(0.42, 0.34, 0.28, 10, { color: '#1c2a44', top: '#2e4470', pos: [x, 1.23, z] });
  for (let k = 0; k < 6; k++) s.box(0.028, 0.62, 0.028, { color: k % 2 ? '#d8a860' : '#8a2a1c', pos: [x - 0.09 + k * 0.035, 1.58, z + (k % 3) * 0.04 - 0.04], rot: [0, 0, (2.5 - k) * 0.09], shade: 0 });
}

/** Plateaux laqués empilés. */
function trays(s: Shape, x: number, y: number, z: number, n: number): void {
  for (let k = 0; k < n; k++) {
    s.box(1.0, 0.07, 0.6, { color: '#171416', pos: [x + (k % 2) * 0.03, y + 0.035 + k * 0.09, z], shade: 0 });
    s.box(1.02, 0.02, 0.62, { color: '#c22a22', pos: [x + (k % 2) * 0.03, y + 0.08 + k * 0.09, z], shade: 0 });
  }
}

export const passeIzakaya: Theme = {
  floor: ['#8a6248', '#7e583e', '#3a2418'],
  wall: ['#1c2a44', '#1c2a44', '#101828'],
  wallTile: 8,
  bg: '#0a0c18',
  flatWall: false,
  floorMap: (sc) => bond(sc, ['#8a6248', '#7c563e', '#946c4e', '#83583c'], '#3a2418', 1, 7, 0, 'x'),
  build(d, i) {
    const s = d.s;
    // Comptoir de laque noire à liseré rouge.
    bar(s, '#171416', '#98a2aa', '#c22a22');
    s.box(LEN, 0.05, 0.02, { color: '#c22a22', pos: [LEN / 2, 0.16, 2.23], shade: 0 });
    for (let k = 0; k < 8; k++) s.box(0.035, 0.66, 0.02, { color: '#4a3a3e', pos: [0.5 + k, 0.5, 2.23], shade: 0 });
    room(d, i);
    hatch(s);
    const v = i % 3;
    if (v === 1) {
      tickets(d, 4);
      // Bols géants vides.
      bowls(s, 1.5, 1.02, 2.65, 3, 0.95, '#c22a22', '#171416');
      chopstickPot(s, 6.4, 2.6);
      for (const x of [1.2, 6.8]) lantern(d, x, 3.0, 2.0, '#c22a22', '#ff8a40');
    } else if (v === 2) {
      // Rideau de porte sous le linteau.
      curtain(d, 4, 3.25, 3.1, 7, '#c22a22', '#f4e4c0', 0.62);
      heatLamp(d, 2.2);
      heatLamp(d, 5.8);
      trays(s, 2.2, 1.02, 2.55, 5);
      bowls(s, 5.8, 1.02, 2.6, 2, 0.8, '#171416', '#c22a22');
      d.steam(5.8, 1.5, 2.6, 0.7);
      lantern(d, 0.8, 3.0, 2.0, '#c22a22', '#ff8a40');
    } else {
      for (const [x, y] of [[1.2, 3.05], [6.9, 2.95]]) lantern(d, x, y, 2.3, '#c22a22', '#ff8a40', 0.9);
      tickets(d, 4.6);
      trays(s, 6.6, 1.02, 2.6, 3);
      chopstickPot(s, 1.3, 2.55);
      bowl(s, 3.6, 1.02, 2.55, 0.6, '#e8e4d8', '#1c2a44');
      d.steam(3.6, 1.35, 2.55, 0.55);
    }
    if (v === 0) {
      // Coussin de sol et plateau au premier plan.
      s.rbox(0.95, 0.2, 0.75, 0.09, { color: '#1c2a44', top: '#2e4470', pos: [2.8, 0.1, FORE_Z] });
      s.box(0.12, 0.04, 0.12, { color: '#f2b040', pos: [2.8, 0.22, FORE_Z], rot: [0, Math.PI / 4, 0], shade: 0 });
    } else if (v === 2) trays(s, 5.5, 0, FORE_Z, 3);
  },
};
