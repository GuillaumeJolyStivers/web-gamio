// --- 6. Tofu et soja : « Le Clan Caillé » ----------------------------------------

import { shot } from './kit';
import { bandeau, beret, bouillon, chaine, corps, fil, galet, grain, lisse, melange, nappe, peint, retouche, rgb, TAU, uni, vague, type Shape, type V3 } from './izakaya-bouillons-outils';

const L = 'legume' as const;
const P = 'patisserie' as const;

const hiyayakko = bouillon({
  id: 'hiyayakko', name: 'Hiyayakko', role: 'sbire', family: 'soja', matter: P,
  kind: 'stick', w: 0.5, h: 0.6, d: 0.6, color: '#e4e0d0', top: '#fffef4',
  limb: '#8a8a6a', skin: '#f4f0e0', flesh: '#fffef4', juice: '#f0ecd8', hp: 3,
  vx: 0.25, lid: '#ded8c2',
  sculpte: (s) => {
    // Tofu soyeux : bloc aux arêtes douces, à peine affaissé.
    const soie = peint({ bas: '#cfc9b0', haut: '#f6f2e0', y0: 0, y1: 0.62, tache: ['#e4dcc0', 0.45, 17] });
    galet(s, [0, 0.31, 0], [0.25, 0.31, 0.3], soie, { seg: 20, rangs: 11, e: 7, ev: 6, lustre: 0.55, bosse: (p) => 1 + 0.02 * (1 - p[1] / 0.6) });
    // Filet de sauce soja qui coule sur le flanc.
    const soja = peint({ bas: '#7a3c12', haut: '#4a1c06', y0: 0.2, y1: 0.63, ombre: 0 });
    galet(s, [-0.02, 0.615, -0.14], [0.17, 0.02, 0.15], soja, { seg: 9, rangs: 4, lustre: 0.8, bosse: (p) => 1 + 0.2 * vague(p, 23) });
    fil(s, [[0.03, 0.62, -0.24], [0.06, 0.58, -0.303], [0.07, 0.44, -0.308], [0.07, 0.36, -0.308]], 0.05, soja, { long: 7, aplati: 0.45, plat: [1, 0, 0], lustre: 0.8, fin: -0.3 });
    // Gingembre râpé.
    galet(s, [-0.03, 0.66, -0.06], [0.14, 0.09, 0.14], peint({ bas: '#c89428', haut: '#f8da70', y0: 0.62, y1: 0.76, grain: 0.14, ombre: 0 }), { seg: 10, rangs: 6, lustre: 0.35, bosse: (p) => 1 + 0.24 * (grain(p) - 0.4) });
    // Rondelles de ciboule (vrais anneaux).
    for (const [x, y, z, t] of [[0.12, 0.66, 0.14, 0.4], [-0.04, 0.65, 0.2, -0.3], [0.14, 0.65, 0.0, -0.5], [0.04, 0.73, -0.02, 0.2]]) {
      const pts: V3[] = [];
      for (let i = 0; i < 6; i++) pts.push([x + Math.cos((i / 6) * TAU) * 0.045, y + Math.cos((i / 6) * TAU) * t * 0.04, z + Math.sin((i / 6) * TAU) * 0.045]);
      fil(s, pts, 0.042, peint({ bas: '#3c8a28', haut: '#8cd050', y0: y - 0.03, y1: y + 0.03, ombre: 0 }), { long: 8, tour: 4, lustre: 0.45, ferme: true });
    }
    // Copeaux de bonite qui ondulent.
    for (const [z, x, h, k] of [[-0.14, -0.1, 0.3, 1], [0.06, -0.14, 0.24, -1], [-0.04, -0.02, 0.2, 1]]) {
      nappe(
        s, 3, 6,
        (i, j) => {
          const u = j / 5;
          return [x - u * 0.06 + Math.sin(u * 5 + k) * 0.03, 0.69 + u * h, z + (i - 1) * 0.07 * Math.sin(Math.PI * (u * 0.8 + 0.1)) + k * u * 0.11 + (i === 1 ? 0 : Math.sin(u * 9) * 0.02)];
        },
        (p, i) => melange(rgb('#a05a38'), rgb('#f0bc94'), lisse(0.68, 0.98, p[1]) * (i === 1 ? 0.55 : 1)),
        { double: true, lustre: 0.3, dedans: (p) => [p[0] - 1, p[1], p[2]] },
      );
    }
  },
});

