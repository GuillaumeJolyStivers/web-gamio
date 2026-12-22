import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { saveSettings, settings } from '../core/storage';
import { PAL } from '../gfx/draw';
import { drawText } from '../gfx/font';
import { Menu } from '../ui/menu';
import { MusicOptionsState } from './musicoptions';

const bar = (v: number) => '■'.repeat(v) + '□'.repeat(10 - v);
const SPEEDS = ['', 'Lente', 'Normale', 'Rapide'];

function fullscreenOn(): boolean {
  return !!document.fullscreenElement;
}

/** Réglages : son, volumes, vitesse du texte, plein écran. */
export class OptionsState extends State {
  readonly id = 'options';
  transparent = true;
  private menu: Menu;

  constructor(c: Ctx) {
    super(c);
    const clamp = (v: number) => Math.max(0, Math.min(10, v));
    this.menu = new Menu(c, [
      {
        label: () => `Son : ${settings.muted ? 'coupé' : 'activé'}`,
        onSelect: () => audio.toggleMute(),
        onAdjust: () => audio.toggleMute(),
      },
      {
        label: () => `Musique ${bar(settings.music)}`,
        onAdjust: (d) => {
          settings.music = clamp(settings.music + d);
          saveSettings();
          audio.applyVolumes();
        },
      },
      {
        label: () => `Effets  ${bar(settings.sfx)}`,
        onAdjust: (d) => {
          settings.sfx = clamp(settings.sfx + d);
          saveSettings();
          audio.applyVolumes();
        },
      },
      {
        label: () => `Texte : ${SPEEDS[settings.textSpeed]}`,
        onAdjust: (d) => {
          settings.textSpeed = Math.max(1, Math.min(3, settings.textSpeed + d));
          saveSettings();
        },
      },
      {
        label: () => `Plein écran : ${fullscreenOn() ? 'oui' : 'non'}`,
        onSelect: () => {
          if (fullscreenOn()) void document.exitFullscreen?.();
          else void document.documentElement.requestFullscreen?.().catch(() => {});
        },
        disabled: () => !document.fullscreenEnabled,
      },
      { label: 'Musiques…', onSelect: () => c.game.push(new MusicOptionsState(c)) },
      { label: 'Retour', onSelect: () => this.close() },
    ]);
    this.menu.onCancel = () => this.close();
  }

  private close(): void {
    this.c.game.pop();
  }

  update(dt: number): void {
    this.menu.update(dt);
    if (this.c.input.pressed('pause')) this.close();
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const box = this.menu.render(ctx, { x: w / 2, y: h / 2 + 8 * ui, anchor: 'center', minW: 220 * ui });
    drawText(ctx, 'Options', w / 2, box.y - 16 * ui, { scale: ui * 2, align: 'center', color: PAL.gold });
    const hint = this.c.input.device === 'touch' ? 'Touchez à gauche/droite pour régler' : '◀ ▶ pour régler · N : son';
    drawText(ctx, hint, w / 2, box.y + box.h + 8 * ui, { scale: ui, align: 'center', color: PAL.dim });
  }
}
