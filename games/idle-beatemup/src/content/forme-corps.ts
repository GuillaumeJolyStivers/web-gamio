// Volumes galbés et peinture des ennemis (mode d'emploi : en tête de kit.ts).
// Repère du corps : origine aux hanches, avant = +X, côté caméra = -Z.

import type { Shape, V3 } from '../render/lowpoly';
import { type RGB, type Teinte, fois, melange, lisse, nappe, puissance, rgb, table, tube } from '../render/hero-forme';
import { seg } from '../render/matiere';

export { fois, melange, lisse, nappe, rgb, table, tube };
export type { RGB, Teinte };

/** Silhouette d'un corps : bas, profondeur avant et demi-largeur selon la hauteur. */
export interface Profil {
  y0: number;
  front: (y: number) => number;
  half: (y: number) => number;
}

/**
 * Profil dessiné à la main : lignes [y, avant, demi-largeur] de bas en haut (y
 * croissant), interpolées en courbe douce. À donner à `Spec.shape`.
 */
export function profilTable(rows: [number, number, number][]): Profil & { y1: number } {
  const y0 = rows[0][0];
  const y1 = rows[rows.length - 1][0];
  const at = (y: number, i: number) => Math.max(0, table(rows, Math.min(y1, Math.max(y0, y)))[i]);
  return { y0, y1, front: (y) => at(y, 0), half: (y) => at(y, 1) };
}

/** Petit bruit lisse et déterministe (-1..1) pour marbrer les peaux. */
export function bruit(p: V3, f = 9): number {
  return (Math.sin(p[0] * f * 1.3 + p[1] * f * 0.7) * Math.sin(p[2] * f * 1.1 + p[1] * f * 0.9) + Math.sin(p[1] * f * 2.3 + p[2] * f * 1.7) * 0.5) / 1.5;
}

export interface OptsPeau {
  /** Assombrissement du bas (0,3 par défaut). */
  ombre?: number;
  /** Marbrure (0,05 par défaut). */
  grain?: number;
  /** Stries verticales (fibres, côtes) : nombre et force. */
  stries?: [number, number];
  /** Cercles horizontaux (rides de racine) à ces hauteurs relatives 0..1. */
  anneaux?: number[];
  /** Taches d'une autre couleur (grillé, rousseurs). */
  taches?: [string, number];
  /** Couleur du ventre (bande claire devant). */
  ventre?: string;
}

/**
 * Peinture d'un volume : dégradé bas vers haut, ombre sous la forme, reflet chaud
 * en haut à l'avant, marbrures, stries, anneaux. `t` = hauteur relative 0..1.
 */
export function peau(color: string, top = color, o: OptsPeau = {}): (p: V3, t: number, a: number) => RGB {
  const c0 = rgb(color);
  const c1 = rgb(top);
  const ombre = o.ombre ?? 0.3;
  const grain = o.grain ?? 0.05;
  const v = o.ventre ? rgb(o.ventre) : null;
  const tc = o.taches ? rgb(o.taches[0]) : null;
  return (p, t, a) => {
    let c = melange(c0, c1, lisse(0.08, 0.92, t));
    c = fois(c, 1 - ombre * (1 - lisse(0, 0.45, t)));
    const devant = Math.max(0, Math.cos(a));
    c = melange(c, fois(c, 1.22), devant * lisse(0.55, 0.8, t) * (1 - lisse(0.85, 1, t)));
    if (v) c = melange(c, v, devant ** 2 * (1 - lisse(0.25, 0.75, t)) * 0.7);
    let k = 1 + bruit(p) * grain;
    if (o.stries) k *= 1 - o.stries[1] * Math.max(0, Math.cos(a * o.stries[0] + Math.sin(t * 7) * 0.6)) ** 6;
    for (const h of o.anneaux ?? []) k *= 1 - 0.2 * Math.exp(-(((t - h - 0.02 * Math.sin(a * 3 + h * 20)) / 0.016) ** 2)) * (0.6 + 0.4 * bruit(p, 5));
    c = fois(c, k);
    if (tc) c = melange(c, tc, lisse(0.35, 0.75, bruit(p, o.taches![1])));
    return c;
  };
}

