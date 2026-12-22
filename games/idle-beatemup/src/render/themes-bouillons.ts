// Décor : 5. Bouillons : émail vert profond, cuivre martelé, marmites et lanternes
// orange (voir le mode d'emploi en tête de themes.ts).

import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, bruit, carreaux, enduit, faces, facade, fois, melange, nappe, plateau, rgb, tour, tube, type Face, type RGB } from './decor-outils';
import { bol, bouteilles, lanternes, poutre, tonnelet, tourPeint } from './themes-cru';

const FUME = ['#3a2416', '#54341e', '#2c1a10'];

/** Cuivre martelé : chaque coup de marteau accroche la lumière à sa façon. */
function cuivre(i: number, j: number, k = 1): RGB {
  const t = bruit(i * 5.7 + 2, j * 9.3 + 1);
  const base = melange(rgb('#8a421c'), rgb('#d8844a'), t);
  return fois(t > 0.86 ? melange(base, rgb('#ffc890'), 0.6) : base, k);
}

/** Grande marmite de cuivre à anses de laiton ; son couvercle tressaute. */
function marmite(d: Deco, x: number, y: number, k: number, z = 2.7): void {
  const s = d.s;
  const profil: [number, number][] = [[0.36, 0], [0.43, 0.05], [0.47, 0.17], [0.48, 0.32], [0.47, 0.47], [0.45, 0.62], [0.46, 0.7], [0.52, 0.74], [0.5, 0.77], [0.44, 0.75]];
  tourPeint(s, [x, y, z], profil.map(([r, h]) => [r * k, h * k]), d.bas ? 12 : 18, (_p, i, j) => cuivre(i, j, j === 0 || j === 6 ? 0.66 : j === 8 ? 1.25 : 1), 0.8);
  for (const sens of [-1, 1]) {
    const a: V3 = [x + sens * 0.47 * k, y + 0.62 * k, z];
    const b: V3 = [x + sens * 0.62 * k, y + 0.56 * k, z];
    const c: V3 = [x + sens * 0.47 * k, y + 0.46 * k, z];
    tube(s, a, b, 0.032 * k, '#d8a848', 0.8, 6);
    tube(s, b, c, 0.032 * k, '#b8862c', 0.8, 6);
  }
  // Rivets.
  for (const dx of [-0.36, -0.12, 0.12, 0.36]) s.ball(0.04 * k, { color: '#f0c070', pos: [x + dx * k, y + 0.7 * k, z - Math.sqrt(0.46 ** 2 - dx * dx) * k] });
  d.move('rattle', [x, y + 0.79 * k, z], (m) => {
    tourPeint(m, [0, 0, 0], [[0.49 * k, -0.02 * k], [0.47 * k, 0.03 * k], [0.32 * k, 0.1 * k], [0.16 * k, 0.135 * k], [0.001, 0.145 * k]], 16, (_p, i, j) => cuivre(i + 3, j + 11, 1.05), 0.8);
    tour(m, [0, 0.14 * k, 0], [[0.05 * k, 0, '#2a1a10'], [0.085 * k, 0.06 * k, '#5a3a20'], [0.001, 0.11 * k, '#8a5c30']], 10, { lustre: 0.5 });
  });
  d.steam(x + 0.3 * k, y + 0.95 * k, z - 0.2, k);
}

