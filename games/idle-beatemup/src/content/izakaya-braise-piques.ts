// Brochettes : « Les Piques ». Viandes laquées, charbon craquelé incandescent.

import { shot } from './kit';
import type { Shape } from '../render/lowpoly';
import {
  cordon, fois, galet, grain, lisse, marbre, melange, miette, ovale, pique, profil, rgb, sculpte, tige, tube,
  type RGB, type V3,
} from './izakaya-braise-outils';
import { chaine, chaineOr } from './izakaya-braise-outils';

/** Laque brune : caramel clair, fonds sombres et marques de gril. */
const laque = (p: V3, raies = 1): RGB => {
  const c = melange(rgb('#7a3006'), rgb('#d8842a'), lisse(0.25, 0.8, grain(p, 9)));
  const gril = lisse(0.78, 0.97, Math.sin((p[1] + p[2] * 0.6) * 24)) * raies;
  return melange(c, rgb('#2c0e02'), gril * 0.85);
};

/** Tronçon de poireau couché en travers, anneaux sur la coupe. */
function poireau(s: Shape, y: number, z: number, r: number, long: number): void {
  for (const k of [-1, 1]) {
    tube(s, [[0.01, y, k * z], [0.01, y, k * (z + long)]], () => [r, r], 3, 12,
      (p) => melange(rgb('#f4f2d8'), rgb('#8cc040'), lisse(z + long * 0.35, z + long, Math.abs(p[2]))), { lustre: 0.45, plat: [1, 0, 0] });
    // Coupe : anneaux concentriques.
    for (const [kr, c] of [[0.96, '#e4ecb0'], [0.5, '#c8dc80']] as const) {
      s.cyl(0.012, r * 2 * kr, r * 2 * kr, 12, { color: c, pos: [0.01, y, k * (z + long + 0.035 + (1 - kr) * 0.02)], rot: [Math.PI / 2, 0, 0], shade: 0 });
    }
  }
}

/** Morceau laqué, grumeleux. */
function morceau(s: Shape, y0: number, y1: number, x: number, z: number, cz = 0): void {
  const h = y1 - y0;
  profil(s, [
    { y: y0, x: x * 0.7, z: z * 0.72, cz }, { y: y0 + h * 0.2, x: x, z: z, cz }, { y: y0 + h * 0.5, x: x * 1.02, z: z * 0.94, cz },
    { y: y0 + h * 0.8, x: x, z: z, cz }, { y: y1, x: x * 0.68, z: z * 0.7, cz },
  ], (p) => fois(laque(p), 0.82 + lisse(y0, y1, p[1]) * 0.3), { seg: 16, n: 2.6, lustre: 0.55, relief: (a, y) => 1 + (grain([a * 2.5, y * 12, cz], 1) - 0.5) * 0.18 * lisse(0.6, 1.2, Math.abs(a)) });
}

/** Feuille de maïs : large ruban effilé. */
function feuille(s: Shape, pts: V3[], w: number, plat: V3): void {
  tube(s, pts, (t) => [w * Math.sin(Math.PI * (0.18 + t * 0.8)), 0.022], 12, 8,
    (p) => melange(melange(rgb('#587a18'), rgb('#bcd468'), lisse(-0.1, 1.2, p[1])), rgb('#d8c060'), grain(p, 6) * 0.45), { plat, lustre: 0.15 });
}

