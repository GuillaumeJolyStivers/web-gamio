import { EQUIPMENT, type EquipSlot, slotOf } from '../data/equipment';
import { type Hero, STAT_NAMES, type Stats } from '../game/party';
import { charSheet, drawChar } from '../gfx/characters';
import { drawWindow, PAL } from '../gfx/draw';
import { drawText, fitScale } from '../gfx/font';

export type Rect = { x: number; y: number; w: number; h: number };

/** Jauge horizontale avec valeur à droite. */
export function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, v: number, max: number, color: string, ui: number): void {
  const h = 3 * ui;
  ctx.fillStyle = '#0a0b1e';
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#26284a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.round((w * Math.max(0, Math.min(v, max))) / Math.max(1, max)), h);
}

/** Onglets des héros ; renvoie les zones cliquables. */
export function heroTabs(ctx: CanvasRenderingContext2D, heroes: Hero[], sel: number, x: number, y: number, w: number, ui: number): Rect[] {
  const tw = Math.floor(w / heroes.length);
  return heroes.map((h, i) => {
    const r = { x: x + i * tw, y, w: tw - 2 * ui, h: 18 * ui };
    ctx.globalAlpha = i === sel ? 1 : 0.7;
    drawWindow(ctx, r.x, r.y, r.w, r.h);
    ctx.globalAlpha = 1;
    drawText(ctx, h.name, r.x + r.w / 2, r.y + 6 * ui, { scale: fitScale(h.name, r.w - 6 * ui, ui), align: 'center', color: i === sel ? PAL.gold : PAL.dim });
    return r;
  });
}

/** Carte résumé d'un héros (sprite, nom, classe, niveau, jauges, XP). */
export function heroCard(ctx: CanvasRenderingContext2D, h: Hero, x: number, y: number, w: number, ui: number, nextXp: number, t: number): void {
  drawChar(ctx, charSheet(h.spec), 'down', h.alive ? Math.floor(t * 3) % 4 : 0, x + 18 * ui, y + 44 * ui);
  const tx = x + 38 * ui;
  drawText(ctx, h.name, tx, y + 4 * ui, { scale: ui, color: h.alive ? PAL.gold : PAL.danger });
  drawText(ctx, `${h.className} · Nv ${h.level}`, tx, y + 15 * ui, { scale: fitScale(`${h.className} · Nv ${h.level}`, w - 44 * ui, ui), color: PAL.dim });
  const bw = Math.max(40 * ui, w - 44 * ui - 50 * ui);
  drawText(ctx, `PV ${h.hp}/${h.maxHp}`, tx + bw + 6 * ui, y + 25 * ui, { scale: ui });
  bar(ctx, tx, y + 27 * ui, bw, h.hp, h.maxHp, h.hp / h.maxHp < 0.25 ? '#ff6b7a' : '#8ef0b0', ui);
  drawText(ctx, `LU ${h.mp}/${h.maxMp}`, tx + bw + 6 * ui, y + 35 * ui, { scale: ui });
  bar(ctx, tx, y + 37 * ui, bw, h.mp, h.maxMp, '#8fb8ff', ui);
  bar(ctx, tx, y + 45 * ui, bw, h.xp, nextXp, '#ffd27a', ui);
  drawText(ctx, h.points > 0 ? `★ ${h.points} pt${h.points > 1 ? 's' : ''}` : `XP ${h.xp}/${nextXp}`, tx + bw + 6 * ui, y + 43 * ui, { scale: ui, color: h.points > 0 ? PAL.ok : PAL.dim });
}

/** Lignes de comparaison de statistiques (équiper `id` dans `slot`). */
export function statDiff(h: Hero, slot: EquipSlot, id: string | undefined): Array<{ label: string; from: number; to: number; pct?: boolean }> {
  const cur = h.statsWith();
  const next = h.statsWith({ [slot]: id });
  const keys: Array<keyof Stats | 'crit'> = ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'crit'];
  return keys
    .filter((k) => Math.abs(next[k] - cur[k]) > 1e-6)
    .map((k) => ({ label: STAT_NAMES[k], from: cur[k], to: next[k], pct: k === 'crit' }));
}

/** Meilleure place pour comparer un objet chez un héros (talisman : le plus faible). */
export function compareSlot(h: Hero, id: string): EquipSlot {
  const def = EQUIPMENT[id];
  if (def.slot !== 'talisman') return def.slot;
  if (!h.equip.talisman1) return 'talisman1';
  if (!h.equip.talisman2) return 'talisman2';
  return 'talisman2';
}

export function fmtStat(v: number, pct?: boolean): string {
  return pct ? `${Math.round(v * 100)} %` : String(v);
}

export { slotOf };
