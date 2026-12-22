// Poste grill, familles 5 à 8. Viandes d'aspect cuit, jamais de sang : la découpe
// donne des morceaux rosés et bruns, du jus de cuisson.

import { mk, rim, shield, shot, type Body } from './kit';
import type { Shape } from '../render/lowpoly';

const V = 'viande' as const;
const SAUCE = '#7a3b1e';
const BONE = '#efe6d2';

/** Marques de grill en diagonale sur la face avant. */
function grillMarks(s: Shape, b: Body, n = 3, k = 1): void {
  // Sous la bouche et au-dessus des sourcils : jamais en travers du visage.
  for (const u of [0.12, 0.26].slice(0, n)) {
    const y = b.y0 + b.h * u;
    s.box(0.03, 0.05 * k, b.half(y) * 1.2, { color: '#2a120a', pos: [b.front(y) + 0.005, y, 0], rot: [0.14, 0, 0], shade: 0 });
  }
}

function bone(s: Shape, x: number, y: number, z: number, len: number, rz = 0): void {
  s.cyl(len, 0.09, 0.09, 6, { color: BONE, pos: [x, y + len / 2, z], rot: [0, 0, rz] });
  s.ball(0.16, { color: BONE, pos: [x - Math.sin(rz) * len, y + len * Math.cos(rz), z] });
}

// --- 5. Bœuf : « Le Syndicat du Bœuf » ------------------------------------------

export const BOEUF = {
  sbire: mk({
    id: 'bavette', name: 'Bavette', role: 'sbire', family: 'boeuf', matter: V,
    kind: 'slab', w: 0.55, h: 0.95, d: 0.22, color: '#7a2a1e', top: '#a8443a', acc: [['casquette', '#2b2b2b']],
    extra: (s, b) => grillMarks(s, b), limb: '#4a1e16',
    skin: '#6a2418', flesh: '#c87868', juice: SAUCE, hp: 3,
  }),
  rapide: mk({
    id: 'onglet', name: 'Onglet', role: 'rapide', family: 'boeuf', matter: V,
    kind: 'slab', w: 0.42, h: 0.62, d: 0.2, color: '#8a3024', top: '#b04a3a', acc: [['bandeau', '#ffd34d']],
    face: { brow: 'sournois', mouth: 'dents' }, extra: (s, b) => grillMarks(s, b, 2), limb: '#4a1e16',
    skin: '#7a2a1e', flesh: '#d08070', juice: SAUCE, hp: 2,
  }),
  tireur: mk({
    id: 'brochette', girth: 0.17, name: 'Brochette', role: 'tireur', family: 'boeuf', matter: V,
    kind: 'stick', w: 0.04, h: 1.25, d: 0.04, color: '#c9b08a', top: '#e0d0b0',
    face: { x: 0.2, mouth: 'moue', toothpick: true },
    extra: (s) => {
      const cols = ['#7a3a24', '#d8261a', '#7a3a24', '#3f8f2e', '#7a3a24'];
      cols.forEach((c, i) => s.box(0.34, 0.2, 0.34, { color: c, pos: [0, 0.18 + i * 0.21, 0], rot: [0, i % 2 ? 0.15 : -0.15, 0] }));
    },
    projectile: (s) => s.box(0.16, 0.16, 0.16, { color: '#7a3a24', top: '#9a4a2e', shade: 0 }),
    limb: '#4a2a1a', radius: 0.3, skin: '#7a3a24', flesh: '#c87868', juice: SAUCE, hp: 2,
  }),
  costaud: mk({
    id: 'cote-de-boeuf', name: 'Côte de bœuf', role: 'costaud', family: 'boeuf', matter: V,
    kind: 'slab', w: 1.15, h: 1.5, d: 0.45, color: '#6e241a', top: '#a33d2e', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      grillMarks(s, b, 2, 1.4);
      bone(s, -0.05, b.y1 - 0.25, -0.3, 0.7, 0.3);
    },
    limb: '#4a1e16', skin: '#6a2418', flesh: '#c87868', juice: SAUCE, stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'beurre', name: 'Beurre maître d’hôtel', role: 'soutien', family: 'boeuf', matter: V,
    kind: 'drum', w: 0.75, h: 0.48, color: '#e8c850', top: '#fff0a8', acc: [['beret', '#3f7a2b']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s) => {
      for (let i = 0; i < 6; i++) s.box(0.05, 0.02, 0.05, { color: '#3f8f2e', pos: [Math.cos(i) * 0.2, 0.49, Math.sin(i * 1.7) * 0.2], shade: 0 });
    },
    limb: '#8a7a3a', skin: '#f2d675', flesh: '#fff0a8', juice: '#fff0a8', hp: 4,
  }),
  caid: mk({
    id: 'baron-entrecote', name: 'Le Baron Entrecôte', role: 'caid', family: 'boeuf', matter: V, ingredient: 'Persillé du Baron',
    kind: 'slab', w: 2.2, h: 2.4, d: 0.85, color: '#6a2418', top: '#a03c2c', acc: [['chapeau', '#1d1d1f'], ['chaine', '#e2b33c']],
    face: { mouth: 'dents', toothpick: true },
    extra: (s, b) => {
      grillMarks(s, b, 2, 2);
      // Persillé (gras) et débardeur blanc.
      for (const [y, z] of [[0.95, 0.75], [1.6, -0.7], [0.9, -0.75]]) s.box(0.03, 0.05, 0.35, { color: '#f0e0d0', pos: [b.front(y) + 0.01, y, z], rot: [0.3, 0, 0], shade: 0 });
      s.box(0.12, 0.75, 0.95, { color: '#f4f1e8', top: '#ffffff', pos: [b.front(0.4) - 0.03, 0.4, 0], shade: 0.1 });
    },
    limb: '#4a1e16', skin: '#6a2418', flesh: '#c87868', juice: SAUCE, stain: 8, scale: 1.2, hp: 14,
  }),
};

