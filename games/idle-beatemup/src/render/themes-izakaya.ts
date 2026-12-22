// Décors de la région 2, l'izakaya (taverne japonaise générique, aucun lieu réel) :
// thèmes 4 à 7, ajoutés à la fin de THEMES. Mêmes repères que themes.ts : segment de
// x = 0 à 8, meubles z ∈ [2.1 ; 3.4], mur à z = 3,4, premier plan bas à z = -3.95.
//
// Aucun texte, aucun symbole : les motifs sont abstraits (bandes, points de couture).
// Chaque sol et chaque bas de comptoir est choisi pour faire ressortir les familles
// d'ennemis de son poste.

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Shape } from './lowpoly';
import type { Deco, Theme } from './themes';

// Pas d'import de valeur depuis themes.ts (il importe ce fichier).
const LEN = 8;
const FORE_Z = -3.95;

// --- Textures : planches et briques -------------------------------------------------

/** Bruit déterministe, pour le grain et les nuances d'une planche à l'autre. */
function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const PX = 192; // 2 m

/**
 * Appareillage de rectangles (planches ou briques) : `cols` × `rows` par tuile de 2 m,
 * une rangée sur deux décalée de `offset` (fraction de brique).
 */
function bond(
  scene: Scene, colors: string[], joint: string, cols: number, rows: number, offset: number, grain: 'x' | 'y' | 'none',
): Texture {
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const pal = colors.map(rgb);
  const cj = rgb(joint);
  const data = new Uint8Array(PX * PX * 4);
  const w = PX / cols;
  const h = PX / rows;
  for (let y = 0; y < PX; y++) {
    const row = Math.floor(y / h);
    const shift = ((row % 2) * offset + hash(row, 7) * (offset ? 0 : 1)) * w;
    for (let x = 0; x < PX; x++) {
      // Planches verticales : pas de décalage (cols grand, rows = 1).
      const sx = (x + (rows > 1 ? shift : 0)) % PX;
      const col = Math.floor(sx / w);
      const lx = sx - col * w;
      const ly = y - row * h;
      const edge = Math.min(lx + 0.5, w - lx - 0.5, rows > 1 ? Math.min(ly + 0.5, h - ly - 0.5) : 99);
      const j = Math.min(1, Math.max(0, 2 - edge));
      const c = pal[Math.floor(hash(col, row) * pal.length)];
      // Fil du bois : stries allongées dans le sens de la planche.
      const g = grain === 'y' ? hash(x >> 1, (y + col * 37) >> 5) : grain === 'x' ? hash((x + row * 53) >> 5, y >> 1) : hash(x >> 2, y >> 2);
      const n = 0.93 + g * 0.11 + (hash(x, y) - 0.5) * 0.04;
      const i = (y * PX + x) * 4;
      for (let k = 0; k < 3; k++) data[i + k] = Math.min(255, c[k] * n * (1 - j) + cj[k] * j);
      data[i + 3] = 255;
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, PX, PX, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// --- Éléments communs ---------------------------------------------------------------

/** Caisson continu et son plateau. */
function bar(s: Shape, body: string, top: string, lip: string): void {
  s.box(LEN, 0.9, 1.15, { color: body, pos: [LEN / 2, 0.45, 2.82], shade: 0.25 });
  s.box(LEN, 0.1, 1.34, { color: top, pos: [LEN / 2, 0.97, 2.75], shade: 0 });
  s.box(LEN, 0.045, 0.02, { color: lip, pos: [LEN / 2, 0.9, 2.08], shade: 0 });
}

/** Cylindre couché face à la salle (hublot, fond de tonneau). */
function disc(s: Shape, x: number, y: number, z: number, d: number, color: string, depth = 0.04, tess = 12): void {
  s.cyl(depth, d, d, tess, { color, pos: [x, y, z], rot: [Math.PI / 2, 0, 0], shade: 0 });
}

function plank(s: Shape, x: number, y: number, w: number, color: string, z = 3.18, d = 0.42): void {
  s.box(w, 0.08, d, { color, pos: [x, y, z], shade: 0 });
}

/** Bol évasé : pied, flancs, liseré. */
function bowl(s: Shape, x: number, y: number, z: number, d: number, color: string, rim: string): void {
  s.cyl(d * 0.42, d, d * 0.55, 10, { color, pos: [x, y + d * 0.21, z] });
  s.cyl(d * 0.07, d * 1.04, d * 1.04, 10, { color: rim, pos: [x, y + d * 0.42, z], shade: 0 });
}

function bowls(s: Shape, x: number, y: number, z: number, n: number, d: number, color: string, rim: string): void {
  for (let k = 0; k < n; k++) bowl(s, x, y + k * d * 0.2, z, d, color, rim);
}

/** Lanterne de papier unie, suspendue à un fil, qui oscille. */
function lantern(d: Deco, x: number, y: number, z: number, paper: string, glow: string, k = 1): void {
  const top = 6.4;
  const drop = top - y;
  d.move('sway', [x, top, z], (s, g) => {
    s.box(0.03, drop - 0.45 * k, 0.03, { color: '#1a1412', pos: [0, -(drop - 0.45 * k) / 2, 0], shade: 0 });
    // Corps annelé : trois troncs de cône empilés.
    g.cyl(0.24 * k, 0.62 * k, 0.46 * k, 10, { color: glow, top: paper, pos: [0, -drop + 0.26 * k, 0], shade: 0 });
    g.cyl(0.28 * k, 0.62 * k, 0.62 * k, 10, { color: paper, pos: [0, -drop, 0], shade: 0 });
    g.cyl(0.24 * k, 0.46 * k, 0.62 * k, 10, { color: paper, top: glow, pos: [0, -drop - 0.26 * k, 0], shade: 0 });
    for (const dy of [-0.14, 0.14]) s.cyl(0.02, 0.64 * k, 0.64 * k, 10, { color: '#5a2a1a', pos: [0, -drop + dy * k, 0], shade: 0 });
    for (const dy of [-0.43, 0.43]) s.cyl(0.1 * k, 0.36 * k, 0.36 * k, 10, { color: '#1a1412', pos: [0, -drop + dy * k, 0], shade: 0 });
  });
}

/** Rideau de porte court à pans : ondule autour de sa tringle. */
function curtain(d: Deco, x: number, y: number, z: number, n: number, cloth: string, mark: string, h = 0.95): void {
  const w = 0.56;
  d.s.box(n * w + 0.3, 0.07, 0.07, { color: '#3a2414', pos: [x, y + 0.05, z], shade: 0 });
  d.move('flap', [x, y, z], (s) => {
    for (let k = 0; k < n; k++) {
      const px = (k - (n - 1) / 2) * w;
      const zz = k % 2 ? 0.035 : 0;
      s.box(w - 0.05, h, 0.03, { color: cloth, pos: [px, -h / 2, zz], shade: 0.18 });
      // Motif abstrait : deux liserés et un point de couture.
      s.box(w - 0.05, 0.05, 0.035, { color: mark, pos: [px, -h + 0.14, zz - 0.003], shade: 0 });
      s.box(w - 0.05, 0.02, 0.035, { color: mark, pos: [px, -h + 0.24, zz - 0.003], shade: 0 });
      s.box(0.07, 0.07, 0.035, { color: mark, pos: [px, -h * 0.4, zz - 0.003], rot: [0, 0, Math.PI / 4], shade: 0 });
    }
  });
}

/** Tonnelet cerclé, fond vers la salle ou debout. */
function keg(s: Shape, x: number, y: number, z: number, r = 0.3): void {
  s.cyl(r * 1.9, r * 1.7, r * 1.7, 10, { color: '#a87840', top: '#c89858', pos: [x, y + r * 0.95, z] });
  for (const k of [0.3, 1.6]) s.cyl(0.05, r * 1.78, r * 1.78, 10, { color: '#4a3222', pos: [x, y + r * k, z], shade: 0 });
}

// --- 4. Comptoir cru : bois blond, indigo, glace et vivier ----------------------------

/** Aquarium mural : eau, algues, poissons qui vont et viennent, bulles. */
function tank(d: Deco, x: number): void {
  const s = d.s;
  const y = 2.3;
  s.box(3.5, 1.9, 0.1, { color: '#2a1a10', pos: [x, y, 3.34], shade: 0 });
  d.g.box(3.2, 1.62, 0.04, { color: '#0e4a6a', top: '#54b8d0', pos: [x, y, 3.27], shade: 0 });
  d.g.box(3.2, 0.05, 0.02, { color: '#d8f6ff', pos: [x, y + 0.72, 3.23], shade: 0 });
  d.g.box(3.2, 0.14, 0.03, { color: '#c8b080', pos: [x, y - 0.74, 3.23], shade: 0 });
  for (const [dx, h] of [[-1.35, 0.7], [-1.15, 0.45], [1.2, 0.85], [1.4, 0.5]]) {
    d.g.box(0.09, h, 0.02, { color: '#1a7a4a', top: '#4ab870', pos: [x + dx, y - 0.68 + h / 2, 3.22], rot: [0, 0, dx * 0.12], shade: 0 });
  }
  for (const k of [-1, 1]) s.box(0.12, 1.86, 0.16, { color: '#7a5230', pos: [x + k * 1.68, y, 3.22] });
  s.box(3.5, 0.14, 0.2, { color: '#7a5230', pos: [x, y + 0.9, 3.22] });
  s.box(3.5, 0.14, 0.34, { color: '#7a5230', pos: [x, y - 0.9, 3.18] });
  const fish: [number, number, string][] = [[0.3, -0.35, '#f08838'], [-0.22, 0.4, '#e8e4d8']];
  for (const [dy, dx, c] of fish) {
    d.move('swim', [x + dx, y + dy, 3.19], (_s, g) => {
      g.ball(0.26, { color: c, pos: [0, 0, 0], scale: [1.5, 0.8, 0.2], shade: 0.3 });
      g.extrude([[-0.15, 0], [-0.34, 0.13], [-0.34, -0.13]], 0.03, { color: c, shade: 0 });
      g.ball(0.04, { color: '#101418', pos: [0.1, 0.03, -0.04], shade: 0 });
    }, 0.85);
  }
  d.move('bubble', [x - 0.75, y - 0.65, 3.18], (_s, g) => {
    for (let i = 0; i < 3; i++) g.ball(0.09 - i * 0.018, { color: '#d8f6ff', pos: [(i % 2) * 0.08, i * 0.16, 0], shade: 0 });
  }, 1.0);
}

/** Vitrine réfrigérée sur lit de glace, posée sur le comptoir. */
function iceCase(d: Deco, x: number): void {
  const s = d.s;
  s.box(3.6, 0.1, 0.8, { color: '#24406a', pos: [x, 1.06, 2.66], shade: 0 });
  for (let k = 0; k < 22; k++) {
    s.box(0.2, 0.14, 0.2, { color: '#cfeaf2', top: '#ffffff', pos: [x - 1.66 + (k % 11) * 0.33, 1.14, 2.52 + Math.floor(k / 11) * 0.26], rot: [0.4 * (k % 3), 0.7 * k, 0.3], shade: 0.1 });
  }
  for (let k = 0; k < 5; k++) {
    const px = x - 1.4 + k * 0.7;
    s.box(0.42, 0.03, 0.2, { color: '#3f8a3a', pos: [px, 1.22, 2.55], rot: [0, 0.3, 0], shade: 0 });
    if (k % 2) for (let j = 0; j < 3; j++) s.ball(0.17, { color: '#d85a6a', top: '#f8d0c8', pos: [px - 0.16 + j * 0.16, 1.27, 2.55], scale: [1, 0.55, 1] });
    else s.box(0.34, 0.11, 0.17, { color: k === 2 ? '#c82a3a' : '#f07a38', top: k === 2 ? '#e8606a' : '#ffa870', pos: [px, 1.29, 2.55], shade: 0 });
  }
  // Vitre : montants et barre haute en inox.
  for (const k of [-1, 0, 1]) s.box(0.06, 0.55, 0.06, { color: '#dce8ee', pos: [x + k * 1.82, 1.34, 2.2], shade: 0 });
  s.box(3.7, 0.07, 0.1, { color: '#dce8ee', top: '#ffffff', pos: [x, 1.63, 2.2], shade: 0 });
  d.steam(x - 1.0, 1.15, 2.35, 0.45);
}

const cru: Theme = {
  floor: ['#647e8c', '#5c7482', '#34444e'],
  wall: ['#d8b684', '#d0ac78', '#8a6a44'],
  wallTile: 8,
  bg: '#101c2c',
  floorMap: (sc) => bond(sc, ['#66808e', '#5e7886', '#6c8694'], '#38505c', 2, 4, 0.5, 'none'),
  wallMap: (sc) => bond(sc, ['#d8b684', '#cca878', '#e0c090', '#c49c6a'], '#8a6a44', 6, 1, 0, 'y'),
  build(d, i) {
    const s = d.s;
    // Comptoir à lattes : brun moyen, pour détacher les chairs claires et orangées.
    bar(s, '#4a3020', '#e8c894', '#24406a');
    for (let k = 0; k < 16; k++) s.box(0.3, 0.74, 0.04, { color: '#7a5230', top: '#8a6038', pos: [0.25 + k * 0.5, 0.45, 2.22] });
    // Poutres du haut de cloison.
    s.box(LEN, 0.2, 0.2, { color: '#7a5230', pos: [LEN / 2, 3.72, 3.3], shade: 0 });
    s.box(0.2, 3.7, 0.14, { color: '#7a5230', pos: [0.1, 1.85, 3.33] });
    const v = i % 3;
    if (v === 1) {
      tank(d, 4);
      // Seaux en bois.
      for (const [x, r] of [[0.9, 0.3], [7.1, 0.24]]) keg(s, x, 1.02, 2.65, r);
      curtain(d, 7.0, 3.58, 2.95, 3, '#24406a', '#e8f0f6', 0.8);
    } else if (v === 2) {
      iceCase(d, 4);
      curtain(d, 4, 3.58, 2.95, 8, '#24406a', '#e8f0f6');
    } else {
      curtain(d, 1.6, 3.58, 2.95, 4, '#24406a', '#e8f0f6');
      // Étagères de bols.
      for (const y of [1.9, 2.65]) plank(s, 5.6, y, 3.6, '#7a5230');
      for (let k = 0; k < 6; k++) {
        bowls(s, 4.1 + k * 0.6, 1.94, 3.16, 1 + (k % 3), 0.42, k % 2 ? '#e8e4d8' : '#24406a', k % 2 ? '#24406a' : '#e8e4d8');
        if (k % 3 !== 1) bowls(s, 4.1 + k * 0.6, 2.69, 3.16, 1 + ((k + 1) % 2), 0.4, k % 2 ? '#b8302a' : '#cfeaf2', '#f4ecd8');
      }
      lantern(d, 7.6, 3.3, 2.0, '#f4e4c0', '#ffd890', 0.8);
      // Planche, natte à rouler et couteau (à plat).
      s.box(1.0, 0.07, 0.6, { color: '#e8d0a0', pos: [1.6, 1.05, 2.45], shade: 0 });
      s.box(0.6, 0.03, 0.07, { color: '#c8d0d8', pos: [1.55, 1.1, 2.35], rot: [0, 0.35, 0], shade: 0 });
      for (let k = 0; k < 9; k++) s.cyl(0.55, 0.055, 0.055, 5, { color: k % 2 ? '#a8b858' : '#c0c870', pos: [2.75 + k * 0.065, 1.05, 2.5], rot: [Math.PI / 2, 0, 0], shade: 0 });
    }
    if (v === 0) {
      // Seau de glace au premier plan.
      s.cyl(0.4, 0.6, 0.48, 10, { color: '#a87848', pos: [3.0, 0.2, FORE_Z] });
      s.cyl(0.05, 0.63, 0.63, 10, { color: '#24406a', pos: [3.0, 0.3, FORE_Z], shade: 0 });
      for (let k = 0; k < 6; k++) s.box(0.16, 0.14, 0.16, { color: '#cfeaf2', top: '#ffffff', pos: [2.85 + (k % 3) * 0.15, 0.45, FORE_Z - 0.08 + Math.floor(k / 3) * 0.16], rot: [k, k * 2, 0.3], shade: 0 });
    }
  },
};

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

const bouillons: Theme = {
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

const friture: Theme = {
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

const passeIzakaya: Theme = {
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

/** Index 4 à 7 de THEMES, dans l'ordre des postes de l'izakaya. */
export const IZAKAYA_THEMES: Theme[] = [cru, bouillons, friture, passeIzakaya];
