// Décor : 8. La Criée (la Cambuse, poste 1) : la plage à midi. Ciel ouvert, lagon et récif
// au fond, ponton, étal de glace « Pêche du jour », barque retournée en comptoir, casiers,
// filets et ardoises. Le lointain est peint (surfaces lumineuses, plan du fond) : bandes du
// lagon de plus en plus serrées vers l'horizon. Trois mouvements au plus par segment :
// la barque qui tangue, le filet qui balance, les reflets de l'eau.

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, bruit, faces, fois, melange, nappe, rgb, tour, tube, veine, type Face, type RGB } from './decor-outils';

const TAU = Math.PI * 2;
/** Horizon de la mer sur le plan peint. */
const HORIZON = 2.72;
const PALE = ['#b09472', '#c4aa86', '#9a7e5e'];

// --- Sable -----------------------------------------------------------------------------

function sable(scene: Scene): Texture {
  const px = 512;
  const data = new Uint8Array(px * px * 4);
  const h = (i: number, j: number, n: number) => bruit(((i % n) + n) % n + n * 7, ((j % n) + n) % n);
  // Bruit périodique : n mailles sur la tuile.
  const doux = (x: number, y: number, n: number) => {
    const u = (x / px) * n, v = (y / px) * n;
    const i = Math.floor(u), j = Math.floor(v);
    const fu = (u - i) ** 2 * (3 - 2 * (u - i)), fv = (v - j) ** 2 * (3 - 2 * (v - j));
    return (h(i, j, n) * (1 - fu) + h(i + 1, j, n) * fu) * (1 - fv) + (h(i, j + 1, n) * (1 - fu) + h(i + 1, j + 1, n) * fu) * fv;
  };
  const a = rgb('#c8a676'), b = rgb('#d6ba8a'), ombre = rgb('#a8875c');
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      let c = melange(a, b, doux(x, y, 5));
      // Rides du vent : crêtes claires, creux dans l'ombre.
      const r = Math.sin((y / px) * TAU * 13 + Math.sin((x / px) * TAU * 2) * 1.6 + doux(x, y, 8) * 5);
      const force = 0.35 + doux(x + 90, y + 40, 4) * 0.9;
      if (r > 0.6) c = melange(c, b, (r - 0.6) * 1.4 * force);
      else if (r < -0.55) c = melange(c, ombre, (-0.55 - r) * 0.9 * force);
      c = fois(c, 0.95 + bruit(x / 1.6, y / 1.6) * 0.1);
      const i = (y * px + x) * 4;
      for (let n = 0; n < 3; n++) data[i + n] = Math.min(255, 255 * c[n]);
      data[i + 3] = 255;
    }
  }
  // Coquillages et graviers semés, avec leur ombre.
  const tons = ['#f0e4cc', '#c8785c', '#a89274', '#ecc4a8', '#8a7458'].map(rgb);
  for (let k = 0; k < 120; k++) {
    const cx = bruit(k * 3.7, 1.3) * px, cy = bruit(k * 5.1, 9.7) * px;
    const r = 1.6 + bruit(k * 2.3, 4) * (k % 9 ? 2.4 : 5.5);
    const col = tons[k % tons.length];
    for (let dy = -8; dy <= 9; dy++) {
      for (let dx = -10; dx <= 10; dx++) {
        const d = Math.hypot(dx / 1.3, dy) / r, o = Math.hypot((dx - 1) / 1.3, dy + 2) / r;
        if (d > 1 && o > 1) continue;
        const i = ((((Math.round(cy + dy) % px) + px) % px) * px + ((Math.round(cx + dx) % px) + px) % px) * 4;
        const strie = k % 9 ? 1 : 0.88 + 0.16 * Math.abs(Math.sin(Math.atan2(dy + r, dx) * 7));
        for (let n = 0; n < 3; n++) data[i + n] = d <= 1 ? Math.min(255, 255 * col[n] * strie * (1 + dy * 0.02)) : data[i + n] * 0.82;
      }
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, px, px, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// --- Lettres à la craie et panneaux ------------------------------------------------------

// Alphabet au trait sur une grille 4 × 6 : « x y x y … ; … » = lignes brisées.
const GLYPHES: Record<string, string> = {
  A: '0 0 2 6 4 0;1 2 3 2', B: '0 0 0 6 3 6 4 5 3 3 0 3;3 3 4 1.5 3 0 0 0', C: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1',
  D: '0 0 0 6 2.5 6 4 4.5 4 1.5 2.5 0 0 0', E: '4 6 0 6 0 0 4 0;0 3 3 3', G: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1 4 3 2 3',
  H: '0 0 0 6;4 0 4 6;0 3 4 3', I: '2 0 2 6', J: '3 6 3 1 2 0 1 0 0 1', L: '0 6 0 0 3.5 0', M: '0 0 0 6 2 2.5 4 6 4 0',
  N: '0 0 0 6 4 0 4 6', O: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0', P: '0 0 0 6 3 6 4 5 4 4 3 3 0 3',
  Q: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0;2.5 1.8 4.2 -0.4', R: '0 0 0 6 3 6 4 5 4 4 3 3 0 3;2 3 4 0',
  S: '4 5 3 6 1 6 0 5 0 4 1 3 3 3 4 2 4 1 3 0 1 0 0 1', T: '0 6 4 6;2 6 2 0', U: '0 6 0 1.5 1 0 3 0 4 1.5 4 6',
  V: '0 6 2 0 4 6', Y: '0 6 2 3 4 6;2 3 2 0',
  '.': '2 0 2 0.6', ',': '2.2 0.6 1.6 -0.8', '’': '2 6 1.6 4.6',
};
const ACCENTS: Record<string, [string, string]> = {
  É: ['E', '1.5 6.8 3 7.8'], È: ['E', '1.5 7.8 3 6.8'], Ê: ['E', '0.8 6.8 2 7.8 3.2 6.8'], À: ['A', '1 7.8 2.6 6.8'],
};

/** Écrit `texte` centré en (x, y), capitales de hauteur `h`, au plan `z`. */
function ecrire(s: Shape, texte: string, x: number, y: number, z: number, h: number, color: string): void {
  const u = h / 6;
  const etroit = 'I.,’';
  const large = (ch: string) => (ch === ' ' ? 3 : etroit.includes(ch) ? 2.4 : 5.7) * u;
  let px = x - ([...texte].reduce((a, ch) => a + large(ch), 0) - 1.7 * u) / 2;
  const liste: Face[] = [];
  const t = rgb(color);
  const e = h * 0.08;
  for (const ch of texte) {
    const acc = ACCENTS[ch];
    const g = acc ? `${GLYPHES[acc[0]]};${acc[1]}` : GLYPHES[ch];
    const dx = etroit.includes(ch) ? -1.15 * u : 0;
    for (const trait of g?.split(';') ?? []) {
      const n = trait.split(' ').map(Number);
      for (let i = 0; i + 3 < n.length; i += 2) {
        const x0 = px + dx + n[i] * u, y0 = y - h / 2 + n[i + 1] * u, x1 = px + dx + n[i + 2] * u, y1 = y - h / 2 + n[i + 3] * u;
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        const ax = ((x1 - x0) / l) * e, ay = ((y1 - y0) / l) * e;
        liste.push({ p: [[x0 - ax + ay, y0 - ay - ax, z], [x1 + ax + ay, y1 + ay - ax, z], [x1 + ax - ay, y1 + ay + ax, z], [x0 - ax - ay, y0 - ay + ax, z]], c: t });
      }
    }
    px += large(ch);
  }
  faces(s, liste, 0);
}

/** Ardoise ou planche peinte : cadre de bois flotté, lignes à la craie, pieux au besoin. */
export function ardoise(d: Deco, x: number, y: number, w: number, lignes: string[], o: { h?: number; fond?: string; encre?: string; pieds?: boolean; z?: number } = {}): void {
  const s = d.s;
  const h = o.h ?? 0.15;
  const haut = lignes.length * h * 1.8 + h * 0.8;
  const z = o.z ?? 2.62;
  if (o.pieds) for (const k of [-0.42, 0.42]) tube(s, [x + k * w, 0, z + 0.1], [x + k * w, y, z + 0.1], 0.05, '#7a5c3c', 0.2, 6);
  bloc(s, [x, y, z + 0.06], w, haut, 0.07, { color: o.fond ?? '#24403c', top: o.fond ?? '#2e4c46', c: 0.02 });
  for (const k of [-1, 1]) {
    bloc(s, [x, y + k * (haut / 2 + 0.035), z + 0.04], w + 0.16, 0.08, 0.1, { color: '#a4825c', top: '#c4a47a', c: 0.025 });
    bloc(s, [x + k * (w / 2 + 0.035), y, z + 0.045], 0.08, haut, 0.09, { color: '#94724e', top: '#b4946c', c: 0.025 });
  }
  lignes.forEach((l, i) => ecrire(d.g, l, x, y + haut / 2 - h * 0.4 - h * 0.9 - i * h * 1.8, z + 0.02, h, o.encre ?? '#f2ead2'));
}

// --- Lointain : ciel, île, lagon -----------------------------------------------------------

/** Triangle plat sur le plan peint (nuages, voiles, mouettes). */
function triangle(s: Shape, a: V3, b: V3, c: V3, col: RGB): void {
  faces(s, [{ p: [a, b, c, c], c: col }], 0, [a[0], a[1], a[2] + 1]);
}

function nuage(s: Shape, x: number, y: number, k: number, z: number): void {
  const col = rgb('#eef4ec'), dessous = rgb('#cfe4e4');
  for (const [dx, dy, r] of [[0, 0, 0.3], [0.34, 0.1, 0.4], [0.76, 0.0, 0.29], [-0.33, -0.04, 0.2], [1.06, -0.05, 0.17]]) {
    const n = 10;
    for (let i = 0; i < n; i++) {
      const pt = (j: number): V3 => {
        const a = (j / n) * TAU;
        return [x + (dx + Math.cos(a) * r) * k, y + Math.max(-0.12, dy + Math.sin(a) * r * 0.66) * k, z];
      };
      triangle(s, [x + dx * k, y + dy * k, z], pt(i), pt(i + 1), (i >= n / 2 ? dessous : col));
    }
  }
}

function ciel(d: Deco, seg: number): void {
  const z = MUR + 0.06;
  const ys = [HORIZON, 3.0, 3.6, 4.6, 6.2, 10];
  const cs = ['#d4ece4', '#b4e0e4', '#8accdc', '#62b4d4', '#4a9cc8', '#3a84b8'].map(rgb);
  nappe(d.g, 2, ys.length, (i, j) => [i * 8, ys[j], z], (p) => {
    const j = ys.findIndex((v) => Math.abs(v - p[1]) < 1e-4);
    return cs[Math.max(0, j)];
  }, { dedans: (p) => [p[0], p[1], 9] });
  const v = seg % 3;
  nuage(d.g, 1.5 + v * 1.1, 3.7 + v * 0.12, 0.95 - v * 0.12, z - 0.006);
  nuage(d.g, 5.4 - v * 0.5, 4.75, 0.75, z - 0.006);
  nuage(d.g, 2.4 + v * 0.6, 6.3, 1.2, z - 0.006);
  // Deux mouettes.
  const gris = rgb('#f4f6f2'), aile = rgb('#4a5c68');
  for (const [mx, my, k] of [[4.2 + v * 0.7, 3.55 + (v % 2) * 0.3, 1], [4.75 + v * 0.7, 3.85, 0.65]]) {
    for (const c of [-1, 1]) {
      triangle(d.g, [mx, my, z - 0.012], [mx + c * 0.14 * k, my + 0.08 * k, z - 0.012], [mx + c * 0.13 * k, my + 0.035 * k, z - 0.012], gris);
      triangle(d.g, [mx + c * 0.14 * k, my + 0.08 * k, z - 0.012], [mx + c * 0.27 * k, my + 0.02 * k, z - 0.012], [mx + c * 0.13 * k, my + 0.035 * k, z - 0.012], aile);
    }
  }
}

/** Cocotier lointain, en silhouette. */
function cocotierLoin(s: Shape, x: number, y: number, k: number, z: number): void {
  const tronc = rgb('#56705c'), vert = rgb('#2e6a50');
  faces(s, [{ p: [[x - 0.022 * k, y, z], [x + 0.022 * k, y, z], [x + 0.11 * k, y + 0.42 * k, z], [x + 0.08 * k, y + 0.42 * k, z]], c: tronc }], 0);
  const c: V3 = [x + 0.095 * k, y + 0.42 * k, z - 0.001];
  for (const [dx, dy] of [[-0.3, -0.04], [-0.22, 0.13], [0.02, 0.2], [0.24, 0.12], [0.31, -0.06]]) {
    triangle(s, c, [c[0] + dx * 0.55 * k, c[1] + (dy + 0.07) * k, c[2]], [c[0] + dx * k, c[1] + (dy - 0.06) * k, c[2]], vert);
  }
}

/** Le lagon : du sable mouillé à l'horizon, récif blanc, grand large, île et voilier. */
function lagon(d: Deco, seg: number): void {
  const g = d.g;
  const z = MUR + 0.04;
  const v = seg % 3;
  const bandes: [number, string][] = [
    [0, '#c8a26a'], [0.72, '#d8bc84'], [0.98, '#b4cca4'], [1.14, '#6cccbc'], [1.42, '#3ab8b0'], [1.86, '#1f9e9a'],
    [2.2, '#48bcb0'], [2.3, '#2a8a96'], [2.5, '#2a6f8f'], [HORIZON, '#3a7c9c'],
  ];
  const cols = bandes.map((b) => rgb(b[1]));
  nappe(g, 17, bandes.length, (i, j) => {
    const x = i * 0.5;
    // Rivage et bancs qui ondulent, périodiques sur le segment.
    const onde = j > 0 && j < bandes.length - 1 ? Math.sin((x / 8) * TAU * 2 + j * 1.9) * 0.045 * (1 - bandes[j][0] / 3) : 0;
    return [x, bandes[j][0] + onde, z];
  }, (p, i) => {
    let j = 0;
    while (j < bandes.length - 1 && p[1] > bandes[j][0] + 0.06) j++;
    return fois(cols[j], 0.97 + bruit((i % 16) * 2.3, j * 4.1) * 0.07);
  }, { dedans: (p) => [p[0], p[1], 9] });
  // Lisérés d'écume au rivage et sur la barrière de corail.
  for (const [y, ep, col, amp] of [[1.03, 0.04, '#f0f8ec', 0.045], [1.17, 0.018, '#c8ece0', 0.035], [2.24, 0.022, '#dcf4ec', 0.012]] as const) {
    nappe(g, 41, 2, (i, j) => {
      const x = i * 0.2;
      return [x, y + Math.sin((x / 8) * TAU * 5 + y * 9) * amp * 0.5 + j * ep * (0.6 + 0.4 * Math.abs(Math.sin((x / 8) * TAU * 11 + y))), z - 0.004];
    }, rgb(col), { dedans: (p) => [p[0], p[1], 9] });
  }
  // Rides de l'eau : des traits de plus en plus courts et serrés vers l'horizon.
  const traits: Face[] = [];
  let y = 1.25;
  for (let r = 0; y < HORIZON - 0.05; r++) {
    const p = (HORIZON - y) / (HORIZON - 1.2);
    const n = 5 + Math.round((1 - p) * 5);
    for (let k = 0; k < n; k++) {
      const l = (0.1 + bruit(k * 3.1, r * 7.7) * 0.4) * (0.25 + p);
      const x = ((k + bruit(k * 5.3, r * 2.9)) / n) * 7.4 + 0.2;
      const ep = 0.006 + 0.016 * p;
      const clair = bruit(k, r * 13) > 0.38;
      const c = rgb(clair ? (y > 2.2 ? '#62a4bc' : '#8ce0d0') : y > 2.2 ? '#22607c' : '#178480');
      traits.push({ p: [[x - l / 2, y, z - 0.006], [x, y - ep, z - 0.006], [x + l / 2, y, z - 0.006], [x, y + ep, z - 0.006]], c });
    }
    y += 0.045 + 0.13 * p;
  }
  faces(g, traits);
  // Île au large (un morne bleuté et ses cocotiers), ou voilier.
  if (v !== 1) {
    const cx = v === 0 ? 5.9 : 2.1;
    const profil = (t: number) => Math.max(0, Math.sin(Math.PI * t)) ** 0.8 * (0.42 + 0.16 * Math.sin(t * 9 + v));
    const a = rgb('#5a9488'), b = rgb('#7cb4a8');
    nappe(g, 17, 2, (i, j) => [cx - 1.3 + (i / 16) * 2.6, HORIZON - 0.03 + j * profil(i / 16), z - 0.008], (p) => (p[1] > HORIZON + 0.05 ? b : a), { dedans: (p) => [p[0], p[1], 9] });
    cocotierLoin(g, cx - 0.5, HORIZON + 0.24, 0.85, z - 0.01);
    cocotierLoin(g, cx - 0.2, HORIZON + 0.3, 0.6, z - 0.01);
    faces(g, [{ p: [[cx - 1.1, HORIZON - 0.04, z - 0.01], [cx + 1.1, HORIZON - 0.04, z - 0.01], [cx + 0.9, HORIZON + 0.015, z - 0.01], [cx - 0.9, HORIZON + 0.015, z - 0.01]], c: rgb('#d8c48c') }], 0);
  } else {
    const x = 5.4;
    triangle(g, [x, HORIZON + 0.02, z - 0.01], [x, HORIZON + 0.56, z - 0.01], [x + 0.3, HORIZON + 0.08, z - 0.01], rgb('#f0e6cc'));
    triangle(g, [x - 0.03, HORIZON + 0.06, z - 0.01], [x - 0.03, HORIZON + 0.44, z - 0.01], [x - 0.24, HORIZON + 0.1, z - 0.01], rgb('#d8c8a8'));
    faces(g, [{ p: [[x - 0.26, HORIZON - 0.05, z - 0.012], [x + 0.28, HORIZON - 0.05, z - 0.012], [x + 0.38, HORIZON + 0.05, z - 0.012], [x - 0.34, HORIZON + 0.05, z - 0.012]], c: rgb('#7a3a2c') }], 0);
  }
}

/** Éclats du soleil de midi sur l'eau, qui palpitent. */
function reflets(d: Deco, x: number, seg: number): void {
  const z = MUR + 0.02;
  d.move('pulse', [x, 1.8, z], (_s, g) => {
    const liste: Face[] = [];
    for (let k = 0; k < 22; k++) {
      const y = 1.3 + bruit(k * 1.7, seg) * 1.3;
      const p = (HORIZON - y) / 1.5;
      const dx = (bruit(k * 4.3, seg + 2) - 0.5) * (0.6 + p * 2);
      const py = y - 1.8;
      const l = 0.03 + 0.09 * p;
      liste.push({ p: [[dx - l, py, 0], [dx, py - 0.011, 0], [dx + l, py, 0], [dx, py + 0.015 + p * 0.012, 0]], c: rgb('#f4fff4') });
    }
    faces(g, liste);
  });
}

// --- Ponton, barques et matériel de pêche ------------------------------------------------

/** Ponton de planches au fond : lattes en travers, poutre de rive et pieux cerclés. */
function ponton(d: Deco, seg: number): void {
  const s = d.s;
  const tons = PALE.map(rgb);
  for (let k = 0; k < 20; k++) {
    const x = 0.2 + k * 0.4;
    const n = bruit((k % 20) * 3.1, seg % 3);
    const c = veine(tons, k * 1.7, 0.3 + n);
    const hex = `#${c.map((v) => Math.round(Math.min(1, v * (0.9 + n * 0.2)) * 255).toString(16).padStart(2, '0')).join('')}`;
    bloc(s, [x, 0.13 + (n - 0.5) * 0.02, 2.82], 0.38, 0.08, 1.14, { color: hex, c: 0.018 });
  }
  bloc(s, [4, 0.06, 2.24], 8, 0.11, 0.08, { color: '#6a4e34', top: '#8a6a4a', c: 0.02 });
  for (const x of [0.12, 2.78, 5.44]) {
    tour(s, [x, 0, 2.2], [[0.11, 0, '#5a402a'], [0.1, 0.34, '#94724e'], [0.085, 0.4, '#b4946c'], [0.001, 0.41, '#c4a47a']], 8);
    tour(s, [x, 0.23, 2.2], [[0.125, 0, '#c9a466'], [0.125, 0.06, '#e0c488']], 8);
  }
}

/** Poisson couché sur la glace (vers +x si `sens` = 1). */
function poisson(s: Shape, x: number, y: number, z: number, k: number, dos: string, ventre: string, sens: number): void {
  const a = rgb(dos), b = rgb(ventre);
  const prof: [number, number][] = [[-0.2, 0.014], [-0.1, 0.06], [0.04, 0.085], [0.14, 0.055], [0.21, 0.004]];
  nappe(s, 8, prof.length, (i, j) => {
    const t = (i / 8) * TAU;
    return [x + prof[j][0] * k * sens, y + Math.sin(t) * prof[j][1] * k, z + Math.cos(t) * prof[j][1] * 0.55 * k];
  }, (p) => melange(b, a, Math.min(1, Math.max(0, (p[1] - y) / (0.085 * k) * 0.9 + 0.45))), { boucle: true, lustre: 0.7, dedans: (p) => [p[0], y, z] });
  for (const c of [-1, 1]) triangle(s, [x - 0.18 * k * sens, y, z], [x - 0.31 * k * sens, y + c * 0.085 * k, z], [x - 0.25 * k * sens, y, z], a);
  s.ball(0.032 * k, { color: '#14181c', pos: [x + 0.13 * k * sens, y + 0.02 * k, z - 0.052 * k], shade: 0 });
}

/** Auvent de toile rayée sur deux perches. */
function auvent(d: Deco, x0: number, x1: number, y: number, a: string, b: string): void {
  const s = d.s;
  for (const x of [x0 + 0.08, x1 - 0.08]) tube(s, [x, 0.14, 3.14], [x, y + 0.15, 3.14], 0.055, '#8a6a4a', 0.25, 7);
  tube(s, [x0, y + 0.16, 3.1], [x1, y + 0.16, 3.1], 0.045, '#a4825c', 0.25, 6);
  const n = 9;
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const c = rgb(i % 2 ? b : a);
    const gx = x0 + i * w;
    nappe(s, 3, 4, (u, j) => {
      const pan = [[0.16, 3.12], [-0.02, 2.82], [-0.18, 2.6], [-0.36, 2.58]][j];
      return [gx + (u / 2) * w, y + pan[0] + (u === 1 && j === 3 ? -0.09 : u === 1 ? -0.03 : 0), pan[1]];
    }, (_p, u, j) => fois(c, (j === 3 ? 0.82 : 1.04 - j * 0.03) * (u === 1 ? 1.06 : 0.92)), { double: true, dedans: (p) => [p[0], p[1] - 1, p[2] + 1] });
  }
}

/** Étal de glace : caisse en planches de coque, glace pilée et la pêche. */
function etal(d: Deco, x: number): void {
  const s = d.s;
  const w = 3.1;
  for (let k = 0; k < 3; k++) {
    bloc(s, [x, 0.3 + k * 0.21, 2.38], w, 0.2, 0.08, { color: ['#3a7a78', '#e0d4b4', '#8a6a4a'][k], c: 0.025 });
  }
  for (const c of [-1, 0, 1]) bloc(s, [x + c * (w / 2 - 0.05), 0.5, 2.34], 0.11, 0.72, 0.09, { color: '#6a4e34', top: '#8a6a4a', c: 0.025 });
  bloc(s, [x, 0.86, 2.6], w + 0.14, 0.09, 0.56, { color: '#a4825c', top: '#c4a47a', c: 0.03 });
  // La glace : éclats de biais.
  const n = d.bas ? 20 : 40;
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    const depuis = s.taille;
    s.box(0.12 + bruit(k, 2) * 0.08, 0.1, 0.13, {
      color: '#a4ccd8', top: k % 3 ? '#d8ecf0' : '#ecf6f4',
      pos: [x - w / 2 + 0.1 + u * (w - 0.2), 0.95 + bruit(k, 9) * 0.05, 2.42 + bruit(k, 4) * 0.36],
      rot: [bruit(k, 6) * 2, k * 1.7, bruit(k, 8) * 2], shade: 0.3,
    });
    s.lustrer(0.8, depuis);
  }
  poisson(s, x - 1.05, 1.08, 2.46, 1.35, '#c4342a', '#f0a890', 1);
  poisson(s, x - 0.4, 1.07, 2.6, 1.15, '#c4342a', '#f4b8a0', -1);
  poisson(s, x + 0.25, 1.08, 2.44, 1.25, '#24588a', '#c8e0e8', 1);
  poisson(s, x + 0.85, 1.07, 2.62, 1.1, '#2a8a8a', '#e8d070', -1);
  // Citrons verts et une étoile de mer.
  for (const [dx, dz] of [[1.25, 2.44], [1.36, 2.6], [1.16, 2.62]]) s.ball(0.13, { color: '#4a7a20', top: '#a4c83c', pos: [x + dx, 1.06, dz], shade: 0.3 });
  etoile(s, x - 1.0, 0.55, 2.3, 0.17, '#d8432f');
}

