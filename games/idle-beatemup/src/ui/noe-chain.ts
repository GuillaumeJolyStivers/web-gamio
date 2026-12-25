// L'éditeur de gestes de Noé, dans le HUD (Combos) comme au Vestiaire : la chaîne en ruban
// de dominos, les gestes rangés par couteau de départ, la cuisine sur le garde-manger
// commun, la chaîne recommandée, la consigne de saut, et ses builds enregistrés.
// Souris, doigt, clavier (tout est bouton ; ← → déplacent le domino qui a le focus) et
// manette, comme les combos de Gaspard.
//
// MODE D'EMPLOI
//   const panel = new NoePanel(el, { save, persist, blip, toast });
//   panel.refresh();        // à l'ouverture, et quand l'état change
//   noeBuildsHtml(save(), armed, compare) puis noeBuildClick(save(), bouton.dataset, state, toast)

import './noe-chain.css';
import type { SaveData } from '../core/save';
import { canAfford } from '../game/collection';
import { CAID_NAMES } from '../content/cosmetics';
import { fmt } from '../game/economy';
import { SLOT_LABEL, NOE_SLOTS } from '../game/gear';
import { GESTE_NOE, GESTES_NOE, type GesteDef } from '../game/gestes';
import { ING_COLOR, ING_NAME, ING_TYPES, type IngType } from '../game/ingredients';
import { MAX_LEVEL, PERK_LEVELS, masteryOf } from '../game/mastery';
import { CONSIGNES, type Consigne, type Famille } from '../game/noe-contrat';
import { SITUATIONS, links, recommendNoe, type NoeSituation } from '../game/noe-recommend';
import { buyNoeSlot, cookGeste, gesteTodo, noeResolve, noeSlotPrice, noeSnapshot, placeGeste } from '../game/noe-shop';
import { BUILD_NAME_MAX, type NoeBuild } from '../game/profile';
import { NOE_TALENT_BY_ID } from '../game/talents-noe';
import { REGIONS } from '../game/waves';
import { DragTel } from './drag-tel';
import { FAMILLES, FAMILLE_NOM, LOCK_ICON, domino, knifeIcon } from './noe-icons';
import { estTel } from './tel';

export interface NoePanelHooks {
  save: () => SaveData;
  /** La chaîne, la consigne, les pièces ou le garde-manger ont changé. */
  persist: () => void;
  blip: (pitch?: number) => void;
  toast: (text: string) => void;
}

const CONSIGNE_NOM: Record<Consigne, string> = { tireurs: 'Les tireurs', soutiens: 'Les soutiens', caid: 'Le caïd', gaspard: 'La cible de Gaspard' };
const PERKS = ['+1 cible', '+1 cran de Paré', 'dégâts +10 %'];

type Filtre = 'raccorde' | 'pare' | 'arriere' | 'melee' | 'maitrise';
const FILTRES: [Filtre, string][] = [['raccorde', '⇄ Raccorde'], ['pare', 'Paré'], ['arriere', 'Ligne arrière'], ['melee', 'Mêlée'], ['maitrise', 'Maîtrise']];
const PASSE: Partial<Record<Filtre, (g: GesteDef) => boolean>> = {
  pare: (g) => !!(g.fx.pare || g.fx.pareEvery || g.fx.careCrit || g.fx.nextPare || g.fx.pareGreedy || g.fx.finisher || g.fx.rip),
  arriere: (g) => !!(g.fx.reach2 || g.fx.bonus?.roles.some((r) => r === 'tireur' || r === 'soutien')),
  melee: (g) => g.targets >= 3,
};

const num = (n: number, d = 2) => n.toFixed(d).replace('.', ',');
const pct = (n: number) => `${Math.round(n * 100)} %`;
const total = (g: GesteDef) => `${g.hits} coups · ${num(g.hits * g.dmg)} · ${g.targets} cible${g.targets > 1 ? 's' : ''}`;

