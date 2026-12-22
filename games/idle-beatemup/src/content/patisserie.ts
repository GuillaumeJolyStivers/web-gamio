// Poste pâtisserie, familles 9 à 12, et la Passe : le Pot-au-feu Suprême.
// Découpe en miettes, crème et sauce.

import { mk, rim, shield, shot, strip, type Body } from './kit';
import type { Shape } from '../render/lowpoly';

const P = 'patisserie' as const;
const CREME = '#f5ecd8';
const CHOCO = '#3a1e12';

function sugarPearls(s: Shape, b: Body, n = 6): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const y = b.y1 - 0.06 - (i % 2) * 0.05;
    s.box(0.05, 0.05, 0.05, { color: '#ffffff', pos: [Math.cos(a) * b.half(y) * 0.6, y, Math.sin(a) * b.half(y) * 0.6], shade: 0 });
  }
}

// --- 9. Choux : « Les Choux Furieux » ------------------------------------------------

export const CHOUX = {
  sbire: mk({
    id: 'chouquette', name: 'Chouquette', role: 'sbire', family: 'choux', matter: P,
    kind: 'dome', w: 0.6, h: 0.55, color: '#c98a3a', top: '#e8b86a', acc: [['bandeau', '#c8321f']],
    extra: (s, b) => sugarPearls(s, b), limb: '#6a4a2a',
    skin: '#d99a4a', flesh: '#f4e0b0', juice: CREME, hp: 3,
  }),
  rapide: mk({
    id: 'eclair', name: 'Éclair', role: 'rapide', family: 'choux', matter: P,
    kind: 'long', w: 0.32, h: 0.82, color: '#c98a4a', top: CHOCO, acc: [['casquette', '#ffd34d']],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#6a4a2a',
    extra: (s, b) => s.cyl(0.14, b.w * 0.95, b.w, 7, { color: CHOCO, pos: [0, b.y1 - 0.02, 0], shade: 0 }),
    skin: '#c98a4a', flesh: '#f0e0b8', juice: CREME, hp: 2,
  }),
  tireur: mk({
    id: 'profiterole', name: 'Profiterole', role: 'tireur', family: 'choux', matter: P,
    kind: 'dome', w: 0.62, h: 0.58, color: '#d9a05a', top: CHOCO, acc: [['beret', '#7a1641']],
    face: { mouth: 'moue' }, projectile: shot.blob('#4a2a1a'), limb: '#6a4a2a',
    skin: '#d9a05a', flesh: '#f4f0e0', juice: '#4a2a1a', hp: 2,
  }),
  costaud: mk({
    id: 'paris-brest', name: 'Paris-Brest', role: 'costaud', family: 'choux', matter: P,
    kind: 'ring', w: 1.45, h: 1.45, d: 0.4, color: '#c98a3a', top: '#e8d0a8', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' }, speed: 1.3, limb: '#6a4a2a',
    skin: '#c98a3a', flesh: '#e8d0a8', juice: '#d8b888', hp: 7,
  }),
  soutien: mk({
    id: 'religieuse', name: 'Religieuse', role: 'soutien', family: 'choux', matter: P,
    kind: 'dome', w: 0.78, h: 0.72, color: '#7a4a2a', top: '#5a3020',
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      s.cyl(0.08, 0.34, 0.5, 8, { color: '#f4f1e8', pos: [0, b.y1 - 0.02, 0], shade: 0 }); // collerette
      s.ball(0.4, { color: '#7a4a2a', top: '#5a3020', pos: [0, b.y1 + 0.18, 0] });
    },
    limb: '#4a2a1a', skin: '#8a5a3a', flesh: '#f0e0c0', juice: CREME, hp: 4,
  }),
  caid: mk({
    id: 'saint-honore', girth: 0.08, name: 'Saint-Honoré', role: 'caid', family: 'choux', matter: P, ingredient: 'Caramel du Saint-Honoré',
    kind: 'drum', w: 2.3, h: 1.2, color: '#d9a05a', top: '#f4ecd8', acc: [['couronne', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      // Couronne de choux caramélisés et crème chantilly.
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        s.ball(0.55, { color: '#c08030', top: '#e0a040', pos: [Math.cos(a) * 0.95, b.y1 + 0.15, Math.sin(a) * 0.95] });
      }
      s.ball(1.4, { color: '#ffffff', top: '#fffaf0', pos: [0, b.y1 + 0.35, 0], scale: [1, 0.6, 1] });
    },
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f4ecd8', juice: CREME, scale: 1.2, hp: 14,
  }),
};

