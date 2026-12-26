// Icônes des talents (SVG 32 × 32, dans le trait du Vestiaire : contour d'encre, aplats).
// Une famille par effet, et une pastille qui dit la condition ou le déclencheur. Les
// couleurs viennent de la feuille de style : `--ic-k` encre, `--ic-a` clair, `--ic-b` acier,
// `--ic-c` accent. Un talent bloqué n'est ainsi plus qu'une silhouette.

import type { Talent } from '../game/talents';

const K = 'var(--ic-k)';
const A = 'var(--ic-a)';
const B = 'var(--ic-b)';
const C = 'var(--ic-c)';

/** Forme remplie et cernée. */
const o = (d: string, fill = A, w = 2) => `<path d="${d}" fill="${fill}" stroke="${K}" stroke-width="${w}"/>`;
/** Trait cerné : encre dessous, couleur dessus. */
const l = (d: string, color = A, w = 2.6) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 2.6}"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const ink = (d: string, w = 1.8) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w}"/>`;
const c = (x: number, y: number, r: number, fill = A, w = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${K}" stroke-width="${w}"/>`;

const DROP = 'M16 3C16 3 7 14 7 20.5a9 9 0 0 0 18 0C25 14 16 3 16 3z';
const FLAME = 'M17 2c1 6 9 9 9 18a10 10 0 0 1-20 0c0-4 2-7 4-8 0 3 1 4 3 5-2-6 1-11 4-15z';
const HEART = 'M16 28C9 23 3 18 3 11.5A6.5 6.5 0 0 1 16 9a6.5 6.5 0 0 1 13 2.5C29 18 23 23 16 28z';
const STAR = (x: number, y: number, r: number, fill = C) => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const q = (i * Math.PI) / 5 - Math.PI / 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(q) * d).toFixed(1)} ${(y + Math.sin(q) * d).toFixed(1)}`;
  });
  return o(`M${p.join('L')}z`, fill, 1.6);
};

const G = {
  couteau: o('M6 22L24 3q5 6 1 13L12 26z', B) + ink('M11 20L23 7', 1.4) + o('M5 21l8 7-4 3q-5 0-7-6z', C),
  hachoir: o('M9 4h19q2 0 2 2v13H9z', B) + c(25, 9, 2, K, 0) + ink('M12 15h15', 1.4) + o('M9 7H5q-3 0-3 3v1q0 3 3 3h4z', C),
  lames: o('M3 25L22 4q3 5 0 9L9 27z', B) + o('M29 25L10 4q-3 5 0 9l13 14z', B) + c(6, 27, 3, C) + c(26, 27, 3, C),
  fusil: l('M8 27L26 5', B, 3.4) + o('M4 25l5 5 4-5-4-4z', C) + l('M5 9l9 9', A, 2) + STAR(24, 22, 6),
  os: o('M8 19L19 8a4 4 0 1 1 5-4 4 4 0 1 1 4 5 4 4 0 0 1-4 4L13 24a4 4 0 1 1-5 4 4 4 0 1 1-4-5 4 4 0 0 1 4-4z'),
  billot: o('M4 13h24v13q0 3-12 3T4 26z', C) + o('M4 13q0-5 12-5t12 5-12 5-12-5z', A) + ink('M11 13q5-2 10 0M9 22v4M23 22v4'),
  entaille: l('M7 25L19 5', A, 3) + l('M13 28L26 8', A, 3) + l('M4 16L11 5', A, 3),
  eventail: o('M16 29L3 12q13-14 26 0z') + ink('M16 29L9 7M16 29V5M16 29l7-22', 1.6) + c(16, 27, 3, C),
  botte: o('M10 3h10v13l8 4q3 2 2 6H6V16z', C) + o('M5 26h26v4H5z', A) + ink('M13 8h6M13 12h6', 1.4),
  belier: o('M10 12q6-4 12 0l-2 14q-4 4-8 0z', A) + l('M11 13C6 3 0 12 7 16', C, 3) + l('M21 13c5-10 11-1 4 3', C, 3) + c(13, 18, 1.4, K, 0) + c(19, 18, 1.4, K, 0),
  poing: o('M7 13q0-4 3-4t3 2q0-4 3-4t3 3q0-3 3-3t3 4v2q4-1 4 3l-4 9q-2 4-8 4h-3q-7-1-7-9z', A) + ink('M13 11v6M19 10v7M25 12v5', 1.4),
  coeur: o(HEART, C) + ink('M8 11q2-3 4-2', 2),
  demiCoeur: o(HEART, A) + o('M16 9a6.5 6.5 0 0 1 13 2.5C29 18 23 23 16 28l-3-7 6-4-5-5z', C, 1.6),
  cible: c(16, 16, 12, A) + c(16, 16, 7, C) + c(16, 16, 2.5, A, 1.5) + ink('M16 1v7M16 24v7M1 16h7M24 16h7', 2.2),
  eclat: STAR(16, 16, 15, A) + STAR(16, 16, 7),
  vitesse: l('M4 6l9 10-9 10', A, 3.6) + l('M16 6l10 10-10 10', C, 3.6),
  bouclier: o('M16 3l12 4v9q-1 9-12 14Q5 25 4 16V7z', B) + o('M16 8l7 2.5V16q-.5 5-7 9z', C, 1.4),
  tablier: o('M11 3h10l1 7 6 3-3 4-2-1v13H9V16l-2 1-3-4 6-3z', C) + ink('M12 20h8v5h-8z', 1.5) + ink('M11 4q5 5 10 0', 1.5),
  soin: o('M12 3h8v9h9v8h-9v9h-8v-9H3v-8h9z', A) + o('M14 14h4v4h-4z', C, 0),
  tasse: o('M5 13h18v9q0 7-9 7t-9-7z', A) + ink('M23 16q6-1 5 3t-6 4', 2.4) + l('M10 9q-3-3 0-6M17 9q-3-3 0-6', A, 1.6),
  etoiles: STAR(9, 20, 8) + STAR(23, 21, 7, A) + STAR(18, 8, 7) + ink('M3 9q8-9 18-6', 1.6),
  chaine: o('M4 12q0-5 5-5h5q5 0 5 5t-5 5H9q-5 0-5-5zm5 0h5', 'none', 0) + l('M9 8h5a4.5 4.5 0 0 1 0 9H9a4.5 4.5 0 0 1 0-9z', A, 3) + l('M18 15h5a4.5 4.5 0 0 1 0 9h-5a4.5 4.5 0 0 1 0-9z', C, 3),
  volee: o('M3 8l17-2-1 5z', B) + o('M8 17l20-2-1 6z', B) + o('M3 26l17-2-1 6z', B) + l('M25 6h5M2 17h3M25 27h5', C, 2),
  eclabous: o('M16 7l3 6 8-4-4 8 7 3-8 2 2 8-7-5-6 7v-9l-8-1 7-5-5-7 8 3z', C) + c(16, 17, 3.5, A, 1.5),
  piece: c(16, 16, 12.5, C) + c(16, 16, 8.5, A, 1.5) + ink('M19 12q-5-2-7 2v4q2 4 7 2M9.5 15h8M9.5 18h7', 1.8),
  pourboire: c(11, 22, 7.5, C) + c(21, 19, 7.5, C) + c(16, 10, 7.5, C) + ink('M16 7v6M21 16v6M11 19v6', 1.8),
  carotte: o('M9 30q-4-2 9-19 4-3 7 0t1 7z', C) + ink('M13 22l3 2M18 16l3 2', 1.6) + l('M22 10l1-7M23 11l6-4M23 10l5 1', A, 2.2),
  coffre: o('M4 13q0-8 12-8t12 8z', C) + o('M4 13h24v15H4z', C) + o('M13 11h6v9h-6z', A) + ink('M4 20h9M19 20h9', 1.6),
  horloge: c(16, 17, 12, A) + ink('M16 10v7l5 3', 2.6) + o('M13 1h6v4h-6z', C),
  duo: c(11, 12, 6.5, A) + c(22, 14, 6, C) + o('M2 30q0-11 9-11t9 11z', A) + o('M16 30q0-9 7-9t7 9z', C),
  goutte: o(DROP, C) + ink('M12 20q0 4 4 5', 2),
  flacon: o('M12 2h8v5h-2v4q6 3 6 7v10q0 2-2 2H10q-2 0-2-2V18q0-4 6-7V7h-2z', A) + o('M9 19h14v8H9z', C, 1.4),
  fiole: o('M11 3h10M13 3v9L4 26q-2 4 2 4h20q4 0 2-4L19 12V3', A) + o('M9 20h14l4 7q1 2-1 2H6q-2 0-1-2z', C, 1.4) + c(15, 24, 1.6, A, 1),
  flamme: o(FLAME, C) + o('M16 16c4 4 5 6 5 8a5 5 0 0 1-10 0c0-3 3-4 5-8z', A, 1.4),
  piment: o('M21 8q7 3 4 12T5 29q9-7 9-14t7-7z', C) + l('M22 8q0-5 6-5', B, 2.4),
  bulles: c(12, 21, 8.5, A) + c(23, 12, 6.5, C) + c(10, 7, 4.5, A) + ink('M8 19q1-3 4-3M20 11q1-2 3-2', 1.6),
  mousse: o('M5 27q-4-6 3-9-3-8 6-8 2-7 9-4 7-1 5 7 6 4 0 8 2 6-5 6z', A) + c(12, 20, 2.5, B, 1.2) + c(20, 16, 3, B, 1.2),
  appui: o('M16 2l9 14-9 14-9-14z', C) + o('M16 8l4.5 8-4.5 8z', A, 1.2),
  pelure: l('M24 6q-12-4-15 7t10 11q8 0 8-7t-8-6q-5 2-3 7', C, 3.6) + o('M3 27l6-7 4 4-7 6z', B, 1.6),
  harnais: l('M8 4l16 24M24 4L8 28', C, 3) + o('M11 11h10v9H11z', A) + o('M13 4h6v8h-6z', B, 1.6),
  croix: l('M7 7l18 18M25 7L7 25', A, 3) + o('M3 3h8L3 11zM29 29h-8l8-8zM29 3v8l-8-8zM3 29v-8l8 8z', C, 1.6),
  coquille: o('M4 22Q4 6 16 6t12 16l-12 6z', C) + ink('M16 27L9 11M16 27V8M16 27l7-16', 1.4) + l('M19 4l-5 9 6 4-5 11', A, 2),
  porteVoix: o('M4 12h6l14-8v24l-14-8H4z', C) + o('M8 20h5l2 9h-5z', A) + l('M27 11q3 5 0 10', A, 2),
  sablier: o('M8 3h16M9 3q0 9 7 13-7 4-7 13h14q0-9-7-13 7-4 7-13z', A) + o('M12 28q4-9 8 0z', C, 1.2) + l('M6 3h20M6 29h20', C, 2.4),
  couronne: o('M4 26V8l7 7 5-11 5 11 7-7v18z', C) + o('M4 22h24v6H4z', A) + c(16, 25, 1.8, C, 1),
  poids: o('M9 11h14l5 18H4z', B) + l('M12 11a4.5 4.5 0 1 1 8 0', B, 2.4) + ink('M11 20h10', 2.4),
  lune: o('M20 3a13 13 0 1 0 9 20A11 11 0 0 1 20 3z', A) + STAR(25, 10, 5),
  foule: c(8, 12, 4.5) + c(24, 12, 4.5) + c(16, 9, 5.5, C) + o('M1 26q1-9 8-9l2 9z') + o('M31 26q-1-9-8-9l-2 9z') + o('M7 29q0-13 9-13t9 13z', C),
  bocal: o('M9 4h14v5H9z', C) + o('M7 9h18v18q0 3-3 3H10q-3 0-3-3z', A) + c(13, 20, 3, C, 1.4) + c(20, 16, 2, C, 1.2) + c(19, 24, 2.4, C, 1.2),
};
export type Glyph = keyof typeof G;

/** Talents d'origine : leur icône propre, et la pastille de condition. */
const OLD: Record<string, [Glyph, Glyph?]> = {
  desossage: ['os', 'hachoir'], trancheNette: ['eclat', 'hachoir'], billot: ['billot', 'etoiles'], decoupe: ['eclabous', 'hachoir'],
  aiguise: ['fusil'], coupBillot: ['hachoir', 'couronne'],
  poignet: ['vitesse', 'lames'], entaille: ['entaille'], eventail: ['eventail'], serie: ['chaine'], tourDeMain: ['horloge', 'chaine'], milleTranches: ['volee', 'chaine'],
  cuir: ['tablier', 'botte'], teteDure: ['etoiles'], belier: ['belier'], sonne: ['couteau', 'etoiles'], souffle: ['soin', 'etoiles'], videur: ['poing'],
  meche: ['piment'], braise: ['flamme'], caramelCroquant: ['coquille', 'goutte'], sucreFlambe: ['flamme', 'eclabous'], retourFlamme: ['vitesse', 'flamme'], grandFlambage: ['volee', 'flamme'],
  decapant: ['flacon', 'bouclier'], zeste: ['eclabous', 'bulles'], bulles: ['bulles'], levain: ['bocal'], marinadeExpress: ['flacon', 'vitesse'], geyser: ['bulles', 'vitesse'],
  an_passchasse: ['appui', 'botte'], an_croix: ['croix', 'lames'], an_tete: ['botte', 'os'], an_troptard: ['horloge', 'bouclier'], an_glisse: ['goutte', 'etoiles'], an_intouchable: ['couronne', 'appui'],
  pa_epluchures: ['pelure', 'foule'], pa_ablanc: ['pelure', 'eclat'], pa_passe: ['duo', 'appui'], pa_assaison: ['flacon', 'pelure'], pa_peau: ['bouclier', 'pelure'], pa_miseanu: ['cible', 'duo'],
  ra_leste: ['chaine', 'vitesse'], ra_fond: ['lames', 'eclat'], ra_joker: ['etoiles', 'chaine'], ra_sept: ['vitesse', 'eclat'], ra_poches: ['harnais', 'piece'], ra_rein: ['poing', 'chaine'],
  nappe: ['goutte', 'etoiles'], goutez: ['tasse', 'duo'], filet: ['mousse', 'duo'], onctueuse: ['fiole', 'foule'], tandem: ['duo', 'horloge'], liaison: ['chaine', 'fiole'],
};

const COND: Record<string, Glyph> = {
  lourd: 'hachoir', rapide: 'lames', corps: 'botte', boss: 'couronne', big: 'poids', stunned: 'etoiles', low: 'demiCoeur', healthy: 'coeur',
  synergy: 'chaine', crit: 'cible', hurtHero: 'demiCoeur', farm: 'lune', crowd: 'foule', sauced: 'goutte', duo: 'duo', piquante: 'piment',
  acide: 'bulles', brulure: 'flamme', reaction: 'fiole', two: 'flacon', gsauced: 'duo',
  back: 'cible', melee: 'foule', pare: 'pelure', chained: 'chaine',
};
const STATS: Record<string, Glyph> = {
  atk: 'couteau', hp: 'coeur', rate: 'vitesse', crit: 'cible', critMul: 'eclat', regen: 'tasse', reduc: 'bouclier', armor: 'tablier', heavy: 'hachoir',
  quick: 'lames', coins: 'piece', ing: 'carotte', item: 'coffre', cd: 'horloge', dur: 'sablier',
  riposte: 'croix', appui: 'appui', draw: 'harnais', cadence: 'chaine', capDur: 'sablier', revive: 'soin',
};
const ACTS: Record<string, Glyph> = {
  zone: 'volee', splash: 'eclabous', stun: 'etoiles', heal: 'soin', ally: 'duo', hasten: 'horloge', block: 'mousse', buff: 'porteVoix',
  haste: 'vitesse', guard: 'bouclier', burn: 'flamme', break: 'coquille', loot: 'pourboire', sauce: 'flacon', quick: 'vitesse', appui: 'appui', pare: 'pelure',
};
const EVENTS: Record<string, Glyph | undefined> = {
  lourd: 'hachoir', rapide: 'lames', corps: 'botte', synergy: 'chaine', crit: 'cible', kill: 'os', stun: 'etoiles', hurt: 'demiCoeur', lowhp: 'demiCoeur',
  wave: 'foule', boss: 'couronne', ability: 'horloge', shot: 'goutte', react: 'fiole', gsauce: 'duo', dodge: 'appui', perfect: 'croix', chain: 'chaine',
};

/** La famille d'un talent et sa pastille. */
function pick(t: Talent): [Glyph, Glyph?] {
  if (OLD[t.id]) return OLD[t.id];
  const move = t.fx.find((e) => e.k === 'on');
  if (move && move.k === 'on') return [ACTS[move.act.a], EVENTS[move.ev]];
  const d = t.fx.find((e) => e.k === 'dmg');
  if (d && d.k === 'dmg') return [COND[d.c], 'couteau'];
  const s = t.fx[0];
  if (s?.k === 'stat') {
    const other = t.fx[1];
    return [STATS[s.s], other?.k === 'stat' ? STATS[other.s] : undefined];
  }
  return ['couteau'];
}

const wrap = (body: string, cls: string) => `<svg class="${cls}" viewBox="-1 -1 34 34" aria-hidden="true" focusable="false" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;

