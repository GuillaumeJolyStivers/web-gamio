// Décor : 10. Le Boucan (la Cambuse, poste 3) : fumoir sous un toit de palmes, gril de
// bois et braises, marmites de cuivre, four de terre, mortier, bocaux et tonneaux, la
// mer au couchant naissant derrière. Panneaux peints au trait (aucune texture de texte).

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, bruit, faces, fois, melange, nappe, rgb, tour, tube, type Face, type RGB } from './decor-outils';

const TAU = Math.PI * 2;

// --- Sol de sable battu -------------------------------------------------------------

function sable(scene: Scene): Texture {
  const px = 512;
  const data = new Uint8Array(px * px * 4);
  const h = (i: number, j: number, n: number) => bruit((((i % n) + n) % n) + n * 7, ((j % n) + n) % n);
  const doux = (x: number, y: number, n: number) => {
    const u = (x / px) * n, v = (y / px) * n;
    const i = Math.floor(u), j = Math.floor(v);
    const fu = (u - i) ** 2 * (3 - 2 * (u - i)), fv = (v - j) ** 2 * (3 - 2 * (v - j));
    return (h(i, j, n) * (1 - fu) + h(i + 1, j, n) * fu) * (1 - fv) + (h(i, j + 1, n) * (1 - fu) + h(i + 1, j + 1, n) * fu) * fv;
  };
  const a = rgb('#b8905c'), b = rgb('#c8a270'), cendre = rgb('#7a6656'), coquille = rgb('#dcc8a8');
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      let c = melange(a, b, doux(x, y, 5));
      c = melange(c, cendre, Math.max(0, doux(x + 91, y + 47, 7) - 0.62) * 1.7);
      // Rides du râteau, et grain.
      c = fois(c, 0.96 + 0.04 * Math.sin((y / px) * TAU * 14 + doux(x, y, 4) * 7) + (doux(x, y, 128) - 0.5) * 0.16);
      const i = (y * px + x) * 4;
      for (let n = 0; n < 3; n++) data[i + n] = Math.min(255, 255 * c[n]);
      data[i + 3] = 255;
    }
  }
  // Coquillages et cailloux, avec leur ombre.
  for (let k = 0; k < 70; k++) {
    const cx = bruit(k * 3.7, 2.3) * px, cy = bruit(k * 5.1, 8.7) * px;
    const r = 2 + bruit(k * 2.3, 5) * 4;
    const col = k % 3 ? fois(cendre, 1.2) : coquille;
    for (let dy = -7; dy <= 9; dy++) {
      for (let dx = -8; dx <= 8; dx++) {
        const d = Math.hypot(dx / 1.3, dy) / r, o = Math.hypot((dx - 1) / 1.3, dy + 2) / r;
        if (d > 1 && o > 1) continue;
        const i = ((((Math.round(cy + dy) % px) + px) % px) * px + (((Math.round(cx + dx) % px) + px) % px)) * 4;
        for (let n = 0; n < 3; n++) data[i + n] = d <= 1 ? 255 * col[n] * (1 + dy * 0.02) : data[i + n] * 0.76;
      }
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, px, px, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// --- Petits outils ------------------------------------------------------------------

/** Triangles libres (un sommet par coin), tournés vers la salle. */
function tris(s: Shape, liste: [V3, V3, V3, RGB][], lustre = 0): void {
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [a, b, c, t] of liste) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) continue;
    n = n.map((x) => x / l);
    const devant = n[2] < 0;
    if (!devant) n = n.map((x) => -x);
    const k = pos.length / 3;
    for (const p of [a, b, c]) {
      pos.push(...p);
      col.push(t[0], t[1], t[2], 1 - lustre);
      nor.push(n[0], n[1], n[2]);
    }
    idx.push(k, devant ? k + 2 : k + 1, devant ? k + 1 : k + 2);
  }
  s.brut(pos, idx, col, nor);
}

// --- Lettres peintes ----------------------------------------------------------------

// Alphabet au trait sur une grille 4 × 6 : « x y x y … ; … » = lignes brisées.
const GLYPHES: Record<string, string> = {
  A: '0 0 2 6 4 0;1 2 3 2', B: '0 0 0 6 3 6 4 5 3 3 0 3;3 3 4 1.5 3 0 0 0', C: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1',
  D: '0 0 0 6 2.5 6 4 4.5 4 1.5 2.5 0 0 0', E: '4 6 0 6 0 0 4 0;0 3 3 3', F: '4 6 0 6 0 0;0 3 3 3',
  G: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1 4 3 2 3', H: '0 0 0 6;4 0 4 6;0 3 4 3', I: '2 0 2 6', J: '3 6 3 1 2 0 1 0 0 1', L: '0 6 0 0 3.5 0', M: '0 0 0 6 2 2.5 4 6 4 0',
  N: '0 0 0 6 4 0 4 6', O: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0', P: '0 0 0 6 3 6 4 5 4 4 3 3 0 3',
  Q: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0;2.5 1.8 4.2 -0.4', R: '0 0 0 6 3 6 4 5 4 4 3 3 0 3;2 3 4 0',
  S: '4 5 3 6 1 6 0 5 0 4 1 3 3 3 4 2 4 1 3 0 1 0 0 1', T: '0 6 4 6;2 6 2 0', U: '0 6 0 1.5 1 0 3 0 4 1.5 4 6',
  V: '0 6 2 0 4 6', X: '0 0 4 6;0 6 4 0', '.': '2 0 2 0.6', ':': '2 1 2 1.8;2 3.8 2 4.6', ',': '2.2 0.8 1.5 -1', '’': '2 6 1.6 4.6',
};
const ACCENTS: Record<string, [string, string]> = { É: ['E', '1.5 6.8 3 7.8'], È: ['E', '1.5 7.8 3 6.8'], Ê: ['E', '0.8 6.8 2 7.8 3.2 6.8'] };
const ETROITS = 'I.,:’';

