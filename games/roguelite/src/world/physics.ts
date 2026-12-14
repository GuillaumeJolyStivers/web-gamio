import { CELL, CRATE_HEIGHT, Cell, cellAt, type Level } from './levelgen';

export interface RayHit {
  dist: number;
  nx: number;
  ny: number;
  nz: number;
}

/**
 * Lancer de rayon contre la grille (DDA), le sol et le plafond.
 * Les caisses ne bloquent que sous CRATE_HEIGHT.
 */
export function raycastWorld(
  level: Level,
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  maxDist: number,
  ceiling: number,
): RayHit {
  let best: RayHit = { dist: maxDist, nx: 0, ny: 0, nz: 0 };
  // Sol et plafond
  if (dy < -1e-6) {
    const t = -oy / dy;
    // Puits : pas de sol au-dessus du vide central, le tir continue dans le puits
    if (t < best.dist && !(level.void && cellAt(level, Math.floor((ox + dx * t) / CELL), Math.floor((oz + dz * t) / CELL)) === Cell.Void)) best = { dist: t, nx: 0, ny: 1, nz: 0 };
  } else if (dy > 1e-6 && ceiling > 0) {
    const t = (ceiling - oy) / dy;
    if (t < best.dist) best = { dist: t, nx: 0, ny: -1, nz: 0 };
  }
  let i = Math.floor(ox / CELL);
  let j = Math.floor(oz / CELL);
  const stepI = dx > 0 ? 1 : -1;
  const stepJ = dz > 0 ? 1 : -1;
  const tDeltaX = Math.abs(dx) > 1e-9 ? Math.abs(CELL / dx) : Infinity;
  const tDeltaZ = Math.abs(dz) > 1e-9 ? Math.abs(CELL / dz) : Infinity;
  let tMaxX = Math.abs(dx) > 1e-9 ? ((dx > 0 ? (i + 1) * CELL - ox : ox - i * CELL) / Math.abs(dx)) : Infinity;
  let tMaxZ = Math.abs(dz) > 1e-9 ? ((dz > 0 ? (j + 1) * CELL - oz : oz - j * CELL) / Math.abs(dz)) : Infinity;
  let t = 0;
  let side = -1;
  for (let n = 0; n < 200 && t < best.dist; n++) {
    const c = cellAt(level, i, j);
    if (c !== Cell.Floor && c !== Cell.Void && side >= 0) {
      if (c === Cell.Crate) {
        // bloque si la hauteur au point d'entrée est sous la caisse, ou si le rayon descend dedans
        const yIn = oy + dy * t;
        const tOut = Math.min(tMaxX, tMaxZ);
        const yOut = oy + dy * tOut;
        if (yIn <= CRATE_HEIGHT) {
          return t < best.dist ? { dist: t, nx: side === 0 ? -stepI : 0, ny: 0, nz: side === 1 ? -stepJ : 0 } : best;
        }
        if (yOut <= CRATE_HEIGHT && dy < 0) {
          const tt = (CRATE_HEIGHT - oy) / dy;
          return tt < best.dist ? { dist: tt, nx: 0, ny: 1, nz: 0 } : best;
        }
      } else {
        return t < best.dist ? { dist: t, nx: side === 0 ? -stepI : 0, ny: 0, nz: side === 1 ? -stepJ : 0 } : best;
      }
    }
    if (tMaxX < tMaxZ) {
      t = tMaxX;
      tMaxX += tDeltaX;
      i += stepI;
      side = 0;
    } else {
      t = tMaxZ;
      tMaxZ += tDeltaZ;
      j += stepJ;
      side = 1;
    }
  }
  return best;
}

/** Ligne de vue entre deux points (hauteur des yeux). */
export function lineOfSight(level: Level, ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  const d = Math.hypot(dx, dy, dz);
  if (d < 1e-4) return true;
  const hit = raycastWorld(level, ax, ay, az, dx / d, dy / d, dz / d, d, 0);
  return hit.dist >= d - 0.05;
}

