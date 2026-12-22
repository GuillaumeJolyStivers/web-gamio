import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { EQUIP_SLOTS, EQUIPMENT, type EquipSlot, SLOT_NAMES, canEquip, slotOf } from '../data/equipment';
import { PASSIVES } from '../data/passives';
import { questLog } from '../data/quests';
import { ITEMS, SKILLS } from '../data/skills';
import type { TreeNode } from '../data/trees';
import { type Hero, party, STAT_NAMES, xpForLevel } from '../game/party';
import { drawCursor, drawWindow, PAL, rectContains } from '../gfx/draw';
import { drawText, fitScale, measure, wrap } from '../gfx/font';
import { Menu, type MenuItem } from '../ui/menu';
import type { Position } from '../game/save';
import { SaveMenuState } from './savemenu';
import { fmtStat, heroCard, heroTabs, type Rect, statDiff } from '../ui/widgets';

type Section = 'root' | 'status' | 'items' | 'useOn' | 'equip' | 'equipPick' | 'tree' | 'passives' | 'quests';

/**
 * Menu du groupe (Tab / M / bouton ≡) : état des héros, objets, équipement avec
 * comparaison, arbre de compétences et passifs. Clavier, manette et toucher.
 */
export class PartyMenuState extends State {
  readonly id = 'partymenu';
  transparent = true;
  private section: Section = 'root';
  private root: Menu;
  private sub: Menu | null = null;
  private hero = 0;
  private t = 0;
  private open = 0;
  private tabs: Rect[] = [];
  private nodeRects: Array<{ n: TreeNode; r: Rect }> = [];
  private cursor = { col: 0, row: 0 };
  private pendingItem: string | null = null;
  private pickSlot: EquipSlot = 'arme';
  private note: { text: string; t: number } | null = null;

  constructor(c: Ctx) {
    super(c);
    this.root = new Menu(c, [
      { label: 'État', onSelect: () => this.go('status') },
      { label: 'Objets', onSelect: () => this.go('items') },
      { label: 'Équipement', onSelect: () => this.go('equip') },
      { label: 'Compétences', onSelect: () => this.go('tree') },
      { label: 'Passifs', onSelect: () => this.go('passives') },
      { label: 'Quêtes', onSelect: () => this.go('quests') },
      { label: 'Sauvegarder', onSelect: () => this.openSave() },
      { label: 'Fermer', onSelect: () => this.close() },
    ]);
    this.root.onCancel = () => this.close();
  }

  enter(): void {
    audio.sfx('open');
    document.body.classList.add('in-menu');
  }

  exit(): void {
    document.body.classList.remove('in-menu');
  }

  private openSave(): void {
    const world = this.c.game.stack.find((s) => s.id === 'world') as unknown as { position(): Position } | undefined;
    if (world) this.c.game.push(new SaveMenuState(this.c, 'save', () => world.position()));
  }

  private get h(): Hero {
    return party.heroes[this.hero];
  }

  private close(): void {
    this.c.game.pop();
  }

  private flash(text: string): void {
    this.note = { text, t: 2 };
  }

  private go(s: Section): void {
    this.section = s;
    this.sub = null;
    if (s === 'items') this.buildItems();
    if (s === 'equip') this.buildEquip();
    if (s === 'passives') this.buildPassives();
    if (s === 'tree') this.cursor = { col: 0, row: 0 };
  }

  private back(): void {
    audio.sfx('cancel');
    if (this.section === 'useOn') this.go('items');
    else if (this.section === 'equipPick') {
      this.go('equip');
      this.sub!.index = EQUIP_SLOTS.indexOf(this.pickSlot);
    } else this.go('root');
  }

  // ------------------------------------------------------------ Sous-menus

  private buildItems(): void {
    const list = party.consumables();
    const items: MenuItem[] = list.map(([id, n]) => ({
      label: `${ITEMS[id].name} ×${n}`,
      disabled: !!ITEMS[id].damage,
      onSelect: () => {
        this.pendingItem = id;
        this.buildUseOn();
      },
    }));
    for (const [id, n] of party.keyItems()) items.push({ label: `◆ ${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}`, disabled: true });
    if (!items.length) items.push({ label: '(aucun objet)', disabled: true });
    this.sub = new Menu(this.c, items);
    this.sub.onCancel = () => this.back();
  }

