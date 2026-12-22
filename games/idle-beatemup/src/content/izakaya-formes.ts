// Région 2, l'izakaya : petites formes partagées (nageoires, pinces, tentacules,
// brins, coquilles) pour les silhouettes. Repère du corps : avant = +X, côtés = Z.

import type { Shape } from '../render/lowpoly';
import type { V3 } from '../render/lowpoly';

/** Matière des produits de la mer. À remplacer par 'mer' quand elle existera (types.ts, audio.ts). */
export const MER = 'legume' as const;

/** Tube entre deux points (nouille, patte, antenne, pique). */
export function tube(s: Shape, a: V3, b: V3, d: number, color: string, top?: string, dTop = d): void {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(v[0], v[1], v[2]) || 0.001;
  s.cyl(len, dTop, d, 6, {
    color, top: top ?? color,
    pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    rot: [Math.atan2(v[2], v[1]), 0, Math.asin(-v[0] / len)],
    shade: 0.05,
  });
}

/** Brin continu passant par plusieurs points, avec des joints arrondis. */
export function strand(s: Shape, pts: V3[], d: number, color: string, top?: string): void {
  for (let i = 1; i < pts.length; i++) {
    tube(s, pts[i - 1], pts[i], d, color, top);
    s.ball(d, { color: top ?? color, pos: pts[i], shade: 0 });
  }
}

/** Tentacule : chapelet de boules qui s'affinent le long d'une courbe. */
export function tentacle(s: Shape, from: V3, mid: V3, to: V3, d: number, color: string, sucker?: string): void {
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const p = [0, 1, 2].map((k) => (1 - u) ** 2 * from[k] + 2 * u * (1 - u) * mid[k] + u * u * to[k]) as V3;
    const r = d * (1 - u * 0.65);
    s.ball(r, { color, pos: p, shade: 0.05 });
    if (sucker && i % 2 === 1) s.ball(r * 0.4, { color: sucker, pos: [p[0] + r * 0.42, p[1], p[2]], shade: 0 });
  }
}

/** Nageoire ou voile plate vue de face : contour convexe (z, y). */
export function fin(s: Shape, pts: [number, number][], pos: V3, color: string, top?: string, lean = 0, thick = 0.07): void {
  s.extrude(pts, thick, { color, top: top ?? color, pos, rot: [0, Math.PI / 2, lean], shade: 0.05 });
}

/** Queue fourchue au sommet d'un poisson debout. */
export function tail(s: Shape, y: number, k: number, color: string, top: string, x = -0.04): void {
  for (const side of [-1, 1]) {
    fin(s, [[0, 0], [side * 0.34 * k, 0.4 * k], [side * 0.08 * k, 0.3 * k]], [x, y - 0.05 * k, 0], color, top);
  }
  s.ball(0.17 * k, { color, pos: [x, y, 0] });
}

/** Pince : paume ronde et deux doigts, ouverte vers le haut. `side` = ±1. */
export function claw(s: Shape, pos: V3, k: number, color: string, top: string): void {
  const [x, y, z] = pos;
  s.ball(0.34 * k, { color, top, pos, scale: [0.8, 1.1, 1] });
  s.cyl(0.32 * k, 0, 0.17 * k, 6, { color: top, pos: [x, y + 0.27 * k, z + 0.09 * k], rot: [0.25, 0, 0] });
  s.cyl(0.24 * k, 0, 0.13 * k, 6, { color: top, pos: [x, y + 0.23 * k, z - 0.11 * k], rot: [-0.35, 0, 0] });
}

/** Côtes d'une coquille en éventail, derrière le corps (dépasse tout autour du visage). */
export function scallop(s: Shape, y: number, r: number, color: string, top: string, x = -0.14): void {
  for (let i = -4; i <= 4; i++) {
    const a = (i / 4) * 1.45;
    const c = i % 2 ? color : top;
    fin(s, [[0, 0], [-0.21 * r, r * 0.94], [0, r * 1.04], [0.21 * r, r * 0.94]], [x + Math.abs(i) * 0.006, y, 0], c, top, a, 0.08);
    s.ball(0.2 * r, { color: c, pos: [x, y + Math.cos(a) * r, Math.sin(a) * r], shade: 0.05 });
  }
}

/** Bouffées de vapeur qui montent en grossissant. */
export function puffs(s: Shape, from: V3, side: number, k: number): void {
  for (let i = 0; i < 4; i++) {
    s.ball((0.12 + i * 0.05) * k, { color: '#e8f0f6', top: '#ffffff', pos: [from[0], from[1] + i * 0.24 * k, from[2] + side * (i % 2 ? 0.14 : 0) * k], shade: 0 });
  }
}

/** Graines ou grains posés sur la face avant d'un corps. */
export function dots(s: Shape, pts: [number, number, number][], d: number, color: string): void {
  for (const p of pts) s.ball(d, { color, pos: p, shade: 0 });
}
