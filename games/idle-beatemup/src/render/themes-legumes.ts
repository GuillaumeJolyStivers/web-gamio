// Décor : poste légumes (thème 0), la cuisine de bistrot au marché du matin. C'est le
// décor vitrine : voir le mode d'emploi en tête de themes.ts.
// Trois segments : l'étal sous son auvent, la fenêtre sur le potager, la chambre froide.

import {
  MUR, bloc, brosse, bruit, carreaux, div, drape, enduit, facade, lambris, melange, panneau, plateau, teinte, tour, tube, type RGB,
} from './decor-outils';
import type { Shape, V3 } from './lowpoly';
import { plafond } from './themes-grill';
import type { Deco, Theme } from './themes';

const BOIS = ['#a87648', '#8c5c36', '#bc8c58'];
const BOIS_FONCE = ['#70472a', '#553320', '#87592f'];
const LAITON = '#c99a4a';

/** Petite boule de laiton ou de fruit (32 triangles, contre 80 pour `ball`). */
function boule(s: Shape, x: number, y: number, z: number, r: number, color: string, lustre = 0.6, scale?: V3): void {
  tour(s, [x, y - r, z], [[0.002, 0, color], [r * 0.95, r * 0.55, color], [r * 0.8, r * 1.55, color], [0.002, r * 2, color]], 6, { lustre, scale });
}

// --- Légumes sculptés -----------------------------------------------------------------

type Legume = (s: Shape, x: number, y: number, z: number, k: number) => void;

const carotte: Legume = (s, x, y, z, k) => {
  // Couchée, fanes vers le fond.
  const a = bruit(k, 3) * 0.7 - 0.35;
  const rot: V3 = [Math.PI / 2 - 0.25, a, 0];
  const dir: V3 = [Math.sin(a), 0.25, Math.cos(a)];
  const pied: V3 = [x - dir[0] * 0.17, y - 0.02, z - dir[2] * 0.17];
  tour(s, pied, [[0.006, 0, '#c8581a'], [0.048, 0.13, '#d8661a'], [0.063, 0.29, '#f59236'], [0.008, 0.33, '#8a7a2a']], 6, { rot, lustre: 0.3 });
  const t: V3 = [pied[0] + dir[0] * 0.32, pied[1] + dir[1] * 0.32, pied[2] + dir[2] * 0.32];
  for (const e of [-1, 1]) feuille(s, t, [t[0] + e * 0.09, t[1] + 0.13 - Math.abs(e) * 0.03, t[2] + 0.07], 0.035, '#4f8a2c');
};

/** Feuille : fuseau plat de `a` à `b`. */
function feuille(s: Shape, a: V3, b: V3, r: number, color: string): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const rot: V3 = [Math.atan2(Math.hypot(d[0], d[2]), d[1]), Math.atan2(d[0], d[2]), 0];
  tour(s, a, [[0.004, 0, color], [r, l * 0.55, color], [0.003, l, color]], 4, { rot, lustre: 0.2, scale: [1, 1, 0.45] });
}

const tomate: Legume = (s, x, y, z) => {
  tour(s, [x, y - 0.075, z], [[0.03, 0.012, '#8c1c12'], [0.11, 0.07, '#c82e1c'], [0.085, 0.15, '#ee5c34'], [0.008, 0.148, '#8a3a14']], 10, { lustre: 0.75, cotes: [5, 0.07] });
  feuille(s, [x - 0.05, y + 0.082, z], [x + 0.06, y + 0.1, z - 0.02], 0.022, '#3f7a26');
};

const chou: Legume = (s, x, y, z) => {
  tour(s, [x, y - 0.1, z], [[0.06, 0, '#5c8a34'], [0.157, 0.1, '#7cb044'], [0.1, 0.19, '#a8d060'], [0.012, 0.17, '#c4e07c']], 10, { lustre: 0.2, cotes: [5, 0.16] });
  tour(s, [x, y + 0.02, z], [[0.085, 0, '#98c454'], [0.07, 0.075, '#bcdc78'], [0.008, 0.1, '#d0e890']], 6, { lustre: 0.2 });
};

const aubergine: Legume = (s, x, y, z, k) => {
  const rot: V3 = [Math.PI / 2 - 0.2, bruit(k, 9) - 0.5, 0];
  const p: V3 = [x, y, z - 0.15];
  tour(s, p, [[0.008, 0, '#2c0c34'], [0.082, 0.09, '#561a62'], [0.05, 0.22, '#4a1656'], [0.04, 0.27, '#3a1040']], 7, { rot, lustre: 0.8 });
  tour(s, p, [[0.046, 0.25, '#4f7a2a'], [0.01, 0.34, '#6a7a34']], 5, { rot, lustre: 0.15 });
};

const radis: Legume = (s, x, y, z, k) => {
  for (const [dx, dz] of [[-0.06, -0.02], [0.06, 0.03]]) {
    tour(s, [x + dx, y - 0.07, z + dz], [[0.004, 0, '#f4ece0'], [0.059, 0.075, '#d42a52'], [0.04, 0.125, '#b01c42'], [0.006, 0.14, '#5a2a20']], 6, { lustre: 0.55 });
    feuille(s, [x + dx, y + 0.065, z + dz], [x + dx + (bruit(k + dx * 40, 1) - 0.5) * 0.14, y + 0.18, z + dz + 0.03], 0.035, '#4c8c2c');
  }
};