/** Écrit `texte` centré en (x, y), capitales de hauteur `h`, au plan `z`. */
function ecrire(s: Shape, texte: string, x: number, y: number, z: number, h: number, color: string): void {
  const u = h / 6;
  const large = (ch: string) => (ch === ' ' ? 3 : ETROITS.includes(ch) ? 2.4 : 5.7) * u;
  let px = x - ([...texte].reduce((a, ch) => a + large(ch), 0) - 1.7 * u) / 2;
  const liste: Face[] = [];
  const t = rgb(color);
  const e = h * 0.085;
  for (const ch of texte) {
    const acc = ACCENTS[ch];
    const g = acc ? `${GLYPHES[acc[0]]};${acc[1]}` : GLYPHES[ch];
    const dx = ETROITS.includes(ch) ? -1.15 * u : 0;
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

/** Panneau de planches, pendu à deux cordes ou posé, avec ses lignes. */
function panneau(d: Deco, x: number, y: number, z: number, w: number, lignes: string[], o: { fond?: string; encre?: string; cordes?: number; h?: number } = {}): void {
  const s = d.s;
  const h = o.h ?? 0.16;
  const haut = lignes.length * h * 1.8 + h * 0.8;
  const fond = rgb(o.fond ?? '#3c2818');
  const n = Math.max(2, Math.round(haut / 0.24));
  for (let k = 0; k < n; k++) {
    const yy = y - haut / 2 + ((k + 0.5) * haut) / n;
    const c = fois(fond, 0.9 + bruit(k, x * 3) * 0.22);
    const hex = c.reduce((a, v) => a + Math.min(255, Math.round(v * 255)).toString(16).padStart(2, '0'), '#');
    bloc(s, [x + (bruit(k, x) - 0.5) * 0.07, yy, z + 0.05], w + (bruit(k * 3, x) - 0.5) * 0.1, haut / n - 0.008, 0.07, { color: hex, c: 0.016 });
  }
  lignes.forEach((l, i) => ecrire(d.g, l, x, y + haut / 2 - h * 0.4 - h * 0.9 - i * h * 1.8, z - 0.001, h, o.encre ?? '#ecd9ae'));
  for (const k of [-1, 1]) {
    s.ball(0.06, { color: '#b09878', pos: [x + k * (w / 2 - 0.09), y + haut / 2 - 0.09, z], shade: 0.3 });
    if (o.cordes) tube(s, [x + k * (w / 2 - 0.09), y + haut / 2 - 0.08, z + 0.02], [x + k * (w / 2 - 0.2), o.cordes, z + 0.08], 0.018, '#b89868', 0.1, 4);
  }
}

// --- Le fond : ciel du soir, mer, îlot ------------------------------------------------

function horizon(d: Deco, seg: number): void {
  const g = d.g;
  const z = MUR + 0.06;
  // Ciel : or pâle à l'horizon, rose, puis bleu qui fraîchit.
  const tons: [number, string][] = [[2.05, '#e8b87c'], [2.45, '#e4a880'], [3.0, '#c09ca0'], [3.7, '#8494ac'], [5.0, '#4e7896'], [6.6, '#3c6688']];
  nappe(g, 2, tons.length, (i, j) => [i * 8, tons[j][0], z], (_p, _i, j) => rgb(tons[j][1]), { dedans: (p) => [p[0], p[1], 9] });
  // Nuages en longues traînées ambrées.
  for (const [cx, cy, w] of [[1.8 + (seg % 3) * 1.1, 3.05, 1.5], [5.9 - (seg % 3) * 0.7, 2.72, 1.1], [4.4, 5.35, 1.7]]) {
    const c = rgb(cy > 4 ? '#8ea4b4' : '#eabc94');
    const l: [V3, V3, V3, RGB][] = [];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU, b = ((k + 1) / 8) * TAU;
      l.push([[cx, cy, z - 0.01], [cx + Math.cos(a) * w * 0.5, cy + Math.max(-0.3, Math.sin(a)) * 0.13, z - 0.01], [cx + Math.cos(b) * w * 0.5, cy + Math.max(-0.3, Math.sin(b)) * 0.13, z - 0.01], c]);
    }
    tris(g, l);
  }
  // Soleil qui commence à descendre, une fois tous les trois segments.
  if (seg % 3 === 1) {
    for (const [r, col, dz] of [[0.66, '#f0bc80', 0.02], [0.44, '#f8d488', 0.025]] as [number, string, number][]) {
      const l: [V3, V3, V3, RGB][] = [];
      for (let k = 0; k < 20; k++) {
        const a = (k / 20) * TAU, b = ((k + 1) / 20) * TAU;
        const p = (t: number): V3 => [6.6 + Math.cos(t) * r, Math.max(2.05, 2.36 + Math.sin(t) * r), z - dz];
        l.push([[6.6, 2.36, z - dz], p(a), p(b), rgb(col)]);
      }
      tris(g, l);
    }
  }
  // Îlot lointain et sa voile, sur un segment sur trois.
  const violet = rgb('#6e6a86');
  if (seg % 3 === 2) tris(g, [[[1.0, 2.05, z - 0.03], [2.1, 2.46, z - 0.03], [3.5, 2.05, z - 0.03], violet], [[2.5, 2.05, z - 0.03], [3.2, 2.28, z - 0.03], [4.3, 2.05, z - 0.03], violet]]);
  if (seg % 3 === 0) {
    tris(g, [
      [[5.52, 2.12, z - 0.04], [5.52, 2.68, z - 0.04], [5.92, 2.2, z - 0.04], rgb('#f0e0c4')],
      [[5.46, 2.18, z - 0.04], [5.46, 2.52, z - 0.04], [5.2, 2.2, z - 0.04], rgb('#d8c4a8')],
      [[5.15, 2.14, z - 0.04], [6.0, 2.14, z - 0.04], [5.78, 2.0, z - 0.04], rgb('#4a3440')],
    ]);
  }
  // Mer : lagon profond à l'horizon, clair au bord, puis l'écume et la plage.
  const mer: [number, string][] = [[0.55, '#c8a47c'], [0.74, '#e8dcc4'], [0.86, '#54a8a0'], [1.35, '#2e8890'], [2.05, '#3a6478']];
  nappe(g, 17, mer.length, (i, j) => [(i / 16) * 8, mer[j][0] + (j === 1 || j === 2 ? Math.sin((i / 16) * TAU * 4) * 0.035 : 0), z - 0.05], (_p, _i, j) => rgb(mer[j][1]), { dedans: (p) => [p[0], p[1], 9] });
  // Reflets du couchant : traits courts, plus serrés sous le soleil.
  const reflets: Face[] = [];
  for (let k = 0; k < (d.bas ? 14 : 26); k++) {
    const y = 0.98 + bruit(k, 3) * 1.0;
    const soleil = seg % 3 === 1 && k < 14;
    const x = soleil ? 6.6 + (bruit(k, 7) - 0.5) * (2.3 - y) * 0.9 : 0.2 + bruit(k * 1.7, 9) * 7.6;
    const w = 0.07 + bruit(k, 5) * 0.2;
    const c = rgb(soleil ? '#f4cc8c' : k % 3 ? '#86b8b0' : '#d8c4a0');
    reflets.push({ p: [[x - w, y, z - 0.06], [x + w, y, z - 0.06], [x + w * 0.6, y + 0.025, z - 0.06], [x - w * 0.6, y + 0.025, z - 0.06]], c });
  }
  faces(g, reflets);
}

// --- La charpente : poteaux de bambou et toit de palmes ------------------------------

/** Une palme pendante : nervure courbe et longues folioles retombantes. */
function palme(l: [V3, V3, V3, RGB][], x: number, y: number, z: number, long: number, sens: number, col: RGB): void {
  const pt = (t: number): V3 => [x + sens * t * long, y + 0.16 * Math.sin(t * Math.PI) - 0.5 * long * t * t, z - 0.2 * t];
  const nerv = fois(col, 1.35);
  for (let i = 0; i < 6; i++) {
    const t = i / 6;
    const a = pt(t), b = pt(t + 1 / 6);
    l.push([a, [b[0], b[1] + 0.022, b[2] - 0.02], b, nerv]);
    const lg = 0.55 * (1 - t * 0.55);
    l.push([a, b, [b[0] + sens * lg * 0.34, b[1] - lg, b[2] - 0.03], fois(col, i % 2 ? 0.86 : 1.06)]);
    l.push([a, [b[0] + sens * lg * 0.55, b[1] + lg * 0.22, b[2] + 0.02], b, fois(col, 0.72)]);
  }
}

/** Toit : chaume de palmes en brins serrés, inégaux et croisés, puis quelques palmes. */
function toit(d: Deco, seg: number): void {
  const s = d.s;
  const l: [V3, V3, V3, RGB][] = [];
  const tons = ['#6e6a30', '#8c7a38', '#a88e48', '#5e5a28', '#b89c58', '#75602c'].map((c) => rgb(c));
  // Trois rangs, du fond vers la salle ; chaque rang recouvre le pied du précédent.
  [[5.25, 3.3, 0.8, 0.62], [4.75, 3.14, 0.72, 0.8], [4.28, 2.98, 0.58, 0.98]].forEach(([y, z, long, clair], r) => {
    faces(s, [{ p: [[0, y - 0.46, z + 0.04], [8, y - 0.46, z + 0.04], [8, y + 0.02, z + 0.04], [0, y + 0.02, z + 0.04]], c: [fois(rgb('#4c4020'), clair), fois(rgb('#4c4020'), clair), fois(rgb('#6a5a2c'), clair), fois(rgb('#6a5a2c'), clair)] }]);
    const n = d.bas ? 44 : 76;
    for (let k = 0; k < n; k++) {
      const h = bruit(k * 1.37 + seg * 9.1, r * 5.7), h2 = bruit(k * 2.91, r * 3.3 + seg);
      const x = ((k + h * 0.8) * 8) / n;
      const lg = long * (0.6 + h2 * 0.75);
      const penche = (h - 0.5) * 0.7;
      const w = 0.045 + h2 * 0.035;
      const haut = y - (h2 - 0.5) * 0.12;
      const zz = z - (k % 3) * 0.012;
      l.push([[x - w, haut, zz], [x + penche * lg, haut - lg, zz - 0.02], [x + w, haut, zz], fois(tons[(k * 5 + r * 2) % 6], clair * (0.8 + h * 0.4))]);
    }
  });
  // Palmes vertes jetées sur le bord du toit.
  for (const [x, sens, long] of [[0.7 + (seg % 3) * 0.3, 1, 1.5], [3.6, -1, 1.25], [4.4 + (seg % 2) * 0.4, 1, 1.35], [7.4, -1, 1.5]]) {
    palme(l, x, 4.45 + bruit(x, seg) * 0.25, 2.9, long, sens, rgb(x > 4 ? '#4c7428' : '#3e6422'));
  }
  tris(s, l);
  // Faîtière et panne de bambou, liens de corde.
  for (const [y, z, r] of [[5.36, 3.22, 0.1], [3.72, 2.96, 0.085]]) {
    tube(s, [0, y, z], [8, y, z], r, '#a8843e', 0.45, 7);
    for (let k = 0; k < 7; k++) tube(s, [0.5 + k * 1.2, y, z], [0.62 + k * 1.2, y, z], r + 0.014, '#5a3c1c', 0.2, 7);
  }
}

/** Poteau de bambou à nœuds. */
function poteau(s: Shape, x: number, z: number, haut: number): void {
  const prof: [number, number, string][] = [[0.14, 0, '#5a4420']];
  for (let y = 0.8; y < haut; y += 0.8) prof.push([0.115, y - 0.04, '#9a7c38'], [0.14, y, '#6a5024'], [0.115, y + 0.04, '#b8964a']);
  prof.push([0.11, haut, '#9a7c38']);
  tour(s, [x, 0, z], prof, 9, { lustre: 0.45 });
}

/** Garde-corps de bois flotté et cordage, au bord de la plage. */
function lisse8(s: Shape, seg: number): void {
  for (let k = 0; k < 6; k++) {
    const x = 0.2 + k * 1.52;
    tour(s, [x, 0, 3.25], [[0.085, 0, '#4a3420'], [0.07, 0.95 + bruit(k, seg) * 0.14, '#9a7a54'], [0.001, 1.0 + bruit(k, seg) * 0.14, '#b89a70']], 7, { lustre: 0.15 });
  }
  for (const y of [0.82, 0.45]) {
    for (let k = 0; k < 6; k++) {
      const x = 0.2 + k * 1.52;
      tube(s, [x, y, 3.24], [x + 0.76, y - 0.1, 3.22], 0.022, '#c0a070', 0.1, 4);
      tube(s, [x + 0.76, y - 0.1, 3.22], [x + 1.52, y, 3.24], 0.022, '#c0a070', 0.1, 4);
    }
  }
}

// --- Meubles et ustensiles -----------------------------------------------------------

/** Braises qui palpitent (un seul mobile). */
function braises(d: Deco, x: number, y: number, z: number, w: number, n: number): void {
  d.move('pulse', [x, y, z], (_m, g) => {
    for (let k = 0; k < n; k++) {
      const h = bruit(k, x * 3);
      g.box(0.1 + h * 0.09, 0.06, 0.13, { color: h > 0.55 ? '#f87818' : '#c02c08', top: h > 0.4 ? '#ffc850' : '#f86818', pos: [((k + 0.5) / n - 0.5) * w, bruit(k, 8) * 0.05, (bruit(k, 5) - 0.5) * 0.4], rot: [h * 0.5, k * 1.9, 0.2], shade: 0.3 });
    }
  });
}

/** Foyer de pierres rondes et bûches. */
function foyer(d: Deco, x: number, z: number, w: number): void {
  const s = d.s;
  const n = Math.round(w / 0.3);
  for (let k = 0; k <= n; k++) {
    const px = x - w / 2 + (k * w) / n;
    const r = 0.15 + bruit(k, x) * 0.05;
    tour(s, [px, 0, z - 0.36], [[r * 0.8, 0, '#3a3232'], [r, r * 0.6, '#5a4e4a'], [r * 0.7, r * 1.25, '#8a7a70'], [0.001, r * 1.4, '#94847a']], 8, { lustre: 0.1 });
  }
  for (const k of [-1, 0, 1]) tube(s, [x + k * w * 0.3 - 0.45, 0.1, z - 0.2], [x + k * w * 0.3 + 0.45, 0.14, z + 0.2], 0.085, '#3a2010', 0.15, 6);
  braises(d, x, 0.22, z - 0.05, w - 0.3, d.bas ? 9 : 16);
  d.lueur(x, z - 0.5, w * 0.65, 0.75, '#ff7a20', 0.28);
}

/** Le boucan : gril de bois sur quatre fourches, viandes qui fument, chapelets pendus. */
function claie(d: Deco, x: number): void {
  const s = d.s;
  const z = 2.7, w = 3.3, y = 1.12;
  for (const k of [-1, 1]) {
    for (const dz of [-0.34, 0.34]) {
      const px = x + (k * w) / 2;
      tube(s, [px, 0, z + dz], [px, y - 0.05, z + dz], 0.07, '#6a4626', 0.15, 7);
      tube(s, [px, y - 0.1, z + dz], [px - 0.11, y + 0.14, z + dz], 0.045, '#8a6034', 0.15, 6);
      tube(s, [px, y - 0.1, z + dz], [px + 0.11, y + 0.14, z + dz], 0.045, '#8a6034', 0.15, 6);
    }
  }
  for (const dz of [-0.34, 0.34]) tube(s, [x - w / 2 - 0.15, y, z + dz], [x + w / 2 + 0.15, y, z + dz], 0.055, '#7a5430', 0.2, 7);
  for (let k = 0; k < 14; k++) {
    const px = x - w / 2 + 0.12 + (k * (w - 0.24)) / 13;
    tube(s, [px, y + 0.065, z - 0.42], [px, y + 0.065, z + 0.42], 0.028, k % 3 ? '#3a2414' : '#543620', 0.25, 5);
  }
  // Poulets ouverts, travers et poissons couchés sur la claie.
  const laque: [number, string, string, string][] = [[0, '#5a1e06', '#b85a14', '#e09028'], [1, '#4a1404', '#9a3c10', '#c46018'], [2, '#6a4424', '#b08848', '#d8b878']];
  for (let k = 0; k < 4; k++) {
    const px = x - 1.12 + k * 0.75;
    const [t, c0, c1, c2] = laque[k % 3];
    if (t === 0) {
      tour(s, [px, y + 0.09, z], [[0.001, 0, c0], [0.24, 0.02, c0], [0.27, 0.1, c1], [0.2, 0.2, c2], [0.001, 0.24, c2]], 12, { lustre: 0.7, scale: [1.1, 1, 0.9] });
      for (const e of [-1, 1]) {
        tube(s, [px + e * 0.15, y + 0.2, z - 0.1], [px + e * 0.33, y + 0.33, z - 0.22], 0.065, c1, 0.65, 6);
        s.ball(0.075, { color: '#d8c8a0', top: '#ece0bc', pos: [px + e * 0.35, y + 0.35, z - 0.23] });
      }
    } else if (t === 1) {
      bloc(s, [px, y + 0.17, z], 0.56, 0.17, 0.4, { color: c0, top: c1, c: 0.05, lustre: 0.65 });
      for (let j = 0; j < 4; j++) {
        tube(s, [px - 0.2 + j * 0.13, y + 0.26, z - 0.17], [px - 0.2 + j * 0.13, y + 0.26, z + 0.17], 0.028, c2, 0.6, 4);
        s.ball(0.06, { color: '#d8c8a0', pos: [px - 0.2 + j * 0.13, y + 0.18, z - 0.24] });
      }
    } else {
      tour(s, [px - 0.3, y + 0.15, z - 0.05], [[0.001, 0, c0], [0.075, 0.08, c0], [0.12, 0.28, c1], [0.07, 0.48, c2], [0.025, 0.55, c1], [0.09, 0.66, c0], [0.001, 0.62, c0]], 9, { lustre: 0.6, rot: [0, 0, -Math.PI / 2] });
    }
  }
  // Perche haute : boudins et saucisses qui pendent.
  tube(s, [x - w / 2 - 0.2, 2.82, z + 0.25], [x + w / 2 + 0.2, 2.82, z + 0.25], 0.05, '#8a6034', 0.3, 7);
  for (const k of [-1, 1]) tube(s, [x + k * (w / 2 + 0.08), 2.82, z + 0.25], [x + k * (w / 2 + 0.08), 3.62, z + 0.28], 0.022, '#b89868', 0.1, 4);
  for (let k = 0; k < 6; k++) {
    const px = x - 1.35 + k * 0.54;
    const n = 4 + (k % 3);
    tube(s, [px, 2.82, z + 0.19], [px, 2.68, z + 0.19], 0.01, '#d8c090', 0.1, 4);
    const [sombre, clair] = k % 2 ? ['#3a0c0a', '#7a2620'] : ['#7a2c10', '#c86428'];
    for (let j = 0; j < n; j++) tour(s, [px + Math.sin(j * 1.7 + k) * 0.035, 2.555 - j * 0.12, z + 0.19], [[0.001, 0, sombre], [0.056, 0.03, sombre], [0.056, 0.1, clair], [0.001, 0.135, clair]], 7, { lustre: 0.6 });
  }
  foyer(d, x, z, 2.7);
  d.steam(x - 0.9, 1.45, z - 0.1, 1.1);
  d.steam(x + 0.15, 1.5, z, 1.35);
  d.steam(x + 1.0, 1.42, z - 0.05, 0.95);
}

/** Marmite de cuivre martelé, anses de laiton, contenu et couvercle. */
function marmite(d: Deco, x: number, y: number, z: number, r: number, plein: string | null): void {
  const s = d.s;
  tour(s, [x, y, z], [[r * 0.7, 0, '#5a2410'], [r * 0.95, r * 0.18, '#8a3c18'], [r, r * 0.6, '#c06a30'], [r * 0.96, r * 1.05, '#d8884a'], [r * 1.08, r * 1.12, '#e8a860'], [r * 1.0, r * 1.18, '#8a3c18']], 13, { lustre: 0.82 });
  for (const k of [-1, 1]) {
    tube(s, [x + k * r * 0.98, y + r * 0.86, z], [x + k * r * 1.3, y + r * 0.9, z], 0.028, '#c89438', 0.85, 6);
    tube(s, [x + k * r * 1.3, y + r * 0.9, z], [x + k * r * 0.98, y + r * 0.6, z], 0.028, '#c89438', 0.85, 6);
  }
  for (let k = 0; k < 5; k++) s.ball(0.04, { color: '#e8c060', pos: [x - r * 0.6 + k * r * 0.3, y + r * 0.92, z - Math.sqrt(Math.max(0.1, 1 - ((k - 2) * 0.3) ** 2)) * r * 0.99] });
  if (plein) {
    tour(s, [x, y + r * 1.1, z], [[r * 0.98, 0, plein], [r * 0.5, 0.05, plein], [0.001, 0.07, plein]], 14, { lustre: 0.7 });
    d.steam(x, y + r * 1.25, z, 0.75);
  } else {
    tour(s, [x, y + r * 1.18, z], [[r * 1.04, 0, '#a85428'], [r * 0.7, r * 0.22, '#d8884a'], [0.001, r * 0.3, '#e8a060']], 16, { lustre: 0.82 });
    s.ball(0.12, { color: '#8a6418', top: '#e8bc50', pos: [x, y + r * 1.52, z] });
  }
}

/** Mortier de bois et son pilon, piments autour. */
function mortier(s: Shape, x: number, y: number, z: number): void {
  tour(s, [x, y, z], [[0.16, 0, '#3a2010'], [0.12, 0.08, '#5a3418'], [0.19, 0.18, '#8a5a2c'], [0.23, 0.36, '#a87440'], [0.2, 0.37, '#c89458'], [0.14, 0.3, '#3a2010'], [0.001, 0.26, '#6a7a28']], 14, { lustre: 0.35 });
  tube(s, [x, y + 0.28, z], [x + 0.22, y + 0.68, z - 0.04], 0.04, '#b88450', 0.4, 8);
  s.ball(0.11, { color: '#8a5a2c', top: '#c89458', pos: [x + 0.23, y + 0.7, z - 0.04] });
  for (let k = 0; k < 4; k++) s.ball(0.11, { color: ['#c8280c', '#e89010', '#c8280c', '#5a8a20'][k], pos: [x - 0.42 + k * 0.1, y + 0.05 + (k % 2) * 0.03, z - 0.12 + (k % 3) * 0.08], scale: [1, 0.8, 1] });
}

/** Bocal d'épices : verre rempli, coiffe de tissu ficelée. */
function bocal(s: Shape, x: number, y: number, z: number, k: number, r = 0.14): void {
  const epices = [['#8a5a08', '#e8b020'], ['#6a1006', '#c8381c'], ['#2c1a0c', '#6a4424'], ['#3c5410', '#7a9a30'], ['#8a6a4a', '#d8c4a0']];
  const [bas, haut] = epices[k % 5];
  const h = 0.3 + (k % 3) * 0.05;
  tour(s, [x, y, z], [[r * 0.8, 0, bas], [r, 0.03, bas], [r, h * 0.7, haut], [r * 0.98, h * 0.82, '#b8ccc4'], [r * 0.7, h, '#d8e4dc']], 8, { lustre: 0.88 });
  tour(s, [x, y + h, z], [[r * 0.95, -0.03, k % 2 ? '#a82c1c' : '#2c5a5a'], [r * 0.7, 0.04, k % 2 ? '#c8402c' : '#3c7a74'], [0.001, 0.07, k % 2 ? '#d85040' : '#4c8a84']], 8, { lustre: 0.05 });
  bloc(s, [x, y + h * 0.42, z - r - 0.004], r * 1.1, h * 0.26, 0.01, { color: '#e0cc9c', c: 0.003 });
}

/** Étagère de planches et ses bocaux. */
function etagere(s: Shape, x: number, y: number, n: number, depart: number): void {
  const w = n * 0.36 + 0.1;
  bloc(s, [x, y - 0.04, 3.06], w, 0.08, 0.38, { color: '#5a3a20', top: '#9a6e40', c: 0.02, lustre: 0.3 });
  for (const k of [-1, 1]) tube(s, [x + k * (w / 2 - 0.08), y, 3.1], [x + k * (w / 2 - 0.08), 3.62, 3.0], 0.022, '#b89868', 0.1, 4);
  for (let k = 0; k < n; k++) bocal(s, x + (k - (n - 1) / 2) * 0.36, y, 3.02, k + depart);
}

/** Tonneau cerclé. */
function tonneau(s: Shape, x: number, y: number, z: number, r: number, h: number): void {
  tour(s, [x, y, z], [[r * 0.82, 0, '#4a2c14'], [r * 0.96, h * 0.2, '#8a5a2c'], [r, h * 0.5, '#a87440'], [r * 0.96, h * 0.8, '#946434'], [r * 0.82, h, '#7a4a22'], [0.001, h - 0.02, '#c89a60']], 14, { lustre: 0.3, cotes: [14, 0.035] });
  for (const u of [0.14, 0.34, 0.86]) {
    const rr = r * (u < 0.15 || u > 0.85 ? 0.9 : 0.995);
    tour(s, [x, y + h * u, z], [[rr, -0.035, '#3a3a40'], [rr + 0.018, 0, '#8a8a94'], [rr, 0.035, '#3a3a40']], 14, { lustre: 0.8 });
  }
}

/** Table de planches sur tréteaux. */
function table(s: Shape, x0: number, x1: number, y: number): void {
  for (let k = 0; k < 3; k++) bloc(s, [(x0 + x1) / 2, y - 0.045, 2.42 + k * 0.29], x1 - x0 - bruit(k, x0) * 0.08, 0.09, 0.27, { color: '#6a4626', top: ['#a87a48', '#96683c', '#b08450'][k], c: 0.02, lustre: 0.3 });
  for (const x of [x0 + 0.2, x1 - 0.2]) for (const k of [-1, 1]) tube(s, [x, y - 0.08, 2.72], [x + k * 0.12, 0, 2.5], 0.055, '#5a3a1c', 0.15, 6);
}

/** Four de terre en dôme, gueule rougeoyante et cheminée. */
function four(d: Deco, x: number): void {
  const s = d.s;
  bloc(s, [x, 0.42, 2.82], 1.9, 0.84, 1.0, { color: '#5a3a2c', top: '#8a5e44', c: 0.07 });
  for (let k = 0; k < 9; k++) bloc(s, [x - 0.72 + (k % 5) * 0.36 + (k > 4 ? 0.18 : 0), 0.26 + (k > 4 ? 0.3 : 0), 2.315], 0.32, 0.24, 0.03, { color: k % 2 ? '#8a4a30' : '#9a5a38', c: 0.02 });
  bloc(s, [x, 0.88, 2.8], 2.05, 0.09, 1.1, { color: '#7a6a5c', top: '#b0a090', c: 0.025 });
  tour(s, [x, 0.92, 2.86], [[0.82, 0, '#8a4a2c'], [0.8, 0.32, '#a8643c'], [0.66, 0.66, '#b87448'], [0.42, 0.9, '#c0845a'], [0.001, 1.0, '#c89068']], 18, { lustre: 0.08 });
  tour(s, [x + 0.3, 1.72, 2.94], [[0.15, 0, '#8a4a2c'], [0.13, 0.62, '#9a5a3a'], [0.17, 0.66, '#5a3020'], [0.001, 0.66, '#1a0c08']], 9, {});
  // Gueule : arche de briques et feu.
  const bouche: [V3, V3, V3, RGB][] = [];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI, b = ((k + 1) / 10) * Math.PI;
    const p = (t: number): V3 => [x + Math.cos(t) * 0.38, 0.96 + Math.sin(t) * 0.44, 2.03];
    bouche.push([[x, 0.96, 2.03], p(a), p(b), rgb(k % 2 ? '#3a1206' : '#4a1808')]);
    tube(s, p(a), p(b), 0.065, k % 2 ? '#7a3a24' : '#a05434', 0.1, 6);
  }
  tris(d.g, bouche);
  braises(d, x, 1.0, 2.0, 0.55, 6);
  d.steam(x + 0.3, 2.45, 2.94, 0.9);
  d.lueur(x, 1.9, 1.0, 0.7, '#ff7a20', 0.22);
}

