// Décor : 6. Friture et braise : briques noircies en relief, fonte et laiton, gril à
// braises, bac à friture (voir le mode d'emploi en tête de themes.ts).

import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, brosse, bruit, carreaux, enduit, faces, fois, melange, nappe, plateau, rgb, tour, tube, veine } from './decor-outils';
import { bouteilles, lanternes, poutre, tonnelet, tourPeint } from './themes-cru';

const SUIE = ['#3a2014', '#54301a', '#24140c'];

/** Brochette : bâton de bambou, morceaux laqués et grillés, tronçons verts. */
function brochette(s: Shape, x: number, y: number, z: number, k: number): void {
  tube(s, [x, y, z - 0.42], [x, y, z + 0.34], 0.014, '#d8b878', 0.2, 4);
  for (let j = 0; j < 3; j++) {
    const zz = z - 0.2 + j * 0.2;
    if (j === 1 && k % 2) {
      tour(s, [x - 0.09, y, zz], [[0.001, 0, '#c8d870'], [0.062, 0.005, '#6a9a30'], [0.065, 0.175, '#a8c050'], [0.001, 0.18, '#e8e8a0']], 8, { lustre: 0.4, rot: [0, 0, -Math.PI / 2] });
      continue;
    }
    tourPeint(s, [x, y - 0.07, zz], [[0.001, 0], [0.072, 0.022], [0.092, 0.07], [0.07, 0.115], [0.001, 0.14]], 9,
      (_p, i, q) => fois(melange(rgb('#6a2408'), rgb('#e88a2c'), bruit(i * 2.7 + k, q * 3.1 + j)), (i + q) % 4 === 0 ? 0.55 : 1), 0.65);
  }
}

/** Long gril de fonte : lit de braises qui palpitent, brochettes, étincelles, fumée. */
function gril(d: Deco, x: number, w: number): void {
  const s = d.s;
  bloc(s, [x, 1.16, 2.68], w, 0.28, 0.82, { color: '#141012', top: '#3a3234', c: 0.05, lustre: 0.45 });
  for (let k = -3; k <= 3; k++) s.ball(0.07, { color: '#e8b848', pos: [x + (k * (w - 0.4)) / 6, 1.14, 2.26] });
  bloc(s, [x, 1.25, 2.26], w, 0.05, 0.05, { color: '#a87820', top: '#f0c860', lustre: 0.85, c: 0.012 });
  // Lit rougeoyant.
  enduit(d.g, x - w / 2 + 0.1, x + w / 2 - 0.1, 1.22, 1.4, 2.95, (px, py) => melange(rgb('#e8500c'), rgb('#2a0804'), (py - 1.22) / 0.18 + bruit(px * 6, 1) * 0.4), 0.2);
  faces(d.g, [{ p: [[x - w / 2 + 0.1, 1.305, 2.32], [x + w / 2 - 0.1, 1.305, 2.32], [x + w / 2 - 0.1, 1.305, 2.95], [x - w / 2 + 0.1, 1.305, 2.95]], c: [rgb('#b83408'), rgb('#b83408'), rgb('#4a0c04'), rgb('#4a0c04')] }], 0, [x, 0, 2.6]);
  const n = Math.round(w * (d.bas ? 4 : 6.5));
  for (const moitie of [0, 1]) {
    d.move('pulse', [x, 1.32, 2.68], (_m, g) => {
      for (let k = moitie; k < n; k += 2) {
        const px = -w / 2 + 0.16 + (k / n) * (w - 0.3);
        const chaud = bruit(k, 3);
        g.box(0.1 + chaud * 0.08, 0.07, 0.14, {
          color: chaud > 0.6 ? '#ff8a1a' : '#d8340a', top: chaud > 0.35 ? '#ffd860' : '#ff7a20',
          pos: [px, bruit(k, 8) * 0.03, (bruit(k, 5) - 0.5) * 0.46], rot: [bruit(k, 2) * 0.5, k * 1.9, 0.2], shade: 0.4,
        });
      }
    });
  }
  // Ouvreau : la braise se voit aussi par la fente de la façade.
  const fente = w - 0.6;
  enduit(d.g, x - fente / 2, x + fente / 2, 1.07, 1.2, 2.262, (px, py) => melange(rgb('#3a0c04'), rgb('#ff8a1a'), Math.max(0, 1 - (py - 1.07) / 0.13) * (0.4 + bruit(px * 9, 2) * 0.8)), 0.18);
  for (let k = 0; k <= Math.round(fente / 0.24); k++) bloc(s, [x - fente / 2 + (k * fente) / Math.round(fente / 0.24), 1.135, 2.252], 0.035, 0.14, 0.02, { color: '#1c1618', top: '#4a4044', lustre: 0.5, c: 0.006 });
  // Grille et brochettes.
  for (const dz of [-0.3, 0.22]) tube(s, [x - w / 2 + 0.05, 1.41, 2.68 + dz], [x + w / 2 - 0.05, 1.41, 2.68 + dz], 0.022, '#8a8a94', 0.85, 6);
  const nb = Math.round((w - 0.3) / 0.58);
  for (let k = 0; k < nb; k++) brochette(s, x - ((nb - 1) * 0.58) / 2 + k * 0.58, 1.475, 2.66, k);
  d.move('bubble', [x - w * 0.22, 1.45, 2.45], (_m, g) => {
    for (let k = 0; k < 5; k++) g.box(0.022, 0.075, 0.015, { color: '#ff8a20', top: '#ffe070', pos: [(k % 2) * 0.3 + k * 0.3 - 0.4, k * 0.17, (k % 3) * 0.08], rot: [0, 0, 0.5 - k * 0.2], shade: 0 });
  }, 1.2);
  d.steam(x + 0.4, 1.62, 2.7, 0.85);
  d.lueur(x, 1.55, w * 0.55, 0.75, '#ff6a1a', 0.24);
}

