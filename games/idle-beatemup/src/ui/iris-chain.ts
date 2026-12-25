// Éditeur de la chaîne de sauces, dans le style de l'éditeur de combos (combos.ts) :
// toucher un emplacement puis une sauce, ou glisser une sauce (ou un emplacement,
// pour échanger). Souris, doigt, clavier (tout est bouton ; ← → déplacent
// l'emplacement qui a le focus) et manette. Entre deux sauces voisines, la réaction
// qu'elles donnent et son sens : plein effet dans le bon ordre, moitié à l'envers.
//
// MODE D'EMPLOI (branchement)
//   const editor = new SauceChainEditor(el, {
//     get: () => ({ chain, slots, known, mastery, talents }),
//     setChain: (c) => { … },           // puis le composant se redessine seul
//   });
//   editor.refresh();                   // à l'ouverture, et quand l'état change
// Le conteneur défile lui-même ; styles : ui/iris.css (importé ici).

import './iris.css';
import { MAX_CHAIN, REACTIONS, SAUCES, SAUCE_IDS, reactionFor, sauceLevel, type SauceId, type SauceMasteryXp } from '../game/sauces';
import { SITUATIONS, recommendSauces, type IrisSituation } from '../game/iris';
import type { IrisTalentId } from '../game/talents-iris';
import { formeIcon, sauceIcon } from './iris-icons';
import { formeBadge, formeCard } from './iris-formes';
import type { Formes } from '../game/formes';
import type { Larder } from '../game/ingredients';
import { estTel } from './tel';
import { DragTel } from './drag-tel';
import { fmt } from '../game/economy';

export interface SauceChainState {
  chain: SauceId[];
  slots: number;
  known: SauceId[];
  mastery: SauceMasteryXp;
  talents?: IrisTalentId[];
  /** Emplacement à acheter, montré dans la grille sur téléphone. */
  next?: { n: number; price: number; can: boolean } | null;
  /** Secondes formes (game/formes.ts) : choisies, cuisinées, fiches reçues. */
  form?: Formes;
  forms2?: readonly SauceId[];
  sheets2?: readonly SauceId[];
  ingredients?: Larder;
}

export interface SauceChainHooks {
  get: () => SauceChainState;
  setChain: (chain: SauceId[]) => void;
  buy?: () => void;
  choose?: (id: SauceId, forme: 1 | 2) => void;
  cookForme?: (id: SauceId) => void;
  /** Pose des formes sans sauvegarder : un `setChain` suit toujours. */
  setForms?: (formes: FormChoice) => void;
}

/** La forme voulue, sauce par sauce. */
export type FormChoice = Partial<Record<SauceId, 1 | 2>>;

/** Le flacon pour le tir de base, le dessin de la trajectoire pour la seconde forme. */
const tirIcon = (s: SauceId, forme: 1 | 2): string => (forme === 2 ? formeIcon(s) : sauceIcon(s));

type DragSrc = { sauce: SauceId; from: number | null };

export class SauceChainEditor {
  private selected: number | null = null;
  private note = '';
  private undo: { chain: SauceId[]; formes: FormChoice } | null = null;
  private drag: { src: DragSrc; ghost: HTMLElement | null; x0: number; y0: number; id: number } | null = null;
  private suppressClick = false;
  private tel: DragTel;

