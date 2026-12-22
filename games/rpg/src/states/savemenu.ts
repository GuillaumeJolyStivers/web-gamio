import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { SPEAKERS } from '../data/speakers';
import { exportToFile, formatDate, formatPlaytime, importFromFile, type Position, read, type SaveData, SLOTS, type SlotId, snapshot, write } from '../game/save';
import { charSheet, drawChar } from '../gfx/characters';
import { drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, fitScale, measure } from '../gfx/font';
import { Menu, type MenuItem } from '../ui/menu';

/**
 * Écran des sauvegardes. En mode « save » : 3 emplacements + export en fichier.
 * En mode « load » : sauvegarde auto + 3 emplacements + import d'un fichier.
 */
export class SaveMenuState extends State {
  readonly id = 'savemenu';
  transparent = true;
  private menu!: Menu;
  private confirm: Menu | null = null;
  private note: { text: string; t: number } | null = null;
  private t = 0;
  private rows: Array<SlotId | 'export' | 'import'> = [];
  private backRect: { x: number; y: number; w: number; h: number } | null = null;

  constructor(
    c: Ctx,
    private mode: 'save' | 'load',
    /** Position actuelle (sauvegarde). */
    private where?: () => Position,
    /** Chargement demandé (le menu se ferme seul avant). */
    private onLoad?: (d: SaveData) => void,
  ) {
    super(c);
    this.build();
  }

  enter(): void {
    audio.sfx('open');
    document.body.classList.add('in-menu');
  }

  exit(): void {
    document.body.classList.remove('in-menu');
  }

  private label(slot: SlotId): string {
    const d = read(slot);
    const name = slot === 'auto' ? 'Auto' : `Emplacement ${slot}`;
    if (this.c.display.w < 260 * this.c.display.ui) return d ? `${slot === 'auto' ? 'Auto' : slot} — ${d.place}` : `${name} — vide`;
    if (!d) return `${name} — vide`;
    return `${name} — ${d.place}`;
  }

  private build(): void {
    this.rows = this.mode === 'save' ? ['1', '2', '3', 'export'] : [...SLOTS, 'import'];
    const items: MenuItem[] = this.rows.map((r) => {
      if (r === 'export') return { label: 'Exporter la partie (fichier)', onSelect: () => this.doExport() };
      if (r === 'import') return { label: 'Importer un fichier…', onSelect: () => this.doImport() };
      return {
        label: () => this.label(r),
        disabled: () => this.mode === 'load' && !read(r),
        onSelect: () => (this.mode === 'save' ? this.askSave(r) : this.doLoad(r)),
      };
    });
    this.menu = new Menu(this.c, items);
    this.menu.onCancel = () => this.c.game.pop();
    if (this.mode === 'load') {
      // se placer sur la plus récente
      let best = -1;
      let bestAt = '';
      this.rows.forEach((r, i) => {
        if (r === 'export' || r === 'import') return;
        const d = read(r);
        if (d && d.savedAt > bestAt) {
          bestAt = d.savedAt;
          best = i;
        }
      });
      if (best >= 0) this.menu.index = best;
    }
  }

  private flash(text: string): void {
    this.note = { text, t: 2.2 };
  }

  private askSave(slot: SlotId): void {
    if (!read(slot)) {
      this.doSave(slot);
      return;
    }
    this.confirm = new Menu(this.c, [
      { label: `Écraser l’emplacement ${slot}`, onSelect: () => this.doSave(slot) },
      { label: 'Annuler', onSelect: () => (this.confirm = null) },
    ]);
    this.confirm.onCancel = () => (this.confirm = null);
  }

  private doSave(slot: SlotId): void {
    this.confirm = null;
    if (!this.where) return;
    if (write(slot, snapshot(this.where()))) {
      audio.sfx('heal');
      this.flash(`Partie sauvegardée dans l’emplacement ${slot}.`);
    } else {
      audio.sfx('denied');
      this.flash('Le navigateur refuse la sauvegarde (stockage plein ou bloqué).');
    }
  }

  private doLoad(slot: SlotId): void {
    const d = read(slot);
    if (!d) {
      audio.sfx('denied');
      return;
    }
    audio.sfx('confirm');
    this.c.game.pop();
    this.onLoad?.(d);
  }

  private doExport(): void {
    if (!this.where) return;
    exportToFile(snapshot(this.where()));
    this.flash('Fichier de sauvegarde téléchargé.');
  }

