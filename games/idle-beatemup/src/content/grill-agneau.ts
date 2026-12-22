// Famille 6 du poste grill : « La Bergerie ». Agneau rosé à croûte dorée, gras
// blanc, os manchonnés, papillotes, romarin.

import {
  bloc, cordon, feuille, ficelle, gril, os, papillote, perles, persille, trait, viande,
  lisse, melange, rgb, bruit, fois, tube, type V3, bille, chaine,
} from './grill-forme';
import type { Shape } from '../render/lowpoly';

const V = 'viande' as const;
const SAUCE = '#7a3b1e';

/** Brin de romarin posé : tige et aiguilles en épi. */
function brin(s: Shape, a: V3, b: V3, n: number, long: number): void {
  tube(s, [a, b], () => [0.014, 0.014], 3, 4, rgb('#6a5434'), { lustre: 0.2 });
  for (let i = 0; i < n; i++) {
    const u = (i + 0.6) / n;
    const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * u) as V3;
    const c = i % 2 ? 1 : -1;
    feuille(s, p, [p[0] + 0.02, p[1] + long * 0.6, p[2] + c * long * 0.75], long * 0.16, '#345c2e', '#7ba85a', 0.4, 3);
  }
}

const GIGOT = [[0, 0.1, 0.12], [0.14, 0.34, 0.42], [0.42, 0.47, 0.6], [0.8, 0.49, 0.6], [1.1, 0.47, 0.52], [1.36, 0.34, 0.36, -0.02], [1.52, 0.16, 0.17, -0.03], [1.64, 0.1, 0.1, -0.04]];

