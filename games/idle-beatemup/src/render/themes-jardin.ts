// Décor : 9. Le Jardin (la Cambuse, poste 2) : potager d'arrière-cour. Tonnelle de
// christophines, bananiers, palissade en planches de coque, linge à carreaux, épouvantail
// à longue-vue, perroquet, mornes au loin. Panneaux peints au trait (aucune texture de
// texte : chaque lettre est faite de petits quadrilatères).

import type { Scene } from '@babylonjs/core/scene';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Deco, Theme } from './themes';
import type { Shape, V3 } from './lowpoly';
import { AVANT, MUR, bloc, bruit, faces, fois, melange, nappe, panneau, rgb, tour, tube, veine, type Face, type RGB } from './decor-outils';

const TAU = Math.PI * 2;

// --- Sol de terre battue ---------------------------------------------------------------

function terre(scene: Scene): Texture {
  const px = 512;
  const data = new Uint8Array(px * px * 4);
  const h = (i: number, j: number, n: number) => bruit(((i % n) + n) % n * 1.0 + n * 7, ((j % n) + n) % n * 1.0);
  // Bruit périodique : n mailles sur la tuile.
  const doux = (x: number, y: number, n: number) => {
    const u = (x / px) * n, v = (y / px) * n;
    const i = Math.floor(u), j = Math.floor(v);
    const fu = (u - i) ** 2 * (3 - 2 * (u - i)), fv = (v - j) ** 2 * (3 - 2 * (v - j));
    return (h(i, j, n) * (1 - fu) + h(i + 1, j, n) * fu) * (1 - fv) + (h(i, j + 1, n) * (1 - fu) + h(i + 1, j + 1, n) * fu) * fv;
  };
  const a = rgb('#8e6440'), b = rgb('#a67e54'), sable = rgb('#b89468'), herbe = rgb('#66783a'), caillou = rgb('#b4a48c');
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      let c = melange(a, b, doux(x, y, 6));
      c = melange(c, sable, Math.max(0, doux(x + 77, y + 13, 4) - 0.56) * 1.8);
      c = melange(c, herbe, Math.max(0, doux(x + 31, y + 201, 9) - 0.68) * 2.4 * (0.5 + doux(x, y, 96)));
      const g = 0.93 + doux(x, y, 64) * 0.14;
      c = fois(c, g);
      const i = (y * px + x) * 4;
      for (let n = 0; n < 3; n++) data[i + n] = Math.min(255, 255 * c[n]);
      data[i + 3] = 255;
    }
  }
  // Cailloux semés, avec leur ombre.
  for (let k = 0; k < 90; k++) {
    const cx = bruit(k * 3.7, 1.3) * px, cy = bruit(k * 5.1, 9.7) * px;
    const r = 2 + bruit(k * 2.3, 4) * 5;
    const col = fois(caillou, 0.8 + bruit(k, 6) * 0.3);
    for (let dy = -8; dy <= 9; dy++) {
      for (let dx = -8; dx <= 9; dx++) {
        const d = Math.hypot(dx / 1.3, dy) / r, o = Math.hypot((dx - 1) / 1.3, dy + 2) / r;
        if (d > 1 && o > 1) continue;
        const i = ((((Math.round(cy + dy) % px) + px) % px) * px + ((Math.round(cx + dx) % px) + px) % px) * 4;
        for (let n = 0; n < 3; n++) data[i + n] = d <= 1 ? 255 * col[n] * (1 + dy * 0.02) : data[i + n] * 0.72;
      }
    }
  }
  const tex = RawTexture.CreateRGBATexture(data, px, px, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.wrapU = Texture.WRAP_ADDRESSMODE;
  tex.wrapV = Texture.WRAP_ADDRESSMODE;
  return tex;
}

// --- Petits outils ---------------------------------------------------------------------

/** Triangles libres (un sommet par coin), tournés vers la salle. */
function tris(s: Shape, liste: [V3, V3, V3, RGB][], lustre = 0): void {
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  for (const [a, b, c, t] of liste) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-9) continue;
    n = n.map((x) => x / l);
    // Vers la caméra (-z) ; Babylon : produit des arêtes vers l'intérieur.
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

/** Feuille en cœur (christophine, giraumon) à plat face à la salle, pliée sur sa nervure. */
function coeur([x, y, z]: V3, r: number, ang: number, color: RGB, sortie: [V3, V3, V3, RGB][]): void {
  const c = Math.cos(ang), sn = Math.sin(ang);
  const pt = (u: number, v: number, w = 0): V3 => [x + (u * c - v * sn) * r, y + (u * sn + v * c) * r, z + w * r];
  const bord: [number, number][] = [[0, -0.55], [0.55, -0.62], [0.92, -0.12], [0.55, 0.42], [0, 1.0], [-0.55, 0.42], [-0.92, -0.12], [-0.55, -0.62]];
  const milieu = pt(0, 0, -0.28);
  for (let i = 0; i < 8; i++) {
    const [a, b] = bord[i], [d, e] = bord[(i + 1) % 8];
    sortie.push([milieu, pt(a, b), pt(d, e), fois(color, i < 4 ? 1.12 : 0.86)]);
  }
}

// --- Lettres peintes -------------------------------------------------------------------

