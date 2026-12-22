// Outils de sculpture de la friture, des brochettes, du riz, des douceurs et du Bol :
// volumes peints (galets, profils), miettes de panure, vapeur, baguettes.

import { mk, type Body, type Spec } from './kit';
import type { Shape, V3 } from '../render/lowpoly';
import { fois, lisse, melange, nappe, rgb, tube, type RGB, type Teinte } from '../render/hero-forme';
import type { EnemyDef } from './types';

export { fois, lisse, melange, nappe, rgb, tube, type RGB, type Teinte, type V3 };

/** Couleur repère du volume de base posé par `mk`, retiré avant de sculpter. */
const REPERE = '#ff00ff';

type FicheSculptee = Omit<Spec, 'color' | 'top' | 'extra'> & {
  /** Peau à hauteur des yeux (paupières). */
  lid: string;
  sculpte: (s: Shape, b: Body) => void;
};

/**
 * Comme `mk` (mêmes gabarit, visage, accessoires et squelette), mais le volume de
 * base est remplacé par la sculpture de la fiche.
 */
export function sculpte({ lid, sculpte: forme, face, ...sp }: FicheSculptee): EnemyDef {
  return mk({
    ...sp,
    color: REPERE,
    top: REPERE,
    face: { lid, ...face },
    extra: (s, b) => {
      const pile = s as unknown as { parts: { colors: number[] }[] };
      pile.parts = pile.parts.filter(({ colors: c }) => !(c[1] === 0 && c[0] > 0 && c[2] > c[0] * 0.9));
      forme(s, b);
    },
  });
}

// --- Bruit et peinture ----------------------------------------------------------

