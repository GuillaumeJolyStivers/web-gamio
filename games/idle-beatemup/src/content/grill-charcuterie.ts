// Famille 8 du poste grill : « Les Boyaux ». Boyaux tendus et luisants, marbrures
// de gras, ficelle, fleur farinée du saucisson.

import { rim } from './kit';
import {
  bloc, cordon, ficelle, fut, gril, perles, trait, viande, pastille,
  lisse, melange, rgb, bruit, fois, tube, type Bloc, type RGB, type V3, bille, chaine,
} from './grill-forme';
import type { Shape } from '../render/lowpoly';

const V = 'viande' as const;
const SAUCE = '#7a3b1e';

/** Boyau saisi : dégradé, plages rôties, dos plus sombre. */
function boyau(bas: string, haut: string, roti: string, grain = 0.1) {
  const a = rgb(bas);
  const b = rgb(haut);
  const c = rgb(roti);
  return (p: V3, ang: number, v: number): RGB => {
    const n = bruit(ang * 1.7, p[1] * 5, p[2] * 2);
    let k = melange(a, b, lisse(0.1, 0.9, v) + n * 0.15);
    k = melange(k, c, lisse(0.3, 0.75, n) * 0.7 + lisse(0.2, -0.7, Math.cos(ang)) * 0.5);
    return fois(k, 1 + n * grain);
  };
}

/** Bout noué : le boyau tordu puis une petite houppe. */
function noeud(s: Shape, y: number, sens: 1 | -1, r: number, color: string, haut: string, z = 0): void {
  fut(s, [[0, r * 0.75, r * 0.75], [r * 0.5, r * 0.28, r * 0.28], [r, r * 0.55, r * 0.55], [r * 1.35, r * 0.05, r * 0.05]].map(([h, x, w]) => [y + sens * h, x, w, 0, z]).sort((p, q) => p[0] - q[0]), color, haut, 0.5, 10);
  fut(s, [[y + sens * r * 0.55 - r * 0.14, r * 0.36, r * 0.36, 0, z], [y + sens * r * 0.55 + r * 0.14, r * 0.36, r * 0.36, 0, z]], '#e0cc9c', '#f4e6c0', 0.15, 10);
}

/** Lardons et grains de gras qui affleurent sous le boyau. */
function lardons(s: Shape, b: Bloc, pts: [number, number, number][], color: string, lustre = 0.6): void {
  const c = rgb(color);
  pts.forEach(([z, y, r], i) => pastille(s, b.surf, z, y, r, r * (0.6 + (i % 3) * 0.2), 0.001, c, { bombe: r * 0.25, angle: i * 1.7, lustre, seg: 6 }));
}

/** Rondelle de boudin : tranche noire à dés de gras. */
function rondelle(s: Shape): void {
  s.cyl(0.07, 0.23, 0.23, 14, { color: '#1c0b0e', top: '#3a161a', rot: [0, 0, Math.PI / 2] });
  s.cyl(0.076, 0.19, 0.19, 14, { color: '#4a1c22', rot: [0, 0, Math.PI / 2], shade: 0 });
  for (const [y, z] of [[0.04, 0.02], [-0.035, -0.045], [-0.04, 0.045], [0.025, -0.05]]) s.box(0.082, 0.03, 0.032, { color: '#efe2cc', pos: [0, y, z], rot: [y * 9, 0, 0], shade: 0 });
}

