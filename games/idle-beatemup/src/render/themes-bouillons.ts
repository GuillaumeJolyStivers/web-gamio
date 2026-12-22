// Décor : 5. Bouillons : carreaux verts, cuivre, marmites et lanternes orange (voir le mode d'emploi en tête de themes.ts).

import type { Shape } from './lowpoly';
import type { Deco, Theme } from './themes';
import { LEN, FORE_Z, bar, disc, plank, bowls, lantern } from './themes-izakaya-commun';

// --- 5. Bouillons : carreaux verts, cuivre, marmites et lanternes orange --------------

/** Grande marmite en cuivre ; son couvercle tressaute. */
function pot(d: Deco, x: number, y: number, k: number): void {
  const s = d.s;
  const z = 2.75;
  s.cyl(0.75 * k, 0.92 * k, 0.82 * k, 12, { color: '#b8703a', top: '#e0985a', pos: [x, y + 0.375 * k, z] });
  s.cyl(0.07 * k, 1.0 * k, 1.0 * k, 12, { color: '#e8b070', pos: [x, y + 0.75 * k, z], shade: 0 });
  for (const side of [-1, 1]) s.box(0.16 * k, 0.09 * k, 0.2 * k, { color: '#6a3a1a', pos: [x + side * 0.52 * k, y + 0.58 * k, z] });
  d.move('rattle', [x, y + 0.82 * k, z], (m) => {
    m.cyl(0.1 * k, 0.7 * k, 0.98 * k, 12, { color: '#8a5028', top: '#c88048', pos: [0, 0, 0] });
    m.ball(0.17 * k, { color: '#3a2418', pos: [0, 0.11 * k, 0] });
  });
  d.steam(x + 0.3 * k, y + 0.9 * k, z - 0.2, k);
}

/** Ustensiles pendus à une barre : louche, passoire, écumoire (un seul maillage). */
function ladles(d: Deco, x: number): void {
  d.s.box(3.0, 0.07, 0.07, { color: '#c8884a', pos: [x, 3.45, 3.0], shade: 0 });
  d.move('flap', [x, 3.45, 3.0], (s) => {
    for (const [dx, kind] of [[-1.1, 0], [0, 1], [1.1, 2]] as const) {
      s.box(0.06, 0.8, 0.04, { color: '#d8a878', pos: [dx, -0.4, 0], shade: 0 });
      if (kind === 0) s.ball(0.42, { color: '#b8703a', top: '#e8a868', pos: [dx, -0.92, 0], scale: [1, 0.75, 0.7] });
      else {
        disc(s, dx, -1.02, 0, kind === 1 ? 0.6 : 0.46, '#c8ced4', 0.07, 14);
        for (let j = 0; j < 7; j++) disc(s, dx + Math.cos(j) * (j ? 0.15 : 0), -1.02 + Math.sin(j) * (j ? 0.15 : 0), -0.045, 0.06, '#4a525c', 0.01, 6);
      }
    }
  });
}

/** Lucarne embuée. */
function skylight(d: Deco, x: number): void {
  const y = 2.75;
  d.s.box(2.3, 1.15, 0.08, { color: '#4a3428', pos: [x, y, 3.34], shade: 0 });
  d.g.box(2.08, 0.94, 0.03, { color: '#f4d8a0', top: '#c8e0d8', pos: [x, y, 3.29], shade: 0 });
  for (const k of [-1, 0, 1]) d.s.box(0.07, 0.96, 0.05, { color: '#4a3428', pos: [x + k * 0.52, y, 3.26], shade: 0 });
  d.s.box(2.1, 0.06, 0.05, { color: '#4a3428', pos: [x, y, 3.26], shade: 0 });
  // Gouttes de buée.
  for (let k = 0; k < 9; k++) d.g.box(0.035, 0.1 + (k % 3) * 0.06, 0.01, { color: '#ffffff', pos: [x - 0.9 + k * 0.22, y - 0.12 - (k % 4) * 0.07, 3.26], shade: 0 });
}

