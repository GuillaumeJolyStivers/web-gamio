// Outils du poste grill : volumes de viande sculptés (hero-forme.ts), grillé, gras,
// os, ficelle et papillotes. Repère du corps : avant = +X, côté caméra = -Z.
// Lustre : mat (farine), satiné (croûte, os), brillant (jus, graisse, peau laquée).

import {
  colonne, fois, melange, nappe, puissance, rgb, ruban, table, tube as tubeBrut, lisse, pastille,
  type Anneau, type RGB, type Surface,
} from '../render/hero-forme';
import type { Shape, V3 } from '../render/lowpoly';
import { mk, type Body, type Spec } from './kit';
import { profilTable } from './forme-corps';
import { seg as fin } from '../render/matiere';
import type { EnemyDef } from './types';

export { fois, melange, rgb, nappe, ruban, pastille, lisse, type RGB, type V3, type Surface };

/** Tube allégé (budget de triangles, mode bas compris). */
export const tube: typeof tubeBrut = (s, pts, rayon, segLong, segTour, teinte, o) =>
  tubeBrut(s, pts, rayon, fin(Math.ceil(segLong * 0.7), 3), fin(Math.ceil(segTour * 0.7), 4), teinte, o);

/** Petite boule ou ellipsoïde très économe (grains, maillons, têtes d'os). `d` = diamètres. */
export function bille(s: Shape, c: V3, d: V3, color: string, lustre = 0.4, n = 7, lats = [-1, -0.62, 0.05, 0.68, 1]): void {
  const k = rgb(color);
  nappe(
    s, fin(n, 5), lats.length,
    (i, j) => {
      const a = (i / fin(n, 5)) * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - lats[j] ** 2));
      return [c[0] + (Math.cos(a) * r * d[0]) / 2, c[1] + (lats[j] * d[1]) / 2, c[2] + (Math.sin(a) * r * d[2]) / 2];
    },
    (_p, _i, j) => fois(k, 0.72 + 0.11 * j),
    { boucle: true, lustre, dedans: () => c },
  );
}

/** Chaîne en or légère, au même endroit que celle de l'atelier. */
export function chaine(s: Shape, b: Body, plat: boolean): void {
  const cy = b.y0 + b.h * 0.42;
  const size = 0.042 * (b.w + 0.4);
  const at = (u: number): V3 => {
    const y = cy - (1 - u * u) * b.h * 0.12;
    const out = 0.02 + size * 0.2;
    if (plat) return [b.front(y) + out, y, u * b.half(y) * 0.86];
    const a = u * 1.75;
    return [(b.front(y) + out) * Math.cos(a), y, (b.half(y) + out) * Math.sin(a)];
  };
  let prev = at(-1);
  let run = 0;
  let i = 0;
  for (let k = 0; k <= 160; k++) {
    const p = at(-1 + k / 80);
    run += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]);
    prev = p;
    if (k && run < size * 1.16) continue;
    run = 0;
    const g = i++ % 2 === 0 ? 1.42 : 1.02;
    bille(s, p, [size * g, size * g, size * g], '#e8b840', 0.85, 5, [-1, -0.45, 0.45, 1]);
  }
}

export const IVOIRE = '#efe4c8';
export const GRAS = '#f2dcae';
export const GRIL = '#2e1208';

/** Bruit fixe, doux, entre -1 et 1 (fréquences basses : pas de rayures entre sommets). */
export const bruit = (a: number, b: number, c = 0): number =>
  Math.sin(a * 3.1 + b * 1.7 + c * 2.3) * 0.45 + Math.sin(a * 1.9 - b * 4.3 + c * 3.7) * 0.35 + Math.sin(a * 5.3 + b * 2.9 - c * 4.1) * 0.2;

export interface Teint {
  /** Couleur du bas et du haut. */
  bas: string;
  haut: string;
  /** Croûte des flancs (là où le morceau a saisi). */
  croute?: string;
  /** Moucheture (0 = uni). */
  grain?: number;
}

export interface OptsBloc {
  /** [y, demi-profondeur, demi-largeur, centre x, centre z] du bas vers le haut. */
  profil: number[][];
  /** Exposant de la section : 2 = ovale, 3,5 = pavé arrondi. */
  n?: number;
  seg?: number;
  rangs?: number;
  /** Relief : multiplie le rayon selon l'angle et la hauteur. */
  bosse?: (a: number, y: number) => number;
  teint: Teint | ((p: V3, a: number, v: number) => RGB);
  lustre?: number;
}

