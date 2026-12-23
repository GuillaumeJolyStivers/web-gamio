// --- 8. Raviolis et garnitures : « Les Garnis » ----------------------------------

import { shot } from './kit';
import { beret, bouillon, chaine, corps, detail, ecu, fil, galet, galette, grain, lisse, melange, nappe, peint, rgb, TAU, tube, uni, vague, type Shape, type V3 } from './izakaya-bouillons-outils';

const L = 'legume' as const;
const V = 'viande' as const;
const P = 'patisserie' as const;

const gyoza = bouillon({
  id: 'gyoza', name: 'Gyoza', role: 'sbire', family: 'garnis', matter: P,
  kind: 'ball', w: 0.8, h: 0.55, d: 0.42, color: '#e8d4a8', top: '#fff4d8',
  limb: '#8a6a3a', skin: '#f0dcb0', flesh: '#c89070', juice: '#d8b070', hp: 3,
  vx: 0.39, vr: 0.23, lid: '#e4cc9c',
  sculpte: (s) => {
    // Demi-lune : longue d'avant en arrière, ventrue en bas, pincée sur la crête.
    const pate = peint({ bas: '#dcc08c', haut: '#fbeccb', y0: 0, y1: 0.62, tache: ['#fff8e0', 0.35, 14], grain: 0.02 });
    const grille = rgb('#a85a14');
    galet(
      s, [0, 0.24, 0], [0.4, 0.25, 0.225],
      (p) => {
        const c = pate(p);
        const frit = 1 - lisse(0.09, 0.2 + 0.035 * vague(p, 19), p[1]);
        return melange(c, grain(p) > 0.6 ? rgb('#c87c24') : grille, frit);
      },
      { seg: 20, rangs: 11, e: 2.3, ev: 2.2, lustre: 0.5 },
    );
    // Crête souple : une collerette aux ondes rondes et son bourrelet dodu.
    const crete = (u: number, haut: number): V3 => {
      const x = (u - 0.5) * 0.7;
      const y = 0.24 + 0.25 * Math.sqrt(Math.max(0, 1 - (x / 0.4) ** 2));
      const onde = Math.sin(u * TAU * 4);
      return [x, y + haut * 0.11 * Math.sin(Math.PI * (u * 0.86 + 0.07)), haut * 0.04 * onde];
    };
    const n = detail(23, 17);
    nappe(
      s, n, 4,
      (i, j) => {
        const p = crete(i / (n - 1), j / 3);
        return [p[0], p[1] - (j === 0 ? 0.04 : 0), p[2]];
      },
      (p, _i, j) => melange(rgb('#e6c890'), rgb('#fff6da'), j / 3 + 0.25 * Math.sin((p[0] / 0.7 + 0.5) * TAU * 4)),
      { double: true, lustre: 0.45, dedans: (p) => [p[0], p[1], p[2] - 1] },
    );
    const bord: V3[] = [];
    for (let i = 0; i <= 16; i++) bord.push(crete(i / 16, 1));
    tube(s, bord, (t) => {
      const r = 0.022 + 0.02 * Math.abs(Math.sin(t * Math.PI * 6));
      return [r, r];
    }, detail(30, 24), 4, peint({ bas: '#ecd4a0', haut: '#fff6da', y0: 0.35, y1: 0.62, ombre: 0 }), { lustre: 0.5 });
    // Creux doux sur les flancs, au départ de chaque pli.
    for (const k of [-1, 1]) for (const x of [-0.17, 0, 0.17]) {
      const z = 0.225 * Math.sqrt(1 - (x / 0.4) ** 2);
      fil(s, [[x - 0.02, 0.47, k * 0.085], [x + 0.015, 0.41, k * z * 0.86], [x + 0.05, 0.35, k * z * 0.93]], 0.04, uni('#ecd2a0'), { long: 4, tour: 3, lustre: 0.45, fin: 0.85 });
    }
  },
});

