// La Passe : le Pot-au-feu Suprême. Marmite de cuivre martelé, laiton, bouillon doré
// et tout le potager du Front ; l'os à moelle sert de massue.

import {
  boudin, boule, bruit, chaine, cloche, collier, couronne, degrade, disque, ecartAngle, fois, grain, nb,
  lisse, melange, nappe, reflet, rgb, tour, tube, visage, TAU, type RGB, type V3,
} from './patisserie-forme';
import type { Shape } from '../render/lowpoly';
import type { FaceOpts } from './face';

const LAITON = rgb('#d8a434');
const laiton = (t: number, a: number): RGB => melange(fois(LAITON, 0.75 + 0.25 * Math.sin(a)), [1, 0.94, 0.68], cloche(a - 2.2, 0.8) * 0.7 + 0.15 * bruit(t * 6, a));

/** Feuille large et plate le long d'une courbe. */
function feuille(s: Shape, pts: V3[], large: number, teinte: string, plat: V3, seg = 7): void {
  const c = rgb(teinte);
  tube(s, pts, (t) => [large * Math.sin(Math.PI * (0.15 + t * 0.82)), 0.018], nb(seg, 3), nb(6, 4), (_p, i) => fois(c, i === 0 ? 1.45 : i === 3 ? 0.7 : 1), { lustre: 0.35, plat });
}

function carotte(s: Shape, bas: V3, haut: V3, r: number): void {
  const mi: V3 = [(bas[0] + haut[0]) / 2 + 0.03, (bas[1] + haut[1]) / 2, (bas[2] + haut[2]) / 2];
  tube(s, [bas, mi, haut], (t) => {
    const k = r * (0.45 + 0.55 * t) * (t > 0.96 ? 0.6 : 1) * (1 - 0.07 * (Math.round(t * 10) % 3 === 0 ? 1 : 0));
    return [k, k];
  }, nb(10, 6), nb(8, 5), (_p, i, j) => reflet(fois(rgb('#e86a10'), Math.round((j - 1)) % 3 === 0 ? 0.74 : 1.04), (i / 8) * TAU, 0.7, 0.35), { lustre: 0.6 });
  for (const k of [-1, 0, 1]) feuille(s, [haut, [haut[0] + k * 0.12, haut[1] + 0.22, haut[2] + k * 0.08], [haut[0] + k * 0.3, haut[1] + 0.33 - Math.abs(k) * 0.05, haut[2] + k * 0.18]], 0.05, k ? '#4f9a2c' : '#78b83c', [0, 0, 1], 5);
}

function poireau(s: Shape, bas: V3, haut: V3): void {
  const d: V3 = [haut[0] - bas[0], haut[1] - bas[1], haut[2] - bas[2]];
  const p = (t: number): V3 => [bas[0] + d[0] * t, bas[1] + d[1] * t, bas[2] + d[2] * t];
  const fut = degrade([[0, '#e8e4c4'], [0.45, '#f0eed4'], [0.7, '#b8d478'], [1, '#4a8a28']]);
  tube(s, [p(0), p(0.5), p(1)], (t) => [0.14 - 0.02 * t, 0.14 - 0.02 * t], 7, 10, (_p, i, j) => fois(fut((j - 1) / 7), i % 2 ? 0.9 : 1.03), { lustre: 0.45 });
  for (const [u, w] of [[0.3, -0.12], [-0.26, 0.2], [0.02, 0.34], [-0.1, -0.3]] as const) {
    feuille(s, [p(0.85), [haut[0] + u * 0.45, haut[1] + 0.3, haut[2] + w * 0.45], [haut[0] + u * 1.3, haut[1] + 0.38 - Math.abs(u) * 0.3, haut[2] + w * 1.3]], 0.11, '#3c7a24', [w, 0, -u]);
  }
}

