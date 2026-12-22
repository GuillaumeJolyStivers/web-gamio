// Région 2 : le boss, Le Bol Sans Fond, un ramen géant.

import { mk, shot } from './kit';
import type { V3 } from '../render/lowpoly';
import { puffs, strand, tube } from './izakaya-formes';

export const BOL_SANS_FOND = mk({
  id: 'bol-sans-fond', name: 'Le Bol Sans Fond', role: 'caid', family: 'comptoir', matter: 'viande', ingredient: 'Bouillon sans fond',
  kind: 'drum', w: 2.7, h: 1.9, color: '#a81c1c', top: '#d83428', acc: [],
  face: { brow: 'colere', mouth: 'dents', skinDark: '#1a0404', spread: 0.3 },
  extra: (s, b) => {
    // Bol laqué : lèvre évasée, frise, pied.
    s.cyl(0.34, 3.35, 2.75, 20, { color: '#b82020', top: '#e04030', pos: [0, b.y1 - 0.1, 0] });
    s.cyl(0.1, 3.42, 3.42, 20, { color: '#14100c', pos: [0, b.y1 + 0.1, 0], shade: 0 });
    s.cyl(0.12, 2.76, 2.76, 20, { color: '#f4ecd8', pos: [0, 0.36, 0], shade: 0 });
    s.cyl(0.24, 2.3, 2.3, 16, { color: '#7a1212', pos: [0, 0.06, 0] });
    // Bouillon.
    s.cyl(0.08, 3.2, 3.2, 20, { color: '#c88820', top: '#e8b040', pos: [0, b.y1 + 0.14, 0], shade: 0 });
    const top = b.y1 + 0.18;
    // Nouilles soulevées par des baguettes géantes.
    for (let i = 0; i < 6; i++) {
      const z = 0.3 + i * 0.13;
      strand(s, [[0.3, top, z - 0.3], [0.1, top + 0.55, z], [0.0, top + 1.5, z * 0.9 + 0.2]], 0.1, '#f0c838', '#ffe878');
    }
    for (const k of [0, 1]) tube(s, [-0.6, top + 1.35 + k * 0.3, -1.5], [0.15, top + 1.45 + k * 0.08, 1.45], 0.17, '#5a2a12', '#8a4a22', 0.11);
    // Deux œufs, du chashu, du nori dressé, du narutomaki.
    for (const [x, z] of [[0.75, -0.55], [0.35, -0.95]]) {
      s.ball(0.55, { color: '#f4ecd8', top: '#fffaf0', pos: [x, top + 0.06, z], scale: [1, 0.55, 0.85] });
      s.ball(0.28, { color: '#f08a10', top: '#ffc830', pos: [x + 0.04, top + 0.2, z], scale: [1, 0.6, 1] });
    }
    for (const [x, z] of [[-0.55, -0.9], [-0.85, -0.45]]) s.box(0.14, 0.95, 0.66, { color: '#0c1c14', top: '#1c3c2a', pos: [x, top + 0.35, z], rot: [z * 0.25, 0, 0.3] });
    for (const [x, z] of [[0.75, 0.95], [0.3, 1.15]]) {
      s.cyl(0.12, 0.75, 0.75, 12, { color: '#8a4420', top: '#d89068', pos: [x, top + 0.08, z], rot: [0, 0, 0.2] });
      s.cyl(0.13, 0.34, 0.34, 10, { color: '#fff0d8', pos: [x, top + 0.09, z], rot: [0, 0, 0.2], shade: 0 });
    }
    s.cyl(0.1, 0.55, 0.55, 12, { color: '#fffaf4', pos: [1.05, top + 0.12, 0.25], rot: [0, 0, -0.35], shade: 0 });
    s.cyl(0.11, 0.24, 0.24, 8, { color: '#e8508a', pos: [1.06, top + 0.13, 0.25], rot: [0, 0, -0.35], shade: 0 });
    // Filets de vapeur et débordements.
    for (const k of [-1, 1]) {
      puffs(s, [-0.9, top + 0.3, k * 1.35], k, 1.4);
      const drip: V3[] = [[1.3, b.y1 + 0.16, k * 0.95], [1.52, b.y1 - 0.05, k * 1.0], [1.4, b.y1 - 0.55, k * 1.02]];
      strand(s, drip, 0.13, '#e8b040');
    }
  },
  projectile: shot.pellet('#e8b040', 0.3),
  limb: '#7a1212', skin: '#c82828', flesh: '#e8b040', juice: '#e8b040', scale: 1.05, radius: 1.6, stain: 14, hp: 30,
});
