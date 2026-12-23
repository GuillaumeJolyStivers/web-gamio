// La Criée, famille 4 — Ouassous et langouste, « Les Longues Antennes » : crevette pays,
// crabe de terre, cirique, ouassou bleu, matoutou dans sa cocotte et Madame la Langouste,
// dont les antennes en fouets montent plus haut que l'écran.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { mk } from './kit';
import { ceinture, galbe, profilTable } from './forme-corps';
import { bille, colonne, courbe, face_, fois, forme, goutte, grain, lisse, melange, membre, nageoire, pointe, rampe, rgb, ruban, voile, type RGB, type V3 } from './cambuse-criee-formes';

/** Pince : paume renflée et deux doigts courbes, dans le plan (y, z), ouverte vers `dir`. */
function pince(s: Shape, c: V3, dir: V3, k: number, teinte: (p: V3) => RGB, cote = 1): void {
  const l = Math.hypot(...dir) || 1;
  const d: V3 = [dir[0] / l, dir[1] / l, dir[2] / l];
  const u: V3 = Math.abs(d[1]) > 0.75 ? [0, 0, cote] : [0, 1, 0];
  const at = (a: number, b: number): V3 => [c[0] + (d[0] * a + u[0] * b) * k, c[1] + (d[1] * a + u[1] * b) * k, c[2] + (d[2] * a + u[2] * b) * k];
  membre(s, [at(-0.22, 0), at(-0.05, 0.01), at(0.16, 0.02)], 0.2 * k, 0.24 * k, teinte, { long: 4, tour: 6, lustre: 0.7, onde: (t) => 0.6 + 0.75 * Math.sin(Math.PI * (0.12 + 0.72 * t)) });
  membre(s, [at(0.1, 0.07), at(0.3, 0.13), at(0.46, 0.08), at(0.52, 0.01)], 0.13 * k, 0.01, teinte, { long: 3, tour: 4, lustre: 0.7 });
  membre(s, [at(0.1, -0.06), at(0.28, -0.11), at(0.42, -0.08), at(0.49, -0.02)], 0.1 * k, 0.01, teinte, { long: 3, tour: 4, lustre: 0.7 });
}

/** Patte articulée de crustacé : hanche, genou levé, pointe au sol. */
function patte(s: Shape, a: V3, genou: V3, bout: V3, d: number, teinte: (p: V3) => RGB): void {
  membre(s, [a, genou], d, d * 0.8, teinte, { long: 2, tour: 5, lustre: 0.6 });
  membre(s, [genou, bout], d * 0.85, 0.008, teinte, { long: 2, tour: 5, lustre: 0.6 });
}

/** Antennes, en fouet. */
function antenne(s: Shape, pts: V3[], d: number, c: string, long = 14): void {
  membre(s, pts, d, 0.008, rgb(c), { long, tour: 4, lustre: 0.55 });
}

// --- Sbire : la crevette pays ------------------------------------------------------

