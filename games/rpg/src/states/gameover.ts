import { music } from '../audio/music';
import { State, type Ctx } from '../core/state';
import { PAL } from '../gfx/draw';
import { drawText, fitScale } from '../gfx/font';
import { Menu } from '../ui/menu';

/**
 * Le groupe est tombé. « Reprendre » relance depuis la dernière sauvegarde
 * (pour le socle : depuis le début de la zone de test).
 */
export class GameOverState extends State {
  readonly id = 'gameover';
  private menu: Menu;
  private t = 0;

  constructor(c: Ctx, onRetry: () => void, onTitle: () => void) {
    super(c);
    this.menu = new Menu(c, [
      { label: 'Reprendre', onSelect: onRetry },
      { label: 'Écran titre', onSelect: onTitle },
    ]);
  }

  enter(): void {
    music.play('gameover', 0.4);
  }

  update(dt: number): void {
    this.t += dt;
    if (this.t > 1.2) this.menu.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    ctx.fillStyle = '#04030c';
    ctx.fillRect(0, 0, w, h);
    // Brume qui retombe
    for (let i = 0; i < 40; i++) {
      const x = ((i * 97 + this.t * (8 + (i % 5) * 3)) % (w + 40)) - 20;
      const y = h * 0.55 + Math.sin(i * 1.7 + this.t * 0.6) * h * 0.3;
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = '#8fa4e8';
      ctx.fillRect(Math.round(x), Math.round(y), 40 + (i % 7) * 6, 10 + (i % 3) * 6);
    }
    ctx.globalAlpha = 1;
    const a = Math.min(1, this.t / 1.2);
    const big = 'La brume vous a recouverts…';
    drawText(ctx, big, w / 2, h * 0.3, {
      scale: fitScale(big, w * 0.92, ui * 2),
      align: 'center',
      color: '#c9cff2',
      alpha: a,
    });
    const small = 'Les lanternes attendent encore leurs gardiens.';
    drawText(ctx, small, w / 2, h * 0.3 + 26 * ui, {
      scale: fitScale(small, w * 0.92, ui),
      align: 'center',
      color: PAL.dim,
      alpha: a,
    });
    if (this.t > 1.2) this.menu.render(ctx, { x: w / 2, y: h * 0.62, anchor: 'center', minW: 140 * ui });
  }
}
