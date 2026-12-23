// La Criée, famille 3 — Lambi et coquillages, « La Conque » : chaubette, bigorneau noir,
// oursin blanc, lambi à lèvre rose, corne de ralliement et Grand-Père Lambi, sa spirale
// pointée vers le ciel, ses moustaches d'algues et sa longue-vue.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { mk } from './kit';
import { galbe, profilTable } from './forme-corps';
import { bille, colonne, corde, courbe, fois, grain, irise, lisse, melange, membre, nappe, pointe, rampe, rgb, voile, type RGB, type V3 } from './cambuse-criee-formes';

// --- Outils de coquille -------------------------------------------------------------

/** Cordon de spire : un ourlet en hélice autour d'un profil. */
function spirale(s: Shape, b: { front: (y: number) => number; half: (y: number) => number }, y0: number, y1: number, tours: number, d0: number, d1: number, c: string, a0 = 0, pas = 9): void {
  const pts: V3[] = [];
  const n = Math.round(tours * pas);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const y = y0 + (y1 - y0) * t;
    const a = a0 + t * tours * Math.PI * 2;
    pts.push([Math.cos(a) * b.front(y), y, Math.sin(a) * b.half(y)]);
  }
  membre(s, pts, d0, d1, rgb(c), { long: n * 2, tour: 4, lustre: 0.55 });
}

/** Un étage de spire : bourrelet galbé, plus étroit en haut. */
function etage(s: Shape, x: number, y: number, z: number, r: number, h: number, teinte: (p: V3, t: number) => RGB, seg = 18, lustre = 0.45): void {
  colonne(s, [
    { y, x: r * 0.9, z: r * 0.9, cx: x, cz: z }, { y: y + h * 0.28, x: r, z: r, cx: x, cz: z },
    { y: y + h * 0.62, x: r * 0.82, z: r * 0.82, cx: x, cz: z }, { y: y + h, x: r * 0.6, z: r * 0.6, cx: x, cz: z },
  ], seg, (p) => teinte(p, (p[1] - y) / h), { lustre });
}

/** Lèvre évasée et ondulée d'une conque, rose nacré, du côté `k`. */
function levre(s: Shape, base: V3[], bord: V3[], rayons: number): void {
  voile(s, base, bord, rayons, (_u, v, creux) => {
    const c = melange(rgb('#a83c4c'), melange(rgb('#f08c8c'), rgb('#f8d0b8'), lisse(0.7, 1, v)), lisse(0, 0.6, v));
    return fois(c, creux ? 1.05 : 0.94);
  }, { feston: 0.07, lustre: 0.85 });
}

// --- Sbire : la chaubette ------------------------------------------------------------

function chaubette(s: Shape, b: Body): void {
  const haut = b.y1;
  const bas = rampe([0, '#e8d4ac'], [0.5, '#d8b080'], [1, '#8a5a50']);
  galbe(s, b, {
    color: '#e0c498', segments: 26, rangs: 16, bout: 0, lustre: 0.45,
    bosse: (y, a) => 1 + 0.03 * Math.abs(Math.sin(a * 12)) * (1 - lisse(0, 0.4, y)),
    teinte: (p, t, a) => {
      // Stries concentriques autour du crochet, et quelques rayons.
      const r = Math.hypot(p[1] - haut, p[2]);
      const strie = Math.sin(r * 74);
      let c = bas(1 - Math.min(1, r / 0.66));
      c = fois(c, strie > 0.55 ? 0.72 : strie < -0.6 ? 1.12 : 1);
      if (Math.cos(a) < 0 && Math.sin(a * 9) > 0.7) c = melange(c, rgb('#7a4a58'), 0.45);
      return fois(melange(c, rgb('#8a5a50'), lisse(0.88, 1, t) * 0.5), 0.95 + 0.1 * grain(p));
    },
  });
  // Crochet et tranche : le bord des deux valves.
  bille(s, [-0.03, haut - 0.01, 0], 0.09, 0.07, 0.11, (p) => melange(rgb('#8a5a50'), rgb('#c89878'), lisse(haut - 0.06, haut + 0.05, p[1])), 0.5, 10, 5);
  for (const k of [-1, 1]) {
    const pts: V3[] = [0.02, 0.14, 0.3, 0.46, 0.56].map((y) => [-0.01, y, k * (b.half(y) + 0.006)]);
    membre(s, pts, 0.035, 0.035, rgb('#8a6048'), { long: 8, tour: 4, lustre: 0.5 });
  }
}

