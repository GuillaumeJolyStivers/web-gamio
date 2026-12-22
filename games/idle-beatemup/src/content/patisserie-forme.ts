// Outils de la pâtisserie : volumes tournés, nappages à coulures, disques debout,
// boudins, et accessoires posés (bandeau, casquette, béret, couronne, chaîne).
// Repère du corps : origine aux hanches, avant = +X, côté caméra = -Z.
// Angle `a` autour de la verticale : 0 = devant, -PI/2 = côté caméra.
// Lustre : mat 0,1 (sucre, farine), satiné 0,4 (croûte, crème), métal 0,84,
// miroir 0,95 (glaçage, caramel). Les reflets sont aussi peints dans les sommets.

import { cloche, fois, lisse, melange, nappe, puissance, rgb, table, tube, type RGB } from '../render/hero-forme';
import type { Shape, V3 } from '../render/lowpoly';
import type { FaceOpts } from './face';
import { seg as nb } from '../render/matiere';

export { nb };

export { cloche, fois, lisse, melange, nappe, rgb, table, tube, type RGB, type V3 };

export const TAU = Math.PI * 2;

/** Bruit fixe et doux, entre -1 et 1. */
export const bruit = (a: number, b: number, c = 0): number =>
  Math.sin(a * 12.7 + b * 5.3 + c * 3.1) * 0.5 + Math.sin(a * 4.1 - b * 17.9 + c * 9.7) * 0.3 + Math.sin(a * 29 + b * 23 - c * 13) * 0.2;

/** Hasard reproductible dans [0, 1]. */
export const alea = (i: number): number => {
  const x = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return x - Math.floor(x);
};

/** Écart angulaire replié dans [-PI, PI]. */
export const ecartAngle = (a: number, b: number): number => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Dégradé à plusieurs arrêts : [[0, '#..'], [0.5, '#..'], [1, '#..']]. */
export function degrade(arrets: [number, string][]): (t: number) => RGB {
  const l = arrets.map(([t, c]) => [t, rgb(c)] as const);
  return (t) => {
    let i = 0;
    while (i < l.length - 2 && t > l[i + 1][0]) i++;
    return melange(l[i][1], l[i + 1][1], (t - l[i][0]) / (l[i + 1][0] - l[i][0] || 1));
  };
}

/** Reflet peint d'une matière vernie : un trait clair côté caméra, un second plus discret. */
export function reflet(c: RGB, a: number, v: number, force = 0.5, clair: RGB = [1, 0.93, 0.8]): RGB {
  const k = cloche(ecartAngle(a, -0.95), 0.2) * (0.45 + 0.55 * cloche(v - 0.7, 0.3)) + cloche(ecartAngle(a, -2.2), 0.14) * 0.5 * cloche(v - 0.45, 0.35);
  return melange(c, clair, k * force);
}

// --- Volume tourné ------------------------------------------------------------------

export interface OptsTour {
  /** [y, demi-profondeur x, demi-largeur z (= x), centre x (= 0), centre z (= 0)]. */
  prof: number[][];
  seg?: number;
  rangs?: number;
  /** Section : 2 = ovale, 5 = pavé arrondi. */
  n?: number;
  /** Multiplie le rayon (bosses, cannelures, strates). */
  relief?: (a: number, y: number) => number;
  /** `v` va de 0 (bas) à 1 (haut). */
  teinte: (a: number, v: number, p: V3) => RGB;
  lustre?: number;
}

export interface Volume {
  /** Point du pourtour à l'angle `a`, à la hauteur y, décollé de `e`. */
  autour: (a: number, y: number, e?: number) => V3;
  /** Abscisse de la face avant à (y, z). */
  avant: (y: number, z?: number) => number;
  rx: (y: number) => number;
  rz: (y: number) => number;
  y0: number;
  y1: number;
}