/** Hotte de cuivre martelé, ourlet riveté et conduit bagué. */
function hotte(s: Shape, x: number): void {
  const niveaux: [number, number, number][] = [[2.72, 2.4, 2.45], [2.84, 2.34, 2.46], [3.12, 1.86, 2.62], [3.42, 1.42, 2.82], [3.68, 1.12, 2.96]];
  const n = 23;
  nappe(
    s, n, niveaux.length,
    (i, j) => {
      const u = (i / (n - 1)) * 2 - 1;
      const [y, l, z] = niveaux[j];
      return [x + u * l, y, z + Math.abs(u) ** 6 * 0.5 + (bruit(i * 3.1, j * 4.7) - 0.5) * 0.015];
    },
    (p, i, j) => fois(cuivre(i, j), 0.82 + 0.3 * Math.max(0, 1 - Math.abs(p[0] - x - 0.7) / 2)),
    { lustre: 0.75, dedans: (p) => [x, p[1], MUR] },
  );
  bloc(s, [x, 2.68, 2.47], 4.9, 0.13, 0.14, { color: '#7a3814', top: '#e09050', lustre: 0.85, c: 0.04 });
  for (let k = -4; k <= 4; k++) s.ball(0.075, { color: '#f8c888', pos: [x + k * 0.54, 2.68, 2.39] });
  // Conduit.
  tourPeint(s, [x, 3.66, 3.2], [[0.55, 0], [0.55, 0.5], [0.55, 1.1], [0.55, 1.8], [0.55, 2.4]], 16, (_p, i, j) => cuivre(i + 9, j + 5, 0.86), 0.75);
  for (const y of [3.7, 4.6]) tour(s, [x, y, 3.2], [[0.55, -0.07, '#6a3010'], [0.61, 0, '#e8a060'], [0.55, 0.07, '#8a4418']], 16, { lustre: 0.85 });
}

/** Barre de laiton et ustensiles pendus : louche, passoire, écumoire, fouet de bambou. */
function ustensiles(d: Deco, x: number): void {
  const y = 3.42;
  tube(d.s, [x - 1.7, y, 3.04], [x + 1.7, y, 3.04], 0.035, '#d8a848', 0.85, 8);
  for (const k of [-1.55, 1.55]) tube(d.s, [x + k, y, 3.04], [x + k, y + 0.04, MUR], 0.028, '#8a6420', 0.7, 6);
  d.move('flap', [x, y, 3.0], (s) => {
    const manche = (dx: number, l: number): void => {
      tube(s, [dx, -0.02, 0], [dx, -l, 0], 0.022, '#c89048', 0.7, 6);
      tube(s, [dx, -l * 0.55, 0], [dx, -l, 0], 0.036, '#6a3c1c', 0.4, 7);
    };
    // Louche.
    manche(-1.15, 0.72);
    tour(s, [-1.15, -0.98, 0], [[0.001, 0, '#7a3814'], [0.15, 0.05, '#b86030'], [0.22, 0.17, '#e09458'], [0.21, 0.2, '#ffc890'], [0.16, 0.15, '#8a421c']], 14, { lustre: 0.82 });
    // Passoire et écumoire : disque d'inox percé, cerclé.
    for (const [dx, r, l] of [[-0.3, 0.3, 0.66], [1.15, 0.23, 0.8]]) {
      manche(dx, l);
      tour(s, [dx, -l - r, 0], [[0.001, 0.05, '#6a747c'], [r * 0.85, 0.02, '#aab6be'], [r, -0.03, '#e0e8ec'], [r * 1.04, 0, '#8a949c']], 16, { lustre: 0.85, rot: [Math.PI / 2, 0, 0] });
      for (let j = 0; j < 12; j++) {
        const a = j * 2.4;
        const q = r * 0.72 * Math.sqrt(j / 12);
        s.cyl(0.012, 0.045, 0.045, 6, { color: '#2a3038', pos: [dx + Math.cos(a) * q, -l - r + Math.sin(a) * q, -0.075], rot: [Math.PI / 2, 0, 0], shade: 0 });
      }
    }
    // Fouet à nouilles : panier de bambou.
    manche(0.5, 0.6);
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * Math.PI * 2;
      tube(s, [0.5, -0.6, 0], [0.5 + Math.cos(a) * 0.2, -0.98, Math.sin(a) * 0.14], 0.012, '#c8b060', 0.3, 4);
    }
    tour(s, [0.5, -1.0, 0], [[0.2, 0, '#a88a40'], [0.215, 0.025, '#e0c878'], [0.2, 0.05, '#a88a40']], 12, { lustre: 0.3, scale: [1, 1, 0.7] });
  });
}