function etoile(s: Shape, x: number, y: number, z: number, r: number, color: string): void {
  const c = rgb(color);
  const bout = (i: number): V3 => {
    const a = (i / 10) * TAU + Math.PI / 2 + 0.2;
    const l = i % 2 ? r * 0.42 : r;
    return [x + Math.cos(a) * l, y + Math.sin(a) * l, z];
  };
  for (let i = 0; i < 10; i++) triangle(s, [x, y, z - 0.035], bout(i), bout(i + 1), fois(c, i % 2 ? 1.12 : 0.88));
}

/** Casier à langoustes : arceaux, lattes, filet et goulot. */
function casier(s: Shape, x: number, y: number, z: number, k: number): void {
  const w = 0.78 * k, h = 0.4 * k;
  bloc(s, [x, y + 0.03, z], w, 0.06, 0.4 * k, { color: '#7a5c3c', top: '#a4825c', c: 0.015 });
  const arc = (t: number): [number, number] => [y + 0.06 + Math.sin(t * Math.PI) * h, z - Math.cos(t * Math.PI) * 0.2 * k];
  for (let i = 0; i <= 4; i++) {
    const px = x - w / 2 + 0.03 + (i / 4) * (w - 0.06);
    for (let j = 0; j < 5; j++) {
      const [ya, za] = arc(j / 5);
      const [yb, zb] = arc((j + 1) / 5);
      tube(s, [px, ya, za], [px, yb, zb], 0.016, '#b89468', 0.2, 3);
    }
  }
  for (const t of [0.14, 0.32, 0.5]) {
    const [py, pz] = arc(t);
    tube(s, [x - w / 2, py, pz], [x + w / 2, py, pz], 0.013, '#9a7a52', 0.2, 3);
  }
  tour(s, [x - w / 2 + 0.01, y + 0.06 + h * 0.42, z], [[h * 0.34, 0, '#c9a466'], [h * 0.14, 0.14 * k, '#4a3420']], 8, { rot: [0, 0, -Math.PI / 2] });
}

