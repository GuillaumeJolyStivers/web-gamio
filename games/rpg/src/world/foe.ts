import { TILE } from '../config';
import { ENEMIES } from '../data/enemies';
import type { BackdropKind } from '../gfx/backdrop';
import { monsterFrames } from '../gfx/monsters';
import type { Sprite } from '../gfx/objects';
import type { WorldMap } from './map';
import type { Cond } from '../game/flags';

/** Groupe d'ennemis visible sur la carte. */
export interface FoeDef {
  /** Créatures du combat (la première donne l'apparence sur la carte). */
  troop: string[];
  /** Rayon de promenade en tuiles (0 = immobile). */
  wander?: number;
  /** Boss : immobile, déclenché en lui parlant, avec un dialogue d'introduction. */
  boss?: boolean;
  intro?: string;
  /** Drapeau posé après la victoire (le groupe ne réapparaît plus). */
  flag?: string;
  bg?: BackdropKind;
  /** Présent seulement si la condition est vraie. */
  if?: Cond;
}

const HIT = 12;

/**
 * Comportement : promenade autour de son point d'origine ; repère le héros à
 * ~4 tuiles (un « ! » s'affiche), le poursuit un peu moins vite que lui, abandonne
 * s'il s'éloigne trop de chez lui. Étourdi quelques secondes après une fuite.
 */
export class Foe {
  readonly def: FoeDef;
  readonly frames: Sprite[];
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  private homeX: number;
  private homeY: number;
  facing: 'left' | 'right' = 'left';
  state: 'idle' | 'alert' | 'chase' | 'return' | 'stunned' = 'idle';
  private timer: number;
  private target: { x: number; y: number } | null = null;
  t = 0;
  private seed: number;

  constructor(def: FoeDef, x: number, y: number) {
    this.def = def;
    this.frames = monsterFrames(ENEMIES[def.troop[0]].sprite, ENEMIES[def.troop[0]].tint);
    this.x = this.prevX = this.homeX = x;
    this.y = this.prevY = this.homeY = y;
    this.seed = Math.round(x * 7 + y * 13);
    this.timer = 1 + (this.seed % 20) / 10;
  }

  private rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** A-t-il remarqué le héros ? (pour la surprise) */
  get noticed(): boolean {
    return this.state === 'alert' || this.state === 'chase';
  }

  stun(seconds: number): void {
    this.state = 'stunned';
    this.timer = seconds;
    this.target = null;
  }

  private moveToward(tx: number, ty: number, speed: number, dt: number, map: WorldMap): boolean {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) return false;
    const step = Math.min(d, speed * dt);
    const nx = this.x + (dx / d) * step;
    const ny = this.y + (dy / d) * step;
    const free = (x: number, y: number) => !map.boxBlocked(x - HIT / 2, y - 8, HIT, 8);
    let moved = false;
    if (free(nx, this.y)) {
      this.x = nx;
      moved = true;
    }
    if (free(this.x, ny)) {
      this.y = ny;
      moved = true;
    }
    if (Math.abs(dx) > 1) this.facing = dx < 0 ? 'left' : 'right';
    return moved;
  }

  update(dt: number, map: WorldMap, hx: number, hy: number, heroSafe: boolean): void {
    this.prevX = this.x;
    this.prevY = this.y;
    this.t += dt;
    if (this.def.boss) {
      this.facing = hx < this.x ? 'left' : 'right';
      return;
    }
    const dHero = Math.hypot(hx - this.x, hy - this.y);
    const dHome = Math.hypot(this.homeX - this.x, this.homeY - this.y);
    switch (this.state) {
      case 'stunned':
        if ((this.timer -= dt) <= 0) this.state = 'return';
        break;
      case 'idle': {
        if (!heroSafe && dHero < TILE * 4.2) {
          this.state = 'alert';
          this.timer = 0.45;
          this.facing = hx < this.x ? 'left' : 'right';
          break;
        }
        const r = (this.def.wander ?? 2) * TILE;
        if (r <= 0) break;
        if (!this.target) {
          if ((this.timer -= dt) <= 0) {
            this.target = { x: this.homeX + (this.rand() * 2 - 1) * r, y: this.homeY + (this.rand() * 2 - 1) * r };
            this.timer = 1.5 + this.rand() * 2.5;
          }
        } else if (!this.moveToward(this.target.x, this.target.y, 30, dt, map)) this.target = null;
        break;
      }
      case 'alert':
        if ((this.timer -= dt) <= 0) this.state = 'chase';
        break;
      case 'chase':
        if (heroSafe || dHero > TILE * 8 || dHome > TILE * 10) {
          this.state = 'return';
          break;
        }
        this.moveToward(hx, hy, 80, dt, map);
        break;
      case 'return':
        if (!heroSafe && dHero < TILE * 3) {
          this.state = 'chase';
          break;
        }
        if (!this.moveToward(this.homeX, this.homeY, 50, dt, map) || dHome < 4) {
          this.state = 'idle';
          this.target = null;
        }
        break;
    }
  }

  touches(hx: number, hy: number): boolean {
    return Math.abs(hx - this.x) < 16 && Math.abs(hy - this.y) < 12;
  }
}
