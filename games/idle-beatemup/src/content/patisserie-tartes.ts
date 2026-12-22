// Famille 10, les fonds de tarte : pâte cannelée, garnitures brillantes et meringue.

import {
  alea, beret, boudin, boule, bruit, casquette, chaine, degrade, disque, fois, grain, lisse,
  melange, nappe, nb, reflet, rgb, rosace, tour, tube, visage, cloche, TAU, type RGB, type V3,
} from './patisserie-forme';
import type { Shape } from '../render/lowpoly';
import type { FaceOpts } from './face';

const pate = degrade([[0, '#8a4a14'], [0.5, '#d09440'], [1, '#e9b866']]);

interface OptsTarte {
  R: number;
  d: number;
  cy?: number;
  /** Centre du disque en x. */
  cx?: number;
  cannelures?: number;
  creux?: number;
  seg?: number;
  /** Garniture : `t` de 0 (bord) à 1 (centre). */
  garniture: (a: number, t: number) => RGB;
  lustre?: number;
  croute?: (a: number) => RGB;
}

/** Fond de tarte debout : dos, flanc cannelé, rebord doré et garniture bombée. */
function fond(s: Shape, o: OptsTarte): number {
  const { R, d } = o;
  const x = o.cx ?? 0;
  const cy = o.cy ?? R;
  const n = o.cannelures ?? 16;
  const creux = o.creux ?? 0.045;
  const seg = o.seg ?? nb(n, 9) * 3;
  const cannele = (a: number) => 1 - creux * [0, 0.25, 1][Math.round((a / TAU) * seg) % 3];
  const croute = o.croute ?? ((a: number) => fois(pate(0.55 + 0.25 * bruit(a, 1)), 1));
  disque(s, {
    cy, seg,
    prof: [[0, x - d * 0.55], [R * 0.7, x - d * 0.55], [R * 0.93, x - d * 0.4], [R, x + d * 0.4], [R * 0.96, x + d * 0.62], [R * 0.86, x + d * 0.6], [R * 0.82, x + d * 0.42]],
    relief: (a, k) => (k >= 2 && k <= 4 ? cannele(a) : 1),
    teinte: (a, k) => {
      const c = croute(a);
      const ombre = [0.62, 0.72, 0.62, 0.9, 1.14, 0.95, 0.6][k];
      return fois(c, ombre * (k === 3 || k === 2 ? 0.86 + 0.28 * ((cannele(a) - 1 + creux) / (creux || 1)) : 1));
    },
  });
  disque(s, {
    cy, seg, lustre: o.lustre ?? 0.8,
    prof: [[R * 0.85, x + d * 0.42], [R * 0.66, x + d * 0.58], [R * 0.36, x + d * 0.65], [0, x + d * 0.66]],
    teinte: (a, k) => {
      const c = o.garniture(a, k / 3);
      // Reflet en croissant, vers le haut.
      return melange(c, [1, 0.95, 0.85], k === 1 ? cloche(a - 2.2, 0.35) * 0.45 * (o.lustre ?? 0.8) : 0);
    },
  });
  return x + d * 0.66;
}

/** Lamelle de fraise en cœur, pointe vers l'extérieur : liseré rouge, cœur pâle. */
function fraise(s: Shape, x: number, cy: number, r: number, t: number, angle: number): void {
  const uy = Math.sin(angle);
  const uz = Math.cos(angle);
  const n = 12;
  const coeur: [number, number][] = [[1.45, 0], [0.75, 0.6], [0.05, 0.9], [-0.6, 0.85], [-0.95, 0.5], [-0.82, 0.18], [-0.66, 0], [-0.82, -0.18], [-0.95, -0.5], [-0.6, -0.85], [0.05, -0.9], [0.75, -0.6]];
  nappe(s, n, 4, (i, j) => {
    const k = [1, 0.96, 0.62, 0][j];
    const u = (coeur[i][0] * k) * t;
    const v = (coeur[i][1] * k) * t;
    return [x + [0, 0.028, 0.034, 0.034][j], cy + uy * (r + u) + uz * v, uz * (r + u) - uy * v];
  }, (_p, i, j) => (j < 2 ? rgb(j ? '#e8242c' : '#8c0814') : j === 2 ? rgb(i % 2 ? '#f47a6c' : '#ee4a44') : rgb('#fbd8c0')), { boucle: true, lustre: 0.75, dedans: (p) => [p[0] - 1, p[1], p[2]] });
}

