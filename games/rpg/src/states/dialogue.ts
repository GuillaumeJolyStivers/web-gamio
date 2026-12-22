import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { settings } from '../core/storage';
import { type DChoice, type Dialogue } from '../data/dialogues';
import { SPEAKERS } from '../data/speakers';
import { check, setFlags } from '../game/flags';
import { drawWindow, PAL } from '../gfx/draw';
import { drawText, wrap } from '../gfx/font';
import { portrait, PORTRAIT } from '../gfx/portraits';
import { Menu } from '../ui/menu';

const SPEEDS = [0, 22, 42, 90]; // caractères par seconde selon le réglage
const LINES_PER_PAGE = 3;

interface Page {
  who: string | null;
  lines: string[];
}

/**
 * Boîte de dialogue : portrait, plaque de nom, texte « machine à écrire » avec voix,
 * pages automatiques, choix filtrés par conditions, effets sur les drapeaux.
 * Valider : afficher tout / page suivante. Toucher l'écran fait de même.
 */
export class DialogueState extends State {
  readonly id = 'dialogue';
  transparent = true;
  private nodeId = '';
  private pages: Page[] = [];
  private pageIdx = 0;
  private shown = 0;
  private voiceAcc = 0;
  private menu: Menu | null = null;
  private choices: DChoice[] = [];
  private t = 0;
  private open = 0;
  private closing = false;

  constructor(
    c: Ctx,
    private dlg: Dialogue,
    private onEnd?: () => void,
    /** Fait vivre le décor (eau, brume) pendant la conversation. */
    private tickBelow?: (dt: number) => void,
    /** Effets de jeu des nœuds (`action`). */
    private onAction?: (name: string) => void,
  ) {
    super(c);
    const start = dlg.start.find(([cond]) => check(cond));
    this.goto(start ? start[1] : Object.keys(dlg.nodes)[0]);
  }

  private get page(): Page | undefined {
    return this.pages[this.pageIdx];
  }

  private pageLen(): number {
    return this.page ? this.page.lines.join(' ').length : 0;
  }

  /** Largeur de texte disponible (dépend de l'écran et de la présence d'un portrait). */
  private layout() {
    const { w, ui } = this.c.display;
    const bw = Math.min(w - 12 * ui, 560 * ui);
    const pad = 10 * ui;
    // écran étroit : portrait plus petit pour laisser la place au texte
    const ps = w < 320 * ui ? Math.max(1, ui - 1) : ui;
    const portraitW = PORTRAIT * ps + 8 * ui;
    return { bw, pad, portraitW, ui, ps };
  }

  private goto(id: string | undefined): void {
    const node = id ? this.dlg.nodes[id] : undefined;
    if (!node) {
      this.finish();
      return;
    }
    this.nodeId = id!;
    this.menu = null;
    if (node.lines.length === 0 && this.pages.length) {
      // nœud de choix seul : la dernière réplique reste affichée au-dessus du menu
      this.pageIdx = this.pages.length - 1;
      this.shown = this.pageLen();
      this.endOfNode();
      return;
    }
    this.pages = [];
    const L = this.layout();
    for (const raw of node.lines) {
      let who: string | null = this.dlg.who ?? null;
      let text = raw;
      const m = /^@(\w*)\s+/.exec(raw);
      if (m) {
        who = m[1] || null;
        text = raw.slice(m[0].length);
      }
      const textW = L.bw - L.pad * 2 - (who ? L.portraitW : 0);
      const lines = wrap(text, textW, L.ui);
      for (let i = 0; i < lines.length; i += LINES_PER_PAGE) this.pages.push({ who, lines: lines.slice(i, i + LINES_PER_PAGE) });
    }
    this.pageIdx = 0;
    this.shown = 0;
    this.menu = null;
    if (this.pages.length === 0) this.endOfNode();
  }

  private endOfNode(): void {
    const node = this.dlg.nodes[this.nodeId];
    setFlags(node.set);
    if (node.action) this.onAction?.(node.action);
    this.choices = (node.choices ?? []).filter((ch) => check(ch.if));
    if (this.choices.length) {
      this.menu = new Menu(
        this.c,
        this.choices.map((ch) => ({
          label: ch.text,
          onSelect: () => {
            setFlags(ch.set);
            this.goto(ch.next);
          },
        })),
      );
      return;
    }
    if (node.next) this.goto(node.next);
    else this.finish();
  }

  private finish(): void {
    if (this.closing) return;
    this.closing = true;
  }

