// Région 2, poste 2 : les bouillons (nouilles, tofu et soja, champignons,
// raviolis et garnitures).

import { mk, shield, shot, type Body } from './kit';
import type { Shape, V3 } from '../render/lowpoly';
import { dots, fin, strand, tube } from './izakaya-formes';

const L = 'legume' as const;
const V = 'viande' as const;
const P = 'patisserie' as const;

/** Chevelure de nouilles qui retombe sur les côtés et derrière le visage. */
function mop(s: Shape, b: Body, r: number, d: number, color: string, top: string, drop = 0.25, n = 9): void {
  for (let i = 0; i < n; i++) {
    const a = 0.95 + (i / (n - 1)) * (Math.PI * 2 - 1.9);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const wob = i % 2 ? 1.12 : 0.96;
    strand(s, [[x * 0.2, b.y1 + d, z * 0.2], [x * 0.95, b.y1 + d * 0.5, z * 0.95], [x * wob * 1.12, b.h * 0.62, z * wob * 1.12], [x * 1.02, b.h * drop, z * 1.02]], d, color, top);
  }
}

/** Boucle de nouille au sommet. */
function loop(s: Shape, c: V3, r: number, d: number, color: string, top: string): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    pts.push([c[0], c[1] + Math.sin(a) * r * 0.75, c[2] + Math.cos(a) * r]);
  }
  strand(s, pts, d, color, top);
}

/** Anneau de fil horizontal. */
function ring(s: Shape, y: number, r: number, d: number): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    pts.push([Math.cos(a) * r, y + Math.sin(a) * 0.025, Math.sin(a) * r]);
  }
  strand(s, pts, d, '#d8ece8', '#ffffff');
}

// --- 5. Nouilles : « Les Fils Emmêlés » ------------------------------------------