  private buildUseOn(): void {
    const it = ITEMS[this.pendingItem!];
    this.section = 'useOn';
    this.sub = new Menu(
      this.c,
      party.heroes.map((h) => ({
        label: () => `${h.name}  ${h.hp}/${h.maxHp} PV  ${h.mp}/${h.maxMp} LU`,
        disabled: () => (it.target === 'allyKO' ? h.alive : !h.alive),
        onSelect: () => this.useOn(h),
      })),
    );
    this.sub.onCancel = () => this.back();
  }

  private useOn(h: Hero): void {
    const id = this.pendingItem!;
    const it = ITEMS[id];
    const useless = (it.heal && h.hp >= h.maxHp) || (it.mp && h.mp >= h.maxMp) || (it.cure && h.status.size === 0);
    if (useless && !it.revive) {
      audio.sfx('denied');
      this.flash('Cela ne servirait à rien.');
      return;
    }
    if (!party.useItem(id)) return;
    if (it.heal) h.hp = Math.min(h.maxHp, h.hp + it.heal);
    if (it.mp) h.mp = Math.min(h.maxMp, h.mp + it.mp);
    if (it.cure) h.status.clear();
    if (it.revive && !h.alive) h.hp = Math.max(1, Math.round(h.maxHp * it.revive));
    audio.sfx('heal');
    this.flash(`${it.name} : ${h.name} va mieux.`);
    if (party.count(id) === 0) this.go('items');
  }

  private buildEquip(): void {
    const h = this.h;
    this.sub = new Menu(
      this.c,
      EQUIP_SLOTS.map((slot) => ({
        label: () => `${SLOT_NAMES[slot]} : ${h.equip[slot] ? EQUIPMENT[h.equip[slot]!].name : '—'}`,
        onSelect: () => this.buildPick(slot),
      })),
    );
    this.sub.onCancel = () => this.back();
  }

  private pickIds: Array<string | undefined> = [];

  private buildPick(slot: EquipSlot): void {
    const h = this.h;
    this.pickSlot = slot;
    this.section = 'equipPick';
    const ids = party.gear().filter(([id]) => EQUIPMENT[id].slot === slotOf(slot) && canEquip(EQUIPMENT[id], h.cls));
    this.pickIds = [undefined, ...ids.map(([id]) => id)];
    this.sub = new Menu(this.c, [
      { label: '(Retirer)', disabled: !h.equip[slot], onSelect: () => this.doEquip(undefined) },
      ...ids.map(([id, n]) => ({ label: `${EQUIPMENT[id].name} ×${n}`, onSelect: () => this.doEquip(id) })),
    ]);
    if (ids.length) this.sub.index = 1;
    this.sub.onCancel = () => this.back();
  }

  private doEquip(id: string | undefined): void {
    if (this.h.equipItem(this.pickSlot, id, party)) {
      audio.sfx('confirm');
      this.go('equip');
      this.sub!.index = EQUIP_SLOTS.indexOf(this.pickSlot);
    } else audio.sfx('denied');
  }

  private buildPassives(): void {
    const h = this.h;
    const known = h.knownPassives;
    const items: MenuItem[] = known.map((id) => ({
      label: () => `${h.hasPassive(id) ? '■' : '□'} ${PASSIVES[id].name}`,
      onSelect: () => {
        if (h.togglePassive(id)) audio.sfx('confirm');
        else {
          audio.sfx('denied');
          this.flash(`Plus d'emplacement libre (${h.passiveSlots}).`);
        }
      },
    }));
    if (!items.length) items.push({ label: '(aucun passif appris)', disabled: true });
    this.sub = new Menu(this.c, items);
    this.sub.onCancel = () => this.back();
  }

  private switchHero(d: number): void {
    this.hero = (this.hero + d + party.heroes.length) % party.heroes.length;
    audio.sfx('move');
    const keep = this.sub?.index ?? 0;
    if (this.section === 'equip') this.buildEquip();
    if (this.section === 'passives') this.buildPassives();
    if (this.section === 'equip' && this.sub) this.sub.index = Math.min(keep, this.sub.items.length - 1);
  }

  // ------------------------------------------------------------ Arbre

  private nodeAt(col: number, row: number): TreeNode | undefined {
    return this.h.tree.find((n) => n.col === col && n.row === row);
  }