// Alphabet au trait sur une grille 4 × 6 : « x y x y … ; … » = lignes brisées.
const GLYPHES: Record<string, string> = {
  A: '0 0 2 6 4 0;1 2 3 2', B: '0 0 0 6 3 6 4 5 3 3 0 3;3 3 4 1.5 3 0 0 0', C: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1',
  D: '0 0 0 6 2.5 6 4 4.5 4 1.5 2.5 0 0 0', E: '4 6 0 6 0 0 4 0;0 3 3 3', F: '4 6 0 6 0 0;0 3 3 3',
  G: '4 5 3 6 1 6 0 4.5 0 1.5 1 0 3 0 4 1 4 3 2 3', H: '0 0 0 6;4 0 4 6;0 3 4 3', I: '2 0 2 6', J: '3 6 3 1 2 0 1 0 0 1',
  L: '0 6 0 0 3.5 0', M: '0 0 0 6 2 2.5 4 6 4 0', N: '0 0 0 6 4 0 4 6', O: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0',
  P: '0 0 0 6 3 6 4 5 4 4 3 3 0 3', Q: '1 0 0 1.5 0 4.5 1 6 3 6 4 4.5 4 1.5 3 0 1 0;2.5 1.8 4.2 -0.4',
  R: '0 0 0 6 3 6 4 5 4 4 3 3 0 3;2 3 4 0', S: '4 5 3 6 1 6 0 5 0 4 1 3 3 3 4 2 4 1 3 0 1 0 0 1', T: '0 6 4 6;2 6 2 0',
  U: '0 6 0 1.5 1 0 3 0 4 1.5 4 6', V: '0 6 2 0 4 6', X: '0 0 4 6;0 6 4 0', Y: '0 6 2 3 4 6;2 3 2 0',
  '.': '2 0 2 0.6', ':': '2 1 2 1.8;2 3.8 2 4.6', '’': '2 6 1.6 4.6', '-': '1 3 3 3', '>': '0 3 4 3;2 5 4 3 2 1',
};
const ACCENTS: Record<string, [string, string]> = { É: ['E', '1.5 6.8 3 7.8'], È: ['E', '1.5 7.8 3 6.8'], À: ['A', '1 7.8 2.6 6.8'] };

const chasse = (ch: string, u: number) => (ch === ' ' ? 3 : 'I.:’'.includes(ch) ? 2.4 : 5.7) * u;
const largeur = (texte: string, h: number) => [...texte].reduce((a, ch) => a + chasse(ch, h / 6), 0) - (1.7 * h) / 6;

/** Écrit `texte` centré en (x, y), capitales de hauteur `h`, au plan `z`. */
export function ecrire(s: Shape, texte: string, x: number, y: number, z: number, h: number, color: string): void {
  const u = h / 6;
  let px = x - largeur(texte, h) / 2;
  const liste: Face[] = [];
  const t = rgb(color);
  const e = h * 0.085;
  for (const ch of texte) {
    const acc = ACCENTS[ch];
    const g = acc ? `${GLYPHES[acc[0]]};${acc[1]}` : GLYPHES[ch];
    const dx = 'I.:’'.includes(ch) ? -1.15 * u : 0;
    for (const trait of g?.split(';') ?? []) {
      const n = trait.split(' ').map(Number);
      for (let i = 0; i + 3 < n.length; i += 2) {
        const x0 = px + dx + n[i] * u, y0 = y - h / 2 + n[i + 1] * u, x1 = px + dx + n[i + 2] * u, y1 = y - h / 2 + n[i + 3] * u;
        const l = Math.hypot(x1 - x0, y1 - y0) || 1;
        const ax = ((x1 - x0) / l) * e, ay = ((y1 - y0) / l) * e;
        liste.push({ p: [[x0 - ax + ay, y0 - ay - ax, z], [x1 + ax + ay, y1 + ay - ax, z], [x1 + ax - ay, y1 + ay + ax, z], [x0 - ax - ay, y0 - ay + ax, z]], c: t });
      }
    }
    px += chasse(ch, u);
  }
  faces(s, liste, 0);
}

/** Panneau de planches peintes, cloué un peu de travers, et ses lignes. */
function panneauBois(d: Deco, x: number, y: number, lignes: string[], o: { h?: number; fond?: string; encre?: string; poteau?: boolean } = {}): void {
  const s = d.s;
  const h = o.h ?? 0.17;
  const w = Math.max(...lignes.map((l) => largeur(l, h))) + h * 3.6;
  const haut = lignes.length * h * 1.75 + h * 0.9;
  const z = 2.92;
  const fond = o.fond ?? '#2c4a4a';
  if (o.poteau) for (const k of [-0.36, 0.36]) bloc(s, [x + k * w, (y - haut / 2) / 2, z + 0.08], 0.1, y - haut / 2 + 0.06, 0.09, { color: '#5a3e26', top: '#8a6a4a' });
  const n = Math.max(2, Math.round(haut / 0.24));
  for (let k = 0; k < n; k++) {
    const yy = y - haut / 2 + ((k + 0.5) * haut) / n;
    bloc(s, [x + (bruit(k, x) - 0.5) * 0.06, yy, z + 0.05], w + (bruit(k * 3, x) - 0.5) * 0.08, haut / n - 0.008, 0.07, { color: fois(rgb(fond), 0.92 + bruit(k, 8) * 0.18).reduce((a, v) => a + Math.round(v * 255).toString(16).padStart(2, '0'), '#'), c: 0.016 });
  }
  lignes.forEach((l, i) => ecrire(d.g, l, x, y + haut / 2 - h * 0.45 - h * 0.875 - i * h * 1.75, z, h, o.encre ?? '#f0e2bc'));
  for (const k of [-1, 1]) for (const j of [-1, 1]) s.ball(0.045, { color: '#b0a088', pos: [x + k * (w / 2 - 0.05), y + j * (haut / 2 - 0.05), z], shade: 0.3 });
}

// --- Fond : ciel, mornes, palissade ----------------------------------------------------

