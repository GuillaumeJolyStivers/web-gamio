// --- 5. Nouilles : « Les Fils Emmêlés » ------------------------------------------
// Les fils sont de vrais tubes souples (sans boule aux joints) ; les bottes serrées
// sont des volumes cannelés, bien moins coûteux qu'un tube par nouille.

import { bandeau, bouillon, chaine, corps, fil, galet, lisse, melange, peint, retouche, rgb, TAU, uni, vague, type RGB, type Shape, type V3 } from './izakaya-bouillons-outils';

const P = 'patisserie' as const;
const L = 'legume' as const;

/** Cannelures verticales d'une botte, effacées autour du visage (angle 0). */
const botte = (n: number, prof: number) => (a: number) => 1 + prof * Math.abs(Math.sin((a * n) / 2)) * lisse(0.45, 0.9, Math.abs(Math.atan2(Math.sin(a), Math.cos(a))));

/** Boucle de nouille ondulée posée à plat (dans un bouillon, sur un crâne). */
function boucle(s: Shape, c: V3, rx: number, rz: number, d: number, teinte: (p: V3) => RGB, tour = 0.8, phase = 0): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = phase + (i / 8) * TAU * tour;
    pts.push([c[0] + Math.cos(a) * rx, c[1] + Math.sin(a * 2.5) * d * 0.6, c[2] + Math.sin(a) * rz]);
  }
  fil(s, pts, d, teinte, { long: 16, tour: 5, lustre: 0.55 });
}

const udon = bouillon({
  id: 'udon', name: 'Udon', role: 'sbire', family: 'nouilles', matter: P,
  kind: 'dome', w: 0.56, h: 0.66, color: '#e8dcc0', top: '#fffaf0',
  limb: '#8a7a5a', skin: '#f4ecd8', flesh: '#fffaf0', juice: '#e8d8a8', hp: 3,
  vx: 0.27, lid: '#dccfae',
  sculpte: (s) => {
    const pate = peint({ bas: '#c9b489', haut: '#f3e9cd', y0: 0, y1: 0.66, grain: 0.03 });
    corps(s, [[0, 0], [0.01, 0.17], [0.1, 0.26], [0.3, 0.28], [0.48, 0.265], [0.6, 0.19], [0.68, 0]], pate, { seg: 16, lustre: 0.35 });
    // Chevelure : grosses nouilles qui retombent, bouts retroussés.
    const creme = peint({ bas: '#d6c294', haut: '#fbf3da', y0: 0.05, y1: 0.75, ombre: 0.15 });
    [0.95, 1.55, 2.2, 2.85, 3.5, 4.1, 4.75, 5.32].forEach((a, i) => {
      const x = Math.cos(a);
      const z = Math.sin(a);
      const g = i % 2 ? 1.08 : 0.96;
      const bas = 0.08 + (i % 3) * 0.07;
      fil(s, [[x * 0.04, 0.68, z * 0.04], [x * 0.24 * g, 0.64, z * 0.24 * g], [x * 0.335 * g, 0.42, z * 0.335 * g], [x * 0.3, bas + 0.09, z * 0.3], [x * 0.39, bas, z * 0.39]], 0.082, creme, { long: 11, lustre: 0.55, fin: 0.15 });
    });
    // Épi enroulé au sommet.
    fil(s, [[-0.06, 0.66, 0.05], [0.02, 0.82, 0.1], [0.12, 0.84, 0], [0.1, 0.75, -0.08], [0.02, 0.77, -0.04]], 0.075, creme, { long: 12, lustre: 0.55, fin: 0.3 });
    bandeau(s, 0.52, 0.27, 0.27, 0.075, '#22408a');
  },
});