/** Beignet doré : pâte boursouflée autour d'une crevette dont la queue dépasse. */
function beignet(s: Shape, x: number, y: number, z: number, angle: number): void {
  const prof: [number, number][] = [[-0.19, 0.012], [-0.12, 0.062], [-0.02, 0.085], [0.09, 0.072], [0.17, 0.04], [0.19, 0.006]];
  const c = Math.cos(angle);
  const sn = Math.sin(angle);
  nappe(
    s, 9, prof.length,
    (i, j) => {
      const t = (i / 9) * Math.PI * 2;
      const r = prof[j][1] * (1 + (bruit(i * 3.3 + angle, j * 5.1) - 0.5) * 0.55);
      const u = prof[j][0];
      return [x + c * u - sn * Math.cos(t) * r, y + Math.sin(t) * r * 0.85, z + sn * u + c * Math.cos(t) * r];
    },
    (_p, i, j) => melange(rgb('#b86a10'), rgb('#ffd060'), bruit(i * 1.9, j * 2.3 + angle)),
    { boucle: true, lustre: 0.45, dedans: (p) => [p[0], y, z] },
  );
  s.extrude([[0, -0.015], [0.11, -0.055], [0.085, 0.005], [0.11, 0.06], [0, 0.015]], 0.02, { color: '#d8421c', top: '#ff8a50', pos: [x + c * 0.18, y + 0.02, z + sn * 0.18], rot: [0.3, -angle, 0], shade: 0 });
}