/** L'icône (et sa pastille) d'un talent. */
export function talentIcon(t: Talent): string {
  const [main, badge] = pick(t);
  return wrap(G[main], 'tt-ico') + (badge && badge !== main ? wrap(G[badge], 'tt-badge') : '');
}

export const glyph = (g: Glyph, cls = 'tt-ico'): string => wrap(G[g], cls);

/** Forme du cadre selon l'importance : rond (rangs), coins ronds, écusson (majeur), soleil (sommet). */
export function frameOf(t: Talent): 'rond' | 'carre' | 'majeur' | 'sommet' {
  return t.summit ? 'sommet' : t.major ? 'majeur' : t.ranks > 1 ? 'rond' : 'carre';
}

const rays = Array.from({ length: 28 }, (_, i) => {
  const q = (i * Math.PI) / 14 - Math.PI / 2;
  const d = i % 2 ? 40 : 50;
  return `${(50 + Math.cos(q) * d).toFixed(1)} ${(50 + Math.sin(q) * d).toFixed(1)}`;
}).join('L');

const SHAPES = {
  rond: 'M50 4a46 46 0 1 1-.1 0z',
  carre: 'M26 5h48q21 0 21 21v48q0 21-21 21H26Q5 95 5 74V26Q5 5 26 5z',
  majeur: 'M50 2l42 22v52L50 98 8 76V24z',
  sommet: `M${rays}z`,
};

