// La Criée : quelques outils propres à ses quatre familles (le reste vient des formes
// du comptoir cru de l'izakaya, partagées à l'intérieur du jeu).

import type { Shape, V3 } from '../render/lowpoly';
import { bille, courbe, fois, melange, nappe, rgb, type RGB } from './izakaya-cru-formes';
import { seg } from '../render/matiere';

export * from './izakaya-cru-formes';

/** Pointe effilée de `a` à `b` (piquant, dent, corne) : très peu de triangles. */
export function pointe(s: Shape, a: V3, b: V3, r: number, racine: RGB, bout: RGB, pans = 3, lustre = 0.45): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const u: V3 = Math.abs(d[1]) > Math.hypot(d[0], d[2]) ? [1, 0, 0] : [0, 1, 0];
  const e1: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const l1 = Math.hypot(...e1) || 1;
  const e2: V3 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
  const l2 = Math.hypot(...e2) || 1;
  nappe(
    s, pans, 2,
    (i, j) => {
      if (j) return b;
      const t = (i / pans) * Math.PI * 2;
      return [0, 1, 2].map((k) => a[k] + ((e1[k] / l1) * Math.cos(t) + (e2[k] / l2) * Math.sin(t)) * r) as V3;
    },
    (_p, _i, j) => (j ? bout : racine),
    { boucle: true, lustre, dedans: () => [a[0] + d[0] * 0.3, a[1] + d[1] * 0.3, a[2] + d[2] * 0.3] },
  );
}

/** Cristaux de gros sel : petits cubes de biais, facettes claires et ombres bleutées. */
export function cristaux(s: Shape, liste: [number, number, number, number][]): void {
  liste.forEach(([x, y, z, r], n) => {
    const n0 = s.taille;
    s.box(r, r * 0.85, r, { color: n % 3 ? '#cfd6d4' : '#b9c6cc', top: '#eef0e8', pos: [x, y, z], rot: [0.5 + n, n * 1.7, 0.6 + n * 0.9], shade: 0.2 });
    s.lustrer(0.7, n0);
  });
}

/** Cordage torsadé le long d'une courbe. */
export function corde(s: Shape, pts: V3[], d: number, couleur = '#c9a466', long = 12): void {
  const c = rgb(couleur);
  const n = seg(long, 4);
  nappe(
    s, 5, n + 1,
    (i, j) => {
      const t = j / n;
      const p = courbe(pts, t);
      const q = courbe(pts, Math.min(1, t + 0.04));
      const o = courbe(pts, Math.max(0, t - 0.04));
      const v: V3 = [q[0] - o[0], q[1] - o[1], q[2] - o[2]];
      const u: V3 = Math.abs(v[1]) > Math.hypot(v[0], v[2]) ? [1, 0, 0] : [0, 1, 0];
      const e1: V3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
      const l1 = Math.hypot(...e1) || 1;
      const e2: V3 = [v[1] * e1[2] - v[2] * e1[1], v[2] * e1[0] - v[0] * e1[2], v[0] * e1[1] - v[1] * e1[0]];
      const l2 = Math.hypot(...e2) || 1;
      const a = (i / 5) * Math.PI * 2 + t * 14;
      return [0, 1, 2].map((k) => p[k] + ((e1[k] / l1) * Math.cos(a) + (e2[k] / l2) * Math.sin(a)) * (d / 2)) as V3;
    },
    (_p, i, j) => fois(c, (i % 2 ? 1.1 : 0.8) * (j % 2 ? 1.05 : 0.9)),
    { boucle: true, lustre: 0.1, dedans: (p) => p },
  );
}

/** Goutte d'eau avec son reflet. */
export function goutte(s: Shape, c: V3, r: number): void {
  bille(s, c, r, r * 1.3, r, (p) => melange(rgb('#2a86a8'), rgb('#c8f4f0'), Math.max(0, (p[1] - c[1]) / r)), 0.95, 7, 4);
  pointe(s, [c[0], c[1] + r * 0.9, c[2]], [c[0], c[1] + r * 2.2, c[2]], r * 0.62, rgb('#6ac0d0'), rgb('#e0fcf8'), 5, 0.9);
}

export const assombrir = (c: RGB, k: number): RGB => fois(c, k);