/** Spirale de saucisse dans le plan vu de face, centrée en (x, cy). */
function spirale(s: Shape, x: number, cy: number, R: number, r: number, bombe: number, tours: number, seg: number): void {
  const pts: V3[] = [];
  const n = Math.round(tours * 10);
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = u * tours * Math.PI * 2 + Math.PI * 0.9;
    const d = R * (0.06 + 0.94 * u);
    pts.push([x + bombe * (1 - u), cy + Math.cos(a) * d, Math.sin(a) * d]);
  }
  const a = rgb('#9c3a26');
  const b = rgb('#d8765a');
  const c = rgb('#5e1c0c');
  tube(s, pts, (t) => {
    const k = r * (1 - 0.3 * lisse(0.93, 1, t)) * (0.75 + 0.25 * lisse(0, 0.06, t));
    return [k, k];
  }, seg, 10, (p, _i, j) => {
    const g = bruit(p[1] * 4, p[2] * 4);
    // Marques de gril en biais.
    const g2 = lisse(0.82, 0.95, Math.sin((p[1] * 1.0 + p[2] * 0.7) * 30));
    return melange(melange(melange(a, b, 0.5 + g * 0.8), c, lisse(0.35, 0.9, Math.sin(j * 1.7)) * 0.35), rgb('#33100a'), g2 * 0.85);
  }, { lustre: 0.65, plat: [1, 0, 0] });
}

const CHIPO = [[0.0, 0.03, 0.03, -0.03, 0.03], [0.05, 0.1, 0.1, -0.02, 0.025], [0.16, 0.13, 0.135, 0, 0.012], [0.45, 0.129, 0.14], [0.72, 0.129, 0.14], [0.86, 0.11, 0.115, -0.015, -0.012], [0.93, 0.03, 0.03, -0.035, -0.02]];

// En croissant : le ventre porte le visage, les deux bouts filent sur le côté.
const MERGUEZ = [[0.0, 0.02, 0.02, -0.02, 0.21], [0.05, 0.075, 0.078, -0.01, 0.16], [0.16, 0.095, 0.096, 0, 0.078], [0.3, 0.1, 0.102, 0, 0.016], [0.45, 0.101, 0.104], [0.6, 0.098, 0.1, 0, 0.034], [0.69, 0.08, 0.082, -0.01, 0.085], [0.77, 0.02, 0.02, -0.02, 0.14]];

const BOUDIN = [[0.0, 0.04, 0.04], [0.05, 0.13, 0.13], [0.17, 0.168, 0.175], [0.48, 0.165, 0.182], [0.75, 0.166, 0.178], [0.89, 0.13, 0.135], [0.96, 0.03, 0.03]];

const ANDOUILLE = [[0.0, 0.12, 0.12], [0.1, 0.31, 0.32], [0.18, 0.28, 0.29], [0.34, 0.385, 0.42], [0.7, 0.39, 0.43], [1.15, 0.39, 0.425], [1.34, 0.36, 0.39], [1.45, 0.27, 0.28], [1.54, 0.31, 0.31], [1.6, 0.1, 0.1]];

const SEC = [[0.0, 0.16, 0.18], [0.12, 0.43, 0.46], [0.36, 0.53, 0.57], [1.0, 0.525, 0.585], [1.7, 0.528, 0.56], [2.25, 0.52, 0.575], [2.48, 0.42, 0.45], [2.62, 0.13, 0.14]];

