// Éditeur de combos : la chaîne (3 à 6 emplacements) que Gaspard joue en boucle,
// les coups connus, les recettes-coups à cuisiner et le garde-manger.
// Deux façons de construire : toucher un emplacement puis un coup, ou glisser un
// coup (ou un emplacement, pour échanger) sur un emplacement. Souris, doigt,
// clavier et manette (tout est bouton).

import { MOVES, RECIPES, SLOT_COSTS, MAX_SLOTS, synergyFor, type AttackMove, type Recipe } from '../game/moves';
import { ingredientName } from '../game/waves';
import { fmt } from '../game/economy';

export interface ComboState {
  chain: AttackMove[];
  slots: number;
  moves: AttackMove[];
  ingredients: Record<string, number>;
  coins: number;
}

export interface ComboHooks {
  get: () => ComboState;
  setChain: (chain: AttackMove[]) => void;
  cook: (r: Recipe) => void;
  buySlot: (price: number) => void;
}

type DragSrc = { kind: 'move'; move: AttackMove } | { kind: 'slot'; i: number };

const TAG_LABEL: Record<string, string> = { lourd: 'lourd', rapide: 'rapide', corps: 'corps', projection: 'projection', charge: 'charge' };

export class ComboEditor {
  private selected: number | null = null;
  private sig = '';
  private drag: { src: DragSrc; ghost: HTMLElement | null; x0: number; y0: number; id: number } | null = null;
  private suppressClick = false;

  constructor(
    private root: HTMLElement,
    private hooks: ComboHooks,
  ) {
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', () => this.endDrag());
  }