/** Le cadre : un halo (battement des talents achetables) et la forme. */
export const frame = (t: Talent): string => {
  const d = SHAPES[frameOf(t)];
  return `<svg class="tt-frame" viewBox="-14 -14 128 128" aria-hidden="true" focusable="false" stroke-linejoin="round">` +
    `<path class="halo" d="${d}"/><path class="edge" d="${d}"/><path class="core" d="${d}"/>${t.summit ? '<circle class="inner" cx="50" cy="50" r="31"/>' : ''}</svg>`;
};

// --- Fonds des branches --------------------------------------------------------

/** Tirage fixe : le même décor à chaque ouverture. */
function rng(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Décor discret d'une branche (`id`), dans un rectangle de `w` × `h`. */
export function backdrop(id: string, w: number, h: number): string {
  const r = rng(id.length * 7919 + id.charCodeAt(0));
  const n = (k: number, f: (x: number, y: number, i: number) => string) => Array.from({ length: k }, (_, i) => f(Math.round(r() * w), Math.round((i + r()) * (h / k)), i)).join('');
  const line = (d: string, color: string, width: number, o = 1) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${o}" stroke-linecap="round"/>`;
  switch (id) {
    case 'boucher': // planche de boucher : lattes, veines et coups de hachoir
      return [1, 2, 3, 4].map((i) => line(`M${(i * w) / 5} 0V${h}`, '#7a4a22', 2, 0.5)).join('') +
        n(34, (x, y) => line(`M${x} ${y}q${8 + r() * 10} ${14 + r() * 20} 0 ${34 + r() * 40}`, '#b9793f', 1.6, 0.4)) +
        n(16, (x, y) => line(`M${x} ${y}l${18 + r() * 16} ${-10 - r() * 10}`, '#f0c690', 2.2, 0.28));
    case 'emincer': // étal de légumes émincés : rondelles
      return n(30, (x, y, i) => {
        const [skin, flesh] = [['#e0772e', '#f4b05a'], ['#4f8a3e', '#b8d98a'], ['#8a3a6a', '#e9d8ee'], ['#c8321f', '#f08a6a']][i % 4];
        const s = 9 + r() * 9;
        return `<g opacity=".24"><circle cx="${x}" cy="${y}" r="${s}" fill="${flesh}" stroke="${skin}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${s * 0.4}" fill="none" stroke="${skin}" stroke-width="1.6" stroke-dasharray="2 4"/></g>`;
      });
    case 'bagarreur': // zinc de bar : métal brossé, ronds de verres, rivets
      return n(46, (x, y) => line(`M${x - 40} ${y}h${30 + r() * 70}`, '#cfd6db', 1.2, 0.2)) +
        n(9, (x, y) => `<circle cx="${x}" cy="${y}" r="${14 + r() * 8}" fill="none" stroke="#e0a32e" stroke-width="2.5" opacity=".3" stroke-dasharray="${30 + r() * 40} 12"/>`) +
        n(12, (_x, y) => `<circle cx="7" cy="${y}" r="3" fill="#cfd6db" opacity=".4"/><circle cx="${w - 7}" cy="${y}" r="3" fill="#cfd6db" opacity=".4"/>`);
    case 'pyromane': // braises et flammèches
      return n(70, (x, y) => `<circle cx="${x}" cy="${y}" r="${1 + r() * 3}" fill="${r() < 0.5 ? '#ff6a1f' : '#ffc24a'}" opacity="${(0.2 + r() * 0.35).toFixed(2)}"/>`) +
        n(12, (x, y) => `<path transform="translate(${x} ${y}) scale(${(0.7 + r()).toFixed(2)})" d="${FLAME}" fill="#e2503a" opacity=".2"/>`);
    case 'acidulee': // verrerie : fioles et bulles
      return n(10, (x, y) => `<path transform="translate(${x} ${y}) scale(${(1.1 + r()).toFixed(2)})" d="M13 3h6M14 3v9L6 26q-2 4 2 4h16q4 0 2-4L18 12V3" fill="none" stroke="#cfe9d8" stroke-width="1.3" opacity=".24"/>`) +
        n(46, (x, y) => `<circle cx="${x}" cy="${y}" r="${2 + r() * 5}" fill="none" stroke="#b7d92a" stroke-width="1.4" opacity=".3"/>`);
    case 'anguille': // eau vive et anguilles
      return n(20, (x, y) => line(`M${x - 40} ${y}q20 -14 40 0t40 0t40 0`, '#8fe0da', 1.6, 0.22)) +
        n(7, (x, y) => line(`M${x} ${y}c30 -24 34 22 62 0s30 -18 44 -4`, '#2fb8ae', 7, 0.2) + `<circle cx="${x}" cy="${y}" r="5" fill="#2fb8ae" opacity=".3"/>`);
    case 'pareur': // épluchures
      return n(30, (x, y, i) => line(`M${x} ${y}q14 -12 24 0t-4 18q-12 2-10-9t11-7`, ['#e8a24a', '#c9702a', '#b8d98a', '#e9e4d6'][i % 4], 3.2, 0.26)) +
        n(24, (x, y) => `<ellipse cx="${x}" cy="${y}" rx="${3 + r() * 5}" ry="2" fill="#f4d9a8" opacity=".2" transform="rotate(${Math.round(r() * 180)} ${x} ${y})"/>`);
    case 'rafale': // traits de lame, en biais
      return n(44, (x, y) => line(`M${x} ${y}l${20 + r() * 34} ${-12 - r() * 20}`, r() < 0.5 ? '#ff9ac6' : '#8fc0ff', 1.2 + r() * 2.6, 0.24)) +
        n(8, (x, y) => `<path transform="translate(${x} ${y}) rotate(${Math.round(r() * 360)})" d="M0 0l26-4q6 0 0 6L0 6zM-12 0h12v6h-12z" fill="#cfd6db" opacity=".16"/>`);
    default: // filets de sauce
      return n(13, (x, y, i) => line(`M${x - 60} ${y}q30 -22 60 0t60 0t60 0`, ['#9a5cd0', '#d97ab0', '#e8c07a'][i % 3], 3 + r() * 4, 0.22)) +
        n(18, (x, y) => `<path transform="translate(${x} ${y}) scale(.5)" d="${DROP}" fill="#c49ae8" opacity=".3"/>`);
  }
}
