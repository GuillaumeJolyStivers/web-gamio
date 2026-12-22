// Riz : « Les Grains de Folie ». Grains en relief, galettes craquelées, fonte.

import { shield } from './kit';
import type { Shape } from '../render/lowpoly';
import {
  cordon, fois, galet, grain, lisse, marbre, melange, miette, ovale, profil, rgb, sculpte, tige, triangle, tube, vapeur,
  type RGB, type V3,
} from './izakaya-braise-outils';

const riz = (p: V3): RGB => fois(melange(rgb('#d8d4c0'), rgb('#fbf9f0'), lisse(0.25, 0.7, grain(p, 17))), 1);

const nori = (p: V3): RGB => melange(rgb('#0c1c10'), rgb('#2c5034'), lisse(0.4, 0.85, grain(p, 15, 4)));

/** Un grain de riz couché. */
function grains(s: Shape, pts: V3[], r: number, couleurs = ['#fffdf4', '#f2eede']): void {
  pts.forEach((p, i) => miette(s, p, r, couleurs[i % couleurs.length], 0.35, [0.75, i % 2 ? 1.5 : 0.8, i % 2 ? 0.8 : 1.5]));
}

/** Bol de grès émaillé à pied, liseré clair. */
function bol(s: Shape, r: number, h: number, email: string, clair: string): void {
  const e = rgb(email), c = rgb(clair);
  profil(s, [
    { y: 0, x: r * 0.7, z: r * 0.7 }, { y: h * 0.09, x: r * 0.68, z: r * 0.68 }, { y: h * 0.17, x: r * 0.83, z: r * 0.83 }, { y: h * 0.34, x: r * 0.96, z: r * 0.96 },
    { y: h * 0.62, x: r, z: r }, { y: h * 0.88, x: r * 1.04, z: r * 1.04 }, { y: h * 1.04, x: r * 1.14, z: r * 1.14 }, { y: h * 1.08, x: r * 1.1, z: r * 1.1 },
  ], (p) => {
    const a = Math.atan2(p[2], p[0]);
    if (p[1] > h * 0.96) return c;
    if (p[1] < h * 0.12) return rgb('#a8865a');
    const motif = p[1] > h * 0.16 && p[1] < h * (0.25 + 0.1 * Math.abs(Math.sin(a * 7)));
    return motif ? c : fois(e, 0.75 + lisse(0, h, p[1]) * 0.45 + (grain(p, 12) - 0.5) * 0.2);
  }, { seg: 28, lustre: 0.65, ouvertHaut: true });
}