export function volume(o: Pick<OptsTour, 'prof' | 'n' | 'relief'>): Volume {
  const t = o.prof.map((r) => [r[0], r[1], r[2] ?? r[1], r[3] ?? 0, r[4] ?? 0]);
  const y0 = t[0][0];
  const y1 = t[t.length - 1][0];
  const n = o.n ?? 2;
  const relief = o.relief ?? (() => 1);
  const at = (y: number) => {
    const [rx, rz, cx, cz] = table(t, Math.min(y1, Math.max(y0, y)));
    return { rx: Math.max(0, rx), rz: Math.max(0, rz), cx, cz };
  };
  return {
    y0,
    y1,
    rx: (y) => at(y).rx,
    rz: (y) => at(y).rz,
    autour: (a, y, e = 0) => {
      const r = at(y);
      const k = relief(a, y);
      return [r.cx + puissance(Math.cos(a), n) * (r.rx * k + e), y, r.cz + puissance(Math.sin(a), n) * (r.rz * k + e)];
    },
    avant: (y, z = 0) => {
      const r = at(y);
      const u = Math.min(0.97, Math.abs(z - r.cz) / (r.rz || 1));
      const a = Math.sign(z - r.cz) * Math.asin(u ** (n / 2));
      return r.cx + r.rx * relief(a, y) * (1 - u ** n) ** (1 / n);
    },
  };
}