export interface OptsGalbe {
  color: string;
  top?: string;
  lustre?: number;
  /** Peinture sur mesure ; sinon `peau(color, top, peinture)`. */
  teinte?: (p: V3, t: number, a: number) => RGB;
  peinture?: OptsPeau;
  /** Section : 2 ovale, 4 à 6 presque carrée. */
  n?: number;
  segments?: number;
  rangs?: number;
  /** Décalage du centre. */
  pos?: V3;
  /** Décalage d'avant en arrière selon la hauteur (corps cambré, penché). */
  cambre?: (y: number) => number;
  /** Arrondi des bouts en hauteur (0 = bout franc), quand le profil n'y vaut pas 0. */
  bout?: number;
  /** Bosses et creux : multiplie le rayon selon la hauteur et l'azimut (1 = lisse). */
  bosse?: (y: number, a: number) => number;
}

/**
 * Volume galbé d'un seul tenant entre les hauteurs y0 et y1, de demi-profondeur
 * `front(y)` et demi-largeur `half(y)`. Un `Body` (kit.ts) convient tel quel.
 */
export function galbe(s: Shape, f: { y0: number; y1: number; front: (y: number) => number; half: (y: number) => number }, o: OptsGalbe): void {
  const nu = seg(o.segments ?? 22, 5);
  const rows = seg(o.rangs ?? 14, 3);
  const { y0, y1 } = f;
  const h = y1 - y0 || 1;
  const n = o.n ?? 2;
  const bout = Math.min(o.bout ?? h * 0.06, h * 0.45);
  const [px, py, pz] = o.pos ?? [0, 0, 0];
  const teinte = o.teinte ?? peau(o.color, o.top ?? o.color, o.peinture);
  const ys: [number, number][] = [];
  // Bas fermé, flanc arrondi, sommet fermé.
  for (let j = 0; j <= rows; j++) {
    const y = y0 + h * (0.35 * (j / rows) + 0.65 * (0.5 - 0.5 * Math.cos((Math.PI * j) / rows)));
    const e = Math.min(y - y0, y1 - y);
    const k = bout > 0 && e < bout ? 0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - (1 - e / bout) ** 2)) : 1;
    ys.push([y, k]);
  }
  ys.unshift([y0, 0]);
  ys.push([y1, 0]);
  nappe(
    s, nu, ys.length,
    (i, j) => {
      const a = (i / nu) * Math.PI * 2;
      const [y, b0] = ys[j];
      const k = b0 * (o.bosse?.(y, a) ?? 1);
      return [px + (o.cambre?.(y) ?? 0) + puissance(Math.cos(a), n) * f.front(y) * k, py + y, pz + puissance(Math.sin(a), n) * f.half(y) * k];
    },
    (p, i, j) => teinte(p, (ys[j][0] - y0) / h, (i / nu) * Math.PI * 2),
    { boucle: true, lustre: o.lustre ?? 0.35, dedans: (p) => [px + (o.cambre?.(p[1] - py) ?? 0), py + y0 + h * 0.5 + (p[1] - py - y0 - h * 0.5) * 0.7, pz] },
  );
}

/** Boule ou ellipsoïde peint (nœuds, nez, grains, bosses). `d` = [x, y, z]. */
export function globe(s: Shape, centre: V3, d: V3, o: Omit<OptsGalbe, 'pos'>): void {
  const [rx, ry, rz] = d.map((v) => v / 2);
  const r = (k: number) => (y: number) => k * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
  const petit = Math.max(...d) < 0.3;
  galbe(s, { y0: -ry, y1: ry, front: r(rx), half: r(rz) }, { segments: petit ? 8 : 14, rangs: petit ? 5 : 8, bout: 0, ...o, pos: centre });
}