/** Ce que le geste fait en plus de couper, en clair. */
export function effect(g: GesteDef): string {
  const x = g.fx;
  const out: string[] = [];
  const roles: Record<string, string> = { tireur: 'tireurs', caid: 'caïds', costaud: 'costauds', soutien: 'soutiens' };
  if (x.pare) out.push(`+${x.pare} Paré`);
  if (x.pareEvery) out.push(`+1 Paré tous les ${x.pareEvery} coups`);
  if (x.careCrit) out.push('chaque critique pose +1 Paré');
  if (x.nextPare) out.push(`les ${x.nextPare} gestes suivants posent +1 Paré`);
  if (x.shell) out.push(`ôte ${x.shell} cran${x.shell > 1 ? 's' : ''} de carapace`);
  if (x.rip) out.push(`ôte toute la carapace si Paré ≥ ${x.rip.need}, sinon +${x.rip.else} Paré`);
  if (x.bonus) out.push(`+${pct(x.bonus.mul - 1)} sur ${x.bonus.roles.map((r) => roles[r] ?? r).join(' et ')}`);
  if (x.critLast) out.push('le dernier coup est critique');
  if (x.critPlus) out.push(`critique +${pct(x.critPlus)}`);
  if (x.guardCut) out.push(`garde −${pct(1 - x.guardCut.keep)} ${x.guardCut.s} s`);
  if (x.ignoreGuard) out.push('ignore la garde');
  if (x.ignoreShield) out.push('ignore les boucliers');
  if (x.weaken) out.push(`−${pct(x.weaken.k)} d’attaque ${x.weaken.s} s`);
  if (x.untouchable) out.push('intouchable');
  if (x.finisher) out.push(`+${pct(x.finisher.per)} par cran, puis +${x.finisher.then} Paré`);
  if (x.appuiTargets) out.push(`${x.appuiTargets} touchés : 1 appui rendu`);
  if (x.appuiCrans) out.push(`à ${x.appuiCrans} crans : 1 appui rendu`);
  if (x.stun) out.push(`étourdit ${num(x.stun, 1)} s`);
  if (x.cutLinks) out.push('coupe les liens de nouilles');
  if (x.snuff) out.push('éteint une mèche');
  if (x.reach2) out.push('atteint le second rang');
  if (x.noRegrow) out.push(`les crans ne repoussent plus ${x.noRegrow} s`);
  if (x.mark) out.push(`cible marquée ${x.mark} s`);
  if (x.blind) out.push('aveugle : le prochain coup rate');
  if (x.splash) out.push('les K.O. éclaboussent les voisins');
  if (x.below) out.push(`+${pct(x.below.mul - 1)} sous ${x.below.n} crans`);
  if (x.noHeal) out.push(`plus de soins ${x.noHeal} s`);
  if (x.pareGreedy) out.push(`+${x.pareGreedy} Paré sur un soignant ou un cupide`);
  if (x.critVuln) out.push(`critiques sur elle +${pct(x.critVuln.mul - 1)} ${x.critVuln.s} s`);
  if (x.spread) out.push('coups répartis');
  if (x.hasteAppui) out.push(`appui avancé de ${x.hasteAppui} s`);
  if (x.irisBonus) out.push(`réactions d’Iris +${pct(x.irisBonus.mul - 1)}`);
  if (x.inherit) out.push('à sa mort, les crans passent au voisin');
  const t = out.join(', ');
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/** Où tombe la fiche d'un geste. */
export function where(g: GesteDef): string {
  if (!g.sheet) return 'Offert à son arrivée';
  const { caid, version } = g.sheet;
  const region = REGIONS.find((r) => r.families.some((f) => f.roster.caid.id === caid));
  const name = CAID_NAMES[caid] ?? region?.families.find((f) => f.roster.caid.id === caid)?.roster.caid.name ?? caid;
  return `Vaincre ${name} (${region?.short ?? '?'} V${version}${version < 3 ? ' ou plus' : ''})`;
}

type DragSrc = { id: string; from: number | null };

export class NoePanel {
  private view: 'chain' | 'kitchen' = 'chain';
  private selected: number | null = null;
  private tab: Famille | null = null;
  private filters = new Set<Filtre>();
  private note = '';
  private undo: { from: string[]; to: string } | null = null;
  private sig = '';
  private drag: { src: DragSrc; ghost: HTMLElement | null; x0: number; y0: number; id: number } | null = null;
  private pressing = false;
  private suppressClick = false;
  private tel: DragTel;

  constructor(
    private root: HTMLElement,
    private hooks: NoePanelHooks,
  ) {
    root.classList.add('nc');
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('keydown', (e) => this.onKey(e));
    root.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    window.addEventListener('pointercancel', this.endDrag);
    this.tel = new DragTel(root, '.nc-dom[data-slot]');
  }

  private get p() {
    return this.hooks.save().heroes.noe;
  }

  /** Reconstruit si la structure a changé ; l'expérience, elle, monte sans cesse en combat. */
  refresh(force = false): void {
    if (this.drag?.ghost || (this.pressing && !force)) return;
    const s = this.hooks.save();
    const p = s.heroes.noe;
    const price = noeSlotPrice(s);
    const sig = JSON.stringify([
      estTel(), this.view, this.selected, this.tab, [...this.filters], this.note, p.chain, p.slots, p.gestes, p.sheets, p.consigne,
      price !== undefined && s.coins >= price, p.gestes.map((id) => masteryOf(p.mastery[id] ?? 0).level),
      gesteTodo(s).map((id) => canAfford(s.ingredients, GESTE_NOE[id].needs!)),
    ]);
    if (force || sig !== this.sig) {
      this.sig = sig;
      const focus = this.root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
      const box = this.scroller();
      const top = box?.scrollTop ?? 0;
      this.root.innerHTML = this.render(s);
      if (box) box.scrollTop = top;
      if (focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    }
    this.patch(s);
  }

  private scroller(): HTMLElement | null {
    let box: HTMLElement | null = this.root;
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    return box;
  }

  private patch(s: SaveData): void {
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-xp]')) {
      const m = masteryOf(s.heroes.noe.mastery[el.dataset.xp!] ?? 0);
      el.style.width = `${m.level >= MAX_LEVEL ? 100 : (m.into / m.need) * 100}%`;
      el.parentElement!.title = m.level >= MAX_LEVEL ? 'Maîtrise au maximum' : `${Math.floor(m.into)} / ${m.need} d’expérience`;
    }
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-have]')) el.textContent = fmt(s.ingredients[el.dataset.have as IngType]);
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-gauge]')) el.style.width = `${Math.min(1, s.ingredients[el.dataset.gauge as IngType] / Number(el.dataset.max)) * 100}%`;
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-need]')) {
      const t = el.dataset.need as IngType;
      const n = Number(el.dataset.n);
      el.textContent = `${ING_NAME[t]} ${fmt(Math.min(s.ingredients[t], n))}/${n}`;
      el.classList.toggle('got', s.ingredients[t] >= n);
    }
  }

  private render(s: SaveData): string {
    const todo = gesteTodo(s);
    const ready = todo.filter((id) => canAfford(s.ingredients, GESTE_NOE[id].needs!)).length;
    const view = (v: 'chain' | 'kitchen', label: string) =>
      `<button type="button" class="vtab${this.view === v ? ' active' : ''}" data-view="${v}" data-key="nc-view-${v}" aria-pressed="${this.view === v}">${label}</button>`;
    return (
      `<div class="views">${view('chain', 'Chaîne')}${view('kitchen', `Cuisine${ready ? ` <span class="vcount">${ready}</span>` : todo.length ? ` (${todo.length})` : ''}`)}</div>` +
      (this.view === 'chain' ? `<div class="nc-chain"><div class="nc-left">${this.renderRibbon(s)}</div><div class="nc-right">${this.renderShelf(s)}</div><div class="nc-end">${this.renderConsigne()}</div></div>` : this.renderKitchen(s, todo))
    );
  }

  // --- Ruban -------------------------------------------------------------------

  private chain(): string[] {
    const p = this.p;
    return p.chain.filter((id) => p.gestes.includes(id) && GESTE_NOE[id]).slice(0, p.slots);
  }

  private renderRibbon(s: SaveData): string {
    const p = s.heroes.noe;
    const chain = this.chain();
    const out = ['<p class="cp-title">Chaîne de dominos <small>jouée en boucle, sans doublon</small></p><ol class="nc-ribbon">'];
    for (let i = 0; i < p.slots; i++) {
      const g = chain[i] ? GESTE_NOE[chain[i]] : null;
      const sel = this.selected === i ? ' selected' : '';
      if (!g) {
        out.push(
          `<li><button type="button" class="nc-dom empty${sel}" data-slot="${i}" data-key="nc-slot${i}" aria-pressed="${this.selected === i}" aria-label="Emplacement ${i + 1}, libre">` +
            `<span class="nc-faces"><span class="nc-half">+</span></span><span class="nc-name"><b>${i + 1}</b> libre</span></button></li>`,
        );
        continue;
      }
      const next = GESTE_NOE[chain[(i + 1) % chain.length]];
      const ok = g.finit === next.prend;
      const link = chain.length > 1
        ? `<span class="nc-link ${ok ? 'ok' : 'no'}" title="${ok ? 'Enchaîné' : 'Cassé : il rengaine et dégaine'}" aria-label="${ok ? 'enchaîné' : 'cassé'}">${ok ? '✓' : '✕'}</span>`
        : '';
      out.push(
        `<li><button type="button" class="nc-dom${sel}" data-slot="${i}" data-drag="${g.id}" data-key="nc-slot${i}" aria-pressed="${this.selected === i}" ` +
          `aria-label="Emplacement ${i + 1} : ${g.name}, se prend avec ${FAMILLE_NOM[g.prend]}, finit avec ${FAMILLE_NOM[g.finit]}" title="${g.name} : ${effect(g)}">` +
          `${domino(g.prend, g.finit)}<span class="nc-name"><b>${i + 1}</b> ${g.name}</span></button>${link}</li>`,
      );
    }
    const price = noeSlotPrice(s);
    if (price !== undefined) {
      const can = s.coins >= price;
      out.push(
        `<li><button type="button" class="nc-dom buy${can ? ' can' : ''}" data-buy data-key="nc-buy" aria-disabled="${!can}" aria-label="Acheter l’emplacement ${p.slots + 1} : ${fmt(price)} pièces">` +
          `<span class="nc-faces"><span class="nc-half"><i class="coin"></i>${fmt(price)}</span></span><span class="nc-name">acheter le <b>${p.slots + 1}</b>e</span></button></li>`,
      );
    }
    out.push('</ol>');
    const n = chain.length > 1 ? links(chain) : 0;
    const broken = chain.length > 1 ? chain.length - n : 0;
    const sel = this.selected;
    const drag = estTel() ? 'maintiens un geste et glisse-le' : 'glisse un geste';
    const hint = this.note || (sel === null ? `Touche un emplacement, puis un geste. Ou ${drag} sur un emplacement.` : `Emplacement ${sel + 1} : choisis un geste.`);
    out.push(
      `<p class="nc-state">Chaîne ${chain.length}/${p.slots} · ${n} raccord${n > 1 ? 's' : ''} ✓${broken ? ` · <span class="no">${broken} cassé${broken > 1 ? 's' : ''} ✕</span>` : ' · boucle parfaite'}</p>` +
        `<p class="cp-hint" role="status">${hint}</p>` +
        (sel !== null && chain[sel]
          ? `<p class="nc-info"><b>${GESTE_NOE[chain[sel]].name}</b> · ${total(GESTE_NOE[chain[sel]])}<br>${effect(GESTE_NOE[chain[sel]])}</p>` +
            (chain.length > 1 ? '<div class="reco"><button type="button" class="ibtn" data-remove data-key="nc-remove">Retirer de la chaîne</button></div>' : '')
          : ''),
    );
    out.push(
      '<p class="cp-title">★ Chaîne recommandée</p><div class="nc-row">' +
        SITUATIONS.map(([id, label]) => `<button type="button" class="ibtn nc-reco" data-reco="${id}" data-key="nc-reco-${id}">${label}</button>`).join('') +
        (this.undo?.to === chain.join() ? '<button type="button" class="ibtn" data-undo data-key="nc-undo">↶ Annuler</button>' : '') +
        '</div>',
    );
    return out.join('');
  }

  /** Qui le saut vise d'abord. */
  private renderConsigne(): string {
    const p = this.p;
    return (
      '<p class="cp-title">Saut « Derrière ! » <small>qui il vise d’abord</small></p><div class="nc-row">' +
      CONSIGNES.map((c) => `<button type="button" class="fchip${p.consigne === c ? ' active' : ''}" data-consigne="${c}" data-key="nc-c-${c}" aria-pressed="${p.consigne === c}">${CONSIGNE_NOM[c]}</button>`).join('') +
      '</div><p class="cp-hint">Un canonnier à la mèche allumée passe toujours en premier.</p>'
    );
  }

  // --- Gestes ------------------------------------------------------------------

  /** Le couteau attendu avant et après l'emplacement choisi. */
  private around(): { before: Famille | null; after: Famille | null } {
    const chain = this.chain();
    const i = this.selected;
    if (i === null || !chain.length) return { before: null, after: null };
    const at = Math.min(i, chain.length);
    const n = Math.max(chain.length, at + 1);
    const prev = chain[(at - 1 + n) % n];
    const next = chain[(at + 1) % n];
    return {
      before: prev && prev !== chain[at] ? GESTE_NOE[prev].finit : null,
      after: next && next !== chain[at] ? GESTE_NOE[next].prend : null,
    };
  }

  private openTab(): Famille {
    return this.tab ?? this.around().before ?? (this.chain()[0] ? GESTE_NOE[this.chain()[0]].prend : 'eminceur');
  }

  private renderShelf(s: SaveData): string {
    const p = s.heroes.noe;
    const open = this.openTab();
    const { before, after } = this.around();
    const chain = this.chain();
    const out = [`<p class="cp-title">Se prend avec <small>${p.gestes.length} / ${GESTES_NOE.length} gestes appris</small></p><div class="nc-tabs" role="tablist">`];
    for (const f of FAMILLES) {
      const all = GESTES_NOE.filter((g) => g.prend === f);
      const known = all.filter((g) => p.gestes.includes(g.id)).length;
      out.push(
        `<button type="button" role="tab" class="nc-tab${open === f ? ' active' : ''}" data-tab="${f}" data-key="nc-tab-${f}" aria-selected="${open === f}" aria-label="${FAMILLE_NOM[f]} : ${known} appris sur ${all.length}">` +
          `${knifeIcon(f)}<span>${FAMILLE_NOM[f]}</span><small>${known}/${all.length}</small></button>`,
      );
    }
    out.push('</div><div class="filters">');
    for (const [f, label] of FILTRES) out.push(`<button type="button" class="fchip${this.filters.has(f) ? ' active' : ''}" data-filtre="${f}" data-key="nc-f-${f}" aria-pressed="${this.filters.has(f)}">${label}</button>`);
    out.push('</div>');
    let list = GESTES_NOE.filter((g) => g.prend === open);
    for (const f of this.filters) {
      const test = PASSE[f];
      if (test) list = list.filter(test);
    }
    // « Raccorde » : ne garder que ce qui colle aux voisins de l'emplacement choisi.
    if (this.filters.has('raccorde')) list = list.filter((g) => (before === null || g.prend === before) && (after === null || g.finit === after));
    const level = (g: GesteDef) => masteryOf(p.mastery[g.id] ?? 0).level;
    const known = list.filter((g) => p.gestes.includes(g.id));
    if (this.filters.has('maitrise')) known.sort((a, b) => level(b) - level(a) || (p.mastery[b.id] ?? 0) - (p.mastery[a.id] ?? 0));
    const unknown = list.filter((g) => !p.gestes.includes(g.id));
    out.push('<ul class="nc-list">');
    for (const g of known) {
      const at = chain.indexOf(g.id);
      const lv = level(g);
      const k = PERK_LEVELS.findIndex((x) => x > lv);
      let badge = '';
      if (before !== null || after !== null) {
        const a = before === null || g.prend === before;
        const b = after === null || g.finit === after;
        badge = a && b ? '<span class="nc-badge both">⇄ des deux côtés</span>' : a ? '<span class="nc-badge one">← raccorde avant</span>' : b ? '<span class="nc-badge one">raccorde après →</span>' : '<span class="nc-badge none">✕ casse la chaîne</span>';
      }
      out.push(
        `<li><button type="button" class="nc-card${at >= 0 ? ' used' : ''}" data-geste="${g.id}" data-drag="${g.id}" data-key="nc-g-${g.id}">` +
          `<span class="grip" aria-hidden="true">⠿</span>${domino(g.prend, g.finit)}<span class="nc-txt"><b>${g.name}${at >= 0 ? ` <em class="inchain">en place ${at + 1}</em>` : ''}</b>` +
          `<span>${total(g)} · finit : ${FAMILLE_NOM[g.finit]}</span><span class="nc-fx">${effect(g)}</span>` +
          `<span class="nc-mast">Maîtrise ${lv}<span class="xpbar"><i data-xp="${g.id}"></i></span></span>` +
          `<span class="nc-perk">${k >= 0 ? `Niv. ${PERK_LEVELS[k]} : ${PERKS[k]}` : 'Maître'}</span></span>${badge}</button></li>`,
      );
    }
    out.push('</ul>');
    if (unknown.length) {
      out.push(`<p class="cp-title">Pas encore appris <small>${unknown.length}</small></p><ul class="nc-list">`);
      for (const g of unknown) {
        const sheet = p.sheets.includes(g.id);
        const body = `${domino(g.prend, g.finit)}<span class="nc-txt"><b>${g.name}</b><span>${total(g)} · finit : ${FAMILLE_NOM[g.finit]}</span><span class="nc-fx">${effect(g)}</span>` +
          `<span class="nc-src">${sheet ? '★ Fiche obtenue : à cuisiner' : `${LOCK_ICON}${where(g)}`}</span></span>`;
        out.push(sheet ? `<li><button type="button" class="nc-card sheet" data-view="kitchen" data-key="nc-g-${g.id}">${body}</button></li>` : `<li><div class="nc-card locked">${body}</div></li>`);
      }
      out.push('</ul>');
    }
    if (!known.length && !unknown.length) out.push('<p class="cp-hint">Aucun geste ne passe ces filtres dans cet onglet.</p>');
    return out.join('');
  }

  // --- Cuisine -----------------------------------------------------------------

  private renderKitchen(s: SaveData, todo: string[]): string {
    const p = s.heroes.noe;
    const out = ['<div class="nc-kitchen"><p class="cp-title">Garde-manger</p><div class="gauges">'];
    for (const t of ING_TYPES) {
      const max = Math.max(t === 'epice' ? 3 : 30, ...todo.map((id) => GESTE_NOE[id].needs![t] ?? 0));
      out.push(`<div class="gauge" style="--gc:${ING_COLOR[t]}"><span>${ING_NAME[t]}</span><b data-have="${t}">0</b><span class="gbar"><i data-gauge="${t}" data-max="${max}"></i></span></div>`);
    }
    out.push('</div><p class="cp-hint">Le même garde-manger que Gaspard et Iris.</p><p class="cp-title">Recettes <small>fiches obtenues</small></p>');
    const sorted = [...todo].sort((a, b) => Number(canAfford(s.ingredients, GESTE_NOE[b].needs!)) - Number(canAfford(s.ingredients, GESTE_NOE[a].needs!)));
    if (sorted.length) {
      out.push('<div class="recipes">');
      for (const id of sorted) {
        const g = GESTE_NOE[id];
        const ok = canAfford(s.ingredients, g.needs!);
        const needs = ING_TYPES.filter((t) => g.needs![t]).map((t) => `<span data-need="${t}" data-n="${g.needs![t]}"></span>`).join('');
        out.push(
          `<div class="recipe"><b>${domino(g.prend, g.finit)} ${g.name}</b><span class="needs">${needs}</span><span class="rdesc">${total(g)}. ${effect(g)}</span>` +
            `<button type="button" class="cook${ok ? ' can' : ''}" data-cook="${id}" data-key="nc-cook-${id}" aria-disabled="${!ok}">Cuisiner</button></div>`,
        );
      }
      out.push('</div>');
    } else out.push('<p class="cp-hint">Aucune fiche en attente. Les caïds battus avec lui en donnent.</p>');
    const unknown = GESTES_NOE.filter((g) => !p.gestes.includes(g.id) && !p.sheets.includes(g.id)).sort((a, b) => (a.sheet?.version ?? 0) - (b.sheet?.version ?? 0));
    if (unknown.length) {
      out.push(`<p class="cp-title">À découvrir <small>${unknown.length} fiches</small></p><div class="unknown">`);
      for (const g of unknown) out.push(`<div class="ghost-card"><b>${g.name}</b><span>${where(g)}</span></div>`);
      out.push('</div>');
    }
    out.push('</div>');
    return out.join('');
  }

  // --- Clic, clavier, glisser-déposer ------------------------------------------

  private set(chain: string[]): void {
    this.p.chain = chain.slice(0, this.p.slots);
    this.hooks.persist();
    this.hooks.blip(1.1);
  }

  /** Pose un geste ; déjà présent ailleurs, les deux emplacements sont échangés. */
  private place(i: number, id: string): void {
    const chain = this.chain();
    const j = chain.indexOf(id);
    this.note = j >= 0 && j !== i && i < chain.length ? 'Un seul exemplaire par geste : les deux emplacements sont échangés.' : '';
    this.tab = null;
    this.set(placeGeste(chain, i, id));
  }

  private onClick(e: MouseEvent): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t)) return;
    const d = t.dataset;
    const s = this.hooks.save();
    const chain = this.chain();
    if (d.view) {
      this.view = d.view as 'chain' | 'kitchen';
      const box = this.scroller();
      if (box) box.scrollTop = 0;
    } else if (d.slot !== undefined) {
      const i = Number(d.slot);
      this.note = '';
      this.tab = null;
      this.selected = this.selected === i ? null : i;
    } else if (d.geste) {
      const at = chain.indexOf(d.geste);
      if (this.selected === null && at >= 0) {
        this.selected = at;
        this.note = `Déjà en place ${at + 1}. Choisis un autre geste, ou glisse-le ailleurs.`;
      } else {
        const i = this.selected ?? (chain.length < s.heroes.noe.slots ? chain.length : 0);
        this.place(i, d.geste);
        this.selected = this.selected === null ? null : (Math.min(i, chain.length) + 1) % s.heroes.noe.slots;
      }
    } else if (d.tab) {
      this.tab = d.tab as Famille;
    } else if (d.filtre) {
      const f = d.filtre as Filtre;
      if (!this.filters.delete(f)) this.filters.add(f);
    } else if (d.consigne) {
      s.heroes.noe.consigne = d.consigne as Consigne;
      this.hooks.persist();
      this.hooks.blip(1.1);
    } else if (d.reco) {
      const mode = d.reco as NoeSituation;
      const r = recommendNoe(s.heroes.noe.gestes, s.heroes.noe.slots, s.heroes.noe.mastery, mode, chain);
      this.selected = null;
      this.tab = null;
      const name = SITUATIONS.find((x) => x[0] === mode)![1].toLowerCase();
      if (r.chain.join() === chain.join()) this.note = 'C’est déjà la meilleure avec ces gestes. « Je sais. J’ai compté. »';
      else {
        this.undo = { from: chain, to: r.chain.join() };
        this.set(r.chain);
        const short = r.chain.length < Math.min(s.heroes.noe.slots, s.heroes.noe.gestes.length) ? ` Volontairement ${r.chain.length} gestes : les plus forts reviennent plus souvent.` : '';
        this.note = `Chaîne « ${name} » : ${r.links} raccord${r.links > 1 ? 's' : ''} sur ${r.chain.length}, environ +${Math.max(1, Math.round(r.gain * 100))} % de dégâts.${short}`;
      }
    } else if (d.undo !== undefined) {
      if (this.undo) this.set(this.undo.from);
      this.undo = null;
      this.note = 'Chaîne précédente remise en place.';
    } else if (d.remove !== undefined && this.selected !== null) {
      this.set(chain.filter((_, i) => i !== this.selected));
      this.selected = null;
      this.note = '';
    } else if (d.buy !== undefined) {
      if (buyNoeSlot(s)) {
        this.hooks.persist();
        this.hooks.blip(1.4);
        this.hooks.toast(`Noé : emplacement ${s.heroes.noe.slots} débloqué`);
      }
    } else if (d.cook) {
      if (cookGeste(s, d.cook)) {
        this.hooks.persist();
        this.hooks.blip(1.4);
        this.hooks.toast(`Noé apprend : ${GESTE_NOE[d.cook].name}`);
      }
    }
    this.refresh(true);
  }

  private onKey(e: KeyboardEvent): void {
    const dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
    if (!t || !dir) return;
    const chain = this.chain();
    const i = Number(t.dataset.slot);
    const j = i + dir;
    if (!chain[i] || !chain[j]) return;
    e.preventDefault();
    e.stopPropagation();
    [chain[i], chain[j]] = [chain[j], chain[i]];
    this.selected = null;
    this.set(chain);
    this.refresh(true);
    this.root.querySelector<HTMLElement>(`[data-key="nc-slot${j}"]`)?.focus();
  }

  private onDown(e: PointerEvent): void {
    if (e.button > 0) return;
    this.pressing = true;
    const el = e.target as HTMLElement;
    const t = el.closest<HTMLElement>('[data-drag]');
    if (!t) return;
    // Sur téléphone, on maintient ou on tire de côté ; ailleurs, au doigt, une carte ne se
    // glisse que par sa poignée (le reste fait défiler). Les dominos se glissent d'emblée.
    const hold = e.pointerType === 'touch' && estTel();
    if (e.pointerType === 'touch' && !hold && !t.classList.contains('nc-dom') && !el.closest('.grip')) return;
    const from = t.dataset.slot === undefined ? null : Number(t.dataset.slot);
    this.drag = { src: { id: t.dataset.drag!, from }, ghost: null, x0: e.clientX, y0: e.clientY, id: e.pointerId };
    if (hold) {
      this.tel.press(
        e,
        () => this.drag && this.lift(this.drag, e.clientX, e.clientY),
        () => (this.drag = null),
      );
    }
  }

  private lift(d: NonNullable<NoePanel['drag']>, x: number, y: number): void {
    d.ghost = document.createElement('div');
    d.ghost.className = 'nc-ghost';
    const g = GESTE_NOE[d.src.id];
    d.ghost.innerHTML = `${domino(g.prend, g.finit)}<b>${g.name}</b>`;
    d.ghost.style.transform = `translate(${x}px, ${y}px)`;
    document.body.appendChild(d.ghost);
  }

  private onMove = (e: PointerEvent): void => {
    const d = this.drag;
    if (!d || e.pointerId !== d.id || this.tel.waiting) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 8) return;
      this.lift(d, e.clientX, e.clientY);
    }
    if (!d.ghost) return;
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    const box = this.scroller();
    if (!this.tel.follow(e) && box) {
      const r = box.getBoundingClientRect();
      if (e.clientY < r.top + 50) box.scrollTop -= 14;
      else if (e.clientY > r.bottom - 40) box.scrollTop += 14;
    }
    for (const s of this.root.querySelectorAll('.over')) s.classList.remove('over');
    this.slotAt(e.clientX, e.clientY)?.classList.add('over');
  };

  private onUp = (e: PointerEvent): void => {
    this.pressing = false;
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    const dragged = !!d.ghost;
    const slot = dragged ? this.slotAt(e.clientX, e.clientY) : null;
    this.endDrag();
    if (!dragged) return;
    this.suppressClick = true;
    setTimeout(() => (this.suppressClick = false), 50);
    if (slot) {
      this.place(Number(slot.dataset.slot), d.src.id);
      this.selected = null;
    }
    this.refresh(true);
  };

  private endDrag = (): void => {
    this.tel?.stop();
    this.drag?.ghost?.remove();
    this.drag = null;
    for (const s of this.root.querySelectorAll('.over')) s.classList.remove('over');
  };

  private slotAt(x: number, y: number): HTMLElement | null {
    const s = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('.nc-dom[data-slot]');
    return s && this.root.contains(s) ? s : null;
  }
}