/** Grain de soja : petit ellipsoïde brun luisant. */
function graine(s: Shape, c: V3, i: number, r = 0.075): void {
  const a = i * 2.4;
  galet(s, c, [r * (0.85 + 0.25 * Math.abs(Math.cos(a))), r * 0.72, r * (0.85 + 0.25 * Math.abs(Math.sin(a)))],
    peint(i % 3 ? { bas: '#8a4e14', haut: '#f0b458', y0: c[1] - r, y1: c[1] + r, ombre: 0 } : { bas: '#5a2e0c', haut: '#c07c30', y0: c[1] - r, y1: c[1] + r, ombre: 0 }),
    { seg: 6, rangs: 4, lustre: 0.75 });
}

const natto = bouillon({
  id: 'natto', name: 'Natto', role: 'rapide', family: 'soja', matter: L,
  kind: 'drum', w: 0.5, h: 0.38, color: '#e8e4d8', top: '#fffaf0',
  face: { brow: 'sournois', mouth: 'dents', y: 0.215 },
  limb: '#6a4a1a', radius: 0.28, skin: '#b87a30', flesh: '#e8c080', juice: '#d8b870', hp: 2,
  vx: 0.256, vr: 0.27, lid: '#dcd8c8',
  sculpte: (s) => {
    // Bol de porcelaine : panse, lèvre, deux filets bleus et vagues peintes.
    const email = peint({ bas: '#b8b4a6', haut: '#f8f6ec', y0: 0, y1: 0.4 });
    corps(s, [[0, 0], [0.005, 0.15], [0.04, 0.16], [0.07, 0.215], [0.14, 0.248], [0.26, 0.254], [0.35, 0.262], [0.395, 0.292], [0.41, 0.272], [0.37, 0.245], [0.33, 0]], email, { seg: 15, lustre: 0.75 });
    const bleu = uni('#24468c');
    corps(s, [[0.35, 0.264], [0.365, 0.278], [0.39, 0.292], [0.4, 0.286]], bleu, { seg: 18, lustre: 0.7 });
    corps(s, [[0.04, 0.165], [0.055, 0.198], [0.08, 0.229], [0.092, 0.23]], bleu, { seg: 18, lustre: 0.7 });
    // Tas de grains bien séparés.
    const tas: V3[] = [
      [0.14, 0.4, -0.11], [0.15, 0.4, 0.09], [-0.04, 0.41, 0.17], [-0.14, 0.4, 0.02], [-0.02, 0.4, -0.17],
      [0.06, 0.48, -0.06], [-0.04, 0.48, 0.07], [-0.08, 0.47, -0.08], [0.07, 0.47, 0.08], [-0.01, 0.55, -0.01],
    ];
    tas.forEach((p, i) => graine(s, p, i));
    // Deux baguettes laquées soulèvent des grains ; les fils restent accrochés.
    const laque = peint({ bas: '#7a2014', haut: '#d0522c', y0: 0.9, y1: 1.2, ombre: 0 });
    for (const [y, x] of [[0.96, 0.0], [0.88, 0.07]]) fil(s, [[x, y - 0.03, -0.14], [x - 0.05, y + 0.18, 0.62]], 0.042, laque, { long: 2, tour: 5, fin: -0.35, lustre: 0.75 });
    graine(s, [0.04, 0.9, -0.05], 1);
    graine(s, [0.03, 0.94, 0.07], 2, 0.068);
    const filant = uni('#fff6d4');
    for (const [z0, z1, c] of [[-0.09, -0.13, 0.05], [-0.01, -0.02, -0.04], [0.06, 0.09, 0.04], [0.11, 0.18, -0.03]]) {
      fil(s, [[0.04, 0.87, z0], [0.04 + c, 0.7, (z0 + z1) / 2], [0.04, 0.54, z1]], 0.014, filant, { long: 5, tour: 3, lustre: 0.8 });
    }
    for (const k of [-1, 1]) fil(s, [[0.1, 0.43, k * 0.16], [0.17, 0.27, k * 0.235], [0.05, 0.38, k * 0.29]], 0.016, filant, { long: 6, tour: 3, lustre: 0.8 });
  },
});

