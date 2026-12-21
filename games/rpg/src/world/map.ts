import { TILE } from '../config';
import { CLASS_SPECS } from '../gfx/characters';
import type { Ambient, Light } from '../gfx/light';
import { barrel, bush, crate, fence, greatLantern, house, type HouseStyle, oak, pine, rock, sign, type Sprite, well } from '../gfx/objects';
import { hash2 } from '../gfx/pixel';
import { CHUNK, type GroundSource, renderGroundChunk, type Shadow, Ter } from '../gfx/terrain';

/**
 * Carte du monde : terrain (une lettre par tuile), objets fixes, PNJ.
 * Le format définitif (zones reliées, scripts) arrive à l'étape 3.
 *
 * Légende — terrain : `~` eau · `s` sable · `.` herbe · `:` chemin · `#` pavés ·
 * `f` sous-bois · `F` forêt (arbres placés automatiquement) · `m` pré fleuri.
 * Objets : `T` chêne · `P` pin · `b` buisson · `r`/`R` rocher · `L` Lanterne · `W` puits ·
 * `n` panneau · `=` clôture · `x` caisse · `o` tonneau · `A`–`E` maisons (coin haut-gauche) ·
 * `1`–`3` compagnons · `@` départ.
 */

export interface NpcDef {
  cls: keyof typeof CLASS_SPECS;
  name: string;
  line: string;
}

export interface MapDef {
  id: string;
  name: string;
  subtitle: string;
  seed: number;
  rows: string[];
  houses: Record<string, Omit<HouseStyle, never>>;
  signs: Record<string, string>;
  npcs: Record<string, NpcDef>;
  ambient: Ambient;
  fog: number;
  clouds: number;
}

export interface WorldObject {
  sprite: Sprite;
  /** Pied du sprite (coordonnées monde). */
  x: number;
  y: number;
  /** Peut masquer le héros (transparence quand il passe derrière). */
  tall: boolean;
  interact?: { kind: 'sign' | 'lantern' | 'well' | 'house'; text: string };
}

export interface NpcSpawn {
  def: NpcDef;
  x: number;
  y: number;
}

const TERRAIN: Record<string, number> = {
  '~': Ter.Water, s: Ter.Sand, '.': Ter.Grass, ':': Ter.Dirt, '#': Ter.Stone, f: Ter.Forest, F: Ter.Forest, m: Ter.Meadow,
};

export class WorldMap implements GroundSource {
  readonly cols: number;
  readonly rows: number;
  readonly seed: number;
  readonly terrain: Uint8Array;
  readonly solid: Uint8Array;
  private occ: Uint8Array;
  readonly objects: WorldObject[] = [];
  readonly npcs: NpcSpawn[] = [];
  readonly lights: Light[] = [];
  readonly shadows: Shadow[] = [];
  spawn = { x: 0, y: 0 };
  private chunks = new Map<string, HTMLCanvasElement>();

