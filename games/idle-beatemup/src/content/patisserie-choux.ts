// Famille 9, les choux : pâte à choux craquelée, crème pochée, caramel et glaçage.

import {
  alea, bandeau, beret, boudin, boule, bruit, casquette, chaine, couronne, coulures, degrade,
  disque, fois, grain, nb, lisse, melange, nappage, nappe, plaque, reflet, rgb, rosace, tour, visage,
  TAU, type RGB, type V3, type Volume,
} from './patisserie-forme';
import type { Shape } from '../render/lowpoly';
import type { FaceOpts } from './face';

/** Croûte dorée : claire sur le dessus, soutenue au pied, tachée de cuisson. */
const pate = degrade([[0, '#7a3c10'], [0.22, '#b5681e'], [0.55, '#d9953a'], [0.85, '#eeb254'], [1, '#d9902e']]);
const croute = (a: number, v: number): RGB => fois(pate(v), 1 + 0.09 * bruit(a, v * 4));
const chocolat = (a: number, v: number): RGB => reflet(fois(rgb('#3d1c0e'), 0.75 + 0.35 * v), a, v, 0.55, [1, 0.82, 0.66]);
const caramel = (a: number, v: number): RGB => reflet(melange(rgb('#8a3e06'), rgb('#e08a18'), v + 0.2 * bruit(a, v * 3)), a, v, 0.6);
const creme = (v: number): RGB => melange(rgb('#d3bd8c'), rgb('#f2e7c6'), v);

/** Craquelin : plaques claires en relief, séparées par des fentes plus sombres. */
function craquelin(s: Shape, vol: Volume, n: number, va: number, vb: number, evite?: (a: number, y: number) => boolean, taille = 0.055, c = '#e9a94a'): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const y = va + (vb - va) * ((i + 0.5) / n);
    if (evite?.(Math.atan2(Math.sin(a), Math.cos(a)), y)) continue;
    plaque(s, vol, a, y, taille * (0.9 + alea(i) * 0.5), taille * (0.7 + alea(i + 7) * 0.4), 0.012, fois(rgb(c), 0.9 + alea(i + 3) * 0.2), i, 0.2, 5);
  }
}

export function chouquette(s: Shape): FaceOpts {
  const vol = tour(s, {
    prof: [[0, 0.16, 0.16], [0.05, 0.27, 0.27], [0.2, 0.31, 0.31], [0.36, 0.28, 0.28], [0.48, 0.19, 0.19], [0.55, 0, 0]],
    seg: 20, rangs: 10, teinte: croute,
    relief: (a, y) => 1 + 0.05 * Math.sin(a * 5 + y * 17) * Math.sin(y * 24),
  });
  craquelin(s, vol, 26, 0.12, 0.52, (a, y) => Math.abs(a) < 0.95 && y < 0.4);
  // Sucre en grains.
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    const y = 0.47 + alea(i) * 0.07;
    grain(s, vol.autour(a, y, 0.012), 0.028, '#f4efe2', i * 3, 0.5);
  }
  bandeau(s, vol, 0.41, 0.07, '#c0301c');
  return visage(vol, 0.27, 0.84, { lid: '#d9953a' });
}

export function eclair(s: Shape): FaceOpts {
  const vol = tour(s, {
    prof: [[0, 0.03, 0.03], [0.04, 0.12, 0.12], [0.13, 0.155, 0.155], [0.42, 0.14, 0.14], [0.68, 0.155, 0.155], [0.78, 0.115, 0.115], [0.83, 0, 0]],
    seg: 18, rangs: 11,
    teinte: (a, v) => fois(croute(a, v), 1 - 0.16 * lisse(0.6, 1, Math.sin(a * 9 + v * 2))),
  });
  // Crème pochée qui dépasse de la fente.
  const n = 20;
  boudin(s, Array.from({ length: n + 1 }, (_, i): V3 => {
    const a = (i / n) * TAU;
    return vol.autour(a, 0.17 + Math.cos(a * 2) * 0.012, 0.004);
  }), (t) => 0.024 + 0.011 * Math.abs(Math.sin(t * Math.PI * 13)), (t) => creme(0.55 + 0.45 * Math.abs(Math.sin(t * Math.PI * 13))), 40, 5);
  nappage(s, vol, { bord: coulures(0.62, [[-1.3, 0.2, 0.17], [0.9, 0.13, 0.2], [2.6, 0.17, 0.2], [-0.35, 0.04, 0.15]]), teinte: chocolat, seg: 26, rangs: 4, e: 0.016 });
  casquette(s, [-0.01, 0.79, 0], 0.125, '#f2bc2c');
  return visage(vol, 0.43, 0.78, { brow: 'sournois', mouth: 'dents', lid: '#c9832e' });
}