const courge: Legume = (s, x, y, z) => {
  tour(s, [x, y - 0.1, z], [[0.03, 0.012, '#8a4208'], [0.17, 0.09, '#d87416'], [0.135, 0.18, '#f29a2c'], [0.04, 0.185, '#c87018']], 12, { lustre: 0.45, cotes: [6, 0.14] });
  tour(s, [x, y + 0.08, z], [[0.032, 0, '#5a6a24'], [0.026, 0.09, '#8a7a3a']], 5, { rot: [0.25, 0, -0.2] });
};

const poireau: Legume = (s, x, y, z, k) => {
  const rot: V3 = [Math.PI / 2 - 0.15, (bruit(k, 5) - 0.5) * 0.4, 0];
  tour(s, [x, y - 0.03, z - 0.25], [[0.03, 0, '#c8bc98'], [0.048, 0.03, '#eae6d0'], [0.04, 0.24, '#d8e4b8'], [0.045, 0.32, '#8ab050']], 7, { rot, lustre: 0.25 });
  for (const e of [-1, 0, 1]) feuille(s, [x, y + 0.03, z + 0.04], [x + e * 0.11, y + 0.11 - Math.abs(e) * 0.03, z + 0.27], 0.045, e ? '#3f7428' : '#568c34');
};

const LEGUMES: Legume[] = [carotte, tomate, chou, aubergine, radis, courge];

/** Cagette en lattes remplie d'une variété. */
function cagette(s: Shape, x: number, y: number, z: number, seed: number, w = 0.86, n = w > 0.7 ? 3 : 2): void {
  const d = 0.5;
  for (const [sy, c] of [[0.08, '#ac7c46'], [0.2, '#c08e54']] as const) {
    panneau(s, x, y + sy, z - d / 2, w, 0.085, teinte(c, 0.82), teinte(c, 1.12), 0.15);
  }
  for (const k of [-1, 1]) {
    bloc(s, [x + (k * w) / 2, y + 0.13, z], 0.035, 0.24, d, { color: '#946a3c', c: 0.012 });
    panneau(s, x + k * (w / 2 - 0.02), y + 0.14, z - d / 2 - 0.012, 0.06, 0.28, teinte('#6c4a28'), teinte('#94693a'));
  }
  // Fond sombre sous les légumes : la cagette a du creux.
  panneau(s, x, y + 0.15, z + d / 2, w, 0.24, teinte('#3c2414'));
  const sorte = LEGUMES[seed % LEGUMES.length];
  for (let r = 0; r < 2; r++)
    for (let k = 0; k < n - r; k++) {
      const id = seed * 7 + r * 3 + k;
      const px = x + (k - (n - r - 1) / 2) * (w / n) * 0.98 + (bruit(id, 2) - 0.5) * 0.05;
      sorte(s, px, y + 0.27 + r * 0.075 + bruit(id, 4) * 0.03, z - 0.1 + r * 0.19, id);
    }
}

// --- Vaisselle, plantes, textile ------------------------------------------------------

/** Pot en terre cuite et sa touffe d'aromates. */
function aromate(s: Shape, x: number, y: number, z: number, seed: number): void {
  tour(s, [x, y, z], [[0.085, 0, '#8a3c22'], [0.12, 0.17, '#b8603a'], [0.14, 0.2, '#d07848'], [0.1, 0.22, '#3a2214']], 8, { lustre: 0.25 });
  const vert = ['#5c9434', '#6ea83e', '#4a7e30'][seed % 3];
  const n = div(5, 4);
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + seed;
    const r = 0.05 + bruit(k, seed) * 0.11;
    const h = 0.14 + bruit(seed, k * 3) * 0.19;
    feuille(s, [x + Math.cos(a) * 0.035, y + 0.21, z + Math.sin(a) * 0.035], [x + Math.cos(a) * r, y + 0.21 + h, z + Math.sin(a) * r * 0.6], 0.045, k % 3 ? vert : '#86b848');
  }
}

/** Casserole en cuivre pendue par la queue, fond vers la salle (repère du pivot). */
function casserole(s: Shape, x: number, y: number, r: number): void {
  tube(s, [x, 0, 0], [x, -0.1, 0], 0.012, '#8a8e94');
  tube(s, [x, -0.09, -0.02], [x, -y + r * 0.95, -0.02], 0.026, LAITON, 0.8);
  tour(s, [x, -y, 0.06], [[r * 1.1, 0, '#f0b078'], [r, 0.025, '#a85828'], [r * 0.96, 0.14, '#c8743a'], [r * 0.86, 0.17, '#e89a5c'], [r * 0.6, 0.175, '#b86430'], [r * 0.28, 0.176, '#d88448'], [0.004, 0.177, '#e89a5c']], 12, { rot: [-Math.PI / 2, 0, 0], lustre: 0.82 });
}

