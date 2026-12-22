// Région 2, poste 3 : friture et braise (tempura, brochettes, riz, mochis et
// desserts).

import { mk, shield, shot, strip } from './kit';
import type { Shape, V3 } from '../render/lowpoly';
import { fin, puffs, strand, tube } from './izakaya-formes';

const L = 'legume' as const;
const V = 'viande' as const;
const P = 'patisserie' as const;

const PANURE = '#e8a830';
const DORE = '#f8d070';
const BOIS = '#d8b070';

/** Pique de bois qui traverse de bas en haut. */
function skewer(s: Shape, y0: number, y1: number, x = -0.02): void {
  tube(s, [x, y0, 0], [x, y1, 0], 0.07, '#a8824a', '#e8cc90');
  s.cyl(0.14, 0, 0.07, 6, { color: '#e8cc90', pos: [x, y1 + 0.07, 0] });
}

// --- 9. Friture : « La Grande Friture » ------------------------------------------

export const FRITURE = {
  sbire: mk({
    id: 'tempura-patate', name: 'Tempura de patate douce', role: 'sbire', family: 'friture', matter: P,
    kind: 'disc', w: 0.66, h: 0.66, d: 0.18, color: '#f8b818', top: '#ffd850', acc: [],
    extra: (s) => {
      // Tranche en biais : ovale dressé, chair jaune franche, peau violette bien large.
      const oval = (x: number, d: number, depth: number, color: string, top: string, tall: number) =>
        s.cyl(depth, d, d, 20, { color, top, pos: [x, 0.42, 0], rot: [0, 0, Math.PI / 2], scale: [tall, 1, 1], shade: 0.06 });
      oval(-0.05, 0.86, 0.14, '#7a1868', '#a83090', 1.22);
      oval(0.025, 0.66, 0.09, '#f0d068', '#fff0a8', 1.26);
      // Queue de la racine et quelques ailes de pâte à frire, irrégulières.
      s.cyl(0.26, 0, 0.2, 6, { color: '#8a2070', pos: [-0.06, 1.01, -0.05], rot: [-0.35, 0, 0] });
      for (const [y, z, a] of [[0.86, 0.3, 0.8], [0.3, 0.45, 1.9], [0.06, -0.3, -2.5], [0.62, -0.44, -1.4]]) {
        s.cyl(0.2, 0, 0.17, 4, { color: '#f4d890', top: '#fff0c0', pos: [-0.09, y, z], rot: [a, 0, 0], shade: 0 });
        s.ball(0.11, { color: '#f4d890', pos: [-0.09, y + 0.09, z * 0.92], shade: 0 });
      }
    },
    limb: '#8a5a1a', skin: '#e8a830', flesh: '#ffc840', juice: '#f0c050', hp: 3,
  }),
  rapide: mk({
    id: 'renkon', name: 'Renkon', role: 'rapide', family: 'friture', matter: L,
    kind: 'disc', w: 0.66, h: 0.66, d: 0.11, color: '#c89850', top: '#f0e0b8', acc: [],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      // Les trous de la racine de lotus, en couronne.
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.4;
        s.cyl(0.02, 0.12, 0.12, 8, { color: '#5a3814', pos: [b.front(0.3) + 0.004, 0.33 + Math.cos(a) * 0.24, Math.sin(a) * 0.24], rot: [0, 0, Math.PI / 2], shade: 0 });
        s.ball(0.17, { color: '#d8a860', pos: [-0.01, 0.33 + Math.cos(a + 0.39) * 0.32, Math.sin(a + 0.39) * 0.32], scale: [0.55, 1, 1] });
      }
    },
    limb: '#8a6a3a', skin: '#d8a860', flesh: '#f8ecc8', juice: '#e8d098', hp: 2,
  }),
  tireur: mk({
    id: 'kakiage', name: 'Kakiage', role: 'tireur', family: 'friture', matter: P,
    kind: 'ball', w: 0.7, h: 0.56, d: 0.66, color: '#d89428', top: '#f4c050', acc: [],
    face: { mouth: 'moue' },
    extra: (s) => {
      // Galette hérissée de bâtonnets de légumes.
      const cols = ['#e86a18', '#4f9a32', '#f4ecd0', '#e86a18', '#4f9a32', '#f4ecd0', '#e86a18'];
      cols.forEach((c, i) => {
        const a = -1.6 + i * 0.53;
        const from: V3 = [-0.1, 0.3, Math.sin(a) * 0.15];
        tube(s, from, [-0.18 + (i % 2) * 0.12, 0.3 + Math.cos(a) * 0.56, Math.sin(a) * 0.62], 0.085, c);
      });
      for (const [y, z] of [[0.1, 0.3], [0.1, -0.3], [0.48, 0.24], [0.48, -0.24]]) s.ball(0.2, { color: '#e8a830', top: DORE, pos: [0, y, z] });
    },
    projectile: (s) => {
      tube(s, [-0.14, -0.05, 0], [0.14, 0.05, 0], 0.07, '#e86a18');
      tube(s, [0, -0.1, 0.03], [0.04, 0.12, -0.03], 0.06, '#4f9a32');
    },
    limb: '#8a5a1a', skin: '#e8a830', flesh: '#f8d888', juice: '#e8b040', hp: 2,
  }),
  costaud: mk({
    id: 'tonkatsu', name: 'Tonkatsu', role: 'costaud', family: 'friture', matter: V,
    kind: 'slab', w: 1.3, h: 1.05, d: 0.45, color: '#b87018', top: '#e8a030', acc: [['chaine', '#e2b33c'], ['bandana', '#2a5a2a']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      // Le haut est tranché en lanières écartées, coupe vers la salle : croûte, chair
      // pâle et cœur rosé.
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 0.27;
        const y = b.y1 + 0.2 - Math.abs(i - 2) * 0.08;
        const rx = (i - 2) * 0.16;
        const at = (x: number, h: number): V3 => [x, y + Math.cos(rx) * h, z + Math.sin(rx) * h];
        s.rbox(0.3, 0.48, 0.23, 0.06, { color: '#b86818', top: DORE, pos: at(-0.06, 0), rot: [rx, 0, 0] });
        s.box(0.03, 0.4, 0.17, { color: '#fbe8d0', pos: at(0.095, 0), rot: [rx, 0, 0], shade: 0 });
        s.box(0.035, 0.24, 0.07, { color: '#e87880', pos: at(0.1, -0.02), rot: [rx, 0, 0], shade: 0 });
      }
      // Grumeaux de panure sur les bords.
      for (let i = 0; i < 16; i++) {
        const y = 0.12 + ((i * 7) % 9) * 0.1;
        const z = (i % 2 ? 1 : -1) * (0.52 + ((i * 3) % 4) * 0.045);
        s.ball(0.14, { color: '#c88020', top: DORE, pos: [b.front(y) - 0.03, y, z], shade: 0.1 });
      }
      // Sauce brune en zigzag sous le menton et lit de chou émincé.
      strand(s, [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5].map((z, i): V3 => [b.front(0.2) + 0.025, i % 2 ? 0.3 : 0.14, z]), 0.085, '#3a1608');
      for (let i = 0; i < 18; i++) {
        const z = -0.72 + i * 0.085;
        strand(s, [[0.16 + (i % 3) * 0.08, -0.04, z], [0.24 + (i % 2) * 0.1, 0.12 + (i % 4) * 0.02, z + (i % 2 ? 0.1 : -0.1)]], 0.045, '#b8dc80', '#e8f8c0');
      }
    },
    limb: '#6a3a10', radius: 0.62, skin: '#c88020', flesh: '#f4dcc0', juice: '#a86830', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'tentsuyu', name: 'Bol de tentsuyu', role: 'soutien', family: 'friture', matter: L,
    kind: 'drum', w: 0.74, h: 0.56, color: '#e8e4d8', top: '#f8f4ec', acc: [],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      s.cyl(0.07, 0.86, 0.8, 14, { color: '#3a5a8a', pos: [0, b.y1, 0], shade: 0 });
      s.cyl(0.04, 0.74, 0.74, 14, { color: '#8a4a10', top: '#b86a20', pos: [0, b.y1 + 0.04, 0], shade: 0 });
      // Petite montagne de radis râpé et gingembre.
      s.cyl(0.34, 0.06, 0.42, 9, { color: '#f4f4ee', top: '#ffffff', pos: [-0.06, b.y1 + 0.2, 0] });
      s.ball(0.14, { color: '#e0b040', pos: [-0.04, b.y1 + 0.4, 0] });
      s.cyl(0.06, 0.4, 0.34, 10, { color: '#3a5a8a', pos: [0, 0.03, 0], shade: 0 });
    },
    offhand: shield('#3a5a8a', '#e8e4d8'), limb: '#3a5a8a',
    skin: '#e8e4d8', flesh: '#b86a20', juice: '#8a4a10', hp: 4,
  }),
  caid: mk({
    id: 'duc-croustillant', name: 'Le Duc Croustillant', role: 'caid', family: 'friture', matter: P, ingredient: 'Croûte du Duc',
    kind: 'long', w: 1.3, h: 2.2, color: '#d88c1c', top: '#f4bc44', acc: [['chaine', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      // Crevette tempura géante : armure hérissée, queue rouge en panache.
      for (let i = 0; i < 9; i++) {
        const y = 0.18 + i * 0.26;
        for (const k of [-1, 1]) {
          s.ball(0.42 - (i % 2) * 0.08, { color: PANURE, top: DORE, pos: [-0.05 - (i % 3) * 0.08, y, k * (0.66 + (i % 2) * 0.05)] });
          s.ball(0.17, { color: DORE, pos: [0, y + 0.14, k * (0.86 + (i % 2) * 0.06)], shade: 0 });
        }
      }
      s.ball(1.25, { color: PANURE, top: DORE, pos: [-0.12, b.y1, 0], scale: [0.9, 0.55, 1] });
      s.ball(0.4, { color: '#e86040', pos: [-0.1, b.y1 + 0.38, 0] });
      for (const k of [-1, 0, 1]) fin(s, [[-0.08, 0], [0.08, 0], [0.3, 0.62], [0, 0.78], [-0.3, 0.62]], [-0.1, b.y1 + 0.42, k * 0.2], '#c8281a', '#f87850', k * 0.55);
      // Col et boutons de duc.
      for (const y of [0.62, 0.42, 0.22]) s.ball(0.14, { color: '#e2b33c', top: '#f6dc7a', pos: [b.front(y) + 0.02, y, 0], shade: 0 });
    },
    limb: '#8a5010', skin: '#e8a830', flesh: '#ffe0d0', juice: '#f0a860', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
  }),
};

