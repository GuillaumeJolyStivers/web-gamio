// Décor : 7. La Passe de l'izakaya : passe-plat de laque noire et rouge, salle de nuit
// aux lanternes, cloison de papier éclairée (voir le mode d'emploi en tête de themes.ts).

import type { Deco, Theme } from './themes';
import type { Shape } from './lowpoly';
import { AVANT, MUR, bloc, brosse, bruit, enduit, faces, fois, melange, nappe, plateau, rgb, tour, tube, type Face } from './decor-outils';
import { bol, bouteilles, lanternes, papier, parquet, poutre, rideaux, tourPeint } from './themes-cru';

const LAQUE = ['#140e10', '#1e1618', '#100a0c'];

/** Convive en silhouette, à genoux devant sa table basse : kimono croisé, chignon. */
function convive(s: Shape, x: number, z: number, robe: string, peau: string, penche: number): void {
  const c = rgb(robe);
  tourPeint(s, [x, 0.5, z], [[0.42, 0], [0.4, 0.2], [0.26, 0.45], [0.27, 0.7], [0.22, 0.88], [0.08, 0.96]], 8,
    (_p, i, j) => fois(c, (i % 3 ? 1 : 0.78) * (0.75 + j * 0.08)));
  // Col croisé clair et manches.
  for (const k of [-1, 1]) {
    tube(s, [x + k * 0.1, 1.44, z - 0.2], [x - k * 0.03, 1.18, z - 0.27], 0.025, '#d8d0b8', 0.1, 5);
    tube(s, [x + k * 0.23, 1.33, z - 0.05], [x + k * 0.22 + penche * 0.1, 1.0, z - 0.26], 0.085, robe, 0.1, 7);
  }
  tour(s, [x + penche * 0.05, 1.45, z], [[0.07, 0, peau], [0.155, 0.08, peau], [0.19, 0.2, peau], [0.16, 0.33, peau], [0.001, 0.38, peau]], 10);
  tour(s, [x + penche * 0.05, 1.63, z + 0.03], [[0.2, 0, '#140e0c'], [0.19, 0.11, '#241814'], [0.11, 0.21, '#140e0c'], [0.001, 0.23, '#140e0c']], 10, { lustre: 0.45 });
  tour(s, [x + penche * 0.05, 1.83, z + 0.05], [[0.04, 0, '#140e0c'], [0.085, 0.07, '#241814'], [0.001, 0.14, '#1a100e']], 7);
  bloc(s, [x, 0.45, z], 0.9, 0.14, 0.72, { color: '#7a2420', top: '#a83a2c', c: 0.055 });
}