  private moveCursor(dc: number, dr: number): void {
    let { col, row } = this.cursor;
    for (let k = 0; k < 4; k++) {
      col = Math.max(0, Math.min(2, col + dc));
      row = Math.max(0, Math.min(3, row + dr));
      if (this.nodeAt(col, row)) {
        this.cursor = { col, row };
        audio.sfx('move');
        return;
      }
      if (dr && !dc) {
        // rangée avec un seul nœud central : on s'y aligne
        const any = this.h.tree.find((n) => n.row === row);
        if (any) {
          this.cursor = { col: any.col, row };
          audio.sfx('move');
          return;
        }
      }
    }
  }

  private learnAtCursor(): void {
    const n = this.nodeAt(this.cursor.col, this.cursor.row);
    if (!n) return;
    const st = this.h.nodeState(n);
    if (this.h.learn(n)) {
      audio.sfx('levelup');
      this.flash(`${this.h.name} apprend ${n.name} !`);
    } else {
      audio.sfx('denied');
      this.flash(st.why);
    }
  }

  // ------------------------------------------------------------ Boucle

  update(dt: number): void {
    this.t += dt;
    this.open = Math.min(1, this.open + dt * 6);
    if (this.note && (this.note.t -= dt) <= 0) this.note = null;
    const inp = this.c.input;
    // fermeture rapide
    // P / Start ferment tout ; Échap (= pause + retour) remonte d'un niveau
    if ((inp.pressed('pause') && !inp.pressed('cancel')) || (this.section === 'root' && inp.pressed('menu'))) {
      inp.consume('pause');
      inp.consume('menu');
      inp.consume('cancel');
      this.close();
      return;
    }
    // onglets des héros (toucher)
    const tap = inp.tap;
    if (tap && this.section !== 'root' && this.section !== 'items' && this.section !== 'useOn') {
      const i = this.tabs.findIndex((r) => rectContains(r, tap));
      if (i >= 0) {
        inp.consumeTap();
        if (i !== this.hero) {
          this.hero = i - 1;
          this.switchHero(1);
        }
        return;
      }
    }
    switch (this.section) {
      case 'root':
        this.root.update(dt);
        break;
      case 'quests':
        if (inp.tap) {
          // toucher : moitié haute / basse de l'écran pour faire défiler
          this.questScroll = Math.max(0, this.questScroll + (inp.tap.y > this.c.display.h / 2 ? 1 : -1));
          inp.consumeTap();
        }
        if (inp.repeat('up')) this.questScroll = Math.max(0, this.questScroll - 1);
        if (inp.repeat('down')) this.questScroll++;
        if (inp.pressed('cancel') || inp.pressed('confirm')) {
          inp.consume('cancel');
          inp.consume('confirm');
          this.back();
        }
        break;
      case 'status':
        if (inp.repeat('left') || inp.repeat('up')) this.switchHero(-1);
        if (inp.repeat('right') || inp.repeat('down')) this.switchHero(1);
        if (inp.pressed('cancel') || inp.pressed('confirm')) {
          inp.consume('cancel');
          inp.consume('confirm');
          this.back();
        }
        break;
      case 'equip':
      case 'passives':
        if (inp.repeat('left')) this.switchHero(-1);
        else if (inp.repeat('right')) this.switchHero(1);
        else this.sub?.update(dt);
        break;
      case 'tree': {
        if (inp.pressed('menu')) {
          inp.consume('menu');
          this.switchHero(1);
        }
        if (inp.repeat('left')) this.moveCursor(-1, 0);
        if (inp.repeat('right')) this.moveCursor(1, 0);
        if (inp.repeat('up')) this.moveCursor(0, -1);
        if (inp.repeat('down')) this.moveCursor(0, 1);
        if (inp.pressed('confirm')) {
          inp.consume('confirm');
          this.learnAtCursor();
        }
        if (inp.pressed('cancel')) {
          inp.consume('cancel');
          this.back();
        }
        if (inp.tap) {
          const hit = this.nodeRects.find((nr) => rectContains(nr.r, inp.tap!));
          if (hit) {
            inp.consumeTap();
            const same = hit.n.col === this.cursor.col && hit.n.row === this.cursor.row;
            this.cursor = { col: hit.n.col, row: hit.n.row };
            if (same) this.learnAtCursor();
            else audio.sfx('move');
          }
        }
        break;
      }
      default:
        this.sub?.update(dt);
    }
    // bouton retour tactile
    if (inp.tap && this.backRect && rectContains(this.backRect, inp.tap) && this.section !== 'root') {
      inp.consumeTap();
      this.back();
    }
  }

