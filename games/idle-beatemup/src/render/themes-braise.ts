// Décor : 6. Friture et braise : briques noircies, gril à braises, bac à friture (voir le mode d'emploi en tête de themes.ts).

import type { Shape } from './lowpoly';
import type { Deco, Theme } from './themes';
import { FORE_Z, bond, bar, disc, plank, lantern, keg } from './themes-izakaya-commun';

// --- 6. Friture et braise : briques noircies, gril à braises, bac à friture ------------

/** Long gril : braises qui palpitent, brochettes, étincelles et fumée. */
function emberGrill(d: Deco, x: number): void {
  const s = d.s;
  s.box(4.4, 0.24, 0.8, { color: '#141012', pos: [x, 1.14, 2.68], shade: 0 });
  d.g.box(4.2, 0.04, 0.66, { color: '#8a1e08', pos: [x, 1.26, 2.68], shade: 0 });
  for (const half of [0, 1]) {
    d.move('pulse', [x, 1.29, 2.68], (_m, g) => {
      for (let k = half; k < 24; k += 2) {
        g.box(0.16, 0.07, 0.18, { color: k % 3 ? '#ff7a2a' : '#ffc040', pos: [-1.98 + Math.floor(k / 2) * 0.36 + half * 0.1, 0, (k % 4) * 0.13 - 0.2], rot: [0, k, 0], shade: 0 });
      }
    });
  }
  for (const k of [-0.28, 0.24]) s.box(4.4, 0.04, 0.04, { color: '#8a8a90', pos: [x, 1.38, 2.68 + k], shade: 0 });
  for (let k = 0; k < 6; k++) {
    const px = x - 1.75 + k * 0.7;
    s.box(0.04, 0.035, 0.85, { color: '#e8cc90', pos: [px, 1.43, 2.62], shade: 0 });
    for (let j = 0; j < 3; j++) s.ball(0.15, { color: j === 1 ? '#5a8a2a' : '#8a3e10', top: j === 1 ? '#c8d870' : '#d8782c', pos: [px, 1.45, 2.45 + j * 0.2], scale: [1.2, 0.8, 1] });
  }
  d.move('bubble', [x - 0.9, 1.45, 2.5], (_m, g) => {
    for (let k = 0; k < 5; k++) g.box(0.035, 0.07, 0.02, { color: '#ffb040', pos: [(k % 2) * 0.3 + k * 0.3 - 0.4, k * 0.16, (k % 3) * 0.1], rot: [0, 0, 0.5], shade: 0 });
  }, 1.2);
  d.steam(x + 0.4, 1.55, 2.7, 0.9);
}

/** Bac à friture : huile qui grésille et égouttoir. */
function fryer(d: Deco, x: number): void {
  const s = d.s;
  s.box(1.7, 0.5, 0.85, { color: '#8a929a', top: '#c8d0d8', pos: [x, 1.27, 2.68] });
  s.box(1.8, 0.06, 0.95, { color: '#d8a840', pos: [x, 1.54, 2.68], shade: 0 });
  d.g.box(1.55, 0.02, 0.72, { color: '#e8a818', pos: [x, 1.575, 2.68], shade: 0 });
  for (const k of [0, 1]) {
    d.move('bubble', [x - 0.45 + k * 0.8, 1.56, 2.4 + (k % 2) * 0.3], (_m, g) => {
      g.ball(0.11, { color: '#ffe070', shade: 0 });
      g.ball(0.07, { color: '#fff4b0', pos: [0.16, -0.03, 0.05], shade: 0 });
    }, 0.28);
  }
  // Égouttoir et ses beignets.
  s.box(1.3, 0.07, 0.6, { color: '#5a5a62', pos: [x + 1.7, 1.07, 2.6], shade: 0 });
  for (let k = 0; k < 6; k++) s.box(0.04, 0.03, 0.6, { color: '#c8ced4', pos: [x + 1.2 + k * 0.2, 1.12, 2.6], shade: 0 });
  for (let k = 0; k < 4; k++) s.ball(0.28, { color: '#c87a18', top: '#f8c850', pos: [x + 1.3 + k * 0.27, 1.22, 2.55 + (k % 2) * 0.14], scale: [1, 0.65, 0.8] });
  d.steam(x - 0.2, 1.7, 2.6, 0.7);
}

/** Lamelles de menu en bois, sans texte : juste le cordon et une bande de couleur. */
function slats(s: Shape, x: number, n: number): void {
  s.box(n * 0.3 + 0.2, 0.1, 0.08, { color: '#3a2414', pos: [x, 3.22, 3.3], shade: 0 });
  for (let k = 0; k < n; k++) {
    const px = x + (k - (n - 1) / 2) * 0.3;
    const h = 0.82 + ((k * 3) % 4) * 0.05;
    s.box(0.22, h, 0.05, { color: '#c8a068', top: '#e8c890', pos: [px, 3.14 - h / 2, 3.28] });
    s.box(0.22, 0.09, 0.055, { color: ['#8a2a1c', '#2e4a3a', '#24406a'][k % 3], pos: [px, 3.02, 3.275], shade: 0 });
    s.box(0.03, 0.1, 0.055, { color: '#3a2414', pos: [px, 3.16, 3.27], shade: 0 });
  }
}