function crevette(s: Shape, b: Body): void {
  const rose = rampe([0, '#e8788c'], [0.5, '#f4929c'], [1, '#fcb4b0']);
  galbe(s, b, {
    color: '#f4929c', segments: 14, rangs: 9, bout: 0, lustre: 0.8,
    teinte: (p, t, a) => {
      let c = melange(rose(t), rgb('#ffdcd0'), lisse(0.45, 0.95, Math.cos(a)) * 0.6);
      if (Math.cos(a) < 0.2 && (p[1] * 11) % 1 < 0.2) c = fois(c, 0.74);
      return fois(c, 0.95 + 0.1 * grain(p));
    },
  });
  // La queue : une virgule annelée qui descend derrière et se recourbe devant.
  const queue: V3[] = [[-0.12, 0.54, -0.04], [-0.36, 0.46, -0.3], [-0.36, 0.18, -0.46], [-0.18, -0.02, -0.46], [0.06, -0.04, -0.34]];
  membre(s, queue, 0.3, 0.07, (p, _i, j) => (j % 3 === 0 ? rgb('#c85068') : melange(rgb('#f4929c'), rgb('#ffc8bc'), lisse(0, 0.6, p[1]))), { long: 14, tour: 6, lustre: 0.8 });
  for (const k of [-1, 0, 1]) voile(s, [[0.05, -0.04, -0.34 + k * 0.03 - 0.02], [0.05, -0.04, -0.34 + k * 0.03 + 0.02]], [[0.2, -0.08, -0.26 + k * 0.14 - 0.06], [0.24, -0.06, -0.26 + k * 0.2], [0.2, -0.03, -0.26 + k * 0.14 + 0.06]], 1, nageoire('#e8788c', '#b83858'), { feston: 0.1, lustre: 0.7 });
  membre(s, [[0.1, b.y1 - 0.1, 0], [0.24, b.y1 + 0.02, 0], [0.42, b.y1 + 0.01, 0]], 0.08, 0.008, rgb('#d85870'), { long: 6, tour: 5, lustre: 0.7, onde: (t) => 1 + 0.25 * Math.sin(t * 30) });
  for (const k of [-1, 1]) {
    antenne(s, [[0.18, b.y1 - 0.05, k * 0.07], [0.3, b.y1 + 0.3, k * 0.24], [0.02, b.y1 + 0.42, k * 0.42], [-0.3, b.y1 + 0.24, k * 0.52]], 0.028, '#d85870', 8);
    for (let i = 0; i < 3; i++) patte(s, [-0.04 - i * 0.07, 0.2 - i * 0.02, k * 0.2], [0.1 - i * 0.08, 0.15 - i * 0.02, k * 0.3], [0.09 - i * 0.09, 0.0, k * 0.3], 0.035, () => rgb('#f8a8a8'));
  }
}

// --- Rapide : le crabe de terre ----------------------------------------------------

function crabeTerre(s: Shape, b: Body): void {
  const dos = rampe([0, '#e8b070'], [0.28, '#8a5a8a'], [0.65, '#4c3470'], [1, '#34244c']);
  galbe(s, b, {
    color: '#4c3470', n: 2.4, segments: 18, rangs: 9, bout: 0, lustre: 0.6,
    teinte: (p, t) => {
      const g = grain([Math.round(p[0] * 17), Math.round(p[1] * 17), Math.round(p[2] * 17)], 0.31);
      return fois(melange(dos(t), rgb('#c89858'), g > 0.86 && t > 0.6 ? 0.6 : 0), 0.93 + 0.14 * grain(p));
    },
  });
  const orange = (p: V3) => melange(rgb('#a83c1c'), rgb('#f08838'), lisse(0, 0.5, p[1]));
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      patte(s, [-0.04 - i * 0.09, 0.14, k * 0.42], [-0.06 - i * 0.14, 0.32 - i * 0.03, k * (0.74 - i * 0.02)], [-0.04 - i * 0.18, -0.2, k * (0.8 - i * 0.03)], 0.09, orange);
    }
  }
  // Une grosse pince, côté salle ; une petite de l'autre.
  const rouge = (p: V3) => fois(melange(rgb('#d84a20'), rgb('#ffd0a0'), lisse(0.55, 1.0, p[1])), 0.92 + 0.16 * grain(p));
  membre(s, [[0.04, 0.2, -0.46], [0.14, 0.26, -0.68], [0.2, 0.42, -0.72]], 0.15, 0.14, rouge, { long: 4, tour: 6, lustre: 0.65 });
  pince(s, [0.22, 0.6, -0.72], [0.1, 1, -0.18], 0.9, rouge, -1);
  membre(s, [[0.04, 0.2, 0.46], [0.16, 0.24, 0.62], [0.24, 0.34, 0.6]], 0.09, 0.08, rouge, { long: 4, tour: 5, lustre: 0.65 });
  pince(s, [0.26, 0.42, 0.6], [0.2, 1, 0.1], 0.42, rouge, 1);
}