export function profiterole(s: Shape): FaceOpts {
  const bas = tour(s, {
    prof: [[0, 0.15, 0.15], [0.05, 0.27, 0.27], [0.13, 0.31, 0.31], [0.2, 0.29, 0.29], [0.23, 0, 0]],
    seg: 20, rangs: 8, teinte: (a, v) => croute(a, v * 0.8),
    relief: (a, y) => 1 + 0.04 * Math.sin(a * 6 + y * 30),
  });
  craquelin(s, bas, 14, 0.05, 0.18, (a) => Math.abs(a) < 0.5, 0.045);
  // Glace à la vanille : la garniture, où se pose le visage.
  const glace = tour(s, {
    prof: [[0.18, 0.2, 0.2], [0.23, 0.295, 0.295], [0.32, 0.29, 0.29], [0.4, 0.26, 0.26], [0.45, 0, 0]],
    seg: 26, rangs: 7, lustre: 0.3,
    teinte: (a, v) => melange(creme(0.3 + v * 0.7), rgb('#8a6a3a'), Math.max(0, bruit(a * 3, v * 9) - 0.6)),
    relief: (a, y) => 1 + 0.035 * Math.sin(a * 13) * (1 - lisse(0, 0.7, Math.cos(a))) * (1 - lisse(0.3, 0.4, y)),
  });
  const haut = tour(s, {
    prof: [[0.38, 0.22, 0.22], [0.41, 0.285, 0.285], [0.49, 0.26, 0.26], [0.56, 0.16, 0.16], [0.59, 0, 0]],
    seg: 20, rangs: 7, teinte: (a, v) => croute(a, 0.3 + v * 0.7),
  });
  nappage(s, haut, { bord: coulures(0.46, [[-1.45, 0.25, 0.14], [-0.7, 0.05, 0.14], [1.0, 0.18, 0.17], [2.2, 0.27, 0.18], [3.6, 0.13, 0.2]]), teinte: chocolat, seg: 28, rangs: 5, e: 0.02 });
  beret(s, [-0.02, 0.57, 0], 0.15, '#86204c');
  return visage(glace, 0.31, 0.8, { mouth: 'moue', lid: '#e8d8b0' });
}

/** Anneau debout (axe X) : section elliptique [radiale, épaisseur], bords ondulés possibles. */
function couronneDebout(s: Shape, cy: number, R: number, x: number, rad: number, ep: number, teinte: (u: number, v: number) => RGB, segU: number, segV: number, relief: (u: number, v: number) => number, lustre: number): void {
  segU = nb(segU, 16);
  segV = nb(segV, 6);
  nappe(
    s, segU, segV + 1,
    (i, j) => {
      const u = (i / segU) * TAU;
      const v = (j / segV) * TAU;
      const k = relief(u, v);
      const r = R + Math.sin(v) * rad * k;
      return [x + Math.cos(v) * ep * k, cy + Math.sin(u) * r, Math.cos(u) * r];
    },
    (_p, i, j) => teinte((i / segU) * TAU, (j / segV) * TAU),
    { boucle: true, lustre, dedans: (p) => {
      const u = Math.atan2(p[1] - cy, p[2]);
      return [x, cy + Math.sin(u) * R, Math.cos(u) * R];
    } },
  );
}