function coalCrate(s: Shape, x: number, y: number, z: number): void {
  s.box(0.95, 0.3, 0.55, { color: '#6a4a2a', top: '#8a6438', pos: [x, y + 0.15, z] });
  for (const k of [-1, 1]) s.box(0.07, 0.32, 0.57, { color: '#d8a840', pos: [x + k * 0.4, y + 0.15, z], shade: 0 });
  for (let k = 0; k < 6; k++) s.cyl(0.36, 0.13, 0.13, 6, { color: '#141214', top: '#3a3a42', pos: [x - 0.3 + (k % 3) * 0.3, y + 0.34 + (k % 2) * 0.05, z - 0.1 + Math.floor(k / 3) * 0.2], rot: [0.2 * k, 0, 1.35] });
}

export const friture: Theme = {
  floor: ['#5e5a5e', '#565258', '#2a2628'],
  wall: ['#5a2a20', '#6a3226', '#24120e'],
  wallTile: 8,
  bg: '#0e0808',
  floorMap: (sc) => bond(sc, ['#605c60', '#58545a', '#666268'], '#2c282c', 3, 3, 0, 'none'),
  wallMap: (sc) => bond(sc, ['#7a3424', '#662a1e', '#8a3a26', '#4a2018', '#35201c'], '#1a100e', 4, 8, 0.5, 'none'),
  build(d, i) {
    const s = d.s;
    // Façade en fer noir, rivets de laiton : aucune lueur derrière les beignets dorés.
    bar(s, '#1c181a', '#3a363a', '#d8a840');
    for (let k = 0; k < 4; k++) {
      s.box(1.8, 0.56, 0.03, { color: '#2a2426', pos: [1 + k * 2, 0.45, 2.23] });
      for (const dx of [-0.78, 0.78]) disc(s, 1 + k * 2 + dx, 0.66, 2.2, 0.08, '#d8a840', 0.04, 6);
    }
    const v = i % 3;
    if (v === 1) {
      emberGrill(d, 4);
      lantern(d, 0.7, 3.25, 2.2, '#f4e4c0', '#ffc870');
      lantern(d, 7.3, 3.25, 2.2, '#f4e4c0', '#ffc870');
      slats(s, 4, 11);
    } else if (v === 2) {
      // Hotte noire à liseré de laiton.
      s.extrude([[-1.5, 0], [1.5, 0], [0.8, 0.75], [-0.8, 0.75]], 0.9, { color: '#1c181a', top: '#3a3438', pos: [2.6, 2.75, 2.92] });
      s.box(3.1, 0.12, 0.96, { color: '#d8a840', pos: [2.6, 2.74, 2.9], shade: 0 });
      s.box(0.8, 3, 0.5, { color: '#24201e', pos: [2.6, 5.0, 3.1] });
      fryer(d, 2.6);
      coalCrate(s, 6.3, 1.02, 2.7);
      keg(s, 7.4, 1.02, 2.7, 0.3);
      lantern(d, 6.2, 3.2, 2.1, '#f4e4c0', '#ffc870');
    } else {
      slats(s, 2.4, 9);
      for (const [x, y] of [[5.4, 1.02], [6.05, 1.02], [5.72, 1.57]]) keg(s, x, y, 2.75, 0.29);
      plank(s, 6.4, 2.6, 2.4, '#3a2414');
      for (let k = 0; k < 6; k++) {
        const px = 5.45 + k * 0.37;
        s.cyl(0.36, 0.2, 0.26, 8, { color: k % 2 ? '#2e4a3a' : '#c8b890', pos: [px, 2.82, 3.16] });
        s.cyl(0.16, 0.07, 0.11, 8, { color: '#2a1a14', pos: [px, 3.06, 3.16], shade: 0 });
      }
      emberGrill(d, 1.9);
      lantern(d, 4.3, 3.1, 2.1, '#f4e4c0', '#ffc870');
    }
    if (v === 0) {
      // Tabouret au premier plan.
      s.cyl(0.1, 0.66, 0.66, 10, { color: '#8a3a26', top: '#b05030', pos: [3.0, 0.52, FORE_Z] });
      for (const k of [-1, 1]) for (const j of [-1, 1]) s.box(0.07, 0.5, 0.07, { color: '#6a4a2a', pos: [3 + k * 0.2, 0.24, FORE_Z + j * 0.18] });
    } else if (v === 2) coalCrate(s, 5.4, 0, FORE_Z);
  },
};