function navet(s: Shape, c: V3, r: number): void {
  const peau = degrade([[0, '#eee8d8'], [0.55, '#f2ece0'], [0.72, '#c878a8'], [1, '#7a2c68']]);
  boule(s, c, [r, r * 0.95, r], (a, v) => reflet(peau(v + 0.04 * bruit(a, v * 3)), a, v, 0.3), { seg: 12, rangs: 8, lustre: 0.5 });
  for (const k of [-1, 1]) feuille(s, [[c[0], c[1] + r * 0.85, c[2]], [c[0], c[1] + r * 1.5, c[2] + k * r * 0.3], [c[0] + 0.04, c[1] + r * 1.8, c[2] + k * r * 0.9]], 0.065, '#5a9a30', [1, 0, 0], 5);
}

/** Os à moelle : têtes à deux bosses, fût étroit et moelle tremblante au bout. */
function os(s: Shape, bas: V3, haut: V3, r: number): void {
  const d: V3 = [haut[0] - bas[0], haut[1] - bas[1], haut[2] - bas[2]];
  const p = (t: number): V3 => [bas[0] + d[0] * t, bas[1] + d[1] * t, bas[2] + d[2] * t];
  const ivoire = degrade([[0, '#d8c8a0'], [0.5, '#f4ecd6'], [1, '#e4d4ac']]);
  tube(s, [p(0.08), p(0.36), p(0.64), p(0.92)], (t) => {
    const k = r * [1.0, 0.7, 0.56, 0.54, 0.62, 0.82, 1.1][Math.round(t * 6)];
    return [k, k];
  }, 6, nb(10, 7), (_p, i, j) => reflet(fois(ivoire((j - 1) / 6), 1 + 0.05 * bruit(i, j)), (i / 10) * TAU, 0.7, 0.3), { lustre: 0.5 });
  const l = Math.hypot(...d);
  const c = p(1);
  for (const [t, k] of [[0.06, -1], [0.06, 1], [0.93, -1], [0.93, 1]] as const) {
    const q = p(t);
    boule(s, [q[0] + (d[1] / l) * r * 0.72 * k, q[1] - (d[0] / l) * r * 0.72 * k, q[2]], [r * 0.85, r * 0.8, r * 0.9], (a, v) => reflet(ivoire(v), a, v, 0.3), { seg: 9, rangs: 6, lustre: 0.5 });
  }
  boule(s, [c[0] + (d[0] / l) * r * 0.2, c[1] + (d[1] / l) * r * 0.2, c[2]], [r * 0.6, r * 0.5, r * 0.65], (a, v) => reflet(melange(rgb('#d89a54'), rgb('#f6d07a'), v + 0.2 * bruit(a, v * 5)), a, v, 0.6), { seg: 9, rangs: 5, lustre: 0.75 });
}

/** La massue, dans la main gauche. */
export function massue(s: Shape): void {
  os(s, [-0.02, -0.28, 0], [0.34, 0.9, 0], 0.17);
}