/** Bac à friture en inox, huile qui grésille, panier et égouttoir garni. */
function friteuse(d: Deco, x: number): void {
  const s = d.s;
  bloc(s, [x, 1.27, 2.68], 1.7, 0.5, 0.85, { color: '#7a848c', top: '#c0c8d0', c: 0.06, lustre: 0.8 });
  brosse(s, x - 0.78, x + 0.78, 1.08, 1.46, 2.25, '#9aa4ac', 0.82);
  for (const k of [-0.45, 0, 0.45]) s.cyl(0.03, 0.11, 0.11, 10, { color: '#d8a840', pos: [x + k, 1.2, 2.21], rot: [Math.PI / 2, 0, 0], shade: 0 });
  bloc(s, [x, 1.545, 2.68], 1.82, 0.07, 0.97, { color: '#8a6418', top: '#e8bc50', c: 0.025, lustre: 0.85 });
  enduit(d.g, x - 0.8, x + 0.8, 1.575, 1.59, 2.3, () => rgb('#c87808'), 0.4);
  faces(d.g, [{ p: [[x - 0.8, 1.588, 2.3], [x + 0.8, 1.588, 2.3], [x + 0.8, 1.588, 3.06], [x - 0.8, 1.588, 3.06]], c: [rgb('#e89c10'), rgb('#f0ac18'), rgb('#a85c04'), rgb('#a86004')] }], 0, [x, 0, 2.7]);
  for (const [dx, dz] of [[-0.45, -0.25], [0.3, 0.02]]) {
    d.move('bubble', [x + dx, 1.57, 2.68 + dz], (_m, g) => {
      for (const [px, pz, r] of [[0, 0, 0.1], [0.17, 0.08, 0.065], [-0.12, 0.12, 0.05], [0.07, -0.14, 0.055]]) {
        g.ball(r, { color: '#ffc830', top: '#fff8c0', pos: [px, 0, pz], scale: [1, 0.7, 1], shade: 0.3 });
      }
    }, 0.2);
  }
  // Panier au bord : treillis et manche.
  for (let k = 0; k < 5; k++) tube(s, [x + 0.2 + k * 0.13, 1.62, 2.5], [x + 0.2 + k * 0.13, 1.8, 2.95], 0.012, '#c8ced4', 0.85, 4);
  for (const [y, z] of [[1.61, 2.48], [1.71, 2.73], [1.81, 2.96]]) tube(s, [x + 0.18, y, z], [x + 0.76, y, z], 0.015, '#d8dee4', 0.85, 5);
  tube(s, [x + 0.47, 1.66, 2.5], [x + 0.62, 1.95, 2.14], 0.03, '#3a2012', 0.45, 7);
  // Égouttoir.
  bloc(s, [x + 1.75, 1.06, 2.6], 1.35, 0.07, 0.62, { color: '#4a4650', top: '#76727c', c: 0.02, lustre: 0.6 });
  for (let k = 0; k < 7; k++) tube(s, [x + 1.18 + k * 0.19, 1.12, 2.32], [x + 1.18 + k * 0.19, 1.12, 2.88], 0.014, '#c8ced4', 0.85, 4);
  for (let k = 0; k < 5; k++) beignet(s, x + 1.3 + k * 0.23, 1.21 + (k % 2) * 0.05, 2.55 + (k % 3) * 0.1, 1.2 + bruit(k, 2) * 0.8);
  d.steam(x - 0.2, 1.72, 2.6, 0.65);
  d.lueur(x, 1.6, 1.3, 0.7, '#ffb030', 0.14);
}

/** Lamelles de menu en bois veiné sur leur tasseau : bandeau coloré et motifs abstraits. */
function lamelles(s: Shape, x: number, n: number): void {
  const bois = [rgb('#b88a50'), rgb('#dcb478'), rgb('#a47840')];
  bloc(s, [x, 3.2, 3.3], n * 0.3 + 0.24, 0.11, 0.1, { color: '#3a2214', top: '#6a4226', lustre: 0.4 });
  for (let k = 0; k < n; k++) {
    const px = x + (k - (n - 1) / 2) * 0.3;
    const h = 0.82 + ((k * 3) % 4) * 0.06;
    nappe(s, 4, 7, (i, j) => [px - 0.11 + [0, 0.025, 0.195, 0.22][i], 3.11 - h + (j / 6) * h, 3.27 + (i === 0 || i === 3 ? 0.022 : 0)],
      (p, i) => fois(veine(bois, p[1] + k * 1.7, p[0] * 0.8), i === 0 ? 0.66 : i === 3 ? 0.8 : 0.92 + bruit(k, 4) * 0.14), { lustre: 0.3, dedans: (p) => [p[0], p[1], 3.4] });
    s.box(0.225, 0.11, 0.012, { color: ['#8a2a1c', '#2e4a3a', '#24406a'][k % 3], pos: [px, 2.99, 3.258], shade: 0.15 });
    for (let j = 0; j < 2 + (k % 2); j++) s.cyl(0.01, 0.075 - j * 0.012, 0.075 - j * 0.012, 7, { color: '#3a2012', pos: [px + ((j + k) % 2 ? 0.02 : -0.02), 2.8 - j * 0.14, 3.262], rot: [Math.PI / 2, 0, 0], shade: 0 });
    s.ball(0.035, { color: '#d8a840', pos: [px, 3.14, 3.25] });
  }
}