/** Champignon à chapeau bombé et entaillé. */
function champignon(s: Shape, x: number, y: number, z: number, k: number): void {
  tour(s, [x, y, z], [[0.05 * k, -0.1 * k, '#d8c4a0'], [0.045 * k, 0, '#f0e0bc'], [0.15 * k, 0, '#c8a878'], [0.14 * k, 0.045 * k, '#7a3c1a'], [0.09 * k, 0.095 * k, '#a86430'], [0.001, 0.11 * k, '#c88a50']], 9, { lustre: 0.25 });
  for (const a of [0.7, -0.7]) s.box(0.13 * k, 0.018 * k, 0.025 * k, { color: '#f0d8a8', pos: [x, y + 0.108 * k, z - 0.01], rot: [0, a, 0], shade: 0 });
}

/** Sac de toile plissé, col roulé, rempli de champignons. */
function sac(s: Shape, x: number, y: number, z: number, h: number): void {
  const profil: [number, number][] = [[0.34, 0], [0.45, 0.12], [0.47, 0.42], [0.39, 0.74], [0.37, 0.84], [0.46, 0.9], [0.44, 0.98], [0.36, 0.95]];
  const n = 18;
  nappe(
    s, n, profil.length,
    (i, j) => {
      const a = (i / n) * Math.PI * 2;
      const pli = 1 + (j > 0 && j < 6 ? 0.07 * Math.sin(i * 2.1 + j * 0.8) : 0);
      return [x + Math.cos(a) * profil[j][0] * h * pli, y + profil[j][1] * h, z + Math.sin(a) * profil[j][0] * h * pli * 0.8];
    },
    (_p, i, j) => fois(rgb(j > 4 ? '#d0b078' : '#b08c58'), (0.9 + 0.1 * Math.sin(i * 2.1 + j)) * (0.92 + bruit(i * 3, j * 3) * 0.16)),
    { boucle: true, dedans: (p) => [x, p[1], z] },
  );
  // Couture et rustine.
  s.box(0.3 * h, 0.24 * h, 0.03, { color: '#8a3424', pos: [x + 0.08 * h, y + 0.42 * h, z - 0.385 * h], shade: 0.2 });
  for (const [dx, dz, k] of [[0, -0.06, 1.3], [-0.2, 0.05, 1], [0.21, 0.02, 1.1], [0.04, 0.16, 0.9]]) champignon(s, x + dx * h, y + 0.98 * h, z + dz * h, k * h * 1.5);
}

/** Cagette à claire-voie de champignons et de poireaux. */
function cagette(s: Shape, x: number, y: number, z: number): void {
  for (const dy of [0.06, 0.21]) {
    plateau(s, x - 0.52, x + 0.52, y + dy + 0.06, z - 0.3, z - 0.24, 0.09, { tons: ['#8a5c30', '#b07e48', '#74481f'], lame: 4 });
    for (const k of [-1, 1]) bloc(s, [x + k * 0.5, y + dy, z], 0.05, 0.1, 0.54, { color: '#7a5028', top: '#a87844' });
  }
  for (const k of [-1, 1]) bloc(s, [x + k * 0.47, y + 0.16, z - 0.3], 0.09, 0.34, 0.05, { color: '#6a4220', top: '#9a6c3a' });
  for (let k = 0; k < 8; k++) champignon(s, x - 0.33 + (k % 4) * 0.22, y + 0.3 + (k > 3 ? 0.04 : 0), z - 0.1 + Math.floor(k / 4) * 0.17, 0.9 + bruit(k, 1) * 0.3);
  for (let k = 0; k < 3; k++) {
    const a: V3 = [x - 0.45, y + 0.37 + k * 0.05, z + 0.14 - k * 0.05];
    tube(s, a, [a[0] + 0.4, a[1] + 0.05, a[2]], 0.04, '#e8e8c8', 0.35, 6);
    tube(s, [a[0] + 0.4, a[1] + 0.05, a[2]], [a[0] + 0.95, a[1] + 0.17, a[2]], 0.035, '#4a8a2a', 0.3, 6);
  }
}

