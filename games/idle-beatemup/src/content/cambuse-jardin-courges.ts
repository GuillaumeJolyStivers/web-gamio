// Le Jardin, famille 3 : courges et légumes, « Les Gourdes ». Côtes profondes, picots,
// vrilles ; des peaux lisses ou plissées, humides.

import { bandana, feuille, fiche, fois, grain, lisse, marbre, melange, miette, courbeContour, galet, rgb, tige, tube, type Shape, type V3 } from './cambuse-jardin-outils';

/** Picots mous : petites pointes claires semées sur la surface (devant épargné). */
function picots(s: Shape, b: { surf: (y: number, z: number) => number; half: (y: number) => number; front: (y: number) => number }, n: number, y0: number, y1: number, r: number, color: string, cz = (_y: number) => 0): void {
  for (let i = 0; i < n; i++) {
    const y = y0 + ((i + 0.5) / n) * (y1 - y0);
    const a = 0.75 + ((i * 0.618) % 1) * 4.8;
    miette(s, [Math.cos(a) * b.front(y), y, Math.sin(a) * b.half(y) + cz(y)], r, color, 0.3);
  }
}

/** Vrille en tire-bouchon. */
function vrille(s: Shape, p: V3, k: number, sens: number): void {
  const pts: V3[] = Array.from({ length: 11 }, (_, i): V3 => {
    const t = i / 10;
    return [p[0] + Math.sin(t * 13) * 0.06 * k * t, p[1] + t * 0.22 * k + Math.cos(t * 13) * 0.05 * k * t, p[2] + sens * t * 0.3 * k];
  });
  tube(s, pts, (t) => [0.016 * k * (1 - t * 0.7), 0.016 * k * (1 - t * 0.7)], 24, 4, rgb('#6a9a2c'), { lustre: 0.3 });
}