/** La salle : mur de nuit, cloison coulissante, lanternes lointaines, deux convives. */
function salle(d: Deco, seg: number): void {
  const s = d.s;
  enduit(d.g, 0, 8, -0.2, 4.8, 5.98, (x, y) => melange(rgb('#0c1228'), rgb('#26345c'), Math.min(1, y / 3.4) * (0.8 + bruit(x, y) * 0.3)), 0.6);
  const x = seg % 3 === 1 ? 2.1 : 5.7;
  // Papier éclairé de l'intérieur : chaud au centre, ambré aux bords.
  enduit(d.g, x - 1.3, x + 1.3, 0.5, 3.3, 5.9, (px, py) => {
    const r = Math.hypot((px - x + 0.5) / 1.7, (py - 1.8) / 1.9);
    return fois(melange(rgb('#ffe4a8'), rgb('#b86a30'), r), 0.93 + bruit(px * 9, py * 9) * 0.1);
  }, 0.3);
  // Vantail ouvert : ciel, lune, étoiles, pin en ombre.
  enduit(d.g, x, x + 1.24, 0.55, 3.25, 5.87, (_px, py) => melange(rgb('#2c3c6a'), rgb('#070b1a'), (py - 0.55) / 2.7), 0.45);
  d.g.cyl(0.01, 0.36, 0.36, 18, { color: '#f8f0c8', pos: [x + 0.82, 2.68, 5.85], rot: [Math.PI / 2, 0, 0], shade: 0 });
  for (let k = 0; k < 9; k++) d.g.box(0.022 + (k % 3) * 0.008, 0.022 + (k % 3) * 0.008, 0.01, { color: '#e8f0ff', rot: [0, 0, 0.78], pos: [x + 0.12 + ((k * 7) % 11) * 0.1, 1.9 + ((k * 4) % 9) * 0.15, 5.85], shade: 0 });
  for (const [dx, dy, r] of [[0.3, 1.45, 0.4], [0.62, 1.2, 0.34], [0.12, 1.05, 0.3]]) d.g.ball(r, { color: '#04100e', top: '#10282a', pos: [x + dx, dy, 5.83], scale: [1.4, 0.55, 0.1], shade: 0 });
  // Treillis et montants.
  for (let k = 0; k <= 4; k++) s.box(0.04, 2.8, 0.05, { color: '#3a2012', pos: [x - 1.28 + k * 0.32, 1.9, 5.84] });
  for (let k = 0; k < 6; k++) s.box(1.28, 0.04, 0.05, { color: '#3a2012', pos: [x - 0.65, 0.75 + k * 0.5, 5.83] });
  for (const k of [-1.34, 0, 1.3]) bloc(s, [x + k, 1.9, 5.8], 0.12, 3.0, 0.1, { color: '#221008', top: '#4a2816', lustre: 0.5 });
  bloc(s, [x, 3.42, 5.8], 2.86, 0.14, 0.12, { color: '#221008', top: '#4a2816', lustre: 0.5 });
  bloc(s, [4, 0.36, 5.8], 8, 0.72, 0.14, { color: '#2a1610', top: '#54301e', lustre: 0.4 });
  // Tablée.
  const tx = seg % 3 === 1 ? 5.4 : 2.3;
  convive(s, tx - 0.95, 5.0, '#5a3a68', '#a87050', 1);
  convive(s, tx + 0.95, 5.1, '#2e6a5a', '#c89470', -1);
  plateau(s, tx - 0.55, tx + 0.55, 1.1, 4.35, 5.0, 0.09, { tons: ['#8a5a30', '#b07c44', '#6a4220'], lustre: 0.55, lame: 4 });
  bol(s, tx - 0.22, 1.1, 4.62, 0.3, '#e8e0cc', '#c22a22', 1, '#d8a860');
  d.g.ball(0.1, { color: '#ffd878', top: '#fff8d0', pos: [tx + 0.25, 1.24, 4.66], scale: [1, 1.5, 1], shade: 0 });
  // Lanterne au fond de la salle.
  papier(s, d.g, [tx < 4 ? 3.9 : 3.3, 2.85, 5.5], 0.8, '#ffb860', '#a83018', 1.4);
}

