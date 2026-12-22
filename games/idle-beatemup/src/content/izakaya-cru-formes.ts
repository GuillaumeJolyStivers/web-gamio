// Comptoir cru de l'izakaya : outils de sculpture propres à ces quatre familles.
// Tout s'appuie sur hero-forme.ts (normales lisses, couleurs et lustre par sommet) et
// suit le profil du kit (`b.front`, `b.half`) : visage, accessoires, bras et rayons de
// collision restent à leur place.

import type { Shape, V3 } from '../render/lowpoly';
import { colonne, courbe, fois, lisse, melange, nappe, pastille, puissance, rgb, ruban, tube, type RGB, type Surface, type Teinte } from '../render/hero-forme';
import type { Body } from './kit';
import { seg as detail } from '../render/matiere';

export { colonne, courbe, fois, lisse, melange, nappe, pastille, rgb, ruban, tube };
export type { RGB, Surface, Teinte, V3 };

// --- Couleurs ---------------------------------------------------------------------

/** Pseudo-hasard stable (grain, taches). */
export function grain(p: V3, k = 1): number {
  const n = Math.sin(p[0] * 127.1 * k + p[1] * 311.7 * k + p[2] * 74.7 * k) * 43758.5453;
  return n - Math.floor(n);
}

/** Dégradé à plusieurs arrêts. */
export function rampe(...arrets: [number, string][]): (t: number) => RGB {
  const c = arrets.map(([t, h]) => [t, rgb(h)] as [number, RGB]);
  return (t) => {
    let i = 0;
    while (i < c.length - 2 && t > c[i + 1][0]) i++;
    return melange(c[i][1], c[i + 1][1], (t - c[i][0]) / (c[i + 1][0] - c[i][0] || 1));
  };
}

/** Reflet irisé (nacre, peau de poisson) : la teinte tourne avec la position. */
export function irise(c: RGB, p: V3, force: number, freq = 5): RGB {
  const u = p[1] * freq + p[2] * freq * 0.8 + p[0] * freq * 0.5;
  const arc: RGB = [0.55 + 0.45 * Math.sin(u), 0.7 + 0.3 * Math.sin(u + 2.1), 0.75 + 0.25 * Math.sin(u + 4.2)];
  return melange(c, arc, force);
}

// --- Volumes ----------------------------------------------------------------------

export interface Forme {
  y0: number;
  y1: number;
  x: (y: number) => number;
  z: (y: number) => number;
  /** Exposant de la section : 2 = ovale, plus grand = plus carré. */
  n: number;
}

/** Arrondi des bouts : facteur de rayon à la hauteur relative t (0 en bas, 1 en haut). */
export function bords(t: number, bas: number, haut: number): number {
  const k = t < bas ? (bas - t) / bas : t > 1 - haut ? (t - 1 + haut) / haut : 0;
  return Math.sqrt(Math.max(0, 1 - k * k));
}

/** Forme qui suit le profil du kit, avec des bouts arrondis au besoin. */
export function forme(b: Body, n = 2, bas = 0, haut = 0, y0 = b.y0, y1 = b.y1): Forme {
  const k = (y: number) => (bas || haut ? bords(Math.min(1, Math.max(0, (y - y0) / (y1 - y0))), bas || 1e-6, haut || 1e-6) : 1);
  return { y0, y1, n, x: (y) => b.front(y) * k(y), z: (y) => b.half(y) * k(y) };
}

export interface OptsPeau {
  rangs?: number;
  seg?: number;
  lustre?: number;
  /** Bosses et sillons : facteur de rayon selon l'angle (0 = devant) et la hauteur relative. */
  relief?: (a: number, t: number) => number;
}