// --- Rapide : le bigorneau noir ------------------------------------------------------

function bigorneau(s: Shape, b: Body): void {
  const noir = rgb('#141018');
  const nacre = rgb('#5a3c72');
  const coque = (p: V3, t: number, a: number): RGB => {
    const sp = Math.sin(a + p[1] * 46);
    return irise(fois(melange(noir, nacre, lisse(0.55, 1, sp) * 0.8), 1 + t * 0.6), p, 0.12, 7);
  };
  galbe(s, b, { color: '#1c1624', segments: 16, rangs: 10, bout: 0, lustre: 0.85, teinte: coque });
  spirale(s, b, 0.08, 0.2, 1, 0.02, 0.035, '#8a70a8', 1.2, 10);
  // La spire : trois tours qui montent vers l'arrière, et le bouton de la toupie.
  let y = b.y1 - 0.05;
  for (const [r, h, x] of [[0.23, 0.13, -0.03], [0.155, 0.11, -0.07], [0.09, 0.09, -0.1]]) {
    etage(s, x, y, 0, r, h, (p, t) => coque(p, 0.4 + t * 0.5, Math.atan2(p[2], p[0] - x)), 14, 0.85);
    membre(s, Array.from({ length: 9 }, (_, i): V3 => {
      const a = (i / 8) * Math.PI * 2;
      return [x + Math.cos(a) * r * 0.96, y + h * 0.18, Math.sin(a) * r * 0.96];
    }), 0.022, 0.022, rgb('#b8a0d0'), { long: 12, tour: 3, lustre: 0.8 });
    y += h * 0.82;
  }
  pointe(s, [-0.12, y - 0.01, 0], [-0.16, y + 0.14, 0], 0.045, rgb('#4a3060'), rgb('#e0d0f0'), 6, 0.85);
}

// --- Tireur : l'oursin blanc ---------------------------------------------------------

function oursin(s: Shape, b: Body): void {
  galbe(s, b, {
    color: '#d8cca8', segments: 18, rangs: 11, bout: 0, lustre: 0.3,
    teinte: (p, t, a) => fois(melange(rgb('#a89878'), rgb('#e4dcc0'), lisse(0, 0.75, t)), (Math.sin(a * 10) > 0.6 ? 0.82 : 1) * (0.93 + 0.14 * grain(p))),
  });
  const cy = (b.y0 + b.y1) / 2;
  const r = b.w / 2;
  const racine = rgb('#b8a884');
  const bout = rgb('#f4f0e0');
  // Piquants en spirale de Fibonacci, sauf devant le visage et sous les pieds.
  const n = 120;
  for (let i = 0; i < n; i++) {
    const v = 1 - (2 * (i + 0.5)) / n;
    const q = Math.sqrt(1 - v * v);
    const a = i * 2.39996;
    const d: V3 = [Math.cos(a) * q, v, Math.sin(a) * q];
    if (d[0] > 0.48 && v < 0.66 && v > -0.75) continue;
    if (v < -0.8) continue;
    const l = 0.16 + grain([i, 2, 5]) * 0.12;
    const p: V3 = [d[0] * r * 0.92, cy + d[1] * (b.h / 2) * 0.92, d[2] * r * 0.92];
    pointe(s, p, [p[0] + d[0] * l, p[1] + d[1] * l + 0.02, p[2] + d[2] * l], 0.028, racine, bout, 3, 0.55);
  }
}

function piquants(s: Shape): void {
  bille(s, [0, 0, 0], 0.07, 0.07, 0.07, rgb('#c8bc98'), 0.3, 8, 5);
  for (let i = 0; i < 16; i++) {
    const v = 1 - (2 * (i + 0.5)) / 16;
    const q = Math.sqrt(1 - v * v);
    const a = i * 2.39996;
    pointe(s, [Math.cos(a) * q * 0.05, v * 0.05, Math.sin(a) * q * 0.05], [Math.cos(a) * q * 0.19, v * 0.19, Math.sin(a) * q * 0.19], 0.024, rgb('#b8a884'), rgb('#f4f0e0'), 3, 0.55);
  }
}