/** Encadrement du passe-plat : linteau et montants laqués, jonc rouge, inox brossé. */
function passePlat(s: Shape): void {
  enduit(s, 0, 8, 3.5, 6, MUR, (x, y) => fois(rgb('#1a1214'), 0.85 + bruit(x * 0.7, y * 6) * 0.35 + (y > 3.6 && y < 3.7 ? 0.5 : 0)), 0.35);
  // Panneaux laqués à liseré rouge et médaillons.
  for (let k = 0; k < 4; k++) {
    const x = 1 + k * 2;
    bloc(s, [x, 4.45, 3.34], 1.78, 1.2, 0.08, { color: '#161012', top: '#382a2c', c: 0.035, lustre: 0.72 });
    for (const y of [3.92, 4.98]) bloc(s, [x, y, 3.29], 1.62, 0.028, 0.02, { color: '#b82a20', lustre: 0.6, c: 0.006 });
    if (k % 2) {
      // Médaillon de laiton.
      s.cyl(0.02, 0.42, 0.42, 16, { color: '#a07c30', pos: [x, 4.45, 3.29], rot: [Math.PI / 2, 0, 0], shade: 0.3 });
      s.cyl(0.025, 0.3, 0.3, 14, { color: '#161012', pos: [x, 4.45, 3.285], rot: [Math.PI / 2, 0, 0], shade: 0 });
      s.cyl(0.03, 0.12, 0.12, 10, { color: '#a82218', pos: [x, 4.45, 3.28], rot: [Math.PI / 2, 0, 0], shade: 0 });
    } else {
      // Claire-voie à croisillons.
      for (let j = -3; j <= 3; j++) s.box(0.028, 0.9, 0.02, { color: '#4a2a1c', top: '#7a4a2c', pos: [x + j * 0.2, 4.45, 3.29] });
      for (const y of [4.2, 4.7]) s.box(1.4, 0.028, 0.02, { color: '#4a2a1c', top: '#7a4a2c', pos: [x, y, 3.285] });
    }
  }
  bloc(s, [4, 3.55, 3.4], 8, 0.22, 0.4, { color: '#8a1c16', top: '#d83a2a', c: 0.05, lustre: 0.75 });
  brosse(s, 0, 8, 3.34, 3.44, 3.2, '#b8c2c8', 0.85);
  for (const x of [0.22, 7.78]) {
    bloc(s, [x, 1.72, 3.42], 0.44, 3.44, 0.42, { color: '#140e10', top: '#382a2e', c: 0.075, lustre: 0.75 });
    for (const y of [1.3, 3.08]) bloc(s, [x, y, 3.42], 0.48, 0.11, 0.46, { color: '#8a6418', top: '#e8bc50', c: 0.02, lustre: 0.85 });
  }
}

/** Rail à bons : bons de papier cornés qui volettent (deux maillages décalés). */
function bons(d: Deco, x: number): void {
  tube(d.s, [x - 1.75, 3.02, 3.0], [x + 1.75, 3.02, 3.0], 0.03, '#c8d0d8', 0.88, 8);
  for (const k of [-1.7, 1.7]) tube(d.s, [x + k, 3.02, 3.0], [x + k, 3.34, 3.2], 0.02, '#8a949c', 0.7, 5);
  for (const moitie of [0, 1]) {
    d.move('flutter', [x, 3.0, 2.97], (s) => {
      for (let k = moitie; k < 4; k += 2) {
        const px = -1.25 + k * 0.82;
        const h = 0.42 + (k % 3) * 0.05;
        nappe(s, 3, 5, (i, j) => [px - 0.14 + i * 0.14, -0.03 - (j / 4) * h, -Math.sin((j / 4) * 2.6) * 0.035 - (i === 2 && j === 4 ? 0.05 : 0)],
          (_p, i, j) => fois(rgb('#f4ecd8'), 1 - j * 0.04 - (i === 0 ? 0.08 : 0)), { double: true, dedans: (p) => [p[0], p[1], 1] });
        for (let j = 0; j < 2 + moitie; j++) s.box(0.18 - j * 0.035, 0.024, 0.01, { color: '#6a6470', pos: [px - 0.01, -0.13 - j * 0.085, -Math.sin(((0.1 + j * 0.085) / h) * 2.6) * 0.035 - 0.012], shade: 0 });
        s.box(0.09, 0.09, 0.07, { color: '#c22a22', top: '#e85040', pos: [px, 0, 0], shade: 0.2 });
      }
    });
  }
}

/** Lampe chauffante : cloche d'inox, ampoule ambrée. */
function lampe(d: Deco, x: number): void {
  const s = d.s;
  tube(s, [x, 2.42, 2.55], [x, 3.4, 2.6], 0.025, '#8a949c', 0.8, 6);
  tour(s, [x, 2.08, 2.55], [[0.36, 0, '#e0e8ee'], [0.35, 0.05, '#aab4bc'], [0.27, 0.2, '#c8d0d8'], [0.13, 0.3, '#8a949c'], [0.07, 0.36, '#c22a22']], 16, { lustre: 0.85 });
  d.g.cyl(0.03, 0.66, 0.66, 16, { color: '#f2a830', pos: [x, 2.08, 2.55], shade: 0 });
  d.g.ball(0.2, { color: '#ffd060', top: '#fff0b0', pos: [x, 2.05, 2.55], scale: [1, 0.6, 1], shade: 0.2 });
  d.lueur(x, 1.7, 1.0, 0.8, '#ffb040', 0.2);
}

