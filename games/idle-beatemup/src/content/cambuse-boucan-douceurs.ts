// Le Boucan, douceurs : « Les Doux-Amers ». Sucres, coco, canne et une veuve inconsolable.

import { shot } from './kit';
import { feuille, globe } from './forme-corps';
import { cordon, fois, grain, lisse, marbre, melange, miette, profil, rgb, sculpte, tige, tube, type RGB, type V3 } from './izakaya-braise-outils';
import { anneau, corps, foulard, sangle, silhouette, type Rang3 } from './cambuse-boucan-outils';
import type { Shape } from '../render/lowpoly';

const SUCRE: Rang3[] = [[0, 0.2, 0.22], [0.07, 0.28, 0.31], [0.22, 0.27, 0.3], [0.36, 0.23, 0.24], [0.47, 0.14, 0.15], [0.53, 0.05, 0.05]];
const SEAU: Rang3[] = [[0, 0.29, 0.29], [0.06, 0.31, 0.31], [0.32, 0.34, 0.34], [0.55, 0.36, 0.36]];
const FLAN: Rang3[] = [[0.02, 0.56, 0.6], [0.14, 0.61, 0.66], [0.45, 0.55, 0.59], [0.8, 0.48, 0.51], [1.02, 0.38, 0.41], [1.12, 0.22, 0.24]];
const BOCAL: Rang3[] = [[0, 0.24, 0.24], [0.05, 0.31, 0.31], [0.2, 0.33, 0.33], [0.4, 0.33, 0.33], [0.48, 0.27, 0.27], [0.53, 0.23, 0.23]];
const VEUVE: Rang3[] = [[0.04, 0.86, 0.98], [0.2, 1.02, 1.18], [0.45, 1.1, 1.28], [0.52, 0.94, 1.1], [0.8, 0.9, 1.04], [1.15, 0.78, 0.9], [1.45, 0.56, 0.66], [1.68, 0.28, 0.34], [1.74, 0.06, 0.08]];

/** Croûte de tarte : blond cuit, bord brun. */
const croute = (p: V3, y0: number, y1: number): RGB =>
  fois(melange(rgb('#a05c14'), rgb('#f0c060'), lisse(y0, y1, p[1] + (grain(p, 6) - 0.5) * 0.2)), 0.9 + grain(p, 16) * 0.2);

