// Panneau des améliorations : une ligne par amélioration, toute la ligne est le
// bouton d'achat (grande cible tactile). Achat ×1, ×10 ou Max.

import { UPGRADES, affordable, priceOf, fmt, type AnyUpgradeId, type UpgradeDef } from '../game/economy';

export type BuyMode = 1 | 10 | 'max';

interface Row {
  id: AnyUpgradeId;
  btn: HTMLButtonElement;
  lvl: HTMLElement;
  eff: HTMLElement;
  cost: HTMLElement;
}

/** Une amélioration, de l'un ou l'autre héros. */
export type ShopDef = Omit<UpgradeDef, 'id'> & { id: AnyUpgradeId };

export class Shop {
  private rows: Row[] = [];
  mode: BuyMode = 1;
  private modeBtn: HTMLButtonElement;
  /** Téléphone : ×1, ×10 et Max côte à côte, dans la rangée du haut du tiroir. */
  private qty: HTMLButtonElement[] = [];
  private defs: ShopDef[] = [];

  constructor(
    readonly root: HTMLElement,
    private getCoins: () => number,
    private getLevels: () => Partial<Record<AnyUpgradeId, number>>,
    private onBuy: (id: AnyUpgradeId, n: number, price: number) => void,
  ) {
    this.modeBtn = root.querySelector<HTMLButtonElement>('.shop-mode')!;
    this.modeBtn.addEventListener('click', () => this.cycleMode());
    const toggle = root.querySelector<HTMLButtonElement>('.shop-toggle');
    toggle?.addEventListener('click', () => {
      const open = root.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    this.buildHead();
    this.use(UPGRADES);
  }

  /** Change de héros : une ligne par amélioration (touches 1 à 6 dans le même ordre). */
  use(defs: ShopDef[]): void {
    if (defs === this.defs) return;
    this.defs = defs;
    const list = this.root.querySelector<HTMLElement>('.shop-list')!;
    for (const r of this.rows.splice(0)) r.btn.remove();
    defs.forEach((u, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'up';
      btn.title = u.desc;
      btn.innerHTML = `
        <span class="up-top"><b>${u.name}</b><span class="up-key">${i + 1}</span><span class="up-lvl"></span></span>
        <span class="up-desc">« ${u.desc} »</span>
        <span class="up-bottom"><span class="up-eff"></span><span class="up-cost"></span></span>`;
      btn.addEventListener('click', () => this.buy(u.id));
      list.appendChild(btn);
      this.rows.push({
        id: u.id,
        btn,
        lvl: btn.querySelector('.up-lvl')!,
        eff: btn.querySelector('.up-eff')!,
        cost: btn.querySelector('.up-cost')!,
      });
    });
    this.refresh();
  }

  /**
   * Rangée du haut du tiroir (téléphone seulement, voir tel-panneaux.css) : titre de l'écran
   * et quantité. Le choix du héros est `#heroPick` (main.ts), posé par-dessus.
   */
  private buildHead(): void {
    const head = document.createElement('div');
    head.className = 'tp-head';
    head.innerHTML =
      '<h2 data-for="up">Améliorer</h2><h2 data-for="combo">Combos</h2><h2 data-for="gear">Équipement</h2>' +
      '<div class="tp-qty" role="group" aria-label="Quantité achetée">' +
      ([1, 10, 'max'] as const)
        .map((m) => `<button type="button" data-qty="${m}" aria-pressed="${m === this.mode}">${m === 'max' ? 'Max' : `×${m}`}</button>`)
        .join('') +
      '</div>';
    this.root.querySelector('.shop-head')?.appendChild(head);
    this.qty = [...head.querySelectorAll<HTMLButtonElement>('[data-qty]')];
    for (const b of this.qty) b.addEventListener('click', () => this.setMode(b.dataset.qty === 'max' ? 'max' : (Number(b.dataset.qty) as 1 | 10)));
  }

  setMode(mode: BuyMode): void {
    this.mode = mode;
    this.modeBtn.textContent = mode === 'max' ? 'Max' : `×${mode}`;
    for (const b of this.qty) b.setAttribute('aria-pressed', String(b.dataset.qty === String(mode)));
    this.refresh();
  }

  cycleMode(): void {
    this.setMode(this.mode === 1 ? 10 : this.mode === 10 ? 'max' : 1);
  }

  /** Achat par index (touches 1 à 6). */
  buyIndex(i: number): void {
    const r = this.rows[i];
    if (r) this.buy(r.id);
  }

  /** Achat éclair (téléphone) : une amélioration de l'un ou l'autre héros, quel que soit l'écran affiché. */
  buyId(id: AnyUpgradeId, defs: ShopDef[]): void {
    const shown = this.defs;
    this.use(defs);
    this.buy(id);
    this.use(shown);
  }

  private want(): number {
    return this.mode === 'max' ? Infinity : this.mode;
  }

  private buy(id: AnyUpgradeId): void {
    const lvl = this.getLevels()[id] ?? 0;
    const { n, price } = affordable(id, lvl, this.getCoins(), this.want());
    if (n <= 0) return;
    // ×10 : tout ou rien (sauf si le plafond de l'amélioration est plus proche).
    const u = this.defs.find((x) => x.id === id)!;
    const room = u.max === undefined ? Infinity : u.max - lvl;
    if (this.mode !== 'max' && n < Math.min(this.mode, room)) return;
    this.onBuy(id, n, price);
    const row = this.rows.find((r) => r.id === id);
    if (row) {
      row.btn.classList.remove('bought');
      void row.btn.offsetWidth;
      row.btn.classList.add('bought');
    }
    this.refresh();
  }

  refresh(): void {
    const coins = this.getCoins();
    const levels = this.getLevels();
    for (const r of this.rows) {
      const u = this.defs.find((x) => x.id === r.id)!;
      const lvl = levels[r.id] ?? 0;
      const maxed = u.max !== undefined && lvl >= u.max;
      const can = affordable(r.id, lvl, coins, this.want());
      // En mode Max sans les moyens, on affiche le prix du prochain niveau.
      const n = this.mode === 'max' ? Math.max(1, can.n) : (this.mode as number);
      const price = this.mode === 'max' && can.n > 0 ? can.price : priceOf(r.id, lvl, n);
      const shownN = maxed ? 0 : u.max !== undefined ? Math.min(n, u.max - lvl) : n;
      r.lvl.textContent = maxed ? 'MAX' : `niv. ${lvl}`;
      const now = u.show(lvl);
      const next = u.show(lvl + shownN);
      // Deux valeurs qui s'écrivent pareil : on donne le gain, sinon la carte semble ne rien faire.
      const after = next === now && u.gain ? u.gain(lvl, shownN) : next.replace(/^[^0-9×+−]*/, '');
      r.eff.textContent = maxed ? now + (u.unit ?? '') : next === now && u.gain ? `${now}${u.unit ?? ''} (${after})` : `${now} → ${after}${u.unit ?? ''}`;
      r.cost.innerHTML = maxed ? '—' : `<i class="coin"></i>${fmt(price)}${shownN > 1 ? ` <small>(×${shownN})</small>` : ''}`;
      const ok = !maxed && can.n > 0 && (this.mode === 'max' || can.n >= Math.min(n, shownN));
      r.btn.classList.toggle('can', ok);
      r.btn.setAttribute('aria-disabled', String(!ok));
      r.btn.setAttribute('aria-label', `${u.name}, niveau ${lvl}. ${r.eff.textContent}. Prix ${fmt(price)} pièces.`);
    }
  }
}