/** Caisse cerclée de laiton, pleine de charbon de bois. */
function charbon(s: Shape, x: number, y: number, z: number): void {
  plateau(s, x - 0.48, x + 0.48, y + 0.3, z - 0.29, z - 0.23, 0.3, { tons: ['#6a4424', '#8a6034', '#523418'], lame: 4 });
  for (const k of [-1, 1]) {
    bloc(s, [x + k * 0.47, y + 0.15, z], 0.05, 0.3, 0.56, { color: '#5a3a1c', top: '#8a6034' });
    bloc(s, [x + k * 0.38, y + 0.15, z - 0.3], 0.08, 0.32, 0.03, { color: '#8a6418', top: '#e8bc50', lustre: 0.85, c: 0.01 });
  }
  for (let k = 0; k < 8; k++) {
    const a: V3 = [x - 0.34 + (k % 4) * 0.2, y + 0.31 + (k % 3) * 0.03, z - 0.18 + Math.floor(k / 4) * 0.2];
    tour(s, a, [[0.001, 0, '#2a2830'], [0.065, 0.01, '#141216'], [0.072, 0.29, '#262430'], [0.001, 0.3, '#5a5660']], 6, { lustre: 0.55, rot: [0.5 - bruit(k, 1), 0, -1.25 + bruit(k, 2) * 0.5] });
  }
}

/** Hotte de fonte noire à liseré de laiton. */
function hotte(s: Shape, x: number): void {
  const niveaux: [number, number, number][] = [[2.76, 1.55, 2.45], [3.04, 1.2, 2.62], [3.34, 0.92, 2.82], [3.56, 0.8, 2.92]];
  nappe(s, 13, niveaux.length, (i, j) => {
    const u = (i / 12) * 2 - 1;
    return [x + u * niveaux[j][1], niveaux[j][0], niveaux[j][2] + u ** 6 * 0.45];
  }, (p, i, j) => fois(rgb('#2e262a'), 0.75 + j * 0.12 + Math.max(0, 1 - Math.abs(p[0] - x - 0.5) / 1.4) * 0.5 + bruit(i, j) * 0.15), { lustre: 0.65, dedans: (p) => [x, p[1], MUR] });
  bloc(s, [x, 2.73, 2.47], 3.18, 0.12, 0.12, { color: '#8a6418', top: '#f0c860', lustre: 0.88, c: 0.035 });
  for (let k = -3; k <= 3; k++) s.ball(0.06, { color: '#f8d070', pos: [x + k * 0.47, 2.73, 2.4] });
  tourPeint(s, [x, 3.54, 3.18], [[0.42, 0], [0.42, 1], [0.42, 2.5]], 12, () => rgb('#241e22'), 0.6);
  tour(s, [x, 3.62, 3.18], [[0.42, -0.05, '#6a4a10'], [0.47, 0, '#e8bc50'], [0.42, 0.05, '#8a6418']], 12, { lustre: 0.85 });
}

/** Applique grillagée : niche de braise dans la brique. */
function niche(d: Deco, x: number, y: number): void {
  enduit(d.g, x - 0.36, x + 0.36, y - 0.3, y + 0.3, 3.35, (px, py) => melange(rgb('#ffb040'), rgb('#5a1004'), Math.hypot((px - x) / 0.36, (py - y + 0.15) / 0.42)), 0.12);
  for (const k of [-0.22, 0, 0.22]) tube(d.s, [x + k, y - 0.32, 3.3], [x + k, y + 0.32, 3.3], 0.022, '#1c1618', 0.6, 5);
  for (const k of [-1, 1]) bloc(d.s, [x, y + k * 0.36, 3.31], 0.94, 0.11, 0.12, { color: '#3a2a28', top: '#6a4a40', lustre: 0.3 });
}

