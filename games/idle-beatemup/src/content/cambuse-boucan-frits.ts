// Le Boucan, beignets et pâtes : « Les Frits ». Pâtes dorées et une bassine qui redore.

import { feuille, globe } from './forme-corps';
import { fois, galet, grain, lisse, marbre, melange, miette, ovale, profil, rgb, sculpte, tige, tube, courbeContour, type RGB, type V3 } from './izakaya-braise-outils';
import { anneau, corps, foulard, sangle, silhouette, tricorne, type Rang3 } from './cambuse-boucan-outils';

/** Dorure : creux roux, cœur ambré, crêtes blondes. */
const dorure = (p: V3, f = 9): RGB => {
  const g = grain(p, f);
  return g < 0.5 ? melange(rgb('#94460a'), rgb('#d88a1c'), g * 2) : melange(rgb('#d88a1c'), rgb('#f8d060'), (g - 0.5) * 2);
};

const ACCRA: Rang3[] = [[0.01, 0.14, 0.14], [0.1, 0.25, 0.26], [0.22, 0.29, 0.3], [0.34, 0.27, 0.28], [0.44, 0.19, 0.2], [0.5, 0.08, 0.09]];
const DOMBRE: Rang3[] = [[0.02, 0.09, 0.09], [0.08, 0.18, 0.18], [0.18, 0.21, 0.21], [0.29, 0.18, 0.18], [0.35, 0.08, 0.08]];
const BASSINE: Rang3[] = [[0, 0.3, 0.34], [0.05, 0.39, 0.45], [0.2, 0.48, 0.56], [0.36, 0.53, 0.63], [0.4, 0.57, 0.68]];