// --- Tireur : le cirique -------------------------------------------------------------

function cirique(s: Shape, b: Body): void {
  const dos = rampe([0, '#e4dcb8'], [0.25, '#5a9a8c'], [0.65, '#3c7060'], [1, '#2a4a40']);
  galbe(s, b, {
    color: '#3c7060', n: 2.2, segments: 18, rangs: 9, bout: 0, lustre: 0.65,
    teinte: (p, t) => fois(dos(t), (Math.sin(p[2] * 23) * Math.sin(p[1] * 31) > 0.5 && t > 0.6 ? 1.3 : 1) * (0.93 + 0.14 * grain(p))),
  });
  // Les deux grandes épines de côté, et les dents du front.
  for (const k of [-1, 1]) {
    pointe(s, [-0.04, 0.28, k * 0.36], [-0.06, 0.34, k * 0.8], 0.1, rgb('#3c7060'), rgb('#e8e0c0'), 6);
    for (let i = 0; i < 3; i++) {
      const y = 0.38 + i * 0.045;
      const z = k * (0.34 - i * 0.09);
      pointe(s, [0.0, y, z], [0.06, y + 0.12, z * 1.18], 0.045, rgb('#3c7060'), rgb('#d8d0a8'), 3);
    }
    // Pattes en rames : de larges palettes plates.
    const bleu = (p: V3) => melange(rgb('#2a6a98'), rgb('#70b8c8'), lisse(-0.2, 0.25, p[1]));
    patte(s, [-0.14, 0.12, k * 0.32], [-0.26, 0.3, k * 0.56], [-0.28, 0.14, k * 0.66], 0.08, bleu);
    bille(s, [-0.3, 0.07, k * 0.72], 0.035, 0.13, 0.17, bleu, 0.75, 10, 5);
    patte(s, [-0.02, 0.1, k * 0.34], [-0.02, 0.22, k * 0.54], [-0.02, -0.22, k * 0.56], 0.06, bleu);
    // Pinces fines, levées.
    membre(s, [[0.06, 0.22, k * 0.34], [0.18, 0.2, k * 0.55], [0.24, 0.38, k * 0.6]], 0.09, 0.08, bleu, { long: 4, tour: 5, lustre: 0.65 });
    pince(s, [0.26, 0.52, k * 0.6], [0.15, 1, -k * 0.2], 0.48, (p) => melange(rgb('#2a6a98'), rgb('#e8a0a0'), lisse(0.55, 0.78, p[1])), k);
  }
}

function jet(s: Shape): void {
  goutte(s, [0, 0, 0], 0.1);
  goutte(s, [-0.15, 0.06, 0.04], 0.05);
  goutte(s, [-0.1, -0.08, -0.05], 0.04);
}

// --- Costaud : le ouassou ----------------------------------------------------------