export const NOUILLES = {
  sbire: mk({
    id: 'udon', name: 'Udon', role: 'sbire', family: 'nouilles', matter: P,
    kind: 'dome', w: 0.56, h: 0.66, color: '#e8dcc0', top: '#fffaf0', acc: [['bandeau', '#22408a']],
    extra: (s, b) => {
      mop(s, b, 0.34, 0.12, '#f0e8d0', '#fffdf4', 0.08);
      loop(s, [0, b.y1 + 0.18, 0.1], 0.17, 0.11, '#f0e8d0', '#fffdf4');
    },
    limb: '#8a7a5a', skin: '#f4ecd8', flesh: '#fffaf0', juice: '#e8d8a8', hp: 3,
  }),
  rapide: mk({
    id: 'soba', name: 'Soba', role: 'rapide', family: 'nouilles', matter: P,
    kind: 'drum', w: 0.34, h: 0.7, color: '#6a5a4a', top: '#9a8a70', acc: [],
    face: { brow: 'sournois', mouth: 'dents', skinDark: '#1a1008' },
    extra: (s, b) => {
      // Botte droite liée d'un ruban, pointes en épis.
      for (let i = 0; i < 11; i++) {
        const a = i * 0.571;
        const x = Math.cos(a) * 0.13;
        const z = Math.sin(a) * 0.13;
        tube(s, [x, b.y1 - 0.05, z], [x * 2.6, b.y1 + 0.34 + (i % 3) * 0.07, z * 2.6], 0.05, '#7a6a54', '#b0a084');
      }
      s.cyl(0.1, b.w * 1.1, b.w * 1.1, 10, { color: '#c8321f', pos: [0, 0.16, 0], shade: 0 });
    },
    limb: '#4a3a2a', skin: '#8a7a62', flesh: '#c8bca0', juice: '#a89878', hp: 2,
  }),
  tireur: mk({
    id: 'ramen-frise', name: 'Ramen frisé', role: 'tireur', family: 'nouilles', matter: P,
    kind: 'stick', w: 0.4, h: 0.72, d: 0.6, color: '#e8b830', top: '#ffdc60', acc: [],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      // Bloc frisé : ondulations bien visibles sur les côtés et le dessus.
      for (const z of [-0.36, 0.36]) {
        const pts: V3[] = [];
        for (let i = 0; i <= 8; i++) pts.push([0.05, b.y1 - i * 0.09, z + (i % 2 ? 0.08 : -0.02) * Math.sign(z)]);
        strand(s, pts, 0.1, '#f0c838', '#ffe878');
      }
      for (const x of [0.1, -0.12]) {
        const pts: V3[] = [];
        for (let i = 0; i <= 10; i++) pts.push([x, b.y1 + (i % 2 ? 0.16 : 0.03), -0.36 + i * 0.072]);
        strand(s, pts, 0.085, '#f0c838', '#ffe878');
      }
    },
    projectile: (s) => strand(s, [[-0.2, 0, 0], [-0.1, 0.09, 0], [0, -0.05, 0.05], [0.1, 0.08, 0], [0.2, 0, -0.04]], 0.055, '#f0c838', '#ffe878'),
    limb: '#8a6a18', skin: '#f0c838', flesh: '#fff0b0', juice: '#e8c860', hp: 2,
  }),
  costaud: mk({
    id: 'nabeyaki', name: 'Nabeyaki udon', role: 'costaud', family: 'nouilles', matter: P,
    kind: 'drum', w: 1.3, h: 0.95, color: '#3a2a26', top: '#6a4a3a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents', skinDark: '#120a08' },
    extra: (s, b) => {
      // Marmite en terre : lèvre, anses, udon et tempura qui débordent.
      s.cyl(0.12, 1.48, 1.42, 16, { color: '#7a5a44', top: '#a87a58', pos: [0, b.y1, 0], shade: 0.1 });
      for (const k of [-1, 1]) s.rbox(0.3, 0.16, 0.26, 0.07, { color: '#6a4a3a', pos: [0, b.y1 - 0.18, k * 0.76] });
      for (let i = 0; i < 5; i++) loop(s, [-0.25 + (i % 2) * 0.4, b.y1 + 0.18 + (i % 3) * 0.08, -0.44 + i * 0.22], 0.2, 0.11, '#f0e8d0', '#fffdf4');
      strand(s, [[-0.2, b.y1, -0.2], [-0.45, b.y1 + 0.65, -0.35]], 0.3, '#e8a840', '#f4c868');
      fin(s, [[0, 0], [0.18, 0.22], [-0.18, 0.22]], [-0.47, b.y1 + 0.72, -0.36], '#d8481a');
      s.ball(0.34, { color: '#ffd030', top: '#fff0a0', pos: [0.2, b.y1 + 0.12, 0.34], scale: [1, 0.6, 1] });
    },
    limb: '#3a2a26', skin: '#6a4a3a', flesh: '#f4ecd8', juice: '#c89048', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'shirataki', name: 'Nœud de shirataki', role: 'soutien', family: 'nouilles', matter: L,
    kind: 'drum', w: 0.56, h: 0.66, color: '#b8ccc8', top: '#e8f6f4', acc: [],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      // Corps en fils enroulés (anneaux empilés), sous le visage et au-dessus.
      for (const y of [0.04, 0.13, 0.55, 0.64]) ring(s, y, 0.29, 0.1);
      // Grand nœud plat au sommet : deux boucles dressées face à la salle et un lien.
      for (const k of [-1, 1]) {
        loop(s, [0, b.y1 + 0.24, k * 0.24], 0.23, 0.13, '#d8ece8', '#ffffff');
        strand(s, [[0.05, b.y1 + 0.08, k * 0.04], [0.14, b.y1 - 0.03, k * 0.3], [0.1, b.y1 + 0.02, k * 0.5]], 0.11, '#d8ece8', '#ffffff');
      }
      s.ball(0.24, { color: '#2e8a7a', top: '#5ac0a8', pos: [0.02, b.y1 + 0.16, 0] });
    },
    offhand: (s) => {
      for (let i = 0; i < 3; i++) {
        const r = 0.32 - i * 0.1;
        const pts: V3[] = [];
        for (let j = 0; j <= 10; j++) pts.push([0.14 + i * 0.015, 0.05 + Math.sin((j / 10) * Math.PI * 2) * r, Math.cos((j / 10) * Math.PI * 2) * r]);
        strand(s, pts, 0.07, '#d8e0dc', '#f8fffc');
      }
    },
    limb: '#c8dcd8', skin: '#dce4e0', flesh: '#f8fffc', juice: '#d8ece4', hp: 4,
  }),
  caid: mk({
    id: 'maitre-pelote', name: 'Maître Pelote', role: 'caid', family: 'nouilles', matter: P, ingredient: 'Maître-fil',
    kind: 'ball', w: 2.0, h: 2.2, color: '#d8a828', top: '#f4d058', acc: [['chaine', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      mop(s, b, 1.04, 0.12, '#e8c040', '#ffe070', 0.1, 17);
      // Fil enroulé autour de la pelote, sous la bouche.
      for (const y of [0.24, 0.45]) {
        const pts: V3[] = [];
        for (let i = 0; i <= 12; i++) {
          const z = (i / 12 - 0.5) * 1.3;
          pts.push([b.surf(y + z * 0.12, z) + 0.01, y + z * 0.12, z]);
        }
        strand(s, pts, 0.09, '#b8881c', '#d8a828');
      }
      for (const [y, z, r] of [[2.3, -0.3, 0.42], [2.45, 0.25, 0.36], [2.2, 0.65, 0.3]]) loop(s, [0, y, z], r, 0.11, '#e8c040', '#ffe070');
      // Longues baguettes plantées dans le chignon.
      for (const k of [-1, 1]) tube(s, [-0.2, 2.0, k * 0.15], [-0.35, 3.4, k * 0.85], 0.12, '#7a3a1a', '#a85a2a', 0.07);
      // Brins qui traînent au sol : attention aux chevilles.
      for (const k of [-1, 1]) strand(s, [[0.4, 0.4, k * 0.8], [0.7, 0.1, k * 1.3], [1.0, -0.2, k * 1.1], [1.1, -0.45, k * 1.6]], 0.09, '#e8c040', '#ffe070');
    },
    limb: '#8a6a18', skin: '#f0c838', flesh: '#fff0b0', juice: '#e8c860', scale: 1.2, radius: 1.15, hp: 14,
  }),
};

