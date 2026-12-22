// Poste légumes, familles 2 à 4 (la famille 1, les Racines, est modélisée à la main).
// Voir ENNEMIS.md pour les rôles et les caïds.

import { mk, shield, shot, strip, type Body } from './kit';
import type { Shape } from '../render/lowpoly';

const L = 'legume' as const;

/** Queue verte en étoile (tomates, aubergines). */
function stem(s: Shape, b: Body, color = '#3f7a2b', k = 1): void {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    s.box(0.2 * k, 0.03, 0.06 * k, { color, pos: [Math.cos(a) * 0.08 * k, b.crown - 0.01, Math.sin(a) * 0.08 * k], rot: [0, -a, -0.25], shade: 0 });
  }
  s.cyl(0.12 * k, 0.03 * k, 0.05 * k, 5, { color, pos: [0, b.crown + 0.05 * k, 0] });
}

/** Pointe sèche (échalote, ail, oignon). */
function tip(s: Shape, b: Body, color: string, k = 1): void {
  s.cyl(0.25 * k, 0.0, 0.12 * k, 6, { color, pos: [0, b.crown + 0.08 * k, 0] });
}

// --- 2. Légumineuses : « La Cosse Nostra » --------------------------------------

export const LEGUMINEUSES = {
  sbire: mk({
    id: 'haricot', name: 'Haricot rouge', role: 'sbire', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.5, h: 0.85, color: '#7e1717', top: '#b52a2a', acc: [['chapeau', '#2f2f33']],
    face: { brow: 'sournois' }, limb: '#3a2a20',
    skin: '#9e2020', flesh: '#e0c4a8', juice: '#7a2a1c', hp: 3,
  }),
  rapide: mk({
    id: 'lentille', name: 'Lentilles', role: 'rapide', family: 'legumineuses', matter: L,
    kind: 'ball', w: 0.42, h: 0.3, color: '#b87a32', top: '#d9a052', acc: [['casquette', '#2a2a2a']],
    face: { mouth: 'dents' }, limb: '#5a4020',
    skin: '#c98a3c', flesh: '#e8c48a', juice: '#c9a060', hp: 2,
  }),
  tireur: mk({
    id: 'petit-pois', name: 'Petit pois', role: 'tireur', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.5, h: 1.0, color: '#4f8a26', top: '#7cb342',
    face: { shades: true, mouth: 'moue' }, limb: '#3f6d22',
    extra: (s, b) => {
      for (const y of [0.15, 0.32]) s.ball(0.17, { color: '#9bd45a', pos: [b.front(y) + 0.02, y, 0] }, 0);
    },
    projectile: shot.pellet('#8fcf4a'),
    skin: '#5d9a2e', flesh: '#b8e07a', juice: '#9ccc65', leaf: '#4f8a26', hp: 2,
  }),
  costaud: mk({
    id: 'feve', name: 'Fève', role: 'costaud', family: 'legumineuses', matter: L,
    kind: 'bean', w: 1.15, h: 1.5, color: '#8fb352', top: '#b8d47a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' }, limb: '#5a7a2a',
    skin: '#9bbf5a', flesh: '#dce8b0', juice: '#b8d47a', hp: 7,
  }),
  soutien: mk({
    id: 'cosse', name: 'Cosse', role: 'soutien', family: 'legumineuses', matter: L,
    kind: 'bean', w: 0.8, h: 1.1, color: '#5d8f32', top: '#7cb342', acc: [['beret', '#2b2b2b']],
    face: { brow: 'blase', mouth: 'moue' }, limb: '#3f6d22',
    offhand: shield('#4f7a2a', '#8cc152'),
    skin: '#6b9b3a', flesh: '#c8e09a', juice: '#9ccc65', hp: 4,
  }),
  caid: mk({
    id: 'don-flageolet', name: 'Don Flageolet', role: 'caid', family: 'legumineuses', matter: L, ingredient: 'Cosse de Don Flageolet',
    kind: 'bean', w: 2.0, h: 2.5, color: '#b8c890', top: '#dfe8bf', acc: [['chapeau', '#1d1d1f'], ['foulard', '#b8302a']],
    face: { brow: 'sournois', toothpick: true },
    extra: (s, b) => {
      // Costume rayé.
      for (const z of [-0.5, -0.17, 0.17, 0.5]) strip(s, b, z, 0.2, 0.75, 0.05, '#4a4a52');
    },
    limb: '#2b2b33', skin: '#c9d6a3', flesh: '#eef2dc', juice: '#c9d6a3', scale: 1.2, hp: 14,
  }),
};

