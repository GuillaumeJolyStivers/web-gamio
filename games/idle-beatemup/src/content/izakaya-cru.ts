// Région 2, poste 1 : le comptoir cru (poissons, coquillages, crustacés et
// céphalopodes, algues et légumes marinés).

import { mk, shield, shot, strip, type Body } from './kit';
import type { Shape, V3 } from '../render/lowpoly';
import { MER, claw, dots, fin, scallop, strand, tail, tentacle, tube } from './izakaya-formes';

const L = 'legume' as const;

/** Stries blanches du saumon, sous la bouche et au-dessus des sourcils. */
function marbling(s: Shape, b: Body, color: string, ys: number[]): void {
  for (const y of ys) s.box(0.02, 0.035, b.half(y) * 1.7, { color, pos: [b.front(y) + 0.008, y, 0], rot: [0.28, 0, 0], shade: 0 });
}

/** Valve de palourde : disque bombé à côtes rayonnantes et bord festonné, incliné de `tilt`. */
function valve(s: Shape, c: V3, tilt: number): void {
  const [x, y, z] = c;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  const R = 0.47;
  // Point de la valve : u vers l'avant, v vers le haut (dans son repère), w de côté.
  const at = (u: number, v: number, w: number): V3 => [x + u * cos - v * sin, y + u * sin + v * cos, z + w];
  s.ball(2 * R, { color: '#8a5a3a', top: '#c89868', pos: c, rot: [0, 0, tilt], scale: [0.85, 0.3, 1.1] });
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.42;
    strand(s, [at(-0.34, 0.08, 0), at(-0.05, 0.16, Math.sin(a) * 0.3), at(Math.cos(a) * 0.37, 0.05, Math.sin(a) * 0.5)], 0.05, i % 2 ? '#f4dcb0' : '#6a4028');
  }
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.36;
    s.ball(0.14, { color: '#d8b080', top: '#f8e4c0', pos: at(Math.cos(a) * R * 0.83, 0, Math.sin(a) * R * 1.07), rot: [0, -a, 0], scale: [1.1, 0.55, 1.1], shade: 0 });
  }
  s.ball(0.2, { color: '#6a4028', pos: at(-0.4, 0.07, 0) });
}

// --- 1. Poissons : « Les Écailleux » ---------------------------------------------