/** Filet de pêche qui sèche entre deux perches, avec ses flotteurs de verre ; il balance. */
function filet(d: Deco, x0: number, x1: number, y: number): void {
  const s = d.s;
  for (const x of [x0 - 0.06, x1 + 0.06]) tube(s, [x, 0.14, 3.08], [x, y + 0.2, 3.08], 0.05, '#7a5c3c', 0.2, 6);
  tube(s, [x0 - 0.14, y, 3.05], [x1 + 0.14, y, 3.05], 0.035, '#c9a466', 0.15, 5);
  const xm = (x0 + x1) / 2;
  const w = x1 - x0;
  d.move('flap', [xm, y, 3.0], (ms) => {
    const nx = 9, ny = 5;
    const p = (i: number, j: number): V3 => {
      const u = i / nx, v = j / ny;
      const ventre = Math.sin(u * Math.PI);
      return [(u - 0.5) * w * (1 - 0.08 * v), -v * (0.55 + 0.55 * ventre) - Math.abs(Math.sin(u * Math.PI * 3)) * 0.05, Math.sin(u * Math.PI * 4) * 0.04 * v];
    };
    for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) tube(ms, p(i, j), p(i, j + 1), 0.009, '#5a6c60', 0.1, 3);
    for (let j = 1; j <= ny; j++) for (let i = 0; i < nx; i++) tube(ms, p(i, j), p(i + 1, j), 0.009, '#6a7c6c', 0.1, 3);
    for (const [i, c, r] of [[1, '#3a9a80', 0.11], [4, '#62c0a0', 0.14], [7, '#d89830', 0.1]] as const) {
      const q = p(i, i === 4 ? 4 : 5);
      tour(ms, [q[0], q[1] - r * 0.4, q[2] - 0.03], [[0.001, -r, '#143c34'], [r * 0.8, -r * 0.6, c], [r, 0, c], [r * 0.7, r * 0.72, '#c4f0dc'], [0.001, r, '#e4fcf0']], 8, { lustre: 0.85 });
    }
  });
}

