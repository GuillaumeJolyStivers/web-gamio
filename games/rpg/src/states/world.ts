import { DEBUG, TILE } from '../config';
import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { charSheet, CLASS_SPECS, type Dir, drawChar, FRAME_H, FRAME_W } from '../gfx/characters';
import { drawWindow, PAL } from '../gfx/draw';
import { drawText, fitScale, wrap } from '../gfx/font';
import { type Ambient, drawCloudShadows, drawFog, type Light, Lighting } from '../gfx/light';
import { getWaterFrames, WATER_FRAMES, WATER_TILE } from '../gfx/terrain';
import { Camera } from '../world/camera';
import { WorldMap, type NpcSpawn } from '../world/map';
import { VIEILLE_MECHE } from '../world/maps/vieillemeche';
import { GameOverState } from './gameover';
import { PauseState } from './pause';
import { TitleState } from './title';

const SPEED = 104; // px/s
const HIT_W = 14;
const HIT_H = 8;

/** Ambiances de démonstration (touche T en mode ?debug). */
const AMBIENTS: Array<{ name: string; a: Ambient }> = [
  { name: 'crépuscule', a: VIEILLE_MECHE.ambient },
  { name: 'nuit', a: { color: '#0b0f3a', dark: 0.62 } },
  { name: 'jour', a: { color: '#1a1f5c', dark: 0 } },
];

interface Npc extends NpcSpawn {
  sheet: HTMLCanvasElement;
  facing: Dir;
  idleT: number;
}

/**
 * Exploration : sol généré, objets triés en profondeur, personnages animés,
 * caméra à zone morte, éclairage d'ambiance, brume et ombres de nuages.
 * Dialogues, PNJ et transitions entre zones arrivent à l'étape 3.
 */
export class WorldState extends State {
  readonly id = 'world';
  readonly pausable = true;
  private map = new WorldMap(VIEILLE_MECHE);
  private cam = new Camera();
  private light = new Lighting();
  private heroSheet = charSheet(CLASS_SPECS.veilleur);
  private npcs: Npc[];
  private x = 0;
  private y = 0;
  private prevX = 0;
  private prevY = 0;
  private facing: Dir = 'up';
  private walkT = 0;
  private moving = false;
  private t = 0;
  private banner = 0;
  private toast: { text: string; t: number } | null = null;
  private stepAcc = 0;
  private ambientIdx = 0;
  private onKey = (e: KeyboardEvent) => {
    if (e.code === 'KeyT') {
      this.ambientIdx = (this.ambientIdx + 1) % AMBIENTS.length;
      this.showToast(`Ambiance : ${AMBIENTS[this.ambientIdx].name}`);
    }
  };

  constructor(c: Ctx) {
    super(c);
    this.npcs = this.map.npcs.map((n) => ({ ...n, sheet: charSheet(CLASS_SPECS[n.def.cls]), facing: 'down' as Dir, idleT: Math.random() * 3 }));
    this.cam.setBounds(this.map.width, this.map.height);
    this.reset();
  }

  private reset(): void {
    this.x = this.prevX = this.map.spawn.x;
    this.y = this.prevY = this.map.spawn.y;
    this.facing = 'up';
    this.cam.setView(this.c.display.w, this.c.display.h);
    this.cam.snap(this.x, this.y - 16);
    this.banner = 0;
  }

  enter(): void {
    this.reset();
    getWaterFrames();
    if (DEBUG) addEventListener('keydown', this.onKey);
  }

  exit(): void {
    removeEventListener('keydown', this.onKey);
  }

  openPause(): void {
    const { game } = this.c;
    if (game.top !== this || game.transitioning) return;
    game.push(new PauseState(this.c, () => game.fadeTo(() => game.set(new TitleState(this.c)))));
  }

  private gameOver(): void {
    const { game } = this.c;
    game.fadeTo(() => {
      game.set(
        new GameOverState(
          this.c,
          () => game.fadeTo(() => game.set(new WorldState(this.c))),
          () => game.fadeTo(() => game.set(new TitleState(this.c))),
        ),
      );
    }, 1.2);
  }

  private showToast(text: string): void {
    this.toast = { text, t: 4 };
  }

