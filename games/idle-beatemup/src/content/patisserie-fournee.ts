// Famille 12, la fournée : coquille dorée, cuivre confit, feuilletage et glaçage miroir.

import {
  alea, bandeau, beret, boudin, boule, bruit, casquette, chaine, cloche, collier, couches, coulures, degrade, fois,
  lisse, melange, nappage, nappe, plaque, reflet, rgb, rosace, tour, tube, visage, volume, TAU, type RGB, type V3,
} from './patisserie-forme';
import type { Shape } from '../render/lowpoly';
import type { FaceOpts } from './face';

export function madeleine(s: Shape): FaceOpts {
  // Coquille : éventail de côtes partant de la charnière, au dos et sur les flancs.
  const eventail = (a: number, y: number) => Math.atan2(Math.sin(a) * 0.3, y + 0.1);
  const dore = degrade([[0, '#8a4a0e'], [0.2, '#d08c2a'], [0.55, '#f4c65e'], [0.85, '#eab04a'], [1, '#b86c1a']]);
  const vol = tour(s, {
    prof: [[0, 0.04, 0.07], [0.08, 0.12, 0.16], [0.3, 0.215, 0.27], [0.5, 0.215, 0.27], [0.65, 0.15, 0.19], [0.73, 0, 0]],
    seg: 36, rangs: 12, lustre: 0.3,
    relief: (a, y) => 1 + 0.1 * Math.abs(Math.cos(eventail(a, y) * 9)) * (1 - lisse(0.1, 0.75, Math.cos(a))) - 0.04,
    teinte: (a, v, p) => {
      const cote = Math.abs(Math.cos(eventail(a, p[1]) * 9));
      const bord = lisse(0.55, 0.95, Math.abs(Math.sin(a))) * (1 - 0.3 * v);
      const devant = lisse(0.1, 0.75, Math.cos(a)) * (1 - lisse(0.16, 0.06, p[1]) - lisse(0.56, 0.66, p[1]));
      return melange(fois(dore(v + 0.05 * bruit(a, v * 3)), 1 - (1 - cote) * 0.3 * (1 - devant)), rgb('#9a520e'), bord * 0.65);
    },
  });
  bandeau(s, vol, 0.56, 0.075, '#26489c');
  return visage(vol, 0.34, 0.86, { lid: '#eebc54' });
}

export function canele(s: Shape): FaceOpts {
  const cuivre = degrade([[0, '#3a1204'], [0.25, '#6a2606'], [0.6, '#9a4210'], [0.9, '#5a2006'], [1, '#2c0e02']]);
  const creux = (a: number) => (1 - Math.abs(Math.cos(a * 4))) ** 2;
  const vol = tour(s, {
    prof: [[0, 0.19, 0.19], [0.035, 0.232, 0.232], [0.16, 0.208, 0.208], [0.36, 0.212, 0.212], [0.47, 0.208, 0.208], [0.52, 0.15, 0.15], [0.535, 0, 0]],
    seg: 32, rangs: 9, lustre: 0.95,
    relief: (a) => 1 - 0.16 * creux(a),
    teinte: (a, v) => reflet(melange(cuivre(v + 0.07 * bruit(a, v * 4)), rgb('#180600'), creux(a) * 0.55), a, v, 0.75, [1, 0.72, 0.42]),
  });
  // Cratère du moule.
  for (let i = 0; i < 6; i++) plaque(s, vol, i * 1.05, 0.515, 0.035, 0.008, 0.008, rgb('#1c0802'), i, 0.6, 5);
  casquette(s, [-0.01, 0.505, 0], 0.145, '#c42a18');
  return visage(vol, 0.3, 0.8, { brow: 'sournois', mouth: 'dents', skinDark: '#100604', lid: '#8a3a0e' });
}