/** Coque : surface bordée de planches peintes, quille vers `haut` (1 retournée, -1 à flot). */
function coque(s: Shape, c: V3, l: number, h: number, p: number, haut: 1 | -1, tons: string[]): void {
  const cols = tons.map(rgb);
  const nx = 18;
  const rangs = 7;
  // Demi-largeur et hauteur de la coque le long de la quille.
  const forme = (u: number) => Math.max(0, 1 - Math.abs(u * 2 - 1) ** 2.4) ** 0.62;
  for (let r = 0; r < rangs; r++) {
    const col = cols[r % cols.length];
    const a0 = (r / rangs) * Math.PI, a1 = ((r + 0.93) / rangs) * Math.PI;
    nappe(s, nx + 1, 2, (i, j) => {
      const u = i / nx;
      const a = j ? a1 : a0;
      const f = forme(u);
      // Étrave et poupe relevées.
      const tonture = (u * 2 - 1) ** 4 * h * 0.35;
      return [c[0] + (u - 0.5) * l, c[1] + haut * (Math.sin(a) * h * f) + tonture, c[2] - Math.cos(a) * p * f];
    }, (q, i, j) => fois(col, (0.86 + bruit(i * 0.9, r * 3.3) * 0.2) * (j ? 1.08 : 0.9) * (haut > 0 ? 1 : 0.92 + (q[1] - c[1]) * 0.2)), { lustre: 0.35, double: true, dedans: (q) => [q[0], c[1], c[2]] });
  }
}

