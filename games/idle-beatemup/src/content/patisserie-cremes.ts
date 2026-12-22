// Famille 11, les tremblants : flans luisants, porcelaine, verre, meringue et biscuits.

import {
  alea, bandeau, boudin, boule, bruit, casquette, chaine, cloche, collier, coulures, degrade, fois, grain, nb,
  lisse, melange, nappage, nappe, reflet, rgb, rosace, tour, tube, visage, TAU, type RGB, type V3, type Volume,
} from './patisserie-forme';
import type { Shape } from '../render/lowpoly';
import type { FaceOpts } from './face';

const creme = (v: number): RGB => melange(rgb('#d3bd8c'), rgb('#f2e7c6'), v);
const caramel = (a: number, v: number): RGB => reflet(melange(rgb('#5a2202'), rgb('#c46a0c'), v * 0.8 + 0.2 * bruit(a, v * 3)), a, v, 0.65);
const porcelaine = (a: number, v: number, c = '#e9e3d6'): RGB => reflet(fois(rgb(c), 0.9 + 0.2 * v), a, v, 0.45, [1, 0.99, 0.96]);

/** Flaque ou liseré brillant posé à plat autour d'un pied. */
function flaque(s: Shape, r: number, teinte: (a: number, v: number) => RGB, seg = 20): void {
  nappe(s, seg, 3, (i, j) => {
    const a = (i / seg) * TAU;
    const k = r * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7)) * [1, 0.88, 0.5][j];
    return [Math.cos(a) * k, [0.004, 0.028, 0.03][j], Math.sin(a) * k];
  }, (_p, i, j) => teinte((i / seg) * TAU, j / 2), { boucle: true, lustre: 0.95, dedans: (p) => [p[0], p[1] - 0.2, p[2]] });
}

export function cremeCaramel(s: Shape): FaceOpts {
  const flan = degrade([[0, '#d9962a'], [0.25, '#f0c048'], [0.7, '#fbdc74'], [1, '#f4cc58']]);
  const vol = tour(s, {
    prof: [[0, 0.3, 0.3], [0.04, 0.32, 0.32], [0.2, 0.29, 0.29], [0.47, 0.235, 0.235], [0.54, 0.21, 0.21], [0.56, 0, 0]],
    seg: 22, rangs: 9, lustre: 0.7,
    teinte: (a, v) => reflet(melange(flan(v), rgb('#8a5a1a'), Math.max(0, bruit(a * 4, v * 11) - 0.62)), a, v, 0.35),
  });
  nappage(s, vol, { bord: coulures(0.46, [[-1.5, 0.27, 0.15], [-0.75, 0.06, 0.14], [1.05, 0.14, 0.17], [2.3, 0.3, 0.2]]), teinte: caramel, seg: 28, rangs: 5, e: 0.016 });
  flaque(s, 0.39, (a, v) => caramel(a, 0.35 + v * 0.3));
  bandeau(s, vol, 0.415, 0.065, '#2c2830');
  return visage(vol, 0.26, 0.82, { lid: '#efc04c' });
}