export const COURGES = {
  sbire: fiche({
    id: 'concombre-pays', name: 'Concombre pays', role: 'sbire', family: 'courges',
    w: 0.46, lid: '#8ab83c',
    table: [[0, 0.06, 0.06], [0.05, 0.19, 0.2], [0.18, 0.235, 0.25], [0.5, 0.235, 0.25], [0.68, 0.22, 0.235], [0.78, 0.15, 0.16], [0.82, 0.03, 0.03]],
    peint: (p) => {
      const a = Math.atan2(p[2], p[0]);
      const c = melange(rgb('#4a7a18'), rgb('#b8d858'), lisse(0, 0.8, p[1]) * 0.6 + grain(p, 8) * 0.4);
      // Bandes claires en long.
      return melange(c, rgb('#e4ecb0'), lisse(0.65, 0.95, Math.cos(a * 7)) * 0.55);
    },
    vol: { lustre: 0.5 },
    plus: (s, b) => {
      picots(s, b, 34, 0.08, 0.72, 0.026, '#dcec98');
      bandana(s, b, 0.64, 0.085, '#2a6f8f');
      tige(s, [[0, 0.79, 0], [0.01, 0.9, -0.02], [-0.02, 0.96, -0.09]], 0.04, 0.022, '#6a7a24');
    },
    face: { y: 0.45 },
    limb: '#4a6a1c', skin: '#8ab83c', flesh: '#eef4c8', juice: '#cce490', hp: 3,
  }),

  rapide: fiche({
    id: 'pois-angole', name: 'Pois d’Angole', role: 'rapide', family: 'courges',
    w: 0.4, lid: '#90b830',
    table: [[0.17, 0.05, 0.05], [0.22, 0.15, 0.15], [0.34, 0.2, 0.2], [0.46, 0.15, 0.15], [0.52, 0.05, 0.05]],
    peint: marbre('#5a8a18', '#c4dc4c', 0.17, 0.52, 0.12, 14),
    vol: { lustre: 0.55 },
    plus: (s) => {
      // Deux autres billes et la cosse ouverte derrière.
      for (const [y, z, r] of [[0.08, 0.1, 0.13], [0.66, -0.06, 0.15]] as const) {
        s.ball(r * 2, { color: '#5e8c1a', top: '#cae256', pos: [-0.02, y, z], shade: 0.15 });
        miette(s, [r * 0.85, y + r * 0.45, z - r * 0.3], 0.022, '#f0f8b0', 0.6);
      }
      for (const k of [-1, 1]) {
        tube(s, [[-0.06, -0.14, k * 0.02], [-0.13, 0.08, k * 0.24], [-0.15, 0.4, k * 0.29], [-0.11, 0.7, k * 0.22], [-0.05, 0.94, k * 0.08]], (t) => [0.085 * Math.sin(Math.PI * (0.08 + t * 0.86)) + 0.008, 0.03], 14, 7,
          (p) => melange(melange(rgb('#4a6016'), rgb('#8a9a30'), grain(p, 9)), rgb('#6a2c2a'), lisse(0.55, 0.72, grain(p, 7, 4))), { plat: [0.35, 0, 1], lustre: 0.2 });
      }
      vrille(s, [-0.05, 0.92, 0.06], 0.8, 1);
    },
    face: { y: 0.36, brow: 'sournois' },
    limb: '#4a5a14', skin: '#90b830', flesh: '#e4f0a0', juice: '#c4dc60', radius: 0.3, hp: 2,
  }),

  tireur: fiche({
    id: 'gombo', name: 'Gombo', role: 'tireur', family: 'courges',
    w: 0.44, lid: '#5a9a2a',
    table: [[0, 0.14, 0.14], [0.08, 0.21, 0.21], [0.3, 0.225, 0.225], [0.6, 0.2, 0.2], [0.9, 0.145, 0.145], [1.18, 0.07, 0.07], [1.34, 0.015, 0.015]],
    peint: (p) => {
      const a = Math.atan2(p[2], p[0]);
      const crete = lisse(0.4, 1, Math.cos(a * 6 + Math.PI));
      return fois(melange(rgb('#2e6e16'), rgb('#a4cc44'), lisse(0, 1.3, p[1]) * 0.7 + grain(p, 9) * 0.3), 1 + crete * 0.38 - 0.1);
    },
    // Fusée à côtes, le nez qui part de côté.
    vol: { rangs: 16, seg: 30, lustre: 0.35, cz: (y) => -0.28 * Math.max(0, y - 0.7) ** 2, relief: (a) => 1 + 0.13 * (lisse(-0.2, 1, Math.cos(a * 6 + Math.PI)) - 0.5) },
    plus: (s) => {
      // Calice en collerette : les ailerons de la fusée.
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.95;
        const c = Math.cos(a), n = Math.sin(a);
        feuille(s, [[c * 0.19, 0.15, n * 0.19], [c * 0.29, 0.04, n * 0.29], [c * 0.4, -0.12, n * 0.4]], 0.17, '#4a7a1c', '#8ab83c', { plat: [-n, 0, c], frise: 0 });
      }
      tige(s, [[0, 0.03, 0], [0, -0.1, 0], [-0.04, -0.2, 0]], 0.075, 0.05, '#5a7a20');
      tige(s, [[0, 1.31, -0.11], [0, 1.4, -0.15], [0.02, 1.45, -0.19]], 0.022, 0.012, '#8a6a20');
    },
    projectile: (s) => {
      for (const [x, y] of [[0.07, 0.02], [-0.05, 0.05], [-0.03, -0.06]]) s.ball(0.1, { color: '#c8c8a0', top: '#fbf8e0', pos: [x, y, 0], shade: 0.2 });
    },
    face: { y: 0.55, size: 1.2, spread: 0.095, mouth: 'moue' },
    limb: '#3a5a14', skin: '#5a9a2a', flesh: '#e8f0c0', juice: '#c8dc90', hp: 2,
  }),

  costaud: fiche({
    id: 'christophine', name: 'Christophine', role: 'costaud', family: 'courges',
    w: 1.05, lid: '#a4c868',
    table: [[0, 0.14, 0.18], [0.08, 0.36, 0.46], [0.32, 0.5, 0.62], [0.6, 0.5, 0.6], [0.9, 0.4, 0.46], [1.18, 0.31, 0.34], [1.4, 0.24, 0.27], [1.52, 0.06, 0.07]],
    peint: (p) => {
      const a = Math.atan2(p[2], p[0]);
      let c = melange(rgb('#729c3c'), rgb('#cfe48c'), lisse(0, 1.3, p[1]) * 0.8 + grain(p, 6) * 0.2);
      c = fois(c, 1 - 0.34 * lisse(0.9, 0.995, Math.cos(a * 5 + Math.PI + Math.sin(p[1] * 6) * 0.3)));
      // Grande bouche boudeuse : le pli profond du bas.
      return fois(c, 1 - 0.55 * Math.exp(-(((p[1] - 0.3 + p[2] * p[2] * 0.45) / 0.035) ** 2)) * (Math.abs(a) < 1.2 ? 1 : 0));
    },
    vol: {
      rangs: 18, seg: 28, lustre: 0.35,
      relief: (a, y) => (1 - 0.1 * lisse(0.6, 1, Math.cos(a * 5 + Math.PI + Math.sin(y * 6) * 0.3))) * (1 + 0.035 * (grain([a * 5, y * 9, 0], 1) - 0.5)),
    },
    plus: (s, b) => {
      // Lèvres du pli, qui débordent.
      for (const [y, r, c] of [[0.36, 0.05, '#b4d474'], [0.21, 0.07, '#94ba52']] as const) {
        const pts: V3[] = [-0.3, -0.16, 0, 0.16, 0.3].map((z): V3 => [b.surf(y - z * z * 0.45, z) + 0.015, y - z * z * 0.45, z]);
        tube(s, pts, (t) => { const k = r * (0.35 + 0.65 * Math.sin(Math.PI * t)); return [k, k]; }, 12, 7, rgb(c), { lustre: 0.4 });
      }
      picots(s, b, 26, 0.18, 1.3, 0.024, '#e4f0b0');
      tige(s, [[0, 1.48, 0], [-0.03, 1.62, 0.02], [-0.1, 1.68, 0.1]], 0.075, 0.04, '#7a6a2c');
      feuille(s, [[-0.04, 1.58, 0.03], [-0.04, 1.8, 0.24], [0.02, 1.7, 0.52]], 0.34, '#3a7428', '#74b044', { plat: [1, 0, 0] });
      vrille(s, [-0.05, 1.58, -0.04], 1.2, -1);
    },
    face: { y: 0.86, mouth: 'moue', spread: 0.12, size: 1.45 },
    limb: '#5a7a28', skin: '#a4c868', flesh: '#f0f8d8', juice: '#d8eca8', radius: 0.65, hp: 7,
  }),

  soutien: fiche({
    id: 'belangere', name: 'Aubergine longue', role: 'soutien', family: 'courges', ingredient: 'Bélangère',
    w: 0.56, lid: '#5c2276',
    table: [[0, 0.04, 0.04], [0.06, 0.13, 0.13], [0.3, 0.17, 0.17], [0.65, 0.22, 0.23], [0.95, 0.31, 0.33], [1.18, 0.33, 0.35], [1.36, 0.24, 0.25], [1.44, 0.08, 0.08]],
    peint: (p) => {
      const c = melange(rgb('#22083a'), rgb('#7a34a0'), lisse(0, 1.3, p[1]) * 0.55 + grain(p, 5) * 0.45);
      const a = Math.atan2(p[2], p[0]);
      return melange(c, rgb('#d4a0e8'), Math.exp(-(((a + 0.85) / 0.2) ** 2)) * Math.exp(-(((p[1] - 0.95) / 0.26) ** 2)) * 0.75);
    },
    // Massue souple : la queue serpente.
    vol: { rangs: 13, lustre: 0.75, cz: (y) => 0.24 * Math.sin(Math.max(0, 0.85 - y) * 2.8) * (0.85 - y) },
    plus: (s) => {
      // Calice et pédoncule.
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.5;
        const c = Math.cos(a), n = Math.sin(a);
        feuille(s, [[c * 0.06, 1.46, n * 0.06], [c * 0.26, 1.38, n * 0.27], [c * 0.36, 1.18, n * 0.38]], 0.17, '#4a6a24', '#7a9a3c', { plat: [-n, 0, c], frise: 0 });
      }
      tige(s, [[0, 1.42, 0], [0.01, 1.58, 0.02], [-0.07, 1.68, 0.12]], 0.06, 0.035, '#5a7a2c');
    },
    offhand: (s) => {
      // Feuille-bouclier tenue bas, pour laisser voir le visage.
      tige(s, [[0.1, -0.22, 0], [0.11, 0.0, 0]], 0.035, 0.028, '#7a9a3c', '#6a3a7a');
      galet(s, { x: 0.09, y: 0.1, contour: courbeContour([[0, 0.2], [0.18, 0.13], [0.25, -0.03], [0.13, -0.08], [0, -0.13], [-0.13, -0.08], [-0.25, -0.03], [-0.18, 0.13]], 3), avant: 0.06, arriere: 0.03, seg: 26, lustre: 0.3 }, (p, sc) => melange(fois(rgb('#2e6226'), 1 + (sc > 0.9 ? 0.5 : 0)), rgb('#7ab048'), grain(p, 8) * 0.6));
      for (const z of [-0.16, 0, 0.16]) tube(s, [[0.155, -0.02, 0], [0.16, 0.08, z * 0.6], [0.13, 0.22 - Math.abs(z) * 0.5, z]], () => [0.012, 0.012], 4, 4, rgb('#b4dc78'));
    },
    face: { y: 0.96, size: 1.3, spread: 0.11, brow: 'blase', mouth: 'sourire', iris: '#f0c840', skinDark: '#0e0418' },
    limb: '#3a1c4a', skin: '#4a1a62', flesh: '#e8e4c0', juice: '#c8c090', radius: 0.36, hp: 4,
  }),

  caid: fiche({
    id: 'sire-giraumon', name: 'Sire Giraumon', role: 'caid', family: 'courges', ingredient: 'Giraumon de Sire Giraumon',
    w: 1.5, lid: '#e8880c',
    table: [[0, 0.2, 0.35], [0.1, 0.55, 0.92], [0.36, 0.72, 1.2], [0.75, 0.76, 1.27], [1.12, 0.66, 1.1], [1.36, 0.42, 0.68], [1.44, 0.1, 0.15]],
    peint: (p) => {
      const a = Math.atan2(p[2], p[0] * 1.6);
      let c = melange(rgb('#b0520a'), rgb('#ffb01c'), lisse(0, 1.2, p[1]));
      const creux = lisse(0.8, 0.99, Math.cos(a * 9 + Math.PI));
      c = fois(c, 1 - 0.36 * creux);
      // Marbrures vertes du giraumon.
      c = melange(c, rgb('#4a6a1c'), lisse(0.6, 0.72, grain(p, 3.6, 2)) * 0.8 * (p[0] > 0.45 && Math.abs(p[2]) < 0.6 && p[1] < 1.1 ? 0.15 : 1));
      return melange(c, rgb('#e8d890'), lisse(0.74, 0.86, grain(p, 16, 9)) * 0.5);
    },
    vol: { rangs: 18, seg: 44, lustre: 0.4, relief: (a) => 1 - 0.13 * lisse(0.45, 1, Math.cos(a * 9 + Math.PI)) },
    plus: (s, b) => {
      // Tige en couronne tordue : un collet à cinq pointes retroussées.
      tube(s, [[0, 1.3, 0], [-0.02, 1.52, 0], [0.02, 1.62, 0.02]], (t) => [0.19 - t * 0.07, 0.19 - t * 0.07], 6, 9, marbre('#4a5a1c', '#8a9a3c', 1.3, 1.65, 0.2, 20));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.25;
        const c = Math.cos(a), n = Math.sin(a);
        tube(s, [[c * 0.08, 1.6, n * 0.08], [c * 0.3, 1.66, n * 0.34], [c * 0.34, 1.9 + (i % 2) * 0.08, n * 0.42], [c * 0.26, 2.0 + (i % 2) * 0.1, n * 0.36]], (t) => [0.085 * (1 - t * 0.85), 0.06 * (1 - t * 0.85)], 10, 6,
          (p) => melange(rgb('#6a7a24'), rgb('#f0d058'), lisse(1.68, 1.98, p[1])), { lustre: 0.45 });
        s.ball(0.07, { color: i % 2 ? '#d8432f' : '#1f9e9a', pos: [c * 0.3, 1.69, n * 0.35], shade: 0 });
      }
      // Lianes royales et feuilles en camail.
      for (const k of [-1, 1]) {
        feuille(s, [[-0.3, 1.34, k * 0.4], [-0.62, 1.5, k * 0.86], [-0.56, 1.12, k * 1.38]], 0.66, '#2c5c22', '#5c9634', { plat: [1, 0.3, 0] });
        vrille(s, [-0.1, 1.45, k * 0.35], 1.7, k);
      }
      // Écharpe de sire en travers du ventre.
      tube(s, [-1.05, -0.65, -0.25, 0.15, 0.55].map((z): V3 => { const y = 0.34 + z * 0.16; return [b.surf(y, z) * 1.02 + 0.02, y, z]; }), () => [0.09, 0.018], 16, 5, rgb('#2a6f8f'), { plat: [0, 1, 0], lustre: 0.25 });
      s.cyl(0.04, 0.22, 0.22, 14, { color: '#f0c840', pos: [b.surf(0.3, -0.35) + 0.07, 0.3, -0.35], rot: [0, 0, Math.PI / 2], shade: 0 });
    },
    face: { mouth: 'dents', y: 0.86, spread: 0.19, size: 2.2, skinDark: '#4a1c02' },
    limb: '#9a5208', shoe: '#2c1c0c', skin: '#e8880c', flesh: '#ffc848', juice: '#f8a020', radius: 1.2, hp: 14,
  }),
};