/** Barque retournée qui sert de comptoir, sur deux billots. */
function comptoirBarque(d: Deco, x: number): void {
  const s = d.s;
  coque(s, [x, 0.24, 2.62], 3.7, 0.78, 0.44, 1, ['#e6d8b8', '#1f8a86', '#e6d8b8', '#c8482c', '#e6d8b8', '#1f8a86', '#e6d8b8']);
  // Le plat-bord, sombre, et l'étrave et l'étambot qui dépassent : on reconnaît la barque.
  const bord = (u: number): V3 => [x + (u - 0.5) * 3.7, 0.24 + (u * 2 - 1) ** 4 * 0.27 + 0.015, 2.62 - 0.45 * Math.max(0, 1 - Math.abs(u * 2 - 1) ** 2.4) ** 0.62];
  for (let i = 0; i < 16; i++) tube(s, bord(i / 16), bord((i + 1) / 16), 0.05, '#5a3a24', 0.3, 5);
  for (const k of [-1, 1]) {
    bloc(s, [x + k * 1.87, 0.42, 2.6], 0.1, 0.72, 0.12, { color: '#5a3a24', top: '#8a6a4a', c: 0.03, rot: [0, 0, -k * 0.22] });
    etoile(s, x + k * 1.05, 0.55, 2.2, 0.1, k < 0 ? '#eaa021' : '#d8432f');
  }
  // Quille et planche de service.
  bloc(s, [x, 1.04, 2.62], 2.3, 0.08, 0.1, { color: '#6a4e34', top: '#8a6a4a', c: 0.025 });
  bloc(s, [x, 1.11, 2.55], 2.7, 0.08, 0.52, { color: '#a4825c', top: '#c8aa80', c: 0.028 });
  for (const k of [-1.2, 1.2]) bloc(s, [x + k, 0.24, 2.6], 0.32, 0.22, 0.6, { color: '#6a4e34', top: '#8a6a4a', c: 0.04 });
  // Noix de coco à la paille, conque, assiettes.
  for (const [dx, k] of [[-1.05, 1], [-0.72, 0.85]]) {
    s.ball(0.28 * k, { color: '#3f6a28', top: '#8ab440', pos: [x + dx, 1.13 + 0.13 * k, 2.5], shade: 0.35 });
    tour(s, [x + dx, 1.13 + 0.26 * k, 2.5], [[0.08 * k, 0, '#f0e8d4'], [0.001, 0.005, '#e8e0cc']], 8);
    tube(s, [x + dx, 1.13 + 0.25 * k, 2.5], [x + dx + 0.09, 1.13 + 0.46 * k, 2.46], 0.014, '#d8432f', 0.4, 4);
  }
  for (let k = 0; k < 4; k++) tour(s, [x + 1.0, 1.13 + k * 0.035, 2.52], [[0.14, 0, '#c8d8d4'], [0.22, 0.04, '#e8ece4'], [0.18, 0.042, '#2a8a86']], 12, { lustre: 0.6 });
  tour(s, [x + 0.3, 1.2, 2.5], [[0.001, -0.12, '#a86848'], [0.11, -0.03, '#e0b888'], [0.12, 0.03, '#f08c8c'], [0.06, 0.1, '#e0b888'], [0.001, 0.2, '#f8e4c8']], 10, { rot: [0, 0, 1.25], lustre: 0.5 });
}

