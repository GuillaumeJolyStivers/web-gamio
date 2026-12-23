// La rangée des capacités d'Iris, dans le trait de celle de Gaspard (`.abilities`).
// Sur ordinateur les deux rangées sont empilées ; sur petit écran, un bouton bascule
// de l'une à l'autre. « Auto » vaut pour les deux héros.

import { IRIS_ABILITIES, type IrisAbilities, type IrisAbilityDef, type IrisAbilityId } from '../game/iris';
import { stageLabel } from '../game/waves';

export const IRIS_KEYS: Record<string, IrisAbilityId> = { u: 'doubleDose', i: 'nappage', o: 'chaine', l: 'bouillon', n: 'paravent' };

const svg = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS: Record<IrisAbilityId, [string, string]> = {
  doubleDose: ['Double', svg('<path fill="currentColor" d="M3 6h7l-1 6H7l-1 8H4zM14 6h7l-1 14h-2l-1-8h-2z"/>')],
  nappage: ['Nappage', svg('<path fill="currentColor" d="M2 8h20v3q-1 3-3 0-1 8-4 8t-2-6q-2 4-4 0-2 9-5 4z"/>')],
  chaine: ['Chaîne', svg('<path fill="currentColor" d="M12 1l3 7 7-3-4 7 5 4-8 1 1 7-5-5-6 4 2-7-6-3 7-2-2-8z"/>')],
  bouillon: ['Bouillon', svg('<path fill="currentColor" d="M3 11h15a0 0 0 0 1 0 0 8 8 0 0 1-15 0zM18 12h2a3 3 0 0 1-2 5z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M7 8q-2-2 0-5M13 8q-2-2 0-5"/>')],
  paravent: ['Mousse', svg('<g fill="currentColor"><circle cx="7" cy="16" r="5"/><circle cx="16" cy="15" r="6"/><circle cx="11" cy="8" r="4"/><circle cx="19" cy="6" r="2"/></g>')],
};
const KEY_OF = (id: IrisAbilityId) => Object.keys(IRIS_KEYS).find((k) => IRIS_KEYS[k] === id)!.toUpperCase();

export class IrisAbilityBar {
  private buttons: { def: IrisAbilityDef; el: HTMLButtonElement; time: HTMLElement; shown: string }[];
  private auto: HTMLButtonElement;

  constructor(
    root: HTMLElement,
    private abilities: () => IrisAbilities,
    activate: (id: IrisAbilityId) => void,
    toggleAuto: () => void,
  ) {
    root.innerHTML =
      IRIS_ABILITIES.map((a) => `<button class="ability" type="button" data-iris="${a.id}"><span class="ab-face">${ICONS[a.id][1]}<span class="ab-name">${ICONS[a.id][0]}</span></span><kbd>${KEY_OF(a.id)}</kbd><span class="ab-time"></span></button>`).join('') +
      '<button class="ab-auto" type="button" aria-pressed="false" title="Lancer les capacités des deux héros automatiquement (touche K)">Auto</button>';
    this.buttons = IRIS_ABILITIES.map((def) => {
      const el = root.querySelector<HTMLButtonElement>(`[data-iris="${def.id}"]`)!;
      el.addEventListener('click', () => activate(def.id));
      return { def, el, time: el.querySelector<HTMLElement>('.ab-time')!, shown: '' };
    });
    this.auto = root.querySelector<HTMLButtonElement>('.ab-auto')!;
    this.auto.addEventListener('click', toggleAuto);
  }

  refresh(autoOn: boolean): void {
    const ab = this.abilities();
    for (const b of this.buttons) {
      const { def, el } = b;
      const locked = !ab.unlocked(def);
      const cd = locked ? 0 : ab.cd[def.id];
      const active = ab.left[def.id];
      const label = locked ? stageLabel(def.unlockStage) : cd > 0 ? String(Math.ceil(cd)) : '';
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
      el.setAttribute('aria-disabled', String(locked || cd > 0));
      el.setAttribute('aria-label', locked ? `${def.name} (Iris) : verrouillé (${label})` : cd > 0 ? `${def.name} (Iris) : recharge ${label} s` : `${def.name} (Iris)`);
      el.title = `${def.name} : ${def.desc} Recharge ${def.cooldown} s.`;
      b.time.textContent = locked ? label.replace('-', '\u2011') : label;
    }
    if (this.auto.getAttribute('aria-pressed') !== String(autoOn)) this.auto.setAttribute('aria-pressed', String(autoOn));
  }
}