export const DOUX_AMERS = {
  sbire: sculpte({
    id: 'sucre-coco', name: 'Sucre à coco', role: 'sbire', family: 'doux-amers', matter: 'patisserie',
    kind: 'ball', w: 0.6, h: 0.54, acc: [], lid: '#f0c4c8', shape: silhouette(SUCRE), eyesAt: 0.55,
    face: { size: 0.84, skinDark: '#6a2438' },
    sculpte: (s) => {
      // Rocher irrégulier : facettes franches, blanc coco et rose, copeaux qui dépassent.
      const peau = (p: V3): RGB => {
        const rose = lisse(0.45, 0.62, grain(p, 4.2, 6) + lisse(0.3, 0.05, p[1]) * 0.3);
        return fois(melange(rgb('#f0e6da'), rgb('#e8708e'), rose), 0.86 + grain(p, 21) * 0.24);
      };
      corps(s, SUCRE, peau, { seg: 16, lustre: 0.3, relief: (a, y) => 1 + (grain([a * 2.6, y * 9, 0], 1) - 0.5) * 0.5 * lisse(0.4, 1.0, Math.abs(a)) });
      for (const [x, y, z, r, c] of [[-0.03, 0.54, 0.05, 0.13, '#f4ece0'], [0.0, 0.47, -0.17, 0.11, '#e8809c'], [-0.1, 0.4, 0.23, 0.13, '#e8809c'], [-0.08, 0.1, -0.32, 0.12, '#f4ece0'], [-0.1, 0.12, 0.31, 0.13, '#f4ece0'], [-0.24, 0.3, -0.05, 0.14, '#d85c80']] as [number, number, number, number, string][]) miette(s, [x, y, z], r, c, 0.3);
      // Copeaux de coco bouclés sur le dessus.
      for (let i = 0; i < 6; i++) {
        const a = -2.4 + i * 0.95, y = 0.46 + (i % 3) * 0.03;
        const c = Math.cos(a), sn = Math.sin(a);
        tube(s, [[c * 0.1 - 0.05, y, sn * 0.14], [c * 0.15 - 0.07, y + 0.11, sn * 0.2], [c * 0.21 - 0.07, y + 0.09, sn * 0.27]], (t) => [0.05 * (1 - t * 0.7), 0.014], 7, 5, rgb('#fbf6ec'), { lustre: 0.3, plat: [-sn, 0, c] });
      }
    },
    limb: '#a85868', skin: '#f0d4d0', flesh: '#fbf4e8', juice: '#f0a0b0', hp: 3,
  }),

  rapide: sculpte({
    id: 'canne', name: 'Tronçon de canne', role: 'rapide', family: 'doux-amers', matter: 'legume', ingredient: 'Canne à sucre',
    kind: 'stick', w: 0.3, h: 0.95, d: 0.3, acc: [], lid: '#c8b050',
    face: { brow: 'sournois', mouth: 'dents', x: 0.158, y: 0.52, size: 0.78, spread: 0.058 },
    sculpte: (s) => {
      // Bâton à trois entre-nœuds, anneaux clairs, fibres, bouquet de longues feuilles.
      const peau = (p: V3): RGB => {
        const c = melange(melange(rgb('#8a7a18'), rgb('#d8c04c'), lisse(0, 0.6, p[1])), rgb('#8a3858'), lisse(0.55, 0.75, grain(p, 3.3, 1)) * 0.6);
        return fois(c, 0.88 + grain([p[0] * 7, p[1] * 0.5, p[2] * 7], 3) * 0.24);
      };
      const rangs: [number, number][] = [[-0.02, 0.13], [0.01, 0.155], [0.3, 0.148], [0.33, 0.176], [0.37, 0.15], [0.66, 0.146], [0.69, 0.174], [0.73, 0.148], [0.94, 0.14], [0.98, 0.1]];
      profil(s, rangs.map(([y, r]) => ({ y, x: r, z: r })), (p) => {
        const noeud = [0.33, 0.69, 0.01].some((y) => Math.abs(p[1] - y) < 0.03);
        return noeud ? rgb('#e8dca0') : peau(p);
      }, { seg: 18, lustre: 0.55 });
      profil(s, [{ y: 0.975, x: 0.1, z: 0.1 }, { y: 0.985, x: 0.05, z: 0.05 }], () => rgb('#f4eac0'), { seg: 14, lustre: 0.3, ouvertBas: true });
      // Feuilles en lames retombantes : la silhouette de toupie.
      const f: V3[][] = [
        [[0, 0.94, 0], [-0.04, 1.3, -0.14], [-0.06, 1.42, -0.42], [-0.04, 1.26, -0.66]],
        [[0, 0.94, 0], [-0.06, 1.36, 0.1], [-0.1, 1.48, 0.4], [-0.08, 1.3, 0.68]],
        [[-0.04, 0.94, 0], [-0.22, 1.28, 0.02], [-0.46, 1.32, 0.06], [-0.62, 1.12, 0.1]],
      ];
      for (const pts of f) feuille(s, pts, 0.15, '#3a7a1c', '#a8d050', { plat: [0.6, 0.45, 0.2], lustre: 0.3, frise: 0 });
      // Bandeau de course.
      sangle(s, 0.69, 0.17, 0.17, 0.07, '#c8321e', 0.1);
      for (const k of [0, 1]) tube(s, [[-0.12, 0.69, -0.12], [-0.24, 0.7 - k * 0.06, -0.2], [-0.36, 0.64 - k * 0.12, -0.2 - k * 0.08]], (t) => [0.028 + t * 0.016, 0.008], 5, 5, rgb('#c8321e'));
    },
    limb: '#6a5a18', skin: '#c0a83c', flesh: '#f4ecc0', juice: '#d8d060', leaf: '#4a8a24', hp: 2,
  }),

  tireur: sculpte({
    id: 'sorbet-coco', name: 'Sorbet coco', role: 'tireur', family: 'doux-amers', matter: 'patisserie',
    kind: 'drum', w: 0.68, h: 0.55, acc: [], lid: '#a86c34', shape: silhouette(SEAU), eyesAt: 0.56,
    face: { mouth: 'moue', size: 0.92, skinDark: '#2a1404' },
    sculpte: (s) => {
      // Sorbetière : seau à douves cerclé, cylindre d'inox, engrenage et manivelle.
      corps(s, SEAU, (p) => {
        const a = Math.atan2(p[2], p[0]);
        const joint = Math.abs(Math.sin(a * 9)) < 0.16 ? 0.6 : 1;
        const c = melange(rgb('#7a4418'), rgb('#cc8c48'), lisse(0, 0.55, p[1]) * 0.6 + grain([a * 9, p[1] * 2, 0], 1) * 0.4);
        return fois(c, joint);
      }, { seg: 36, lustre: 0.35 });
      for (const [y, r] of [[0.08, 0.318], [0.49, 0.362]]) sangle(s, y, r, r, 0.055, '#8a9298', 0.82);
      // Glace pilée et cylindre.
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7;
        miette(s, [Math.cos(a) * 0.28, 0.56, Math.sin(a) * 0.28], 0.065, i % 3 ? '#cfeaf0' : '#f0fafc', 0.8);
      }
      profil(s, [{ y: 0.54, x: 0.22, z: 0.22 }, { y: 0.72, x: 0.22, z: 0.22 }, { y: 0.76, x: 0.18, z: 0.18 }], marbre('#8a949c', '#d8e0e4', 0.54, 0.76, 0.12), { seg: 20, lustre: 0.85 });
      // Barre transversale, pignon et manivelle coudée à poignée rouge.
      tige(s, [0, 0.72, -0.33], [0, 0.72, 0.33], 0.032, 0.032, rgb('#5a6268'), 0.8, 6);
      profil(s, [{ y: 0.74, x: 0.1, z: 0.1 }, { y: 0.82, x: 0.1, z: 0.1 }], () => rgb('#6a7278'), { seg: 16, lustre: 0.8, relief: (a) => 1 + (Math.sin(a * 8) > 0 ? 0.2 : 0) });
      tube(s, [[0, 0.8, 0], [0, 0.98, 0], [0, 1.0, 0.1], [0, 1.0, 0.34], [0, 1.02, 0.4], [0, 1.16, 0.4]], () => [0.026, 0.026], 18, 6, rgb('#b8c0c8'), { lustre: 0.85 });
      profil(s, [{ y: 1.08, x: 0.05, z: 0.05, cz: 0.4 }, { y: 1.14, x: 0.062, z: 0.062, cz: 0.4 }, { y: 1.24, x: 0.045, z: 0.045, cz: 0.4 }], () => rgb('#c8321e'), { seg: 12, lustre: 0.6 });
      // Une boule prête à partir.
      profil(s, [{ y: 0.72, x: 0.1, z: 0.1, cz: -0.26 }, { y: 0.8, x: 0.14, z: 0.14, cz: -0.26 }, { y: 0.9, x: 0.1, z: 0.1, cz: -0.26 }, { y: 0.94, x: 0.03, z: 0.03, cz: -0.26 }], (p) => fois(rgb('#f4f0e6'), 0.88 + grain(p, 18) * 0.2), { seg: 16, lustre: 0.4, relief: (a, y) => 1 + (grain([a * 3, y * 20, 0], 1) - 0.5) * 0.2 });
    },
    projectile: shot.pellet('#f4f0e2', 0.22),
    limb: '#7a4a1c', skin: '#a86c34', flesh: '#fbf8f0', juice: '#e8f4f4', hp: 2,
  }),

  costaud: sculpte({
    id: 'blanc-manger', name: 'Blanc-manger coco', role: 'costaud', family: 'doux-amers', matter: 'patisserie',
    kind: 'dome', w: 1.3, h: 1.12, acc: [], lid: '#ece6da', shape: silhouette(FLAN), eyesAt: 0.6,
    face: { mouth: 'dents', size: 1.35, skinDark: '#4a3a30', iris: '#2a8a88' },
    sculpte: (s) => {
      // Dôme blanc moulé à cannelures, tremblant et lourd, sur une feuille de bananier.
      corps(s, FLAN, (p) => {
        const c = melange(rgb('#b8b0b8'), rgb('#f4efe2'), lisse(0, 0.75, p[1]));
        return fois(c, 0.94 + grain(p, 9) * 0.1);
      }, { seg: 40, lustre: 0.62, relief: (a, y) => 1 + 0.07 * Math.cos(a * 10) * lisse(0.35, 0.9, Math.abs(a) + (y > 0.95 || y < 0.3 ? 0.7 : 0)) });
      profil(s, [{ y: -0.02, x: 0.7, z: 0.76 }, { y: 0.045, x: 0.74, z: 0.8 }, { y: 0.06, x: 0.6, z: 0.65 }], marbre('#1c5a1c', '#5a9a38', -0.02, 0.07, 0.3, 14), { seg: 30, lustre: 0.45 });
      // Coco râpée, cannelle et zeste de citron vert sur le sommet.
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, r = 0.05 + (i % 6) * 0.058;
        miette(s, [Math.cos(a) * r, 1.13 - r * r * 0.9, Math.sin(a) * r], 0.035, i % 7 === 0 ? '#a8541c' : '#fbf8f0', 0.2);
      }
      for (const k of [-1, 1]) tube(s, [[0.0, 1.12, k * 0.06], [-0.04, 1.34, k * 0.2], [0.02, 1.36, k * 0.32], [0.06, 1.27, k * 0.34]], (t) => [0.034 * (1 - t * 0.6), 0.016], 9, 5, rgb('#4a9a20'), { lustre: 0.5 });
      tige(s, [-0.1, 1.05, -0.16], [-0.14, 1.42, 0.02], 0.04, 0.04, marbre('#6a2c0c', '#b86428', 1.05, 1.42, 0.3), 0.2, 6);
      // Ceinture de matelot rayée.
      sangle(s, 0.2, 0.635, 0.685, 0.12, '#1f6e8a', 0.15);
      sangle(s, 0.2, 0.645, 0.695, 0.035, '#f0e8d0', 0.15);
    },
    limb: '#c8b8a0', glove: '#2a6f8f', skin: '#ece6da', flesh: '#fbf8f0', juice: '#f4f0e4', stain: 4, hp: 7,
  }),

  soutien: sculpte({
    id: 'confiture-goyave', name: 'Confiture de goyave', role: 'soutien', family: 'doux-amers', matter: 'patisserie',
    kind: 'drum', w: 0.66, h: 0.56, acc: [], lid: '#b82c28', shape: silhouette(BOCAL), eyesAt: 0.56,
    face: { brow: 'blase', mouth: 'sourire', size: 0.95, skinDark: '#3a0408', iris: '#e8b030' },
    sculpte: (s) => {
      // Bocal de verre plein de confiture, reflets, coiffe de tissu à carreaux ficelée.
      corps(s, BOCAL, (p) => {
        const a = Math.atan2(p[2], p[0]);
        let c = melange(rgb('#6a0a10'), rgb('#d8482c'), lisse(0, 0.48, p[1] + (grain(p, 7) - 0.5) * 0.25));
        if (grain(p, 24) > 0.72) c = melange(c, rgb('#f8a060'), 0.5);
        const verre = Math.max(lisse(0.14, 0.02, Math.abs(a + 1.05)), lisse(0.08, 0.02, Math.abs(a - 1.25)) * 0.6) * lisse(0.04, 0.12, p[1]) * lisse(0.46, 0.36, p[1]);
        return melange(c, rgb('#ffe8e0'), verre * 0.85);
      }, { seg: 30, lustre: 0.93 });
      sangle(s, 0.545, 0.24, 0.24, 0.05, '#e8d8d0', 0.9);
      const vichy = (p: V3): RGB => {
        const u = Math.floor((Math.atan2(p[2], p[0]) * 6) / 1.6) & 1, v = Math.floor(p[1] * 22 + Math.hypot(p[0], p[2]) * 18) & 1;
        return rgb(u && v ? '#c8301c' : u || v ? '#e88c78' : '#f4ead8');
      };
      profil(s, [{ y: 0.52, x: 0.4, z: 0.4 }, { y: 0.6, x: 0.29, z: 0.29 }, { y: 0.68, x: 0.27, z: 0.27 }, { y: 0.74, x: 0.16, z: 0.16 }, { y: 0.76, x: 0.04, z: 0.04 }], vichy, { seg: 40, lustre: 0.05, relief: (a, y) => 1 + (y < 0.55 ? 0.11 * Math.sin(a * 8) : 0.02 * Math.sin(a * 8)) });
      sangle(s, 0.6, 0.3, 0.3, 0.03, '#d8b878', 0.05);
      for (const k of [-1, 1]) tube(s, [[0.29, 0.6, -0.06], [0.36, 0.62 + k * 0.05, -0.06 + k * 0.1], [0.35, 0.53 + k * 0.02, -0.08 + k * 0.15]], () => [0.012, 0.012], 7, 4, rgb('#d8b878'));
      // Étiquette sous le visage et coulure.
      tube(s, [[0.05, 0.075, -0.34], [0.33, 0.075, -0.1], [0.335, 0.075, 0.1], [0.05, 0.075, 0.34]], () => [0.045, 0.008], 14, 5, rgb('#f0e4c4'), { plat: [0, 1, 0] });
      tube(s, [[0.2, 0.55, 0.14], [0.3, 0.52, 0.18], [0.31, 0.43, 0.17], [0.31, 0.37, 0.17]], (t) => [0.024 + t * 0.016, 0.02], 8, 6, rgb('#d8342a'), { lustre: 0.95 });
    },
    // Le pansement sucré, tenu à la main.
    offhand: (s: Shape) => {
      tube(s, [[0.12, -0.27, -0.14], [0.14, 0, 0], [0.12, 0.27, 0.14]], () => [0.11, 0.028], 8, 8, rgb('#e8b888'), { plat: [0, -0.45, 0.89], lustre: 0.2 });
      tube(s, [[0.155, -0.08, -0.04], [0.17, 0, 0], [0.155, 0.08, 0.04]], () => [0.085, 0.022], 4, 8, rgb('#d8483c'), { plat: [0, -0.45, 0.89], lustre: 0.8 });
      for (const u of [-1, 1]) for (const v of [-1, 1]) miette(s, [0.17, u * 0.17 + v * 0.02, u * 0.085 - v * 0.04], 0.016, '#8a5830', 0.1);
    },
    limb: '#8a2a20', skin: '#b82c28', flesh: '#e86048', juice: '#d8302c', stain: 4, hp: 4,
  }),

  caid: sculpte({
    id: 'veuve-tourment', name: 'La Veuve Tourment d’Amour', role: 'caid', family: 'doux-amers', matter: 'patisserie', ingredient: 'Tourment d’amour de la Veuve',
    kind: 'dome', w: 2.56, h: 1.72, acc: [], lid: '#e8a848', shape: silhouette(VEUVE), eyesAt: 0.55,
    face: { brow: 'blase', mouth: 'moue', iris: '#6a3a9a', size: 1.85, skinDark: '#4a1c10' },
    sculpte: (s) => {
      // Tartelette large à bord cannelé, confiture, haut dôme de génoise, voilette de sucre.
      profil(s, VEUVE.slice(0, 3).map(([y, x, z]) => ({ y, x, z })).concat([{ y: 0.56, x: 1.02, z: 1.19 }]),
        (p) => croute(p, 0, 0.6), { seg: 48, lustre: 0.3, relief: (a, y) => 1 + 0.05 * Math.abs(Math.sin(a * 14)) * lisse(0.1, 0.3, y) });
      sangle(s, 0.52, 0.99, 1.16, 0.09, '#8a1428', 0.75);
      corps(s, VEUVE.slice(3), (p) => {
        const c = melange(rgb('#c87818'), rgb('#f6cc6c'), lisse(0.3, 0.75, grain(p, 3.2)) * 0.7 + lisse(1.7, 0.7, p[1]) * 0.3);
        const sucre = lisse(1.4, 1.72, p[1] + (grain(p, 6) - 0.5) * 0.3) * 0.8 + lisse(0.72, 0.84, grain(p, 14, 3)) * 0.5;
        return melange(c, rgb('#fbf4e6'), sucre);
      }, { seg: 36, lustre: 0.25, relief: (a, y) => 1 + (grain([a * 3, y * 4, 2], 1) - 0.5) * 0.05 });
      // Mantille noire derrière le dôme et petit chignon de coco.
      profil(s, [{ y: 0.95, x: 0.3, z: 1.02, cx: -0.6 }, { y: 1.35, x: 0.34, z: 0.92, cx: -0.48 }, { y: 1.7, x: 0.42, z: 0.62, cx: -0.22 }, { y: 1.9, x: 0.3, z: 0.36, cx: -0.16 }, { y: 1.96, x: 0.08, z: 0.1, cx: -0.14 }],
        (p) => fois(rgb('#241a2a'), 0.8 + grain(p, 10) * 0.5), { seg: 24, lustre: 0.2 });
      // Voilette de sucre filé : festons sur le front et maille qui retombe sur les côtés.
      const blanc = rgb('#fbf4ea');
      const sur = (a: number, y: number, e = 0.035): V3 => {
        let i = 3;
        while (i < VEUVE.length - 2 && y > VEUVE[i + 1][0]) i++;
        const [y0, x0, z0] = VEUVE[i], [y1, x1, z1] = VEUVE[i + 1];
        const u = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
        return [Math.cos(a) * (x0 + (x1 - x0) * u + e), y, Math.sin(a) * (z0 + (z1 - z0) * u + e)];
      };
      for (let k = -3; k < 3; k++) {
        const a0 = k * 0.42, a1 = (k + 1) * 0.42;
        cordon(s, [sur(a0, 1.5), sur((a0 + a1) / 2, 1.39), sur(a1, 1.5)], 0.02, blanc, 0.7, 7, 4);
        miette(s, sur(a0, 1.46, 0.05), 0.035, '#fffaf2', 0.8);
      }
      for (const k of [-1, 1]) for (let i = 0; i < 4; i++) {
        const a = k * (1.0 + i * 0.3);
        cordon(s, [sur(a, 1.56), sur(a + k * 0.14, 1.2), sur(a + k * 0.3, 0.92)], 0.012, blanc, 0.6, 8, 3);
        cordon(s, [sur(a + k * 0.3, 1.56), sur(a + k * 0.14, 1.2), sur(a, 0.92)], 0.012, blanc, 0.6, 8, 3);
      }
      for (let k = -3; k <= 3; k++) miette(s, sur(k * 0.42, 1.5), 0.04, '#fffaf2', 0.85);
      // Fleur d'hibiscus noire et rouge sur le côté, larmes de sucre, boucles d'oreilles.
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const c = sur(-0.85, 1.48, 0.1);
        feuille(s, [c, [c[0] + 0.04, c[1] + Math.sin(a) * 0.13, c[2] + Math.cos(a) * 0.13], [c[0], c[1] + Math.sin(a) * 0.24, c[2] + Math.cos(a) * 0.24]], 0.17, '#6a0c24', '#d8284c', { plat: [0, Math.cos(a), -Math.sin(a)], lustre: 0.4, frise: 0.1 });
      }
      globe(s, sur(-0.85, 1.48, 0.18), [0.1, 0.1, 0.1], { color: '#eaa021', lustre: 0.5, segments: 8, rangs: 5 });
      for (const k of [-1, 1]) {
        anneau(s, [0.42, 0.66, k * 1.14], 0.1);
        globe(s, [0.42, 0.52, k * 1.14], [0.09, 0.14, 0.09], { color: '#8a9ac8', top: '#e8f0ff', lustre: 0.95, segments: 7, rangs: 5 });
      }
      foulard(s, 0.6, 0.95, 1.1, '#3a1c4a', '#e8d8f0');
    },
    // Le mouchoir brodé, qu'elle agite.
    offhand: (s: Shape) => {
      const c = (p: V3): RGB => fois(rgb('#ecd8f0'), 0.82 + grain(p, 9) * 0.3);
      tube(s, [[0.1, 0.06, 0], [0.16, -0.22, -0.04], [0.14, -0.55, 0.02]], (t) => [0.03 + t * 0.3, 0.025 + Math.sin(t * 9) * 0.01], 8, 10, c, { plat: [0, 0, 1], lustre: 0.15 });
      for (let i = 0; i < 7; i++) miette(s, [0.17, -0.5, -0.27 + i * 0.09], 0.028, '#6a3a9a', 0.2);
    },
    limb: '#5a2c48', glove: '#2a1c2e', shoe: '#1c1018', skin: '#e8a848', flesh: '#f8e0a8', juice: '#c8344c', scale: 1.1, radius: 1.25, stain: 7, hp: 14,
  }),
};
