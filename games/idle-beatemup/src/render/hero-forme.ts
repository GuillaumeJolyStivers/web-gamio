// Outils de sculpture du héros : nappes de sommets (grilles), anneaux empilés,
// tubes effilés et motifs posés sur une surface. Tout produit des normales lisses,
// des couleurs par sommet et un lustre (voir hero-matiere.ts).

import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Shape, V3 } from './lowpoly';

export type RGB = [number, number, number];
export type Teinte = RGB | ((p: V3, i: number, j: number) => RGB);

export function rgb(hex: string): RGB {
  const c = Color3.FromHexString(hex);
  return [c.r, c.g, c.b];
}

export const fois = (c: RGB, k: number): RGB => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];

export const melange = (a: RGB, b: RGB, t: number): RGB => {
  const k = Math.min(1, Math.max(0, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

export const lisse = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Cloche : 1 en x = 0, presque 0 au-delà de 1,6 × `l`. */
export const cloche = (x: number, l: number): number => Math.exp(-((x / l) ** 2));

/** Valeur interpolée (courbe douce) dans une table [abscisse, v1, v2…] triée. */
export function table(t: number[][], x: number): number[] {
  const n = t.length;
  let i = 0;
  while (i < n - 2 && x > t[i + 1][0]) i++;
  const a = t[i];
  const b = t[i + 1];
  const u = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  const p = t[Math.max(0, i - 1)];
  const q = t[Math.min(n - 1, i + 2)];
  return a.slice(1).map((va, k) => {
    const vb = b[k + 1];
    const ma = ((vb - p[k + 1]) / (b[0] - p[0] || 1)) * (b[0] - a[0]);
    const mb = ((q[k + 1] - va) / (q[0] - a[0] || 1)) * (b[0] - a[0]);
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * ma + (-2 * u3 + 3 * u2) * vb + (u3 - u2) * mb;
  });
}

/** Point d'une superellipse : exposant 2 = ellipse, plus grand = plus carré. */
export const puissance = (c: number, n: number): number => Math.sign(c) * Math.abs(c) ** (2 / n);

export interface OptsNappe {
  /** La dernière colonne rejoint la première. */
  boucle?: boolean;
  lustre?: number;
  /** Visible des deux côtés (étoffes fines). */
  double?: boolean;
  /** Point situé DERRIÈRE la face, pour l'orienter (sinon le centre de la nappe). */
  dedans?: (p: V3) => V3;
}

/** Grille de `nu` × `nv` sommets ; `pt(i, j)` les place, l'orientation est déduite. */
export function nappe(s: Shape, nu: number, nv: number, pt: (i: number, j: number) => V3, teinte: Teinte, o: OptsNappe = {}): void {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const centre: V3 = [0, 0, 0];
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const p = pt(i, j);
      pos.push(p[0], p[1], p[2]);
      for (let k = 0; k < 3; k++) centre[k] += p[k] / (nu * nv);
      const c = typeof teinte === 'function' ? teinte(p, i, j) : teinte;
      col.push(c[0], c[1], c[2], 1 - (o.lustre ?? 0));
    }
  }
  const dedans = o.dedans ?? (() => centre);
  const cols = o.boucle ? nu : nu - 1;
  let sens = 0;
  const tri = (a: number, b: number, c: number) => {
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const vx = pos[c * 3] - pos[a * 3], vy = pos[c * 3 + 1] - pos[a * 3 + 1], vz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    // Triangle aplati (pôle) : inutile.
    if (nx * nx + ny * ny + nz * nz < 1e-14) return;
    const m: V3 = [0, 1, 2].map((k) => (pos[a * 3 + k] + pos[b * 3 + k] + pos[c * 3 + k]) / 3) as V3;
    const d = dedans(m);
    sens += nx * (m[0] - d[0]) + ny * (m[1] - d[1]) + nz * (m[2] - d[2]);
    idx.push(a, b, c);
  };
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * nu + i;
      const b = j * nu + ((i + 1) % nu);
      tri(a, b, b + nu);
      tri(a, b + nu, a + nu);
    }
  }
  // Babylon : le produit des arêtes d'une face visible pointe vers l'intérieur.
  if (sens > 0) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  const nor: number[] = [];
  VertexData.ComputeNormals(pos, idx, nor);
  s.brut(pos, idx, col, nor);
  if (o.double) {
    const inv: number[] = [];
    for (let i = 0; i < idx.length; i += 3) inv.push(idx[i], idx[i + 2], idx[i + 1]);
    s.brut(pos.slice(), inv, col.map((v, i) => (i % 4 === 3 ? v : v * 0.72)), nor.map((v) => -v));
  }
}

export interface Anneau {
  y: number;
  /** Demi-axe avant-arrière. */
  x: number;
  /** Demi-axe latéral. */
  z: number;
  cx?: number;
  cz?: number;
}