  private backRect: Rect | null = null;
  private infoBottom = 0;

  // ------------------------------------------------------------ Rendu

  render(ctx: CanvasRenderingContext2D): void {
    const { w, h, ui } = this.c.display;
    const P = h > w * 1.1;
    ctx.globalAlpha = 0.72 * this.open;
    ctx.fillStyle = '#04051a';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    const pad = 6 * ui;
    const top = P ? 52 * ui : 22 * ui;

    // colonne de gauche : menu principal + or
    const rootBox = this.root.render(ctx, { x: pad, y: top, minW: 110 * ui });
    if (this.section !== 'root') {
      // le menu principal est grisé quand on est dans une section
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#04051a';
      ctx.fillRect(rootBox.x, rootBox.y, rootBox.w, rootBox.h);
      ctx.globalAlpha = 1;
    }
    const goldY = rootBox.y + rootBox.h + 4 * ui;
    drawWindow(ctx, pad, goldY, rootBox.w, 18 * ui);
    drawText(ctx, `${party.gold} pièces`, pad + rootBox.w / 2, goldY + 6 * ui, { scale: ui, align: 'center', color: PAL.gold });

    // panneau principal
    const px = P ? pad : rootBox.x + rootBox.w + pad;
    const py = P ? goldY + 24 * ui : top;
    const pw = w - px - pad;
    const ph = h - py - pad;
    drawWindow(ctx, px, py, pw, ph);
    const inner = { x: px + 8 * ui, y: py + 8 * ui, w: pw - 16 * ui, h: ph - 16 * ui };
    this.tabs = [];
    this.nodeRects = [];
    this.backRect = null;

    switch (this.section) {
      case 'root':
      case 'items':
      case 'useOn':
        this.drawOverview(ctx, inner);
        break;
      case 'status':
        this.drawStatus(ctx, inner);
        break;
      case 'equip':
      case 'equipPick':
        this.drawEquip(ctx, inner);
        break;
      case 'tree':
        this.drawTree(ctx, inner);
        break;
      case 'passives':
        this.drawPassives(ctx, inner);
        break;
      case 'quests':
        this.drawQuests(ctx, inner);
        break;
    }

    // listes d'objets au-dessus du panneau
    if (this.section === 'items' || this.section === 'useOn') {
      const box = this.sub!.render(ctx, { x: px + 20 * ui, y: py + 20 * ui, minW: Math.min(pw - 40 * ui, 260 * ui), maxH: ph - 70 * ui });
      const id = this.section === 'items' ? [...party.consumables(), ...party.keyItems()][this.sub!.index]?.[0] : this.pendingItem;
      const desc = id ? ITEMS[id].desc + (ITEMS[id].damage ? ' (en combat seulement)' : '') : '';
      if (desc) {
        drawWindow(ctx, box.x, box.y + box.h + 4 * ui, box.w, 20 * ui);
        drawText(ctx, desc, box.x + 8 * ui, box.y + box.h + 11 * ui, { scale: fitScale(desc, box.w - 16 * ui, ui) });
      }
    }

    if (this.section !== 'root' && this.c.input.device === 'touch') {
      const r = { x: px + pw - 58 * ui, y: py - 2 * ui, w: 54 * ui, h: 16 * ui };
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

  private questScroll = 0;

  /** Journal : quête principale et quêtes secondaires, avec l'étape en cours. */
  private drawQuests(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    const log = questLog();
    const blocks = log.map((q) => ({ q, lines: wrap(q.step, r.w - 14 * ui, ui) }));
    const blockH = (b: (typeof blocks)[number]) => 13 * ui + b.lines.length * 11 * ui + 6 * ui;
    // défilement : on ne dépasse pas la dernière quête
    let maxScroll = 0;
    for (let i = blocks.length - 1, acc = 0; i >= 0; i--) {
      acc += blockH(blocks[i]);
      if (acc > r.h - 14 * ui) {
        maxScroll = i + 1;
        break;
      }
    }
    this.questScroll = Math.min(this.questScroll, maxScroll);
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();
    let y = r.y;
    for (const b of blocks.slice(this.questScroll)) {
      const { q } = b;
      const col = q.done ? PAL.dim : q.def.main ? PAL.gold : '#dfe4ff';
      drawText(ctx, `${q.def.main ? '★' : '◆'} ${q.def.title}`, r.x, y, { scale: fitScale(q.def.title, r.w - 14 * ui, ui), color: col });
      y += 13 * ui;
      for (const l of b.lines) {
        drawText(ctx, l, r.x + 12 * ui, y, { scale: ui, color: q.done ? PAL.dim : PAL.mist });
        y += 11 * ui;
      }
      y += 6 * ui;
    }
    ctx.restore();
    if (this.questScroll > 0) drawText(ctx, '▲', r.x + r.w - 6 * ui, r.y, { scale: ui, color: PAL.dim });
    if (this.questScroll < maxScroll) drawText(ctx, '▼', r.x + r.w - 6 * ui, r.y + r.h - 8 * ui, { scale: ui, color: PAL.dim });
  }

  private drawOverview(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    const cardH = 54 * ui;
    const cols = r.w > 420 * ui ? 2 : 1;
    const cw = Math.floor(r.w / cols);
    party.heroes.forEach((hero, i) => {
      const cx = r.x + (i % cols) * cw;
      const cy = r.y + Math.floor(i / cols) * (cardH + 4 * ui);
      heroCard(ctx, hero, cx, cy, cw - 6 * ui, ui, xpForLevel(hero.level + 1), this.t);
    });
    const hint = this.c.input.device === 'touch' ? '' : 'Tab / M : fermer';
    if (hint) drawText(ctx, hint, r.x + r.w, r.y + r.h - 8 * ui, { scale: ui, align: 'right', color: PAL.dim });
  }

  private drawStatus(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    this.tabs = heroTabs(ctx, party.heroes, this.hero, r.x, r.y, r.w, ui);
    const h = this.h;
    let y = r.y + 26 * ui;
    heroCard(ctx, h, r.x, y, Math.min(r.w, 300 * ui), ui, xpForLevel(h.level + 1), this.t);
    y += 58 * ui;
    const s = h.statsWith();
    const base = h.baseStats();
    const keys = ['atk', 'def', 'mag', 'res', 'spd'] as const;
    const colW = Math.min(150 * ui, r.w / 2);
    keys.forEach((k, i) => {
      const yy = y + i * 12 * ui;
      drawText(ctx, STAT_NAMES[k], r.x, yy, { scale: ui, color: PAL.dim });
      drawText(ctx, String(s[k]), r.x + 60 * ui, yy, { scale: ui, align: 'right' });
      const bonus = s[k] - base[k];
      if (bonus) drawText(ctx, `(+${bonus})`, r.x + 64 * ui, yy, { scale: ui, color: PAL.ok });
    });
    drawText(ctx, 'CRIT', r.x, y + 5 * 12 * ui, { scale: ui, color: PAL.dim });
    drawText(ctx, fmtStat(s.crit, true), r.x + 60 * ui, y + 5 * 12 * ui, { scale: ui, align: 'right' });
    // colonne de droite (ou dessous) : équipement et passifs
    const two = r.w > 300 * ui;
    let x2 = two ? r.x + colW + 20 * ui : r.x;
    let y2 = two ? y : y + 6 * 12 * ui + 8 * ui;
    drawText(ctx, 'Équipement', x2, y2, { scale: ui, color: PAL.gold });
    EQUIP_SLOTS.forEach((sl, i) => {
      const id = h.equip[sl];
      drawText(ctx, `${SLOT_NAMES[sl]} : ${id ? EQUIPMENT[id].name : '—'}`, x2, y2 + (i + 1) * 12 * ui, { scale: fitScale(`${SLOT_NAMES[sl]} : ${id ? EQUIPMENT[id].name : '—'}`, r.w - (x2 - r.x), ui) });
    });
    y2 += 5 * 12 * ui + 4 * ui;
    drawText(ctx, `Passifs (${h.passives.length}/${h.passiveSlots})`, x2, y2, { scale: ui, color: PAL.gold });
    h.passives.forEach((id, i) => drawText(ctx, PASSIVES[id].name, x2, y2 + (i + 1) * 12 * ui, { scale: ui }));
    if (!h.passives.length) drawText(ctx, '—', x2, y2 + 12 * ui, { scale: ui, color: PAL.dim });
    x2 = r.x;
    const sk = h.skills.map((id) => SKILLS[id].name).join(', ');
    const lines = wrap(`Compétences : ${sk}`, r.w, ui);
    lines.forEach((l, i) => drawText(ctx, l, x2, r.y + r.h - (lines.length - i) * 12 * ui, { scale: ui, color: PAL.mist }));
  }

  private drawEquip(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    this.tabs = heroTabs(ctx, party.heroes, this.hero, r.x, r.y, r.w, ui);
    const h = this.h;
    const box = this.sub!.render(ctx, { x: r.x, y: r.y + 26 * ui, minW: Math.min(r.w, 250 * ui), maxH: r.h * 0.5 });
    // comparaison
    let slot: EquipSlot;
    let id: string | undefined;
    if (this.section === 'equipPick') {
      slot = this.pickSlot;
      id = this.pickIds[this.sub!.index];
    } else {
      slot = EQUIP_SLOTS[this.sub!.index];
      id = h.equip[slot];
    }
    const cy = box.y + box.h + 8 * ui;
    if (id) {
      const def = EQUIPMENT[id];
      drawText(ctx, def.name, r.x, cy, { scale: ui, color: PAL.gold });
      wrap(def.desc, r.w, ui).forEach((l, i) => drawText(ctx, l, r.x, cy + (i + 1) * 12 * ui, { scale: ui, color: PAL.mist }));
    }
    if (this.section === 'equipPick') {
      const diffs = statDiff(h, slot, id);
      const dy = cy + 30 * ui;
      if (!diffs.length) drawText(ctx, 'Aucun changement de statistiques.', r.x, dy, { scale: ui, color: PAL.dim });
      diffs.forEach((d, i) => {
        const up = d.to > d.from;
        drawText(ctx, `${d.label}  ${fmtStat(d.from, d.pct)} → ${fmtStat(d.to, d.pct)}`, r.x, dy + i * 12 * ui, { scale: ui, color: up ? PAL.ok : PAL.danger });
      });
    } else {
      const hint = this.c.input.device === 'touch' ? 'Touchez un onglet pour changer de héros' : '◀ ▶ changer de héros';
      drawText(ctx, hint, r.x, r.y + r.h - 8 * ui, { scale: ui, color: PAL.dim });
    }
  }

  private drawTree(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    this.tabs = heroTabs(ctx, party.heroes, this.hero, r.x, r.y, r.w, ui);
    const h = this.h;
    drawText(ctx, `Points : ${h.points}`, r.x + r.w, r.y + 24 * ui, { scale: ui, align: 'right', color: h.points ? PAL.ok : PAL.dim });
    const gap = 8 * ui;
    const bw = Math.min(140 * ui, Math.floor((r.w - gap * 2) / 3));
    const bh = 22 * ui;
    const rowGap = 12 * ui;
    const gx = r.x + Math.floor((r.w - (bw * 3 + gap * 2)) / 2);
    const gy = r.y + 36 * ui;
    const pos = (n: TreeNode) => ({ x: gx + n.col * (bw + gap), y: gy + n.row * (bh + rowGap) });
    // liens
    ctx.lineWidth = Math.max(1, ui);
    for (const n of h.tree)
      for (const req of n.req ?? []) {
        const m = h.tree.find((t) => t.id === req);
        if (!m) continue;
        const a = pos(m);
        const b = pos(n);
        ctx.strokeStyle = h.learned.has(req) ? '#ffd27a' : '#4a4f78';
        ctx.beginPath();
        ctx.moveTo(Math.round(a.x + bw / 2) + 0.5, a.y + bh);
        ctx.lineTo(Math.round(a.x + bw / 2) + 0.5, a.y + bh + rowGap / 2);
        ctx.lineTo(Math.round(b.x + bw / 2) + 0.5, a.y + bh + rowGap / 2);
        ctx.lineTo(Math.round(b.x + bw / 2) + 0.5, b.y);
        ctx.stroke();
      }
    // nœuds
    for (const n of h.tree) {
      const p = pos(n);
      const st = h.nodeState(n);
      const rect = { x: p.x, y: p.y, w: bw, h: bh };
      this.nodeRects.push({ n, r: rect });
      ctx.globalAlpha = st.learned || st.ok ? 1 : 0.55;
      drawWindow(ctx, p.x, p.y, bw, bh);
      if (st.learned) {
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(p.x + 2, p.y + 2, bw - 4, bh - 4);
      }
      ctx.globalAlpha = st.learned || st.ok ? 1 : 0.6;
      const icon = n.kind === 'skill' ? '▶' : n.kind === 'passive' ? '★' : '+';
      drawText(ctx, icon, p.x + 6 * ui, p.y + 8 * ui, { scale: ui, color: n.kind === 'passive' ? '#b8a0ff' : n.kind === 'stat' ? PAL.ok : PAL.gold });
      drawText(ctx, n.name, p.x + 15 * ui, p.y + 8 * ui, { scale: fitScale(n.name, bw - 20 * ui, ui), color: st.learned ? PAL.gold : PAL.text });
      ctx.globalAlpha = 1;
      if (this.cursor.col === n.col && this.cursor.row === n.row) {
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(p.x - 1.5, p.y - 1.5, bw + 3, bh + 3);
        drawCursor(ctx, p.x - 9 * ui, p.y + 8 * ui, this.t, ui);
      }
    }
    // fiche du nœud
    const n = this.nodeAt(this.cursor.col, this.cursor.row);
    if (n) {
      const iy = gy + 4 * (bh + rowGap) + 2 * ui;
      const st = h.nodeState(n);
      let desc = '';
      if (n.kind === 'skill') {
        const sk = SKILLS[n.ref ?? n.id];
        desc = `${sk.desc} (${sk.cost} Lueur)`;
      } else if (n.kind === 'passive') desc = `Passif : ${PASSIVES[n.ref ?? n.id].desc}`;
      else desc = Object.entries(n.stats ?? {}).map(([k, v]) => `${STAT_NAMES[k as keyof typeof STAT_NAMES]} +${k === 'crit' ? Math.round((v as number) * 100) + ' %' : v}`).join(', ');
      drawText(ctx, n.name, r.x, iy, { scale: ui, color: PAL.gold });
      const lines = wrap(desc, r.w, ui);
      lines.forEach((l, i) => drawText(ctx, l, r.x, iy + (i + 1) * 12 * ui, { scale: ui }));
      drawText(ctx, st.why, r.x, iy + (lines.length + 1) * 12 * ui, { scale: ui, color: st.learned ? PAL.gold : st.ok ? PAL.ok : PAL.danger });
      this.infoBottom = iy + (lines.length + 2) * 12 * ui;
    }
    const hint = this.c.input.device === 'touch' ? 'Touchez deux fois un nœud pour l’apprendre' : 'Valider : apprendre · Tab : héros suivant';
    if (this.infoBottom < r.y + r.h - 14 * ui) drawText(ctx, hint, r.x, r.y + r.h - 8 * ui, { scale: fitScale(hint, r.w, ui), color: PAL.dim });
  }

  private drawPassives(ctx: CanvasRenderingContext2D, r: Rect): void {
    const { ui } = this.c.display;
    this.tabs = heroTabs(ctx, party.heroes, this.hero, r.x, r.y, r.w, ui);
    const h = this.h;
    drawText(ctx, `Emplacements : ${h.passives.length}/${h.passiveSlots}  (2 au niveau 4, 3 au niveau 8)`, r.x, r.y + 26 * ui, { scale: fitScale('Emplacements : 0/0  (2 au niveau 4, 3 au niveau 8)', r.w, ui), color: PAL.gold });
    const box = this.sub!.render(ctx, { x: r.x, y: r.y + 40 * ui, minW: Math.min(r.w, 220 * ui), maxH: r.h * 0.6 });
    const id = h.knownPassives[this.sub!.index];
    if (id) wrap(PASSIVES[id].desc, r.w, ui).forEach((l, i) => drawText(ctx, l, r.x, box.y + box.h + 8 * ui + i * 12 * ui, { scale: ui, color: PAL.mist }));
    else drawText(ctx, 'Apprenez des passifs dans l’arbre de compétences.', r.x, box.y + box.h + 8 * ui, { scale: fitScale('Apprenez des passifs dans l’arbre de compétences.', r.w, ui), color: PAL.dim });
  }
}