/** Barre à casseroles qui balance. */
function casseroles(d: Deco, x: number, y: number, w: number): void {
  tube(d.s, [x - w / 2, y, 3.06], [x + w / 2, y, 3.06], 0.028, LAITON, 0.8);
  for (const k of [-1, 1]) tube(d.s, [x + (k * w) / 2, y, 3.06], [x + (k * w) / 2, y, MUR], 0.022, LAITON, 0.8);
  d.move('sway', [x, y, 3.04], (s) => {
    const n = 3;
    for (let k = 0; k < n; k++) casserole(s, (k - 1) * (w / n) * 0.98, 0.52 + (k % 2) * 0.1, 0.27 - k * 0.04);
  });
}

function bocal(s: Shape, x: number, y: number, z: number, h: number, contenu: string): void {
  tour(s, [x, y, z], [[0.11, 0, contenu], [0.135, h * 0.7, contenu], [0.09, h * 0.88, '#c4d8d0']], 8, { lustre: 0.7 });
  tour(s, [x, y + h * 0.88, z], [[0.1, 0, '#8a5a30'], [0.098, h * 0.12, '#c08a50'], [0.004, h * 0.14, '#c89458']], 6, { lustre: 0.25 });
  panneau(s, x, y + h * 0.38, z - 0.137, 0.13, 0.09, teinte('#e8dcc0'));
}

/** Étagère sur équerres, garnie de bocaux et d'un pot. */
function etagere(s: Shape, x: number, y: number, w: number, seed: number): void {
  plateau(s, x - w / 2, x + w / 2, y, 2.98, MUR, 0.07, { tons: BOIS_FONCE });
  for (const k of [-1, 1]) tube(s, [x + k * (w / 2 - 0.15), y - 0.3, MUR - 0.02], [x + k * (w / 2 - 0.15), y - 0.05, 3.05], 0.025, '#3a3230', 0.6);
  const n = Math.floor(w / 0.4);
  for (let k = 0; k < n; k++) {
    const px = x - w / 2 + 0.24 + k * ((w - 0.48) / Math.max(1, n - 1));
    if ((k + seed) % 3 === 2) tour(s, [px, y, 3.18], [[0.11, 0, '#2c4a5c'], [0.17, 0.12, '#3a6478'], [0.14, 0.22, '#4a7a8c'], [0.09, 0.25, '#e0d4b8'], [0.004, 0.27, '#8a5a30']], 10, { lustre: 0.6 });
    else bocal(s, px, y, 3.18, 0.3 + bruit(k, seed) * 0.16, ['#c86a28', '#8aa040', '#a82c38', '#d8b060'][(k + seed) % 4]);
  }
}

/** Torchon à rayures plié sur sa barre, devant une façade. */
function torchon(s: Shape, x: number, y: number, z: number): void {
  tube(s, [x - 0.32, y, z], [x + 0.32, y, z], 0.02, '#dcb060', 0.85);
  drape(s, x, y + 0.025, z - 0.045, 0.46, 0.58, { plis: 2, amp: 0.04, colors: ['#d8ceb4', '#d8ceb4', '#a84438', '#d8ceb4', '#a84438', '#d8ceb4', '#d8ceb4'], rayures: 7, fronce: 0.22 });
}

/** Sac de toile ouvert, plis et pommes de terre. */
function sac(s: Shape, x: number, y: number, z: number, h: number): void {
  tour(s, [x, y, z], [[h * 0.42, 0, '#8c6c42'], [h * 0.52, h * 0.22, '#b09060'], [h * 0.46, h * 0.6, '#c4a672'], [h * 0.36, h * 0.82, '#a88a58'], [h * 0.46, h * 0.86, '#d8bc88'], [h * 0.38, h * 0.95, '#c0a270'], [h * 0.3, h * 0.84, '#4a3418']], 14, { cotes: [7, 0.09] });
  for (let k = 0; k < 4; k++) {
    const a = k * 1.9;
    const r = k ? h * 0.18 : 0;
    tour(s, [x + Math.cos(a) * r, y + h * (k ? 0.79 : 0.86), z + Math.sin(a) * r], [[0.004, 0, '#8a5c2c'], [h * 0.14, h * 0.1, '#b8884c'], [0.004, h * 0.2, '#d8b070']], 6);
  }
}

/** Panier rond tressé. */
function panier(s: Shape, x: number, y: number, z: number, r: number, seed: number): void {
  tour(s, [x, y, z], [[r * 0.72, 0, '#6a4420'], [r * 0.9, r * 0.22, '#a87840'], [r * 0.8, r * 0.3, '#7a5028'], [r, r * 0.55, '#b88a4c'], [r * 1.06, r * 0.62, '#d0a460'], [r * 0.86, r * 0.6, '#4a2c14']], 16, { cotes: [16, 0.06], lustre: 0.2 });
  for (let k = 0; k < 3; k++) LEGUMES[seed % LEGUMES.length](s, x + Math.cos(k * 1.7) * r * 0.45, y + r * 0.72 + (k === 2 ? 0.08 : 0), z + Math.sin(k * 1.7) * r * 0.35, seed + k);
}