function ouassou(s: Shape, b: Body): void {
  const bleu = rampe([0, '#1c3c5c'], [0.4, '#2c5c80'], [0.75, '#4884a0'], [1, '#2a5070']);
  galbe(s, b, {
    color: '#2c5c80', segments: 18, rangs: 12, bout: 0, lustre: 0.75,
    teinte: (p, t, a) => {
      let c = melange(bleu(t), rgb('#a8ccd0'), lisse(0.55, 1, Math.cos(a)) * lisse(0.6, 0.2, t) * 0.8);
      if (t < 0.55 && (p[1] * 7.5) % 1 < 0.16) c = fois(c, 0.62);
      return fois(c, 0.94 + 0.12 * grain(p));
    },
  });
  // Bord de la carapace et rostre en scie.
  const y = b.y1;
  membre(s, [[0.06, y - 0.1, 0], [0.24, y + 0.08, 0], [0.55, y + 0.1, 0]], 0.13, 0.01, rgb('#22486c'), { long: 7, tour: 6, lustre: 0.7, onde: (t) => 1 + 0.3 * Math.sin(t * 34) });
  // Queue en segments, roulée derrière.
  membre(s, [[-0.24, 0.42, 0], [-0.62, 0.34, 0], [-0.74, 0.0, 0], [-0.58, -0.3, 0]], 0.42, 0.14, (p, _i, j) => (j % 3 === 0 ? rgb('#e8a860') : melange(rgb('#1c3c5c'), rgb('#4884a0'), lisse(-0.2, 0.5, p[1]))), { long: 9, tour: 6, lustre: 0.7 });
  for (const k of [-1, 0, 1]) voile(s, [[-0.57, -0.3, k * 0.04 - 0.03], [-0.57, -0.3, k * 0.04 + 0.03]], [[-0.46, -0.42, k * 0.2 - 0.08], [-0.38, -0.42, k * 0.3], [-0.46, -0.34, k * 0.2 + 0.08]], 1, nageoire('#2c5c80', '#e89838'), { feston: 0.1, lustre: 0.7 });
  // Les pinces : très longues et très fines, anneaux orangés aux jointures.
  const bras = (p: V3) => melange(rgb('#1c4468'), rgb('#4a90b8'), lisse(0.6, 1.8, p[1]));
  for (const k of [-1, 1]) {
    const e: V3 = [0.0, 0.92, k * 0.44];
    const c: V3 = [0.12, 1.08 + (k < 0 ? 0.05 : 0), k * 0.98];
    const m: V3 = [0.42, 1.5 + (k < 0 ? 0.1 : 0), k * 1.16];
    membre(s, [e, c], 0.085, 0.075, bras, { long: 2, tour: 6, lustre: 0.75 });
    membre(s, [c, m], 0.07, 0.065, bras, { long: 2, tour: 6, lustre: 0.75 });
    for (const q of [c, m]) bille(s, q, 0.065, 0.065, 0.065, rgb('#e89838'), 0.7, 7, 4);
    pince(s, [0.54, 1.66 + (k < 0 ? 0.1 : 0), k * 1.14], [0.55, 0.75, -k * 0.3], 0.62, bras, k);
    antenne(s, [[0.18, y - 0.06, k * 0.12], [0.45, y + 0.5, k * 0.35], [0.0, y + 0.72, k * 0.62], [-0.55, y + 0.4, k * 0.72]], 0.035, '#d87830', 9);
    for (let i = 0; i < 3; i++) patte(s, [0.0 - i * 0.1, 0.22, k * 0.34], [0.12 - i * 0.14, 0.2, k * 0.6], [0.08 - i * 0.16, -0.24, k * 0.64], 0.055, () => rgb('#3a78a0'));
  }
}

// --- Soutien : la matoutou ---------------------------------------------------------

