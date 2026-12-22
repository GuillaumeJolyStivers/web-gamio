// Sculptures des Pinces : crevette, calmar luciole, encornet, crabe, tako-wasa,
// Maître Poulpe.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { bille, colonne, courbe, face_, fois, forme, grain, lisse, melange, membre, nageoire, nappe, pastille, peau, perle, rampe, rgb, ruban, ventouses, voile, type RGB, type V3 } from './izakaya-cru-formes';

export function crevette(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const dos = rampe([0, '#c8401c'], [0.5, '#ea602c'], [1, '#f47a3c']);
  const ventre = rgb('#ffc4a0');
  const seg = (t: number) => (t * 7) % 1;
  peau(s, f, (a, t, p) => {
    const cote = Math.cos(a);
    let c = melange(dos(t), ventre, lisse(0.1, 0.9, cote) * 0.75);
    // Anneaux de carapace : chaque segment a son liseré clair et son creux sombre.
    const u = seg(t + 0.06 * Math.max(0, -cote));
    if (cote < 0.75 && t < 0.8) c = u > 0.82 ? melange(c, rgb('#fff0e0'), 0.75) : u < 0.14 ? fois(c, 0.7) : c;
    return fois(c, 0.94 + 0.12 * grain(p));
  }, { rangs: 28, seg: 22, lustre: 0.68, relief: (a, t) => 1 + (t < 0.8 ? 0.09 * (seg(t) - 0.3) * lisse(0.5, -0.4, Math.cos(a)) : 0) });
  const av = face_(f);
  for (const y of [0.1, 0.2]) ruban(s, av, [[-0.12, y + 0.04], [0, y], [0.12, y + 0.04]], (t) => 0.008 + 0.022 * Math.sin(Math.PI * t), 0.004, rgb('#fff0e0'), { pas: 6, lustre: 0.65 });
  // Rostre pointu et dentelé.
  membre(s, [[0.04, 0.78, 0], [0.18, 0.88, 0], [0.34, 0.9, 0]], 0.09, 0.008, rgb('#e8501c'), { long: 6, tour: 6, lustre: 0.65, onde: (t) => 1 + 0.25 * Math.sin(t * 28) });
  // Queue recourbée en segments, et son éventail.
  membre(s, [[-0.1, 0.34, 0], [-0.36, 0.36, 0], [-0.52, 0.58, 0], [-0.48, 0.86, 0]], 0.25, 0.09, (_p, _i, j) => (j % 3 === 0 ? rgb('#ffe0c8') : rgb('#e8602c')), { long: 14, tour: 8, lustre: 0.65, onde: (t) => 1 + 0.12 * Math.sin(t * 38) });
  for (const k of [-1, 0, 1]) {
    voile(s, [[-0.48, 0.84, k * 0.03 - 0.02], [-0.48, 0.84, k * 0.03 + 0.02]], [[-0.46, 0.98, k * 0.16 - 0.07], [-0.4, 1.1, k * 0.24], [-0.48, 1.02, k * 0.2 + 0.08]], 2, nageoire('#e8501c', '#a8201c'), { feston: 0.1, lustre: 0.6 });
  }
  for (const k of [-1, 1]) {
    // Antennes fines et pattes grêles.
    membre(s, [[0.12, 0.74, k * 0.09], [0.16, 1.1, k * 0.28], [-0.1, 1.26, k * 0.5], [-0.42, 1.1, k * 0.58]], 0.035, 0.012, rgb('#d8401c'), { long: 14, tour: 4, lustre: 0.5 });
    for (let i = 0; i < 3; i++) membre(s, [[0.02 - i * 0.08, 0.14, k * 0.13], [0.14 - i * 0.1, 0.02, k * (0.24 + i * 0.02)], [0.1 - i * 0.12, -0.07, k * 0.25]], 0.035, 0.012, rgb('#f08858'), { long: 5, tour: 4, lustre: 0.55 });
  }
}

