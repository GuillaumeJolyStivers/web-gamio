import { DEBUG, TILE } from '../config';
import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { drawWindow, PAL } from '../gfx/draw';
import { drawText, wrap } from '../gfx/font';
import { TestMap } from '../world/testmap';
import { GameOverState } from './gameover';
import { PauseState } from './pause';
import { TitleState } from './title';

type Facing = 'down' | 'up' | 'left' | 'right';

const SPEED = 104; // px/s
const HIT_W = 14;
const HIT_H = 8;

/**
 * Exploration (socle) : déplacement libre 8 directions avec collisions,
 * caméra à zone morte lissée, bannière de zone, interaction simple.
 * Le vrai monde, les PNJ et les dialogues arrivent aux étapes 2 et 3.
 */
export class WorldState extends State {
  readonly id = 'world';
  /** Le monde est mis en pause automatiquement quand l'onglet est masqué. */
  readonly pausable = true;
  private map = new TestMap();
  private x = 0;
  private y = 0;
  private prevX = 0;
  private prevY = 0;
  private facing: Facing = 'down';
  private walkT = 0;
  private moving = false;
  private camX = 0;
  private camY = 0;
  private prevCamX = 0;
  private prevCamY = 0;
  private t = 0;
  private banner = 0;
  private toast: { text: string; t: number } | null = null;
  private stepAcc = 0;

  constructor(c: Ctx) {
    super(c);
    this.reset();
  }

  private reset(): void {
    this.x = this.prevX = this.map.spawn.x;
    this.y = this.prevY = this.map.spawn.y;
    this.facing = 'down';
    this.snapCamera();
    this.banner = 0;
  }

  enter(): void {
    this.reset();
  }

  private snapCamera(): void {
    const { w, h } = this.c.display;
    this.camX = this.prevCamX = this.clampCam(this.x - w / 2, this.map.width, w);
    this.camY = this.prevCamY = this.clampCam(this.y - h / 2, this.map.height, h);
  }

  private clampCam(v: number, size: number, view: number): number {
    if (size <= view) return (size - view) / 2;
    return Math.max(0, Math.min(size - view, v));
  }

  openPause(): void {
    const { game } = this.c;
    if (game.top !== this || game.transitioning) return;
    game.push(
      new PauseState(this.c, () => {
        game.fadeTo(() => game.set(new TitleState(this.c)));
      }),
    );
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
    this.toast = { text, t: 3.5 };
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
      const dx = (ax / Math.max(1, mag)) * sp * dt;
      const dy = (ay / Math.max(1, mag)) * sp * dt;
      this.moveAxis(dx, 0);
      this.moveAxis(0, dy);
      if (Math.abs(ax) > Math.abs(ay)) this.facing = ax < 0 ? 'left' : 'right';
      else this.facing = ay < 0 ? 'up' : 'down';
      this.walkT += dt * (sp / SPEED);
      this.stepAcc += dt * (sp / SPEED);
      if (this.stepAcc > 0.28) {
        this.stepAcc = 0;
        audio.sfx('step');
      }
    } else {
      this.walkT = 0;
      this.stepAcc = 0.2;
    }

    // Interaction : la tuile devant le héros
    if (inp.pressed('confirm')) {
      const fx = this.x + (this.facing === 'left' ? -20 : this.facing === 'right' ? 20 : 0);
      const fy = this.y - 4 + (this.facing === 'up' ? -22 : this.facing === 'down' ? 18 : 0);
      const L = this.map.lantern;
      if (Math.hypot(fx - L.x, fy - L.y) < 22) {
        audio.sfx('open');
        this.showToast('Une Lanterne éteinte. Sa flamme attend un gardien…');
      }
    }