export const FRITS = {
  sbire: sculpte({
    id: 'accra', name: 'Accra de morue', role: 'sbire', family: 'frits', matter: 'patisserie',
    kind: 'ball', w: 0.6, h: 0.5, acc: [], lid: '#d8901c', shape: silhouette(ACCRA), eyesAt: 0.58,
    face: { size: 0.86, skinDark: '#3a1804' },
    sculpte: (s) => {
      // Boule dorée toute bosselée, piquée de persil et de morue.
      corps(s, ACCRA, (p) => dorure(p, 11), { seg: 24, lustre: 0.45, relief: (a, y) => 1 + (grain([a * 3.2, y * 13, 0], 1) - 0.5) * 0.34 * lisse(0.45, 1.1, Math.abs(a)) });
      const bosses: [number, number, number, number][] = [[-0.02, 0.5, 0.06, 0.11], [0.05, 0.46, -0.18, 0.085], [-0.12, 0.42, 0.2, 0.1], [-0.06, 0.16, 0.3, 0.09], [-0.04, 0.3, -0.31, 0.085], [-0.2, 0.3, 0.06, 0.12]];
      for (const [x, y, z, r] of bosses) globe(s, [x, y, z], [r * 1.5, r * 1.35, r * 1.5], { color: '#b8640e', top: '#f4c248', lustre: 0.45, segments: 9, rangs: 6 });
      for (let i = 0; i < 15; i++) {
        const a = i * 2.39996, y = 0.07 + (i % 7) * 0.062;
        const k = 0.28 * Math.sqrt(Math.max(0.1, 1 - ((y - 0.25) / 0.27) ** 2));
        if (Math.cos(a) > 0.6 && y > 0.12 && y < 0.42) continue;
        miette(s, [Math.cos(a) * k, y, Math.sin(a) * k], 0.022, i % 3 ? '#4a8a20' : '#f8ecc8', 0.3);
      }
    },
    limb: '#7a4a10', skin: '#d8901c', flesh: '#f8e4a8', juice: '#e8b040', hp: 3,
  }),

  rapide: sculpte({
    id: 'dombre', name: 'Dombré', role: 'rapide', family: 'frits', matter: 'patisserie',
    kind: 'ball', w: 0.42, h: 0.36, acc: [], lid: '#e8dcbc', shape: silhouette(DOMBRE), eyesAt: 0.55,
    face: { brow: 'sournois', mouth: 'dents', size: 0.72, spread: 0.056 },
    sculpte: (s) => {
      // Petite bille de pâte pâle, roulée à la paume, enfarinée et très pressée.
      corps(s, DOMBRE, (p) => {
        const c = melange(rgb('#c0a470'), rgb('#f2e8cc'), lisse(0, 0.3, p[1]));
        return melange(c, rgb('#fbf6e8'), lisse(0.6, 0.85, grain(p, 17)) * 0.8);
      }, { seg: 20, lustre: 0.12 });
      // Toupet de pâte qui file vers l'arrière.
      tube(s, [[-0.02, 0.33, 0], [-0.1, 0.42, 0.04], [-0.22, 0.42, 0.1]], (t) => [0.06 * (1 - t * 0.85), 0.05 * (1 - t * 0.85)], 6, 6, rgb('#f2e8cc'), { lustre: 0.1 });
      // Traînée de farine derrière lui.
      for (const [y, z, r] of [[0.09, 0.3, 0.09], [0.19, 0.4, 0.065], [0.07, 0.46, 0.05]]) globe(s, [-0.08, y, z], [r * 1.5, r * 1.3, r * 1.5], { color: '#e0d4b4', top: '#fbf6e8', lustre: 0.05, segments: 8, rangs: 5 });
      // Trois traits de vitesse.
      for (const [y, l] of [[0.3, 0.2], [0.2, 0.3], [0.1, 0.16]]) tige(s, [-0.14, y, 0.28], [-0.14, y, 0.28 + l], 0.012, 0.003, rgb('#fff8e8'), 0.1, 4);
      // Mini foulard bleu.
      foulard(s, 0.29, 0.17, 0.17, '#2a6f8f');
    },
    limb: '#a88a58', skin: '#e8dcbc', flesh: '#fbf6e4', juice: '#e8dcb0', hp: 2,
  }),

  tireur: sculpte({
    id: 'kassave', name: 'Kassave', role: 'tireur', family: 'frits', matter: 'patisserie',
    kind: 'disc', w: 0.86, h: 0.86, d: 0.1, acc: [], lid: '#e0c890',
    face: { mouth: 'moue', x: 0.075, size: 0.95 },
    sculpte: (s) => {
      // Galette de manioc : mince et grande, grain serré, taches de platine, bord cassé.
      galet(s, {
        y: 0.43, contour: (a) => { const k = 0.43 * (1 + (grain([a * 5, 0, 0], 1) - 0.5) * 0.11 - (Math.abs(a - 1.15) < 0.16 ? 0.14 : 0)); return [Math.cos(a) * k, Math.sin(a) * k]; },
        avant: 0.055, arriere: 0.05, seg: 46, lustre: 0.12,
        couches: [[0, -1], [0.82, -0.9], [0.98, -0.45], [1, 0.3], [0.93, 0.95], [0.8, 1], [0.64, 1], [0.48, 1], [0.32, 1], [0.16, 1], [0, 1]],
        bosse: (p) => (grain(p, 17) - 0.5) * 0.016,
      }, (p, sc) => {
        let c = melange(rgb('#e8d4a0'), rgb('#faf0d0'), grain(p, 30));
        c = melange(c, rgb('#b0742c'), lisse(0.56, 0.74, grain(p, 6.5, 2)) * 0.95);
        return melange(c, rgb('#9a5c1c'), lisse(0.88, 1, sc) * 0.8);
      });
      // Bandeau de matelot.
      tube(s, [[0.04, 0.7, -0.36], [0.075, 0.75, -0.18], [0.08, 0.765, 0], [0.075, 0.75, 0.18], [0.04, 0.7, 0.36]], () => [0.055, 0.016], 14, 6, rgb('#c8321e'), { plat: [0, 1, 0], lustre: 0.1 });
      for (const k of [0, 1]) tube(s, [[0.02, 0.7, -0.37], [0, 0.66 - k * 0.04, -0.47], [-0.02, 0.56 - k * 0.1, -0.48 - k * 0.04]], (t) => [0.025 + t * 0.02, 0.008], 5, 5, rgb('#c8321e'));
    },
    projectile: (s) => {
      galet(s, { y: 0, contour: ovale(0.15, 0.15, 0.05, 7), avant: 0.022, seg: 16, lustre: 0.1 }, (p, sc) => (sc > 0.8 || grain(p, 14) > 0.62 ? rgb('#b0742c') : rgb('#f4e6bc')));
    },
    limb: '#a8844c', skin: '#e0c890', flesh: '#faf0d0', juice: '#e8d098', hp: 2,
  }),

  costaud: sculpte({
    id: 'pain-beurre', name: 'Pain au beurre', role: 'costaud', family: 'frits', matter: 'patisserie',
    kind: 'dome', w: 1.06, h: 1.4, acc: [], lid: '#b8661c',
    face: { mouth: 'dents', x: 0.475, y: 0.72, size: 1.3, spread: 0.11, skinDark: '#3a1604' },
    sculpte: (s) => {
      // Brioche tressée en colosse : deux brins qui se croisent en épaisses boucles.
      const mie = (p: V3): RGB => {
        const c = melange(rgb('#a0500e'), rgb('#eaa834'), lisse(0.3, 0.75, grain(p, 3, 4)) * 0.6 + lisse(0.1, 1.3, p[1]) * 0.4);
        return fois(c, 0.9 + grain(p, 15) * 0.2);
      };
      // Âme de la brioche, derrière le visage.
      profil(s, [{ y: 0, x: 0.3, z: 0.34 }, { y: 0.2, x: 0.42, z: 0.42 }, { y: 0.6, x: 0.45, z: 0.4 }, { y: 0.95, x: 0.45, z: 0.38 }, { y: 1.2, x: 0.3, z: 0.3 }], mie, { seg: 18, lustre: 0.6 });
      // Bouillons de la tresse : un étage sur deux de chaque côté, en chevrons.
      const boudin = (y: number, k: number, r: number) =>
        tube(s, [[0.12, y + r * 0.95, -k * 0.04], [0.33, y + r * 0.35, k * 0.26], [0.18, y - r * 0.1, k * 0.52], [-0.14, y - r * 0.25, k * 0.42]], (t) => { const v = r * (0.35 + 0.75 * Math.sin(Math.PI * (0.12 + t * 0.78))); return [v, v]; }, 10, 9, mie, { lustre: 0.65 });
      for (let i = 0; i < 4; i++) {
        boudin(0.14 + i * 0.3, i % 2 ? 1 : -1, 0.21);
        boudin(0.29 + i * 0.3, i % 2 ? -1 : 1, i === 3 ? 0.15 : 0.19);
      }
      // Nœud du haut et grains de sucre.
      tube(s, [[0, 1.3, -0.14], [0.02, 1.46, -0.02], [0, 1.4, 0.14], [-0.02, 1.33, 0.02]], () => [0.1, 0.1], 10, 8, mie, { lustre: 0.65 });
      for (let i = 0; i < 16; i++) {
        const a = i * 2.39996;
        miette(s, [Math.cos(a) * 0.2 + 0.05, 1.36 - (i % 4) * 0.035, Math.sin(a) * 0.3], 0.028, '#f8f0dc', 0.2);
      }
      // Ceinture de toile à voile et grosse motte de beurre en boucle.
      sangle(s, 0.2, 0.55, 0.56, 0.14, '#e6d8b8', 0.1);
      s.rbox(0.09, 0.19, 0.25, 0.04, { color: '#e8c038', top: '#fbe880', pos: [0.58, 0.2, 0], shade: 0.15 });
    },
    limb: '#8a4a0c', skin: '#b8661c', flesh: '#f8d888', juice: '#e8b848', hp: 7,
  }),

  soutien: sculpte({
    id: 'bassine-friture', name: 'Bassine à friture', role: 'soutien', family: 'frits', matter: 'patisserie', ingredient: 'Huile de friture',
    kind: 'drum', w: 1.04, h: 0.4, d: 1.24, acc: [], lid: '#3e5064', shape: silhouette(BASSINE), eyesAt: 0.6,
    face: { brow: 'blase', mouth: 'moue', size: 1.2, x: 0.56, y: 0.25, spread: 0.105, skinDark: '#f0c070', iris: '#e8a020' },
    sculpte: (s) => {
      // Large bassine noire évasée, huile dorée qui grésille, écumoire et deux accras.
      corps(s, BASSINE, (p) => {
        const c = melange(rgb('#18222e'), rgb('#4c6076'), lisse(0, 0.4, p[1]));
        const reflet = lisse(0.7, 0.95, Math.sin(Math.atan2(p[2], p[0]) * 2.5 + 0.7));
        return fois(melange(c, rgb('#9ab0c4'), reflet * 0.4), 0.9 + grain(p, 9) * 0.2);
      }, { seg: 28, lustre: 0.75 });
      sangle(s, 0.41, 0.575, 0.685, 0.06, '#5a525a', 0.85);
      profil(s, [{ y: 0.37, x: 0.54, z: 0.65 }, { y: 0.44, x: 0.3, z: 0.36 }, { y: 0.46, x: 0.1, z: 0.12 }], (p) => melange(rgb('#c87406'), rgb('#f8c428'), grain(p, 6)), { seg: 24, lustre: 0.9, ouvertBas: true });
      for (const [x, z, r] of [[0.3, 0.1, 0.05], [0.14, -0.28, 0.065], [-0.2, 0.3, 0.055], [0.36, -0.14, 0.035], [-0.05, 0.02, 0.04], [0.2, 0.34, 0.045]]) {
        profil(s, [{ y: 0.43, x: r, z: r, cx: x, cz: z }, { y: 0.43 + r * 0.8, x: r * 0.55, z: r * 0.55, cx: x, cz: z }], () => rgb('#ffe070'), { seg: 9, lustre: 0.95, ouvertBas: true });
      }
      for (const [x, z, r] of [[-0.16, -0.2, 0.13], [0.05, 0.22, 0.11]]) {
        miette(s, [x, 0.48, z], r, '#d8881a', 0.45);
        miette(s, [x + 0.06, 0.5, z + 0.05], r * 0.6, '#f0b838', 0.45);
      }
      for (const k of [-1, 1]) tube(s, [[0.05, 0.36, k * 0.63], [0, 0.44, k * 0.82], [-0.05, 0.36, k * 0.63]], () => [0.036, 0.036], 10, 6, rgb('#6a626a'), { lustre: 0.82 });
      // Écumoire plantée.
      tube(s, [[-0.2, 0.45, 0.28], [-0.3, 0.8, 0.46], [-0.34, 1.02, 0.55]], () => [0.03, 0.03], 6, 6, rgb('#a8acb4'), { lustre: 0.85 });
      galet(s, { x: -0.34, y: 1.14, z: 0.6, contour: ovale(0.14, 0.14), avant: 0.025, seg: 16, lustre: 0.85 }, (p) => (grain(p, 30) > 0.62 ? rgb('#3a3438') : rgb('#c8ccd4')));
    },
    limb: '#3a343a',
    skin: '#3a343a', flesh: '#f8c030', juice: '#e8a010', hp: 4,
  }),

  caid: sculpte({
    id: 'gros-bokit', name: 'Le Gros Bokit', role: 'caid', family: 'frits', matter: 'patisserie', ingredient: 'Bokit du Gros Bokit',
    kind: 'slab', w: 2.6, h: 1.9, d: 0.8, acc: [], lid: '#c87a1c',
    face: { brow: 'colere', mouth: 'cri', iris: '#c8501c', x: 0.45, y: 1.48, size: 2.2, spread: 0.19, skinDark: '#3a1402' },
    sculpte: (s) => {
      // Demi-lune de pain frit géante : deux lèvres de pâte bombées et la garniture entre.
      const pain = (p: V3, sc: number, f: number): RGB => {
        const c = melange(rgb('#b4640e'), rgb('#f2b640'), lisse(0.28, 0.75, grain(p, 3.2)) * 0.75 + lisse(0.3, 1.8, p[1]) * 0.3);
        const cloque = lisse(0.68, 0.8, grain(p, 5.5, 8));
        return fois(melange(c, rgb('#fbdc84'), cloque * 0.8), (0.92 + grain(p, 13) * 0.16) * (sc > 0.9 && f > -0.5 ? 0.82 : 1));
      };
      // Une seule pièce de pâte : dos en demi-cercle au bord pincé, ventre presque plat,
      // coins pointus fermés.
      const lune = (a: number): [number, number] => {
        const c = Math.cos(a), sn = Math.sin(a);
        const pince = sn > 0 ? 1 + 0.035 * Math.abs(Math.sin(a * 17)) : 1;
        return [c * 1.38 * pince, (sn >= 0 ? sn ** 0.82 * 1.55 : sn * 0.34) * pince];
      };
      galet(s, {
        y: 0.42, contour: lune, avant: 0.4, arriere: 0.34, seg: 72, lustre: 0.45,
        couches: [[0, -1], [0.7, -0.96], [0.95, -0.6], [1, -0.05], [0.95, 0.5], [0.84, 0.66], [0.8, 0.92], [0.5, 1], [0, 1]],
        bosse: (p, f) => (f > 0 ? (grain(p, 5) - 0.5) * 0.02 : 0),
      }, (p, sc, f) => (sc > 0.82 ? fois(rgb('#a85a0c'), 0.85 + grain(p, 10) * 0.35) : pain(p, sc, f)));
      // La fente : un grand croissant sombre en sourire, qui n'atteint pas les coins.
      const fente = courbeContour([[-1.02, 0.2], [-0.62, -0.13], [0, -0.24], [0.62, -0.13], [1.02, 0.2], [0.55, 0.13], [0, 0.17], [-0.55, 0.13]], 6);
      galet(s, { x: 0.3, y: 0.86, contour: fente, avant: 0.13, arriere: 0.05, seg: 48, lustre: 0.2, couches: [[0, -1], [1, 0], [0.9, 1], [0.5, 1], [0, 1]] }, () => rgb('#2a0c04'));
      // Lèvres de pâte boursouflée autour de la fente.
      const levre = (pts: [number, number][], r: number) =>
        tube(s, pts.map(([z, y]): V3 => [0.44 - z * z * 0.04, y, z]), (t) => { const k = r * (0.25 + 0.75 * Math.sin(Math.PI * (0.06 + t * 0.88))); return [k, k]; }, 26, 8, (p) => fois(dorure(p, 7), 1.08), { lustre: 0.5 });
      levre([[-1.1, 1.1], [-0.6, 1.02], [0, 1.05], [0.6, 1.02], [1.1, 1.1]], 0.085);
      levre([[-1.1, 1.06], [-0.66, 0.69], [0, 0.56], [0.66, 0.69], [1.1, 1.06]], 0.12);
      // Garniture : salade frisée au bord bas, tomate, effiloché de morue, deux dents.
      const salade = marbre('#2c6a14', '#9ad048', 0.6, 0.9, 0.25, 7);
      const n = 26;
      tube(s, Array.from({ length: n + 1 }, (_, i): V3 => {
        const u = (i / n) * 2 - 1;
        return [0.48, 0.66 + u * u * 0.34 + (i % 2) * 0.07, u * 0.86];
      }), () => [0.055, 0.028], 40, 6, salade, { plat: [0, 1, 0], lustre: 0.35 });
      for (const [z, y] of [[-0.56, 0.82], [0.54, 0.82]]) galet(s, { x: 0.43, y, z, contour: ovale(0.16, 0.085), avant: 0.07, arriere: 0.03, seg: 16, lustre: 0.75 }, (_p, sc) => (sc > 0.78 ? rgb('#b81c10') : rgb('#ea5230')));
      for (let i = 0; i < 6; i++) miette(s, [0.46, 0.76 + (i % 3) * 0.015, -0.34 + i * 0.135], 0.06, i % 2 ? '#f4e8cc' : '#e8d4a8', 0.35, [0.7, 0.55, 1.5]);
      for (const [z, l] of [[-0.19, 0.13], [0.18, 0.1]]) tube(s, [[0.54, 1.03, z], [0.55, 1.03 - l, z]], (t) => [0.05 * (1 - t) + 0.005, 0.04 * (1 - t) + 0.005], 3, 5, rgb('#fbf4e0'), { lustre: 0.45 });
      // Feuille d'oignon-pays en moustache et anneau d'or.
      for (const k of [-1, 1]) feuille(s, [[0.5, 1.17, k * 0.14], [0.57, 1.11, k * 0.55], [0.52, 1.25, k * 0.86]], 0.14, '#3a7a1c', '#a8d458', { plat: [0, 1, 0.2], lustre: 0.3, frise: 0 });
      anneau(s, [0.3, 0.3, -1.3], 0.15);
      tricorne(s, 1.89, 0.6, -0.02);
      
    },
    limb: '#8a4a0c', glove: '#e6d8b8', skin: '#c87a1c', flesh: '#f8e0a0', juice: '#e8a030', scale: 1.08, radius: 1.25, stain: 6, hp: 14,
  }),
};