const alea = (i: number, j: number, k: number): number => {
  const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Bruit doux et reproductible, de 0 à 1. */
export function bruit(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const u = lisse(0, 1, x - i), v = lisse(0, 1, y - j), w = lisse(0, 1, z - k);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const plan = (kk: number) =>
    l(l(alea(i, j, kk), alea(i + 1, j, kk), u), l(alea(i, j + 1, kk), alea(i + 1, j + 1, kk), u), v);
  return l(plan(k), plan(k + 1), w);
}

export const grain = (p: V3, f: number, graine = 0): number => bruit(p[0] * f + graine, p[1] * f, p[2] * f);

/** Teinte marbrée : ombre en bas, claire en haut, taches. */
export function marbre(bas: string, haut: string, y0: number, y1: number, taches = 0.18, f = 9): (p: V3) => RGB {
  const a = rgb(bas), b = rgb(haut);
  return (p) => fois(melange(a, b, lisse(y0, y1, p[1])), 1 + (grain(p, f) - 0.5) * taches * 2);
}

// --- Volumes ---------------------------------------------------------------------

export interface Rang {
  y: number;
  /** Demi-profondeur et demi-largeur. */
  x: number;
  z: number;
  cx?: number;
  cz?: number;
}

export interface OptsProfil {
  seg?: number;
  lustre?: number;
  /** Exposant de la section (2 = ovale). */
  n?: number;
  /** Relief : facteur appliqué au rayon (angle 0 = face avant). */
  relief?: (a: number, y: number) => number;
  /** Ferme le bas et le haut (défaut : les deux). */
  ouvertBas?: boolean;
  ouvertHaut?: boolean;
}

/** Volume tourné : rangs de bas en haut, fermés aux bouts. */
export function profil(s: Shape, rangs: Rang[], teinte: Teinte, o: OptsProfil = {}): void {
  const seg = o.seg ?? 18;
  const n = o.n ?? 2;
  const liste: (Rang & { k: number })[] = rangs.map((r) => ({ ...r, k: 1 }));
  if (!o.ouvertBas) liste.unshift({ ...rangs[0], k: 0 });
  if (!o.ouvertHaut) liste.push({ ...rangs[rangs.length - 1], k: 0 });
  const pui = (c: number) => Math.sign(c) * Math.abs(c) ** (2 / n);
  nappe(
    s, seg, liste.length,
    (i, j) => {
      const r = liste[j];
      const a = (i / seg) * Math.PI * 2;
      const k = r.k * (o.relief?.(a > Math.PI ? a - Math.PI * 2 : a, r.y) ?? 1);
      return [(r.cx ?? 0) + pui(Math.cos(a)) * r.x * k, r.y, (r.cz ?? 0) + pui(Math.sin(a)) * r.z * k];
    },
    teinte,
    {
      boucle: true,
      lustre: o.lustre,
      dedans: (p) => [rangs[0].cx ?? 0, Math.min(Math.max(p[1], rangs[0].y + 0.02), rangs[rangs.length - 1].y - 0.02), rangs[0].cz ?? 0],
    },
  );
}

/** Couches d'un galet : [échelle du contour, fraction de l'épaisseur]. */
const COUCHES: [number, number][] = [[0, -1], [0.62, -0.98], [0.9, -0.72], [1, -0.25], [1, 0.25], [0.93, 0.68], [0.78, 0.93], [0.45, 1], [0, 1]];

export interface OptsGalet {
  y: number;
  z?: number;
  x?: number;
  /** Point [z, y] du contour (relatif au centre) à l'angle a (0 = +z, π/2 = haut). */
  contour: (a: number) => [number, number];
  avant: number;
  arriere?: number;
  seg?: number;
  couches?: [number, number][];
  lustre?: number;
  /** Décalage en x ajouté à chaque point (relief de la face). */
  bosse?: (p: V3, f: number) => number;
}

/** Forme plate et bombée face à +X (tranche, galette, triangle). */
export function galet(s: Shape, o: OptsGalet, teinte: (p: V3, sc: number, f: number, a: number) => RGB): void {
  const seg = o.seg ?? 24;
  const couches = o.couches ?? COUCHES;
  const x = o.x ?? 0, z = o.z ?? 0;
  nappe(
    s, seg, couches.length,
    (i, j) => {
      const [sc, f] = couches[j];
      const [cz, cy] = o.contour((i / seg) * Math.PI * 2);
      const p: V3 = [x + f * (f < 0 ? (o.arriere ?? o.avant) : o.avant), o.y + cy * sc, z + cz * sc];
      if (o.bosse && sc > 0) p[0] += o.bosse(p, f);
      return p;
    },
    (p, i, j) => teinte(p, couches[j][0], couches[j][1], (i / seg) * Math.PI * 2),
    { boucle: true, lustre: o.lustre, dedans: (p) => [x, o.y + (p[1] - o.y) * 0.5, z + (p[2] - z) * 0.5] },
  );
}

/** Contour ovale, éventuellement festonné. */
export const ovale = (rz: number, ry: number, feston = 0, n = 0) => (a: number): [number, number] => {
  const k = 1 + feston * Math.cos(a * n);
  return [Math.cos(a) * rz * k, Math.sin(a) * ry * k];
};

/** Contour en triangle aux coins très arrondis (w large, h haut), centré au tiers bas. */
export function triangle(w: number, h: number): (a: number) => [number, number] {
  const pts: [number, number][] = [[0, h * 0.68], [w * 0.17, h * 0.53], [w * 0.45, -h * 0.1], [w * 0.5, -h * 0.25], [w * 0.4, -h * 0.34], [0, -h * 0.36]];
  const tour: [number, number][] = [...pts, ...pts.slice(1, -1).reverse().map(([z, y]): [number, number] => [-z, y])];
  return (a) => {
    // Rayon du polygone dans la direction a.
    const dz = Math.cos(a), dy = Math.sin(a);
    for (let i = 0; i < tour.length; i++) {
      const [z0, y0] = tour[i];
      const [z1, y1] = tour[(i + 1) % tour.length];
      const det = dz * (y0 - y1) - dy * (z0 - z1);
      if (Math.abs(det) < 1e-9) continue;
      const t = (z0 * (y0 - y1) - y0 * (z0 - z1)) / det;
      const u = (dz * y0 - dy * z0) / det;
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) return [dz * t, dy * t];
    }
    return [0, 0];
  };
}