// --- 3. Légumes d'été : « Les Solaires » ------------------------------------------

export const ETE = {
  sbire: mk({
    id: 'tomate-cerise', name: 'Tomate cerise', role: 'sbire', family: 'ete', matter: L,
    kind: 'ball', w: 0.62, h: 0.56, color: '#b0200f', top: '#e2402a', acc: [['bandana', '#1e5aa8']],
    extra: (s, b) => stem(s, b), limb: '#3f6d22',
    skin: '#c0261a', flesh: '#f06a4a', juice: '#e8402a', leaf: '#3f7a2b', hp: 3,
  }),
  rapide: mk({
    id: 'piment', name: 'Piment', role: 'rapide', family: 'ete', matter: L,
    kind: 'cone', w: 0.36, h: 0.8, color: '#c21a10', top: '#ff3b26',
    face: { brow: 'sournois', mouth: 'dents' }, extra: (s, b) => stem(s, b, '#3f7a2b', 0.6), limb: '#3f6d22',
    skin: '#d8261a', flesh: '#ff7a5a', juice: '#ff4a2a', hp: 2,
  }),
  tireur: mk({
    id: 'poivron', name: 'Poivron', role: 'tireur', family: 'ete', matter: L,
    kind: 'ball', w: 0.7, h: 0.8, color: '#25802a', top: '#3fae3f', acc: [['casquette', '#f2c230']],
    face: { mouth: 'moue' }, extra: (s, b) => stem(s, b, '#2f5e22', 0.8), limb: '#2f5e22',
    projectile: shot.pellet('#f5e6a8', 0.1),
    skin: '#2f8f2f', flesh: '#b8e0a0', juice: '#8fcf6a', hp: 2,
  }),
  costaud: mk({
    id: 'aubergine', name: 'Aubergine', role: 'costaud', family: 'ete', matter: L,
    kind: 'bean', w: 1.0, h: 1.65, color: '#2e1238', top: '#5a2a6e', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents', skinDark: '#120614' }, extra: (s, b) => stem(s, b, '#3f6b2a', 1.4), limb: '#2f4a22',
    skin: '#3b1a4a', flesh: '#efe6c8', juice: '#d8cfa8', hp: 7,
  }),
  soutien: mk({
    id: 'courgette', name: 'Courgette', role: 'soutien', family: 'ete', matter: L,
    kind: 'long', w: 0.46, h: 1.2, color: '#255a22', top: '#4a8f3a', acc: [['beret', '#e8c547']],
    face: { brow: 'blase', mouth: 'moue' }, limb: '#2f5e22',
    offhand: shield('#2f6b2a', '#d8e8b0'),
    skin: '#2f6b2a', flesh: '#e8efc8', juice: '#cfe0a0', hp: 4,
  }),
  caid: mk({
    id: 'coeur-de-boeuf', name: 'La Cœur-de-Bœuf', role: 'caid', family: 'ete', matter: L, ingredient: 'Pépins de la Cœur-de-Bœuf',
    kind: 'ball', w: 2.4, h: 2.05, color: '#a8180e', top: '#e2402a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      stem(s, b, '#3f7a2b', 2);
      // Gilet de cuir.
      for (const z of [-0.65, 0.65]) strip(s, b, z, 0.2, 1.0, 0.45, '#3a2418');
      strip(s, b, 0, 0.2, 0.45, 0.9, '#5a3a26');
    },
    limb: '#3a2418', skin: '#b51f14', flesh: '#f06a4a', juice: '#e8402a', stain: 10, scale: 1.2, hp: 14,
  }),
};

// --- 4. Bulbes : « Les Pelures » ----------------------------------------------------