  private doImport(): void {
    void importFromFile().then((d) => {
      if (!d) {
        audio.sfx('denied');
        this.flash('Ce fichier n’est pas une sauvegarde valide.');
        return;
      }
      // l'import arrive dans l'emplacement 3, puis on charge
      write('3', d);
      this.build();
      this.flash('Sauvegarde importée dans l’emplacement 3.');
    });
  }

  update(dt: number): void {
    this.t += dt;
    if (this.note && (this.note.t -= dt) <= 0) this.note = null;
    const inp = this.c.input;
    const tap = inp.tap;
    if (tap && this.backRect && rectContains(this.backRect, tap)) {
      inp.consumeTap();
      audio.sfx('cancel');
      if (this.confirm) this.confirm = null;
      else this.c.game.pop();
      return;
    }
    if (this.confirm) this.confirm.update(dt);
    else this.menu.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    const P = h > w * 1.1;
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const pad = 6 * ui;
    const top = P ? 52 * ui : 22 * ui;
    const title = this.mode === 'save' ? 'Sauvegarder' : 'Charger une partie';
    drawText(ctx, title, w / 2, top, { scale: fitScale(title, w - 12 * ui, ui * 2), align: 'center', color: PAL.gold });

    const mw = Math.min(w - pad * 2, 360 * ui);
    const box = this.menu.render(ctx, { x: (w - mw) / 2, y: top + 24 * ui, minW: mw, maxW: mw });

    // fiche détaillée de l'emplacement choisi
    const r = this.rows[this.menu.index];
    const fy = box.y + box.h + pad;
    const fh = 76 * ui;
    drawWindow(ctx, box.x, fy, box.w, fh);
    if (r === 'export' || r === 'import') {
      const txt = r === 'export' ? 'Télécharge un fichier .json : pratique pour changer d’appareil ou garder une copie.' : 'Charge un fichier .json exporté auparavant (il remplace l’emplacement 3).';
      drawText(ctx, txt, box.x + 8 * ui, fy + 10 * ui, { scale: fitScale(txt, box.w - 16 * ui, ui), color: PAL.mist });
    } else {
      const d = read(r);
      if (!d) drawText(ctx, 'Emplacement libre.', box.x + 8 * ui, fy + 10 * ui, { scale: ui, color: PAL.dim });
      else {
        drawText(ctx, d.place, box.x + 8 * ui, fy + 8 * ui, { scale: ui, color: PAL.gold });
        const info = `${formatPlaytime(d.playtime)} de jeu · ${d.gold} pièces · ${formatDate(d.savedAt)}`;
        drawText(ctx, info, box.x + 8 * ui, fy + 20 * ui, { scale: fitScale(info, box.w - 16 * ui, ui), color: PAL.dim });
        // le groupe en miniature
        d.heroes.forEach((hs, i) => {
          const sp = SPEAKERS[hs.id === 'bram' ? 'hero' : hs.id];
          if (!sp) return;
          const x = box.x + 22 * ui + i * Math.min(80 * ui, (box.w - 30 * ui) / 4);
          drawChar(ctx, charSheet(sp.spec), 'down', 0, x, fy + fh - 17 * ui);
          drawText(ctx, `Nv ${hs.level}`, x, fy + fh - 13 * ui, { scale: ui, align: 'center', color: PAL.text });
        });
      }
    }

    if (this.confirm) this.confirm.render(ctx, { x: w / 2, y: h / 2, anchor: 'center', minW: 220 * ui });

    this.backRect = null;
    if (this.c.input.device === 'touch') {
      const rr = { x: w - pad - 58 * ui, y: top - 4 * ui, w: 54 * ui, h: 16 * ui };
      drawWindow(ctx, rr.x, rr.y, rr.w, rr.h);
      drawText(ctx, '◀ Retour', rr.x + rr.w / 2, rr.y + 5 * ui, { scale: ui, align: 'center', color: PAL.mist });
      this.backRect = rr;
    }

    if (this.note) {
      const nw = Math.min(w - 20 * ui, measure(this.note.text, ui) + 24 * ui);
      ctx.globalAlpha = Math.min(1, this.note.t * 3);
      drawWindow(ctx, (w - nw) / 2, h - 34 * ui, nw, 20 * ui);
      drawText(ctx, this.note.text, w / 2, h - 27 * ui, { scale: fitScale(this.note.text, nw - 16 * ui, ui), align: 'center', color: PAL.gold });
      ctx.globalAlpha = 1;
    }
  }
}