export function mousseChocolat(s: Shape): FaceOpts {
  // Verrine : la mousse vue à travers le verre, fond épais et reflets.
  const mousse = degrade([[0, '#b8c4c8'], [0.07, '#3a1a0e'], [0.3, '#7a4024'], [0.75, '#a5623a'], [0.82, '#5a2a16'], [1, '#d8e0e2']]);
  const vol = tour(s, {
    prof: [[0, 0.14, 0.14], [0.03, 0.17, 0.17], [0.18, 0.18, 0.18], [0.32, 0.21, 0.21], [0.355, 0.215, 0.215], [0.36, 0, 0]],
    seg: 22, rangs: 11, lustre: 0.95,
    teinte: (a, v) => {
      const bulle = Math.max(0, bruit(a * 5, v * 13) - 0.55) * 0.5;
      return reflet(melange(mousse(v), rgb('#c89470'), v > 0.15 && v < 0.75 ? bulle : 0), a, v, 0.8, [0.93, 0.97, 1]);
    },
  });
  boudin(s, Array.from({ length: 19 }, (_, i): V3 => vol.autour((i / 18) * TAU, 0.355, 0.004)), () => 0.014, (_t, a) => melange(rgb('#a8bcc4'), rgb('#ffffff'), 0.5 + 0.5 * Math.sin(a)), 22, 4, 0.95);
  rosace(s, [0, 0.33, 0], 0.2, 0.27, (v) => melange(rgb('#4a2010'), rgb('#9a5834'), v), { seg: 20, rangs: 6, dents: 7, vrille: 2.4 });
  // Copeaux de chocolat.
  for (const [a, y, inc] of [[-2.2, 0.42, 0.5], [1.4, 0.44, -0.4], [2.8, 0.4, 0.2]] as const) {
    const p: V3 = [Math.cos(a) * 0.13, y, Math.sin(a) * 0.13];
    tube(s, [p, [p[0] * 1.5, y + 0.09, p[2] * 1.5 + inc * 0.05], [p[0] * 1.3, y + 0.17, p[2] * 1.3]], (t) => [0.035 * (1 - t * 0.7), 0.008], 5, 5, (_p, i) => fois(rgb('#3a1608'), i === 1 ? 1.7 : 1), { lustre: 0.8, plat: [0, 0, 1] });
  }
  casquette(s, [0, 0.54, 0], 0.11, '#e6e0d4', '#c0301c');
  return visage(vol, 0.2, 0.76, { brow: 'sournois', mouth: 'dents', skinDark: '#120804', lid: '#8a4c2c' });
}

export function ileFlottante(s: Shape): FaceOpts {
  const vol = tour(s, {
    prof: [[0, 0.21, 0.21], [0.035, 0.24, 0.24], [0.045, 0.2, 0.2], [0.09, 0.3, 0.3], [0.2, 0.37, 0.37], [0.3, 0.39, 0.39], [0.33, 0.4, 0.4], [0.34, 0.37, 0.37], [0.342, 0, 0]],
    seg: 28, rangs: 12, lustre: 0.72,
    teinte: (a, _v, p) => (p[1] > 0.342 - 0.001 || p[1] < 0.02 ? porcelaine(a, 0.5) : p[1] > 0.29 && p[1] < 0.335 ? porcelaine(a, p[1] * 2.4, '#27608c') : porcelaine(a, p[1] * 2.8)),
  });
  // Crème anglaise.
  nappe(s, 24, 3, (i, j) => {
    const a = (i / 24) * TAU;
    const r = [0.372, 0.28, 0][j];
    return [Math.cos(a) * r, [0.337, 0.355, 0.36][j], Math.sin(a) * r];
  }, (_p, i, j) => reflet(melange(rgb('#e0a82c'), rgb('#f8d666'), j / 2), (i / 24) * TAU, 0.7, 0.4), { boucle: true, lustre: 0.95, dedans: (p) => [p[0], 0, p[2]] });
  // L'île : blancs en neige bosselés, dorés sur les crêtes.
  boule(s, [-0.03, 0.47, 0], [0.26, 0.19, 0.27], (a, v) => melange(melange(rgb('#cbbd9e'), rgb('#f3ecdc'), lisse(0.05, 0.65, v)), rgb('#e2b86a'), Math.max(0, bruit(a * 2, v * 6) - 0.45) * 1.3), { seg: 18, rangs: 11, lustre: 0.25, relief: (a, v) => 1 + 0.09 * Math.sin(a * 5 + v * 11) * Math.sin(v * 8 + 1) });
  rosace(s, [-0.03, 0.63, 0], 0.085, 0.13, (v) => melange(rgb('#f3ecdc'), rgb('#c89038'), lisse(0.55, 1, v)), { seg: 10, rangs: 4, dents: 5 });
  // Filets de caramel.
  for (const k of [-1, 1]) {
    boudin(s, Array.from({ length: 7 }, (_, i): V3 => {
      const u = i / 3 - 1;
      const z = u * 0.23;
      return [-0.03 + k * 0.08 + (i % 2 ? 0.05 : -0.04), 0.49 + 0.19 * Math.sqrt(Math.max(0, 1 - (z / 0.27) ** 2 - 0.12)), z];
    }), () => 0.011, (t) => caramel(t * 6, 0.7), 16, 4, 0.95);
  }
  return visage(vol, 0.19, 0.78, { mouth: 'moue', lid: '#e6e0d2' });
}