const naruto = bouillon({
  id: 'narutomaki', name: 'Narutomaki', role: 'rapide', family: 'garnis', matter: P,
  kind: 'disc', w: 0.6, h: 0.6, d: 0.14, color: '#e8e0d8', top: '#fffaf4',
  face: { brow: 'sournois', mouth: 'dents', y: 0.33, size: 0.78 },
  limb: '#a85a7a', skin: '#f8f0e8', flesh: '#fffaf4', juice: '#f8b0c8', hp: 2,
  vx: 0.094, lid: '#f0e4dc',
  sculpte: (s) => {
    // Tranche de pâte de poisson à bord festonné.
    const chair = peint({ bas: '#d8cac4', haut: '#fffaf6', y0: 0, y1: 0.66, grain: 0.02, ombre: 0.2 });
    galette(
      s, [0, 0.33, 0], 0.33, 0.33, 0.18,
      (p, u) => (u > 0.93 ? melange(chair(p), rgb('#f4c8d4'), 0.5) : chair(p)),
      { seg: 40, lustre: 0.55, bord: (a) => 0.94 + 0.12 * Math.abs(Math.sin(a * 7)) },
    );
    // Spirale rose incrustée, autour du visage.
    const pts: V3[] = [];
    for (let i = 0; i <= 30; i++) {
      const a = 2.0 + i * 0.42;
      const r = 0.3 - i * 0.0046;
      pts.push([0.087, 0.33 + Math.cos(a) * r, Math.sin(a) * r]);
    }
    fil(s, pts, 0.046, peint({ bas: '#cc2e6c', haut: '#ff78a8', y0: 0.05, y1: 0.6, ombre: 0 }), { long: 52, tour: 4, lustre: 0.6, aplati: 0.5, plat: [0, 1, 0], fin: 0.25 });
  },
});

const ajitama = bouillon({
  id: 'ajitama', name: 'Ajitama', role: 'tireur', family: 'garnis', matter: P,
  kind: 'ball', w: 0.66, h: 0.9, d: 0.56, color: '#b87838', top: '#e0b070',
  face: { mouth: 'moue' },
  limb: '#7a4a1a', skin: '#f4dcb0', flesh: '#ffac18', juice: '#ffb020', hp: 2,
  vx: 0.332, vr: 0.32, lid: '#b47434',
  sculpte: (s) => {
    // Œuf mariné, tranché en biais au sommet.
    const sauce = peint({ bas: '#7a3e10', haut: '#e4b470', y0: 0, y1: 0.95, tache: ['#98541c', 0.1, 9] });
    const haut = (x: number) => 0.8 - x * 0.45;
    corps(s, [[0, 0], [0.02, 0.17, 0.14], [0.1, 0.27, 0.23], [0.24, 0.325, 0.275], [0.4, 0.33, 0.28], [0.56, 0.31, 0.262], [0.7, 0.27, 0.23]], sauce, { seg: 22, lustre: 0.75 });
    // Calotte coupée : anneau de blanc puis jaune coulant.
    const R: [number, number, number, number][] = [[0.27, 0.23, -0.02, 0], [0.245, 0.21, 0.02, 0], [0.225, 0.19, 0.045, 1], [0.15, 0.125, 0.05, 1], [0.135, 0.112, 0.055, 2], [0.09, 0.075, 0.095, 2], [0, 0, 0.11, 2]];
    const cols = [sauce([0, 0.8, 0]), rgb('#fbf4e0'), rgb('#ff9a10')];
    nappe(
      s, 22, R.length,
      (i, j) => {
        const [rx, rz, dy] = R[j];
        const a = (i / 22) * TAU;
        const x = Math.cos(a) * rx;
        return [x, haut(x) + dy - 0.07 + (j === 0 ? 0 : 0.02), Math.sin(a) * rz];
      },
      (p, _i, j) => (j >= 4 ? melange(cols[2], rgb('#ffd850'), lisse(0.06, 0.0, Math.hypot(p[0] + 0.03, p[2] - 0.03))) : cols[R[j][3]]),
      { boucle: true, lustre: 0.7, dedans: () => [0, 0.55, 0] },
    );
    // Coulure de jaune sur le devant.
    const jaune = peint({ bas: '#f07c04', haut: '#ffc830', y0: 0.55, y1: 0.85, ombre: 0 });
    fil(s, [[0.14, 0.75, -0.13], [0.21, 0.69, -0.16], [0.235, 0.63, -0.175]], 0.07, jaune, { long: 8, lustre: 0.8, fin: -0.1, aplati: 0.35, plat: [0, 0, 1] });
  },
  projectile: (s) => {
    shot.pellet('#ffa820', 0.17)(s);
    galet(s, [-0.1, 0.01, 0], [0.09, 0.05, 0.05], uni('#ffc840'), { seg: 8, rangs: 5, lustre: 0.8 });
  },
});