const soba = bouillon({
  id: 'soba', name: 'Soba', role: 'rapide', family: 'nouilles', matter: P,
  kind: 'drum', w: 0.34, h: 0.7, color: '#6a5a4a', top: '#9a8a70',
  face: { brow: 'sournois', mouth: 'dents', skinDark: '#1a1008' },
  limb: '#4a3a2a', skin: '#8a7a62', flesh: '#c8bca0', juice: '#a89878', hp: 2,
  vx: 0.172, lid: '#8a7a62',
  sculpte: (s) => {
    const sarrasin = peint({ bas: '#5c4c3a', haut: '#a3906f', y0: 0, y1: 0.75, grain: 0.14 });
    const fibres = botte(14, 0.12);
    corps(
      s,
      [[0, 0], [0.01, 0.13], [0.12, 0.155], [0.3, 0.165], [0.55, 0.17], [0.69, 0.18], [0.72, 0.13], [0.7, 0]],
      (p, a) => {
        const c = sarrasin(p);
        const creux = Math.abs(Math.sin(a * 7)) * (fibres(a) > 1 ? 1 : 0.35);
        return [c[0] * (0.72 + 0.36 * creux), c[1] * (0.72 + 0.36 * creux), c[2] * (0.72 + 0.36 * creux)];
      },
      { seg: 28, lustre: 0.3, relief: fibres },
    );
    // Pointes libres en gerbe.
    const brin = peint({ bas: '#6c5a44', haut: '#c0ac86', y0: 0.66, y1: 1.1, ombre: 0 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.3;
      const x = Math.cos(a) * 0.1;
      const z = Math.sin(a) * 0.1;
      const h = 0.95 + (i % 3) * 0.08;
      fil(s, [[x * 0.6, 0.66, z * 0.6], [x * 1.3, h - 0.14, z * 1.3], [x * 2.5 - 0.04, h, z * 2.5]], 0.042, brin, { long: 6, tour: 4, lustre: 0.45, fin: 0.3 });
    }
    // Ruban de papier rouge autour de la botte, nœud plat sur le côté.
    const rouge = peint({ bas: '#9c2014', haut: '#e04628', y0: 0.1, y1: 0.22, ombre: 0 });
    corps(s, [[0.09, 0.15], [0.1, 0.186], [0.215, 0.19], [0.225, 0.16]], rouge, { seg: 16, lustre: 0.3 });
    for (const k of [-1, 1]) fil(s, [[0.02, 0.165, -0.19], [0.02 + k * 0.1, 0.2, -0.22], [0.02 + k * 0.14, 0.08, -0.2]], 0.07, rouge, { long: 5, tour: 4, aplati: 0.3, plat: [1, 0, 0] });
  },
});

/** Nouille frisée le long d'une droite, ondulant dans la direction `onde`. */
function frisee(s: Shape, a: V3, b: V3, onde: V3, n: number, d: number, teinte: (p: V3) => RGB): void {
  const pts: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const k = i === 0 || i === n ? 0 : i % 2 ? 1 : -1;
    pts.push([0, 1, 2].map((c) => a[c] + (b[c] - a[c]) * u + onde[c] * k) as V3);
  }
  fil(s, pts, d, teinte, { long: n * 2 + 2, tour: 5, lustre: 0.6 });
}

const ramen = bouillon({
  id: 'ramen-frise', name: 'Ramen frisé', role: 'tireur', family: 'nouilles', matter: P,
  kind: 'stick', w: 0.4, h: 0.72, d: 0.6, color: '#e8b830', top: '#ffdc60',
  face: { mouth: 'moue' },
  limb: '#8a6a18', skin: '#f0c838', flesh: '#fff0b0', juice: '#e8c860', hp: 2,
  vx: 0.2, lid: '#e0ac2c',
  sculpte: (s) => {
    // Cœur : un pavé de nouilles serrées, strié d'ondes.
    const fond = peint({ bas: '#c88a18', haut: '#f2c23c', y0: 0, y1: 0.72 });
    galet(
      s, [0, 0.37, 0], [0.205, 0.37, 0.27],
      retouche(fond, (p, c) => {
        const k = p[0] > 0.17 ? 1 : 0.86 + 0.2 * Math.sin(p[1] * 46 + Math.sin(p[2] * 24 + p[0] * 24) * 2.2);
        return [c[0] * k, c[1] * k, c[2] * k];
      }),
      { seg: 24, rangs: 13, e: 5, lustre: 0.45 },
    );
    const fils = peint({ bas: '#dca022', haut: '#ffe478', y0: 0, y1: 0.85, ombre: 0.2 });
    for (const z of [-0.3, 0.3]) {
      frisee(s, [0.1, 0.02, z], [0.11, 0.74, z], [0, 0, 0.045], 8, 0.085, fils);
      frisee(s, [-0.11, 0.03, z * 0.95], [-0.1, 0.72, z * 0.95], [0.05, 0, 0], 7, 0.085, fils);
    }
    for (const x of [0.08, -0.09]) frisee(s, [x, 0.75, -0.3], [x, 0.75, 0.3], [0, 0.05, 0], 7, 0.085, fils);
    // Une mèche qui s'échappe.
    fil(s, [[0, 0.76, 0.05], [-0.06, 0.95, 0.12], [0.03, 1.0, 0.02], [0.06, 0.9, -0.04]], 0.055, fils, { long: 10, lustre: 0.6, fin: 0.3 });
  },
  projectile: (s) => {
    fil(s, [[-0.22, 0, 0], [-0.12, 0.1, 0.02], [-0.02, -0.08, 0.05], [0.08, 0.09, 0], [0.18, -0.04, -0.04]], 0.06, uni('#f6c838'), { long: 14, lustre: 0.6 });
  },
});

