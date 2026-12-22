// Outils de sculpture des familles Légumineuses, Légumes d'été et Bulbes : un volume
// galbé peint sommet par sommet (le « galbe »), les accessoires en tissu, cuir et or
// posés dessus, et `perso` qui remplace le corps à primitives de `mk`.
// Repère du galbe : azimut `a` (0 devant, +π/2 côté +Z), hauteur relative `t` (0 à 1).

import type { Shape, V3 } from '../render/lowpoly';
import { type RGB, type Surface, cloche, fois, lisse, melange, nappe, puissance, rgb, table, tube } from '../render/hero-forme';
import type { EnemyDef } from './types';
import { mk, type Spec } from './kit';
import { seg as fin } from '../render/matiere';
import type { FaceOpts } from './face';

export const TAU = Math.PI * 2;

/** Lustres : mat, satiné (gousses), humide (tomate), métal. */
export const MAT = 0.08;
export const SATIN = 0.42;
export const HUMIDE = 0.7;
export const OR = 0.83;

export interface Forme {
  y0: number;
  h: number;
  /** Demi-profondeur (avant-arrière) et demi-largeur à la hauteur t. */
  rx: (t: number) => number;
  rz?: (t: number) => number;
  /** Décalage de l'axe (formes courbes). */
  cx?: (t: number) => number;
  cz?: (t: number) => number;
  /** Modulation du rayon (côtes, lobes). */
  lobe?: (a: number, t: number) => number;
  /** Décalage vertical (creux du sommet, épaules). */
  dy?: (a: number, t: number) => number;
  /** Exposant de la section (2 = ellipse). */
  n?: number;
  seg?: number;
  rangs?: number;
  teinte: (a: number, t: number, p: V3) => RGB;
  lustre?: number;
}

export interface Galbe {
  f: Forme;
  point: (a: number, t: number, ecart?: number) => V3;
  /** Point de la face avant (ou arrière) à la hauteur y, décalé de z. */
  surf: Surface;
  front: (y: number) => number;
  t: (y: number) => number;
}

export function forme(f: Forme): Galbe {
  const t = (y: number) => Math.min(0.995, Math.max(0.005, (y - f.y0) / f.h));
  const point = (a: number, u: number, ecart = 0): V3 => {
    const c = Math.cos(a);
    const s = Math.sin(a);
    const l = f.lobe ? f.lobe(a, u) : 1;
    const n = f.n ?? 2;
    const x = (f.cx?.(u) ?? 0) + puissance(c, n) * (f.rx(u) * l + ecart);
    const z = (f.cz?.(u) ?? 0) + puissance(s, n) * ((f.rz ?? f.rx)(u) * l + ecart);
    return [x, f.y0 + f.h * u + (f.dy?.(a, u) ?? 0), z];
  };
  const surf: Surface = (z, y, ecart) => {
    const u = t(y);
    const w = Math.max(1e-4, (f.rz ?? f.rx)(u));
    const a = Math.asin(Math.min(0.98, Math.max(-0.98, (z - (f.cz?.(u) ?? 0)) / w)));
    return point(a, u, ecart);
  };
  return { f, point, surf, t, front: (y) => point(0, t(y))[0] };
}

/** Sculpte le volume ; les rangs se resserrent aux pôles. */
export function galbe(s: Shape, f: Forme): Galbe {
  const g = forme(f);
  const seg = fin(f.seg ?? 18, 9);
  const rangs = fin(f.rangs ?? 13, 7);
  const u = (j: number) => {
    const v = j / (rangs - 1);
    return 0.5 * v + 0.25 * (1 - Math.cos(Math.PI * v));
  };
  nappe(
    s, seg, rangs,
    (i, j) => g.point((i / seg) * TAU, u(j)),
    (p, i, j) => f.teinte((i / seg) * TAU, u(j), p),
    { boucle: true, lustre: f.lustre ?? SATIN, dedans: (p) => [f.cx?.(g.t(p[1])) ?? 0, f.y0 + f.h * (0.2 + 0.6 * g.t(p[1])), f.cz?.(g.t(p[1])) ?? 0] },
  );
  return g;
}

/** Profil en table [t, rayon] lissé. */
export const profil = (rows: number[][]) => (t: number) => Math.max(0, table(rows, t)[0]);

/** Rayon d'un ellipsoïde de demi-axe `r`. */
export const oeuf = (r: number, p = 0.5) => (t: number) => r * Math.max(0, 1 - (2 * t - 1) ** 2) ** p;