/** Volume tourné fermé aux deux bouts. */
export function tour(s: Shape, o: OptsTour): Volume {
  const vol = volume(o);
  const seg = nb(o.seg ?? 24, 8);
  const rangs = nb(o.rangs ?? 12, 5);
  const { y0, y1 } = vol;
  const ys = Array.from({ length: rangs }, (_, j) => {
    const u = j / (rangs - 1);
    return y0 + (y1 - y0) * (u * 0.4 + 0.6 * (0.5 - 0.5 * Math.cos(u * Math.PI)));
  });
  const nv = rangs + 2;
  const at = (i: number, j: number): V3 => {
    const y = ys[Math.min(rangs - 1, Math.max(0, j - 1))];
    const a = (i / seg) * TAU;
    if (j === 0 || j === nv - 1) {
      // Fond et sommet : un point au centre de l'anneau.
      const p = vol.autour(0, y);
      const q = vol.autour(Math.PI, y);
      return [(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2];
    }
    return vol.autour(a, y);
  };
  nappe(s, seg, nv, at, (p, i) => o.teinte((i / seg) * TAU, (p[1] - y0) / (y1 - y0 || 1), p), {
    boucle: true,
    lustre: o.lustre ?? 0.35,
    dedans: (p) => [0, y0 + (y1 - y0) * 0.5 + (p[1] - y0 - (y1 - y0) * 0.5) * 0.7, 0],
  });
  return vol;
}

// --- Nappage à coulures -------------------------------------------------------------

/** Bord ondulé : descend de `len` autour de chaque angle donné [angle, longueur, largeur]. */
export function coulures(base: number, gouttes: [number, number, number][], onde = 0.02): (a: number) => number {
  return (a) => base + Math.sin(a * 7 + 1) * onde - gouttes.reduce((m, [c, l, w]) => Math.max(m, l * cloche(ecartAngle(a, c), w)), 0);
}

export interface OptsNappage {
  bord: (a: number) => number;
  teinte: (a: number, v: number, p: V3) => RGB;
  /** Épaisseur de la couche. */
  e?: number;
  seg?: number;
  rangs?: number;
  lustre?: number;
}

/** Couche coulée sur le dessus d'un volume, jusqu'à un bord à gouttes. */
export function nappage(s: Shape, vol: Volume, o: OptsNappage): void {
  const seg = nb(o.seg ?? 30, 16);
  const rangs = nb(o.rangs ?? 6, 1);
  const e = o.e ?? 0.025;
  const haut = vol.y1;
  const nv = rangs + 3;
  nappe(
    s, seg, nv,
    (i, j) => {
      const a = (i / seg) * TAU;
      if (j === 0) return [vol.autour(0, haut)[0] - vol.rx(haut), haut + e, 0];
      const b = o.bord(a);
      if (j === nv - 1) return vol.autour(a, b + 0.005, -0.012);
      const u = Math.min(1, j / rangs);
      // Dernier rang avant le retour : un bourrelet, plus épais au bas des gouttes.
      const y = j > rangs ? b : haut + (b - haut) * u ** 0.75;
      return vol.autour(a, y, j > rangs ? e * 0.55 : e * (1 + 0.7 * lisse(0.6, 1, u)));
    },
    (p, i, j) => o.teinte((i / seg) * TAU, 1 - Math.min(1, j / rangs), p),
    { boucle: true, lustre: o.lustre ?? 0.95, dedans: (p) => [0, Math.min(p[1], haut) - (p[1] > haut - 0.02 ? 0.3 : 0), 0] },
  );
}

// --- Disque debout (axe X) ----------------------------------------------------------

export interface OptsDisque {
  cy: number;
  /** Profil [rayon, x] du centre du dos au centre de la face. */
  prof: [number, number][];
  seg?: number;
  /** Multiplie le rayon (bord cannelé). `k` = rang du profil. */
  relief?: (a: number, k: number) => number;
  /** `a` : 0 = côté +z, PI/2 = haut. */
  teinte: (a: number, k: number, p: V3) => RGB;
  lustre?: number;
}

export function disque(s: Shape, o: OptsDisque): void {
  const seg = o.seg ?? nb(32, 16);
  const relief = o.relief ?? (() => 1);
  nappe(
    s, seg, o.prof.length,
    (i, j) => {
      const a = (i / seg) * TAU;
      const [r, x] = o.prof[j];
      const k = relief(a, j);
      return [x, o.cy + Math.sin(a) * r * k, Math.cos(a) * r * k];
    },
    (p, i, j) => o.teinte((i / seg) * TAU, j, p),
    { boucle: true, lustre: o.lustre ?? 0.3, dedans: (p) => [(o.prof[0][1] + o.prof[o.prof.length - 1][1]) / 2, o.cy + (p[1] - o.cy) * 0.7, p[2] * 0.7] },
  );
}

// --- Petites pièces -----------------------------------------------------------------

/** Ellipsoïde léger (fruits, choux, bulles), avec bosses éventuelles. */
export function boule(
  s: Shape, c: V3, r: V3, teinte: (a: number, v: number) => RGB,
  o: { seg?: number; rangs?: number; lustre?: number; relief?: (a: number, v: number) => number } = {},
): void {
  const seg = nb(o.seg ?? 9, 4);
  const rangs = nb(o.rangs ?? 6, 3);
  nappe(
    s, seg, rangs,
    (i, j) => {
      const v = j / (rangs - 1);
      const a = (i / seg) * TAU + (j % 2) * (Math.PI / seg);
      const b = -Math.PI / 2 + v * Math.PI;
      const k = j === 0 || j === rangs - 1 ? 0 : 1;
      const m = o.relief ? o.relief(a, v) : 1;
      return [c[0] + Math.cos(a) * Math.cos(b) * r[0] * m * k, c[1] + Math.sin(b) * r[1], c[2] + Math.sin(a) * Math.cos(b) * r[2] * m * k];
    },
    (_p, i, j) => teinte((i / seg) * TAU, j / (rangs - 1)),
    { boucle: true, lustre: o.lustre ?? 0.4, dedans: (p) => [c[0], c[1] + (p[1] - c[1]) * 0.6, c[2]] },
  );
}

/** Grain de sucre, miette, amande : huit facettes. */
export function grain(s: Shape, p: V3, r: number, color: string, graine = 0, lustre = 0.3): void {
  const c = rgb(color);
  boule(s, p, [r * (0.8 + alea(graine) * 0.5), r * (0.8 + alea(graine + 1) * 0.5), r * (0.8 + alea(graine + 2) * 0.5)], (_a, v) => fois(c, 0.82 + 0.22 * v), { seg: 4, rangs: 3, lustre });
}

/** Plaque polygonale irrégulière collée sur un volume (craquelin, pores, mouchetures). */
export function plaque(s: Shape, vol: Volume, a: number, y: number, ra: number, ry: number, e: number, color: RGB, graine = 0, lustre = 0.2, cotes = 6): void {
  const r = Math.max(0.05, vol.rz(y));
  nappe(
    s, cotes, 2,
    (i, j) => {
      if (j === 1) return vol.autour(a, y, e * 1.5);
      const t = (i / cotes) * TAU + alea(graine) * 3;
      const k = 0.75 + alea(graine + i + 1) * 0.45;
      return vol.autour(a + (Math.cos(t) * ra * k) / r, y + Math.sin(t) * ry * k, e * 0.5);
    },
    (_p, _i, j) => (j ? fois(color, 1.08) : fois(color, 0.86)),
    { boucle: true, lustre, dedans: (p) => [0, p[1], 0] },
  );
}

/** Boudin à section ronde le long d'une courbe, rayon effilé. */
export function boudin(s: Shape, pts: V3[], r: (t: number) => number, teinte: (t: number, a: number) => RGB, seg = 8, tourSeg = 6, lustre = 0.35): void {
  seg = nb(seg, 3);
  tourSeg = nb(tourSeg, 4);
  tube(s, pts, (t) => [r(t), r(t)], seg, tourSeg, (_p, i, j) => teinte(Math.min(1, Math.max(0, (j - 1) / seg)), (i / tourSeg) * TAU), { lustre, plat: [0, 0, 1] });
}

/** Rosace ou flamme de poche à douille : cône cannelé qui vrille, le long de `axe`. */
export function rosace(s: Shape, c: V3, r: number, h: number, teinte: (v: number) => RGB, o: { dents?: number; vrille?: number; seg?: number; rangs?: number; lustre?: number; axe?: V3 } = {}): void {
  const seg = nb(o.seg ?? 12, 6);
  const rangs = nb(o.rangs ?? 5, 3);
  const dents = o.dents ?? 6;
  const vrille = o.vrille ?? 2;
  const [ax, ay, az] = o.axe ?? [0, 1, 0];
  const l = Math.hypot(ax, ay, az);
  const w: V3 = [ax / l, ay / l, az / l];
  // Base orthonormée autour de l'axe.
  const ref: V3 = Math.abs(w[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1];
  const d = ref[0] * w[0] + ref[1] * w[1] + ref[2] * w[2];
  let u: V3 = [ref[0] - w[0] * d, ref[1] - w[1] * d, ref[2] - w[2] * d];
  const lu = Math.hypot(...u);
  u = [u[0] / lu, u[1] / lu, u[2] / lu];
  const v3: V3 = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const pas = Math.max(2, Math.round(seg / dents));
  nappe(
    s, seg, rangs + 1,
    (i, j) => {
      const v = Math.max(0, j - 1) / (rangs - 1);
      const a = (i / seg) * TAU + v * vrille;
      const k = j === 0 ? 0 : r * (1 - v ** 1.6) * (1 + 0.22 * (i % pas ? -1 : 1)) * (1 + 0.12 * Math.sin(v * 9));
      const cu = Math.cos(a) * k;
      const cv = Math.sin(a) * k;
      return [0, 1, 2].map((q) => c[q] + u[q] * cu + v3[q] * cv + w[q] * h * v) as V3;
    },
    (_p, i, j) => fois(teinte(Math.max(0, j - 1) / (rangs - 1)), i % pas ? 0.87 : 1),
    {
      boucle: true,
      lustre: o.lustre ?? 0.35,
      dedans: (p) => {
        const k = (p[0] - c[0]) * w[0] + (p[1] - c[1]) * w[1] + (p[2] - c[2]) * w[2] - h * 0.2;
        return [c[0] + w[0] * k, c[1] + w[1] * k, c[2] + w[2] * k];
      },
    },
  );
}

/** Flancs faits de couches franches empilées [bas, haut, couleur, relief]. */
export function couches(
  s: Shape, vol: Volume, liste: [number, number, string, ((a: number) => number)?][], seg: number,
  o: { lustre?: number; grain?: number } = {},
): void {
  const grainFin = o.grain ?? 0.1;
  seg = nb(seg, 12);
  for (const [ya, yb, color, relief] of liste) {
    const c = rgb(color);
    const h = yb - ya;
    const rangs: [number, number][] = [[ya, -0.03], [ya + h * 0.18, 0], [yb - h * 0.18, 0], [yb, -0.03]];
    nappe(
      s, seg, rangs.length,
      (i, j) => {
        const a = (i / seg) * TAU;
        return vol.autour(a, rangs[j][0], rangs[j][1] + (relief ? relief(a) : 0));
      },
      (p, i, j) => fois(c, (j === 0 ? 0.72 : j === 3 ? 1.12 : 0.98) * (1 + grainFin * bruit(i * 0.7, p[1] * 9, j))),
      { boucle: true, lustre: o.lustre ?? 0.25, dedans: (p) => [0, p[1], 0] },
    );
  }
}

/** Visage posé devant le point le plus bombé entre sourcils et bouche. */
export function visage(vol: Volume, y: number, k: number, o: Partial<FaceOpts> = {}): FaceOpts {
  const x = Math.max(vol.avant(y + 0.09 * k), vol.avant(y), vol.avant(y - 0.17 * k));
  return { x: x + 0.004, y, spread: 0.076 * k, size: k, brow: 'colere', mouth: 'rictus', surf: (h, z) => vol.avant(h, z) + 0.006, ...o };
}

// --- Accessoires ---------------------------------------------------------------------

const OR = '#eab840';

/** Bandeau de tissu noué qui épouse le volume, pans flottants derrière. */
export function bandeau(s: Shape, vol: Volume, y: number, h: number, color: string): void {
  const c = rgb(color);
  const seg = nb(26, 14);
  nappe(
    s, seg, 4,
    (i, j) => {
      const a = (i / seg) * TAU;
      const yy = y + (j / 3 - 0.5) * h + Math.cos(a) * h * 0.18;
      return vol.autour(a, yy, j === 0 || j === 3 ? 0.008 : 0.03);
    },
    (_p, i, j) => fois(c, (j === 1 || j === 2 ? 1.05 : 0.72) * (1 + 0.1 * Math.sin(i * 2.3))),
    { boucle: true, lustre: 0.1, dedans: (p) => [0, p[1], 0] },
  );
  // Nœud et deux pans, à l'arrière côté caméra.
  const n = vol.autour(-2.55, y, 0.04);
  boule(s, n, [h * 0.6, h * 0.55, h * 0.6], (_a, v) => fois(c, 0.75 + 0.35 * v), { seg: 6, rangs: 4, lustre: 0.1 });
  for (const k of [0, 1]) {
    const bout: V3 = [n[0] - 0.14 - k * 0.04, n[1] - 0.05 - k * 0.1, n[2] - 0.05 + k * 0.07];
    tube(s, [n, [n[0] - 0.09, n[1] + 0.01 - k * 0.05, n[2] - 0.02 + k * 0.05], bout], (t) => [h * 0.42 * (0.5 + t * 0.5), h * 0.1], 4, 5, fois(c, 0.92), { lustre: 0.1, plat: [0, 1, 0] });
  }
}

/** Casquette à l'envers : calotte à côtes, bouton, visière derrière. `r` = rayon de tête. */
export function casquette(s: Shape, c: V3, r: number, color: string, bord = '#f1eadc'): void {
  const col = rgb(color);
  tour(s, {
    prof: [[c[1], r, r, c[0]], [c[1] + r * 0.45, r * 0.9, r * 0.9, c[0]], [c[1] + r * 0.72, r * 0.55, r * 0.55, c[0]], [c[1] + r * 0.82, 0, 0, c[0]]],
    seg: 18, rangs: 6,
    teinte: (a, v) => fois(Math.abs(Math.sin(a * 3)) < 0.18 ? fois(col, 0.75) : col, 0.8 + 0.3 * v),
    lustre: 0.15,
  });
  boudin(s, Array.from({ length: 9 }, (_, i): V3 => [c[0] + Math.cos((i / 8) * TAU) * r, c[1] + 0.005, c[2] + Math.sin((i / 8) * TAU) * r]), () => r * 0.09, () => fois(col, 0.65), 18, 5, 0.1);
  boule(s, [c[0], c[1] + r * 0.82, c[2]], [r * 0.13, r * 0.09, r * 0.13], () => rgb(bord), { seg: 6, rangs: 4 });
  tube(s, [[c[0] - r * 0.7, c[1] + r * 0.08, c[2]], [c[0] - r * 1.3, c[1] + r * 0.02, c[2]], [c[0] - r * 1.75, c[1] - r * 0.12, c[2]]], (t) => [r * 0.72 * Math.sqrt(1 - t * t * 0.75), r * 0.08], 5, 8, fois(col, 0.82), { lustre: 0.1 });
}

/** Béret posé de travers, avec sa queue. */
export function beret(s: Shape, c: V3, r: number, color: string): void {
  const col = rgb(color);
  const x = c[0] + r * 0.05;
  tour(s, {
    prof: [[c[1] - 0.005, r * 0.72, r * 0.72, x], [c[1] + r * 0.14, r * 1.12, r * 1.12, x + r * 0.08, -r * 0.1], [c[1] + r * 0.34, r * 0.95, r * 0.95, x + r * 0.08, -r * 0.1], [c[1] + r * 0.46, 0, 0, x]],
    seg: 18, rangs: 6,
    teinte: (a, v) => fois(col, 0.65 + 0.55 * v + 0.05 * Math.sin(a * 9)),
    lustre: 0.1,
  });
  boudin(s, [[x, c[1] + r * 0.44, c[2]], [x + r * 0.04, c[1] + r * 0.62, c[2] - r * 0.06]], () => r * 0.07, () => col, 2, 5, 0.1);
}

/** Couronne d'or à cinq pointes et joyaux. */
export function couronne(s: Shape, c: V3, r: number, joyau = '#c8243c'): void {
  const or = rgb(OR);
  const seg = 8 * nb(5, 3);
  nappe(
    s, seg, 3,
    (i, j) => {
      const a = (i / seg) * TAU;
      const pointe = [1, 0.55, 0.2, 0.05, 0.05, 0.2, 0.55, 1][i % 8];
      const h = j === 0 ? 0 : j === 1 ? r * 0.28 : r * (0.36 + 0.5 * (1 - pointe) ** 0.7);
      const k = r * (j === 2 ? 1.08 : 1);
      return [c[0] + Math.cos(a) * k, c[1] + h, c[2] + Math.sin(a) * k];
    },
    (_p, i, j) => reflet(melange(or, [1, 0.9, 0.5], j * 0.3), (i / seg) * TAU, 0.6, 0.8),
    { boucle: true, double: true, lustre: 0.84, dedans: (p) => [c[0], p[1], c[2]] },
  );
  for (let i = 0; i < 5; i++) {
    const a = ((i + 0.5) / 5) * TAU;
    boule(s, [c[0] + Math.cos(a) * r * 1.02, c[1] + r * 0.14, c[2] + Math.sin(a) * r * 1.02], [r * 0.11, r * 0.12, r * 0.11], (_a, v) => melange(rgb(joyau), [1, 0.8, 0.8], v > 0.7 ? 0.5 : 0), { seg: 6, rangs: 4, lustre: 0.95 });
  }
}

/** Chaîne d'or à maillons (un seul boudin renflé) le long des points donnés, et médaillon. */
export function chaine(s: Shape, pts: V3[], r: number, maillons = 14): void {
  const or = rgb(OR);
  const seg = nb(maillons, 8) * 3;
  tube(s, pts, (t) => {
    const k = r * (0.55 + 0.45 * [0, 1, 1][Math.round(t * seg) % 3]);
    return [k, k];
  }, seg, 5, (_p, i, j) => melange(fois(or, j % 3 === 1 ? 0.62 : 1), [1, 0.95, 0.7], i === 3 || i === 4 ? 0.45 : 0), { lustre: 0.84 });
  const m = pts[Math.floor(pts.length / 2)];
  boule(s, [m[0] + r, m[1] - r * 2.2, m[2]], [r * 1.1, r * 1.9, r * 1.9], (_a, v) => melange(or, [1, 0.95, 0.7], v > 0.65 ? 0.6 : 0), { seg: 10, rangs: 5, lustre: 0.84 });
}

/** Points d'une chaîne en collier sur un volume, de l'angle -a à +a, avec du mou. */
export function collier(vol: Volume, y: number, mou: number, a = 1.7, e = 0.04): V3[] {
  return Array.from({ length: 9 }, (_, i) => {
    const u = i / 4 - 1;
    return vol.autour(u * a, y - (1 - u * u) * mou, e);
  });
}