  update(dt: number): void {
    this.t += dt;
    this.tickBelow?.(dt);
    const inp = this.c.input;
    if (this.closing) {
      this.open -= dt * 8;
      if (this.open <= 0) {
        this.c.game.pop();
        this.onEnd?.();
      }
      return;
    }
    this.open = Math.min(1, this.open + dt * 8);
    if (this.menu) {
      this.menu.update(dt);
      return;
    }
    const page = this.page;
    if (!page) return;
    const total = this.pageLen();
    if (this.shown < total) {
      const before = Math.floor(this.shown);
      this.shown = Math.min(total, this.shown + SPEEDS[settings.textSpeed] * dt);
      // une voix tous les deux caractères visibles
      const txt = page.lines.join(' ');
      for (let i = before; i < Math.floor(this.shown); i++) {
        if (txt[i] === ' ' || txt[i] === undefined) continue;
        if ((this.voiceAcc += 1) % 2 === 0) audio.voice(page.who ? SPEAKERS[page.who]?.voice ?? 200 : 110);
      }
    }
    const advance = inp.pressed('confirm') || inp.pressed('cancel') || inp.tap !== null;
    if (!advance) return;
    inp.consume('confirm');
    inp.consume('cancel');
    inp.consume('pause');
    inp.consumeTap();
    if (this.shown < total) {
      this.shown = total;
      return;
    }
    audio.sfx('move');
    if (this.pageIdx + 1 < this.pages.length) {
      this.pageIdx++;
      this.shown = 0;
    } else this.endOfNode();
  }

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h } = this.c.display;
    const L = this.layout();
    const { ui, bw, pad, ps } = L;
    const page = this.page ?? this.pages[this.pages.length - 1];
    const who = page?.who ?? null;
    const sp = who ? SPEAKERS[who] : null;
    const boxH = Math.max(LINES_PER_PAGE * 12 * ui + pad * 2, sp ? PORTRAIT * ps + 12 * ui : 0);
    const touch = this.c.input.device === 'touch';
    const bx = Math.round((w - bw) / 2);
    const slide = Math.round((1 - this.open) * 14 * ui);
    const by = touch ? Math.round(58 * ui) - slide : Math.round(h - boxH - 8 * ui) + slide;
    ctx.globalAlpha = Math.max(0, this.open);

    drawWindow(ctx, bx, by, bw, boxH);
    let tx = bx + pad;
    if (sp) {
      const frames = portrait(sp.spec);
      const blink = this.t % 3.2 > 3.05;
      const px = bx + pad - 2 * ui;
      const py = by + Math.round((boxH - PORTRAIT * ps) / 2);
      ctx.fillStyle = '#0b1030';
      ctx.fillRect(px - ui, py - ui, PORTRAIT * ps + 2 * ui, PORTRAIT * ps + 2 * ui);
      ctx.drawImage(frames[blink ? 1 : 0], px, py, PORTRAIT * ps, PORTRAIT * ps);
      tx += L.portraitW;
      // plaque de nom
      const nw = Math.max(70 * ui, (sp.name.length * 6 + 16) * ui);
      const ny = touch ? by + boxH - 3 * ui : by - 15 * ui;
      drawWindow(ctx, bx + 6 * ui, ny, nw, 18 * ui);
      drawText(ctx, sp.name, bx + 6 * ui + nw / 2, ny + 6 * ui, { scale: ui, align: 'center', color: PAL.gold });
    }
    if (page) {
      let left = Math.floor(this.shown);
      page.lines.forEach((line, i) => {
        if (left <= 0) return;
        const part = line.slice(0, left);
        left -= line.length + 1;
        drawText(ctx, part, tx, by + pad + 2 * ui + i * 12 * ui, { scale: ui, color: who ? PAL.text : PAL.mist });
      });
      // indicateur « suite »
      if (!this.menu && this.shown >= this.pageLen() && !this.closing) {
        const bob = Math.round(Math.sin(this.t * 6) * 1.5) * ui;
        drawText(ctx, '▼', bx + bw - pad - 4 * ui, by + boxH - pad - 2 * ui + bob, { scale: ui, color: PAL.gold });
      }
    }
    ctx.globalAlpha = 1;
    if (this.menu) {
      const mw = Math.min(bw, 260 * ui);
      const est = this.choices.length * 16 * ui + 18 * ui;
      const my = touch ? by + boxH + 6 * ui : by - est - (sp ? 20 : 6) * ui;
      this.menu.render(ctx, { x: bx + bw - mw, y: my, minW: mw, maxW: mw });
    }
  }
}