/** Pot de grès et ses baguettes (jamais plantées dans la nourriture). */
function baguettes(s: Shape, x: number, z: number): void {
  tour(s, [x, 1.02, z], [[0.13, 0, '#101a30'], [0.17, 0.08, '#1c2a44'], [0.16, 0.3, '#2e4470'], [0.19, 0.4, '#3a548a'], [0.16, 0.4, '#101a30'], [0.001, 0.34, '#0a101c']], 12, { lustre: 0.7 });
  for (let k = 0; k < 7; k++) {
    const dx = (k - 3) * 0.036;
    tube(s, [x + dx * 0.6, 1.34, z + (k % 3) * 0.035 - 0.035], [x + dx * 2.6, 1.92 + (k % 2) * 0.05, z + (k % 3) * 0.05 - 0.05], 0.016, k % 2 ? '#d8a860' : '#8a2a1c', 0.55, 5);
  }
}

/** Plateaux laqués empilés, rebord rouge. */
function plateaux(s: Shape, x: number, y: number, z: number, n: number): void {
  for (let k = 0; k < n; k++) {
    const px = x + (bruit(k, 3) - 0.5) * 0.07;
    bloc(s, [px, y + 0.04 + k * 0.095, z], 1.0, 0.075, 0.6, { color: '#161012', top: '#322426', c: 0.024, lustre: 0.75 });
    bloc(s, [px, y + 0.085 + k * 0.095, z], 1.04, 0.022, 0.64, { color: '#a82218', top: '#e04432', c: 0.007, lustre: 0.7 });
  }
}

/** Sonnette de laiton sur son socle. */
function sonnette(s: Shape, x: number, z: number): void {
  tour(s, [x, 1.02, z], [[0.19, 0, '#2a1a10'], [0.19, 0.04, '#4a3020'], [0.165, 0.045, '#b8882c'], [0.155, 0.12, '#e8bc50'], [0.09, 0.19, '#f8d878'], [0.001, 0.21, '#fff0b0']], 14, { lustre: 0.85 });
  tour(s, [x, 1.23, z], [[0.022, 0, '#6a4a10'], [0.045, 0.035, '#e8bc50'], [0.001, 0.055, '#fff0b0']], 8, { lustre: 0.85 });
}