const chashu = bouillon({
  id: 'chashu', name: 'Chashu', role: 'costaud', family: 'garnis', matter: V,
  kind: 'drum', w: 1.25, h: 1.25, color: '#7a3818', top: '#a8582a',
  face: { mouth: 'dents' },
  limb: '#5a2a14', skin: '#8a4420', flesh: '#e8a888', juice: '#a8582a', stain: 6, hp: 7,
  vx: 0.65, vr: 0.7, lid: '#8a4220',
  sculpte: (s) => {
    // Rôti roulé laqué : bourrelets entre les ficelles, veines de gras sur les flancs.
    const laque = peint({ bas: '#481804', haut: '#b0581c', y0: 0, y1: 1.25, tache: ['#6c2a08', 0.15, 8], grain: 0.07 });
    const gras = rgb('#f0c088');
    const prof: number[][] = [[0, 0], [0.01, 0.5], [0.06, 0.6]];
    for (const y of [0.2, 0.95]) prof.push([y - 0.07, 0.645], [y, 0.6], [y + 0.07, 0.645]);
    prof.splice(6, 0, [0.42, 0.655], [0.6, 0.66], [0.76, 0.655]);
    prof.push([1.2, 0.62], [1.23, 0.56]);
    corps(
      s, prof,
      (p, a) => {
        const devant = p[0] > 0.5 && p[1] > 0.45 && p[1] < 1.0;
        const v = devant ? 0 : lisse(0.72, 0.95, Math.sin(p[1] * 15 + vague(p, 5) * 2.6 + a));
        return melange(laque(p), gras, v * 0.6);
      },
      { seg: 18, lustre: 0.65 },
    );
    // Tranche du dessus : chair rosée et spirale de gras.
    const rangs = 8;
    nappe(
      s, 24, rangs,
      (i, j) => {
        const r = 0.57 * (1 - j / (rangs - 1));
        const a = (i / 24) * TAU;
        return [Math.cos(a) * r, 1.27 + 0.05 * (j / (rangs - 1)) - Math.cos(a) * r * 0.14 + (j ? 0 : -0.02), Math.sin(a) * r];
      },
      (p, i) => {
        const r = Math.hypot(p[0], p[2]);
        if (r > 0.53) return rgb('#7a3008');
        const t = (r / 0.19 - (i / 24) + 2) % 1;
        const chair = melange(rgb('#c4644c'), rgb('#eca088'), 0.5 + 0.5 * vague(p, 14));
        return melange(chair, rgb('#ffeacc'), lisse(0.28, 0.14, Math.abs(t - 0.5)));
      },
      { boucle: true, lustre: 0.5, dedans: () => [0, 0, 0] },
    );
    // Ficelles de cuisine.
    const corde = peint({ bas: '#b4a074', haut: '#f4e8c4', y0: 0, y1: 1.2, grain: 0.1, ombre: 0 });
    for (const y of [0.2, 0.95]) {
      const pts: V3[] = [];
      for (let i = 0; i < 10; i++) pts.push([Math.cos((i / 10) * TAU) * 0.612, y + (i % 2) * 0.008, Math.sin((i / 10) * TAU) * 0.612]);
      fil(s, pts, 0.05, corde, { long: 20, tour: 3, ferme: true });
    }
    for (const y of [0.95]) galet(s, [-0.02, y, -0.635], [0.06, 0.05, 0.045], corde, { seg: 8, rangs: 5 });
    fil(s, [[-0.02, 0.95, -0.65], [-0.04, 0.58, -0.69], [-0.02, 0.2, -0.65]], 0.042, corde, { long: 4, tour: 3 });
    chaine(s, 0.48, 0.18, () => 0.66, () => 0.66, 0.09, 9, 1.7);
  },
});

