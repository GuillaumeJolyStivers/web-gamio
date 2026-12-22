// Famille 5 du poste grill : « Le Syndicat du Bœuf ». Viandes saisies : croûte
// brune, gras ivoire, persillé, quadrillage.

import {
  bloc, cordon, fut, gril, os, perles, persille, trait, viande,
  lisse, melange, rgb, bruit, fois, tube, nappe, type Bloc, type V3, bille, chaine,
} from './grill-forme';
import type { Shape } from '../render/lowpoly';
import { seg as fin } from '../render/matiere';

const V = 'viande' as const;
const SAUCE = '#7a3b1e';

/** Cordon de gras qui suit le flanc `cote` d'un morceau, de ya à yb, et peut coiffer le haut. */
function barde(s: Shape, b: Bloc, cote: 1 | -1, ya: number, yb: number, r: number, coiffe = false, x = -0.01): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 5; i++) {
    const y = ya + ((yb - ya) * i) / 5;
    pts.push([x, y, cote * (b.rz(y) - r * 0.35)]);
  }
  if (coiffe) {
    const yt = b.y1 - r * 0.45;
    pts.push([x, yt, cote * b.rz(yt) * 0.55], [x, b.y1 - r * 0.2, 0], [x, yt, -cote * b.rz(yt) * 0.5]);
  }
  cordon(s, pts, (t) => r * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(0.92, t * 0.85 + 0.08))) * (1 + 0.14 * Math.sin(t * 19)), undefined, undefined, coiffe ? 24 : 16);
}

/** Cube de viande (ou de légume) aux arêtes adoucies, marqué au gril. */
function cube(s: Shape, y: number, c: number, color: string, top: string, rot: number, marque: boolean, x = 0): void {
  const a = rgb(color);
  const b = rgb(top);
  const d = c / 2;
  const p = bloc(s, {
    profil: [[y - d, d * 0.62, d * 0.62, x], [y - d * 0.72, d, d, x], [y, d * 1.04, d * 1.04, x], [y + d * 0.72, d, d, x], [y + d, d * 0.62, d * 0.62, x]],
    n: 5, seg: 14, rangs: 6, lustre: 0.45,
    bosse: (ang) => 1 + 0.035 * Math.sin(ang * 3 + rot * 9 + y * 7),
    teint: (q, ang) => fois(melange(a, b, lisse(y - d, y + d, q[1])), 1 + bruit(ang * 2, q[1] * 9) * 0.12 - 0.22 * lisse(0.7, 1, Math.abs(Math.sin(ang * 2)))),
  });
  if (marque) {
    gril(s, p.surf, rot * 0.1, y - d * 0.3, d * 1.7, 0.55, 0.035);
    gril(s, p.surf, -rot * 0.1, y + d * 0.42, d * 1.5, 0.55, 0.03);
  }
}