/** Lucarne embuée : carreaux dépolis, buée plus dense en bas, gouttes qui perlent. */
function lucarne(d: Deco, x: number): void {
  const y = 2.6;
  const w = 2.3;
  const h = 1.3;
  enduit(d.g, x - w / 2, x + w / 2, y - h / 2, y + h / 2, 3.33, (px, py) => {
    const v = (py - y + h / 2) / h;
    const c = melange(rgb('#e8c890'), rgb('#7aa8b0'), v);
    return melange(c, rgb('#f0f0e4'), Math.max(0, 0.75 - v * 1.3) * (0.6 + bruit(px * 5, py * 5) * 0.7));
  }, 0.14);
  for (let k = 0; k < 13; k++) {
    const gx = x - 1.02 + k * 0.17;
    const gy = y - 0.1 - bruit(k, 4) * 0.4;
    tube(d.g, [gx, gy + 0.08 + bruit(k, 7) * 0.18, 3.31], [gx + 0.01, gy, 3.31], 0.006, '#a8c4c4', 0, 4);
    d.g.ball(0.04, { color: '#ffffff', pos: [gx + 0.01, gy, 3.31], scale: [1, 1.4, 0.5], shade: 0.25 });
  }
  const bois = { tons: FUME, lustre: 0.4, lame: 6 };
  plateau(d.s, x - w / 2 - 0.16, x + w / 2 + 0.16, y + h / 2 + 0.14, 3.2, MUR, 0.14, bois);
  plateau(d.s, x - w / 2 - 0.22, x + w / 2 + 0.22, y - h / 2, 3.1, MUR, 0.13, bois);
  for (const k of [-1, -0.34, 0.34, 1]) bloc(d.s, [x + (k * w) / 2, y, 3.27], Math.abs(k) === 1 ? 0.14 : 0.06, h, 0.1, { color: '#4a2c18', top: '#7a4c28', c: 0.022, lustre: 0.4 });
  bloc(d.s, [x, y + 0.06, 3.28], w, 0.06, 0.08, { color: '#4a2c18', top: '#7a4c28', c: 0.018 });
  d.lueur(x, 1.5, 1.4, 0.8, '#ffd8a0', 0.12);
}

/** Frise crème à losanges de terre cuite (motif abstrait) au sommet de l'émail. */
function frise(s: Shape): void {
  bloc(s, [4, 3.66, 3.34], 8, 0.26, 0.08, { color: '#c8b088', top: '#e8d8b0', c: 0.025, lustre: 0.5 });
  const f: Face[] = [];
  for (let k = 0; k < 20; k++) {
    const x = 0.2 + k * 0.4;
    f.push({ p: [[x - 0.11, 3.66, 3.29], [x, 3.575, 3.29], [x + 0.11, 3.66, 3.29], [x, 3.745, 3.29]], c: rgb(k % 2 ? '#a84424' : '#2e5a44') });
  }
  faces(s, f, 0.5);
}