/** Peau fermée autour d'une forme ; `teinte(angle, t, point)` peint chaque sommet. */
export function peau(s: Shape, f: Forme, teinte: (a: number, t: number, p: V3) => RGB, o: OptsPeau = {}): void {
  const rangs = detail(o.rangs ?? 16, 8);
  const seg = detail(o.seg ?? 24, 12);
  const haut = (j: number) => {
    const u = j / rangs;
    // Rangs resserrés aux deux bouts, pour des arrondis nets.
    return u * 0.4 + 0.6 * (0.5 - Math.cos(Math.PI * u) / 2);
  };
  const angle = (i: number) => (i / seg) * Math.PI * 2;
  nappe(
    s, seg, rangs + 3,
    (i, j) => {
      const r = Math.min(rangs, Math.max(0, j - 1));
      const t = haut(r);
      const y = f.y0 + (f.y1 - f.y0) * t;
      const bout = j === 0 || j === rangs + 2;
      const a = angle(i);
      const k = bout ? 0 : (o.relief?.(a, t) ?? 1);
      return [puissance(Math.cos(a), f.n) * f.x(y) * k, y, puissance(Math.sin(a), f.n) * f.z(y) * k];
    },
    (p, i, j) => teinte(angle(i), haut(Math.min(rangs, Math.max(0, j - 1))), p),
    { boucle: true, lustre: o.lustre, dedans: (p) => [0, Math.min(f.y1 - (f.y1 - f.y0) * 0.1, Math.max(f.y0 + (f.y1 - f.y0) * 0.1, p[1])), 0] },
  );
}

/** Surface avant (sens = 1) ou arrière (-1) d'une forme, pour y poser des motifs. */
export function face_(f: Forme, sens: 1 | -1 = 1): Surface {
  return (z, y, ec) => {
    const w = Math.max(1e-3, f.z(y));
    const q = Math.max(-0.97, Math.min(0.97, z / w));
    return [sens * (f.x(y) * Math.max(0, 1 - Math.abs(q) ** f.n) ** (1 / f.n) + ec), y, q * w];
  };
}

/** Surface d'un flanc (side = ±1), paramétrée par (x, y). */
export function flanc(f: Forme, side: 1 | -1): Surface {
  return (x, y, ec) => {
    const w = Math.max(1e-3, f.x(y));
    const q = Math.max(-0.97, Math.min(0.97, x / w));
    return [q * w, y, side * (f.z(y) * Math.max(0, 1 - Math.abs(q) ** f.n) ** (1 / f.n) + ec)];
  };
}

/** Membre effilé le long d'une courbe (tentacule, patte, antenne, ruban d'algue). */
export function membre(
  s: Shape, pts: V3[], d0: number, d1: number, teinte: Teinte,
  o: { long?: number; tour?: number; lustre?: number; plat?: V3; aplati?: number; onde?: (t: number) => number } = {},
): void {
  tube(
    s, pts,
    (t) => {
      const r = (d0 + (d1 - d0) * t) / 2;
      const w = r * (o.onde?.(t) ?? 1);
      return [w, r * (o.aplati ?? 1)];
    },
    detail(o.long ?? 8, 3), detail(o.tour ?? 6, 4), teinte, { lustre: o.lustre, plat: o.plat },
  );
}

/** Ventouses alignées sous un tentacule : petits anneaux clairs, à bout creux. */
export function ventouses(s: Shape, pts: V3[], d0: number, d1: number, n: number, vers: V3, couleur: string, creux: string): void {
  const c = rgb(couleur);
  const f = rgb(creux);
  const l = Math.hypot(...vers) || 1;
  const v: V3 = [vers[0] / l, vers[1] / l, vers[2] / l];
  // Deux axes du plan de la ventouse.
  const a: V3 = Math.abs(v[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0];
  const e1: V3 = [v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]];
  const l1 = Math.hypot(...e1) || 1;
  const u: V3 = [e1[0] / l1, e1[1] / l1, e1[2] / l1];
  const w: V3 = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.7) / (n + 0.6);
    const m = courbe(pts, t);
    const r = (d0 + (d1 - d0) * t) / 2;
    const at = (ray: number, h: number, ang: number): V3 =>
      [0, 1, 2].map((i) => m[i] + v[i] * h + (u[i] * Math.cos(ang) + w[i] * Math.sin(ang)) * ray) as V3;
    nappe(
      s, 6, 3,
      (i, j) => at([r * 0.62, r * 0.42, 0][j], [r * 0.82, r * 1.18, r * 1.0][j], (i / 6) * Math.PI * 2),
      (_p, _i, j) => (j === 2 ? f : c),
      { boucle: true, lustre: 0.5, dedans: () => m },
    );
  }
}

