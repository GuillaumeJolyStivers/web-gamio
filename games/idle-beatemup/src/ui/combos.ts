// Éditeur de combos, en deux volets. « Chaîne » : les emplacements (3 à 10, un seul
// exemplaire de chaque coup), les règles et les coups connus avec leur maîtrise.
// « Cuisine » : le garde-manger par type, les fiches-recettes à cuisiner et les
// fiches encore à découvrir.
// Deux façons de construire : toucher un emplacement puis un coup, ou glisser un
// coup (ou un emplacement, pour échanger) sur un emplacement. Souris, doigt,
// clavier et manette (tout est bouton).

import { ALL_MOVES, MOVES, RECIPES, RECIPE_BY_MOVE, SLOT_COSTS, MAX_SLOTS, TAGS, ULT_GAP, VARIETY_BONUS, VARIETY_LONG, varietyMul, synergyFor, type AttackMove, type MoveTag, type Recipe } from '../game/moves';
import { ING_COLOR, ING_NAME, ING_TYPES, type IngType, type Larder } from '../game/ingredients';
import { MAX_LEVEL, PERK_LEVELS, lessonCost, masteryOf, perkLabels, type MasteryXp } from '../game/mastery';
import { canAfford, placeMove, sheetHint } from '../game/collection';
import { moveIcon } from './lele-icons';
import { fmt } from '../game/economy';
import { recommendChain, type Fighter } from '../game/recommend';
import { CONDITIONS, TARGET_ROLES, decodeAct, defaultRule, encodeAct, type CondId, type Rule } from '../game/rules';
import { estTel } from './tel';
import { DragTel } from './drag-tel';

export interface ComboState {
  chain: AttackMove[];
  slots: number;
  moves: AttackMove[];
  sheets: AttackMove[];
  mastery: MasteryXp;
  ingredients: Larder;
  coins: number;
  rules: (Rule | null)[];
  ruleSlots: number;
  /** Critique et talents actuels, pour le combo recommandé. */
  crit: Fighter;
}

export interface ComboHooks {
  get: () => ComboState;
  setChain: (chain: AttackMove[]) => void;
  cook: (move: AttackMove) => void;
  lesson: (move: AttackMove) => void;
  buySlot: (price: number) => void;
  setRule: (i: number, r: Rule | null) => void;
}

type DragSrc = { kind: 'move'; move: AttackMove } | { kind: 'slot'; i: number };
type View = 'chain' | 'kitchen';

const needText = (needs: Partial<Record<IngType, number>>) =>
  ING_TYPES.filter((t) => needs[t]).map((t) => `${needs[t]} ${ING_NAME[t]}`).join(' + ');

/** L'identifiant d'étiquette n'a pas d'accents ; l'affichage, si. */
const tagName = (t: MoveTag) => (t === 'lele' ? 'lélé' : t);
/** La flèche d'une liaison : isolée sur téléphone seulement, où la grille la masque. */
const larr = (wrap: boolean) => (estTel() ? `<span class="larr">${wrap ? '↺' : '↓'}</span>` : wrap ? '↺' : '↓');
const tagText = (m: AttackMove) => MOVES[m].tags.map(tagName).join(' · ');

export class ComboEditor {
  private selected: number | null = null;
  private view: View = 'chain';
  private filter: MoveTag | null = null;
  private note = '';
  /** Chaîne d'avant le combo recommandé (pour l'annuler), et celle qu'il a posée. */
  private undo: { from: AttackMove[]; to: string } | null = null;
  private sig = '';
  private drag: { src: DragSrc; ghost: HTMLElement | null; x0: number; y0: number; id: number } | null = null;
  private pressing = false;
  private suppressClick = false;
  private tel: DragTel;

  constructor(
    private root: HTMLElement,
    private hooks: ComboHooks,
  ) {
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('change', (e) => this.onChange(e));
    root.addEventListener('pointerdown', (e) => this.onDown(e));
    window.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', (e) => this.onUp(e));
    window.addEventListener('pointercancel', () => {
      this.pressing = false;
      this.tel.stop();
      this.endDrag();
    });
    this.tel = new DragTel(root, '.slot[data-slot]');
  }

