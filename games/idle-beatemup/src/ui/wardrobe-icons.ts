// Vignettes du Vestiaire : de petits dessins SVG (48 × 48), sans rendu 3D. La couleur
// principale suit la variable `--tint` de la vignette ; les silhouettes verrouillées
// sont les mêmes dessins, éteints par la feuille de style.

const SKIN = '#d9a06c';
const HAIR = 'var(--hair, #5a3a26)';
const TINT = 'var(--tint, #c8321f)';
const INK = '#1d1410';
const WHITE = '#f3efe4';
const STEEL = 'var(--tint, #c9d1d7)';

const svg = (body: string) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const p = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const line = (d: string, color: string, w = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const c = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

/** Tête de face, commune aux coiffes, coiffures et barbes. */
const head = (hat: string, under = '') =>
  under + p('M14 22q0-11 10-11t10 11v6q0 12-10 12T14 28z', SKIN) + c(19.5, 27, 1.7, INK) + c(28.5, 27, 1.7, INK) + hat;
const SHORT_HAIR = p('M14 23q-1-13 10-13t10 13q-3-6-10-6t-10 6z', HAIR);
const beard = (b: string) => head(SHORT_HAIR + b);

/** Buste de face, commun aux tenues. */
const torso = (body: string, deco = '') => p('M15 9l9 4 9-4 9 6-3 10-4-2v17H13V23l-4 2-3-10z', body, `stroke="${INK}" stroke-width="1.5"`) + deco;
const buttons = (color: string) => [20, 26, 32].map((y) => c(20, y, 1.4, color) + c(28, y, 1.4, color)).join('');
const apronTie = line('M13 14h22', '#8a7a6a', 2);
const knife = (blade: string, handle = '#4a2e1c') =>
  `<g transform="rotate(-38 24 24)">${blade}${p('M2 21h13v7H2z', handle)}${c(6, 24.5, 1.1, WHITE)}${c(11, 24.5, 1.1, WHITE)}</g>`;

/** Personnage en bâtons pour les attitudes. */
const figure = (arms: string, extra = '', legs = 'M24 29l-6 13M24 29l6 13') =>
  c(24, 11, 5.5, SKIN) + line(`M24 17v12${legs}`, WHITE, 3.5) + line(arms, WHITE, 3) + extra;
const blade = (d: string) => line(d, '#c9d1d7', 3.5);

const ICONS: Record<string, string> = {
  // --- Coiffes ---
  'coiffe:bandana': head(p('M13 21q0-12 11-12t11 12q-11-4-22 0z', TINT) + p('M33 18l8 2-5 3 4 5-8-4z', TINT)),
  'coiffe:aucune': head(SHORT_HAIR),
  'coiffe:foulard': head(p('M13 22q-1-14 11-13t12 14q-8-8-23-1z', TINT) + p('M13 20l-6 10 8-3z', TINT)),
  'coiffe:bandeau': head(SHORT_HAIR + line('M14 19q10-3 20 0', TINT, 4.5)),
  'coiffe:fichu': head(p('M12 24q-2-16 12-16t12 16l-4-6q-8-4-16 0z', TINT) + p('M20 38l4 6 4-6z', TINT) + c(19, 13, 1.3, WHITE) + c(29, 13, 1.3, WHITE)),
  'coiffe:toque': head(p('M16 19v-7q-8-1-5-7t10-2q3-4 7 0 8-3 9 3t-5 6v7z', TINT) + line('M16 18h16', '#bdb6a6', 1.5)),
  'coiffe:calot': head(p('M13 20q2-11 11-9t11 9z', TINT) + line('M15 18q9-4 18 0', INK, 1.5)),
  'coiffe:casquette': head(p('M13 20q0-12 11-12t11 12z', TINT) + p('M33 17h11q1 4-9 4z', TINT) + p('M20 20q4-6 8 0z', HAIR)),
  'coiffe:bonnet': head(p('M13 19q0-14 11-14t11 14z', TINT) + p('M12 17h24v5H12z', TINT, `stroke="${INK}" stroke-width="1"`) + c(24, 4, 3, WHITE)),
  'coiffe:paille': head(p('M15 18q0-11 9-11t9 11z', TINT) + `<ellipse cx="24" cy="18" rx="20" ry="4.5" fill="${TINT}"/>` + line('M16 15h16', '#8a2f1f', 2.5)),
  'coiffe:serretete': head(SHORT_HAIR + line('M15 18q9-9 18 0', INK, 2) + c(16, 9, 4.5, '#d8364e') + c(32, 9, 4.5, '#d8364e') + p('M16 5l-4-4h7zM32 5l-4-4h7z', TINT)),
  'coiffe:hachimaki': head(SHORT_HAIR + line('M13 19q11-3 22 0', TINT, 4) + c(24, 17.5, 2, '#c8321f') + line('M35 19l7-4M35 19l6 5', TINT, 3)),

  // --- Coiffures ---
  'coiffure:courte': head(SHORT_HAIR),
  'coiffure:rasee': head(p('M14 22q0-11 10-11t10 11q-10-7-20 0z', HAIR, 'opacity="0.35"')),
  'coiffure:catogan': head(SHORT_HAIR, p('M31 13q14 0 10 20-4-6-8-7z', HAIR)),
  'coiffure:epis': head(p('M13 24l-2-9 6 2 0-11 6 7 5-10 2 10 9-5-3 9 5 3-6 4q-9-8-22 0z', HAIR)),
  'coiffure:banane': head(p('M14 23q-4-16 11-17t15 6q-8-3-9 3 4 2 3 8-8-6-20 0z', HAIR)),
  'coiffure:milong': head(SHORT_HAIR, p('M12 38q-4-31 12-31t12 31l-6-3V18H18v17z', HAIR)),

  // --- Barbes ---
  'barbe:troisjours': beard(p('M15 30q2 10 9 10t9-10q-2 5-9 3-7 2-9-3z', HAIR, 'opacity="0.45"')),
  'barbe:rase': beard(line('M20 34q4 3 8 0', INK, 1.6)),
  'barbe:moustache': beard(p('M24 31q-6-3-11 4 6 1 11-2 5 3 11 2-5-7-11-4z', HAIR)),
  'barbe:bouc': beard(p('M19 33h10l-5 12z', HAIR)),
  'barbe:favoris': beard(p('M14 22l5 1 1 12q-5-1-6-7zM34 22l-5 1-1 12q5-1 6-7z', HAIR)),
  'barbe:pleine': beard(p('M14 25q4 8 10 5 6 3 10-5 2 20-10 21-12-1-10-21z', HAIR)),

  // --- Tenues ---
  'tenue:croisee': torso(TINT, line('M20 13l10 14', '#b9b2a2', 1.6) + buttons(INK)),
  'tenue:noire': torso(TINT, line('M20 13l10 14', '#55535c', 1.6) + buttons(WHITE)),
  'tenue:mariniere': torso(WHITE, [19, 25, 31, 37].map((y) => line(`M14 ${y}h20`, TINT, 3)).join('')),
  'tenue:tshirt': p('M16 10q8 6 16 0l8 6-4 6-3-2v20H15V20l-3 2-4-6z', TINT, `stroke="${INK}" stroke-width="1.5"`) + line('M9 22l-3 12M39 22l3 12', SKIN, 5),
  'tenue:gala': torso(TINT, p('M19 11l5 18 5-18z', WHITE) + p('M19 12l5 2.5 5-2.5v6l-5-2.5-5 2.5z', '#a81f2c')),
  'tenue:impermeable': torso(TINT, line('M24 13v27', INK, 1.5) + p('M14 10q10 10 20 0l2 6q-12 8-24 0z', TINT, `stroke="${INK}" stroke-width="1.5"`) + c(28, 26, 1.8, INK) + c(28, 33, 1.8, INK)),
  'tenue:happi': torso(TINT, line('M19 11l5 17 5-17', WHITE, 4) + line('M13 33h22', WHITE, 3) + c(33, 22, 3, WHITE)),
  'tenue:parrain': torso(TINT, p('M13 10q4-6 11 4 7-10 11-4l-5 19-6-13-6 13z', '#d9cdb4') + c(24, 31, 2, '#f0c648')),
  'tenue:etoilee': torso(TINT, buttons(INK) + [15, 24, 33].map((x, i) => p(`M${x} ${i === 1 ? 15 : 18}l1.5 3 3 .4-2.2 2 .6 3-2.9-1.6-2.9 1.6.6-3-2.2-2 3-.4z`, '#e8b423')).join('')),

  // --- Tabliers ---
  'tablier:toile': apronTie + p('M13 15h22l4 27H9z', TINT, `stroke="#8a7a6a" stroke-width="1.5"`) + line('M24 24v18', '#8a7a6a', 1),
  'tablier:aucun': p('M10 20h28v7H10z', TINT) + line('M22 27l-4 12M26 27l5 11', TINT, 4) + c(24, 23.5, 3.5, '#e2b33c'),
  'tablier:cuir': apronTie + p('M13 15h22l3 27H10z', '#8a5530') + p('M15 26h8v9h-8zM25 26h8v9h-8z', TINT) + [15, 33].map((x) => c(x, 19, 1.5, '#e2b33c')).join(''),
  'tablier:boucher': apronTie + p('M14 13h20l4 33H10z', TINT, `stroke="#8a7a6a" stroke-width="1.5"`) + [18, 24, 30].map((x) => line(`M${x} 15v29`, WHITE, 2)).join(''),
  'tablier:bavette': line('M18 12L24 3l6 9', '#8a7a6a', 2) + p('M17 10h14v13l8 2-3 19H12L9 25l8-2z', TINT, `stroke="#8a7a6a" stroke-width="1.5"`) + line('M18 30h12', '#8a7a6a', 1.5),
  'tablier:maekake': p('M9 15h30v6H9z', '#d9cdb4') + p('M11 21h26l1 18H10z', TINT, `stroke="#8a7a6a" stroke-width="1.5"`) + c(24, 30, 5, WHITE),

  // --- Armes ---
  'arme:chef': knife(p('M15 20h19q10 1 13 8H15z', STEEL)),
  'arme:hachoir': knife(p('M15 12h27v17H15z', STEEL) + c(37, 17, 2, INK)),
  'arme:santoku': knife(p('M15 19h25q7 1 6 6l-3 4H15z', STEEL) + [22, 28, 34].map((x) => c(x, 25, 1.2, INK)).join('')),
  'arme:desosseur': knife(p('M15 22q14-1 24-6 2 4 6 5-10 8-30 7z', STEEL)),
  'arme:feuille': knife(p('M15 9h28q4 10-1 21H15z', STEEL) + c(37, 15, 2.5, INK)),
  'arme:pain': knife(p('M15 21h28q5 2 3 6l-3 2-3-3-3 3-3-3-3 3-3-3-3 3-3-3-4 3z', STEEL)),
  'arme:fromage': knife(p('M15 20h21l11-6-4 9 4 8-11-4H15z', STEEL) + c(22, 24, 2, INK) + c(30, 24, 2.3, INK)),
  'arme:cimeterre': knife(p('M15 21q17 1 28-12 7 11-3 17-10 5-25 3z', STEEL)),
  'arme:deba': knife(p('M15 17h16q13 2 16 12H15z', STEEL) + line('M17 25h25', '#6a747c', 1.2)),
  'arme:yanagiba': knife(p('M15 22h27l6 1-8 5H15z', STEEL)),

  // --- Accessoires ---
  'accessoire:torchon': p('M15 8h18l3 30-8-3-4 6-5-6-7 3z', TINT) + line('M18 30h13M18 34h13', '#c8321f', 2),
  'accessoire:aucun': line('M13 13l22 22M35 13L13 35', '#8a7a6a', 4),
  'accessoire:thermometre': `<g transform="rotate(35 24 24)">${p('M21 6h6v27h-6z', WHITE)}${c(24, 36, 7, TINT)}${line('M24 36V16', TINT, 2.5)}</g>`,
  'accessoire:curedent': head(SHORT_HAIR + line('M27 34l15 4', '#e8cf8a', 2)),
  'accessoire:crayon': `<g transform="rotate(-40 24 24)">${p('M6 20h29v8H6z', TINT)}${p('M35 20l9 4-9 4z', '#e8cf8a')}${p('M41 22.5l3 1.500-3 1.500z', INK)}${p('M3 20h5v8H3z', '#d8736a')}</g>`,
  'accessoire:moufle': p('M16 42V24q-1-18 11-18t9 16l6-3q5 6-6 15v8z', TINT) + p('M15 37h23v7H15z', WHITE),
  'accessoire:echarpe': p('M10 12q14 10 28 0l2 9q-16 11-32 0z', TINT) + p('M27 23l9-1 3 21-9 1z', TINT) + line('M31 38l8-1', WHITE, 2),
  'accessoire:lunettes': `<g fill="none" stroke="${TINT}" stroke-width="3"><circle cx="14" cy="26" r="8"/><circle cx="34" cy="26" r="8"/><path d="M22 25q2-3 4 0M6 24l-2-7M42 24l2-7"/></g>`,
  'accessoire:medaille': p('M15 5h7l5 17h-8zM33 5h-7l-5 17h8z', '#c8321f') + c(24, 31, 11, TINT) + p('M24 24l2 5h5l-4 3.500 2 5.500-5-3.500-5 3.500 2-5.500-4-3.500h5z', WHITE),
  'accessoire:ficelle': line('M8 17q16 9 32 0M8 24q16 9 32 0M8 31q16 9 32 0', TINT, 3) + line('M27 36l-3 9M27 36l5 8', TINT, 2.5),

  // --- Attitudes ---
  'victoire:epaule': figure('M24 19l-9 8M24 19l9 5 1-9', blade('M34 17L14 5')),
  'victoire:poing': figure('M24 19L12 5M24 19l10 9', c(12, 5, 3, SKIN) + line('M5 8l-3-2M8 2L6 0', '#f0c674', 2)),
  'victoire:salut': c(33, 17, 5.5, SKIN) + line('M28 21L20 29M20 29l-6 13M20 29l8 13M27 22l-1 8M27 22l-14-3', WHITE, 3.5) + blade('M13 19L2 14'),
  'victoire:toupie': figure('M24 19l10-10M24 19l-10 5', blade('M34 9l7-8') + line('M8 34q16 9 32 0M36 38l5-4-6-2', '#f0c674', 2)),
  'victoire:parfait': figure('M24 19l9 1-5-7M24 19l-10 9', p('M38 6l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z', '#f0c674')),
  'provocation:bandana': figure('M24 19l-9 2 5-11M24 19l9 2-5-11', line('M18 8q6-3 12 0', '#c8321f', 3.5)),
  'provocation:pointe': figure('M24 19h13M24 19l-8 9', blade('M37 19h11'), 'M24 29l-9 13M24 29l8 13'),
  'provocation:viens': figure('M24 19l11 4 6-7M24 19l-8 10', line('M40 9q5 2 4 8M36 10l-3 1', '#f0c674', 2)),
  'provocation:nuque': c(28, 12, 5.5, SKIN) + line('M24 17v12M24 29l-7 13M24 29l7 13M24 20l-10 8M24 20l10 8', WHITE, 3.2) + line('M36 7l6-3M37 13h7M35 2l3-2', '#f0c674', 2),
  'repos:torchon': figure('M24 19l-10 6M24 19l10 6', blade('M14 25L3 16') + p('M31 24h9l-2 12-7-2z', '#e6dab4')),
  'repos:epaules': figure('M24 19l-11 3-2-8M24 19l11 3 2-8', line('M8 8q-3 3 0 6M40 8q3 3 0 6', '#f0c674', 2)),
  'repos:affutage': figure('M24 19l-10 6 8 4M24 19l10 6', blade('M34 25L10 22') + line('M38 18l5-4M40 24h6', '#f0c674', 2)),
  'repos:baillement': figure('M24 19L11 7M24 19l9 1-6-7', `<text x="32" y="10" font-size="11" font-weight="900" fill="#f0c674">z</text><text x="39" y="7" font-size="8" font-weight="900" fill="#f0c674">z</text>`),

  // --- Tons ---
  'ton:las': p('M6 8h36v24H24l-10 9v-9H6z', WHITE) + line('M13 17l7 3M35 17l-7 3M16 27h16', INK, 3),
  'ton:sarcastique': p('M6 8h36v24H24l-10 9v-9H6z', WHITE) + line('M13 15q4-4 8 0M28 19h8M16 24q9 7 17-3', INK, 3),
  'ton:taiseux': p('M6 8h36v24H24l-10 9v-9H6z', WHITE) + c(15, 20, 3, INK) + c(24, 20, 3, INK) + c(33, 20, 3, INK),
};

export function icon(id: string): string {
  return svg(ICONS[id] ?? line('M16 16q8-10 16 0-2 6-8 8v5M24 37v1', '#8a7a6a', 4));
}

/** Les panoplies réutilisent le dessin de leur veste, coiffée de leur coiffe. */
export function outfitIcon(tenue: string, coiffe: string): string {
  const jacket = ICONS[`tenue:${tenue}`] ?? ICONS['tenue:croisee'];
  const hat = ICONS[`coiffe:${coiffe}`] ?? ICONS['coiffe:aucune'];
  return svg(`<g transform="translate(2 13) scale(.92)">${jacket}</g><g transform="translate(9 -5) scale(.62)">${hat}</g>`);
}

export const LOCK = `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>`;