/** Ciel peint et nuages (surfaces lumineuses, couleurs pures). */
function ciel(d: Deco, seg: number): void {
  const haut = rgb('#5ea4c0'), bas = rgb('#c4dccb');
  const ys = [1.2, 2.2, 3.0, 4.0, 5.2, 6.4];
  nappe(d.g, 2, ys.length, (i, j) => [i * 8, ys[j], MUR + 0.04], (p) => melange(bas, haut, Math.min(1, Math.max(0, (p[1] - 2.2) / 2.8))), { dedans: (p) => [p[0], p[1], 9] });
  const nuage = rgb('#e2e8dc');
  for (const [cx, cy, k] of [[1.6 + (seg % 3) * 1.4, 4.35, 1], [5.9 - (seg % 3) * 0.6, 3.85, 0.7]]) {
    const liste: [V3, V3, V3, RGB][] = [];
    for (const [dx, dy, r] of [[0, 0, 0.3], [0.34, 0.08, 0.38], [0.74, -0.01, 0.27], [-0.3, -0.05, 0.2]]) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU, b = ((i + 1) / 10) * TAU;
        const pt = (t: number): V3 => [cx + (dx + Math.cos(t) * r) * k, cy + (dy + Math.max(-0.35, Math.sin(t)) * r * 0.62) * k, MUR + 0.02];
        liste.push([[cx + dx * k, cy + dy * k, MUR + 0.02], pt(a), pt(b), nuage]);
      }
    }
    tris(d.g, liste);
  }
}

/** Deux rangées de mornes, périodiques sur le segment, et quelques cocotiers au loin. */
function mornes(d: Deco): void {
  const loin = (x: number) => 2.85 + 0.42 * Math.sin((x / 8) * TAU + 0.9) + 0.2 * Math.sin((x / 8) * TAU * 3 + 2) + 0.07 * Math.sin((x / 8) * TAU * 7);
  const pres = (x: number) => 2.3 + 0.3 * Math.sin((x / 8) * TAU * 2 + 4.1) + 0.14 * Math.sin((x / 8) * TAU * 5 + 1);
  for (const [f, z, c0, c1] of [[loin, MUR, '#8ab4a2', '#629a88'], [pres, MUR - 0.03, '#5a8a5c', '#3c7050']] as const) {
    const a = rgb(c0), b = rgb(c1);
    nappe(d.g, 33, 4, (i, j) => [(i / 32) * 8, 1.2 + (f((i / 32) * 8) - 1.2) * [0, 0.6, 0.92, 1][j], z], (_p, i, j) => melange(a, b, (j / 3) * 0.8 + bruit(i % 32 * 1.7, j * 3) * 0.3), { dedans: (p) => [p[0], p[1], 9] });
  }
  // Cocotiers lointains sur la crête proche.
  const vert = rgb('#2e5e40');
  const liste: [V3, V3, V3, RGB][] = [];
  for (const x of [1.1, 5.2, 5.75]) {
    const y = pres(x) + 0.34;
    const z = MUR - 0.045;
    liste.push([[x - 0.02, y - 0.5, z], [x + 0.02, y - 0.5, z], [x + 0.05, y, z], vert]);
    for (const [dx, dy] of [[-0.3, -0.02], [-0.2, 0.17], [0.04, 0.23], [0.27, 0.13], [0.33, -0.08]]) liste.push([[x + 0.04, y, z], [x + dx * 0.55, y + dy + 0.06, z], [x + dx, y + dy - 0.08, z], vert]);
  }
  tris(d.g, liste);
}

/** Palissade en planches de coque : bordages récupérés, restes de peinture, clous. */
function palissade(d: Deco, seg: number, trou: number | null): void {
  const s = d.s;
  const tons = ['#8a6a4a', '#7a5a3c', '#9a7a58', '#6e543c'].map(rgb);
  const gris = rgb('#8c8478');
  let x = 0;
  let k = 0;
  while (x < 7.999) {
    const w = Math.min(8 - x, 0.27 + bruit(k * 2.7, seg * 5) * 0.14);
    const hh = 1.78 + bruit(k * 1.3, seg + 3) * 0.3;
    const cx = x + w / 2;
    const manque = trou !== null && Math.abs(cx - trou) < 0.19;
    if (!manque && w > 0.05) {
      const base = melange(tons[k % 4], gris, bruit(k, seg * 2) * 0.5);
      const incline = (bruit(k * 9, seg) - 0.5) * 0.035;
      const x0 = x + 0.008, x1 = x + w - 0.008;
      const ys = [0.02, 0.74, 0.75, 0.93, 0.94, hh - 0.08, hh];
      const xs = [x0, x0 + 0.045, x1 - 0.045, x1];
      nappe(s, 4, ys.length, (i, j) => {
        const y = j === ys.length - 1 ? hh + (i - 1.5) * (bruit(k, 4) - 0.5) * 0.08 : ys[j];
        return [xs[i] + incline * y, y, 3.12 + (i === 0 || i === 3 ? 0.035 : 0)];
      }, (p, i) => {
        let c = fois(veine([tons[1], base, tons[3]], p[1] + k * 3, p[0] * 0.9), 0.86 + 0.2 * (p[1] / hh));
        // Deux bandes de l'ancienne coque : lagon et hibiscus, écaillées.
        const use = bruit(p[0] * 7, p[1] * 9) > 0.36;
        if (use && p[1] > 0.745 && p[1] < 0.935) c = melange(c, rgb('#2a7a80'), 0.7);
        return fois(c, i === 0 ? 0.66 : i === 1 ? 1.08 : i === 3 ? 0.74 : 1);
      }, { dedans: (p) => [p[0], p[1], 9] });
      for (const y of [0.34, 1.56]) panneau(s, cx + incline * y, y, 3.1, 0.042, 0.042, rgb('#2a2624'), rgb('#4a4440'));
    }
    x += w;
    k++;
  }
  // Ombre derrière les fentes, ouverte à l'endroit de la planche manquante.
  for (const [a, b] of trou === null ? [[0, 8]] : [[0, trou - 0.24], [trou + 0.24, 8]]) panneau(s, (a + b) / 2, 0.85, 3.22, b - a, 1.7, rgb('#24180e'), rgb('#3a2818'));
  // Lisses clouées derrière et traverse de devant.
  for (const y of [0.34, 1.56]) bloc(s, [4, y, 3.18], 8, 0.14, 0.06, { color: '#4a3422', top: '#6a4a30', c: 0.015 });
}