export function hotaru(s: Shape, b: Body): void {
  const f = forme(b, 2.2, 0.22, 0.02);
  const corps = rampe([0, '#6a2c66'], [0.35, '#a05896'], [0.7, '#c47cb0'], [1, '#dc9cc8']);
  const violet = rgb('#5a2460');
  const moucheture = (p: V3) => (grain([Math.round(p[0] * 22), Math.round(p[1] * 22), Math.round(p[2] * 22)], 0.13) > 0.8 ? 0.45 : 0);
  peau(s, f, (_a, t, p) => melange(corps(t), violet, moucheture(p)), { rangs: 12, seg: 22, lustre: 0.8 });
  // Manteau pointu et ailerons en losange.
  colonne(s, [{ y: b.y1 - 0.04, x: 0.185, z: 0.185 }, { y: b.y1 + 0.1, x: 0.15, z: 0.16 }, { y: b.y1 + 0.24, x: 0.085, z: 0.09 }, { y: b.y1 + 0.38, x: 0.01, z: 0.01 }], 16, (p) => melange(melange(rgb('#c87cb0'), rgb('#e8b0d4'), lisse(b.y1, b.y1 + 0.35, p[1])), violet, moucheture(p)), { lustre: 0.8 });
  for (const k of [-1, 1]) {
    voile(s, [[0, b.y1 + 0.36, k * 0.02], [0, b.y1 + 0.05, k * 0.16]], [[0, b.y1 + 0.36, k * 0.06], [-0.01, b.y1 + 0.17, k * 0.34], [0, b.y1 + 0.03, k * 0.19]], 3, nageoire('#b8689c', '#f0c0e0'), { lustre: 0.7, feston: 0.06 });
  }
  // Photophores : les lucioles, halo et point vif.
  const av = face_(f);
  for (const [y, z, r] of [[0.07, 0.06, 0.028], [0.12, -0.09, 0.024], [0.05, -0.03, 0.018], [0.44, 0.1, 0.018], [0.47, -0.05, 0.022]] as const) {
    pastille(s, av, z, y, r * 1.7, r * 1.7, 0.004, rgb('#48b8d8'), { lustre: 0.8 });
    bille(s, av(z, y, 0.012), r, r, r, rgb('#d8ffff'), 0.95, 6, 3);
  }
  for (const [i, z] of [-0.15, -0.055, 0.055, 0.15].entries()) {
    const pts: V3[] = [[-0.02, 0.06, z * 0.8], [-0.1, -0.05, z * 1.5], [-0.24 - (i % 2) * 0.06, -0.06, z * 1.9], [-0.34, 0.06, z * 2.2]];
    membre(s, pts, 0.085, 0.015, rgb('#a85a96'), { long: 9, tour: 6, lustre: 0.75 });
    bille(s, pts[3], 0.022, 0.022, 0.022, rgb('#a8fcff'), 0.95, 6, 3);
  }
}