/** Balance de marché : socle en fonte, fléau et plateaux de laiton, poids. */
function balance(s: Shape, x: number, z: number): void {
  bloc(s, [x, 0.06, z], 0.46, 0.12, 0.26, { color: '#35463c', lustre: 0.6 });
  tour(s, [x, 0.12, z], [[0.06, 0, '#35463c'], [0.028, 0.14, '#4a6052'], [0.045, 0.24, '#35463c']], 8, { lustre: 0.6 });
  tube(s, [x - 0.24, 0.35, z], [x + 0.24, 0.35, z], 0.016, '#dcb060', 0.85);
  for (const k of [-1, 1]) {
    tour(s, [x + k * 0.23, 0.36, z], [[0.02, 0, '#a87a30'], [0.13, 0.045, '#d8a850'], [0.15, 0.06, '#f0cc80'], [0.004, 0.045, '#b8883c']], 10, { lustre: 0.85 });
  }
  boule(s, x - 0.23, 0.48, z, 0.07, '#c83420', 0.7);
  for (const [dx, h] of [[0.2, 0.09], [0.27, 0.06]]) tour(s, [x + dx, 0.41, z], [[0.035, 0, '#8a6a2c'], [0.035, h, '#c89c4c'], [0.012, h + 0.03, '#e0bc70']], 6, { lustre: 0.85 });
}

/** Diable chargé de deux cagettes, poignées appuyées au meuble. */
function diable(s: Shape, x: number, z: number, seed: number): void {
  for (const k of [-1, 1]) {
    const px = x + k * 0.34;
    tube(s, [px, 0.1, z + 0.14], [px, 0.98, z + 0.26], 0.025, '#b8402e', 0.6);
    tube(s, [px, 0.98, z + 0.26], [px, 1.1, z + 0.2], 0.035, '#2a2422', 0.3);
    tour(s, [x + k * 0.43, 0.11, z + 0.17], [[0.003, 0, '#8a8e94'], [0.06, 0.005, '#8a8e94'], [0.11, 0.012, '#201c1c'], [0.11, 0.062, '#2c2828'], [0.003, 0.07, '#201c1c']], 10, { rot: [0, 0, Math.PI / 2], lustre: 0.3 });
  }
  tube(s, [x - 0.34, 0.72, z + 0.22], [x + 0.34, 0.72, z + 0.22], 0.018, '#b8402e', 0.6);
  bloc(s, [x, 0.035, z - 0.04], 0.62, 0.04, 0.4, { color: '#6a707a', lustre: 0.75 });
  cagette(s, x, 0.05, z - 0.04, seed + 1, 0.6);
  cagette(s, x + 0.03, 0.36, z - 0.02, seed + 3, 0.56);
}

// --- Murs et meubles ------------------------------------------------------------------

/** Enduit chaud au-dessus de la crédence, patiné, éclairci autour des sources. */
function mur(s: Shape, sources: [number, number, number][]): void {
  const bas = teinte('#b9a178');
  const haut = teinte('#8f7a60');
  const clair = teinte('#e4c894');
  enduit(s, 0, 8, 2.16, 6, MUR, (x, y) => {
    let c: RGB = melange(bas, haut, (y - 2.4) / 2.4);
    // Nuages de badigeon (périodiques sur le segment).
    const n = bruit(Math.sin((x / 8) * Math.PI * 2) * 3 + 5, y * 1.4) - 0.5;
    c = [c[0] + n * 0.07, c[1] + n * 0.065, c[2] + n * 0.05];
    // Halos éteints aux bords du segment : pas de couture visible.
    const bord = Math.min(1, Math.min(x, 8 - x) / 1.3);
    for (const [sx, sy, r] of sources) c = melange(c, clair, Math.max(0, 1 - Math.hypot(x - sx, (y - sy) * 1.2) / r) * 0.55 * bord);
    return c;
  }, 0.7);
  // Poutre et ses consoles.
  lambris(s, 0, 8, 4.34, 4.62, 3.2, { tons: BOIS_FONCE });
  bloc(s, [4, 4.64, 3.26], 8.1, 0.07, 0.24, { color: '#9c6c40', top: '#bc8c58', lustre: 0.3 });
  bloc(s, [0.12, 4.22, 3.28], 0.22, 0.26, 0.18, { color: '#5c3a22' });
  // Plafond de planches (vu en portrait), porté par des potelets posés sur la poutre.
  plafond(s, ['#4a2e1c', '#86603e'], ['#765238', '#4c3626']);
  for (let k = 0; k < 3; k++) bloc(s, [0.667 + k * 2.667, 5.31, 3.29], 0.2, 1.28, 0.16, { color: '#4a2e1c', top: '#76502f', c: 0.04 });
}

/** Crédence en carreaux vert bouteille et sa cimaise. */
function credence(s: Shape, x0: number, x1: number): void {
  carreaux(s, x0, x1, 1.02, 2.1, MUR - 0.02, { tw: 0.4, th: 0.18, colors: ['#4c7862', '#578870', '#426a58', '#5e8c70'], joint: '#a89c80', quinconce: true, lustre: 0.55 });
  // Aux bords du segment, la cimaise déborde chez le voisin : son chanfrein disparaît.
  const g = x0 === 0 ? -0.05 : x0;
  const d = x1 === 8 ? 8.05 : x1;
  bloc(s, [(g + d) / 2, 2.14, 3.32], d - g, 0.09, 0.12, { color: '#8e5a30', top: '#c08a50', lustre: 0.3 });
}