function matoutou(s: Shape, b: Body): void {
  const fonte = rampe([0, '#5a1c14'], [0.35, '#a83424'], [0.85, '#c8482c'], [1, '#8a2418']);
  galbe(s, b, { color: '#a83424', n: 2.6, segments: 18, rangs: 7, bout: 0.05, lustre: 0.8, teinte: (p, t) => fois(fonte(t), 0.95 + 0.1 * grain(p)) });
  ceinture(s, b, b.y1 - 0.01, 0.08, '#d8582c', { lustre: 0.8, ecart: 0.035 });
  ceinture(s, b, 0.08, 0.04, '#eaa021', { lustre: 0.5, ecart: 0.012 });
  for (const k of [-1, 1]) membre(s, [[-0.12, 0.38, k * 0.44], [-0.02, 0.44, k * 0.6], [0.12, 0.38, k * 0.44]], 0.08, 0.08, rgb('#8a2418'), { long: 4, tour: 5, lustre: 0.8 });
  // Le riz au crabe, en dôme.
  const y = b.y1;
  colonne(s, [{ y: y - 0.04, x: 0.4, z: 0.46 }, { y: y + 0.07, x: 0.36, z: 0.42 }, { y: y + 0.14, x: 0.22, z: 0.27 }, { y: y + 0.17, x: 0.01, z: 0.01 }], 14,
    (p) => fois(melange(rgb('#d89830'), rgb('#f4d878'), lisse(y, y + 0.16, p[1])), grain([Math.round(p[0] * 38), Math.round(p[1] * 38), Math.round(p[2] * 38)], 0.27) > 0.7 ? 1.18 : 0.92), { lustre: 0.45 });
  // Le crabe qui dépasse : deux pinces, des pattes et un brin de cive.
  const crabe = (p: V3) => melange(rgb('#a82c14'), rgb('#ff8c48'), lisse(y, y + 0.35, p[1]));
  for (const k of [-1, 1]) {
    membre(s, [[0.02, y + 0.06, k * 0.2], [0.06, y + 0.2, k * 0.3]], 0.1, 0.09, crabe, { long: 2, tour: 5, lustre: 0.65 });
    pince(s, [0.08, y + 0.3, k * 0.32], [0.1, 1, k * 0.3], 0.46, crabe, k);
  }
  membre(s, [[-0.06, y + 0.14, -0.06], [-0.14, y + 0.34, -0.12], [-0.16, y + 0.3, -0.26]], 0.07, 0.015, crabe, { long: 5, tour: 4 });
  membre(s, [[-0.08, y + 0.14, 0.02], [-0.12, y + 0.42, 0.04]], 0.04, 0.012, rgb('#3f8a35'), { long: 2, tour: 4 });
  // Le couvercle, relevé en coiffe à l'arrière.
  colonne(s, [{ y: y + 0.19, x: 0.3, z: 0.34, cx: -0.3 }, { y: y + 0.25, x: 0.27, z: 0.31, cx: -0.33 }, { y: y + 0.33, x: 0.14, z: 0.16, cx: -0.37 }, { y: y + 0.36, x: 0.01, z: 0.01, cx: -0.38 }], 12, (p) => fois(rgb('#c8482c'), 0.7 + (p[1] - y) * 1.1), { lustre: 0.8 });
  bille(s, [-0.39, y + 0.4, 0], 0.07, 0.05, 0.07, rgb('#e2b33c'), 0.85, 9, 5);
}

/** Cuillère en bois chargée de riz. */
function cuillere(s: Shape): void {
  membre(s, [[0.02, -0.08, 0], [0.1, 0.22, 0]], 0.055, 0.05, rgb('#a87840'), { long: 2, tour: 6, lustre: 0.35 });
  bille(s, [0.12, 0.3, 0], 0.07, 0.1, 0.11, rgb('#b88a50'), 0.35, 10, 5);
  bille(s, [0.16, 0.32, 0], 0.07, 0.08, 0.09, (p) => fois(rgb('#eab848'), grain([Math.round(p[0] * 45), Math.round(p[1] * 45), Math.round(p[2] * 45)]) > 0.6 ? 1.2 : 0.95), 0.4, 10, 6);
}

// --- Caïd : Madame la Langouste ----------------------------------------------------