// --- 6. Tofu et soja : « Le Clan Caillé » ----------------------------------------

export const SOJA = {
  sbire: mk({
    id: 'hiyayakko', name: 'Hiyayakko', role: 'sbire', family: 'soja', matter: P,
    kind: 'stick', w: 0.5, h: 0.6, d: 0.6, color: '#e4e0d0', top: '#fffef4', acc: [],
    extra: (s, b) => {
      // Tofu froid : gingembre râpé, ciboule et copeaux de bonite.
      s.ball(0.3, { color: '#e0b040', top: '#f4d878', pos: [0, b.y1 + 0.08, -0.06], scale: [1, 0.75, 1] });
      for (const [x, z] of [[0.1, 0.16], [-0.1, 0.2], [0.14, 0.04], [-0.02, 0.1]]) s.cyl(0.07, 0.09, 0.09, 6, { color: '#4f9a32', pos: [x, b.y1 + 0.06, z], rot: [0.5, 0, 0.4], shade: 0 });
      for (const [z, r] of [[-0.2, -0.5], [0.0, 0.3], [0.18, 0.7]]) fin(s, [[-0.08, 0], [0.08, 0.02], [0.03, 0.2]], [-0.06, b.y1 + 0.14, z], '#c88a5a', '#e8b888', r, 0.02);
    },
    limb: '#8a8a6a', skin: '#f4f0e0', flesh: '#fffef4', juice: '#f0ecd8', hp: 3,
  }),
  rapide: mk({
    id: 'natto', name: 'Natto', role: 'rapide', family: 'soja', matter: L,
    kind: 'drum', w: 0.5, h: 0.38, color: '#e8e4d8', top: '#fffaf0', acc: [],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      // Bol blanc liseré de bleu, grains bien séparés en tas, fils qui s'étirent.
      s.cyl(0.07, 0.6, 0.56, 14, { color: '#2a4a8a', pos: [0, b.y1, 0], shade: 0 });
      const beans: V3[] = [[0.12, 0.46, -0.14], [0.14, 0.46, 0.13], [-0.1, 0.47, -0.2], [-0.12, 0.47, 0.18], [0.0, 0.55, 0.0], [0.03, 0.6, -0.14], [-0.04, 0.6, 0.15], [-0.03, 0.69, 0.01]];
      beans.forEach((p, i) => s.ball(0.17, { color: i % 3 ? '#b87428' : '#8a4e18', top: i % 3 ? '#f0b860' : '#c88a40', pos: p, rot: [i * 0.8, i, 0], scale: [0.85, 0.75, 1.2] }));
      // Deux baguettes soulèvent des grains : les fils restent accrochés au tas.
      for (const [y, x] of [[1.06, 0.02], [0.96, 0.08]]) tube(s, [x, y - 0.02, -0.1], [x - 0.04, y + 0.16, 0.66], 0.045, '#8a2a1c', '#c85030');
      for (const [y, z] of [[1.0, -0.06], [1.04, 0.08]]) s.ball(0.15, { color: '#b87428', top: '#f0b860', pos: [0.05, y, z], scale: [0.85, 0.75, 1.2] });
      for (const [z0, z1] of [[-0.1, -0.16], [-0.02, -0.01], [0.07, 0.12], [0.12, 0.2]]) strand(s, [[0.05, 0.99, z0], [0.04, 0.68, z1]], 0.022, '#fff8dc');
      for (const k of [-1, 1]) strand(s, [[0.04, 0.5, k * 0.24], [0.04, 0.24, k * 0.35], [0, 0.4, k * 0.4]], 0.022, '#fff8dc');
    },
    limb: '#6a4a1a', radius: 0.28, skin: '#b87a30', flesh: '#e8c080', juice: '#d8b870', hp: 2,
  }),
  tireur: mk({
    id: 'miso', name: 'Miso', role: 'tireur', family: 'soja', matter: P,
    kind: 'drum', w: 0.62, h: 0.64, color: '#2a3a5a', top: '#3a5080', acc: [],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      // Pot de grès débordant de pâte brune, cuillère plantée.
      s.cyl(0.07, 0.7, 0.7, 12, { color: '#e8e0c8', pos: [0, b.y1, 0], shade: 0 });
      s.ball(0.6, { color: '#8a5020', top: '#b87838', pos: [0, b.y1 + 0.05, 0], scale: [1, 0.6, 1] });
      s.ball(0.24, { color: '#a86828', top: '#c88a44', pos: [0.05, b.y1 + 0.24, 0.08] });
      tube(s, [-0.1, b.y1 + 0.1, -0.1], [-0.22, b.y1 + 0.66, -0.34], 0.07, '#d8b070');
      s.cyl(0.07, 0.74, 0.66, 12, { color: '#1a2438', pos: [0, 0.04, 0], shade: 0 });
    },
    projectile: shot.pellet('#a86828', 0.19), limb: '#2a3a5a',
    skin: '#8a5020', flesh: '#c89050', juice: '#b87838', hp: 2,
  }),
  costaud: mk({
    id: 'atsuage', name: 'Atsuage', role: 'costaud', family: 'soja', matter: P,
    kind: 'stick', w: 0.75, h: 1.3, d: 1.2, color: '#c07a20', top: '#e8a848', acc: [['chaine', '#e2b33c'], ['bandana', '#22408a']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      // Croûte dorée et arête entaillée qui montre le tofu blanc.
      for (const z of [-0.62, 0.62]) s.box(0.66, 1.2, 0.04, { color: '#f4ecd0', top: '#fffaf0', pos: [0, 0.65, z], shade: 0.1 });
      for (const z of [-0.62, 0.62]) s.box(0.77, 0.12, 0.08, { color: '#a86418', pos: [0, b.y1 - 0.04, z] });
      for (const [y, z] of [[0.15, -0.3], [0.3, 0.32], [1.05, 0.42], [1.1, -0.4]]) s.ball(0.14, { color: '#a86418', pos: [b.front(y), y, z], scale: [0.3, 1, 1], shade: 0 });
    },
    limb: '#7a4a10', radius: 0.6, skin: '#d8902c', flesh: '#fffaf0', juice: '#f0e0b0', stain: 5, hp: 7,
  }),
  soutien: mk({
    id: 'yuba', name: 'Yuba', role: 'soutien', family: 'soja', matter: P,
    kind: 'dome', w: 0.66, h: 0.84, color: '#e8c870', top: '#fff0b8', acc: [['beret', '#7a3a1a']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      // Voile de tofu plissé comme une cape.
      for (let i = 0; i < 9; i++) {
        const a = 1.15 + (i / 8) * (Math.PI * 2 - 2.3);
        tube(s, [Math.cos(a) * 0.14, b.y1 - 0.06, Math.sin(a) * 0.14], [Math.cos(a) * 0.55, 0.0, Math.sin(a) * 0.55], 0.2, i % 2 ? '#f4dc90' : '#d8b458', undefined, 0.07);
      }
    },
    offhand: (s) => {
      for (const [i, z] of [-0.2, -0.07, 0.07, 0.2].entries()) s.box(0.07 + (i % 2) * 0.05, 0.68, 0.14, { color: i % 2 ? '#f4dc90' : '#d8b458', top: '#fff0b8', pos: [0.14, 0.06, z] });
    },
    limb: '#9a7a30', skin: '#f0d888', flesh: '#fff8d8', juice: '#f4e8b8', hp: 4,
  }),
  caid: mk({
    id: 'colonel-caille', name: 'Colonel Caillé', role: 'caid', family: 'soja', matter: P, ingredient: 'Présure du Colonel',
    kind: 'stick', w: 1.1, h: 2.2, d: 1.9, color: '#ddd8c4', top: '#fffdf0', acc: [],
    face: { brow: 'colere', mouth: 'moue', toothpick: true },
    extra: (s, b) => {
      // Presse à tofu en bois autour des hanches, képi et épaulettes.
      s.box(1.3, 0.4, 2.1, { color: '#8a5a28', top: '#b8844a', pos: [0, 0.2, 0] });
      for (const z of [-0.7, -0.23, 0.23, 0.7]) s.box(0.02, 0.32, 0.12, { color: '#5a3814', pos: [0.66, 0.2, z], shade: 0 });
      for (const z of [-1.02, 1.02]) {
        s.box(0.7, 0.14, 0.42, { color: '#3a5a2a', pos: [0, 1.4, z] });
        for (const dz of [-0.12, 0, 0.12]) s.box(0.08, 0.22, 0.07, { color: '#e2b33c', pos: [0.34, 1.26, z + dz], shade: 0 });
      }
      s.box(0.95, 0.34, 1.35, { color: '#3a5a2a', top: '#4f7a3a', pos: [0, b.y1 + 0.16, 0] });
      s.box(0.45, 0.07, 1.1, { color: '#14140f', pos: [0.62, b.y1 + 0.02, 0], shade: 0 });
      s.box(0.05, 0.2, 0.22, { color: '#e2b33c', top: '#f6dc7a', pos: [0.49, b.y1 + 0.18, 0], shade: 0 });
      // Médailles en rondelles de ciboule.
      for (const [y, z, c] of [[0.75, 0.5, '#4f9a32'], [0.75, 0.72, '#c8321f'], [0.55, 0.61, '#e2b33c']] as const) {
        s.cyl(0.05, 0.18, 0.18, 8, { color: c, pos: [b.front(y) + 0.02, y, z], rot: [0, 0, Math.PI / 2], shade: 0 });
      }
    },
    limb: '#3a5a2a', skin: '#f4f0e0', flesh: '#fffdf0', juice: '#f0ecd8', scale: 1.2, radius: 1.1, hp: 14,
  }),
};