export const POISSONS = {
  sbire: mk({
    id: 'saumon', name: 'Tranche de saumon', role: 'sbire', family: 'poissons', matter: MER,
    kind: 'slab', w: 0.66, h: 0.82, d: 0.26, color: '#e8642a', top: '#ff8a4a', acc: [['bandeau', '#22408a']],
    extra: (s, b) => marbling(s, b, '#ffd8c0', [0.08, 0.2, b.y1 - 0.02]),
    limb: '#7a3418', skin: '#f27a3a', flesh: '#ffb080', juice: '#f28a50', hp: 3,
  }),
  rapide: mk({
    id: 'sardine', name: 'Sardine', role: 'rapide', family: 'poissons', matter: MER,
    kind: 'bean', w: 0.4, h: 0.8, color: '#6a86a0', top: '#2a4a70', acc: [],
    face: { brow: 'sournois', mouth: 'dents' }, limb: '#2a4a70',
    extra: (s, b) => {
      tail(s, b.y1, 0.85, '#2a4a70', '#6a9ac8');
      for (const y of [0.1, 0.2]) dots(s, [[b.front(y) + 0.01, y, -0.05], [b.front(y) + 0.01, y, 0.07]], 0.045, '#e8f0f8');
      for (const k of [-1, 1]) fin(s, [[0, 0], [k * 0.22, -0.06], [k * 0.14, -0.2]], [0, 0.34, k * 0.16], '#8aaac8');
    },
    skin: '#7a96b0', flesh: '#e8b8a8', juice: '#c8d8e8', hp: 2,
  }),
  tireur: mk({
    id: 'ikura', name: 'Ikura', role: 'tireur', family: 'poissons', matter: MER,
    kind: 'ball', w: 0.6, h: 0.6, color: '#e8500e', top: '#ff8a20', face: { mouth: 'moue' },
    extra: (s) => {
      // Une grappe d'œufs brillants autour du meneur.
      const eggs: [number, number, number][] = [[-0.06, 0.66, 0], [0, 0.56, 0.26], [0, 0.56, -0.26], [-0.14, 0.34, 0.34], [-0.14, 0.34, -0.34], [-0.3, 0.5, 0.12], [-0.06, 0.86, 0.1]];
      for (const p of eggs) {
        s.ball(0.28, { color: '#f0600e', top: '#ffa030', pos: p, shade: 0.1 });
        s.ball(0.06, { color: '#ffe8c0', pos: [p[0] + 0.12, p[1] + 0.06, p[2] - 0.03], shade: 0 });
      }
    },
    projectile: (s) => s.ball(0.19, { color: '#f0600e', top: '#ffd080', shade: 0 }),
    limb: '#8a3008', skin: '#f0600e', flesh: '#ffb040', juice: '#ff8a20', hp: 2,
  }),
  costaud: mk({
    id: 'thon', name: 'Pavé de thon', role: 'costaud', family: 'poissons', matter: MER,
    kind: 'stick', w: 0.7, h: 1.35, d: 1.05, color: '#c0203a', top: '#f0606a', acc: [['chaine', '#e2b33c'], ['bandana', '#1d1d1f']],
    face: { mouth: 'dents', skinDark: '#1a0408' },
    extra: (s, b) => {
      // Veines claires en chevrons (le grain du thon).
      for (const y of [0.13, 0.33, 1.2]) {
        for (const k of [-1, 1]) s.box(0.02, 0.05, 0.56, { color: '#ffc0c4', pos: [b.front(y) + 0.008, y - 0.04, k * 0.24], rot: [k * 0.3, 0, 0], shade: 0 });
      }
      // Flancs de peau : dos bleu nuit, ventre argenté, grande nageoire latérale.
      for (const k of [-1, 1]) {
        s.box(0.72, 1.36, 0.12, { color: '#b8ccd8', top: '#2a4a80', pos: [0, 0.68, k * 0.52] });
        fin(s, [[0, 0.16], [k * 0.46, -0.2], [k * 0.1, -0.14]], [0, 0.7, k * 0.57], '#f2c230', '#ffe060');
      }
      // Queue en croissant et crête de petites nageoires jaunes.
      for (const k of [-1, 1]) fin(s, [[0, 0], [k * 0.66, 0.66], [k * 0.26, 0.42], [0, 0.2]], [-0.22, b.y1 - 0.02, 0], '#2a4a80', '#6a9ac8');
      for (let i = 0; i < 4; i++) fin(s, [[-0.09, 0], [0.09, 0], [0, 0.18]], [0.18, b.y1 - 0.02, -0.34 + i * 0.22], '#f2c230');
    },
    limb: '#2a1018', radius: 0.55, skin: '#1a2438', flesh: '#c0283a', juice: '#d04858', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'shiso', name: 'Shiso', role: 'soutien', family: 'poissons', matter: L,
    kind: 'disc', w: 0.66, h: 0.66, d: 0.08, color: '#2f7a2a', top: '#4fa83a', face: { brow: 'blase', mouth: 'moue' },
    extra: (s) => {
      // Bords dentelés et pointe de la feuille.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const R = 0.33;
        fin(s, [[-0.09, 0], [0.09, 0], [0, i === 0 ? 0.34 : 0.14]], [0, 0.33 + Math.cos(a) * R, Math.sin(a) * R], '#3f8f30', '#5fb845', 0, 0.05);
      }
      strand(s, [[0.07, 0.02, 0], [0.07, 0.2, 0]], 0.035, '#9ad06a');
    },
    offhand: (s) => {
      s.ball(0.72, { color: '#3f8f30', top: '#6fc050', pos: [0.14, 0.08, 0], scale: [0.14, 1.15, 0.9] });
      tube(s, [0.2, -0.3, 0], [0.2, 0.46, 0], 0.035, '#b8e08a');
    },
    limb: '#2a5a20', skin: '#3f8f30', flesh: '#8ac860', juice: '#7ab850', leaf: '#3f8f30', hp: 4,
  }),
  caid: mk({
    id: 'capitaine-daurade', name: 'Capitaine Daurade', role: 'caid', family: 'poissons', matter: MER, ingredient: 'Arête du Capitaine',
    kind: 'bean', w: 1.85, h: 2.45, color: '#d8606a', top: '#f09088', acc: [['chaine', '#e2b33c']],
    face: { brow: 'colere', mouth: 'dents' },
    extra: (s, b) => {
      tail(s, b.y1 - 0.08, 1.75, '#c84a5a', '#f2a098', -0.1);
      // Crête dorsale en épines et grandes nageoires latérales.
      for (let i = 0; i < 6; i++) {
        const y = 0.7 + i * 0.27;
        s.cyl(0.55 - i * 0.04, 0, 0.16, 5, { color: '#f2c230', pos: [-b.front(y) * 0.6 - 0.25, y + 0.2, 0], rot: [0, 0, 0.9] });
      }
      for (const k of [-1, 1]) fin(s, [[0, 0.4], [k * 1.0, 0.5], [k * 0.8, -0.45], [0, -0.25]], [-0.15, 1.1, k * 0.82], '#c84a5a', '#f2a098');
      // Écailles et points bleus de la daurade.
      for (const [y, z] of [[0.35, -0.3], [0.35, 0.3], [0.55, 0], [0.55, -0.55], [0.55, 0.55], [2.0, -0.35], [2.0, 0.35]]) {
        s.ball(0.12, { color: '#7ac8f0', pos: [b.surf(y, z), y, z], scale: [0.3, 1, 1], shade: 0 });
      }
      // Lèvres charnues et ouïes.
      for (const [y, d] of [[1.19, 0.14], [0.94, 0.17]]) strand(s, [[b.front(y) - 0.02, y, -0.24], [b.front(y) + 0.09, y + 0.02, 0], [b.front(y) - 0.02, y, 0.24]], d, '#f8b0a0');
      for (const k of [-1, 1]) {
        const g = (y: number): [number, number, number] => [b.surf(y, k * 0.62) + 0.01, y, k * 0.62];
        strand(s, [g(1.0), [b.surf(1.4, k * 0.72) + 0.02, 1.4, k * 0.72], g(1.8)], 0.06, '#9a2a3a');
      }
      // Cache-œil du capitaine.
      s.box(0.08, 0.3, 0.3, { color: '#14100c', pos: [b.front(1.44) + 0.07, 1.46, -0.19], shade: 0 });
      s.box(0.05, 0.05, 1.3, { color: '#14100c', pos: [b.front(1.62) + 0.01, 1.62, 0], rot: [0.22, 0, 0], shade: 0 });
    },
    limb: '#8a2a3a', skin: '#e06a70', flesh: '#f8d0c0', juice: '#f0a0a0', scale: 1.2, hp: 14,
  }),
};