/** Ramequin cannelé en porcelaine avec son rebord. */
function ramequin(s: Shape, r: number, h: number, n: number, seg: number, bande?: [number, number, string]): Volume {
  return tour(s, {
    prof: [[0, r * 0.86, r * 0.86], [h * 0.06, r * 0.94, r * 0.94], [h * 0.82, r, r], [h * 0.88, r * 1.07, r * 1.07], [h * 0.97, r * 1.06, r * 1.06], [h, r * 0.95, r * 0.95], [h + 0.003, 0, 0]],
    seg, rangs: 12, lustre: 0.7,
    relief: (a, y) => 1 - (y < h * 0.78 ? 0.035 * Math.abs(Math.sin(a * n)) * (1 - 0.7 * lisse(0.8, 0.95, Math.cos(a))) : 0),
    teinte: (a, v, p) => (bande && p[1] > bande[0] && p[1] < bande[1] ? porcelaine(a, v, bande[2]) : fois(porcelaine(a, v), 1 - 0.14 * Math.abs(Math.cos(a * n)) ** 8)),
  });
}

export function cremeBrulee(s: Shape): FaceOpts {
  const vol = ramequin(s, 0.69, 0.95, 14, 42);
  // La carapace : sucre brûlé au chalumeau, fendu.
  const brule = degrade([[0, '#f4d878'], [0.12, '#d8860e'], [0.55, '#e89c1c'], [1, '#c86c08']]);
  const croute = tour(s, {
    prof: [[0.93, 0.66, 0.66], [0.98, 0.665, 0.665], [1.05, 0.55, 0.55], [1.1, 0.34, 0.34], [1.13, 0, 0]],
    seg: 36, rangs: 8, lustre: 0.95,
    teinte: (a, v) => {
      const tache = lisse(0.15, 0.6, bruit(a * 1.3, v * 3.7, 2));
      return reflet(melange(brule(v), rgb('#3c1402'), tache), a, v, 0.7);
    },
  });
  // Fissures où l'on voit la crème.
  for (const chemin of [[[-1.5, 0.965], [-1.1, 1.04], [-1.3, 1.08], [-0.8, 1.115]], [[1.6, 0.96], [1.3, 1.05], [1.7, 1.1], [1.1, 1.12]], [[-0.1, 0.99], [0.35, 1.06], [0.1, 1.11]]] as [number, number][][]) {
    boudin(s, chemin.map(([a, y]) => croute.autour(a, y, 0.006)), (t) => 0.013 * (1 - t * 0.6), () => rgb('#e8b83c'), 8, 4, 0.6);
  }
  // Éclats de caramel dressés.
  for (const [x, z, h, inc] of [[-0.18, -0.2, 0.34, -0.08], [-0.28, 0.14, 0.42, 0.06], [-0.05, 0.3, 0.24, 0.12]] as const) {
    nappe(s, 3, 3, (i, j) => [x + (j === 1 ? (i - 1) * 0.015 : 0) - i * 0.03, 1.06 + [0, h * 0.45, h][j], z + (i - 1) * 0.1 * [1, 0.85, 0.05][j] + inc * j * 0.5], (_p, i, j) => melange(rgb('#a04404'), rgb('#ffc84a'), j / 2 + (i === 1 ? 0.2 : 0)), { double: true, lustre: 0.95, dedans: (p) => [p[0] - 0.3, p[1], p[2]] });
  }
  chaine(s, collier(vol, 0.36, 0.1, 1.55, 0.05), 0.036, 13);
  return visage(vol, 0.62, 1.55, { mouth: 'dents', lid: '#e6e0d2' });
}

