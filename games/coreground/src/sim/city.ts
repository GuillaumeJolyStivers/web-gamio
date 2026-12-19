// Génération du quartier « centre-ville néon » à partir d'une graine.
// Tout est calculé avec le générateur à graine et des opérations simples :
// la même graine donne exactement la même ville chez tous les joueurs.
//
// Repère : x vers l'est, z vers le nord, en mètres. Les « lignes » sont les axes
// des routes : une ligne X a un x constant (la route va du sud au nord), une
// ligne Z a un z constant (la route va d'ouest en est).

import { CollisionGrid } from './collisionGrid';
import { PI, createRng, dcos, dsin } from './dmath';
import type { Circle, Segment, WorldCollision } from './types';

export const SIDEWALK = 4.5;

export interface RoadLine {
  pos: number;
  width: number;
  avenue: boolean;
}

export type BlockKind = 'build' | 'parking' | 'plaza';

export interface Block {
  /** Bord du trottoir (bordure), côté route. */
  x0: number; x1: number; z0: number; z1: number;
  kind: BlockKind;
  /** Indices de ligne (i = ligne X à l'ouest, j = ligne Z au sud). */
  i: number; j: number;
}

export interface Lot {
  x0: number; x1: number; z0: number; z1: number;
  height: number;
  /** 0 bureaux, 1 brique, 2 béton. */
  style: number;
  /** Côtés donnant sur une rue : ouest, est, sud, nord. */
  front: [boolean, boolean, boolean, boolean];
  /** Valeur aléatoire propre à la parcelle (enseignes, vitrines). */
  seed: number;
  /** Immeuble de la ceinture extérieure (ferme le quartier). */
  edge: boolean;
}

export type PropKind = 'lamp' | 'signal' | 'tree' | 'cone' | 'fountain';

export interface Prop {
  kind: PropKind;
  x: number;
  z: number;
  /** Orientation (radians, 0 = vers +z). */
  rot: number;
}

export interface RoadNode { x: number; z: number; i: number; j: number }
export interface RoadEdge { a: number; b: number; width: number; avenue: boolean }

export interface CityLayout {
  seed: number;
  xLines: RoadLine[];
  zLines: RoadLine[];
  /** Limites extérieures des routes (bord de la chaussée la plus externe). */
  bounds: { x0: number; x1: number; z0: number; z1: number };
  blocks: Block[];
  lots: Lot[];
  props: Prop[];
  nodes: RoadNode[];
  edges: RoadEdge[];
  collision: WorldCollision;
  spawn: { x: number; z: number; heading: number };
}

const BLOCKS = 6;

function makeLines(rng: () => number): RoadLine[] {
  const lines: { width: number; avenue: boolean; block: number }[] = [];
  for (let i = 0; i <= BLOCKS; i++) {
    const central = i === BLOCKS / 2;
    const outer = i === 0 || i === BLOCKS;
    const width = central ? 26 : outer ? 16 : rng() < 0.3 ? 20 : 15;
    lines.push({ width, avenue: width >= 20, block: i < BLOCKS ? 64 + Math.floor(rng() * 5) * 9 : 0 });
  }
  let cursor = 0;
  const out: RoadLine[] = [];
  for (const l of lines) {
    out.push({ pos: cursor + l.width / 2, width: l.width, avenue: l.avenue });
    cursor += l.width + l.block;
  }
  const shift = cursor / 2;
  for (const l of out) l.pos -= shift;
  return out;
}

/** Découpe récursive d'une zone constructible en parcelles. */
function splitLots(rng: () => number, x0: number, x1: number, z0: number, z1: number, out: [number, number, number, number][]): void {
  const w = x1 - x0, d = z1 - z0;
  const min = 20;
  if (w > 2 * min && (w >= d || d <= 2 * min)) {
    const cut = x0 + Math.round(w * (0.35 + rng() * 0.3));
    splitLots(rng, x0, cut, z0, z1, out);
    splitLots(rng, cut, x1, z0, z1, out);
  } else if (d > 2 * min) {
    const cut = z0 + Math.round(d * (0.35 + rng() * 0.3));
    splitLots(rng, x0, x1, z0, cut, out);
    splitLots(rng, x0, x1, cut, z1, out);
  } else {
    out.push([x0, x1, z0, z1]);
  }
}

function boxSegments(segs: Segment[], x0: number, x1: number, z0: number, z1: number): void {
  segs.push(
    { ax: x0, az: z0, bx: x1, bz: z0 },
    { ax: x1, az: z0, bx: x1, bz: z1 },
    { ax: x1, az: z1, bx: x0, bz: z1 },
    { ax: x0, az: z1, bx: x0, bz: z0 },
  );
}

const PROP_RADIUS: Record<PropKind, number> = { lamp: 0.24, signal: 0.22, tree: 0.38, cone: 0.32, fountain: 5.2 };

