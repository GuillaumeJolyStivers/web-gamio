// Le Boucan (région 3, poste 3) : outils de sculpture communs aux quatre familles.
// Volumes tournés dont le profil sert aussi au visage et aux bras, et petites pièces
// pirates (tricorne, foulard noué, anneau).

import { profilTable } from './forme-corps';
import type { Profil } from './forme-corps';
import { cordon, fois, galet, grain, lisse, melange, miette, profil, rgb, tube, type RGB, type V3 } from './izakaya-braise-outils';
import type { Shape } from '../render/lowpoly';

export const OR = '#e2b33c';

/** Rang d'un volume : [hauteur, demi-profondeur, demi-largeur]. */
export type Rang3 = [number, number, number];

/** Silhouette à donner à `sculpte` pour que visage et bras suivent les mêmes rangs. */
export const silhouette = (rangs: Rang3[]): Profil => profilTable(rangs);

/** Volume tourné à partir des mêmes rangs que la silhouette. */
export function corps(
  s: Shape, rangs: Rang3[], teinte: (p: V3) => RGB,
  o: { seg?: number; lustre?: number; relief?: (a: number, y: number) => number; n?: number } = {},
): void {
  profil(s, rangs.map(([y, x, z]) => ({ y, x, z })), teinte, { seg: o.seg ?? 20, lustre: o.lustre ?? 0.3, relief: o.relief, n: o.n });
}

/** Tricorne noir à liseré, posé à la hauteur y, de rayon r. */
export function tricorne(s: Shape, y: number, r: number, x = 0): void {
  const noir = (p: V3): RGB => melange(rgb('#17141a'), rgb('#3a3440'), lisse(y, y + r, p[1]) + (grain(p, 9) - 0.5) * 0.3);
  profil(s, [[0, 0.62], [0.22, 0.64], [0.5, 0.56], [0.66, 0.3]].map(([u, k]) => ({ y: y + u * r, x: r * k, z: r * k, cx: x })), noir, { seg: 14, lustre: 0.2 });
  // Trois ailes relevées : une pointe devant, deux sur les côtés arrière.
  const coin = (a: number, h: number): V3 => [x + Math.cos(a) * r, y + h, Math.sin(a) * r];
  for (let k = 0; k < 3; k++) {
    const a0 = (k * Math.PI * 2) / 3, a1 = ((k + 1) * Math.PI * 2) / 3, m = (a0 + a1) / 2;
    const bord: V3[] = [coin(a0, r * 0.1), [x + Math.cos(m) * r * 0.66, y + r * 0.46, Math.sin(m) * r * 0.66], coin(a1, r * 0.1)];
    tube(s, bord, (t) => [r * (0.09 + Math.sin(Math.PI * t) * 0.16), r * 0.06], 6, 5, noir, { plat: [0, 1, 0], lustre: 0.15 });
    cordon(s, bord.map(([px, py, pz], i): V3 => [px, py + r * (i === 1 ? 0.22 : 0.06), pz]), r * 0.038, rgb(OR), 0.8, 8, 4);
  }
}

/** Foulard de pont noué : bande bombée sur le haut du corps, nœud et deux pans. */
export function foulard(s: Shape, y: number, rx: number, rz: number, color: string, pois = '#f1e6cc'): void {
  const c = rgb(color);
  const bande: V3[] = [-2.3, -1.55, -0.8, 0, 0.8, 1.55, 2.3].map((a) => [Math.cos(a) * rx, y - Math.abs(a) * 0.012, Math.sin(a) * rz]);
  tube(s, bande, () => [Math.max(0.045, rx * 0.22), Math.max(0.018, rx * 0.07)], 18, 6, (p) => fois(c, 0.86 + grain(p, 20) * 0.3), { plat: [0, 1, 0], lustre: 0.1 });
  for (let i = -2; i <= 2; i++) miette(s, [Math.cos(i * 0.42) * (rx + rx * 0.06), y + 0.004, Math.sin(i * 0.42) * (rz + rx * 0.06)], rx * 0.055, pois, 0.05);
  // Nœud et pans derrière, côté caméra.
  const n: V3 = [Math.cos(-2.3) * rx, y - 0.02, Math.sin(-2.3) * rz];
  miette(s, n, rx * 0.2, color, 0.1);
  for (const k of [0, 1]) tube(s, [n, [n[0] - rx * 0.3, n[1] - 0.02 - k * 0.07, n[2] - rx * 0.18], [n[0] - rx * 0.4, n[1] - 0.12 - k * 0.09, n[2] - rx * (0.1 + k * 0.35)]], (t) => [rx * (0.1 + t * 0.06), 0.012], 5, 5, fois(c, 0.9), { plat: [0, 1, 0] });
}

/** Anneau d'or de marin, pendu en (x, y, z). */
export function anneau(s: Shape, c: V3, r: number): void {
  const pts: V3[] = Array.from({ length: 8 }, (_, i) => [c[0] + Math.cos((i / 8) * Math.PI * 2) * r, c[1] + Math.sin((i / 8) * Math.PI * 2) * r, c[2]]);
  cordon(s, pts, r * 0.22, rgb(OR), 0.85, 14, 5, true);
}

/** Galon d'étoffe ou de cuir qui ceinture un volume ovale à la hauteur y. */
export function sangle(s: Shape, y: number, rx: number, rz: number, haut: number, color: string, lustre = 0.3): void {
  const c = rgb(color);
  const pts: V3[] = Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * rx, y, Math.sin((i / 12) * Math.PI * 2) * rz]);
  tube(s, pts, () => [haut / 2, haut * 0.16], 24, 5, (p) => fois(c, 0.85 + grain(p, 14) * 0.3), { plat: [0, 1, 0], lustre, ferme: true });
}

/** Boucle carrée de ceinturon, posée devant. */
export function boucle(s: Shape, x: number, y: number, k: number): void {
  galet(s, { x, y, contour: (a) => {
    const c = Math.cos(a), sn = Math.sin(a);
    return [Math.sign(c) * Math.abs(c) ** 0.4 * k, Math.sign(sn) * Math.abs(sn) ** 0.4 * k * 0.8];
  }, avant: k * 0.3, arriere: 0.02, seg: 16, couches: [[0, -1], [1, 0], [0.86, 1], [0.58, 1], [0.5, 0.3], [0, 0.3]], lustre: 0.85 },
  (_p, sc) => (sc < 0.55 ? rgb('#5a3a10') : rgb('#eac050')));
}