// --- 7. Champignons : « Les Chapeaux » -------------------------------------------

/** Chapeau de champignon bombé, posé au sommet. */
function cap(s: Shape, y: number, d: number, color: string, top: string, flat = 0.45): void {
  s.ball(d, { color, top, pos: [-0.06, y, 0], scale: [1, flat, 1], shade: 0.3 });
  s.cyl(0.05, d * 0.9, d * 0.8, 14, { color: '#e8d8b8', pos: [-0.06, y - d * flat * 0.36, 0], shade: 0 });
}

export const CHAMPIGNONS = {
  sbire: mk({
    id: 'shiitake', name: 'Shiitake', role: 'sbire', family: 'champignons', matter: L,
    kind: 'drum', w: 0.4, h: 0.52, color: '#d8c4a0', top: '#f0e0c0', acc: [],
    extra: (s, b) => {
      cap(s, b.y1 + 0.16, 0.8, '#5a3018', '#8a5028', 0.52);
      // L'entaille en croix sur le chapeau.
      for (const rz of [0.7, -0.7]) s.box(0.09, 0.05, 0.5, { color: '#f0e0c0', pos: [0.02, b.y1 + 0.37, 0], rot: [0, rz, -0.1], shade: 0 });
    },
    limb: '#8a6a48', skin: '#6a3a1c', flesh: '#f0e0c0', juice: '#c8a878', hp: 3,
  }),
  rapide: mk({
    id: 'enoki', name: 'Enoki', role: 'rapide', family: 'champignons', matter: L,
    kind: 'drum', w: 0.32, h: 0.55, color: '#f0e8c8', top: '#fffbe8', acc: [],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      // Gerbe de longues tiges à tout petits chapeaux.
      for (let i = 0; i < 11; i++) {
        const a = i * 0.571;
        const x = -0.05 + Math.cos(a) * 0.1;
        const z = Math.sin(a) * 0.12;
        const end: V3 = [x * 2.2, b.y1 + 0.34 + (i % 3) * 0.11, z * 3.1];
        tube(s, [x, b.y1 - 0.08, z], end, 0.05, '#f4ecd0', '#fffbe8');
        s.ball(0.13, { color: '#e8c878', top: '#f8e4a8', pos: end, scale: [1, 0.7, 1] });
      }
      s.cyl(0.13, b.w * 1.06, b.w * 1.02, 10, { color: '#c8a868', pos: [0, 0.07, 0] });
    },
    limb: '#a89868', skin: '#f4ecd0', flesh: '#fffbe8', juice: '#f0e4b8', hp: 2,
  }),
  tireur: mk({
    id: 'shimeji', name: 'Shimeji', role: 'tireur', family: 'champignons', matter: L,
    kind: 'drum', w: 0.42, h: 0.68, color: '#e8dcc4', top: '#f8f0dc', acc: [],
    face: { mouth: 'moue' },
    extra: (s, b) => {
      cap(s, b.y1 + 0.08, 0.52, '#7a6450', '#a8907a', 0.55);
      // Deux compagnons accolés, chapeaux décalés.
      for (const [z, h, x] of [[0.34, 0.72, -0.08], [-0.33, 0.52, -0.12]]) {
        tube(s, [x, 0, z * 0.6], [x, h, z], 0.19, '#e0d4bc');
        s.ball(0.36, { color: '#7a6450', top: '#a8907a', pos: [x, h + 0.04, z], scale: [1, 0.6, 1] });
      }
    },
    projectile: (s) => {
      s.cyl(0.14, 0.07, 0.09, 6, { color: '#f0e8d0', pos: [0, -0.05, 0] });
      s.ball(0.2, { color: '#8a7460', pos: [0, 0.05, 0], scale: [1, 0.6, 1] });
    },
    limb: '#8a7a60', skin: '#8a7460', flesh: '#f8f0dc', juice: '#d8c8a8', hp: 2,
  }),
  costaud: mk({
    id: 'eryngii', name: 'Eryngii', role: 'costaud', family: 'champignons', matter: L,
    kind: 'long', w: 0.95, h: 1.45, color: '#e8d4a8', top: '#fff0d0', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      // Pied énorme et petit chapeau plat : tout dans le biceps.
      s.ball(1.05, { color: '#e8d4a8', pos: [0, 0.22, 0], scale: [1, 0.55, 1] });
      cap(s, b.y1 + 0.18, 1.3, '#8a6438', '#b88a54', 0.3);
      for (const [y, z] of [[0.18, 0.14], [0.3, -0.2]]) s.box(0.03, 0.14, 0.03, { color: '#c0a878', pos: [b.front(y) + 0.06, y, z], rot: [0.4, 0, 0], shade: 0 });
    },
    limb: '#8a7048', skin: '#a8804c', flesh: '#fff0d0', juice: '#d8c090', stain: 4, hp: 7,
  }),
  soutien: mk({
    id: 'kikurage', name: 'Kikurage', role: 'soutien', family: 'champignons', matter: L,
    kind: 'disc', w: 0.76, h: 0.76, d: 0.18, color: '#2a1a20', top: '#4a2c34', acc: [],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#b89098' },
    extra: (s) => {
      // Oreille de bois : lobes frisés tout autour.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.2;
        const r = 0.36 + (i % 2) * 0.06;
        s.ball(0.32 - (i % 3) * 0.04, { color: '#3a2028', top: '#6a3c48', pos: [-0.04 + (i % 2) * 0.06, 0.38 + Math.cos(a) * r, Math.sin(a) * r], scale: [0.45, 1, 1] });
      }
    },
    offhand: shield('#3a2028', '#7a4a58'), limb: '#2a1a20',
    skin: '#3a2028', flesh: '#8a5a68', juice: '#5a3440', hp: 4,
  }),
  caid: mk({
    id: 'marquis-matsutake', name: 'Marquis Matsutake', role: 'caid', family: 'champignons', matter: L, ingredient: 'Spore du Marquis',
    kind: 'long', w: 1.3, h: 2.2, color: '#d8bc90', top: '#f4e4c0', acc: [],
    face: { brow: 'sournois', mouth: 'moue' },
    extra: (s, b) => {
      cap(s, b.y1 + 0.28, 2.5, '#6a3c1c', '#a86a34', 0.42);
      for (const [x, z] of [[0.5, 0.5], [0.3, -0.7], [-0.4, 0.3], [0.7, -0.2], [-0.3, -0.4]]) s.ball(0.24, { color: '#d8b080', pos: [x, b.y1 + 0.66, z], scale: [1, 0.35, 1], shade: 0 });
      // Jabot de marquis, moustache fine et canne.
      for (const [y, w] of [[0.68, 0.55], [0.52, 0.42], [0.37, 0.28]]) s.box(0.1, 0.16, w, { color: '#f8f4ea', top: '#ffffff', pos: [b.front(y) + 0.05, y, 0], shade: 0.1 });
      for (const k of [-1, 1]) strand(s, [[0.64, 0.95, k * 0.03], [0.62, 0.92, k * 0.3], [0.56, 1.08, k * 0.44]], 0.06, '#3a2010');
      tube(s, [0.45, -0.6, -1.15], [0.3, 1.4, -1.0], 0.11, '#3a1e12');
      s.ball(0.26, { color: '#e2b33c', top: '#f6dc7a', pos: [0.3, 1.45, -1.0] });
      // Petits spécimens à ses pieds.
      for (const [x, z] of [[0.4, 0.95], [-0.2, -0.9]]) {
        s.cyl(0.4, 0.2, 0.24, 8, { color: '#e8d4a8', pos: [x, 0.0, z] });
        s.ball(0.46, { color: '#8a5028', top: '#b87840', pos: [x, 0.24, z], scale: [1, 0.55, 1] });
      }
    },
    limb: '#6a4a28', skin: '#a86a34', flesh: '#f4e4c0', juice: '#c8a470', scale: 1.2, radius: 1.1, hp: 14,
  }),
};