/** Grain de peau : -1 à 1, sans motif visible. */
export const grain = (a: number, t: number, k = 1): number =>
  0.5 * Math.sin(a * 5 * k + t * 23 * k) * Math.sin(a * 3 * k - t * 31 * k + 1.7) + 0.5 * Math.sin(a * 11 * k + t * 47 * k + 4) * Math.sin(a * 7 * k - t * 13 * k);

/** Peau peinte : dégradé bas → haut, ombre sous la forme, grain discret. */
export function peau(bas: string, haut: string, o: { ombre?: number; grain?: number; k?: number } = {}): (a: number, t: number) => RGB {
  const b = rgb(bas);
  const h = rgb(haut);
  return (a, t) => fois(melange(b, h, lisse(0.05, 0.95, t)), (1 - (o.ombre ?? 0.34) * (1 - lisse(0, 0.42, t))) * (1 + (o.grain ?? 0.06) * grain(a, t, o.k ?? 1)));
}

/** Écart angulaire replié dans [-π, π]. */
export const ecartA = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// --- Détails posés sur un galbe ---------------------------------------------------

/** Trait posé sur la surface : points (a, t), épaisseur en unités monde. */
export function trait(s: Shape, g: Galbe, pts: [number, number][], ep: number, teinte: RGB, o: { ecart?: number; pas?: number; lustre?: number; effile?: boolean } = {}): void {
  const pas = o.pas ?? 8;
  const at = (k: number): [number, number] => {
    const x = k * (pts.length - 1);
    const i = Math.min(pts.length - 2, Math.floor(x));
    return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * (x - i), pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (x - i)];
  };
  const ligne = Array.from({ length: pas + 1 }, (_, j) => at(j / pas));
  nappe(
    s, 3, pas + 1,
    (i, j) => {
      const [a, t] = ligne[j];
      const p = ligne[Math.max(0, j - 1)];
      const q = ligne[Math.min(pas, j + 1)];
      // Perpendiculaire au trait, mesurée sur la surface.
      const r = Math.max(0.05, g.f.rx(t));
      const da = (q[0] - p[0]) * r;
      const dt = (q[1] - p[1]) * g.f.h;
      const l = Math.hypot(da, dt) || 1;
      const w = ((i - 1) * ep * (o.effile === false ? 1 : 0.25 + 0.75 * Math.sin((j / pas) * Math.PI))) / 2;
      return g.point(a - ((dt / l) * w) / r, t + ((da / l) * w) / g.f.h, (o.ecart ?? 0.006) + (i === 1 ? ep * 0.15 : 0));
    },
    teinte,
    { lustre: o.lustre ?? SATIN, dedans: (p) => [0, p[1], 0] },
  );
}

/** Coque : la portion (a0..a1, t0..t1) du galbe, écartée de la surface (vêtement, pelure). */
export function coque(
  s: Shape, g: Galbe, a0: number, a1: number, t0: (a: number) => number, t1: (a: number) => number, ecart: (a: number, v: number) => number,
  teinte: (a: number, t: number, v: number) => RGB, o: { nu?: number; nv?: number; lustre?: number; double?: boolean } = {},
): void {
  const nu = o.nu ?? 16;
  const nv = o.nv ?? 7;
  const boucle = a1 - a0 >= TAU - 0.01;
  const a = (i: number) => a0 + ((a1 - a0) * i) / (boucle ? nu : nu - 1);
  const tv = (i: number, j: number) => t0(a(i)) + ((t1(a(i)) - t0(a(i))) * j) / (nv - 1);
  nappe(
    s, nu, nv,
    (i, j) => g.point(a(i), tv(i, j), ecart(a(i), j / (nv - 1))),
    (_p, i, j) => teinte(a(i), tv(i, j), j / (nv - 1)),
    { boucle, lustre: o.lustre ?? SATIN, double: o.double, dedans: (p) => [g.f.cx?.(g.t(p[1])) ?? 0, p[1], g.f.cz?.(g.t(p[1])) ?? 0] },
  );
}

