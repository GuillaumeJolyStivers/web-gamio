// Grille de collisions : range segments et cercles par cases, pour ne tester
// que les obstacles proches de la voiture. Construite une fois avec la ville ;
// l'ordre des résultats est stable (déterministe).

import type { Circle, Segment } from './types';

export class CollisionGrid {
  private readonly segCells: number[][];
  private readonly circCells: number[][];
  private readonly segStamp: Int32Array;
  private readonly circStamp: Int32Array;
  private query = 0;

  constructor(
    private readonly segments: Segment[],
    private readonly circles: Circle[],
    private readonly minX: number,
    private readonly minZ: number,
    private readonly cols: number,
    private readonly rows: number,
    private readonly cell: number,
  ) {
    const n = cols * rows;
    this.segCells = Array.from({ length: n }, () => []);
    this.circCells = Array.from({ length: n }, () => []);
    this.segStamp = new Int32Array(segments.length);
    this.circStamp = new Int32Array(circles.length);
    const margin = 1;
    segments.forEach((s, i) => {
      this.insert(this.segCells, i,
        Math.min(s.ax, s.bx) - margin, Math.min(s.az, s.bz) - margin,
        Math.max(s.ax, s.bx) + margin, Math.max(s.az, s.bz) + margin);
    });
    circles.forEach((c, i) => {
      this.insert(this.circCells, i, c.x - c.r - margin, c.z - c.r - margin, c.x + c.r + margin, c.z + c.r + margin);
    });
  }

  static build(segments: Segment[], circles: Circle[], cell = 24): CollisionGrid {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (const s of segments) {
      minX = Math.min(minX, s.ax, s.bx); maxX = Math.max(maxX, s.ax, s.bx);
      minZ = Math.min(minZ, s.az, s.bz); maxZ = Math.max(maxZ, s.az, s.bz);
    }
    for (const c of circles) {
      minX = Math.min(minX, c.x); maxX = Math.max(maxX, c.x);
      minZ = Math.min(minZ, c.z); maxZ = Math.max(maxZ, c.z);
    }
    minX -= cell; minZ -= cell; maxX += cell; maxZ += cell;
    const cols = Math.max(1, Math.ceil((maxX - minX) / cell));
    const rows = Math.max(1, Math.ceil((maxZ - minZ) / cell));
    return new CollisionGrid(segments, circles, minX, minZ, cols, rows, cell);
  }

  private insert(cells: number[][], index: number, x0: number, z0: number, x1: number, z1: number): void {
    const c0 = this.clampCol(Math.floor((x0 - this.minX) / this.cell));
    const c1 = this.clampCol(Math.floor((x1 - this.minX) / this.cell));
    const r0 = this.clampRow(Math.floor((z0 - this.minZ) / this.cell));
    const r1 = this.clampRow(Math.floor((z1 - this.minZ) / this.cell));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells[r * this.cols + c].push(index);
  }

  private clampCol(c: number): number { return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c; }
  private clampRow(r: number): number { return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r; }

  /** Appelle onSeg / onCircle pour chaque obstacle proche de (x, z) dans un rayon r. */
  forEachNear(x: number, z: number, r: number, onSeg: (s: Segment) => void, onCircle: (c: Circle) => void): void {
    this.query++;
    const q = this.query;
    const c0 = this.clampCol(Math.floor((x - r - this.minX) / this.cell));
    const c1 = this.clampCol(Math.floor((x + r - this.minX) / this.cell));
    const r0 = this.clampRow(Math.floor((z - r - this.minZ) / this.cell));
    const r1 = this.clampRow(Math.floor((z + r - this.minZ) / this.cell));
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const k = row * this.cols + col;
        for (const i of this.segCells[k]) {
          if (this.segStamp[i] === q) continue;
          this.segStamp[i] = q;
          onSeg(this.segments[i]);
        }
        for (const i of this.circCells[k]) {
          if (this.circStamp[i] === q) continue;
          this.circStamp[i] = q;
          onCircle(this.circles[i]);
        }
      }
    }
  }
}