    // Caméra : zone morte au centre, rattrapage lissé
    const { w, h } = this.c.display;
    this.prevCamX = this.camX;
    this.prevCamY = this.camY;
    const dzW = w * 0.12;
    const dzH = h * 0.1;
    let tx = this.camX;
    let ty = this.camY;
    const cx = this.x - w / 2;
    const cy = this.y - 8 - h / 2;
    if (cx < tx - dzW) tx = cx + dzW;
    if (cx > tx + dzW) tx = cx - dzW;
    if (cy < ty - dzH) ty = cy + dzH;
    if (cy > ty + dzH) ty = cy - dzH;
    const k = 1 - Math.exp(-dt * 10);
    this.camX = this.clampCam(this.camX + (tx - this.camX) * k, this.map.width, w);
    this.camY = this.clampCam(this.camY + (ty - this.camY) * k, this.map.height, h);
  }

  /** Déplacement par axe avec glissement le long des murs. */
  private moveAxis(dx: number, dy: number): void {
    const nx = this.x + dx;
    const ny = this.y + dy;
    if (!this.map.boxBlocked(nx - HIT_W / 2, ny - HIT_H, HIT_W, HIT_H)) {
      this.x = nx;
      this.y = ny;
      return;
    }
    // Contournement d'angle : petit décalage perpendiculaire si le coin bloque à peine
    for (const nudge of [3, -3, 6, -6]) {
      const ox = dy !== 0 ? nudge : 0;
      const oy = dx !== 0 ? nudge : 0;
      if (!this.map.boxBlocked(this.x + ox - HIT_W / 2, this.y + oy - HIT_H, HIT_W, HIT_H) &&
          !this.map.boxBlocked(nx + ox - HIT_W / 2, ny + oy - HIT_H, HIT_W, HIT_H)) {
        this.x += Math.sign(ox) * Math.min(Math.abs(ox), Math.abs(dx || dy));
        this.y += Math.sign(oy) * Math.min(Math.abs(oy), Math.abs(dx || dy));
        return;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    const { w, h, ui } = this.c.display;
    const camX = Math.round(this.prevCamX + (this.camX - this.prevCamX) * alpha);
    const camY = Math.round(this.prevCamY + (this.camY - this.prevCamY) * alpha);
    ctx.fillStyle = '#0b0f2c';
    ctx.fillRect(0, 0, w, h);
    this.map.render(ctx, camX, camY, w, h, this.t);

    const px = Math.round(this.prevX + (this.x - this.prevX) * alpha) - camX;
    const py = Math.round(this.prevY + (this.y - this.prevY) * alpha) - camY;

    // Lanterne (tri par Y avec le héros)
    const L = this.map.lantern;
    const lx = Math.round(L.x - camX);
    const ly = Math.round(L.y - camY);
    const drawLantern = () => this.drawLantern(ctx, lx, ly);
    if (ly < py) {
      drawLantern();
      this.drawHero(ctx, px, py);
    } else {
      this.drawHero(ctx, px, py);
      drawLantern();
    }

    // Voile de brume léger en bord d'écran
    const fog = ctx.createLinearGradient(0, 0, 0, h);
    fog.addColorStop(0, 'rgba(140,160,230,0.16)');
    fog.addColorStop(0.25, 'rgba(140,160,230,0)');
    fog.addColorStop(0.8, 'rgba(140,160,230,0)');
    fog.addColorStop(1, 'rgba(140,160,230,0.14)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, 0, w, h);

    // Bannière de zone
    if (this.banner < 3.2) {
      const a = Math.min(1, this.banner / 0.4, (3.2 - this.banner) / 0.6);
      ctx.globalAlpha = a;
      const bw = Math.min(w - 16 * ui, 240 * ui);
      const bx = (w - bw) / 2;
      const by = 14 * ui;
      drawWindow(ctx, bx, by, bw, 30 * ui);
      drawText(ctx, 'Plaine des Échos', w / 2, by + 7 * ui, { scale: ui, align: 'center', color: PAL.gold });
      drawText(ctx, 'zone de test du socle', w / 2, by + 18 * ui, { scale: ui, align: 'center', color: PAL.dim });
      ctx.globalAlpha = 1;
    }

    // Message temporaire
    if (this.toast) {
      const a = Math.min(1, this.toast.t / 0.3);
      ctx.globalAlpha = a;
      const tw = Math.min(w - 16 * ui, 320 * ui);
      const lines = wrap(this.toast.text, tw - 20 * ui, ui);
      const th = lines.length * 12 * ui + 14 * ui;
      const tx = (w - tw) / 2;
      const isTouch = this.c.input.device === 'touch';
      const ty = isTouch ? 56 * ui : h - th - 10 * ui;
      drawWindow(ctx, tx, ty, tw, th);
      lines.forEach((l, i) => drawText(ctx, l, tx + 10 * ui, ty + 8 * ui + i * 12 * ui, { scale: ui }));
      ctx.globalAlpha = 1;
    }

    if (DEBUG) {
      drawText(ctx, `${Math.round(this.x / TILE)},${Math.round(this.y / TILE)}  ${w}×${h} ×${this.c.display.scale} ui${ui}`, 4, h - 10, {
        color: PAL.ok,
      });
    }
  }

  private drawLantern(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Poteau
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x - 8, y + 10, 16, 4);
    ctx.fillStyle = '#3a2a22';
    ctx.fillRect(x - 2, y - 24, 4, 36);
    ctx.fillStyle = '#5a4434';
    ctx.fillRect(x - 2, y - 24, 1, 36);
    ctx.fillStyle = '#2a1e18';
    ctx.fillRect(x - 9, y - 30, 18, 3);
    // Cage éteinte (gris bleuté) avec une braise qui palpite
    ctx.fillStyle = '#4b5170';
    ctx.fillRect(x - 6, y - 42, 12, 12);
    ctx.fillStyle = '#23263a';
    ctx.fillRect(x - 4, y - 40, 8, 8);
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 2.2);
    ctx.globalAlpha = 0.35 + pulse * 0.4;
    ctx.fillStyle = '#ff8a3c';
    ctx.fillRect(x - 1, y - 36, 2, 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#6f7699';
    ctx.fillRect(x - 7, y - 44, 14, 2);
  }

  private drawHero(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    // Personnage provisoire (le vrai générateur de sprites arrive à l'étape 2).
    const bob = this.moving ? Math.round(Math.abs(Math.sin(this.walkT * 12)) * 2) : 0;
    const step = this.moving ? Math.sin(this.walkT * 12) : 0;
    // Ombre
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, 9, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const top = y - 30 - bob;
    // Jambes
    ctx.fillStyle = '#2b2540';
    ctx.fillRect(x - 5, y - 9, 4, 8 + Math.round(step * 1.5));
    ctx.fillRect(x + 1, y - 9, 4, 8 - Math.round(step * 1.5));
    // Cape
    ctx.fillStyle = '#2f5d9e';
    ctx.fillRect(x - 8, top + 11, 16, 13);
    ctx.fillStyle = '#244a80';
    ctx.fillRect(x - 8, top + 20, 16, 4);
    ctx.fillStyle = '#4a7cc4';
    ctx.fillRect(x - 8, top + 11, 2, 11);
    // Tête et capuche
    ctx.fillStyle = '#2f5d9e';
    ctx.fillRect(x - 7, top, 14, 13);
    ctx.fillStyle = '#4a7cc4';
    ctx.fillRect(x - 6, top, 12, 2);
    if (this.facing !== 'up') {
      ctx.fillStyle = '#f0c9a0';
      const fx = this.facing === 'left' ? -2 : this.facing === 'right' ? 2 : 0;
      ctx.fillRect(x - 4 + fx, top + 4, 8, 8);
      ctx.fillStyle = '#1a1530';
      if (this.facing === 'down') {
        ctx.fillRect(x - 3, top + 7, 2, 2);
        ctx.fillRect(x + 1, top + 7, 2, 2);
      } else {
        ctx.fillRect(x + (this.facing === 'left' ? -3 : 2), top + 7, 2, 2);
      }
    }
    // Petite lanterne tenue à la main
    const hx = this.facing === 'left' ? x - 11 : x + 8;
    ctx.fillStyle = '#7a5a2a';
    ctx.fillRect(hx, top + 15, 3, 5);
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(hx, top + 16, 3, 3);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.18 + 0.05 * Math.sin(this.t * 6);
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(hx + 1.5, top + 17.5, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
