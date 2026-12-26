// Les Combos d'Iris, dans le HUD comme au Vestiaire : la chaîne de sauces (iris-chain.ts),
// les emplacements à acheter, ses règles « si… alors… », et la cuisine sur le
// garde-manger partagé avec Gaspard.

import type { SaveData } from '../core/save';
import { canAfford } from '../game/collection';
import { fmt } from '../game/economy';
import { ING_COLOR, ING_NAME, ING_TYPES, type IngType } from '../game/ingredients';
import { IRIS_CONDITIONS, decodeIrisAct, defaultIrisRule, encodeIrisAct, type IrisCondId } from '../game/iris';
import { IRIS_SLOT_COSTS, chooseForme, cookForme, formeTodo, sauceTodo } from '../game/iris-shop';
import { FORMES } from '../game/formes';
import { MAX_LEVEL } from '../game/mastery';
import { TARGET_ROLES } from '../game/rules';
import { MAX_CHAIN, SAUCES, SAUCE_IDS, SAUCE_SHEETS, sauceLessonCost, sauceLevel, type SauceId } from '../game/sauces';
import { SauceChainEditor } from './iris-chain';
import { formeIcon, sauceIcon } from './iris-icons';
import { recetteText } from './iris-formes';
import { gearNote } from './wardrobe-iris';

export interface IrisPanelHooks {
  save: () => SaveData;
  setChain: (chain: SauceId[]) => void;
  cook: (id: SauceId) => void;
  lesson: (id: SauceId) => void;
  buySlot: () => void;
  setRule: (i: number, value: { cond: string; act: string } | null) => void;
  ruleSlots: () => number;
  openCodex: () => void;
  /** Découvertes du carnet pas encore lues. */
  unread: () => number;
}

type View = 'chain' | 'kitchen';

const needText = (needs: Partial<Record<IngType, number>>) => ING_TYPES.filter((t) => needs[t]).map((t) => `${needs[t]} ${ING_NAME[t]}`).join(' + ');

export class IrisPanel {
  private view: View = 'chain';
  private views = document.createElement('div');
  private chainBox = document.createElement('div');
  private editorBox = document.createElement('div');
  private extra = document.createElement('div');
  private kitchen = document.createElement('div');
  private editor: SauceChainEditor;
  private sigs = ['', '', '', ''];

  constructor(
    private root: HTMLElement,
    private hooks: IrisPanelHooks,
  ) {
    this.views.className = 'views';
    this.chainBox.append(this.editorBox, this.extra);
    root.append(this.views, this.chainBox, this.kitchen);
    this.editor = new SauceChainEditor(this.editorBox, {
      get: () => {
        const i = hooks.save().heroes.iris;
        const price = i.slots < MAX_CHAIN ? IRIS_SLOT_COSTS[i.slots - 3] : undefined;
        const next = price === undefined ? null : { n: i.slots + 1, price, can: hooks.save().coins >= price };
        return {
          chain: i.chain, slots: i.slots, known: i.sauces, mastery: i.mastery, talents: i.talents, next,
          form: i.form, forms2: i.forms2, sheets2: i.sheets2, ingredients: hooks.save().ingredients,
        };
      },
      setChain: (c) => hooks.setChain(c),
      choose: (id, forme) => {
        if (chooseForme(hooks.save(), id, forme)) this.changed();
      },
      cookForme: (id) => this.cookSecond(id),
      setForms: (formes) => {
        for (const [id, n] of Object.entries(formes)) chooseForme(hooks.save(), id as SauceId, n);
      },
      buy: () => {
        hooks.buySlot();
        this.refresh();
      },
    });
    root.addEventListener('click', (e) => this.onClick(e));
    root.addEventListener('change', (e) => this.onChange(e));
  }

  /** Forme choisie ou cuisinée : la chaîne, inchangée, repasse par le jeu qui sauvegarde. */
  private changed(): void {
    this.hooks.setChain([...this.hooks.save().heroes.iris.chain]);
  }

  /** Cuisine la seconde forme et la choisit. */
  private cookSecond(id: SauceId): void {
    if (!cookForme(this.hooks.save(), id)) return;
    chooseForme(this.hooks.save(), id, 2);
    this.changed();
  }

