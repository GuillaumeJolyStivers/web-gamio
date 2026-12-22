import { TILE } from '../config';
import { SPEAKERS } from '../data/speakers';
import { charSheet, type Dir } from '../gfx/characters';
import type { NpcDef, NpcSpawn, WorldMap } from './map';

export const NPC_HIT_W = 14;
export const NPC_HIT_H = 8;

/**
 * PNJ : immobile (regarde autour de lui, se tourne vers le héros) ou promeneur
 * (choisit un point libre dans son rayon, s'y rend, attend, recommence).
 * Il s'arrête net quand on lui parle ou quand le héros lui barre la route.
 */
export class Npc {
  readonly def: NpcDef;
  readonly sheet: HTMLCanvasElement;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  private homeX: number;
  private homeY: number;
  facing: Dir;
  moving = false;
  walkT = 0;
  talking = false;
  private target: { x: number; y: number } | null = null;
  private wait: number;
  private stuck = 0;
  private seed: number;

  constructor(spawn: NpcSpawn) {
    this.def = spawn.def;
    this.sheet = charSheet(SPEAKERS[spawn.def.speaker].spec);
    this.x = this.prevX = this.homeX = spawn.x;
    this.y = this.prevY = this.homeY = spawn.y;
    this.facing = spawn.def.facing ?? 'down';
    this.seed = spawn.x * 13 + spawn.y * 7;
    this.wait = 1 + (this.seed % 30) / 10;
  }

  get name(): string {
    return SPEAKERS[this.def.speaker].name;
  }

  private rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  faceToward(x: number, y: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    this.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
  }

  /** Le héros (boîte de pieds) bloque-t-il cette position ? */
  private heroBlocks(x: number, y: number, hx: number, hy: number): boolean {
    return Math.abs(x - hx) < NPC_HIT_W && Math.abs(y - hy) < NPC_HIT_H + 2;
  }

  update(dt: number, map: WorldMap, hx: number, hy: number): void {
    this.prevX = this.x;
    this.prevY = this.y;
    this.moving = false;
    const near = Math.hypot(hx - this.x, hy - this.y) < TILE * 2.5;
    if (this.talking) {
      this.faceToward(hx, hy);
      return;
    }
    if (this.def.behavior !== 'wander') {
      if (near) this.faceToward(hx, hy);
      else if ((this.wait -= dt) <= 0) {
        this.wait = 2 + this.rand() * 4;
        this.facing = (['down', 'left', 'right', 'down'] as Dir[])[Math.floor(this.rand() * 4)];
      }
      return;
    }
    // promeneur
    if (!this.target) {
      if ((this.wait -= dt) > 0) {
        if (near) this.faceToward(hx, hy);
        return;
      }
      const r = (this.def.radius ?? 3) * TILE;
      for (let tries = 0; tries < 8; tries++) {
        const tx = this.homeX + (this.rand() * 2 - 1) * r;
        const ty = this.homeY + (this.rand() * 2 - 1) * r;
        if (!map.boxBlocked(tx - NPC_HIT_W / 2, ty - NPC_HIT_H, NPC_HIT_W, NPC_HIT_H)) {
          this.target = { x: tx, y: ty };
          this.stuck = 0;
          break;
        }
      }
      this.wait = 0.5;
      return;
    }
    const dx = this.target.x - this.x;
    const dy = this.target.y - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      this.target = null;
      this.wait = 1.5 + this.rand() * 3;
      return;
    }
    const sp = (this.def.speed ?? 40) * dt;
    // déplacement par axe dominant (allure « grille » plus lisible), glissement sinon
    const sx = Math.abs(dx) > 1 ? Math.sign(dx) * Math.min(Math.abs(dx), sp) : 0;
    const sy = Math.abs(dy) > 1 ? Math.sign(dy) * Math.min(Math.abs(dy), sp) : 0;
    const moveX = Math.abs(dx) >= Math.abs(dy);
    const tryMove = (mx: number, my: number) => {
      const nx = this.x + mx;
      const ny = this.y + my;
      if (map.boxBlocked(nx - NPC_HIT_W / 2, ny - NPC_HIT_H, NPC_HIT_W, NPC_HIT_H) || this.heroBlocks(nx, ny, hx, hy)) return false;
      this.x = nx;
      this.y = ny;
      return true;
    };
    const ok = moveX ? tryMove(sx, 0) || tryMove(0, sy) : tryMove(0, sy) || tryMove(sx, 0);
    if (ok) {
      this.moving = true;
      this.walkT += dt;
      const mx = this.x - this.prevX;
      const my = this.y - this.prevY;
      this.facing = Math.abs(mx) > Math.abs(my) ? (mx < 0 ? 'left' : 'right') : my < 0 ? 'up' : 'down';
    } else if ((this.stuck += dt) > 1) {
      this.target = null;
      this.wait = 1;
    }
  }

  /** Boîte de collision (pixels monde). */
  blocks(x: number, y: number, w: number, h: number): boolean {
    return x < this.x + NPC_HIT_W / 2 && x + w > this.x - NPC_HIT_W / 2 && y < this.y && y + h > this.y - NPC_HIT_H;
  }
}
