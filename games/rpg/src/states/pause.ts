import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { PAL } from '../gfx/draw';
import { drawText } from '../gfx/font';
import { Menu, type MenuItem } from '../ui/menu';
import { OptionsState } from './options';

/** Pause par-dessus le monde (Échap, P, Start, bouton II). */
export class PauseState extends State {
  readonly id = 'pause';
  transparent = true;
  private menu: Menu;
  private t = 0;

  constructor(c: Ctx, onQuit: () => void, extra: MenuItem[] = []) {
    super(c);
    this.menu = new Menu(c, [
      { label: 'Reprendre', onSelect: () => this.close() },
      ...extra,
      { label: 'Options', onSelect: () => c.game.push(new OptionsState(c)) },
      { label: "Retour au titre", onSelect: onQuit },
    ]);
    this.menu.onCancel = () => this.close();
  }

  enter(): void {
    audio.sfx('open');
  }

  private close(): void {
    this.c.game.pop();
  }

  update(dt: number): void {
    this.t += dt;
    if (this.c.input.pressed('pause')) {
      this.c.input.consume('pause');
      this.c.input.consume('cancel');
      audio.sfx('cancel');
      this.close();
      return;
    }
    this.menu.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    ctx.globalAlpha = Math.min(0.55, this.t * 4);
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const box = this.menu.render(ctx, { x: w / 2, y: h / 2 + 10 * ui, anchor: 'center', minW: 160 * ui });
    drawText(ctx, 'Pause', w / 2, box.y - 18 * ui, { scale: ui * 2, align: 'center', color: PAL.gold });
  }
}
