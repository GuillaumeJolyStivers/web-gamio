// Portrait d'Iris pour la barre de vie, dans le trait de `GASPARD_PORTRAIT`
// (ui/healthbar.ts) : dessin SVG 64 × 64, quatre expressions.
//
// BRANCHEMENT : const barre = new HealthBar(el); barre.setHero(IRIS_BAR_HERO);
// Les groupes `p-ok`, `p-mi`, `p-bas`, `p-ko` sont déjà pilotés par healthbar.css.

const svg = (box: string, body: string): string => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

/** Un grand œil : blanc, iris vert d'eau, pupille, deux reflets, cils relevés. */
const oeil = (x: number, sens: 1 | -1, r = 3.4): string =>
  `<ellipse cx="${x}" cy="33" rx="5" ry="4.3" fill="#fbf7ee"/>` +
  `<circle cx="${x}" cy="33.300" r="${r}" fill="#2fa58c" stroke="#14574a" stroke-width=".9"/>` +
  `<circle cx="${x}" cy="33.500" r="${r * 0.46}" fill="#1d1020"/>` +
  `<circle cx="${x - 1.2}" cy="31.800" r="1.200" fill="#fff"/><circle cx="${x + 1.2}" cy="35" r=".6" fill="#fff"/>` +
  `<path d="M${x - 5.2 * sens} 32q${2.5 * sens}-4.200 ${6 * sens}-3.800t${5 * sens} 2.300l${2 * sens}-2" fill="none" stroke="#2a1018" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

export const IRIS_PORTRAIT = svg('0 0 64 64',
  '<circle cx="32" cy="32" r="32" fill="#e9dcc0"/>' +
  // Le panache : la volute qui dépasse en haut à gauche.
  '<path d="M27 11C20 0 5 4 4 18c-1 9 4 15 11 14-4-2-6-6-4-10 2 2 5 2 6 0-3-2-2-6 2-7z" fill="#c4521f" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M9 22q-1-10 9-13" fill="none" stroke="#e8793a" stroke-width="2" stroke-linecap="round"/>' +
  // Manteau violet, chemise, foulard citron.
  '<path d="M9 64q1-10 14-12l9 4 9-4q13 2 14 12z" fill="#7a37a8" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M25 53l7 11 7-11z" fill="#efe6d2"/>' +
  '<path d="M27.500 46h9v8h-9z" fill="#d99672" stroke="#1d1410" stroke-width="1.4"/>' +
  '<path d="M22 52q10 7 20 0l1 4-7 3 1 5-5-3-5 3 1-5-7-3z" fill="#bbe032" stroke="#1d1410" stroke-width="1.5" stroke-linejoin="round"/>' +
  // Oreilles et gouttes citron, puis le visage au menton pointu.
  '<g fill="#e0a07c" stroke="#1d1410" stroke-width="1.5"><ellipse cx="15.500" cy="35" rx="3" ry="4.500"/><ellipse cx="48.500" cy="35" rx="3" ry="4.500"/></g>' +
  '<g fill="#bbe032" stroke="#1d1410" stroke-width=".9"><circle cx="15.500" cy="41" r="1.800"/><circle cx="48.500" cy="41" r="1.800"/></g>' +
  '<path d="M17 24q0-11 15-11t15 11v11q-1 8-9 13.500-6 4.500-12 0-8-5.500-9-13.500z" fill="#ecb38c" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  // Joues roses, taches de rousseur, giclée de sauce.
  '<g fill="#ef7a6a" opacity=".45"><ellipse cx="21.500" cy="40" rx="3.500" ry="2.200"/><ellipse cx="42.500" cy="40" rx="3.500" ry="2.200"/></g>' +
  '<g fill="#a5603f"><circle cx="21" cy="38.500" r=".6"/><circle cx="23.500" cy="39.700" r=".6"/><circle cx="20" cy="41" r=".6"/><circle cx="43" cy="38.500" r=".6"/><circle cx="40.800" cy="39.700" r=".6"/></g>' +
  '<path d="M44 42q3-2 3 1t-3 2-1-1.500z" fill="#d8341c"/><circle cx="41.500" cy="45" r=".9" fill="#d8341c"/>' +
  '<path d="M31 37q-1.500 3 1 3.500t2-1" fill="none" stroke="#9a5236" stroke-width="1.3" stroke-linecap="round"/>' +
  // Frange balayée et mèche citron, mèches devant les oreilles.
  '<path d="M16 34q-4-14 4-20 9-8 21-3 9 5 7 23-3-6-3-11-7 1-13-5-4 8-13 9-1 3-3 7z" fill="#c4521f" stroke="#1d1410" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M33 15q-3 8-13 11 5-1 9-3-1 2-3 3 9-2 11-9z" fill="#bbe032" stroke="#1d1410" stroke-width=".9" stroke-linejoin="round"/>' +
  '<path d="M17 27q-4 10 1 18-1-8 2-14zM47 27q4 10-1 18 1-8-2-14z" fill="#c4521f" stroke="#1d1410" stroke-width="1.4" stroke-linejoin="round"/>' +
  // Lunettes relevées sur le front.
  '<path d="M16 17q16-7 32 0" fill="none" stroke="#2c2430" stroke-width="2.600"/>' +
  '<g fill="#9fe3ee" stroke="#1d1410" stroke-width="5.200"><circle cx="24.500" cy="15" r="5"/><circle cx="39.500" cy="15" r="5"/></g>' +
  '<g fill="#9fe3ee" stroke="#d9a441" stroke-width="2.600"><circle cx="24.500" cy="15" r="5"/><circle cx="39.500" cy="15" r="5"/></g>' +
  '<path d="M29.500 15h5" stroke="#d9a441" stroke-width="2"/><g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"><path d="M22 13q1.500-2.500 4-2M37 13q1.500-2.500 4-2"/></g>' +
  // En forme : grands yeux pétillants, sourcils hauts, sourire en coin.
  '<g class="p-ok">' + oeil(24.5, 1) + oeil(39.5, -1) +
  '<path d="M19 27q4-3.500 10-1.500M35 26.500q5-2 10 0" fill="none" stroke="#8a3414" stroke-width="1.8" stroke-linecap="round"/>' +
  '<path d="M25.500 43q7 3 13.500-1.500-1.500 6.500-7 6.500t-6.500-5z" fill="#59161f" stroke="#8a2a30" stroke-width="1.3" stroke-linejoin="round"/>' +
  '<path d="M27 43.800q5.500 1.700 10.500-.9l-1 1.900q-4.500 1.600-8.500.5z" fill="#fff8ee"/></g>' +
  // Blessée : elle grimace mais note encore.
  '<g class="p-mi">' + oeil(24.5, 1, 2.7) + oeil(39.5, -1, 2.7) +
  '<path d="M19 24.500l10 3.500M45 24.500l-10 3.500" stroke="#8a3414" stroke-width="2.200" stroke-linecap="round"/>' +
  '<path d="M26 45q3-2.500 6 0t6-.500" fill="none" stroke="#8a2a30" stroke-width="2.200" stroke-linecap="round"/></g>' +
  // Critique : un œil fermé, l'autre affolé, dents serrées, goutte.
  '<g class="p-bas">' + oeil(39.5, -1, 2) +
  '<path d="M20 30l8 3.500-8 2.500" fill="none" stroke="#2a1018" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M19 26.500l10-2.500M45 26.500l-10-2.500" stroke="#8a3414" stroke-width="2.200" stroke-linecap="round"/>' +
  '<path d="M25 43q7-2 14 0l-2 4.500q-5 1.500-10 0z" fill="#fff8ee" stroke="#8a2a30" stroke-width="1.500" stroke-linejoin="round"/><path d="M26 45.200h12M29 43v5M32 42.500v5.800M35 43v5" stroke="#8a2a30" stroke-width=".7"/>' +
  '<path d="M52 24q-5 7 0 9t0-9z" fill="#8fd3f4" stroke="#1d1410" stroke-width="1.4"/></g>' +
  // K.O. : des spirales, la langue, une fumerolle violette.
  '<g class="p-ko" fill="none" stroke="#1d1410" stroke-linecap="round">' +
  '<path d="M24.500 33a1 1 0 0 1 2 0 2 2 0 0 1-4 0 3 3 0 0 1 6 0 4 4 0 0 1-8 0M39.500 33a1 1 0 0 1 2 0 2 2 0 0 1-4 0 3 3 0 0 1 6 0 4 4 0 0 1-8 0" stroke-width="1.4"/>' +
  '<path d="M26 44q6-3 12 0-2 4-6 4t-6-4z" fill="#59161f" stroke-width="1.500"/><path d="M31 46q1 8 5 5t0-5.500z" fill="#e86a6a" stroke-width="1.300"/>' +
  '<path d="M52 20q-4-3 0-6t-1-7" stroke="#a86ad0" stroke-width="2.200"/></g>');

/** À donner à `HealthBar.setHero`. */
export const IRIS_BAR_HERO = { name: 'Iris', portrait: IRIS_PORTRAIT };
