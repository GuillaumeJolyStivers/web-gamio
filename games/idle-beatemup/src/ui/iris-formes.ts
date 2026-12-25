// Les deux formes d'une sauce, telles que le joueur les choisit : le tir de base (pastille
// ronde ①) et la seconde forme (pastille carrée ②), avec ce qu'il manque pour l'avoir.
// Données : game/formes.ts.

import { canAfford } from '../game/collection';
import { FORMES, parSeconde } from '../game/formes';
import { ING_NAME, ING_TYPES, type IngType, type Larder } from '../game/ingredients';
import { SAUCES, type SauceId } from '../game/sauces';
import { LOCK } from './wardrobe-icons';
import type { SauceChainState } from './iris-chain';

const par = (n: number) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/s`;
const cibles = (n: number) => `${n} cible${n > 1 ? 's' : ''}`;

export const formeBadge = (forme: 1 | 2): string => `<i class="ir-f f${forme}" aria-hidden="true">${forme}</i>`;

/** Ce qu'il faut battre. */
export const sourceText = (id: SauceId): string => `Vaincre ${FORMES[id].caidName} (V${FORMES[id].version})`;

/** La recette, avec ce qu'on a déjà quand le garde-manger est donné. */
export function recetteText(recette: Partial<Record<IngType, number>>, have?: Larder): string {
  return ING_TYPES.filter((t) => recette[t])
    .map((t) =>
      have
        ? `<em class="${have[t] >= recette[t]! ? 'got' : ''}">${ING_NAME[t]} ${Math.floor(Math.min(have[t], recette[t]!))}/${recette[t]}</em>`
        : `${recette[t]} ${ING_NAME[t]}`,
    )
    .join(have ? ' ' : ' + ');
}

/** Une des deux cases d'une ligne de sauce : choisir, cuisiner, ou savoir quoi battre. */
export function formeCard(st: SauceChainState, id: SauceId, forme: 1 | 2): string {
  const d = SAUCES[id];
  const f = FORMES[id];
  const known = st.known.includes(id);
  const cooked = !!st.forms2?.includes(id);
  const on = known && (st.form?.[id] ?? 1) === forme;
  const name = forme === 1 ? 'Tir de base' : f.name;
  const badge = formeBadge(forme);
  if (known && (forme === 1 || cooked)) {
    const stat = forme === 1 ? `1 cible · ${par(d.dmg / d.cadence)}` : `${cibles(f.cibles)} · ${par(parSeconde(f).tout)}`;
    return (
      `<button type="button" class="ir-forme${on ? ' on' : ''}" data-forme="${forme}" data-de="${id}" data-key="forme-${id}-${forme}" aria-pressed="${on}" aria-label="${d.name}, ${name}, ${stat}"${forme === 2 ? ` title="${f.effet}"` : ''}>` +
      `${badge}<span><b>${name}</b><small>${stat}</small>${forme === 2 ? `<small class="ir-effet">${f.effet}</small>` : ''}</span>` +
      `<i class="ir-coche" aria-hidden="true">${on ? '✓' : ''}</i></button>`
    );
  }
  if (forme === 1) return `<div class="ir-forme lock">${badge}<span><b>${name}</b><small class="ir-src">${LOCK}Sauce à préparer d’abord</small></span></div>`;
  if (cooked || st.sheets2?.includes(id)) {
    const ok = !!st.ingredients && canAfford(st.ingredients, f.recette);
    const body = `${badge}<span><b>${name}</b><small class="ir-src">★ Fiche obtenue : ${known ? 'à cuisiner' : 'prépare d’abord la sauce'}</small><small class="ir-needs">${recetteText(f.recette, st.ingredients)}</small></span>`;
    if (!known) return `<div class="ir-forme todo">${body}</div>`;
    return (
      `<div class="ir-forme todo">${body}` +
      `<button type="button" class="cook${ok ? ' can' : ''}" data-cookforme="${id}" data-key="cookforme-${id}" aria-disabled="${!ok}" aria-label="Cuisiner ${f.name}">Cuisiner</button></div>`
    );
  }
  return `<div class="ir-forme lock">${badge}<span><b>${name}</b><small class="ir-src">${LOCK}${sourceText(id)}</small></span></div>`;
}