/** Meuble bas de x0 à x1 : plateau de billot, portes moulurées, poignées en laiton. */
function meuble(d: Deco, x0: number, x1: number): void {
  const s = d.s;
  const w = x1 - x0;
  // Fond du caisson : les façades et les montants le couvrent presque entièrement.
  panneau(s, (x0 + x1) / 2, 0.52, 2.27, w, 0.8, teinte('#4a3022'), teinte('#62422c'));
  const g = x0 === 0 ? -0.05 : x0;
  const dr = x1 === 8 ? 8.05 : x1;
  bloc(s, [(g + dr) / 2, 0.065, 2.36], dr - g, 0.13, 0.1, { color: '#2e1c14' });
  const n = Math.max(1, Math.round(w / 1.55));
  const pas = w / n;
  for (let k = 0; k < n; k++) {
    const x = x0 + (k + 0.5) * pas;
    // Tiroir en haut, porte en dessous.
    facade(s, x, 0.775, pas - 0.2, 0.21, 2.235, '#765038', 0.25);
    facade(s, x, 0.385, pas - 0.2, 0.5, 2.235, '#6e4a34', 0.25);
    tube(s, [x - 0.17, 0.78, 2.15], [x + 0.17, 0.78, 2.15], 0.022, LAITON, 0.82);
    boule(s, x + (pas - 0.45) / 2, 0.47, 2.18, 0.04, '#dcb060', 0.85);
  }
  // Montants entre les portes. Aux bords du segment, centrés sur la jonction : les deux
  // voisins posent le même, confondu.
  for (let k = 0; k <= n; k++) {
    const x = x0 + k * pas;
    const cx = x === 0 || Math.abs(x - 8) < 1e-6 ? x : x + (k === 0 ? 0.05 : k === n ? -0.05 : 0);
    bloc(s, [cx, 0.52, 2.22], 0.1, 0.8, 0.07, { color: '#64401f' });
  }
  // Ombre sous le plateau, puis le plateau.
  panneau(s, (x0 + x1) / 2, 0.895, 2.196, w, 0.06, teinte('#24140c'));
  plateau(s, x0, x1, 1.04, 2.1, MUR - 0.02, 0.12, { tons: BOIS, lustre: 0.35 });
}

/** Suspension en émail vert qui balance, halo chaud. */
function suspension(d: Deco, x: number, z: number, bas: number): void {
  const haut = 6.2;
  const l = haut - bas;
  d.move('sway', [x, haut, z], (s, g) => {
    tube(s, [0, 0, 0], [0, -l + 0.42, 0], 0.016, '#2a2420', 0.3);
    tour(s, [0, -l, 0], [[0.47, 0, '#e8dcc0'], [0.5, 0.035, '#2c6448'], [0.4, 0.2, '#357a58'], [0.2, 0.33, '#3c8a62'], [0.09, 0.37, '#c99a4a'], [0.06, 0.45, '#b08438'], [0.004, 0.47, '#d0a858']], 16, { lustre: 0.7 });
    tour(g, [0, -l - 0.09, 0], [[0.004, 0, '#fff0c0'], [0.11, 0.05, '#ffe4a0'], [0.09, 0.11, '#ffc868']], 8);
    g.cyl(0.015, 0.84, 0.84, 16, { color: '#e8a850', pos: [0, -l + 0.005, 0], shade: 0 });
  });
  d.lueur(x, 1.2, 1.5, 1.25, '#ffd9a0', 0.14);
}

/** Bouquets d'herbes qui sèchent, pendus à une tringle. */
function bouquets(d: Deco, x: number, y: number): void {
  tube(d.s, [x - 0.65, y, 3.14], [x + 0.65, y, 3.14], 0.022, '#5a3a22', 0.3);
  d.move('sway', [x, y, 3.12], (s) => {
    for (let b = 0; b < 3; b++) {
      const px = (b - 1) * 0.43;
      const vert = ['#6c8a44', '#8a8a50', '#5c7a48'][b];
      tube(s, [px, 0, 0], [px, -0.2, 0], 0.01, '#c8b080');
      for (let k = 0; k < div(5, 3); k++) feuille(s, [px, -0.17, 0], [px + Math.sin(k * 2.2 + b) * 0.16, -0.55 - bruit(k, b) * 0.2, Math.cos(k * 2.2) * 0.07], 0.045, k % 3 ? vert : '#a0a860');
      s.cyl(0.05, 0.06, 0.06, 6, { color: '#b8463a', pos: [px, -0.2, 0], shade: 0 });
    }
  });
}

// --- Segment 0 : l'étal ----------------------------------------------------------------