// --- 2. Coquillages : « Les Coquilles Closes » -----------------------------------

export const COQUILLAGES = {
  sbire: mk({
    id: 'palourde', name: 'Palourde', role: 'sbire', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.6, h: 0.52, d: 0.56, color: '#f09a88', top: '#ffd0b8', acc: [],
    extra: (s) => {
      // Coquille ouverte : la chair rose au milieu, une valve en couvercle, une en cuvette.
      valve(s, [-0.16, 0.7, 0], 0.48);
      valve(s, [-0.04, 0.03, 0], -0.08);
    },
    limb: '#5a4636', radius: 0.43, skin: '#a8927a', flesh: '#f0e0c8', juice: '#d8d0b8', hp: 3,
  }),
  rapide: mk({
    id: 'saint-jacques', name: 'Saint-Jacques', role: 'rapide', family: 'coquillages', matter: MER,
    kind: 'drum', w: 0.4, h: 0.4, color: '#f4e4c8', top: '#d89850', face: { brow: 'sournois', mouth: 'dents' },
    extra: (s) => scallop(s, 0.04, 0.55, '#d0586a', '#f09098'),
    limb: '#8a3a48', skin: '#f4e4c8', flesh: '#fff4e0', juice: '#f0e0c0', hp: 2,
  }),
  tireur: mk({
    id: 'bulot', name: 'Bulot', role: 'tireur', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.52, h: 0.5, color: '#e8c8a8', top: '#f4dcc0', face: { mouth: 'moue' },
    extra: (s) => {
      // Coquille en spirale pointue, portée en arrière et au-dessus.
      const rings: [number, number, number][] = [[0.66, -0.2, 0.52], [0.52, -0.26, 0.75], [0.38, -0.3, 0.94], [0.26, -0.33, 1.09]];
      rings.forEach(([d, x, y], i) => s.ball(d, { color: i % 2 ? '#8a5a3a' : '#b8845a', top: '#d8a878', pos: [x, y, 0], scale: [1, 0.62, 1] }));
      s.cyl(0.28, 0, 0.16, 6, { color: '#8a5a3a', pos: [-0.35, 1.28, 0], rot: [0, 0, 0.2] });
    },
    projectile: shot.pellet('#b8845a', 0.16), limb: '#7a5a40', radius: 0.32,
    skin: '#b8845a', flesh: '#e8c8a8', juice: '#d8b890', hp: 2,
  }),
  costaud: mk({
    id: 'sazae', name: 'Sazae', role: 'costaud', family: 'coquillages', matter: MER,
    kind: 'ball', w: 1.2, h: 1.25, color: '#3f5a48', top: '#6a8a6a', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents', skinDark: '#101a12' },
    extra: (s) => {
      // Turban épineux.
      s.ball(0.75, { color: '#4a6a52', top: '#7a9a78', pos: [-0.18, 1.3, 0], scale: [1, 0.75, 1] });
      s.ball(0.45, { color: '#3f5a48', top: '#6a8a6a', pos: [-0.3, 1.64, 0], scale: [1, 0.8, 1] });
      const spikes: [number, number, number, number, number][] = [
        [-0.1, 1.45, 0.45, 0.85, 0], [-0.1, 1.45, -0.45, -0.85, 0], [-0.15, 0.95, 0.66, 1.35, 0], [-0.15, 0.95, -0.66, -1.35, 0],
        [-0.3, 1.9, 0, 0, 0.3], [-0.55, 1.45, 0, 0, 1.0], [-0.15, 0.4, 0.62, 1.8, 0], [-0.15, 0.4, -0.62, -1.8, 0],
      ];
      for (const [x, y, z, rx, rz] of spikes) s.cyl(0.42, 0, 0.2, 6, { color: '#a8a888', top: '#e8e0c0', pos: [x, y, z], rot: [rx, 0, rz] });
    },
    limb: '#2a3a2e', skin: '#4a6a52', flesh: '#d8c8a0', juice: '#a8b890', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'hamaguri', name: 'Hamaguri', role: 'soutien', family: 'coquillages', matter: MER,
    kind: 'ball', w: 0.86, h: 0.74, d: 0.5, color: '#b88a5a', top: '#f0dcc0', acc: [['beret', '#3a1e2e']],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      for (const z of [-0.2, 0.05, 0.24]) strip(s, b, z, 0.03, 0.22, 0.05, '#6a4a30');
    },
    offhand: (s) => {
      shield('#8a6a48', '#e8d0b0')(s);
      for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) tube(s, [0.19, -0.2, 0], [0.19, -0.2 + Math.cos(a) * 0.5, Math.sin(a) * 0.34], 0.04, '#6a4a30');
    },
    limb: '#5a3a24', skin: '#c8a070', flesh: '#f8e8d0', juice: '#e8d8b8', hp: 4,
  }),
  caid: mk({
    id: 'mere-huitre', name: 'La Mère Huître', role: 'caid', family: 'coquillages', matter: MER, ingredient: 'Perle de la Mère Huître',
    kind: 'ball', w: 1.7, h: 1.5, d: 1.5, color: '#c8c0b0', top: '#f0e8d8', acc: [['boucle', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus', spread: 0.17 },
    extra: (s) => {
      // Deux valves rugueuses : le couvercle dressé derrière, la cuvette dessous.
      const rock = ['#5a5a52', '#7a786c'];
      for (let i = 0; i < 11; i++) {
        const a = -1.75 + (i / 10) * 3.5;
        s.ball(0.72, { color: rock[i % 2], top: '#9a988a', pos: [-0.55 - (i % 3) * 0.06, 1.05 + Math.cos(a) * 1.3, Math.sin(a) * 1.28], scale: [0.55, 1, 1] });
      }
      s.ball(2.4, { color: '#4a4a44', top: '#b8b4a8', pos: [-0.62, 1.05, 0], scale: [0.28, 1.1, 1] });
      s.ball(2.1, { color: '#6a685e', top: '#8a887a', pos: [-0.05, 0.12, 0], scale: [0.85, 0.3, 1.1] });
      // Collier de perles.
      for (let i = -5; i <= 5; i++) {
        const u = i / 5;
        const z = u * 0.6;
        const y = 0.45 - (1 - u * u) * 0.16;
        s.ball(0.15, { color: '#f8f4ff', pos: [0.62 * Math.sqrt(1 - u * u * 0.45) + 0.14, y, z], shade: 0.1 });
      }
      s.ball(0.34, { color: '#f8f4ff', top: '#ffffff', pos: [-0.3, 1.72, 0], shade: 0.15 });
    },
    limb: '#4a4a44', skin: '#8a887a', flesh: '#f0e8d8', juice: '#d8d4c8', scale: 1.2, radius: 1.0, hp: 14,
  }),
};

// --- 3. Crustacés et céphalopodes : « Les Pinces » -------------------------------

export const PINCES = {
  sbire: mk({
    id: 'crevette', name: 'Crevette', role: 'sbire', family: 'pinces', matter: MER,
    kind: 'bean', w: 0.46, h: 0.82, color: '#f0784a', top: '#ffa878', acc: [['bandana', '#2a6a5a']],
    extra: (s, b) => {
      for (const y of [0.1, 0.22]) s.box(0.02, 0.04, b.half(y) * 1.7, { color: '#fff0e0', pos: [b.front(y) + 0.008, y, 0], shade: 0 });
      // Queue en éventail recourbée et longues antennes.
      strand(s, [[-0.12, 0.45, 0], [-0.42, 0.55, 0], [-0.5, 0.85, 0]], 0.2, '#e86a3a', '#ff9868');
      for (const k of [-1, 1]) {
        fin(s, [[0, 0], [k * 0.22, 0.2], [k * 0.05, 0.26]], [-0.5, 0.88, 0], '#d8481a');
        strand(s, [[0.08, 0.76, k * 0.08], [0.1, 1.12, k * 0.3], [-0.2, 1.22, k * 0.55]], 0.028, '#c83a1a');
      }
    },
    limb: '#a83a1a', skin: '#f0784a', flesh: '#ffe0d0', juice: '#ff9a70', hp: 3,
  }),
  rapide: mk({
    id: 'hotaru', name: 'Calmar luciole', role: 'rapide', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.36, h: 0.5, color: '#8a4a7a', top: '#b86a9a', face: { brow: 'sournois', mouth: 'dents' },
    extra: (s, b) => {
      s.cyl(0.42, 0, b.w, 8, { color: '#b86a9a', top: '#d890b8', pos: [0, b.y1 + 0.2, 0] });
      for (const k of [-1, 1]) fin(s, [[0, 0], [k * 0.24, 0.1], [0, 0.26]], [0, b.y1 + 0.12, k * 0.05], '#c87aa8');
      for (const [y, z] of [[0.08, 0.06], [0.14, -0.09], [0.6, 0.02]]) s.ball(0.07, { color: '#8af8ff', pos: [0.18, y, z], shade: 0 });
      for (const z of [-0.2, -0.07, 0.07, 0.2]) strand(s, [[-0.05, 0.06, z * 0.7], [-0.16, -0.06, z * 1.4], [-0.3, 0.02, z * 1.7]], 0.05, '#a85a8a');
    },
    limb: '#5a2a50', skin: '#a85a8a', flesh: '#f0d8e8', juice: '#6a3a6a', hp: 2,
  }),
  tireur: mk({
    id: 'encornet', name: 'Encornet', role: 'tireur', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.52, h: 0.82, color: '#e8d8d0', top: '#f4ece8', face: { mouth: 'moue' },
    extra: (s, b) => {
      s.cyl(0.55, 0, b.w * 1.02, 8, { color: '#f0e4de', top: '#d890a0', pos: [0, b.y1 + 0.26, 0] });
      for (const k of [-1, 1]) fin(s, [[0, 0], [k * 0.46, 0.05], [0, 0.46]], [-0.02, b.y1 + 0.04, k * 0.08], '#d89aa8', '#e8b8c0');
      for (const k of [-1, 1]) {
        tentacle(s, [0.1, 0.14, k * 0.2], [0.2, -0.16, k * 0.4], [0.3, 0.02, k * 0.52], 0.13, '#d8a8b0');
        tentacle(s, [-0.1, 0.14, k * 0.24], [-0.1, -0.1, k * 0.55], [-0.1, 0.22, k * 0.62], 0.12, '#d8a8b0');
      }
      dots(s, [[0.27, 0.16, 0.08], [0.27, 0.1, -0.1], [0.26, 0.74, 0.1]], 0.05, '#c86a7a');
    },
    projectile: (s) => {
      s.ball(0.26, { color: '#14101c', shade: 0 });
      s.ball(0.14, { color: '#241c30', pos: [0.14, 0.05, 0], shade: 0 });
    },
    limb: '#8a6a70', skin: '#e8d0cc', flesh: '#fff8f4', juice: '#241c30', hp: 2,
  }),
  costaud: mk({
    id: 'crabe', name: 'Crabe', role: 'costaud', family: 'pinces', matter: MER,
    kind: 'ball', w: 1.3, h: 0.9, d: 1.5, color: '#b8301a', top: '#e85a30', acc: [['chaine', '#e2b33c']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      // Grosses pinces dressées, pattes latérales, bords dentés.
      for (const k of [-1, 1]) {
        strand(s, [[0, 0.55, k * 0.65], [0.05, 0.85, k * 0.98]], 0.18, '#a82a18');
        claw(s, [0.1, 1.1, k * 1.02], 1.5, '#c8381c', '#f07848');
        for (let i = 0; i < 3; i++) strand(s, [[-0.2 - i * 0.14, 0.4 - i * 0.06, k * 0.62], [-0.22 - i * 0.16, 0.5 - i * 0.04, k * 1.0], [-0.22 - i * 0.18, 0.08, k * 1.18]], 0.1, '#a82a18', '#d84a28');
      }
      for (const z of [-0.45, -0.22, 0.22, 0.45]) s.cyl(0.16, 0, 0.12, 5, { color: '#f07848', pos: [0.05, b.y1 - 0.02 - Math.abs(z) * 0.18, z] });
    },
    limb: '#7a1c10', radius: 0.7, skin: '#c8381c', flesh: '#fff0e0', juice: '#f08050', stain: 6, hp: 7,
  }),
  soutien: mk({
    id: 'tako-wasa', name: 'Tako-wasa', role: 'soutien', family: 'pinces', matter: MER,
    kind: 'drum', w: 0.7, h: 0.62, color: '#3a5a7a', top: '#4a6a8a', acc: [],
    face: { brow: 'blase', mouth: 'moue' },
    extra: (s, b) => {
      // Coupelle pleine de morceaux de poulpe, nappée de wasabi.
      s.cyl(0.08, 0.8, 0.76, 12, { color: '#e8e4d8', pos: [0, b.y1, 0], shade: 0 });
      for (const [x, z] of [[0.14, 0.14], [-0.1, -0.16], [0.1, -0.2], [-0.18, 0.12]]) s.ball(0.24, { color: '#c8708a', top: '#e8a0b0', pos: [x, b.y1 + 0.09, z] });
      s.ball(0.28, { color: '#7ab83a', top: '#b8e06a', pos: [0, b.y1 + 0.24, 0], scale: [1, 0.8, 1] });
      tentacle(s, [-0.1, b.y1 + 0.1, 0.2], [-0.1, b.y1 + 0.6, 0.36], [0, b.y1 + 0.4, 0.56], 0.14, '#b8607a', '#f0c0c8');
    },
    offhand: shield('#3a5a7a', '#e8e4d8'), limb: '#2a3a50',
    skin: '#c8708a', flesh: '#f8e0e4', juice: '#9ac85a', hp: 4,
  }),
  caid: mk({
    id: 'maitre-poulpe', name: 'Maître Poulpe', role: 'caid', family: 'pinces', matter: MER, ingredient: 'Encre de Maître Poulpe',
    kind: 'ball', w: 1.8, h: 2.3, color: '#9a2a4a', top: '#d0586a', acc: [['chaine', '#e2b33c']],
    face: { brow: 'sournois', mouth: 'rictus', toothpick: true },
    extra: (s, b) => {
      for (const k of [-1, 1]) {
        tentacle(s, [0.1, 0.4, k * 0.6], [0.5, -0.4, k * 1.3], [0.55, 0.3, k * 1.55], 0.44, '#a83454', '#f0b0b8');
        tentacle(s, [-0.2, 0.5, k * 0.7], [-0.2, 0.0, k * 1.9], [-0.1, 1.2, k * 1.75], 0.4, '#8a2444', '#e898a8');
        tentacle(s, [-0.45, 0.8, k * 0.6], [-0.7, 1.2, k * 1.6], [-0.4, 2.2, k * 1.25], 0.34, '#8a2444');
      }
      for (const [y, z] of [[2.0, 0.3], [2.1, -0.2], [1.75, -0.55]]) s.ball(0.24, { color: '#e8808a', pos: [b.surf(y, z) - 0.04, y, z], scale: [0.4, 1, 1], shade: 0 });
      // Pinceau calé derrière l'oreille : il signe à l'encre.
      tube(s, [0, 1.9, -0.85], [0.1, 2.75, -1.15], 0.09, '#c8a060');
      s.cyl(0.32, 0, 0.18, 6, { color: '#14101c', pos: [0.13, 2.9, -1.2], rot: [-0.35, 0, -0.12] });
    },
    limb: '#6a1a34', skin: '#a83454', flesh: '#f8e0e4', juice: '#241c30', scale: 1.2, radius: 1.1, stain: 8, hp: 14,
  }),
};

// --- 4. Algues et légumes marinés : « La Saumure » -------------------------------

export const SAUMURE = {
  sbire: mk({
    id: 'concombre-battu', name: 'Concombre battu', role: 'sbire', family: 'saumure', matter: L,
    kind: 'long', w: 0.34, h: 0.84, color: '#2e6a22', top: '#4f8f32', acc: [['bandeau', '#f4f1e8']],
    extra: (s, b) => {
      // Fendu et cabossé : la chair claire apparaît.
      s.cyl(0.05, 0.3, 0.3, 7, { color: '#cfe89a', pos: [0, b.y1 + 0.1, 0], rot: [0.3, 0, 0.35], shade: 0 });
      for (const y of [0.1, 0.19]) s.box(0.02, 0.05, 0.2, { color: '#cfe89a', pos: [b.front(y) + 0.008, y, y - 0.1], rot: [0.5, 0, 0], shade: 0 });
      for (const [y, z] of [[0.3, 0.14], [0.6, -0.13], [0.74, 0.11]]) dots(s, [[b.surf(y, z), y, z]], 0.05, '#8ab85a');
    },
    limb: '#2a4a1a', skin: '#3f7a2a', flesh: '#d8eea8', juice: '#a8d870', hp: 3,
  }),
  rapide: mk({
    id: 'gari', name: 'Gari', role: 'rapide', family: 'saumure', matter: L,
    kind: 'disc', w: 0.56, h: 0.56, d: 0.07, color: '#e8889a', top: '#ffc0cc', acc: [['casquette', '#7a1a3a']],
    face: { brow: 'sournois', mouth: 'dents' },
    extra: (s) => {
      // Fines lamelles ondulées.
      for (const [y, z, rx] of [[0.14, 0.26, 0.7], [0.14, -0.26, -0.7], [0.4, 0.3, 0.25], [0.4, -0.3, -0.25]]) {
        s.ball(0.36, { color: '#f0a0b0', top: '#ffd8e0', pos: [-0.08, y, z], rot: [rx, 0, 0], scale: [0.14, 1, 0.75] });
      }
    },
    limb: '#a84a6a', skin: '#f0a0b0', flesh: '#ffe0e8', juice: '#ffb0c0', hp: 2,
  }),
  tireur: mk({
    id: 'umeboshi', name: 'Umeboshi', role: 'tireur', family: 'saumure', matter: L,
    kind: 'ball', w: 0.66, h: 0.62, color: '#8a1830', top: '#c83048', acc: [['beret', '#3f6b2a']],
    face: { mouth: 'moue', skinDark: '#20040a' },
    extra: (s, b) => {
      // Peau toute fripée.
      for (const [y, z, r] of [[0.08, 0.1, 0.5], [0.16, -0.14, -0.4], [0.5, 0.2, -0.6], [0.52, -0.18, 0.7]]) {
        s.box(0.03, 0.14, 0.028, { color: '#5a0c1c', pos: [b.surf(y, z), y, z], rot: [r, 0, 0], shade: 0 });
      }
      fin(s, [[0, 0], [0.3, 0.14], [0.1, 0.26]], [-0.05, b.y1 - 0.04, 0.02], '#4f8a2e', '#7ab83a');
    },
    projectile: shot.pellet('#c83048', 0.15), limb: '#5a1020',
    skin: '#a82038', flesh: '#e86070', juice: '#c83048', hp: 2,
  }),
  costaud: mk({
    id: 'takuan', name: 'Takuan', role: 'costaud', family: 'saumure', matter: L,
    kind: 'long', w: 0.92, h: 1.65, color: '#e0a818', top: '#ffd838', acc: [['chaine', '#e2b33c'], ['bandana', '#5a2a7a']],
    face: { mouth: 'dents' },
    extra: (s, b) => {
      for (const y of [0.14, 0.34, 1.34]) s.cyl(0.035, b.w * 0.99, b.w * 0.99, 10, { color: '#b88410', pos: [0, y, 0], shade: 0 });
      for (const [a, l] of [[-0.7, 0.5], [-0.15, 0.68], [0.35, 0.55], [0.8, 0.42]]) {
        fin(s, [[-0.06, 0], [0.06, 0], [0.13, l * 0.8], [0, l], [-0.13, l * 0.8]], [-0.2, b.y1 - 0.05, a * 0.3], '#5a8a2a', '#8ab84a', a);
      }
    },
    limb: '#8a6a10', skin: '#f0c020', flesh: '#ffe880', juice: '#f0d040', stain: 5, hp: 7,
  }),
  soutien: mk({
    id: 'wakame', name: 'Wakame', role: 'soutien', family: 'saumure', matter: L,
    kind: 'dome', w: 0.74, h: 0.82, color: '#14502e', top: '#2a7a46', acc: [],
    face: { brow: 'blase', mouth: 'moue', skinDark: '#04140a' },
    extra: (s, b) => {
      // Rubans ondulés qui retombent comme une chevelure.
      for (const k of [-1, 1]) {
        strand(s, [[0, b.y1, k * 0.08], [-0.05, 0.72, k * 0.38], [0, 0.45, k * 0.45], [-0.05, 0.22, k * 0.56], [0, 0.02, k * 0.48]], 0.13, '#1c6238', '#3a9a58');
        strand(s, [[-0.1, b.y1, k * 0.05], [-0.3, 0.9, k * 0.2], [-0.36, 0.5, k * 0.32]], 0.13, '#14502e');
        strand(s, [[0, b.y1, 0], [0.02, b.y1 + 0.18, k * 0.14], [0, b.y1 + 0.12, k * 0.3]], 0.1, '#2a7a46');
      }
    },
    offhand: shield('#1c6238', '#5ab870'), limb: '#14502e',
    skin: '#1c6238', flesh: '#5ab870', juice: '#4a9a60', leaf: '#1c6238', hp: 4,
  }),
  caid: mk({
    id: 'pere-saumure', name: 'Le Père Saumure', role: 'caid', family: 'saumure', matter: L, ingredient: 'Pierre du Père Saumure',
    kind: 'drum', w: 2.0, h: 1.9, color: '#8a5a2e', top: '#c89058', acc: [['chaine', '#e2b33c']],
    face: { brow: 'colere', mouth: 'moue' },
    extra: (s, b) => {
      // Tonneau à marinade : cerclages, douves, pierre de presse sur la tête.
      for (const y of [0.16, 0.42, b.y1 - 0.2]) s.cyl(0.1, b.w * 1.04, b.w * 1.04, 16, { color: '#c8b890', top: '#e8d8b0', pos: [0, y, 0], shade: 0.1 });
      for (const z of [-0.7, -0.42, 0.42, 0.7]) strip(s, b, z, 0.05, b.h, 0.035, '#5a3818');
      s.ball(1.75, { color: '#6a6a6e', top: '#a8a8ac', pos: [-0.1, b.y1 + 0.34, 0], scale: [0.9, 0.55, 1] });
      s.ball(0.7, { color: '#7a7a7e', top: '#b8b8bc', pos: [0.1, b.y1 + 0.7, 0.3], scale: [1, 0.7, 1] });
      // Corde nouée et moustache de sel.
      s.cyl(0.09, 1.8, 1.8, 12, { color: '#d8c090', pos: [-0.1, b.y1 + 0.34, 0], shade: 0 });
      for (const k of [-1, 1]) tube(s, [1.04, 0.86, k * 0.04], [0.98, 0.64, k * 0.52], 0.15, '#f4f1e8', '#ffffff', 0.04);
      // Légumes qui débordent.
      for (const [z, c] of [[-0.8, '#e0a818'], [0.82, '#4f8a32']] as const) s.cyl(0.8, 0.2, 0.3, 7, { color: c, pos: [-0.3, b.y1 + 0.35, z], rot: [z * 0.7, 0, 0] });
    },
    limb: '#5a3818', skin: '#a87040', flesh: '#e8c898', juice: '#d8c860', scale: 1.2, radius: 1.15, stain: 8, hp: 14,
  }),
};
