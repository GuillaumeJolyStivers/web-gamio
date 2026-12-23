// Vignettes du Vestiaire : petites illustrations SVG (64 × 64) dans le trait du portrait
// de la barre de vie (healthbar.ts) : contour d'encre, mâchoire carrée, barbe de trois
// jours, bandana à losanges. La couleur principale suit `--tint`, les cheveux `--hair`.
// Les pièces verrouillées sont les mêmes dessins, éteints par la feuille de style.

const INK = '#1d1410';
const SKIN = '#dca374';
const HAIR = 'var(--hair, #6b4a35)';
const TINT = 'var(--tint, #d23a22)';
const STEEL = 'var(--tint, #cfd6db)';
const WHITE = '#fbf7ee';
const GOLD = '#f0c648';

const svg = (body: string) =>
  `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
/** Forme remplie et cernée d'encre. */
const o = (d: string, fill: string, w = 2) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
/** Aplat sans contour. */
const f = (d: string, fill: string, opacity = 1) => `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
const l = (d: string, color: string, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const c = (x: number, y: number, r: number, fill: string, w = 1.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
/** Ombre portée d'un volume, côté droit. */
const shade = (d: string) => f(d, '#000', 0.18);

// --- La tête de Gaspard -----------------------------------------------------

const EARS = `<g fill="#cf9263" stroke="${INK}" stroke-width="1.6"><ellipse cx="13.5" cy="35" rx="3.5" ry="5"/><ellipse cx="50.5" cy="35" rx="3.5" ry="5"/></g>`;
const FACE = o('M15 24q0-9 17-9t17 9v21l-4 9-8 4H27l-8-4-4-9z', SKIN);
const STUBBLE = f('M16 39q3 6 9 4 3-2 7-2t7 2q6 2 9-4v6l-4 8.5-7.5 3.5H27.5L20 53.5 16 45z', '#4a3428', 0.42);
const NOSE = l('M30.5 32l-2.5 9q4 3 8 0', '#7a4526', 1.6);
const EYES =
  `<g fill="${WHITE}"><path d="M19 33q5-3 10 0-5 4-10 0zM35 33q5-3 10 0-5 4-10 0z"/></g>` +
  `<g fill="#3f7d52"><circle cx="24.5" cy="33.2" r="2.1"/><circle cx="39.5" cy="33.2" r="2.1"/></g>` +
  l('M18.5 32.5q5.500-2 11 0M34.5 32.5q5.500-2 11 0', '#2a1a12', 2.2) + l('M18 28.5l12 1M34 27.5q6-4 12-2', '#2a1a12', 2.8);
const MOUTH = l('M26 48q7 2 13-2', '#6e241a', 2);
const SHORT_HAIR = o('M14 29q-4-23 18-23t18 23l-5-8q-13-5-26 0z', HAIR) + f('M32 6q18 0 18 23l-5-8q-4-10-13-15z', '#000', 0.18);

/** Tête de face : `back` passe derrière, `hat` par-dessus le front, `chin` sur la mâchoire. */
const head = (hat: string, back = '', chin = STUBBLE + MOUTH) => back + EARS + FACE + chin + NOSE + EYES + hat;
const beard = (b: string) => head(SHORT_HAIR, '', b);
/** Coque d'un bandana (celle du portrait). */
const CAP = 'M13 27q-1-21 19-21t19 21q-8-6-19-6t-19 6z';
const bandanaKnot = o('M48 21l13 3-7 3 6 7-14-8z', TINT, 1.5) + shade('M48 21l13 3-7 3z');
const diamonds = f('M21 11l2.5 3-2.5 3-2.5-3zM33 8l2.5 3-2.5 3-2.5-3zM44 12l2.5 3-2.5 3-2.5-3z', WHITE);

// --- Vestes -----------------------------------------------------------------

const BODY = 'M6 64q1-30 14-40l8-4 4 3 4-3 8 4q13 10 14 40z';
const NECK = o('M26 8h12v14l-6 5-6-5z', SKIN);
const torso = (deco: string, fill = TINT) => NECK + o(BODY, fill) + shade('M44 24q13 10 14 40h-9q-1-26-5-40z') + deco;
const collar = (fill: string) => o('M22 21l10 8-7 6-7-11z', fill, 1.5) + o('M42 21l-10 8 7 6 7-11z', fill, 1.5);
const buttons = (color: string) => [40, 49, 58].map((y) => c(27, y, 1.8, color, 1) + c(39, y, 1.8, color, 1)).join('');
const sleeves = l('M15 40l-3 24M49 40l3 24', INK, 1.5);

// --- Tabliers ---------------------------------------------------------------

const strap = l('M8 16q24 7 48 0', INK, 4.5) + l('M8 16q24 7 48 0', '#d9cdb4', 2);
const apron = (d: string, fill = TINT) => o(d, fill) + shade('M42 20h8l5 42h-9z');

// --- Couteaux ---------------------------------------------------------------

const knife = (blade: string, detail = '') =>
  `<g transform="rotate(-38 32 32)">${blade}${l('M24 30h26', '#fff', 1.6)}${detail}` +
  o('M2 27q0-2 2-2h15v14H4q-3 0-2-3l1-4z', '#7a3f22') + c(8, 32, 1.6, '#dfe5e9', 1) + c(15, 32, 1.6, '#dfe5e9', 1) +
  o('M19 24h4v16h-4z', '#c3cad0', 1.5) + '</g>';

// --- Personnage des attitudes -------------------------------------------------

const limb = (d: string, color: string, w = 5) => l(d, INK, w + 3.5) + l(d, color, w);
const miniHead = (x: number, y: number) =>
  c(x, y, 9, SKIN, 1.8) + f(`M${x - 7} ${y + 2}q7 12 14 0l-1 4q-6 7-12 0z`, '#4a3428', 0.45) +
  o(`M${x - 10} ${y - 2}q0-10 10-10t10 10q-10-4-20 0z`, '#d23a22', 1.6) + o(`M${x + 8} ${y - 4}l8 1-5 3 3 4-7-4z`, '#a92a18', 1.2) +
  f(`M${x - 5} ${y}h3v2h-3zM${x + 2} ${y}h3v2h-3z`, INK);
/** Couteau tenu, de (x1,y1) au bout (x2,y2). */
const held = (x1: number, y1: number, x2: number, y2: number) => limb(`M${x1} ${y1}L${x2} ${y2}`, '#e8edf0', 3.5);
const dude = (armL: string, armR: string, extra = '', legs = 'M28 44l-6 17M36 44l6 17', headAt: [number, number] = [32, 15]) =>
  limb(legs, '#34343c', 6) + o('M23 26q9-6 18 0l-3 20H26z', WHITE, 1.8) + o('M25 40h14l2 9H23z', INK, 1.5) +
  limb(armL, WHITE) + limb(armR, WHITE) + miniHead(...headAt) + extra;
const hand = (x: number, y: number) => c(x, y, 3.4, SKIN, 1.6);
const spark = (d: string) => l(d, INK, 4) + l(d, GOLD, 2);

const bubble = (inside: string) => o('M5 8h54v36H34L18 58V44H5z', WHITE) + inside;

const ICONS: Record<string, string> = {
  // --- Coiffes ---
  'coiffe:bandana': head(bandanaKnot + o(CAP, TINT) + l('M14 24q18-9 36 0', INK, 1) + diamonds),
  'coiffe:aucune': head(SHORT_HAIR),
  'coiffe:foulard': head(o('M13 29q-4-26 21-24t17 24q-10-12-38 0z', TINT) + o('M15 25L4 36l12-3z', TINT, 1.5) + l('M20 12q12-6 24 4', '#fff', 1.2)),
  'coiffe:bandeau': head(SHORT_HAIR + o('M14 21q18-7 36 0v7q-18-7-36 0z', TINT) + o('M49 22l11-2-5 4 6 4-11-1z', TINT, 1.4)),
  'coiffe:fichu': head(o('M11 34Q8 5 32 5t21 29l-7-11q-14-7-28 0z', TINT) + o('M26 54l6 9 6-9q-6 3-12 0z', TINT, 1.5) + diamonds),
  'coiffe:toque': head(o('M18 25V15Q4 14 9 5t15-2q8-6 15 0 11-6 16 3t-9 10v9q-14-4-28 0z', TINT) + l('M25 16v7M32 14v8M39 16v7', INK, 1) + l('M19 24q13-4 26 0', INK, 1)),
  'coiffe:calot': head(SHORT_HAIR + o('M12 23Q17 5 34 7t18 16q-20-9-40 0z', TINT) + l('M14 19q18-8 36 0', INK, 1.2)),
  'coiffe:casquette': head(o('M13 26Q12 6 32 6t19 20q-19-6-38 0z', TINT) + o('M49 21h13q2 6-11 6z', TINT) + o('M24 24q8-12 16 0-8-2-16 0z', HAIR, 1.4) + c(32, 6, 2.2, TINT, 1.4)),
  'coiffe:bonnet': head(o('M13 25Q12 3 32 3t19 22z', TINT) + o('M11 22q21-7 42 0v8q-21-7-42 0z', TINT) + l('M18 22v5M25 20v5M32 19v5M39 20v5M46 22v5', INK, 1) + c(32, 4, 3.5, WHITE)),
  'coiffe:paille': head(o('M17 22Q18 5 32 5t15 17z', TINT) + o('M17 17q15-5 30 0v5q-15-5-30 0z', '#a92a18', 1.4) + o('M2 25q4-7 30-7t30 7q-10 4-30-1-20 5-30 1z', TINT)),
  'coiffe:serretete': head(SHORT_HAIR + l('M15 24q17-16 34 0', INK, 3) + [17, 47].map((x) => o(`M${x} 6l-6-5 8 1 1 4 3-5 2 6z`, TINT, 1.3) + c(x, 11, 5.5, '#d8364e')).join('')),
  'coiffe:hachimaki': head(SHORT_HAIR + o('M13 22q19-8 38 0v7q-19-8-38 0z', TINT) + c(32, 21.5, 3, '#d23a22', 1) + o('M50 22l11-7-3 8 5 6-13-3z', TINT, 1.4)),

  // --- Coiffures ---
  'coiffure:courte': head(SHORT_HAIR),
  'coiffure:rasee': head(f('M15 27q0-18 17-18t17 18q-6-7-17-7t-17 7z', HAIR, 0.45) + l('M15 27q0-18 17-18t17 18', INK, 1.6)),
  'coiffure:catogan': head(SHORT_HAIR, o('M44 12q22 2 16 34-3-10-10-12z', HAIR) + c(48, 18, 3, '#d23a22')),
  'coiffure:epis': head(o('M13 32L8 18l9 3-3-16 11 9 5-13 6 12 11-9-2 14 11-1-8 8 3 9-8-12q-12-4-22 0z', HAIR)),
  'coiffure:banane': head(o('M14 29q-9-23 14-26t30 9q-13-5-16 1 8 3 7 14-10-12-35 2z', HAIR) + l('M22 12q10-7 22-3', '#fff', 1.4)),
  'coiffure:milong': head(SHORT_HAIR, o('M9 56Q3 6 32 6t23 50l-9-4V24H18v28z', HAIR)),

  // --- Barbes ---
  'barbe:troisjours': beard(STUBBLE + f('M20 42q12-5 24 0l-2 11-6 4h-8l-6-4z', '#4a3428', 0.25) + MOUTH),
  'barbe:rase': beard(l('M25 48q7 4 14-1', '#6e241a', 2)),
  'barbe:moustache': beard(STUBBLE + o('M32 43q-8-5-16 7 9 0 16-4 7 4 16 4-8-12-16-7z', HAIR, 1.6)),
  'barbe:bouc': beard(MOUTH + o('M24 50q8-3 16 0l-3 8-5 5-5-5z', HAIR, 1.6) + o('M26 45q6-4 12 0l-6 1z', HAIR, 1.2)),
  'barbe:favoris': beard(STUBBLE + MOUTH + o('M15 26h6l2 24-6-3-2-5zM49 26h-6l-2 24 6-3 2-5z', HAIR, 1.6)),
  'barbe:pleine': beard(o('M15 33q6 11 17 8 11 3 17-8v14q-2 15-17 17-15-2-17-17z', HAIR) + l('M25 49q7 3 14 0', INK, 2)),

  // --- Tenues ---
  'tenue:croisee': torso(sleeves + l('M25 27l16 37', INK, 1.5) + collar(TINT) + buttons(INK)),
  'tenue:noire': torso(sleeves + l('M25 27l16 37', '#6a6872', 1.5) + collar(TINT) + buttons(WHITE)),
  'tenue:mariniere': torso(sleeves + [33, 42, 51, 60].map((y) => l(`M11 ${y}q21 5 42 0`, TINT, 4)).join('') + l('M24 22q8 9 16 0', INK, 1.5), WHITE),
  'tenue:tshirt': NECK + limb('M16 34l-7 30M48 34l7 30', SKIN, 7) + o('M20 22l8-2q4 6 8 0l8 2 13 14-8 7-4-5 2 26H17l2-26-4 5-8-7z', TINT) + shade('M44 24l10 10-6 4z') + l('M24 40l6 3', WHITE, 1.4),
  'tenue:gala': torso(sleeves + o('M24 22l8 30 8-30-8 4z', WHITE, 1.5) + o('M23 24l9 5 9-5v11l-9-5-9 5z', '#a92a18', 1.5) + o('M24 22l-8 6 14 30zM40 22l8 6-14 30z', TINT, 1.5) + c(32, 56, 1.6, GOLD, 1)),
  'tenue:impermeable': torso(sleeves + l('M32 30v34', INK, 2) + o('M18 24q14 14 28 0l3 9q-17 12-34 0z', TINT) + c(38, 46, 2.4, INK) + c(38, 57, 2.4, INK) + o('M14 48h10v9H14z', TINT, 1.5)),
  'tenue:happi': torso(sleeves + l('M24 22l8 24 8-24', INK, 8) + l('M24 22l8 24 8-24', WHITE, 5) + o('M9 52q23 6 46 0v7q-23 6-46 0z', WHITE, 1.5) + c(45, 38, 4.5, WHITE, 1.4) + l('M42 38h6', '#d23a22', 1.6)),
  'tenue:parrain': torso(sleeves + o('M19 22q-8 8-3 16l8-4 8 30 8-30 8 4q5-8-3-16l-5-2-8 10-8-10z', '#e3d6bc') + l('M25 34q7 10 14 0', GOLD, 2.4) + c(32, 40, 3, GOLD, 1.2)),
  'tenue:etoilee': torso(sleeves + collar(TINT) + buttons(INK) + [17, 47].map((x) => o(`M${x} 34l2 4.5 5 .5-3.5 3 1 5-4.500-2.500-4.500 2.500 1-5-3.500-3 5-.5z`, GOLD, 1.2)).join('')),

  // --- Tabliers ---
  'tablier:toile': strap + apron('M14 17h36l6 45H8z') + l('M32 34v28', INK, 1.2) + o('M18 36h10v9H18z', TINT, 1.4),
  'tablier:aucun': o('M7 22q25 6 50 0v11q-25 6-50 0z', TINT) + limb('M29 36l-8 24M36 36l9 23', TINT, 6) + o('M25 23h13v12H25z', GOLD, 1.8) + c(31.5, 29, 2.5, INK, 1),
  'tablier:cuir': strap + apron('M14 17h36l5 45H9z', '#8a5530') + o('M17 36h13v14H17zM34 36h13v14H34z', TINT, 1.8) + l('M18 40h11M35 40h11', INK, 1) + [17, 47].map((x) => c(x, 23, 2.4, GOLD, 1.2)).join(''),
  'tablier:boucher': strap + o('M15 14h34l8 49H7z', TINT) + [22, 32, 42].map((x) => l(`M${x} 16v45`, WHITE, 3.5)).join('') + shade('M42 16h7l8 47H47z') + f('M25 40q6-4 5 4t-7 3z', '#a92a18', 0.85),
  'tablier:bavette': l('M22 14L32 3l10 11', INK, 4.5) + l('M22 14L32 3l10 11', '#d9cdb4', 2) + apron('M21 13h22v17l12 3-3 30H12L9 33l12-3z') + l('M20 40h24', INK, 1.5) + o('M25 45h14v10H25z', TINT, 1.4),
  'tablier:maekake': o('M5 18q27 6 54 0v9q-27 6-54 0z', '#d9cdb4') + apron('M11 28q21 4 42 0l2 30H9z') + c(32, 43, 8, WHITE) + l('M27 43h10M32 38v10', '#d23a22', 2.4),

  // --- Armes ---
  'arme:chef': knife(o('M23 25h22q14 1 18 13H23z', STEEL), shade('M23 34h36l4 4H23z')),
  'arme:hachoir': knife(o('M23 14h38v27H23z', STEEL), shade('M23 34h38v7H23z') + c(55, 20, 2.8, INK)),
  'arme:santoku': knife(o('M23 24h30q11 1 9 9l-5 6H23z', STEEL), [30, 38, 46].map((x) => `<ellipse cx="${x}" cy="33" rx="2" ry="3" fill="${INK}" opacity=".55"/>`).join('')),
  'arme:desosseur': knife(o('M23 29q18-1 33-10 2 6 7 8-12 11-40 10z', STEEL)),
  'arme:feuille': knife(o('M23 11h37q6 14-1 29H23z', STEEL), shade('M23 33h37l-1 7H23z') + c(53, 19, 3.2, INK)),
  'arme:pain': knife(o('M23 26h35q7 2 4 8l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-4-4-3 4z', STEEL)),
  'arme:fromage': knife(o('M23 25h25l15-9-6 13 6 11-15-5H23z', STEEL), c(31, 31, 2.6, INK) + c(41, 31, 3, INK)),
  'arme:cimeterre': knife(o('M23 26q20 1 34-16 10 14-3 23-12 8-31 4z', STEEL), shade('M23 33q22 2 36-6-11 14-36 10z')),
  'arme:deba': knife(o('M23 21h19q19 2 22 18H23z', STEEL), l('M26 33h33', '#6a747c', 1.5)),
  'arme:yanagiba': knife(o('M23 28h32l9 2-11 8H23z', STEEL), l('M26 34h27', '#6a747c', 1.2)),

  // --- Accessoires ---
  'accessoire:torchon': o('M14 10q18 6 36 0l5 42-11-4-6 9-7-9-10 5z', TINT) + l('M17 40q15 4 32 0M18 46q14 4 30 0', '#d23a22', 2.5) + shade('M41 11l9-1 5 42-8-3z') + l('M26 16l-2 18', INK, 1),
  'accessoire:aucun': c(32, 32, 24, 'none', 3) + l('M15 15l34 34', INK, 7) + l('M15 15l34 34', '#d23a22', 3.5),
  'accessoire:thermometre': `<g transform="rotate(35 32 32)">${o('M27 8q5-6 10 0v36H27z', WHITE)}${c(32, 49, 10, TINT, 2)}${l('M32 48V22', TINT, 4)}${l('M37 16h-4M37 23h-4M37 30h-4', INK, 1.4)}</g>`,
  'accessoire:curedent': head(SHORT_HAIR, '', STUBBLE + MOUTH + l('M35 47l23 6', INK, 4) + l('M35 47l23 6', '#e8cf8a', 2)),
  'accessoire:crayon': `<g transform="rotate(-40 32 32)">${o('M12 26h34v12H12z', TINT)}${l('M14 32h30', '#000', 1)}${o('M46 26l14 6-14 6z', '#e8cf8a')}${f('M55 29.800l5 2.200-5 2.200z', INK)}${o('M5 26h8v12H5z', '#e88a80')}</g>`,
  'accessoire:moufle': o('M19 50V29q-2-23 14-23t12 21l8-4q9 8-9 21v6z', TINT) + l('M24 18l18 22M38 14L24 36', INK, 1) + o('M17 47h29v12H17z', WHITE) + l('M23 48v10M31 48v10M39 48v10', INK, 1) + l('M46 52q10 2 8 10', INK, 2),
  'accessoire:echarpe': o('M9 14q23 18 46 0l3 13q-26 20-52 0z', TINT) + o('M36 34l13-2 5 28-13 2z', TINT) + l('M41 52l11-2M40 46l11-2', WHITE, 2.5) + l('M43 61v3M48 60v3', INK, 2),
  'accessoire:lunettes': c(18, 34, 12, '#bfe4f0', 3) + c(46, 34, 12, '#bfe4f0', 3) + `<g fill="none" stroke="${TINT}" stroke-width="3"><circle cx="18" cy="34" r="12"/><circle cx="46" cy="34" r="12"/><path d="M30 32q2-4 4 0M6 31l-3-10M58 31l3-10"/></g>` + l('M13 30l5-4M41 30l5-4', '#fff', 2),
  'accessoire:medaille': o('M17 3h12l8 24H26zM47 3H35l-8 24h11z', '#d23a22') + c(32, 42, 17, TINT, 2) + c(32, 42, 12, 'none', 1.2) + o('M32 32l3 7 8 .5-6 5 2 8-7-4.500-7 4.500 2-8-6-5 8-.5z', WHITE, 1.4),
  'accessoire:ficelle': o('M8 20q24 12 48 0v24q-24 12-48 0z', '#3a3a42') + [25, 33, 41].map((y) => l(`M8 ${y}q24 12 48 0`, INK, 5.5) + l(`M8 ${y}q24 12 48 0`, TINT, 3)).join('') + l('M40 45l-4 16M40 45l9 14', INK, 5) + l('M40 45l-4 16M40 45l9 14', TINT, 2.5),

  // --- Attitudes ---
  'victoire:epaule': dude('M39 29l10 9-6 6', 'M25 29l-8 9 8 3', held(24, 40, 56, 7) + hand(25, 41) + hand(43, 45)),
  'victoire:poing': dude('M39 29l9-6 1-14', 'M25 29l-7 10 2 9', held(20, 48, 6, 60) + hand(49, 8) + spark('M57 7h5M55 1l3-1M42 3l-3-2')),
  'victoire:salut': dude('M37 34l8 3-9 6', 'M27 33l-12 2-9-8', held(6, 27, 3, 6) + hand(6, 27) + hand(36, 43), 'M32 46l-9 15M36 46l8 15', [45, 24]),
  'victoire:toupie': dude('M39 29l10 4 6-4', 'M25 29l-8-6-3-9', held(14, 14, 24, 2) + hand(14, 14) + hand(55, 29) + spark('M9 52q23 12 46 0M50 58l6-6-8-1')),
  'victoire:parfait': dude('M39 29l8 7-7-13', 'M25 29l-8 9 2 9', held(19, 47, 6, 58) + hand(40, 22) + spark('M54 8l1.500 4.500 4.500 1.500-4.500 1.500-1.500 4.500-1.500-4.500-4.500-1.500 4.500-1.500z')),
  'provocation:bandana': dude('M39 29l12-2-7-14', 'M25 29l-12-2 7-14', hand(43, 11) + hand(21, 11)),
  'provocation:pointe': dude('M25 29l-7 11 4 5', 'M38 30l13 1', held(51, 31, 63, 31) + hand(51, 31) + hand(22, 45), 'M28 44l-12 16M36 44l10 16', [32, 15]),
  'provocation:viens': dude('M39 29l12 6 6-9', 'M25 29l-8 10 4 7', hand(57, 25) + held(21, 46, 8, 56) + spark('M55 15q7 2 6 10')),
  'provocation:nuque': dude('M39 29l9 10-3 9', 'M25 29l-9 10 3 9', hand(45, 49) + hand(19, 49) + spark('M50 8l8-5M51 16h10M47 2l3-2'), 'M28 44l-8 17M36 44l8 17', [36, 16]),
  'repos:torchon': dude('M39 29l10 8-6 6', 'M25 29l-10 8 6 3', held(20, 40, 5, 18) + o('M38 40h13l-2 17-10-4z', '#e6dab4', 1.6) + hand(43, 43) + hand(21, 40)),
  'repos:epaules': dude('M39 30l11 4 3-12', 'M25 30l-11 4-3-12', hand(53, 21) + hand(11, 21) + spark('M8 10q-4 4 0 8M56 10q4 4 0 8')),
  'repos:affutage': dude('M39 29l8 10-9 1', 'M25 29l-8 10 7 3', held(23, 42, 60, 34) + hand(37, 39) + hand(24, 42) + spark('M48 28l5-6M54 30l7-2M45 26l1-7')),
  'repos:baillement': dude('M39 29l12-8 3-15', 'M25 29l-8 9 6 4', hand(54, 6) + held(23, 42, 10, 56) + `<g font-size="13" font-weight="900" fill="${GOLD}" stroke="${INK}" stroke-width="3" paint-order="stroke"><text x="7" y="20">z</text><text x="1" y="10" font-size="10">z</text></g>`),

  // --- La Cambuse ---
  'coiffe:vigie': head(o('M13 28q-2-23 19-23t19 23q-19-10-38 0z', TINT) + l('M15 18q17-8 34 0M20 11q12-5 24 0', '#f0e4c8', 3) + o('M14 26L4 40l8-2 1 8 7-18z', TINT, 1.5)),
  'coiffe:hibiscus': head(SHORT_HAIR + o('M13 21q19-8 38 0v8q-19-8-38 0z', TINT) + [[45, 14], [52, 18], [50, 26], [42, 26], [39, 18]].map(([x, y]) => c(x, y, 5.2, '#e0382c', 1.3)).join('') + c(46, 21, 3, GOLD, 1)),
  'tenue:boucanier': torso(sleeves + o('M20 22l-8 8-3 34h17l1-30zM44 22l8 8 3 34H38l-1-30z', '#7a4a24', 1.8) + l('M27 40l10 6M37 40l-10 6M27 50l10 6M37 50l-10 6', INK, 1.6) + c(25, 46, 2.2, GOLD, 1) + c(39, 46, 2.2, GOLD, 1), TINT),
  'tablier:voile': strap + apron('M14 17h36l7 45H7z') + l('M21 18l-5 43M43 18l5 43M10 42q22 6 44 0', '#8a7a58', 1.4) + o('M9 17h46v7H9z', '#c8a870', 1.5) + c(17, 28, 2.4, '#aab4bc', 1.2) + c(47, 28, 2.4, '#aab4bc', 1.2),
  'tablier:farine': strap + apron('M14 17h36l5 43H9z') + l('M20 18l-3 41M44 18l3 41', '#3a6a9a', 3.5) + c(32, 40, 9, '#b84a32') + c(32, 40, 6, '#efe4c8', 0) + l('M32 44v-8M29 37l3 3 3-3', '#a87820', 1.8),
  'arme:coco': knife(o('M23 27h16q6-14 18-12l-2 8 6 2q1 14-14 16H23z', STEEL), shade('M23 34h38q-3 7-14 7H23z')),
  'arme:ecailler': knife(o('M23 29h28q8 0 11-6-1 14-11 16H23z', STEEL) + l('M27 29l3-4 3 4 3-4 3 4 3-4 3 4 3-4 3 4', INK, 1.6), c(52, 33, 2.4, INK)),
  'accessoire:louche': o('M4 24q28 8 56 0v13q-28 8-56 0z', '#5a3418') + c(26, 33, 12, TINT, 2) + c(26, 33, 7, 'none', 1.4) + l('M36 30q16-4 17-13t-7-7', INK, 8) + l('M36 30q16-4 17-13t-7-7', '#d8a840', 4.5),
  'accessoire:longuevue': `<g transform="rotate(-38 32 32)">${o('M6 24h22v16H6z', TINT)}${o('M28 27h17v11H28z', '#7a4a24')}${o('M45 29h13v7H45z', TINT)}${o('M3 22h7v20H3z', '#8a6420')}${l('M12 28h14', '#fff', 1.8)}</g>`,
  'accessoire:grille': o('M10 10h44v46H10z', 'none', 6) + [19, 28, 37, 46].map((x) => l(`M${x} 11v44`, INK, 5.5) + l(`M${x} 11v44`, TINT, 2.6)).join('') + l('M11 33h42', INK, 6) + l('M11 33h42', TINT, 3) + l('M22 10q10-12 20 0', INK, 3),
  'victoire:mat': dude('M39 29l12 1-10-14', 'M25 29l-9 6 0 8', limb('M15 62V8', '#b07c48', 3.5) + l('M15 8l-7-6M15 8l7-6M15 8V1', '#c8915a', 3.5) + hand(16, 43) + hand(39, 14), 'M28 44l-6 17M36 44l6 17', [33, 17]),
  'provocation:lele': dude('M39 29l12 7 9 0', 'M25 29l-9 8 3 6', limb('M19 56V16', '#b07c48', 3.5) + l('M19 16l-7-6M19 16l7-6M19 16V7', '#c8915a', 3.5) + spark('M6 16q13 10 26 0') + hand(19, 43) + hand(59, 36)),
  'repos:coco': dude('M39 29l10 6-9-10', 'M25 29l-8 10 3 8', c(41, 26, 8, '#5c9a30') + l('M39 20l-4-8-5-1', '#e0483a', 2.4) + o('M44 14q9-4 12 6l-13 1z', GOLD, 1.3) + hand(41, 33) + hand(20, 48)),

  // --- Tons ---
  'ton:las': bubble(f('M15 19h12v6H15zM37 19h12v6H37z', WHITE) + l('M15 19l12 3M49 19l-12 3', INK, 3.5) + c(21, 24, 2.2, INK) + c(43, 24, 2.2, INK) + l('M22 35h20', '#6e241a', 3)),
  'ton:sarcastique': bubble(l('M14 20q6-3 12 1M38 15q6-4 12 1', INK, 3.5) + c(21, 25, 2.2, INK) + c(43, 24, 2.2, INK) + l('M20 35q14 6 24-5', '#6e241a', 3)),
  'ton:taiseux': bubble(c(19, 26, 3.5, INK) + c(32, 26, 3.5, INK) + c(45, 26, 3.5, INK)),
};

export function icon(id: string): string {
  return svg(ICONS[id] ?? l('M20 22q12-14 24 0-2 9-12 12v7M32 52v1', INK, 6));
}

/** Les panoplies réutilisent le dessin de leur veste, coiffée de leur coiffe. */
export function outfitIcon(tenue: string, coiffe: string): string {
  const jacket = ICONS[`tenue:${tenue}`] ?? ICONS['tenue:croisee'];
  const hat = ICONS[`coiffe:${coiffe}`] ?? ICONS['coiffe:aucune'];
  return svg(`<g transform="translate(0 4)">${jacket}</g><g transform="translate(13 -3) scale(.6)">${hat}</g>`);
}

export const LOCK = `<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="${INK}" stroke-width="1.6" d="M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>`;