/** Bandeau de tissu tendu en travers du front d'un disque, noué sur le côté. */
function sangle(s: Shape, x: number, y: number, demi: number, color: string): void {
  const c = rgb(color);
  const pts: V3[] = [[x - 0.09, y - 0.02, demi * 1.04], [x + 0.01, y, demi * 0.6], [x + 0.03, y + 0.012, 0], [x + 0.01, y, -demi * 0.6], [x - 0.07, y - 0.02, -demi * 1.04]];
  tube(s, pts, () => [0.038, 0.014], nb(10, 6), 6, (_p, i) => fois(c, 0.75 + 0.45 * cloche(i - 2, 2)), { lustre: 0.1, plat: [0, 1, 0] });
  const n = pts[4];
  boule(s, n, [0.05, 0.048, 0.045], () => c, { seg: 7, rangs: 4, lustre: 0.1 });
  for (const k of [0, 1]) tube(s, [n, [n[0] - 0.04, n[1] - 0.04 - k * 0.04, n[2] - 0.07], [n[0] - 0.07, n[1] - 0.15 - k * 0.05, n[2] - 0.09 - k * 0.03]], (t) => [0.018 + t * 0.022, 0.007], 4, 5, fois(c, 1.15), { lustre: 0.1, plat: [1, 0, 0] });
}

export function tartelette(s: Shape): FaceOpts {
  const R = 0.34;
  const x = fond(s, { R, d: 0.2, cannelures: 14, garniture: (a, t) => melange(rgb('#8f0c18'), rgb('#d92a2c'), t * 0.7 + 0.2 * bruit(a, t * 3)) });
  for (const [i, a] of [0.12, 0.85, 1.57, 2.29, 3.02, 3.85, 4.71, 5.57].entries()) {
    fraise(s, x - 0.035 + (i % 2) * 0.008, R, 0.23, 0.078, a);
  }
  sangle(s, x + 0.01, R + 0.165, R, '#34488c');
  return { x: x + 0.01, y: 0.35, spread: 0.064, size: 0.9, brow: 'colere', mouth: 'rictus', lid: '#c0222a' };
}

export function tarteFine(s: Shape): FaceOpts {
  const R = 0.3;
  const x = fond(s, { R, d: 0.1, cannelures: 16, creux: 0.02, garniture: (a, t) => melange(rgb('#b86a18'), rgb('#eec266'), t + 0.15 * bruit(a, t)), lustre: 0.6 });
  // Rosace de lamelles de pomme, liseré de peau rouge.
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * TAU;
    const p = (da: number, r: number, e: number): V3 => [x - 0.012 + e, R + Math.sin(a + da) * r, Math.cos(a + da) * r];
    tube(s, [p(-0.3, 0.15, 0), p(0.02, 0.215, 0.018), p(0.38, 0.185, 0.028)], (t) => {
      const k = Math.sin(Math.PI * (0.12 + t * 0.76));
      return [0.042 * k, 0.016 * k];
    }, nb(5, 3), nb(6, 5), (_p, k) => (k === 0 || k === 1 || k === 5 ? rgb(i % 2 ? '#c4301e' : '#d8581e') : melange(rgb('#f6e09a'), rgb('#b4661a'), k === 3 ? 0.6 : 0.05)), { lustre: 0.55, plat: [0, Math.sin(a), Math.cos(a)] });
  }
  casquette(s, [0, 2 * R - 0.02, 0], 0.11, '#3f8a2e');
  return { x: x + 0.02, y: 0.33, spread: 0.058, size: 0.76, brow: 'sournois', mouth: 'dents', lid: '#e8b860' };
}

