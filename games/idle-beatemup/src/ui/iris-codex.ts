// Carnet de chimie : chaque sauce et chaque réaction découvertes, avec son dessin,
// le principe réel en une phrase et la note d'Iris. Le reste en silhouette.
//
// MODE D'EMPLOI (branchement)
//   const carnet = new IrisCodex(document.body, () => ({ sauces: connues, reactions: vues }));
//   carnet.open();   // carnet.close() ; Échap et le bouton ferment ; carnet.isOpen
// `reactions` : celles déjà provoquées (événement 'reaction' du moteur), à sauvegarder.

import './iris.css';
import { REACTIONS, REACTION_IDS, SAUCES, SAUCE_IDS, type ReactionId, type SauceId } from '../game/sauces';
import { IRIS_LINES } from '../content/lines-iris';
import { formeIcon, reactionIcon, sauceIcon } from './iris-icons';
import { FORMES } from '../game/formes';
import { sourceText } from './iris-formes';

export interface CodexState {
  sauces: readonly SauceId[];
  reactions: readonly ReactionId[];
  /** Secondes formes cuisinées, et fiches reçues. */
  forms2?: readonly SauceId[];
  sheets2?: readonly SauceId[];
}

export class IrisCodex {
  private el: HTMLElement;
  private tab: 'sauces' | 'reactions' = 'sauces';
  private back: HTMLElement | null = null;

  constructor(
    host: HTMLElement,
    private get: () => CodexState,
  ) {
    this.el = document.createElement('div');
    this.el.className = 'ir-codex';
    this.el.hidden = true;
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-label', 'Carnet de chimie');
    host.appendChild(this.el);
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const b = t.closest<HTMLElement>('button');
      if (t === this.el || b?.dataset.close !== undefined) this.close();
      else if (b?.dataset.tab) {
        this.tab = b.dataset.tab as 'sauces' | 'reactions';
        this.render();
        this.el.querySelector<HTMLElement>(`[data-tab="${this.tab}"]`)?.focus();
      }
    });
    this.el.addEventListener('keydown', (e) => {
      // Les touches du jeu ne passent pas à travers le carnet.
      e.stopPropagation();
      if (e.key === 'Escape') this.close();
    });
  }

  get isOpen(): boolean {
    return !this.el.hidden;
  }

  open(tab: 'sauces' | 'reactions' = this.tab): void {
    this.tab = tab;
    this.back = document.activeElement as HTMLElement | null;
    this.el.hidden = false;
    this.render();
    this.el.querySelector<HTMLElement>('[data-close]')?.focus();
  }

  close(): void {
    this.el.hidden = true;
    this.back?.focus?.();
  }

  dispose(): void {
    this.el.remove();
  }

  private render(): void {
    const st = this.get();
    const n = this.tab === 'sauces' ? [st.sauces.length, SAUCE_IDS.length] : [st.reactions.length, REACTION_IDS.length];
    const tab = (id: 'sauces' | 'reactions', label: string) => `<button type="button" class="ir-tab${this.tab === id ? ' active' : ''}" data-tab="${id}" aria-pressed="${this.tab === id}">${label}</button>`;
    const pages =
      this.tab === 'sauces'
        ? SAUCE_IDS.map((id) => {
            const d = SAUCES[id];
            if (!st.sauces.includes(id)) return this.blank(sauceIcon(id), 'Sauce inconnue', 'Une fiche à gagner sur un caïd de l’izakaya.');
            return this.page(sauceIcon(id), d.color, d.name, `${d.effectName} : ${d.effect}`, d.principle, d.quip, this.forme(st, id));
          })
        : REACTION_IDS.map((id) => {
            const d = REACTIONS[id];
            if (!st.reactions.includes(id)) {
              const hint = st.sauces.includes(d.first) ? `Indice : pose d’abord la sauce ${SAUCES[d.first].name.toLowerCase()}…` : 'Il te manque une sauce.';
              return this.blank(reactionIcon(id), 'Réaction inconnue', hint);
            }
            const order = `${SAUCES[d.first].name} → ${SAUCES[d.second].name}`;
            return this.page(reactionIcon(id), d.color, d.name, `<em>${order}</em> ${d.effect}`, d.principle, IRIS_LINES.exaltee.reaction[id][0]);
          });
    this.el.innerHTML =
      `<div class="ir-book"><header><h2>Carnet de chimie <small>${n[0]} / ${n[1]}</small></h2><button type="button" class="ir-btn" data-close aria-label="Fermer le carnet">✕</button></header>` +
      `<nav>${tab('sauces', 'Sauces')}${tab('reactions', 'Réactions')}</nav><div class="ir-pages">${pages.join('')}</div></div>`;
  }

  /** La seconde forme de la sauce, en bas de sa page. */
  private forme(st: CodexState, id: SauceId): string {
    const f = FORMES[id];
    const cooked = st.forms2?.includes(id);
    const state = cooked ? `${f.vu} ${f.effet}` : st.sheets2?.includes(id) ? 'Fiche obtenue : à cuisiner dans la Cuisine d’Iris.' : `${sourceText(id)}.`;
    return `<div class="ir-second${cooked ? '' : ' off'}">${formeIcon(id)}<p><b>Seconde forme : ${f.name}</b>${state}</p></div>`;
  }

  private page(icon: string, color: string, name: string, effect: string, principle: string, note: string, extra = ''): string {
    return (
      `<article style="--sc:${color}"><div class="ir-draw">${icon}</div><h3>${name}</h3><p class="ir-effect">${effect}</p>` +
      `<p class="ir-fact"><b>En vrai</b> ${principle}</p><p class="ir-note">« ${note} » <span>Iris</span></p>${extra}</article>`
    );
  }

  private blank(icon: string, name: string, hint: string): string {
    return `<article class="unknown"><div class="ir-draw">${icon}</div><h3>${name}</h3><p class="ir-effect">${hint}</p></article>`;
  }
}
