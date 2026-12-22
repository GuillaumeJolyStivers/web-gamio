// Accessoires de gang en vraie matière : tissu plié, cuir cousu, métal poli, posés
// sur la surface du corps (jamais flottants).

import type { Shape, V3 } from '../render/lowpoly';
import type { Acc, Body } from './kit';
import { ceinture, feuille, fois, galbe, globe, nappe, rgb, tige, tube } from './forme-corps';
import { seg } from '../render/matiere';

export const GOLD = '#e2b33c';
const METAL = 0.85;

/**
 * Chaîne en or : maillons régulièrement espacés (à la longueur d'arc) le long de la
 * courbe `at(u)`, u de -1 à 1, assez serrés pour se toucher.
 */
export function necklace(s: Shape, size: number, at: (u: number) => [number, number, number]): void {
  const pts: V3[] = Array.from({ length: 33 }, (_, i) => at(i / 16 - 1));
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
  // Un tube renflé une section sur deux : des maillons, pour 20 triangles pièce.
  const n = Math.max(6, Math.round(l / (size * 1.05)));
  const or = rgb(GOLD);
  const clair = rgb('#f9e08a');
  tube(s, pts, (t) => {
    const r = size * [0.3, 0.52, 0.52][Math.round(t * n * 3) % 3];
    return [r, r];
  }, n * 3, 5, (p) => (Math.round(p[2] / (size * 1.9)) % 2 ? or : clair), { lustre: METAL });
}

/** Cerclage (lunettes, monocle) face à +X : un anneau, l'œil reste visible. */
export function rim(s: Shape, x: number, y: number, z: number, d: number, color: string): void {
  const pts: V3[] = Array.from({ length: 8 }, (_, i) => [x, y + (Math.sin((i / 8) * Math.PI * 2) * d) / 2, z + (Math.cos((i / 8) * Math.PI * 2) * d) / 2]);
  const r = d * 0.065;
  tube(s, pts, () => [r, r], seg(16, 8), 5, rgb(color), { ferme: true, plat: [1, 0, 0], lustre: METAL });
}

/** Coiffe de révolution : lignes [y, rayon], peinte en tissu. */
function dome(s: Shape, y: number, rows: [number, number][], color: string, o: { lustre?: number; pos?: V3; z?: number } = {}): void {
  const n = seg(16, 9);
  const c = rgb(color);
  const [px, py, pz] = o.pos ?? [0, 0, 0];
  nappe(s, n, rows.length, (i, j) => {
    const a = (i / n) * Math.PI * 2;
    return [px + Math.cos(a) * rows[j][1], py + y + rows[j][0], pz + Math.sin(a) * rows[j][1] * (o.z ?? 1)];
  }, (p, i, j) => fois(c, 0.82 + 0.3 * (j / (rows.length - 1)) + (i % 4 === 0 ? -0.08 : 0) + p[1] * 0), { boucle: true, lustre: o.lustre ?? 0.12, dedans: (p) => [px, p[1] - 0.05, pz] });
}