const nabeyaki = bouillon({
  id: 'nabeyaki', name: 'Nabeyaki udon', role: 'costaud', family: 'nouilles', matter: P,
  kind: 'drum', w: 1.3, h: 0.95, color: '#3a2a26', top: '#6a4a3a',
  face: { mouth: 'dents', skinDark: '#120a08' },
  limb: '#3a2a26', skin: '#6a4a3a', flesh: '#f4ecd8', juice: '#c89048', stain: 6, hp: 7,
  vx: 0.67, lid: '#4a3028',
  sculpte: (s) => {
    // Marmite en terre : panse émaillée brune, coulures, lèvre en grès nu.
    const email = peint({ bas: '#2a1a18', haut: '#6e4432', y0: 0.05, y1: 0.95, tache: ['#8c5a34', 0.45, 7], grain: 0.05 });
    const gres = peint({ bas: '#a57c58', haut: '#cfa678', y0: 0.8, y1: 1.1, grain: 0.12, ombre: 0 });
    corps(s, [[0, 0], [0.01, 0.46], [0.09, 0.56], [0.28, 0.66], [0.55, 0.665], [0.8, 0.63], [0.86, 0.6]], email, { seg: 26, lustre: 0.7 });
    corps(s, [[0.84, 0.58], [0.86, 0.7], [0.93, 0.74], [0.99, 0.71], [1.0, 0.64], [0.93, 0.61], [0.9, 0.5]], gres, { seg: 24, lustre: 0.1 });
    // Liseré clair peint sur la panse, puis les anses.
    corps(s, [[0.2, 0.62], [0.215, 0.652], [0.255, 0.664], [0.27, 0.648]], uni('#c9a070'), { seg: 24, lustre: 0.4 });
    for (const k of [-1, 1]) fil(s, [[-0.17, 0.72, k * 0.62], [-0.1, 0.74, k * 0.84], [0.1, 0.74, k * 0.84], [0.17, 0.72, k * 0.62]], 0.14, email, { long: 10, tour: 6, lustre: 0.7 });
    // Bouillon doré, plus sombre au bord.
    const bouil = peint({ bas: '#c07c1c', haut: '#c07c1c', y0: 0, y1: 1, tache: ['#f4bc48', 0.1, 9], ombre: 0 });
    corps(s, [[0.9, 0.64], [0.955, 0.52], [0.975, 0.28], [0.98, 0]], bouil, { seg: 22, lustre: 0.8 });
    // Udon épais qui débordent.
    const udonT = peint({ bas: '#cfb888', haut: '#fdf6e0', y0: 0.95, y1: 1.15, ombre: 0 });
    boucle(s, [0.22, 1.0, -0.2], 0.25, 0.25, 0.1, udonT, 0.85, 1.4);
    boucle(s, [0.12, 1.02, 0.14], 0.3, 0.24, 0.1, udonT, 0.75, 3.6);
    boucle(s, [-0.2, 1.01, 0.05], 0.24, 0.3, 0.1, udonT, 0.8, 0.2);
    fil(s, [[0.35, 1.0, 0.28], [0.66, 1.06, 0.34], [0.77, 0.88, 0.38], [0.71, 0.66, 0.36]], 0.1, udonT, { long: 9, lustre: 0.55 });
    // Crevette en beignet dressée, queue rouge en éventail.
    const panure = peint({ bas: '#c87818', haut: '#f8c858', y0: 0.95, y1: 1.6, grain: 0.16, ombre: 0 });
    for (const [c, r] of [[[-0.3, 1.1, -0.28], 0.17], [[-0.37, 1.3, -0.33], 0.155], [[-0.42, 1.48, -0.37], 0.12]] as [V3, number][]) {
      galet(s, c, [r * 0.85, r, r * 0.85], panure, { seg: 9, rangs: 6, bosse: (p) => 1 + 0.16 * vague(p, 31), lustre: 0.3 });
    }
    for (const k of [-1, 0, 1]) fil(s, [[-0.44, 1.55, -0.38], [-0.47, 1.66, -0.38 + k * 0.07], [-0.46, 1.74 - Math.abs(k) * 0.04, -0.38 + k * 0.17]], 0.1, peint({ bas: '#f08a4a', haut: '#c8321a', y0: 1.55, y1: 1.74, ombre: 0 }), { long: 4, tour: 4, aplati: 0.35, fin: 0.6 });
    // Demi-œuf, shiitake marqué d'une croix, ciboule.
    galet(s, [0.06, 1.04, 0.4], [0.19, 0.1, 0.16], uni('#fbf3de'), { seg: 12, rangs: 6, lustre: 0.5 });
    galet(s, [0.08, 1.11, 0.4], [0.09, 0.06, 0.085], peint({ bas: '#e87808', haut: '#ffc030', y0: 1.07, y1: 1.17, ombre: 0 }), { seg: 9, rangs: 5, lustre: 0.8 });
    galet(s, [-0.26, 1.08, 0.34], [0.21, 0.13, 0.21], (p) => {
      const u = p[0] + 0.26, v = p[2] - 0.34;
      return Math.min(Math.abs(u - v), Math.abs(u + v)) < 0.035 && p[1] > 1.12 ? rgb('#ecd4a8') : melange(rgb('#4a2614'), rgb('#9a6030'), lisse(1.0, 1.2, p[1]));
    }, { seg: 16, rangs: 8, lustre: 0.45 });
    for (const [x, z] of [[0.36, -0.04], [0.02, -0.06], [0.28, 0.2]]) {
      const pts: V3[] = [];
      for (let i = 0; i < 6; i++) pts.push([x + Math.cos((i / 6) * TAU) * 0.055, 1.07, z + Math.sin((i / 6) * TAU) * 0.055]);
      fil(s, pts, 0.045, uni('#5cac38'), { long: 9, tour: 4, lustre: 0.4, ferme: true });
    }
    chaine(s, 0.46, 0.14, () => 0.665, () => 0.665, 0.09, 13, 1.75);
  },
});