// --- 10. Tartes : « Les Fonds de Tarte » ----------------------------------------------

export const TARTES = {
  sbire: mk({
    id: 'tartelette', name: 'Tartelette aux fraises', role: 'sbire', family: 'tartes', matter: P,
    kind: 'disc', w: 0.68, h: 0.68, d: 0.2, color: '#d09a50', top: '#d02a2a', acc: [['bandeau', '#2b2b2b']],
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f4dcc0', juice: '#e04a4a', hp: 3,
  }),
  rapide: mk({
    id: 'tarte-fine', name: 'Tarte fine aux pommes', role: 'rapide', family: 'tartes', matter: P,
    kind: 'disc', w: 0.6, h: 0.6, d: 0.1, color: '#d9a05a', top: '#e8c06a', acc: [['casquette', '#3f7a2b']],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#6a4a2a',
    skin: '#d9a05a', flesh: '#f0d890', juice: '#e8d080', hp: 2,
  }),
  tireur: mk({
    id: 'citron-meringuee', name: 'Tarte au citron meringuée', role: 'tireur', family: 'tartes', matter: P,
    kind: 'disc', w: 0.76, h: 0.76, d: 0.22, color: '#e0b060', top: '#fff3a0', acc: [['beret', '#e8c547']],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      for (let i = 0; i < 5; i++) s.cyl(0.18, 0, 0.12, 5, { color: '#fffaf0', top: '#e8c890', pos: [0.05, b.y1 + 0.06, (i - 2) * 0.12] });
    },
    projectile: shot.blob('#fffaf0'), limb: '#6a4a2a',
    skin: '#e8c06a', flesh: '#fff3b0', juice: '#fff0a0', hp: 2,
  }),
  costaud: mk({
    id: 'tarte-tatin', name: 'Tarte Tatin', role: 'costaud', family: 'tartes', matter: P,
    kind: 'disc', w: 1.45, h: 1.45, d: 0.38, color: '#7a3e14', top: '#c06a2a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' }, limb: '#4a2a1a',
    skin: '#8a4a1a', flesh: '#e8b060', juice: '#c07a2a', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'pate-sablee', name: 'Pâte sablée', role: 'soutien', family: 'tartes', matter: P,
    kind: 'disc', w: 0.85, h: 0.85, d: 0.22, color: '#d8b070', top: '#f0d098', acc: [['beret', '#7a4a2a']],
    face: { brow: 'blase', mouth: 'moue' }, offhand: shield('#d8b070', '#f0d098'), limb: '#6a4a2a',
    skin: '#e0b878', flesh: '#f4e0b8', juice: CREME, hp: 4,
  }),
  caid: mk({
    id: 'mamie-clafoutis', name: 'Mamie Clafoutis', role: 'caid', family: 'tartes', matter: P, ingredient: 'Noyau de Mamie Clafoutis',
    kind: 'drum', w: 2.3, h: 1.5, color: '#d09a50', top: '#f0d8a0', acc: [['foulard', '#5a6a9a']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2;
        s.ball(0.24, { color: '#8a0f1a', top: '#c01a2a', pos: [Math.cos(a) * 0.7, b.y1 + 0.02, Math.sin(a) * 0.7] });
      }
      // Lunettes de grand-mère et chignon.
      for (const z of [-0.16, 0.16]) rim(s, b.front(0.9) + 0.07, 0.9, z, 0.27, '#5a6068');
      s.ball(0.6, { color: '#e8e4dc', pos: [-0.3, b.y1 + 0.25, 0] });
    },
    limb: '#6a4a2a', skin: '#d9a05a', flesh: '#f0d8a0', juice: '#c01a2a', scale: 1.2, hp: 14,
  }),
};