/** Coffre ouvert débordant de piments. */
function coffre(d: Deco, x: number, y: number, z: number): void {
  const s = d.s;
  bloc(s, [x, y + 0.2, z], 0.84, 0.4, 0.5, { color: '#5a2c14', top: '#8a4a24', c: 0.04, lustre: 0.35 });
  for (const k of [-0.28, 0.28]) bloc(s, [x + k, y + 0.2, z - 0.26], 0.07, 0.4, 0.02, { color: '#8a6418', top: '#e0b448', lustre: 0.85, c: 0.008 });
  bloc(s, [x, y + 0.62, z + 0.3], 0.86, 0.46, 0.08, { color: '#6a3418', top: '#9a5a2c', c: 0.035, lustre: 0.35 });
  for (let k = 0; k < 18; k++) {
    const px = x - 0.32 + (k % 6) * 0.128 + bruit(k, 2) * 0.04;
    tour(s, [px, y + 0.38 + (k % 3) * 0.05, z - 0.14 + Math.floor(k / 6) * 0.12], [[0.001, 0, '#7a0e06'], [0.07, 0.05, k % 4 ? '#c8280c' : '#e89010'], [0.055, 0.11, k % 4 ? '#e04418' : '#f0b020'], [0.001, 0.13, '#3a6a18']], 7, { lustre: 0.7, rot: [0.4 - bruit(k, 1) * 0.8, 0, 0.5 - bruit(k, 3)] });
  }
}