export function accessory(s: Shape, b: Body, kind: Acc, color: string, flatFront: boolean): void {
  const top = b.crown;
  const r = Math.max(0.12, Math.min(b.w * 0.34, b.half(b.y1 - b.h * 0.12)));
  const surf = { front: (y: number) => (flatFront ? b.front(y) : b.front(y)), half: (y: number) => b.half(y) };
  switch (kind) {
    case 'bandeau': {
      const y = b.y1 - b.h * 0.2;
      const hh = Math.max(0.06, Math.min(0.14, b.h * 0.09));
      ceinture(s, surf, y, hh, color, { ecart: 0.02 });
      const x = -b.front(y) - 0.02;
      globe(s, [x, y, 0.02], [hh * 1.2, hh * 1.1, hh * 1.5], { color, lustre: 0.1 });
      feuille(s, [[x, y, 0.02], [x - hh * 1.6, y - hh * 0.3, 0.08], [x - hh * 2.4, y - hh * 1.6, 0.12]], hh * 1.1, color, color, { plat: [0, 0.8, 0.6], frise: 0, lustre: 0.1 });
      feuille(s, [[x, y, 0], [x - hh * 1.1, y - hh, -0.04], [x - hh * 1.3, y - hh * 2.4, -0.07]], hh, color, color, { plat: [0, 0.6, -0.8], frise: 0, lustre: 0.1 });
      break;
    }
    case 'bandana': {
      const y = top - b.h * 0.08;
      dome(s, y, [[-0.06, r * 1.08], [0.0, r * 1.05], [0.07, r * 0.85], [0.12, r * 0.45], [0.135, 0]], color);
      globe(s, [-r * 1.08, y - 0.02, 0], [0.11, 0.1, 0.13], { color, lustre: 0.1 });
      for (const z of [-1, 1]) feuille(s, [[-r * 1.08, y - 0.02, 0], [-r * 1.08 - 0.12, y - 0.07, z * 0.06], [-r * 1.08 - 0.16, y - 0.2, z * 0.11]], 0.09, color, color, { plat: [0, 0.7, z * 0.7], frise: 0, lustre: 0.1 });
      break;
    }
    case 'casquette': {
      dome(s, top, [[-0.06, r * 1.02], [0.02, r * 1.02], [0.09, r * 0.82], [0.13, r * 0.45], [0.142, 0]], color);
      // Visière à l'envers, courbe.
      const n = seg(9, 5);
      nappe(s, n, 3, (i, j) => {
        const a = ((i / (n - 1)) * 2 - 1) * 0.95;
        const k = 0.94 + (j / 2) * 0.75 * Math.cos(a * 0.9);
        return [-Math.cos(a) * r * k, top - 0.035 - (j / 2) * 0.03, Math.sin(a) * r * k];
      }, fois(rgb(color), 0.7), { double: true, lustre: 0.15, dedans: (p) => [p[0], p[1] - 1, p[2]] });
      globe(s, [0, top + 0.142, 0], [0.06, 0.035, 0.06], { color: '#e8e2d6' });
      break;
    }
    case 'bonnet':
      dome(s, top, [[-0.05, r * 1.04], [0.03, r * 1.1], [0.05, r * 0.98], [0.14, r * 0.8], [0.2, r * 0.45], [0.215, 0]], color, { lustre: 0.05 });
      globe(s, [0, top + 0.25, 0], [0.14, 0.13, 0.14], { color: '#e8e2d6', lustre: 0.05, peinture: { grain: 0.25 } });
      break;
    case 'beret':
      dome(s, top, [[-0.04, r * 0.9], [0.0, r * 0.95], [0.035, r * 1.22], [0.085, r * 1.08], [0.115, r * 0.6], [0.125, 0]], color, { pos: [0.03, 0, -r * 0.08] });
      tige(s, [[0.03, top + 0.12, -r * 0.08], [0.045, top + 0.17, -r * 0.08]], 0.022, 0.014, color);
      break;
    case 'chapeau':
      dome(s, top, [[-0.01, r * 1.5], [0.015, r * 1.6], [0.02, r * 1.0], [0.05, r * 0.92], [0.2, r * 0.82], [0.245, r * 0.6], [0.225, 0]], color, { lustre: 0.15 });
      dome(s, top, [[0.02, r * 0.95], [0.04, r * 0.955], [0.085, r * 0.92]], '#b8302a', { lustre: 0.35 });
      break;
    case 'toque':
      dome(s, top, [[-0.03, r * 0.92], [0.1, r * 0.95], [0.14, r * 1.25], [0.3, r * 1.3], [0.4, r * 0.95], [0.44, 0]], '#efe9dc', { lustre: 0.08 });
      break;
    case 'couronne': {
      const rc = Math.min(0.5, b.w * 0.3);
      dome(s, top, [[-0.02, rc * 0.82], [0.0, rc * 0.85], [0.11, rc * 0.82], [0.12, rc * 0.72]], GOLD, { lustre: METAL });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const x = Math.cos(a) * rc * 0.78;
        const z = Math.sin(a) * rc * 0.78;
        tige(s, [[x, top + 0.09, z], [x * 1.08, top + 0.27, z * 1.08]], rc * 0.14, 0.008, GOLD, '#f6dc7a', { lustre: METAL });
        globe(s, [x * 1.09, top + 0.28, z * 1.09], [0.05, 0.05, 0.05], { color: '#f6dc7a', lustre: METAL });
        globe(s, [Math.cos(a + 0.6) * rc * 0.84, top + 0.055, Math.sin(a + 0.6) * rc * 0.84], [0.06, 0.06, 0.06], { color: '#c0293a', lustre: 0.75 });
      }
      break;
    }
    case 'casque':
      dome(s, top, [[-0.09, r * 1.18], [-0.05, r * 1.2], [0.05, r * 1.02], [0.12, r * 0.65], [0.145, 0]], color, { lustre: 0.6 });
      break;
    case 'noeud': {
      const y = b.y1 - b.h * 0.08;
      const k = Math.max(1, b.w * 0.8);
      const x = b.front(y) + 0.03;
      globe(s, [x + 0.02, y, 0], [0.07 * k, 0.1 * k, 0.08 * k], { color, lustre: 0.3 });
      for (const z of [-1, 1]) feuille(s, [[x, y, 0], [x + 0.015, y + 0.02 * k, z * 0.1 * k], [x, y, z * 0.19 * k]], 0.15 * k, color, color, { plat: [0, 1, 0], frise: 0, lustre: 0.3 });
      break;
    }
    case 'chaine': {
      const cy = b.y0 + b.h * 0.42;
      const size = 0.042 * (b.w + 0.4);
      necklace(s, size, (u) => {
        const y = cy - (1 - u * u) * b.h * 0.12;
        const out = 0.02 + size * 0.2;
        if (flatFront) return [b.front(y) + out, y, u * b.half(y) * 0.86];
        const a = u * 1.75;
        return [(b.front(y) + out) * Math.cos(a), y, (b.half(y) + out) * Math.sin(a)];
      });
      break;
    }
    case 'foulard': {
      // Foulard noué en pointe, sous la bouche.
      const y = b.y0 + b.h * 0.3;
      const hw = b.half(y) * 0.62;
      const c = rgb(color);
      const n = seg(9, 5);
      nappe(s, n, 4, (i, j) => {
        const u = (i / (n - 1)) * 2 - 1;
        const v = j / 3;
        const yy = y - v * b.h * 0.2 * (1 - Math.abs(u));
        const z = u * hw * (1 - v * 0.1);
        const f = flatFront ? b.front(yy) : b.surf(yy, z);
        return [f + 0.022 + 0.015 * Math.sin(u * 7) * v, yy, z];
      }, (_p, i, j) => fois(c, 1.08 - 0.12 * j + (i % 2 ? -0.12 : 0)), { double: true, lustre: 0.12, dedans: (p) => [p[0] - 1, p[1], p[2]] });
      ceinture(s, surf, y, b.h * 0.045, color, { ecart: 0.028 });
      break;
    }
    case 'cigare': {
      const y = b.y0 + b.h * 0.5;
      const x = b.front(y);
      tige(s, [[x, y, -0.05], [x + 0.2, y - 0.02, -0.1]], 0.035, 0.03, '#5a3a24', '#7a5232');
      globe(s, [x + 0.205, y - 0.022, -0.102], [0.05, 0.055, 0.055], { color: '#ff7a3c', lustre: 0.6 });
      break;
    }
    case 'boucle': {
      const y = b.y0 + b.h * 0.62;
      const d = 0.09 * Math.max(1, b.h * 0.9);
      const z = b.half(y) + 0.02;
      const pts: V3[] = Array.from({ length: 8 }, (_, i) => [0.02 + (Math.cos((i / 8) * Math.PI * 2) * d) / 2, y - d + (Math.sin((i / 8) * Math.PI * 2) * d) / 2, z]);
      tube(s, pts, () => [d * 0.11, d * 0.11], seg(16, 8), 5, rgb(GOLD), { ferme: true, plat: [0, 0, 1], lustre: METAL });
      break;
    }
  }
}

export { galbe };