// --- 11. Crèmes & entremets : « Les Tremblants » --------------------------------------

export const CREMES = {
  sbire: mk({
    id: 'creme-caramel', name: 'Crème caramel', role: 'sbire', family: 'cremes', matter: P,
    kind: 'drum', w: 0.6, h: 0.55, color: '#f0d070', top: '#8a4a1a', acc: [['bandeau', '#2b2b2b']],
    limb: '#8a6a2a', skin: '#f0d070', flesh: '#fff0b0', juice: '#c07a2a', hp: 3,
  }),
  rapide: mk({
    id: 'mousse-chocolat', name: 'Mousse au chocolat', role: 'rapide', family: 'cremes', matter: P,
    kind: 'drum', w: 0.42, h: 0.48, color: '#4a2414', top: '#7a4428', acc: [['casquette', '#e8e2d6']],
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#120804' },
    extra: (s, b) => s.cyl(0.14, 0, 0.3, 6, { color: '#7a4428', pos: [0, b.y1 + 0.06, 0] }),
    limb: '#3a1a10', skin: '#5a2e1a', flesh: '#8a5438', juice: '#5a2e1a', hp: 2,
  }),
  tireur: mk({
    id: 'ile-flottante', name: 'Île flottante', role: 'tireur', family: 'cremes', matter: P,
    kind: 'drum', w: 0.74, h: 0.32, color: '#f0d890', top: '#f4e8b0',
    face: { mouth: 'moue' },
    extra: (s, b) => s.ball(0.55, { color: '#ffffff', top: '#fffaf0', pos: [0, b.y1 + 0.18, 0], scale: [1, 0.7, 1] }),
    projectile: shot.blob('#ffffff'), limb: '#8a6a2a',
    skin: '#f0e0a0', flesh: '#fff8e0', juice: CREME, hp: 2,
  }),
  costaud: mk({
    id: 'creme-brulee', name: 'Crème brûlée', role: 'costaud', family: 'cremes', matter: P,
    kind: 'drum', w: 1.4, h: 1.05, color: '#f4f1e8', top: '#ffffff', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => s.cyl(0.08, 1.22, 1.22, 9, { color: '#9a5a1a', top: '#c07a2a', pos: [0, b.y1, 0], shade: 0 }),
    limb: '#8a6a2a', skin: '#c07a2a', flesh: '#f8e8a8', juice: '#f0d890', hp: 7,
  }),
  soutien: mk({
    id: 'souffle', name: 'Soufflé', role: 'soutien', family: 'cremes', matter: P,
    kind: 'drum', w: 0.72, h: 0.6, color: '#f4f1e8', top: '#ffffff', acc: [['bandeau', '#3a5a8a']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => s.ball(0.72, { color: '#e8b870', top: '#f0d090', pos: [0, b.y1 + 0.05, 0], scale: [1, 0.7, 1] }),
    limb: '#8a6a2a', skin: '#e8b870', flesh: '#fff4d8', juice: CREME, hp: 4,
  }),
  caid: mk({
    id: 'lady-charlotte', girth: 0.16, name: 'Lady Charlotte', role: 'caid', family: 'cremes', matter: P, ingredient: 'Ruban de Lady Charlotte',
    kind: 'drum', w: 2.2, h: 1.8, color: '#f0e0c0', top: '#d04a6a', acc: [['noeud', '#d04a6a']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      // Garde de biscuits cuillère.
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        if (Math.cos(a) > 0.7) continue;
        s.box(0.22, b.h + 0.25, 0.32, { color: '#d9a860', top: '#f0d8a0', pos: [Math.cos(a) * 1.12, b.h / 2 + 0.1, Math.sin(a) * 1.12], rot: [0, -a, 0], shade: 0.1 });
      }
      for (let i = 0; i < 7; i++) s.ball(0.26, { color: '#c01a3a', pos: [Math.cos(i * 2.1) * 0.6, b.y1 + 0.1, Math.sin(i * 2.1) * 0.6] });
    },
    limb: '#6a4a2a', skin: '#d9a860', flesh: '#f4e8d0', juice: '#d04a6a', scale: 1.2, hp: 14,
  }),
};

