// Portrait de Noé pour la barre de vie, dans le trait de `GASPARD_PORTRAIT`
// (ui/healthbar.ts) et d'`IRIS_PORTRAIT` : dessin SVG 64 × 64, quatre expressions.
//
// BRANCHEMENT : const barre = new HealthBar(el); barre.setHero(NOE_BAR_HERO);
// Les groupes `p-ok`, `p-mi`, `p-bas`, `p-ko` sont déjà pilotés par healthbar.css.

const svg = (box: string, body: string): string => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;

const TRAIT = '#1d1410';

/** Un œil en amande, iris ambre : `h` règle l'ouverture, sans cils. */
const oeil = (x: number, h: number, r = 2.3): string =>
  `<path d="M${x - 5.2} 31.500q5.200-${h} 10.400 0-5.200 ${h * 0.8}-10.400 0z" fill="#f7f0e8" stroke="${TRAIT}" stroke-width=".8"/>` +
  `<circle cx="${x + 0.4}" cy="31.500" r="${r}" fill="#b06c16" stroke="#4a2a0c" stroke-width=".7"/>` +
  `<circle cx="${x + 0.4}" cy="31.600" r="${r * 0.46}" fill="#140a0c"/><circle cx="${x - 0.5}" cy="30.600" r=".75" fill="#fff"/>` +
  `<path d="M${x - 5.4} 31.500q5.400-${h + 0.6} 10.800 0" fill="none" stroke="#2a161a" stroke-width="1.7" stroke-linecap="round"/>`;

/** Un manche de couteau qui dépasse derrière l'épaule. */
const manche = (d: string, couleur: string): string =>
  `<path d="${d}" fill="none" stroke="${TRAIT}" stroke-width="7.400" stroke-linecap="round"/>` +
  `<path d="${d}" fill="none" stroke="${couleur}" stroke-width="4.400" stroke-linecap="round"/>`;