export const PIQUES = {
  sbire: sculpte({
    id: 'negima', name: 'Negima', role: 'sbire', family: 'piques', matter: 'viande',
    kind: 'stick', w: 0.34, h: 0.9, d: 0.36, acc: [], lid: '#b05c18',
    face: { x: 0.19 },
    sculpte: (s) => {
      pique(s, -0.16, 1.14);
      morceau(s, 0.0, 0.24, 0.17, 0.2);
      poireau(s, 0.31, 0.02, 0.095, 0.21);
      morceau(s, 0.38, 0.76, 0.185, 0.23);
      poireau(s, 0.83, 0.02, 0.088, 0.19);
      morceau(s, 0.89, 1.04, 0.14, 0.16);
      // Goutte de laque qui pend.
      tube(s, [[0.14, 0.05, 0.13], [0.17, -0.03, 0.135], [0.17, -0.1, 0.135]], (t) => [0.012 + t * 0.018, 0.012 + t * 0.018], 5, 6, rgb('#8a3c08'), { lustre: 0.8 });
    },
    limb: '#5a2a0c', skin: '#a85a20', flesh: '#f0d0a8', juice: '#8a4a14', hp: 3,
  }),

  rapide: sculpte({
    id: 'tsukune', name: 'Tsukune', role: 'rapide', family: 'piques', matter: 'viande',
    kind: 'long', w: 0.38, h: 0.56, acc: [], lid: '#8a3812',
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#1a0800', x: 0.19 },
    sculpte: (s) => {
      pique(s, -0.22, 1.0, -0.06);
      profil(s, [
        { y: -0.04, x: 0.09, z: 0.09 }, { y: 0.02, x: 0.16, z: 0.17 }, { y: 0.14, x: 0.182, z: 0.2 }, { y: 0.3, x: 0.182, z: 0.2 },
        { y: 0.45, x: 0.175, z: 0.192 }, { y: 0.55, x: 0.14, z: 0.155 }, { y: 0.61, x: 0.07, z: 0.08 },
      ], (p) => fois(laque(p), 0.8 + lisse(0, 0.6, p[1]) * 0.35), { seg: 18, lustre: 0.75, relief: (a, y) => 1 + (grain([a * 4, y * 16, 0], 1) - 0.5) * 0.12 * lisse(0.6, 1.2, Math.abs(a)) });
      // Jaune d'œuf posé, tremblotant, avec son reflet.
      profil(s, [{ y: 0.57, x: 0.12, z: 0.13 }, { y: 0.63, x: 0.145, z: 0.155 }, { y: 0.72, x: 0.11, z: 0.118 }, { y: 0.775, x: 0.045, z: 0.048 }],
        marbre('#f07c04', '#ffd024', 0.58, 0.76, 0.05), { seg: 18, lustre: 0.85 });
      s.ball(0.035, { color: '#fff8d8', pos: [0.085, 0.73, -0.06], shade: 0 });
      // Coulure de jaune sur le côté, et graines de sésame.
      tube(s, [[0.1, 0.6, 0.08], [0.16, 0.54, 0.11], [0.175, 0.43, 0.115]], (t) => [0.016 + t * 0.012, 0.014], 7, 6, rgb('#ffac10'), { lustre: 0.85 });
      for (const [y, z] of [[0.1, -0.1], [0.16, 0.12], [0.45, -0.1], [0.08, 0.05], [0.48, 0.05]]) miette(s, [0.178 * Math.cos(z * 4), y, z], 0.014, '#fbeac0', 0.3, [0.6, 1.3, 0.8]);
    },
    limb: '#4a1c08', skin: '#8a3814', flesh: '#d89870', juice: '#ffb020', hp: 2,
  }),

  tireur: sculpte({
    id: 'ginnan', name: 'Ginnan', role: 'tireur', family: 'piques', matter: 'legume',
    kind: 'ball', w: 0.54, h: 0.56, acc: [], lid: '#c4cc34',
    face: { mouth: 'moue' },
    sculpte: (s) => {
      pique(s, -0.16, 1.46, -0.09);
      // Noix de ginkgo : amandes satinées, arête claire, joues rôties.
      const noix = (y: number, r: number, ry: number, dz: number) => {
        const rangs = [-1, -0.88, -0.6, -0.25, 0.15, 0.55, 0.82, 1].map((u) => {
          const k = Math.sqrt(Math.max(0.04, 1 - u * u)) * (u > 0.7 ? 0.92 : 1);
          return { y: y + u * ry, x: r * k, z: r * k, cz: dz };
        });
        profil(s, rangs, (p) => {
          const h = lisse(y - ry, y + ry, p[1]);
          const c = melange(rgb('#74860e'), rgb('#eef070'), h);
          if (Math.abs(p[2] - dz) > r * 0.9) return rgb('#f4f4a0');
          return melange(c, rgb('#9a6818'), lisse(0.62, 0.8, grain(p, 11, dz * 9)) * 0.8);
        }, { seg: 18, lustre: 0.65 });
        s.ball(r * 0.17, { color: '#fdfde0', pos: [r * 0.72, y + ry * 0.55, dz - r * 0.45], shade: 0 });
      };
      noix(0.28, 0.265, 0.285, 0);
      noix(0.77, 0.165, 0.2, 0.02);
      noix(1.14, 0.145, 0.18, -0.02);
    },
    projectile: shot.pellet('#d8e048', 0.16), limb: '#6a7018', radius: 0.3,
    skin: '#c8d038', flesh: '#f0f090', juice: '#d0d850', hp: 2,
  }),

  costaud: sculpte({
    id: 'mais-grille', name: 'Maïs grillé', role: 'costaud', family: 'piques', matter: 'legume',
    kind: 'long', w: 0.85, h: 1.5, acc: [], lid: '#e8b418',
    face: { mouth: 'dents', x: 0.425 },
    sculpte: (s) => {
      // Épi : les grains sont sculptés dans la surface, un sommet sur la crête et un
      // dans le creux, en quinconce d'un rang à l'autre.
      const COL = 32, PAS = 0.079;
      const crete = (a: number, y: number) => {
        const i = Math.round((a / (Math.PI * 2)) * COL + COL);
        const j = Math.round((y - 0.01) / PAS);
        return j % 2 === 1 && (i + Math.floor(j / 2)) % 2 === 1 ? 1 : j % 2 === 1 || (i + Math.floor(j / 2)) % 2 === 1 ? 0.35 : 0;
      };
      const rayon = (y: number) => (y < 0.2 ? 0.3 + y * 0.56 : y < 1.05 ? 0.41 : 0.41 - (y - 1.05) ** 2 * 0.62);
      const rangs = [];
      for (let j = 0; j <= 20; j++) rangs.push({ y: 0.01 + j * PAS, x: rayon(j * PAS), z: rayon(j * PAS) });
      rangs.push({ y: 1.65, x: 0.07, z: 0.07 });
      profil(s, rangs, (p) => {
        const a = Math.atan2(p[2], p[0]);
        const k = crete(a, p[1]);
        const g = grain([p[0] * 5, p[1] * 5, p[2] * 5], 1, 2);
        const c = k > 0.8 ? rgb(g > 0.5 ? '#ffdc34' : '#f8c01c') : k > 0.2 ? rgb('#d8920e') : rgb('#9a5604');
        const grille = lisse(0.58, 0.76, grain(p, 4.5, 11));
        return melange(c, rgb('#4a2004'), grille * 0.75);
      }, {
        seg: COL / 0.72, lustre: 0.45,
        relief: (a, y) => 1 + (crete(a, y) - 0.4) * 0.12 * (Math.abs(a) < 0.8 && y > 0.45 && y < 1.2 ? 0.25 : 1),
      });
      chaineOr(s, 0.445, 0.36, 0.56, 0.15, 0.04);
      // Feuilles rabattues : deux de côté, deux dans le dos, et la tige.
      for (const k of [-1, 1]) {
        feuille(s, [[-0.06, -0.02, k * 0.2], [0.02, 0.28, k * 0.47], [-0.05, 0.68, k * 0.55], [-0.12, 0.98, k * 0.78]], 0.17, [1, 0, -k * 0.3]);
        feuille(s, [[-0.18, -0.02, k * 0.12], [-0.45, 0.4, k * 0.28], [-0.42, 0.9, k * 0.3], [-0.58, 1.22, k * 0.42]], 0.19, [0.5 * k, 0, 1]);
      }
      feuille(s, [[0.0, 0.0, -0.3], [0.3, 0.02, -0.4], [0.42, 0.14, -0.52], [0.4, 0.06, -0.7]], 0.12, [0.7, 0, 0.7]);
      tube(s, [[0, 0.04, 0], [0, -0.16, 0], [-0.03, -0.3, 0]], (t) => [0.09 - t * 0.02, 0.09 - t * 0.02], 4, 8, marbre('#a89450', '#e4d890', -0.3, 0));
      // Barbes dorées au sommet.
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9;
        tube(s, [[0, 1.6, 0], [Math.cos(a) * 0.1, 1.74 + (i % 2) * 0.05, Math.sin(a) * 0.1], [Math.cos(a) * 0.27, 1.68 - (i % 3) * 0.05, Math.sin(a) * 0.27]],
          (t) => [0.014 * (1 - t * 0.7), 0.012], 5, 3, rgb(i % 2 ? '#c8861c' : '#e8b83c'));
      }
      // Noisette de beurre qui fond.
      galet(s, { x: 0.36, y: 1.36, z: 0.12, contour: ovale(0.11, 0.07, 0.08, 4), avant: 0.05, seg: 14 }, () => rgb('#fff0a0'));
    },
    limb: '#7a5a10', skin: '#f0c020', flesh: '#fff0a0', juice: '#f8e060', leaf: '#6a9a2a', stain: 4, hp: 7,
  }),

  soutien: sculpte({
    id: 'pot-tare', name: 'Pot de tare', role: 'soutien', family: 'piques', matter: 'legume',
    kind: 'drum', w: 0.66, h: 0.72, acc: [], lid: '#6a3418',
    face: { brow: 'blase', mouth: 'moue', skinDark: '#e8c8a0' },
    sculpte: (s) => {
      // Jarre de grès : émail brun qui coule sur la terre claire.
      profil(s, [
        { y: 0, x: 0.25, z: 0.25 }, { y: 0.05, x: 0.29, z: 0.29 }, { y: 0.18, x: 0.345, z: 0.345 }, { y: 0.36, x: 0.352, z: 0.352 }, { y: 0.54, x: 0.34, z: 0.34 },
        { y: 0.64, x: 0.29, z: 0.29 }, { y: 0.69, x: 0.3, z: 0.3 }, { y: 0.74, x: 0.37, z: 0.37 }, { y: 0.77, x: 0.35, z: 0.35 },
      ], (p) => {
        const a = Math.atan2(p[2], p[0]);
        if (p[1] < 0.17 + grain([a * 3, 0, 0], 1) * 0.09) return marbre('#8a5c34', '#c89460', 0, 0.2, 0.2, 14)(p);
        return fois(melange(rgb('#3a1a0a'), rgb('#8a4a20'), lisse(0.15, 0.75, p[1])), 0.85 + grain(p, 10) * 0.35);
      }, { seg: 26, lustre: 0.6, ouvertHaut: true });
      profil(s, [{ y: 0.735, x: 0.355, z: 0.355 }, { y: 0.74, x: 0.2, z: 0.2 }], (p) => melange(rgb('#240a02'), rgb('#8a3c0a'), grain(p, 8)), { seg: 20, lustre: 0.88, ouvertBas: true });
      // Bandeau blanc noué autour du col.
      cordon(s, Array.from({ length: 8 }, (_, i): V3 => [Math.cos(i * 0.785) * 0.315, 0.665, Math.sin(i * 0.785) * 0.315]), 0.04, rgb('#f4f0e4'), 0.05, 26, 6, true);
      for (const [dy, dz] of [[-0.14, 0.14], [-0.02, 0.2]]) tube(s, [[-0.08, 0.66, 0.33], [-0.1, 0.66 + dy * 0.5, 0.4], [-0.12, 0.66 + dy, 0.34 + dz]], (t) => [0.045 * (1 - t * 0.5), 0.012], 5, 5, rgb('#f4f0e4'));
      // Pinceau planté, manche de bambou, soies laquées.
      tige(s, [-0.06, 0.72, -0.02], [-0.22, 1.24, -0.27], 0.035, 0.03, marbre('#b88a48', '#ecd49c', 0.7, 1.3), 0.35);
      tube(s, [[-0.22, 1.23, -0.27], [-0.26, 1.34, -0.33], [-0.28, 1.44, -0.36]], (t) => [0.04 + Math.sin(Math.PI * t) * 0.04, 0.035], 6, 8, (p) => melange(rgb('#5a2408'), rgb('#f0e0c0'), lisse(1.28, 1.4, p[1])), { lustre: 0.35 });
      // Coulée de sauce sur la panse.
      tube(s, [[0.21, 0.755, 0.27], [0.25, 0.7, 0.29], [0.23, 0.58, 0.27], [0.235, 0.48, 0.265]], (t) => [0.02 + t * 0.02, 0.018], 9, 6, rgb('#4a1a04'), { lustre: 0.85 });
    },
    offhand: (s) => {
      // Éventail à braises : manche, toile ronde et nervures rouges.
      tige(s, [0.14, -0.36, 0], [0.14, 0, 0], 0.035, 0.03, rgb('#d8b070'), 0.3);
      galet(s, { x: 0.14, y: 0.24, contour: ovale(0.32, 0.29), avant: 0.02, seg: 20 }, (p, sc) => (sc > 0.93 ? rgb('#8a2014') : melange(rgb('#e8dcc0'), rgb('#fbf4e0'), grain(p, 8))));
      for (const a of [-1, -0.5, 0, 0.5, 1]) tige(s, [0.17, -0.02, 0], [0.165, 0.24 + Math.cos(a) * 0.24, Math.sin(a) * 0.28], 0.014, 0.008, rgb('#c8321f'), 0.3, 4);
    },
    limb: '#3a1c10', skin: '#6a3a24', flesh: '#8a4a14', juice: '#5a2408', hp: 4,
  }),

  caid: sculpte({
    id: 'pere-binchotan', name: 'Le Père Binchotan', role: 'caid', family: 'piques', matter: 'viande', ingredient: 'Braise du Père Binchotan',
    kind: 'long', w: 1.4, h: 2.4, acc: [], lid: '#2c2c32',
    face: { brow: 'colere', mouth: 'dents', skinDark: '#ff8a2a', x: 0.66 },
    sculpte: (s) => {
      // Bûche de charbon : écorce en cannelures cassées, cendre blanche.
      const ecorce = (a: number, y: number) => {
        const devant = lisse(0.5, 1, Math.abs(a));
        return 1 + (Math.abs(Math.sin(a * 7 + grain([0, y * 2.3, 0], 1) * 3)) * 0.07 - 0.035 + (grain([a * 3, y * 5, 0], 1) - 0.5) * 0.09) * devant;
      };
      const rangs = [{ y: 0, x: 0.55, z: 0.57 }];
      for (let y = 0.1; y < 2.3; y += 0.27) rangs.push({ y, x: 0.645 + Math.sin(y * 4) * 0.012, z: 0.66 + Math.sin(y * 3) * 0.018 });
      rangs.push({ y: 2.34, x: 0.62, z: 0.64 }, { y: 2.42, x: 0.52, z: 0.54 });
      profil(s, rangs, (p) => {
        const g = grain(p, 5);
        const c = melange(rgb('#121116'), rgb('#4a4852'), lisse(0.3, 0.8, g));
        const cendre = lisse(0.58, 0.8, grain(p, 3.4, 8)) * (0.35 + lisse(1.5, 2.4, p[1]) * 0.6) + lisse(2.15, 2.4, p[1]) * 0.7;
        const lueur = lisse(0.45, 0.0, p[1]);
        return melange(melange(c, rgb('#d8d2c6'), cendre), rgb('#a82c04'), lueur * 0.55);
      }, { seg: 30, relief: ecorce, lustre: 0.45 });
      // Fissures incandescentes : halo rouge et cœur jaune.
      const fissure = (pts: [number, number][], k = 1) => {
        const chemin = pts.map(([a, y]): V3 => {
          const r = 0.652 * ecorce(a, y) + 0.008;
          return [Math.cos(a) * r, y, Math.sin(a) * r * 1.02];
        });
        const forme = (w: number) => (t: number): [number, number] => [w * k * Math.sin(Math.PI * (0.06 + t * 0.88)), 0.014];
        for (const [w, c, ecart] of [[0.058, '#e83c04', 0], [0.022, '#ffd040', 0.008]] as const) {
          tube(s, chemin.map((p): V3 => [p[0] * (1 + ecart), p[1], p[2] * (1 + ecart)]), forme(w), 12, 5, rgb(c), { plat: [-Math.sin(pts[0][0]), 0, Math.cos(pts[0][0])], lustre: 0.3 });
        }
      };
      fissure([[0.7, 0.12], [0.55, 0.34], [0.75, 0.5], [0.66, 0.78]]);
      fissure([[0.25, 0.04], [0.1, 0.2], [-0.12, 0.3], [-0.14, 0.52]], 0.8);
      fissure([[-0.62, 0.2], [-0.8, 0.45], [-0.62, 0.62], [-0.78, 0.92], [-0.66, 1.1]]);
      fissure([[0.72, 1.55], [0.55, 1.78], [0.68, 1.95], [0.45, 2.2]]);
      fissure([[-0.3, 1.88], [-0.5, 2.0], [-0.42, 2.16], [-0.68, 2.3]], 0.85);
      fissure([[1.25, 0.6], [1.45, 0.95], [1.2, 1.25], [1.4, 1.55]]);
      fissure([[-1.2, 1.2], [-1.35, 1.5], [-1.1, 1.8]]);
      // Braises au sommet et flammes en langues tordues.
      profil(s, [{ y: 2.4, x: 0.5, z: 0.52 }, { y: 2.48, x: 0.36, z: 0.38 }, { y: 2.52, x: 0.14, z: 0.14 }],
        (p) => (grain(p, 9) > 0.55 ? rgb('#ffb020') : grain(p, 9) > 0.42 ? rgb('#e83c04') : rgb('#38141a')), { seg: 22 });
      for (const [x, z, h, w] of [[0.0, 0.0, 0.98, 0.21], [0.12, -0.27, 0.62, 0.15], [0.1, 0.29, 0.66, 0.15], [-0.24, 0.14, 0.55, 0.14], [-0.2, -0.16, 0.7, 0.13]]) {
        const sens = z >= 0 ? 1 : -1;
        tube(s, [[x, 2.44, z], [x, 2.44 + h * 0.35, z + sens * w * 0.5], [x, 2.44 + h * 0.68, z - sens * w * 0.2], [x - 0.03, 2.44 + h, z + sens * w * 0.3]],
          (t) => { const r = w * (t < 0.2 ? 0.7 + t * 1.5 : (1 - t) * 1.25); return [r, r * 0.75]; }, 10, 7,
          (p) => melange(melange(rgb('#fff080'), rgb('#ff8a10'), lisse(2.5, 2.44 + h * 0.55, p[1])), rgb('#d82404'), lisse(2.44 + h * 0.5, 2.44 + h, p[1])));
      }
      // Deux brochettes portées en épées dans le dos.
      for (const k of [-1, 1]) {
        const a: V3 = [-0.55, 0.3, k * 0.15], c: V3 = [-0.55, 3.1, k * 1.5];
        const at = (u: number): V3 => [a[0], a[1] + (c[1] - a[1]) * u, a[2] + (c[2] - a[2]) * u];
        tige(s, a, c, 0.055, 0.028, marbre('#98682c', '#e8c888', 0.3, 3.1, 0.1), 0.3);
        for (const u of [0.72, 0.84, 0.94]) {
          const p = at(u);
          const r = 0.19 - (u - 0.72) * 0.25;
          profil(s, [{ y: p[1] - r * 0.75, x: r * 0.7, z: r * 0.7, cx: p[0], cz: p[2] - k * r * 0.3 }, { y: p[1] - r * 0.3, x: r, z: r, cx: p[0], cz: p[2] - k * r * 0.1 }, { y: p[1] + r * 0.3, x: r, z: r, cx: p[0], cz: p[2] + k * r * 0.1 }, { y: p[1] + r * 0.75, x: r * 0.7, z: r * 0.7, cx: p[0], cz: p[2] + k * r * 0.3 }],
            (q) => laque(q), { seg: 12, lustre: 0.6 });
        }
      }
      chaine(s, 22, 0.055, (u) => [(0.685 + Math.abs(u) * 0.02) * Math.cos(u * 1.4), 0.98 - (1 - u * u) * 0.24, 0.715 * Math.sin(u * 1.4)]);
      // Moustache de cendre : le vieux du gril.
      for (const k of [-1, 1]) tube(s, [[0.69, 1.14, k * 0.02], [0.7, 1.11, k * 0.14], [0.66, 0.98, k * 0.26]], (t) => [0.05 * (1 - t) + 0.008, 0.028], 7, 6, rgb('#dcd6cc'));
    },
    limb: '#14141a', skin: '#2a2a30', flesh: '#ff8a2a', juice: '#ff9a30', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
  }),
};