  /** Reconstruit le panneau si quelque chose a changé. */
  refresh(force = false): void {
    if (this.drag?.ghost) return;
    const st = this.hooks.get();
    const nextSlotPrice = SLOT_COSTS[st.slots - 3];
    const sig = JSON.stringify([st.chain, st.slots, st.moves, st.ingredients, this.selected, nextSlotPrice !== undefined && st.coins >= nextSlotPrice]);
    if (!force && sig === this.sig) return;
    this.sig = sig;
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.key;
    this.root.innerHTML = this.render(st);
    if (focusKey) this.root.querySelector<HTMLElement>(`[data-key="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  private render(st: ComboState): string {
    const out: string[] = [];
    out.push('<p class="cp-title">Chaîne de combo <small>jouée en boucle</small></p><ol class="chain">');
    st.chain.forEach((m, i) => {
      const mv = MOVES[m];
      const sel = this.selected === i ? ' selected' : '';
      out.push(
        `<li><button type="button" class="slot${sel}" data-slot="${i}" data-drag="slot" data-key="slot${i}" aria-pressed="${this.selected === i}">` +
          `<span class="grip" aria-hidden="true">⠿</span><span class="slot-n">${i + 1}</span><b>${mv.name}</b><span class="tags">${mv.tags.map((t) => TAG_LABEL[t]).join(' · ')}</span></button></li>`,
      );
      const next = st.chain[(i + 1) % st.chain.length];
      const syn = synergyFor(m, next);
      const wrap = i === st.chain.length - 1;
      out.push(
        `<li class="link${syn ? ' syn' : ''}" aria-hidden="${!syn}">${wrap ? '↺' : '↓'} ${syn ? `${syn.name} ×${syn.mult}${syn.crit ? ' + critique' : ''}` : wrap ? 'retour au début' : ''}</li>`,
      );
    });
    if (st.slots < MAX_SLOTS) {
      const price = SLOT_COSTS[st.slots - 3];
      const can = st.coins >= price;
      out.push(
        `<li><button type="button" class="slot locked${can ? ' can' : ''}" data-buyslot="${price}" data-key="buyslot" aria-disabled="${!can}">` +
          `<span class="slot-n">${st.slots + 1}</span><b>Nouvel emplacement</b><span class="price"><i class="coin"></i>${fmt(price)}</span></button></li>`,
      );
    }
    out.push('</ol>');
    out.push(
      `<p class="cp-hint">${this.selected === null ? 'Touche un emplacement, puis un coup. Ou glisse un coup sur un emplacement.' : `Emplacement ${this.selected + 1} : choisis un coup.`}</p>`,
    );

    out.push('<p class="cp-title">Coups connus</p><div class="moves">');
    for (const m of st.moves) {
      const mv = MOVES[m];
      out.push(
        `<button type="button" class="move-card" data-move="${m}" data-drag="move" data-key="move-${m}" title="${mv.desc}">` +
          `<span class="grip" aria-hidden="true">⠿</span><b>${mv.name}</b><span class="tags">${mv.tags.map((t) => TAG_LABEL[t]).join(' · ')}</span><span class="mdesc">« ${mv.desc} »</span></button>`,
      );
    }
    out.push('</div>');

    const todo = RECIPES.filter((r) => !st.moves.includes(r.move));
    if (todo.length) {
      out.push('<p class="cp-title">Recettes</p><div class="recipes">');
      for (const r of todo) {
        const ok = Object.entries(r.needs).every(([id, n]) => (st.ingredients[id] ?? 0) >= n);
        const needs = Object.entries(r.needs)
          .map(([id, n]) => {
            const have = st.ingredients[id] ?? 0;
            return `<span class="${have >= n ? 'got' : ''}">${ingredientName(id)} ${Math.min(have, n)}/${n}</span>`;
          })
          .join('');
        out.push(
          `<div class="recipe"><b>${MOVES[r.move].name}</b><span class="needs">${needs}</span>` +
            `<button type="button" class="cook${ok ? ' can' : ''}" data-cook="${r.move}" data-key="cook-${r.move}" aria-disabled="${!ok}">Cuisiner</button></div>`,
        );
      }
      out.push('</div>');
    }

    const pantry = Object.entries(st.ingredients).filter(([, n]) => n > 0);
    out.push('<p class="cp-title">Garde-manger</p><div class="pantry">');
    out.push(pantry.length ? pantry.map(([id, n]) => `<span>${ingredientName(id)} <b>${fmt(n)}</b></span>`).join('') : '<span class="empty">Vide. Les ennemis lâchent leurs ingrédients en tombant.</span>');
    out.push('</div>');
    return out.join('');
  }

  // --- Clic / tap ------------------------------------------------------------

  private onClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t)) return;
    const st = this.hooks.get();
    if (t.dataset.slot !== undefined) {
      const i = Number(t.dataset.slot);
      this.selected = this.selected === i ? null : i;
    } else if (t.dataset.move) {
      const i = this.selected ?? 0;
      const chain = [...st.chain];
      chain[i] = t.dataset.move as AttackMove;
      this.hooks.setChain(chain);
      // Enchaîne sur l'emplacement suivant : on compose vite au clavier ou au doigt.
      this.selected = this.selected === null ? null : (i + 1) % chain.length;
    } else if (t.dataset.cook) {
      const r = RECIPES.find((x) => x.move === t.dataset.cook);
      if (r && Object.entries(r.needs).every(([id, n]) => (st.ingredients[id] ?? 0) >= n)) this.hooks.cook(r);
    } else if (t.dataset.buyslot) {
      const price = Number(t.dataset.buyslot);
      if (st.coins >= price) this.hooks.buySlot(price);
    }
    this.refresh(true);
  }

  // --- Glisser-déposer (pointeur : souris et doigt) ----------------------------

  private onDown(e: PointerEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-drag]');
    if (!t || e.button > 0) return;
    // Au doigt, on ne glisse que depuis la poignée : le reste de la carte fait défiler la liste.
    if (e.pointerType === 'touch' && !(e.target as HTMLElement).closest('.grip')) return;
    const src: DragSrc = t.dataset.drag === 'move' ? { kind: 'move', move: t.dataset.move as AttackMove } : { kind: 'slot', i: Number(t.dataset.slot) };
    this.drag = { src, ghost: null, x0: e.clientX, y0: e.clientY, id: e.pointerId };
  }

  private onMove(e: PointerEvent): void {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      d.ghost = document.createElement('div');
      d.ghost.className = 'drag-ghost';
      d.ghost.textContent = d.src.kind === 'move' ? MOVES[d.src.move].name : MOVES[this.hooks.get().chain[d.src.i]].name;
      document.body.appendChild(d.ghost);
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    // Défilement automatique près des bords : la chaîne et les coups ne tiennent pas
    // toujours ensemble à l'écran.
    const r = this.root.getBoundingClientRect();
    if (e.clientY < r.top + 40) this.root.scrollTop -= 14;
    else if (e.clientY > r.bottom - 40) this.root.scrollTop += 14;
    for (const s of this.root.querySelectorAll('.slot.over')) s.classList.remove('over');
    this.slotAt(e.clientX, e.clientY)?.classList.add('over');
  }

  private onUp(e: PointerEvent): void {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (d.ghost) {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false), 50);
      const slot = this.slotAt(e.clientX, e.clientY);
      if (slot && slot.dataset.slot !== undefined) {
        const j = Number(slot.dataset.slot);
        const chain = [...this.hooks.get().chain];
        if (d.src.kind === 'move') chain[j] = d.src.move;
        else [chain[d.src.i], chain[j]] = [chain[j], chain[d.src.i]];
        this.hooks.setChain(chain);
        this.selected = null;
      }
      this.endDrag();
      this.refresh(true);
      return;
    }
    // Simple clic : on laisse l'événement click faire son travail (sans reconstruire avant).
    this.endDrag();
  }

  private endDrag(): void {
    this.drag?.ghost?.remove();
    this.drag = null;
    for (const s of this.root.querySelectorAll('.slot.over')) s.classList.remove('over');
  }

  private slotAt(x: number, y: number): HTMLElement | null {
    const el = document.elementFromPoint(x, y) as HTMLElement | null;
    const s = el?.closest<HTMLElement>('.slot[data-slot]');
    return s && this.root.contains(s) ? s : null;
  }
}