/** Râtelier : deux coutelas au fourreau et une louche, « au vestiaire ». */
function ratelier(s: Shape, x: number, y: number): void {
  bloc(s, [x, y, 3.14], 1.5, 0.1, 0.1, { color: '#4a2c16', top: '#8a5a30', c: 0.025 });
  for (const [dx, a] of [[-0.45, 0.22], [0.05, -0.16]]) {
    const px = x + dx;
    tube(s, [px, y + 0.14, 3.04], [px, y - 0.1, 3.04], 0.035, '#2a1a10', 0.3, 7);
    bloc(s, [px, y - 0.11, 3.03], 0.24, 0.05, 0.08, { color: '#8a6418', top: '#e8bc50', lustre: 0.85, c: 0.012 });
    tube(s, [px, y - 0.12, 3.04], [px + a, y - 0.82, 3.04], 0.05, '#6a2418', 0.4, 7);
    s.ball(0.11, { color: '#8a6418', top: '#e8bc50', pos: [px + a, y - 0.84, 3.04] });
  }
  tube(s, [x + 0.5, y, 3.04], [x + 0.5, y - 0.62, 3.04], 0.025, '#b88450', 0.3, 6);
  tour(s, [x + 0.5, y - 0.74, 3.04], [[0.001, 0, '#6a4420'], [0.11, 0.04, '#9a6a34'], [0.13, 0.12, '#c89458']], 10, { lustre: 0.3 });
}