export function encornet(s: Shape, b: Body): void {
  const f = forme(b, 2.2, 0.14, 0.02);
  const corps = rampe([0, '#d0aeb0'], [0.3, '#ecdcd8'], [0.75, '#f6ece8'], [1, '#e8c4c8']);
  const robe = (p: V3, c: RGB): RGB => {
    // Chromatophores : pluie de points pourpres, plus dense sur le dos.
    const g = grain([Math.round(p[0] * 26), Math.round(p[1] * 26), Math.round(p[2] * 26)], 0.17);
    const dos = lisse(0.15, -0.2, p[0]);
    return g > 0.86 - 0.18 * dos ? melange(c, rgb('#9a4868'), 0.6) : c;
  };
  peau(s, f, (_a, t, p) => robe(p, corps(t)), { rangs: 20, seg: 28, lustre: 0.82 });
  colonne(s, [{ y: b.y1 - 0.04, x: 0.27, z: 0.27 }, { y: b.y1 + 0.14, x: 0.21, z: 0.22 }, { y: b.y1 + 0.34, x: 0.1, z: 0.11 }, { y: b.y1 + 0.52, x: 0.01, z: 0.01 }], 18, (p) => robe(p, melange(rgb('#f4e8e4'), rgb('#dc94a4'), lisse(b.y1, b.y1 + 0.5, p[1]))), { lustre: 0.82 });
  // Grand aileron en losange au sommet.
  for (const k of [-1, 1]) {
    voile(s, [[-0.02, b.y1 + 0.5, k * 0.02], [-0.02, b.y1 + 0.02, k * 0.24]], [[-0.03, b.y1 + 0.5, k * 0.1], [-0.05, b.y1 + 0.16, k * 0.56], [-0.03, b.y1 - 0.03, k * 0.28]], 4, nageoire('#d898a8', '#f8d0d8'), { lustre: 0.75, feston: 0.05 });
    // Bras courts et deux longs tentacules à massue.
    const a: V3[] = [[0.12, 0.09, k * 0.18], [0.22, -0.13, k * 0.36], [0.3, -0.12, k * 0.5], [0.34, 0.06, k * 0.55]];
    const c: V3[] = [[-0.08, 0.1, k * 0.22], [-0.1, -0.1, k * 0.5], [-0.12, 0.02, k * 0.66], [-0.1, 0.26, k * 0.66]];
    membre(s, a, 0.14, 0.03, rgb('#e0b4bc'), { long: 10, tour: 7, lustre: 0.75 });
    ventouses(s, a, 0.14, 0.03, 4, [0.8, 0.2, -0.55], '#fff0ee', '#b86878');
    membre(s, c, 0.11, 0.025, rgb('#d098a8'), { long: 9, tour: 6, lustre: 0.75 });
    bille(s, c[3], 0.045, 0.085, 0.05, rgb('#d898a8'), 0.7, 8, 4);
  }
  membre(s, [[0.04, 0.05, 0.05], [0.18, -0.08, 0.04], [0.28, -0.04, 0.1]], 0.1, 0.02, rgb('#e0b4bc'), { long: 7, tour: 6, lustre: 0.75 });
}

export function encre(s: Shape): void {
  const n = (p: V3) => melange(rgb('#0c0814'), rgb('#4a3868'), lisse(0.02, 0.11, p[1]));
  bille(s, [0, 0, 0], 0.13, 0.12, 0.125, n, 0.92, 12, 7);
  for (const [x, y, z, r] of [[0.14, 0.05, 0.02, 0.055], [0.2, -0.03, -0.04, 0.035], [0.1, -0.09, 0.05, 0.04]]) bille(s, [x, y, z], r, r, r, n, 0.92, 7, 4);
}

/** Pince sculptée : paume renflée et deux doigts courbes dentés, ouverte vers le haut. */
function pince(s: Shape, c: V3, k: number, side: number): void {
  const rouge = rampe([0, '#8a1c10'], [0.45, '#d03c1c'], [0.8, '#f06838'], [1, '#ffd8b8']);
  const [x, y, z] = c;
  const h = (p: V3) => fois(rouge(lisse(y - 0.3 * k, y + 0.62 * k, p[1])), 0.9 + 0.2 * grain(p, 1.4));
  membre(s, [[x - 0.02, y - 0.26 * k, z - side * 0.08 * k], [x, y - 0.05 * k, z], [x + 0.01, y + 0.16 * k, z + side * 0.02 * k]], 0.34 * k, 0.3 * k, h, { long: 10, tour: 12, lustre: 0.68, aplati: 0.72, onde: (t) => 0.55 + 0.75 * Math.sin(Math.PI * (0.12 + 0.76 * t)), plat: [0, 0, 1] });
  // Doigt fixe (extérieur, épais) et doigt mobile (intérieur).
  const dehors: V3[] = [[x, y + 0.08 * k, z + side * 0.1 * k], [x, y + 0.34 * k, z + side * 0.2 * k], [x, y + 0.52 * k, z + side * 0.11 * k], [x, y + 0.6 * k, z - side * 0.02 * k]];
  const dedans: V3[] = [[x, y + 0.1 * k, z - side * 0.09 * k], [x, y + 0.3 * k, z - side * 0.19 * k], [x, y + 0.46 * k, z - side * 0.14 * k], [x, y + 0.53 * k, z - side * 0.06 * k]];
  membre(s, dehors, 0.19 * k, 0.012, h, { long: 9, tour: 8, lustre: 0.68 });
  membre(s, dedans, 0.13 * k, 0.012, h, { long: 8, tour: 7, lustre: 0.68 });
  for (let i = 1; i < 4; i++) {
    const p = courbe(dehors, i * 0.22);
    bille(s, [p[0], p[1], p[2] - side * 0.075 * k * (1 - i * 0.14)], 0.028 * k, 0.03 * k, 0.028 * k, rgb('#ffe8d0'), 0.7, 6, 3);
  }
}

