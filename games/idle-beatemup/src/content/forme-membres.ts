// Bras, gants, jambes et chaussures communs à tous les ennemis.

import type { Shape, V3 } from '../render/lowpoly';
import { type RGB, fois, melange, nappe, puissance, rgb, table, tube } from '../render/hero-forme';
import { seg } from '../render/matiere';

/** Détail des membres selon leur taille : les petits voyous en demandent moins. */
const fin = (taille: number): number => (taille < 0.18 ? 0.6 : taille < 0.32 ? 0.64 : 0.76);

/**
 * Bras pendant de l'épaule (origine) au poignet (0, -len, 0), coudé et arqué vers
 * l'extérieur (`side` = ±1) : deltoïde rond, coude marqué, avant-bras effilé.
 */
export function bras(s: Shape, len: number, w: number, side: 1 | -1, color: string): void {
  const c = rgb(color);
  const q = fin(w * 2);
  const bow = side * w * 0.8;
  const pts: V3[] = [[0, 0.02 * len, -side * w * 0.2], [-w * 0.12, -len * 0.22, bow * 0.7], [-w * 0.3, -len * 0.48, bow], [-w * 0.05, -len * 0.74, bow * 0.6], [0, -len * 0.98, 0]];
  tube(
    s, pts,
    (t) => {
      const [r] = table([[0, 0.66], [0.1, 0.86], [0.26, 0.62], [0.47, 0.5], [0.54, 0.6], [0.68, 0.64], [1, 0.4]], t);
      return [r * w, r * w * 0.92];
    },
    seg(8 * q, 5), seg(8 * q, 5),
    (p) => fois(c, 1.12 + 0.28 * Math.max(0, 1 + p[1] / len - 0.5) - 0.2 * Math.exp(-(((-p[1] / len - 0.5) / 0.05) ** 2))),
    { lustre: 0.25, plat: [0, 0, 1] },
  );
}

/**
 * Gant fermé de taille `f` centré en (0, y, 0) : manchette évasée, paume, trois
 * doigts groupés repliés (jointures vers le bas) et pouce devant.
 */
export function gant(s: Shape, f: number, y: number, side: 1 | -1, color = '#efe9dc'): void {
  const c = rgb(color);
  const ombre = fois(c, 0.74);
  const p = (x: number, yy: number, z: number): V3 => [x * f, y + yy * f, z * f * side];
  const o = { lustre: 0.42 };
  const d = fin(f);
  // Manchette évasée et son bourrelet.
  const nu = seg(9 * d, 6);
  const rangs: [number, number, number][] = [[0.66, 0.2, 0.7], [0.61, 0.36, 1.02], [0.42, 0.3, 0.88], [0.33, 0.27, 0.72]];
  nappe(s, nu, rangs.length, (i, j) => {
    const a = (i / nu) * Math.PI * 2;
    return p(Math.cos(a) * rangs[j][1], rangs[j][0], Math.sin(a) * rangs[j][1]);
  }, (_q, _i, j) => fois(c, rangs[j][2] * 0.95), { ...o, boucle: true, dedans: (q) => [0, q[1], 0] });
  // Paume ronde.
  tube(s, [p(-0.02, 0.4, 0), p(0, 0.18, 0), p(0.01, -0.1, 0), p(-0.02, -0.34, 0)], (t) => {
    const [a, b] = table([[0, 0.2, 0.2], [0.35, 0.44, 0.37], [0.7, 0.46, 0.4], [1, 0.3, 0.27]], t);
    return [a * f, b * f];
  }, seg(4, 3), seg(9 * d, 6), (q) => melange(ombre, c, 0.55 + (q[1] - y) / f), { ...o, plat: [0, 0, 1] });
  // Trois doigts côte à côte qui s'enroulent vers le bas puis vers l'arrière.
  for (const [z, g] of [[-0.25, 0.155], [0.02, 0.165], [0.28, 0.145]]) {
    tube(s, [p(0.3, -0.02, z), p(0.4, -0.27, z * 1.04), p(0.2, -0.46, z * 1.04), p(-0.14, -0.43, z)], (t) => {
      const r = g * f * (1 - 0.22 * t) * (1 + 0.09 * Math.cos(t * 13));
      return [r, r * 0.95];
    }, seg(5 * d, 3), seg(6 * d, 4), (q) => fois(c, q[1] - y < -0.42 * f ? 0.84 : 1.02), { ...o, plat: [0, 0, 1] });
  }
  // Pouce replié sur les doigts, côté intérieur.
  tube(s, [p(0.02, 0.22, -0.3), p(0.3, 0.16, -0.42), p(0.45, -0.04, -0.33), p(0.47, -0.2, -0.14)], (t) => {
    const r = 0.17 * f * (1 - 0.4 * t);
    return [r, r];
  }, seg(4 * d, 3), seg(6 * d, 4), melange(c, rgb('#ffffff'), 0.25), { ...o, plat: [0, 0, 1] });
  // Trois surpiqûres sur le dos de la main (mains de caïd seulement).
  if (f > 0.32) for (const z of [-0.16, 0.02, 0.2]) {
    tube(s, [p(0.425, 0.14, z * 0.8), p(0.47, 0.0, z), p(0.455, -0.14, z * 1.1)], (t) => [0.018 * f * Math.sin(Math.PI * (0.1 + 0.8 * t)), 0.014 * f], 3, 4, ombre, { plat: [0, 0, 1] });
  }
}