const miso = bouillon({
  id: 'miso', name: 'Miso', role: 'tireur', family: 'soja', matter: P,
  kind: 'drum', w: 0.62, h: 0.64, color: '#2a3a5a', top: '#3a5080',
  face: { mouth: 'moue' },
  limb: '#2a3a5a', skin: '#8a5020', flesh: '#c89050', juice: '#b87838', hp: 2,
  vx: 0.32, vr: 0.34, lid: '#34486c',
  sculpte: (s) => {
    // Jarre de grès émaillée indigo, coulures claires sur l'épaule.
    const indigo = peint({ bas: '#141c34', haut: '#405c92', y0: 0, y1: 0.66, grain: 0.04 });
    const coulure = rgb('#c4cede');
    corps(
      s,
      [[0, 0], [0.005, 0.25], [0.05, 0.265], [0.12, 0.29], [0.28, 0.318], [0.46, 0.315], [0.52, 0.306], [0.56, 0.29], [0.6, 0.25], [0.63, 0.255]],
      (p, a) => (p[1] > 0.55 - 0.08 * Math.max(0, Math.sin(a * 5 + 1) - 0.2) ? melange(coulure, indigo(p), p[0] > 0.2 ? 0.45 : 0.1) : indigo(p)),
      { seg: 20, lustre: 0.75 },
    );
    // Col de tissu noué à la ficelle.
    const toile = peint({ bas: '#c8b894', haut: '#f0e6c8', y0: 0.6, y1: 0.72, grain: 0.09, ombre: 0 });
    corps(s, [[0.61, 0.26], [0.6, 0.345], [0.65, 0.3], [0.68, 0.32], [0.7, 0.28], [0.69, 0.22]], toile, { seg: 16, relief: (a, y) => 1 + (y < 0.62 ? 0.08 * Math.sin(a * 6) : 0) });
    const corde: V3[] = [];
    for (let i = 0; i < 8; i++) corde.push([Math.cos((i / 8) * TAU) * 0.316, 0.645, Math.sin((i / 8) * TAU) * 0.316]);
    fil(s, corde, 0.028, uni('#9a3a20'), { long: 24, tour: 4, ferme: true });
    // Pâte de miso en colimaçon.
    const pate = peint({ bas: '#7a4418', haut: '#d09048', y0: 0.66, y1: 0.95, tache: ['#e0aa60', 0.4, 21], grain: 0.08, ombre: 0 });
    corps(
      s, [[0.68, 0.25], [0.74, 0.255], [0.78, 0.2], [0.8, 0.205], [0.85, 0.14], [0.87, 0.145], [0.92, 0.07], [0.95, 0]],
      pate, { seg: 14, lustre: 0.5, relief: (a, y) => 1 + 0.09 * Math.sin(a * 2 + y * 34) },
    );
    // Spatule de bois plantée.
    const bois = peint({ bas: '#a8763c', haut: '#e4bc7c', y0: 0.7, y1: 1.35, grain: 0.06, ombre: 0 });
    fil(s, [[-0.06, 0.78, -0.08], [-0.2, 1.28, -0.34]], 0.07, bois, { long: 3, tour: 6, lustre: 0.3 });
    galet(s, [-0.22, 1.33, -0.36], [0.04, 0.11, 0.08], bois, { seg: 10, rangs: 7, lustre: 0.3 });
  },
  projectile: (s) => {
    shot.pellet('#a86828', 0.17)(s);
    galet(s, [-0.1, 0.02, 0], [0.09, 0.05, 0.05], uni('#c88a44'), { seg: 7, rangs: 5, lustre: 0.5 });
  },
});