export function crabe(s: Shape, b: Body): void {
  const f = forme(b, 2.3);
  const carapace = rampe([0, '#f0b088'], [0.2, '#e8704a'], [0.38, '#c8341a'], [0.75, '#d8481f'], [1, '#8a1c10']);
  peau(s, f, (a, t, p) => {
    const g = grain([Math.round(p[0] * 13), Math.round(p[1] * 13), Math.round(p[2] * 13)], 0.3);
    let c = fois(carapace(t), 0.93 + 0.14 * grain(p));
    if (t > 0.62 && g > 0.8) c = melange(c, rgb('#ffa070'), 0.55);
    if (t > 0.3 && t < 0.34) c = fois(c, 0.66);
    return c;
  }, { rangs: 20, seg: 34, lustre: 0.66, relief: (a, t) => 1 + 0.05 * Math.max(0, Math.sin(a * 9)) * Math.exp(-(((t - 0.72) / 0.1) ** 2)) });
  const av = face_(f);
  // Sillons de la carapace au-dessus du visage, plastron en dessous.
  for (const k of [-1, 1]) ruban(s, av, [[k * 0.2, 0.83], [k * 0.34, 0.74], [k * 0.52, 0.73]], (t) => 0.008 + 0.018 * Math.sin(Math.PI * t), 0.006, rgb('#7a180c'), { pas: 8, lustre: 0.5 });
  for (const y of [0.09, 0.17]) ruban(s, av, [[-0.3, y + 0.04], [0, y], [0.3, y + 0.04]], () => 0.016, 0.006, rgb('#c86a48'), { pas: 8, lustre: 0.6 });
  // Dents du bord frontal.
  for (const z of [-0.5, -0.3, -0.11, 0.11, 0.3, 0.5]) {
    const y = b.y1 - 0.09 - Math.abs(z) * 0.13;
    const p = av(z, y, -0.04);
    membre(s, [p, [p[0] + 0.07, p[1] + 0.09, p[2] * 1.03], [p[0] + 0.08, p[1] + 0.17, p[2] * 1.07]], 0.11, 0.008, (q) => melange(rgb('#d8481f'), rgb('#ffd0a8'), lisse(p[1], p[1] + 0.16, q[1])), { long: 4, tour: 6, lustre: 0.65 });
  }
  const patte = rgb('#b02c18');
  const bout = rgb('#f8c090');
  for (const k of [-1, 1]) {
    // Bras de pince, puis la pince.
    membre(s, [[0, 0.45, k * 0.66], [0.04, 0.52, k * 0.93], [0.08, 0.84, k * 1.04]], 0.22, 0.17, rgb('#c03418'), { long: 8, tour: 9, lustre: 0.65, onde: (t) => 0.85 + 0.3 * Math.abs(Math.cos(t * Math.PI * 2)) });
    pince(s, [0.1, 1.14, k * 1.08], 0.92, k);
    for (let i = 0; i < 3; i++) {
      const pts: V3[] = [[-0.16 - i * 0.14, 0.38 - i * 0.04, k * 0.6], [-0.2 - i * 0.18, 0.56 - i * 0.04, k * (0.96 - i * 0.04)], [-0.22 - i * 0.21, 0.38, k * (1.14 - i * 0.03)], [-0.24 - i * 0.23, -0.02, k * (1.16 - i * 0.03)]];
      membre(s, pts, 0.14, 0.02, (p) => melange(bout, patte, lisse(0, 0.3, p[1])), { long: 10, tour: 7, lustre: 0.62, onde: (t) => 0.8 + 0.35 * Math.abs(Math.cos(t * Math.PI * 2.5)) });
    }
  }
}