  constructor(
    private root: HTMLElement,
    private hooks: SauceChainHooks,
  ) {
    root.classList.add('ir-chain');
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('keydown', (e) => this.onKey(e));
    root.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.endDrag);
    this.tel = new DragTel(root, '.ir-slot[data-slot]');
  }

  dispose(): void {
    this.endDrag();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('pointercancel', this.endDrag);
    this.root.innerHTML = '';
  }

  refresh(): void {
    if (this.drag?.ghost) return;
    const st = this.hooks.get();
    const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const scroll = this.root.scrollTop;
    this.root.innerHTML = this.render(st);
    this.root.scrollTop = scroll;
    if (focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }

  /** La liaison entre deux sauces qui se suivent. */
  private link(a: SauceId, b: SauceId, wrap: boolean): string {
    const r = a === b ? null : reactionFor(a, b);
    const arrow = `<span class="larr">${wrap ? '↺' : '↓'}</span>`;
    if (!r) return `<li class="ir-link">${arrow} <span>${wrap ? 'retour au début' : 'pas de réaction'}</span></li>`;
    const def = REACTIONS[r.id];
    const sens = `${SAUCES[def.first].name.split(' ')[0]} → ${SAUCES[def.second].name.split(' ')[0]}`;
    return (
      `<li class="ir-link react${r.full ? '' : ' half'}" style="--rc:${def.color}" title="${def.effect}">${arrow} <b>${def.name}</b> ` +
      `<em>${r.full ? 'plein effet' : `à l’envers : moitié (idéal : ${sens})`}</em></li>`
    );
  }

  private render(st: SauceChainState): string {
    const out = ['<p class="ir-title">Chaîne de sauces <small>tirée en boucle, sans doublon</small></p><ol class="ir-slots">'];
    for (let i = 0; i < st.slots; i++) {
      const s = st.chain[i];
      const sel = this.selected === i ? ' selected' : '';
      if (!s) {
        out.push(
          `<li><button type="button" class="ir-slot empty${sel}" data-slot="${i}" data-key="slot${i}" aria-pressed="${this.selected === i}">` +
            `<span class="ir-n">${i + 1}</span><span class="ir-txt"><b><span class="long">Emplacement </span>libre</b><small>touche une sauce</small></span></button></li>`,
        );
        continue;
      }
      const d = SAUCES[s];
      const after = st.chain.length > 1 ? st.chain[(i + 1) % st.chain.length] : s;
      const near = after === s ? null : reactionFor(s, after);
      const forme = st.form?.[s] ?? 1;
      out.push(
        `<li><button type="button" class="ir-slot${sel}${near ? (near.full ? ' to-react' : ' to-react half') : ''}" style="--sc:${d.color}" data-slot="${i}" data-drag="${s}" data-key="slot${i}" aria-pressed="${this.selected === i}" aria-label="Emplacement ${i + 1} : ${d.name}, forme ${forme}">` +
          `<span class="ir-grip" aria-hidden="true">⠿</span><span class="ir-n">${i + 1}</span>${tirIcon(s, forme)}${formeBadge(forme)}<span class="ir-txt"><b>${d.name.replace(' au bicarbonate', '<span class="long"> au bicarbonate</span>')}</b><small>${d.effectName} · M${sauceLevel(st.mastery, s)}</small></span></button></li>`,
      );
      if (st.chain.length > 1) {
        const wrap = i === st.chain.length - 1;
        out.push(this.link(s, st.chain[(i + 1) % st.chain.length], wrap).replace('<li ', `<li data-pair="${i + 1}▸${wrap ? 1 : i + 2}" `));
      }
    }
    if (st.next) {
      out.push(
        `<li class="ir-telbuy"><button type="button" class="ir-slot locked${st.next.can ? ' can' : ''}" data-buy data-key="ir-telbuy" aria-disabled="${!st.next.can}" aria-label="Acheter l’emplacement ${st.next.n}">` +
          `<span class="ir-n">${st.next.n}</span><span class="ir-txt"><b><i class="coin"></i>${fmt(st.next.price)}</b><small>acheter</small></span></button></li>`,
      );
    }
    out.push('</ol>');
    const drag = estTel() ? 'maintiens une sauce et glisse-la' : 'glisse une sauce';
    const hint = this.note || (this.selected === null ? `Touche un emplacement, puis une sauce. Ou ${drag} sur un emplacement.` : `Emplacement ${this.selected + 1} : choisis une sauce.`);
    out.push(
      '<p class="ir-title">★ Chaîne recommandée</p><div class="ir-actions">' +
        SITUATIONS.map(([id, label]) => `<button type="button" class="ir-btn reco" data-reco="${id}" data-key="reco-${id}">${label}</button>`).join('') +
        (this.undo ? '<button type="button" class="ir-btn" data-undo data-key="undo">↶ Annuler</button>' : '') +
        (this.selected !== null && st.chain[this.selected] && st.chain.length > 3 ? '<button type="button" class="ir-btn" data-remove data-key="remove">Retirer</button>' : '') +
        `</div><p class="ir-hint" role="status">${hint}</p>`,
    );
    out.push(this.sauces(st));
    return out.join('');
  }

  /** Neuf lignes, une par sauce : la sauce (à poser dans la chaîne) et ses deux formes. */
  private sauces(st: SauceChainState): string {
    const out = [`<p class="ir-title">Sauces <small>${st.known.length} / ${SAUCE_IDS.length} · une forme par sauce</small></p><ul class="ir-shelf">`];
    const i = this.selected;
    const prev = i === null || !st.chain.length ? null : st.chain[(Math.min(i, st.chain.length) - 1 + st.chain.length) % st.chain.length];
    for (const s of SAUCE_IDS) {
      const d = SAUCES[s];
      const known = st.known.includes(s);
      const at = st.chain.indexOf(s);
      const r = prev && prev !== s && known ? reactionFor(prev, s) : null;
      const head = `${sauceIcon(s)}<span class="ir-txt"><b>${d.name}${at >= 0 ? ` <em>en place ${at + 1}</em>` : ''}</b><small>${d.effectName}${known ? ` · M${sauceLevel(st.mastery, s)}` : ' · sauce à obtenir (Cuisine)'}</small>` +
        (r ? `<span class="ir-after">✦ ${REACTIONS[r.id].name}${r.full ? '' : ' (moitié)'}</span>` : '') +
        '</span>';
      out.push(
        `<li class="ir-ligne${known ? '' : ' absente'}" style="--sc:${d.color}">` +
          (known
            ? `<button type="button" class="ir-card${at >= 0 ? ' used' : ''}" data-sauce="${s}" data-drag="${s}" data-key="sauce-${s}" title="${d.effect}" aria-label="Poser la sauce ${d.name} dans la chaîne"><span class="ir-grip" aria-hidden="true">⠿</span>${head}</button>`
            : `<div class="ir-card off">${head}</div>`) +
          `<div class="ir-duo" role="group" aria-label="Forme de la sauce ${d.name}">${formeCard(st, s, 1)}${formeCard(st, s, 2)}</div></li>`,
      );
    }
    out.push('</ul>');
    return out.join('');
  }

  private set(chain: SauceId[]): void {
    this.hooks.setChain(chain.slice(0, MAX_CHAIN));
  }

  /** Pose une sauce ; déjà présente ailleurs, les deux emplacements sont échangés. */
  private place(i: number, s: SauceId): void {
    const chain = [...this.hooks.get().chain];
    const j = chain.indexOf(s);
    const k = Math.min(i, chain.length);
    this.note = '';
    if (j >= 0) {
      if (k >= chain.length) return;
      if (j !== k) this.note = 'Une seule bouteille de chaque : les deux emplacements sont échangés.';
      chain[j] = chain[k];
    }
    chain[k] = s;
    this.set(chain);
  }

  private onClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t)) return;
    const st = this.hooks.get();
    const d = t.dataset;
    if (d.cookforme) {
      this.hooks.cookForme?.(d.cookforme as SauceId);
    } else if (d.forme) {
      const s = d.de as SauceId;
      this.hooks.choose?.(s, d.forme === '2' ? 2 : 1);
      // Un emplacement choisi : la forme touchée y est aussi posée.
      if (this.selected !== null) {
        this.place(this.selected, s);
        this.selected = (Math.min(this.selected, st.chain.length) + 1) % st.slots;
      }
    } else if (d.buy !== undefined) {
      this.hooks.buy?.();
    } else if (d.slot !== undefined) {
      const i = Number(d.slot);
      this.note = '';
      this.selected = this.selected === i ? null : i;
    } else if (d.sauce) {
      const s = d.sauce as SauceId;
      const at = st.chain.indexOf(s);
      if (this.selected === null && at >= 0) {
        this.selected = at;
        this.note = `Déjà en place ${at + 1}. Choisis une autre sauce, ou glisse-la ailleurs.`;
      } else {
        const i = this.selected ?? (st.chain.length < st.slots ? st.chain.length : 0);
        this.place(i, s);
        this.selected = this.selected === null ? null : (Math.min(i, st.chain.length) + 1) % st.slots;
      }
    } else if (d.reco) {
      const mode = d.reco as IrisSituation;
      const name = SITUATIONS.find((x) => x[0] === mode)![1].toLowerCase();
      const cooked = [...(st.forms2 ?? [])];
      const r = recommendSauces(st.known, st.slots, st.mastery, st.chain, st.talents ?? [], { cooked, current: st.form ?? {} }, mode);
      this.selected = null;
      if (r.chain.join() === st.chain.join() && !r.formsChanged) this.note = `C’est déjà la meilleure chaîne « ${name} ». « Je l’ai vérifié trois fois ! »`;
      else {
        this.undo = { chain: [...st.chain], formes: Object.fromEntries(cooked.map((s) => [s, st.form?.[s] ?? 1])) };
        this.hooks.setForms?.(Object.fromEntries(r.chain.filter((s) => cooked.includes(s)).map((s) => [s, r.forms[s] ? 2 : 1])));
        this.set(r.chain);
        const two = Object.keys(r.forms).length;
        this.note = `Chaîne « ${name} » : ${r.full} réaction(s) à plein effet par boucle${two ? `, ${two} seconde${two > 1 ? 's' : ''} forme${two > 1 ? 's' : ''}` : ''}. « Scientifiquement prouvé ! »`;
      }
    } else if (d.undo !== undefined) {
      if (this.undo) {
        this.hooks.setForms?.(this.undo.formes);
        this.set(this.undo.chain);
      }
      this.undo = null;
      this.note = 'Chaîne précédente remise en place.';
    } else if (d.remove !== undefined && this.selected !== null) {
      this.set(st.chain.filter((_, i) => i !== this.selected));
      this.selected = null;
      this.note = '';
    }
    this.refresh();
  }

  private onKey(e: KeyboardEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!t || !dir) return;
    const chain = [...this.hooks.get().chain];
    const i = Number(t.dataset.slot);
    const j = i + dir;
    if (!chain[i] || !chain[j]) return;
    e.preventDefault();
    e.stopPropagation();
    [chain[i], chain[j]] = [chain[j], chain[i]];
    this.set(chain);
    this.selected = null;
    this.refresh();
    this.root.querySelector<HTMLElement>(`[data-key="slot${j}"]`)?.focus();
  }

  private onDown(e: PointerEvent): void {
    if (e.button > 0) return;
    const el = e.target as HTMLElement;
    const t = el.closest<HTMLElement>('[data-drag]');
    // Au doigt, on ne glisse que depuis la poignée : le reste fait défiler.
    const hold = e.pointerType === 'touch' && estTel();
    if (!t || (e.pointerType === 'touch' && !hold && !el.closest('.ir-grip'))) return;
    const from = t.dataset.slot === undefined ? null : Number(t.dataset.slot);
    this.drag = { src: { sauce: t.dataset.drag as SauceId, from }, ghost: null, x0: e.clientX, y0: e.clientY, id: e.pointerId };
    if (hold) {
      this.tel.press(
        e,
        () => this.drag && this.lift(this.drag, e.clientX, e.clientY),
        () => (this.drag = null),
      );
    }
  }

  private lift(d: NonNullable<SauceChainEditor['drag']>, x: number, y: number): void {
    d.ghost = document.createElement('div');
    d.ghost.className = 'ir-ghost';
    d.ghost.innerHTML = `${tirIcon(d.src.sauce, this.hooks.get().form?.[d.src.sauce] ?? 1)}<b>${SAUCES[d.src.sauce].name}</b>`;
    d.ghost.style.transform = `translate(${x}px, ${y}px)`;
    document.body.appendChild(d.ghost);
  }

  private onMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (this.tel.waiting) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      this.lift(d, e.clientX, e.clientY);
    }
    if (!d.ghost) return;
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    if (!this.tel.follow(e)) {
      const r = this.root.getBoundingClientRect();
      if (e.clientY < r.top + 40) this.root.scrollTop -= 14;
      else if (e.clientY > r.bottom - 40) this.root.scrollTop += 14;
    }
    for (const s of this.root.querySelectorAll('.over')) s.classList.remove('over');
    this.slotAt(e.clientX, e.clientY)?.classList.add('over');
  };

  private onUp = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dragged = !!d.ghost;
    const slot = dragged ? this.slotAt(e.clientX, e.clientY) : null;
    this.endDrag();
    if (!dragged) return;
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false), 50);
    if (slot) {
      this.place(Number(slot.dataset.slot), d.src.sauce);
      this.selected = null;
    }
    this.refresh();
  };

  private endDrag = (): void => {
    this.tel?.stop();
    this.drag?.ghost?.remove();
    this.drag = null;
    for (const s of this.root.querySelectorAll('.over')) s.classList.remove('over');
  };

  private slotAt(x: number, y: number): HTMLElement | null {
    const s = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('.ir-slot[data-slot]');
    return s && this.root.contains(s) ? s : null;
  }
}