export function generateCity(seed: number): CityLayout {
  const rng = createRng(seed);
  const xLines = makeLines(rng);
  const zLines = makeLines(rng);
  const half = (l: RoadLine) => l.width / 2;
  const bounds = {
    x0: xLines[0].pos - half(xLines[0]), x1: xLines[BLOCKS].pos + half(xLines[BLOCKS]),
    z0: zLines[0].pos - half(zLines[0]), z1: zLines[BLOCKS].pos + half(zLines[BLOCKS]),
  };
  const maxDist = Math.max(bounds.x1, bounds.z1);

  const blocks: Block[] = [];
  const lots: Lot[] = [];
  const props: Prop[] = [];
  const segments: Segment[] = [];

  // ---- Îlots ----
  for (let j = 0; j < BLOCKS; j++) {
    for (let i = 0; i < BLOCKS; i++) {
      const kind: BlockKind = i === 4 && j === 1 ? 'parking' : i === 1 && j === 3 ? 'plaza' : 'build';
      blocks.push({
        x0: xLines[i].pos + half(xLines[i]), x1: xLines[i + 1].pos - half(xLines[i + 1]),
        z0: zLines[j].pos + half(zLines[j]), z1: zLines[j + 1].pos - half(zLines[j + 1]),
        kind, i, j,
      });
    }
  }

  const pushLot = (x0: number, x1: number, z0: number, z1: number, front: Lot['front'], edge: boolean, heightScale: number) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const d = Math.min(1, Math.sqrt(cx * cx + cz * cz) / maxDist);
    const base = 16 + (1 - d) * (1 - d) * 70;
    const floors = Math.max(3, Math.round((base * (0.55 + rng() * 0.9) * heightScale) / 3.6));
    const style = d < 0.35 ? (rng() < 0.65 ? 0 : 2) : Math.floor(rng() * 3);
    lots.push({ x0, x1, z0, z1, height: floors * 3.6, style, front, seed: Math.floor(rng() * 1e9), edge });
  };

  for (const b of blocks) {
    const ax0 = b.x0 + SIDEWALK, ax1 = b.x1 - SIDEWALK, az0 = b.z0 + SIDEWALK, az1 = b.z1 - SIDEWALK;
    if (b.kind === 'build') {
      const parts: [number, number, number, number][] = [];
      splitLots(rng, ax0, ax1, az0, az1, parts);
      for (const [x0, x1, z0, z1] of parts) {
        pushLot(x0, x1, z0, z1, [x0 === ax0, x1 === ax1, z0 === az0, z1 === az1], false, 1);
      }
      boxSegments(segments, b.x0, b.x1, b.z0, b.z1); // bordure du trottoir
    } else if (b.kind === 'parking') {
      // Bordure avec une entrée de 16 m au milieu de chaque côté.
      const gap = 8;
      const mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2;
      segments.push(
        { ax: b.x0, az: b.z0, bx: mx - gap, bz: b.z0 }, { ax: mx + gap, az: b.z0, bx: b.x1, bz: b.z0 },
        { ax: b.x0, az: b.z1, bx: mx - gap, bz: b.z1 }, { ax: mx + gap, az: b.z1, bx: b.x1, bz: b.z1 },
        { ax: b.x0, az: b.z0, bx: b.x0, bz: mz - gap }, { ax: b.x0, az: mz + gap, bx: b.x0, bz: b.z1 },
        { ax: b.x1, az: b.z0, bx: b.x1, bz: mz - gap }, { ax: b.x1, az: mz + gap, bx: b.x1, bz: b.z1 },
      );
      // Slalom de plots dans le parking (terrain d'entraînement à la glisse).
      const cx = (b.x0 + b.x1) / 2;
      for (let k = 0; k < 6; k++) {
        props.push({ kind: 'cone', x: cx - 6 + (k % 2) * 12, z: b.z0 + 14 + k * ((b.z1 - b.z0 - 28) / 5), rot: 0 });
      }
    } else {
      // Place : fontaine au centre, arbres en couronne.
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      props.push({ kind: 'fountain', x: cx, z: cz, rot: 0 });
      boxSegments(segments, b.x0, b.x1, b.z0, b.z1);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * PI * 2;
        const r = Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.32;
        props.push({ kind: 'tree', x: cx + dcos(a) * r, z: cz + dsin(a) * r, rot: a });
      }
    }

    // Lampadaires le long des bordures (tous les îlots), arbres sur les avenues.
    // x départ, z départ, x fin, z fin, normale vers l'intérieur (nx, nz),
    // rotation (face à la route), avenue ?
    const sides: [number, number, number, number, number, number, number, boolean][] = [
      [b.x0, b.z0, b.x1, b.z0, 0, 1, PI, zLines[b.j].avenue],
      [b.x0, b.z1, b.x1, b.z1, 0, -1, 0, zLines[b.j + 1].avenue],
      [b.x0, b.z0, b.x0, b.z1, 1, 0, -PI / 2, xLines[b.i].avenue],
      [b.x1, b.z0, b.x1, b.z1, -1, 0, PI / 2, xLines[b.i + 1].avenue],
    ];
    for (const [sx, sz, ex, ez, nx, nz, rot, avenue] of sides) {
      const len = Math.abs(ex - sx) + Math.abs(ez - sz); // côtés alignés sur les axes
      const ux = (ex - sx) / len, uz = (ez - sz) / len;
      for (let t = 10; t < len - 8; t += 26) {
        if (b.kind === 'parking' && Math.abs(t - len / 2) < 10) continue;
        props.push({ kind: 'lamp', x: sx + ux * t + nx * 0.9, z: sz + uz * t + nz * 0.9, rot });
        if (avenue && t + 13 < len - 8) {
          props.push({ kind: 'tree', x: sx + ux * (t + 13) + nx * 2.2, z: sz + uz * (t + 13) + nz * 2.2, rot });
        }
      }
    }
  }

  // ---- Feux tricolores aux carrefours des avenues ----
  for (let j = 1; j < BLOCKS; j++) {
    for (let i = 1; i < BLOCKS; i++) {
      if (!xLines[i].avenue && !zLines[j].avenue) continue;
      const x = xLines[i].pos, z = zLines[j].pos;
      const hx = half(xLines[i]) + 1.2, hz = half(zLines[j]) + 1.2;
      props.push(
        { kind: 'signal', x: x - hx, z: z - hz, rot: 0 },
        { kind: 'signal', x: x + hx, z: z + hz, rot: PI },
        { kind: 'signal', x: x + hx, z: z - hz, rot: -PI / 2 },
        { kind: 'signal', x: x - hx, z: z + hz, rot: PI / 2 },
      );
    }
  }

  // ---- Ceinture extérieure : immeubles qui ferment le quartier ----
  const ox0 = bounds.x0 - SIDEWALK, ox1 = bounds.x1 + SIDEWALK, oz0 = bounds.z0 - SIDEWALK, oz1 = bounds.z1 + SIDEWALK;
  const depth = 26;
  const ring = (fixed: number, from: number, to: number, alongX: boolean, inward: number) => {
    let c = from;
    while (c < to - 1) {
      const w = Math.min(to - c, 22 + Math.floor(rng() * 4) * 6);
      if (alongX) {
        const z0 = inward > 0 ? fixed - depth : fixed;
        pushLot(c, c + w, z0, z0 + depth, [false, false, inward < 0, inward > 0], true, 1.1);
      } else {
        const x0 = inward > 0 ? fixed - depth : fixed;
        pushLot(x0, x0 + depth, c, c + w, [inward < 0, inward > 0, false, false], true, 1.1);
      }
      c += w;
    }
  };
  ring(oz0, ox0 - depth, ox1 + depth, true, 1);   // sud : façade vers le nord (+z)
  ring(oz1, ox0 - depth, ox1 + depth, true, -1);  // nord : façade vers le sud
  ring(ox0, oz0, oz1, false, 1);                  // ouest : façade vers l'est
  ring(ox1, oz0, oz1, false, -1);                 // est : façade vers l'ouest
  boxSegments(segments, bounds.x0, bounds.x1, bounds.z0, bounds.z1); // bordure extérieure

  // ---- Graphe routier ----
  const nodes: RoadNode[] = [];
  for (let j = 0; j <= BLOCKS; j++) {
    for (let i = 0; i <= BLOCKS; i++) nodes.push({ x: xLines[i].pos, z: zLines[j].pos, i, j });
  }
  const id = (i: number, j: number) => j * (BLOCKS + 1) + i;
  const edges: RoadEdge[] = [];
  for (let j = 0; j <= BLOCKS; j++) {
    for (let i = 0; i <= BLOCKS; i++) {
      if (i < BLOCKS) edges.push({ a: id(i, j), b: id(i + 1, j), width: zLines[j].width, avenue: zLines[j].avenue });
      if (j < BLOCKS) edges.push({ a: id(i, j), b: id(i, j + 1), width: xLines[i].width, avenue: xLines[i].avenue });
    }
  }

  // Seuls les plots sont sur la chaussée (le reste est sur les trottoirs, derrière la bordure).
  const circles: Circle[] = props.filter((p) => p.kind === 'cone').map((p) => ({ x: p.x, z: p.z, r: PROP_RADIUS[p.kind] }));
  const collision: WorldCollision = { segments, circles };
  collision.grid = CollisionGrid.build(segments, circles);

  // Départ : sur l'avenue centrale, voie de droite, cap vers le nord.
  const cx = xLines[BLOCKS / 2];
  const spawn = { x: cx.pos + cx.width * 0.22, z: (zLines[1].pos + zLines[2].pos) / 2, heading: 0 };

  return { seed, xLines, zLines, bounds, blocks, lots, props, nodes, edges, collision, spawn };
}