export interface Bloc {
  /** Face avant : point à (z, y), décollé de `e`. */
  surf: Surface;
  /** Point du pourtour à l'angle `a` (0 = avant) et à la hauteur y. */
  autour: (a: number, y: number, e: number) => V3;
  rz: (y: number) => number;
  rx: (y: number) => number;
  y0: number;
  y1: number;
}

export function bloc(s: Shape, o: OptsBloc): Bloc {
  const t = o.profil.map((r) => [r[0], r[1], r[2], r[3] ?? 0, r[4] ?? 0]);
  const y0 = t[0][0];
  const y1 = t[t.length - 1][0];
  const n = o.n ?? 2.6;
  const seg = fin((o.seg ?? 26) * 0.7, 10);
  const rangs = fin((o.rangs ?? 14) * 0.66, 6);
  const bosse = o.bosse ?? (() => 1);
  const at = (y: number) => {
    const [rx, rz, cx, cz] = table(t, Math.min(y1, Math.max(y0, y)));
    return { rx: Math.max(0, rx), rz: Math.max(0, rz), cx, cz };
  };
  const autour = (a: number, y: number, e: number): V3 => {
    const r = at(y);
    const k = bosse(a, y);
    const c = puissance(Math.cos(a), n);
    const sn = puissance(Math.sin(a), n);
    return [r.cx + c * (r.rx * k + e), y, r.cz + sn * (r.rz * k + e)];
  };
  const surf: Surface = (z, y, e) => {
    const r = at(y);
    const u = Math.max(-0.97, Math.min(0.97, (z - r.cz) / (r.rz || 1)));
    const a = Math.asin(Math.sign(u) * Math.abs(u) ** (n / 2));
    const k = bosse(a, y);
    return [r.cx + r.rx * k * Math.max(0, 1 - Math.abs(u) ** n) ** (1 / n) + e, y, z];
  };

  // Anneaux resserrés aux deux bouts, pour un arrondi net.
  const anneaux: Anneau[] = [];
  for (let j = 0; j < rangs; j++) {
    const u = j / (rangs - 1);
    const v = u * 0.45 + 0.55 * (0.5 - 0.5 * Math.cos(u * Math.PI));
    const y = y0 + (y1 - y0) * v;
    const r = at(y);
    anneaux.push({ y, x: r.rx, z: r.rz, cx: r.cx, cz: r.cz });
  }
  const nv = rangs + 2;
  const teinte = o.teint;
  nappe(
    s, seg, nv,
    (i, j) => {
      const k = Math.min(rangs - 1, Math.max(0, j - 1));
      const r = anneaux[k];
      const bout = j === 0 || j === nv - 1 ? 0 : 1;
      const a = (i / seg) * Math.PI * 2;
      const b = bosse(a, r.y) * bout;
      return [(r.cx ?? 0) + puissance(Math.cos(a), n) * r.x * b, r.y, (r.cz ?? 0) + puissance(Math.sin(a), n) * r.z * b];
    },
    (p, i, j) => {
      const a = (i / seg) * Math.PI * 2;
      const v = (p[1] - y0) / (y1 - y0 || 1);
      if (typeof teinte === 'function') return teinte(p, a, v);
      let c = melange(rgb(teinte.bas), rgb(teinte.haut), v);
      if (teinte.croute) c = melange(c, rgb(teinte.croute), lisse(0.62, 0.97, Math.abs(Math.sin(a))) + lisse(0.1, -0.5, Math.cos(a)) * 0.7);
      // Ombre au pied, moucheture de cuisson.
      return fois(c, (0.74 + 0.26 * lisse(0, 0.3, v)) * (1 + bruit(a, p[1] * 3, j * 0.1) * (teinte.grain ?? 0.08)));
    },
    {
      boucle: true,
      lustre: o.lustre ?? 0.4,
      dedans: (p) => {
        const r = at(p[1]);
        return [r.cx, y0 + (y1 - y0) * 0.5 + (p[1] - y0 - (y1 - y0) * 0.5) * 0.6, r.cz];
      },
    },
  );
  return { surf, autour, rz: (y) => at(y).rz, rx: (y) => at(y).rx, y0, y1 };
}

