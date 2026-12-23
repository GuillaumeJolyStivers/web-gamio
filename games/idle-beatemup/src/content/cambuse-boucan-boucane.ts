// Le Boucan, viandes fumées : « La Boucanière ». Chairs laquées par la fumée.

import { feuille, globe } from './forme-corps';
import { bloc, os } from './grill-forme';
import { fois, galet, grain, lisse, marbre, melange, miette, ovale, profil, rgb, sculpte, tige, tube, courbeContour, type V3 } from './izakaya-braise-outils';
import { anneau, boucle, corps, sangle, silhouette, tricorne, type Rang3 } from './cambuse-boucan-outils';
import type { Shape } from '../render/lowpoly';

/** Chair fumée : brun acajou, coulures sombres, crêtes ambrées. */
const fumee = (p: V3, clair = '#c87430', sombre = '#451404') => {
  const g = grain(p, 6, 3);
  const c = melange(rgb(sombre), rgb(clair), lisse(0.18, 0.82, g));
  return fois(c, 0.9 + grain(p, 18) * 0.24);
};

/** Petite braise incandescente, avec sa queue de fumée. */
function braise(s: Shape): void {
  miette(s, [0, 0, 0], 0.1, '#e8400a', 0.3);
  miette(s, [0.03, 0.02, -0.03], 0.06, '#ffc83a', 0.9);
  miette(s, [0.06, -0.01, 0.03], 0.035, '#fff0a0', 0.9);
  for (let i = 1; i < 4; i++) miette(s, [-0.07 * i, 0.015 * i, 0.01], 0.05 - i * 0.01, i < 2 ? '#8a2008' : '#5a504c', 0.1);
}

const MARMITE: Rang3[] = [[0, 0.28, 0.28], [0.05, 0.36, 0.36], [0.2, 0.41, 0.41], [0.38, 0.42, 0.42], [0.52, 0.4, 0.4], [0.58, 0.45, 0.45]];
const POULET: Rang3[] = [[0.04, 0.3, 0.4], [0.2, 0.64, 0.75], [0.55, 0.78, 0.92], [0.95, 0.74, 0.86], [1.32, 0.7, 0.82], [1.68, 0.56, 0.62], [2.0, 0.36, 0.38], [2.2, 0.2, 0.22]];