const atsuage = bouillon({
  id: 'atsuage', name: 'Atsuage', role: 'costaud', family: 'soja', matter: P,
  kind: 'stick', w: 0.75, h: 1.3, d: 1.2, color: '#c07a20', top: '#e8a848',
  face: { mouth: 'dents' },
  limb: '#7a4a10', radius: 0.6, skin: '#d8902c', flesh: '#fffaf0', juice: '#f0e0b0', stain: 5, hp: 7,
  vx: 0.385, lid: '#c07c24',
  sculpte: (s) => {
    // Croûte frite cloquée, plus brune sur les arêtes.
    const or = peint({ bas: '#9a560e', haut: '#eaa83c', y0: 0, y1: 1.3, tache: ['#a45c10', 0.2, 13], grain: 0.1 });
    const croute = retouche(or, (p, c) => {
      const arete = Math.max(lisse(0.29, 0.37, Math.abs(p[0])), 0) * lisse(0.45, 0.58, Math.abs(p[2])) + lisse(1.17, 1.3, p[1]);
      return melange(c, rgb('#7c3c06'), Math.min(0.8, arete));
    });
    galet(s, [0, 0.65, 0], [0.375, 0.65, 0.6], croute, {
      seg: 20, rangs: 13, e: 8, ev: 7, lustre: 0.45,
      bosse: (p) => 1 + (p[0] > 0.3 && Math.abs(p[2]) < 0.34 && p[1] > 0.5 && p[1] < 1.12 ? 0.004 : 0.022 * vague(p, 15)),
    });
    // Flancs tranchés : le tofu blanc apparaît, bordé de croûte.
    const blanc = peint({ bas: '#d8ceac', haut: '#fbf6e2', y0: 0.1, y1: 1.2, tache: ['#e8dcb4', 0.4, 19], ombre: 0.15 });
    for (const k of [-1, 1]) galet(s, [-0.01, 0.65, k * 0.585], [0.29, 0.53, 0.04], blanc, { seg: 14, rangs: 7, e: 6, ev: 6, lustre: 0.4 });
    // Cloques de friture.
    for (const [x, y, z, r] of [[0.37, 0.2, -0.38, 0.09], [0.375, 0.34, 0.36, 0.07], [0.37, 1.12, 0.42, 0.1], [0.37, 1.17, -0.34, 0.065], [0.36, 0.14, 0.14, 0.055]]) {
      galet(s, [x, y, z], [r * 0.45, r, r * 1.15], peint({ bas: '#b4660e', haut: '#f4c05c', y0: y - r, y1: y + r, ombre: 0 }), { seg: 7, rangs: 4, lustre: 0.6 });
    }
    bandeau(s, 1.13, 0.39, 0.62, 0.14, '#2a52ac');
    chaine(s, 0.45, 0.16, () => 0.39, () => 0.61, 0.085, 9, 1.45);
  },
});