function langouste(s: Shape, b: Body): void {
  const robe = rampe([0, '#7a2418'], [0.3, '#a83c24'], [0.7, '#c4502c'], [1, '#8c3020']);
  galbe(s, b, {
    color: '#a83c24', segments: 30, rangs: 22, bout: 0, lustre: 0.6,
    teinte: (p, t, a) => {
      let c = melange(robe(t), rgb('#f0c090'), lisse(0.6, 1, Math.cos(a)) * lisse(0.5, 0.2, t) * 0.8);
      if (t < 0.42 && (p[1] * 5.2) % 1 < 0.13) c = fois(c, 0.6);
      // Les taches claires de la langouste.
      const g = grain([Math.round(p[0] * 7), Math.round(p[1] * 7), Math.round(p[2] * 7)], 0.37);
      if (g > 0.87 && !(t > 0.45 && t < 0.82 && Math.cos(a) > 0.6)) c = melange(c, rgb('#f8d8a0'), 0.75);
      return fois(c, 0.93 + 0.14 * grain(p));
    },
  });
  const y = b.y1;
  const av = face_(forme(b, 2));
  for (const k of [-1, 1]) {
    // Cornes au-dessus des yeux et épines des joues.
    pointe(s, [0.3, 1.9, k * 0.3], [0.62, 2.34, k * 0.48], 0.11, rgb('#a83c24'), rgb('#f8d8a0'), 7);
    for (const [yy, z] of [[1.0, 0.62], [1.35, 0.64], [1.68, 0.55]]) pointe(s, [0.05, yy, k * z], [0.14, yy + 0.16, k * (z + 0.2)], 0.06, rgb('#a83c24'), rgb('#f4c890'), 4);
    // Cils de dame.
    for (let i = 0; i < 3; i++) {
      const z = k * (0.24 + i * 0.07);
      const x = b.front(1.72) + 0.04;
      pointe(s, [x, 1.7 - i * 0.015, z], [x + 0.06, 1.83 - i * 0.02, z + k * (0.05 + i * 0.04)], 0.018, rgb('#1c0c08'), rgb('#1c0c08'), 3, 0.3);
    }
    // Les antennes : deux fouets immenses, annelés.
    const fouet: V3[] = [[0.2, y - 0.06, k * 0.14], [0.55, y + 0.55, k * 0.42], [0.45, y + 1.35, k * 0.85], [-0.05, y + 1.85, k * 1.4], [-0.5, y + 1.55, k * 1.9], [-0.7, y + 1.05, k * 2.2]];
    membre(s, fouet, 0.14, 0.012, (p, _i, j) => (j % 4 === 0 ? rgb('#f4c890') : melange(rgb('#8a2818'), rgb('#d8582c'), lisse(y, y + 1.8, p[1]))), { long: 30, tour: 6, lustre: 0.65 });
    membre(s, [[0.24, y - 0.1, k * 0.24], [0.6, y + 0.14, k * 0.44], [0.72, y + 0.5, k * 0.4]], 0.05, 0.008, rgb('#c4502c'), { long: 7, tour: 4 });
    // Longues pattes fines, sans pinces.
    for (let i = 0; i < 3; i++) {
      const h = 0.92 - i * 0.24;
      patte(s, [-0.05 - i * 0.06, h, k * 0.52], [0.04 - i * 0.14, h + 0.12, k * (0.96 + i * 0.04)], [0.1 - i * 0.2, h - 0.5 - i * 0.12, k * (1.02 + i * 0.05)], 0.095, (p) => melange(rgb('#7a2418'), rgb('#e88848'), lisse(0, 1.0, p[1])));
    }
    // Éventail de la queue, au sol, de part et d'autre.
    voile(s, [[-0.3, 0.4, k * 0.1], [-0.4, 0.18, k * 0.16]], [[-0.6, 0.62, k * 0.44], [-0.82, 0.3, k * 0.66], [-0.84, -0.04, k * 0.52], [-0.72, -0.14, k * 0.24]], 4, nageoire('#8a2818', '#f0a860'), { lustre: 0.6, feston: 0.16 });
  }
  // Rang de perles et fleur d'hibiscus.
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const z = (t - 0.5) * 1.12;
    const p = av(z, 0.86 - Math.sin(t * Math.PI) * 0.2, 0.05);
    bille(s, p, 0.055, 0.055, 0.055, (q) => melange(rgb('#b8a890'), rgb('#f4ecdc'), lisse(p[1] - 0.04, p[1] + 0.05, q[1])), 0.92, 8, 5);
  }
  const h: V3 = [b.front(2.12) + 0.05, 2.14, -0.34];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    voile(s, [[h[0], h[1], h[2] - 0.02], [h[0], h[1], h[2] + 0.02]], [[h[0] + 0.02, h[1] + Math.sin(a - 0.55) * 0.2, h[2] + Math.cos(a - 0.55) * 0.2], [h[0] + 0.07, h[1] + Math.sin(a) * 0.27, h[2] + Math.cos(a) * 0.27], [h[0] + 0.02, h[1] + Math.sin(a + 0.55) * 0.2, h[2] + Math.cos(a + 0.55) * 0.2]], 1, nageoire('#a81c24', '#f05048'), { feston: 0.04, lustre: 0.35 });
  }
  membre(s, [[h[0] + 0.02, h[1], h[2]], [h[0] + 0.16, h[1] + 0.04, h[2] - 0.02]], 0.045, 0.02, rgb('#f8c838'), { long: 3, tour: 6 });
  void ruban;
  void courbe;
}