  update(dt: number): void {
    const inp = this.c.input;
    this.t += dt;
    this.banner += dt;
    if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;

    if (inp.pressed('pause')) {
      inp.consume('pause');
      inp.consume('cancel');
      this.openPause();
      return;
    }
    if (inp.pressed('menu')) {
      audio.sfx('denied');
      this.showToast('Le menu du groupe arrivera avec les héros (étape 5).');
    }
    if (DEBUG && inp.pressed('confirm') && inp.isDown('cancel')) {
      this.gameOver();
      return;
    }

    // Déplacement
    this.prevX = this.x;
    this.prevY = this.y;
    const ax = inp.axisX;
    const ay = inp.axisY;
    const mag = Math.hypot(ax, ay);
    this.moving = mag > 0.15;
    if (this.moving) {
      const sp = SPEED * Math.min(1, mag * 1.2);
      const ox = this.x;
      const oy = this.y;
      this.moveAxis((ax / Math.max(1, mag)) * sp * dt, 0);
      this.moveAxis(0, (ay / Math.max(1, mag)) * sp * dt);
      if (Math.abs(ax) > Math.abs(ay) * 1.1) this.facing = ax < 0 ? 'left' : 'right';
      else this.facing = ay < 0 ? 'up' : 'down';
      // animation au rythme du déplacement réel (immobile contre un mur = pas sur place lent)
      const real = Math.hypot(this.x - ox, this.y - oy) / dt;
      this.walkT += dt * Math.max(0.45, real / SPEED);
      this.stepAcc += dt * Math.max(0.45, real / SPEED);
      if (this.stepAcc > 0.25) {
        this.stepAcc = 0;
        audio.sfx('step');
      }
    } else {
      this.walkT = 0;
      this.stepAcc = 0.2;
    }

    // PNJ : se tournent vers le héros quand il approche, sinon regardent alentour
    for (const n of this.npcs) {
      const dx = this.x - n.x;
      const dy = this.y - n.y;
      if (Math.hypot(dx, dy) < TILE * 3) n.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      else if ((n.idleT -= dt) <= 0) {
        n.idleT = 2 + Math.random() * 4;
        n.facing = (['down', 'left', 'right', 'down'] as Dir[])[Math.floor(Math.random() * 4)];
      }
    }

    if (inp.pressed('confirm')) this.interact();

    this.cam.setView(this.c.display.w, this.c.display.h);
    const dirX = this.moving ? ax : 0;
    const dirY = this.moving ? ay : 0;
    this.cam.update(dt, this.x, this.y - 16, dirX, dirY);
    this.map.prefetch(this.cam.x, this.cam.y, this.c.display.w, this.c.display.h);
  }

  private interact(): void {
    const reach = 26;
    const fx = this.x + (this.facing === 'left' ? -reach : this.facing === 'right' ? reach : 0);
    const fy = this.y - 4 + (this.facing === 'up' ? -reach : this.facing === 'down' ? reach * 0.7 : 0);
    for (const n of this.npcs)
      if (Math.hypot(fx - n.x, fy - (n.y - 4)) < 22) {
        audio.sfx('open');
        this.showToast(n.def.line);
        return;
      }
    let best: { d: number; text: string } | null = null;
    for (const o of this.map.objects) {
      if (!o.interact) continue;
      // point d'interaction : pied de l'objet (ou porte pour une maison)
      const d = Math.hypot(fx - o.x + (o.interact.kind === 'house' ? 0 : 0), fy - (o.y - 6));
      const range = o.interact.kind === 'house' ? 60 : 24;
      if (d < range && (!best || d < best.d)) best = { d, text: o.interact.text };
    }
    if (best) {
      audio.sfx('open');
      this.showToast(best.text);
    }
  }