/** Bol de céramique émaillée à vague blanche, autour du profil du corps. */
function bol(s: Shape, b: Body): void {
  const r = b.w / 2;
  const bleu = rampe([0, '#1c3450'], [0.55, '#35587e'], [1, '#5080ac']);
  const blanc = rgb('#eef0e8');
  const seg = 40;
  const profil: [number, number][] = [[0, 0], [0.01, r * 0.62], [0.06, r * 0.66], [0.07, r * 0.84], [0.13, r * 0.97], [0.22, r], [0.4, r], [0.55, r * 1.01], [b.y1, r * 1.09], [b.y1 + 0.035, r * 1.06], [b.y1 + 0.012, r * 0.98], [b.y1 - 0.05, r * 0.9], [b.y1 - 0.05, 0]];
  nappe(
    s, seg, profil.length,
    (i, j) => {
      const a = (i / seg) * Math.PI * 2;
      return [Math.cos(a) * profil[j][1], profil[j][0], Math.sin(a) * profil[j][1]];
    },
    (p, i, j) => {
      const a = (i / seg) * Math.PI * 2;
      if (j >= 8 && j <= 10) return rgb('#e8e4d4');
      if (j <= 2) return rgb('#c8b498');
      // Motif de vagues sous le visage, liseré sous la lèvre.
      if (j === 5 && Math.sin(a * 10) > 0.1) return blanc;
      if (j === 4 && Math.sin(a * 10) < -0.5) return blanc;
      return fois(bleu(p[1] / b.y1), 0.94 + 0.12 * grain(p));
    },
    { boucle: true, lustre: 0.8, dedans: (p) => (Math.hypot(p[0], p[2]) < r * 0.99 && p[1] > b.y1 - 0.1 ? [p[0], p[1] - 1, p[2]] : [0, p[1], 0]) },
  );
}