/** Résout la collision d'un cercle (rayon r) contre les cases solides. Modifie pos. */
export function collideCircle(level: Level, pos: { x: number; z: number }, r: number, y = 0) {
  const i0 = Math.floor((pos.x - r) / CELL);
  const i1 = Math.floor((pos.x + r) / CELL);
  const j0 = Math.floor((pos.z - r) / CELL);
  const j1 = Math.floor((pos.z + r) / CELL);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const c = cellAt(level, i, j);
      if (c === Cell.Floor) continue;
      if (c === Cell.Crate && y > CRATE_HEIGHT - 0.05) continue;
      // point le plus proche du carré
      const minX = i * CELL;
      const minZ = j * CELL;
      const cx = Math.max(minX, Math.min(pos.x, minX + CELL));
      const cz = Math.max(minZ, Math.min(pos.z, minZ + CELL));
      let ddx = pos.x - cx;
      let ddz = pos.z - cz;
      const d2 = ddx * ddx + ddz * ddz;
      if (d2 >= r * r) continue;
      if (d2 < 1e-8) {
        // centre à l'intérieur : pousse vers la face la plus proche
        const left = pos.x - minX;
        const right = minX + CELL - pos.x;
        const top = pos.z - minZ;
        const bottom = minZ + CELL - pos.z;
        // ne pousse que vers une face dont la case voisine est libre
        const opts: [number, () => void][] = [];
        if (cellAt(level, i - 1, j) === Cell.Floor) opts.push([left, () => (pos.x = minX - r)]);
        if (cellAt(level, i + 1, j) === Cell.Floor) opts.push([right, () => (pos.x = minX + CELL + r)]);
        if (cellAt(level, i, j - 1) === Cell.Floor) opts.push([top, () => (pos.z = minZ - r)]);
        if (cellAt(level, i, j + 1) === Cell.Floor) opts.push([bottom, () => (pos.z = minZ + CELL + r)]);
        if (opts.length) opts.sort((a, b) => a[0] - b[0])[0][1]();
        continue;
      }
      const d = Math.sqrt(d2);
      ddx /= d;
      ddz /= d;
      pos.x = cx + ddx * r;
      pos.z = cz + ddz * r;
    }
  // accessoires muraux : boîtes alignées sur les axes
  for (const o of level.obstacles ?? []) {
    if (y > o.h - 0.05) continue;
    if (pos.x < o.x0 - r || pos.x > o.x1 + r || pos.z < o.z0 - r || pos.z > o.z1 + r) continue;
    const cx = Math.max(o.x0, Math.min(pos.x, o.x1));
    const cz = Math.max(o.z0, Math.min(pos.z, o.z1));
    let ddx = pos.x - cx;
    let ddz = pos.z - cz;
    const d2 = ddx * ddx + ddz * ddz;
    if (d2 >= r * r) continue;
    if (d2 < 1e-8) {
      // centre dans la boîte : sortie par la face la plus proche
      const opts = [[pos.x - o.x0, 0], [o.x1 - pos.x, 1], [pos.z - o.z0, 2], [o.z1 - pos.z, 3]].sort((a, b) => a[0] - b[0]);
      const side = opts[0][1];
      if (side === 0) pos.x = o.x0 - r;
      else if (side === 1) pos.x = o.x1 + r;
      else if (side === 2) pos.z = o.z0 - r;
      else pos.z = o.z1 + r;
      continue;
    }
    const d = Math.sqrt(d2);
    ddx /= d;
    ddz /= d;
    pos.x = cx + ddx * r;
    pos.z = cz + ddz * r;
  }
}

/** Hauteur du sol sous un point (caisses = plateformes). */
export function groundHeight(level: Level, x: number, z: number, r: number): number {
  let gh = 0;
  const i0 = Math.floor((x - r * 0.7) / CELL);
  const i1 = Math.floor((x + r * 0.7) / CELL);
  const j0 = Math.floor((z - r * 0.7) / CELL);
  const j1 = Math.floor((z + r * 0.7) / CELL);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) if (cellAt(level, i, j) === Cell.Crate) gh = CRATE_HEIGHT;
  return gh;
}

/** Intersection rayon-sphère, renvoie la distance ou -1. */
export function raySphere(
  ox: number, oy: number, oz: number,
  dx: number, dy: number, dz: number,
  cx: number, cy: number, cz: number, r: number,
): number {
  const lx = cx - ox;
  const ly = cy - oy;
  const lz = cz - oz;
  const tca = lx * dx + ly * dy + lz * dz;
  if (tca < 0) return -1;
  const d2 = lx * lx + ly * ly + lz * lz - tca * tca;
  if (d2 > r * r) return -1;
  const thc = Math.sqrt(r * r - d2);
  const t = tca - thc;
  return t >= 0 ? t : tca + thc;
}
