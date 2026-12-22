// Barre des capacités : boutons ronds (recharge en secteur, durée en anneau, verrou)
// et interrupteur de lancement automatique. Le HTML est dans index.html.

import { ABILITIES, type Abilities, type AbilityDef, type AbilityId } from '../game/abilities';

interface Button {
  def: AbilityDef;
  el: HTMLButtonElement;
  time: HTMLElement;
  /** Dernier état affiché : on ne touche au DOM que s'il change. */
  shown: string;
}

export class AbilityBar {
  private buttons: Button[];
  private auto: HTMLButtonElement;

  constructor(
    root: HTMLElement,
    private abilities: Abilities,
    private activate: (id: AbilityId) => void,
  ) {
    this.buttons = ABILITIES.map((def) => {
      const el = root.querySelector<HTMLButtonElement>(`[data-ability="${def.id}"]`)!;
      el.addEventListener('click', () => this.activate(def.id));
      return { def, el, time: el.querySelector<HTMLElement>('.ab-time')!, shown: '' };
    });
    this.auto = root.querySelector<HTMLButtonElement>('.ab-auto')!;
    this.auto.addEventListener('click', () => {
      this.abilities.toggleAuto();
      this.refresh();
    });
    this.refresh();
  }

  refresh(): void {
    for (const b of this.buttons) {
      const { def, el } = b;
      const locked = !this.abilities.unlocked(def);
      const cd = locked ? 0 : this.abilities.cooldownLeft(def.id);
      const active = this.abilities.activeLeft(def.id);
      const label = locked ? def.lockLabel : cd > 0 ? String(Math.ceil(cd)) : '';
      const cdPct = Math.round((cd / def.cooldown) * 100);
      const onPct = def.duration ? Math.round((active / def.duration) * 100) : 0;
      const state = `${locked}|${label}|${cdPct}|${onPct}`;
      if (state === b.shown) continue;
      b.shown = state;
      el.style.setProperty('--cd', `${cdPct}%`);
      el.style.setProperty('--on', `${onPct}%`);
      el.classList.toggle('locked', locked);
      el.classList.toggle('cooling', cd > 0);
      el.classList.toggle('active', onPct > 0);
      el.classList.toggle('ready', !locked && cd <= 0);
      // `aria-disabled` plutôt que `disabled` : le bouton reste atteignable à la manette.
      el.setAttribute('aria-disabled', String(locked || cd > 0));
      el.setAttribute(
        'aria-label',
        locked ? `${def.name} : verrouillé (${def.lockLabel})` : cd > 0 ? `${def.name} : recharge ${label} s` : def.name,
      );
      el.title = `${def.name} : ${this.abilities.describe(def)} Recharge ${def.cooldown} s.`;
      // Trait d'union insécable : « Stage 1-3 » ne se coupe qu'entre les deux mots.
      b.time.textContent = label.replace('-', '\u2011');
    }
    const on = String(this.abilities.auto);
    if (this.auto.getAttribute('aria-pressed') !== on) this.auto.setAttribute('aria-pressed', on);
  }
}