// --- 12. Gâteaux & viennoiseries : « La Fournée » --------------------------------------

export const FOURNEE = {
  sbire: mk({
    id: 'madeleine', name: 'Madeleine', role: 'sbire', family: 'fournee', matter: P,
    kind: 'bean', w: 0.52, h: 0.72, color: '#c98a3a', top: '#e8c070', acc: [['bandeau', '#22408a']],
    extra: (s, b) => {
      for (const z of [-0.14, 0, 0.14]) strip(s, b, z, 0.04, b.h * 0.3, 0.05, '#9a5a1a'); // coquille
    },
    limb: '#6a4a2a', skin: '#d9a04a', flesh: '#f4e0a0', juice: CREME, hp: 3,
  }),
  rapide: mk({
    id: 'canele', name: 'Canelé', role: 'rapide', family: 'fournee', matter: P,
    kind: 'drum', w: 0.44, h: 0.52, color: '#4a1e0a', top: '#8a4a22', acc: [['casquette', '#c8321f']],
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#100604' },
    extra: (s, b) => {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        s.box(0.05, b.h * 0.9, 0.06, { color: '#5a2a12', pos: [Math.cos(a) * 0.22, b.h * 0.45, Math.sin(a) * 0.22], rot: [0, -a, 0], shade: 0 });
      }
    },
    limb: '#3a1a0a', skin: '#5a2a12', flesh: '#f0d090', juice: '#c08040', hp: 2,
  }),
  tireur: mk({
    id: 'croissant', girth: 0.3, name: 'Croissant', role: 'tireur', family: 'fournee', matter: P,
    kind: 'bean', w: 0.82, h: 0.6, color: '#c88030', top: '#e8b860', acc: [['beret', '#1d1d1d']],
    face: { mouth: 'moue', toothpick: true },
    extra: (s) => {
      // Les deux cornes retombent en croissant.
      for (const k of [-1, 1]) {
        s.ball(0.42, { color: '#c88030', top: '#e8b860', pos: [-0.04, 0.27, k * 0.4] });
        s.ball(0.3, { color: '#b87028', top: '#e0ac50', pos: [0.02, 0.17, k * 0.58] });
        s.cyl(0.24, 0.17, 0.02, 6, { color: '#a86020', pos: [0.08, 0.04, k * 0.68], rot: [-k * 0.4, 0, 0] });
      }
    },
    projectile: (s) => s.extrude([[0, 0], [0.2, 0.05], [0.26, 0.15], [0.1, 0.1]], 0.06, { color: '#d99a3a', shade: 0 }),
    limb: '#6a4a2a', skin: '#d99a3a', flesh: '#f4e0b0', juice: CREME, hp: 2,
  }),
  costaud: mk({
    id: 'baba', name: 'Baba au rhum', role: 'costaud', family: 'fournee', matter: P,
    kind: 'dome', w: 1.15, h: 1.3, color: '#a8601a', top: '#fffaf0', acc: [['chaine', '#e2b33c']],
    face: { brow: 'blase', mouth: 'rictus' }, limb: '#6a4a2a',
    skin: '#c07a2a', flesh: '#e8b060', juice: '#d89040', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'mille-feuille', name: 'Mille-feuille', role: 'soutien', family: 'fournee', matter: P,
    kind: 'stick', w: 0.55, h: 0.75, d: 0.75, color: '#e0b878', top: '#ffffff', acc: [['beret', '#3a1e12']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      for (const y of [0.22, 0.45]) s.box(0.57, 0.08, 0.77, { color: '#fff0c8', pos: [0, y, 0], shade: 0 });
      for (const z of [-0.2, 0, 0.2]) s.box(0.02, 0.02, 0.6, { color: CHOCO, pos: [0, b.y1 + 0.01, z], rot: [0, 0.5, 0], shade: 0 });
    },
    offhand: shield('#e0b878', '#fff0c8'), limb: '#6a4a2a',
    skin: '#e8c890', flesh: '#fff0c8', juice: CREME, hp: 4,
  }),
  caid: mk({
    id: 'opera', name: "L'Opéra", role: 'caid', family: 'fournee', matter: P, ingredient: "Feuille d'or de L'Opéra",
    kind: 'stick', w: 1.6, h: 2.1, d: 1.9, color: '#2a140a', top: '#4a2414',
    face: { brow: 'colere', mouth: 'cri', skinDark: '#d9a860' },
    extra: (s, b) => {
      // Nœud papillon de ténor, sous la bouche.
      s.box(0.08, 0.14, 0.12, { color: '#c01a2a', pos: [b.front(0.6) + 0.05, 0.6, 0], shade: 0 });
      for (const k of [-1, 1]) s.box(0.06, 0.26, 0.28, { color: '#c01a2a', pos: [b.front(0.6) + 0.03, 0.6, k * 0.18], rot: [k * 0.35, 0, 0], shade: 0 });
      for (const y of [0.3, 1.0, 1.6]) s.box(1.62, 0.1, 1.92, { color: '#8a5a32', pos: [0, y, 0], shade: 0 });
      s.box(0.5, 0.02, 0.4, { color: '#e2b33c', top: '#f6dc7a', pos: [0, b.y1 + 0.01, 0.3], shade: 0 }); // feuille d'or
    },
    limb: '#2a140a', skin: '#3a1e12', flesh: '#8a5a32', juice: '#4a2a1a', scale: 1.2, hp: 14,
  }),
};