export const bouillons: Theme = {
  // Sol de grès olive : détache aussi bien les blancs (nouilles, tofu) que les bruns.
  floor: ['#7a8262', '#70785a', '#444a34'],
  wall: ['#2e4a3a', '#35544a', '#5c6a52'],
  wallTile: 4,
  bg: '#14100c',
  flatWall: false,
  ambiance: { brume: '#4a3c2c', ton: '#fff2e0', haut: 0.5, sol: 0.86 },
  build(d, i) {
    const s = d.s;
    // Mur : émail vert en quinconce, frise, puis plâtre fumé et poutre.
    carreaux(s, 0, 8, 0.9, 3.54, MUR, { tw: 0.44, th: 0.24, colors: ['#24503c', '#2a5a44', '#1e4434', '#306048'], joint: '#141e16', lustre: 0.62, quinconce: true });
    frise(s);
    enduit(s, 0, 8, 3.78, 6, MUR, (x, y) => fois(melange(rgb('#8a6440'), rgb('#3a2818'), (y - 3.8) / 1.8), 0.86 + bruit(x * 1.7, y * 2.3) * 0.28), 0.5);
    poutre(s, 4.5, 0.24, 3.16, FUME);
    // Comptoir : caissons de bois fumé, barre de cuivre, plateau ciré.
    bloc(s, [4, 0.07, 2.4], 8, 0.14, 0.3, { color: '#140c08', c: 0.02 });
    enduit(s, 0, 8, 0.1, 0.92, 2.3, (x, y) => fois(rgb('#2a180e'), 0.9 + y * 0.2 + bruit(x * 4, y) * 0.1), 0.8);
    for (let k = 0; k < 6; k++) facade(s, 0.67 + k * 1.333, 0.5, 1.2, 0.68, 2.27, '#4a2c1a', 0.35);
    tube(s, [0, 0.8, 2.12], [8, 0.8, 2.12], 0.045, '#e09454', 0.9, 8);
    for (const x of [1.33, 4, 6.67]) tube(s, [x, 0.8, 2.12], [x, 0.8, 2.3], 0.032, '#8a4a20', 0.7, 6);
    plateau(s, 0, 8, 1.02, 2.07, 3.36, 0.11, { tons: ['#8a5428', '#aa7038', '#74421e'], lustre: 0.45 });
    const v = i % 3;
    if (v === 1) {
      hotte(s, 4);
      marmite(d, 2.95, 1.02, 1.12);
      marmite(d, 5.25, 1.02, 0.88);
      // Piles de bols au bord.
      bol(s, 7.25, 1.02, 2.6, 0.5, '#e8d8b4', '#2e5a44', 4, '#f0e8cc');
      lanternes(d, [[0.75, 2.95, 2.1, 1]], '#ffd070', '#e8601c');
    } else if (v === 2) {
      ustensiles(d, 4);
      marmite(d, 1.15, 1.02, 0.82);
      for (let k = 0; k < 3; k++) bol(s, 3.2 + k * 0.66, 1.02, 2.55, 0.55, k === 1 ? '#c8602c' : '#e8d8b4', k === 1 ? '#5a2410' : '#2e5a44', 5 - k, '#f0e8cc');
      sac(s, 6.2, 1.02, 2.72, 0.62);
      sac(s, 7.1, 1.02, 2.66, 0.48);
      bouteilles(s, 6.6, 2.4, 4);
      lanternes(d, [[5.55, 3.05, 2.1, 0.8]], '#ffd070', '#e8601c');
    } else {
      lucarne(d, 2.2);
      plateau(s, 4.45, 7.35, 2.36, 2.98, MUR, 0.09, { tons: FUME, lustre: 0.35, lame: 5 });
      for (const x of [4.7, 7.1]) tube(s, [x, 2.05, MUR], [x, 2.28, 3.05], 0.03, '#8a5a24', 0.7, 6);
      for (let k = 0; k < 5; k++) bol(s, 4.78 + k * 0.56, 2.36, 3.16, 0.45, k % 2 ? '#e8d8b4' : '#c8602c', '#4a3428', 2 + (k % 3), '#f0e8cc');
      marmite(d, 5.7, 1.02, 0.86);
      cagette(s, 1.35, 1.02, 2.62);
      tonnelet(s, 7.3, 1.02, 2.66, 0.28);
      lanternes(d, [[3.95, 3.0, 2.1, 0.95], [4.72, 3.4, 2.1, 0.7]], '#ffd070', '#e8601c');
    }
    if (v === 0) {
      sac(s, 2.8, 0, AVANT, 0.44);
      d.ombre(2.8, AVANT, 0.42, 0.34);
    } else if (v === 2) {
      bol(s, 5.6, 0, AVANT, 0.66, '#2e5a44', '#e8d8b4', 4, '#e8d8b4');
      d.ombre(5.6, AVANT, 0.5, 0.36);
    }
  },
};