/** Corps de croissant : un fuseau roulé, en tours étagés, courbé en cornes. */
function roule(s: Shape, pts: V3[], r: (t: number) => number, tours: number, seg: number, tourSeg: number, plat: V3): void {
  const dore = degrade([[0, '#8a420a'], [0.4, '#c87618'], [0.75, '#eca838'], [1, '#f8c860']]);
  const pas = (t: number) => {
    const u = t * tours + 0.5;
    return u - Math.floor(u);
  };
  tube(s, pts, (t) => {
    const k = r(t) * (0.9 + 0.17 * Math.sin(Math.PI * pas(t)) ** 0.5);
    return [k * 0.95, k];
  }, seg, tourSeg, (p, i, j) => {
    const t = Math.min(1, Math.max(0, (j - 1) / seg));
    const u = pas(t);
    const bout = lisse(0.3, 0.5, Math.abs(t - 0.5));
    const c = melange(dore(0.2 + 0.8 * Math.sin(Math.PI * u) - bout * 0.35 + lisse(0.1, 0.5, p[1]) * 0.15), rgb('#fbe29a'), u < 0.12 ? 0.55 : 0);
    return reflet(fois(c, 1 + 0.08 * bruit(i, j * 0.7)), (i / tourSeg) * TAU, 0.7, 0.2);
  }, { lustre: 0.55, plat });
}

export function croissant(s: Shape): FaceOpts {
  roule(s, [[0.1, 0.03, -0.7], [0, 0.17, -0.55], [-0.02, 0.3, -0.29], [0, 0.32, 0], [-0.02, 0.3, 0.29], [0, 0.17, 0.55], [0.1, 0.03, 0.7]],
    (t) => 0.028 + 0.25 * Math.sin(Math.PI * t) ** 0.9, 7, 34, 12, [1, 0, 0]);
  beret(s, [-0.02, 0.56, 0], 0.17, '#24222c');
  return { x: 0.272, y: 0.34, spread: 0.057, size: 0.86, brow: 'colere', mouth: 'moue', toothpick: true, lid: '#dc9430' };
}

/** Le projectile du croissant : un petit croissant boomerang. */
export function miniCroissant(s: Shape): void {
  roule(s, [[-0.04, -0.02, -0.16], [0.04, 0.06, -0.08], [0.07, 0.08, 0], [0.04, 0.06, 0.08], [-0.04, -0.02, 0.16]], (t) => 0.01 + 0.055 * Math.sin(Math.PI * t), 5, 10, 6, [1, 0, 0]);
}

export function baba(s: Shape): FaceOpts {
  const mie = degrade([[0, '#7a3604'], [0.3, '#c06c10'], [0.6, '#e09426'], [0.82, '#b85c0c'], [1, '#d88a20']]);
  const vol = tour(s, {
    prof: [[0, 0.42, 0.42], [0.06, 0.48, 0.48], [0.45, 0.5, 0.5], [0.76, 0.54, 0.54], [0.93, 0.65, 0.65], [1.1, 0.57, 0.57], [1.2, 0.34, 0.34], [1.24, 0, 0]],
    seg: 30, rangs: 15, lustre: 0.93,
    relief: (a, y) => 1 + 0.02 * Math.sin(a * 6 + y * 7),
    teinte: (a, v) => reflet(fois(mie(v + 0.05 * bruit(a, v * 4)), 1 + 0.08 * bruit(a * 2, v * 9)), a, v, 0.55),
  });
  // Alvéoles de la pâte gorgée de sirop.
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996;
    const y = 0.1 + (i / 30) * 1.02;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75 && y < 1.0) continue;
    plaque(s, vol, a, y, 0.025 + alea(i) * 0.02, 0.02 + alea(i + 2) * 0.018, 0.002, rgb('#8a3e06'), i, 0.9, 5);
  }
  // Flaque de rhum, chantilly et cerise confite de travers.
  nappe(s, 22, 3, (i, j) => {
    const a = (i / 22) * TAU;
    const k = 0.64 * (1 + 0.12 * Math.sin(a * 3) + 0.07 * Math.sin(a * 8)) * [1, 0.9, 0.55][j];
    return [Math.cos(a) * k, [0.004, 0.03, 0.035][j], Math.sin(a) * k];
  }, (_p, i, j) => reflet(rgb(j === 2 ? '#8a3a04' : '#c87a14'), (i / 22) * TAU, 0.7, 0.55), { boucle: true, lustre: 0.95, dedans: (p) => [p[0], -0.3, p[2]] });
  const creme = (v: number): RGB => melange(rgb('#cdb888'), rgb('#f3ead0'), v);
  rosace(s, [-0.05, 1.16, 0], 0.4, 0.46, creme, { seg: 24, rangs: 7, dents: 8, vrille: 2.2 });
  boule(s, [0, 1.63, -0.04], [0.11, 0.11, 0.11], (a, v) => reflet(melange(rgb('#6a0410'), rgb('#e01c30'), v), a, v, 0.8), { seg: 10, rangs: 7, lustre: 0.95 });
  boudin(s, [[0, 1.72, -0.04], [-0.04, 1.85, -0.06], [-0.14, 1.9, -0.1]], () => 0.014, () => rgb('#4a6a1c'), 5, 4);
  chaine(s, collier(vol, 0.34, 0.1, 1.6, 0.05), 0.033, 12);
  // Les joues rouges de qui a trop trempé.
  for (const k of [-1, 1]) plaque(s, vol, k * 0.6, 0.55, 0.09, 0.055, 0.006, rgb('#cc3c22'), k + 3, 0.6, 9);
  return visage(vol, 0.72, 1.4, { brow: 'blase', lid: '#d8881c' });
}

