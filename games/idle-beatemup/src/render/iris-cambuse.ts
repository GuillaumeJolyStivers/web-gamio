// Pièces d'Iris propres à la Cambuse : bandana de pont, cordages de gabière et pistolets
// en noix de coco. Branchées par de petites lignes dans iris-tete.ts et iris-equip.ts.

import type { V3 } from './lowpoly';
import { type RGB, fois, nappe, pastille, rgb, tube } from './hero-forme';
import type { Patron } from './iris-squelette';
import { crane } from './iris-tete';

const TAU = Math.PI * 2;

/** Bandana noué sur les cheveux : calotte à pois, ourlet, nœud et deux pans sur le côté. */
export function bandanaPont(s: Patron): void {
  s.sur('head');
  const rouge = rgb('#cc3a2c');
  const bas = (a: number) => 0.4 + 0.035 * Math.cos(a) - 0.04 * Math.max(0, -Math.cos(a));
  const E = 0.052;
  const n = 24;
  const pt = (i: number, v: number, plus = 0): V3 => {
    const a = (i / n) * TAU;
    if (v >= 1) return [-0.02, 0.575 + plus, 0];
    const y = bas(a) + (0.498 - bas(a)) * Math.sin((v * Math.PI) / 2);
    const p = crane(a, y, E * (1 - v * 0.2) + plus);
    return [p[0], p[1] + 0.07 * v * v, p[2]];
  };
  nappe(s, n, 7, (i, j) => pt(i, j / 6), (_p, i, j) => fois(rouge, 0.92 + 0.12 * Math.sin(i * 1.9 + j) + j * 0.015), { boucle: true, dedans: (p) => [0, p[1] - 0.1, 0] });
  tube(s, Array.from({ length: 16 }, (_, i) => pt((i / 16) * n, 0, 0.008)), () => [0.016, 0.012], 24, 4, fois(rouge, 0.75), { ferme: true, plat: [0, 1, 0] });
  const pois = rgb('#f6ecd8');
  for (const [i, v] of [[0.6, 0.4], [3.4, 0.3], [6.4, 0.55], [21, 0.32], [18, 0.55], [23, 0.66], [2.6, 0.72], [10, 0.4], [14, 0.4]]) {
    const c = pt(i, v, 0.006);
    pastille(s, (z, y, e) => [c[0] + e, y, z], c[2], c[1], 0.012, 0.012, 0, pois, { seg: 6 });
  }
  // Nœud côté salle et deux pans.
  const noeud = crane(-1.7, 0.39, 0.075);
  tube(s, [[noeud[0] + 0.03, noeud[1], noeud[2]], noeud, [noeud[0] - 0.035, noeud[1] - 0.005, noeud[2]]], (t) => [0.028 * Math.sin(Math.PI * (0.2 + t * 0.6)), 0.024], 4, 6, rouge);
  for (const [dx, dy] of [[-0.09, -0.14], [-0.14, -0.07]]) {
    tube(s, [noeud, [noeud[0] + dx * 0.5, noeud[1] + dy * 0.35, noeud[2] - 0.035], [noeud[0] + dx, noeud[1] + dy, noeud[2] - 0.03]], (t) => [0.016 + 0.024 * t, 0.006], 5, 5, rouge, { plat: [0, 0, 1] });
  }
}

/** Glène de cordage à la hanche et boucle de bois : l'attirail de la gabière. */
export function cordesGabiere(s: Patron): void {
  s.sur('hips');
  const corde = rgb('#c8a870');
  for (let k = 0; k < 3; k++) {
    tube(s, Array.from({ length: 10 }, (_, i): V3 => {
      const a = (i / 10) * TAU;
      return [-0.05 + Math.cos(a) * (0.07 - k * 0.006), -0.05 + Math.sin(a) * (0.09 - k * 0.008), 0.2 + k * 0.017];
    }), () => [0.012, 0.012], 14, 4, fois(corde, 1 - k * 0.08), { ferme: true, plat: [0, 0, 1] });
  }
  tube(s, [[-0.05, 0.07, 0.17], [-0.05, 0.03, 0.225], [-0.05, -0.04, 0.245]], () => [0.018, 0.012], 4, 5, rgb('#6b4330'), { plat: [1, 0, 0], lustre: 0.4 });
}

/** Réservoir d'une « noix à pression » : coco verte, chair au bout et paille. */
export function noixPression(s: Patron, y: number, metal: (p: V3) => RGB): void {
  const profil: [number, number][] = [[-0.052, 0], [-0.043, 0.036], [-0.005, 0.059], [0.045, 0.065], [0.095, 0.054], [0.128, 0.038], [0.132, 0]];
  const n = 9;
  const vert = rgb('#5c9a30');
  nappe(s, n, profil.length, (i, j) => {
    const a = (i / n) * TAU;
    const [x, r] = profil[j];
    return [x, y + Math.cos(a) * r, Math.sin(a) * r];
  }, (p) => fois(vert, 0.8 + (p[1] - y) * 3.5 + 0.12 * Math.sin(p[0] * 90 + p[2] * 60)), { boucle: true, lustre: 0.55, dedans: (p) => [p[0], y, 0] });
  // Calotte coupée : chair blanche, puis un bouchon de la couleur de la sauce.
  tube(s, [[0.124, y, 0], [0.14, y, 0]], () => [0.045, 0.045], 1, 9, rgb('#f4efdc'), { plat: [0, 1, 0], lustre: 0.3 });
  s.vivant = 'sauce';
  tube(s, [[0.138, y, 0], [0.156, y, 0]], () => [0.026, 0.026], 1, 8, [1, 1, 1], { plat: [0, 1, 0], lustre: 0.7 });
  s.vivant = null;
  tube(s, [[0.02, y + 0.06, 0], [-0.015, y + 0.115, 0], [-0.075, y + 0.14, 0]], () => [0.009, 0.009], 4, 5, rgb('#e0483a'), { lustre: 0.6 });
  tube(s, [[-0.052, y, 0], [-0.075, y, 0]], () => [0.03, 0.03], 1, 7, metal, { plat: [0, 1, 0], lustre: 0.85 });
}
