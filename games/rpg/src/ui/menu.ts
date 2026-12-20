import { audio } from '../core/audio';
import type { Ctx } from '../core/state';
import { drawCursor, drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, measure, CAP_H } from '../gfx/font';

export interface MenuItem {
  label: string | (() => string);
  onSelect?: () => void;
  /** Gauche/droite sur l'élément (réglages). */
  onAdjust?: (dir: -1 | 1) => void;
  disabled?: boolean | (() => boolean);
}

export interface MenuLayout {
  x: number;
  y: number;
  /** Ancre : coordonnées du centre si 'center'. */
  anchor?: 'topleft' | 'center';
  minW?: number;
  window?: boolean;
}

/**
 * Menu vertical générique : clavier/manette (haut/bas/valider/retour, gauche/droite
 * pour les réglages), souris (survol + clic) et tactile (toucher = sélectionner,
 * toucher à nouveau = valider).
 */
export class Menu {
  index = 0;
  onCancel: (() => void) | null = null;
  private rects: Array<{ x: number; y: number; w: number; h: number }> = [];
  /** Zones gauche/droite pour ajuster les réglages au toucher. */
  private adjustRects: Array<{ l: { x: number; y: number; w: number; h: number }; r: { x: number; y: number; w: number; h: number } } | null> = [];
  private flash = 0;

  constructor(
    private c: Ctx,
    public items: MenuItem[],
  ) {
    this.index = Math.max(0, items.findIndex((i) => !this.isDisabled(i)));
  }

  private isDisabled(i: MenuItem): boolean {
    return typeof i.disabled === 'function' ? i.disabled() : !!i.disabled;
  }

  private label(i: MenuItem): string {
    return typeof i.label === 'function' ? i.label() : i.label;
  }

  private moveBy(d: number): void {
    const n = this.items.length;
    for (let k = 1; k <= n; k++) {
      const j = (this.index + d * k + n * 8) % n;
      if (!this.isDisabled(this.items[j])) {
        if (j !== this.index) audio.sfx('move');
        this.index = j;
        return;
      }
    }
  }

  private activate(): void {
    const it = this.items[this.index];
    if (!it || this.isDisabled(it)) {
      audio.sfx('denied');
      return;
    }
    if (it.onSelect) {
      audio.sfx('confirm');
      this.flash = 0.15;
      it.onSelect();
    } else if (it.onAdjust) it.onAdjust(1);
  }

  update(dt: number): void {
    const inp = this.c.input;
    this.flash = Math.max(0, this.flash - dt);
    if (inp.repeat('up')) this.moveBy(-1);
    if (inp.repeat('down')) this.moveBy(1);
    const cur = this.items[this.index];
    if (cur?.onAdjust && !this.isDisabled(cur)) {
      if (inp.repeat('left')) {
        cur.onAdjust(-1);
        audio.sfx('move');
      }
      if (inp.repeat('right')) {
        cur.onAdjust(1);
        audio.sfx('move');
      }
    }
    if (inp.pressed('confirm')) {
      inp.consume('confirm');
      this.activate();
    } else if (inp.pressed('cancel') && this.onCancel) {
      inp.consume('cancel');
      inp.consume('pause');
      audio.sfx('cancel');
      this.onCancel();
    }

    // Souris : survol
    if (inp.pointer && inp.pointerMoved) {
      this.rects.forEach((r, i) => {
        if (rectContains(r, inp.pointer!) && !this.isDisabled(this.items[i]) && i !== this.index) {
          this.index = i;
          audio.sfx('move');
        }
      });
    }
    // Clic / toucher
    const tap = inp.tap;
    if (tap) {
      for (let i = 0; i < this.rects.length; i++) {
        if (!rectContains(this.rects[i], tap)) continue;
        inp.consumeTap();
        const it = this.items[i];
        if (this.isDisabled(it)) {
          audio.sfx('denied');
          break;
        }
        const adj = this.adjustRects[i];
        if (adj && it.onAdjust) {
          this.index = i;
          const dir = rectContains(adj.l, tap) ? -1 : rectContains(adj.r, tap) ? 1 : 0;
          if (dir) {
            it.onAdjust(dir);
            audio.sfx('move');
            break;
          }
        }
        const sameAsCursor = i === this.index || inp.device === 'mouse';
        this.index = i;
        if (sameAsCursor) this.activate();
        else audio.sfx('move');
        break;
      }
    }
  }

  /** Dessine le menu et retourne sa boîte englobante. */
  render(ctx: CanvasRenderingContext2D, layout: MenuLayout, measureOnly = false): { x: number; y: number; w: number; h: number } {
    const s = this.c.display.ui;
    const lineH = 16 * s;
    const padX = 10 * s;
    const padY = 8 * s;
    const cursorW = 10 * s;
    const labels = this.items.map((i) => this.label(i));
    const textW = Math.max(...labels.map((l) => measure(l, s)));
    const w = Math.max(layout.minW ?? 0, textW + padX * 2 + cursorW);
    const h = labels.length * lineH + padY * 2 - (lineH - CAP_H * s) + 2 * s;
    const x = Math.round(layout.anchor === 'center' ? layout.x - w / 2 : layout.x);
    const y = Math.round(layout.anchor === 'center' ? layout.y - h / 2 : layout.y);
    if (measureOnly) return { x, y, w, h };
    if (layout.window !== false) drawWindow(ctx, x, y, w, h);
    this.rects = [];
    this.adjustRects = [];
    labels.forEach((label, i) => {
      const ty = y + padY + i * lineH + s;
      const disabled = this.isDisabled(this.items[i]);
      const sel = i === this.index;
      if (sel) {
        ctx.globalAlpha = 0.16 + (this.flash > 0 ? 0.25 : 0);
        ctx.fillStyle = PAL.mist;
        ctx.fillRect(x + 4 * s, ty - 4 * s, w - 8 * s, lineH - 1 * s);
        ctx.globalAlpha = 1;
        drawCursor(ctx, x + padX - 3 * s, ty + 1 * s, this.c.time, s);
      }
      drawText(ctx, label, x + padX + cursorW, ty, {
        scale: s,
        color: disabled ? PAL.dim : sel ? PAL.gold : PAL.text,
      });
      const row = { x, y: ty - 4 * s, w, h: lineH };
      this.rects.push(row);
      this.adjustRects.push(
        this.items[i].onAdjust ? { l: { x, y: row.y, w: w / 2, h: lineH }, r: { x: x + w / 2, y: row.y, w: w / 2, h: lineH } } : null,
      );
    });
    return { x, y, w, h };
  }
}
