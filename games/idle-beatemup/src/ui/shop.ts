// Panneau des améliorations : une ligne par amélioration, toute la ligne est le
// bouton d'achat (grande cible tactile). Achat ×1, ×10 ou Max.

import { PORTRAIT_GASPARD, PORTRAIT_IRIS } from './iris-icons';
import { UPGRADES, affordable, priceOf, fmt, type Levels, type UpgradeId } from '../game/economy';

export type BuyMode = 1 | 10 | 'max';

interface Row {
  id: UpgradeId;
  btn: HTMLButtonElement;
  lvl: HTMLElement;
  eff: HTMLElement;
  cost: HTMLElement;
}

export class Shop {
  private rows: Row[] = [];
  mode: BuyMode = 1;
  private modeBtn: HTMLButtonElement;
  /** Téléphone : ×1, ×10 et Max côte à côte, dans la rangée du haut du tiroir. */
  private qty: HTMLButtonElement[] = [];

  constructor(
    readonly root: HTMLElement,
    private getCoins: () => number,
    private getLevels: () => Levels,
    private onBuy: (id: UpgradeId, n: number, price: number) => void,
  ) {
    const list = root.querySelector<HTMLElement>('.shop-list')!;
    this.modeBtn = root.querySelector<HTMLButtonElement>('.shop-mode')!;
    this.modeBtn.addEventListener('click', () => this.cycleMode());
    const toggle = root.querySelector<HTMLButtonElement>('.shop-toggle');
    toggle?.addEventListener('click', () => {
      const open = root.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    this.buildHead();
    UPGRADES.forEach((u, i) => {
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
   * Rangée du haut du tiroir (téléphone seulement, voir tel-panneaux.css) : titre de l'écran,
   * choix du héros pour Améliorer et Équipement (masqué tant qu'il n'y a qu'un héros à
   * montrer : retirer `hidden` et écouter `[data-pick]` suffira), et la quantité.
   */
  private buildHead(): void {
    const head = document.createElement('div');
    head.className = 'tp-head';
    head.innerHTML =
      '<h2 data-for="up">Améliorer</h2><h2 data-for="combo">Combos</h2><h2 data-for="gear">Équipement</h2>' +
      '<div class="hero-pick tp-pick" role="group" aria-label="Quel héros" hidden>' +
      `<button type="button" data-pick="gaspard" aria-pressed="true">${PORTRAIT_GASPARD}<span>Gaspard</span></button>` +
      `<button type="button" data-pick="iris" aria-pressed="false">${PORTRAIT_IRIS}<span>Iris</span></button></div>` +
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

  private want(): number {
    return this.mode === 'max' ? Infinity : this.mode;
  }

  private buy(id: UpgradeId): void {
    const lvl = this.getLevels()[id];
    const { n, price } = affordable(id, lvl, this.getCoins(), this.want());
    if (n <= 0) return;
    // ×10 : tout ou rien (sauf si le plafond de l'amélioration est plus proche).
    const u = UPGRADES.find((x) => x.id === id)!;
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
      const u = UPGRADES.find((x) => x.id === r.id)!;
      const lvl = levels[r.id];
      const maxed = u.max !== undefined && lvl >= u.max;
      const can = affordable(r.id, lvl, coins, this.want());
      // En mode Max sans les moyens, on affiche le prix du prochain niveau.
      const n = this.mode === 'max' ? Math.max(1, can.n) : (this.mode as number);
      const price = this.mode === 'max' && can.n > 0 ? can.price : priceOf(r.id, lvl, n);
      const shownN = maxed ? 0 : u.max !== undefined ? Math.min(n, u.max - lvl) : n;
      r.lvl.textContent = maxed ? 'MAX' : `niv. ${lvl}`;
      r.eff.textContent = (maxed ? u.show(lvl) : `${u.show(lvl)} → ${u.show(lvl + shownN).replace(/^[^0-9×]*/, '')}`) + (u.unit ?? '');
      r.cost.innerHTML = maxed ? '—' : `<i class="coin"></i>${fmt(price)}${shownN > 1 ? ` <small>(×${shownN})</small>` : ''}`;
      const ok = !maxed && can.n > 0 && (this.mode === 'max' || can.n >= Math.min(n, shownN));
      r.btn.classList.toggle('can', ok);
      r.btn.setAttribute('aria-disabled', String(!ok));
      r.btn.setAttribute('aria-label', `${u.name}, niveau ${lvl}. ${r.eff.textContent}. Prix ${fmt(price)} pièces.`);
    }
  }
}