// --- Builds enregistrés (onglet « Mes builds » du Vestiaire) ----------------------

const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function buildText(s: SaveData, b: NoeBuild): { chain: string; gear: string; consigne: string; talents: string } {
  const gear = NOE_SLOTS.map((sl) => {
    const ref = b.equipped?.[sl];
    if (!ref) return `<span>${SLOT_LABEL[sl]} : <i>non retenu</i></span>`;
    return s.items.some((i) => i.id === ref.id) ? `<span>${esc(ref.name)}</span>` : `<span class="w-sold">${esc(ref.name)} (vendu)</span>`;
  }).join('');
  const talents = new Map<string, number>();
  for (const id of b.talents) talents.set(id, (talents.get(id) ?? 0) + 1);
  return {
    chain: b.chain.map((id) => GESTE_NOE[id]?.name ?? id).join(' → '),
    gear,
    consigne: CONSIGNE_NOM[b.consigne],
    talents: [...talents].map(([id, n]) => `${(NOE_TALENT_BY_ID as Record<string, { name: string }>)[id]?.name ?? id}${n > 1 ? ` ${n}` : ''}`).join(', ') || '<i>aucun</i>',
  };
}

/** `armed` : le bouton qui attend une seconde pression (« save0 », « del1 ») ; `compare` : le build comparé. */
export function noeBuildsHtml(s: SaveData, armed: string, compare: number | null): string {
  const out = ['<p class="w-hint">Un build retient la chaîne, la consigne de saut, l’équipement et les talents. Ses objets ne sont jamais vendus en lot.</p>'];
  s.heroes.noe.builds.forEach((b, i) => {
    if (!b) {
      out.push(
        `<article class="w-build empty"><b>Emplacement ${i + 1}</b><span>Vide</span>` +
          `<div class="w-actions"><button type="button" class="ibtn primary" data-bsave="${i}" data-key="bsave${i}">Enregistrer</button></div></article>`,
      );
      return;
    }
    const t = buildText(s, b);
    let comp = '';
    if (compare === i) {
      const now = buildText(s, noeSnapshot(s, 'Actuel'));
      const res = noeResolve(s, b);
      const then = buildText(s, { ...b, chain: res.chain, talents: res.talents });
      const rows: [string, string, string][] = [['Chaîne', now.chain, then.chain], ['Saut', now.consigne, then.consigne], ['Équipement', now.gear, then.gear], ['Talents', now.talents, then.talents]];
      comp = '<div class="w-compare"><table><thead><tr><th></th><th>En cours</th><th>Ce build</th></tr></thead><tbody>' +
        rows.map(([label, x, y]) => `<tr${x !== y ? ' class="diff"' : ''}><th>${label}</th><td>${x}</td><td>${y}</td></tr>`).join('') + '</tbody></table></div>';
    }
    out.push(
      `<article class="w-build"><label class="w-name"><span class="sr">Nom du build ${i + 1}</span><input type="text" maxlength="${BUILD_NAME_MAX}" value="${esc(b.name)}" data-bname="${i}" data-key="bname${i}" autocomplete="off" spellcheck="false"></label>` +
        `<p class="w-line">${t.chain}</p><p class="w-tags">${t.gear}</p><p class="w-small">Saut : ${t.consigne}</p><p class="w-small">Talents : ${t.talents}</p>` +
        `<div class="w-actions"><button type="button" class="ibtn primary" data-bload="${i}" data-key="bload${i}">Charger</button>` +
        `<button type="button" class="ibtn" data-bcomp="${i}" data-key="bcomp${i}" aria-expanded="${compare === i}">Comparer</button>` +
        `<button type="button" class="ibtn${armed === `save${i}` ? ' primary' : ''}" data-bsave="${i}" data-key="bsave${i}">${armed === `save${i}` ? 'Sûr ? Écraser' : 'Enregistrer'}</button>` +
        `<button type="button" class="ibtn${armed === `del${i}` ? ' primary' : ''}" data-bdel="${i}" data-key="bdel${i}">${armed === `del${i}` ? 'Sûr ? Effacer' : 'Effacer'}</button></div>${comp}</article>`,
    );
  });
  return out.join('');
}