/** Plate-bande de terre au pied de la palissade, bordure de galets et touffes. */
function platebande(d: Deco, seg: number): void {
  const s = d.s;
  const a = rgb('#4e3420'), b = rgb('#6c4a2c');
  nappe(s, 33, 3, (i, j) => [(i / 32) * 8, [0.012, 0.09, 0.02][j], [2.3, 2.75, 3.38][j]], (p, i) => melange(a, b, bruit((i % 32) * 1.9, p[2] * 4)), { dedans: (p) => [p[0], -1, p[2]] });
  for (let k = 0; k < 21; k++) {
    const r = 0.1 + bruit(k, seg) * 0.07;
    tour(s, [0.2 + k * 0.38, 0, 2.28 + bruit(k * 3, seg) * 0.07], [[r * 0.75, 0, '#6a6256'], [r * 0.62, r * 0.36, '#a89e8a'], [0.001, r * 0.46, '#c0b6a2']], 7);
  }
  const herbes: [V3, V3, V3, RGB][] = [];
  const n = d.bas ? 8 : 16;
  for (let k = 0; k < n; k++) {
    const x = 0.25 + (k + bruit(k * 7, seg) * 0.6) * (7.4 / n);
    const z = 2.45 + bruit(k, seg * 3) * 0.55;
    const c = rgb(['#4a7a2c', '#689a38', '#32602c'][k % 3]);
    for (const [dx, hh] of [[-0.14, 0.2], [-0.05, 0.32], [0.05, 0.26], [0.15, 0.17]]) herbes.push([[x + dx * 0.3 - 0.028, 0.02, z], [x + dx * 0.3 + 0.028, 0.02, z], [x + dx, hh * (0.8 + bruit(k, 2) * 0.5), z - 0.04], fois(c, 1 + dx)]);
  }
  tris(s, herbes);
}

// --- Plantes ---------------------------------------------------------------------------

/** Grande feuille de bananier déchirée le long de la courbe base → coude → pointe. */
function palme(s: Shape, base: V3, coude: V3, pointe: V3, w: number, color: string, clair: string): void {
  const c0 = rgb(color), c1 = rgb(clair);
  const pt = (t: number): V3 => [0, 1, 2].map((k) => (1 - t) ** 2 * base[k] + 2 * t * (1 - t) * coude[k] + t * t * pointe[k]) as V3;
  const n = 11;
  const liste: [V3, V3, V3, RGB][] = [];
  for (const cote of [-1, 1]) {
    for (let j = 0; j < n; j++) {
      const bord = (u: number): V3 => {
        const t = 0.08 + (u / n) * 0.92;
        const a = pt(Math.max(0, t - 0.02)), b = pt(Math.min(1, t + 0.02)), p = pt(t);
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const k = cote * w * Math.sin(Math.PI * (0.12 + 0.86 * (u / n))) ** 0.6;
        return [p[0] - ((b[1] - a[1]) / l) * k, p[1] + ((b[0] - a[0]) / l) * k - 0.12 * w, p[2] + 0.1];
      };
      const t0 = 0.08 + (j / n) * 0.92, t1 = 0.08 + ((j + 1) / n) * 0.92;
      const fente = bruit(j * 3.3, cote + base[0]) > 0.62 ? 0.62 : 0.97;
      const col = fois(melange(c0, c1, j / n), (cote > 0 ? 1.12 : 0.88) * (j % 2 ? 0.93 : 1.05));
      liste.push([pt(t0), bord(j), bord(j + fente), col]);
      liste.push([pt(t0), bord(j + fente), pt(t1), col]);
    }
  }
  tris(s, liste, 0.25);
  for (let j = 0; j < 6; j++) tube(s, pt(j / 6), pt((j + 1) / 6), 0.035 * (1 - j / 7), '#a8b850', 0.3, 4);
}

/** Bananier : tronc engainé, régime, et feuilles qui se balancent (un seul mobile). */
function bananier(d: Deco, x: number, z: number, h: number, sens: number): void {
  const s = d.s;
  tour(s, [x, 0, z], [[0.17, 0, '#4a5a24'], [0.15, h * 0.3, '#6a7a30'], [0.12, h * 0.6, '#7a6a34'], [0.11, h * 0.68, '#8a9a3c'], [0.08, h, '#6a9030']], 9, { lustre: 0.2 });
  for (let k = 0; k < 4; k++) tube(s, [x - 0.11 + k * 0.07, 0.1 + k * 0.33, z - 0.155], [x - 0.02 + k * 0.03, 0.75 + k * 0.33, z - 0.125], 0.018, '#8a6a34', 0.1, 4);
  // Régime et fleur violette.
  const rx = x + sens * 0.3, ry = h * 0.84;
  tube(s, [x, h * 0.98, z - 0.1], [rx, ry, z - 0.2], 0.035, '#5a7a24', 0.2, 5);
  tube(s, [rx, ry, z - 0.2], [rx + sens * 0.05, ry - 0.62, z - 0.2], 0.03, '#5a7a24', 0.2, 5);
  for (let j = 0; j < 4; j++) {
    for (let k = -2; k <= 2; k++) {
      const px = rx + sens * j * 0.012 + k * 0.065, py = ry - 0.08 - j * 0.13;
      tube(s, [px, py, z - 0.24 - (2 - Math.abs(k)) * 0.03], [px + k * 0.035, py + 0.13, z - 0.3 - (2 - Math.abs(k)) * 0.03], 0.027, j % 2 ? '#8aa42c' : '#a4b834', 0.4, 5);
    }
  }
  tour(s, [rx + sens * 0.06, ry - 0.86, z - 0.2], [[0.001, 0, '#5a1430'], [0.085, 0.09, '#8a2448'], [0.05, 0.22, '#9a3454'], [0.001, 0.26, '#6a7a24']], 8, { lustre: 0.5 });
  const top: V3 = [x, h, z];
  d.move('sway', top, (m) => {
    const feuilles: [number, number, number, number][] = [[-1.55, 0.25, 0.4, 0], [-1.2, 1.05, 0.34, 1], [-0.4, 1.45, 0.3, 0], [0.55, 1.4, 0.32, 1], [1.3, 0.95, 0.36, 0], [1.6, 0.05, 0.38, 1], [-0.95, -0.35, 0.28, 1], [1.0, -0.3, 0.28, 0]];
    feuilles.forEach(([dx, dy, w, ton], i) => {
      palme(m, [0, -0.05, 0], [dx * 0.45, dy * 0.75 + 0.55, -0.1 - (i % 3) * 0.06], [dx, dy, -0.22 - (i % 3) * 0.08], w, ton ? '#2e6428' : '#3f7a35', ton ? '#4e8a34' : '#6a9c3c');
    });
    tube(m, [0, -0.1, 0], [0.04, 0.55, -0.05], 0.03, '#8ab440', 0.4, 5);
  });
}