/** Barque à flot sur le lagon, avec son mât et sa voile ferlée : elle tangue. */
function barqueFlot(d: Deco, x: number, y: number, k: number): void {
  const z = 3.22;
  d.move('sway', [x, y, z], (s) => {
    coque(s, [0, 0.2 * k, 0], 1.7 * k, 0.32 * k, 0.1, -1, ['#c8482c', '#e6d8b8', '#2a6f8f', '#e6d8b8']);
    bloc(s, [0, 0.22 * k, 0.02], 1.4 * k, 0.05 * k, 0.1, { color: '#8a6a4a', c: 0.01 });
    tube(s, [-0.08 * k, 0.2 * k, 0.02], [-0.08 * k, 1.3 * k, 0.02], 0.028 * k, '#8a6a4a', 0.2, 6);
    tube(s, [-0.08 * k, 1.05 * k, 0], [0.55 * k, 0.72 * k, 0], 0.075 * k, '#e6d8b8', 0.1, 7);
    for (const t of [0.25, 0.6, 0.9]) s.ball(0.17 * k, { color: '#c9a466', pos: [(-0.08 + 0.63 * t) * k, (1.05 - 0.33 * t) * k, 0], scale: [0.35, 1, 1], shade: 0.2 });
    triangle(s, [-0.08 * k, 1.3 * k, -0.01], [-0.42 * k, 1.21 * k, -0.01], [-0.08 * k, 1.12 * k, -0.01], rgb('#d8432f'));
  });
  // Son reflet sur l'eau.
  const g = d.g;
  for (let i = 0; i < 4; i++) {
    const w = (0.7 - i * 0.13) * k;
    faces(g, [{ p: [[x - w, y - 0.05 - i * 0.07, MUR + 0.015], [x + w, y - 0.05 - i * 0.07, MUR + 0.015], [x + w * 0.8, y - 0.02 - i * 0.07, MUR + 0.015], [x - w * 0.8, y - 0.02 - i * 0.07, MUR + 0.015]], c: rgb(i % 2 ? '#1a7a7c' : '#146670') }], 0);
  }
}