export function takoWasa(s: Shape, b: Body): void {
  bol(s, b);
  const y = b.y1 - 0.02;
  // Rondelles de poulpe : chair blanche, peau pourpre et ventouses.
  const morceaux: [number, number, number][] = [[0.17, 0.15, 0.13], [-0.07, -0.2, 0.14], [0.17, -0.16, 0.12], [-0.19, 0.12, 0.13], [0.04, 0.02, 0.14]];
  for (const [x, z, r] of morceaux) {
    bille(s, [x, y + 0.02, z], r, r * 0.8, r, (p) => (p[1] > y + 0.02 + r * 0.42 ? rgb('#f4dce0') : melange(rgb('#8a2c50'), rgb('#c86484'), grain(p, 2))), 0.8, 10, 6);
  }
  // Le wasabi râpé, grumeleux.
  colonne(s, [{ y: y + 0.1, x: 0.11, z: 0.11 }, { y: y + 0.17, x: 0.13, z: 0.12 }, { y: y + 0.25, x: 0.07, z: 0.08, cx: 0.01 }, { y: y + 0.32, x: 0.008, z: 0.008, cx: -0.02 }], 14, (p) => fois(melange(rgb('#6aa428'), rgb('#c4e878'), lisse(y + 0.1, y + 0.32, p[1])), 0.82 + 0.34 * grain(p, 3)), { lustre: 0.3 });
  // Un tentacule qui déborde en s'enroulant.
  const pts: V3[] = [[-0.12, y + 0.02, 0.2], [-0.14, y + 0.38, 0.32], [-0.02, y + 0.46, 0.5], [0.06, y + 0.24, 0.55], [0.08, y + 0.25, 0.43]];
  membre(s, pts, 0.15, 0.025, (p) => melange(rgb('#8a2c50'), rgb('#d07090'), lisse(y, y + 0.46, p[1])), { long: 14, tour: 8, lustre: 0.8 });
  ventouses(s, pts, 0.15, 0.025, 6, [0.85, 0.1, -0.5], '#f8d8e0', '#a84868');
  // Lanières de nori.
  for (const [x, z, a] of [[0.24, 0.02, 0.5], [-0.02, -0.3, -0.4]]) membre(s, [[x, y + 0.06, z], [x + 0.05, y + 0.18, z + a * 0.1], [x + 0.02, y + 0.26, z + a * 0.24]], 0.07, 0.02, rgb('#16301c'), { long: 5, tour: 5, aplati: 0.2, lustre: 0.45 });
}

export function bouclierBol(s: Shape): void {
  // Soucoupe émaillée tenue en bouclier.
  const profil: [number, number][] = [[0.09, 0], [0.095, 0.13], [0.13, 0.17], [0.11, 0.21], [0.12, 0.3], [0.17, 0.36], [0.11, 0.37], [0.08, 0.3], [0.07, 0]];
  const seg = 24;
  nappe(
    s, seg, profil.length,
    (i, j) => {
      const a = (i / seg) * Math.PI * 2;
      return [profil[j][0], 0.05 + Math.cos(a) * profil[j][1], Math.sin(a) * profil[j][1]];
    },
    (_p, i, j) => (j === 3 || j === 4 ? (j === 3 || i % 4 < 2 ? rgb('#eef0e8') : rgb('#35587e')) : j === 5 || j === 6 ? rgb('#1c3450') : rgb('#40688e')),
    { boucle: true, lustre: 0.82, dedans: (p) => [p[0] - 1, p[1], p[2]] },
  );
  perle(s, [0.12, 0.05, 0], 0.045, '#5a8a28', '#c4e878', 0.4);
}