export const friture: Theme = {
  floor: ['#5c5658', '#534e52', '#2a2628'],
  wall: ['#5a2a20', '#6a3226', '#24120e'],
  wallTile: 8,
  bg: '#0e0808',
  flatWall: false,
  ambiance: { brume: '#4a2c20', ton: '#fff0e4', haut: 0.55, sol: 0.88 },
  build(d, i) {
    const s = d.s;
    // Mur de briques en relief, noirci vers le haut ; poutre et enduit de suie.
    carreaux(s, 0, 8, 0.9, 4.2, MUR, { tw: 0.46, th: 0.19, colors: ['#7a3020', '#66281a', '#8a3c24', '#4c2018', '#5a3020'], joint: '#2a1a14', lustre: 0.12, quinconce: true });
    enduit(s, 0, 8, 4.2, 6, MUR, (x, y) => fois(rgb('#24140e'), 0.7 + bruit(x * 2, y * 2) * 0.6), 0.5);
    poutre(s, 4.3, 0.24, 3.18, SUIE);
    // Comptoir de fonte : tôles rivetées, montants et barre de laiton.
    bloc(s, [4, 0.07, 2.4], 8, 0.14, 0.3, { color: '#0c0a0c', c: 0.02 });
    enduit(s, 0, 8, 0.1, 0.92, 2.3, (_x, y) => fois(rgb('#1c1618'), 0.9 + y * 0.2), 0.8);
    for (let k = 0; k < 4; k++) {
      const x = 1 + k * 2;
      bloc(s, [x, 0.49, 2.25], 1.82, 0.7, 0.07, { color: '#1e181c', top: '#40363c', c: 0.045, lustre: 0.55 });
      for (const dx of [-0.8, 0.8]) for (const y of [0.24, 0.74]) s.cyl(0.03, 0.07, 0.085, 7, { color: '#e8bc50', pos: [x + dx, y, 2.2], rot: [Math.PI / 2, 0, 0], shade: 0 });
    }
    tube(s, [0, 0.83, 2.13], [8, 0.83, 2.13], 0.038, '#e8b848', 0.9, 8);
    bloc(s, [4, 0.97, 2.72], 8, 0.1, 1.3, { color: '#2c262a', top: '#585056', c: 0.03, lustre: 0.55 });
    const v = i % 3;
    if (v === 1) {
      lamelles(s, 4, 11);
      gril(d, 4, 4.4);
      lanternes(d, [[0.75, 3.0, 2.15, 0.95], [7.25, 3.0, 2.15, 0.95]], '#ffe8b0', '#d87830');
    } else if (v === 2) {
      hotte(s, 2.6);
      friteuse(d, 2.6);
      charbon(s, 6.3, 1.02, 2.66);
      tonnelet(s, 7.45, 1.02, 2.7, 0.3);
      niche(d, 6.5, 2.45);
      lanternes(d, [[5.3, 3.2, 2.15, 0.85]], '#ffe8b0', '#d87830');
    } else {
      lamelles(s, 2.5, 9);
      for (const [x, y] of [[5.4, 1.02], [6.1, 1.02], [5.75, 1.6]]) tonnelet(s, x, y, 2.72, 0.29);
      bouteilles(s, 6.4, 2.6, 7, ['#2e4a3a', '#c8b890', '#2e4a3a', '#6a2418']);
      gril(d, 2.0, 2.4);
      niche(d, 7.4, 1.7);
      lanternes(d, [[4.35, 2.95, 2.15, 0.9]], '#ffe8b0', '#d87830');
    }
    if (v === 0) {
      // Tabouret au premier plan : assise ronde bombée, pieds écartés.
      tour(s, [3.0, 0.44, AVANT], [[0.28, 0, '#5a2014'], [0.33, 0.03, '#8a3422'], [0.32, 0.09, '#b04c2c'], [0.2, 0.12, '#c05c38'], [0.001, 0.13, '#c86840']], 14, { lustre: 0.6 });
      for (const k of [-1, 1]) for (const j of [-1, 1]) tube(s, [3 + k * 0.18, 0.46, AVANT + j * 0.14], [3 + k * 0.26, 0, AVANT + j * 0.2], 0.036, '#6a4424', 0.35, 7);
      d.ombre(3, AVANT, 0.45, 0.35);
    } else if (v === 2) {
      charbon(s, 5.4, 0, AVANT);
      d.ombre(5.4, AVANT, 0.62, 0.38);
    }
  },
};