/** Tonneau-jardinière : douelles, cercles de fer, plante en touffe. */
function tonneau(s: Shape, x: number, y: number, z: number, k: number, plante: 'cive' | 'piment' | 'songe'): void {
  tour(s, [x, y, z], [[0.3 * k, 0, '#5a3a1e'], [0.36 * k, 0.14 * k, '#8a5c30'], [0.38 * k, 0.34 * k, '#9a6a38'], [0.36 * k, 0.54 * k, '#8a5c30'], [0.32 * k, 0.66 * k, '#7a4e28'], [0.27 * k, 0.63 * k, '#2c1a0e'], [0.001, 0.62 * k, '#3a2414']], 12, { lustre: 0.25, cotes: [12, 0.05] });
  for (const [r, yy] of [[0.372, 0.13], [0.372, 0.53]]) tour(s, [x, y + yy * k, z], [[r * k, 0, '#343c44'], [r * k * 1.012, 0.03, '#76828c'], [r * k, 0.06, '#48525a']], 12, { lustre: 0.6 });
  const top = y + 0.62 * k;
  const liste: [V3, V3, V3, RGB][] = [];
  if (plante === 'cive') {
    for (let i = 0; i < 16; i++) {
      const a = (bruit(i, x) - 0.5) * 1.6, hh = (0.45 + bruit(i * 3, x) * 0.35) * k;
      const px = x + (bruit(i * 5, 2) - 0.5) * 0.36 * k, pz = z - 0.1 + (i % 3) * 0.07;
      liste.push([[px - 0.02, top, pz], [px + 0.02, top, pz], [px + Math.sin(a) * hh * 0.7, top + Math.cos(a) * hh, pz - 0.05], rgb(i % 2 ? '#4a8a30' : '#6aa63c')]);
    }
  } else if (plante === 'songe') {
    for (const [dx, hh, a] of [[-0.24, 0.5, 0.9], [0.02, 0.76, 0.15], [0.27, 0.44, -1.0]]) {
      tube(s, [x, top, z], [x + dx * k, top + hh * k, z - 0.12], 0.02 * k, '#6a8a34', 0.3, 4);
      coeur([x + dx * k, top + hh * k, z - 0.14], 0.24 * k, a, rgb('#3f7a35'), liste);
    }
  } else {
    for (let i = 0; i < 13; i++) coeur([x + (bruit(i, x) - 0.5) * 0.55 * k, top + 0.06 + bruit(i * 3, x) * 0.36 * k, z - 0.14 - (i % 3) * 0.03], 0.11 * k, (bruit(i * 7, 1) - 0.5) * 3, rgb(i % 2 ? '#2e6428' : '#4a8434'), liste);
    for (let i = 0; i < 7; i++) s.ball(0.075 * k, { color: i % 2 ? '#d8432f' : '#eaa021', pos: [x + (bruit(i * 5, x) - 0.5) * 0.5 * k, top + 0.08 + bruit(i * 9, x) * 0.3 * k, z - 0.26], scale: [1, 1.3, 1], shade: 0.3 });
  }
  tris(s, liste, 0.2);
}

/** Christophine pendue : poire plissée vert pâle. */
function christophine(s: Shape, x: number, y: number, z: number, k: number): void {
  tube(s, [x, y + 0.2 * k, z], [x, y + 0.42 * k, z], 0.012, '#5a7a2c', 0.2, 3);
  tour(s, [x, y - 0.2 * k, z], [[0.001, 0, '#6a9038'], [0.12 * k, 0.05 * k, '#86aa4c'], [0.14 * k, 0.15 * k, '#a8c866'], [0.085 * k, 0.29 * k, '#c0da80'], [0.05 * k, 0.4 * k, '#b0cc6c'], [0.001, 0.42 * k, '#6a8a30']], 9, { lustre: 0.35, cotes: [5, 0.14] });
}