// --- 6. Agneau : « La Bergerie » -------------------------------------------------

export const AGNEAU = {
  sbire: mk({
    id: 'cotelette', name: 'Côtelette', role: 'sbire', family: 'agneau', matter: V,
    kind: 'slab', w: 0.55, h: 0.7, d: 0.22, color: '#9a4a36', top: '#c46a52', acc: [['bonnet', '#e8e2d6']],
    extra: (s, b) => bone(s, 0, b.y1 - 0.05, 0, 0.35, 0.3), limb: '#5a2a1e',
    skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 3,
  }),
  rapide: mk({
    id: 'noisette', name: "Noisette d'agneau", role: 'rapide', family: 'agneau', matter: V,
    kind: 'drum', w: 0.5, h: 0.36, color: '#a8503c', top: '#c46a52', acc: [['casquette', '#3a5a8a']],
    face: { brow: 'sournois' },
    extra: (s) => s.cyl(0.37, 0.53, 0.53, 9, { color: '#f0e0d0', pos: [0, 0.18, 0], scale: [1, 1, 1] }),
    limb: '#5a2a1e', skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 2,
  }),
  tireur: mk({
    id: 'romarin', name: 'Brin de romarin', role: 'tireur', family: 'agneau', matter: V,
    kind: 'long', w: 0.22, h: 1.3, color: '#5a4a32', top: '#6a5a3a',
    face: { mouth: 'moue' },
    extra: (s) => {
      for (let i = 0; i < 9; i++) {
        const y = 0.2 + i * 0.12;
        const side = i % 2 ? 1 : -1;
        s.box(0.04, 0.03, 0.26, { color: '#3f6b3a', top: '#6f9a5a', pos: [0, y, side * 0.1], rot: [side * 0.5, 0, 0], shade: 0 });
      }
    },
    projectile: shot.stick('#4f7a4a'), limb: '#4a3a2a', radius: 0.28,
    skin: '#4f6b3a', flesh: '#a8c890', juice: '#8fb070', leaf: '#3f6b3a', hp: 2,
  }),
  costaud: mk({
    id: 'gigot', name: 'Gigot', role: 'costaud', family: 'agneau', matter: V,
    kind: 'bean', w: 1.15, h: 1.6, color: '#8a4030', top: '#b8604a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      bone(s, 0, b.y1 - 0.15, 0, 0.5, 0);
      s.cyl(0.12, 0.3, 0.3, 8, { color: '#f4f1e8', pos: [0, b.y1 + 0.05, 0], shade: 0 }); // papillote
    },
    limb: '#5a2a1e', skin: '#9a4a32', flesh: '#e0a090', juice: SAUCE, stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'carre-agneau', name: "Carré d'agneau", role: 'soutien', family: 'agneau', matter: V,
    kind: 'slab', w: 0.85, h: 0.8, d: 0.4, color: '#9a4a36', top: '#c46a52', acc: [['beret', '#5a3a2a']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      for (const z of [-0.24, 0, 0.24]) bone(s, -0.02, b.y1 - 0.1, z, 0.35, 0);
    },
    offhand: (s) => {
      for (const z of [-0.22, -0.07, 0.08, 0.23]) s.box(0.08, 0.7, 0.1, { color: BONE, pos: [0.14, 0.05, z] });
    },
    limb: '#5a2a1e', skin: '#a8503c', flesh: '#e0a090', juice: SAUCE, hp: 4,
  }),
  caid: mk({
    id: 'la-couronne', name: 'La Couronne', role: 'caid', family: 'agneau', matter: V, ingredient: 'Os de La Couronne',
    kind: 'ring', w: 2.4, h: 2.4, d: 0.5, color: '#8a4030', top: '#5a2a1e', acc: [['couronne', '#e2b33c']],
    face: { mouth: 'rictus', brow: 'sournois' },
    extra: (s) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI - Math.PI / 2;
        s.cyl(0.55, 0.1, 0.1, 6, { color: BONE, pos: [0, 1.2 + Math.cos(a) * 1.25, Math.sin(a) * 1.25], rot: [-a, 0, 0] });
        s.cyl(0.08, 0.16, 0.16, 6, { color: '#f4f1e8', pos: [0, 1.2 + Math.cos(a) * 1.5, Math.sin(a) * 1.5], rot: [-a, 0, 0], shade: 0 });
      }
    },
    limb: '#5a2a1e', skin: '#9a4a32', flesh: '#e0a090', juice: SAUCE, scale: 1.2, hp: 14,
  }),
};