const shirataki = bouillon({
  id: 'shirataki', name: 'Nœud de shirataki', role: 'soutien', family: 'nouilles', matter: L,
  kind: 'drum', w: 0.56, h: 0.66, color: '#b8ccc8', top: '#e8f6f4',
  face: { brow: 'blase', mouth: 'moue' },
  limb: '#c8dcd8', skin: '#dce4e0', flesh: '#f8fffc', juice: '#d8ece4', hp: 4,
  vx: 0.27, lid: '#b4ccc8',
  sculpte: (s) => {
    // Écheveau translucide : bourrelets horizontaux, plus lisses sous le visage.
    const gel = peint({ bas: '#7fa8a6', haut: '#dcf0ec', y0: 0, y1: 0.7, tache: ['#f4fffc', 0.3, 13] });
    const prof: number[][] = [[0, 0]];
    for (let i = 0; i <= 22; i++) {
      const y = 0.02 + i * 0.029;
      const plat = lisse(0.22, 0.27, y) * (1 - lisse(0.47, 0.53, y));
      const rond = 1 - 0.45 * Math.max(0, Math.abs(y - 0.33) / 0.33 - 0.55);
      prof.push([y, (0.245 + (1 - plat) * (i % 2 ? 0.038 : 0)) * rond]);
    }
    prof.push([0.68, 0]);
    corps(s, prof, gel, { seg: 16, lustre: 0.75 });
    // Grand nœud au sommet : un seul fil épais qui fait deux boucles.
    const fil1 = peint({ bas: '#a8ccc8', haut: '#f6fffd', y0: 0.66, y1: 1.05, ombre: 0 });
    fil(s, [[0.02, 0.66, -0.12], [0.06, 0.8, -0.06], [0.0, 0.96, -0.26], [0.0, 0.84, -0.42], [0.03, 0.72, -0.2], [0.09, 0.8, 0], [0.03, 0.72, 0.2], [0.0, 0.84, 0.42], [0.0, 0.96, 0.26], [0.06, 0.8, 0.06], [0.02, 0.66, 0.12]], 0.1, fil1, { long: 34, tour: 6, lustre: 0.75 });
    // Lien de kombu qui serre le nœud.
    galet(s, [0.06, 0.78, 0], [0.09, 0.1, 0.085], peint({ bas: '#14594a', haut: '#3f9a82', y0: 0.68, y1: 0.88, ombre: 0 }), { seg: 10, rangs: 7, e: 3, lustre: 0.6 });
    for (const k of [-1, 1]) fil(s, [[0.14, 0.76, k * 0.03], [0.25, 0.73, k * 0.12], [0.27, 0.62, k * 0.17]], 0.07, uni('#2e7c68'), { long: 6, tour: 4, aplati: 0.3, plat: [0, 0, 1], lustre: 0.5 });
  },
  offhand: (s) => {
    // Bouclier : un écheveau en spirale.
    const pts: V3[] = [];
    for (let i = 0; i <= 30; i++) {
      const a = i * 0.72;
      const r = 0.03 + i * 0.0103;
      pts.push([0.14 - (i / 30) * 0.04, 0.05 + Math.cos(a) * r, Math.sin(a) * r]);
    }
    fil(s, pts, 0.085, peint({ bas: '#8ab4b0', haut: '#f4fffc', y0: -0.3, y1: 0.4, ombre: 0 }), { long: 60, tour: 5, lustre: 0.75 });
  },
});