/** Miette de panure ou grain : petit solide à 8 facettes, irrégulier. */
export function miette(s: Shape, c: V3, r: number, couleur: string, lustre = 0.15, allonge: V3 = [1, 1, 1]): void {
  const g = c[0] * 13 + c[1] * 7 + c[2] * 17;
  const pts: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((v, i) => {
    const k = r * (0.65 + 0.7 * alea(g, i, 1));
    return [c[0] + v[0] * k * allonge[0], c[1] + v[1] * k * allonge[1], c[2] + v[2] * k * allonge[2]] as V3;
  });
  const faces = [[0, 2, 4], [4, 2, 1], [1, 2, 5], [5, 2, 0], [4, 3, 0], [1, 3, 4], [5, 3, 1], [0, 3, 5]];
  const pos: number[] = [], col: number[] = [], nor: number[] = [], idx: number[] = [];
  const base = rgb(couleur);
  for (const f of faces) {
    const [a, b, d] = f.map((i) => pts[i]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = [0, 1, 2].map((k) => (a[k] + b[k] + d[k]) / 3 - c[k]);
    const dehors = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] > 0;
    if (!dehors) n = [-n[0], -n[1], -n[2]];
    const l = Math.hypot(...n) || 1;
    // Babylon : face visible quand le produit des arêtes pointe vers l'intérieur.
    const ordre = dehors ? [a, d, b] : [a, b, d];
    for (const p of ordre) {
      idx.push(idx.length);
      pos.push(...p);
      nor.push(n[0] / l, n[1] / l, n[2] / l);
      const t = fois(base, 0.86 + 0.3 * Math.max(0, m[1] / r));
      col.push(t[0], t[1], t[2], 1 - lustre);
    }
  }
  s.brut(pos, idx, col, nor);
}

/** Ruban de vapeur : un filet pâle qui ondule en s'effilant. */
export function vapeur(s: Shape, [x, y, z]: V3, h: number, sens: number, gros = 0.05): void {
  tube(
    s,
    [[x, y, z], [x, y + h * 0.3, z + sens * h * 0.14], [x, y + h * 0.65, z - sens * h * 0.07], [x, y + h, z + sens * h * 0.12]],
    (t) => {
      const r = gros * Math.sin(Math.PI * (0.08 + t * 0.9));
      return [r, r * 0.6];
    },
    8, 4, rgb('#e8edf0'),
  );
}

/** Tige droite effilée (baguette, pique). */
export function tige(s: Shape, a: V3, b: V3, r0: number, r1: number, teinte: Teinte, lustre = 0.2, tour = 6): void {
  const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  tube(s, [a, m, b], (t) => { const r = r0 + (r1 - r0) * t; return [r, r]; }, 2, tour, teinte, { lustre });
}

/** Cordon régulier passant par les points (nouille, sauce, col). */
export function cordon(s: Shape, pts: V3[], r: number, teinte: Teinte, lustre = 0.3, long = 12, tour = 5, ferme = false): void {
  tube(s, pts, () => [r, r], long, tour, teinte, { lustre, ferme, plat: [0.3, 0.1, 1] });
}

/** Pique de bambou qui traverse de bas en haut, pointe en haut. */
export function pique(s: Shape, y0: number, y1: number, x = -0.02): void {
  const c = marbre('#a87838', '#ecd090', y0, y1, 0.08, 14);
  tube(s, [[x, y0, 0], [x, (y0 + y1) / 2, 0], [x, y1, 0], [x, y1 + 0.16, 0]], (t) => { const r = 0.034 * (t > 0.8 ? (1 - t) * 5 : 1); return [r, r]; }, 10, 6, c, { lustre: 0.3 });
}