// --- Costaud : le lambi --------------------------------------------------------------

const COQUE = rampe([0, '#c89870'], [0.45, '#e0b888'], [0.8, '#d0986c'], [1, '#a86848']);

function lambi(s: Shape, b: Body): void {
  galbe(s, b, {
    color: '#e0b888', segments: 26, rangs: 14, bout: 0, lustre: 0.4,
    teinte: (p, t) => {
      const bande = Math.sin(p[1] * 26 + Math.sin(p[2] * 7) * 1.4);
      return fois(melange(COQUE(t), rgb('#8a4a34'), bande > 0.75 ? 0.5 : 0), 0.92 + 0.16 * grain(p));
    },
  });
  // La spire, qui part de côté et monte en pointe.
  const pas: [number, number, number, number][] = [[-0.06, 0.72, 0.36, 0.3], [-0.08, 0.92, 0.55, 0.22], [-0.09, 1.07, 0.69, 0.15], [-0.1, 1.17, 0.79, 0.09]];
  pas.forEach(([x, y, z, r]) => {
    etage(s, x, y - r * 0.5, z, r, r * 0.85, (p, t) => fois(melange(COQUE(0.5 + t * 0.4), rgb('#8a4a34'), t < 0.18 ? 0.55 : 0), 0.95 + 0.1 * grain(p)), 12);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + z * 3;
      pointe(s, [x + Math.cos(a) * r * 0.85, y - r * 0.2, z + Math.sin(a) * r * 0.85], [x + Math.cos(a) * r * 1.3, y + r * 0.15, z + Math.sin(a) * r * 1.3], r * 0.24, rgb('#d0986c'), rgb('#f8e4c8'), 4);
    }
  });
  pointe(s, [-0.1, 1.18, 0.79], [-0.12, 1.42, 0.92], 0.07, rgb('#a86848'), rgb('#f0d4b0'), 6);
  // Les tubercules de l'épaule.
  for (const [y, z] of [[0.82, -0.46], [0.9, -0.22], [0.93, 0.02], [0.84, -0.62]]) pointe(s, [-0.02, y - 0.1, z], [0.06, y + 0.16, z * 1.12], 0.09, rgb('#d0986c'), rgb('#f8e4c8'), 6);
  // La grande lèvre rose, très large, du côté de la salle.
  levre(s, [[0.14, 0.78, -0.56], [0.2, 0.46, -0.6], [0.16, 0.08, -0.4]], [[0.12, 1.02, -0.8], [0.3, 0.78, -1.12], [0.34, 0.42, -1.14], [0.3, 0.08, -0.94], [0.2, -0.04, -0.52]], 8);
  membre(s, [[0.14, 0.82, -0.55], [0.32, 0.48, -0.66], [0.18, 0.06, -0.42]], 0.09, 0.07, rgb('#b84c5c'), { long: 9, tour: 6, lustre: 0.85 });
}

// --- Soutien : la corne de lambi ---------------------------------------------------