export const AGNEAU = {
  sbire: viande({
    id: 'cotelette', name: 'Côtelette', role: 'sbire', family: 'agneau', matter: V,
    kind: 'slab', w: 0.55, h: 0.7, d: 0.22, color: '#a8503a', top: '#cc705a', acc: [['bonnet', '#e8e2d6']],
    limb: '#5a2a1e', skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 3,
  }, (s) => {
    // En goutte : la noix ronde en bas, le manche d'os par-dessus l'épaule.
    const b = bloc(s, {
      profil: [[0, 0.06, 0.14], [0.07, 0.108, 0.27], [0.24, 0.114, 0.32], [0.42, 0.112, 0.27], [0.56, 0.108, 0.2, 0, -0.02], [0.66, 0.09, 0.15, 0, -0.03], [0.71, 0.03, 0.06, 0, -0.03]],
      n: 2.6, seg: 28, rangs: 14,
      teint: { bas: '#94402c', haut: '#d07258', croute: '#6e2e16', grain: 0.12 },
    });
    barde(s, b.rz, b.y1);
    persille(s, b.surf, -0.2, 0.09, 0.02, 0.17, 0.026, 0.025);
    persille(s, b.surf, 0.08, 0.06, 0.2, 0.2, 0.022, 0.02);
    gril(s, b.surf, -0.03, 0.14, 0.4, 0.5, 0.042);
    gril(s, b.surf, 0.06, 0.62, 0.22, 0.5, 0.035);
    os(s, [[-0.09, 0.45, 0.1], [-0.11, 0.68, 0.19], [-0.11, 0.85, 0.27], [-0.11, 0.98, 0.29]], 0.042);
    papillote(s, [-0.11, 0.85, 0.27], [0, 1, 0.25], 0.055, 0.08);
    perles(s, b.surf, [[-0.21, 0.3, 0.02]], '#b0481f');
  }),
  rapide: viande({
    id: 'noisette', name: "Noisette d'agneau", role: 'rapide', family: 'agneau', matter: V,
    kind: 'drum', w: 0.5, h: 0.36, color: '#b05a44', top: '#cc705a', acc: [['casquette', '#3a5a8a']],
    face: { brow: 'sournois' },
    limb: '#5a2a1e', skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 2,
  }, (s) => {
    // Petit médaillon bardé et ficelé, saisi dessus et dessous.
    const b = bloc(s, {
      profil: [[0, 0.17, 0.17], [0.035, 0.245, 0.245], [0.18, 0.252, 0.265], [0.32, 0.245, 0.25], [0.365, 0.18, 0.18], [0.38, 0.05, 0.05]],
      n: 2, seg: 28, rangs: 12,
      teint: (p, a) => {
        const y = p[1];
        let c = melange(rgb('#8a3c24'), rgb('#c96c52'), lisse(0.04, 0.16, y) * (1 - lisse(0.24, 0.33, y)));
        c = melange(c, rgb('#f0ddb4'), lisse(0.55, -0.1, Math.cos(a)) * lisse(0.06, 0.1, y) * (1 - lisse(0.29, 0.33, y)));
        return fois(c, 1 + bruit(a * 2, y * 8) * 0.1);
      },
    });
    ficelle(s, b, 0.07, 0.011);
    gril(s, b.surf, -0.03, 0.045, 0.3, 0.1, 0.03);
    gril(s, b.surf, 0.02, 0.345, 0.26, -0.1, 0.026);
    brin(s, [-0.04, 0.37, 0.12], [-0.14, 0.52, 0.24], 5, 0.09);
  }),
  tireur: viande({
    id: 'romarin', name: 'Brin de romarin', role: 'tireur', family: 'agneau', matter: V,
    kind: 'long', w: 0.22, h: 1.3, color: '#6a543a', top: '#7a6a46',
    face: { mouth: 'moue' },
    projectile: (s) => {
      for (let i = 0; i < 3; i++) feuille(s, [-0.16, (i - 1) * 0.04, (i % 2) * 0.05], [0.16, (i - 1) * 0.07, 0], 0.022, '#3f6b36', '#8ab866', 0.5, 4);
    },
    limb: '#4a3a2a', radius: 0.28,
    skin: '#4f6b3a', flesh: '#a8c890', juice: '#8fb070', leaf: '#3f6b3a', hp: 2,
  }, (s) => {
    // Tige noueuse, écorce striée, aiguilles en bouquets hors du visage.
    bloc(s, {
      profil: [[0, 0.05, 0.05], [0.06, 0.09, 0.09], [0.3, 0.085, 0.085], [0.6, 0.09, 0.09], [0.92, 0.09, 0.09], [1.12, 0.075, 0.075], [1.3, 0.03, 0.03]],
      n: 2, seg: 16, rangs: 14, lustre: 0.2,
      bosse: (a, y) => 1 + 0.08 * Math.sin(a * 6 + y * 4) + 0.04 * Math.sin(y * 23),
      teint: (p, a) => melange(rgb('#6e5636'), rgb('#bca276'), 0.5 + 0.5 * Math.sin(a * 6 + p[1] * 4) * 0.8 + 0.3 * lisse(0.55, 0.75, p[1]) * (1 - lisse(0.9, 1.05, p[1]))),
    });
    const aiguille = (y: number, z: number, x: number, up: number) => {
      feuille(s, [0, y, z * 0.06], [x, y + up, z], 0.032, '#31592b', '#82b25e', 0.35, 4);
    };
    for (let i = 0; i < 7; i++) {
      const y = 0.08 + i * 0.075;
      aiguille(y, (i % 2 ? 1 : -1) * 0.27, (i % 3) * 0.06 - 0.08, 0.13);
      aiguille(y + 0.03, (i % 2 ? -1 : 1) * 0.2, -0.12, 0.16);
    }
    for (let i = 0; i < 7; i++) {
      const y = 0.9 + i * 0.058;
      aiguille(y, (i % 2 ? 1 : -1) * (0.28 - i * 0.022), (i % 3) * 0.05 - 0.07, 0.17);
      aiguille(y + 0.02, (i % 2 ? -1 : 1) * (0.2 - i * 0.012), -0.13, 0.2);
    }
    for (const [x, z] of [[0, 0], [-0.04, 0.07], [0.02, -0.07]]) feuille(s, [0, 1.24, 0], [x, 1.52, z], 0.032, '#3f6b36', '#9ac870', 0.4, 4);
    // Petites fleurs mauves.
    for (const [y, z] of [[1.1, 0.14], [0.3, -0.13]]) bille(s, [0.05, y, z], [0.07, 0.07, 0.07], '#a896dc', 0.3);
  }),
  costaud: viande({
    profil: GIGOT,
    id: 'gigot', name: 'Gigot', role: 'costaud', family: 'agneau', matter: V,
    kind: 'bean', w: 1.15, h: 1.6, color: '#94462e', top: '#bc684a', acc: [],
    face: { mouth: 'dents' },
    limb: '#5a2a1e', skin: '#9a4a32', flesh: '#e0a090', juice: SAUCE, stain: 6, hp: 7,
  }, (s, corps) => {
    chaine(s, corps, false);
    // Gros en bas, resserré en manche, doré et piqué d'ail.
    const b = bloc(s, {
      profil: GIGOT,
      n: 2.1, seg: 28, rangs: 14, bosse: (a, y) => 1 + 0.02 * Math.sin(a * 3 + y * 7),
      teint: { bas: '#7c3520', haut: '#c87448', croute: '#6a2c12', grain: 0.14 },
    });
    // Couche de gras doré sur l'arrière et le flanc.
    cordon(s, [b.autour(1.6, 0.25, -0.04), b.autour(1.75, 0.7, -0.01), b.autour(2.1, 1.1, -0.03), b.autour(2.8, 1.33, -0.05)], (t) => 0.09 * Math.sin(Math.PI * (t * 0.8 + 0.1)), '#eccf94', '#a85a24');
    gril(s, b.surf, 0.05, 0.28, 0.66, 0.4, 0.07);
    gril(s, b.surf, -0.02, 0.48, 0.74, 0.4, 0.07);
    gril(s, b.surf, 0.0, 1.27, 0.46, 0.4, 0.055);
    for (const [z, y] of [[-0.34, 0.28], [0.27, 0.42], [-0.4, 0.75], [0.4, 0.95], [-0.28, 1.18]]) {
      const p = b.surf(z, y, 0);
      bille(s, p, [0.05, 0.1, 0.068], '#f4e0b0');
      trait(s, b.surf, [[z - 0.07, y - 0.06], [z, y - 0.085], [z + 0.07, y - 0.055]], 0.025, '#4a1808', 0.3, 0.008);
    }
    os(s, [[-0.04, 1.45, 0], [-0.05, 1.7, 0.04], [-0.05, 1.9, 0.08], [-0.05, 2.04, 0.1]], 0.09);
    papillote(s, [-0.05, 1.72, 0.045], [0, 1, 0.2], 0.14, 0.17);
    brin(s, b.autour(-1.15, 0.9, 0.02), b.autour(-1.3, 1.3, 0.05), 4, 0.15);
    perles(s, b.surf, [[-0.42, 0.55, 0.035], [0.36, 0.72, 0.03]], '#c06a22');
  }),
  soutien: viande({
    id: 'carre-agneau', name: "Carré d'agneau", role: 'soutien', family: 'agneau', matter: V,
    kind: 'slab', w: 0.85, h: 0.8, d: 0.4, color: '#a8503a', top: '#cc705a', acc: [['beret', '#5a3a2a']],
    face: { brow: 'blase', mouth: 'moue' },
    offhand: (s) => {
      // La palissade : quatre côtes dressées, liées d'un tour de ficelle.
      for (const z of [-0.22, -0.07, 0.08, 0.23]) {
        os(s, [[0.14, -0.32, z], [0.17, 0.08, z * 1.03], [0.13, 0.44, z * 1.1]], 0.045, false);
        bille(s, [0.13, 0.45, z * 1.1], [0.1, 0.09, 0.1], '#efe2c0', 0.5, 6);
      }
      bloc(s, {
        profil: [[-0.4, 0.04, 0.24, 0.13], [-0.32, 0.08, 0.3, 0.13], [-0.2, 0.08, 0.3, 0.14], [-0.14, 0.04, 0.26, 0.15]],
        n: 3, seg: 14, rangs: 5, teint: { bas: '#7c3520', haut: '#c87448' },
      });
      for (const y of [0.12, 0.17]) tube(s, [[0.215, y, -0.28], [0.23, y + 0.015, 0], [0.215, y, 0.29]], () => [0.014, 0.014], 8, 4, rgb('#e6d3a8'), { lustre: 0.15 });
    },
    limb: '#5a2a1e', skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 4,
  }, (s) => {
    const b = bloc(s, {
      profil: [[0, 0.1, 0.26], [0.08, 0.195, 0.4], [0.3, 0.206, 0.44], [0.55, 0.206, 0.44], [0.7, 0.18, 0.39], [0.8, 0.08, 0.22]],
      n: 3, seg: 24, rangs: 11, bosse: (a, y) => 1 + 0.02 * Math.sin(a * 9) * lisse(0.4, 0.6, y),
      teint: (p, a) => {
        const gras = lisse(0.62, 0.68, p[1] + 0.02 * Math.sin(a * 7));
        const c = melange(melange(rgb('#8c3a26'), rgb('#c86a50'), p[1] / 0.62), rgb('#e8c890'), gras);
        return fois(c, 1 - 0.3 * lisse(0.7, 1, Math.abs(Math.sin(a))) * (1 - gras) + bruit(a * 3, p[1] * 7) * 0.1);
      },
    });
    for (const z of [-0.26, -0.085, 0.09, 0.265]) {
      os(s, [[-0.11, 0.55, z], [-0.13, 0.93, z * 1.09], [-0.03, 1.19, z * 1.16]], 0.038);
    }
    for (const z of [-0.14, 0.02, 0.18]) trait(s, b.surf, [[z - 0.07, 0.66], [z, 0.72], [z + 0.06, 0.765]], 0.016, '#a8702c', 0.3, 0.008);
    gril(s, b.surf, 0.0, 0.13, 0.6, 0.3, 0.05);
    gril(s, b.surf, 0.02, 0.23, 0.46, 0.3, 0.04);
    persille(s, b.surf, -0.38, 0.3, -0.27, 0.5, 0.022, 0.02);
    persille(s, b.surf, 0.28, 0.24, 0.39, 0.44, 0.022, 0.02);
    perles(s, b.surf, [[0.35, 0.55, 0.022]], '#b0481f');
  }),
  caid: viande({
    id: 'la-couronne', name: 'La Couronne', role: 'caid', family: 'agneau', matter: V, ingredient: 'Os de La Couronne',
    kind: 'ring', w: 2.4, h: 2.4, d: 0.5, color: '#8a4030', top: '#5a2a1e', acc: [['couronne', '#e2b33c']],
    face: { mouth: 'rictus', brow: 'sournois' },
    limb: '#5a2a1e', skin: '#9a4a32', flesh: '#e0a090', juice: SAUCE, scale: 1.2, hp: 14,
  }, (s) => {
    // Neuf côtes en couronne, noix dorées dehors, farce au centre.
    const R = 0.9;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + Math.PI / 9;
      const cy = 1.2 + Math.cos(a) * R;
      const cz = Math.sin(a) * R;
      const u: V3 = [0, Math.cos(a), Math.sin(a)];
      const t: V3 = [0, -Math.sin(a), Math.cos(a)];
      const at = (ru: number, rt: number, x: number): V3 => [x, cy + u[1] * ru + t[1] * rt, cz + u[2] * ru + t[2] * rt];
      // La noix de chaque côte, sa coiffe de gras sur le dehors.
      cordon(s, [at(0.14, -0.23, 0.17), at(0.31, -0.11, 0.21), at(0.35, 0, 0.22), at(0.31, 0.11, 0.21), at(0.14, 0.23, 0.17)], (k) => 0.012 + 0.04 * Math.sin(Math.PI * k), undefined, undefined, 10);
      tube(s, [at(-0.2, 0, -0.02), at(0.02, 0, 0.02), at(0.3, 0, -0.02)], (k) => {
        const r = 0.13 + 0.17 * Math.sin(Math.PI * Math.min(0.93, k * 0.85 + 0.08));
        return [r * 1.08, r * 0.95];
      }, 7, 12, (p) => {
        const d = Math.hypot(p[1] - 1.2, p[2]);
        const c = melange(rgb('#a84e34'), rgb('#6a2a14'), lisse(0.85, 1.32, d));
        return fois(c, 1 + bruit(p[1] * 2, p[2] * 2) * 0.14);
      }, { lustre: 0.45, plat: t });
      for (const q of [-0.07, 0.09]) trait(s, (z, y) => at(y, z, 0.33 - Math.abs(z) * 0.3), [[-0.13, q - 0.07], [0, q], [0.13, q + 0.07]], 0.045, '#2e1208', 0.4, 0);
      // Os manchonné, évasé vers l'arrière, avec sa papillote.
      // En bas, des moignons : les jambes restent lisibles.
      const court = u[1] < -0.55;
      const l = court ? 0.62 : u[1] > 0.3 ? 1.12 : 1;
      os(s, [at(0.15, 0, -0.1), at(0.5 * l, 0, -0.13), at(0.72 * l, 0, -0.08), at(0.86 * l, 0, 0)], 0.066);
      if (!court) papillote(s, at(0.66 * l, 0, -0.09), [0.15, u[1], u[2]], 0.1, 0.13);
    }
    // Farce centrale, bombée jusqu'à la face, et son cerclage de ficelle.
    const farce = bloc(s, {
      profil: [[0.42, 0.14, 0.2], [0.62, 0.27, 0.6], [0.95, 0.293, 0.76], [1.45, 0.293, 0.78], [1.8, 0.27, 0.62], [1.98, 0.12, 0.22]],
      n: 2.8, seg: 28, rangs: 12, bosse: (a, y) => 1 + 0.015 * Math.sin(a * 12 + y * 9), lustre: 0.3,
      teint: { bas: '#8a4a20', haut: '#cc8a44', croute: '#6a3214', grain: 0.18 },
    });
    for (const [z, y, c] of [[-0.5, 0.82, '#3f6b30'], [0.46, 0.78, '#a82c1c'], [-0.62, 1.55, '#a82c1c'], [0.6, 1.62, '#3f6b30'], [0.1, 0.68, '#e8c070'], [-0.2, 1.86, '#e8c070']] as const) {
      bille(s, farce.surf(z, y, 0), [0.06, 0.1, 0.1], c);
    }
    brin(s, [0.28, 0.66, -0.3], [0.26, 0.9, -0.74], 5, 0.17);
    brin(s, [0.28, 0.66, 0.3], [0.26, 0.9, 0.74], 5, 0.17);
  }),
};

/** Liseré de gras sur le dos arrondi d'une côtelette. */
function barde(s: Shape, rz: (y: number) => number, y1: number): void {
  const pts: V3[] = [[-0.01, 0.07, -rz(0.07) + 0.01]];
  for (const y of [0.2, 0.34, 0.48, 0.6]) pts.push([-0.01, y, -rz(y) - 0.005 - (y > 0.45 ? 0.01 : 0)]);
  pts.push([-0.01, y1 - 0.02, -0.06]);
  cordon(s, pts, (t) => 0.028 + 0.024 * Math.sin(Math.PI * t));
}