/** Pâte feuilletée : des lames ondulées bien séparées. */
const feuillet = (ya: number, yb: number, n: number): [number, number, string, (a: number) => number][] =>
  Array.from({ length: n }, (_, i) => {
    const h = (yb - ya) / n;
    return [ya + h * i, ya + h * (i + 0.92), i % 2 ? '#f0b84e' : '#c47c1e', (a: number) => 0.012 * Math.sin(a * 11 + i * 2) + 0.008 * Math.sin(a * 23 + i * 5) - 0.012 * (i % 2 ? 0 : 1)];
  });

export function milleFeuille(s: Shape): FaceOpts {
  const vol = volume({ prof: [[0, 0.275, 0.375], [0.75, 0.275, 0.375]], n: 6 });
  const pocheuse = (a: number) => 0.018 * Math.abs(Math.sin(a * 14)) - 0.022;
  couches(s, vol, [
    ...feuillet(0, 0.19, 3),
    [0.185, 0.51, '#f7e6b0', (a: number) => pocheuse(a) * (1 - lisse(0.3, 0.7, Math.cos(a)))],
    ...feuillet(0.505, 0.69, 3),
  ], 22, { lustre: 0.25 });
  // Fondant blanc marbré de chevrons au chocolat, coulant sur les bords.
  const dessus = volume({ prof: [[0.68, 0.3, 0.4], [0.745, 0.3, 0.4]], n: 6 });
  couches(s, dessus, [[0.688, 0.744, '#f1ebde']], 24, { lustre: 0.3, grain: 0 });
  nappe(s, 24, 2, (i, j) => (j ? [0, 0.746, 0] : dessus.autour((i / 24) * TAU, 0.744)), rgb('#f4efe4'), { boucle: true, lustre: 0.3, dedans: (p) => [p[0], 0, p[2]] });
  for (const z of [-0.19, 0, 0.19]) boudin(s, [[-0.2, 0.752, z - 0.05], [-0.07, 0.752, z + 0.05], [0.07, 0.752, z - 0.05], [0.2, 0.752, z + 0.05]], () => 0.016, () => rgb('#3c1c0c'), 9, 4, 0.9);
  beret(s, [-0.02, 0.755, 0], 0.19, '#4a2414');
  return { x: 0.28, y: 0.39, spread: 0.064, size: 0.84, brow: 'blase', mouth: 'moue', lid: '#f4dc9c' };
}

/** Bouclier : une plaque de mille-feuille. */
export function plaqueFeuilletee(s: Shape): void {
  const vol = volume({ prof: [[-0.3, 0.05, 0.22], [0.1, 0.05, 0.22]], n: 8 });
  couches(s, { ...vol, autour: (a, y, e) => { const p = vol.autour(a, y, e); return [p[0] + 0.14, p[1], p[2]]; } }, [
    ...feuillet(-0.29, -0.16, 2), [-0.165, -0.04, '#f7e6b0'], ...feuillet(-0.045, 0.06, 2), [0.055, 0.1, '#f4efe4'],
  ], 12);
  nappe(s, 2, 2, (i, j) => [0.14 + (i - 0.5) * 0.09, 0.1, (j - 0.5) * 0.4], rgb('#f4efe4'), { dedans: (p) => [p[0], -1, p[2]] });
}