function corne(s: Shape, b: Body): void {
  galbe(s, b, {
    color: '#e8c8a0', segments: 16, rangs: 12, bout: 0, lustre: 0.55,
    teinte: (p, t, a) => {
      const sp = Math.sin(a + p[1] * 25);
      const c = melange(rgb('#d09068'), rgb('#f0dcb8'), lisse(0.05, 0.6, t));
      return fois(melange(c, rgb('#9a5038'), lisse(0.72, 1, sp) * 0.65), 0.94 + 0.12 * grain(p));
    },
  });
  spirale(s, b, 0.62, 1.02, 2.4, 0.075, 0.03, '#b87050', 2, 7);
  // Embouchure percée au sommet, cerclée de laiton.
  const y = b.y1;
  membre(s, [[0, y - 0.06, 0], [0.02, y + 0.07, 0], [0.1, y + 0.13, 0]], 0.11, 0.09, rgb('#c89838'), { long: 5, tour: 8, lustre: 0.85 });
  bille(s, [0.115, y + 0.14, 0], 0.035, 0.055, 0.055, rgb('#2a1408'), 0.3, 8, 5);
  // Trois ondes du ralliement qui s'échappent.
  for (const [r, c] of [[0.13, '#ffd860'], [0.21, '#f8c848'], [0.29, '#eaa021']] as const) {
    const pts: V3[] = [-0.9, -0.45, 0, 0.45, 0.9].map((a) => [0.1 + Math.cos(a) * r * 0.55, y + 0.14 + Math.cos(a) * r * 0.75, Math.sin(a) * r]);
    membre(s, pts, 0.02, 0.02, rgb(c), { long: 5, tour: 3, lustre: 0.6 });
  }
  // Pavillon rose à la base et cordon de portage.
  levre(s, [[0.02, 0.42, -0.26], [0.04, 0.24, -0.27], [0.02, 0.08, -0.18]], [[0.0, 0.52, -0.4], [0.06, 0.3, -0.52], [0.04, 0.02, -0.42], [0.02, -0.02, -0.22]], 4);
  corde(s, [[-0.06, 0.74, -0.2], [0.16, 0.5, -0.24], [0.3, 0.2, 0], [0.18, 0.3, 0.24], [-0.06, 0.62, 0.22]], 0.045, '#c84030', 12);
}

function fanion(s: Shape): void {
  membre(s, [[0.04, -0.1, 0], [0.1, 0.55, 0]], 0.04, 0.035, rgb('#8a5a30'), { long: 2, tour: 6 });
  bille(s, [0.105, 0.58, 0], 0.04, 0.04, 0.04, rgb('#e2b33c'), 0.85, 7, 4);
  voile(s, [[0.09, 0.53, 0], [0.075, 0.3, 0]], [[0.08, 0.5, 0.36], [0.075, 0.42, 0.28], [0.07, 0.36, 0.34]], 3, (_u, v, creux) => fois(melange(rgb('#c83028'), rgb('#f06838'), v), creux ? 1.05 : 0.86), { feston: 0.05, lustre: 0.15, bombe: [0.05, 0, 0] });
}

// --- Caïd : Grand-Père Lambi ---------------------------------------------------------

function grandPere(s: Shape, b: Body): void {
  const robe = (t: number, p: V3): RGB => {
    const bande = Math.sin(p[1] * 15 + Math.sin(p[2] * 5) * 1.6);
    return fois(melange(COQUE(t), rgb('#7a4434'), bande > 0.72 ? 0.45 : 0), 0.9 + 0.2 * grain(p, 0.7));
  };
  galbe(s, b, { color: '#e0b888', segments: 30, rangs: 18, bout: 0, lustre: 0.4, teinte: (p, t) => robe(t, p) });
  // La grande spire, étage après étage, hérissée de tubercules.
  const tours: [number, number, number][] = [[1.34, 0.56, 0.42], [1.7, 0.42, 0.36], [2.02, 0.3, 0.3], [2.28, 0.19, 0.25]];
  tours.forEach(([y, r, h], i) => {
    const x = -0.06 - i * 0.05;
    etage(s, x, y, 0, r, h, (p, t) => melange(robe(0.3 + t * 0.6, p), rgb('#7a4434'), t < 0.14 ? 0.5 : 0), 18);
    const n = 9 - i;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + i * 0.4;
      pointe(s, [x + Math.cos(a) * r * 0.85, y + h * 0.25, Math.sin(a) * r * 0.85], [x + Math.cos(a) * r * 1.34, y + h * 0.55, Math.sin(a) * r * 1.34], r * 0.2, rgb('#c88860'), rgb('#f8e4c8'), 4);
    }
  });
  pointe(s, [-0.25, 2.5, 0], [-0.34, 3.0, 0], 0.11, rgb('#a86848'), rgb('#f4dcb8'), 8);
  // Lèvre rose en col, du côté de la salle et de l'autre.
  for (const k of [-1, 1]) {
    levre(s, [[0.1, 1.0, k * 0.76], [0.14, 0.58, k * 0.82], [0.1, 0.1, k * 0.56]], [[0.08, 1.3, k * 0.98], [0.2, 0.96, k * 1.28], [0.24, 0.5, k * 1.24], [0.18, 0.1, k * 1.0], [0.12, -0.02, k * 0.66]], 6);
  }
  // Moustache d'algues : longues mèches qui tombent de sous le nez.
  const algue = (p: V3) => fois(melange(rgb('#1f5a2a'), rgb('#6aa438'), lisse(0.3, 1.0, p[1])), 0.85 + 0.3 * grain(p, 2));
  const x = b.front(0.8);
  for (const k of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const z = k * (0.03 + i * 0.045);
      membre(s, [[x + 0.02, 0.86, z], [x + 0.14 - i * 0.012, 0.8 - i * 0.02, k * (0.2 + i * 0.085)], [x + 0.08 - i * 0.02, 0.56 - i * 0.04, k * (0.36 + i * 0.1)], [x - 0.02, 0.36 - i * 0.05 + (i % 2) * 0.12, k * (0.46 + i * 0.1)]], 0.11 - i * 0.008, 0.012, algue, { long: 7, tour: 4, aplati: 0.45, lustre: 0.55, onde: (t) => 1 + 0.2 * Math.sin(t * 20 + i) });
    }
    // Sourcils d'algues, broussailleux.
    for (let i = 0; i < 3; i++) {
      membre(s, [[b.front(1.34) + 0.04, 1.34 + i * 0.012, k * (0.08 + i * 0.09)], [b.front(1.34) + 0.07, 1.42 + i * 0.01, k * (0.24 + i * 0.1)], [b.front(1.3) - 0.04, 1.34 - i * 0.02, k * (0.42 + i * 0.1)]], 0.09, 0.012, algue, { long: 5, tour: 4, aplati: 0.5 });
    }
  }
}