function etal(d: Deco, seg: number): void {
  const s = d.s;
  const x = 4;
  meuble(d, 0, 8);
  credence(s, 0, 8);
  // Deux montants tournés et l'auvent rayé en toile.
  for (const k of [-1, 1]) {
    tube(s, [x + k * 2.25, 1.04, 2.95], [x + k * 2.25, 3.55, 2.95], 0.055, '#6a4426', 0.3);
    boule(s, x + k * 2.25, 3.62, 2.95, 0.085, '#dcb060', 0.85);
  }
  drape(s, x, 3.82, 2.45, 4.8, 0.5, { plis: 6, amp: 0.05, colors: ['#b8402e', '#e4d8bc'], rayures: 12, feston: 0.19, pente: 0.75 });
  tube(s, [x - 2.45, 3.32, 2.44], [x + 2.45, 3.32, 2.44], 0.022, '#5a3a22', 0.3);
  // Gradins de cagettes.
  bloc(s, [x, 1.61, 3.11], 4.2, 0.1, 0.5, { color: '#62422a', top: '#80583a', lustre: 0.25 });
  for (const k of [-1, 0, 1]) bloc(s, [x + k * 2.0, 1.34, 3.1], 0.1, 0.56, 0.4, { color: '#5c3a20' });
  for (let k = 0; k < 4; k++) cagette(s, x - 1.53 + k * 1.02, 1.04, 2.45, seg + k);
  for (let k = 0; k < 4; k++) cagette(s, x - 1.5 + k * 1.0, 1.66, 3.08, seg + k + 3, 0.82, 2);
  // Ardoises de l'étal : un trait de craie et un dessin, aucun texte.
  for (const k of [-1, 1]) {
    const px = x + k * 0.98;
    bloc(s, [px, 2.62, 3.3], 0.6, 0.42, 0.05, { color: '#8a5a30' });
    panneau(s, px, 2.62, 3.268, 0.51, 0.33, teinte('#24342c'), teinte('#33463c'));
    for (let j = 0; j < 2; j++) panneau(s, px - 0.04 + j * 0.03, 2.56 - j * 0.08, 3.262, 0.32 - j * 0.1, 0.025, teinte('#d8dccc'));
    boule(s, px, 2.7, 3.265, 0.055, k < 0 ? '#e8884a' : '#d85a50', 0, [1, 1, 0.2]);
  }
  // Côtés : panier à gauche, bouquets et aromates à droite.
  panier(s, 0.75, 1.04, 2.6, 0.38, seg + 2);
  etagere(s, 0.85, 2.78, 1.3, seg);
  aromate(s, 6.85, 1.04, 2.75, seg);
  aromate(s, 7.35, 1.04, 2.55, seg + 1);
  bouquets(d, 7.1, 3.35);
  torchon(s, 6.9, 0.7, 2.12);
  // Au sol, adossée au meuble : la pesée du matin.
  sac(s, 7.45, 0, 1.94, 0.52);
  cagette(s, 6.68, 0, 1.89, seg + 1, 0.64);
  balance(s, 6.0, 1.86);
  tomate(s, 6.33, 0.08, 1.68, 0);
  courge(s, 7.12, 0.1, 1.72, 1);
  d.ombre(6.75, 1.9, 1.2, 0.42, 0.35);
}

// --- Segment 1 : la fenêtre sur le potager ----------------------------------------------

