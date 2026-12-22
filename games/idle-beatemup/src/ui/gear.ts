// Panneau Équipement : ce que Gaspard porte, l'inventaire, la comparaison avec
// l'objet porté (puissance globale), équiper, vendre.

import { AFFIX_LABEL, INVENTORY_SIZE, RARITY, SLOTS, SLOT_LABEL, affixText, type GearSlot, type Item } from '../game/gear';
import { fmt } from '../game/economy';
import { LOCK } from './wardrobe-icons';

export interface GearHooks {
  items: () => Item[];
  equipped: () => Partial<Record<GearSlot, number>>;
  /** Variation de puissance si on équipe cet objet (0.12 = +12 %). */
  delta: (it: Item) => number;
  price: (it: Item) => number;
  equip: (id: number) => void;
  sell: (id: number) => void;
  sellCommons: () => void;
  equipBest: () => void;
  /** Objets retenus par un build (id → noms) : protégés des ventes groupées. */
  locked: () => Map<number, string[]>;
}

/** Noms et descriptions viennent de la sauvegarde (importable) : jamais bruts dans le HTML. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class GearPanel {
  private selected: number | null = null;
  private sig = '';
  /** Objet de build dont la vente attend confirmation. */
  private armed: number | null = null;

  constructor(
    private root: HTMLElement,
    private hooks: GearHooks,
  ) {
    root.addEventListener('click', (e) => this.onClick(e));
  }

  refresh(force = false): void {
    const items = this.hooks.items();
    const eq = this.hooks.equipped();
    const sig = JSON.stringify([items.map((i) => [i.id, i.isNew]), eq, this.selected, this.armed, [...this.hooks.locked()]]);
    if (!force && sig === this.sig) return;
    this.sig = sig;
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.key;
    this.root.innerHTML = this.render(items, eq);
    if (focusKey) this.root.querySelector<HTMLElement>(`[data-key="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  private row(it: Item, equipped: boolean): string {
    const r = RARITY[it.rarity];
    const d = equipped ? 0 : this.hooks.delta(it);
    const delta = equipped
      ? '<span class="eq-tag">porté</span>'
      : d > 0.005
        ? `<span class="up-d">▲ +${(d * 100).toFixed(0)} %</span>`
        : d < -0.005
          ? `<span class="down-d">▼ ${(d * 100).toFixed(0)} %</span>`
          : '<span class="eq-d">=</span>';
    const sel = this.selected === it.id;
    const builds = this.hooks.locked().get(it.id);
    const lock = builds ? `<span class="ilock" title="Retenu par ${esc(builds.join(', '))}">${LOCK}<span class="sr">retenu par un build</span></span>` : '';
    let html =
      `<button type="button" class="item${sel ? ' selected' : ''}" data-item="${it.id}" data-key="item${it.id}" aria-expanded="${sel}" style="--rc:${r.color}">` +
      `<span class="swatch" style="background:${esc(it.color)}"></span>` +
      `<span class="iname">${it.isNew ? '<i class="new">nouveau</i> ' : ''}${lock}${esc(it.name)}</span>` +
      `<span class="imeta">${SLOT_LABEL[it.slot]} · ${r.name} · niv. ${it.ilvl}</span>${delta}</button>`;
    if (sel) {
      html +=
        `<div class="idetail" style="--rc:${r.color}"><p class="idesc">« ${esc(it.desc)} »</p>` +
        (builds ? `<p class="iwarn">${LOCK} Retenu par ${builds.map((n) => `« ${esc(n)} »`).join(', ')} : jamais vendu en lot.</p>` : '') +
        '<ul>' +
        it.affixes.map((a, i) => `<li${i === 0 ? ' class="main"' : ''}><span>${AFFIX_LABEL[a.k]}</span><b>${affixText(a)}</b></li>`).join('') +
        '</ul><div class="iact">' +
        (equipped ? '' : `<button type="button" class="ibtn primary" data-equip="${it.id}" data-key="equip${it.id}">Équiper</button>`) +
        (equipped ? '' : `<button type="button" class="ibtn${this.armed === it.id ? ' primary' : ''}" data-sell="${it.id}" data-key="sell${it.id}">${this.armed === it.id ? 'Confirmer la vente' : 'Vendre'} <i class="coin"></i>${fmt(this.hooks.price(it))}</button>`) +
        '</div></div>';
    }
    return html;
  }

  private render(items: Item[], eq: Partial<Record<GearSlot, number>>): string {
    const out: string[] = ['<p class="cp-title">Porté</p><div class="worn">'];
    const wornIds = new Set(Object.values(eq));
    for (const slot of SLOTS) {
      const it = items.find((x) => x.id === eq[slot]);
      out.push(it ? this.row(it, true) : `<div class="item empty"><span class="iname">${SLOT_LABEL[slot]} de base</span><span class="imeta">Rien de spécial. Comme le menu enfant.</span></div>`);
    }
    out.push('</div>');
    const bag = items.filter((x) => !wornIds.has(x.id)).sort((a, b) => this.hooks.delta(b) - this.hooks.delta(a));
    out.push(
      `<p class="cp-title">Inventaire <small>${bag.length} / ${INVENTORY_SIZE}</small></p>` +
        '<div class="iact top"><button type="button" class="ibtn" data-best="1" data-key="best">Équiper le meilleur</button>' +
        '<button type="button" class="ibtn" data-commons="1" data-key="commons">Vendre les communs</button></div>',
    );
    out.push('<div class="bag">');
    out.push(bag.length ? bag.map((it) => this.row(it, false)).join('') : '<p class="cp-hint">Vide. Les caïds lâchent toujours quelque chose ; les autres, parfois.</p>');
    out.push('</div>');
    return out.join('');
  }

  private onClick(e: MouseEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.item) {
      const id = Number(t.dataset.item);
      this.armed = null;
      this.selected = this.selected === id ? null : id;
    } else if (t.dataset.equip) {
      this.hooks.equip(Number(t.dataset.equip));
      this.selected = null;
    } else if (t.dataset.sell) {
      const id = Number(t.dataset.sell);
      // Un objet retenu par un build se vend en deux temps.
      if (this.hooks.locked().has(id) && this.armed !== id) this.armed = id;
      else {
        this.armed = null;
        this.hooks.sell(id);
        this.selected = null;
      }
    } else if (t.dataset.best) {
      this.hooks.equipBest();
    } else if (t.dataset.commons) {
      this.hooks.sellCommons();
    }
    this.refresh(true);
  }
}