export function opera(s: Shape): FaceOpts {
  const vol = volume({ prof: [[0, 0.8, 0.95], [2.1, 0.8, 0.95]], n: 7 });
  const moka = '#b07c46';
  const biscuit = '#d8a868';
  const ganache = '#34160a';
  const liste: [number, number, string][] = [[0, 0.2, '#2a1006']];
  // Trois étages : biscuit Joconde, crème au café, ganache.
  let y = 0.195;
  for (let i = 0; i < 3; i++) {
    for (const [c, h] of [[biscuit, 0.07], [moka, 0.08], [biscuit, 0.06], [ganache, 0.34]] as const) {
      liste.push([y, y + h + 0.008, c]);
      y += h;
    }
  }
  liste.push([y, 2.1, '#2a1006']);
  couches(s, vol, liste, 40, { lustre: 0.45, grain: 0.14 });
  const miroir = (a: number, v: number): RGB => reflet(melange(rgb('#1a0802'), rgb('#4a1e0c'), v), a, v, 0.7, [0.95, 0.72, 0.55]);
  nappage(s, vol, { bord: coulures(1.86, [[-1.75, 0.55, 0.07], [-1.2, 0.24, 0.07], [-0.55, 0.1, 0.06], [0.75, 0.16, 0.06], [1.25, 0.46, 0.08], [2.3, 0.4, 0.1], [-2.4, 0.3, 0.1]], 0.028), teinte: miroir, seg: 56, rangs: 4, e: 0.04 });
  // Feuilles d'or sur le miroir.
  const or = rgb('#eab838');
  for (const [x, z, r, g] of [[0.25, 0.42, 0.24, 1], [-0.35, -0.45, 0.17, 2], [0.42, -0.3, 0.09, 3]] as const) {
    nappe(s, 8, 2, (i, j) => {
      const a = (i / 8) * TAU;
      const k = j ? 0 : r * (0.55 + alea(g * 10 + i) * 0.7);
      return [x + Math.cos(a) * k, 2.146 + alea(g + i) * 0.012, z + Math.sin(a) * k];
    }, (_p, i, j) => fois(or, j ? 1.2 : 0.65 + alea(g + i * 3) * 0.6), { boucle: true, lustre: 0.84, dedans: (p) => [p[0], 0, p[2]] });
  }
  // Clef de sol en sucre doré, plantée sur le dessus.
  const clef = (pts: [number, number][]): V3[] => pts.map(([u, v]) => [-0.15, 2.1 + v, u]);
  boudin(s, clef([[0.02, 0.5], [0.14, 0.44], [0.13, 0.32], [-0.03, 0.34], [-0.1, 0.48], [0.02, 0.63], [0.2, 0.62], [0.24, 0.42], [0.08, 0.2], [-0.06, 0.52], [-0.02, 0.82], [0.1, 0.92], [0.08, 0.72], [-0.02, 0.4], [-0.06, 0.08]]), (t) => 0.02 + 0.03 * Math.sin(Math.PI * t), (_t, a) => melange(or, [1, 0.93, 0.66], cloche(a - 2, 1) * 0.6), 56, 6, 0.84);
  boule(s, [-0.15, 2.19, -0.06], [0.07, 0.07, 0.07], () => or, { seg: 8, rangs: 5, lustre: 0.84 });
  // Nœud papillon de ténor en satin, sous la bouche.
  const satin = (v: number) => melange(rgb('#7a0612'), rgb('#e8283a'), v);
  const n: V3 = [0.87, 0.58, 0];
  for (const k of [-1, 1]) {
    tube(s, [n, [0.89, 0.6, k * 0.18], [0.87, 0.6, k * 0.36]], (t) => [0.05 + 0.13 * t ** 0.7 * (t > 0.95 ? 0.75 : 1), 0.035], 6, 10, (_p, i, j) => satin(0.25 + 0.5 * cloche(i - 2, 1.2) + 0.2 * cloche(i - 7, 1) - (j < 3 ? 0.2 : 0)), { lustre: 0.8, plat: [0, 1, 0] });
  }
  boule(s, [0.9, 0.58, 0], [0.07, 0.09, 0.09], (_a, v) => satin(0.3 + v * 0.7), { seg: 9, rangs: 6, lustre: 0.8 });
  return { x: 0.845, y: 1.27, spread: 0.18, size: 2.3, brow: 'colere', mouth: 'cri', skinDark: '#e8b868', lid: '#6a3418' };
}