function fenetre(d: Deco, seg: number): void {
  const s = d.s;
  const g = d.g;
  const x = 3.9;
  const w = 2.8;
  const y0 = 2.22;
  const y1 = 3.95;
  meuble(d, 0, 8);
  credence(s, 0, 8);
  // Ciel, collines, tuteurs et potager (lumineux).
  const ciel = teinte('#bfe0ee');
  const zenith = teinte('#78b4dc');
  const soleil = teinte('#fff0c4');
  enduit(g, x - w / 2, x + w / 2, y0, y1, MUR - 0.015, (px, py) => melange(melange(ciel, zenith, (py - y0) / (y1 - y0)), soleil, Math.max(0, 1 - Math.hypot(px - x - 0.9, py - y1 + 0.35) / 1.0)), 0.3);
  for (const [dx, r, c] of [[-0.9, 0.75, '#86aa78'], [0.35, 0.95, '#98ba80'], [1.15, 0.6, '#7a9c6c']] as const) {
    g.ball(r, { color: c, pos: [x + dx, y0 + 0.22, MUR - 0.03], scale: [1.15, 0.8, 0.04], shade: 0.1 });
  }
  for (let k = 0; k < 9; k++) g.ball(0.34 + (k % 3) * 0.07, { color: k % 2 ? '#4c7c30' : '#5e9238', top: '#8abc4c', pos: [x - 1.24 + k * 0.31, y0 + 0.14 + (k % 3) * 0.05, MUR - 0.05], scale: [1, 1, 0.08], shade: 0.2 });
  for (let k = 0; k < 3; k++) g.ball(0.1, { color: '#d8482c', pos: [x - 0.8 + k * 0.75, y0 + 0.34, MUR - 0.075], scale: [1, 1, 0.2], shade: 0.1 });
  // Dormant, croisillons, appui.
  const cadre = '#d8ccae';
  for (const k of [-1, 1]) bloc(s, [x + (k * (w + 0.14)) / 2, (y0 + y1) / 2, 3.3], 0.18, y1 - y0 + 0.28, 0.16, { color: cadre });
  bloc(s, [x, y1 + 0.08, 3.29], w + 0.4, 0.18, 0.18, { color: cadre, top: '#e8dec4' });
  bloc(s, [x, (y0 + y1) / 2, 3.33], 0.09, y1 - y0, 0.07, { color: cadre, c: 0.015 });
  bloc(s, [x, y1 - 0.52, 3.33], w, 0.07, 0.07, { color: cadre, c: 0.015 });
  plateau(s, x - w / 2 - 0.25, x + w / 2 + 0.25, y0 + 0.02, 3.02, MUR, 0.09, { tons: BOIS });
  // Brise-bise en lin sur tringle de laiton.
  const yr = y0 + 0.86;
  tube(s, [x - w / 2, yr, 3.2], [x + w / 2, yr, 3.2], 0.018, LAITON, 0.8);
  d.move('flap', [x, yr, 3.18], (m) => {
    for (const k of [-1, 1]) drape(m, k * 0.98, 0, 0, 0.78, 0.56, { plis: 4, amp: 0.045, colors: ['#e8dcc0', '#e8dcc0', '#c8604c', '#e8dcc0'], rayures: 4, feston: 0.05 });
  });
  for (let k = 0; k < 3; k++) aromate(s, x - 0.42 + k * 0.42, y0 + 0.02, 3.14, k + seg);
  // La lumière du matin entre et se pose au sol.
  d.lueur(x - 0.5, 0.75, 1.9, 1.15, '#ffe8b4', 0.24);
  d.lueur(x - 1.0, -0.3, 1.4, 0.9, '#ffe8b4', 0.13);
  // Sur le billot : planche, couteau et légumes coupés.
  bloc(s, [3.5, 1.075, 2.52], 1.15, 0.07, 0.62, { color: '#d0a468', top: '#e0b878', lustre: 0.25 });
  carotte(s, 3.2, 1.17, 2.55, 2);
  carotte(s, 3.4, 1.17, 2.6, 5);
  poireau(s, 2.55, 1.11, 2.65, 1);
  for (let k = 0; k < 4; k++) s.cyl(0.035, 0.1, 0.1, 8, { color: '#f09030', top: '#f8ac48', pos: [3.66 + k * 0.085, 1.125 + k * 0.008, 2.4 + (k % 2) * 0.09], rot: [0.15, 0, 0.2] });
  brosse(s, 3.95, 4.3, 1.12, 1.2, 2.36, '#c4ccd4', 0.85);
  bloc(s, [4.42, 1.15, 2.36], 0.24, 0.08, 0.07, { color: '#3a2418', lustre: 0.4 });
  tomate(s, 4.85, 1.12, 2.5, 0);
  tomate(s, 5.05, 1.12, 2.68, 1);
  // À gauche : étagères ; à droite : la batterie de cuivre.
  etagere(s, 1.1, 2.68, 1.7, seg);
  etagere(s, 1.1, 3.45, 1.5, seg + 2);
  cagette(s, 0.95, 1.04, 2.65, seg + 1);
  casseroles(d, 6.7, 3.62, 1.9);
  panier(s, 7.2, 1.04, 2.65, 0.34, seg + 3);
  torchon(s, 5.45, 0.7, 2.12);
}

// --- Segment 2 : la chambre froide ------------------------------------------------------