/** Grand éventail de dame, lames peintes et monture dorée. */
function eventail(s: Shape): void {
  const centre: V3 = [0.08, 0.0, 0];
  const bord = (r: number): V3[] => [-1.25, -0.8, -0.35, 0.1, 0.55, 1.0].map((a) => [0.08 + 0.04 * Math.cos(a), Math.cos(a) * r, Math.sin(a) * r]);
  voile(s, [centre, centre], bord(0.62), 8, (u, v, creux) => {
    const c = v > 0.78 ? rgb('#d8432f') : v > 0.55 ? rgb('#f0e0c0') : v > 0.45 ? rgb('#1f9e9a') : rgb('#e8d0a8');
    void u;
    return fois(c, creux ? 1.05 : 0.86);
  }, { feston: 0.07, lustre: 0.35 });
  for (let i = 0; i < 6; i++) {
    const q = courbe(bord(0.6), i / 5);
    membre(s, [centre, [q[0] + 0.012, q[1], q[2]]], 0.028, 0.012, rgb('#d8a838'), { long: 1, tour: 4, lustre: 0.8 });
  }
  bille(s, [0.1, 0.0, 0], 0.05, 0.05, 0.05, rgb('#f4cc68'), 0.9, 7, 4);
}

export const OUASSOUS = {
  sbire: mk({
    id: 'crevette-pays', name: 'Crevette pays', role: 'sbire', family: 'ouassous', matter: 'viande',
    kind: 'bean', w: 0.52, h: 0.62, color: '#f4929c', eyesAt: 0.6,
    shape: profilTable([[0.14, 0.03, 0.03], [0.22, 0.17, 0.16], [0.42, 0.27, 0.25], [0.62, 0.23, 0.22], [0.76, 0.04, 0.04]]),
    face: { brow: 'colere', mouth: 'rictus', lid: '#d86878', skinDark: '#3a0c18', iris: '#4a7a2a' },
    limb: '#c05060', shoe: '#2a6a78', radius: 0.36, skin: '#f08a98', flesh: '#ffe4dc', juice: '#ffb0b0', hp: 3,
    sculpt: crevette,
  }),
  rapide: mk({
    id: 'crabe-terre', name: 'Crabe de terre', role: 'rapide', family: 'ouassous', matter: 'viande',
    kind: 'slab', w: 1.04, h: 0.5, d: 0.62, color: '#4c3470', eyesAt: 0.62, girth: 0.02,
    shape: profilTable([[0, 0.14, 0.22], [0.09, 0.29, 0.47], [0.24, 0.33, 0.56], [0.39, 0.26, 0.45], [0.5, 0.05, 0.1]]),
    face: { brow: 'sournois', mouth: 'dents', lid: '#5a3c78', skinDark: '#14081c', iris: '#e8a020', spread: 0.1 },
    limb: '#a84424', shoe: '#2a1c14', radius: 0.62, skin: '#4c3470', flesh: '#f8ecdc', juice: '#e8b070', hp: 2,
    sculpt: crabeTerre,
  }),
  tireur: mk({
    id: 'cirique', name: 'Cirique', role: 'tireur', family: 'ouassous', matter: 'viande',
    kind: 'slab', w: 0.82, h: 0.52, d: 0.5, color: '#3c7060', eyesAt: 0.6,
    shape: profilTable([[0, 0.12, 0.18], [0.1, 0.24, 0.34], [0.27, 0.27, 0.42], [0.42, 0.2, 0.32], [0.52, 0.04, 0.07]]),
    face: { brow: 'sournois', mouth: 'moue', lid: '#2c5850', skinDark: '#06181c', iris: '#d84820', spread: 0.095 },
    projectile: jet,
    limb: '#2a5a70', shoe: '#e6d8b8', radius: 0.55, skin: '#3c7060', flesh: '#f0f0e0', juice: '#7ac8d8', hp: 2,
    sculpt: cirique,
  }),
  costaud: mk({
    id: 'ouassou', name: 'Ouassou', role: 'costaud', family: 'ouassous', matter: 'viande',
    kind: 'bean', w: 0.8, h: 1.3, color: '#2c5c80', eyesAt: 0.67,
    shape: profilTable([[0, 0.06, 0.07], [0.16, 0.26, 0.26], [0.45, 0.33, 0.34], [0.72, 0.38, 0.41], [1.0, 0.38, 0.42], [1.2, 0.24, 0.27], [1.3, 0.05, 0.06]]),
    face: { brow: 'colere', mouth: 'dents', lid: '#2a5070', skinDark: '#06101c', iris: '#f09020', size: 1.2, spread: 0.11 },
    limb: '#1c4468', shoe: '#c87828', radius: 0.62, skin: '#2c5c80', flesh: '#f4e8dc', juice: '#a8ccd0', stain: 4, hp: 7,
    sculpt: ouassou,
  }),
  soutien: mk({
    id: 'matoutou', name: 'Matoutou', role: 'soutien', family: 'ouassous', matter: 'viande',
    kind: 'drum', w: 0.9, h: 0.5, color: '#a83424', eyesAt: 0.55, girth: 0.02,
    shape: profilTable([[0, 0.34, 0.4], [0.09, 0.42, 0.48], [0.3, 0.45, 0.52], [0.5, 0.43, 0.5]]),
    face: { brow: 'blase', mouth: 'moue', lid: '#8a2418', size: 1.0, spread: 0.1 },
    offhand: cuillere,
    limb: '#6a1c10', shoe: '#eaa021', radius: 0.55, skin: '#a83424', flesh: '#f4d878', juice: '#eab848', hp: 4,
    sculpt: matoutou,
  }),
  caid: mk({
    id: 'madame-langouste', name: 'Madame la Langouste', role: 'caid', family: 'ouassous', matter: 'viande', ingredient: 'Antenne de Madame',
    kind: 'bean', w: 1.3, h: 2.4, color: '#a83c24', eyesAt: 0.66,
    shape: profilTable([[0, 0.14, 0.15], [0.25, 0.36, 0.38], [0.7, 0.46, 0.5], [1.2, 0.55, 0.64], [1.7, 0.55, 0.64], [2.1, 0.42, 0.47], [2.4, 0.12, 0.14]]),
    face: { brow: 'sournois', mouth: 'moue', lid: '#6a2c60', skinDark: '#24040a', iris: '#2aa878', size: 1.85, spread: 0.165 },
    offhand: eventail,
    limb: '#8a2818', shoe: '#2a1020', radius: 0.95, skin: '#a83c24', flesh: '#f8ecdc', juice: '#f0b090', scale: 1.12, hp: 14,
    sculpt: langouste,
  }),
};
