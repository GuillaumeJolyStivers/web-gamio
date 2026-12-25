// Les cinq couteaux de l'éditeur de gestes : une forme de lame ET une couleur de manche
// par famille, pour ne jamais s'en remettre à la couleur seule.

import type { Famille } from '../game/noe-contrat';
import { MANCHES } from '../render/noe-matiere';

export const FAMILLES: Famille[] = ['eminceur', 'petit', 'pain', 'desosseur', 'filet'];
export const FAMILLE_NOM: Record<Famille, string> = { eminceur: 'Éminceur', petit: 'Petit', pain: 'Pain', desosseur: 'Désosseur', filet: 'Filet' };

const LAMES: Record<Famille, string> = {
  eminceur: 'M13 13C18 7 25 4 30 3c-1 8-6 14-13 18z',
  petit: 'M15 15l8-8q2 5-2 10l-3 2z',
  pain: 'M13 15L27 2l4 3-2 3 1 2-3 2 1 3-3 1 0 3-4 1-2 2z',
  desosseur: 'M13 16c6-4 10-10 18-14-3 4-4 9-7 11s-4 4-7 7z',
  filet: 'M14 17C20 12 23 4 32 2c-4 4-5 12-15 18z',
};

export function knifeIcon(f: Famille): string {
  return (
    `<svg class="nc-knife" viewBox="0 0 34 34" aria-hidden="true"><path d="${LAMES[f]}" fill="#e9eef2" stroke="#1d1410" stroke-width="1.8" stroke-linejoin="round"/>` +
    `<path d="M3 29l9-11 5 5-10 9q-4 1-4-3z" fill="${MANCHES[f]}" stroke="#1d1410" stroke-width="1.8" stroke-linejoin="round"/></svg>`
  );
}

/** Une moitié de domino : le couteau sur sa couleur claire. */
export const half = (f: Famille, label: string): string => `<span class="nc-half nc-${f}" title="${label} : ${FAMILLE_NOM[f]}">${knifeIcon(f)}</span>`;
export const domino = (prend: Famille, finit: Famille): string => `<span class="nc-faces">${half(prend, 'Se prend avec')}${half(finit, 'Finit avec')}</span>`;

export const LOCK_ICON = '<svg class="nc-lock" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" d="M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3"/></svg>';