/** Louche de cuivre pendue à sa corde (se balance). */
function louche(d: Deco, x: number, y: number, z: number): void {
  d.move('sway', [x, y, z], (s) => {
    tube(s, [0, 0, 0], [0, -0.34, 0], 0.014, '#b89868', 0.1, 4);
    tube(s, [0, -0.32, 0], [0.03, -1.08, 0], 0.03, '#c89438', 0.85, 6);
    tour(s, [0.04, -1.34, 0], [[0.001, 0, '#7a3414'], [0.16, 0.06, '#b85c28'], [0.2, 0.2, '#e89854'], [0.17, 0.2, '#8a3c18']], 12, { lustre: 0.85 });
  });
}

/** Tas de cocos vertes. */
function cocos(s: Shape, x: number, y: number, z: number): void {
  for (const [dx, dy, dz] of [[-0.26, 0.18, 0], [0.12, 0.17, -0.08], [0.45, 0.16, 0.06], [-0.06, 0.44, 0.02], [0.27, 0.42, 0]]) {
    tour(s, [x + dx, y + dy, z + dz], [[0.001, -0.18, '#2c4a10'], [0.14, -0.12, '#3c6418'], [0.18, 0, '#5a8a24'], [0.13, 0.13, '#84ac3c'], [0.04, 0.19, '#8a6a30'], [0.001, 0.2, '#5a4420']], 9, { lustre: 0.45 });
  }
}