  /**
   * Reconstruit le panneau si sa structure a changé ; sinon met seulement à jour les
   * jauges (l'expérience et le garde-manger bougent sans arrêt en combat : tout
   * reconstruire ferait perdre des clics).
   */
  refresh(force = false): void {
    if (this.drag?.ghost || (this.pressing && !force)) return;
    // Ne pas reconstruire pendant qu'une liste déroulante est ouverte.
    if (document.activeElement instanceof HTMLSelectElement && this.root.contains(document.activeElement) && !force) return;
    const st = this.hooks.get();
    const price = SLOT_COSTS[st.slots - 3];
    const sig = JSON.stringify([
      estTel(), st.chain, st.slots, st.moves, st.sheets, this.selected, this.view, this.filter, this.note, st.rules, st.ruleSlots,
      price !== undefined && st.coins >= price,
      st.moves.map((m) => {
        const lv = masteryOf(st.mastery[m] ?? 0).level;
        return [lv, canAfford(st.ingredients, lessonCost(m, lv))];
      }),
      RECIPES.map((r) => canAfford(st.ingredients, r.needs)),
    ]);
    if (!force && sig === this.sig) {
      this.patch(st);
      return;
    }
    this.sig = sig;
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const scroll = this.root.scrollTop;
    this.root.innerHTML = this.render(st);
    this.root.scrollTop = scroll;
    this.patch(st);
    if (focusKey) this.root.querySelector<HTMLElement>(`[data-key="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  /** Valeurs qui changent en continu : barres d'expérience, jauges, quantités. */
  private patch(st: ComboState): void {
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-xp]')) {
      const m = masteryOf(st.mastery[el.dataset.xp as AttackMove] ?? 0);
      el.style.width = `${(m.into / m.need) * 100}%`;
      el.parentElement!.title = m.level >= MAX_LEVEL ? 'Maîtrise au maximum' : `${Math.floor(m.into)} / ${m.need} d'expérience`;
    }
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-have]')) el.textContent = fmt(st.ingredients[el.dataset.have as IngType]);
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-gauge]')) {
      const t = el.dataset.gauge as IngType;
      el.style.width = `${Math.min(1, st.ingredients[t] / Number(el.dataset.max)) * 100}%`;
    }
    for (const el of this.root.querySelectorAll<HTMLElement>('[data-need]')) {
      const t = el.dataset.need as IngType;
      const n = Number(el.dataset.n);
      el.textContent = `${ING_NAME[t]} ${fmt(Math.min(st.ingredients[t], n))}/${n}`;
      el.classList.toggle('got', st.ingredients[t] >= n);
    }
  }

  private render(st: ComboState): string {
    const todo = this.todo(st);
    const ready = todo.filter((r) => canAfford(st.ingredients, r.needs)).length;
    const view = (v: View, label: string) =>
      `<button type="button" class="vtab${this.view === v ? ' active' : ''}" data-view="${v}" data-key="view-${v}" aria-pressed="${this.view === v}">${label}</button>`;
    return (
      `<div class="views">${view('chain', 'Chaîne')}${view('kitchen', `Cuisine${ready ? ` <span class="vcount">${ready}</span>` : todo.length ? ` (${todo.length})` : ''}`)}</div>` +
      `<div class="chain-view"${this.view === 'chain' ? '' : ' hidden'}>${this.renderChain(st)}<div class="rules-sec${st.ruleSlots > 0 ? '' : ' none'}">${this.renderRules(st)}</div>${this.renderMoves(st)}</div>` +
      `<div class="kitchen-view"${this.view === 'kitchen' ? '' : ' hidden'}>${this.renderKitchen(st, todo)}</div>`
    );
  }

  private todo(st: ComboState): Recipe[] {
    const list = RECIPES.filter((r) => st.sheets.includes(r.move) && !st.moves.includes(r.move));
    // Les recettes prêtes d'abord.
    return list.sort((a, b) => Number(canAfford(st.ingredients, b.needs)) - Number(canAfford(st.ingredients, a.needs)));
  }

  private renderChain(st: ComboState): string {
    const out = ['<p class="cp-title">Chaîne de combo <small>jouée en boucle, sans doublon</small></p><ol class="chain">'];
    for (let i = 0; i < st.slots; i++) {
      const m = st.chain[i];
      const sel = this.selected === i ? ' selected' : '';
      if (!m) {
        out.push(
          `<li><button type="button" class="slot empty${sel}" data-slot="${i}" data-key="slot${i}" aria-pressed="${this.selected === i}">` +
            `<span class="slot-n">${i + 1}</span><b><span class="long">Emplacement </span>libre</b><span class="tags">touche un coup</span></button></li>`,
        );
        continue;
      }
      const next = st.chain[(i + 1) % st.chain.length];
      const syn = next === m ? null : synergyFor(m, next);
      out.push(
        `<li><button type="button" class="slot${sel}${syn ? ' to-syn' : ''}${MOVES[m].ultimate ? ' a-ult' : ''}" data-slot="${i}" data-drag="slot" data-key="slot${i}" aria-pressed="${this.selected === i}">` +
          `<span class="grip" aria-hidden="true">⠿</span><span class="slot-n">${i + 1}</span><b>${moveIcon(m)}${MOVES[m].name} <em class="lv">M${masteryOf(st.mastery[m] ?? 0).level}</em></b><span class="tags">${tagText(m)}${MOVES[m].ultimate ? ` · <em class="ult-note">ultime : prêt tous les ${ULT_GAP} autres coups</em>` : ''}</span></button></li>`,
      );
      const wrap = i === st.chain.length - 1;
      out.push(
        `<li class="link${syn ? ' syn' : ''}" aria-hidden="${!syn}" data-pair="${i + 1}▸${wrap ? 1 : i + 2}">${larr(wrap)} ${syn ? `${syn.name} ×${syn.mult}${syn.crit ? ' + critique' : ''}` : wrap ? 'retour au début' : ''}</li>`,
      );
    }
    if (st.slots < MAX_SLOTS) {
      const price = SLOT_COSTS[st.slots - 3];
      const can = st.coins >= price;
      out.push(
        `<li><button type="button" class="slot locked${can ? ' can' : ''}" data-buyslot="${price}" data-key="buyslot" aria-disabled="${!can}">` +
          `<span class="slot-n">${st.slots + 1}</span><b>Nouvel emplacement</b><span class="price"><i class="coin"></i>${fmt(price)}</span></button></li>`,
      );
    }
    out.push('</ol>');
    const bonus = Math.round((varietyMul(st.chain.length) - 1) * 100);
    out.push(
      `<p class="variety">Variété : <b>+${bonus} %</b> de dégâts <small>(+${Math.round(VARIETY_BONUS * 100)} % par coup dès le 4e, +${Math.round(VARIETY_LONG * 100)} % dès le 7e)</small></p>`,
    );
    const drag = estTel() ? 'maintiens un coup et glisse-le' : 'glisse un coup';
    const hint = this.note || (this.selected === null ? `Touche un emplacement, puis un coup. Ou ${drag} sur un emplacement.` : `Emplacement ${this.selected + 1} : choisis un coup.`);
    out.push(
      `<div class="reco"><button type="button" class="ibtn" data-reco data-key="reco" title="Compose la meilleure chaîne avec les coups connus">★ Combo recommandé</button>` +
        (this.undo?.to === st.chain.join() ? '<button type="button" class="ibtn" data-reco-undo data-key="reco-undo">↶ Annuler</button>' : '') +
        `</div><p class="cp-hint" role="status">${hint}${this.slotInfo(st)}</p>`,
    );
    return out.join('');
  }

  /** Téléphone : la grille est serrée, le détail de l'emplacement choisi se lit dessous. */
  private slotInfo(st: ComboState): string {
    const i = this.selected;
    const m = i === null ? undefined : st.chain[i];
    if (i === null || !m) return '';
    const next = st.chain[(i + 1) % st.chain.length];
    const syn = next === m ? null : synergyFor(m, next);
    return (
      `<span class="tel-info">${tagText(m)}${MOVES[m].ultimate ? ` · ultime, prêt tous les ${ULT_GAP} autres coups` : ''}` +
      `${syn ? ` · <b>vers ${((i + 1) % st.chain.length) + 1} : ${syn.name} ×${syn.mult}</b>` : ''}</span>`
    );
  }

  private renderRules(st: ComboState): string {
    const out = ['<p class="cp-title">Règles de cuisine <small>vérifiées avant chaque coup</small></p>'];
    if (st.ruleSlots <= 0) {
      out.push('<p class="cp-hint">Se débloquent dans la Carte du chef (branche Cuisine, « Règles de cuisine »).</p>');
      return out.join('');
    }
    out.push('<div class="rules">');
    for (let i = 0; i < st.ruleSlots; i++) {
      const r = st.rules[i] ?? null;
      const conds = ['<option value="">— règle vide —</option>', ...CONDITIONS.map((c) => `<option value="${c.id}"${r?.cond === c.id ? ' selected' : ''}>${c.label}</option>`)].join('');
      const cur = r ? encodeAct(r.act) : '';
      const acts = [
        ...st.moves.map((m) => `<option value="move:${m}"${cur === `move:${m}` ? ' selected' : ''}>jouer ${MOVES[m].name}</option>`),
        ...TARGET_ROLES.map((t) => `<option value="target:${t.role}"${cur === `target:${t.role}` ? ' selected' : ''}>cibler ${t.label}</option>`),
      ].join('');
      out.push(
        `<div class="rule"><span class="rn">${i + 1}</span><label>Si <select data-rule-cond="${i}" data-key="rc${i}" aria-label="Condition de la règle ${i + 1}">${conds}</select></label>` +
          `<label>alors <select data-rule-act="${i}" data-key="ra${i}" aria-label="Action de la règle ${i + 1}"${r ? '' : ' disabled'}>${acts}</select></label></div>`,
      );
    }
    out.push('</div><p class="cp-hint">Une règle « jouer » remplace le coup suivant (repos 5 s) ; « cibler » change la priorité.</p>');
    return out.join('');
  }

  private renderMoves(st: ComboState): string {
    const tags = TAGS.filter((t) => st.moves.some((m) => MOVES[m].tags.includes(t)));
    if (this.filter && !tags.includes(this.filter)) this.filter = null;
    const chip = (t: MoveTag | null, label: string) =>
      `<button type="button" class="fchip${this.filter === t ? ' active' : ''}" data-filter="${t ?? ''}" data-key="f-${t ?? 'all'}" aria-pressed="${this.filter === t}">${label}</button>`;
    const out = [`<p class="cp-title">Coups connus <small>${st.moves.length} / ${ALL_MOVES.length}</small></p>`];
    const jump = st.ruleSlots > 0 ? '<button type="button" class="fchip torules" data-torules data-key="torules">Règles ↓</button>' : '';
    out.push(`<div class="filters">${jump}${chip(null, 'Tous')}${tags.map((t) => chip(t, tagName(t))).join('')}</div><div class="moves">`);
    // Coup précédent l'emplacement choisi : on signale les coups qui s'y enchaînent bien.
    const i = this.selected;
    const prev = i === null || !st.chain.length ? null : st.chain[(Math.min(i, st.chain.length) - 1 + st.chain.length) % st.chain.length];
    for (const m of st.moves) {
      const mv = MOVES[m];
      if (this.filter && !mv.tags.includes(this.filter)) continue;
      const at = st.chain.indexOf(m);
      const lv = masteryOf(st.mastery[m] ?? 0).level;
      const syn = prev && prev !== m ? synergyFor(prev, m) : null;
      const k = PERK_LEVELS.findIndex((p) => p > lv);
      const cost = lessonCost(m, lv);
      out.push(
        `<div class="mcard${at >= 0 ? ' used' : ''}">` +
          `<button type="button" class="move-card" data-move="${m}" data-drag="move" data-key="move-${m}" title="${mv.desc}">` +
          `<span class="grip" aria-hidden="true">⠿</span><b>${moveIcon(m)}${mv.name}${at >= 0 ? ` <em class="inchain">en place ${at + 1}</em>` : ''}</b>` +
          `<span class="tags">${tagText(m)}</span>${syn ? `<span class="msyn">✦ ${syn.name} ×${syn.mult}</span>` : ''}<span class="mdesc">« ${mv.desc} »</span></button>` +
          `<div class="mast"><span>Maîtrise <b>${lv}</b></span><span class="xpbar"><i data-xp="${m}"></i></span>` +
          (lv < MAX_LEVEL
            ? `<button type="button" class="lesson${canAfford(st.ingredients, cost) ? ' can' : ''}" data-lesson="${m}" data-key="lesson-${m}" aria-disabled="${!canAfford(st.ingredients, cost)}" title="Leçon : ${needText(cost)}">Leçon<small>${needText(cost)}</small></button>`
            : '<span class="maxed">Maître</span>') +
          `</div>${k >= 0 ? `<p class="perk">Niv. ${PERK_LEVELS[k]} : ${perkLabels(m)[k]}</p>` : ''}</div>`,
      );
    }
    out.push('</div>');
    return out.join('');
  }

  private renderKitchen(st: ComboState, todo: Recipe[]): string {
    const out = ['<p class="cp-title">Garde-manger</p><div class="gauges">'];
    for (const t of ING_TYPES) {
      const max = Math.max(t === 'epice' ? 3 : 30, ...todo.map((r) => r.needs[t] ?? 0));
      out.push(
        `<div class="gauge" style="--gc:${ING_COLOR[t]}"><span>${ING_NAME[t]}</span><b data-have="${t}">0</b><span class="gbar"><i data-gauge="${t}" data-max="${max}"></i></span></div>`,
      );
    }
    out.push('</div><p class="cp-hint">Chaque ennemi lâche son type d’ingrédient. Les épices viennent des caïds, parfois des costauds.</p>');

    out.push('<p class="cp-title">Recettes <small>fiches obtenues</small></p>');
    if (todo.length) {
      out.push('<div class="recipes">');
      for (const r of todo) {
        const ok = canAfford(st.ingredients, r.needs);
        const needs = ING_TYPES.filter((t) => r.needs[t])
          .map((t) => `<span data-need="${t}" data-n="${r.needs[t]}"></span>`)
          .join('');
        const mv = MOVES[r.move];
        out.push(
          `<div class="recipe"><b>${moveIcon(r.move)}${mv.name}</b><span class="needs">${needs}</span><span class="rdesc">${tagText(r.move)} — « ${mv.desc} »</span>` +
            `<button type="button" class="cook${ok ? ' can' : ''}" data-cook="${r.move}" data-key="cook-${r.move}" aria-disabled="${!ok}">Cuisiner</button></div>`,
        );
      }
      out.push('</div>');
    } else {
      out.push('<p class="cp-hint">Aucune fiche en attente. Les caïds en donnent.</p>');
    }

    out.push(this.renderLessons(st));

    const unknown = ALL_MOVES.filter((m) => RECIPE_BY_MOVE[m] && !st.sheets.includes(m) && !st.moves.includes(m));
    // Les écoles à part : leurs fiches se gagnent à l'izakaya et à la Cambuse.
    const schoolOf = (m: AttackMove) => (MOVES[m].tags.includes('sabre') ? 1 : MOVES[m].tags.includes('lele') ? 2 : 0);
    for (const [school, title, where] of [[0, 'À découvrir', ''], [1, 'École du sabre', ' à l’izakaya'], [2, 'École du lélé', ' à la Cambuse']] as const) {
      const list = unknown.filter((m) => schoolOf(m) === school);
      if (!list.length) continue;
      out.push(`<p class="cp-title">${title} <small>${list.length} fiches${where}</small></p><div class="unknown">`);
      for (const m of list) out.push(`<div class="ghost-card"><b>???</b><span>${sheetHint(m)}</span></div>`);
      out.push('</div>');
    }
    return out.join('');
  }

  /** Téléphone : toutes les leçons au même endroit, les possibles d'abord. */
  private renderLessons(st: ComboState): string {
    const rows = st.moves
      .map((m) => {
        const lv = masteryOf(st.mastery[m] ?? 0).level;
        const cost = lessonCost(m, lv);
        return { m, lv, cost, ok: lv < MAX_LEVEL && canAfford(st.ingredients, cost) };
      })
      .sort((a, b) => Number(b.ok) - Number(a.ok))
      .map(({ m, lv, cost, ok }) => {
        const k = PERK_LEVELS.findIndex((p) => p > lv);
        return (
          `<div class="lrow"><span class="lname"><b>${moveIcon(m)}${MOVES[m].name}</b> Maîtrise ${lv}<span class="xpbar"><i data-xp="${m}"></i></span>` +
          `${k >= 0 ? `<span class="perk">Niv. ${PERK_LEVELS[k]} : ${perkLabels(m)[k]}</span>` : ''}</span>` +
          (lv < MAX_LEVEL
            ? `<button type="button" class="lesson${ok ? ' can' : ''}" data-lesson="${m}" data-key="klesson-${m}" aria-disabled="${!ok}">Leçon<small>${needText(cost)}</small></button>`
            : '<span class="maxed">Maître</span>') +
          '</div>'
        );
      });
    return `<div class="tel-lessons"><p class="cp-title">Leçons</p>${rows.join('')}</div>`;
  }

  // --- Clic / tap ------------------------------------------------------------

  /** Pose un coup sur un emplacement ; un coup déjà présent ailleurs est échangé. */
  private place(i: number, m: AttackMove): void {
    const st = this.hooks.get();
    const j = st.chain.indexOf(m);
    this.note = j >= 0 && j !== i && i < st.chain.length ? 'Un seul exemplaire par coup : les deux emplacements sont échangés.' : '';
    this.hooks.setChain(placeMove(st.chain, i, m));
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
    if (d.view) {
      this.view = d.view as View;
      this.root.scrollTop = 0;
    } else if (d.torules !== undefined) {
      const rules = this.root.querySelector<HTMLElement>('.rules-sec');
      const head = this.root.querySelector<HTMLElement>('.views')?.offsetHeight ?? 0;
      let box: HTMLElement | null = this.root;
      while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
      if (rules && box) box.scrollTop += rules.getBoundingClientRect().top - box.getBoundingClientRect().top - head;
      return;
    } else if (d.filter !== undefined) {
      this.filter = (d.filter || null) as MoveTag | null;
    } else if (d.slot !== undefined) {
      const i = Number(d.slot);
      this.note = '';
      this.selected = this.selected === i ? null : i;
    } else if (d.move) {
      const m = d.move as AttackMove;
      const at = st.chain.indexOf(m);
      if (this.selected === null && at >= 0) {
        // Déjà dans la chaîne : on montre où, pour le déplacer.
        this.selected = at;
        this.note = `Déjà en place ${at + 1}. Choisis un autre coup, ou glisse-le ailleurs.`;
      } else {
        const i = this.selected ?? (st.chain.length < st.slots ? st.chain.length : 0);
        this.place(i, m);
        // Enchaîne sur l'emplacement suivant : on compose vite au clavier ou au doigt.
        this.selected = this.selected === null ? null : (Math.min(i, st.chain.length) + 1) % st.slots;
      }
    } else if (d.reco !== undefined) {
      const r = recommendChain(st.moves, st.slots, st.mastery, st.crit, st.chain);
      this.selected = null;
      if (r.chain.join() === st.chain.join()) {
        this.note = 'Ta chaîne est déjà la meilleure avec ces coups. Gaspard n’a rien à redire. C’est rare.';
      } else {
        this.undo = { from: [...st.chain], to: r.chain.join() };
        this.hooks.setChain(r.chain);
        this.note = `${r.synergies} synergie${r.synergies > 1 ? 's' : ''}, environ +${Math.max(1, Math.round(r.gain * 100))} % de dégâts.${r.chain.length < Math.min(st.slots, st.moves.length) ? ` Volontairement ${r.chain.length} coups : les plus forts reviennent plus souvent.` : ''} « C’est ce que je disais depuis le début. »`;
      }
    } else if (d.recoUndo !== undefined) {
      if (this.undo) this.hooks.setChain(this.undo.from);
      this.undo = null;
      this.note = 'Chaîne précédente remise en place.';
    } else if (d.lesson) {
      this.hooks.lesson(d.lesson as AttackMove);
    } else if (d.cook) {
      this.hooks.cook(d.cook as AttackMove);
    } else if (d.buyslot) {
      const price = Number(d.buyslot);
      if (st.coins >= price) this.hooks.buySlot(price);
    }
    this.refresh(true);
  }

  private onChange(e: Event): void {
    const sel = e.target as HTMLSelectElement;
    const st = this.hooks.get();
    if (sel.dataset.ruleCond !== undefined) {
      const i = Number(sel.dataset.ruleCond);
      const cur = st.rules[i] ?? null;
      this.hooks.setRule(i, sel.value ? { cond: sel.value as CondId, act: cur?.act ?? defaultRule().act } : null);
    } else if (sel.dataset.ruleAct !== undefined) {
      const i = Number(sel.dataset.ruleAct);
      const cur = st.rules[i];
      if (cur) this.hooks.setRule(i, { cond: cur.cond, act: decodeAct(sel.value) });
    }
    this.refresh(true);
  }

  // --- Glisser-déposer (pointeur : souris et doigt) ----------------------------

  private onDown(e: PointerEvent): void {
    if (e.button > 0) return;
    this.pressing = true;
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-drag]');
    if (!t) return;
    // Au doigt, on ne glisse que depuis la poignée : le reste de la carte fait défiler la liste.
    // Sur téléphone il n'y a pas de poignée : on maintient, ou on tire de côté (drag-tel.ts).
    const hold = e.pointerType === 'touch' && estTel();
    if (e.pointerType === 'touch' && !hold && !(e.target as HTMLElement).closest('.grip')) return;
    const src: DragSrc = t.dataset.drag === 'move' ? { kind: 'move', move: t.dataset.move as AttackMove } : { kind: 'slot', i: Number(t.dataset.slot) };
    this.drag = { src, ghost: null, x0: e.clientX, y0: e.clientY, id: e.pointerId };
    if (hold) {
      this.tel.press(
        e,
        () => this.drag && this.lift(this.drag, e.clientX, e.clientY),
        () => (this.drag = null),
      );
    }
  }

  private lift(d: NonNullable<ComboEditor['drag']>, x: number, y: number): void {
    d.ghost = document.createElement('div');
    d.ghost.className = 'drag-ghost';
    d.ghost.textContent = d.src.kind === 'move' ? MOVES[d.src.move].name : MOVES[this.hooks.get().chain[d.src.i]].name;
    d.ghost.style.transform = `translate(${x}px, ${y}px)`;
    document.body.appendChild(d.ghost);
  }

  private onMove(e: PointerEvent): void {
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
    // Défilement automatique près des bords : la chaîne et les coups ne tiennent pas
    // toujours ensemble à l'écran.
    if (!this.tel.follow(e)) {
      const r = this.root.getBoundingClientRect();
      if (e.clientY < r.top + 40) this.root.scrollTop -= 14;
      else if (e.clientY > r.bottom - 40) this.root.scrollTop += 14;
    }
    for (const s of this.root.querySelectorAll('.slot.over')) s.classList.remove('over');
    this.slotAt(e.clientX, e.clientY)?.classList.add('over');
  }

  private onUp(e: PointerEvent): void {
    this.pressing = false;
    this.tel.stop();
    const d = this.drag;
    if (!d || e.pointerId !== d.id) return;
    if (d.ghost) {
      this.suppressClick = true;
      setTimeout(() => (this.suppressClick = false), 50);
      const slot = this.slotAt(e.clientX, e.clientY);
      if (slot && slot.dataset.slot !== undefined) {
        const j = Number(slot.dataset.slot);
        this.place(j, d.src.kind === 'move' ? d.src.move : this.hooks.get().chain[d.src.i]);
        if (d.src.kind === 'slot') this.note = '';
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
