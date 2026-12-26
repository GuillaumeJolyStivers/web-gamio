// Habillages de barre de vie des mondes (un par région, gagné sur son boss). Voir STYLE.md.

import './healthbar-mondes.css';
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

// --- La Cambuse : le perroquet du bout de la passerelle et le nœud de cordage. -----
const INK = 'stroke="#1d1410" stroke-width="1.400" stroke-linejoin="round" stroke-linecap="round"';
// Il regarde la jauge ; sous 25 %, il se cache les yeux (classes pq-voit et pq-cache).
const PARROT = svg('0 0 24 30',
  `<path d="M7 20l-4 9 7-4z" fill="#2a6f8f" ${INK}/>` +
  `<path d="M6 12q0-9 8-9t8 9q0 12-8 14-8-2-8-14z" fill="#d8432f" ${INK}/>` +
  `<path d="M11 3q1-3 6-2-2 1-1 3z" fill="#eaa021" ${INK}/>` +
  `<path d="M9 26l-1 3M15 26l1 3" ${INK}/>` +
  `<g class="pq-voit"><circle cx="15" cy="10" r="4" fill="#f6efe2" ${INK}/><circle cx="16.200" cy="10" r="1.700" fill="#1d1410"/>` +
  `<path d="M18 11q6 0 4 7-4-1-5-4z" fill="#f4d9a0" ${INK}/>` +
  `<path d="M6 14q7 0 7 9-7 0-7-9z" fill="#3f9a3a" ${INK}/></g>` +
  `<g class="pq-cache"><path d="M18 12q5 1 3 7-3-1-4-4z" fill="#f4d9a0" ${INK}/>` +
  `<path d="M4 20Q5 8 20 6l-2 3 4 1-3 2 2 3q-9 1-17 5z" fill="#3f9a3a" ${INK}/><path d="M8 16l9-6M9 19l10-5" stroke="#256a24" stroke-width="1.200"/></g>`);
const KNOT = svg('0 0 18 30',
  '<path d="M0 15h6" stroke="#1d1410" stroke-width="7"/><path d="M0 15h6" stroke="#c8a870" stroke-width="4.200"/>' +
  `<circle cx="10" cy="15" r="6.500" fill="#d8b884" ${INK}/>` +
  '<path d="M5 12q6 1 10 7M6 19q3-6 10-8M9 9q4 5 3 12" stroke="#8a6a40" stroke-width="1.500" fill="none"/>' +
  `<path d="M11 21l-1 8 3-1 2 1-1-9z" fill="#c8a870" ${INK}/>`);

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
  {
    id: 'cambuse',
    name: 'La planche du bord',
    description: '« Chaque coup, une planche à l’eau. La passerelle n’était déjà pas aux normes. »',
    world: 'cambuse',
    unlock: { type: 'caid', id: 'commodore' },
    vars: {
      '--plate': '#4a3426', '--edge': '#d8b884', '--text': '#f6ecd6', '--sub': '#d0bc98',
      '--rim': '#2a1c12', '--well': '#14586a', '--ok': '#4fae4a', '--mi': '#eea01c', '--bas': '#e0391f',
      '--clip': 'none',
    },
    planks: 10,
    start: PARROT,
    end: KNOT,
  },
];
