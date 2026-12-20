import { TILE } from '../config';

/**
 * Carte de test du socle (sera remplacée par le vrai format de carte à l'étape 3).
 * Rendu provisoire : tuiles simples tramées, pré-rendues dans un canvas hors écran.
 */
export const T = {
  Grass: 0,
  Path: 1,
  Water: 2,
  Tree: 3,
  Rock: 4,
  Flower: 5,
  Wall: 6,
  Roof: 7,
  Lantern: 8,
} as const;

const SOLID = new Set<number>([T.Water, T.Tree, T.Rock, T.Wall, T.Roof, T.Lantern]);

const MAP = [
  '33333333333333333333333333333333333333333',
  '30000000500003300000000000000000333000003',
  '30500000000003300777700000000000030000003',
  '30000000000000000777700000000500000002223',
  '30000330000000000666600000000000000022223',
  '30003330000500000661600000077770000022223',
  '30000000000000000001000000077770000002223',
  '30000000000000000001000000066660000000223',
  '30000000004000000001000000066160000000003',
  '30000500000000000001000000000100000000003',
  '31111111111111111111111111111111111111113',
  '30000000000000000001000000000000000500003',
  '30000000000005000001000000000000000000003',
  '30022200000000000011100000000000000000003',
  '30222220000000000118110000000003300000003',
  '30222222000000000011100000000033300000003',
  '30022222000000000001000000500000000000003',
  '30002220000300000001000000000000000000003',
  '30000000003330000001000000000000000400003',
  '30000500000300000001000000000000000000003',
  '30000000000000000001000000000033000000003',
  '30000000000000500001000000000333300000003',
  '30000000000000000001000005000033000000003',
  '33333333333333333331333333333333333333333',
];

export class TestMap {
  readonly cols = MAP[0].length;
  readonly rows = MAP.length;
  readonly tiles: number[];
  readonly spawn = { x: 19.5 * TILE, y: 12.5 * TILE };
  private canvas: HTMLCanvasElement;
  readonly lantern = { x: 19.5 * TILE, y: 14.5 * TILE };

  constructor() {
    this.tiles = MAP.join('').split('').map(Number);
    this.canvas = this.prerender();
  }

  get width(): number {
    return this.cols * TILE;
  }
  get height(): number {
    return this.rows * TILE;
  }

  at(cx: number, cy: number): number {
    if (cx < 0 || cy < 0 || cx >= this.cols || cy >= this.rows) return T.Tree;
    return this.tiles[cy * this.cols + cx];
  }

  solidAt(px: number, py: number): boolean {
    return SOLID.has(this.at(Math.floor(px / TILE), Math.floor(py / TILE)));
  }

  /** Test d'une boîte (pixels monde) contre les tuiles solides. */
  boxBlocked(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const y0 = Math.floor(y / TILE);
    const x1 = Math.floor((x + w - 0.01) / TILE);
    const y1 = Math.floor((y + h - 0.01) / TILE);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (SOLID.has(this.at(cx, cy))) return true;
    return false;
  }