/** Feuille de nori : plaque mince gondolée et luisante, bords déchiquetés, visage fondu dans la couleur. */
function nori(s: Shape, h: number, larg: number, ep: number): void {
  const ny = detail(14, 10);
  const nz = detail(10, 8);
  const base = peint({ bas: '#06160d', haut: '#1a4a2e', y0: 0, y1: h, tache: ['#27603a', 0.2, 17], grain: 0.16, ombre: 0 });
  const pt = (i: number, j: number, cote: number): V3 => {
    const u = i / (nz - 1) - 0.5;
    const v = j / (ny - 1);
    const bordz = i === 0 || i === nz - 1;
    const bordy = j === 0 || j === ny - 1;
    let z = u * larg + (bordz ? Math.sign(u) * (0.03 * Math.sin(j * 2.3 + u * 4) + (j % 2) * 0.022) : 0);
    let y = v * h + (bordy ? 0.028 * Math.sin(i * 2.9 + v * 5) + (i % 2) * 0.014 : 0);
    let x = Math.sin(v * 7) * 0.012 + Math.cos(u * 9) * 0.01 + cote * (bordz || bordy ? 0.002 : ep / 2);
    if (v > 0.75 && u > 0.05) {
      // Coin supérieur qui s'enroule vers l'avant.
      const k = ((v - 0.75) / 0.25) * ((u - 0.05) / 0.45);
      x += k * 0.2;
      y -= k * k * 0.15;
      z -= k * 0.05;
    }
    return [x, y, z];
  };
  for (const cote of [-1, 1]) {
    nappe(
      s, nz, ny,
      (i, j) => pt(i, j, cote),
      (p, i, j) => {
        let c = base(p);
        // Halo doux autour du visage.
        if (cote > 0) c = melange(c, rgb('#54a070'), Math.exp(-(((p[1] - 0.62) / 0.24) ** 2) - (p[2] / 0.27) ** 2));
        // Deux reflets en biais.
        const d = p[1] + p[2] * 0.7;
        c = melange(c, rgb('#8fd0a8'), 0.5 * Math.exp(-(((d - 0.24) / 0.05) ** 2)) + 0.3 * Math.exp(-(((d - 0.97) / 0.06) ** 2)));
        if (i === 0 || i === nz - 1 || j === 0 || j === ny - 1) c = melange(c, rgb('#4c9c58'), 0.65);
        return c;
      },
      { lustre: 0.7, dedans: (p) => [p[0] - cote, p[1], p[2]] },
    );
  }
}

const noriDef = bouillon({
  id: 'nori', name: 'Nori', role: 'soutien', family: 'garnis', matter: L,
  kind: 'stick', w: 0.08, h: 1.05, d: 0.72, color: '#14382a', top: '#2a6a48',
  face: { brow: 'blase', mouth: 'moue', skinDark: '#b4ecc4' },
  limb: '#3a7a4a', radius: 0.36, skin: '#14301f', flesh: '#3a6a4a', juice: '#2a4a34', hp: 4,
  vx: 0.054, lid: '#48905f',
  sculpte: (s) => {
    nori(s, 1.05, 0.72, 0.06);
    // Graines de sésame.
    for (const [y, z, a] of [[0.12, -0.2, 0.4], [0.33, 0.24, -0.6], [0.9, -0.24, 0.9], [0.96, 0.02, -0.2], [0.17, 0.2, 1.3], [0.25, -0.06, 0.1], [0.85, 0.14, -1]]) {
      galet(s, [0.047, y, z], [0.012, 0.016 + 0.01 * Math.abs(Math.cos(a)), 0.016 + 0.01 * Math.abs(Math.sin(a))], uni('#f4e8b4'), { seg: 6, rangs: 4, lustre: 0.5 });
    }
    beret(s, [-0.01, 1.04, -0.06], 0.2, '#c8321f');
  },
  offhand: (s) => {
    // Écu en natte de bambou (celle qui roule les makis), cerclé de rouge.
    const natte = (p: V3) => melange(rgb('#b8883c'), rgb('#f8e0a0'), Math.abs(Math.sin(p[2] * 46)));
    ecu(s, { w: 0.42, champ: natte, bord: '#c8321f', ombon: '#1c4a30' });
  },
});

