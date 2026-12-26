// Le Jardin, famille 1 : les racines pays, « Les Déterrés ». Peaux terreuses, rides en
// anneaux, radicelles.

import { bandana, ecorce, feuille, fiche, plat, fois, galet, grain, lisse, marbre, melange, miette, courbeContour, rgb, tige, tube, type Shape, type V3 } from './cambuse-jardin-outils';

/** Radicelles : poils fins et tordus partant des points donnés. */
function radicelles(s: Shape, liste: [V3, V3][], r = 0.012, color = '#b89468'): void {
  liste.forEach(([a, b], i) => {
    const m: V3 = [(a[0] + b[0]) / 2 + ((i % 3) - 1) * 0.02, (a[1] + b[1]) / 2 + 0.015, (a[2] + b[2]) / 2 + ((i % 2) - 0.5) * 0.04];
    tube(s, [a, m, b], (t) => [r * (1 - t * 0.8), r * (1 - t * 0.8)], 4, 3, rgb(color));
  });
}

/** Feuille en cœur pointu (dachine) sur son pétiole. */
function oreille(s: Shape, base: V3, haut: number, large: number, penche: number): void {
  const [x, y, z] = base;
  tige(s, [[x, y, z], [x - 0.05, y + haut * 0.3, z + penche * 0.3], [x - 0.1, y + haut * 0.5, z + penche * 0.6]], 0.035, 0.022, '#6a3a5a', '#4f8a3a');
  const top: V3 = [x - 0.12, y + haut * 0.48, z + penche * 0.6];
  for (const k of [-1, 1]) {
    feuille(s, [top, [x - 0.14, y + haut * 0.66, z + penche * 0.8 + k * large * 0.28], [x - 0.08, y + haut * 0.88, z + penche + k * large * 0.14], [x + 0.02, y + haut, z + penche * 1.2]], large * 0.55, '#2f6a32', '#5fa040', { plat: [0.25, 0, 1], frise: 0.05 });
  }
}