  /** Déplacement par axe, avec glissement le long des murs et contournement des coins. */
  private moveAxis(dx: number, dy: number): void {
    const blocked = (x: number, y: number) => this.map.boxBlocked(x - HIT_W / 2, y - HIT_H, HIT_W, HIT_H);
    const nx = this.x + dx;
    const ny = this.y + dy;
    if (!blocked(nx, ny)) {
      this.x = nx;
      this.y = ny;
      return;
    }
    for (const nudge of [4, -4, 8, -8]) {
      const ox = dy !== 0 ? nudge : 0;
      const oy = dx !== 0 ? nudge : 0;
      if (!blocked(this.x + ox, this.y + oy) && !blocked(nx + ox, ny + oy)) {
        const step = Math.abs(dx || dy);
        this.x += Math.sign(ox) * Math.min(Math.abs(ox), step);
        this.y += Math.sign(oy) * Math.min(Math.abs(oy), step);
        return;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    const { w, h, ui } = this.c.display;
    const { x: camX, y: camY } = this.cam.view(alpha);
    const amb = AMBIENTS[this.ambientIdx].a;

    // 1) Eau animée sous le sol
    const frames = getWaterFrames();
    const wf = frames[Math.floor(this.t * 5) % WATER_FRAMES];
    const ox = -(((camX % WATER_TILE) + WATER_TILE) % WATER_TILE);
    const oy = -(((camY % WATER_TILE) + WATER_TILE) % WATER_TILE);
    for (let y = oy; y < h; y += WATER_TILE) for (let x = ox; x < w; x += WATER_TILE) ctx.drawImage(wf, x, y);

    // 2) Sol (morceaux pré-rendus)
    this.map.drawGround(ctx, camX, camY, w, h);

    // 3) Objets et personnages triés par profondeur
    const hx = Math.round(this.prevX + (this.x - this.prevX) * alpha);
    const hy = Math.round(this.prevY + (this.y - this.prevY) * alpha);
    type Item = { y: number; draw: () => void };
    const items: Item[] = [];
    const heroTop = hy - 40;
    for (const o of this.map.objects) {
      const s = o.sprite;
      const left = o.x - s.ax - camX;
      const top = o.y - s.ay - camY;
      if (left > w || top > h || left + s.c.width < 0 || top + s.c.height < 0) continue;
      items.push({
        y: o.y,
        draw: () => {
          // transparence si le héros est caché derrière un grand objet
          let a = 1;
          if (o.tall && o.y > hy && hx > o.x - s.ax + 4 && hx < o.x - s.ax + s.c.width - 4 && heroTop < o.y - 8 && hy > o.y - s.ay) a = 0.55;
          if (a < 1) ctx.globalAlpha = a;
          ctx.drawImage(s.c, Math.round(left), Math.round(top));
          if (a < 1) ctx.globalAlpha = 1;
        },
      });
    }
    for (const n of this.npcs) {
      const bob = Math.sin(this.t * 2 + n.x) > 0.6 ? 1 : 0; // respiration
      items.push({
        y: n.y,
        draw: () => {
          ctx.drawImage(shadow(), Math.round(n.x - camX - 9), Math.round(n.y - camY - 3));
          drawChar(ctx, n.sheet, n.facing, 0, n.x - camX, n.y - camY + bob);
        },
      });
    }
    const frame = this.moving ? Math.floor(this.walkT * 7) % 4 : 0;
    items.push({
      y: hy,
      draw: () => {
        ctx.drawImage(shadow(), hx - camX - 9, hy - camY - 3);
        drawChar(ctx, this.heroSheet, this.facing, frame, hx - camX, hy - camY);
      },
    });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // 4) Ombres de nuages, éclairage, brume
    drawCloudShadows(ctx, camX, camY, w, h, this.t, VIEILLE_MECHE.clouds * (1 - amb.dark));
    const lights: Light[] = this.map.lights.map((l) => ({ ...l, x: l.x - camX, y: l.y - camY }));
    const hand = this.facing === 'left' ? -8 : this.facing === 'right' ? 8 : 10;
    lights.push({ x: hx - camX + hand, y: hy - camY - 18, r: 60, color: '#ffb35a', glow: 0.35, flicker: 0.15, seed: 1 });
    this.light.render(ctx, w, h, amb, lights, this.t);
    drawFog(ctx, camX, camY, w, h, this.t, VIEILLE_MECHE.fog);

    // 5) Interface
    if (this.banner < 3.6) {
      const a = Math.min(1, this.banner / 0.4, (3.6 - this.banner) / 0.6);
      ctx.globalAlpha = a;
      const bw = Math.min(w - 16 * ui, 260 * ui);
      const bx = (w - bw) / 2;
      const by = (this.c.input.device === 'touch' ? 58 : 14) * ui;
      const s1 = fitScale(VIEILLE_MECHE.name, bw - 12, ui);
      const s2 = fitScale(VIEILLE_MECHE.subtitle, bw - 12, ui);
      drawWindow(ctx, bx, by, bw, 9 * s1 + 9 * s2 + 12 * ui);
      drawText(ctx, VIEILLE_MECHE.name, w / 2, by + 6 * ui, { scale: s1, align: 'center', color: PAL.gold });
      drawText(ctx, VIEILLE_MECHE.subtitle, w / 2, by + 6 * ui + 11 * s1, { scale: s2, align: 'center', color: PAL.dim });
      ctx.globalAlpha = 1;
    }
    if (this.toast) {
      const a = Math.min(1, this.toast.t / 0.3);
      ctx.globalAlpha = a;
      const tw = Math.min(w - 16 * ui, 340 * ui);
      const lines = wrap(this.toast.text, tw - 20 * ui, ui);
      const th = lines.length * 12 * ui + 14 * ui;
      const tx = (w - tw) / 2;
      const ty = this.c.input.device === 'touch' ? 56 * ui : h - th - 10 * ui;
      drawWindow(ctx, tx, ty, tw, th);
      lines.forEach((l, i) => drawText(ctx, l, tx + 10 * ui, ty + 8 * ui + i * 12 * ui, { scale: ui }));
      ctx.globalAlpha = 1;
    }
    if (DEBUG) {
      drawText(ctx, `${Math.floor(this.x / TILE)},${Math.floor(this.y / TILE)}  ${w}×${h} ×${this.c.display.scale} · T : ambiance`, 4, h - 10, { color: PAL.ok });
    }
  }
}

let shadowC: HTMLCanvasElement | null = null;
/** Ombre portée des personnages (ellipse tramée). */
function shadow(): HTMLCanvasElement {
  if (shadowC) return shadowC;
  const c = document.createElement('canvas');
  c.width = 19;
  c.height = 6;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(16,20,52,0.42)';
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 19; x++) {
      const nx = (x + 0.5 - 9.5) / 9.5;
      const ny = (y + 0.5 - 3) / 3;
      if (nx * nx + ny * ny <= 1) g.fillRect(x, y, 1, 1);
    }
  shadowC = c;
  return c;
}

// Dimensions exportées pour les tests
export const HERO_FRAME = { w: FRAME_W, h: FRAME_H };