  /** Reconstruit seulement ce qui a changé : appelé souvent pendant le combat. */
  refresh(force = false): void {
    if (!force && document.activeElement instanceof HTMLSelectElement && this.root.contains(document.activeElement)) return;
    if (force) this.sigs = ['', '', '', ''];
    const s = this.hooks.save();
    const iris = s.heroes.iris;
    const todo = sauceTodo(s);
    const todo2 = formeTodo(s);
    const ready = todo.filter((id) => canAfford(s.ingredients, SAUCES[id].recipe)).length + todo2.filter((id) => canAfford(s.ingredients, FORMES[id].recette)).length;
    const unread = this.hooks.unread();
    const focus = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const tab = (v: View, label: string) => `<button type="button" class="vtab${this.view === v ? ' active' : ''}" data-view="${v}" data-key="ir-view-${v}" aria-pressed="${this.view === v}">${label}</button>`;
    let changed = this.put(0, this.views,
      tab('chain', 'Chaîne') +
      tab('kitchen', `Cuisine${ready ? ` <span class="vcount">${ready}</span>` : todo.length + todo2.length ? ` (${todo.length + todo2.length})` : ''}`) +
      `<button type="button" class="vtab ir-codexbtn" data-codex data-key="ir-codex">Carnet${unread ? ` <span class="vcount">${unread}</span>` : ''}</button>`);
    this.chainBox.hidden = this.view !== 'chain';
    this.kitchen.hidden = this.view !== 'kitchen';

    const chainSig = JSON.stringify([iris.chain, iris.slots, iris.sauces, iris.sauces.map((id) => sauceLevel(iris.mastery, id)), iris.talents, s.coins >= (IRIS_SLOT_COSTS[iris.slots - 3] ?? Infinity), iris.form, iris.forms2, iris.sheets2, formeTodo(s).map((id) => canAfford(s.ingredients, FORMES[id].recette))]);
    if (chainSig !== this.sigs[1]) {
      this.sigs[1] = chainSig;
      this.editor.refresh();
    }
    if (this.view === 'chain') changed = this.put(2, this.extra, this.extraHtml(s)) || changed;
    else changed = this.put(3, this.kitchen, this.kitchenHtml(s, todo)) || changed;
    if (changed && focus) this.root.querySelector<HTMLElement>(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
  }

  private put(i: number, el: HTMLElement, html: string): boolean {
    if (this.sigs[i] === html) return false;
    this.sigs[i] = html;
    el.innerHTML = html;
    return true;
  }

  private extraHtml(s: SaveData): string {
    const iris = s.heroes.iris;
    const out: string[] = [];
    const price = IRIS_SLOT_COSTS[iris.slots - 3];
    if (iris.slots < MAX_CHAIN && price !== undefined) {
      const can = s.coins >= price;
      out.push(
        `<button type="button" class="slot locked ir-buy${can ? ' can' : ''}" data-buy data-key="ir-buy" aria-disabled="${!can}">` +
          `<span class="slot-n">${iris.slots + 1}</span><b>Nouvel emplacement</b><span class="price"><i class="coin"></i>${fmt(price)}</span></button>`,
      );
    }
    const n = this.hooks.ruleSlots();
    if (n > 0) {
      out.push('<p class="cp-title">Règles d’Iris</p><div class="rules">');
      for (let i = 0; i < n; i++) {
        const r = iris.rules[i] ?? null;
        const conds = '<option value="">—</option>' + IRIS_CONDITIONS.map((c) => `<option value="${c.id}"${r?.cond === c.id ? ' selected' : ''}>${c.label}</option>`).join('');
        const cur = r ? encodeIrisAct(r.act) : '';
        const opt = (v: string, label: string) => `<option value="${v}"${cur === v ? ' selected' : ''}>${label}</option>`;
        const acts =
          // Une règle tire la sauce sous la forme choisie plus haut.
          iris.sauces.map((id) => opt(`sauce:${id}`, `tirer ${SAUCES[id].name}${iris.form[id] === 2 ? ` · ${FORMES[id].name}` : ''}`)).join('') +
          TARGET_ROLES.map((t) => opt(`target:${t.role}`, `viser ${t.label}`)).join('') +
          opt('gaspard', 'suivre la cible de Gaspard');
        out.push(
          `<div class="rule"><span class="rn">${i + 1}</span><label>Si <select data-cond="${i}" data-key="irc${i}" aria-label="Condition de la règle ${i + 1} d’Iris">${conds}</select></label>` +
            `<label>alors <select data-act="${i}" data-key="ira${i}" aria-label="Action de la règle ${i + 1} d’Iris"${r ? '' : ' disabled'}>${acts}</select></label></div>`,
        );
      }
      out.push('</div>');
    }
    out.push(gearNote(s));
    return out.join('');
  }

  private kitchenHtml(s: SaveData, todo: SauceId[]): string {
    const iris = s.heroes.iris;
    const out = [
      '<p class="cp-title">Garde-manger <small>partagé avec Gaspard</small></p><ul class="ir-larder">',
      ...ING_TYPES.map((t) => `<li style="--ic:${ING_COLOR[t]}"><i></i>${ING_NAME[t]} <b>${fmt(s.ingredients[t])}</b></li>`),
      '</ul>',
    ];
    const row = (id: SauceId, sub: string, button: string) =>
      `<div class="ir-recipe" style="--sc:${SAUCES[id].color}">${sauceIcon(id)}<span><b>${SAUCES[id].name}</b><small>${sub}</small></span>${button}</div>`;
    if (todo.length) {
      out.push('<p class="cp-title">Sauces à préparer</p>');
      for (const id of todo) {
        const needs = SAUCES[id].recipe;
        const ok = canAfford(s.ingredients, needs);
        const list = ING_TYPES.filter((t) => needs[t]).map((t) => `<em class="${s.ingredients[t] >= needs[t]! ? 'got' : ''}">${ING_NAME[t]} ${fmt(Math.min(s.ingredients[t], needs[t]!))}/${needs[t]}</em>`).join(' ');
        out.push(row(id, `${SAUCES[id].effect}<br>${list}`, `<button type="button" class="cook${ok ? ' can' : ''}" data-cook="${id}" data-key="ir-cook-${id}" aria-disabled="${!ok}">Préparer</button>`));
      }
    }
    const todo2 = formeTodo(s);
    if (todo2.length) {
      out.push('<p class="cp-title">Secondes formes à cuisiner</p>');
      for (const id of todo2) {
        const f = FORMES[id];
        const ok = canAfford(s.ingredients, f.recette);
        out.push(
          `<div class="ir-recipe" style="--sc:${SAUCES[id].color}">${formeIcon(id)}<span><b>${f.name}</b><small>${f.effet}<br><span class="ir-needs">${recetteText(f.recette, s.ingredients)}</span></small></span>` +
            `<button type="button" class="cook${ok ? ' can' : ''}" data-cookforme="${id}" data-key="ir-kforme-${id}" aria-disabled="${!ok}">Cuisiner</button></div>`,
        );
      }
    }
    const missing = SAUCE_IDS.filter((id) => !iris.sauces.includes(id) && !todo.includes(id));
    if (missing.length) {
      out.push('<p class="cp-title">Fiches à gagner</p><ul class="ir-hints">');
      for (const id of missing) out.push(`<li>${SAUCES[id].name} : vaincre ${SAUCE_SHEETS.find((x) => x[1] === id)?.[2] ?? '?'} ${SAUCES[id].geste ? 'à la Cambuse' : 'à l’izakaya'}</li>`);
      out.push('</ul>');
    }
    out.push('<p class="cp-title">Leçons</p>');
    for (const id of iris.sauces) {
      const lv = sauceLevel(iris.mastery, id);
      const cost = sauceLessonCost(id, lv);
      const ok = canAfford(s.ingredients, cost);
      out.push(row(
        id,
        `Maîtrise ${lv}`,
        lv >= MAX_LEVEL ? '<span class="w-small">au maximum</span>' : `<button type="button" class="lesson${ok ? ' can' : ''}" data-lesson="${id}" data-key="ir-lesson-${id}" aria-disabled="${!ok}">Leçon<small>${needText(cost)}</small></button>`,
      ));
    }
    return out.join('');
  }

  private onClick(e: MouseEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t) || this.editorBox.contains(t)) return;
    const d = t.dataset;
    if (d.view) this.view = d.view as View;
    else if (d.codex !== undefined) this.hooks.openCodex();
    else if (d.buy !== undefined) this.hooks.buySlot();
    else if (d.cook) this.hooks.cook(d.cook as SauceId);
    else if (d.cookforme) this.cookSecond(d.cookforme as SauceId);
    else if (d.lesson) this.hooks.lesson(d.lesson as SauceId);
    else return;
    this.refresh();
  }

  private onChange(e: Event): void {
    const sel = e.target as HTMLSelectElement;
    const rules = this.hooks.save().heroes.iris.rules;
    if (sel.dataset.cond !== undefined) {
      const i = Number(sel.dataset.cond);
      const act = encodeIrisAct(rules[i]?.act ?? defaultIrisRule().act);
      this.hooks.setRule(i, sel.value ? { cond: sel.value as IrisCondId, act } : null);
    } else if (sel.dataset.act !== undefined) {
      const i = Number(sel.dataset.act);
      const cur = rules[i];
      if (cur) this.hooks.setRule(i, { cond: cur.cond, act: encodeIrisAct(decodeIrisAct(sel.value)) });
    } else return;
    this.sigs[2] = '';
    this.refresh(true);
  }
}