export const RACINES_PAYS = {
  sbire: fiche({
    id: 'patate-douce', name: 'Patate douce', role: 'sbire', family: 'racines-pays',
    w: 0.6, lid: '#8a2f5e',
    table: [[-0.02, 0.05, 0.05], [0.07, 0.17, 0.18], [0.22, 0.24, 0.27], [0.42, 0.25, 0.3], [0.62, 0.2, 0.23], [0.76, 0.12, 0.13], [0.86, 0.02, 0.02]],
    peint: ecorce('#5a1c42', '#b0447a', 0, 0.85, { anneaux: 3, terre: '#7a5034' }),
    // Penchée : le sommet part de côté.
    vol: { cz: (y) => -0.2 * Math.max(0, y - 0.45) ** 1.3, lustre: 0.3 },
    plus: (s, b) => {
      bandana(s, b, 0.6, 0.09, '#1e8a86');
      radicelles(s, [[[0, 0.85, -0.1], [0.03, 1.02, -0.2]], [[0, 0.84, -0.09], [-0.06, 0.98, -0.02]], [[-0.1, 0.12, 0.2], [-0.2, 0.06, 0.34]], [[0.02, 0.2, -0.26], [0.04, 0.12, -0.4]]]);
      // Entaille qui montre la chair orange.
      tube(s, [[b.surf(0.18, -0.17) + 0.004, 0.15, -0.17], [b.surf(0.23, -0.13) + 0.012, 0.23, -0.13], [b.surf(0.26, -0.08) + 0.004, 0.27, -0.08]], (t) => [0.028 * Math.sin(Math.PI * (0.1 + t * 0.8)), 0.01], 6, 5, rgb('#f0902c'), { plat: [0, -0.6, 1], lustre: 0.3 });
    },
    limb: '#5a2440', skin: '#8a2f5e', flesh: '#f0a040', juice: '#e8862a', hp: 3,
  }),

  rapide: fiche({
    id: 'curcuma', name: 'Curcuma', role: 'rapide', family: 'racines-pays',
    w: 0.36, lid: '#d86a0a',
    table: [[0, 0.04, 0.04], [0.06, 0.13, 0.13], [0.2, 0.17, 0.17], [0.34, 0.145, 0.145], [0.46, 0.17, 0.175], [0.6, 0.14, 0.14], [0.7, 0.06, 0.06]],
    peint: ecorce('#b04800', '#f08a18', 0, 0.7, { anneaux: 5, terre: '#c8955a' }),
    vol: { cz: (y) => 0.26 * (y - 0.34) ** 2 * 3 - 0.03, lustre: 0.35 },
    plus: (s) => {
      // Doigts tordus du rhizome.
      for (const [a, m, c, r] of [
        [[-0.02, 0.45, -0.1], [-0.02, 0.62, -0.24], [0.0, 0.8, -0.22], 0.085],
        [[-0.02, 0.22, 0.12], [-0.02, 0.28, 0.29], [-0.04, 0.45, 0.35], 0.075],
        [[-0.08, 0.6, 0.03], [-0.12, 0.76, 0.1], [-0.12, 0.84, 0.04], 0.06],
      ] as [V3, V3, V3, number][]) {
        tube(s, [a, m, c], (t) => { const k = r * (1 - t * 0.35) * (1 + 0.1 * Math.sin(t * 17)); return [k, k]; }, 8, 7, marbre('#b85004', '#ffa424', 0.2, 0.85, 0.14, 16), { lustre: 0.35 });
        miette(s, [c[0], c[1] + r * 0.5, c[2]], r * 0.55, '#f8b040', 0.4);
      }
      radicelles(s, [[[0.02, 0.8, -0.23], [0.05, 0.94, -0.3]], [[-0.04, 0.45, 0.36], [-0.05, 0.58, 0.45]], [[-0.12, 0.84, 0.04], [-0.18, 0.93, 0.0]]], 0.009, '#e8b060');
    },
    limb: '#9a4a0a', skin: '#e8780e', flesh: '#ffb020', juice: '#ffae00', stain: 4, hp: 2,
  }),

  tireur: fiche({
    id: 'dachine', name: 'Dachine', role: 'tireur', family: 'racines-pays',
    w: 0.62, lid: '#7a5638',
    table: [[0, 0.1, 0.1], [0.08, 0.24, 0.25], [0.24, 0.3, 0.32], [0.45, 0.29, 0.3], [0.62, 0.23, 0.24], [0.74, 0.11, 0.11]],
    peint: ecorce('#4a2e1c', '#96704a', 0, 0.74, { anneaux: 6, taches: 0.3, f: 14 }),
    vol: { relief: (a, y) => 1 + (grain([a * 5, y * 18, 0], 1) - 0.5) * 0.14, lustre: 0.1 },
    plus: (s, b) => {
      // Le corme poilu : touffes sur les flancs et le dos.
      const poils: [V3, V3][] = [];
      for (let i = 0; i < 19; i++) {
        const y = 0.08 + ((i * 0.271) % 0.62);
        const a = 0.95 + ((i * 0.618) % 1) * 4.4;
        const x = Math.cos(a) * b.front(y), z = Math.sin(a) * b.half(y);
        poils.push([[x, y, z], [x * 1.34, y - 0.05 + (i % 3) * 0.03, z * 1.34]]);
      }
      radicelles(s, poils, 0.013, '#c09c70');
      oreille(s, [-0.02, 0.7, 0.04], 0.95, 0.72, 0.14);
      oreille(s, [-0.1, 0.68, -0.08], 0.6, 0.38, -0.34);
    },
    projectile: (s) => galet(s, { y: 0, contour: courbeContour([[0.11, 0], [0.04, 0.08], [-0.09, 0.05], [-0.1, -0.05], [0.03, -0.08]], 3), avant: 0.06, seg: 12 }, (p, sc) => (sc > 0.82 ? rgb('#8a6440') : melange(rgb('#efe6f0'), rgb('#c8b0d0'), grain(p, 30)))),
    limb: '#4a3020', skin: '#7a5638', flesh: '#ece2ee', juice: '#d8c8dc', leaf: '#4f8a3a', hp: 2,
  }),

  costaud: fiche({
    id: 'igname', name: 'Igname', role: 'costaud', family: 'racines-pays',
    w: 0.95, lid: '#80542e',
    table: [[0, 0.1, 0.1], [0.08, 0.22, 0.23], [0.3, 0.25, 0.26], [0.55, 0.3, 0.31], [0.85, 0.42, 0.45], [1.15, 0.46, 0.53], [1.4, 0.4, 0.46], [1.55, 0.22, 0.26], [1.62, 0.02, 0.02]],
    peint: ecorce('#4a2a14', '#a0703e', 0, 1.6, { anneaux: 7, taches: 0.28, f: 7, terre: '#3a2210' }),
    // Massue bosselée : nœuds sur les flancs, face lisse pour le visage.
    vol: { rangs: 15, seg: 26, lustre: 0.12, relief: (a, y) => 1 + (grain([a * 2.2, y * 5, 0], 1) - 0.45) * 0.42 * lisse(0.55, 1.3, Math.abs(a)) },
    plus: (s) => {
      // Moignons et coupe claire sur une bosse.
      for (const [c, r] of [[[-0.12, 1.45, 0.34], 0.19], [[-0.05, 0.98, -0.45], 0.15], [[-0.2, 1.52, -0.16], 0.14]] as [V3, number][]) {
        miette(s, c, r, '#8a5c32', 0.1);
      }
      tube(s, [[0, 0.06, 0.02], [-0.06, -0.08, 0.05], [-0.05, -0.2, 0.12]], (t) => [0.08 * (1 - t * 0.7), 0.08 * (1 - t * 0.7)], 4, 6, rgb('#6a4422'));
      radicelles(s, [[[0.1, 1.55, 0.12], [0.18, 1.74, 0.22]], [[0, 1.6, 0], [-0.04, 1.8, -0.05]], [[0.05, 1.54, -0.18], [0.1, 1.68, -0.3]], [[-0.25, 0.9, 0.42], [-0.38, 0.86, 0.58]], [[-0.3, 1.2, -0.45], [-0.45, 1.24, -0.6]], [[-0.2, 0.3, 0.22], [-0.34, 0.22, 0.34]]], 0.016);
    },
    face: { mouth: 'dents', y: 1.08, spread: 0.13 },
    limb: '#4a2c16', skin: '#80542e', flesh: '#f2ead8', juice: '#e0d4bc', hp: 7,
  }),

  soutien: plat({
    id: 'siguine', name: 'Feuille de siguine', role: 'soutien', family: 'racines-pays', ingredient: 'Siguine',
    w: 0.86, h: 1.08, d: 0.14, lid: '#3f8a34',
    face: { x: 0.085, y: 0.56, brow: 'blase', mouth: 'sourire' },
    dessine: (s) => {
      const contour = courbeContour([[0, 0.56], [0.2, 0.36], [0.4, 0.06], [0.43, -0.24], [0.27, -0.46], [0.09, -0.36], [0, -0.22], [-0.09, -0.36], [-0.27, -0.46], [-0.43, -0.24], [-0.4, 0.06], [-0.2, 0.36]], 4);
      galet(s, { y: 0.55, contour, avant: 0.07, arriere: 0.06, seg: 44, lustre: 0.3, couches: [[0, -1], [0.8, -0.85], [1, -0.2], [1, 0.2], [0.93, 0.6], [0.66, 0.92], [0, 1]] }, (p, sc) => {
        const c = melange(rgb('#24601e'), rgb('#74b84a'), lisse(0.1, 1.1, p[1]) * 0.7 + grain(p, 9) * 0.3);
        return sc > 0.95 ? fois(c, 1.35) : c;
      });
      // Nervures claires en éventail depuis le pétiole.
      for (const [z, y] of [[0, 1.06], [-0.3, 0.72], [0.3, 0.72], [-0.34, 0.28], [0.34, 0.28], [-0.18, 0.92], [0.18, 0.92]]) {
        const cote = Math.abs(z) < 0.01 ? 0 : Math.sign(z);
        tube(s, [[0.055, 0.34, 0], [0.085, 0.34 + (y - 0.34) * 0.5 + 0.02, z * 0.42 + cote * 0.04], [0.045, y, z]], (t) => [0.017 * (1 - t * 0.75), 0.012], 8, 4, rgb('#b4dc78'), { lustre: 0.25 });
      }
      tige(s, [[0.02, 0.34, 0], [-0.04, 0.12, 0.02], [-0.02, -0.14, 0]], 0.055, 0.04, '#8ac858', '#5a3a58');
      // Gouttes de rosée.
      for (const [z, y] of [[-0.24, 0.86], [0.22, 0.24], [0.28, 0.5]]) s.ball(0.05, { color: '#cdeefa', pos: [0.085, y, z], scale: [0.6, 1, 0.9], shade: 0 });
    },
    limb: '#3a5a22', skin: '#3f8a34', flesh: '#c8e890', juice: '#8ac850', leaf: '#3f8a34', hp: 4,
  }),

  caid: fiche({
    id: 'barbe-manioc', name: 'Barbe-Manioc', role: 'caid', family: 'racines-pays', ingredient: 'Manioc de Barbe-Manioc',
    w: 1.1, lid: '#6e4022',
    table: [[-0.2, 0.06, 0.06], [0.05, 0.2, 0.21], [0.35, 0.34, 0.36], [0.8, 0.45, 0.48], [1.4, 0.5, 0.53], [2.0, 0.48, 0.51], [2.35, 0.4, 0.42], [2.48, 0.33, 0.34], [2.52, 0.02, 0.02]],
    peint: (p) => {
      if (p[1] > 2.46) return melange(rgb('#fbf4e2'), rgb('#e0d0a8'), grain(p, 12));
      return ecorce('#3a1e0e', '#8a5430', 0, 2.5, { anneaux: 11, taches: 0.24, f: 8 })(p);
    },
    vol: { rangs: 18, seg: 26, lustre: 0.12, relief: (a, y) => 1 + (grain([a * 3, y * 7, 0], 1) - 0.5) * 0.13 * lisse(0.6, 1.2, Math.abs(a)) },
    plus: (s, b) => {
      // Barbe de radicelles : moustache et longues mèches claires.
      for (let i = 0; i < 26; i++) {
        const u = (i / 25) * 2 - 1;
        const z = u * 0.42;
        const y = 1.06 + u * u * 0.2 - (i % 2) * 0.05;
        const x = b.surf(y, z) + 0.02;
        const long = 0.62 - u * u * 0.3 + (i % 3) * 0.06;
        tube(s, [[x, y, z], [x + 0.1, y - long * 0.45, z * 1.12 + (i % 2 - 0.5) * 0.06], [x + 0.03, y - long, z * 1.05 - (i % 3 - 1) * 0.07]], (t) => [0.034 * (1 - t * 0.85), 0.022 * (1 - t * 0.8)], 5, 4, marbre('#f4e4bc', '#b8945c', 0.45, 1.1, 0.16, 20), { plat: [0, 0, 1] });
      }
      for (const k of [-1, 1]) tube(s, [[b.surf(1.16, 0) + 0.06, 1.18, k * 0.02], [b.surf(1.15, k * 0.22) + 0.08, 1.15, k * 0.24], [b.surf(1.0, k * 0.4) + 0.04, 0.96, k * 0.46]], (t) => [0.075 * (1 - t * 0.8), 0.045 * (1 - t * 0.7)], 7, 6, rgb('#f0dcae'), { plat: [0, 1, 0] });
      // Chapeau de feuilles de manioc en étoile.
      tube(s, [[0, 2.46, 0], [-0.03, 2.62, 0.02], [-0.02, 2.74, 0.05]], (t) => [0.09 - t * 0.03, 0.09 - t * 0.03], 4, 7, rgb('#9a4a3a'));
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + 0.2;
        const c = Math.cos(a), sn = Math.sin(a);
        const long = 0.9 + (i % 2) * 0.16;
        tube(s, [[0, 2.72, 0.04], [c * 0.2, 2.86, sn * 0.2], [c * 0.34, 2.84, sn * 0.34]], () => [0.022, 0.022], 4, 4, rgb('#a84a3c'));
        feuille(s, [[c * 0.3, 2.84, sn * 0.3], [c * long * 0.64, 2.94, sn * long * 0.64], [c * long, 2.66 + (i % 3) * 0.07, sn * long]], 0.3, '#2c5c28', '#62a43c', { plat: [-sn, 0, c], frise: 0.05 });
      }
      // Ceinture de liane tressée.
      tube(s, Array.from({ length: 12 }, (_, i): V3 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * (b.front(0.42) + 0.02), 0.42 + (i % 2) * 0.03, Math.sin(a) * (b.half(0.42) + 0.02)]; }), () => [0.05, 0.05], 28, 6, rgb('#c8a458'), { ferme: true });
    },
    offhand: (s) => {
      // Sa propre râpe : tôle percée sur cadre de bois.
      tige(s, [[0.14, -0.42, 0], [0.14, -0.14, 0]], 0.055, 0.05, '#8a5a2c');
      s.rbox(0.07, 0.72, 0.42, 0.03, { color: '#8a5a2c', top: '#b88448', pos: [0.14, 0.2, 0] });
      s.rbox(0.05, 0.56, 0.3, 0.015, { color: '#8a94a0', top: '#d8dee4', pos: [0.17, 0.2, 0] });
      for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) miette(s, [0.2, -0.0 + j * 0.1 + (k % 2) * 0.03, (k - 1) * 0.085], 0.022, '#4a5058', 0.6);
    },
    face: { mouth: 'cri', y: 1.62, spread: 0.155, size: 1.9, skinDark: '#1c0c04' },
    limb: '#54301a', shoe: '#2a1a10', skin: '#6e4022', flesh: '#f8f0da', juice: '#efe4c4', radius: 0.75, hp: 14,
  }),
};