export const BULBES = {
  sbire: mk({
    id: 'echalote', name: 'Échalote', role: 'sbire', family: 'bulbes', matter: L,
    kind: 'bean', w: 0.48, h: 0.82, color: '#9a5a3a', top: '#d9a07a', acc: [['bandeau', '#2b2b2b']],
    extra: (s, b) => tip(s, b, '#8a5a3a'), limb: '#5a3a26',
    skin: '#b5704a', flesh: '#e8c8d0', juice: '#e8d0d8', hp: 3,
  }),
  rapide: mk({
    id: 'ail', name: "Gousse d'ail", role: 'rapide', family: 'bulbes', matter: L,
    kind: 'bean', w: 0.42, h: 0.66, color: '#e0d6c0', top: '#fffaf0', acc: [['bandeau', '#1c1c1c']],
    face: { brow: 'sournois', mouth: 'moue' }, extra: (s, b) => tip(s, b, '#d8ccb0', 0.7), limb: '#6a6a5a', shoe: '#1c1c1c',
    skin: '#efe6d2', flesh: '#fffaf0', juice: '#f4efe0', hp: 2,
  }),
  tireur: mk({
    id: 'ciboulette', name: 'Ciboulette', role: 'tireur', family: 'bulbes', matter: L,
    kind: 'long', w: 0.26, h: 1.4, color: '#3f8f2e', top: '#6fbf4a',
    face: { mouth: 'moue', toothpick: true },
    extra: (s) => {
      for (const z of [-0.12, 0.12]) s.cyl(1.2, 0.1, 0.12, 5, { color: '#3f8f2e', top: '#7fcf5a', pos: [-0.04, 0.6, z] });
    },
    projectile: shot.stick('#5faf3e'), limb: '#2f5e22',
    skin: '#3f8f2e', flesh: '#a8e080', juice: '#8fcf6a', leaf: '#3f8f2e', hp: 2,
  }),
  costaud: mk({
    id: 'poireau', name: 'Poireau', role: 'costaud', family: 'bulbes', matter: L,
    kind: 'long', w: 0.7, h: 2.0, color: '#f0f4e4', top: '#4f8a2e', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      for (const [z, r] of [[0, 0], [0.15, 0.4], [-0.15, -0.4]] as const) s.box(0.06, 0.6, 0.3, { color: '#3f7a2b', top: '#6aa84a', pos: [0, b.y1 + 0.25, z], rot: [r, 0, 0] });
    },
    reach: 2.0, limb: '#5a7a3a',
    skin: '#e8efd8', flesh: '#f4f8ea', juice: '#dfe8c8', leaf: '#4f8a2e', hp: 7,
  }),
  soutien: mk({
    id: 'oignon', name: 'Oignon', role: 'soutien', family: 'bulbes', matter: L,
    kind: 'ball', w: 0.9, h: 0.88, color: '#b5702a', top: '#e0a24a', acc: [['beret', '#4a3a2a']],
    face: { brow: 'blase', mouth: 'moue' }, extra: (s, b) => tip(s, b, '#8a5a2a'), limb: '#5a3a1a',
    skin: '#c9842e', flesh: '#f4ecd8', juice: '#efe6c8', hp: 4,
  }),
  caid: mk({
    id: 'tonton-oignon', name: 'Tonton Oignon', role: 'caid', family: 'bulbes', matter: L, ingredient: 'Pelure de Tonton Oignon',
    kind: 'ball', w: 2.4, h: 2.3, color: '#a8662a', top: '#e3a54e', acc: [['beret', '#2b2b2b']],
    face: { brow: 'colere', mouth: 'rictus' },
    extra: (s, b) => {
      tip(s, b, '#7a4a1a', 2.2);
      // Couches de pelure et grosse moustache.
      for (const y of [0.5, 1.0, 1.6]) s.cyl(0.04, b.half(y) * 1.93, b.half(y) * 1.93, 10, { color: '#8a5020', pos: [0, y, 0], shade: 0 });
      s.box(0.12, 0.14, 0.7, { color: '#3a2a1a', pos: [b.front(1.15) + 0.03, 1.15, 0], shade: 0 });
    },
    limb: '#5a3a1a', skin: '#c9842e', flesh: '#f4ecd8', juice: '#efe6c8', scale: 1.2, hp: 14,
  }),
};