export function souffle(s: Shape): FaceOpts {
  const vol = ramequin(s, 0.33, 0.5, 9, 27, [0.36, 0.43, '#2c5a92']);
  const gonfle = degrade([[0, '#f6da8a'], [0.2, '#f9e4a0'], [0.3, '#dc9c38'], [0.62, '#e8ae48'], [0.85, '#b8661a'], [1, '#d28a2c']]);
  const d = tour(s, {
    prof: [[0.47, 0.3, 0.3], [0.54, 0.33, 0.33], [0.62, 0.385, 0.385], [0.74, 0.38, 0.38], [0.86, 0.31, 0.31], [0.93, 0.17, 0.17], [0.95, 0, 0]],
    seg: 24, rangs: 12, lustre: 0.2,
    relief: (a, y) => 1 + 0.045 * Math.sin(a * 4 + y * 9) * lisse(0.55, 0.65, y) - 0.06 * cloche(y - 0.56, 0.025),
    teinte: (a, v) => fois(gonfle(v + 0.06 * bruit(a, v * 4)), 1 + 0.1 * bruit(a * 2.3, v * 7)),
  });
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4;
    const y = 0.82 + alea(i) * 0.11;
    grain(s, d.autour(a, y, 0.008), 0.016, '#fbf6e8', i, 0);
  }
  return visage(vol, 0.23, 0.82, { brow: 'blase', mouth: 'moue', lid: '#e6e0d2' });
}

/** Fraise ou framboise posée sur un dessert. */
function fruit(s: Shape, p: V3, r: number, i: number): void {
  if (i % 2) {
    boule(s, p, [r, r, r], (a, v) => fois(rgb('#c81c48'), 0.65 + 0.5 * v + 0.16 * Math.sin(a * 6) * Math.sin(v * 15)), { seg: 12, rangs: 7, lustre: 0.75, relief: (a, v) => 1 + 0.12 * Math.abs(Math.sin(a * 6) * Math.sin(v * 15)) });
  } else {
    boule(s, p, [r, r * 1.25, r], (a, v) => reflet(melange(rgb('#e83a30'), rgb('#9c0a18'), 1 - v), a, v, 0.55), { seg: 10, rangs: 6, lustre: 0.85, relief: (_a, v) => 0.45 + 0.75 * Math.sin(Math.min(1, v * 0.85 + 0.12) * Math.PI * 0.6) });
    for (let k = 0; k < 5; k++) grain(s, [p[0] + Math.cos(k * 1.3 - 2) * r * 0.9, p[1] + (alea(i + k) - 0.3) * r, p[2] + Math.sin(k * 1.3 - 2) * r * 0.9], r * 0.1, '#f1cf55', k);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6 + i;
      tube(s, [[p[0], p[1] + r * 1.2, p[2]], [p[0] + Math.cos(a) * r * 0.6, p[1] + r * 1.4, p[2] + Math.sin(a) * r * 0.6], [p[0] + Math.cos(a) * r, p[1] + r * 1.2, p[2] + Math.sin(a) * r]], (t) => [r * 0.22 * (1 - t), r * 0.05], 3, 4, rgb('#3f8a2a'), { lustre: 0.4, plat: [0, 1, 0] });
    }
  }
}