export function potAuFeu(s: Shape): FaceOpts {
  const cuivre = degrade([[0, '#2a1008'], [0.08, '#6a2a12'], [0.24, '#a84c22'], [0.55, '#cc6a30'], [0.82, '#e08a48'], [1, '#a04a20']]);
  // Cuivre martelé : facettes claires et sombres, traits de lumière verticaux.
  const coups = (a: number, y: number) => bruit(Math.round(a * 8), Math.round(y * 7) * 1.7, Math.round(a * 8 + y * 7) * 0.3);
  const vol = tour(s, {
    prof: [[0, 0.82, 0.82], [0.06, 1.0, 1.0], [0.28, 1.22, 1.22], [0.72, 1.31, 1.31], [1.3, 1.24, 1.24], [1.6, 1.17, 1.17], [1.73, 1.22, 1.22], [1.75, 0, 0]],
    seg: 48, rangs: 18, lustre: 0.8,
    relief: (a, y) => 1 + (y > 0.12 && y < 1.5 ? 0.008 * coups(a, y) : 0),
    teinte: (a, v, p) => {
      const c = fois(cuivre(v), 1 + 0.16 * coups(a, p[1]) * (1 - 0.6 * lisse(0.3, 0.9, Math.cos(a))));
      const trait = cloche(ecartAngle(a, -0.85), 0.11) * 0.75 + cloche(ecartAngle(a, -1.25), 0.06) * 0.45 + cloche(ecartAngle(a, 1.0), 0.18) * 0.35;
      return melange(c, [1, 0.86, 0.62], trait * lisse(0.08, 0.3, v) * (1 - lisse(0.88, 1, v)));
    },
  });
  // Rebord roulé et ceinture de laiton rivetée.
  const cercle = (y: number, e: number, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => vol.autour((i / n) * TAU, y, e));
  boudin(s, cercle(1.72, 0.015), () => 0.085, laiton, 40, 7, 0.84);
  boudin(s, cercle(1.5, 0.006), () => 0.036, laiton, 34, 5, 0.84);
  boudin(s, cercle(0.17, 0.0), () => 0.035, (t, a) => fois(laiton(t, a), 0.6), 26, 4, 0.84);
  for (let i = 0; i < 18; i++) {
    const p = vol.autour((i / 18) * TAU + 0.07, 1.61, 0.012);
    boule(s, p, [0.04, 0.04, 0.04], (_a, v) => melange(fois(LAITON, 0.7), [1, 0.95, 0.72], v * v), { seg: 6, rangs: 4, lustre: 0.84 });
  }
  // Grosses anses.
  for (const k of [-1, 1]) {
    tube(s, [[-0.36, 1.36, k * 1.2], [-0.24, 1.5, k * 1.55], [0, 1.54, k * 1.66], [0.24, 1.5, k * 1.55], [0.36, 1.36, k * 1.2]], () => [0.085, 0.085], nb(14, 8), nb(8, 6), (_p, i, j) => laiton(j * 0.3, (i / 8) * TAU), { lustre: 0.84, plat: [0, 1, 0] });
    for (const x of [-0.36, 0.36]) boule(s, [x, 1.36, k * 1.19], [0.14, 0.14, 0.09], (a, v) => laiton(v, a), { seg: 10, rangs: 5, lustre: 0.84 });
  }
  // Bouillon doré, avec ses yeux de graisse.
  const nl = nb(36, 16);
  nappe(s, nl, 6, (i, j) => {
    const a = (i / nl) * TAU;
    const r = [1.17, 1.05, 0.84, 0.6, 0.32, 0][j];
    return [Math.cos(a) * r, 1.745 + 0.035 * (j / 5) + 0.018 * Math.sin(a * 5 + j * 2) * (j && j < 5 ? 1 : 0), Math.sin(a) * r];
  }, (p, i, j) => {
    const oeil = lisse(0.45, 0.75, bruit(p[0] * 0.7, p[2] * 0.9, 3));
    const c = melange(melange(rgb('#8a4a08'), rgb('#e0a028'), lisse(0, 2, j)), rgb('#ffe08a'), oeil * 0.8);
    return reflet(c, (i / nl) * TAU, 0.7, 0.3);
  }, { boucle: true, lustre: 0.95, dedans: (p) => [p[0], 0, p[2]] });
  // Bulles.
  for (const [x, z, r] of [[0.75, -0.45, 0.1], [0.9, -0.2, 0.055], [0.62, 0.55, 0.12], [0.85, 0.3, 0.06], [0.2, -0.85, 0.085]] as const) {
    boule(s, [x, 1.77, z], [r, r * 0.85, r], (a, v) => reflet(melange(rgb('#c88618'), rgb('#ffe9a0'), v * v), a, v, 0.8), { seg: 10, rangs: 6, lustre: 0.95 });
  }
  // Le potager du Front.
  poireau(s, [-0.3, 1.55, -0.55], [-0.5, 2.55, -0.85]);
  poireau(s, [-0.55, 1.55, 0.15], [-0.8, 2.3, 0.2]);
  carotte(s, [0.25, 1.6, -0.6], [-0.15, 2.32, -0.95], 0.15);
  carotte(s, [0.05, 1.55, 0.7], [0.1, 2.3, 1.0], 0.14);
  carotte(s, [0.5, 1.68, 0.1], [0.95, 1.98, 0.3], 0.12);
  navet(s, [0.45, 1.88, -0.62], 0.24);
  navet(s, [-0.1, 1.9, 0.55], 0.2);
  // Quartier de chou frisé.
  const chou = degrade([[0, '#d8e4a0'], [0.45, '#9cc860'], [1, '#3f7a26']]);
  boule(s, [-0.35, 1.92, -0.15], [0.38, 0.34, 0.4], (a, v) => fois(chou(v + 0.1 * Math.sin(a * 7)), 1 - 0.16 * Math.abs(Math.sin(a * 9 + v * 7))), { seg: 18, rangs: 10, lustre: 0.25, relief: (a, v) => 1 + 0.09 * Math.sin(a * 9) * Math.sin(v * 16) });
  // Pommes de terre et oignon piqué d'un clou de girofle.
  for (const [x, z] of [[0.62, -0.2], [0.3, 0.45]] as const) {
    boule(s, [x, 1.8, z], [0.19, 0.14, 0.16], (a, v) => fois(rgb('#e8c468'), 0.8 + 0.3 * v - 0.3 * Math.max(0, bruit(a * 4, v * 9) - 0.5)), { seg: 10, rangs: 7, lustre: 0.35 });
  }
  boule(s, [0.2, 1.88, 0.05], [0.2, 0.2, 0.2], (a, v) => reflet(fois(rgb('#d89436'), 0.8 + 0.3 * v + 0.12 * Math.sin(a * 11)), a, v, 0.5), { seg: 14, rangs: 9, lustre: 0.8, relief: (_a, v) => 1 - 0.3 * lisse(0.85, 1, v) });
  grain(s, [0.33, 2.03, 0.02], 0.04, '#3a1a0a', 2);
  os(s, [-0.05, 1.55, -0.2], [0.02, 2.42, -0.32], 0.13);
  // Les trophées des caïds : la couronne du Saint-Honoré flotte, une cerise à côté.
  couronne(s, [0.78, 1.74, -0.72], 0.17);
  boule(s, [0.92, 1.83, 0.55], [0.11, 0.11, 0.11], (a, v) => reflet(melange(rgb('#5a040e'), rgb('#d01c30'), v), a, v, 0.8), { seg: 9, rangs: 6, lustre: 0.95 });
  // Le couvercle relevé derrière lui, comme une auréole de cuivre.
  disque(s, {
    cy: 2.2, seg: nb(40, 16), lustre: 0.8,
    prof: [[0, -1.32], [0.9, -1.3], [0.98, -1.2], [0.9, -1.12], [0.78, -1.14], [0.5, -1.04], [0.16, -0.98], [0, -0.98]],
    relief: () => 1,
    teinte: (a, k) => {
      const c = k === 1 || k === 2 || k === 3 ? LAITON : fois(rgb('#c4622c'), [1, 1, 1, 1, 0.72, 1.05, 1.15, 1.2][k]);
      return melange(c, [1, 0.88, 0.66], cloche(ecartAngle(a, 2.2), 0.25) * 0.6 + cloche(ecartAngle(a, -0.6), 0.2) * 0.3);
    },
  });
  boule(s, [-0.9, 2.2, 0], [0.12, 0.16, 0.16], (a, v) => laiton(v, a), { seg: 10, rangs: 6, lustre: 0.84 });
  chaine(s, collier(vol, 0.55, 0.2, 1.5, 0.06), 0.062, 16);
  return visage(vol, 1.12, 2.3, { brow: 'colere', mouth: 'dents', skinDark: '#2a0e06', lid: '#c0602c' });
}