export function parisBrest(s: Shape): FaceOpts {
  const cy = 0.725;
  const R = 0.49;
  const dorure = (u: number, v: number): RGB => {
    const rad = Math.sin(v);
    return fois(pate(0.28 + 0.34 * Math.cos(v) + 0.2 * rad), (0.88 + 0.16 * lisse(-1, 1, Math.sin(u))) * (1 + 0.1 * bruit(u, v)));
  };
  couronneDebout(s, cy, R, -0.14, 0.23, 0.09, (u, v) => fois(dorure(u, v), 0.85), 24, 8, () => 1, 0.3);
  // Crème pralinée pochée, à gros festons qui débordent.
  couronneDebout(s, cy, R, 0.03, 0.27, 0.1, (u, v) => melange(rgb('#b07c40'), rgb('#f2dcae'), 0.5 + 0.5 * Math.sin(u * 14 + v * 2)), 44, 8, (u, v) => 1 + 0.17 * Math.sin(u * 14 + v * 2), 0.3);
  couronneDebout(s, cy, R, 0.14, 0.14, 0.08, dorure, 30, 7, (u, v) => 1 + 0.05 * Math.sin(u * 9 + v) * Math.sin(v * 3), 0.35);
  // Amandes effilées et sucre glace.
  for (let i = 0; i < 26; i++) {
    const u = (i / 26) * TAU + alea(i) * 0.2;
    const r = R + (alea(i + 5) - 0.5) * 0.14;
    boule(s, [0.215 - Math.abs(r - R) * 0.12, cy + Math.sin(u) * r, Math.cos(u) * r], [0.014, 0.03 + alea(i) * 0.02, 0.055], (_a, v) => melange(rgb('#e9d29a'), rgb('#8a4a18'), lisse(0.6, 0.9, v) * 0.6), { seg: 5, rangs: 3 });
  }
  for (let i = 0; i < 18; i++) {
    const u = 0.35 + (i / 18) * 2.45;
    const r = R + 0.02 + alea(i) * 0.09;
    grain(s, [0.2, cy + Math.sin(u) * r, Math.cos(u) * r], 0.014, '#f6f1e6', i, 0.1);
  }
  // Cœur praliné : la face.
  disque(s, {
    cy, prof: [[0.33, 0.06], [0.33, 0.15], [0.27, 0.2], [0.13, 0.215], [0, 0.22]], seg: 26, lustre: 0.4,
    teinte: (a, k) => reflet(fois(rgb(k === 0 ? '#8a5420' : '#d8a35c'), 1 + 0.07 * bruit(a, k)), Math.PI / 2 - a, 0.7, 0.2),
  });
  chaine(s, Array.from({ length: 9 }, (_, i): V3 => {
    const a = Math.PI * (1.08 + (i / 8) * 0.84);
    return [0.25 + 0.03 * Math.sin((i / 8) * Math.PI), cy + Math.sin(a) * 0.56, Math.cos(a) * 0.56];
  }), 0.033, 12);
  return { x: 0.228, y: 0.83, spread: 0.12, size: 1.6, brow: 'colere', mouth: 'dents', lid: '#c28c48' };
}

export function religieuse(s: Shape): FaceOpts {
  const gros = tour(s, {
    prof: [[0, 0.2, 0.2], [0.07, 0.34, 0.34], [0.22, 0.39, 0.39], [0.4, 0.35, 0.35], [0.51, 0.23, 0.23], [0.56, 0, 0]],
    seg: 22, rangs: 9, teinte: croute,
    relief: (a, y) => 1 + 0.025 * Math.sin(a * 5 + y * 19),
  });
  const cafe = (a: number, v: number): RGB => reflet(fois(rgb('#7d3f18'), 0.72 + 0.4 * v), a, v, 0.5);
  nappage(s, gros, { bord: coulures(0.4, [[-1.55, 0.17, 0.16], [1.1, 0.12, 0.2], [2.5, 0.2, 0.2], [0.02, 0.0, 0.1]]), teinte: cafe, seg: 28, rangs: 4 });
  // Collerette de crème au beurre : des flammes pochées autour du cou.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + 0.3;
    rosace(s, [Math.cos(a) * 0.17, 0.53, Math.sin(a) * 0.17], 0.072, 0.12, creme, { axe: [Math.cos(a) * 0.9, 1, Math.sin(a) * 0.9], seg: 8, rangs: 3, dents: 4, vrille: 0.8 });
  }
  const petit = tour(s, {
    prof: [[0.55, 0.09, 0.09], [0.61, 0.19, 0.19], [0.72, 0.215, 0.215], [0.83, 0.17, 0.17], [0.89, 0, 0]],
    seg: 18, rangs: 7, teinte: (a, v) => croute(a, v),
  });
  nappage(s, petit, { bord: coulures(0.73, [[-1.2, 0.09, 0.2], [0.5, 0.07, 0.2], [2.4, 0.11, 0.24]]), teinte: cafe, seg: 22, rangs: 3, e: 0.018 });
  rosace(s, [0, 0.89, 0], 0.075, 0.14, creme, { seg: 10, rangs: 4, dents: 5 });
  return visage(gros, 0.25, 0.92, { brow: 'blase', mouth: 'moue', lid: '#c9832e' });
}