/** Bandeau de tissu noué : bande autour du galbe, nœud et deux pans sur le côté caméra. */
export function bandeau(s: Shape, g: Galbe, y: number, haut: number, couleur: string, o: { noeud?: number; pans?: number } = {}): void {
  const c = rgb(couleur);
  const t = g.t(y);
  const dt = haut / g.f.h / 2;
  coque(s, g, 0, TAU, () => t - dt, () => t + dt, (a, v) => 0.008 + 0.014 * Math.sin(v * Math.PI) + 0.004 * Math.sin(a * 9 + v * 4),
    (a, _t, v) => fois(c, 0.72 + 0.34 * v + 0.08 * Math.sin(a * 11 + v * 5)), { nu: 16, nv: 3, lustre: MAT });
  const an = o.noeud ?? -2.2;
  const n = g.point(an, t, 0.03);
  const dir = [Math.cos(an), Math.sin(an)];
  const k = haut * 0.62;
  tube(s, [[n[0], n[1] + k, n[2]], [n[0] + dir[0] * k * 0.7, n[1], n[2] + dir[1] * k * 0.7], [n[0], n[1] - k, n[2]]], (u) => [k * 0.55 * Math.sin(u * Math.PI) + 0.008, k * 0.6 * Math.sin(u * Math.PI) + 0.008], 4, 6, fois(c, 0.85), { lustre: MAT });
  const L = o.pans ?? haut * 3;
  for (const [i, chute] of [[0, 0.25], [1, 0.8]]) {
    const fin: V3 = [n[0] + dir[0] * L * 0.75 - 0.03 * i, n[1] - L * chute, n[2] + dir[1] * L * 0.75 - 0.03];
    tube(s, [n, [(n[0] + fin[0]) / 2 + dir[0] * 0.04, (n[1] + fin[1]) / 2 + L * 0.14, (n[2] + fin[2]) / 2 + dir[1] * 0.04], fin],
      (u) => [haut * (0.22 + 0.3 * u), 0.012], 4, 4, (_p, _i, j) => fois(c, 0.78 + 0.08 * j), { plat: [0, 1, 0.2], lustre: MAT });
  }
}

/** Bord libre d'un chapeau ou d'une visière : anneau entre deux ellipses. */
function aile(s: Shape, pt: (a: number, v: number) => V3, a0: number, a1: number, nu: number, teinte: (a: number, v: number) => RGB, lustre = MAT): void {
  const boucle = a1 - a0 >= TAU - 0.01;
  const a = (i: number) => a0 + ((a1 - a0) * i) / (boucle ? nu : nu - 1);
  nappe(s, nu, 3, (i, j) => pt(a(i), j / 2), (_p, i, j) => teinte(a(i), j / 2), { boucle, lustre, double: true, dedans: (p) => [p[0], p[1] - 1, p[2]] });
}

/** Feutre mou : calotte pincée, ruban, bord relevé sur les côtés. */
export function feutre(s: Shape, y: number, r: number, couleur: string, ruban: string, o: { x?: number; z?: number; penche?: number } = {}): void {
  const c = rgb(couleur);
  const rb = rgb(ruban);
  const x0 = o.x ?? 0;
  const z0 = o.z ?? 0;
  const k = o.penche ?? 0.1;
  const m = (p: V3): V3 => [x0 + p[0], y + p[1] - p[0] * k, z0 + p[2]];
  const h = r * 1.05;
  const rangs = [[1.0, 0], [0.99, 0.28], [0.9, 0.34], [0.83, 0.84], [0.64, 1], [0, 0.83]];
  nappe(s, 16, rangs.length,
    (i, j) => {
      const a = (i / 16) * TAU;
      const [w, v] = rangs[j];
      const pince = 1 - 0.16 * cloche(Math.abs(ecartA(a, 0)) - 0.75, 0.35) * lisse(0.3, 1, v);
      return m([Math.cos(a) * r * w * pince, h * v, Math.sin(a) * r * w * pince * 0.95]);
    },
    (_p, i, j) => (j <= 1 ? fois(rb, 0.85 + 0.25 * j) : fois(c, 0.9 + 0.09 * j + 0.06 * Math.sin(i * 1.3))),
    { boucle: true, lustre: 0.18, dedans: () => [x0, y + h * 0.3, z0] });
  aile(s, (a, v) => {
    const R = r * (0.98 + 0.68 * v);
    const releve = r * (0.34 * Math.sin(a) ** 2 - 0.1 * Math.max(0, Math.cos(a))) * v * v;
    return m([Math.cos(a) * R * 1.02, releve + 0.01 * Math.sin(v * Math.PI), Math.sin(a) * R * 0.92]);
  }, 0, TAU, 16, (_a, v) => fois(c, 0.75 + 0.4 * v));
}