/** Trait posé sur la face avant, effilé aux deux bouts : marque de gril, veine, incision. */
export function trait(s: Shape, surf: Surface, pts: [number, number][], large: number, color: string, lustre = 0.3, ecart = 0.006): void {
  const c = rgb(color);
  ruban(s, surf, pts, (t) => large * (0.15 + 0.85 * Math.sin(Math.PI * Math.min(0.94, Math.max(0.06, t)))), ecart, c, { lustre, pas: fin(4, 3) });
}

/** Marque de gril : barre carbonisée aux bords roussis, au centre (z, y). */
export function gril(s: Shape, surf: Surface, z: number, y: number, long: number, angle = 0.5, large = 0.05): void {
  const dz = (Math.cos(angle) * long) / 2;
  const dy = (Math.sin(angle) * long) / 2;
  const pts: [number, number][] = [[z - dz, y - dy], [z, y], [z + dz, y + dy]];
  trait(s, surf, pts, large * 1.7, '#6b2c12', 0.3, 0.004);
  trait(s, surf, pts, large * 0.85, GRIL, 0.45, 0.008);
}

/** Persillé : veine de gras sinueuse de (z0, y0) à (z1, y1). */
export function persille(s: Shape, surf: Surface, z0: number, y0: number, z1: number, y1: number, large: number, onde = 0.04, color = '#f0cfb4'): void {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 4; i++) {
    const u = i / 4;
    const w = i % 2 ? onde : -onde * 0.4;
    pts.push([z0 + (z1 - z0) * u - w * 0.4, y0 + (y1 - y0) * u + w]);
  }
  trait(s, surf, pts, large, color, 0.35, 0.005);
}

/** Cordon de gras (ou de peau) qui longe des points : ivoire, doré là où il a grillé. */
export function cordon(s: Shape, pts: V3[], rayon: (t: number) => number, color = GRAS, roussi = '#c8843a', seg = 18, ferme = false): void {
  const a = rgb(color);
  const b = rgb(roussi);
  tube(s, pts, (t) => [rayon(t), rayon(t) * 0.8], seg, 7, (p) => melange(a, b, lisse(0.2, 0.9, bruit(p[1] * 1.7, p[2] * 2.1, p[0]) + 0.15)), { lustre: 0.55, ferme, plat: [0, 0, 1] });
}

/** Os : fût galbé et tête à deux bosses au bout libre. */
export function os(s: Shape, pts: V3[], r: number, tete = true): void {
  const clair = rgb(IVOIRE);
  const creux = rgb('#c2a070');
  tube(s, pts, (t) => {
    const k = r * (0.82 + 0.45 * t ** 3 + 0.3 * (1 - t) ** 3);
    return [k, k * 0.85];
  }, 7, 8, (p, _i, j) => melange(creux, clair, lisse(0, 4, j) + bruit(p[1] * 2, p[2] * 3) * 0.1), { lustre: 0.5 });
  if (!tete) return;
  const a = pts[pts.length - 2];
  const b = pts[pts.length - 1];
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]) || 1;
  // Perpendiculaire au fût, dans le plan vu de face.
  const p = [0, -d[2] / l, d[1] / l];
  for (const k of [-1, 1]) {
    bille(s, [b[0] + (d[0] / l) * r * 0.3, b[1] + (d[1] / l) * r * 0.3 + p[1] * k * r * 0.85, b[2] + (d[2] / l) * r * 0.3 + p[2] * k * r * 0.85], [r * 2.3, r * 2.3, r * 2.3], '#efe2c0', 0.5, 6);
  }
}