/** Tube effilé le long d'une courbe : tiges, radicelles, queues, liens, doigts. */
export function tige(s: Shape, pts: V3[], r0: number, r1: number, color: string, top = color, o: { lustre?: number; tour?: number; long?: number } = {}): void {
  const a = rgb(color);
  const b = rgb(top);
  const y0 = pts[0];
  const y1 = pts[pts.length - 1];
  const d: V3 = [y1[0] - y0[0], y1[1] - y0[1], y1[2] - y0[2]];
  const l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
  tube(
    s, pts, (t) => {
      const r = r0 + (r1 - r0) * t;
      return [r, r];
    },
    seg(o.long ?? Math.max(3, pts.length * 2 - 2), 2), seg(o.tour ?? (Math.max(r0, r1) < 0.035 ? 5 : 7), 3),
    (p) => melange(a, b, ((p[0] - y0[0]) * d[0] + (p[1] - y0[1]) * d[1] + (p[2] - y0[2]) * d[2]) / l2),
    { lustre: o.lustre ?? 0.25 },
  );
}

/**
 * Feuille courbe (fane, nageoire souple, pétale) le long de `pts`, large de
 * `large`, avec nervure centrale claire et bords sombres. `plat` = sens de la largeur.
 */
export function feuille(s: Shape, pts: V3[], large: number, color: string, top = color, o: { plat?: V3; frise?: number; lustre?: number } = {}): void {
  const nv = seg(large < 0.2 ? 6 : 7, 5);
  // Petites feuilles : un seul pli, bien moins de triangles.
  const nu = large < 0.22 ? 3 : 5;
  const a = rgb(color);
  const b = rgb(top);
  const plat = o.plat ?? [0, 0, 1];
  const pt = (t: number): V3 => {
    const x = t * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(x));
    const u = x - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    return [0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u)) as V3;
  };
  nappe(
    s, nu, nv,
    (i, j) => {
      const t = j / (nv - 1);
      const u = (i / (nu - 1)) * 2 - 1;
      const c = pt(t);
      const d = pt(Math.min(1, t + 0.05));
      const e = pt(Math.max(0, t - 0.05));
      const v: V3 = [d[0] - e[0], d[1] - e[1], d[2] - e[2]];
      // Normale de la feuille, pour le pli en V.
      const nx = v[1] * plat[2] - v[2] * plat[1], ny = v[2] * plat[0] - v[0] * plat[2], nz = v[0] * plat[1] - v[1] * plat[0];
      const nl = Math.hypot(nx, ny, nz) || 1;
      const w = (large / 2) * Math.sin(Math.PI * (0.12 + 0.88 * t)) ** 0.8 * (1 + (o.frise ?? 0.18) * (j % 2 ? 1 : -1) * Math.abs(u));
      const pli = Math.abs(u) * w * 0.45;
      return [c[0] + plat[0] * u * w + (nx / nl) * pli, c[1] + plat[1] * u * w + (ny / nl) * pli, c[2] + plat[2] * u * w + (nz / nl) * pli];
    },
    (_p, i, j) => {
      const u = Math.abs((i / (nu - 1)) * 2 - 1);
      return fois(melange(a, b, j / (nv - 1)), u < 0.1 ? 1.28 : 1 - 0.18 * u);
    },
    { double: true, lustre: o.lustre ?? 0.25, dedans: (p) => [p[0] - 1, p[1] - 0.4, p[2]] },
  );
}

/** Bande d'étoffe ou de cuir qui fait le tour d'un corps à la hauteur `y`. */
export function ceinture(s: Shape, f: { front: (y: number) => number; half: (y: number) => number }, y: number, haut: number, color: string, o: { ecart?: number; lustre?: number; penche?: number } = {}): void {
  const nu = seg(Math.max(f.front(y), f.half(y)) < 0.35 ? 16 : 24, 10);
  const e = o.ecart ?? 0.012;
  const c = rgb(color);
  const rang: [number, number][] = [[-0.5, -0.01], [-0.3, 1], [0.3, 1], [0.5, -0.01]];
  nappe(
    s, nu, 4,
    (i, j) => {
      const a = (i / nu) * Math.PI * 2;
      const [v, k] = rang[j];
      const yy = y + v * haut + (o.penche ?? 0) * Math.cos(a);
      return [Math.cos(a) * (f.front(yy) + e * k), yy, Math.sin(a) * (f.half(yy) + e * k)];
    },
    (p, _i, j) => fois(c, (j < 2 ? 0.82 : 1.05) * (1 + bruit(p, 14) * 0.07)),
    { boucle: true, lustre: o.lustre ?? 0.12, dedans: (p) => [0, p[1], 0] },
  );
}