const yuba = bouillon({
  id: 'yuba', name: 'Yuba', role: 'soutien', family: 'soja', matter: P,
  kind: 'dome', w: 0.66, h: 0.84, color: '#e8c870', top: '#fff0b8',
  face: { brow: 'blase', mouth: 'moue' },
  limb: '#9a7a30', skin: '#f0d888', flesh: '#fff8d8', juice: '#f4e8b8', hp: 4,
  vx: 0.293, vr: 0.31, lid: '#e8cc7c',
  sculpte: (s) => {
    // Peau de tofu drapée : grands plis verticaux, ourlet ondulé, visage lisse.
    const voile = peint({ bas: '#c89838', haut: '#fce8a8', y0: 0, y1: 0.86, tache: ['#fff4c8', 0.35, 9] });
    const face = (a: number) => lisse(0.55, 1.05, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));
    const pli = (a: number) => Math.sin(a * 9);
    corps(
      s,
      [[0.02, 0.3], [0.01, 0.44], [0.07, 0.4], [0.22, 0.34], [0.4, 0.3], [0.56, 0.29], [0.68, 0.24], [0.77, 0.16], [0.82, 0.08], [0.84, 0]],
      (p, a) => {
        const c = voile(p);
        const k = 1 + 0.2 * pli(a) * face(a) * (1 - lisse(0.6, 0.82, p[1]));
        return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
      },
      { seg: 28, lustre: 0.6, relief: (a, y) => 1 + 0.13 * pli(a) * face(a) * (1 - lisse(0.3, 0.85, y)) },
    );
    // Pans repliés qui se croisent sous le menton.
    const bord = peint({ bas: '#d8aa48', haut: '#fff0b8', y0: 0, y1: 0.5, ombre: 0.1 });
    for (const k of [-1, 1]) fil(s, [[0.12, 0.46, k * 0.3], [0.27, 0.3, k * 0.22], [0.36, 0.17, k * 0.07], [0.38, 0.05, -k * 0.04]], 0.08, bord, { long: 8, aplati: 0.25, plat: [0, 0, 1], lustre: 0.65 });
    beret(s, [-0.02, 0.77, 0.02], 0.22, '#7a3a1a');
  },
  offhand: (s) => {
    // Bouclier : un rouleau de peau de tofu vu par la tranche.
    const pts: V3[] = [];
    for (let i = 0; i <= 26; i++) {
      const a = i * 0.68;
      const r = 0.015 + i * 0.008;
      pts.push([-0.22, -0.06 + Math.cos(a) * r, Math.sin(a) * r]);
    }
    fil(s, pts, 0.14, peint({ bas: '#c89838', haut: '#fff0b4', y0: -0.35, y1: 0.2, ombre: 0 }), { long: 30, tour: 4, aplati: 0.22, plat: [1, 0, 0], lustre: 0.6 });
  },
});

