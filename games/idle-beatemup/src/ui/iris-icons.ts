// Dessins de l'interface d'Iris (SVG, trait encre comme le portrait de la barre de vie) :
// un flacon souple par sauce, une vignette par réaction, les portraits du dialogue.

import { SAUCES, type ReactionId, type SauceId } from '../game/sauces';
import { IRIS_PORTRAIT } from '../render/iris-portrait';
import { GASPARD_PORTRAIT } from './healthbar';

const INK = '#1d1410';
const svg = (box: string, body: string, cls = ''): string => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

/** Ce que porte l'étiquette du flacon : la sauce se reconnaît sans la couleur. */
const EMBLEM: Record<SauceId, string> = {
  // Piment
  piquante: '<path d="M13 22c6 1 11 5 9 13 6-3 7-10 3-15-3-3-9-3-12 2z" fill="#d22b1c"/><path d="M16 19c-1-3 0-5 3-6" fill="none" stroke="#3d7a22" stroke-width="2.4"/>',
  // Rondelle de citron
  acide: '<circle cx="20" cy="25" r="9" fill="#ffe95a"/><path d="M20 17v16M12 25h16M14.5 19.5l11 11M25.500 19.500l-11 11" stroke="#a9a200" stroke-width="1.3"/>',
  // Goutte d'huile
  grasse: '<path d="M20 15c5 7 8 10 8 14a8 8 0 0 1-16 0c0-4 3-7 8-14z" fill="#f2b51e"/><path d="M16 29q0 4 4 5" fill="none" stroke="#fff6cf" stroke-width="2"/>',
  // Sucre en morceaux
  sucree: '<g fill="#fff3da"><path d="M12 24h9v9h-9zM20 18h9v9h-9z"/></g><path d="M12 24h9v9h-9zM20 18h9v9h-9z" fill="none" stroke="#8a4a10" stroke-width="1.5"/>',
  // Cristaux de sel
  salee: '<g fill="#fff" stroke="#59636b" stroke-width="1.2"><path d="M15 24l5-5 5 5-5 5z"/><path d="M12 31l3-3 3 3-3 3zM23 31l3-3 3 3-3 3z"/></g>',
  // Bulles
  mousse: '<g fill="#dcebff" stroke="#4d6a92" stroke-width="1.4"><circle cx="16" cy="28" r="6"/><circle cx="25" cy="24" r="4.500"/><circle cx="21" cy="18" r="3"/></g>',
};

/** Flacon souple à la couleur de la sauce. */
export function sauceIcon(id: SauceId): string {
  const c = SAUCES[id].color;
  return svg(
    '0 0 40 48',
    `<path d="M17 2h6l1 6h-8z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M14 8h12v4c6 2 8 6 8 11v18q0 5-6 5H12q-6 0-6-5V23c0-5 2-9 8-11z" fill="${c}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
      `<rect x="9" y="14" width="22" height="24" rx="6" fill="#f4ecdc" stroke="${INK}" stroke-width="1.4"/>` +
      EMBLEM[id] +
      `<path d="M9.500 22v18" stroke="#fff" stroke-opacity=".6" stroke-width="2.4" stroke-linecap="round"/>`,
    'ir-ico',
  );
}

const flame = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-22c2 8 12 11 12 22C12 9 6 14 0 14S-12 9-12 1c0-6 4-7 5-13 4 3 3 6 5 8 2-5 0-11 2-18z" fill="#ff5a12" stroke="${INK}" stroke-width="2"/><path d="M0-4c1 4 6 6 6 11 0 4-3 6-6 6s-6-2-6-6c0-4 4-6 6-11z" fill="#ffd21e"/></g>`;

const PICTURE: Record<ReactionId, string> = {
  huilePimentee:
    `<path d="M4 50q10-8 22-4t24-3q10 2 10 8-4 7-22 6t-24 1Q2 57 4 50z" fill="#f2b51e" stroke="${INK}" stroke-width="2"/>` +
    flame(20, 34, 0.9) + flame(46, 40, 0.65) + flame(34, 30, 1.2),
  caramelisation:
    `<path d="M14 54c-5-28 6-46 18-46s23 18 18 46z" fill="#e8901c" fill-opacity=".75" stroke="${INK}" stroke-width="2.4"/>` +
    `<circle cx="32" cy="34" r="11" fill="#9a6a2a"/><path d="M27 32l4 2M37 32l-4 2M28 40q4-3 8 0" stroke="${INK}" stroke-width="2" fill="none"/>` +
    `<path d="M24 14l6 10-5 7M44 22l-7 8 8 8-4 8" fill="none" stroke="#fff4d0" stroke-width="2.6" stroke-linejoin="round"/>` +
    `<path d="M8 56h48" stroke="#8a4a08" stroke-width="5" stroke-linecap="round"/>`,
  effervescence:
    `<path d="M20 58l5-22h14l5 22z" fill="#8a5a3a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<g fill="#fff" stroke="#4d6a92" stroke-width="1.8"><circle cx="32" cy="32" r="10"/><circle cx="21" cy="26" r="7"/><circle cx="43" cy="24" r="8"/><circle cx="31" cy="17" r="8"/><circle cx="14" cy="42" r="5"/><circle cx="51" cy="40" r="5"/><circle cx="44" cy="10" r="4"/><circle cx="18" cy="11" r="3.500"/></g>`,
  emulsion:
    `<path d="M10 40Q32 58 54 20" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M10 40Q32 58 54 20" fill="none" stroke="#f2b51e" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M10 24Q32 2 54 46" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M10 24Q32 2 54 46" fill="none" stroke="#c3e41c" stroke-width="4" stroke-linecap="round"/>` +
    `<g stroke="${INK}" stroke-width="2"><circle cx="10" cy="32" r="8" fill="#c3e41c"/><circle cx="54" cy="33" r="8" fill="#f2b51e"/><circle cx="32" cy="32" r="6" fill="#eee27a"/></g>`,
  marinade:
    `<path d="M8 28h48q0 28-24 28T8 28z" fill="#e9d3ee" stroke="${INK}" stroke-width="2.4"/><path d="M11 33h42q-2 20-21 20T11 33z" fill="#8a2f72"/>` +
    `<circle cx="32" cy="28" r="11" fill="#d89a5a" stroke="${INK}" stroke-width="2"/><path d="M21 33h22" stroke="#e9d3ee" stroke-width="2"/>` +
    `<path d="M14 40q6-8 12-2-6 8-12 2zM40 44q4-9 11-5-4 9-11 5z" fill="#5c8a2c" stroke="${INK}" stroke-width="1.4"/>` +
    `<g fill="#fff" stroke="#59636b"><path d="M20 10l3-3 3 3-3 3zM38 6l3-3 3 3-3 3zM46 16l3-3 3 3-3 3z"/></g>`,
};

export const reactionIcon = (id: ReactionId): string => svg('0 0 64 64', PICTURE[id], 'ir-ico');

/** Un seul portrait par héros : celui de sa barre de vie. */
export const PORTRAIT_IRIS = IRIS_PORTRAIT;
export const PORTRAIT_GASPARD = GASPARD_PORTRAIT;
