// Vignettes d'Iris pour le Vestiaire (64 × 64) et son coin de décor : un bout de labo
// au fond de la réserve. La couleur principale des pièces suit `--tint`.

const INK = '#1d1410';
const TINT = 'var(--tint, #7a37a8)';
const HAIR = 'var(--hair, #c4521f)';
const SKIN = '#ecb38c';
const LIME = '#bbe032';

const svg = (body: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
const o = (d: string, fill: string, w = 2) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;
const l = (d: string, color: string = INK, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const c = (x: number, y: number, r: number, fill: string, w = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;

const face = o('M18 27q0-10 14-10t14 10v10q-2 8-14 14-12-6-14-14z', SKIN) + c(26, 34, 1.6, INK, 0) + c(38, 34, 1.6, INK, 0) + l('M27 43q5 3 10 0');
const tete = (dos: string, devant: string) => svg(dos + face + devant);
const frange = o('M17 33q-3-16 9-19 14-6 20 6 3 6 1 13-4-4-4-10-8 2-13-4-4 7-13 14z', HAIR);

const coat = (extra: string, bas = 58) =>
  svg(o(`M22 10l10 6 10-6 12 8-5 12-4-2 4 ${bas - 28}H15l4-${bas - 28}-4 2-5-12z`, TINT) + o('M27 13l5 14 5-14-5 3z', '#efe6d2', 1.4) + extra);
const lunettes = (verres: string) => svg(l('M4 30h8M52 30h8', INK, 3) + verres + l('M28 31q4-4 8 0', INK, 2.5));
const scarf = (body: string) => svg(o('M14 18q18 12 36 0l3 10q-21 14-42 0z', TINT) + body);
const gun = (body: string) => svg(o('M24 38l-4 20h11l3-16z', '#7a4524') + body + o('M46 24h14v7H46z', 'var(--metal, #c3ccd4)', 1.6));
const reservoir = (d: string) => o('M10 24h38v16H10z', 'var(--metal, #c3ccd4)') + o(d, TINT);

const ICONS: Record<string, string> = {
  'coiffure:iris-tornade': tete(o('M32 30C10 34 8 10 22 8 14 2 40-2 44 8c14 0 14 22 4 24z', HAIR), frange + l('M22 9q-8 3-6 12', LIME)),
  'coiffure:iris-carre': tete(o('M13 46V26Q14 9 32 9t19 17v20l-9-3V28H22v15z', HAIR), frange),
  'coiffure:iris-chignons': tete(c(15, 14, 9, HAIR) + c(49, 14, 9, HAIR), frange),
  'coiffure:iris-pixie': tete(o('M16 30l-6-6 8-2-4-10 10 4 2-11 8 8 8-8 2 11 10-4-4 10 8 2-7 6z', HAIR), frange),
  'coiffure:iris-tresse': tete(c(50, 36, 6, HAIR) + c(52, 46, 5.5, HAIR) + c(52, 55, 4.5, HAIR), frange + l('M48 60l8 0', LIME, 3)),
  'coiffure:iris-houppe': tete(o('M20 20Q14 8 26 9q-2-9 12-7 10 2 4 8 10 0 6 10z', HAIR), frange),
  'coiffe:iris-ronde': lunettes(c(19, 31, 10, '#bfe8f5', 3) + c(45, 31, 10, '#bfe8f5', 3)),
  'coiffe:iris-cou': svg(o('M12 8q20 26 40 0', 'none', 3) + c(21, 38, 10, '#bfe8f5', 3) + c(43, 38, 10, '#bfe8f5', 3) + l('M30 36q2-3 4 0')),
  'coiffe:iris-carree': lunettes(o('M9 23h20v16H9z', '#bfe8f5', 3) + o('M35 23h20v16H35z', '#bfe8f5', 3)),
  'coiffe:iris-soudeur': lunettes(o('M9 24h20v10q-10 8-20 0z', '#2e2836', 3) + o('M35 24h20v10q-10 8-20 0z', '#2e2836', 3)),
  'coiffe:iris-visiere': svg(o('M10 16q22-10 44 0l-2 8H12z', TINT) + o('M14 24h36l-3 30q-15 8-30 0z', 'rgba(191,232,245,0.65)') + l('M22 32l-2 16', '#fff', 3)),
  'tenue:iris-cache': coat(l('M22 30l-3 26M42 30l3 26', LIME, 3)),
  'tenue:iris-blouse': coat(l('M32 28v28') + c(36, 34, 1.5, INK, 0) + c(36, 44, 1.5, INK, 0) + o('M40 42h7v8h-7z', 'none', 1.4)),
  'tenue:iris-veste': coat(l('M19 40h26M32 28v12'), 48),
  'tenue:iris-redingote': coat(o('M12 20q20 18 40 0l-4 16q-16 8-32 0z', TINT) + l('M32 36v22'), 62),
  'tenue:iris-cire': coat(l('M32 28v28') + c(27, 36, 2.4, INK, 0) + c(27, 47, 2.4, INK, 0) + l('M41 38q5 6 0 9', '#fff', 2)),
  'accessoire:iris-noue': scarf(o('M26 30l-8 24 12-6 2 10 4-28z', TINT) + c(31, 30, 6, TINT)),
  'accessoire:iris-bandana': scarf(o('M14 24l18 32 18-32z', TINT) + c(26, 34, 2, '#fff', 0) + c(38, 34, 2, '#fff', 0) + c(32, 44, 2, '#fff', 0)),
  'accessoire:iris-long': scarf(o('M20 26h11l-3 34H17z', TINT) + l('M18 60v3M23 60v3M28 60v3') + l('M19 40h11M18 50h11', '#fff', 3)),
  'accessoire:iris-col': scarf(o('M18 26q14 8 28 0l-2 18q-12 6-24 0z', TINT) + l('M22 34q10 5 20 0', '#fff', 2)),
  'accessoire:iris-papillon': svg(o('M8 18l24 11v6L8 46zM56 18L32 29v6l24 11z', TINT) + c(32, 32, 6, TINT)),
  'arme:iris-pompe': gun(reservoir('M16 12h20v12H16z') + l('M26 12V6h12', INK, 3)),
  'arme:iris-biberon': gun(o('M12 40V22q2-8 14-8t14 8v18z', TINT) + o('M40 24h8v7h-8z', 'var(--metal, #c3ccd4)', 1.6) + l('M18 26v10', '#fff', 3)),
  'arme:iris-siphon': gun(o('M14 40V16q11-12 24 0v24z', 'var(--metal, #c3ccd4)') + l('M14 28h24', TINT, 6) + o('M20 4h12v6H20z', TINT, 1.6)),
  'arme:iris-poche': gun(o('M6 12l42 12v16L30 44q-20-8-24-32z', TINT) + l('M10 16l22 8M16 28l18 4', '#fff', 1.6)),
  'arme:iris-burette': gun(o('M14 42l8-18V10h8v14l10 18z', 'rgba(191,232,245,0.6)') + o('M19 36h14l5 6H16z', TINT, 1.4) + l('M30 16q12 0 8 8t8 6', TINT, 3)),
  'victoire:iris-eclat': svg(o('M32 4l5 14 14-8-8 14 16 4-16 6 8 14-14-7-5 17-5-17-14 7 8-14-16-6 16-4-8-14 14 8z', LIME) + c(32, 30, 8, '#7a37a8')),
  'victoire:iris-note': svg(o('M14 8h32v48H14z', '#fbf7ee') + l('M21 20h18M21 28h18M21 36h10') + l('M38 50l16-20', '#7a37a8', 6) + l('M33 44l3 4 8-10', '#2fa58c', 3)),
  'provocation:iris-cobaye': svg(c(32, 36, 18, '#e9dcc0') + c(19, 20, 7, '#e9dcc0') + c(45, 20, 7, '#e9dcc0') + c(25, 33, 2.4, INK, 0) + c(39, 33, 2.4, INK, 0) + l('M27 45q5 4 10 0') + o('M26 8h12v9H26z', LIME)),
  'repos:iris-gribouille': svg(o('M10 10h44v40H10z', '#fbf7ee') + l('M16 22q6-8 10 0t10 0M18 34l8 8M26 34l-8 8', '#7a37a8', 2.4) + c(41, 37, 7, 'none') + l('M38 35h2M43 35h1M38 41q3-2 6 0')),
  'repos:iris-flacon': svg(o('M26 8h12v12l12 28q2 8-8 8H22q-10 0-8-8l12-28z', 'rgba(191,232,245,0.6)') + o('M19 40h26l5 10q0 4-8 4H22q-8 0-6-6z', LIME) + l('M8 24l-4 8 4 8M56 24l4 8-4 8', INK, 3)),
  'repos:iris-observe': svg(c(27, 27, 17, '#bfe8f5', 3) + l('M39 39l16 16', INK, 8) + l('M19 24q3-7 10-7', '#fff', 3) + o('M22 32q5-12 12 0z', '#d8362a', 1.4)),
  'coiffe:iris-pont': svg(o('M10 34Q8 9 32 9t22 25q-22-10-44 0z', TINT) + c(20, 23, 2.4, '#fff', 0) + c(31, 17, 2.4, '#fff', 0) + c(43, 22, 2.4, '#fff', 0) + o('M51 31l10 16-8-3-2 9-5-20z', TINT, 1.6)),
  'tenue:iris-gabiere': coat(l('M32 28v14', INK, 2) + l('M20 26l26 20', '#c8a870', 5) + c(27, 32, 3.4, LIME) + c(36, 39, 3.4, '#d8362a'), 48),
  'arme:iris-coco': gun(c(27, 27, 17, '#5c9a30') + o('M41 18h7v18h-7z', '#f4efdc', 1.6) + l('M22 11l-6-7H8', '#e0483a', 3.4) + l('M18 22q4-6 10-6', '#fff', 2.4)),
  'victoire:iris-drapeau': svg(l('M20 62V10', INK, 6) + l('M20 62V10', '#c3ccd4', 3) + o('M12 4q8 10 16 0 0 12-8 12t-8-12z', '#c3ccd4') + o('M22 18q12-6 20 0t16-2v20q-8 6-16 2t-20 0z', '#f0e4c4') + l('M22 28q12-6 20 0t16-2', '#c8382c', 4)),
  'provocation:iris-maracas': svg(`<g transform="rotate(-24 20 32)">${o('M13 20h14v26q-7 6-14 0z', LIME)}${o('M17 10h6v10h-6z', '#f2ecd9')}</g><g transform="rotate(24 44 32)">${o('M37 20h14v26q-7 6-14 0z', '#d8362a')}${o('M41 10h6v10h-6z', '#f2ecd9')}</g>` + l('M5 14l4 5M59 14l-4 5M30 56h4', INK, 3)),
  'repos:iris-perroquet': svg(o('M18 30q0-20 18-20t16 22q-2 18-18 18T18 30z', '#d8432f') + o('M28 30q18-2 16 18-18 2-16-18z', '#3f9a3a') + c(30, 22, 5, '#f6efe2') + c(31, 22, 2, INK, 0) + o('M19 22L6 26q2 10 14 6z', '#f4d060') + l('M28 50v8M40 49v9M12 58h40', INK, 3)),
  'ton:exaltee': svg(c(32, 32, 24, LIME) + l('M32 16v20', INK, 7) + c(32, 47, 4, INK, 0)),
  'ton:precise': svg(c(32, 32, 24, '#bfe8f5') + l('M18 40h28M20 40V26M28 40V32M36 40V28M44 40V20', INK, 4)),
  'ton:espiegle': svg(c(32, 32, 24, '#f2a93b') + l('M19 26l9 2M38 27q4-4 8 0') + c(24, 31, 2.6, INK, 0) + l('M20 41q12 12 26-3', INK, 3)),
};

export const irisIcon = (id: string): string => ICONS[id] ?? svg(l('M20 22q12-14 24 0-2 9-12 12v7M32 52v1', INK, 6));

// --- Décor : un coin de labo dans la réserve -----------------------------------

const jar = (x: number, y: number, col: string, h = 44) =>
  `<g transform="translate(${x} ${y})" stroke="#171210" stroke-width="3"><rect x="3" y="${-h}" width="30" height="${h}" rx="7" fill="#3d4a4d"/>` +
  `<rect x="6" y="${-h * 0.6}" width="24" height="${h * 0.6 - 3}" rx="4" fill="${col}" stroke="none"/><rect x="7" y="${-h - 8}" width="22" height="9" rx="2" fill="#8c8270"/></g>`;
const shelf = (x: number, y: number, cols: string[]) =>
  cols.map((k, i) => jar(x + i * 40, y, k, 36 + ((i * 13) % 22))).join('') +
  `<rect x="${x - 10}" y="${y}" width="${cols.length * 40 + 14}" height="10" rx="3" fill="#6e4526" stroke="#171210" stroke-width="3"/>`;
const crate = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})" stroke="#171210" stroke-width="3"><rect width="92" height="58" rx="4" fill="#7a5130"/><path d="M0 19h92M0 39h92M10 0v58M82 0v58" fill="none"/></g>`;

export const IRIS_BACKDROP =
  '<svg viewBox="0 0 640 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' +
  '<defs><pattern id="irBrick" width="64" height="32" patternUnits="userSpaceOnUse"><rect width="64" height="32" fill="#221a26"/>' +
  '<path d="M2 2h60v12H2zM-30 18h60v12h-60zM34 18h60v12H34z" fill="#362a3d"/></pattern>' +
  '<radialGradient id="irLight" cx="50%" cy="42%" r="65%"><stop offset="0" stop-color="#c8f53a" stop-opacity=".12"/><stop offset=".55" stop-color="#1b1020" stop-opacity=".14"/><stop offset="1" stop-color="#08040a" stop-opacity=".76"/></radialGradient></defs>' +
  '<rect x="-640" y="-480" width="1920" height="840" fill="url(#irBrick)"/>' +
  shelf(10, 130, ['#c9e23a', '#e03a20', '#f2bc3c']) + shelf(10, 230, ['#b96a1c', '#e2518a', '#2fa58c', '#e9f0f8']) +
  shelf(480, 140, ['#7a4524', '#e9f0f8', '#c9e23a', '#e03a20']) + shelf(520, 240, ['#f2bc3c', '#7a37a8', '#b96a1c']) +
  // Ardoise couverte de formules.
  '<g transform="translate(212 74)"><rect width="216" height="132" rx="6" fill="#22312c" stroke="#6e4526" stroke-width="9"/>' +
  '<g fill="none" stroke="#dfe8dd" stroke-width="2.5" stroke-linecap="round" opacity=".55"><path d="M20 30h44M42 18v24M82 30h30l-9-7m9 7-9 7M132 22l16-8 16 8v18l-16 8-16-8zM24 70q10-16 20 0t20 0M84 72h24M84 82h24M128 62l26 26M154 62l-26 26M22 108h70M120 108q20-18 40 0t36 0"/></g></g>' +
  // Tuyau d'alambic.
  '<path d="M150 0v70q0 20 20 20h14v150" fill="none" stroke="#a0603a" stroke-width="10"/><path d="M490 0v54q0 18-20 18h-18v120" fill="none" stroke="#a0603a" stroke-width="10"/>' +
  '<path d="M-640 360h1920v200H-640z" fill="#241a1e"/><path d="M-640 360h1920" stroke="#171210" stroke-width="5"/>' +
  '<path d="M-640 400h1920M-640 442h1920M60 360l-40 120M220 360l-20 120M420 360l20 120M580 360l40 120" stroke="#38282e" stroke-width="3" fill="none"/>' +
  // Cagettes de la réserve et paillasse.
  crate(16, 326) + crate(34, 270) + crate(548, 320) +
  '<g stroke="#171210" stroke-width="3"><rect x="432" y="330" width="190" height="14" fill="#7a5130"/><path d="M446 344h10v46h-10zM598 344h10v46h-10z" fill="#6e4526"/>' +
  '<path d="M462 330v-18l-14-0 24-36h-2v-14h16v14h-2l24 36h-14v18z" fill="#3d4a4d"/><path d="M455 308h46l-6-12h-34z" fill="#c9e23a" stroke="none"/>' +
  '<path d="M520 330v-40q-14-8 0-18h26q14 10 0 18v40z" fill="#3d4a4d"/><path d="M522 330v-26h22v26z" fill="#e2518a" stroke="none"/></g>' +
  '<rect x="-640" y="-480" width="1920" height="1440" fill="url(#irLight)"/></svg>';