export function ladyCharlotte(s: Shape): FaceOpts {
  // Bavarois aux fruits rouges.
  const rose = degrade([[0, '#d9a890'], [0.3, '#eec0ac'], [0.68, '#e8859a'], [1, '#c83860']]);
  const vol = tour(s, {
    prof: [[0, 0.95, 0.95], [0.06, 1.02, 1.02], [0.9, 1.04, 1.04], [1.62, 1.0, 1.0], [1.74, 0.9, 0.9], [1.76, 0, 0]],
    seg: 40, rangs: 12, lustre: 0.65,
    teinte: (a, v) => reflet(melange(rose(v + 0.04 * bruit(a, v * 4)), rgb('#f6e4cc'), cloche(v - 0.2, 0.025)), a, v, 0.3),
  });
  // Garde de biscuits cuillère, sucrés et dorés.
  const fingers: number[] = [];
  for (let a = 0.92; a < TAU - 0.9; a += 0.335) fingers.push(a);
  fingers.forEach((a, i) => {
    const h = 1.98 + 0.08 * Math.sin(i * 2.2);
    const p = (y: number, r: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
    tube(s, [p(0.04, 1.1), p(h * 0.33, 1.14), p(h * 0.66, 1.14), p(h, 1.12)], (t) => {
      const k = [0.8, 0.98, 1, 0.92, 0.9, 0.96, 1.08, 1.02, 0.72][Math.round(t * 8)];
      return [0.18 * k, 0.1 * k];
    }, nb(8, 6), nb(8, 6), (q, j, k) => {
      const sucre = Math.max(0, bruit(q[1] * 4 + i, j * 1.3, k) - 0.35) * 1.4;
      const c = fois(rgb(k < 2 || k > nb(8, 6) - 2 ? '#c4862c' : '#f2cc7c'), 0.88 + 0.2 * (q[1] / 2) + (i % 2) * 0.05);
      return melange(c, rgb('#f8ecc8'), sucre);
    }, { lustre: 0.15, plat: [-Math.sin(a), 0, Math.cos(a)] });
  });
  // Ruban de satin et son grand nœud.
  const satin = (v: number) => melange(rgb('#8a0c38'), rgb('#e0507a'), v);
  nappe(s, 49, 4, (i, j) => {
    const a = (i / 48) * TAU;
    const r = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.85 ? 1.07 : 1.255;
    return [Math.cos(a) * r, 0.25 + j * 0.085, Math.sin(a) * r];
  }, (_p, i, j) => satin((j === 2 ? 1.1 : j === 1 ? 0.65 : 0.25) * (0.85 + 0.25 * Math.sin(i * 0.9))), { boucle: false, lustre: 0.8, dedans: (p) => [0, p[1], 0] });
  const n: V3 = [1.16, 0.38, 0];
  for (const k of [-1, 1]) {
    tube(s, [n, [1.2, 0.56, k * 0.26], [1.19, 0.52, k * 0.44], [1.18, 0.3, k * 0.34], n], (t) => [0.06 + 0.05 * Math.sin(Math.PI * t), 0.025], nb(12, 8), 5, (_p, i, j) => satin(cloche(i - 1, 1.5) * 0.7 + 0.25 + 0.2 * Math.sin(j)), { lustre: 0.8, plat: [0, 0, 1] });
    tube(s, [n, [1.19, 0.2, k * 0.18], [1.17, 0.05, k * 0.3]], (t) => [0.06 + 0.04 * t, 0.018], 5, 6, (_p, i) => satin(cloche(i - 1, 1.5) * 0.6 + 0.2), { lustre: 0.8, plat: [0, 0, 1] });
  }
  boule(s, [1.2, 0.38, 0], [0.09, 0.11, 0.11], (_a, v) => satin(0.3 + v * 0.8), { seg: 9, rangs: 6, lustre: 0.8 });
  // Rosaces de chantilly, fruits et menthe sur le dessus.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    rosace(s, [Math.cos(a) * 0.76, 1.73, Math.sin(a) * 0.76], 0.18, 0.24, creme, { seg: 12, rangs: 4, dents: 6, vrille: 1.4 });
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.1 + 0.4;
    const r = i === 0 ? 0 : 0.42;
    fruit(s, [Math.cos(a) * r, i === 0 ? 2.0 : 1.9, Math.sin(a) * r], i === 0 ? 0.24 : 0.17, i);
  }
  for (const a of [-2.3, 0.7, 2.6]) {
    tube(s, [[0, 1.84, 0], [Math.cos(a) * 0.3, 2.02, Math.sin(a) * 0.3], [Math.cos(a) * 0.62, 2.0, Math.sin(a) * 0.62]], (t) => [0.13 * Math.sin(Math.PI * (0.08 + t * 0.9)), 0.015], 6, 6, (_p, i) => fois(rgb('#3f9a2c'), i === 0 || i === 3 ? 0.7 : 1.05), { lustre: 0.5, plat: [-Math.sin(a), 0, Math.cos(a)] });
  }
  return visage(vol, 1.08, 1.9, { brow: 'sournois', lid: '#dd8a98' });
}