function chambreFroide(d: Deco, seg: number): void {
  const s = d.s;
  const x = 4.7;
  meuble(d, 0, 3.35);
  meuble(d, 6.05, 8);
  credence(s, 0, 3.35);
  credence(s, 6.05, 8);
  // Encadrement, joint, battant en inox brossé.
  for (const k of [-1, 1]) bloc(s, [x + k * 1.27, 1.66, 3.28], 0.18, 3.32, 0.2, { color: '#8c98a2', lustre: 0.7 });
  bloc(s, [x, 3.34, 3.28], 2.72, 0.18, 0.22, { color: '#96a2ac', lustre: 0.7 });
  panneau(s, x, 1.62, 3.3, 2.36, 3.24, teinte('#2c343c'));
  brosse(s, x - 1.12, x + 1.12, 0.08, 3.2, 3.22, '#a4b0ba');
  for (const y of [0.42, 2.9]) bloc(s, [x, y, 3.19], 2.1, 0.05, 0.03, { color: '#c4ced6', lustre: 0.75, c: 0.012 });
  for (let k = 0; k < 6; k++) for (const e of [-1, 1]) bloc(s, [x + e * 1.02, 0.25 + k * 0.56, 3.2], 0.05, 0.05, 0.03, { color: '#dce4ea', lustre: 0.8, c: 0.015 });
  for (const y of [0.75, 2.5]) bloc(s, [x - 1.02, y, 3.16], 0.34, 0.14, 0.07, { color: '#6a747e', lustre: 0.75 });
  // Poignée à levier.
  bloc(s, [x + 0.82, 1.55, 3.16], 0.18, 0.5, 0.06, { color: '#5c6670', lustre: 0.75 });
  tube(s, [x + 0.82, 1.68, 3.08], [x + 0.5, 1.3, 3.04], 0.04, '#dce4ea', 0.85, 8);
  boule(s, x + 0.82, 1.69, 3.09, 0.055, '#c8d0d8', 0.85);
  // Hublot givré.
  tour(s, [x, 2.34, 3.22], [[0.43, 0, '#6a747e'], [0.42, 0.07, '#d0d8e0'], [0.35, 0.09, '#8a949e'], [0.31, 0.03, '#3a444c']], 20, { rot: [-Math.PI / 2, 0, 0], lustre: 0.8 });
  d.g.cyl(0.02, 0.63, 0.63, 18, { color: '#8cc4dc', top: '#d4f0fa', pos: [x, 2.34, 3.185], rot: [Math.PI / 2, 0, 0], shade: 0 });
  for (const [dx, h] of [[-0.12, 0.34], [0.03, 0.2]]) panneau(d.g, x + dx, 2.36, 3.17, 0.05, h, teinte('#f0fbff'));
  // Froid qui s'échappe : une lueur bleutée sous la porte.
  d.lueur(x, 2.45, 1.25, 0.75, '#bfe6ff', 0.3);
  d.ombre(x, 3.0, 1.45, 0.55, 0.4);
  // Ardoise des arrivages : légumes à la craie.
  const ax = 1.55;
  bloc(s, [ax, 2.98, 3.31], 1.85, 1.22, 0.06, { color: '#9a6a3a', lustre: 0.25 });
  panneau(s, ax, 2.98, 3.272, 1.68, 1.05, teinte('#22322a'), teinte('#344a3e'));
  const craie = '#dce4d4';
  for (let k = 0; k < 3; k++) {
    const y = 3.3 - k * 0.31;
    panneau(s, ax + 0.14, y, 3.265, 0.7 - k * 0.11, 0.028, teinte(craie));
    for (let j = 0; j <= k; j++) panneau(s, ax + 0.62 + j * 0.07, y, 3.265, 0.025, 0.14, teinte(craie));
  }
  tube(s, [ax - 0.64, 3.24, 3.262], [ax - 0.5, 3.4, 3.262], 0.022, '#f0a060', 0);
  boule(s, ax - 0.57, 2.97, 3.265, 0.085, '#d86058', 0, [1, 1, 0.2]);
  boule(s, ax - 0.57, 2.66, 3.265, 0.085, '#8cb860', 0, [1.15, 0.9, 0.2]);
  // Sous l'ardoise : marmite qui fume et légumes.
  tour(s, [1.0, 1.04, 2.65], [[0.27, 0, '#8a4420'], [0.34, 0.06, '#b86834'], [0.34, 0.42, '#d88a50'], [0.37, 0.45, '#f0ac70'], [0.32, 0.44, '#6a3418']], 16, { lustre: 0.82 });
  for (const k of [-1, 1]) tube(s, [1 + k * 0.33, 1.38, 2.65], [1 + k * 0.45, 1.38, 2.65], 0.03, LAITON, 0.8);
  for (let k = 0; k < 4; k++) LEGUMES[k](s, 0.85 + (k % 2) * 0.26, 1.48, 2.54 + Math.floor(k / 2) * 0.2, k + 3);
  d.steam(1.0, 1.55, 2.65, 0.75);
  cagette(s, 2.55, 1.04, 2.62, seg + 2);
  torchon(s, 1.0, 0.7, 2.12);
  // À droite : étagère, cuivres et billot garni.
  etagere(s, 7.05, 2.62, 1.5, seg + 1);
  casseroles(d, 7.0, 3.72, 1.6);
  cagette(s, 7.05, 1.04, 2.62, seg + 5);
  // La livraison, restée sur son diable près de la porte.
  diable(s, 2.6, 1.9, seg);
  carotte(s, 3.18, 0.05, 1.7, 7);
  chou(s, 2.02, 0.1, 1.76, 3);
  sac(s, 6.3, 0, 1.95, 0.5);
  d.ombre(2.6, 1.92, 0.85, 0.42, 0.35);
}

export const legumes: Theme = {
  floor: ['#c4ad8c', '#955040', '#76604e'],
  wall: ['#b9a178', '#8f7a60', '#6a5a48'],
  wallTile: 8,
  bg: '#1d1410',
  flatWall: false,
  ambiance: { brume: '#5c4636', desat: 0.12, fondu: 0.07, haut: 0.45, sol: 0.82 },
  build(d, i) {
    mur(d.s, [
      [[4, 3.4, 2.6], [7.1, 3.4, 1.2]],
      [[3.9, 3.0, 3.0], [6.7, 3.6, 1.4]],
      [[1.5, 3.4, 1.8], [7, 3.4, 1.6]],
    ][i % 3] as [number, number, number][]);
    const v = i % 3;
    if (v === 1) {
      fenetre(d, i);
      suspension(d, 6.35, 1.95, 4.05);
    } else if (v === 2) chambreFroide(d, i);
    else {
      etal(d, i);
      suspension(d, 0.9, 1.95, 3.6);
    }
  },
};