// --- 7. Canard & volaille : « La Basse-Cour » ---------------------------------------

export const VOLAILLE = {
  sbire: mk({
    id: 'pilon', name: 'Pilon', role: 'sbire', family: 'volaille', matter: V,
    kind: 'bean', w: 0.58, h: 0.8, color: '#a8602a', top: '#d48a4a', acc: [['bandana', '#d9a21c']],
    extra: (s, b) => bone(s, -0.05, b.y1 - 0.1, 0, 0.3, 0.2), limb: '#6a3a1a',
    skin: '#b8703a', flesh: '#f0d8c0', juice: '#c98a3a', hp: 3,
  }),
  rapide: mk({
    id: 'aile', name: 'Aile', role: 'rapide', family: 'volaille', matter: V,
    kind: 'slab', w: 0.5, h: 0.5, d: 0.22, color: '#b8763a', top: '#d99a5a', acc: [['casquette', '#c8321f']],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => s.extrude([[0, 0], [0.3, 0.02], [0.4, 0.28], [0.08, 0.24]], 0.08, { color: '#c98a4a', top: '#e0aa6a', pos: [-0.04, b.y1 - 0.34, b.half(0) - 0.06], rot: [0, -Math.PI / 2, 0] }),
    limb: '#6a3a1a', skin: '#c98a4a', flesh: '#f0d8c0', juice: '#c98a3a', hp: 2,
  }),
  tireur: mk({
    id: 'cuisse-confite', name: 'Cuisse confite', role: 'tireur', family: 'volaille', matter: V,
    kind: 'bean', w: 0.58, h: 0.9, color: '#8a4a1a', top: '#c07a3a', acc: [['bonnet', '#3a3a3a']],
    face: { mouth: 'moue', toothpick: true },
    projectile: shot.pellet('#f0d27a', 0.13), limb: '#6a3a1a',
    skin: '#9a5a2a', flesh: '#e8c8a8', juice: '#e8c060', hp: 2,
  }),
  costaud: mk({
    id: 'poulet-roti', name: 'Poulet rôti', role: 'costaud', family: 'volaille', matter: V,
    kind: 'ball', w: 1.35, h: 1.1, color: '#a8581a', top: '#d99044', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      for (const z of [-0.35, 0.35]) {
        s.ball(0.45, { color: '#b86a2a', top: '#d99044', pos: [-0.1, b.y1 - 0.05, z], scale: [0.8, 1.3, 0.8] });
        s.cyl(0.12, 0.14, 0.18, 6, { color: '#ffffff', pos: [-0.1, b.y1 + 0.32, z], shade: 0 }); // papillotes
      }
    },
    limb: '#6a3a1a', skin: '#b86a2a', flesh: '#f0d8c0', juice: '#c98a3a', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'peau-croustillante', name: 'Peau croustillante', role: 'soutien', family: 'volaille', matter: V,
    kind: 'disc', w: 0.85, h: 0.85, d: 0.15, color: '#c98a3a', top: '#e8b86a', acc: [['beret', '#6a3a1a']],
    face: { brow: 'blase', mouth: 'moue' }, offhand: shield('#c98a3a', '#e8b86a'), limb: '#6a3a1a',
    skin: '#d99a4a', flesh: '#f0d8a8', juice: '#e8c060', hp: 4,
  }),
  caid: mk({
    id: 'madame-magret', name: 'Madame Magret', role: 'caid', family: 'volaille', matter: V, ingredient: 'Plume de Madame Magret',
    kind: 'slab', w: 2.0, h: 2.2, d: 0.7, color: '#7a2420', top: '#e8d8c0', acc: [['foulard', '#e84aa0'], ['boucle', '#e2b33c']],
    face: { shades: true, mouth: 'rictus' },
    extra: (s, b) => {
      // Peau quadrillée (incisions croisées).
      for (const y of [0.22, 1.9]) {
        for (const z of [-0.5, -0.17, 0.17, 0.5]) {
          s.box(0.02, 0.36, 0.035, { color: '#c8a888', pos: [b.front(y) + 0.008, y, z], rot: [0.7, 0, 0], shade: 0 });
          s.box(0.02, 0.36, 0.035, { color: '#c8a888', pos: [b.front(y) + 0.008, y, z], rot: [-0.7, 0, 0], shade: 0 });
        }
      }
    },
    limb: '#5a1e1a', skin: '#8a2a24', flesh: '#d08078', juice: SAUCE, scale: 1.2, hp: 14,
  }),
};