/** Chaussure de voyou posée à y = `sol` : semelle claire débordante, empeigne, lacets. */
export function chaussure(s: Shape, w: number, sol: number, color: string, semelle = '#e9e3d4'): void {
  const cuir: RGB = rgb(color);
  const sem = rgb(semelle);
  // [x, demi-largeur, hauteur du dessus] en unités de `w`, depuis le talon.
  const ST = [[-0.46, 0.22, 0.36], [-0.34, 0.42, 0.66], [0.0, 0.46, 0.62], [0.36, 0.49, 0.44], [0.72, 0.49, 0.38], [0.95, 0.18, 0.2]];
  const d = fin(w);
  const nu = seg(11 * d, 8);
  const rel = (x: number) => (x > 0.55 ? (x - 0.55) * 0.2 : 0);
  const anneau = (j: number, i: number, haut: number, bas: number, gonfle: number): V3 => {
    const [x, l] = ST[j];
    const a = (i / nu) * Math.PI * 2;
    const sn = Math.sin(a);
    const x2 = x + (j === 0 ? -gonfle : j === ST.length - 1 ? gonfle : 0);
    return [(x2 + 0.1) * w, sol + (rel(x) + (sn >= 0 ? bas + (haut - bas) * puissance(sn, 2.6) : bas)) * w, puissance(Math.cos(a), 2.8) * (l + gonfle) * w];
  };
  const fermee = (ht: (j: number) => number, bas: number, gonfle: number, teinte: (q: V3) => RGB, lustre: number) => {
    nappe(s, nu, ST.length + 2, (i, j) => {
      const k = Math.min(ST.length - 1, Math.max(0, j - 1));
      if (j === 0 || j === ST.length + 1) {
        const [x, , h] = ST[k];
        return [(x + 0.1 + (j ? gonfle : -gonfle)) * w, sol + (rel(x) + (bas + h * 0.3)) * w, 0];
      }
      return anneau(k, i, ht(k), bas, gonfle);
    }, teinte, { boucle: true, lustre, dedans: (q) => [q[0] * 0.8 + 0.2 * w, sol + (bas + 0.14) * w, 0] });
  };
  fermee(() => 0.2, 0.0, 0.055, (q) => (q[1] - sol < 0.06 * w ? fois(sem, 0.62) : sem), 0.2);
  fermee((j) => ST[j][2], 0.17, 0, (q) => {
    const x = q[0] / w - 0.1;
    const h = (q[1] - sol) / w;
    let c = fois(cuir, 0.85 + h * 0.6);
    if (x > 0.66) c = melange(c, sem, 0.5); // bout renforcé
    return c;
  }, 0.55);
  // Lacets.
  for (const [x, h, l] of [[0.06, 0.62, 0.2], [0.27, 0.52, 0.21]]) {
    tube(s, [[(x + 0.1) * w, sol + (h - 0.1) * w, -l * w], [(x + 0.12) * w, sol + (h + 0.035) * w, 0], [(x + 0.1) * w, sol + (h - 0.1) * w, l * w]], () => [0.032 * w, 0.032 * w], 2, 3, sem, { lustre: 0.2 });
  }
  // Col rembourré.
  tube(s, [[-0.26 * w, sol + 0.7 * w, 0], [-0.08 * w, sol + 0.68 * w, -0.3 * w], [0.14 * w, sol + 0.64 * w, 0], [-0.08 * w, sol + 0.68 * w, 0.3 * w]], () => [0.075 * w, 0.075 * w], seg(8 * d, 6), seg(4, 3), fois(cuir, 0.7), { ferme: true, plat: [0, 1, 0], lustre: 0.3 });
}

/** Jambe entière (hanche à l'origine) : cuisse, genou un peu en avant, chaussure. */
export function jambe(s: Shape, len: number, w: number, color: string, shoe: string): void {
  const c = rgb(color);
  tube(
    s, [[0, 0.04 * len, 0], [w * 0.28, -len * 0.26, 0], [w * 0.42, -len * 0.5, 0], [w * 0.1, -len * 0.72, 0], [0, -len * 0.88, 0]],
    (t) => {
      const [r] = table([[0, 0.66], [0.25, 0.62], [0.48, 0.47], [0.56, 0.57], [0.75, 0.52], [1, 0.4]], t);
      return [r * w, r * w];
    },
    seg(7 * fin(w * 2), 5), seg(8 * fin(w * 2), 5),
    (p) => fois(c, 1.08 - 0.22 * Math.exp(-(((-p[1] / len - 0.5) / 0.05) ** 2)) - 0.15 * Math.max(0, -p[1] / len - 0.7)),
    { lustre: 0.22, plat: [0, 0, 1] },
  );
  chaussure(s, w * 2.55, -len, shoe);
}
