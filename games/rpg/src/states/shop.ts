import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { canEquip, EQUIPMENT } from '../data/equipment';
import { SHOPS } from '../data/shops';
import { ITEMS } from '../data/skills';
import { SPEAKERS } from '../data/speakers';
import { check } from '../game/flags';
import { nameOf, party, priceOf } from '../game/party';
import { drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, fitScale, measure, wrap } from '../gfx/font';
import { portrait, PORTRAIT } from '../gfx/portraits';
import { Menu } from '../ui/menu';
import { compareSlot, statDiff } from '../ui/widgets';

type Mode = 'root' | 'buy' | 'sell';

/**
 * Boutique : acheter (avec comparaison par héros pour l'équipement) et vendre
 * (moitié du prix). Valider achète ou vend une unité à la fois.
 */
export class ShopState extends State {
  readonly id = 'shop';
  transparent = true;
  private mode: Mode = 'root';
  private menu: Menu;
  private list: string[] = [];
  private note: { text: string; t: number } | null = null;
  private t = 0;

  constructor(
    c: Ctx,
    private shopId: string,
  ) {
    super(c);
    this.menu = this.rootMenu();
  }

  enter(): void {
    audio.sfx('open');
    document.body.classList.add('in-menu');
  }

  exit(): void {
    document.body.classList.remove('in-menu');
  }

  private get shop() {
    return SHOPS[this.shopId];
  }

  private rootMenu(): Menu {
    const m = new Menu(this.c, [
      { label: 'Acheter', onSelect: () => this.openBuy() },
      { label: 'Vendre', onSelect: () => this.openSell(), disabled: () => ![...party.items.keys()].some((id) => !ITEMS[id]?.key) },
      { label: 'Partir', onSelect: () => this.c.game.pop() },
    ]);
    m.onCancel = () => this.c.game.pop();
    this.mode = 'root';
    return m;
  }

  private openBuy(): void {
    this.mode = 'buy';
    this.list = this.shop.stock.filter((s) => check(s.if)).map((s) => s.id);
    this.menu = new Menu(
      this.c,
      this.list.map((id) => ({
        label: () => `${nameOf(id)}`,
        disabled: () => party.gold < priceOf(id),
        onSelect: () => this.buy(id),
      })),
    );
    this.menu.onCancel = () => (this.menu = this.rootMenu());
  }

  private openSell(): void {
    this.mode = 'sell';
    this.list = [...party.items.keys()].filter((id) => !ITEMS[id]?.key);
    if (!this.list.length) {
      this.menu = this.rootMenu();
      return;
    }
    this.menu = new Menu(
      this.c,
      this.list.map((id) => ({
        label: () => `${nameOf(id)} ×${party.count(id)}`,
        disabled: () => party.count(id) === 0,
        onSelect: () => this.sell(id),
      })),
    );
    this.menu.onCancel = () => (this.menu = this.rootMenu());
  }

  private buy(id: string): void {
    const p = priceOf(id);
    if (party.gold < p) {
      audio.sfx('denied');
      return;
    }
    party.gold -= p;
    party.addItem(id);
    audio.sfx('confirm');
    this.note = { text: `${nameOf(id)} acheté (${party.count(id)} en stock).`, t: 1.6 };
  }

  private sell(id: string): void {
    if (!party.useItem(id)) return;
    const p = Math.floor(priceOf(id) / 2);
    party.gold += p;
    audio.sfx('confirm');
    this.note = { text: `${nameOf(id)} vendu : +${p} pièces.`, t: 1.6 };
    if (party.items.size === 0) this.menu = this.rootMenu();
  }

  update(dt: number): void {
    this.t += dt;
    if (this.note && (this.note.t -= dt) <= 0) this.note = null;
    if (this.c.input.pressed('pause') && !this.c.input.pressed('cancel')) {
      this.c.input.consume('pause');
      this.c.input.consume('cancel');
      this.c.game.pop();
      return;
    }
    const tap = this.c.input.tap;
    if (tap && this.backRect && rectContains(this.backRect, tap)) {
      this.c.input.consumeTap();
      audio.sfx('cancel');
      if (this.mode === 'root') this.c.game.pop();
      else this.menu = this.rootMenu();
      return;
    }
    this.menu.update(dt);
  }

  private backRect: { x: number; y: number; w: number; h: number } | null = null;

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    const P = h > w * 1.1;
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const pad = 6 * ui;
    const top = P ? 52 * ui : 22 * ui;
    const keeper = SPEAKERS[this.shop.keeper];