function sack(s: Shape, x: number, y: number, z: number, h: number): void {
  s.cyl(h, h * 0.66, h * 0.86, 9, { color: '#b89868', top: '#d8bc88', pos: [x, y + h / 2, z] });
  s.cyl(h * 0.12, h * 0.74, h * 0.74, 9, { color: '#8a6a40', pos: [x, y + h, z], shade: 0 });
  for (const [dx, dz, c] of [[0, 0, '#7a4020'], [-0.2, 0.05, '#a86a38'], [0.2, -0.06, '#5a2a14']] as const) {
    s.ball(h * 0.36, { color: c, top: '#c89058', pos: [x + dx * h, y + h * 1.1, z + dz], scale: [1, 0.6, 1] });
  }
}

export const bouillons: Theme = {
  // Sol de grès olive : détache aussi bien les blancs (nouilles, tofu) que les bruns.
  floor: ['#7d8a68', '#748060', '#46503a'],
  wall: ['#2e4a3a', '#35544a', '#5c6a52'],
  wallTile: 4,
  bg: '#14100c',
  build(d, i) {
    const s = d.s;
    bar(s, '#3a2a22', '#c8884a', '#e8b070');
    // Façade : panneaux fumés et barre de cuivre.
    for (let k = 0; k < 4; k++) s.box(1.76, 0.5, 0.04, { color: '#4a3428', pos: [1 + k * 2, 0.4, 2.22] });
    s.cyl(LEN, 0.07, 0.07, 6, { color: '#d89050', pos: [LEN / 2, 0.76, 2.1], rot: [0, 0, Math.PI / 2], shade: 0 });
    // Frise crème au sommet du carrelage.
    s.box(LEN, 0.22, 0.1, { color: '#f0e2c0', pos: [LEN / 2, 3.95, 3.33], shade: 0 });
    const v = i % 3;
    if (v === 1) {
      // Grande hotte en cuivre sur deux marmites.
      s.extrude([[-2.3, 0], [2.3, 0], [1.4, 0.9], [-1.4, 0.9]], 0.95, { color: '#a85a28', top: '#e09454', pos: [4, 2.8, 2.92] });
      s.box(4.7, 0.16, 1.02, { color: '#7a3a18', pos: [4, 2.78, 2.9], shade: 0 });
      for (let k = -4; k <= 4; k++) s.box(0.09, 0.09, 0.04, { color: '#f8c888', pos: [4 + k * 0.52, 2.78, 2.38], shade: 0 });
      s.box(1.4, 2.6, 0.6, { color: '#8a4a24', top: '#c8783c', pos: [4, 5.0, 3.1] });
      pot(d, 3.0, 1.02, 1.1);
      pot(d, 5.2, 1.02, 0.85);
      lantern(d, 0.6, 3.15, 2.0, '#f29a3a', '#ffd070');
    } else if (v === 2) {
      ladles(d, 4);
      pot(d, 1.2, 1.02, 0.8);
      for (let k = 0; k < 3; k++) bowls(s, 3.2 + k * 0.62, 1.02, 2.6, 5 - k, 0.52, '#f0e2c0', '#2e4a3a');
      sack(s, 6.2, 1.02, 2.75, 0.6);
      sack(s, 7.1, 1.02, 2.7, 0.48);
      lantern(d, 6.9, 3.2, 2.0, '#f29a3a', '#ffd070');
    } else {
      skylight(d, 2.2);
      plank(s, 5.9, 2.35, 3.0, '#6a4426');
      for (let k = 0; k < 5; k++) bowls(s, 4.85 + k * 0.53, 2.39, 3.16, 2 + (k % 3), 0.44, k % 2 ? '#f0e2c0' : '#c8602c', '#4a3428');
      pot(d, 5.6, 1.02, 0.9);
      // Cagette de champignons.
      s.box(0.9, 0.3, 0.55, { color: '#8a6038', top: '#b8844a', pos: [1.3, 1.17, 2.65] });
      for (let k = 0; k < 6; k++) s.ball(0.27, { color: '#6a3a1c', top: '#b87a44', pos: [1.02 + (k % 3) * 0.28, 1.37, 2.55 + Math.floor(k / 3) * 0.2], scale: [1, 0.55, 1] });
      lantern(d, 3.9, 3.2, 2.0, '#f29a3a', '#ffd070');
      lantern(d, 4.7, 3.5, 2.3, '#f29a3a', '#ffd070', 0.75);
    }
    if (v === 0) sack(s, 2.8, 0, FORE_Z, 0.42);
    else if (v === 2) bowls(s, 5.6, 0, FORE_Z, 4, 0.66, '#2e4a3a', '#f0e2c0');
  },
};