export function citronMeringuee(s: Shape): FaceOpts {
  const R = 0.38;
  const x = fond(s, { R, d: 0.22, cannelures: 16, garniture: (a, t) => melange(rgb('#e8a80c'), rgb('#ffe04a'), t * 0.8 + 0.2 * bruit(a, t * 4)) });
  // Pics de meringue passés au chalumeau.
  const meringue = degrade([[0, '#fbeecb'], [0.66, '#fffbee'], [0.86, '#f6d48c'], [1, '#c87818']]);
  for (let i = 0; i < 9; i++) {
    const a = 0.25 + (i / 8) * (Math.PI - 0.5);
    const h = 0.15 + (i % 2) * 0.05;
    rosace(s, [x - 0.04, R + Math.sin(a) * (R - 0.05), Math.cos(a) * (R - 0.05)], 0.088, h, meringue, { axe: [0.8, Math.sin(a), Math.cos(a)], seg: 10, rangs: 4, dents: 5, vrille: 1.6, lustre: 0.55 });
  }
  // Demi-tranche de citron plantée sur le côté.
  for (const [r, ep, col] of [[0.14, 0.02, '#f0c010'], [0.115, 0.024, '#fbf1b0'], [0.095, 0.028, '#ffe34a']] as const) {
    nappe(s, 9, 3, (i, j) => {
      const b = -0.5 + (i / 8) * Math.PI;
      const k = j === 0 ? 0 : r;
      return [x - 0.04 + (j === 2 ? -ep : ep), 0.19 - Math.sin(b) * k * 0.4 + Math.cos(b) * k * 0.8, -0.33 - Math.sin(b) * k];
    }, (_p, i, j) => fois(rgb(col), j && i % 2 ? 0.92 : 1), { double: true, lustre: 0.7 });
  }
  beret(s, [-0.04, 2 * R + 0.02, 0.04], 0.13, '#3a4a86');
  return { x: x + 0.01, y: 0.4, spread: 0.07, size: 0.9, brow: 'colere', mouth: 'moue', lid: '#eab818' };
}

export function tarteTatin(s: Shape): FaceOpts {
  const R = 0.725;
  const x = fond(s, {
    R, d: 0.3, cannelures: 18, creux: 0.03,
    garniture: (a, t) => melange(rgb('#3c1402'), rgb('#8a3a06'), t + 0.2 * bruit(a, t * 5)), lustre: 0.95,
  });
  const caramel = degrade([[0, '#5a2004'], [0.35, '#a44c08'], [0.7, '#e08c1c'], [1, '#f4bc50']]);
  // Quartiers de pommes caramélisées, serrés en couronne.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + 0.35;
    const p = (da: number, r: number, e: number): V3 => [x - 0.05 + e, R + Math.sin(a + da) * r, Math.cos(a + da) * r];
    tube(s, [p(-0.36, 0.47, 0), p(0, 0.535, 0.075), p(0.36, 0.49, 0.02)], (t) => {
      const k = Math.sin(Math.PI * (0.14 + t * 0.72)) ** 0.6;
      return [0.125 * k, 0.095 * k];
    }, nb(8, 5), nb(10, 6), (_p, k, j) => {
      const c = fois(caramel(0.45 + 0.4 * cloche(k - 2, 1.6) - 0.3 * cloche(j - 7, 2)), 0.92 + (i % 3) * 0.08);
      return melange(c, [1, 0.9, 0.66], k === 2 && (j === 3 || j === 4) ? 0.55 : 0);
    }, { lustre: 0.95, plat: [0, Math.sin(a), Math.cos(a)] });
  }
  // La pomme du milieu porte le visage.
  disque(s, {
    cy: R, prof: [[0.37, x - 0.03], [0.34, x + 0.05], [0.22, x + 0.085], [0, x + 0.095]], seg: 28, lustre: 0.9,
    teinte: (a, k) => melange(caramel([0.3, 0.68, 0.8, 0.84][k] + 0.05 * bruit(a, k)), [1, 0.9, 0.66], k === 1 ? cloche(a - 2.3, 0.3) * 0.6 : 0),
  });
  // Caramel qui s'égoutte.
  for (const [a, l] of [[4.25, 0.16], [4.95, 0.11], [5.35, 0.2]] as const) {
    const p: V3 = [x - 0.06, R + Math.sin(a) * R * 0.93, Math.cos(a) * R * 0.93];
    boudin(s, [[p[0], p[1] + 0.07, p[2]], [p[0] + 0.02, p[1] - l * 0.4, p[2]], [p[0] + 0.02, p[1] - l, p[2]]], (t) => 0.024 + 0.022 * lisse(0.5, 0.85, t), (t, b) => reflet(caramel(0.45), b, t, 0.5), 5, 6, 0.95);
  }
  chaine(s, Array.from({ length: 9 }, (_, i): V3 => {
    const a = Math.PI * (1.1 + (i / 8) * 0.8);
    return [x + 0.1, R + Math.sin(a) * 0.55, Math.cos(a) * 0.55];
  }), 0.034, 12);
  return { x: x + 0.105, y: 0.82, spread: 0.12, size: 1.6, brow: 'colere', mouth: 'dents', lid: '#c86c10' };
}