/** Béret affaissé sur le côté caméra, avec sa queue. */
export function beret(s: Shape, y: number, r: number, couleur: string, o: { x?: number; z?: number } = {}): void {
  const c = rgb(couleur);
  const x0 = o.x ?? 0;
  const z0 = o.z ?? 0;
  const rangs = [[0.82, 0], [0.88, 0.12], [1.18, 0.24], [1.12, 0.42], [0.72, 0.56], [0, 0.6]];
  nappe(s, 14, rangs.length,
    (i, j) => {
      const a = (i / 14) * TAU;
      const [w, v] = rangs[j];
      const bord = j >= 2 ? 1 : 0;
      return [x0 + Math.cos(a) * r * w - 0.04 * r, y + r * v + r * 0.22 * Math.sin(a) * bord * w - r * 0.08 * Math.cos(a), z0 + Math.sin(a) * r * w - 0.14 * r * bord];
    },
    (_p, i, j) => fois(c, 0.7 + 0.11 * j + 0.05 * Math.sin(i * 2.1)),
    { boucle: true, lustre: MAT, dedans: () => [x0, y + r * 0.2, z0] });
  tube(s, [[x0, y + r * 0.55, z0 - 0.1 * r], [x0 - 0.04 * r, y + r * 0.82, z0 - 0.14 * r]], () => [r * 0.07, r * 0.07], 2, 6, fois(c, 1.3), { lustre: MAT });
}

/** Casquette portée à l'envers : calotte à côtes, visière vers l'arrière, bouton. */
export function casquette(s: Shape, y: number, r: number, couleur: string, o: { x?: number; z?: number; visiere?: number } = {}): void {
  const c = rgb(couleur);
  const vis = o.visiere ?? Math.PI;
  const x0 = o.x ?? 0;
  const z0 = o.z ?? 0;
  const rangs = [[1, 0], [0.98, 0.3], [0.82, 0.58], [0.5, 0.76], [0, 0.82]];
  nappe(s, 15, rangs.length,
    (i, j) => {
      const a = (i / 15) * TAU;
      const [w, v] = rangs[j];
      return [x0 + Math.cos(a) * r * w, y + r * v + (j === 0 ? 0.08 * r * Math.cos(a) : 0), z0 + Math.sin(a) * r * w];
    },
    (_p, i, j) => fois(c, (i % 3 === 0 ? 0.82 : 1) * (0.78 + 0.08 * j)),
    { boucle: true, lustre: 0.16, dedans: () => [x0, y + r * 0.2, z0] });
  aile(s, (a, v) => [x0 + Math.cos(a) * r * (0.96 + 0.75 * v * cloche(ecartA(a, vis), 0.9)), y + 0.02 * r - 0.16 * r * v, z0 + Math.sin(a) * r * (0.96 + 0.12 * v)], vis - 1.15, vis + 1.15, 9, (_a, v) => fois(c, 0.9 - 0.25 * v));
  galbe(s, { y0: y + r * 0.79, h: r * 0.16, rx: oeuf(r * 0.12), cx: () => x0, cz: () => z0, seg: 8, rangs: 4, teinte: () => fois(c, 1.25), lustre: MAT });
}

/** Chaîne en or d'un seul tenant, à maillons renflés, en feston sur le galbe. */
export function chaine(s: Shape, g: Galbe, y: number, creux: number, ep: number, portee = 1.75): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const u = i / 4 - 1;
    pts.push(g.point(u * portee, g.t(y - (1 - u * u) * creux), ep * 0.9));
  }
  const maillons = Math.max(12, Math.min(26, Math.round((g.f.rx(g.t(y)) * portee * 2) / (ep * 2.1))));
  const or = rgb('#e2b33c');
  tube(s, pts, (u) => {
    const r = ep * (0.55 + 0.55 * Math.abs(Math.sin(u * maillons * Math.PI)));
    return [r, r];
  }, maillons * 2, 4, (_p, i, j) => (j % 2 === 1 ? fois(or, 1.25) : fois(or, i % 2 ? 0.86 : 1.04)), { lustre: OR, plat: [0, 1, 0] });
}