    // en-tête : portrait, nom de la boutique, or
    const hw = w - pad * 2;
    const tx = pad + (PORTRAIT + 14) * ui;
    const greet = this.mode === 'sell' ? `${keeper.name} : « Montrez-moi ça. »` : `${keeper.name} : « Prenez votre temps, la brume attendra. »`;
    const greetLines = wrap(greet, hw - (tx - pad) - 8 * ui, ui);
    // l'en-tête grandit si la réplique prend plusieurs lignes (écran étroit) : l'or reste dessous
    const touchPad = this.c.input.device === 'touch' ? 14 * ui : 0; // rangée du bouton « Partir »
    const hh = Math.max(PORTRAIT * ui + 12 * ui, 32 * ui + greetLines.length * 12 * ui + 16 * ui + touchPad);
    drawWindow(ctx, pad, top, hw, hh);
    const frames = portrait(keeper.spec);
    ctx.drawImage(frames[this.t % 3.4 > 3.25 ? 1 : 0], pad + 6 * ui, top + 6 * ui, PORTRAIT * ui, PORTRAIT * ui);
    drawText(ctx, this.shop.name, tx, top + 10 * ui, { scale: fitScale(this.shop.name, hw - (tx - pad) - 8 * ui, ui * (P ? 1 : 2)), color: PAL.gold });
    greetLines.forEach((l, i) => drawText(ctx, l, tx, top + 32 * ui + i * 12 * ui, { scale: ui, color: PAL.mist }));
    const gold = `${party.gold} pièces`;
    // sous la réplique, à gauche : le coin droit accueille le bouton tactile « Partir »
    drawText(ctx, gold, tx, top + 36 * ui + greetLines.length * 12 * ui, { scale: ui, color: PAL.gold });

    // liste
    const ly = top + hh + pad;
    const lw = P ? hw : Math.min(260 * ui, Math.floor(hw * 0.48));
    const box = this.menu.render(ctx, { x: pad, y: ly, minW: lw, maxH: (P ? h * 0.42 : h - ly - pad) });
    // prix en colonne
    if (this.mode !== 'root')
      this.list.forEach((id, i) => {
        const k = i - this.menu.scroll;
        if (k < 0 || k >= this.menu.visible) return;
        const p = this.mode === 'buy' ? priceOf(id) : Math.floor(priceOf(id) / 2);
        const y = box.y + 8 * ui + k * 16 * ui + ui;
        drawText(ctx, `${p}`, box.x + box.w - 18 * ui, y, { scale: ui, align: 'right', color: this.mode === 'buy' && party.gold < p ? PAL.danger : PAL.gold });
      });

    // fiche de l'article
    const id = this.mode === 'root' ? undefined : this.list[this.menu.index];
    if (id) {
      const ix = P ? pad : pad + box.w + pad;
      const iy = P ? box.y + box.h + pad : ly;
      const iw = P ? hw : hw - box.w - pad;
      const ih = P ? h - iy - pad : Math.max(box.h, 130 * ui);
      drawWindow(ctx, ix, iy, iw, ih);
      let y = iy + 8 * ui;
      drawText(ctx, nameOf(id), ix + 8 * ui, y, { scale: ui, color: PAL.gold });
      drawText(ctx, `possédé : ${party.count(id)}`, ix + iw - 8 * ui, y, { scale: ui, align: 'right', color: PAL.dim });
      y += 13 * ui;
      const desc = ITEMS[id]?.desc ?? EQUIPMENT[id]?.desc ?? '';
      for (const l of wrap(desc, iw - 16 * ui, ui)) {
        drawText(ctx, l, ix + 8 * ui, y, { scale: ui, color: PAL.mist });
        y += 12 * ui;
      }
      const eq = EQUIPMENT[id];
      if (eq && this.mode === 'buy') {
        y += 4 * ui;
        for (const hero of party.heroes) {
          if (y > iy + ih - 12 * ui) break;
          if (!canEquip(eq, hero.cls)) {
            drawText(ctx, `${hero.name} : —`, ix + 8 * ui, y, { scale: ui, color: PAL.dim });
            y += 12 * ui;
            continue;
          }
          const slot = compareSlot(hero, id);
          const diffs = statDiff(hero, slot, id);
          const txt = diffs.length
            ? diffs.map((d) => `${d.label} ${d.to - d.from > 0 ? '+' : ''}${d.pct ? Math.round((d.to - d.from) * 100) + ' %' : d.to - d.from}`).join('  ')
            : hero.equip[slot] === id ? 'déjà équipé' : '=';
          const better = diffs.length > 0 && diffs.every((d) => d.to >= d.from);
          drawText(ctx, `${hero.name} :`, ix + 8 * ui, y, { scale: ui });
          drawText(ctx, txt, ix + 8 * ui + measure(`${hero.name} : `, ui), y, {
            scale: fitScale(txt, iw - 24 * ui - measure(`${hero.name} : `, ui), ui),
            color: better ? PAL.ok : diffs.length ? PAL.danger : PAL.dim,
          });
          y += 12 * ui;
        }
      }
    }

    this.backRect = null;
    if (this.c.input.device === 'touch') {
      const r = { x: w - pad - 58 * ui, y: top + hh - 2 * ui - 16 * ui, w: 54 * ui, h: 16 * ui };
      drawWindow(ctx, r.x, r.y, r.w, r.h);
      drawText(ctx, this.mode === 'root' ? 'Partir' : '◀ Retour', r.x + r.w / 2, r.y + 5 * ui, { scale: ui, align: 'center', color: PAL.mist });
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