// --- 8. Raviolis et garnitures : « Les Garnis » ----------------------------------

export const GARNIS = {
  sbire: mk({
    id: 'gyoza', name: 'Gyoza', role: 'sbire', family: 'garnis', matter: P,
    kind: 'ball', w: 0.8, h: 0.55, d: 0.42, color: '#e8d4a8', top: '#fff4d8', acc: [],
    extra: (s, b) => {
      // Pli festonné sur le dessus, fond doré.
      for (let i = -3; i <= 3; i++) {
        const z = i * 0.11;
        const y = b.y1 * (0.72 + 0.34 * Math.sqrt(1 - (i / 4) ** 2));
        s.ball(0.17, { color: '#f0dcb0', top: '#fff8e4', pos: [-0.04, y, z], scale: [0.45, 1.25, 0.75], rot: [i * 0.16, 0, 0] });
      }
      s.ball(0.76, { color: '#a86018', top: '#c8842c', pos: [0, 0.07, 0], scale: [0.54, 0.22, 1.02] });
    },
    limb: '#8a6a3a', skin: '#f0dcb0', flesh: '#c89070', juice: '#d8b070', hp: 3,
  }),
  rapide: mk({
    id: 'narutomaki', name: 'Narutomaki', role: 'rapide', family: 'garnis', matter: P,
    kind: 'disc', w: 0.6, h: 0.6, d: 0.14, color: '#e8e0d8', top: '#fffaf4', acc: [],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      // Bord cranté et spirale rose (autour du visage).
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        s.ball(0.11, { color: '#fffaf4', pos: [0, 0.3 + Math.cos(a) * 0.3, Math.sin(a) * 0.3] });
      }
      const pts: V3[] = [];
      for (let i = 0; i <= 18; i++) {
        const a = i * 0.45 + 1.9;
        const r = 0.27 - i * 0.004;
        pts.push([b.front(0.3) + 0.004, 0.3 + Math.cos(a) * r, Math.sin(a) * r]);
      }
      strand(s, pts, 0.055, '#e8508a', '#f06a9c');
    },
    limb: '#a85a7a', skin: '#f8f0e8', flesh: '#fffaf4', juice: '#f8b0c8', hp: 2,
  }),
  tireur: mk({
    id: 'ajitama', name: 'Ajitama', role: 'tireur', family: 'garnis', matter: P,
    kind: 'ball', w: 0.66, h: 0.9, d: 0.56, color: '#b87838', top: '#e0b070', acc: [],
    face: { mouth: 'moue' },
    extra: (s) => {
      // Œuf mollet coupé en deux : blanc sur la tranche, jaune coulant en couronne.
      s.ball(0.56, { color: '#f4ecd8', top: '#fffaf0', pos: [0.02, 0.9, 0], scale: [0.95, 0.5, 0.95] });
      s.ball(0.34, { color: '#f08a10', top: '#ffc830', pos: [0.08, 1.02, 0], scale: [1, 0.7, 1] });
    },
    projectile: shot.pellet('#ffa820', 0.18), limb: '#7a4a1a',
    skin: '#d8a060', flesh: '#fffaf0', juice: '#ffb020', hp: 2,
  }),
  costaud: mk({
    id: 'chashu', name: 'Chashu', role: 'costaud', family: 'garnis', matter: V,
    kind: 'drum', w: 1.25, h: 1.25, color: '#7a3818', top: '#a8582a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      // Roulé ficelé, spirale de gras sur le dessus.
      for (const y of [0.16, 0.36, b.y1 - 0.18]) s.cyl(0.05, b.w * 1.02, b.w * 1.02, 16, { color: '#e8dcc0', pos: [0, y, 0], shade: 0 });
      s.cyl(0.08, 1.18, 1.18, 16, { color: '#d89068', pos: [0, b.y1 + 0.01, 0], shade: 0 });
      const pts: V3[] = [];
      for (let i = 0; i <= 22; i++) {
        const a = i * 0.55;
        const r = 0.5 - i * 0.02;
        pts.push([Math.cos(a) * r, b.y1 + 0.07, Math.sin(a) * r]);
      }
      strand(s, pts, 0.1, '#fff0d8');
    },
    limb: '#5a2a14', skin: '#8a4420', flesh: '#e8a888', juice: '#a8582a', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'nori', name: 'Nori', role: 'soutien', family: 'garnis', matter: L,
    kind: 'stick', w: 0.08, h: 1.05, d: 0.72, color: '#14382a', top: '#2a6a48', acc: [['beret', '#c8321f']],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#a8e0b8' },
    extra: (s, b) => {
      // Bords déchiquetés clairs : on lit une feuille et non un bloc.
      for (let i = 0; i < 9; i++) {
        const y = 0.06 + i * 0.12;
        for (const k of [-1, 1]) s.extrude([[0, -0.07], [k * (0.06 + (i % 3) * 0.02), 0], [0, 0.07]], 0.05, { color: '#4a9a5a', top: '#7ac878', pos: [0, y, k * 0.36], rot: [0, Math.PI / 2, 0], shade: 0 });
      }
      for (let i = 0; i < 7; i++) s.cyl(0.09 + (i % 2) * 0.05, 0, 0.11, 4, { color: '#5aaa62', top: '#8ad088', pos: [0, b.y1 + 0.03, -0.3 + i * 0.1], shade: 0 });
      // Zone du visage éclaircie : les yeux ne se perdent pas dans l'algue sombre.
      s.ball(0.5, { color: '#3f8a60', top: '#5aaa78', pos: [b.front(0.62) - 0.008, 0.63, 0], scale: [0.06, 0.72, 1.05], shade: 0 });
      // Reflet en biais et points de sésame.
      s.box(0.012, 0.05, 0.5, { color: '#5a9a78', pos: [b.front(0.2) + 0.006, 0.2, 0], rot: [0.5, 0, 0], shade: 0 });
      for (const [y, z] of [[0.1, -0.2], [0.34, 0.24], [0.92, -0.22], [0.97, 0.2], [0.12, 0.22]]) s.ball(0.04, { color: '#e8e0b8', pos: [b.front(y) + 0.008, y, z], scale: [0.3, 1, 1], shade: 0 });
      // Coin supérieur enroulé vers l'avant.
      s.cyl(0.3, 0.12, 0.12, 10, { color: '#3a8a52', top: '#7ac878', pos: [0.07, b.y1 - 0.02, 0.25], rot: [Math.PI / 2 - 0.5, 0, 0], shade: 0 });
    },
    offhand: (s) => {
      s.box(0.05, 0.58, 0.44, { color: '#14382a', top: '#2a6a48', pos: [0.14, 0, 0] });
      for (const k of [-1, 1]) s.box(0.07, 0.6, 0.045, { color: '#5aaa62', pos: [0.14, 0, k * 0.23], shade: 0 });
    },
    limb: '#3a7a4a', radius: 0.36, skin: '#14301f', flesh: '#3a6a4a', juice: '#2a4a34', hp: 4,
  }),
  caid: mk({
    id: 'dame-kinchaku', name: 'Dame Kinchaku', role: 'caid', family: 'garnis', matter: P, ingredient: 'Cordon de Dame Kinchaku',
    kind: 'ball', w: 2.2, h: 2.0, color: '#c8801c', top: '#eaaa40', acc: [['boucle', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus' },
    extra: (s, b) => {
      // Aumônière de tofu frit : col noué d'un cordon, volants, trésors qui dépassent.
      s.cyl(0.55, 0.75, 1.2, 12, { color: '#d8901f', top: '#eaaa40', pos: [0, b.y1 + 0.1, 0] });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        s.cyl(0.55, 0.36, 0.08, 6, { color: i % 2 ? '#e8a838' : '#d08820', pos: [Math.cos(a) * 0.46, b.y1 + 0.58, Math.sin(a) * 0.46], rot: [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55] });
      }
      s.cyl(0.14, 1.0, 1.0, 14, { color: '#e8d8a0', top: '#fff0c0', pos: [0, b.y1 + 0.22, 0], shade: 0 });
      for (const k of [-1, 1]) strand(s, [[0.5, b.y1 + 0.22, k * 0.06], [0.95, b.y1 - 0.05, k * 0.4], [1.0, b.y1 - 0.45, k * 0.62]], 0.1, '#e8d8a0');
      s.ball(0.5, { color: '#fffaf0', pos: [-0.1, b.y1 + 0.72, 0.1] });
      dots(s, [[0.15, b.y1 + 0.66, -0.3], [-0.3, b.y1 + 0.7, -0.15]], 0.22, '#e86020');
      // Marbrures de friture et pièce cousue.
      for (const [y, z] of [[0.3, -0.5], [0.4, 0.55], [0.2, 0.15], [1.55, -0.62]]) s.ball(0.32, { color: '#a86410', pos: [b.surf(y, z) - 0.05, y, z], scale: [0.4, 1, 1.2], shade: 0 });
    },
    limb: '#8a5010', skin: '#d8901f', flesh: '#fff4d8', juice: '#e8b050', scale: 1.2, radius: 1.2, hp: 14,
  }),
};