export const BOEUF = {
  sbire: viande({
    id: 'bavette', name: 'Bavette', role: 'sbire', family: 'boeuf', matter: V,
    kind: 'slab', w: 0.55, h: 0.95, d: 0.22, color: '#963526', top: '#bd5140', acc: [['casquette', '#2b2b2b']],
    limb: '#4a1e16', skin: '#6a2418', flesh: '#c87868', juice: SAUCE, hp: 3,
  }, (s) => {
    // Plate et souple : contour ondulé, fibres en long, un liseré de gras.
    const b = bloc(s, {
      profil: [[0, 0.06, 0.13], [0.08, 0.112, 0.25], [0.28, 0.111, 0.23, 0, 0.02], [0.55, 0.112, 0.29], [0.76, 0.11, 0.3, 0, -0.025], [0.9, 0.09, 0.22], [0.96, 0.04, 0.09]],
      n: 3.2, seg: 26, rangs: 14,
      teint: { bas: '#8e2f22', haut: '#c25442', croute: '#5a2014', grain: 0.12 },
    });
    for (const [z, y, dz] of [[-0.18, 0.1, 0.06], [-0.02, 0.06, 0.09], [0.12, 0.12, 0.07], [-0.2, 0.68, 0.07], [-0.04, 0.74, 0.09], [0.13, 0.7, 0.08]]) {
      trait(s, b.surf, [[z, y], [z + dz * 0.6, y + 0.1], [z + dz, y + 0.2]], 0.016, '#d97a62', 0.35, 0.004);
    }
    gril(s, b.surf, 0.0, 0.17, 0.4, 0.42, 0.045);
    gril(s, b.surf, 0.02, 0.31, 0.34, 0.42, 0.04);
    gril(s, b.surf, -0.01, 0.82, 0.38, 0.42, 0.04);
    barde(s, b, 1, 0.1, 0.86, 0.04);
    perles(s, b.surf, [[-0.19, 0.3, 0.022], [0.2, 0.6, 0.018]], '#a9461f');
  }),
  rapide: viande({
    id: 'onglet', name: 'Onglet', role: 'rapide', family: 'boeuf', matter: V,
    kind: 'slab', w: 0.42, h: 0.62, d: 0.2, color: '#a23a2a', top: '#c65844', acc: [['bandeau', '#ffd34d']],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#4a1e16',
    skin: '#7a2a1e', flesh: '#d08070', juice: SAUCE, hp: 2,
  }, (s) => {
    // Court et nerveux : fibres en épi autour de la nervure centrale.
    const b = bloc(s, {
      profil: [[0, 0.04, 0.07, -0.01], [0.07, 0.095, 0.16], [0.22, 0.102, 0.2], [0.44, 0.102, 0.23], [0.56, 0.09, 0.2], [0.63, 0.04, 0.09]],
      n: 2.7, seg: 24, rangs: 12, bosse: (a, y) => 1 + 0.045 * Math.sin(a * 5 + y * 17),
      teint: { bas: '#932f22', haut: '#cb5c46', croute: '#5c1f12', grain: 0.12 },
    });
    trait(s, b.surf, [[0, 0.02], [0.012, 0.11], [0, 0.19]], 0.026, '#f0d0b0', 0.4, 0.008);
    for (const k of [-1, 1]) {
      for (const y of [0.04, 0.1]) trait(s, b.surf, [[0.02 * k, y + 0.03], [0.08 * k, y + 0.045], [0.15 * k, y + 0.085]], 0.018, '#5e1c10', 0.35);
      gril(s, b.surf, 0.1 * k, 0.53, 0.14, 0.6 * k, 0.028);
    }
    perles(s, b.surf, [[0.16, 0.24, 0.018]], '#b0481f');
  }),
  tireur: viande({
    id: 'brochette', girth: 0.17, name: 'Brochette', role: 'tireur', family: 'boeuf', matter: V,
    kind: 'stick', w: 0.04, h: 1.25, d: 0.04, color: '#c9a878', top: '#e6d2a8',
    face: { x: 0.2, mouth: 'moue', toothpick: true },
    projectile: (s) => cube(s, 0, 0.17, '#7a3420', '#b85a34', 0.4, true),
    limb: '#4a2a1a', radius: 0.3, skin: '#7a3a24', flesh: '#c87868', juice: SAUCE, hp: 2,
  }, (s) => {
    // Pique en bois : poignée en anneau, pointe effilée.
    fut(s, [[-0.02, 0.028, 0.028], [1.15, 0.028, 0.028], [1.27, 0.022, 0.022], [1.42, 0.001, 0.001]], '#b08c58', '#ead6aa', 0.35, 8);
    cube(s, 0.2, 0.25, '#76301f', '#a84a30', -0.8, true);
    fut(s, [[0.33, 0.1, 0.1], [0.36, 0.19, 0.19], [0.4, 0.19, 0.19], [0.43, 0.1, 0.1]], '#d7c2d8', '#f3ead8', 0.5, 14);
    cube(s, 0.53, 0.22, '#b81c10', '#e8442c', 0.5, false);
    cube(s, 0.77, 0.34, '#82351f', '#bc5c38', 0.3, false, 0.012);
    cube(s, 1.04, 0.19, '#2f7a24', '#6ab53c', -0.4, false);
    cube(s, 1.2, 0.15, '#76301f', '#b8583a', 0.6, true);
  }),
  costaud: viande({
    id: 'cote-de-boeuf', name: 'Côte de bœuf', role: 'costaud', family: 'boeuf', matter: V,
    kind: 'slab', w: 1.15, h: 1.5, d: 0.45, color: '#8a2e20', top: '#b54634', acc: [],
    face: { mouth: 'dents' },
    limb: '#4a1e16', skin: '#6a2418', flesh: '#c87868', juice: SAUCE, stain: 6, hp: 7,
  }, (s, corps) => {
    chaine(s, corps, true);
    const b = bloc(s, {
      profil: [[0, 0.12, 0.22], [0.1, 0.215, 0.43, 0, 0.02], [0.4, 0.22, 0.55, 0, 0.03], [0.85, 0.221, 0.6], [1.2, 0.222, 0.55, 0, -0.05], [1.4, 0.18, 0.4, 0, -0.08], [1.5, 0.07, 0.18, 0, -0.08]],
      n: 3, seg: 30, rangs: 15, bosse: (a, y) => 1 + 0.022 * Math.sin(a * 4 + y * 8),
      teint: { bas: '#832a1c', haut: '#bd4c36', croute: '#4e190e', grain: 0.14 },
    });
    persille(s, b.surf, -0.42, 0.22, -0.12, 0.4, 0.035);
    persille(s, b.surf, 0.1, 0.1, 0.45, 0.42, 0.04);
    persille(s, b.surf, -0.45, 1.1, -0.15, 1.3, 0.035);
    persille(s, b.surf, 0.12, 1.3, 0.4, 1.12, 0.03);
    for (const [y, z] of [[0.24, -0.05], [0.42, 0.08]]) gril(s, b.surf, z, y, 0.8, 0.3, 0.075);
    gril(s, b.surf, 0, 1.24, 0.74, 0.3, 0.07);
    gril(s, b.surf, -0.34, 0.33, 0.42, -1.0, 0.06);
    gril(s, b.surf, 0.3, 0.28, 0.42, -1.0, 0.06);
    barde(s, b, 1, 0.14, 1.36, 0.11, true, -0.03);
    // L'os, massue qui dépasse par-dessus l'épaule.
    os(s, [[-0.2, 0.5, -0.42], [-0.27, 1.0, -0.5], [-0.3, 1.45, -0.42], [-0.3, 1.86, -0.52]], 0.085);
    perles(s, b.surf, [[-0.46, 0.66, 0.04], [0.44, 0.6, 0.03], [0.34, 1.18, 0.028]], '#a9461f');
  }),
  soutien: viande({
    id: 'beurre', name: 'Beurre maître d’hôtel', role: 'soutien', family: 'boeuf', matter: V,
    kind: 'drum', w: 0.75, h: 0.48, color: '#e8c04a', top: '#fbe88a', acc: [['beret', '#3f7a2b']],
    face: { brow: 'blase', mouth: 'moue' },
    limb: '#8a7a3a', skin: '#f2d675', flesh: '#fff0a8', juice: '#fff0a8', hp: 4,
  }, (s) => {
    // Médaillon cannelé qui fond : godrons, coulures et persil haché.
    const cannele = (a: number, y: number) => 1 + 0.035 * Math.sin(a * 14 + y * 6) * lisse(0.6, 1.4, Math.abs(a - Math.round(a / (Math.PI * 2)) * Math.PI * 2));
    const b = bloc(s, {
      profil: [[0, 0.3, 0.3], [0.04, 0.385, 0.385], [0.16, 0.376, 0.376], [0.38, 0.375, 0.375], [0.45, 0.35, 0.35], [0.485, 0.24, 0.24], [0.5, 0.06, 0.06]],
      n: 2, seg: 36, rangs: 10, bosse: cannele, lustre: 0.62,
      teint: { bas: '#dca838', haut: '#fbe27c', grain: 0.03 },
    });
    const jaune = rgb('#f6d662');
    for (const [a, l, r] of [[0.95, 0.3, 0.05], [-1.15, 0.22, 0.044], [2.3, 0.34, 0.055], [-2.5, 0.2, 0.045]]) {
      tube(s, [b.autour(a, 0.45, -0.02), b.autour(a, 0.4, 0.035), b.autour(a, 0.45 - l * 0.6, 0.03), b.autour(a, 0.45 - l, 0.028)], (t) => {
        const k = r * (0.6 + 0.55 * lisse(0.6, 0.85, t) - 0.4 * lisse(0.85, 1, t));
        return [k, k * 0.7];
      }, 8, 7, jaune, { lustre: 0.75 });
    }
    // Flaque de beurre fondu aux pieds.
    fut(s, [[-0.02, 0.33, 0.36], [0.012, 0.44, 0.46], [0.04, 0.34, 0.36]], '#e6b83c', '#ffe680', 0.8, 12);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.06 + (i % 5) * 0.052;
      if (Math.cos(a) * r > 0.2) continue;
      bille(s, [Math.cos(a) * r, 0.49, Math.sin(a) * r], [0.06, 0.02, 0.04], i % 2 ? '#4f8c30' : '#7ab844', 0.2, 5);
    }
  }),
  caid: viande({
    id: 'baron-entrecote', name: 'Le Baron Entrecôte', role: 'caid', family: 'boeuf', matter: V, ingredient: 'Persillé du Baron',
    kind: 'slab', w: 2.2, h: 2.4, d: 0.85, color: '#7e2a1c', top: '#ac4230', acc: [['chapeau', '#1d1d1f']],
    face: { mouth: 'dents', toothpick: true },
    limb: '#4a1e16', skin: '#6a2418', flesh: '#c87868', juice: SAUCE, stain: 8, scale: 1.2, hp: 14,
  }, (s, corps) => {
    chaine(s, corps, true);
    const b = bloc(s, {
      profil: [[0, 0.25, 0.5], [0.14, 0.4, 0.86], [0.55, 0.415, 1.04, 0, 0.04], [1.3, 0.418, 1.15], [1.9, 0.415, 1.08, 0, -0.05], [2.22, 0.34, 0.8, 0, -0.08], [2.4, 0.13, 0.34, 0, -0.08]],
      n: 3.2, seg: 44, rangs: 24, bosse: (a, y) => 1 + 0.018 * Math.sin(a * 5 + y * 5),
      teint: { bas: '#7a2619', haut: '#b24530', croute: '#47160c', grain: 0.15 },
    });
    // Persillé généreux, sur les côtés du visage, et la noix de gras de l'entrecôte.
    persille(s, b.surf, -0.95, 0.9, -0.62, 1.4, 0.075, 0.08);
    persille(s, b.surf, 0.62, 1.15, 0.98, 1.7, 0.075, 0.08);
    persille(s, b.surf, -0.9, 1.75, -0.5, 2.05, 0.06, 0.06);
    persille(s, b.surf, 0.4, 2.02, 0.86, 1.86, 0.06, 0.05);
    persille(s, b.surf, 0.7, 0.45, 0.95, 0.95, 0.06);
    persille(s, b.surf, -0.98, 0.35, -0.68, 0.62, 0.06);
    persille(s, b.surf, -0.8, 1.45, -0.58, 1.68, 0.035);
    persille(s, b.surf, 0.55, 0.8, 0.72, 1.0, 0.035);
    gril(s, b.surf, -0.2, 2.1, 1.2, 0.3, 0.12);
    gril(s, b.surf, -0.82, 1.15, 0.5, 0.6, 0.1);
    gril(s, b.surf, 0.84, 0.78, 0.45, 0.6, 0.1);
    gril(s, b.surf, 0.82, 1.45, 0.5, 0.6, 0.1);
    // Débardeur blanc côtelé, ajusté : encolure dégagée et deux bretelles plates.
    const blanc = rgb('#ddd8ca');
    const pli = rgb('#a49d8d');
    nappe(s, fin(40, 20), 6, (i, j) => {
      const a = (i / fin(40, 20)) * Math.PI * 2;
      // Le haut plonge devant (sous la chaîne) et remonte vers les flancs.
      const haut = 0.74 + 0.24 * Math.abs(Math.sin(a)) ** 3;
      const y = 0.16 + (haut - 0.16) * (j / 5);
      return b.autour(a, y, 0.012);
    }, (_p, i, j) => fois(melange(pli, blanc, (j / 5) * 0.6 + 0.4), i % 2 ? 0.9 : 1), { boucle: true, lustre: 0.06, dedans: (p) => [0, p[1], p[2] * 0.3] });
    for (const k of [-1, 1]) {
      trait(s, b.surf, [[k * 0.72, 0.76], [k * 0.86, 1.25], [k * 0.9, 1.8]], 0.17, '#ddd8ca', 0.08, 0.02);
    }
    // Liseré rouge de l'encolure.
    tube(s, [-1.35, -0.8, -0.35, 0, 0.35, 0.8, 1.35].map((a) => b.autour(a, 0.74 + 0.24 * Math.abs(Math.sin(a)) ** 3, 0.022)), () => [0.03, 0.03], 24, 5, rgb('#b8302a'), { lustre: 0.2 });
    barde(s, b, 1, 0.2, 2.18, 0.17, true, -0.08);
    barde(s, b, -1, 0.3, 1.5, 0.11, false, -0.08);
    os(s, [[-0.45, 0.8, 0.6], [-0.55, 1.6, 0.95], [-0.55, 2.3, 1.02], [-0.55, 2.75, 1.3]], 0.13);
    perles(s, b.surf, [[-0.6, 1.2, 0.07], [0.95, 1.1, 0.055], [-0.35, 2.0, 0.045]], '#a9461f');
  }),
};