export const NOE_PORTRAIT = svg('0 0 64 64',
  '<circle cx="32" cy="32" r="32" fill="#e9dcc0"/>' +
  // La signature : les deux grands manches croisés derrière les épaules.
  manche('M19 56L7.500 30', '#35b7cf') + manche('M45 56L56.500 30', '#c4843c') +
  '<path d="M9.500 34.500l1.500 3.400M54.500 34.500L53 37.900" stroke="#dfe6ec" stroke-width="5"/>' +
  // Veste cobalt, col écru en V, bretelles fauves.
  `<path d="M10 64q1-10 14-12.500l8 4 8-4q13 2.500 14 12.500z" fill="#2f5fc4" stroke="${TRAIT}" stroke-width="2" stroke-linejoin="round"/>` +
  `<path d="M27 46h10v9l-5 8-5-8z" fill="#c5855f" stroke="${TRAIT}" stroke-width="1.4" stroke-linejoin="round"/>` +
  `<path d="M27 50.500l5 12.500-8-9zM37 50.500L32 63l8-9z" fill="#f1e6cf" stroke="${TRAIT}" stroke-width="1.2" stroke-linejoin="round"/>` +
  '<path d="M17 55l4 9M47 55l-4 9" stroke="#c97a2b" stroke-width="3.600"/>' +
  // Le chignon ficelé comme un rôti, et ses mèches échappées.
  `<path d="M37 9q9-7 13 1-6-2-9 2z" fill="#1d171f" stroke="${TRAIT}" stroke-width="1"/>` +
  `<ellipse cx="33" cy="9.500" rx="9.500" ry="8" fill="#1d171f" stroke="${TRAIT}" stroke-width="1.6"/>` +
  '<path d="M27.500 6q4-3.500 9-1.500" fill="none" stroke="#6a5480" stroke-width="1.6" stroke-linecap="round"/>' +
  '<g fill="none" stroke-width="1.7"><path d="M24 12q9 4 18 0M30 2q-3 8 0 15M37 2.500q3 7 0 14.500" stroke="#fbf5ea"/>' +
  '<path d="M24 12q9 4 18 0M30 2q-3 8 0 15M37 2.500q3 7 0 14.500" stroke="#e03a2c" stroke-dasharray="2.400 2.400"/></g>' +
  // Oreilles (l'anneau à sa droite), puis la mâchoire franche.
  `<g fill="#bd825c" stroke="${TRAIT}" stroke-width="1.5"><ellipse cx="15.800" cy="33" rx="3" ry="4.600"/><ellipse cx="48.200" cy="33" rx="3" ry="4.600"/></g>` +
  '<circle cx="15" cy="39.500" r="2.400" fill="none" stroke="#f4f8fc" stroke-width="1.300"/>' +
  `<path d="M17 24q0-11 15-11t15 11v13l-4 9-7 6.500h-8l-7-6.500-4-9z" fill="#cd9068" stroke="${TRAIT}" stroke-width="2" stroke-linejoin="round"/>` +
  // Ombre de barbe du soir.
  '<path d="M18.500 39q3 5 8 3.500 3-1.500 5.500-1.500t5.500 1.500q5 1.500 8-3.500l-2.500 7-7 6.200h-8l-7-6.200z" fill="#5a3c3c" opacity=".24"/>' +
  // Nez droit.
  '<path d="M31.500 30.500l-2 9q3 2.400 6 0l-1.500-2" fill="none" stroke="#86482e" stroke-width="1.400" stroke-linecap="round" stroke-linejoin="round"/>' +
  // Cheveux tirés en arrière, tempes courtes, la mèche rebelle.
  `<path d="M16.500 31q-3-19 15.500-19.500t15.500 19.500q-3-5-3.500-9-5-5-12-4.500-8 .5-12 5-1 4-3.500 9z" fill="#1d171f" stroke="${TRAIT}" stroke-width="1.6" stroke-linejoin="round"/>` +
  '<path d="M20 20q5-5 11-5M36 14.500q5 1 8 4.500" fill="none" stroke="#6a5480" stroke-width="1.300" stroke-linecap="round"/>' +
  `<path d="M33 17q10 1 10.500 8t-1.500 9q0-7-4-9.500-3-2-8-3z" fill="#1d171f" stroke="${TRAIT}" stroke-width="1" stroke-linejoin="round"/>` +
  // Le brin de ficelle qui pend devant l'oreille.
  '<path d="M25 13q-10 3-10.500 12t2 17" fill="none" stroke="#fbf5ea" stroke-width="1.500"/><path d="M25 13q-10 3-10.500 12t2 17" fill="none" stroke="#e03a2c" stroke-width="1.500" stroke-dasharray="2.200 2.200"/>' +
  // Le pansement bleu de cuisine sur la pommette droite.
  `<g transform="rotate(-18 21.500 38.500)"><rect x="16.800" y="36.200" width="9.600" height="4.600" rx="2" fill="#2f9df0" stroke="${TRAIT}" stroke-width=".9"/><rect x="19.600" y="36.800" width="4" height="3.400" rx=".6" fill="#bfe4ff"/></g>` +
  // En forme : regard vif, un sourcil relevé, sourire en coin.
  '<g class="p-ok">' + oeil(24.5, 4.6) + oeil(39.5, 4.6) +
  '<path d="M18 25.500l12 2.800M34.500 25q5.500-4.500 12-2.500" fill="none" stroke="#171016" stroke-width="3.200" stroke-linejoin="round" stroke-linecap="round"/>' +
  '<path d="M25 44.500q7 2.500 15-3-1 7-7.500 7t-7.500-4z" fill="#4e1a1e" stroke="#8e4038" stroke-width="1.300" stroke-linejoin="round"/>' +
  '<path d="M26.500 45q6 1.500 12-2.300l-1.200 2.400q-4.800 2.100-9.600 1z" fill="#fbf3e6"/></g>' +
  // Blessé : sourcils bas, les yeux plissés, les dents serrées.
  '<g class="p-mi">' + oeil(24.5, 3, 1.9) + oeil(39.5, 3, 1.9) +
  '<path d="M18 24l12 5M46 24l-12 5" stroke="#171016" stroke-width="3.200" stroke-linecap="round"/>' +
  '<path d="M25.500 43.500q6.500-1.500 13 0l-1.500 4q-5 1.500-10 0z" fill="#fbf3e6" stroke="#8e4038" stroke-width="1.500" stroke-linejoin="round"/>' +
  '<path d="M26.500 45.500h11M29.500 43.200v5.300M32 43v5.700M34.500 43.200v5.300" stroke="#8e4038" stroke-width=".7"/></g>' +
  // Critique : un œil fermé, l'autre rond, souffle court, goutte de sueur.
  '<g class="p-bas">' + oeil(39.5, 6, 1.6) +
  '<path d="M20 29l8.500 3-8.500 3" fill="none" stroke="#2a161a" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M18.500 26.500l11-3M45.500 26.500l-11-3" stroke="#171016" stroke-width="3" stroke-linecap="round"/>' +
  '<ellipse cx="32.500" cy="45.500" rx="5" ry="4.200" fill="#4a1218" stroke="#8e4038" stroke-width="1.400"/><path d="M29 43h7v1.800h-7z" fill="#fbf3e6"/>' +
  `<path d="M53 23q-5 7 0 9t0-9z" fill="#8fd3f4" stroke="${TRAIT}" stroke-width="1.400"/></g>` +
  // K.O. : paupières closes, la langue dehors, ses petits couteaux qui tournent.
  `<g class="p-ko" stroke="${TRAIT}" stroke-linecap="round" stroke-linejoin="round">` +
  '<path d="M19.500 30.500q5 4.500 10 0M34.500 30.500q5 4.500 10 0" fill="none" stroke-width="2.200"/>' +
  '<path d="M18.500 24.500l11 1M45.500 24.500l-11 1" fill="none" stroke-width="2.800"/>' +
  '<path d="M26 44q6-2.500 12 0-2 4-6 4t-6-4z" fill="#4a1218" stroke-width="1.500"/><path d="M31.500 46q1 8 5 5t0-5.500z" fill="#e0686a" stroke-width="1.300"/>' +
  [[9, 16, -35], [52, 14, 40], [56, 46, 110]].map(([x, y, a]) =>
    `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0-7q3 3 1.500 7h-2.500z" fill="#dfe6ec" stroke-width=".9"/><rect x="-1.600" y="0" width="3.200" height="5.500" rx="1.200" fill="#f2c12e" stroke-width=".9"/></g>`).join('') +
  '</g>');

/** À donner à `HealthBar.setHero`. */
export const NOE_BAR_HERO = { name: 'Noé', portrait: NOE_PORTRAIT };
