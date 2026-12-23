// Icônes des dix coups au bois lélé : une vignette par geste, montrée dans l'éditeur de
// combos (les autres coups n'en ont pas).

import { isLele, type LeleMove } from '../game/moves-lele';

const ICONES: Record<LeleMove, string> = {
  tourLele:
    '<g transform="translate(20 17) rotate(180)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g><path d="M8 33q12 8 24 0M11 28q9 5 18 0M14 23q6 3 12 0" fill="none" stroke="#ffd34d" stroke-width="2.4" stroke-linecap="round"/>',
  chiquetaille:
    '<g transform="translate(14 24) rotate(52)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g><path d="M20 30l10-20M26 33l10-20M32 34l6-12" stroke="#ff5a4a" stroke-width="2.6" stroke-linecap="round"/>',
  lacherCuillere:
    '<g transform="translate(14 18) rotate(125)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g><circle cx="28" cy="16" r="7" fill="#f2b51e" stroke="#8a4a08" stroke-width="1.6"/><path d="M24 30q4 6 8 0M20 34h16" fill="none" stroke="#ffcf4a" stroke-width="2.4" stroke-linecap="round"/><path d="M28 24v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/>',
  blaff:
    '<path d="M8 34q2-18 8-8 4-22 8-10 4-10 6 6 4-6 4 12z" fill="#2ab8b8" stroke="#0e5a6a" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 35h30" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(27 11) rotate(215) scale(.7)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g>',
  roussir:
    '<g transform="translate(17 18) rotate(128)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g><path d="M16 36c-3-6 3-7 3-12 4 4 2 7 4 8 1-3 2-4 2-7 6 6 4 12-2 13z" fill="#ff6a12" stroke="#1d1410" stroke-width="1.4"/><path d="M4 37h32" stroke="#ffb02a" stroke-width="2.4" stroke-linecap="round"/>',
  coupPilon:
    '<g transform="translate(20 17)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g><ellipse cx="20" cy="33" rx="16" ry="5" fill="none" stroke="#fff" stroke-width="2.2"/><ellipse cx="20" cy="33" rx="9" ry="2.6" fill="none" stroke="#ff6a4a" stroke-width="2"/>',
  ouvrirCoco:
    '<path d="M5 22q0 13 11 14l-2-10 4-5-5-9q-8 2-8 10z" fill="#6aa832" stroke="#2a4a12" stroke-width="1.8"/><path d="M35 22q0 13-12 14l2-10-4-5 6-9q8 2 8 10z" fill="#6aa832" stroke="#2a4a12" stroke-width="1.8"/><path d="M19 12l5 9-4 5 2 10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/><path d="M12 8l3 4M28 8l-3 4M20 4v6" stroke="#ffd34d" stroke-width="2.2" stroke-linecap="round"/>',
  roulerDombre:
    '<circle cx="24" cy="23" r="11" fill="#f4e4c0" stroke="#8a6a3a" stroke-width="1.8"/><path d="M19 20q5-5 10 0t-3 9" fill="none" stroke="#c8a060" stroke-width="2.2" stroke-linecap="round"/><path d="M2 17h9M4 24h7M2 31h11M10 36h27" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
  leleMoulinet:
    '<ellipse cx="20" cy="22" rx="16" ry="11" fill="none" stroke="#fff" stroke-width="2.4" stroke-dasharray="22 8"/><g transform="translate(18 22) rotate(75)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g>',
  grandeMarmite:
    '<path d="M6 21h28q0 15-14 15T6 21z" fill="#3a3842" stroke="#1d1410" stroke-width="1.8"/><ellipse cx="20" cy="21" rx="15" ry="4" fill="#eaa021" stroke="#1d1410" stroke-width="1.4"/><path d="M11 20q9-9 18 0M14 13q6-7 12 0" fill="none" stroke="#ffd34d" stroke-width="2.4" stroke-linecap="round"/><g transform="translate(28 11) rotate(225) scale(.65)"><path d="M0 14V-6" stroke="#c8915a" stroke-width="3.2" stroke-linecap="round"/><path d="M0-6l-7-5M0-6l-4-9M0-6v-10M0-6l4-9M0-6l7-5" stroke="#e8c08a" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cy="-6" r="2.6" fill="#8a5a30"/></g>',
};

export const moveIcon = (id: string): string =>
  isLele(id)
    ? `<svg class="mv-ico" viewBox="0 0 40 40" width="28" height="28" style="vertical-align:middle;margin-right:4px;flex:none;border-radius:7px;background:#1f5a5a" aria-hidden="true" focusable="false">${ICONES[id]}</svg>`
    : '';