/** Papillote de papier blanc à franges au bout d'un os, axe `dir`. */
export function papillote(s: Shape, p: V3, dir: V3, r: number, h: number): void {
  const l = Math.hypot(...dir) || 1;
  const u: V3 = [dir[0] / l, dir[1] / l, dir[2] / l];
  const ref: V3 = Math.abs(u[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const e1: V3 = [u[1] * ref[2] - u[2] * ref[1], u[2] * ref[0] - u[0] * ref[2], u[0] * ref[1] - u[1] * ref[0]];
  const m = Math.hypot(...e1) || 1;
  const a1: V3 = [e1[0] / m, e1[1] / m, e1[2] / m];
  const a2: V3 = [u[1] * a1[2] - u[2] * a1[1], u[2] * a1[0] - u[0] * a1[2], u[0] * a1[1] - u[1] * a1[0]];
  const blanc = rgb('#e9e2d0');
  const ombre = rgb('#b9ab92');
  const seg = fin(10, 8);
  nappe(
    s, seg, 4,
    (i, j) => {
      const t = [0, 0.4, 0.62, 1][j] * h;
      const k = j === 0 ? r * 0.72 : j === 1 ? r : j === 2 ? r * 0.85 : r * (i % 2 ? 1.65 : 1.05);
      const y = j === 3 && i % 2 === 0 ? t + h * 0.28 : t;
      const c = Math.cos((i / seg) * Math.PI * 2);
      const sn = Math.sin((i / seg) * Math.PI * 2);
      return [0, 1, 2].map((d) => p[d] + u[d] * y + (a1[d] * c + a2[d] * sn) * k) as V3;
    },
    (_p, i, j) => melange(ombre, blanc, (j / 3) * 0.8 + (i % 2 ? 0.35 : 0)),
    { boucle: true, lustre: 0.1, dedans: (q) => [p[0], q[1], p[2]] },
  );
}

/** Tour de ficelle autour d'un bloc, à la hauteur y (penché de `pente`). */
export function ficelle(s: Shape, b: Bloc, y: number, r: number, pente = 0, seg = 18): void {
  const pts: V3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pts.push(b.autour(a, y + Math.sin(a) * pente, r * 0.5));
  }
  tube(s, pts, () => [r, r], seg, 4, rgb('#e6d3a8'), { lustre: 0.15, ferme: true });
}

/** Gouttes de jus ou de graisse, brillantes, qui perlent sur la face avant. */
export function perles(s: Shape, surf: Surface, pts: [number, number, number][], color: string): void {
  const c = rgb(color);
  for (const [z, y, r] of pts) {
    pastille(s, surf, z, y, r * 0.75, r * 1.15, 0.003, c, { bombe: r * 0.8, lustre: 0.9, seg: 7 });
  }
}

/** Feuille en amande (herbe, plume, aiguille) d'un point à un autre. */
export function feuille(s: Shape, a: V3, b: V3, large: number, color: string, top = color, epais = 0.22, seg = 4): void {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const c0 = rgb(color);
  const c1 = rgb(top);
  tube(s, [a, m, b], (t) => {
    const k = Math.max(0.08, Math.sin(Math.PI * Math.min(0.96, t * 0.9 + 0.06))) * large;
    return [k, k * epais];
  }, seg, 5, (_p, _i, j) => melange(c0, c1, j / (seg + 1)), { lustre: 0.3 });
}

/** Colonne lisse [y, demi-x, demi-z, cx, cz], pour les pièces annexes. */
export function fut(s: Shape, rangs: number[][], color: string, top = color, lustre = 0.4, seg = 12, n = 2): void {
  const a = rgb(color);
  const b = rgb(top);
  const y0 = rangs[0][0];
  const y1 = rangs[rangs.length - 1][0];
  colonne(s, rangs.map(([y, x, z, cx, cz]) => ({ y, x, z, cx: cx ?? 0, cz: cz ?? 0 })), seg, (p) => melange(a, b, (p[1] - y0) / (y1 - y0 || 1)), { lustre, n });
}

// --- Fiche d'ennemi à corps sculpté ---------------------------------------------

/**
 * Fiche dont le volume est sculpté par `sculpte` (voir kit.ts) ; visage,
 * accessoires et membres restent ceux de l'atelier commun. `profil` (lignes de
 * `bloc`) donne la silhouette aux corps ronds, pour que les traits l'épousent.
 */
export function viande(sp: Omit<Spec, 'sculpt' | 'shape'> & { profil?: number[][] }, sculpte: (s: Shape, b: Body) => void): EnemyDef {
  const { profil, ...reste } = sp;
  const shape = profil && profilTable(profil.map((r) => [r[0], r[1], r[2]]));
  return mk({ ...reste, shape, sculpt: sculpte });
}
