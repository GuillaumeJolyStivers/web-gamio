import { encodeMidi } from '../audio/midi';
import { music } from '../audio/music';
import { MUSIC_CONTEXTS } from '../audio/songs';
import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { settings } from '../core/storage';
import { drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, fitScale, measure, wrap } from '../gfx/font';
import { Menu } from '../ui/menu';

/**
 * Options → Musiques : pour chaque moment du jeu, écouter, importer son propre .mid,
 * exporter le morceau actuel en .mid (pour le retravailler), ou rétablir l'original.
 */
export class MusicOptionsState extends State {
  readonly id = 'musicoptions';
  transparent = true;
  private menu: Menu;
  private sub: Menu | null = null;
  private info = new Map<string, string>();
  private note: { text: string; t: number } | null = null;
  private previous: string | null;
  private backRect: { x: number; y: number; w: number; h: number } | null = null;

  constructor(c: Ctx) {
    super(c);
    this.previous = music.wantedId;
    this.menu = new Menu(
      c,
      MUSIC_CONTEXTS.map((m) => ({
        label: () => `${m.name} : ${this.info.get(m.id) ?? '…'}`,
        onSelect: () => this.open(m.id),
      })),
    );
    this.menu.onCancel = () => this.close();
    void this.refreshInfo();
  }

  enter(): void {
    document.body.classList.add('in-menu');
  }

  exit(): void {
    document.body.classList.remove('in-menu');
  }

  private async refreshInfo(): Promise<void> {
    for (const m of MUSIC_CONTEXTS) {
      const s = await music.sourceOf(m.id);
      this.info.set(m.id, s.source === 'originale' ? `« ${s.name} »` : `${s.source} (${s.name})`);
    }
  }

  private flash(text: string): void {
    this.note = { text, t: 2.6 };
  }

  private close(): void {
    if (this.previous) music.play(this.previous, 0.6);
    else music.stop(0.6);
    this.c.game.pop();
  }

  private open(id: string): void {
    this.sub = new Menu(this.c, [
      { label: 'Écouter', onSelect: () => this.listen(id) },
      { label: 'Importer un fichier .mid…', onSelect: () => this.importMid(id) },
      { label: 'Exporter en .mid', onSelect: () => void this.exportMid(id) },
      { label: 'Rétablir l’original', onSelect: () => void this.reset(id) },
      { label: 'Retour', onSelect: () => (this.sub = null) },
    ]);
    this.sub.onCancel = () => (this.sub = null);
  }

  private listen(id: string): void {
    if (settings.muted) audio.setMuted(false);
    music.play(id, 0.3);
    this.flash('Lecture en cours.');
  }

  private importMid(id: string): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.mid,.midi,audio/midi,audio/x-midi';
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return;
      if (f.size > 2_000_000) {
        this.flash('Fichier trop volumineux (2 Mo maximum).');
        return;
      }
      try {
        const seq = await music.importFor(id, f.name, await f.arrayBuffer());
        audio.sfx('confirm');
        this.flash(`« ${f.name} » importé : ${seq.events.length} notes.`);
        await this.refreshInfo();
      } catch (e) {
        audio.sfx('denied');
        this.flash(e instanceof Error ? e.message : 'Fichier MIDI illisible.');
      }
    };
    input.click();
  }

  private async exportMid(id: string): Promise<void> {
    const seq = await music.sequence(id);
    if (!seq) return;
    const bytes = encodeMidi(seq);
    const blob = new Blob([bytes], { type: 'audio/midi' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `brumeterre-${id}.mid`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    this.flash('Fichier .mid téléchargé.');
  }

  private async reset(id: string): Promise<void> {
    await music.resetImport(id);
    await this.refreshInfo();
    audio.sfx('cancel');
    this.flash('Musique d’origine rétablie.');
  }

  update(dt: number): void {
    if (this.note && (this.note.t -= dt) <= 0) this.note = null;
    const tap = this.c.input.tap;
    if (tap && this.backRect && rectContains(this.backRect, tap)) {
      this.c.input.consumeTap();
      if (this.sub) this.sub = null;
      else this.close();
      return;
    }
    if (this.sub) this.sub.update(dt);
    else this.menu.update(dt);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    const P = h > w * 1.1;
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const pad = 6 * ui;
    const top = P ? 52 * ui : 22 * ui;
    drawText(ctx, 'Musiques', w / 2, top, { scale: ui * 2, align: 'center', color: PAL.gold });
    const mw = Math.min(w - pad * 2, 400 * ui);
    const box = this.menu.render(ctx, { x: (w - mw) / 2, y: top + 24 * ui, minW: mw, maxW: mw });
    const help =
      'Déposez vos .mid dans le dossier music/ du jeu et déclarez-les dans music/tracks.json, ou importez-les ici (ils restent dans ce navigateur). Canal 10 = batterie.';
    wrap(help, mw - 8 * ui, ui).forEach((l, i) => drawText(ctx, l, box.x + 4 * ui, box.y + box.h + 8 * ui + i * 12 * ui, { scale: ui, color: PAL.dim }));
    if (this.sub) {
      const name = MUSIC_CONTEXTS[this.menu.index].name;
      const sb = this.sub.render(ctx, { x: w / 2, y: h / 2, anchor: 'center', minW: 220 * ui });
      drawWindow(ctx, sb.x, sb.y - 18 * ui, sb.w, 18 * ui);
      drawText(ctx, name, sb.x + sb.w / 2, sb.y - 12 * ui, { scale: ui, align: 'center', color: PAL.gold });
    }
    if (settings.muted) drawText(ctx, 'Le son est coupé : « Écouter » le réactive.', w / 2, h - 52 * ui, { scale: ui, align: 'center', color: PAL.danger });
    this.backRect = null;
    if (this.c.input.device === 'touch') {
      const r = { x: w - pad - 58 * ui, y: top - 4 * ui, w: 54 * ui, h: 16 * ui };
      drawWindow(ctx, r.x, r.y, r.w, r.h);
      drawText(ctx, '◀ Retour', r.x + r.w / 2, r.y + 5 * ui, { scale: ui, align: 'center', color: PAL.mist });
      this.backRect = r;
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