const pelote = bouillon({
  id: 'maitre-pelote', name: 'Maître Pelote', role: 'caid', family: 'nouilles', matter: P, ingredient: 'Maître-fil',
  kind: 'ball', w: 2.0, h: 2.2, color: '#d8a828', top: '#f4d058',
  face: { brow: 'sournois', mouth: 'rictus' },
  limb: '#8a6a18', skin: '#f0c838', flesh: '#fff0b0', juice: '#e8c860', scale: 1.2, radius: 1.15, hp: 14,
  vx: 0.99, lid: '#d8a830',
  sculpte: (s) => {
    const R = 0.95;
    const C = 1.1;
    const fond = peint({ bas: '#96660f', haut: '#eab83a', y0: 0, y1: 2.2 });
    // Cœur strié : des fils bobinés de biais, lissés autour du visage.
    galet(
      s, [0, C, 0], [R, 1.08, R],
      retouche(fond, (p, c) => {
        const vis = p[0] > 0.72 && p[1] > 0.8 && p[1] < 1.85 ? 0.3 : 1;
        const k = 1 + vis * 0.2 * Math.sin((p[1] * 1.5 + p[2] + p[0] * 0.5) * 17);
        return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
      }),
      { seg: 26, rangs: 17, lustre: 0.4 },
    );
    const fils = peint({ bas: '#c08814', haut: '#ffe06c', y0: 0, y1: 2.4, ombre: 0.2 });
    // Tours de pelote : arcs de grands cercles penchés, qui passent hors du visage.
    const tour = (incl: number, lacet: number, de: number, a: number, r: number, d: number) => {
      const pts: V3[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = de + ((a - de) * i) / 8;
        let x = Math.cos(t) * r, y = 0, z = Math.sin(t) * r;
        [y, z] = [y * Math.cos(incl) - z * Math.sin(incl), y * Math.sin(incl) + z * Math.cos(incl)];
        [x, z] = [x * Math.cos(lacet) - z * Math.sin(lacet), x * Math.sin(lacet) + z * Math.cos(lacet)];
        pts.push([x, C + y * 1.13, z]);
      }
      fil(s, pts, d, fils, { long: 18, tour: 5, lustre: 0.6 });
    };
    // Sous la bouche et au-dessus des sourcils.
    for (const [y, dy] of [[0.28, 0.05], [0.5, -0.08], [0.68, 0.02]]) {
      const pts: V3[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = -2.2 + (i / 8) * 4.4;
        const h = y + Math.sin(a) * dy * 3;
        const r = R * Math.sqrt(Math.max(0, 1 - ((h - C) / 1.08) ** 2)) + 0.025;
        pts.push([Math.cos(a) * r, h, Math.sin(a) * r]);
      }
      fil(s, pts, 0.11, fils, { long: 20, tour: 5, lustre: 0.6 });
    }
    tour(1.0, 0.25, 1.9, 4.6, 1.0, 0.11);
    tour(-1.05, -0.2, 1.7, 4.5, 1.02, 0.11);
    tour(0.45, 1.5, -0.2, 3.3, 1.02, 0.11);
    tour(-0.6, 1.75, 0.0, 3.2, 1.04, 0.11);
    tour(1.35, 1.1, 2.2, 5.0, 1.0, 0.11);
    // Longues mèches qui retombent des deux côtés.
    [1.05, 1.6, 2.2, 3.0, 3.8, 4.4, 5.0, 5.25].forEach((a, i) => {
      const x = Math.cos(a);
      const z = Math.sin(a);
      const g = i % 2 ? 1.07 : 0.98;
      const bas = 0.3 + (i % 3) * 0.2;
      fil(s, [[x * 0.25, 2.14, z * 0.25], [x * 0.82, 1.9, z * 0.82], [x * 1.12 * g, 1.3, z * 1.12 * g], [x * 1.05, bas + 0.2, z * 1.05], [x * 1.2, bas, z * 1.2]], 0.12, fils, { long: 13, tour: 5, lustre: 0.6 });
    });
    // Chignon bouclé et baguettes plantées.
    for (const [y, z, r, ph] of [[2.18, -0.1, 0.42, 0], [2.32, 0.08, 0.34, 2], [2.45, -0.04, 0.22, 4]]) boucle(s, [-0.1, y, z], r, r * 0.9, 0.13, fils, 0.9, ph);
    for (const k of [-1, 1]) {
      const laque = peint({ bas: '#4a140c', haut: '#b03a1c', y0: 2.0, y1: 3.3, ombre: 0 });
      fil(s, [[-0.1, 1.9, -k * 0.1], [-0.3, 3.35, k * 0.82]], 0.13, laque, { long: 3, tour: 6, fin: 0.45, lustre: 0.75 });
      galet(s, [-0.27, 3.13, k * 0.69], [0.07, 0.06, 0.07], uni('#e8b830'), { seg: 8, rangs: 5, lustre: 0.84 });
      // Brins qui traînent au sol : attention aux chevilles.
      fil(s, [[0.35, 0.3, k * 0.75], [0.6, 0.02, k * 1.2], [1.0, -0.25, k * 1.05], [1.05, -0.5, k * 1.35], [1.35, -0.62, k * 1.4]], 0.1, fils, { long: 16, lustre: 0.6, fin: 0.25 });
    }
    // Chaîne posée sur les tours, sous la bouche.
    const r = (y: number) => R * Math.sqrt(Math.max(0, 1 - ((y - C) / 1.08) ** 2)) + 0.07;
    chaine(s, 0.98, 0.26, r, r, 0.11, 15, 1.7);
  },
});

export const NOUILLES = { sbire: udon, rapide: soba, tireur: ramen, costaud: nabeyaki, soutien: shirataki, caid: pelote };