  constructor(readonly def: MapDef) {
    const rows = def.rows;
    this.rows = rows.length;
    this.cols = rows[0].length;
    this.seed = def.seed;
    const n = this.cols * this.rows;
    this.terrain = new Uint8Array(n);
    this.solid = new Uint8Array(n);
    this.occ = new Uint8Array(n);
    const ch = (x: number, y: number) => rows[y]?.[x] ?? 'F';

    // 1) Terrain : un objet prend le terrain majoritaire de ses voisins
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        let t = TERRAIN[ch(x, y)];
        if (t === undefined) {
          const votes = new Map<number, number>();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const v = TERRAIN[ch(x + dx, y + dy)];
            if (v !== undefined) votes.set(v, (votes.get(v) ?? 0) + 1);
          }
          t = Ter.Grass;
          let best = 0;
          for (const [k, c] of votes) if (c > best || (c === best && k === Ter.Stone)) [t, best] = [k, c];
          if (t === Ter.Water) t = Ter.Sand;
        }
        this.terrain[y * this.cols + x] = t;
        if (t === Ter.Water) this.solid[y * this.cols + x] = 1;
      }

    // 2) Objets
    const cx = (x: number) => x * TILE + TILE / 2;
    const foot = (y: number) => y * TILE + TILE - 4;
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const c = ch(x, y);
        const block = (bx = x, by = y) => {
          this.solid[by * this.cols + bx] = 1;
          this.occ[by * this.cols + bx] = 1;
        };
        const v = Math.floor(hash2(x, y, this.seed) * 8);
        switch (c) {
          case 'T':
            this.add(oak(v % 4), cx(x), foot(y), true, { rx: 24, ry: 8 });
            block();
            break;
          case 'P':
            this.add(pine(v % 3), cx(x), foot(y), true, { rx: 16, ry: 6 });
            block();
            break;
          case 'F': {
            // forêt : arbres serrés, en quinconce, jamais sur les chemins voisins
            const nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ch(x + dx, y + dy) === ':');
            this.solid[y * this.cols + x] = 1; // la forêt dense est infranchissable
            if (nearPath && hash2(x, y, 5) < 0.6) break;
            if ((x + y) % 2 === 0 || hash2(x, y, 9) < 0.35) {
              const jx = (hash2(x, y, 11) - 0.5) * 12;
              const jy = (hash2(x, y, 12) - 0.5) * 8;
              const spr = hash2(x, y, 13) < 0.45 ? pine(v % 3) : oak(v % 4);
              this.add(spr, cx(x) + jx, foot(y) + jy, true, { rx: 20, ry: 7 });
              this.occ[y * this.cols + x] = 1;
            }
            break;
          }
          case 'b':
            this.add(bush(v % 3), cx(x), foot(y), false, { rx: 13, ry: 4 });
            block();
            break;
          case 'r':
            this.add(rock(false, v % 3), cx(x), foot(y), false, { rx: 11, ry: 3 });
            block();
            break;
          case 'R':
            this.add(rock(true, v % 3), cx(x) + TILE / 2, foot(y), false, { rx: 22, ry: 5 });
            block();
            block(x + 1, y);
            break;
          case 'L': {
            const o = this.add(greatLantern(false), cx(x), foot(y), true, { rx: 13, ry: 4 });
            o.interact = { kind: 'lantern', text: 'Une grande Lanterne, éteinte. Une braise y palpite encore, comme un cœur qui attend.' };
            this.lights.push({ x: cx(x), y: foot(y) - 55, r: 36, color: '#ff8a3c', glow: 0.5, flicker: 0.5, seed: x * 7 + y });
            block();
            break;
          }
          case 'W': {
            const o = this.add(well(), cx(x), foot(y), true, { rx: 20, ry: 6 });
            o.interact = { kind: 'well', text: "Le puits est profond. Tout au fond, l'eau reflète un ciel sans brume." };
            block();
            break;
          }
          case 'n': {
            const o = this.add(sign(), cx(x), foot(y), false, { rx: 8, ry: 3 });
            o.interact = { kind: 'sign', text: this.def.signs[`${x},${y}`] ?? '(Le panneau est illisible.)' };
            block();
            break;
          }
          case '=':
            this.add(fence(ch(x - 1, y) === '=', ch(x + 1, y) === '='), cx(x), foot(y) + 1, false);
            block();
            break;
          case 'x':
            this.add(crate(), cx(x), foot(y), false, { rx: 11, ry: 3 });
            block();
            break;
          case 'o':
            this.add(barrel(), cx(x), foot(y), false, { rx: 9, ry: 3 });
            block();
            break;
          case '@':
            this.spawn = { x: cx(x), y: foot(y) };
            break;
          default: {
            const hs = this.def.houses[c];
            if (hs) {
              const spr = house(hs);
              const fx = x * TILE;
              const fy = (y + hs.h) * TILE;
              const o = this.add(spr, fx + spr.ax, fy, true, { rx: (hs.w * TILE) / 2 + 2, ry: 6 }, fx + (hs.w * TILE) / 2);
              o.interact = { kind: 'house', text: 'La porte est fermée. Les intérieurs arriveront avec le monde complet.' };
              for (let yy = y; yy < y + hs.h; yy++) for (let xx = x; xx < x + hs.w; xx++) block(xx, yy);
              for (const [wx, wy] of spr.windows)
                this.lights.push({ x: fx + wx, y: fy - spr.ay + wy + 6, r: 30, color: '#ffb347', glow: 0.4, flicker: 0.08, seed: wx });
              break;
            }
            const npc = this.def.npcs[c];
            if (npc) {
              this.npcs.push({ def: npc, x: cx(x), y: foot(y) });
              block();
            }
          }
        }
      }
  }

  private add(sprite: Sprite, x: number, y: number, tall: boolean, shadow?: { rx: number; ry: number }, shadowX?: number): WorldObject {
    const o: WorldObject = { sprite, x: Math.round(x - sprite.ax) + sprite.ax, y: Math.round(y), tall };
    this.objects.push(o);
    if (shadow) this.shadows.push({ x: shadowX ?? o.x, y: o.y - 1, rx: shadow.rx, ry: shadow.ry });
    return o;
  }

  get width(): number {
    return this.cols * TILE;
  }
  get height(): number {
    return this.rows * TILE;
  }

  terrainAt(tx: number, ty: number): number {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return Ter.Forest;
    return this.terrain[ty * this.cols + tx];
  }

  occupied(tx: number, ty: number): boolean {
    return this.occ[ty * this.cols + tx] === 1;
  }

  shadowsIn(x0: number, y0: number, x1: number, y1: number): Shadow[] {
    return this.shadows.filter((s) => s.x + s.rx > x0 && s.x - s.rx < x1 && s.y + s.ry > y0 && s.y - s.ry < y1);
  }

  isSolid(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
    return this.solid[ty * this.cols + tx] === 1;
  }

  /** Boîte (pixels monde) contre les tuiles solides. */
  boxBlocked(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const y0 = Math.floor(y / TILE);
    const x1 = Math.floor((x + w - 0.01) / TILE);
    const y1 = Math.floor((y + h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.isSolid(tx, ty)) return true;
    return false;
  }

  // ------------------------------------------------------------ Sol en morceaux

  private chunk(cx: number, cy: number): HTMLCanvasElement {
    const key = `${cx},${cy}`;
    let c = this.chunks.get(key);
    if (c) {
      // LRU : on remet en fin de file
      this.chunks.delete(key);
      this.chunks.set(key, c);
      return c;
    }
    c = renderGroundChunk(this, cx, cy);
    this.chunks.set(key, c);
    if (this.chunks.size > 96) this.chunks.delete(this.chunks.keys().next().value!);
    return c;
  }

  /** Génère à l'avance un morceau voisin de la vue (un par appel, pour lisser le coût). */
  prefetch(camX: number, camY: number, w: number, h: number): void {
    const c0 = Math.floor((camX - CHUNK) / CHUNK);
    const r0 = Math.floor((camY - CHUNK) / CHUNK);
    const c1 = Math.floor((camX + w + CHUNK) / CHUNK);
    const r1 = Math.floor((camY + h + CHUNK) / CHUNK);
    for (let cy = r0; cy <= r1; cy++)
      for (let cx = c0; cx <= c1; cx++) {
        if (cx < 0 || cy < 0 || cx * CHUNK >= this.width || cy * CHUNK >= this.height) continue;
        if (!this.chunks.has(`${cx},${cy}`)) {
          this.chunk(cx, cy);
          return;
        }
      }
  }

  drawGround(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number): void {
    const c0 = Math.max(0, Math.floor(camX / CHUNK));
    const r0 = Math.max(0, Math.floor(camY / CHUNK));
    const c1 = Math.min(Math.ceil(this.width / CHUNK) - 1, Math.floor((camX + w) / CHUNK));
    const r1 = Math.min(Math.ceil(this.height / CHUNK) - 1, Math.floor((camY + h) / CHUNK));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(this.chunk(cx, cy), cx * CHUNK - camX, cy * CHUNK - camY);
  }
}