/** Longue-vue de laiton à trois tirages. */
function longueVue(s: Shape): void {
  const a: V3 = [-0.14, -0.04, 0];
  const d: V3 = [0.72, 0.6, 0];
  const p = (t: number): V3 => [a[0] + d[0] * t, a[1] + d[1] * t, a[2]];
  const laiton = rgb('#d8a840');
  membre(s, [p(0), p(0.36)], 0.13, 0.13, rgb('#5a3018'), { long: 2, tour: 10, lustre: 0.4 });
  membre(s, [p(0.36), p(0.7)], 0.17, 0.17, laiton, { long: 2, tour: 10, lustre: 0.85 });
  membre(s, [p(0.7), p(1.0)], 0.22, 0.23, rgb('#c89030'), { long: 2, tour: 10, lustre: 0.85 });
  for (const t of [0.02, 0.36, 0.7, 0.98]) membre(s, [p(t - 0.025), p(t + 0.025)], 0.2 + t * 0.07, 0.2 + t * 0.07, rgb('#f4cc68'), { long: 1, tour: 10, lustre: 0.9 });
  bille(s, p(1.02), 0.05, 0.085, 0.085, (q) => melange(rgb('#1c4a68'), rgb('#c8f0f8'), lisse(p(1.02)[1], p(1.02)[1] + 0.07, q[1])), 0.95, 10, 6);
  void courbe;
}

