// Petites icônes des statistiques d'objet, dans le trait du portrait (contour d'encre).

import type { StatKey } from '../game/gear';

const svg = (body: string) =>
  `<svg class="sicon" viewBox="0 0 24 24" aria-hidden="true" stroke="#1d1410" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

export const STAT_ICON: Record<StatKey, string> = {
  atk: svg('<path d="M3 17L17 3q5 1 4 7L10 19z" fill="#dfe5e9"/><path d="M3 17l4 4 3-2-4-4z" fill="#8a4a22"/>'),
  hp: svg('<path d="M12 21C-4 11 4-1 12 7c8-8 16 4 0 14z" fill="#e8483a"/>'),
  armor: svg('<path d="M12 2l9 3v7q-1 7-9 10-8-3-9-10V5z" fill="#a9b0b6"/><path d="M12 6v12" fill="none" stroke="#fff"/>'),
  regen: svg('<path d="M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="#fbf7ee"/><path d="M17 10q5 0 3 5l-3 1M8 2v4M12 2v4" fill="none" stroke="#7ed36b" stroke-width="2"/>'),
  rate: svg('<path d="M13 2L4 14h6l-1 8 10-13h-6z" fill="#ffd34d"/>'),
  crit: svg('<circle cx="12" cy="12" r="9" fill="#fbf7ee"/><circle cx="12" cy="12" r="4" fill="#d23a22"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5" fill="none"/>'),
  coins: svg('<circle cx="12" cy="12" r="9" fill="#f0c648"/><circle cx="12" cy="12" r="5" fill="none" stroke="#9a6a10"/>'),
  heavy: svg('<path d="M4 3h16v11H4z" fill="#c3cad0"/><path d="M10 14h4v8h-4z" fill="#8a4a22"/>'),
  quick: svg('<path d="M2 7h11M2 12h8M2 17h11" fill="none" stroke="#8fd3f4" stroke-width="2.6"/><path d="M13 5l9 7-9 7z" fill="#dfe5e9"/>'),
  vsBig: svg('<circle cx="12" cy="13" r="9" fill="#c0392b"/><path d="M7 10l4 2M17 10l-4 2M8 17q4-3 8 0M9 4l3-3 3 3" fill="none"/>'),
};
