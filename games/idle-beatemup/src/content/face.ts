// Visages de voyous cartoon sculptés : orbite, œil en amande, iris coloré, pupille,
// reflet, paupières, sourcils fuselés, bouche dessinée. L'expression dit le rôle.
// Les traits suivent la surface du corps quand `surf` est donné (sinon un plan x).

import type { Shape, V3 } from '../render/lowpoly';
import { type RGB, fois, melange, nappe, rgb, tube } from '../render/hero-forme';
import { seg } from '../render/matiere';

export interface FaceOpts {
  /** Profondeur de la surface (x) où poser le visage. */
  x: number;
  y: number;
  /** Écart entre les yeux (z). */
  spread: number;
  size: number;
  brow?: 'colere' | 'sournois' | 'blase';
  mouth?: 'rictus' | 'dents' | 'moue' | 'cri' | 'sourire';
  skinDark?: string;
  /** Couleur des paupières (la peau à hauteur des yeux). */
  lid?: string;
  toothpick?: boolean;
  shades?: boolean;
  /** Couleur de l'iris. */
  iris?: string;
  /** Surface avant à (hauteur y, côté z) : les traits l'épousent. */
  surf?: (y: number, z: number) => number;
}

type F = (u: number) => number;

export function face(s: Shape, o: FaceOpts): void {
  const k = o.size;
  const dark = rgb(o.skinDark ?? '#3a1d12');
  const mood = o.brow ?? 'colere';
  const lid = rgb(o.lid ?? '#8a5a3a');
  // Petit visage : moins de facettes.
  const fin = k < 1.3 ? 0.66 : k < 2 ? 0.85 : 1;
  const X = (z: number, y: number): number => (o.surf ? Math.max(o.x - 0.11 * k, Math.min(o.x, o.surf(y, z))) : o.x);
  const P = (z: number, y: number, e: number): V3 => [X(z, y) + e * k, y, z];
  const dedans = (p: V3): V3 => [p[0] - 1, p[1], p[2]];

  /** Surface entre deux courbes `bas(u)` et `haut(u)`, z = zc + u·w, bombée de `bombe`. */
  const plaque = (zc: number, w: number, bas: F, haut: F, e: number, c: RGB, lustre = 0, cols = 7, bombe = 0, rangs = 3) => {
    const nu = seg(cols * fin, 4);
    nappe(
      s, nu, rangs,
      (i, j) => {
        const u = (i / (nu - 1)) * 2 - 1;
        const v = j / (rangs - 1);
        const y0 = bas(u);
        return P(zc + u * w, y0 + (haut(u) - y0) * v, e + bombe * Math.sin(Math.PI * v) * (1 - u * u));
      },
      c, { lustre, dedans },
    );
  };
  /** Trait arrondi et fuselé passant par des [z, y]. */
  const trait = (pts: [number, number][], r: (t: number) => number, e: number, c: RGB, lustre = 0, long = 7) => {
    tube(
      s, pts.map(([z, y]) => P(z, y, e)), (t) => [r(t) * k, r(t) * k * 0.62], seg(long * fin, 3), seg(5 * fin, 4), c, { plat: [0, 1, 0], lustre },
    );
  };
  const disque = (z: number, y: number, r: number, e: number, c: RGB, lustre: number, n = 10) => {
    const nu = seg(n * fin, 8);
    nappe(
      s, nu, 2,
      (i, j) => {
        if (j) return P(z, y, e + r / k * 0.18);
        const a = (i / nu) * Math.PI * 2;
        return P(z + Math.cos(a) * r, y + Math.sin(a) * r, e);
      },
      c, { boucle: true, lustre, dedans },
    );
  };

  const hw = Math.min(0.068 * k, Math.max(0.05 * k, o.spread * 0.9));
  const hh = (mood === 'blase' ? 0.05 : 0.056) * k;
  const iris = rgb(o.iris ?? '#8a5a1e');
  for (const side of [-1, 1]) {
    const zc = side * o.spread;
    const pente = (mood === 'colere' ? 0.014 : mood === 'blase' ? -0.012 : 0.006) * k;
    // u = +1 : coin externe.
    const P2 = (f: F): F => (u) => f(u * side);
    const haut: F = (u) => o.y + hh * Math.max(0, 1 - u * u) ** 0.55 + pente * u;
    const bas: F = (u) => o.y - hh * 0.82 * Math.max(0, 1 - u * u) ** 0.65 + pente * u;
    // Part de l'œil mangée par la paupière, côté nez (-1) et côté tempe (+1).
    const [c0, c1] = mood === 'colere' ? [0.72, 0.22] : mood === 'blase' ? [0.9, 0.98] : side > 0 ? [0.82, 0.62] : [0.45, 0.28];
    const paupiere: F = (u) => haut(u) - (haut(u) - bas(u)) * 0.56 * (c0 + (c1 - c0) * (u + 1) / 2);
    if (!o.shades) {
      // Orbite creusée, puis le blanc bombé.
      plaque(zc, hw * 1.1, P2((u) => bas(u) - 0.008 * k), P2((u) => haut(u) + 0.014 * k), 0.006, fois(lid, 0.85), 0, 8);
      plaque(zc, hw, P2(bas), P2(haut), 0.011, rgb('#f7efe2'), 0.55, 9, 0.012, 4);
      const regard = mood === 'sournois' ? 0.014 : -side * 0.007;
      const ir = hh * 0.66;
      const iy = o.y - hh * (mood === 'blase' ? 0.3 : 0.16);
      const iz = zc + regard * k;
      disque(iz, iy, ir, 0.026, fois(iris, 0.45), 0.5, 11);
      disque(iz, iy, ir * 0.8, 0.028, iris, 0.7, 11);
      disque(iz, iy, ir * 0.45, 0.033, rgb('#120c0a'), 0.9, 8);
      disque(iz - 0.013 * k, iy + 0.012 * k, ir * 0.26, 0.04, [1, 1, 1], 1, 6);
      // Paupières épaisses et ligne de cils.
      plaque(zc, hw * 1.1, P2(paupiere), P2((u) => haut(u) + 0.012 * k), 0.043, fois(lid, 0.93), 0.15, 8, 0.008);
      trait(
        [-1.08, -0.5, 0, 0.5, 1.12].map((u) => [zc + u * side * hw, paupiere(Math.max(-1, Math.min(1, u)))] as [number, number]),
        (t) => 0.0035 + 0.0075 * Math.sin(Math.PI * (0.1 + 0.8 * t)), 0.048, melange(dark, [0.05, 0.02, 0.02], 0.5),
      );
      plaque(zc, hw * 0.96, P2((u) => bas(u) - 0.014 * k * (1 - u * u * 0.7)), P2((u) => bas(u) + 0.002 * k), 0.022, fois(lid, 1.1), 0.15, 6);
    }
    // Sourcils fuselés : [écart au centre de l'œil (vers la tempe), hauteur].
    let pts: [number, number][];
    let ep = 0.026;
    if (mood === 'blase') {
      pts = [[-0.058, 0.088], [-0.005, 0.098], [0.066, 0.08]];
      ep = 0.017;
    } else if (mood === 'sournois') {
      pts = side > 0 ? [[-0.058, 0.084], [0.0, 0.132], [0.07, 0.118]] : [[-0.064, 0.052], [-0.005, 0.074], [0.07, 0.108]];
      ep = 0.021;
    } else pts = [[-0.066, 0.046], [-0.008, 0.086], [0.075, 0.118]];
    trait(pts.map(([u, v]) => [zc + side * u * k, o.y + v * k] as [number, number]), (t) => ep * (1 - 0.66 * t) * Math.min(1, 0.6 + t * 3), 0.052, fois(dark, 0.85), 0.05);
  }
  if (o.shades) {
    const noir = rgb('#14141c');
    for (const side of [-1, 1]) {
      const zc = side * o.spread;
      const w = Math.min(o.spread * 0.86, 0.085 * k);
      plaque(zc, w, (u) => o.y - 0.052 * k * Math.sqrt(Math.max(0.12, 1 - u * u * 0.85)), (u) => o.y + 0.036 * k + 0.008 * k * u * side, 0.035, noir, 0.8, 8, 0.01, 4);
      trait([[zc - w * 1.02, o.y + 0.038 * k], [zc, o.y + 0.044 * k], [zc + w * 1.02, o.y + 0.038 * k]], () => 0.009, 0.046, rgb('#c9a23a'), 0.85, 5);
      plaque(zc - w * 0.3, w * 0.22, (u) => o.y - 0.01 * k + u * 0.022 * k, (u) => o.y + 0.012 * k + u * 0.022 * k, 0.05, rgb('#aebbd0'), 0.8, 3);
    }
    trait([[-o.spread * 0.4, o.y + 0.02 * k], [0, o.y + 0.038 * k], [o.spread * 0.4, o.y + 0.02 * k]], () => 0.008, 0.042, rgb('#c9a23a'), 0.85, 4);
  }

  const my = o.y - 0.17 * k;
  const gueule = rgb('#35100c');
  const dent = rgb('#fffaea');
  const levre = fois(melange(lid, rgb('#b0524a'), 0.45), 1.02);
  const bouche = o.mouth ?? 'rictus';
  const bord = (w: number, haut: F, bas: F) => {
    const us = [-1, -0.55, 0, 0.55, 1];
    trait(us.map((u) => [u * w, haut(u)]), (t) => 0.005 + 0.006 * Math.sin(Math.PI * t), 0.026, fois(dark, 0.8), 0.1);
    trait(us.map((u) => [u * w * 0.96, bas(u)]), (t) => 0.005 + 0.007 * Math.sin(Math.PI * t), 0.024, levre, 0.3);
  };
  if (bouche === 'dents') {
    const w = 0.108 * k;
    const haut: F = (u) => my + k * (0.022 + 0.01 * u * u);
    const bas: F = (u) => my + k * (0.028 * u * u - 0.048 * Math.max(0, 1 - u * u) ** 0.6 + 0.004);
    plaque(0, w, bas, haut, 0.012, gueule, 0.2, 9);
    // Rangée de dents serrées, une canine plus longue de chaque côté.
    for (let i = 0; i < 6; i++) {
      const u = -0.83 + i * 0.332;
      const long = (i === 1 || i === 4 ? 0.04 : 0.026) * k;
      plaque(u * w, w * 0.15, (v) => haut(u) - long * (1 - v * v * 0.35), () => haut(u), 0.02, dent, 0.45, 4);
    }
    plaque(0, w * 0.62, (u) => bas(u * 0.62) + 0.001 * k, (u) => bas(u * 0.62) + 0.017 * k, 0.018, fois(dent, 0.9), 0.4, 6);
    bord(w, haut, bas);
  } else if (bouche === 'cri') {
    const w = 0.068 * k;
    const haut: F = (u) => my + k * 0.035 * Math.sqrt(Math.max(0, 1 - u * u * 0.9));
    const bas: F = (u) => my - k * 0.065 * Math.sqrt(Math.max(0, 1 - u * u * 0.95));
    plaque(0, w, bas, haut, 0.012, gueule, 0.2, 9);
    plaque(0, w * 0.6, (u) => haut(u * 0.6) - 0.02 * k, (u) => haut(u * 0.6), 0.02, dent, 0.45, 6);
    plaque(0, w * 0.66, (u) => bas(u * 0.66), (u) => bas(u * 0.66) + 0.03 * k * (1 - u * u * 0.6), 0.02, rgb('#c24a52'), 0.5, 7);
    bord(w, haut, bas);
  } else {
    // Bouches fermées : une ligne dessinée et la lèvre du bas.
    const w = (bouche === 'moue' ? 0.064 : 0.092) * k;
    const y: F = bouche === 'moue' ? (u) => my + k * (0.012 - 0.028 * u * u)
      : bouche === 'sourire' ? (u) => my + k * (0.028 * u * u - 0.012)
      : (u) => my + k * (0.012 * u * u - 0.004 - 0.022 * u); // rictus : un coin remonte côté caméra
    const us = [-1, -0.5, 0, 0.5, 1];
    trait(us.map((u) => [u * w, y(u)]), (t) => 0.005 + 0.0085 * Math.sin(Math.PI * t), 0.024, fois(dark, 0.75), 0.1, 9);
    trait(us.map((u) => [u * w * 0.55, y(u * 0.55) - 0.02 * k]), (t) => 0.002 + 0.008 * Math.sin(Math.PI * t), 0.012, levre, 0.3, 5);
    if (bouche !== 'moue') {
      // Pli au coin du rictus, et une canine qui dépasse.
      trait([[-w * 1.1, y(-1) + 0.022 * k], [-w * 1.04, y(-1) - 0.004 * k], [-w * 0.9, y(-1) - 0.018 * k]], (t) => 0.002 + 0.004 * Math.sin(Math.PI * t), 0.02, fois(dark, 0.9), 0, 3);
      plaque(-w * 0.55, 0.014 * k, (u) => y(-0.55) - 0.032 * k * (1 - Math.abs(u)), () => y(-0.55) - 0.002 * k, 0.03, dent, 0.45, 3);
    }
  }
  if (o.toothpick) {
    const a = P(-0.035 * k, my, 0.02);
    tube(s, [a, [a[0] + 0.09 * k, my - 0.012 * k, -0.075 * k], [a[0] + 0.17 * k, my - 0.035 * k, -0.11 * k]], (t) => [(0.012 - 0.006 * t) * k, (0.012 - 0.006 * t) * k], 3, 5, rgb('#e8cf98'), { lustre: 0.3 });
  }
}