export function saintHonore(s: Shape): FaceOpts {
  // Socle de pâte feuilletée, puis la crème chiboust aux flancs pochés.
  tour(s, {
    prof: [[0, 1.02, 1.02], [0.04, 1.17, 1.17], [0.2, 1.18, 1.18], [0.27, 1.05, 1.05], [0.29, 0, 0]],
    seg: 40, rangs: 11, lustre: 0.25,
    relief: (a, y) => 1 + 0.02 * Math.sin(y * 110) + 0.012 * Math.sin(a * 17 + y * 30),
    teinte: (a, v, p) => fois(rgb(Math.sin(p[1] * 110) > 0 ? '#e0a24a' : '#9a5a1c'), 1 + 0.12 * bruit(a, v * 5)),
  });
  const vol = tour(s, {
    prof: [[0.24, 0.98, 0.98], [0.34, 1.08, 1.08], [0.72, 1.09, 1.09], [1.08, 1.02, 1.02], [1.17, 0.92, 0.92], [1.2, 0, 0]],
    seg: 48, rangs: 9, lustre: 0.35,
    relief: (a) => 1 - 0.05 * Math.abs(Math.sin(a * 12)) * (1 - lisse(0.55, 0.85, Math.cos(a))),
    teinte: (a, v) => reflet(melange(rgb('#b98a4a'), rgb('#efd8a0'), v * 1.4), a, v, 0.25),
  });
  nappage(s, vol, { bord: coulures(1.06, [[-1.6, 0.52, 0.09], [-1.05, 0.2, 0.07], [0.95, 0.3, 0.08], [1.55, 0.46, 0.1], [2.5, 0.35, 0.12], [-2.4, 0.3, 0.12]], 0.035), teinte: caramel, seg: 46, rangs: 5, e: 0.035 });
  // Choux caramélisés : la couronne du gourou.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + Math.PI / 9;
    const c: V3 = [Math.cos(a) * 0.86, 1.36, Math.sin(a) * 0.86];
    boule(s, c, [0.27, 0.24, 0.27], (b, v) => (v > 0.52 ? caramel(b, v) : croute(b, v * 0.9)), { seg: 12, rangs: 8, lustre: 0.7 });
  }
  // Chantilly pochée à la douille Saint-Honoré, en haute flamme.
  rosace(s, [0, 1.18, 0], 0.68, 1.05, (v) => creme(0.2 + v * 0.8), { seg: 32, rangs: 10, dents: 8, vrille: 2.6 });
  // Cheveux d'ange en caramel filé : l'auréole.
  for (const [r, y, ph] of [[1.22, 1.5, 0], [1.3, 1.36, 2.1]] as const) {
    boudin(s, Array.from({ length: 25 }, (_, i): V3 => {
      const a = (i / 24) * TAU;
      return [Math.cos(a) * (r + 0.05 * Math.sin(a * 7 + ph)), y + 0.14 * Math.sin(a * 3 + ph), Math.sin(a) * (r + 0.05 * Math.cos(a * 5 + ph))];
    }), () => 0.014, (t) => melange(rgb('#d98a10'), rgb('#ffe48a'), 0.5 + 0.5 * Math.sin(t * 60)), 36, 4, 0.95);
  }
  couronne(s, [0, 2.14, 0], 0.25);
  return visage(vol, 0.72, 1.55, { brow: 'sournois', lid: '#d9b478' });
}