/** Tonnelle : poteaux, lattis, feuilles de christophine et fruits qui pendent. */
function tonnelle(d: Deco, x0: number, x1: number, y: number): void {
  const s = d.s;
  const bois = '#6e4c2e';
  for (const x of [x0, x1]) {
    tour(s, [x, 0, 2.72], [[0.085, 0, '#4a3220'], [0.072, y * 0.5, bois], [0.07, y + 0.14, '#8a6a4a']], 8, { lustre: 0.15 });
    tube(s, [x, y - 0.42, 2.72], [x + (x === x0 ? 0.42 : -0.42), y, 2.72], 0.035, bois, 0.15, 5);
  }
  for (const [yy, z] of [[y, 2.6], [y + 0.04, 3.05]]) tube(s, [x0 - 0.2, yy, z], [x1 + 0.2, yy, z], 0.055, '#7a5634', 0.2, 6);
  const n = Math.round((x1 - x0) / 0.4);
  for (let k = 0; k <= n; k++) tube(s, [x0 + (k * (x1 - x0)) / n, y + 0.08, 2.5], [x0 + (k * (x1 - x0)) / n, y + 0.1, 3.15], 0.022, '#8a6440', 0.15, 4);
  const liste: [V3, V3, V3, RGB][] = [];
  const nf = d.bas ? 46 : 84;
  for (let i = 0; i < nf; i++) {
    const px = x0 - 0.2 + (x1 - x0 + 0.4) * ((i + bruit(i, x0)) / nf);
    const tombe = bruit(i * 3, x1) ** 3;
    const py = y + 0.22 - (i % 3) * 0.13 - tombe * 0.34 + bruit(i * 7, 2) * 0.12;
    coeur([px, py, 2.47 - (i % 4) * 0.03], 0.13 + bruit(i * 5, 3) * 0.07, (bruit(i * 11, 4) - 0.5) * 2.6 + Math.PI, rgb(['#3f7a35', '#2e6428', '#5a9438'][i % 3]), liste);
  }
  tris(s, liste, 0.2);
  const nc = Math.round((x1 - x0) / 0.55);
  for (let k = 0; k < nc; k++) christophine(s, x0 + 0.35 + (k * (x1 - x0 - 0.7)) / (nc - 1), y - 0.34 - bruit(k, x0) * 0.26, 2.42, 1 + bruit(k * 3, 1) * 0.25);
}

// --- Occupants -------------------------------------------------------------------------

/** Perroquet du décor, perché en (x, y, z) : il se balance. */
function perroquet(d: Deco, x: number, y: number, z: number, sens: number): void {
  d.move('sway', [x, y, z], (s) => {
    const k = sens;
    tour(s, [-k * 0.02, 0.06, 0], [[0.001, 0, '#8a2418'], [0.13, 0.08, '#c8382a'], [0.155, 0.22, '#d8432f'], [0.12, 0.36, '#e0553a'], [0.001, 0.44, '#d8432f']], 9, { lustre: 0.35, rot: [0, 0, k * 0.22] });
    s.ball(0.24, { color: '#d8432f', top: '#e8644a', pos: [k * -0.11, 0.49, -0.01], shade: 0.15 });
    s.ball(0.11, { color: '#f0e8d0', pos: [k * -0.16, 0.5, -0.09], scale: [1, 1, 0.6], shade: 0.1 });
    s.ball(0.045, { color: '#181008', pos: [k * -0.17, 0.51, -0.125], shade: 0 });
    s.extrude([[0, 0.06], [k * -0.13, 0.03], [k * -0.15, -0.09], [k * -0.07, -0.03], [0, -0.04]], 0.08, { color: '#c88a1c', top: '#f0c040', pos: [k * -0.2, 0.47, -0.02], shade: 0.1 });
    for (const [c, dx, dy, l] of [['#1f9e9a', 0.05, 0.22, 1], ['#2a6f8f', 0.09, 0.15, 0.85], ['#eaa021', 0.02, 0.29, 0.6]] as const) {
      s.extrude([[0, 0.09 * l], [k * 0.22 * l, -0.14 * l], [k * 0.14 * l, -0.2 * l], [k * -0.06, -0.06]], 0.03, { color: c, pos: [k * dx, dy, -0.14 - l * 0.02], shade: 0.15 });
    }
    for (const [c, dx, l] of [['#d8432f', 0.05, 0.5], ['#2a6f8f', 0.11, 0.42], ['#eaa021', 0, 0.34]] as const) tube(s, [k * dx, 0.1, 0.02], [k * (dx + 0.2), 0.1 - l, 0.0], 0.028, c, 0.3, 5);
    for (const dz of [-0.06, 0.05]) tube(s, [k * -0.02, 0.1, dz], [k * -0.02, -0.01, dz - 0.02], 0.022, '#6a6058', 0.2, 5);
  });
}