export const CHARCUTERIE = {
  sbire: viande({
    profil: CHIPO,
    id: 'chipolata', name: 'Chipolata', role: 'sbire', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.28, h: 0.92, color: '#f0b0a6', top: '#fbd6c8', acc: [['bandeau', '#1d1d1d']],
    limb: '#5a2a1e', skin: '#eaa49a', flesh: '#eeb0a0', juice: '#d8947c', hp: 3,
  }, (s) => {
    const b = bloc(s, {
      profil: CHIPO,
      n: 2, seg: 24, rangs: 16, teint: boyau('#e8928c', '#ffd8ca', '#dc8c66', 0.05), lustre: 0.65,
    });
    noeud(s, -0.005, -1, 0.055, '#e89890', '#f8c0b4', 0.03);
    noeud(s, 0.925, 1, 0.055, '#f0ac9e', '#ffd0c0', -0.02);
    for (const y of [0.16, 0.82]) gril(s, b.surf, 0, y, 0.19, 0.55, 0.022);
    // Fines herbes sous le boyau.
    lardons(s, b, [[-0.07, 0.09, 0.022], [0.05, 0.23, 0.026], [-0.05, 0.3, 0.018], [0.09, 0.36, 0.02], [-0.09, 0.4, 0.016], [0.02, 0.09, 0.015], [-0.08, 0.2, 0.014], [0.06, 0.74, 0.022], [-0.05, 0.77, 0.018], [0.1, 0.55, 0.015], [-0.1, 0.62, 0.02]], '#3f7a28', 0.3);
    perles(s, b.surf, [[0.08, 0.2, 0.014]], '#d87838');
  }),
  rapide: viande({
    profil: MERGUEZ,
    id: 'merguez', name: 'Merguez', role: 'rapide', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.22, h: 0.72, color: '#ee6814', top: '#ff9a2c', acc: [['casquette', '#e8c547']],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#5a2a1e',
    skin: '#e8640f', flesh: '#c8442c', juice: '#e06a1c', hp: 2,
  }, (s) => {
    const b = bloc(s, {
      profil: MERGUEZ,
      n: 2, seg: 22, rangs: 18, bosse: (a, y) => 1 + 0.05 * Math.sin(y * 46 + a) * (1 - lisse(0.24, 0.3, y) * (1 - lisse(0.55, 0.62, y))),
      teint: boyau('#dc4a08', '#ffa02c', '#b43004', 0.1), lustre: 0.75,
    });
    noeud(s, -0.005, -1, 0.042, '#d04a0c', '#f07018', 0.21);
    noeud(s, 0.765, 1, 0.042, '#f07820', '#ffac44', 0.14);
    for (const [z, y] of [[0.11, 0.1], [0.05, 0.2], [0.05, 0.64]]) gril(s, b.surf, z, y, 0.14, 0.55, 0.02);
    lardons(s, b, [[0.02, 0.15, 0.012], [0.14, 0.08, 0.01], [0.07, 0.24, 0.011], [-0.06, 0.3, 0.009], [0.08, 0.55, 0.009], [-0.04, 0.62, 0.01]], '#a81804');
    lardons(s, b, [[0.09, 0.14, 0.009], [-0.03, 0.22, 0.008], [0.05, 0.6, 0.008]], '#ffe0a0');
    perles(s, b.surf, [[0.13, 0.14, 0.012]], '#ffc040');
  }),
  tireur: viande({
    profil: BOUDIN,
    id: 'boudin', name: 'Boudin noir', role: 'tireur', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.36, h: 0.95, color: '#2c1216', top: '#4a2026', acc: [['beret', '#6a2a2a']],
    face: { mouth: 'moue', skinDark: '#0a0404' },
    projectile: rondelle, limb: '#3a1a1a', skin: '#2a1414', flesh: '#4a2424', juice: '#3a1c1c', hp: 2,
  }, (s) => {
    const b = bloc(s, {
      profil: BOUDIN,
      n: 2, seg: 26, rangs: 16, teint: boyau('#3a0f18', '#8a3442', '#22060c', 0.14), lustre: 0.86,
    });
    noeud(s, -0.005, -1, 0.068, '#2a0e12', '#4a1c22');
    noeud(s, 0.955, 1, 0.068, '#3a161c', '#6a2a32');
    for (const y of [0.09, 0.86]) ficelle(s, b, y, 0.011, 0, 16);
    lardons(s, b, [[-0.1, 0.2, 0.024], [0.06, 0.15, 0.018], [0.11, 0.3, 0.022], [-0.03, 0.27, 0.014], [-0.12, 0.74, 0.016], [0.1, 0.8, 0.018]], '#c8a0a0', 0.85);
    for (const y of [0.22, 0.78]) trait(s, b.surf, [[-0.12, y - 0.03], [0, y], [0.12, y + 0.06]], 0.022, '#0e0204', 0.9);
  }),
  costaud: viande({
    profil: ANDOUILLE,
    id: 'andouillette', name: 'Andouillette', role: 'costaud', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.85, h: 1.55, color: '#c09468', top: '#e8c498', acc: [],
    face: { mouth: 'dents' },
    limb: '#6a4a2a', skin: '#c9a07a', flesh: '#e8d0b0', juice: '#c9a07a', stain: 6, hp: 7,
  }, (s, corps) => {
    chaine(s, corps, false);
    // Boyau fripé et bosselé, doré au gril, ficelé serré aux deux bouts.
    const plis = (a: number, y: number) =>
      1 + (0.035 * Math.sin(y * 17 + Math.sin(a * 2) * 2) + 0.022 * Math.sin(a * 7 + y * 9)) * (1 - 0.8 * lisse(0.5, 0.62, y) * (1 - lisse(1.15, 1.3, y)) * lisse(0.6, 0.9, Math.cos(a)));
    const b = bloc(s, {
      profil: ANDOUILLE,
      n: 2, seg: 28, rangs: 18, bosse: plis, teint: boyau('#a8743e', '#f0cc96', '#a05a20', 0.12), lustre: 0.6,
    });
    for (const y of [0.165, 1.455]) {
      ficelle(s, b, y, 0.022, 0.012, 24);
    }
    noeud(s, 1.59, 1, 0.11, '#c89058', '#ecc890');
    for (const y of [0.3, 0.45, 1.27]) gril(s, b.surf, 0.02, y, 0.55, 0.45, 0.055);
    trait(s, b.surf, [[-0.3, 0.6], [-0.33, 0.85], [-0.29, 1.08]], 0.035, '#8a4c1c', 0.45);
    trait(s, b.surf, [[0.32, 0.55], [0.29, 0.75], [0.34, 0.95]], 0.035, '#8a4c1c', 0.45);
    lardons(s, b, [[-0.26, 0.2, 0.03], [0.24, 0.6, 0.026], [-0.34, 0.45, 0.028], [0.3, 1.14, 0.03]], '#f4dcc0');
    perles(s, b.surf, [[-0.3, 1.18, 0.035], [0.25, 0.22, 0.03]], '#e0a040');
  }),
  soutien: viande({
    id: 'saucisse-spirale', name: 'Saucisse en spirale', role: 'soutien', family: 'charcuterie', matter: V,
    kind: 'disc', w: 0.95, h: 0.95, d: 0.25, color: '#a84434', top: '#8a3020', acc: [['beret', '#2b2b2b']],
    face: { x: 0.25, brow: 'blase', mouth: 'moue' },
    offhand: (s) => {
      spirale(s, 0.13, 0.05, 0.29, 0.07, 0.03, 2.2, 28);
      tube(s, [[0.14, -0.3, -0.24], [0.16, 0.4, 0.26]], () => [0.016, 0.016], 4, 5, rgb('#d8b884'), { lustre: 0.3 });
    },
    limb: '#5a2a1e', skin: '#c46a5a', flesh: '#e09884', juice: SAUCE, hp: 4,
  }, (s) => {
    spirale(s, 0.0, 0.475, 0.405, 0.088, 0.05, 2.45, 58);
    // Cœur de la spirale : un bout rond qui porte la frimousse.
    bloc(s, {
      profil: [[0.33, 0.04, 0.05, 0.1], [0.4, 0.13, 0.17, 0.1], [0.55, 0.14, 0.2, 0.1], [0.68, 0.125, 0.16, 0.1], [0.74, 0.04, 0.05, 0.1]],
      n: 2.6, seg: 22, rangs: 10, teint: boyau('#a84430', '#d8765a', '#8a2c14'), lustre: 0.6,
    });
    // Deux piques en bois croisées, aux bouts visibles.
    for (const k of [-1, 1]) {
      tube(s, [[-0.02, 0.0, -k * 0.34], [-0.02, 0.95, k * 0.34]], () => [0.018, 0.018], 4, 5, rgb('#d8b884'), { lustre: 0.3 });
      bille(s, [-0.02, 0.96, k * 0.347], [0.06, 0.06, 0.06], '#c89858', 0.3);
    }
  }),
  caid: viande({
    profil: SEC,
    id: 'vieux-sec', name: 'Le Vieux Sec', role: 'caid', family: 'charcuterie', matter: V, ingredient: 'Ficelle du Vieux Sec',
    kind: 'long', w: 1.15, h: 2.6, color: '#6a2a24', top: '#9a4434', acc: [['chapeau', '#2b2b2b']],
    face: { brow: 'sournois', mouth: 'moue' },
    limb: '#3a1a16', skin: '#6a2a22', flesh: '#a83038', juice: SAUCE, scale: 1.2, hp: 14,
  }, (s) => {
    // Saucisson sec : peau ridée couverte de fleur blanche, filet de ficelle.
    const chair = rgb('#7c2a22');
    const sombre = rgb('#4e1812');
    const fleur = rgb('#d8cdbc');
    const b = bloc(s, {
      profil: SEC,
      n: 2, seg: 44, rangs: 34, lustre: 0.18,
      bosse: (a, y) => 1 + 0.014 * Math.sin(y * 29 + a * 3) + 0.012 * Math.sin(a * 11 - y * 7) - 0.03 * Math.exp(-((Math.sin(y * Math.PI / 0.42) * 4) ** 2)),
      teint: (p, a, v) => {
        const n = bruit(Math.sin(a * 2) * 1.6 + p[2] * 3, p[1] * 4.3 + Math.sin(a * 5) * 0.8, p[0] * 4);
        const c = melange(sombre, chair, 0.5 + bruit(a, p[1] * 2) * 0.8 + v * 0.3);
        // La fleur, plus dense aux bouts et dans le dos, épargne le visage.
        const visage = lisse(0.55, 0.85, Math.cos(a)) * lisse(1.1, 1.3, p[1]) * (1 - lisse(1.8, 1.95, p[1]));
        const f = lisse(0.0, 0.55, n * 0.6 + Math.abs(v - 0.5) * 0.9 - 0.2) * (1 - visage * 0.85);
        return melange(c, fleur, f * 0.85);
      },
    });
    for (const y of [0.21, 0.63, 1.05, 2.31]) ficelle(s, b, y, 0.022, 0.015, 30);
    for (const a of [-2.3, -1.15, 1.15, 2.3]) {
      tube(s, [0.14, 0.5, 1.0, 1.5, 2.0, 2.44].map((y) => b.autour(a, y, 0.012)), () => [0.02, 0.02], 16, 4, rgb('#dcc898'), { lustre: 0.15 });
    }
    // Tête nouée avec sa boucle de pendaison (visible autour du chapeau).
    cordon(s, [[-0.1, 2.55, 0.3], [-0.14, 2.88, 0.62], [-0.14, 3.08, 0.82], [-0.14, 2.86, 0.92], [-0.1, 2.5, 0.42]], () => 0.028, '#dcc898', '#c4a870', 24);
    noeud(s, -0.01, -1, 0.17, '#5a1e18', '#8a3a2c');
    // Monocle d'or et son cordon, grosse moustache de fleur.
    const x = b.surf(0.11, 1.56, 0)[0];
    rim(s, x + 0.07, 1.57, 0.115, 0.25, '#e2b33c');
    tube(s, [[x + 0.07, 1.45, 0.24], [x + 0.08, 1.15, 0.38], [...b.surf(0.44, 0.92, 0.04)]], () => [0.01, 0.01], 12, 4, rgb('#e2b33c'), { lustre: 0.8 });
    for (const k of [-1, 1]) {
      cordon(s, [b.surf(k * 0.02, 1.25, 0.04), b.surf(k * 0.17, 1.2, 0.05), b.surf(k * 0.31, 1.14, 0.04), b.surf(k * 0.4, 1.22, 0.03)], (t) => 0.05 * (1 - t) + 0.012, '#eee6d8', '#c8bcaa', 10);
    }
  }),
};