/** Longue jetée qui file vers le large, en perspective, depuis le fond. */
function jetee(d: Deco, x0: number, x1: number): void {
  const g = d.g;
  const z = MUR + 0.012;
  const bas = 0.9, haut = 2.12;
  const bord = (t: number, c: number): V3 => {
    const y = bas + (haut - bas) * (1 - (1 - t) ** 2);
    const xm = x0 + (x1 - x0) * t;
    const w = 0.5 * (1 - t) + 0.09;
    return [xm + c * w, y, z];
  };
  const liste: Face[] = [];
  const pieux: Face[] = [];
  for (let i = 0; i < 16; i++) {
    const t0 = i / 16, t1 = (i + 0.84) / 16;
    liste.push({ p: [bord(t0, -1), bord(t0, 1), bord(t1, 1), bord(t1, -1)], c: rgb(PALE[i % 3]) });
    if (i % 3 === 0) {
      for (const c of [-1, 1]) {
        const p = bord(t0, c);
        const l = 0.32 * (1 - t0) + 0.07;
        const e = 0.045 * (1 - t0) + 0.012;
        pieux.push({ p: [[p[0] - e, p[1] - l * 0.6, z - 0.002], [p[0] + e, p[1] - l * 0.6, z - 0.002], [p[0] + e, p[1] + l * 0.45, z - 0.002], [p[0] - e, p[1] + l * 0.45, z - 0.002]], c: rgb('#5a4430') });
      }
    }
  }
  faces(g, liste);
  faces(g, pieux);
}

/** Palme : nervure courbe et folioles en dents. */
function palme(s: Shape, base: V3, coude: V3, pointe: V3, w: number, color: string, clair: string): void {
  const a = rgb(color), b = rgb(clair);
  const q = (t: number): V3 => [0, 1, 2].map((k) => (1 - t) ** 2 * base[k] + 2 * t * (1 - t) * coude[k] + t * t * pointe[k]) as V3;
  const n = 10;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const p = q(t), r = q(t + 1 / n);
    const l = w * Math.sin(Math.PI * (0.15 + t * 0.8));
    for (const c of [-1, 1]) {
      triangle(s, p, [p[0] + (r[0] - p[0]) * 2.1, p[1] + (r[1] - p[1]) * 2.1 + c * l - l * 0.35, p[2] + 0.01 * c], r, fois(c > 0 ? b : a, 0.9 + (i % 2) * 0.18));
    }
  }
  for (let i = 0; i < 4; i++) tube(s, q(i / 4), q((i + 1) / 4), 0.022 * (1 - i / 5), '#8a9a3a', 0.3, 4);
}

/** Cocotier au bord de l'eau : tronc annelé penché, palmes et noix. */
function cocotier(d: Deco, x: number, sens: number): void {
  const s = d.s;
  const h = 3.95;
  const tronc = (t: number): V3 => [x + sens * 0.55 * t * t, t * h, 3.22];
  for (let i = 0; i < 9; i++) {
    const a = tronc(i / 9), b = tronc((i + 1) / 9);
    const r = 0.17 - i * 0.008;
    tour(s, a, [[r * 1.12, 0, '#6a5034'], [r, 0.08, '#a48458'], [r * 0.92, b[1] - a[1] + 0.02, '#8a6c46']], 8, { rot: [0, 0, -Math.atan2(b[0] - a[0], b[1] - a[1])] });
  }
  const c = tronc(1);
  for (const [dx, dy, ex, ey] of [[-1.0, 0.6, -1.85, -0.15], [-0.55, 1.0, -1.15, 0.8], [0.2, 1.05, 0.5, 0.95], [0.85, 0.7, 1.6, 0.05], [-0.9, 0.05, -1.3, -0.85], [0.7, 0.05, 1.05, -0.8]]) {
    palme(s, [c[0], c[1], 3.02], [c[0] + dx * 0.8, c[1] + dy * 0.8, 2.96], [c[0] + ex * 0.9, c[1] + ey * 0.9, 2.9], 0.3, '#2f6a2c', '#5a9a35');
  }
  for (const [dx, dy] of [[-0.14, -0.1], [0.12, -0.13], [0, -0.22]]) s.ball(0.24, { color: '#4a6a24', top: '#9ab83c', pos: [c[0] + dx, c[1] + dy, 2.95], shade: 0.35 });
}

/** Guirlande de flotteurs de verre soufflé. */
function guirlande(d: Deco, y: number, z: number): void {
  const s = d.s;
  const tons = ['#3a9a80', '#d89830', '#2a7a9a', '#c8482c'];
  const p = (t: number): V3 => [t * 8, y - Math.sin(((t * 2) % 1) * Math.PI) * 0.26, z];
  for (let i = 0; i < 16; i++) tube(s, p(i / 16), p((i + 1) / 16), 0.012, '#5a4a34', 0.1, 3);
  for (let i = 0; i < 8; i++) {
    const q = p((i + 0.5) / 8);
    const c = tons[i % 4];
    tour(s, [q[0], q[1] - 0.13, q[2]], [[0.001, -0.11, c], [0.09, -0.06, c], [0.105, 0.01, c], [0.05, 0.09, '#f4fce8'], [0.001, 0.12, '#6a5034']], 8, { lustre: 0.85 });
    d.g.ball(0.035, { color: '#fffbe8', pos: [q[0] + 0.035, q[1] - 0.1, q[2] - 0.11], shade: 0 });
  }
}