/** Petit volume ovoïde peu coûteux (grain, œuf, perle, bosse). */
export function bille(s: Shape, c: V3, rx: number, ry: number, rz: number, teinte: Teinte, lustre = 0.4, segments = 10, tranches = 6): void {
  const seg = detail(segments, 5);
  const rangs = detail(tranches, 3);
  nappe(
    s, seg, rangs + 1,
    (i, j) => {
      const phi = (j / rangs) * Math.PI - Math.PI / 2;
      const a = (i / seg) * Math.PI * 2;
      const r = j === 0 || j === rangs ? 0 : Math.cos(phi);
      return [c[0] + Math.cos(a) * r * rx, c[1] + Math.sin(phi) * ry, c[2] + Math.sin(a) * r * rz];
    },
    teinte,
    { boucle: true, lustre, dedans: () => c },
  );
}

/** Perle ou œuf brillant : bille avec son reflet peint. */
export function perle(s: Shape, c: V3, r: number, base: string, clair: string, lustre = 0.88, seg = 10): void {
  const a = rgb(base);
  const b = rgb(clair);
  bille(s, c, r, r, r, (p) => {
    const vers = ((p[0] - c[0]) * 0.6 + (p[1] - c[1]) * 0.7 - (p[2] - c[2]) * 0.4) / r;
    return melange(a, b, lisse(0.1, 1, vers));
  }, lustre, seg, 6);
}

/**
 * Voile à rayons (nageoire, éventail) tendue entre une ligne de base et un bord, le
 * long de u ∈ [0, 1]. Les colonnes impaires sont des creux : bord festonné et rayons.
 */
export function voile(
  s: Shape, base: V3[], bord: V3[], rayons: number, teinte: (u: number, v: number, creux: boolean) => RGB,
  o: { lustre?: number; feston?: number; bombe?: V3 } = {},
): void {
  const nu = rayons * 2 + 1;
  const feston = o.feston ?? 0.14;
  const vs = [0, 0.5, 0.82, 1];
  nappe(
    s, nu, vs.length,
    (i, j) => {
      const u = i / (nu - 1);
      const creux = i % 2 === 1;
      const v = vs[j] * (creux && j === vs.length - 1 ? 1 - feston : 1);
      const a = courbe(base, u);
      const c = courbe(bord, u);
      const gonfle = Math.sin(Math.PI * vs[j]) * (creux ? 0.5 : 1);
      return [0, 1, 2].map((k) => a[k] + (c[k] - a[k]) * v + (o.bombe?.[k] ?? 0) * gonfle) as V3;
    },
    (_p, i, j) => teinte(i / (nu - 1), vs[j], i % 2 === 1),
    { double: true, lustre: o.lustre ?? 0.45, dedans: derriere },
  );
}

/** Pour les surfaces fines : la face claire regarde la caméra (avant et côté -Z). */
export const derriere = (p: V3): V3 => [p[0] - 0.6, p[1], p[2] + 1];

/** Teinte de nageoire : de la racine au bord, rayons plus sombres. */
export function nageoire(racine: string, bout: string): (u: number, v: number, creux: boolean) => RGB {
  const a = rgb(racine);
  const b = rgb(bout);
  return (_u, v, creux) => fois(melange(a, b, v), creux ? 1.08 : 0.84);
}

/**
 * Redresse un bouclier modelé face à +X : le bras tendu du soutien bascule le repère
 * de la main, la face doit alors regarder -Y (l'avant) et le haut vers +X. `bas`
 * descend le bouclier pour laisser voir le visage.
 */
export function redresser(s: Shape, depuis: number, bas: number, avant = 0.04): void {
  const pieces = (s as unknown as { parts: { positions: number[]; normals: number[] | null }[] }).parts;
  for (const piece of pieces.slice(depuis)) {
    for (const [a, dx, dy] of [[piece.positions, -bas, -avant], [piece.normals, 0, 0]] as const) {
      if (!a) continue;
      for (let i = 0; i < a.length; i += 3) {
        const x = a[i];
        a[i] = a[i + 1] + dx;
        a[i + 1] = -x + 0.13 * (a === piece.positions ? 1 : 0) + dy;
      }
    }
  }
}