/** Épouvantail marinière et tricorne de paille, longue-vue vissée à l'œil. */
function epouvantail(d: Deco, x: number): void {
  const s = d.s;
  const z = 2.6;
  tube(s, [x, 0, z + 0.06], [x, 1.5, z + 0.06], 0.06, '#5a3e26', 0.15, 7);
  tube(s, [x - 0.82, 1.62, z + 0.04], [x + 0.6, 1.7, z + 0.04], 0.045, '#6a4a2c', 0.15, 6);
  // Marinière : raies cuites dans le volume.
  nappe(s, 15, 13, (i, j) => {
    const a = (i / 14) * Math.PI + Math.PI;
    const v = j / 12;
    const r = 0.34 - v * 0.07 + (j === 0 ? 0.02 : 0);
    return [x + Math.cos(a) * r, 0.88 + v * 0.92 + (j === 0 ? Math.sin(i * 2.6) * 0.05 : 0), z + Math.sin(a) * r * 0.6];
  }, (p) => fois(rgb(Math.floor((p[1] - 0.88) / 0.155) % 2 ? '#27507a' : '#e0d6c0'), 0.86 + 0.2 * Math.max(0, (p[0] - x + 0.3) / 0.6)), { dedans: (p) => [x, p[1], z + 0.5] });
  for (const [ax, bx, by] of [[-0.24, -0.66, 1.62], [0.24, 0.1, 1.98]]) {
    tube(s, [x + ax, 1.66, z - 0.05], [x + bx, by, z - 0.22], 0.085, '#27507a', 0.05, 7);
  }
  // Paille aux poignets et au bas.
  const paille: [V3, V3, V3, RGB][] = [];
  const brin = (p: V3, dx: number, dy: number) => paille.push([[p[0] - 0.022, p[1], p[2]], [p[0] + 0.022, p[1], p[2]], [p[0] + dx, p[1] + dy, p[2] - 0.03], rgb(bruit(dx * 40, dy * 40) > 0.5 ? '#d8b458' : '#b89038')]);
  for (let i = 0; i < 6; i++) brin([x - 0.68, 1.62, z - 0.24], -0.14 - bruit(i, 1) * 0.08, (i - 2.5) * 0.06);
  for (let i = 0; i < 11; i++) brin([x - 0.28 + i * 0.056, 0.9, z - 0.2], (i - 5) * 0.012, -0.16 - bruit(i, 2) * 0.1);
  for (let i = 0; i < 7; i++) brin([x - 0.1 + i * 0.035, 1.8, z - 0.14], (i - 3) * 0.045, -0.12);
  tris(s, paille);
  // Tête : sac de toile cousu, un bouton, une couture en guise de bouche.
  tour(s, [x, 1.78, z - 0.02], [[0.07, 0, '#a89470'], [0.2, 0.1, '#c8b48c'], [0.22, 0.26, '#d8c8a0'], [0.17, 0.4, '#c8b48c'], [0.001, 0.47, '#b8a480']], 12);
  s.ball(0.07, { color: '#1c1410', pos: [x - 0.09, 2.05, z - 0.23], scale: [1, 1, 0.5], shade: 0 });
  for (let i = 0; i < 4; i++) tube(s, [x - 0.11 + i * 0.06, 1.93 + (i % 2) * 0.035, z - 0.235], [x - 0.05 + i * 0.06, 1.93 + ((i + 1) % 2) * 0.035, z - 0.235], 0.011, '#4a2a18', 0, 4);
  // Tricorne.
  tour(s, [x, 2.17, z - 0.02], [[0.2, -0.02, '#2a1c14'], [0.42, 0, '#3a281c'], [0.4, 0.05, '#c89838'], [0.21, 0.07, '#4a3424'], [0.17, 0.2, '#3a281c'], [0.001, 0.25, '#2a1c14']], 12, { cotes: [3, 0.2], lustre: 0.2 });
  // Longue-vue : trois tubes de laiton, à l'œil, pointée au loin.
  let p: V3 = [x + 0.07, 2.05, z - 0.27];
  for (const [l, r, c] of [[0.24, 0.045, '#8a6418'], [0.22, 0.062, '#c89a34'], [0.2, 0.08, '#a87c24']] as const) {
    const q: V3 = [p[0] + l, p[1] + l * 0.28, p[2] - l * 0.12];
    tube(s, p, q, r, c, 0.8, 9);
    tube(s, [q[0] - 0.03, q[1] - 0.008, q[2] + 0.004], q, r + 0.014, '#e8c460', 0.85, 9);
    p = q;
  }
  s.ball(0.11, { color: '#9ad0e0', pos: [p[0], p[1], p[2]], scale: [0.4, 1, 1], shade: 0.4 });
  d.ombre(x, z, 0.45, 0.3);
}

/** Corde à linge : torchons à carreaux, marinière et caleçon (un mobile). */
function linge(d: Deco, x0: number, x1: number, y: number): void {
  const s = d.s;
  const z = 2.55;
  for (const x of [x0, x1]) {
    tube(s, [x, 0, z + 0.05], [x, y + 0.14, z + 0.05], 0.05, '#6a4a2c', 0.15, 7);
    s.ball(0.13, { color: '#eaa021', pos: [x, y + 0.18, z + 0.05] });
  }
  const sag = (x: number) => y - 0.14 * Math.sin((Math.PI * (x - x0)) / (x1 - x0));
  for (let k = 0; k < 8; k++) {
    const a = x0 + (k * (x1 - x0)) / 8, b = x0 + ((k + 1) * (x1 - x0)) / 8;
    tube(s, [a, sag(a), z], [b, sag(b), z], 0.014, '#e0d0a8', 0, 4);
  }
  d.move('flap', [(x0 + x1) / 2, y - 0.08, z], (m) => {
    const cx = (x0 + x1) / 2, cy = y - 0.08;
    const w = x1 - x0;
    const tissus: [number, number, number, string, string][] = [[0.2, 0.62, 0.72, '#c8402e', '#ecdcc0'], [0.5, 0.6, 0.86, '#e6d8b8', '#2a6f8f'], [0.79, 0.62, 0.66, '#1f8884', '#dcd8b8']];
    for (const [u, lw, lh, c0, c1] of tissus) {
      const x = x0 + u * w;
      const a = rgb(c0), b = rgb(c1);
      const nx = 6, ny = 7;
      // Carreaux : des faces franches, avec les plis peints.
      const pt = (i: number, j: number): V3 => {
        const px = x - lw / 2 + (i / nx) * lw;
        return [px - cx, sag(px) - (j / ny) * lh - cy + (j === ny ? Math.sin(i * 1.8) * 0.025 : 0), Math.sin((i / nx) * TAU * 1.5 + u * 9) * 0.045 * (j / ny)];
      };
      const liste: [V3, V3, V3, RGB][] = [];
      for (let i = 0; i < nx; i++) {
        for (let j = 0; j < ny; j++) {
          const t = i % 2 && j % 2 ? a : i % 2 || j % 2 ? melange(a, b, 0.55) : b;
          const c = fois(t, 0.9 + 0.14 * Math.cos((i / nx) * TAU * 1.5 + u * 9) - j * 0.012);
          liste.push([pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), c], [pt(i, j), pt(i + 1, j + 1), pt(i, j + 1), c]);
        }
      }
      tris(m, liste);
      for (const k of [-0.4, 0.4]) m.box(0.06, 0.15, 0.06, { color: '#b88a50', pos: [x + k * lw - cx, sag(x + k * lw) - cy + 0.01, -0.03], shade: 0.2 });
    }
  });
}

