// Surface du buste : taille étroite, poitrine, carrure et trapèzes. La veste et
// tous ses détails (croisure, boutons, plis, accessoires) se posent dessus.
// Repère du torse : origine aux hanches, +X devant, -Z côté droit.

import type { V3 } from './lowpoly';
import { type Surface, puissance, table } from './hero-forme';

/** [y, centre x, avant, arrière, demi-largeur, exposant]. */
const PROFIL = [
  [-0.1, 0.0, 0.11, 0.11, 0.15, 2.4],
  [0.02, 0.0, 0.153, 0.15, 0.205, 2.5],
  [0.14, 0.004, 0.146, 0.132, 0.19, 2.5],
  [0.23, 0.006, 0.15, 0.13, 0.196, 2.5],
  [0.35, 0.01, 0.168, 0.146, 0.228, 2.7],
  [0.48, 0.012, 0.196, 0.166, 0.272, 2.9],
  [0.6, 0.012, 0.214, 0.176, 0.31, 2.9],
  [0.7, 0.004, 0.196, 0.174, 0.34, 2.7],
  // Carrure puis trapèzes : une seule pente, du cou jusqu'au sommet du bras.
  [0.755, -0.004, 0.166, 0.162, 0.366, 2.3],
  [0.8, -0.008, 0.14, 0.148, 0.335, 2.1],
  [0.84, -0.01, 0.12, 0.132, 0.262, 2],
  [0.875, -0.01, 0.104, 0.116, 0.182, 2],
  [0.905, -0.01, 0.092, 0.098, 0.108, 2],
];

export const HAUT_TORSE = 0.905;

function profil(y: number): number[] {
  return table(PROFIL, Math.min(HAUT_TORSE, Math.max(-0.1, y)));
}

/** Point du buste : azimut `a` (0 devant, +π/2 côté gauche), hauteur `y`. */
export function buste(a: number, y: number, e = 0): V3 {
  const [cx, av, ar, w, n] = profil(y);
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [cx + puissance(c, n) * ((c >= 0 ? av : ar) + e), y, puissance(s, n) * (w + e)];
}

function profondeur(z: number, y: number): [number, number, number] {
  const [cx, av, ar, w, n] = profil(y);
  const u = Math.min(0.985, Math.abs(z) / w);
  const k = Math.max(0, 1 - u ** n) ** (1 / n);
  return [cx, av * k, ar * k];
}

/** Devant et dos du buste : on donne (z, y), la surface rend le point. */
export const devant: Surface = (z, y, e) => {
  const [cx, av] = profondeur(z, y);
  return [cx + av + e, y, z];
};

export const dos: Surface = (z, y, e) => {
  const [cx, , ar] = profondeur(z, y);
  return [cx - ar - e, y, z];
};