  private prerender(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.width;
    c.height = this.height;
    const g = c.getContext('2d')!;
    let seed = 1234;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const dither = (x: number, y: number, w: number, h: number, col: string, density: number) => {
      g.fillStyle = col;
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) if (rnd() < density) g.fillRect(x + xx, y + yy, 1, 1);
    };
    for (let cy = 0; cy < this.rows; cy++) {
      for (let cx = 0; cx < this.cols; cx++) {
        const t = this.at(cx, cy);
        const x = cx * TILE;
        const y = cy * TILE;
        // Sol de base
        if (t === T.Path || t === T.Lantern) {
          g.fillStyle = '#b49565';
          g.fillRect(x, y, TILE, TILE);
          dither(x, y, TILE, TILE, '#9c7c4f', 0.18);
          dither(x, y, TILE, TILE, '#cdb184', 0.08);
        } else if (t === T.Water) {
          g.fillStyle = '#2b5aa8';
          g.fillRect(x, y, TILE, TILE);
          dither(x, y, TILE, TILE, '#3a72c4', 0.12);
        } else {
          g.fillStyle = '#4f8f46';
          g.fillRect(x, y, TILE, TILE);
          dither(x, y, TILE, TILE, '#5fa352', 0.14);
          dither(x, y, TILE, TILE, '#3f7a3a', 0.1);
        }
        if (t === T.Flower) {
          for (let i = 0; i < 4; i++) {
            const fx = x + 4 + Math.floor(rnd() * 22);
            const fy = y + 4 + Math.floor(rnd() * 22);
            g.fillStyle = ['#ffd6f0', '#fff2a8', '#c7d8ff'][i % 3];
            g.fillRect(fx, fy, 2, 2);
            g.fillStyle = '#2f6a33';
            g.fillRect(fx, fy + 2, 1, 2);
          }
        }
        if (t === T.Rock) {
          g.fillStyle = '#5b5f73';
          g.fillRect(x + 5, y + 9, 22, 18);
          g.fillStyle = '#80869e';
          g.fillRect(x + 7, y + 9, 16, 6);
          g.fillStyle = '#3c3f52';
          g.fillRect(x + 5, y + 24, 22, 3);
        }
        if (t === T.Tree) {
          g.fillStyle = '#5a3b22';
          g.fillRect(x + 13, y + 20, 6, 12);
          g.fillStyle = '#1f4f2c';
          g.beginPath();
          g.arc(x + 16, y + 14, 13, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#2d6b3a';
          g.beginPath();
          g.arc(x + 13, y + 11, 8, 0, Math.PI * 2);
          g.fill();
          dither(x + 6, y + 4, 18, 14, '#3f8a4b', 0.12);
        }
        if (t === T.Wall) {
          g.fillStyle = '#d9cbb0';
          g.fillRect(x, y, TILE, TILE);
          g.fillStyle = '#b8a888';
          for (let yy = 4; yy < TILE; yy += 8) g.fillRect(x, y + yy, TILE, 1);
          g.fillStyle = '#7a6a52';
          g.fillRect(x, y + TILE - 2, TILE, 2);
        }
        if (t === T.Roof) {
          g.fillStyle = '#8c3b4a';
          g.fillRect(x, y, TILE, TILE);
          g.fillStyle = '#a84d5c';
          for (let yy = 0; yy < TILE; yy += 6) g.fillRect(x, y + yy, TILE, 2);
          g.fillStyle = '#5e2431';
          if (this.at(cx, cy + 1) !== T.Roof) g.fillRect(x, y + TILE - 3, TILE, 3);
        }
      }
    }
    // Portes des maisons : tuile '1' entourée de murs → porte en bois
    for (let cy = 1; cy < this.rows; cy++)
      for (let cx = 0; cx < this.cols; cx++) {
        if (this.at(cx, cy) === T.Path && this.at(cx - 1, cy) === T.Wall && this.at(cx + 1, cy) === T.Wall) {
          g.fillStyle = '#d9cbb0';
          g.fillRect(cx * TILE, cy * TILE, TILE, TILE);
          g.fillStyle = '#5a3b22';
          g.fillRect(cx * TILE + 8, cy * TILE + 6, 16, 26);
          g.fillStyle = '#ffd27a';
          g.fillRect(cx * TILE + 20, cy * TILE + 19, 2, 2);
        }
      }
    return c;
  }

  render(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number, t: number): void {
    const sx = Math.max(0, Math.floor(camX));
    const sy = Math.max(0, Math.floor(camY));
    const sw = Math.min(this.width - sx, w);
    const sh = Math.min(this.height - sy, h);
    ctx.drawImage(this.canvas, sx, sy, sw, sh, sx - Math.floor(camX), sy - Math.floor(camY), sw, sh);

    // Reflets animés sur l'eau
    const c0 = Math.max(0, Math.floor(camX / TILE));
    const r0 = Math.max(0, Math.floor(camY / TILE));
    const c1 = Math.min(this.cols - 1, Math.floor((camX + w) / TILE));
    const r1 = Math.min(this.rows - 1, Math.floor((camY + h) / TILE));
    ctx.fillStyle = '#9cc4ff';
    for (let cy = r0; cy <= r1; cy++)
      for (let cx = c0; cx <= c1; cx++) {
        if (this.at(cx, cy) !== T.Water) continue;
        for (let k = 0; k < 2; k++) {
          const ph = (cx * 7 + cy * 13 + k * 5) % 11;
          const a = Math.sin(t * 2 + ph);
          if (a < 0.6) continue;
          ctx.globalAlpha = (a - 0.6) * 1.5;
          ctx.fillRect(
            Math.floor(cx * TILE + 4 + ((ph * 3 + k * 11) % 22) - camX),
            Math.floor(cy * TILE + 6 + ((ph * 5 + k * 9) % 20) - camY),
            5,
            1,
          );
        }
      }
    ctx.globalAlpha = 1;
  }
}