// --- La Passe : le Pot-au-feu Suprême ------------------------------------------------

export const POT_AU_FEU = mk({
  id: 'pot-au-feu', name: 'Le Pot-au-feu Suprême', role: 'caid', family: 'passe', matter: 'legume', ingredient: 'Bouillon Suprême',
  kind: 'drum', w: 2.6, h: 1.8, color: '#3a3f45', top: '#5a6068', acc: [['chaine', '#e2b33c']],
  face: { brow: 'colere', mouth: 'dents', skinDark: '#101214' },
  extra: (s, b) => {
    // Bouillon, et tout ce qui dépasse : os à moelle, poireau, carottes.
    s.cyl(0.08, 2.5, 2.5, 12, { color: '#c08a3a', top: '#d9a85a', pos: [0, b.y1 - 0.05, 0], shade: 0 });
    s.cyl(1.2, 0.3, 0.3, 7, { color: '#efe6d2', pos: [-0.4, b.y1 + 0.5, 0.3], rot: [0.3, 0, 0.2] });
    s.cyl(1.4, 0.25, 0.25, 7, { color: '#e8efd8', top: '#4f8a2e', pos: [0.2, b.y1 + 0.6, -0.6], rot: [-0.3, 0, -0.15] });
    for (const z of [0.7, -0.1]) s.cyl(0.8, 0.22, 0.05, 6, { color: '#d9651a', top: '#f08a2a', pos: [-0.6, b.y1 + 0.3, z], rot: [0, 0, 0.6] });
    for (const z of [-1.4, 1.4]) s.box(0.3, 0.15, 0.25, { color: '#2a2e33', pos: [0, b.y1 - 0.3, z] }); // anses
  },
  limb: '#2a2e33', skin: '#4a4f55', flesh: '#c08a3a', juice: '#c08a3a', stain: 12, scale: 1.05, radius: 1.4, hp: 30,
});