/** Panier de cives et de gingembre. */
function panier(s: Shape, x: number, y: number, z: number): void {
  tour(s, [x, y, z], [[0.26, 0, '#6a4418'], [0.34, 0.2, '#a87c38'], [0.37, 0.34, '#c89a50'], [0.33, 0.34, '#5a3a14']], 14, { lustre: 0.15, cotes: [20, 0.06] });
  for (let k = 0; k < 7; k++) {
    const px = x - 0.22 + k * 0.072;
    tube(s, [px, y + 0.26, z + 0.05], [px + (k - 3) * 0.05, y + 0.72 + (k % 3) * 0.08, z + 0.02], 0.02, k % 2 ? '#5a8a20' : '#7aac34', 0.3, 5);
  }
  for (let k = 0; k < 4; k++) s.ball(0.17, { color: '#a87434', top: '#e0bc80', pos: [x - 0.2 + k * 0.13, y + 0.35 + (k % 2) * 0.04, z - 0.14], scale: [1, 0.8, 1] });
}

// --- Le thème ------------------------------------------------------------------------

export const boucan: Theme = {
  floor: ['#b8905c', '#b8905c', '#8a6a44'],
  floorMap: sable,
  floorSize: 4,
  wall: ['#8a6a4a', '#7a5a40', '#4a3424'],
  wallTile: 8,
  bg: '#3c6688',
  flatWall: false,
  ambiance: { brume: '#8a6458', ton: '#fff0e2', haut: 0.32, sol: 0.88, desat: 0.2, fondu: 0.1 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    horizon(d, i);
    lisse8(s, i);
    toit(d, i);
    poteau(s, 0.12, 2.95, 4.2);
    if (v === 0) {
      // Le boucan et son panneau.
      claie(d, 2.75);
      panneau(d, 6.45, 2.45, 2.5, 2.75, ['AUJOURD’HUI : POISSON.', 'DEMAIN : LE MÊME,', 'EN ACCRAS.'], { cordes: 3.6 });
      table(s, 5.2, 7.7, 0.86);
      mortier(s, 6.95, 0.86, 2.66);
      panier(s, 5.75, 0.86, 2.7);
      d.ombre(6.45, 2.7, 1.4, 0.55);
      cocos(s, 6.2, 0, AVANT);
      d.ombre(6.3, AVANT, 0.75, 0.35);
    } else if (v === 1) {
      // Les marmites de cuivre et le menu.
      bloc(s, [2.5, 0.22, 2.75], 3.5, 0.44, 0.95, { color: '#5a463c', top: '#8a7264', c: 0.07 });
      for (let k = 0; k < 9; k++) bloc(s, [0.98 + k * 0.38, 0.2, 2.26], 0.34, 0.28, 0.03, { color: k % 2 ? '#6a564a' : '#7a6456', c: 0.025 });
      braises(d, 2.5, 0.5, 2.48, 3.0, d.bas ? 10 : 18);
      marmite(d, 1.45, 0.52, 2.78, 0.5, '#c87c10');
      marmite(d, 2.75, 0.52, 2.8, 0.4, null);
      marmite(d, 3.8, 0.52, 2.76, 0.33, '#8a3410');
      d.lueur(2.5, 1.9, 2.2, 0.8, '#ff7a20', 0.24);
      louche(d, 2.15, 3.6, 2.86);
      etagere(s, 3.6, 2.12, 4, 0);
      panneau(d, 6.3, 2.5, 2.55, 2.9, ['MENU DU CAPITAINE :', 'CE QU’IL RESTE.', 'MENU DE L’ÉQUIPAGE :', 'CE QU’IL NE VEUT PAS.'], { cordes: 3.6, h: 0.15, fond: '#1c3434' });
      table(s, 4.95, 7.7, 0.86);
      mortier(s, 5.75, 0.86, 2.66);
      for (let k = 0; k < 3; k++) bocal(s, 6.55 + k * 0.38, 0.86, 2.74 - (k % 2) * 0.14, k + 1, 0.16);
      d.ombre(6.35, 2.7, 1.5, 0.55);
      panier(s, 1.6, 0, AVANT);
      d.ombre(1.6, AVANT, 0.45, 0.32);
    } else {
      // Le four, les tonneaux, le coffre et le vestiaire.
      four(d, 1.6);
      tonneau(s, 3.45, 0, 2.7, 0.44, 1.05);
      bocal(s, 3.45, 1.03, 2.68, 1, 0.18);
      panneau(d, 3.45, 0.62, 2.2, 0.66, ['FARINE'], { fond: '#d8c49a', encre: '#3a2210', h: 0.1 });
      ratelier(s, 4.0, 3.15);
      panneau(d, 3.9, 1.84, 2.62, 2.2, ['SABRES AU VESTIAIRE.', 'SAUF POUR LE PAIN.'], { h: 0.12 });
      panneau(d, 6.55, 2.5, 2.55, 2.85, ['CARTE AU TRÉSOR', 'OFFERTE POUR TOUT DESSERT.', 'SANS LE TRÉSOR.'], { cordes: 3.6, h: 0.13, fond: '#d0b88c', encre: '#3a1c0c' });
      tonneau(s, 5.0, 0, 2.75, 0.4, 0.95);
      tonneau(s, 7.4, 0, 2.8, 0.42, 1.0);
      table(s, 5.45, 7.0, 0.72);
      coffre(d, 6.2, 0.72, 2.66);
      mortier(s, 5.15, 0.93, 2.7);
      d.ombre(3.45, 2.7, 0.62, 0.45);
      d.ombre(6.2, 2.7, 1.6, 0.55);
      // Au premier plan : un petit tonneau couché et ses cocos.
      tonneau(s, 4.3, 0, AVANT, 0.3, 0.55);
      cocos(s, 4.95, 0, AVANT);
      d.ombre(4.7, AVANT, 0.9, 0.36);
    }
  },
};