const kinchaku = bouillon({
  id: 'dame-kinchaku', name: 'Dame Kinchaku', role: 'caid', family: 'garnis', matter: P, ingredient: 'Cordon de Dame Kinchaku',
  kind: 'ball', w: 2.2, h: 2.0, color: '#c8801c', top: '#eaaa40',
  face: { brow: 'sournois', mouth: 'rictus' },
  limb: '#8a5010', skin: '#d8901f', flesh: '#fff4d8', juice: '#e8b050', scale: 1.2, radius: 1.2, hp: 14,
  vx: 1.07, vr: 1.15, lid: '#c87c20',
  sculpte: (s) => {
    // Aumônière de tofu frit : panse lourde, plis qui montent se resserrer au col.
    const frit = peint({ bas: '#8c4a08', haut: '#f0ac38', y0: 0, y1: 2.1, tache: ['#a8600c', 0.2, 8], grain: 0.08 });
    const plis = (a: number) => Math.sin(a * 9);
    const col = (y: number) => lisse(1.45, 1.95, y);
    corps(
      s,
      [[0, 0], [0.02, 0.55], [0.14, 0.86], [0.38, 1.04], [0.66, 1.11], [0.95, 1.1], [1.22, 1.03], [1.48, 0.89], [1.68, 0.71], [1.84, 0.52], [1.96, 0.38], [2.06, 0.34]],
      (p, a) => {
        const c = frit(p);
        const devant = p[0] > 0.8 && p[1] > 0.85 && p[1] < 1.55 ? 0 : 1;
        const k = 1 + devant * (0.22 * plis(a) * col(p[1]) + 0.06 * vague(p, 17));
        return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
      },
      { seg: 36, lustre: 0.5, relief: (a, y) => 1 + 0.13 * plis(a) * col(y) },
    );
    // Cloques de friture dorées.
    for (const [y, a, r] of [[0.42, -1.0, 0.16], [0.3, 0.55, 0.12], [1.5, -0.85, 0.11], [0.95, -1.55, 0.14], [0.9, 1.4, 0.13]]) {
      const R = 1.1 * Math.sqrt(Math.max(0, 1 - ((y - 0.85) / 1.25) ** 2));
      galet(s, [Math.cos(a) * R, y, Math.sin(a) * R], [r * 0.55, r, r], peint({ bas: '#b06808', haut: '#fcc858', y0: y - r, y1: y + r, ombre: 0 }), { seg: 9, rangs: 6, lustre: 0.65 });
    }
    // Corolle : le haut de la poche s'évase en volants.
    const volant = peint({ bas: '#b4700c', haut: '#ffc454', y0: 2.05, y1: 2.55, grain: 0.07, ombre: 0 });
    nappe(
      s, 36, 4,
      (i, j) => {
        const a = (i / 36) * TAU;
        const [r, y] = [[0.34, 2.04], [0.42, 2.2], [0.56, 2.36], [0.72, 2.45]][j];
        const o = plis(a) * j * 0.035;
        return [Math.cos(a) * (r + o), y + (j === 3 ? Math.sin(a * 5) * 0.08 : 0), Math.sin(a) * (r + o)];
      },
      (p, i) => melange(volant(p), rgb('#8a4c06'), 0.35 * Math.max(0, -plis((i / 36) * TAU))),
      { boucle: true, double: true, lustre: 0.45, dedans: (p) => [0, p[1] + 0.1, 0] },
    );
    // Trésors : œuf de caille, perles orange, verdure.
    galet(s, [-0.08, 2.4, 0.06], [0.27, 0.32, 0.27], (p) => (vague(p, 19) > 0.55 ? rgb('#a89878') : melange(rgb('#d8ccb0'), rgb('#fffaf0'), lisse(2.2, 2.6, p[1]))), { seg: 14, rangs: 10, lustre: 0.75 });
    for (const [x, y, z] of [[0.24, 2.3, -0.24], [0.3, 2.28, 0.04], [0.05, 2.34, -0.34], [0.28, 2.42, -0.12], [-0.3, 2.3, -0.24]]) {
      galet(s, [x, y, z], [0.1, 0.1, 0.1], peint({ bas: '#d8400c', haut: '#ffa030', y0: y - 0.1, y1: y + 0.1, ombre: 0 }), { seg: 8, rangs: 6, lustre: 0.8 });
    }
    for (const [x, z, k] of [[-0.3, 0.26, 1], [-0.36, -0.06, -1], [0.02, 0.36, 1]]) {
      fil(s, [[x * 0.6, 2.2, z * 0.6], [x, 2.52, z], [x - 0.08, 2.74, z + k * 0.14]], 0.14, peint({ bas: '#2e6c20', haut: '#8cd050', y0: 2.2, y1: 2.75, ombre: 0 }), { long: 7, tour: 4, aplati: 0.25, lustre: 0.45, fin: 0.7 });
    }
    // Cordon de courge séchée : deux tours, grand nœud et pans.
    const cordon = peint({ bas: '#c4aa6c', haut: '#fbeeb8', y0: 1.5, y1: 2.2, grain: 0.09, ombre: 0 });
    for (const [y, r] of [[1.98, 0.4], [2.07, 0.385]]) {
      const pts: V3[] = [];
      for (let i = 0; i < 10; i++) pts.push([Math.cos((i / 10) * TAU) * r, y + (i % 2) * 0.012, Math.sin((i / 10) * TAU) * r]);
      fil(s, pts, 0.09, cordon, { long: 30, tour: 5, ferme: true, lustre: 0.35 });
    }
    for (const k of [-1, 1]) {
      fil(s, [[0.42, 2.02, 0], [0.56, 2.18, k * 0.22], [0.52, 2.08, k * 0.4], [0.5, 1.93, k * 0.24], [0.44, 2.0, 0]], 0.09, cordon, { long: 18, tour: 5, lustre: 0.35 });
      fil(s, [[0.45, 2.0, k * 0.03], [0.68, 1.86, k * 0.2], [0.86, 1.66, k * 0.34], [1.0, 1.46, k * 0.5]], 0.085, cordon, { long: 12, tour: 5, lustre: 0.35 });
      galet(s, [1.02, 1.41, k * 0.52], [0.07, 0.1, 0.07], cordon, { seg: 8, rangs: 6 });
    }
    galet(s, [0.46, 2.02, 0], [0.09, 0.09, 0.1], cordon, { seg: 10, rangs: 7 });
    // Pièce cousue à gros points.
    const piece = (u: number, v: number, ecart: number): V3 => {
      const y = 0.46 + v;
      const a = -1.2 + u;
      const t = (y - 0.38) / 0.28;
      const R = 1.035 + 0.07 * Math.min(1, Math.max(0, t)) + ecart;
      return [Math.cos(a) * R, y, Math.sin(a) * R];
    };
    nappe(s, 4, 3, (i, j) => piece((i / 3 - 0.5) * 0.46, (j / 2 - 0.5) * 0.34, 0.016), peint({ bas: '#8a3c20', haut: '#c86030', y0: 0.3, y1: 0.65, grain: 0.1, ombre: 0 }), { dedans: (p) => [0, p[1], 0] });
    for (const u of [-0.15, 0, 0.15]) for (const v of [-0.17, 0.17]) fil(s, [piece(u, v - 0.05, 0.03), piece(u, v + 0.05, 0.03)], 0.03, uni('#fbeeb8'), { long: 1, tour: 3 });
    // Créole en or.
    const boucle: V3[] = [];
    for (let i = 0; i < 8; i++) boucle.push([0.05 + Math.cos((i / 8) * TAU) * 0.15, 1.06 + Math.sin((i / 8) * TAU) * 0.15, 1.13]);
    fil(s, boucle, 0.055, peint({ bas: '#b8821c', haut: '#ffe070', y0: 0.9, y1: 1.2, ombre: 0 }), { long: 24, tour: 5, ferme: true, lustre: 0.84 });
  },
});

export const GARNIS = { sbire: gyoza, rapide: naruto, tireur: ajitama, costaud: chashu, soutien: noriDef, caid: kinchaku };
