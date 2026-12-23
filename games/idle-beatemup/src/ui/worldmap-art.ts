// Illustrations de la carte du monde : portraits simples des caïds (dans le trait du
// portrait de la barre de vie), plats des régions, cloches et trajet de sauce. Tout est
// dessiné en SVG, sans fichier.

import { REGIONS } from '../game/waves';

const INK = '#1d1410';
export const svg = (box: string, body: string, cls = ''): string =>
  `<svg viewBox="${box}" aria-hidden="true" focusable="false"${cls ? ` class="${cls}"` : ''}>${body}</svg>`;

const line = (d: string, color = INK, w = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const fill = (d: string, color: string, w = 2) => `<path d="${d}" fill="${color}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, r: number, color: string, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;

// --- Formes de tête ------------------------------------------------------------
const HEADS = {
  rond: 'M32 14c12 0 19 8 19 20s-8 20-19 20-19-8-19-20 7-20 19-20z',
  poire: 'M32 12c7 0 9 7 13 12s8 9 8 16c0 9-9 15-21 15s-21-6-21-15c0-7 4-11 8-16s6-12 13-12z',
  large: 'M32 18c15 0 22 8 22 18s-8 18-22 18-22-8-22-18 7-18 22-18z',
  carre: 'M16 17h32q4 0 4 4v28q0 4-4 4H16q-4 0-4-4V21q0-4 4-4z',
  haricot: 'M20 14c10-4 28 4 30 20s-8 22-18 21-9-9-13-12-9-6-7-15 3-12 8-14z',
  bol: 'M9 27h46q-2 20-13 26H22Q11 47 9 27z',
  // La Cambuse : des silhouettes franchement différentes, lisibles en petit.
  voile: 'M32 4L57 51q1 6-6 6H13q-7 0-6-6z',
  poisson: 'M32 9c15 4 19 17 17 28l10-6v24l-12-5c-4 6-9 9-15 9-13 0-19-10-19-23S22 13 32 9z',
  conque: 'M32 2l6 10h-4l9 9h-4l11 12c5 14-7 25-22 25S4 47 9 33l12-12h-4l9-9h-4z',
  carapace: 'M32 22c13 0 17 7 17 17s-6 20-17 20-17-10-17-20 4-17 17-17z',
  racine: 'M32 8c11 0 17 8 17 18 0 14-8 26-12 36l-5-6-5 6c-4-10-12-22-12-36 0-10 6-18 17-18z',
  croissant: 'M44 5c10 14 12 34-2 45S14 62 6 54c10-3 15-8 15-21S30 9 44 5z',
  courge: 'M32 21c6-4 14-2 18 2 10 3 13 12 11 22s-10 14-18 13q-11 4-22 0C13 59 5 55 3 45S4 26 14 23c4-4 12-6 18-2z',
  coco: 'M14 22h36c6 6 8 13 6 21-3 12-12 18-24 18S11 55 8 43c-2-8 0-15 6-21z',
  piment: 'M22 13c7-3 15-3 20 0 12 0 17 10 13 19 2 10-5 17-11 16-1 9-9 14-18 13 3-4 3-7 1-11-11 2-20-7-17-19-4-9 2-18 12-18z',
  poulet: 'M32 14c10 0 14 8 15 14 8 4 10 12 7 20-4 9-13 13-22 13s-18-4-22-13c-3-8-1-16 7-20 1-6 5-14 15-14z',
  bokit: 'M4 38C6 19 18 10 32 10s26 9 28 28c-1 4-6 4-9 3 1 12-7 19-19 19S12 53 13 41c-3 1-8 1-9-3z',
  dome: 'M32 12c16 0 25 13 26 30l3 4q1 11-10 12-19 6-38 0Q2 57 3 46l3-4c1-17 10-30 26-30z',
};
type Head = keyof typeof HEADS;

// --- Signes distinctifs (dessinés par-dessus la tête) ---------------------------
const ACC: Record<string, string> = {
  fanes: fill('M24 16q-9-9-8-13 8 1 11 9 1-9 6-10 6 3 3 10 5-8 11-7 0 7-10 12z', '#4f8a2e') + dot(21, 55, 3, '#f0c648', 1) + dot(43, 55, 3, '#f0c648', 1),
  parrain: fill('M17 17q0-12 15-12t15 12z', '#2c2733') + fill('M9 18q23-5 46 0 0 4-4 4-19-4-38 0-4 0-4-4z', '#3b3444') + line('M18 14q14-3 28 0', '#c8321f', 3),
  cuir: fill('M13 44l10 6 9 8 9-8 10-6 2 14H11z', '#3a2a24') + line('M32 8v7M32 8q6-4 9 0', '#4f8a2e', 3),
  couches: line('M19 22q13-8 26 0M16 45q16 8 32 0', '#8a4a1e', 1.6) + line('M32 14q-2-9 4-11M32 14q-6-4-5-9', '#6f8f2e', 2.4),
  chaine: line('M14 47q18 14 36 0', '#f0c648', 3.4) + dot(32, 55, 3.4, '#f0c648', 1.4) + line('M17 22l30 8M19 31l24 7', '#5a2416', 2),
  couronne: fill('M16 18l2-13 7 8 7-10 7 10 7-8 2 13z', '#f0c648') + dot(32, 4, 2.4, '#c8321f', 1),
  diva: dot(14, 40, 3, '#f0c648', 1) + dot(50, 40, 3, '#f0c648', 1) + fill('M20 17q2-12 14-11 12 0 12 12-6-6-13-5t-13 4z', '#7a1641') + fill('M44 9l10-5-4 11z', '#3f7a2b', 1.4),
  monocle: dot(41, 32, 8, 'none', 2.4) + line('M47 38q5 8 1 18', INK, 1.4) + line('M22 8q10-6 20 0', '#e9e4d6', 3),
  caramel: fill('M14 24q2-16 18-16t18 16q-5 5-7-1-3 8-7 1-4 6-8 0-3 5-7 0-3 6-7 0z', '#d9921c') + dot(32, 6, 5, '#e8c07a', 1.6),
  fichu: fill('M13 30Q10 8 32 8t19 22q-6-10-19-11T13 30z', '#a8261a') + fill('M14 29l-6 12 10-5z', '#a8261a', 1.6) + dot(24, 13, 1.6, '#f6efe2') + dot(36, 12, 1.6, '#f6efe2') + dot(45, 18, 1.6, '#f6efe2'),
  garde: fill('M17 19V9l5 5 5-8 5 8 5-8 5 8 5-5v10z', '#e8c07a') + line('M16 21h32', '#c8321f', 3),
  opera: fill('M20 16q12-5 24 0v-6q-12-5-24 0z', '#3b1d12') + fill('M26 49l-8-4v10zM38 49l8-4v10z', '#c8321f', 1.6) + dot(32, 50, 3, '#c8321f', 1.6),
  marmite: fill('M11 17h42v7H11z', '#8a9298') + dot(32, 12, 4, '#6b7378', 1.8) + line('M11 30H5v7h6M53 30h6v7h-6', INK, 3) + line('M24 8q-3-4 1-7M42 8q-3-4 1-7', '#f6efe2', 2),
  cacheoeil: line('M12 24l40 6', INK, 2.4) + fill('M19 27q6-5 12 1-1 8-7 8t-5-9z', '#2a211d') + line('M18 57q14 7 28 0', '#f0c648', 3),
  perles: [14, 20, 26, 32, 38, 44, 50].map((x, i) => dot(x, 51 + [0, 3, 5, 6, 5, 3, 0][i], 3, '#f4efe6', 1.2)).join(''),
  pinceau: line('M47 8L57 30', '#9c4a24', 3) + fill('M44 3l7 2-2 7z', INK, 1) + dot(17, 52, 4, '#c9566e', 1.4) + dot(28, 57, 4, '#c9566e', 1.4) + dot(40, 57, 4, '#c9566e', 1.4) + dot(50, 51, 4, '#c9566e', 1.4),
  pierre: fill('M18 17q-2-12 12-13t18 9q2 6-3 7z', '#8d8a84') + line('M16 24h32', '#7a4a2a', 3) + line('M22 45q10-6 20 0', '#f6f3ea', 4),
  baguettes: line('M20 20L12 2M44 20l8-18', '#9c4a24', 3) + line('M14 24q18-10 36 0M12 34q10 6 14-2M52 34q-10 6-14-2', '#c9993a', 2),
  kepi: fill('M17 19V9q15-6 30 0v10z', '#3c5138') + fill('M14 19h36v4q-18 4-36 0z', INK) + dot(32, 12, 3, '#f0c648', 1) + line('M13 48h9M42 48h9', '#f0c648', 4),
  chapeau: fill('M10 24q1-19 22-19t22 19q-22-7-44 0z', '#6b4226') + line('M22 12l5 4M40 11l-4 5M31 8v5', '#e6d3b0', 2),
  cordon: fill('M22 17l-8-11 12 5 6-9 6 9 12-5-8 11z', '#e0a94e') + line('M19 19q13 5 26 0', '#c8321f', 3.4),
  panache: fill('M28 17q-10-12-4-16 4 6 8 8 2-8 10-8 1 11-9 16z', '#d0452f') + line('M16 26l3-4M47 24l3 4M14 40l4 1M50 40l-4 1', '#a86a1e', 2),
  braises: dot(20, 44, 2.6, '#ff8a3d') + dot(45, 47, 3, '#ffb04a') + dot(30, 21, 2, '#ff8a3d') + line('M8 8l16 20M56 8L40 28', '#d9b579', 3) + dot(8, 8, 4, '#8a3a1e', 1.4) + dot(56, 8, 4, '#8a3a1e', 1.4),
  couvercle: fill('M11 16q21-12 42 0v5H11z', '#5a4a3c') + dot(32, 8, 3.6, '#8a5a30', 1.6) + line('M12 27h40', '#c9a675', 3),
  fleur: [[0, -5], [4.8, -1.5], [3, 4], [-3, 4], [-4.8, -1.5]].map(([x, y]) => dot(46 + x, 13 + y, 3.4, '#ffc8dc', 1)).join('') + dot(46, 13, 2, '#f0c648'),
  bol: fill('M7 27h50v5H7z', '#f0c648', 1.6) + line('M14 27q4-9 9-3t9-4 9 4 9-1', '#f4d98a', 3) + fill('M38 15a7 6 0 1 0 .1 0z', '#f6f3ea', 1.4) + dot(38, 22, 3, '#f0a81c') + line('M44 6L22 26M52 9L30 27', '#9c4a24', 2.6) + line('M20 45q6-4 12 0t12 0', '#f0c648', 2),
  // --- La Cambuse ---
  sel: [[24, 17, 3.4], [39, 21, 3], [19, 33, 2.6], [46, 40, 3.2], [16, 52, 3.4], [47, 54, 2.8], [33, 12, 2.4]].map(([x, y, r]) => fill(`M${x - r} ${y}l${r} ${-r} ${r} ${r} ${-r} ${r}z`, '#fbf9f2', 1)).join('') + fill('M26 9l6-7 6 7-6-3z', '#d8c49a', 1.6),
  crete: fill('M22 14l-2-11 8 6 3-9 5 9 8-6-3 13z', '#f08830', 1.6) + fill('M24 47q8 9 17 0l-2 8q-7 4-13 0z', '#f4a088', 1.4) + line('M29 46l2 4 2-4M37 46l2 4', '#fff', 2),
  moustache: fill('M32 43C24 37 12 41 7 54q11-7 25-6 14-1 25 6C52 41 40 37 32 43z', '#5c8a34', 1.8) + line('M18 24q6-7 12-2M34 22q7-4 12 3', '#3f6a24', 3.4) + fill('M44 52l13-6 3 6-13 6z', '#d8a840', 1.6),
  antennes: line('M24 24Q10 4 2 16M40 24Q54 4 62 16', '#e8602a', 3) + line('M14 48l-8 6M50 48l8 6', '#a82c18', 3.4) + [22, 27, 32, 37, 42].map((x, i) => dot(x, 55 + [0, 2, 3, 2, 0][i], 2.8, '#f4efe6', 1.1)).join(''),
  barbe: fill('M32 9q-14 2-20-7 12-2 19 4-1-8 6-6 3 4-2 8 8-7 18-3-7 8-21 4z', '#4f8a2e', 1.6) + line('M20 49q-2 8-7 11M25 51q-1 7-3 10M39 51q1 7 4 10M44 49q2 8 8 10M32 52v9', '#f0e4c8', 2.4),
  bicornePlantain: fill('M15 17q-6 0-9-5 14 1 17-9 9-4 18 0 3 10 17 9-3 5-9 5z', '#22222e', 1.8) + line('M22 8q10-5 20 0', '#f0c648', 2.4) + line('M12 40q4 14 16 17M22 14q-6 10-5 22', '#3a2410', 2) + dot(44, 44, 2.4, '#3a2410') + dot(17, 50, 2, '#3a2410'),
  tige: line('M20 25q-8 12-4 28M44 25q8 12 4 28M32 22v5', '#9a5410', 2.2) + fill('M27 23q-1-12 6-17l8-2 1 6-6 2q-3 4-1 11z', '#5a7a24', 1.8) + line('M37 14q10-6 14 0t-2 8', '#4f8a2e', 2.4),
  paille: fill('M11 22q21 7 42 0-4-9-21-9t-21 9z', '#f4efdc', 1.8) + line('M26 20L17 2H8', '#e0483a', 4) + fill('M38 16q10-18 24-6-6 0-8 3-3-3-7 0-3-2-9 3z', '#f0b429', 1.6) + line('M49 9l-4 12', '#6a4424', 2),
  plumet: fill('M27 15q-4-10 4-13l10-1-1 6q-7 1-6 9z', '#3f7a2b', 1.8) + line('M11 9q-5-4 0-8M52 14q6-4 3-10', '#cfc8c0', 3) + line('M15 33q-3 8 1 14', '#ffd0a0', 3),
  tricorne: fill('M10 22q4-4 9-4 2-12 13-12t13 12q5 0 9 4-10-2-13 0-9-4-18 0-3-2-13 0z', '#241c22', 1.8) + line('M20 17q12-5 24 0', '#f0c648', 2) + fill('M42 8q6-9 16-7-6 3-9 11z', '#d8432f', 1.4) + fill('M14 50h36v10H14z', 'none', 2) + line('M20 50v10M27 50v10M34 50v10M41 50v10M14 55h36', INK, 1.8),
  garniture: line('M15 46q5 6 9 1t9 2 9-2 8-3', '#4f9a2e', 4) + line('M20 51q12 6 25-1', '#d8432f', 3.4) + dot(8, 42, 3.2, 'none', 2.2) + fill('M18 14q14-9 28 0l-3 3q-11-5-22 0z', '#241c22', 1.6),
  voilette: fill('M14 19q4-15 24-13 16 3 14 17-18-10-38-4z', '#3a1e48', 1.8) + line('M10 30l8-9 7 8 7-9 7 9 7-8 8 9', '#f6f3ea', 1.8) + dot(46, 11, 4, '#d8432f', 1.4) + fill('M47 45l12 4-5 13-9-9z', '#f6f3ea', 1.4) + line('M4 46q28 9 56 0', '#e8b453', 3),
  commodore: fill('M7 20q9-2 12-11 13-7 26 0 3 9 12 11-9 6-25 3t-25-3z', '#1c2a4e', 2) + line('M8 20q24-8 48 0M20 8q12-5 24 0', '#e2ac38', 2.4) + dot(32, 12, 3.6, '#d8432f', 1.4) +
    fill('M4 47q28 9 56 0-2 15-18 17H22Q6 62 4 47z', '#a8482a', 2.2) + line('M5 49q27 9 54 0', '#e2ac38', 3) + dot(18, 57, 2.8, '#8fe0d8', 1.4) + dot(32, 58.500, 2.8, '#8fe0d8', 1.4) + dot(46, 57, 2.8, '#8fe0d8', 1.4),
};

const LOOKS: Record<string, [Head, keyof typeof ACC]> = {
  'big-ruta': ['poire', 'fanes'], 'don-flageolet': ['haricot', 'parrain'], 'coeur-de-boeuf': ['large', 'cuir'], 'tonton-oignon': ['poire', 'couches'],
  'baron-entrecote': ['large', 'chaine'], 'la-couronne': ['rond', 'couronne'], 'madame-magret': ['haricot', 'diva'], 'vieux-sec': ['poire', 'monocle'],
  'saint-honore': ['rond', 'caramel'], 'mamie-clafoutis': ['large', 'fichu'], 'lady-charlotte': ['carre', 'garde'], opera: ['carre', 'opera'],
  'pot-au-feu': ['bol', 'marmite'], 'capitaine-daurade': ['large', 'cacheoeil'], 'mere-huitre': ['large', 'perles'], 'maitre-poulpe': ['rond', 'pinceau'],
  'pere-saumure': ['carre', 'pierre'], 'maitre-pelote': ['rond', 'baguettes'], 'colonel-caille': ['carre', 'kepi'], 'marquis-matsutake': ['poire', 'chapeau'],
  'dame-kinchaku': ['poire', 'cordon'], 'duc-croustillant': ['haricot', 'panache'], 'pere-binchotan': ['carre', 'braises'], 'maman-kamameshi': ['bol', 'couvercle'],
  'dame-daifuku': ['rond', 'fleur'], 'bol-sans-fond': ['bol', 'bol'],
  'grand-dessale': ['voile', 'sel'], vivaneau: ['poisson', 'crete'], 'grand-pere-lambi': ['conque', 'moustache'], 'madame-langouste': ['carapace', 'antennes'],
  'barbe-manioc': ['racine', 'barbe'], 'commandant-plantain': ['croissant', 'bicornePlantain'], 'sire-giraumon': ['courge', 'tige'], 'quartier-maitre-coco': ['coco', 'paille'],
  bondamanjak: ['piment', 'plumet'], 'boucan-fume': ['poulet', 'tricorne'], 'gros-bokit': ['bokit', 'garniture'], 'veuve-tourment': ['dome', 'voilette'], commodore: ['poisson', 'commodore'],
};

const SKINS: Record<string, string> = {
  ...Object.fromEntries(REGIONS.flatMap((r) => r.families.map((f) => [f.roster.caid.id, f.roster.caid.skin]))),
  // La Cambuse : des couleurs franches, pour les reconnaître en petit.
  'grand-dessale': '#e2cc98', vivaneau: '#d8432f', 'grand-pere-lambi': '#e8a878', 'madame-langouste': '#e06a2c', 'barbe-manioc': '#a8774a',
  'commandant-plantain': '#e8b82c', 'sire-giraumon': '#e88a1c', 'quartier-maitre-coco': '#6aa832', bondamanjak: '#e0481c', 'boucan-fume': '#b06a20',
  'gros-bokit': '#e8a038', 'veuve-tourment': '#f0c060', commodore: '#d8542f',
};

/** Visage commun : sourcils froncés, yeux, rictus. Les caïds vaincus louchent un peu moins. */
const FACE =
  '<g fill="#f6efe2" stroke="#1d1410" stroke-width="1.4"><ellipse cx="24.500" cy="34" rx="5" ry="4"/><ellipse cx="39.500" cy="34" rx="5" ry="4"/></g>' +
  dot(25.5, 34.5, 2, INK) + dot(38.5, 34.5, 2, INK) + line('M17 26l13 6M47 26l-13 6', INK, 3) + line('M25 46q7-4 14 0', INK, 2.6);

export function caidPortrait(id: string): string {
  const [head, acc] = LOOKS[id] ?? ['rond', 'fleur'];
  return svg('0 0 64 64', fill(HEADS[head], SKINS[id] ?? '#b58a5a', 2.4) + '<path d="M20 22q6-6 14-5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>' + FACE + ACC[acc]);
}

// --- Les plats ------------------------------------------------------------------
const plate = (rim: string) =>
  `<ellipse cx="80" cy="84" rx="76" ry="22" fill="#000" opacity=".18"/>` +
  `<ellipse cx="80" cy="79" rx="75" ry="23" fill="#fbf7ee" stroke="${INK}" stroke-width="2.4"/>` +
  `<ellipse cx="80" cy="78" rx="62" ry="17" fill="none" stroke="${rim}" stroke-width="3.4"/>` +
  // Dorure des restaurants rejoués : cachée tant que la feuille de style ne l'allume pas.
  `<g class="wm-gild"><ellipse cx="80" cy="79" rx="70" ry="20.5" fill="none" stroke="#e8b21c" stroke-width="3"/>` +
  `<ellipse class="wm-beads" cx="80" cy="78.500" rx="66" ry="19" fill="none" stroke="#8a5a00" stroke-width="2" stroke-linecap="round" stroke-dasharray="0.1 9"/></g>`;

/** Le pot-au-feu du bistrot, sur son assiette à liseré bleu. */
const BISTROT = plate('#22408a') +
  fill('M38 40h84l-5 30q-3 13-37 13t-37-13z', '#a92a18', 2.6) +
  line('M37 50H24v12h15M123 50h13v12h-15', INK, 7) + line('M37 50H24v12h15M123 50h13v12h-15', '#c8321f', 3) +
  `<ellipse cx="80" cy="40" rx="43" ry="11" fill="#d9a21c" stroke="${INK}" stroke-width="2.6"/>` +
  fill('M55 40l26-22 6 7-22 19z', '#f08a2c') + fill('M80 20l6-12 3 9 9-4-9 14z', '#4f8a2e', 1.6) +
  fill('M88 38q4-18 18-20l5 8q-11 3-13 16z', '#e9ecd0') + fill('M104 19l8-10 2 8 8 1-10 9z', '#4f8a2e', 1.6) +
  dot(72, 40, 7, '#f1d9a0', 2) + dot(103, 41, 5.5, '#8a4a2a', 2) +
  line('M46 56q4 18 20 21', '#ff8a6a', 3) + line('M60 14q-5-7 1-12M98 8q-4-5 0-8', '#fff', 2.4);

/** Le grand bol de l'izakaya, baguettes et lamelles. */
const IZAKAYA = plate('#a8261a') +
  fill('M30 40h100q-4 30-30 40H60Q34 70 30 40z', '#2a1a20', 2.6) + line('M36 52q11-8 22 0t22 0 22 0 22 0', '#e8b43c', 3) +
  `<ellipse cx="80" cy="40" rx="51" ry="13" fill="#c9641c" stroke="#e8b43c" stroke-width="3.4"/>` +
  line('M46 40q7-9 14 0t14 0M52 46q7-8 14 0t12-1', '#f4d98a', 3.4) +
  `<ellipse cx="96" cy="36" rx="13" ry="8" fill="#fbf7ee" stroke="${INK}" stroke-width="2"/>` + dot(96, 36, 4.6, '#f0a81c') +
  `<ellipse cx="112" cy="43" rx="10" ry="6" fill="#b5694a" stroke="${INK}" stroke-width="2"/>` + line('M108 43q4-3 8 0', '#f4cbb8', 2) +
  fill('M62 36l4-18 12 2-4 18z', '#243528', 2) +
  line('M84 34L140 6M92 38l52-24', INK, 5.6) + line('M84 34L140 6M92 38l52-24', '#c9783c', 2.8) +
  line('M52 22q-6-8 1-14M104 18q-5-6 0-11', '#fff', 2.4);

const CLOCHE_BODY =
  '<ellipse cx="80" cy="84" rx="70" ry="16" fill="#000" opacity=".18"/>' +
  `<ellipse cx="80" cy="79" rx="70" ry="16" fill="#cfd5da" stroke="${INK}" stroke-width="2.4"/>` +
  fill('M22 76Q22 20 80 20t58 56q-58 14-116 0z', '#a9b0b6', 2.6) +
  line('M36 66q2-30 32-37', '#eef1f4', 6) + line('M126 70q-2-22-16-33', '#7d868e', 5) +
  fill('M72 21v-5q-7-12 8-12t8 12v5z', '#c9d1d7', 2.4);

/** Le court-bouillon de la Cambuse : un vivaneau dans son canari, citron vert et piment. */
const CAMBUSE = plate('#1f9e9a') +
  fill('M52 76q-20-4-34-18 18 0 30 8M108 76q20-4 34-18-18 0-30 8z', '#3f7a35', 2.2) +
  fill('M32 40h96q-2 30-24 38-24 6-48 0-22-8-24-38z', '#a8482a', 2.6) + line('M37 56q11-7 22 0t21 0 21 0 21 0', '#f0dcb0', 3) +
  line('M33 46q-13 2-9 14M127 46q13 2 9 14', INK, 7) + line('M33 46q-13 2-9 14M127 46q13 2 9 14', '#c2643a', 3) +
  `<ellipse cx="80" cy="40" rx="50" ry="13" fill="#d8682a" stroke="${INK}" stroke-width="2.6"/>` +
  // Le poisson : la tête qui sort, la queue de l'autre côté.
  fill('M46 40q4-22 28-24t34 16q-8 14-34 14t-28-6z', '#d8432f', 2.4) + fill('M104 32l20-20-4 18 12 8-24 2z', '#f08030', 2) +
  line('M62 20q-8 12-2 24', '#8a1c18', 2) + dot(54, 31, 4.4, '#f6efe2', 1.6) + dot(54, 31, 1.8, INK) + line('M46 41q6 3 12 0', INK, 2) +
  dot(96, 44, 9, '#a8d058', 2) + dot(96, 44, 5.5, '#e8f4b0') + line('M96 38v12M90 44h12', '#a8d058', 1.6) +
  fill('M70 46q12 8 20-4l3 5q-9 13-23-1z', '#c81c12', 1.8) + line('M44 58q4 14 18 18', '#f09a6a', 3) + line('M66 10q-5-6 1-10M92 9q-4-5 1-9', '#fff', 2.4);

export const DISHES = [svg('0 0 160 108', BISTROT), svg('0 0 160 108', IZAKAYA), svg('0 0 160 108', CAMBUSE)];
export const CLOCHE = svg('0 0 160 108', CLOCHE_BODY);

/** Macaron d'une version finie : collerette dorée et étoile. */
export const MACARON = svg('0 0 24 24',
  `<path d="M12 1l2.6 2.2 3.4-.3 1 3.2 3 1.700-1.200 3.200 1.200 3.200-3 1.700-1 3.200-3.400-.3L12 23l-2.600-2.200-3.400.3-1-3.200-3-1.700 1.200-3.200L2 8.800l3-1.700 1-3.200 3.400.3z" fill="#f0c648" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/>` +
  `<path d="M12 6.500l1.600 3.400 3.700.4-2.800 2.500.8 3.700-3.300-1.900-3.300 1.900.8-3.700-2.800-2.500 3.700-.4z" fill="#fff6d0" stroke="#8a5a00" stroke-width="1.200" stroke-linejoin="round"/>`);

/** Cadenas de la version pas encore ouverte. */
export const LOCK = svg('0 0 24 24',
  line('M8 11V8a4 4 0 0 1 8 0v3', INK, 2.6) +
  fill('M6 10.500h12q1.500 0 1.500 1.500v7.500q0 1.500-1.500 1.500H6q-1.500 0-1.500-1.500V12q0-1.500 1.500-1.500z', '#a9b0b6', 1.8) +
  dot(12, 15, 1.700, INK) + line('M12 15.500v2.500', INK, 1.800));

/** Trajet de sauce entre deux plats (horizontal ; la feuille de style le tourne). */
export const TRAIL = svg('0 0 60 40',
  line('M1 22q10-13 19-3t20 3 19-4', '#7a1c10', 9) + line('M1 22q10-13 19-3t20 3 19-4', '#d23a22', 5.5) +
  line('M7 16q6-4 10 1', '#ff8a6a', 2) + dot(30, 33, 3, '#d23a22', 1.4) + dot(47, 9, 2, '#d23a22', 1.2), 'wm-sauce');
