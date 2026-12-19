// Grille d'accélération des collisions : range les éléments par cases pour ne
// tester que ceux qui sont proches de la voiture. Trois familles :
// - tronçons roulables (segments de l'axe d'une route + demi-largeur),
// - zones roulables circulaires (carrefours, aire de glisse),
// - obstacles circulaires (plots).
// Construite une fois avec la ville ; l'ordre de parcours est stable (déterministe).

import type { Circle, DrivableArea, LaneSegment } from './types';

export class CollisionGrid {
  private readonly laneCells: number[][];
  private readonly areaCells: number[][];
  private readonly obstacleCells: number[][];
  private readonly laneStamp: Int32Array;
  private readonly areaStamp: Int32Array;
  private readonly obstacleStamp: Int32Array;
  private query = 0;

  private constructor(
    private readonly lanes: LaneSegment[],
    private readonly areas: DrivableArea[],
    private readonly obstacles: Circle[],
    private readonly minX: number,
    private readonly minZ: number,
    private readonly cols: number,
    private readonly rows: number,
    private readonly cell: number,
  ) {
    const n = cols * rows;
    this.laneCells = Array.from({ length: n }, () => []);
    this.areaCells = Array.from({ length: n }, () => []);
    this.obstacleCells = Array.from({ length: n }, () => []);
    this.laneStamp = new Int32Array(lanes.length);
    this.areaStamp = new Int32Array(areas.length);
    this.obstacleStamp = new Int32Array(obstacles.length);
    lanes.forEach((s, i) => this.insert(this.laneCells, i,
      Math.min(s.ax, s.bx) - s.hw, Math.min(s.az, s.bz) - s.hw, Math.max(s.ax, s.bx) + s.hw, Math.max(s.az, s.bz) + s.hw));
    areas.forEach((c, i) => this.insert(this.areaCells, i, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r));
    obstacles.forEach((c, i) => this.insert(this.obstacleCells, i, c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r));
  }

  static build(lanes: LaneSegment[], areas: DrivableArea[], obstacles: Circle[], cell = 24): CollisionGrid {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    const grow = (x: number, z: number, r: number) => {
      if (x - r < minX) minX = x - r;
      if (x + r > maxX) maxX = x + r;
      if (z - r < minZ) minZ = z - r;
      if (z + r > maxZ) maxZ = z + r;
    };
    for (const s of lanes) { grow(s.ax, s.az, s.hw); grow(s.bx, s.bz, s.hw); }
    for (const c of areas) grow(c.x, c.z, c.r);
    for (const c of obstacles) grow(c.x, c.z, c.r);
    minX -= cell; minZ -= cell; maxX += cell; maxZ += cell;
    const cols = Math.max(1, Math.ceil((maxX - minX) / cell));
    const rows = Math.max(1, Math.ceil((maxZ - minZ) / cell));
    return new CollisionGrid(lanes, areas, obstacles, minX, minZ, cols, rows, cell);
  }

  private insert(cells: number[][], index: number, x0: number, z0: number, x1: number, z1: number): void {
    const c0 = this.col(x0), c1 = this.col(x1), r0 = this.row(z0), r1 = this.row(z1);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells[r * this.cols + c].push(index);
  }

  private col(x: number): number {
    const c = Math.floor((x - this.minX) / this.cell);
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }

  private row(z: number): number {
    const r = Math.floor((z - this.minZ) / this.cell);
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  /** Parcourt les éléments proches de (x, z) dans un rayon r. */
  forEachNear(
    x: number, z: number, r: number,
    onLane: (s: LaneSegment) => void, onArea: (c: DrivableArea) => void, onObstacle: (c: Circle) => void,
  ): void {
    this.query++;
    const q = this.query;
    const c0 = this.col(x - r), c1 = this.col(x + r), r0 = this.row(z - r), r1 = this.row(z + r);
    for (let row = r0; row <= r1; row++) {
      for (let col = c0; col <= c1; col++) {
        const k = row * this.cols + col;
        for (const i of this.laneCells[k]) {
          if (this.laneStamp[i] !== q) { this.laneStamp[i] = q; onLane(this.lanes[i]); }
        }
        for (const i of this.areaCells[k]) {
          if (this.areaStamp[i] !== q) { this.areaStamp[i] = q; onArea(this.areas[i]); }
        }
        for (const i of this.obstacleCells[k]) {
          if (this.obstacleStamp[i] !== q) { this.obstacleStamp[i] = q; onObstacle(this.obstacles[i]); }
        }
      }
    }
  }
}