const sable = (a: number, v: number): RGB => fois(melange(rgb('#e8bc72'), rgb('#f4d79a'), 0.5 + 0.5 * bruit(a * 2, v * 3)), 1);

export function pateSablee(s: Shape): FaceOpts {
  const R = 0.425;
  const x = fond(s, { R, d: 0.22, cannelures: 14, creux: 0.09, lustre: 0.05, croute: (a) => sable(a, 2), garniture: (a, t) => fois(sable(a, t * 3), 0.92 + 0.12 * t) });
  // Trous piqués à la fourchette et cassonade.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.2;
    boule(s, [x - 0.025, R + Math.sin(a) * 0.29, Math.cos(a) * 0.29], [0.014, 0.022, 0.022], () => rgb('#8a5a22'), { seg: 6, rangs: 3, lustre: 0 });
  }
  for (let i = 0; i < 22; i++) {
    const a = alea(i) * TAU;
    const r = 0.2 + alea(i + 9) * 0.2;
    grain(s, [x + 0.01 - r * 0.08, R + Math.sin(a) * r, Math.cos(a) * r], 0.014, i % 3 ? '#fbeec4' : '#a8702c', i, 0.4);
  }
  beret(s, [-0.02, 2 * R - 0.02, 0], 0.18, '#7a4a2a');
  return { x: x + 0.012, y: 0.46, spread: 0.08, size: 1.05, brow: 'blase', mouth: 'moue', lid: '#e6bd76' };
}

/** Bouclier : un sablé rond à cœur de confiture. */
export function biscuit(s: Shape): void {
  const x = fond(s, { R: 0.24, d: 0.08, cx: 0.12, cy: -0.07, cannelures: 8, seg: 24, creux: 0.09, lustre: 0.05, croute: (a) => sable(a, 1), garniture: (a, t) => (t > 0.5 ? rgb('#b8182a') : sable(a, t * 3)) });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    grain(s, [x, -0.07 + Math.sin(a) * 0.15, Math.cos(a) * 0.15], 0.022, '#8a5a22', i, 0);
  }
}

