import { audio } from '../core/audio';
import { music } from '../audio/music';
import { State, type Ctx } from '../core/state';
import { storage } from '../core/storage';
import { PAL } from '../gfx/draw';
import { drawText, fitScale } from '../gfx/font';
import { MistBackdrop } from '../gfx/mist';
import { Menu } from '../ui/menu';
import { OptionsState } from './options';
import { latest, read, SLOTS, type BestRecord } from '../game/save';
import { SaveMenuState } from './savemenu';
import { loadGame, newGame } from './world';

export function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min ${String(s).padStart(2, '0')}`;
}

/** Écran titre. */
export class TitleState extends State {
  readonly id = 'title';
  private menu: Menu;
  private bg = new MistBackdrop();
  private t = 0;

  constructor(c: Ctx) {
    super(c);
    this.menu = new Menu(c, [
      { label: 'Nouvelle partie', onSelect: () => this.newGame() },
      { label: 'Continuer', disabled: () => !latest(), onSelect: () => this.continueGame() },
      { label: 'Charger', disabled: () => !SLOTS.some((s) => read(s)), onSelect: () => c.game.push(new SaveMenuState(c, 'load', undefined, (d) => this.load(d))) },
      { label: 'Options', onSelect: () => c.game.push(new OptionsState(c)) },
    ]);
    // une partie existe : on se place directement sur « Continuer »
    if (latest()) this.menu.index = 1;
  }

  enter(): void {
    music.play('titre', 1.5);
  }

  private continueGame(): void {
    const l = latest();
    if (l) this.load(l.data);
  }

  private load(d: import('../game/save').SaveData): void {
    audio.sfx('open');
    this.c.game.fadeTo(() => this.c.game.set(loadGame(this.c, d)), 0.8);
  }

  private newGame(): void {
    audio.sfx('open');
    this.c.game.fadeTo(() => this.c.game.set(newGame(this.c)), 0.8);
  }

  update(dt: number): void {
    this.t += dt;
    this.menu.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    this.bg.render(ctx, w, h, this.t);

    // Titre en deux lignes, avec halo doré
    const ts = fitScale('Les Lanternes', w * 0.9, 4);
    const titleY = Math.round(h * 0.13);
    const rise = Math.max(0, 1 - this.t / 1.2);
    const a = Math.min(1, this.t / 1.2);
    drawText(ctx, 'Les Lanternes', w / 2, titleY - rise * 10, {
      scale: ts,
      align: 'center',
      color: PAL.gold,
      shadow: '#3a1d08',
      alpha: a,
    });
    drawText(ctx, 'de Brumeterre', w / 2, titleY + ts * 11 - rise * 10, {
      scale: ts,
      align: 'center',
      color: PAL.mist,
      shadow: '#141a48',
      alpha: a,
    });

    const menuBox = this.menu.render(ctx, { x: w / 2, y: Math.round(h * 0.6), anchor: 'center', minW: 150 * ui }, true);
    if (this.t > 0.6) {
      ctx.globalAlpha = Math.min(1, (this.t - 0.6) / 0.5);
      this.menu.render(ctx, { x: w / 2, y: Math.round(h * 0.6), anchor: 'center', minW: 150 * ui });
      const best = storage.get<BestRecord>('best', {});
      const bestTxt = best.time ? `Meilleur temps : ${formatTime(best.time)}` : best.level ? `Plus haut niveau atteint : ${best.level}` : 'Aucune partie pour l’instant';
      drawText(ctx, bestTxt, w / 2, menuBox.y + menuBox.h + 10 * ui, { scale: ui, align: 'center', color: PAL.mist });
      ctx.globalAlpha = 1;
    }

    if (this.c.input.device !== 'touch')
      drawText(ctx, 'v0.6 · prototype', w - 6 * ui, h - 10 * ui, { scale: ui, align: 'right', color: '#565c86', shadow: null });
  }
}