/** Goutte d'eau ou éclat posé sur la surface. */
export function goutte(s: Shape, g: Galbe, a: number, t: number, r: number, teinte: RGB): void {
  const n = 7;
  nappe(s, n, 2, (i, j) => {
    const k = (i / n) * TAU;
    return j === 1 ? g.point(a, t, r * 0.55) : g.point(a + (Math.cos(k) * r) / Math.max(0.05, g.f.rx(t)), t + (Math.sin(k) * r * 1.35) / g.f.h, 0.004);
  }, (_p, _i, j) => (j ? fois(teinte, 1.45) : teinte), { boucle: true, lustre: 0.95, dedans: (p) => [0, p[1], 0] });
}

/** Calice : sépales pointus qui retombent sur le sommet, puis la queue coudée. */
export function calice(s: Shape, x: number, y: number, z: number, o: { n?: number; long: number; large: number; chute: number; queue: number; couleur?: string; tour?: number }): void {
  const c = rgb(o.couleur ?? '#3f7a2b');
  const n = o.n ?? 6;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + (o.tour ?? 0.3);
    const L = o.long * (0.82 + 0.3 * ((i * 7) % 3) * 0.5);
    const d = [Math.cos(a), Math.sin(a)];
    tube(s, [[x, y + 0.01, z], [x + d[0] * L * 0.55, y + L * 0.06, z + d[1] * L * 0.55], [x + d[0] * L * 0.92, y - L * o.chute * 0.7, z + d[1] * L * 0.92], [x + d[0] * L * 1.08, y - L * o.chute, z + d[1] * L * 1.08]],
      (u) => [o.large * (1 - u) * (0.55 + 1.6 * u * (1 - u)) + 0.004, o.large * 0.22 * (1 - u) + 0.004], 4, 4, (_p, k, j) => fois(c, (k === 0 ? 1.3 : 0.9) + 0.06 * j), { plat: [-d[1], 0, d[0]], lustre: 0.3 });
  }
  if (o.queue > 0) {
    const q = o.queue;
    tube(s, [[x, y - 0.01, z], [x, y + q * 0.55, z], [x - q * 0.3, y + q * 0.95, z + q * 0.1], [x - q * 0.6, y + q, z + q * 0.15]],
      (u) => [o.large * (0.42 - 0.18 * u), o.large * (0.42 - 0.18 * u)], 5, 6, (_p, i, j) => fois(c, 0.75 + 0.05 * j + (i % 2) * 0.12), { lustre: MAT });
  }
}

/** Radicelles sous le corps. */
export function racinettes(s: Shape, y: number, r: number, long: number, couleur: string, n = 7): void {
  const c = rgb(couleur);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + 0.4;
    const d = [Math.cos(a), Math.sin(a)];
    const L = long * (0.7 + 0.5 * ((i * 5) % 3) * 0.5);
    tube(s, [[d[0] * r * 0.3, y + 0.02, d[1] * r * 0.3], [d[0] * r, y - L * 0.35, d[1] * r], [d[0] * r * 1.1 + 0.02, y - L, d[1] * r * 1.35]], (u) => [0.016 * (1 - u) + 0.003, 0.016 * (1 - u) + 0.003], 3, 4, fois(c, 0.85 + 0.1 * (i % 3)), { lustre: MAT });
  }
}

// --- Fiche ----------------------------------------------------------------------

export interface Visage extends Partial<FaceOpts> {
  /** Hauteur des yeux (repère du corps). */
  y: number;
}

/**
 * Fiche d'ennemi au corps sculpté : `mk` calcule gabarit, attaches et combat et pose
 * le visage commun ; le volume vient du galbe rendu par `sculpte`.
 */
export function perso(sp: Spec, visage: Visage, sculpte: (s: Shape) => Galbe): EnemyDef {
  let g: Galbe;
  const k = visage.size ?? Math.max(0.82, Math.min(2.4, Math.min(sp.w, sp.h) * 1.36));
  // Traits collés à la surface du galbe (lue après la sculpture, qui précède le visage).
  const opts: Partial<FaceOpts> = { ...visage, size: k, spread: visage.spread ?? 0.076 * k };
  opts.surf = (y, z) => g.surf(z, y, 0.004)[0];
  return mk({
    ...sp,
    face: opts,
    sculpt: (s) => {
      g = sculpte(s);
      const { y } = visage;
      opts.x = visage.x ?? Math.max(g.front(y + 0.09 * k), g.front(y), g.front(y - 0.17 * k)) + 0.004;
    },
  });
}