/**
 * Un bouton de `noeBuildsHtml`. `state` porte le bouton armé et le build comparé ; `armed`
 * reçu vaut celui d'avant le clic. Renvoie vrai si le bouton était des nôtres.
 */
export function noeBuildClick(s: SaveData, d: DOMStringMap, state: { armed: string; compare: number | null }, armed: string, toast: (t: string) => void): boolean {
  const p = s.heroes.noe;
  if (d.bsave !== undefined) {
    const i = Number(d.bsave);
    const old = p.builds[i];
    if (old && armed !== `save${i}`) state.armed = `save${i}`;
    else {
      p.builds[i] = noeSnapshot(s, old?.name ?? `Build ${i + 1}`);
      toast(`« ${p.builds[i]!.name} » enregistré`);
    }
  } else if (d.bload !== undefined) {
    const b = p.builds[Number(d.bload)];
    if (b) {
      const res = noeResolve(s, b);
      p.chain = res.chain;
      p.consigne = res.consigne;
      p.talents = res.talents;
      p.equipped = res.equipped;
      toast(res.missing.length ? `« ${b.name} » chargé. Vendu depuis : ${res.missing.map((m) => m.name).join(', ')}. L’objet porté est gardé.` : `« ${b.name} » chargé`);
    }
  } else if (d.bdel !== undefined) {
    const i = Number(d.bdel);
    if (armed !== `del${i}`) state.armed = `del${i}`;
    else {
      p.builds[i] = null;
      state.compare = null;
    }
  } else if (d.bcomp !== undefined) {
    const i = Number(d.bcomp);
    state.compare = state.compare === i ? null : i;
  } else return false;
  return true;
}
