// Éléments communs aux quatre décors de l'izakaya (taverne générique, aucun lieu réel,
// aucun texte ni symbole : motifs abstraits).

import type { Shape } from './lowpoly';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Scene } from '@babylonjs/core/scene';
import type { Deco } from './themes';

/** Longueur d'un segment et profondeur du premier plan. */
export const LEN = 8;
export const FORE_Z = -3.95;

// --- Textures : planches et briques -------------------------------------------------

/** Bruit déterministe, pour le grain et les nuances d'une planche à l'autre. */
export function hash(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export const PX = 192; // 2 m

/**
 * Appareillage de rectangles (planches ou briques) : `cols` × `rows` par tuile de 2 m,
 * une rangée sur deux décalée de `offset` (fraction de brique).
 */
export function bond(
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
export function bar(s: Shape, body: string, top: string, lip: string): void {
  s.box(LEN, 0.9, 1.15, { color: body, pos: [LEN / 2, 0.45, 2.82], shade: 0.25 });
  s.box(LEN, 0.1, 1.34, { color: top, pos: [LEN / 2, 0.97, 2.75], shade: 0 });
  s.box(LEN, 0.045, 0.02, { color: lip, pos: [LEN / 2, 0.9, 2.08], shade: 0 });
}

/** Cylindre couché face à la salle (hublot, fond de tonneau). */
export function disc(s: Shape, x: number, y: number, z: number, d: number, color: string, depth = 0.04, tess = 12): void {
  s.cyl(depth, d, d, tess, { color, pos: [x, y, z], rot: [Math.PI / 2, 0, 0], shade: 0 });
}

export function plank(s: Shape, x: number, y: number, w: number, color: string, z = 3.18, d = 0.42): void {
  s.box(w, 0.08, d, { color, pos: [x, y, z], shade: 0 });
}

/** Bol évasé : pied, flancs, liseré. */
export function bowl(s: Shape, x: number, y: number, z: number, d: number, color: string, rim: string): void {
  s.cyl(d * 0.42, d, d * 0.55, 10, { color, pos: [x, y + d * 0.21, z] });
  s.cyl(d * 0.07, d * 1.04, d * 1.04, 10, { color: rim, pos: [x, y + d * 0.42, z], shade: 0 });
}

export function bowls(s: Shape, x: number, y: number, z: number, n: number, d: number, color: string, rim: string): void {
  for (let k = 0; k < n; k++) bowl(s, x, y + k * d * 0.2, z, d, color, rim);
}

/** Lanterne de papier unie, suspendue à un fil, qui oscille. */
export function lantern(d: Deco, x: number, y: number, z: number, paper: string, glow: string, k = 1): void {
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
export function curtain(d: Deco, x: number, y: number, z: number, n: number, cloth: string, mark: string, h = 0.95): void {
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
export function keg(s: Shape, x: number, y: number, z: number, r = 0.3): void {
  s.cyl(r * 1.9, r * 1.7, r * 1.7, 10, { color: '#a87840', top: '#c89858', pos: [x, y + r * 0.95, z] });
  for (const k of [0.3, 1.6]) s.cyl(0.05, r * 1.78, r * 1.78, 10, { color: '#4a3222', pos: [x, y + r * k, z], shade: 0 });
}