export const LAMBI = {
  sbire: mk({
    id: 'chaubette', name: 'Chaubette', role: 'sbire', family: 'lambi', matter: 'viande',
    kind: 'slab', w: 0.72, h: 0.62, d: 0.24, color: '#e0c498', eyesAt: 0.52,
    shape: profilTable([[0, 0.05, 0.1], [0.07, 0.11, 0.27], [0.22, 0.15, 0.37], [0.38, 0.14, 0.34], [0.52, 0.11, 0.22], [0.62, 0.03, 0.05]]),
    face: { x: 0.16, brow: 'colere', mouth: 'rictus', lid: '#b88c68' },
    limb: '#8a5a48', shoe: '#2a6a78', radius: 0.4, skin: '#d8b080', flesh: '#f4d8b0', juice: '#e8dcc0', hp: 3,
    sculpt: chaubette,
  }),
  rapide: mk({
    id: 'bigorneau', name: 'Bigorneau noir', role: 'rapide', family: 'lambi', matter: 'viande', ingredient: 'Burgau',
    kind: 'ball', w: 0.62, h: 0.56, color: '#1c1624', eyesAt: 0.62,
    shape: profilTable([[0, 0.02, 0.02], [0.1, 0.13, 0.13], [0.25, 0.26, 0.26], [0.4, 0.31, 0.31], [0.5, 0.27, 0.27], [0.56, 0.2, 0.2]]),
    face: { brow: 'sournois', mouth: 'dents', lid: '#4a3060', skinDark: '#000000', iris: '#40c8a0' },
    limb: '#3a2a4a', shoe: '#d8432f', radius: 0.34, skin: '#1c1624', flesh: '#c8b0a0', juice: '#8a70a8', hp: 2,
    sculpt: bigorneau,
  }),
  tireur: mk({
    id: 'oursin-blanc', name: 'Oursin blanc', role: 'tireur', family: 'lambi', matter: 'viande',
    kind: 'ball', w: 0.66, h: 0.6, color: '#d8cca8', eyesAt: 0.58, girth: 0.14,
    face: { brow: 'sournois', mouth: 'moue', lid: '#a89878', iris: '#8a3a9a' },
    projectile: piquants,
    limb: '#8a7a5a', shoe: '#3a2a4a', radius: 0.46, skin: '#e4dcc0', flesh: '#e8a040', juice: '#f0b050', hp: 2,
    sculpt: oursin,
  }),
  costaud: mk({
    id: 'lambi', name: 'Lambi', role: 'costaud', family: 'lambi', matter: 'viande',
    kind: 'ball', w: 0.95, h: 1.0, d: 1.32, color: '#e0b888', eyesAt: 0.6, girth: 0.05,
    shape: profilTable([[0, 0.12, 0.2], [0.15, 0.34, 0.5], [0.45, 0.48, 0.68], [0.72, 0.42, 0.64], [0.9, 0.26, 0.42], [1.0, 0.04, 0.08]]),
    face: { brow: 'colere', mouth: 'dents', lid: '#b88058', skinDark: '#2a0c08', size: 1.3, spread: 0.11 },
    limb: '#8a4a34', shoe: '#1c3a48', radius: 0.72, skin: '#d0986c', flesh: '#f8c0b0', juice: '#f0a0a0', stain: 6, hp: 7,
    sculpt: lambi,
  }),
  soutien: mk({
    id: 'corne-lambi', name: 'Corne de lambi', role: 'soutien', family: 'lambi', matter: 'viande',
    kind: 'drum', w: 0.6, h: 1.1, color: '#e8c8a0', eyesAt: 0.45,
    shape: profilTable([[0, 0.08, 0.08], [0.08, 0.22, 0.22], [0.26, 0.29, 0.29], [0.48, 0.27, 0.27], [0.68, 0.19, 0.19], [0.9, 0.11, 0.11], [1.1, 0.055, 0.055]]),
    face: { brow: 'blase', mouth: 'moue', lid: '#c08860' },
    offhand: fanion,
    limb: '#8a5038', shoe: '#2a6a78', radius: 0.4, skin: '#e8c8a0', flesh: '#f8d0c0', juice: '#f0b0a0', hp: 4,
    sculpt: corne,
  }),
  caid: mk({
    id: 'grand-pere-lambi', name: 'Grand-Père Lambi', role: 'caid', family: 'lambi', matter: 'viande', ingredient: 'Nacre de Grand-Père Lambi',
    kind: 'ball', w: 1.6, h: 1.55, d: 1.75, color: '#e0b888', eyesAt: 0.71, girth: 0.08,
    shape: profilTable([[0, 0.2, 0.3], [0.2, 0.52, 0.68], [0.6, 0.7, 0.86], [1.0, 0.64, 0.8], [1.34, 0.46, 0.58], [1.55, 0.25, 0.3]]),
    face: { brow: 'sournois', mouth: 'cri', lid: '#b88058', skinDark: '#1c3a1c', iris: '#c8781c', size: 1.9, spread: 0.18 },
    offhand: longueVue,
    limb: '#7a4434', shoe: '#20140e', radius: 1.05, skin: '#d0986c', flesh: '#f8c0b0', juice: '#f0a0a0', scale: 1.1, hp: 14,
    sculpt: grandPere,
  }),
};