/** Touffe d'herbe de dune. */
function herbe(s: Shape, x: number, z: number, k: number): void {
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.21 + bruit(i, x) * 0.2;
    const l = (0.3 + bruit(i * 3, x) * 0.26) * k;
    const zz = z + (i % 3) * 0.03;
    triangle(s, [x - 0.03 + i * 0.008, 0, zz], [x + 0.03 + i * 0.008, 0, zz], [x + Math.sin(a) * l * 1.2, Math.cos(a) * l, zz - 0.02], rgb(i % 2 ? '#7a9a44' : '#56783a'));
  }
}

function tonneau(s: Shape, x: number, y: number, z: number, k: number): void {
  const r = 0.29 * k;
  tour(s, [x, y, z], [[r * 0.82, 0, '#5a3e26'], [r, r * 0.6, '#8a6a4a'], [r * 1.04, r * 1.1, '#a4825c'], [r, r * 1.6, '#8a6a4a'], [r * 0.82, r * 2.2, '#74563a'], [r * 0.001, r * 2.2, '#b4946c']], 12, { lustre: 0.2 });
  for (const h of [0.3, 1.85]) tour(s, [x, y + r * h, z], [[r * 0.93, 0, '#3a4450'], [r * 0.99, r * 0.16, '#6a7884']], 12, { lustre: 0.7 });
}

export const criee: Theme = {
  floor: ['#d2ac70', '#d9b67a', '#a88454'],
  wall: ['#2a8a96', '#2a7a90', '#2a6f8f'],
  wallTile: 8,
  bg: '#5aa8cc',
  flatWall: false,
  floorMap: sable,
  floorSize: 4,
  // Midi : lumière franche, pas d'assombrissement du haut (le ciel est ouvert).
  ambiance: { brume: '#a8ccc8', ton: '#fff9ee', haut: 0, sol: 0.86, desat: 0.12, fondu: 0.07 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    ciel(d, i);
    lagon(d, i);
    ponton(d, i);
    guirlande(d, 4.2, 3.0);
    if (v === 0) {
      // L'étal sous son auvent, et la monnaie.
      auvent(d, 0.55, 4.15, 3.02, '#d8432f', '#e6d8b8');
      etal(d, 2.35);
      ardoise(d, 2.35, 2.04, 2.5, ['PÊCHE DU JOUR.', 'SI LE JOUR LE PERMET.'], { h: 0.14, z: 2.9 });
      ardoise(d, 6.3, 1.95, 2.45, ['ICI, ON REND LA MONNAIE.', 'EN PIÈCES D’ÉPOQUE.'], { h: 0.12, fond: '#5a2c24', pieds: true });
      casier(s, 4.95, 0.17, 2.6, 0.95);
      tonneau(s, 7.55, 0.17, 2.85, 0.95);
      reflets(d, 5.4, v);
    } else if (v === 1) {
      // La barque retournée en comptoir, la jetée et la barque qui tangue.
      jetee(d, 6.0, 4.3);
      comptoirBarque(d, 2.55);
      barqueFlot(d, 6.65, 1.5, 1.05);
      ardoise(d, 2.0, 2.3, 2.6, ['LE POURBOIRE S’ENTERRE', 'À GAUCHE DE L’ASSIETTE.'], { h: 0.12, fond: '#1e3a48', pieds: true, z: 3.0 });
      tonneau(s, 0.38, 0.17, 2.8, 0.9);
      casier(s, 7.45, 0.17, 2.55, 0.9);
      casier(s, 7.45, 0.6, 2.58, 0.8);
      reflets(d, 4.6, v);
    } else {
      // Le coin des casiers : filet qui sèche, cocotier et règlement.
      filet(d, 0.5, 2.9, 2.6);
      cocotier(d, 7.0, -1);
      casier(s, 0.95, 0.17, 2.55, 1.15);
      casier(s, 1.95, 0.17, 2.62, 1.05);
      casier(s, 1.45, 0.68, 2.6, 1.0);
      ardoise(d, 4.6, 1.85, 2.7, ['MUTINERIE INTERDITE', 'PENDANT LE SERVICE', 'DU MIDI.'], { h: 0.14, pieds: true });
      tonneau(s, 3.05, 0.17, 2.72, 1.05);
      tonneau(s, 6.4, 0.17, 2.85, 0.85);
      etoile(s, 6.4, 0.45, 2.55, 0.15, '#e87830');
      reflets(d, 3.6, v);
    }
    // Premier plan, bas : herbes de dune, coquillages, cordage.
    if (v === 0) {
      herbe(s, 0.7, AVANT, 1.1);
      herbe(s, 1.15, AVANT + 0.15, 0.8);
      etoile(s, 5.4, 0.14, AVANT + 0.1, 0.19, '#d8432f');
      d.ombre(0.9, AVANT, 0.55, 0.22);
    } else if (v === 1) {
      for (let k = 0; k < 3; k++) {
        const r = 0.34 - k * 0.07;
        for (let j = 0; j < 12; j++) {
          const p = (t: number): V3 => [3.4 + Math.cos(t * TAU) * r, 0.05 + k * 0.06, AVANT + Math.sin(t * TAU) * r * 0.6];
          tube(s, p(j / 12), p((j + 1) / 12), 0.035, k % 2 ? '#c9a466' : '#b08c50', 0.15, 4);
        }
      }
      d.ombre(3.4, AVANT, 0.5, 0.28);
    } else {
      herbe(s, 6.5, AVANT + 0.05, 1.2);
      casier(s, 2.6, 0, AVANT, 0.8);
      d.ombre(2.6, AVANT, 0.45, 0.25);
    }
    d.lueur(4, 0.4, 3.8, 1.5, '#fff4c8', 0.12);
  },
};
