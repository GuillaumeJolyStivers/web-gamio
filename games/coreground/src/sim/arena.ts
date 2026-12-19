// Parking d'essai de l'étape 1 : un grand rectangle bordé de murets, des piliers
// et des plots. Ce fichier ne décrit que la géométrie de collision et les
// emplacements ; le rendu en tire ses décors (render/arena.ts).

import type { Circle, Segment, WorldCollision } from './types';

export const ARENA_HALF_X = 90;
export const ARENA_HALF_Z = 130;

export interface ArenaLayout {
  collision: WorldCollision;
  /** Piliers en béton (porteurs de la passerelle et lampadaires). */
  pillars: Circle[];
  /** Plots de slalom (petits obstacles fixes). */
  cones: Circle[];
  /** Îlots de béton (rectangles centrés). */
  islands: { x: number; z: number; hx: number; hz: number }[];
  spawn: { x: number; z: number; heading: number };
}

function box(segs: Segment[], x: number, z: number, hx: number, hz: number): void {
  const x0 = x - hx, x1 = x + hx, z0 = z - hz, z1 = z + hz;
  segs.push(
    { ax: x0, az: z0, bx: x1, bz: z0 },
    { ax: x1, az: z0, bx: x1, bz: z1 },
    { ax: x1, az: z1, bx: x0, bz: z1 },
    { ax: x0, az: z1, bx: x0, bz: z0 },
  );
}

export function createArena(): ArenaLayout {
  const segments: Segment[] = [];
  const hx = ARENA_HALF_X, hz = ARENA_HALF_Z;
  // Enceinte.
  segments.push(
    { ax: -hx, az: -hz, bx: hx, bz: -hz },
    { ax: hx, az: -hz, bx: hx, bz: hz },
    { ax: hx, az: hz, bx: -hx, bz: hz },
    { ax: -hx, az: hz, bx: -hx, bz: -hz },
  );

  // Deux îlots centraux autour desquels on peut tourner en glisse.
  const islands = [
    { x: 0, z: 40, hx: 10, hz: 22 },
    { x: 0, z: -60, hx: 22, hz: 6 },
  ];
  for (const i of islands) box(segments, i.x, i.z, i.hx, i.hz);

  // Rangées de piliers le long des bords (lampadaires).
  const pillars: Circle[] = [];
  for (let z = -110; z <= 110; z += 44) {
    pillars.push({ x: -62, z, r: 0.45 }, { x: 62, z, r: 0.45 });
  }

  // Slalom de plots dans la ligne droite de gauche.
  const cones: Circle[] = [];
  for (let i = 0; i < 7; i++) cones.push({ x: -36 + (i % 2) * 6, z: -20 + i * 14, r: 0.35 });

  return {
    collision: { segments, circles: [...pillars, ...cones] },
    pillars,
    cones,
    islands,
    spawn: { x: 30, z: -100, heading: 0 },
  };
}