const colonel = bouillon({
  id: 'colonel-caille', name: 'Colonel Caillé', role: 'caid', family: 'soja', matter: P, ingredient: 'Présure du Colonel',
  kind: 'stick', w: 1.1, h: 2.2, d: 1.9, color: '#ddd8c4', top: '#fffdf0',
  face: { brow: 'colere', mouth: 'moue', toothpick: true },
  limb: '#3a5a2a', skin: '#f4f0e0', flesh: '#fffdf0', juice: '#f0ecd8', scale: 1.2, radius: 1.1, hp: 14,
  vx: 0.55, lid: '#dcd6bc',
  sculpte: (s) => {
    // Bloc ferme, à la trame du linge de presse.
    const tofu = peint({ bas: '#c4bc9c', haut: '#f4efda', y0: 0.2, y1: 2.2, tache: ['#e0d6b4', 0.4, 9] });
    galet(s, [0, 1.1, 0], [0.545, 1.1, 0.93], retouche(tofu, (p, c) => {
      const t = p[0] > 0.5 && p[1] > 0.9 && p[1] < 1.75 && Math.abs(p[2]) < 0.45 ? 1 : 1 + 0.035 * Math.sin(p[1] * 31) * Math.sin((p[0] + p[2]) * 31);
      return [Math.min(1, c[0] * t), Math.min(1, c[1] * t), Math.min(1, c[2] * t)];
    }), { seg: 24, rangs: 17, e: 9, ev: 8, lustre: 0.4 });
    // Presse en bois autour des hanches : planches veinées, montants, chevilles.
    const bois = peint({ bas: '#6a3c16', haut: '#c48c50', y0: 0, y1: 0.45, grain: 0.05 });
    const veine = retouche(bois, (p, c) => {
      const k = 1 + 0.16 * Math.sin(p[1] * 60 + vague(p, 6) * 4);
      return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
    });
    for (const [y, h] of [[0.09, 0.09], [0.29, 0.1]]) galet(s, [0, y, 0], [0.64, h, 1.02], veine, { seg: 32, rangs: 7, e: 10, ev: 6, lustre: 0.3 });
    for (const k of [-1, 1]) for (const q of [-1, 1]) {
      galet(s, [q * 0.6, 0.24, k * 0.97], [0.09, 0.3, 0.09], veine, { seg: 10, rangs: 7, e: 4, lustre: 0.3 });
      galet(s, [q * 0.6, 0.56, k * 0.97], [0.075, 0.06, 0.075], uni('#c8a040'), { seg: 8, rangs: 5, lustre: 0.84 });
    }
    // Épaulettes frangées d'or.
    const drap = peint({ bas: '#26421c', haut: '#5a8a40', y0: 1.2, y1: 2.5, grain: 0.07, ombre: 0 });
    const or = peint({ bas: '#b8821c', haut: '#ffd860', y0: 1.2, y1: 2.6, ombre: 0 });
    for (const k of [-1, 1]) {
      galet(s, [0.02, 1.44, k * 0.95], [0.34, 0.085, 0.24], drap, { seg: 16, rangs: 7, e: 3, lustre: 0.15 });
      const tour: V3[] = [[-0.28, 1.44, k * 1.04], [-0.05, 1.45, k * 1.18], [0.22, 1.45, k * 1.13], [0.35, 1.44, k * 0.96]];
      fil(s, tour, 0.07, or, { long: 10, tour: 5, lustre: 0.84 });
      for (const [x, z] of [[-0.14, 1.14], [0.02, 1.19], [0.17, 1.17], [0.3, 1.06]]) fil(s, [[x, 1.43, k * z], [x + 0.01, 1.23, k * (z + 0.02)]], 0.055, or, { long: 2, tour: 4, fin: -0.3, lustre: 0.84 });
    }
    // Képi : bandeau sombre, calot plat, visière, cordon et insigne.
    corps(s, [[2.14, 0.46, 0.64], [2.2, 0.49, 0.68], [2.34, 0.48, 0.66]], uni('#1c2414'), { seg: 24, lustre: 0.3, n: 2.6 });
    corps(s, [[2.33, 0.47, 0.65], [2.46, 0.52, 0.72, 0.03], [2.6, 0.56, 0.76, 0.05], [2.66, 0.45, 0.62, 0.04], [2.68, 0, 0, 0.03]], drap, { seg: 24, lustre: 0.15, n: 2.6 });
    nappe(
      s, 11, 3,
      (i, j) => {
        const a = (i / 10 - 0.5) * 2.5;
        const k = j / 2;
        return [Math.cos(a) * (0.47 + k * 0.3), 2.19 - k * 0.1, Math.sin(a) * (0.66 + k * 0.16)];
      },
      (p) => melange(rgb('#0a0c08'), rgb('#3a4430'), lisse(0.55, 0.78, p[0])),
      { double: true, lustre: 0.8, dedans: (p) => [p[0], p[1] - 1, p[2]] },
    );
    const cordon: V3[] = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8 - 0.5) * 2.7;
      cordon.push([Math.cos(a) * 0.505, 2.25 + Math.sin(i * Math.PI) * 0.01, Math.sin(a) * 0.695]);
    }
    fil(s, cordon, 0.055, or, { long: 20, tour: 5, lustre: 0.84 });
    galet(s, [0.53, 2.43, 0], [0.04, 0.1, 0.1], or, { seg: 12, rangs: 7, lustre: 0.84, bosse: (p) => 1 + 0.18 * Math.sin(Math.atan2(p[1] - 2.43, p[2]) * 5) });
    // Médailles : ruban et pièce.
    for (const [y, z, c] of [[0.72, 0.42, '#4f9a32'], [0.72, 0.64, '#c8321f'], [0.6, 0.53, '#e2b33c']] as const) {
      fil(s, [[0.555, y + 0.17, z], [0.565, y + 0.04, z]], 0.1, uni(c), { long: 2, tour: 4, aplati: 0.2, plat: [0, 0, 1] });
      galet(s, [0.56, y - 0.02, z], [0.03, 0.085, 0.085], or, { seg: 12, rangs: 5, lustre: 0.84 });
      galet(s, [0.59, y - 0.02, z], [0.014, 0.038, 0.038], uni(c), { seg: 8, rangs: 4, lustre: 0.6 });
    }
    // Cordelière d'apparat en travers.
    fil(s, [[0.4, 1.42, -0.91], [0.57, 1.0, -0.62], [0.575, 0.78, -0.3], [0.58, 0.66, 0.05], [0.575, 0.5, 0.2]], 0.065, or, { long: 18, lustre: 0.84 });
  },
});

export const SOJA = { sbire: hiyayakko, rapide: natto, tireur: miso, costaud: atsuage, soutien: yuba, caid: colonel };