export function mamieClafoutis(s: Shape): FaceOpts {
  // Le plat de grès à filets bleus.
  const plat = tour(s, {
    prof: [[0, 0.9, 0.9], [0.05, 1.04, 1.04], [0.52, 1.14, 1.14], [0.57, 1.22, 1.22], [0.65, 1.2, 1.2], [0.68, 1.08, 1.08], [0.69, 0, 0]],
    seg: 48, rangs: 13, lustre: 0.75,
    relief: (a, y) => 1 - (y < 0.5 ? 0.025 * Math.abs(Math.sin(a * 16)) : 0),
    teinte: (a, _v, p) => {
      const bleu = Math.abs(p[1] - 0.17) < 0.05 || (p[1] > 0.54 && p[1] < 0.67);
      return reflet(fois(rgb(bleu ? '#3a5c96' : '#e6dcc2'), 0.72 + 0.36 * p[1] + 0.05 * bruit(a, p[1])), a, p[1] * 1.3, 0.35, [1, 0.98, 0.95]);
    },
  });
  const dore = degrade([[0, '#c8862a'], [0.3, '#eec060'], [0.62, '#f2cc6c'], [0.82, '#c8761c'], [1, '#e8b050']]);
  const vol = tour(s, {
    prof: [[0.62, 1.04, 1.04], [0.75, 1.09, 1.09], [1.2, 1.07, 1.07], [1.38, 0.98, 0.98], [1.5, 0.72, 0.72], [1.54, 0, 0]],
    seg: 40, rangs: 12, lustre: 0.3,
    relief: (a, y) => 1 + 0.025 * Math.sin(a * 7 + y * 5) * Math.sin(y * 9),
    teinte: (a, v) => fois(dore(v + 0.05 * bruit(a, v * 3)), 1 + 0.1 * bruit(a * 1.7, v * 6)),
  });
  // Cerises enfoncées dans l'appareil, queues en l'air.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const r = i % 3 === 0 ? 0.35 : 0.68;
    const p: V3 = [Math.cos(a) * r, 1.54 - r * r * 0.1, Math.sin(a) * r];
    boule(s, p, [0.14, 0.12, 0.14], (b, v) => reflet(melange(rgb('#5a040e'), rgb('#c01428'), v), b, v, 0.75), { seg: 10, rangs: 6, lustre: 0.95 });
    if (i % 2 === 0) boudin(s, [[p[0], p[1] + 0.1, p[2]], [p[0] + 0.02, p[1] + 0.24, p[2]], [p[0] + 0.1, p[1] + 0.33, p[2] + 0.03]], () => 0.014, () => rgb('#5a6a1e'), 5, 4);
  }
  for (let i = 0; i < 30; i++) {
    const a = alea(i) * TAU;
    const y = 1.36 + alea(i + 3) * 0.15;
    grain(s, vol.autour(a, y, 0.01), 0.018, '#fbf6e8', i, 0);
  }
  // Châle bleu en pointe, à franges, noué sur le devant.
  const laine = rgb('#4f6296');
  nappe(s, 15, 6, (i, j) => {
    const v = j / 5;
    const a = (i / 14 - 0.5) * 2.7 * (1 - v * 0.96);
    return plat.autour(a, 0.66 - v * 0.55 - 0.02 * Math.sin(i * 2), 0.04 - 0.012 * (i % 2));
  }, (_p, i, j) => fois(laine, (i % 2 ? 0.85 : 1.08) * (j === 4 ? 1.5 : 1)), { lustre: 0.05, double: true, dedans: (p) => [0, p[1], 0] });
  boudin(s, Array.from({ length: 33 }, (_, i): V3 => plat.autour((i / 32) * TAU, 0.66 + 0.015 * Math.sin(i * 1.7), 0.05)), (t) => 0.05 + 0.008 * Math.sin(t * 200), (t) => fois(laine, 0.95 + 0.15 * Math.sin(t * 130)), 40, 6, 0.05);
  boule(s, plat.autour(0, 0.62, 0.08), [0.09, 0.1, 0.12], (_a, v) => fois(rgb('#d8b040'), 0.7 + 0.4 * v), { seg: 9, rangs: 5, lustre: 0.84 });
  // Chignon gris torsadé et aiguilles à tricoter.
  const c: V3 = [-0.25, 1.72, 0.08];
  boule(s, c, [0.46, 0.34, 0.46], (a, v) => fois(rgb('#c9c4c2'), 0.7 + 0.3 * v + 0.14 * Math.sin(a * 6 + v * 14)), { seg: 16, rangs: 10, lustre: 0.45, relief: (a, v) => 1 + 0.06 * Math.sin(a * 6 + v * 14) });
  for (const k of [-1, 1]) {
    boudin(s, [[c[0], c[1] - 0.06, c[2] - k * 0.55], [c[0], c[1] + 0.12, c[2]], [c[0], c[1] + 0.3, c[2] + k * 0.55]], () => 0.022, () => rgb('#8a4a20'), 4, 5, 0.6);
    boule(s, [c[0], c[1] + 0.3, c[2] + k * 0.55], [0.05, 0.05, 0.05], () => rgb('#c8243c'), { seg: 6, rangs: 4, lustre: 0.9 });
  }
  const f = visage(vol, 0.98, 1.55, { brow: 'sournois', lid: '#e4ac4a' });
  // Lunettes rondes cerclées d'or.
  const or = rgb('#d8a834');
  for (const k of [-1, 1]) {
    boudin(s, Array.from({ length: 13 }, (_, i): V3 => {
      const a = (i / 12) * TAU;
      return [f.x + 0.075, f.y + Math.sin(a) * 0.125, k * (f.spread + 0.015) + Math.cos(a) * 0.125];
    }), () => 0.016, (t) => melange(or, [1, 0.95, 0.7], cloche(t - 0.3, 0.1)), 16, 5, 0.84);
    boudin(s, [[f.x + 0.075, f.y, k * (f.spread + 0.14)], vol.autour(k * 0.5, f.y + 0.03, 0.03), vol.autour(k * 1.05, f.y, 0.01)], () => 0.014, () => or, 5, 4, 0.84);
  }
  boudin(s, [[f.x + 0.075, f.y + 0.06, -f.spread * 0.4], [f.x + 0.09, f.y + 0.09, 0], [f.x + 0.075, f.y + 0.06, f.spread * 0.4]], () => 0.014, () => or, 4, 4, 0.84);
  return f;
}
