// Le Jardin, famille 4 : les fruits, « La Bande à Maracudja ». Écorces vertes et jaunes,
// picots, écailles ; le Quartier-Maître est une noix de coco verte ouverte.

import { bandana, feuille, fiche, fois, grain, lisse, marbre, melange, miette, galet, rgb, tige, tube, type Shape, type V3 } from './cambuse-jardin-outils';

/** Couronne sèche au sommet d'une goyave. */
function couronne(s: Shape, y: number): void {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const c = Math.cos(a), n = Math.sin(a);
    tube(s, [[c * 0.04, y, n * 0.04], [c * 0.09, y + 0.09, n * 0.09], [c * 0.15, y + 0.12, n * 0.15]], (t) => [0.03 * (1 - t * 0.85), 0.018 * (1 - t * 0.8)], 5, 4, marbre('#4a3a14', '#9a8a30', y, y + 0.12));
  }
  miette(s, [0, y + 0.02, 0], 0.06, '#4a2a0c');
}

export const FRUITS = {
  sbire: fiche({
    id: 'goyave', name: 'Goyave', role: 'sbire', family: 'fruits',
    w: 0.6, lid: '#a4c838',
    table: [[0, 0.06, 0.06], [0.07, 0.22, 0.23], [0.24, 0.31, 0.32], [0.42, 0.3, 0.31], [0.57, 0.21, 0.22], [0.66, 0.05, 0.05]],
    peint: (p) => {
      let c = melange(rgb('#6a9a18'), rgb('#d0e050'), lisse(0, 0.6, p[1]) * 0.6 + grain(p, 5) * 0.4);
      c = melange(c, rgb('#f0906a'), lisse(0.55, 0.8, grain(p, 4, 8)) * 0.6 * (p[2] > 0.08 ? 1 : 0.2));
      return fois(c, 1 - 0.18 * lisse(0.7, 0.85, grain(p, 22, 3)));
    },
    vol: { lustre: 0.45 },
    plus: (s, b) => {
      couronne(s, 0.64);
      bandana(s, b, 0.53, 0.08, '#d8432f');
      feuille(s, [[-0.1, 0.62, 0.05], [-0.14, 0.82, 0.18], [-0.06, 0.82, 0.38]], 0.18, '#3a7428', '#74b044', { plat: [1, 0, 0] });
    },
    face: { y: 0.33 },
    limb: '#5a7a1c', skin: '#a4c838', flesh: '#f49880', juice: '#f07868', hp: 3,
  }),

  rapide: fiche({
    id: 'quenette', name: 'Quenette', role: 'rapide', family: 'fruits',
    w: 0.42, lid: '#78a42c',
    table: [[0.08, 0.06, 0.06], [0.13, 0.17, 0.17], [0.27, 0.22, 0.22], [0.41, 0.17, 0.17], [0.47, 0.06, 0.06]],
    peint: marbre('#3e6a14', '#98c040', 0.08, 0.47, 0.14, 15),
    vol: { lustre: 0.5 },
    plus: (s) => {
      // La grappe : billes autour et derrière, sur leur rameau.
      for (const [x, y, z, r] of [[-0.06, 0.5, -0.19, 0.14], [-0.1, 0.56, 0.14, 0.15], [-0.14, 0.27, 0.27, 0.14], [-0.12, 0.2, -0.27, 0.13], [-0.1, 0.02, 0.1, 0.13], [-0.22, 0.45, -0.02, 0.15], [-0.02, 0.03, -0.12, 0.11], [-0.05, 0.72, -0.03, 0.11]]) {
        s.ball(r * 2, { color: '#3c6412', top: '#a8cc48', pos: [x, y, z], shade: 0.2 });
        miette(s, [x + r * 0.9, y + r * 0.35, z - r * 0.2], 0.018, '#e8f4a0', 0.6);
      }
      tige(s, [[-0.2, 0.2, 0], [-0.24, 0.6, 0.02], [-0.14, 0.92, 0.04]], 0.035, 0.025, '#7a5a24');
      for (const k of [-1, 1]) feuille(s, [[-0.16, 0.88, 0.04], [-0.14, 1.04, k * 0.18], [-0.06, 1.0, k * 0.34]], 0.16, '#3a7428', '#78b444', { plat: [1, 0, 0], frise: 0 });
    },
    face: { y: 0.3, brow: 'sournois', mouth: 'dents' },
    limb: '#4a5a14', skin: '#78a42c', flesh: '#f8c880', juice: '#f0b060', radius: 0.32, hp: 2,
  }),

  tireur: fiche({
    id: 'maracudja', name: 'Maracudja', role: 'tireur', family: 'fruits',
    w: 0.56, lid: '#eab01c',
    table: [[0, 0.07, 0.07], [0.08, 0.2, 0.21], [0.28, 0.3, 0.31], [0.55, 0.28, 0.29], [0.74, 0.18, 0.19], [0.85, 0.04, 0.04]],
    peint: (p) => {
      let c = melange(rgb('#c07c04'), rgb('#ffdc34'), lisse(0, 0.75, p[1]) * 0.7 + grain(p, 6) * 0.3);
      // Rides brunes.
      c = melange(c, rgb('#8a4a08'), lisse(0.55, 0.72, grain([p[0] * 2.4, p[1], p[2] * 2.4], 7, 4)) * 0.65);
      return melange(c, rgb('#f8f0b0'), lisse(0.78, 0.86, grain(p, 24, 1)) * 0.6);
    },
    vol: { rangs: 14, seg: 30, lustre: 0.3, relief: (a, y) => 1 + (grain([a * 6, y * 13, 0], 1) - 0.5) * 0.17 * lisse(0.45, 1.0, Math.abs(a) + Math.abs(y - 0.42)) },
    plus: (s) => {
      // Chef de bande : boucle d'oreille, houppe et vrille.
      tube(s, Array.from({ length: 9 }, (_, i): V3 => [0.02 + Math.cos(i * 0.785) * 0.06, 0.34 + Math.sin(i * 0.785) * 0.06, -0.325]), () => [0.016, 0.016], 14, 5, rgb('#f8d048'), { lustre: 0.85 });
      tige(s, [[0, 0.82, 0], [0.0, 0.94, 0.02], [-0.08, 0.98, 0.08]], 0.035, 0.025, '#6a7a24');
      for (let i = 0; i < 3; i++) {
        const k = i - 1;
        feuille(s, [[-0.02, 0.86, k * 0.04], [-0.06, 1.02, k * 0.16], [0.02 - Math.abs(k) * 0.05, 1.0, k * 0.34]], 0.17, '#32682a', '#68a440', { plat: [1, 0, 0] });
      }
    },
    projectile: (s) => {
      galet(s, { y: 0, contour: (a) => [Math.cos(a) * 0.1, Math.sin(a) * 0.1], avant: 0.07, seg: 14 }, (p) => (grain(p, 24) > 0.62 ? rgb('#1c1006') : rgb('#ffb414')));
    },
    face: { y: 0.45, mouth: 'moue' },
    limb: '#8a5a08', skin: '#eab01c', flesh: '#ffc830', juice: '#ffb010', hp: 2,
  }),

  costaud: fiche({
    id: 'corossol', name: 'Corossol', role: 'costaud', family: 'fruits',
    w: 1.0, lid: '#4a8a2a',
    table: [[0, 0.04, 0.04], [0.1, 0.18, 0.2], [0.35, 0.32, 0.36], [0.7, 0.45, 0.52], [1.05, 0.5, 0.62], [1.32, 0.42, 0.55], [1.5, 0.22, 0.34], [1.55, 0.04, 0.06]],
    peint: marbre('#1e4a14', '#62a634', 0, 1.5, 0.16, 7),
    // Cœur vert, de travers : la pointe en bas, deux épaules en haut.
    vol: { rangs: 18, seg: 28, lustre: 0.35, cz: (y) => 0.16 * Math.max(0, 0.55 - y) ** 2 * 3, relief: (a, y) => (y > 1.34 ? 1 - 0.1 * Math.max(0, Math.cos(a * 2)) : 1) },
    plus: (s, b) => {
      // Picots crochus en quinconce, le visage reste dégagé.
      for (let j = 0; j < 9; j++) {
        const y = 0.2 + j * 0.155;
        const n = Math.round(5 + b.half(y) * 15);
        for (let i = 0; i < n; i++) {
          const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2;
          if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.82 && y > 0.52 && y < 1.2) continue;
          if (Math.cos(a) < -0.55) continue;
          const x = Math.cos(a) * b.front(y), z = Math.sin(a) * b.half(y) + 0.16 * Math.max(0, 0.55 - y) ** 2 * 3;
          const d: V3 = [Math.cos(a) * 0.085, 0.05, Math.sin(a) * 0.085];
          tube(s, [[x * 0.97, y, z * 0.97], [x + d[0], y + d[1], z + d[2]]], (t) => [0.036 * (1 - t) + 0.003, 0.036 * (1 - t) + 0.003], 2, 4, (p) => melange(rgb('#3a7420'), rgb('#c8e470'), lisse(0.2, 0.9, Math.hypot(p[0] - x, p[2] - z) / 0.09)), { lustre: 0.3 });
        }
      }
      tige(s, [[0, 1.5, 0], [0.01, 1.68, -0.02], [-0.06, 1.76, -0.12]], 0.075, 0.045, '#6a5a24');
      feuille(s, [[-0.02, 1.62, 0], [-0.08, 1.82, 0.22], [0.0, 1.72, 0.5]], 0.32, '#2c5c22', '#5c9634', { plat: [1, 0, 0] });
    },
    face: { y: 0.92, mouth: 'dents', spread: 0.125, size: 1.5, skinDark: '#0c1c04' },
    limb: '#2e5a1c', skin: '#4a8a2a', flesh: '#fbf8ec', juice: '#f0ecd8', radius: 0.62, hp: 7,
  }),

  soutien: fiche({
    id: 'pomme-cannelle', name: 'Pomme-cannelle', role: 'soutien', family: 'fruits',
    w: 0.66, lid: '#8aa468',
    table: [[0, 0.12, 0.12], [0.08, 0.27, 0.28], [0.26, 0.345, 0.36], [0.46, 0.33, 0.345], [0.62, 0.24, 0.25], [0.72, 0.08, 0.08]],
    peint: marbre('#4a6438', '#a8bc7c', 0, 0.7, 0.1),
    vol: { lustre: 0.2 },
    plus: (s, b) => {
      // Écailles bombées qui se chevauchent.
      for (let j = 0; j < 6; j++) {
        const y = 0.1 + j * 0.115;
        const n = Math.round(6 + b.half(y) * 16);
        for (let i = 0; i < n; i++) {
          const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2;
          const u = Math.atan2(Math.sin(a), Math.cos(a));
          if (Math.abs(u) < 0.85 && y > 0.14 && y < 0.56) continue;
          if (Math.cos(a) < -0.6) continue;
          const c = Math.cos(a), sn = Math.sin(a);
          const x = c * b.front(y), z = sn * b.half(y);
          tube(s, [[x * 0.93, y + 0.07, z * 0.93], [x * 1.1, y + 0.01, z * 1.1], [x * 1.05, y - 0.05, z * 1.05]], (t) => [0.075 * Math.sin(Math.PI * (0.12 + t * 0.8)), 0.035 * Math.sin(Math.PI * (0.12 + t * 0.8))], 4, 5,
            (p) => melange(rgb('#687c48'), rgb('#d0dca0'), lisse(y + 0.05, y - 0.05, p[1])), { plat: [-sn, 0, c], lustre: 0.25 });
        }
      }
      tige(s, [[0, 0.68, 0], [-0.02, 0.82, 0.0], [-0.08, 0.86, -0.08]], 0.045, 0.028, '#6a5024');
      feuille(s, [[-0.02, 0.74, 0], [-0.1, 0.92, 0.18], [-0.02, 0.86, 0.4]], 0.2, '#3a7428', '#74b044', { plat: [1, 0, 0] });
    },
    offhand: (s) => {
      // Éventail de feuilles et volutes de parfum.
      for (let i = -2; i <= 2; i++) feuille(s, [[0.1, -0.06, 0], [0.12, 0.2 - Math.abs(i) * 0.02, i * 0.12], [0.12, 0.42 - Math.abs(i) * 0.07, i * 0.24]], 0.17, '#32682a', '#8abc50', { plat: [0, 0, 1], frise: 0 });
      for (const [z, k] of [[-0.14, 1], [0.16, -1]]) tube(s, [[0.14, 0.45, z], [0.14, 0.56, z + k * 0.09], [0.14, 0.68, z - k * 0.02], [0.14, 0.76, z + k * 0.07]], (t) => [0.028 * Math.sin(Math.PI * (0.1 + t * 0.85)), 0.02], 12, 4, rgb('#fff0c8'), { lustre: 0.3 });
    },
    face: { y: 0.34, brow: 'blase', mouth: 'sourire' },
    limb: '#4a5a28', skin: '#8aa468', flesh: '#fbf4e0', juice: '#f0e8c8', hp: 4,
  }),

  caid: fiche({
    id: 'quartier-maitre-coco', name: 'Quartier-Maître Coco', role: 'caid', family: 'fruits', ingredient: 'Coco du Quartier-Maître',
    w: 1.5, lid: '#5a9c28',
    // Noix verte : ventre rond, trois pans doux, calotte tranchée net.
    table: [[0.02, 0.12, 0.12], [0.12, 0.42, 0.44], [0.4, 0.68, 0.72], [0.9, 0.84, 0.9], [1.4, 0.8, 0.86], [1.8, 0.64, 0.68], [2.02, 0.5, 0.53]],
    peint: (p) => {
      const a = Math.atan2(p[2], p[0]);
      let c = melange(rgb('#2e6a14'), rgb('#8cc43c'), lisse(0.1, 1.8, p[1]) * 0.75 + grain(p, 3) * 0.25);
      c = melange(c, rgb('#c8d850'), lisse(0.55, 0.8, grain([p[0], p[1] * 0.35, p[2]], 6, 2)) * 0.4);
      c = melange(c, rgb('#a87c28'), lisse(0.62, 0.8, grain(p, 5, 9)) * 0.45 * lisse(0.8, 0.2, p[1]));
      // Arêtes claires entre les trois pans, hors du visage.
      return fois(c, 1 + 0.18 * lisse(0.85, 1, Math.cos(a * 3 + Math.PI)));
    },
    vol: { rangs: 18, seg: 36, lustre: 0.5, relief: (a) => 1 + 0.045 * Math.cos(a * 3 + Math.PI) },
    plus: (s, b) => {
      const R = 0.515;
      // Tranche : écorce, bourre ivoire, chair blanche, puis l'eau.
      const anneau = (r: number, y: number, ep: number, c: string, lustre: number) => tube(s, Array.from({ length: 10 }, (_, i): V3 => [Math.cos(i * 0.628) * r, y, Math.sin(i * 0.628) * r * 1.05]), () => [ep, ep * 0.7], 30, 6, rgb(c), { ferme: true, plat: [0, 1, 0], lustre });
      anneau(R - 0.015, 2.015, 0.06, '#e8e0a8', 0.2);
      anneau(R - 0.1, 2.04, 0.07, '#f8f6ec', 0.55);
      s.cyl(0.05, (R - 0.15) * 2, (R - 0.15) * 2, 24, { color: '#cfe8d8', top: '#e8f8ec', pos: [0, 2.01, 0], shade: 0 });
      miette(s, [0.16, 2.06, -0.14], 0.05, '#ffffff', 0.7);
      // Paille à spirale rouge et blanche, coudée.
      const paille: V3[] = [[0.02, 1.95, 0.08], [0.08, 2.45, 0.18], [0.14, 2.8, 0.28], [0.3, 2.9, 0.55]];
      tube(s, paille, () => [0.05, 0.05], 30, 8, (p, i) => ((Math.floor(p[1] * 9 + i / 4) & 1) === 0 ? rgb('#d8432f') : rgb('#f0e8d8')), { lustre: 0.6 });
      // Petit parasol planté dans la chair, penché.
      const pied: V3 = [-0.06, 1.98, -0.22], tete: V3 = [-0.14, 2.68, -0.6];
      tige(s, [pied, tete], 0.018, 0.016, '#d8b070');
      for (let i = 0; i < 10; i++) {
        const a0 = (i / 10) * Math.PI * 2, a1 = ((i + 1) / 10) * Math.PI * 2;
        const pt = (a: number, r: number, y: number): V3 => [tete[0] + Math.cos(a) * r, tete[1] + y - Math.cos(a) * r * 0.1 + Math.sin(a) * r * 0.32, tete[2] + Math.sin(a) * r];
        const col = i % 2 ? '#eaa021' : '#1f9e9a';
        feuille(s, [pt((a0 + a1) / 2, 0.02, 0.07), pt((a0 + a1) / 2, 0.24, 0.02), pt((a0 + a1) / 2, 0.42, -0.12)], 0.3, col, col, { plat: [-Math.sin((a0 + a1) / 2), 0, Math.cos((a0 + a1) / 2)], frise: 0 });
        tube(s, [pt(a0, 0.02, 0.09), pt(a0, 0.25, 0.04), pt(a0, 0.43, -0.1)], () => [0.008, 0.008], 4, 3, rgb('#f4ead0'));
      }
      miette(s, [tete[0], tete[1] + 0.12, tete[2]], 0.05, '#d8432f', 0.5);
      // Palmes aux épaules.
      for (const k of [-1, 1]) {
        for (const [dx, dy, l] of [[-0.3, 0.42, 1], [-0.5, 0.1, 0.92], [-0.42, -0.24, 0.8]]) {
          const base: V3 = [-0.12, 1.12, k * 0.78];
          feuille(s, [base, [-0.12 + dx * 0.6, 1.14 + dy * l + 0.1, k * (0.78 + 0.34 * l)], [-0.12 + dx, 1.02 + dy * l, k * (0.78 + 0.62 * l)]], 0.3, '#24561c', '#6aa834', { plat: [0, 1, 0.2], frise: 0.35 });
        }
      }
      // Sifflet de manœuvre au cou et trousseau de la cambuse à la ceinture.
      bandana(s, { front: (y) => b.front(y) * 1.03, half: (y) => b.half(y) }, 0.5, 0.13, '#d8432f');
      tube(s, [[b.front(0.5) + 0.05, 0.46, -0.3], [b.front(0.36) + 0.09, 0.3, -0.34], [b.front(0.3) + 0.1, 0.26, -0.36]], () => [0.016, 0.016], 6, 4, rgb('#f4ead0'));
      tube(s, [[b.front(0.3) + 0.11, 0.3, -0.4], [b.front(0.3) + 0.13, 0.14, -0.34]], (t) => [0.04 + lisse(0.7, 1, t) * 0.035, 0.04 + lisse(0.7, 1, t) * 0.035], 6, 8, rgb('#f8d868'), { lustre: 0.85 });
    },
    face: { mouth: 'cri', y: 1.24, spread: 0.19, size: 2.2, skinDark: '#10240a' },
    limb: '#3e7a1e', shoe: '#2a1c10', skin: '#5a9c28', flesh: '#fbfaf2', juice: '#e8f6ee', radius: 1.0, hp: 14,
  }),
};