// --- 10. Brochettes : « Les Piques » ---------------------------------------------

export const PIQUES = {
  sbire: mk({
    id: 'negima', name: 'Negima', role: 'sbire', family: 'piques', matter: V,
    kind: 'stick', w: 0.34, h: 0.9, d: 0.36, color: '#a85a20', top: '#c87830', acc: [],
    extra: (s, b) => {
      // Alternance poulet laqué / poireau, sur sa pique.
      for (const y of [0.34, 0.83]) {
        for (const k of [-1, 1]) s.cyl(0.22, 0.28, 0.28, 10, { color: '#f4f4dc', top: '#6aa832', pos: [0.02, y, k * 0.24], rot: [Math.PI / 2, 0, 0], shade: 0 });
      }
      for (const y of [0.09, 0.59]) s.rbox(0.38, 0.22, 0.5, 0.09, { color: '#8a4416', top: '#c87830', pos: [0.01, y, 0] });
      skewer(s, -0.15, b.y1 + 0.28);
    },
    limb: '#5a2a0c', skin: '#a85a20', flesh: '#f0d0a8', juice: '#8a4a14', hp: 3,
  }),
  rapide: mk({
    id: 'tsukune', name: 'Tsukune', role: 'rapide', family: 'piques', matter: V,
    kind: 'long', w: 0.38, h: 0.56, color: '#7a3010', top: '#a84a1c', acc: [],
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#1a0800' },
    extra: (s, b) => {
      // Boulette allongée laquée, coiffée d'un jaune d'œuf.
      s.ball(0.42, { color: '#8a3814', top: '#b05824', pos: [0, b.y1, 0], scale: [1, 0.7, 1] });
      s.ball(0.42, { color: '#7a3010', pos: [0, 0.03, 0], scale: [1, 0.7, 1] });
      s.ball(0.26, { color: '#f89010', top: '#ffd030', pos: [0.02, b.y1 + 0.2, 0], shade: 0 });
      skewer(s, -0.2, b.y1 + 0.42, -0.08);
    },
    limb: '#4a1c08', skin: '#8a3814', flesh: '#d89870', juice: '#ffb020', hp: 2,
  }),
  tireur: mk({
    id: 'ginnan', name: 'Ginnan', role: 'tireur', family: 'piques', matter: L,
    kind: 'ball', w: 0.54, h: 0.56, color: '#b8c030', top: '#e8e860', acc: [],
    face: { mouth: 'moue' },
    extra: (s) => {
      // Trois noix de ginkgo enfilées.
      for (const y of [0.8, 1.14]) {
        s.ball(0.34, { color: '#a8b828', top: '#e0e058', pos: [-0.03, y, 0], scale: [1, 1.1, 1] });
        s.ball(0.07, { color: '#f8f8c0', pos: [0.13, y + 0.07, -0.07], shade: 0 });
      }
      skewer(s, -0.15, 1.45, -0.1);
    },
    projectile: shot.pellet('#d8e048', 0.16), limb: '#6a7018', radius: 0.3,
    skin: '#c8d038', flesh: '#f0f090', juice: '#d0d850', hp: 2,
  }),
  costaud: mk({
    id: 'mais-grille', name: 'Maïs grillé', role: 'costaud', family: 'piques', matter: L,
    kind: 'long', w: 0.85, h: 1.5, color: '#e8b018', top: '#ffd838', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s) => {
      // Grains en rangs (hors du visage), feuilles rabattues.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const front = Math.cos(a) > 0.55;
        for (let j = 0; j < 9; j++) {
          const y = 0.1 + j * 0.17;
          if (front && y > 0.5 && y < 1.2) continue;
          s.ball(0.17, { color: (i + j) % 7 === 0 ? '#8a4a10' : '#f0c020', top: '#ffe060', pos: [Math.cos(a) * 0.4, y, Math.sin(a) * 0.4] });
        }
      }
      for (const k of [-1, 1]) fin(s, [[0, 0], [k * 0.3, 0], [k * 0.62, 0.95], [k * 0.18, 0.55]], [-0.05, 0.02, k * 0.28], '#6a9a2a', '#a8c858');
      tube(s, [0, -0.3, 0], [0, 0.05, 0], 0.16, '#d8c080');
    },
    limb: '#7a5a10', skin: '#f0c020', flesh: '#fff0a0', juice: '#f8e060', leaf: '#6a9a2a', stain: 4, hp: 7,
  }),
  soutien: mk({
    id: 'pot-tare', name: 'Pot de tare', role: 'soutien', family: 'piques', matter: L,
    kind: 'drum', w: 0.66, h: 0.72, color: '#4a2a1c', top: '#6a3a24', acc: [['bandeau', '#f4f1e8']],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#e8c8a0' },
    extra: (s, b) => {
      s.cyl(0.08, 0.76, 0.72, 12, { color: '#8a5030', pos: [0, b.y1, 0], shade: 0 });
      s.cyl(0.04, 0.62, 0.62, 12, { color: '#2a0e04', top: '#5a2408', pos: [0, b.y1 + 0.04, 0], shade: 0 });
      // Pinceau planté dans la sauce.
      tube(s, [-0.1, b.y1, 0.05], [-0.22, b.y1 + 0.55, 0.3], 0.09, BOIS);
      s.box(0.1, 0.18, 0.24, { color: '#f4ecd0', pos: [-0.24, b.y1 + 0.66, 0.35], rot: [0.45, 0, 0] });
      strand(s, [[0.24, b.y1 + 0.02, -0.2], [0.33, b.y1 - 0.16, -0.22]], 0.11, '#5a2408');
    },
    offhand: (s) => {
      // Éventail à braises.
      tube(s, [0.14, -0.34, 0], [0.14, -0.04, 0], 0.07, BOIS);
      s.cyl(0.05, 0.64, 0.64, 14, { color: '#f4ecd8', pos: [0.14, 0.24, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) tube(s, [0.18, -0.02, 0], [0.18, -0.02 + Math.cos(a) * 0.52, Math.sin(a) * 0.3], 0.03, '#c8321f');
    },
    limb: '#3a1c10', skin: '#6a3a24', flesh: '#8a4a14', juice: '#5a2408', hp: 4,
  }),
  caid: mk({
    id: 'pere-binchotan', name: 'Le Père Binchotan', role: 'caid', family: 'piques', matter: V, ingredient: 'Braise du Père Binchotan',
    kind: 'long', w: 1.4, h: 2.4, color: '#1c1c20', top: '#3a3a40', acc: [['chaine', '#e2b33c']],
    face: { brow: 'colere', mouth: 'dents', skinDark: '#ff8a2a' },
    extra: (s, b) => {
      // Bûche de charbon blanc : fissures incandescentes, cendre, flammèches et brochettes en épées.
      for (const [y, z, r] of [[0.3, 0.3, 0.6], [0.48, 0.0, -0.5], [0.25, -0.34, -0.3], [2.0, 0.25, -0.7], [2.15, -0.28, 0.5]]) {
        s.box(0.04, 0.36, 0.06, { color: '#ff6a10', top: '#ffd040', pos: [b.surf(y, z) + 0.02, y, z], rot: [r, 0, 0], shade: 0 });
      }
      s.cyl(0.1, 0.86, 1.2, 10, { color: '#c8c4bc', top: '#e8e4dc', pos: [0, b.y1 + 0.1, 0], shade: 0 });
      for (const [z, h] of [[-0.3, 0.5], [0.0, 0.85], [0.32, 0.55]]) {
        s.cyl(h, 0, 0.36, 7, { color: '#ff5a10', top: '#ffd838', pos: [0, b.y1 + 0.14 + h / 2, z], rot: [z * 0.5, 0, 0], shade: 0 });
      }
      for (const k of [-1, 1]) {
        tube(s, [-0.45, 0.4, k * 0.2], [-0.45, 3.0, k * 1.45], 0.11, '#c8a060');
        for (const u of [0.74, 0.88]) s.rbox(0.34, 0.3, 0.34, 0.1, { color: '#8a3a10', top: '#c86a28', pos: [-0.45, 0.4 + 2.6 * u, k * (0.2 + 1.25 * u)], rot: [k * 0.45, 0, 0] });
      }
    },
    limb: '#14141a', skin: '#2a2a30', flesh: '#ff8a2a', juice: '#ff9a30', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
  }),
};

// --- 11. Riz : « Les Grains de Folie » -------------------------------------------

/** Triangle d'onigiri arrondi (w de large, h de haut, t d'épaisseur). */
function triangle(s: Shape, w: number, h: number, t: number, color: string, top: string): void {
  const r = w * 0.17;
  const corners: [number, number][] = [[-w / 2 + r, r], [w / 2 - r, r], [0, h - r]];
  s.extrude([[-w / 2 + r, 0], [w / 2 - r, 0], [w / 2, r * 1.2], [r * 0.8, h - r * 0.3], [-r * 0.8, h - r * 0.3], [-w / 2, r * 1.2]], t, { color, top, rot: [0, Math.PI / 2, 0], shade: 0.15 });
  for (const [z, y] of corners) s.ball(r * 2, { color, top, pos: [0, y, z], scale: [t / (r * 2), 1, 1] });
}

export const RIZ = {
  sbire: mk({
    id: 'onigiri', name: 'Onigiri', role: 'sbire', family: 'riz', matter: P,
    kind: 'stick', w: 0.3, h: 0.82, d: 0.04, color: '#f4f2e8', acc: [],
    face: { x: 0.165 },
    extra: (s) => {
      triangle(s, 0.84, 0.86, 0.3, '#e8e6dc', '#ffffff');
      s.box(0.34, 0.26, 0.4, { color: '#10241a', top: '#1c3c2a', pos: [0.005, 0.1, 0], shade: 0 });
    },
    limb: '#6a6a58', radius: 0.36, skin: '#f8f6ee', flesh: '#ffffff', juice: '#f0eee0', hp: 3,
  }),
  rapide: mk({
    id: 'maki', name: 'Maki', role: 'rapide', family: 'riz', matter: P,
    kind: 'drum', w: 0.52, h: 0.46, color: '#10241a', top: '#1c3c2a', acc: [],
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#8ab89a' },
    extra: (s, b) => {
      // Tranche vue de dessus : riz et cœur de poisson et concombre.
      s.cyl(0.14, 0.48, 0.48, 14, { color: '#f4f2e8', top: '#ffffff', pos: [0, b.y1 + 0.03, 0], shade: 0 });
      s.box(0.18, 0.14, 0.16, { color: '#f26a30', pos: [0, b.y1 + 0.13, -0.05], shade: 0 });
      s.box(0.13, 0.17, 0.11, { color: '#7ab83a', pos: [0.02, b.y1 + 0.13, 0.11], shade: 0 });
    },
    limb: '#10241a', skin: '#14301f', flesh: '#ffffff', juice: '#f26a30', hp: 2,
  }),
  tireur: mk({
    id: 'senbei', name: 'Senbei', role: 'tireur', family: 'riz', matter: P,
    kind: 'disc', w: 0.82, h: 0.82, d: 0.1, color: '#b86a20', top: '#d89038', acc: [],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      // Galette craquelée, bande de nori en travers du bas.
      for (const [y, z, r] of [[0.68, 0.2, 0.7], [0.72, -0.14, -0.4], [0.56, 0.3, -0.9], [0.5, -0.3, 0.5]]) {
        s.box(0.02, 0.14, 0.028, { color: '#7a3a08', pos: [b.front(y) + 0.004, y, z], rot: [r, 0, 0], shade: 0 });
      }
      s.box(0.15, 0.24, 0.42, { color: '#10241a', top: '#1c3c2a', pos: [0.015, 0.11, 0], shade: 0 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        s.ball(0.12, { color: '#a85a18', pos: [0, 0.41 + Math.cos(a) * 0.4, Math.sin(a) * 0.4], scale: [0.65, 1, 1] });
      }
    },
    projectile: (s) => s.cyl(0.06, 0.3, 0.3, 9, { color: '#c87828', top: '#e8a048', rot: [0, 0, Math.PI / 2] }),
    limb: '#6a3a10', skin: '#c87828', flesh: '#f8e0b0', juice: '#d89038', hp: 2,
  }),
  costaud: mk({
    id: 'yaki-onigiri', name: 'Yaki onigiri', role: 'costaud', family: 'riz', matter: P,
    kind: 'stick', w: 0.55, h: 1.4, d: 0.05, color: '#c88838', acc: [['chaine', '#e2b33c'], ['bandana', '#8a1a1a']],
    face: { x: 0.29, y: 0.86, size: 1.6, spread: 0.14, mouth: 'dents' },
    extra: (s) => {
      // Gros triangle laqué à la sauce et marqué par le gril.
      triangle(s, 1.65, 1.62, 0.55, '#b87028', '#eab860');
      for (const k of [-1, 1]) {
        s.box(0.03, 0.06, 0.55, { color: '#5a2a08', pos: [0.28, 0.2 + (k > 0 ? 0.2 : 0), 0], rot: [0.12, 0, 0], shade: 0 });
        s.box(0.03, 0.34, 0.06, { color: '#6a3208', pos: [0.28, 0.6, k * 0.52], rot: [-k * 0.55, 0, 0], shade: 0 });
      }
    },
    limb: '#6a3a10', radius: 0.7, skin: '#c87c30', flesh: '#fff4e0', juice: '#a86018', stain: 5, hp: 7,
  }),
  soutien: mk({
    id: 'ochazuke', name: 'Ochazuke', role: 'soutien', family: 'riz', matter: L,
    kind: 'drum', w: 0.76, h: 0.54, color: '#2a4a6a', top: '#3a6a90', acc: [],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      // Bol de riz au thé : dôme de riz, nori, prune, et de la vapeur.
      s.cyl(0.07, 0.86, 0.82, 14, { color: '#e8e4d8', pos: [0, b.y1, 0], shade: 0 });
      s.cyl(0.03, 0.74, 0.74, 14, { color: '#a8a838', pos: [0, b.y1 + 0.04, 0], shade: 0 });
      s.ball(0.56, { color: '#f0eee0', top: '#ffffff', pos: [0, b.y1 + 0.06, 0], scale: [1, 0.75, 1] });
      s.ball(0.15, { color: '#c82a40', pos: [0, b.y1 + 0.32, 0] });
      for (const [z, r] of [[-0.14, -0.7], [0.15, 0.7]]) s.box(0.04, 0.06, 0.24, { color: '#10241a', pos: [0.04, b.y1 + 0.24, z], rot: [r, 0, 0], shade: 0 });
      for (const k of [-1, 1]) puffs(s, [-0.2, b.y1 + 0.35, k * 0.22], k, 0.5);
    },
    offhand: shield('#2a4a6a', '#e8e4d8'), limb: '#2a4a6a',
    skin: '#3a6a90', flesh: '#ffffff', juice: '#b8b848', hp: 4,
  }),
  caid: mk({
    id: 'maman-kamameshi', name: 'Maman Kamameshi', role: 'caid', family: 'riz', matter: P, ingredient: 'Croûte de Maman Kamameshi',
    kind: 'ball', w: 2.2, h: 1.95, color: '#2a2a30', top: '#4a4a54', acc: [['foulard', '#c8321f']],
    face: { brow: 'colere', mouth: 'cri', skinDark: '#c8c8d0' },
    extra: (s, b) => {
      // Marmite en fonte : collerette, couvercle de bois soulevé par la vapeur.
      s.cyl(0.14, 2.75, 2.75, 16, { color: '#1c1c22', top: '#5a5a64', pos: [0, 0.34, 0], shade: 0 });
      s.cyl(0.14, 1.9, 1.85, 16, { color: '#3a3a44', pos: [0, b.y1 - 0.18, 0], shade: 0 });
      s.ball(1.6, { color: '#f0eee0', top: '#ffffff', pos: [-0.1, b.y1 - 0.08, 0], scale: [1, 0.36, 1] });
      for (const [x, z, c] of [[0.4, 0.3, '#e86a18'], [0.35, -0.4, '#4f9a32'], [0.55, 0, '#7a4a20'], [-0.2, 0.5, '#e86a18']] as const) s.ball(0.24, { color: c, pos: [x, b.y1 + 0.18, z] });
      s.cyl(0.2, 1.95, 1.95, 16, { color: '#a8702c', top: '#d89c50', pos: [-0.25, b.y1 + 0.55, 0], rot: [0, 0, 0.2] });
      s.box(0.3, 0.18, 1.0, { color: '#8a5618', pos: [-0.3, b.y1 + 0.75, 0], rot: [0, 0, 0.2] });
      for (const k of [-1, 1]) puffs(s, [0.2, b.y1 + 0.1, k * 1.15], k, 1.3);
    },
    limb: '#1c1c22', skin: '#3a3a44', flesh: '#fff4e0', juice: '#d8b868', scale: 1.2, radius: 1.3, stain: 8, hp: 14,
  }),
};

