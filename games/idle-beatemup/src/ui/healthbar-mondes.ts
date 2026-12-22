// Habillages de barre de vie des mondes (un par région, gagné sur son boss). Voir STYLE.md.

import type { BarSkin } from './healthbar';

const svg = (box: string, body: string): string => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

// --- Sushis (24×22) : riz dessous, garniture dessus. ---------------------------
const RICE = '<path d="M3 13q0-3 4-3h10q4 0 4 3v4q0 3-4 3H7q-4 0-4-3z" fill="#fffaf0" stroke="#1d1410" stroke-width="1.6"/><path d="M7 16h2M12 17.500h2M16 15h2" stroke="#cfc3a8" stroke-width="1.3" stroke-linecap="round"/>';
const slice = (fill: string): string => `<path d="M1.500 12q0-8 10.500-8t10.500 8q0 2-3 1-7-4-15 0-3 1-3-1z" fill="${fill}" stroke="#1d1410" stroke-width="1.6" stroke-linejoin="round"/>`;
const sushi = (body: string): string => svg('0 0 24 22', body);

const THON = sushi(RICE + slice('#d8313c') + '<path d="M7 7q4-2 8-.500" stroke="#ff8a86" stroke-width="1.6" fill="none" stroke-linecap="round"/>');
const SAUMON = sushi(RICE + slice('#ff8a3d') + '<path d="M6 10l3-4.500M11 9l3-4.500M16 10l2.500-3.500" stroke="#ffe0c2" stroke-width="1.5" stroke-linecap="round"/>');
const CREVETTE = sushi(RICE + slice('#ffc9a3') +
  '<path d="M7 9.500q1-3 2-4.500M11.500 9q1-3 2-4.800M16 9.500q.500-2 1.500-3.500" stroke="#e8542c" stroke-width="2" fill="none" stroke-linecap="round"/>' +
  '<path d="M20 9l3.500-5-.500 5 1 3z" fill="#e8542c" stroke="#1d1410" stroke-width="1.2" stroke-linejoin="round"/>');
const OMELETTE = sushi(RICE + '<path d="M3 6q9-3 18 0v6q-9-2-18 0z" fill="#ffd23f" stroke="#1d1410" stroke-width="1.6" stroke-linejoin="round"/><path d="M9.500 5h5v15h-5z" fill="#243528" stroke="#1d1410" stroke-width="1.2"/>');
const MAKI = sushi('<circle cx="12" cy="12" r="9.500" fill="#243528" stroke="#1d1410" stroke-width="1.6"/><circle cx="12" cy="12" r="6.800" fill="#fffaf0"/>' +
  '<path d="M9 9h4v4H9z" fill="#d8313c"/><path d="M13 11h3v4h-4v-2h1z" fill="#7fbf4a"/>');
const ROW = [THON, SAUMON, MAKI, CREVETTE, OMELETTE, THON, MAKI, SAUMON].join('');

export const WORLD_SKINS: BarSkin[] = [
  {
    id: 'bistrot',
    name: 'L’ardoise du bistrot',
    description: '« Plat du jour : moi. La baguette raccourcit, le service continue. »',
    world: 'bistrot',
    unlock: { type: 'caid', id: 'pot-au-feu' },
    vars: {
      '--plate': '#27302d', '--edge': '#8a5a30', '--text': '#f6f3e8', '--sub': '#b9c4bd',
      '--rim': '#e9e4d6', '--well': '#151b19', '--ok': '#dc9a38', '--mi': '#d9701a', '--bas': '#d03a1c',
      '--clip': 'inset(0 round 99px)',
    },
    start: '',
    // Le bâton de craie, posé au bout de l'ardoise.
    end: svg('0 0 16 30', '<path d="M4 25L9 6l5 1.500-5 19z" fill="#f6f3e8" stroke="#1d1410" stroke-width="1.4" stroke-linejoin="round"/><path d="M1 28h9M12 27h2" stroke="#f6f3e8" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>'),
  },
  {
    id: 'izakaya',
    name: 'La planche à sushis',
    description: '« Chaque coup, un sushi de moins. Personne ne paie, évidemment. »',
    world: 'izakaya',
    unlock: { type: 'caid', id: 'bol-sans-fond' },
    vars: {
      '--plate': '#e6bd82', '--edge': '#a8261a', '--text': '#2a150c', '--sub': '#64391f',
      '--rim': '#4a2416', '--well': '#7a5233', '--ok': '#5f9e4a', '--mi': '#e79a1e', '--bas': '#d3311c',
      '--clip': 'inset(0 round 6px)',
    },
    start: '',
    // Deux baguettes posées sur leur repose-baguettes.
    end: svg('0 0 24 30',
      '<path d="M5 27L18 2M11 28L22 4" stroke="#1d1410" stroke-width="4.600" stroke-linecap="round"/>' +
      '<path d="M5 27L18 2M11 28L22 4" stroke="#9c4a24" stroke-width="2.400" stroke-linecap="round"/>' +
      '<path d="M16.500 5L18 2M20.600 7L22 4" stroke="#ffd34d" stroke-width="2.400" stroke-linecap="round"/>' +
      '<path d="M2 24q7-4 14 2l-2 3q-6-4-11-2z" fill="#f6f3e8" stroke="#1d1410" stroke-width="1.300" stroke-linejoin="round"/>'),
    row: ROW,
    // La petite lanterne allumée (sans inscription).
    deco: svg('0 0 24 32',
      '<path d="M12 0v5" stroke="#1d1410" stroke-width="2"/><ellipse cx="12" cy="17" rx="10.500" ry="11" fill="#e8391f" stroke="#1d1410" stroke-width="1.600"/>' +
      '<ellipse cx="12" cy="17" rx="5.500" ry="8.500" fill="#ffb04a"/><ellipse cx="12" cy="17" rx="2.500" ry="6" fill="#ffe9a0"/>' +
      '<path d="M2.500 13q9.500 3 19 0M2.500 21q9.500 3 19 0" stroke="#8f1a0a" stroke-width="1" fill="none"/>' +
      '<path d="M7 5h10v3H7zM7 26h10v3H7z" fill="#2a150c" stroke="#1d1410"/><path d="M12 29v3" stroke="#ffd34d" stroke-width="2"/>'),
  },
];