export const passeIzakaya: Theme = {
  floor: ['#8a6248', '#7e583e', '#3a2418'],
  wall: ['#1c2a44', '#1c2a44', '#101828'],
  wallTile: 8,
  bg: '#0a0c18',
  flatWall: false,
  floorMap: (sc) => parquet(sc, ['#7a5840', '#86624a', '#70503a'], '#4a3224', 10),
  floorSize: 4,
  ambiance: { brume: '#2c2440', ton: '#fbeee8', haut: 0.35, sol: 0.88, desat: 0.14, fondu: 0.08 },
  build(d, i) {
    const s = d.s;
    // Comptoir de laque noire : cannelures, liseré rouge, dessus d'inox.
    bloc(s, [4, 0.07, 2.4], 8, 0.14, 0.3, { color: '#0a0608', c: 0.02 });
    enduit(s, 0, 8, 0.1, 0.92, 2.3, () => rgb('#161012'), 1);
    for (let k = 0; k < 8; k++) {
      bloc(s, [0.5 + k, 0.5, 2.25], 0.86, 0.66, 0.09, { color: '#171012', top: '#3c2a2e', c: 0.045, lustre: 0.75 });
      s.cyl(0.02, 0.17, 0.17, 10, { color: '#b8883a', pos: [0.5 + k, 0.5, 2.195], rot: [Math.PI / 2, 0, 0], shade: 0.2 });
    }
    for (const y of [0.16, 0.84]) tube(s, [0, y, 2.18], [8, y, 2.18], 0.026, '#c22a22', 0.7, 6);
    plateau(s, 0, 8, 0.98, 2.09, 2.3, 0.07, { tons: LAQUE, lustre: 0.75, lame: 4 });
    brosse(s, 0, 8, 0.96, 1.0, 2.075, '#c8d0d8', 0.85);
    const dessus: Face[] = [];
    for (let k = 0; k < 16; k++) {
      const a = fois(rgb('#8a949e'), 0.88 + bruit(k, 1) * 0.3);
      dessus.push({ p: [[k * 0.5, 1.02, 2.3], [(k + 1) * 0.5, 1.02, 2.3], [(k + 1) * 0.5, 1.02, 3.36], [k * 0.5, 1.02, 3.36]], c: [a, fois(a, 1.14), fois(a, 0.92), fois(a, 0.82)] });
    }
    faces(s, dessus, 0.6, [4, 0, 2.8]);
    salle(d, i);
    passePlat(s);
    poutre(s, 5.3, 0.22, 3.18, LAQUE);
    const v = i % 3;
    if (v === 1) {
      bons(d, 4);
      // Grands bols vides.
      bol(s, 1.45, 1.02, 2.65, 0.95, '#c22a22', '#2a1012', 3, '#161012');
      baguettes(s, 6.4, 2.55);
      sonnette(s, 5.55, 2.4);
      lanternes(d, [[1.15, 2.9, 2.05, 0.95], [6.85, 2.9, 2.05, 0.95]], '#ffb050', '#b8201a', '#ff6a2a');
    } else if (v === 2) {
      rideaux(d, 4, 3.3, 3.05, 7, '#a82018', '#f0e0bc', 0.62);
      lampe(d, 2.2);
      lampe(d, 5.8);
      plateaux(s, 2.2, 1.02, 2.55, 5);
      bol(s, 5.8, 1.02, 2.6, 0.82, '#1c1416', '#c22a22', 2, '#8a1c16');
      d.steam(5.8, 1.55, 2.6, 0.7);
      bouteilles(s, 7.0, 1.9, 2, ['#c8b490', '#24406a']);
      lanternes(d, [[0.85, 2.95, 2.05, 0.9]], '#ffb050', '#b8201a', '#ff6a2a');
    } else {
      bons(d, 4.6);
      plateaux(s, 6.6, 1.02, 2.6, 3);
      baguettes(s, 1.3, 2.55);
      bol(s, 3.6, 1.02, 2.55, 0.62, '#e8e0cc', '#1c2a44', 1, '#c8903c');
      d.steam(3.6, 1.38, 2.55, 0.55);
      lanternes(d, [[1.2, 2.95, 2.3, 0.85], [6.9, 2.9, 2.3, 0.85]], '#ffb050', '#b8201a', '#ff6a2a');
    }
    if (v === 0) {
      // Coussin de sol capitonné au premier plan.
      tour(s, [2.8, 0, AVANT], [[0.4, 0, '#101a30'], [0.52, 0.06, '#1c2a44'], [0.5, 0.15, '#2e4470'], [0.3, 0.22, '#3c588c'], [0.06, 0.2, '#2e4470'], [0.001, 0.19, '#2e4470']], 16, { cotes: [8, 0.07], scale: [1.05, 1, 0.8] });
      s.ball(0.09, { color: '#f2b040', pos: [2.8, 0.2, AVANT], scale: [1, 0.5, 1] });
      d.ombre(2.8, AVANT, 0.65, 0.45);
    } else if (v === 2) {
      plateaux(s, 5.5, 0, AVANT, 3);
      d.ombre(5.5, AVANT, 0.62, 0.42);
    }
  },
};