export function poulpe(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const tete = rampe([0, '#5a1430'], [0.25, '#8a2444'], [0.55, '#b0385a'], [0.85, '#c84c64'], [1, '#d86c78']);
  const marbre = (p: V3): number => {
    const g = grain([Math.round(p[0] * 9), Math.round(p[1] * 9), Math.round(p[2] * 9)], 0.21);
    return g > 0.84 ? 0.72 : g < 0.1 ? 1.2 : 1;
  };
  peau(s, f, (a, t, p) => {
    const c = melange(tete(t), rgb('#e8909a'), lisse(0.5, 1, Math.cos(a)) * lisse(0.45, 0.1, t) * 0.6);
    return fois(c, marbre(p) * (0.95 + 0.1 * grain(p)));
  }, { rangs: 28, seg: 40, lustre: 0.74, relief: (a, t) => 1 + 0.028 * Math.sin(a * 5 + t * 11) * lisse(0.55, 0.85, t) });
  const av = face_(f);
  // Verrues et plis du front.
  for (const [y, z, r] of [[2.02, 0.3, 0.11], [2.12, -0.22, 0.08], [1.82, -0.56, 0.1], [1.9, 0.58, 0.07], [2.18, 0.08, 0.055], [1.05, 0.72, 0.065], [0.9, -0.7, 0.08]] as const) {
    const p = av(z, y, -0.02);
    bille(s, p, r * 0.55, r, r, (q) => melange(rgb('#b03c5c'), rgb('#f4a4a8'), lisse(p[0], p[0] + r * 0.55, q[0])), 0.75, 10, 5);
  }
  for (const y of [1.86, 1.96]) ruban(s, av, [[-0.26, y - 0.03], [0, y + 0.02], [0.26, y - 0.03]], (t) => 0.006 + 0.018 * Math.sin(Math.PI * t), 0.014, rgb('#6a1834'), { pas: 10, lustre: 0.6 });
  // Huit bras épais, peau pourpre et ventouses claires.
  const bras: { pts: V3[]; d: number; vers: V3; n: number }[] = [];
  for (const k of [-1, 1]) {
    bras.push({ pts: [[0.25, 0.42, k * 0.55], [0.55, -0.08, k * 1.0], [0.6, -0.14, k * 1.5], [0.6, 0.26, k * 1.76], [0.62, 0.5, k * 1.5], [0.64, 0.34, k * 1.4]], d: 0.46, vers: [0.75, 0.35, -k * 0.15], n: 9 });
    bras.push({ pts: [[-0.15, 0.5, k * 0.68], [-0.15, 0.05, k * 1.35], [-0.1, 0.2, k * 1.98], [-0.08, 0.9, k * 2.02], [-0.06, 1.26, k * 1.72], [-0.05, 1.02, k * 1.6]], d: 0.42, vers: [0.8, 0.1, -k * 0.55], n: 9 });
    bras.push({ pts: [[-0.45, 0.85, k * 0.62], [-0.68, 0.9, k * 1.35], [-0.55, 1.55, k * 1.68], [-0.45, 2.12, k * 1.34], [-0.42, 2.02, k * 1.08]], d: 0.34, vers: [0.9, 0, -k * 0.3], n: 7 });
    bras.push({ pts: [[-0.5, 0.45, k * 0.3], [-1.1, 0.02, k * 0.55], [-1.35, 0.1, k * 0.95], [-1.25, 0.55, k * 1.05]], d: 0.36, vers: [0, 1, 0], n: 0 });
  }
  for (const t of bras) {
    const c = (p: V3) => fois(melange(rgb('#6c1a38'), rgb('#b83c5c'), lisse(-0.1, 1.7, p[1])), marbre(p));
    membre(s, t.pts, t.d, 0.04, c, { long: 18, tour: 9, lustre: 0.72 });
    if (t.n) ventouses(s, t.pts, t.d, 0.04, t.n, t.vers, '#ffd0d4', '#a84058');
  }
  // Pinceau calé derrière l'oreille : manche de bambou, virole, poils encrés.
  const manche: V3[] = [[0.02, 1.72, -0.84], [0.07, 2.2, -1.0], [0.11, 2.66, -1.13]];
  membre(s, manche, 0.11, 0.11, (p) => fois(rgb('#d0a860'), Math.abs((p[1] % 0.34) - 0.17) < 0.025 ? 0.6 : 1), { long: 16, tour: 8, lustre: 0.55 });
  membre(s, [[0.11, 2.63, -1.12], [0.12, 2.76, -1.16]], 0.15, 0.14, rgb('#3a2c20'), { long: 3, tour: 9, lustre: 0.6 });
  membre(s, [[0.12, 2.74, -1.155], [0.14, 2.92, -1.21], [0.18, 3.1, -1.22]], 0.17, 0.008, (p) => melange(rgb('#e8dcc0'), rgb('#0c0814'), lisse(2.82, 2.94, p[1])), { long: 7, tour: 8, lustre: 0.85, onde: (t) => 0.7 + 0.6 * Math.sin(Math.PI * Math.min(1, t + 0.15)) });
  // L'encre qui lui reste au coin de la bouche.
  pastille(s, av, 0.34, 0.98, 0.055, 0.075, 0.012, rgb('#1c1430'), { lustre: 0.95, bombe: 0.01 });
}