export const BOUCANIERE = {
  sbire: sculpte({
    id: 'boudin-creole', name: 'Boudin créole', role: 'sbire', family: 'boucaniere', matter: 'viande',
    kind: 'ball', w: 0.46, h: 0.44, acc: [], lid: '#6a2420', eyesAt: 0.55,
    face: { size: 0.82, spread: 0.064, skinDark: '#160204', iris: '#e0a030' },
    sculpte: (s) => {
      // Chapelet de petites boules sombres : une tête ronde et une queue qui ondule.
      const peau = (p: V3) => fois(melange(rgb('#2a060a'), rgb('#7a2620'), lisse(-0.1, 0.75, p[1])), 0.86 + grain(p, 16) * 0.3);
      const boule = (y: number, z: number, r: number, x = 0) => profil(s, [[-1, 0.3], [-0.75, 0.72], [-0.2, 1], [0.35, 0.96], [0.78, 0.66], [1, 0.22]].map(([u, k]) => ({ y: y + u * r, x: r * k, z: r * k, cx: x, cz: z })), peau, { seg: 16, lustre: 0.78 });
      boule(0.23, 0, 0.23);
      for (const [y, z, r] of [[0.13, 0.27, 0.15], [0.21, 0.45, 0.13], [0.39, 0.52, 0.115], [0.57, 0.47, 0.105], [0.69, 0.34, 0.095]]) boule(y, z, r, -0.04);
      // Liens de ficelle entre les boules et au bout.
      const noeud = (c: V3) => { miette(s, c, 0.04, '#e6d0a0', 0.05); for (const k of [-1, 1]) tige(s, c, [c[0], c[1] + 0.09, c[2] + k * 0.07], 0.012, 0.006, rgb('#e6d0a0'), 0.05, 4); };
      noeud([0.04, 0.17, 0.2]);
      noeud([0.04, 0.68, 0.34]);
      noeud([0.0, 0.45, -0.02]);
    },
    limb: '#4a1a14', skin: '#4a1010', flesh: '#8a3428', juice: '#6a1a14', stain: 3, hp: 3,
  }),

  rapide: sculpte({
    id: 'queue-salee', name: 'Queue salée', role: 'rapide', family: 'boucaniere', matter: 'viande',
    kind: 'ball', w: 0.46, h: 0.42, acc: [], lid: '#e88c84',
    face: { brow: 'sournois', mouth: 'dents', size: 0.78, x: 0.232, y: 0.26, spread: 0.064, skinDark: '#5a1814' },
    sculpte: (s) => {
      // Tire-bouchon rose qui bondit : base charnue puis deux boucles qui s'affinent.
      const rose = (p: V3) => fois(melange(rgb('#c05058'), rgb('#f4a8a0'), lisse(0, 0.9, p[1])), 0.92 + grain(p, 14) * 0.18);
      profil(s, [{ y: 0.04, x: 0.1, z: 0.11 }, { y: 0.13, x: 0.21, z: 0.21 }, { y: 0.28, x: 0.23, z: 0.23 }, { y: 0.4, x: 0.17, z: 0.17 }, { y: 0.47, x: 0.09, z: 0.09 }], rose, { seg: 18, lustre: 0.5 });
      const pts: V3[] = [[-0.02, 0.4, 0]];
      for (let i = 1; i <= 16; i++) {
        const u = i / 16, a = u * Math.PI * 4.1;
        pts.push([-0.04 - Math.sin(a) * 0.1 * (1 - u * 0.4), 0.42 + u * 0.66 + Math.sin(a) * 0.03, (1 - Math.cos(a)) * 0.2 * (1 - u * 0.45) + u * 0.08]);
      }
      tube(s, pts, (t) => { const r = 0.085 * (1 - t * 0.75) + 0.008; return [r, r]; }, 40, 8, rose, { lustre: 0.55 });
      // Grains de gros sel.
      for (let i = 0; i < 12; i++) {
        const a = 0.8 + i * 0.5;
        miette(s, [Math.cos(a) * 0.215, 0.1 + (i % 4) * 0.085, Math.sin(a) * 0.215], 0.022, '#f4f0e6', 0.8);
      }
      // Petit anneau d'or à la base de la boucle.
      anneau(s, [0.06, 0.45, -0.14], 0.055);
    },
    limb: '#a8484c', skin: '#e88c84', flesh: '#f8c8b8', juice: '#d86a68', hp: 2,
  }),

  tireur: sculpte({
    id: 'aile-boucanee', name: 'Aile boucanée', role: 'tireur', family: 'boucaniere', matter: 'viande',
    kind: 'ball', w: 0.56, h: 0.7, d: 0.4, acc: [], lid: '#a85a20',
    face: { mouth: 'moue', size: 0.85, x: 0.19, y: 0.36, spread: 0.064, skinDark: '#2a0c02' },
    sculpte: (s) => {
      // Aile repliée en V : pilon charnu, aileron à deux os, pointe en plumet.
      const peau = (p: V3) => fumee(p, '#d8842c', '#5a1c04');
      // Aile repliée en V : manchon à gauche (os au bout), aileron et pointe à droite,
      // le visage au creux du coude.
      galet(s, {
        y: 0.44, avant: 0.17, arriere: 0.14, seg: 56, lustre: 0.6,
        contour: courbeContour([
          [0.0, -0.4], [0.3, -0.28], [0.44, 0.04], [0.5, 0.34], [0.66, 0.66], [0.36, 0.52], [0.22, 0.26], [0.0, 0.17],
          [-0.2, 0.24], [-0.27, 0.48], [-0.42, 0.58], [-0.55, 0.45], [-0.48, 0.12], [-0.36, -0.22], [-0.2, -0.37],
        ], 4),
        bosse: (p) => (grain(p, 15) - 0.5) * 0.014,
      }, (p) => peau(p));
      // Coudes et os de l'aileron en relief, grain de peau, plumets roussis.
      tube(s, [[0.14, 0.34, 0.24], [0.15, 0.56, 0.36], [0.12, 0.8, 0.45]], (u) => { const r = 0.045 * (1 - u * 0.5); return [r, r * 0.6]; }, 8, 5, (p) => peau(p), { lustre: 0.7 });
      tube(s, [[0.14, 0.32, -0.27], [0.15, 0.56, -0.38], [0.13, 0.82, -0.39]], (u) => { const r = 0.06 * (1 - u * 0.3); return [r, r * 0.6]; }, 8, 5, (p) => peau(p), { lustre: 0.7 });
      for (const [y, z] of [[0.62, 0.36], [0.74, 0.42], [0.86, 0.47]]) tube(s, [[0.17, y - 0.05, z - 0.09], [0.17, y + 0.02, z + 0.08]], () => [0.017, 0.012], 4, 4, rgb('#2a0c02'), { lustre: 0.3 });
      for (const [y, z] of [[1.08, 0.62], [0.98, 0.52], [0.88, 0.44]]) tige(s, [-0.02, y - 0.02, z], [-0.04, y + 0.11, z + 0.02], 0.024, 0.004, rgb('#3a1002'), 0.2, 4);
      os(s, [[0.0, 0.93, -0.43], [0.0, 1.03, -0.48], [0.0, 1.12, -0.52]], 0.065);
    },
    projectile: braise,
    limb: '#7a3a10', skin: '#a85a20', flesh: '#e8b888', juice: '#b8601c', hp: 2,
  }),

  costaud: sculpte({
    id: 'travers-boucane', name: 'Travers boucané', role: 'costaud', family: 'boucaniere', matter: 'viande',
    kind: 'slab', w: 1.36, h: 0.95, d: 0.4, acc: [], lid: '#8a3410',
    face: { mouth: 'dents', x: 0.245, y: 0.54, size: 1.3, spread: 0.105, skinDark: '#1c0602' },
    sculpte: (s) => {
      // Radeau de côtes : bloc de viande strié, os qui dépassent en haut et en bas.
      const b = bloc(s, {
        profil: [[0.06, 0.13, 0.54], [0.13, 0.21, 0.66], [0.5, 0.23, 0.69], [0.82, 0.21, 0.66], [0.92, 0.12, 0.56]], n: 4, seg: 28, rangs: 13, lustre: 0.55,
        bosse: (a) => 1 - 0.07 * (Math.abs(Math.sin(a * 0.5)) > 0.2 ? Math.max(0, Math.cos(Math.sin(a) * 19)) ** 8 : 0),
        teint: (p) => {
          const c = fumee(p, '#c4561c', '#4a1002');
          const sillon = Math.abs(p[2]) > 0.34 ? 1 - 0.45 * Math.max(0, Math.cos(p[2] * 21)) ** 6 : 1;
          return fois(c, sillon * (0.82 + 0.3 * lisse(0.1, 0.9, p[1])));
        },
      });
      void b;
      for (let i = 0; i < 5; i++) {
        const z = -0.5 + i * 0.25;
        const k = (i % 2) * 0.07;
        os(s, [[-0.02, 0.84, z], [-0.03, 1.0 + k, z * 1.05], [-0.02, 1.13 + k, z * 1.1]], 0.062);
        os(s, [[-0.02, 0.14, z], [-0.02, 0.03, z * 1.03], [-0.02, -0.05, z * 1.06]], 0.055, i % 2 === 0);
      }
      // Brêlage de radeau : deux cordages en travers.
      for (const y of [0.22, 0.83]) tube(s, [[0.0, y, -0.7], [0.21, y - 0.012, -0.4], [0.24, y - 0.02, 0], [0.21, y - 0.012, 0.4], [0.0, y, 0.7]], (t) => { const r = 0.032 * (1 + 0.18 * Math.sin(t * 90)); return [r, r]; }, 36, 5, marbre('#8a6a38', '#e0c080', y - 0.05, y + 0.05, 0.2, 40), { lustre: 0.1 });
    },
    limb: '#6a2808', skin: '#8a3410', flesh: '#e09878', juice: '#a83818', stain: 4, hp: 7,
  }),

  soutien: sculpte({
    id: 'colombo-cabri', name: 'Marmite de colombo de cabri', role: 'soutien', family: 'boucaniere', matter: 'viande', ingredient: 'Colombo de cabri',
    kind: 'drum', w: 0.86, h: 0.6, acc: [], lid: '#8a949a', shape: silhouette(MARMITE), eyesAt: 0.55,
    face: { brow: 'blase', mouth: 'moue', size: 1.05 },
    sculpte: (s) => {
      // Faitout de fonte d'aluminium bosselé, colombo jaune à ras bord, fumet doré.
      corps(s, MARMITE, (p) => {
        const c = melange(rgb('#4a5258'), rgb('#b4bcc0'), lisse(0, 0.55, p[1]));
        const reflet = lisse(0.55, 0.9, Math.sin(Math.atan2(p[2], p[0]) * 3 - 0.4)) * 0.18;
        return fois(c, 0.86 + reflet + grain(p, 8) * 0.18);
      }, { seg: 26, lustre: 0.82 });
      sangle(s, 0.59, 0.455, 0.455, 0.055, '#c8d0d4', 0.85);
      profil(s, [{ y: 0.54, x: 0.43, z: 0.43 }, { y: 0.6, x: 0.3, z: 0.3 }, { y: 0.66, x: 0.16, z: 0.16 }], (p) => fois(melange(rgb('#b87408'), rgb('#eeb020'), grain(p, 8)), 1), { seg: 22, lustre: 0.55, ouvertBas: true });
      for (const [x, z, r, c] of [[0.2, 0.12, 0.13, '#7a3a14'], [-0.1, -0.2, 0.15, '#8a4418'], [0.22, -0.16, 0.1, '#d8a860'], [-0.14, 0.18, 0.12, '#7a3410']] as [number, number, number, string][]) miette(s, [x, 0.66, z], r, c, 0.55);
      miette(s, [0.3, 0.63, 0.02], 0.06, '#4a8a2c', 0.4);
      // Anses et louche.
      for (const k of [-1, 1]) tube(s, [[0, 0.5, k * 0.42], [0, 0.55, k * 0.56], [0, 0.42, k * 0.55], [0, 0.36, k * 0.41]], () => [0.032, 0.032], 10, 6, rgb('#a8b0b4'), { lustre: 0.82 });
      tube(s, [[-0.1, 0.62, 0.2], [-0.16, 0.9, 0.34], [-0.2, 1.08, 0.44], [-0.18, 1.1, 0.53]], () => [0.028, 0.028], 9, 6, rgb('#8a6030'), { lustre: 0.4 });
      // Fumet jaune en volutes.
      for (const [z, k] of [[-0.18, 1], [0.04, 1.25]]) {
        tube(s, [[0.02, 0.76, z], [0.02, 0.92, z + 0.1 * k], [0, 1.08, z - 0.06], [0, 1.2 * k, z + 0.02]], (t) => { const r = 0.04 * Math.sin(Math.PI * (0.08 + t * 0.88)); return [r, r]; }, 14, 5, rgb('#f8d868'), { lustre: 0.2 });
      }
    },
    limb: '#4a4a4e',
    skin: '#8a949a', flesh: '#e8a818', juice: '#e8a818', hp: 4,
  }),

  caid: sculpte({
    id: 'boucan-fume', name: 'Boucan le Fumé', role: 'caid', family: 'boucaniere', matter: 'viande', ingredient: 'Poulet de Boucan le Fumé',
    kind: 'dome', w: 1.84, h: 2.16, acc: [], lid: '#b86018', shape: silhouette(POULET), eyesAt: 0.62,
    face: { brow: 'colere', mouth: 'rictus', iris: '#ffb020', size: 1.8, toothpick: true, skinDark: '#240802' },
    sculpte: (s) => {
      // Poulet entier debout, laqué par la fumée : ventre rond, cou, peau brillante et craquée.
      corps(s, POULET, (p) => {
        let c = melange(rgb('#561802'), rgb('#d8801c'), lisse(0.05, 1.5, p[1] + (grain(p, 2.6) - 0.5) * 0.9));
        c = melange(c, rgb('#f0ac3c'), lisse(0.62, 0.86, grain(p, 3.5, 5)) * lisse(0.3, 0.8, p[0]) * 0.8);
        c = melange(c, rgb('#2c0a02'), lisse(0.7, 0.85, grain(p, 7, 9)) * 0.75);
        // Le bréchet : une ligne sombre entre les deux blancs.
        if (p[0] > 0.2 && p[1] < 0.95) c = melange(c, rgb('#2c0a02'), lisse(0.07, 0.01, Math.abs(p[2])) * 0.85);
        return fois(c, 0.9 + grain(p, 12) * 0.2);
      }, { seg: 32, lustre: 0.7, relief: (a, y) => 1 + (grain([a * 3, y * 4, 1], 1) - 0.5) * 0.06 - (y > 0.2 && y < 0.9 ? 0.05 * Math.max(0, Math.cos(a)) ** 40 : 0) });
      // Ailes boucanées repliées en épaulettes et cuisses aux flancs.
      for (const k of [-1, 1]) {
        profil(s, [[0.12, 0.14], [0.3, 0.34], [0.62, 0.38], [0.95, 0.26], [1.12, 0.1]].map(([y, r]) => ({ y, x: r, z: r * 0.75, cz: k * 0.72, cx: -0.1 })), (p) => fumee(p, '#c86414', '#4a1202'), { seg: 16, lustre: 0.68 });
        tube(s, [[-0.1, 1.55, k * 0.5], [-0.28, 1.3, k * 0.82], [-0.3, 0.95, k * 0.95], [-0.16, 0.7, k * 0.98]], (t) => [0.19 * (1 - t * 0.7), 0.12 * (1 - t * 0.6)], 12, 8, (p) => fumee(p, '#c46a18', '#401002'), { lustre: 0.65 });
      }
      // Les deux cuisses, dressées de part et d'autre, os blancs à manchette de papier.
      for (const k of [-1, 1]) {
        tube(s, [[0.1, 0.32, k * 0.6], [0.34, 0.36, k * 0.98], [0.3, 0.62, k * 1.2]], (t) => { const r = 0.33 * (1 - t * 0.62); return [r, r]; }, 12, 10, (p) => fumee(p, '#d0781a', '#4a1402'), { lustre: 0.7 });
        os(s, [[0.3, 0.6, k * 1.19], [0.3, 0.75, k * 1.28], [0.3, 0.92, k * 1.34]], 0.115);
        tube(s, [[0.3, 0.63, k * 1.2], [0.3, 0.74, k * 1.27]], (t) => { const r = 0.13 + 0.03 * Math.sin(t * 9); return [r, r]; }, 3, 10, rgb('#ece4cc'), { lustre: 0.1 });
      }
      // Sangle en bandoulière, ceinturon.
      tube(s, [[0.02, 1.62, -0.55], [0.55, 1.28, -0.4], [0.82, 0.85, 0.05], [0.72, 0.5, 0.45], [0.35, 0.34, 0.76]], () => [0.1, 0.03], 18, 6, rgb('#2a1a10'), { plat: [0, 1, 0.6], lustre: 0.35 });
      sangle(s, 0.34, 0.73, 0.84, 0.16, '#2a1a10', 0.35);
      boucle(s, 0.75, 0.34, 0.16);
      for (const [y, z] of [[1.2, -0.34], [0.99, -0.14], [0.78, 0.1]]) globe(s, [0.82, y, z], [0.08, 0.1, 0.1], { color: '#c89020', top: '#f8d860', lustre: 0.85, segments: 7, rangs: 4 });
      tricorne(s, 2.08, 0.66);
      // Plume au chapeau.
      feuille(s, [[-0.2, 2.34, 0.3], [-0.4, 2.72, 0.5], [-0.66, 2.86, 0.62], [-0.86, 2.74, 0.68]], 0.24, '#a81c10', '#f08030', { plat: [0, 0.4, 1], lustre: 0.3, frise: 0.3 });
    },
    offhand: (s) => {
      // La grille du boucan, tenue en bouclier : cadre de bois vert lié, barreaux croisés.
      const bois = marbre('#3a2410', '#8a5c2c', -0.6, 0.6, 0.3, 14);
      const R = 0.52;
      for (const y of [-R, R]) tige(s, [0.1, y, -R - 0.1], [0.1, y, R + 0.1], 0.055, 0.055, bois, 0.2, 6);
      for (const z of [-R, R]) tige(s, [0.14, -R - 0.12, z], [0.14, R + 0.12, z], 0.055, 0.055, bois, 0.2, 6);
      for (const u of [-0.5, 0, 0.5]) {
        tige(s, [0.12, u * R, -R], [0.12, u * R, R], 0.028, 0.028, rgb('#1c1614'), 0.6, 5);
        tige(s, [0.15, -R, u * R], [0.15, R, u * R], 0.028, 0.028, rgb('#241c18'), 0.6, 5);
      }
      for (const y of [-R, R]) for (const z of [-R, R]) miette(s, [0.14, y, z], 0.085, '#d8b878', 0.1);
      galet(s, { x: 0.16, y: 0, contour: ovale(0.14, 0.14), avant: 0.07, arriere: 0.02, seg: 12, lustre: 0.85 }, () => rgb('#c89020'));
    },
    limb: '#7a2c08', glove: '#2a1a10', shoe: '#1c120c', skin: '#a84e12', flesh: '#f0d0a0', juice: '#c87020', scale: 1.1, radius: 1.1, stain: 8, hp: 14,
  }),
};