export const RIZ = {
  sbire: sculpte({
    id: 'onigiri', name: 'Onigiri', role: 'sbire', family: 'riz', matter: 'patisserie',
    kind: 'stick', w: 0.3, h: 0.82, d: 0.04, acc: [], lid: '#f0ecdc',
    face: { x: 0.168 },
    sculpte: (s) => {
      const forme = triangle(0.86, 0.86);
      galet(s, { y: 0.31, contour: forme, avant: 0.155, arriere: 0.15, seg: 30, bosse: (p, f) => (grain(p, 19, 2) - 0.5) * (f > 0.9 ? 0.012 : 0.04) }, (p, sc) => fois(riz(p), sc > 0.95 ? 0.95 : 1));
      const pts: V3[] = [];
      for (let i = 0; i < 46; i++) {
        const [z, y] = forme(i * 2.39996);
        const k = i % 3 === 0 ? 0.8 : 1;
        pts.push([i % 3 === 0 ? 0.145 : ((i % 5) - 2) * 0.05, 0.31 + y * k, z * k]);
      }
      grains(s, pts, 0.028);
      // Feuille de nori repliée sur le bas.
      profil(s, [{ y: -0.02, x: 0.16, z: 0.17 }, { y: 0.08, x: 0.178, z: 0.19 }, { y: 0.2, x: 0.176, z: 0.185 }, { y: 0.26, x: 0.166, z: 0.17 }],
        nori, { seg: 20, n: 5, lustre: 0.55 });
    },
    limb: '#6a6a58', radius: 0.36, skin: '#f8f6ee', flesh: '#ffffff', juice: '#f0eee0', hp: 3,
  }),

  rapide: sculpte({
    id: 'maki', name: 'Maki', role: 'rapide', family: 'riz', matter: 'patisserie',
    kind: 'drum', w: 0.52, h: 0.46, acc: [], lid: '#1c3a26',
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#a8d4b4' },
    sculpte: (s) => {
      profil(s, [{ y: 0, x: 0.23, z: 0.23 }, { y: 0.03, x: 0.262, z: 0.262 }, { y: 0.25, x: 0.268, z: 0.268 }, { y: 0.46, x: 0.262, z: 0.262 }, { y: 0.49, x: 0.245, z: 0.245 }],
        (p) => {
          const c = fois(nori(p), 0.8 + p[1] * 0.7);
          // Raccord de la feuille enroulée.
          const d = Math.atan2(p[2], p[0]) - 1.25 - p[1] * 0.5;
          return Math.abs(d) < 0.11 ? melange(c, rgb('#4c7a54'), 0.8) : c;
        }, { seg: 26, lustre: 0.55, ouvertHaut: true });
      // Coupe : couronne de riz bombée.
      profil(s, [{ y: 0.47, x: 0.248, z: 0.248 }, { y: 0.525, x: 0.225, z: 0.225 }, { y: 0.55, x: 0.14, z: 0.14 }, { y: 0.55, x: 0.04, z: 0.04 }],
        riz, { seg: 22, ouvertBas: true });
      const pts: V3[] = [];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996;
        const r = 0.14 + (i % 3) * 0.035;
        pts.push([Math.cos(a) * r, 0.548 - (i % 3) * 0.008, Math.sin(a) * r]);
      }
      grains(s, pts, 0.028);
      // Cœur : saumon marbré, concombre, omelette.
      s.rbox(0.13, 0.12, 0.13, 0.03, { color: '#e8581c', top: '#ff8c4c', pos: [0.02, 0.585, -0.055], rot: [0, 0.4, 0], shade: 0.1 });
      for (const k of [-0.03, 0.03]) s.box(0.135, 0.008, 0.012, { color: '#ffd8b8', pos: [0.02, 0.648, -0.055 + k], rot: [0, 0.7, 0], shade: 0 });
      s.rbox(0.09, 0.15, 0.09, 0.025, { color: '#3c8a22', top: '#d8f098', pos: [0.03, 0.59, 0.085], rot: [0.1, 0.3, 0.1], shade: 0 });
      s.rbox(0.09, 0.11, 0.1, 0.025, { color: '#f0b018', top: '#ffdc50', pos: [-0.08, 0.575, 0.02], shade: 0 });
    },
    limb: '#10241a', skin: '#14301f', flesh: '#ffffff', juice: '#f26a30', hp: 2,
  }),

  tireur: sculpte({
    id: 'senbei', name: 'Senbei', role: 'tireur', family: 'riz', matter: 'patisserie',
    kind: 'disc', w: 0.82, h: 0.82, d: 0.1, acc: [], lid: '#c87828',
    face: { mouth: 'moue', x: 0.088 },
    sculpte: (s) => {
      // Galette soufflée : cloques claires, bords roussis, glaçage de soja.
      galet(s, {
        y: 0.41, contour: ovale(0.41, 0.41, 0.022, 11), avant: 0.072, arriere: 0.06, seg: 36, lustre: 0.45,
        couches: [[0, -1], [0.7, -0.96], [0.93, -0.7], [1, 0], [0.95, 0.75], [0.84, 1], [0.7, 0.9], [0.45, 1], [0.22, 0.96], [0, 1]],
        bosse: (p, f) => (f > 0 ? (grain(p, 10, 1) - 0.5) * 0.028 : 0),
      }, (p, sc) => {
        const g = grain(p, 9, 6);
        const c = g > 0.62 ? melange(rgb('#e09030'), rgb('#f8c468'), (g - 0.62) * 4) : melange(rgb('#a85410'), rgb('#e09030'), g * 1.6);
        return melange(c, rgb('#6a2c04'), lisse(0.82, 1, sc) * 0.8);
      });
      // Craquelures.
      const fentes: [number, number][][] = [[[0.14, 0.76], [0.16, 0.66], [0.24, 0.61]], [[-0.12, 0.79], [-0.14, 0.66], [-0.08, 0.6]], [[0.34, 0.5], [0.22, 0.46], [0.2, 0.36]], [[-0.36, 0.44], [-0.26, 0.4], [-0.24, 0.3]]];
      for (const f of fentes) tube(s, f.map(([z, y]): V3 => [0.074, y, z]), (t) => [0.012 * Math.sin(Math.PI * (0.1 + t * 0.85)), 0.006], 6, 4, rgb('#5a2404'), { plat: [0, 0, 1] });
      // Bande de nori qui enveloppe le bas.
      profil(s, [{ y: -0.03, x: 0.07, z: 0.11 }, { y: 0.03, x: 0.096, z: 0.15 }, { y: 0.2, x: 0.095, z: 0.145 }, { y: 0.24, x: 0.084, z: 0.135 }],
        nori, { seg: 18, n: 6, lustre: 0.55 });
      for (const [y, z] of [[0.62, 0.3], [0.7, -0.22], [0.3, -0.32], [0.55, -0.31], [0.24, 0.29]]) miette(s, [0.072, y, z], 0.016, '#fbe8b8', 0.3, [0.5, 1.2, 0.7]);
    },
    projectile: (s) => galet(s, { y: 0, contour: ovale(0.15, 0.15, 0.04, 9), avant: 0.03, seg: 18 }, (p, sc) => (sc > 0.9 ? rgb('#8a3c08') : melange(rgb('#b86418'), rgb('#f0b050'), grain(p, 14)))),
    limb: '#6a3a10', skin: '#c87828', flesh: '#f8e0b0', juice: '#d89038', hp: 2,
  }),

  costaud: sculpte({
    id: 'yaki-onigiri', name: 'Yaki onigiri', role: 'costaud', family: 'riz', matter: 'patisserie',
    kind: 'stick', w: 0.55, h: 1.4, d: 0.05, acc: [['chaine', '#e2b33c']], lid: '#d88c34',
    face: { x: 0.292, y: 0.86, size: 1.6, spread: 0.14, mouth: 'dents' },
    sculpte: (s) => {
      const forme = triangle(1.68, 1.66);
      // Croûte laquée : quadrillage du gril et bords caramélisés.
      galet(s, {
        y: 0.56, contour: forme, avant: 0.275, arriere: 0.27, seg: 40, lustre: 0.45,
        couches: [[0, -1], [0.62, -0.98], [0.89, -0.75], [1, -0.28], [1, 0.28], [0.94, 0.7], [0.82, 0.95], [0.64, 1], [0.42, 1], [0.22, 1], [0, 1]],
        bosse: (p, f) => (grain(p, 11, 2) - 0.5) * (f > 0.9 ? 0.016 : 0.05),
      }, (p, sc) => {
        const g = grain(p, 8);
        let c = melange(rgb('#bc681a'), rgb('#eca844'), lisse(0.3, 0.75, g));
        c = melange(c, rgb('#fbe0a0'), lisse(0.68, 0.85, grain(p, 15, 7)) * 0.7);
        const bord = lisse(0.8, 0.98, sc);
        return melange(c, rgb('#7a3404'), bord * 0.7);
      });
      // Traits de gril croisés, hors du visage.
      const trait = (a: [number, number], c: [number, number]) =>
        tube(s, [[0.283, a[1], a[0]], [0.287, (a[1] + c[1]) / 2, (a[0] + c[0]) / 2], [0.283, c[1], c[0]]], (t) => [0.034 * Math.sin(Math.PI * (0.1 + t * 0.85)), 0.01], 8, 5, rgb('#4a1c02'), { plat: [0, 0, 1], lustre: 0.3 });
      for (const k of [-1, 1]) {
        trait([k * 0.34, 0.86], [k * 0.52, 0.56]);
        trait([k * 0.46, 0.94], [k * 0.34, 0.76]);
        trait([k * 0.62, 0.32], [k * 0.36, 0.12]);
      }
      trait([-0.3, 0.22], [0.22, 0.14]);
      trait([-0.16, 0.34], [0.34, 0.26]);
      // Grains rôtis sur le pourtour.
      const pts: V3[] = [];
      for (let i = 0; i < 60; i++) {
        const [z, y] = forme(i * 2.39996);
        const k = i % 3 === 0 ? 0.86 : 0.99;
        pts.push([i % 3 === 0 ? 0.25 : ((i % 5) - 2) * 0.1, 0.56 + y * k, z * k]);
      }
      grains(s, pts, 0.042, ['#f8d880', '#e8a848', '#c87820']);
      // Bandeau rouge noué.
      cordon(s, [[0.3, 1.16, -0.2], [0.31, 1.18, 0], [0.3, 1.16, 0.2], [0.14, 1.16, 0.42], [-0.28, 1.18, 0.2], [-0.28, 1.18, -0.2], [0.14, 1.16, -0.42]], 0.055, rgb('#a01c18'), 0.05, 28, 6, true);
      for (const [dy, dz] of [[-0.18, -0.16], [0.02, -0.24]]) tube(s, [[0.1, 1.17, -0.43], [0.14, 1.17 + dy * 0.6, -0.54], [0.16, 1.17 + dy, -0.46 + dz]], (t) => [0.065 * (1 - t * 0.6), 0.014], 6, 5, rgb('#a01c18'));
    },
    limb: '#6a3a10', radius: 0.7, skin: '#c87c30', flesh: '#fff4e0', juice: '#a86018', stain: 5, hp: 7,
  }),

  soutien: sculpte({
    id: 'ochazuke', name: 'Ochazuke', role: 'soutien', family: 'riz', matter: 'legume',
    kind: 'drum', w: 0.76, h: 0.54, acc: [], lid: '#34608c',
    face: { brow: 'blase', mouth: 'moue' },
    sculpte: (s) => {
      bol(s, 0.38, 0.54, '#2e5480', '#e8e2d0');
      // Thé vert clair, dôme de riz, prune, lanières de nori, sésame.
      profil(s, [{ y: 0.55, x: 0.415, z: 0.415 }, { y: 0.555, x: 0.2, z: 0.2 }], (p) => melange(rgb('#8a8c20'), rgb('#d0cc58'), grain(p, 8)), { seg: 22, lustre: 0.8, ouvertBas: true });
      profil(s, [{ y: 0.54, x: 0.3, z: 0.3 }, { y: 0.65, x: 0.25, z: 0.25 }, { y: 0.74, x: 0.16, z: 0.16 }, { y: 0.785, x: 0.06, z: 0.06 }], riz, { seg: 18, relief: (a, y) => 1 + (grain([a * 5, y * 25, 0], 1) - 0.5) * 0.18 });
      const pts: V3[] = [];
      for (let i = 0; i < 22; i++) {
        const a = i * 2.39996;
        const u = (i % 4) / 4;
        pts.push([Math.cos(a) * (0.28 - u * 0.2), 0.6 + u * 0.19, Math.sin(a) * (0.28 - u * 0.2)]);
      }
      grains(s, pts, 0.03);
      profil(s, [{ y: 0.77, x: 0.04, z: 0.04 }, { y: 0.8, x: 0.082, z: 0.085 }, { y: 0.86, x: 0.072, z: 0.074 }, { y: 0.9, x: 0.025, z: 0.025 }], marbre('#8a0c28', '#e8445c', 0.77, 0.9, 0.3, 30), { seg: 14, lustre: 0.55 });
      for (const [z, k] of [[-0.14, -1], [0.14, 1], [0.04, -1]]) tube(s, [[0.08, 0.77, z - 0.08 * k], [0.16, 0.75, z], [0.2, 0.67, z + 0.09 * k]], () => [0.022, 0.006], 6, 4, nori);
      for (const [y, z] of [[0.72, -0.08], [0.74, 0.1], [0.68, 0.2]]) miette(s, [0.19, y, z], 0.015, '#3a2408');
      vapeur(s, [-0.16, 0.7, -0.24], 0.62, -1, 0.045);
      vapeur(s, [-0.2, 0.72, 0.22], 0.74, 1, 0.052);
    },
    offhand: shield('#2a4a6a', '#e8e4d8'), limb: '#2a4a6a',
    skin: '#3a6a90', flesh: '#ffffff', juice: '#b8b848', hp: 4,
  }),

  caid: sculpte({
    id: 'maman-kamameshi', name: 'Maman Kamameshi', role: 'caid', family: 'riz', matter: 'patisserie', ingredient: 'Croûte de Maman Kamameshi',
    kind: 'ball', w: 2.2, h: 1.95, acc: [], lid: '#3c3c46',
    face: { brow: 'colere', mouth: 'cri', skinDark: '#d8d8e0' },
    sculpte: (s) => {
      // Marmite en fonte : panse grenue suivant le gabarit rond.
      const fonte = (p: V3): RGB => {
        const c = melange(rgb('#141418'), rgb('#4a4a56'), lisse(0.1, 1.7, p[1]));
        return fois(melange(c, rgb('#7a3c1c'), lisse(0.68, 0.85, grain(p, 3.2, 4)) * 0.3 + lisse(0.3, 0, p[1]) * 0.45), 0.86 + grain(p, 13) * 0.28);
      };
      const rangs = [0.04, 0.13, 0.28, 0.46, 0.66, 0.9, 1.14, 1.36, 1.54, 1.68].map((y) => {
        const k = Math.sqrt(1 - ((y - 0.975) / 0.99) ** 2);
        return { y, x: 1.09 * k, z: 1.09 * k };
      });
      profil(s, rangs, fonte, { seg: 34, lustre: 0.6 });
      // Collerette, col et bord.
      profil(s, [{ y: 0.3, x: 0.9, z: 0.9 }, { y: 0.34, x: 1.36, z: 1.36 }, { y: 0.4, x: 1.38, z: 1.38 }, { y: 0.47, x: 1.02, z: 1.02 }], fonte, { seg: 34, lustre: 0.65, ouvertBas: true, ouvertHaut: true });
      profil(s, [{ y: 1.64, x: 0.84, z: 0.84 }, { y: 1.78, x: 0.84, z: 0.84 }, { y: 1.83, x: 0.95, z: 0.95 }, { y: 1.9, x: 0.94, z: 0.94 }], fonte, { seg: 30, lustre: 0.65, ouvertBas: true, ouvertHaut: true });
      // Rivets de la collerette et anses.
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + 0.2;
        s.ball(0.11, { color: '#3a3a44', top: '#a8a8b8', pos: [Math.cos(a) * 1.2, 0.42, Math.sin(a) * 1.2], scale: [1, 0.55, 1], shade: 0 });
      }
      for (const k of [-1, 1]) cordon(s, [[-0.28, 1.42, k * 0.94], [-0.26, 1.6, k * 1.24], [0.0, 1.6, k * 1.3], [0.26, 1.42, k * 1.0]], 0.07, rgb('#26262e'), 0.7, 14, 7);
      // Riz gonflé qui déborde, avec ses garnitures.
      profil(s, [{ y: 1.84, x: 0.9, z: 0.9 }, { y: 1.99, x: 0.82, z: 0.82 }, { y: 2.1, x: 0.56, z: 0.56 }, { y: 2.16, x: 0.2, z: 0.2 }],
        (p) => melange(riz(p), rgb('#d89c48'), lisse(1.98, 1.84, p[1]) * 0.8), { seg: 30, relief: (a, y) => 1 + (grain([a * 7, y * 20, 0], 1) - 0.5) * 0.1 });
      const pts: V3[] = [];
      for (let i = 0; i < 50; i++) {
        const a = i * 2.39996;
        const u = (i % 5) / 5;
        pts.push([Math.cos(a) * (0.84 - u * 0.6), 1.95 + u * 0.24, Math.sin(a) * (0.84 - u * 0.6)]);
      }
      grains(s, pts, 0.06, ['#fffdf4', '#f4e8c8']);
      // Carottes en fleur, pois, champignons.
      for (const [x, z, y] of [[0.58, 0.38, 2.07], [0.5, -0.5, 2.06], [0.2, 0.66, 2.04]]) galet(s, { x, y, z, contour: ovale(0.15, 0.12, 0.14, 5), avant: 0.05, seg: 20 }, (_p, sc) => rgb(sc < 0.4 ? '#ffac48' : '#e8600c'));
      for (const [x, z] of [[0.72, -0.14], [0.56, 0.02], [0.6, -0.26], [0.34, 0.54]]) s.ball(0.15, { color: '#3c8420', top: '#a8dc60', pos: [x, 2.1 - Math.abs(z) * 0.1, z], shade: 0 });
      for (const [x, z] of [[0.66, 0.16], [0.24, -0.66]]) galet(s, { x, y: 2.08, z, contour: ovale(0.17, 0.1), avant: 0.07, seg: 14 }, (p, sc) => (sc < 0.6 && Math.abs(p[2] - z) < 0.025 ? rgb('#e8c890') : rgb('#6a3c14')));
      // Couvercle de bois soulevé, veiné, avec sa traverse.
      const couvercle = (p: V3): RGB => fois(melange(rgb('#9a6424'), rgb('#e0ac60'), lisse(0.3, 0.7, grain([p[0] * 7, p[1], p[2] * 0.9], 1.6))), 0.9);
      profil(s, [
        { y: 2.5, x: 0.92, z: 0.92, cx: -0.34 }, { y: 2.57, x: 0.98, z: 0.98, cx: -0.34 }, { y: 2.66, x: 0.95, z: 0.95, cx: -0.34 }, { y: 2.69, x: 0.82, z: 0.82, cx: -0.34 },
      ], couvercle, { seg: 30, lustre: 0.3 });
      for (const z of [-0.24, 0.24]) s.rbox(1.3, 0.14, 0.17, 0.05, { color: '#7a4a14', top: '#b88040', pos: [-0.34, 2.75, z], shade: 0.1 });
      tige(s, [-0.5, 1.95, 0.4], [-0.5, 2.55, 0.4], 0.05, 0.05, rgb('#6a4418'));
      for (const [z, h, k] of [[-0.9, 0.9, -1], [0.92, 1.05, 1], [-0.5, 0.6, -1], [0.55, 0.65, 1]]) vapeur(s, [0.25, 1.94, z], h, k, 0.09);
      // Foulard rouge noué sous la bouche, en tissu plié.
      galet(s, {
        x: 1.08, y: 0.62, contour: (a) => [Math.cos(a) * 0.56 * (Math.sin(a) < 0 ? 1 - Math.abs(Math.sin(a)) ** 3 * 0.6 : 1), Math.sin(a) * (Math.sin(a) > 0 ? 0.09 : 0.36) - (Math.sin(a) > 0 ? 0.07 * Math.abs(Math.cos(a)) : 0)],
        avant: 0.07, seg: 24, bosse: (p) => -(p[2] ** 2) * 0.55 - (0.62 - p[1]) * 0.12 + Math.sin(p[2] * 17) * 0.012,
      }, (p) => fois(rgb('#c42a18'), 0.75 + grain(p, 7) * 0.2 + lisse(0.3, 0.7, p[1]) * 0.25));
      for (const [y, z] of [[0.55, 0.17], [0.55, -0.17], [0.43, 0]]) miette(s, [1.14 - z * z * 0.55, y, z], 0.028, '#f4ecd8', 0.1, [0.4, 1, 1]);
    },
    limb: '#1c1c22', skin: '#3a3a44', flesh: '#fff4e0', juice: '#d8b868', scale: 1.2, radius: 1.3, stain: 8, hp: 14,
  }),
};