// --- 12. Mochis et desserts : « Les Douceurs Amères » ----------------------------

export const DOUCEURS = {
  sbire: mk({
    id: 'dango', name: 'Dango', role: 'sbire', family: 'douceurs', matter: P,
    kind: 'ball', w: 0.46, h: 0.44, color: '#f0eee4', top: '#ffffff', acc: [],
    extra: (s) => {
      // Trois boules en brochette : vert, blanc (visage), rose au sommet.
      s.ball(0.42, { color: '#e87898', top: '#ffa8c0', pos: [-0.02, 0.62, 0] });
      s.ball(0.4, { color: '#6a9a38', top: '#a8cc68', pos: [-0.02, -0.08, 0] });
      skewer(s, -0.3, 0.95, -0.06);
    },
    limb: '#6a5a3a', skin: '#f4f0e4', flesh: '#fffaf0', juice: '#f0a0b8', hp: 3,
  }),
  rapide: mk({
    id: 'warabimochi', name: 'Warabimochi', role: 'rapide', family: 'douceurs', matter: P,
    kind: 'stick', w: 0.4, h: 0.44, d: 0.48, color: '#8a7a50', top: '#b8a878', acc: [],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      // Cube tremblant poudré de farine de soja grillée, avec ses voisins.
      s.box(0.42, 0.1, 0.5, { color: '#d8a850', top: '#f0cc78', pos: [0, b.y1 + 0.03, 0], shade: 0 });
      for (const [y, z] of [[b.y1 + 0.2, 0.14], [0.08, -0.36], [0.07, 0.36]]) {
        s.rbox(0.24, 0.22, 0.24, 0.07, { color: '#9a8a60', pos: [-0.08, y, z], rot: [z, 0, 0] });
        s.box(0.25, 0.06, 0.25, { color: '#f0cc78', pos: [-0.08, y + 0.1, z], rot: [z, 0, 0], shade: 0 });
      }
    },
    limb: '#6a5a30', skin: '#c8a860', flesh: '#d8cca0', juice: '#e8c060', hp: 2,
  }),
  tireur: mk({
    id: 'taiyaki', name: 'Taiyaki', role: 'tireur', family: 'douceurs', matter: P,
    kind: 'ball', w: 0.66, h: 0.86, d: 0.3, color: '#c87820', top: '#eaa840', acc: [],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      // Gâteau en forme de poisson : queue, nageoires et écailles en relief.
      for (const k of [-1, 1]) {
        fin(s, [[0, 0], [k * 0.38, 0.38], [k * 0.08, 0.32]], [-0.02, b.y1 - 0.06, 0], '#c87820', '#eaa840', 0, 0.14);
        fin(s, [[0, 0.14], [k * 0.3, 0.02], [k * 0.18, -0.18], [0, -0.1]], [-0.03, 0.34, k * 0.28], '#b86a18', '#d89030', 0, 0.1);
      }
      for (const [y, z] of [[0.14, -0.1], [0.14, 0.1], [0.24, 0]]) s.ball(0.13, { color: '#a85a10', pos: [b.surf(y, z) - 0.012, y, z], scale: [0.25, 0.7, 1], shade: 0 });
    },
    projectile: shot.pellet('#7a1c24', 0.17), limb: '#7a4a10',
    skin: '#d8902c', flesh: '#f4d898', juice: '#7a1c24', hp: 2,
  }),
  costaud: mk({
    id: 'dorayaki', name: 'Dorayaki', role: 'costaud', family: 'douceurs', matter: P,
    kind: 'disc', w: 1.45, h: 1.45, d: 0.5, color: '#8a4a14', top: '#c87c28', acc: [['chaine', '#e2b33c'], ['bandana', '#1d1d1f']],
    face: { mouth: 'dents' },
    extra: (s) => {
      // Deux galettes et la couche de haricot rouge entre elles.
      s.cyl(0.14, 1.52, 1.52, 16, { color: '#5a1420', top: '#8a2430', pos: [-0.02, 0.72, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
      s.cyl(0.2, 1.42, 1.42, 16, { color: '#8a4a14', top: '#c87c28', pos: [-0.2, 0.72, 0], rot: [0, 0, Math.PI / 2] });
    },
    limb: '#5a300c', skin: '#a8621c', flesh: '#f4d898', juice: '#8a2430', stain: 5, hp: 7,
  }),
  soutien: mk({
    id: 'glace-matcha', name: 'Glace matcha', role: 'soutien', family: 'douceurs', matter: P,
    kind: 'drum', w: 0.62, h: 0.56, color: '#2a2a30', top: '#4a4a54', acc: [],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#e8e8d8' },
    extra: (s, b) => {
      // Coupe et deux boules vertes, biscuit planté.
      s.cyl(0.07, 0.74, 0.68, 12, { color: '#c8ccd4', pos: [0, b.y1, 0], shade: 0 });
      s.ball(0.68, { color: '#5a8a28', top: '#9ac050', pos: [0, b.y1 + 0.18, 0] });
      s.ball(0.42, { color: '#6a9a30', top: '#a8cc60', pos: [0.02, b.y1 + 0.58, 0.08] });
      s.box(0.07, 0.5, 0.26, { color: '#d8a860', top: '#f0d090', pos: [-0.16, b.y1 + 0.66, -0.2], rot: [-0.45, 0, 0] });
    },
    offhand: shield('#5a8a28', '#d8e8b0'), limb: '#2a2a30',
    skin: '#7aa838', flesh: '#c0dc80', juice: '#9ac050', hp: 4,
  }),
  caid: mk({
    id: 'dame-daifuku', name: 'Dame Daifuku', role: 'caid', family: 'douceurs', matter: P, ingredient: 'Haricot de Dame Daifuku',
    kind: 'dome', w: 2.3, h: 2.1, color: '#e8d0d4', top: '#fdeef0', acc: [['boucle', '#e2b33c'], ['noeud', '#8a1a40']],
    face: { brow: 'sournois', mouth: 'rictus', shades: true },
    extra: (s, b) => {
      // Mochi géant couronné d'une fraise, mochi qui coule à ses pieds.
      s.cyl(0.75, 0.04, 0.78, 10, { color: '#c8102a', top: '#f0344a', pos: [-0.05, b.y1 + 0.5, 0] });
      s.ball(0.78, { color: '#b80e24', top: '#e82a40', pos: [-0.05, b.y1 + 0.16, 0], scale: [1, 0.55, 1] });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        s.ball(0.07, { color: '#ffe070', pos: [-0.05 + Math.cos(a) * 0.32, b.y1 + 0.38, Math.sin(a) * 0.32], shade: 0 });
        s.box(0.38, 0.04, 0.13, { color: '#3f8a2a', pos: [-0.05 + Math.cos(a) * 0.22, b.y1 - 0.02, Math.sin(a) * 0.22], rot: [0, -a, -0.2], shade: 0 });
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        s.ball(0.55, { color: '#e8d0d4', top: '#fdeef0', pos: [Math.cos(a) * 1.08, 0.08, Math.sin(a) * 1.08], scale: [1, 0.45, 1] });
      }
      for (const z of [-0.75, 0.75]) strip(s, b, z, 0.3, 0.75, 0.07, '#d8a0ac');
    },
    limb: '#8a4a5a', skin: '#f4e0e4', flesh: '#8a2430', juice: '#e8b0c0', scale: 1.2, radius: 1.25, stain: 8, hp: 14,
  }),
};