/** Volume fait d'anneaux horizontaux (membres, cou, chaussettes…), fermé aux bouts. */
export function colonne(s: Shape, anneaux: Anneau[], seg: number, teinte: Teinte, o: OptsNappe & { n?: number } = {}): void {
  const n = o.n ?? 2;
  const nv = anneaux.length + 2;
  nappe(
    s, seg, nv,
    (i, j) => {
      const r = anneaux[Math.min(anneaux.length - 1, Math.max(0, j - 1))];
      const k = j === 0 || j === nv - 1 ? 0 : 1;
      const a = (i / seg) * Math.PI * 2;
      return [(r.cx ?? 0) + puissance(Math.cos(a), n) * r.x * k, r.y, (r.cz ?? 0) + puissance(Math.sin(a), n) * r.z * k];
    },
    teinte,
    {
      ...o,
      boucle: true,
      dedans: o.dedans ?? ((p) => [anneaux[0].cx ?? 0, Math.min(anneaux[0].y, anneaux[anneaux.length - 1].y) * 0.5 + p[1] * 0.5, anneaux[0].cz ?? 0]),
    },
  );
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const croix = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unite = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Courbe douce passant par les points donnés. */
export function courbe(pts: V3[], t: number): V3 {
  const x = t * (pts.length - 1);
  const i = Math.min(pts.length - 2, Math.floor(x));
  const u = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
  return [0, 1, 2].map(
    (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u),
  ) as V3;
}

/**
 * Tube le long d'une courbe, de section elliptique `rayon(t)` = [large, épais].
 * Sert aux mèches, pans d'étoffe, liserés, doigts, montures. `plat` oriente le grand
 * axe de la section ; `ferme` boucle le tube sur lui-même.
 */
export function tube(
  s: Shape, pts: V3[], rayon: (t: number) => [number, number], segLong: number, segTour: number, teinte: Teinte,
  o: OptsNappe & { plat?: V3; ferme?: boolean } = {},
): void {
  const ferme = o.ferme ?? false;
  // Boucle : on répète les voisins pour que la courbe n'ait pas de cassure au raccord.
  const n = pts.length;
  const chemin = ferme ? [pts[n - 1], ...pts, pts[0], pts[1]] : pts;
  const centres: V3[] = [];
  for (let j = 0; j <= segLong; j++) centres.push(courbe(chemin, ferme ? (1 + (j / segLong) * n) / (n + 2) : j / segLong));
  const reperes: [V3, V3][] = [];
  let u: V3 = unite(o.plat ?? [0, 0, 1]);
  for (let j = 0; j <= segLong; j++) {
    const t = unite(sub(centres[Math.min(segLong, j + 1)], centres[Math.max(0, j - 1)]));
    const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2];
    let v: V3 = [u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d];
    if (Math.hypot(...v) < 1e-4) v = croix(t, [1, 0, 0]);
    u = unite(v);
    reperes.push([u, unite(croix(t, u))]);
  }
  // Bouts fermés : un anneau de rayon nul à chaque extrémité.
  const nv = ferme ? segLong + 1 : segLong + 3;
  const rang = (j: number) => (ferme ? j : Math.min(segLong, Math.max(0, j - 1)));
  nappe(
    s, segTour, nv,
    (i, j) => {
      const k = rang(j);
      const bout = !ferme && (j === 0 || j === nv - 1);
      const [ra, rb] = bout ? [0, 0] : rayon(k / segLong);
      const a = (i / segTour) * Math.PI * 2;
      const [e1, e2] = reperes[k];
      const c = centres[k];
      return [0, 1, 2].map((d) => c[d] + e1[d] * Math.cos(a) * ra + e2[d] * Math.sin(a) * rb) as V3;
    },
    teinte,
    {
      ...o,
      boucle: true,
      dedans: (p) => {
        let best = centres[0];
        let m = Infinity;
        for (const c of centres) {
          const d = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2;
          if (d < m) { m = d; best = c; }
        }
        return best;
      },
    },
  );
}

/** Surface paramétrée par deux coordonnées, avec un décalage le long de la normale. */
export type Surface = (z: number, y: number, ecart: number) => V3;

/** Bande posée sur une surface le long d'un chemin (z, y), de largeur variable. */
export function ruban(
  s: Shape, surf: Surface, chemin: [number, number][], largeur: (t: number) => number, ecart: number, teinte: Teinte,
  o: OptsNappe & { pas?: number; travers?: number } = {},
): void {
  const pas = o.pas ?? 8;
  const travers = o.travers ?? 2;
  const pts: V3[] = chemin.map(([z, y]) => [z, y, 0]);
  const ligne = Array.from({ length: pas + 1 }, (_, i) => courbe(pts, i / pas));
  nappe(
    s, travers, pas + 1,
    (i, j) => {
      const c = ligne[j];
      const a = ligne[Math.max(0, j - 1)];
      const b = ligne[Math.min(pas, j + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const w = largeur(j / pas) * (i / (travers - 1) - 0.5);
      return surf(c[0] - ((b[1] - a[1]) / l) * w, c[1] + ((b[0] - a[0]) / l) * w, ecart);
    },
    teinte,
    { dedans: (p) => [0, p[1], 0], ...o },
  );
}

/** Pastille (bouton, iris, pois) posée sur une surface, un peu bombée. */
export function pastille(
  s: Shape, surf: Surface, z: number, y: number, rz: number, ry: number, ecart: number, teinte: Teinte,
  o: OptsNappe & { seg?: number; bombe?: number; angle?: number } = {},
): void {
  const seg = o.seg ?? 8;
  const ca = Math.cos(o.angle ?? 0);
  const sa = Math.sin(o.angle ?? 0);
  nappe(
    s, seg, 2,
    (i, j) => {
      if (j === 1) return surf(z, y, ecart + (o.bombe ?? 0));
      const a = (i / seg) * Math.PI * 2;
      const u = Math.cos(a) * rz;
      const v = Math.sin(a) * ry;
      return surf(z + u * ca - v * sa, y + u * sa + v * ca, ecart);
    },
    teinte,
    { dedans: (p) => [0, p[1], 0], ...o, boucle: true },
  );
}