// --- 8. Charcuterie grillée : « Les Boyaux » --------------------------------------

export const CHARCUTERIE = {
  sbire: mk({
    id: 'chipolata', name: 'Chipolata', role: 'sbire', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.28, h: 0.92, color: '#b8584a', top: '#d98a7a', acc: [['bandeau', '#1d1d1d']],
    limb: '#5a2a1e', skin: '#c46a5a', flesh: '#e8b0a0', juice: SAUCE, hp: 3,
  }),
  rapide: mk({
    id: 'merguez', name: 'Merguez', role: 'rapide', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.22, h: 0.72, color: '#9a2a1a', top: '#c8482e', acc: [['casquette', '#e8c547']],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#5a2a1e',
    skin: '#a8301e', flesh: '#d87060', juice: '#c8482e', hp: 2,
  }),
  tireur: mk({
    id: 'boudin', name: 'Boudin noir', role: 'tireur', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.36, h: 0.95, color: '#241010', top: '#3a1c1c', acc: [['beret', '#6a2a2a']],
    face: { mouth: 'moue', skinDark: '#0a0404' },
    projectile: (s) => s.cyl(0.05, 0.22, 0.22, 7, { color: '#2a1414', top: '#4a2424', rot: [0, 0, Math.PI / 2] }),
    limb: '#3a1a1a', skin: '#2a1414', flesh: '#4a2424', juice: '#3a1c1c', hp: 2,
  }),
  costaud: mk({
    id: 'andouillette', name: 'Andouillette', role: 'costaud', family: 'charcuterie', matter: V,
    kind: 'long', w: 0.85, h: 1.55, color: '#b8906a', top: '#e0bc98', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      for (const y of [b.y1 + 0.02, 0.1]) s.cyl(0.06, 0.3, 0.3, 6, { color: '#f4f1e8', pos: [0, y, 0], shade: 0 }); // ficelles
    },
    limb: '#6a4a2a', skin: '#c9a07a', flesh: '#e8d0b0', juice: '#c9a07a', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'saucisse-spirale', name: 'Saucisse en spirale', role: 'soutien', family: 'charcuterie', matter: V,
    kind: 'disc', w: 0.95, h: 0.95, d: 0.25, color: '#b8584a', top: '#9a3a2e', acc: [['beret', '#2b2b2b']],
    face: { x: 0.25, brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      for (let i = 0; i < 3; i++) s.cyl(0.03, 0.75 - i * 0.22, 0.75 - i * 0.22, 10, { color: i % 2 ? '#c46a5a' : '#7a2a1e', pos: [b.front(0.5) + 0.01 + i * 0.012, 0.48, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
    },
    offhand: shield('#b8584a', '#7a2a1e'), limb: '#5a2a1e',
    skin: '#c46a5a', flesh: '#e8b0a0', juice: SAUCE, hp: 4,
  }),
  caid: mk({
    id: 'vieux-sec', name: 'Le Vieux Sec', role: 'caid', family: 'charcuterie', matter: V, ingredient: 'Ficelle du Vieux Sec',
    kind: 'long', w: 1.15, h: 2.6, color: '#5a2420', top: '#8a3a2e', acc: [['chapeau', '#2b2b2b']],
    face: { brow: 'sournois', mouth: 'moue' },
    extra: (s, b) => {
      // Fleur blanche, ficelle en filet et monocle.
      for (const [y, z] of [[0.4, 0.3], [0.9, -0.35], [1.6, 0.2], [2.1, -0.15]]) s.box(0.03, 0.12, 0.14, { color: '#f0ece0', pos: [b.front(y) + 0.005, y, z], shade: 0 });
      for (let i = 0; i < 6; i++) s.cyl(0.03, 1.08, 1.08, 8, { color: '#e8dcc0', pos: [0, 0.25 + i * 0.42, 0], shade: 0 });
      rim(s, b.front(1.56) + 0.06, 1.56, 0.18, 0.24, '#e2b33c');
      s.box(0.02, 0.5, 0.02, { color: '#e2b33c', pos: [b.front(1.2) + 0.05, 1.21, 0.3], shade: 0 });
    },
    limb: '#3a1a16', skin: '#6a2a22', flesh: '#b86a5a', juice: SAUCE, scale: 1.2, hp: 14,
  }),
};
