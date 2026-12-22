// Friture : « La Grande Friture ». Panure dorée en relief.

import { shield, strip } from './kit';
import type { Shape } from '../render/lowpoly';
import {
  fois, galet, grain, lisse, marbre, melange, miette, ovale, profil, rgb, sculpte, tige, tube,
  type RGB, type V3,
} from './izakaya-braise-outils';
import { chaine } from './izakaya-braise-outils';

/** Dorure d'une friture : creux roux, crêtes blondes. */
const dorure = (p: V3, f = 11): RGB => {
  const g = grain(p, f);
  return g < 0.5 ? melange(rgb('#b05e10'), rgb('#e29a24'), g * 2) : melange(rgb('#e29a24'), rgb('#f8d468'), (g - 0.5) * 2);
};

const MIETTES = ['#f6cc62', '#e8a62e', '#d48a1c', '#fbe08c'];

/** Sème des miettes de panure en des points donnés. */
function panure(s: Shape, pts: V3[], r: number): void {
  pts.forEach((p, i) => miette(s, p, r * (0.8 + (i % 3) * 0.2), MIETTES[i % MIETTES.length]));
}

export const FRITURE = {
  sbire: sculpte({
    id: 'tempura-patate', name: 'Tempura de patate douce', role: 'sbire', family: 'friture', matter: 'patisserie',
    kind: 'disc', w: 0.66, h: 0.66, d: 0.18, acc: [], lid: '#e8b030',
    face: { x: 0.125 },
    sculpte: (s) => {
      // Rondelle en biais : chair d'or fibreuse, large peau violette froissée.
      galet(s, {
        y: 0.41, contour: ovale(0.4, 0.5, 0.018, 7), avant: 0.12, arriere: 0.1, seg: 28,
        couches: [[0, -1], [0.7, -0.95], [0.95, -0.6], [1, -0.1], [0.99, 0.45], [0.91, 0.82], [0.8, 0.98], [0.78, 1], [0.45, 0.98], [0, 1]],
      }, (p, sc, f) => {
        if (sc > 0.79 || f < -0.5) return fois(rgb(grain(p, 16) > 0.55 ? '#8e2878' : '#5e1256'), 0.8 + p[1] * 0.45);
        const fibre = grain([0, Math.atan2(p[1] - 0.41, p[2]) * 0.55, sc], 9);
        return fois(melange(rgb('#e89416'), rgb('#fbcf48'), sc * 0.7 + (fibre - 0.5)), 0.9 + p[1] * 0.18);
      });
      // Queue de racine.
      tube(s, [[-0.02, 0.88, -0.02], [-0.03, 1.0, -0.06], [-0.02, 1.07, -0.15]], (t) => { const r = 0.07 * (1 - t) + 0.006; return [r, r]; }, 5, 6, rgb('#74186a'), { lustre: 0.2 });
      // Ailes de pâte à frire accrochées au bord, en grappes dentelées.
      const grappes: [number, number][] = [[0.3, 1], [1.95, 0.8], [2.6, 1], [3.5, 0.9], [4.35, 0.8], [5.6, 1]];
      grappes.forEach(([a, k], n) => {
        for (let i = 0; i < 5; i++) {
          const u = a + (i - 2) * 0.13;
          const e = 1 + (i % 2) * 0.09;
          miette(s, [-0.05 - (i % 3) * 0.02, 0.41 + Math.sin(u) * 0.5 * e, Math.cos(u) * 0.4 * e], 0.07 * k * (1 - Math.abs(i - 2) * 0.16), MIETTES[(i + n) % 4]);
        }
      });
    },
    limb: '#8a5a1a', skin: '#e8a830', flesh: '#ffc840', juice: '#f0c050', hp: 3,
  }),

  rapide: sculpte({
    id: 'renkon', name: 'Renkon', role: 'rapide', family: 'friture', matter: 'legume',
    kind: 'disc', w: 0.66, h: 0.66, d: 0.11, acc: [], lid: '#e8d4a4',
    face: { brow: 'sournois', mouth: 'dents', x: 0.085 },
    sculpte: (s) => {
      // Racine de lotus : bord festonné, frit et doré, chair ivoire.
      galet(s, {
        y: 0.33, contour: ovale(0.345, 0.345, 0.045, 9), avant: 0.073, arriere: 0.06, seg: 36,
        couches: [[0, -1], [0.75, -0.95], [0.97, -0.55], [1, 0.1], [0.93, 0.8], [0.84, 1], [0.76, 0.96], [0.4, 1], [0, 1]],
      }, (p, sc, f) => {
        if (sc > 0.83 || f < -0.5) return dorure(p, 14);
        return fois(melange(rgb('#f6ead0'), rgb('#dcb878'), lisse(0.55, 0.85, sc)), 0.94 + (grain(p, 18) - 0.5) * 0.12);
      });
      // Les trous : liseré brun, fond sombre, ombre en haut.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.55;
        const y = 0.33 + Math.sin(a) * 0.235, z = Math.cos(a) * 0.235;
        const r = i % 2 ? 0.052 : 0.063;
        galet(s, { x: 0.068, y, z, contour: ovale(r, r * 1.15), avant: 0.012, seg: 10, couches: [[0, -1], [1, 0], [0.82, 1], [0.66, 0.5], [0, 0.6]] },
          (p, sc) => (sc > 0.7 ? rgb('#a87430') : melange(rgb('#2e1606'), rgb('#6a4018'), lisse(y + 0.04, y - 0.05, p[1]))));
      }
      panure(s, [[0, 0.68, 0.12], [0.02, 0.6, -0.27], [-0.02, 0.2, 0.33], [0.01, 0.04, -0.14], [-0.01, 0.4, -0.35]], 0.032);
    },
    limb: '#8a6a3a', skin: '#d8a860', flesh: '#f8ecc8', juice: '#e8d098', hp: 2,
  }),

  tireur: sculpte({
    id: 'kakiage', name: 'Kakiage', role: 'tireur', family: 'friture', matter: 'patisserie',
    kind: 'ball', w: 0.7, h: 0.56, d: 0.66, acc: [], lid: '#e29a24',
    face: { mouth: 'moue' },
    sculpte: (s) => {
      // Galette en nid : masse bosselée, lisse seulement autour du visage.
      const bosses = (a: number, y: number) => 1 + (grain([a * 2.2, y * 9, 0], 1, 5) - 0.45) * 0.42 * lisse(0.5, 1.15, Math.abs(a));
      profil(s, [
        { y: 0.01, x: 0.17, z: 0.16 }, { y: 0.09, x: 0.29, z: 0.28 }, { y: 0.19, x: 0.34, z: 0.33 }, { y: 0.3, x: 0.35, z: 0.33 },
        { y: 0.41, x: 0.32, z: 0.3 }, { y: 0.5, x: 0.23, z: 0.22 }, { y: 0.55, x: 0.11, z: 0.11 },
      ], (p) => dorure(p, 10), { seg: 18, relief: bosses, lustre: 0.2 });
      // Julienne prise dans la pâte : carotte, haricot vert, oignon.
      const veg = ['#ee6c14', '#4c9a2c', '#f6eed2'];
      for (let i = 0; i < 13; i++) {
        const a = -2.2 + i * 0.37;
        const haut = Math.cos(a);
        const bout: V3 = [-0.2 + ((i * 5) % 4) * 0.08, 0.3 + haut * (0.42 + (i % 3) * 0.05), Math.sin(a) * (0.5 + (i % 2) * 0.06)];
        tige(s, [-0.1 + (i % 3) * 0.05, 0.3 + haut * 0.12, Math.sin(a) * 0.14], bout, 0.036, 0.022, marbre(veg[i % 3], veg[i % 3], 0, 1, 0.12, 14), 0.3, 5);
        miette(s, [bout[0] * 0.5, 0.3 + (bout[1] - 0.3) * 0.62, bout[2] * 0.62], 0.075, MIETTES[i % 4]);
      }
      panure(s, [[0.24, 0.05, 0.2], [0.22, 0.04, -0.22], [0.25, 0.46, 0.17], [0.26, 0.45, -0.16], [0.1, 0.55, 0.08], [0.33, 0.07, 0.0], [0.19, 0.28, 0.3], [0.18, 0.27, -0.31]], 0.048);
    },
    projectile: (s) => {
      tige(s, [-0.14, -0.05, 0], [0.14, 0.05, 0], 0.035, 0.02, rgb('#ee6c14'));
      tige(s, [0, -0.1, 0.03], [0.04, 0.12, -0.03], 0.03, 0.018, rgb('#4c9a2c'));
      miette(s, [0, 0, 0], 0.07, '#f0b844');
    },
    limb: '#8a5a1a', skin: '#e8a830', flesh: '#f8d888', juice: '#e8b040', hp: 2,
  }),

  costaud: sculpte({
    id: 'tonkatsu', name: 'Tonkatsu', role: 'costaud', family: 'friture', matter: 'viande',
    kind: 'slab', w: 1.3, h: 1.05, d: 0.45, acc: [], lid: '#d88c1e',
    face: { mouth: 'dents', x: 0.245 },
    sculpte: (s) => {
      // Escalope tranchée en trois : les coupes s'ouvrent en éventail et montrent
      // la croûte, la chair pâle et le cœur rosé.
      const tranche = (z: number, y: number, hw: number, hh: number, penche: number, x: number, coupe: boolean) => {
        const contour = (a: number): [number, number] => {
          const c = Math.cos(a), sn = Math.sin(a);
          const py = Math.sign(sn) * Math.abs(sn) ** 0.62 * hh * (1 + 0.03 * Math.sin(a * 5));
          const pz = Math.sign(c) * Math.abs(c) ** 0.55 * hw;
          return [pz - py * penche, py];
        };
        galet(s, {
          x, y, z, contour, avant: coupe ? 0.19 : 0.21, arriere: 0.19, seg: coupe ? 18 : 26, lustre: 0.12,
          couches: coupe ? [[0, -1], [0.9, -0.6], [1, 0], [0.93, 0.75], [0.76, 1], [0.4, 1], [0, 1]] : undefined,
          bosse: (p) => (grain(p, 13, 3) - 0.5) * (coupe ? 0.012 : 0.04),
        }, (p, sc, fr) => {
          // Les tranches en éventail montrent leur coupe : bord frit, chair claire, rosé.
          if (coupe && fr > 0.8 && sc < 0.8) return rgb(sc < 0.02 ? '#e89088' : sc < 0.5 ? '#f6cca4' : '#fdeec6');
          const croute = fois(dorure(p, 12), 0.76 + lisse(0, 1, p[1]) * 0.18);
          // Sauce brune nappée sur la crête, au bord qui coule.
          const bord = y + hh * 0.66 - Math.max(0, Math.sin(p[2] * 17 + 1)) ** 2 * 0.13;
          return melange(croute, rgb(grain(p, 7) > 0.62 ? '#6a2808' : '#3a1204'), lisse(bord - 0.05, bord + 0.03, p[1]));
        });
        // Chapelure en relief sur le pourtour.
        const n = coupe ? 3 : 10;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + z;
          const [cz, cy] = contour(a);
          miette(s, [x + ((i % 3) - 1) * 0.08, y + cy * 0.99, z + cz * 0.99], 0.034 + (i % 3) * 0.008, MIETTES[i % 4]);
        }
      };
      tranche(0, 0.55, 0.32, 0.53, 0, 0.02, false);
      for (const k of [-1, 1]) {
        tranche(k * 0.4, 0.52, 0.12, 0.48, k * 0.1, -0.02, true);
        tranche(k * 0.57, 0.47, 0.12, 0.43, k * 0.2, -0.06, true);
      }
      // Trois coulées brillantes qui débordent du nappage, et des graines de sésame.
      const sauce = rgb('#3a1204');
      for (const [z, y, h] of [[-0.23, 0.96, 0.1], [0.23, 0.96, 0.13], [-0.45, 0.84, 0.09]]) {
        tube(s, [[0.222, y, z], [0.238, y - h * 0.6, z], [0.238, y - h, z]], (t) => [0.02 + t * 0.022, 0.018], 6, 6, sauce, { lustre: 0.85 });
      }
      for (const [z, y] of [[-0.14, 0.98], [0.03, 1.02], [0.15, 0.97], [-0.04, 0.93]]) miette(s, [0.232, y, z], 0.022, '#fbe8b0', 0.4, [0.5, 0.7, 1.3]);
      chaine(s, 11, 0.056, (u) => [0.275, 0.44 - (1 - u * u) * 0.2, u * 0.5]);
      // Coussin de chou émincé très fin, bas et fourni.
      const vert = ['#e8f4c4', '#c4e088', '#f6fadc'];
      for (let i = 0; i < 9; i++) {
        const z = -0.62 + i * 0.155;
        const h = 0.05 + ((i * 5) % 7) * 0.014;
        tube(s, [[0.16 + (i % 3) * 0.07, -0.05, z - 0.08], [0.28 + (i % 4) * 0.03, h, z], [0.3 + (i % 2) * 0.07, -0.04, z + 0.09]],
          () => [0.03, 0.018], 4, 3, rgb(vert[i % 3]));
      }
      // Quartier de citron posé dans le chou.
      galet(s, { x: 0.36, y: 0.11, z: 0.57, contour: (a) => [Math.cos(a) * 0.14, Math.max(-0.03, Math.sin(a) * 0.14)], avant: 0.05, seg: 16 },
        (_p, sc) => rgb(sc > 0.92 ? '#f4c818' : sc > 0.6 ? '#fdf6c0' : '#fbe458'));
    },
    limb: '#6a3a10', radius: 0.62, skin: '#c88020', flesh: '#f4dcc0', juice: '#a86830', stain: 6, hp: 7,
  }),

  soutien: sculpte({
    id: 'tentsuyu', name: 'Bol de tentsuyu', role: 'soutien', family: 'friture', matter: 'legume',
    kind: 'drum', w: 0.74, h: 0.56, acc: [], lid: '#e8e2d2',
    face: { brow: 'blase', mouth: 'moue' },
    sculpte: (s, b) => {
      // Bol de porcelaine à pied, peint de vagues bleues.
      const bleu = rgb('#2c4c86');
      profil(s, [
        { y: 0, x: 0.27, z: 0.27 }, { y: 0.05, x: 0.26, z: 0.26 }, { y: 0.09, x: 0.31, z: 0.31 }, { y: 0.17, x: 0.355, z: 0.355 },
        { y: 0.3, x: 0.372, z: 0.372 }, { y: 0.43, x: 0.38, z: 0.38 }, { y: 0.52, x: 0.402, z: 0.402 }, { y: 0.58, x: 0.43, z: 0.43 }, { y: 0.6, x: 0.415, z: 0.415 },
      ], (p) => {
        const a = Math.atan2(p[2], p[0]);
        if (p[1] < 0.06 || p[1] > 0.55) return bleu;
        if (p[1] < 0.19 && p[1] > 0.1 + Math.abs(Math.sin(a * 6)) * 0.05) return bleu;
        return fois(melange(rgb('#d8d0bc'), rgb('#faf6ea'), lisse(0.05, 0.5, p[1])), 0.97 + grain(p, 8) * 0.06);
      }, { seg: 26, lustre: 0.6, ouvertHaut: true });
      profil(s, [{ y: 0.52, x: 0.385, z: 0.385 }, { y: 0.6, x: 0.417, z: 0.417 }], rgb('#cfc6ae'), { seg: 22, ouvertBas: true, ouvertHaut: true });
      profil(s, [{ y: 0.545, x: 0.39, z: 0.39 }, { y: 0.55, x: 0.24, z: 0.24 }], (p) => melange(rgb('#6a3206'), rgb('#c07a22'), grain(p, 7)), { seg: 22, lustre: 0.8, ouvertBas: true });
      // Radis râpé en petite montagne grumeleuse, gingembre au sommet.
      profil(s, [{ y: 0.53, x: 0.2, z: 0.21 }, { y: 0.62, x: 0.17, z: 0.17 }, { y: 0.7, x: 0.11, z: 0.11 }, { y: 0.75, x: 0.04, z: 0.04 }],
        (p) => fois(rgb('#f4f4ec'), 0.86 + grain(p, 30) * 0.22), { seg: 14, relief: (a, y) => 1 + (grain([a * 5, y * 30, 0], 1) - 0.5) * 0.3 });
      for (let i = 0; i < 6; i++) miette(s, [0.02 + Math.cos(i) * 0.04, 0.755 + (i % 2) * 0.02, Math.sin(i * 2.3) * 0.05], 0.03, i % 2 ? '#e8b030' : '#f4cc58', 0.4);
      // Feuille de shiso et cuillère posée.
      galet(s, { x: -0.16, y: 0.66, z: -0.2, contour: ovale(0.13, 0.17, 0.1, 8), avant: 0.012, seg: 16 }, (p, sc) => rgb(sc < 0.3 || grain(p, 20) > 0.6 ? '#6aa832' : '#3f7a1e'));
      strip(s, b, -0.24, 0.24, 0.42, 0.03, '#2c4c86');
    },
    offhand: shield('#3a5a8a', '#e8e4d8'), limb: '#3a5a8a',
    skin: '#e8e4d8', flesh: '#b86a20', juice: '#8a4a10', hp: 4,
  }),

  caid: sculpte({
    id: 'duc-croustillant', name: 'Le Duc Croustillant', role: 'caid', family: 'friture', matter: 'patisserie', ingredient: 'Croûte du Duc',
    kind: 'long', w: 1.3, h: 2.2, acc: [], lid: '#e8a830',
    face: { brow: 'sournois', mouth: 'rictus', x: 0.62 },
    sculpte: (s) => {
      // Crevette tempura géante : armure de pâte à frire en volants superposés.
      const lisseDevant = (a: number) => lisse(0.55, 1.1, Math.abs(a));
      const volants = (a: number, y: number) => {
        const t = (y / 0.51) % 1;
        const dent = (grain([a * 4, Math.floor(y / 0.51) * 3, 0], 1, 9) - 0.5) * 0.2;
        return 1 + (0.13 * (1 - t) + dent) * lisseDevant(a) - (a > 2.2 || a < -2.2 ? 0.04 : 0);
      };
      const rangs = [{ y: 0, x: 0.38, z: 0.4 }];
      const rayon = (y: number) => (y < 0.45 ? 0.46 + y * 0.36 : y < 1.6 ? 0.61 + Math.sin(y * 2.4) * 0.012 : 0.61 - (y - 1.6) * 0.33);
      for (let y = 0.1; y <= 2.15; y += 0.17) rangs.push({ y, x: rayon(y), z: rayon(y) * 1.06 });
      rangs.push({ y: 2.27, x: 0.2, z: 0.22 });
      profil(s, rangs, (p) => fois(dorure(p, 6.5), 0.86 + ((p[1] / 0.51) % 1) * 0.22), { seg: 30, relief: volants, lustre: 0.15 });
      // Crêtes de panure sur les flancs et le dos.
      for (let i = 0; i < 40; i++) {
        const y = 0.12 + (i % 7) * 0.31;
        const a = (i % 2 ? 1 : -1) * (0.95 + ((i * 5) % 8) * 0.27);
        const r = rayon(y) * 1.1;
        miette(s, [Math.cos(a) * r, y + (i % 3) * 0.05, Math.sin(a) * r * 1.05], 0.075 + (i % 3) * 0.02, MIETTES[i % 4]);
      }
      // Panache de queue rouge : trois éventails nacrés, rayés.
      for (const [dz, dx, k] of [[0, -0.06, 1.1], [0.42, -0.1, 0.85], [-0.42, -0.1, 0.85]]) {
        const pied: V3 = [-0.12, 2.18, dz * 0.25];
        for (let r = -1; r <= 1; r++) {
          const bout: V3 = [dx - 0.16 - Math.abs(r) * 0.08, 2.18 + (0.82 - Math.abs(r) * 0.14) * k, dz * 1.5 + r * 0.2 * k];
          const mid: V3 = [(pied[0] + bout[0]) / 2 + 0.06, (pied[1] + bout[1]) / 2 + 0.03, (pied[2] + bout[2]) / 2];
          tube(s, [pied, mid, bout], (t) => [0.04 + Math.sin(Math.PI * (0.12 + t * 0.82)) * 0.14 * k, 0.035 * (1 - t * 0.7)], 8, 8,
            (p) => melange(melange(rgb('#e8401c'), rgb('#a80c10'), lisse(2.3, 3.0, p[1])), rgb('#ffb088'), Math.max(0, Math.sin(p[1] * 22) - 0.6) * 1.6),
            { lustre: 0.65, plat: [0, 0.25, 1] });
        }
      }
      tube(s, [[-0.1, 2.0, 0], [-0.13, 2.28, 0], [-0.14, 2.45, 0]], (t) => [0.3 - t * 0.14, 0.3 - t * 0.14], 6, 12, (p) => melange(rgb('#f8c890'), rgb('#e8501c'), lisse(2.12, 2.4, p[1])), { lustre: 0.5 });
      // Jabot de duc en pâte blonde, boutons d'or.
      for (const [y, w, k] of [[0.66, 0.34, 1], [0.5, 0.25, 0.9]]) {
        galet(s, { x: 0.63, y, contour: (a) => [Math.cos(a) * w * (1 + 0.12 * Math.cos(a * 10)), Math.min(0.02, Math.sin(a) * 0.2 * k) * (1 + 0.2 * Math.cos(a * 10))], avant: 0.04, seg: 28 },
          (p, sc) => melange(rgb('#fff0b8'), rgb('#e8b048'), sc > 0.9 ? 0.9 : grain(p, 14) * 0.4));
      }
      for (const y of [0.36, 0.2]) s.ball(0.13, { color: '#d89a20', top: '#ffe890', pos: [0.6 - (0.36 - y) * 0.3, y, 0], shade: 0 });
      chaine(s, 22, 0.052, (u) => [0.66 * Math.cos(u * 1.35), 0.8 - (1 - u * u) * 0.08, 0.7 * Math.sin(u * 1.35)]);
    },
    limb: '#8a5010', skin: '#e8a830', flesh: '#ffe0d0', juice: '#f0a860', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
  }),
};