/** Giraumon posé : côtes profondes et tige. */
function giraumon(s: Shape, x: number, y: number, z: number, k: number): void {
  tour(s, [x, y, z], [[0.001, 0.02, '#8a3a04'], [0.24 * k, 0, '#a85008'], [0.34 * k, 0.14 * k, '#d87a10'], [0.3 * k, 0.29 * k, '#eaa021'], [0.12 * k, 0.34 * k, '#c88818'], [0.001, 0.31 * k, '#8a6a14']], 18, { cotes: [8, 0.16], lustre: 0.35 });
  tube(s, [x, y + 0.3 * k, z], [x + 0.06 * k, y + 0.44 * k, z], 0.035 * k, '#5a6a24', 0.2, 6);
}

/** Arrosoir de zinc oublié. */
function arrosoir(s: Shape, x: number, y: number, z: number): void {
  tour(s, [x, y, z], [[0.15, 0, '#4a5860'], [0.17, 0.03, '#8a9aa4'], [0.16, 0.26, '#a4b4bc'], [0.175, 0.29, '#c0ccd0'], [0.12, 0.3, '#2c3438']], 12, { lustre: 0.75 });
  tube(s, [x - 0.14, y + 0.08, z], [x - 0.44, y + 0.33, z], 0.03, '#8a9aa4', 0.75, 7);
  tour(s, [x - 0.44, y + 0.33, z], [[0.03, 0, '#8a9aa4'], [0.07, 0.07, '#c0ccd0'], [0.001, 0.075, '#4a5860']], 8, { lustre: 0.7, rot: [0, 0, 0.85] });
  for (const [a, b] of [[[0.13, 0.25], [0.27, 0.34]], [[0.27, 0.34], [0.26, 0.1]], [[0.26, 0.1], [0.15, 0.06]]]) tube(s, [x + a[0], y + a[1], z], [x + b[0], y + b[1], z], 0.022, '#76868e', 0.7, 6);
}

export const jardin: Theme = {
  floor: ['#9a7048', '#8e6440', '#7a5434'],
  wall: ['#8a6a4a', '#7a5a3c', '#4a3422'],
  wallTile: 8,
  bg: '#5ea4c0',
  flatWall: false,
  floorMap: terre,
  floorSize: 4,
  ambiance: { brume: '#8aa49a', ton: '#fff6e6', haut: 0.06, sol: 0.9, desat: 0.14, fondu: 0.08 },
  build(d, i) {
    const s = d.s;
    const v = i % 3;
    ciel(d, i);
    mornes(d);
    palissade(d, v, v === 2 ? 5.02 : null);
    platebande(d, v);
    if (v === 0) {
      // La tonnelle, le perroquet et son règlement.
      tonnelle(d, 0.75, 4.35, 2.98);
      tonneau(s, 1.45, 0.02, 2.62, 1, 'cive');
      giraumon(s, 2.45, 0.05, 2.55, 1.25);
      giraumon(s, 3.05, 0.04, 2.4, 0.75);
      tonneau(s, 3.7, 0.02, 2.66, 0.85, 'piment');
      panneauBois(d, 6.2, 2.0, ['PERROQUETS NON ADMIS.', 'PERROQUETS NON ADMIS.', 'PERROQUETS NON ADMIS.'], { h: 0.135, fond: '#5a2c24', poteau: true });
      perroquet(d, 7.45, 2.44, 2.9, 1);
      tonneau(s, 7.55, 0.02, 2.75, 0.8, 'songe');
    } else if (v === 1) {
      // Bananiers et linge.
      bananier(d, 0.85, 2.85, 2.75, 1);
      linge(d, 1.9, 4.75, 2.3);
      tonneau(s, 3.3, 0.02, 2.95, 0.8, 'songe');
      arrosoir(s, 4.95, 0.09, 2.55);
      panneauBois(d, 6.35, 1.95, ['SORTIE DE SECOURS :', 'À LA NAGE >'], { h: 0.155, poteau: true });
      tonneau(s, 7.65, 0.02, 2.7, 0.75, 'piment');
    } else {
      // L'épouvantail à longue-vue, la planche qui manque.
      bananier(d, 7.1, 2.9, 2.55, -1);
      tonneau(s, 0.6, 0.02, 2.65, 0.95, 'piment');
      epouvantail(d, 1.8);
      panneauBois(d, 3.85, 2.32, ['TOUTE PLANCHE', 'MANQUANTE SERA', 'RETENUE SUR LA PAIE.'], { h: 0.14, fond: '#1e3438' });
      // Par le trou de la planche, un bout de lagon.
      faces(d.g, [{ p: [[4.83, 0.02, 3.24], [5.21, 0.02, 3.24], [5.21, 1.3, 3.24], [4.83, 1.3, 3.24]], c: [rgb('#1f7a78'), rgb('#1f7a78'), rgb('#56b0a4'), rgb('#56b0a4')] }], 0);
      for (const y of [0.45, 0.82, 1.1]) faces(d.g, [{ p: [[4.9, y, 3.23], [5.1, y, 3.23], [5.08, y + 0.025, 3.23], [4.92, y + 0.025, 3.23]], c: rgb('#b8dcd0') }], 0);
      // La planche coupable, posée de travers.
      bloc(s, [5.55, 0.72, 2.98], 0.3, 1.55, 0.06, { color: '#8a6a4a', top: '#a88a68', rot: [0, 0, 0.3] });
      giraumon(s, 5.0, 0.05, 2.5, 0.8);
      tonneau(s, 6.25, 0.02, 2.6, 0.8, 'cive');
    }
    // Premier plan, bas : potager en bordure.
    if (v === 0) {
      giraumon(s, 2.2, 0, AVANT, 0.95);
      giraumon(s, 2.85, 0, AVANT + 0.12, 0.62);
      d.ombre(2.45, AVANT, 0.75, 0.3);
    } else if (v === 2) {
      arrosoir(s, 5.9, 0, AVANT);
      d.ombre(5.85, AVANT, 0.4, 0.25);
    }
    d.lueur(4, 1.2, 3.4, 1.2, '#fff0c0', 0.09);
  },
};
