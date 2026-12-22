// Sculptures des Coquilles Closes : palourde, Saint-Jacques, bulot, sazae, hamaguri,
// la Mère Huître.
//
// CARAPACES À COUVERCLE (Mère Huître 5 crans, hamaguri 2, palourde sans cran). Appels
// à brancher dans le combat, sur l'EnemyView (sans effet pour les autres ennemis) :
//  - phase `shell` (50 % PV), puis 9 s après une rupture : view.setLid(1)  (0,7 s) ;
//    pendant ce temps : pas d'attaque, soin de 1 % PV/s.
//  - `view.lid > 0.85` = coquille fermée : appliquer la réduction des dégâts.
//  - coup lourd qui retire un cran sans briser : view.lidHit()  (une fois par cran).
//  - dernier cran : view.lidBreak(3)  (éclate, titube 3 s, se rouvre).
//  - réouverture sans rupture : view.setLid(0)  (1,4 s, air satisfait).

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import type { LidDef } from './types';
import { seg } from '../render/matiere';
import { bille, derriere, face_, fois, forme, grain, irise, lisse, melange, membre, nappe, pastille, peau, perle, rampe, decaler, rgb, ruban, type RGB, type V3 } from './izakaya-cru-formes';

interface Valve {
  /** Charnière. */
  c: V3;
  /** Rayon et ouverture de l'éventail (radians de part et d'autre de `axe`). */
  r: number;
  ouverture: number;
  /** Repère : `axe` va de la charnière au bord, `cote` le long de la charnière, `dome` bombe. */
  axe: V3;
  cote: V3;
  dome: V3;
  bombe: number;
  cotes: number;
  relief?: number;
}

/** Valve bombée à côtes rayonnantes et stries de croissance, avec son intérieur nacré. */
function valve(s: Shape, v: Valve, dehors: (rayon: number, a: number, p: V3) => RGB, dedansC: string, ourlet: string, nu = v.cotes * 2 + 1, nv = 5): void {
  const relief = v.relief ?? 0.05;
  const point = (i: number, j: number, ep: number): V3 => {
    const u = i / (nu - 1);
    const a = (u - 0.5) * 2 * v.ouverture;
    const k = j / (nv - 1);
    const feston = j === nv - 1 && i % 2 ? 0.94 : 1;
    const d = v.r * k * feston;
    const h = v.bombe * Math.sin(Math.PI * (0.1 + 0.8 * k)) * Math.cos(a * 0.9) + (i % 2 ? -relief : relief) * k * v.r + ep;
    return [0, 1, 2].map((n) => v.c[n] + v.axe[n] * Math.cos(a) * d + v.cote[n] * Math.sin(a) * d + v.dome[n] * h) as V3;
  };
  const vers = (sens: number) => (p: V3): V3 => [p[0] - v.dome[0] * sens, p[1] - v.dome[1] * sens, p[2] - v.dome[2] * sens];
  nappe(s, nu, nv, (i, j) => point(i, j, 0.02), (p, i, j) => dehors(j / (nv - 1), i, p), { lustre: 0.35, dedans: vers(1) });
  const nacre = rgb(dedansC);
  nappe(s, nu, nv, (i, j) => point(i, j, -0.035 * (1 - j / nv)), (p, i, j) => irise(fois(melange(fois(nacre, 0.85), nacre, j / (nv - 1)), i % 2 ? 0.9 : 1.02), p, 0.12, 9), { lustre: 0.55, dedans: vers(-1) });
  // Ourlet épais : le bord de la coquille a du corps.
  const bord: V3[] = Array.from({ length: (nu + 1) / 2 }, (_, i) => point(i * 2, nv - 1, 0));
  const o = rgb(ourlet);
  membre(s, bord, 0.065 * v.r, 0.065 * v.r, (p) => fois(o, 0.8 + 0.4 * grain(p)), { long: bord.length + 3, tour: 5, lustre: 0.45, onde: (t) => (0.45 + 0.55 * Math.sin(Math.PI * t) ** 0.4) });
  // La charnière.
  bille(s, v.c, 0.07 * v.r * 2, 0.06 * v.r * 2, 0.09 * v.r * 2, rgb('#4a3020'), 0.4, 8, 4);
}

/** Stries concentriques : bandes de croissance d'un coquillage. */
const stries = (stops: [number, string][], cote: number) => {
  const c = rampe(...stops);
  return (k: number, i: number, p: V3): RGB => fois(c(k), (i % 2 ? 0.82 : 1) * (1 - cote * (Math.sin(k * 34) > 0.55 ? 1 : 0)) * (0.93 + 0.14 * grain(p)));
};

export function palourde(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const chair = rampe([0, '#d06858'], [0.4, '#ee9a86'], [0.8, '#ffc8b0'], [1, '#ffd8c4']);
  peau(s, f, (a, t, p) => {
    // Le manteau brun-rosé frange les côtés de la chair.
    const bord = lisse(0.55, 0.15, Math.abs(Math.cos(a)));
    return melange(fois(chair(t), 0.95 + 0.1 * grain(p)), rgb('#a85848'), bord * 0.6);
  }, { rangs: 9, seg: 18, lustre: 0.75, relief: (a, t) => 1 + 0.035 * Math.sin(t * 20) * lisse(0.3, -0.5, Math.cos(a)) });
}

export function saintJacques(s: Shape, b: Body): void {
  // La noix : blanche, fibreuse, marquée d'une croûte dorée sur le dessus.
  const f = forme(b, 2.4, 0.2, 0.16, 0, b.y1 + 0.02);
  const noix = rampe([0, '#e8cfae'], [0.3, '#fbf0de'], [0.7, '#f8ead4'], [0.86, '#e8b468'], [1, '#b8702c']);
  peau(s, f, (a, t, p) => fois(noix(t), (Math.sin(a * 17) > 0.6 ? 0.9 : 1) * (0.95 + 0.09 * grain(p))), { rangs: 9, seg: 16, lustre: 0.55 });
  for (const k of [-1, 1]) ruban(s, face_(f), [[k * 0.03, 0.385], [k * 0.12, 0.36]], () => 0.022, 0.004, rgb('#8a4a18'), { pas: 3, lustre: 0.5 });
  // Le corail, en croissant au pied.
  membre(s, [[0.04, 0.1, -0.2], [0.17, 0.03, -0.12], [0.22, 0.025, 0.02], [0.16, 0.04, 0.14], [0.02, 0.1, 0.2]], 0.07, 0.09, (p) => melange(rgb('#d8401c'), rgb('#ff8a40'), grain(p, 3) * 0.4 + lisse(0, 0.12, p[1])), { long: 10, lustre: 0.75, onde: (t) => 0.5 + Math.sin(Math.PI * t) });
  // La coquille en éventail et ses deux oreillettes.
  const bandes = rampe([0, '#8a2438'], [0.35, '#e86050'], [0.55, '#c83c4c'], [0.8, '#f48a70'], [1, '#ffd8b8']);
  valve(s, { c: [-0.18, 0.08, 0], r: 0.58, ouverture: 1.45, axe: [-0.1, 0.995, 0], cote: [0, 0, 1], dome: [-0.995, -0.1, 0], bombe: 0.08, cotes: 8, relief: 0.035 }, (k, i, p) => fois(bandes(k), (i % 2 ? 0.8 : 1.04) * (0.94 + 0.12 * grain(p))), '#f49c84', '#c04050');
  for (const k of [-1, 1]) {
    nappe(s, 3, 2, (i, j) => [[-0.18, -0.17, -0.18][i] + 0.012, [[0.03, 0.04, 0.09], [0.12, 0.13, 0.14]][j][i], k * [0.04, 0.15, 0.22][i]], rgb('#c84850'), { double: true, lustre: 0.4, dedans: derriere });
  }
}

/** Coquille en spirale : tube enroulé qui s'amincit vers la pointe. */
function spirale(
  s: Shape, base: V3, sommet: V3, r0: number, tours: number, d: number,
  teinte: (t: number, p: V3) => RGB, seg = 7, long = 20,
): void {
  const pts: V3[] = [];
  const n = Math.round(tours * 8);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = t * tours * Math.PI * 2 + 0.6;
    const r = r0 * (1 - t) ** 1.1;
    pts.push([base[0] + (sommet[0] - base[0]) * t + Math.cos(a) * r, base[1] + (sommet[1] - base[1]) * t, base[2] + (sommet[2] - base[2]) * t + Math.sin(a) * r]);
  }
  // La position le long du tube donne la couleur : stries en travers de la spire.
  let k = 0;
  membre(s, pts, d, d * 0.08, (p, i, j) => {
    k = Math.min(1, Math.max(0, (j - 1) / long));
    return fois(teinte(k, p), i % 3 === 0 ? 0.8 : 1);
  }, { long, tour: seg, lustre: 0.45, onde: (t) => 1 + 0.08 * Math.sin(t * 90) });
}

export function bulot(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const chair = rampe([0, '#b89070'], [0.3, '#e4c8a4'], [0.75, '#f6e4c8'], [1, '#e8cca8']);
  peau(s, f, (a, t, p) => {
    const tache = grain([Math.round(p[0] * 16) / 16, Math.round(p[1] * 16) / 16, Math.round(p[2] * 16) / 16]);
    return fois(chair(t), tache > 0.82 && Math.abs(a - Math.PI) < 2.3 ? 0.68 : 0.98);
  }, { rangs: 9, seg: 16, lustre: 0.72 });
  const c = rampe([0, '#c89060'], [0.35, '#8a5432'], [0.55, '#d8ac78'], [0.75, '#8a5432'], [1, '#e8c89c']);
  spirale(s, [-0.19, 0.42, 0], [-0.44, 1.18, 0.02], 0.15, 3.2, 0.34, (t, p) => fois(c((t * 2.6) % 1), 0.92 + 0.16 * grain(p)), 6, 22);
  // Lèvre claire de l'ouverture, au-dessus du front.
  membre(s, [[0.02, 0.4, -0.27], [0.1, 0.5, -0.14], [0.12, 0.53, 0], [0.1, 0.5, 0.14], [0.02, 0.4, 0.27]], 0.06, 0.06, rgb('#f8d8b8'), { long: 10, lustre: 0.75, onde: (t) => 0.4 + Math.sin(Math.PI * t) });
}

export function coquilleLancee(s: Shape): void {
  const c = rampe([0, '#c89060'], [0.5, '#7a4828'], [1, '#e8c89c']);
  spirale(s, [-0.02, -0.02, 0], [0.16, 0.08, 0], 0.06, 2.4, 0.13, (t) => c(t), 7, 18);
}

export function sazae(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const corps = rampe([0, '#24382a'], [0.35, '#54725a'], [0.7, '#728e70'], [1, '#4c6450']);
  peau(s, f, (a, t, p) => {
    const bosse = Math.sin(p[1] * 34 + Math.sin(a * 5) * 1.6);
    return fois(corps(t), (bosse > 0.6 ? 1.16 : bosse < -0.7 ? 0.78 : 0.96) * (0.9 + 0.2 * grain(p)));
  }, { rangs: 9, seg: 16, lustre: 0.4, relief: (a, t) => 1 + lisse(0.3, -0.4, Math.cos(a)) * 0.05 * Math.sin(t * 26 + a * 3) });
  // Lèvre de nacre autour de la face : l'ouverture de la coquille.
  const av = face_(f);
  const nacre = rgb('#e8dcc8');
  const levre: [number, number][] = [[-0.3, 0.2], [-0.44, 0.55], [-0.4, 0.9], [-0.22, 1.1], [0, 1.15], [0.22, 1.1], [0.4, 0.9], [0.44, 0.55], [0.3, 0.2]];
  ruban(s, av, levre, (t) => 0.045 + 0.05 * Math.sin(Math.PI * t), 0.034, (p) => irise(nacre, p, 0.3, 8), { pas: 9, lustre: 0.82 });
  // Le turban : grosse spire en haut et en arrière.
  const spire = rampe([0, '#4a6450'], [0.5, '#68845e'], [1, '#a8b890']);
  spirale(s, [-0.3, 1.1, 0], [-0.42, 2.05, 0], 0.27, 2.4, 0.62, (t, p) => fois(spire(t), (Math.sin(t * 46) > 0.5 ? 0.76 : 1) * (0.9 + 0.2 * grain(p))), 6, 14);
  // Épines creuses, courbées.
  const pointe = rampe([0, '#5a7058'], [0.55, '#b8b490'], [1, '#f4ecd0']);
  const epines: [V3, V3][] = [
    [[-0.12, 1.2, 0.46], [0.02, 1.55, 0.84]], [[-0.12, 1.2, -0.46], [0.02, 1.55, -0.84]],
    [[-0.2, 0.82, 0.54], [-0.1, 0.98, 1.02]], [[-0.2, 0.82, -0.54], [-0.1, 0.98, -1.02]],
    [[-0.16, 0.42, -0.52], [-0.12, 0.4, -0.94]],
    [[-0.55, 0.9, 0], [-1.02, 1.1, 0]],
  ];
  for (const [de, a] of epines) {
    const mi: V3 = [(de[0] + a[0]) / 2 - 0.03, (de[1] + a[1]) / 2 - 0.02, (de[2] + a[2]) / 2];
    const l = Math.hypot(a[0] - de[0], a[1] - de[1], a[2] - de[2]);
    membre(s, [de, mi, [a[0] + 0.02, a[1] + 0.07, a[2]]], 0.22, 0.012, (p) => pointe(Math.hypot(p[0] - de[0], p[1] - de[1], p[2] - de[2]) / l), { long: 3, tour: 4, lustre: 0.55, onde: (t) => 1 + (t < 0.8 ? 0.12 * Math.sin(t * 26) : 0) });
  }
}

/** Yeux plissés qui brillent au fond d'une coquille fermée, sur un fond noir. */
function yeuxDansLaFente(s: Shape, x: number, y: number, ecart: number, r: number): void {
  bille(s, [x - r * 2, y, 0], r * 1.6, r, ecart * 1.9, rgb('#140c10'), 0, 10, 4);
  for (const k of [-1, 1]) {
    bille(s, [x, y, k * ecart], r * 0.5, r * 0.7, r * 1.25, rgb('#fff27a'), 0.95, 8, 4);
    bille(s, [x + r * 0.45, y - r * 0.05, k * (ecart - r * 0.15)], r * 0.18, r * 0.44, r * 0.26, rgb('#c01c08'), 0.9, 6, 3);
    // Paupière fâchée, inclinée vers le nez.
    membre(s, [[x + r * 0.4, y + r * 0.22, k * (ecart - r)], [x + r * 0.45, y + r * 0.62, k * ecart], [x + r * 0.3, y + r * 0.9, k * (ecart + r)]], r * 0.36, r * 0.18, rgb('#140c10'), { long: 3, tour: 4 });
  }
}

const COQUILLE_PALOURDE = stries([[0, '#5a3418'], [0.3, '#c89464'], [0.55, '#8a5c38'], [0.8, '#e8c090'], [1, '#f8e4c0']], 0.18);

export const COUVERCLE_PALOURDE: LidDef = {
  hinge: [-0.34, 0.2, 0],
  open: 1.43,
  closed: 0.12,
  build: (s) => valve(s, { c: [0, 0, 0], r: 0.66, ouverture: 1.3, axe: [1, 0, 0], cote: [0, 0, 1], dome: [0, 1, 0], bombe: 0.16, cotes: 7 }, COQUILLE_PALOURDE, '#ffe8e0', '#9a6438'),
  base: (s) => valve(s, { c: [-0.34, 0.12, 0], r: 0.62, ouverture: 1.35, axe: [0.99, -0.06, 0], cote: [0, 0, 1], dome: [-0.06, -0.99, 0], bombe: 0.17, cotes: 7 }, COQUILLE_PALOURDE, '#ffe8e0', '#9a6438'),
  eyes: (s) => yeuxDansLaFente(s, 0.26, 0.19, 0.1, 0.052),
  squash: { floor: 0.08, sy: 0.14, sx: 0.55, sz: 0.65 },
  rest: 0.14,
  spark: [0.25, 0.22],
  width: 0.55,
  head: 0.6,
  ground: -0.1,
  size: 0.6,
};

export const COUVERCLE_HAMAGURI: LidDef = {
  hinge: [-0.42, 0.34, 0],
  open: 1.9,
  closed: -0.09,
  build: (s) => valve(s, { c: [0, 0, 0], r: 0.86, ouverture: 0.74, axe: [1, 0, 0], cote: [0, 0, 1], dome: [0, 1, 0], bombe: 0.18, cotes: 3, relief: 0.012 }, (k, i, p) => hamaguriTeinte(k, (i / 6) * 4, p), '#f4ece8', '#7a4c2a', 7, 4),
  cracks: [[-0.22, 0.1], [0.2, -0.14]].map(([z, dz]) => (s: Shape) => membre(s, [[0.84, 0.09, z], [0.66, 0.21, z + dz], [0.5, 0.21, z + dz * 0.2], [0.3, 0.2, z + dz]], 0.04, 0.012, rgb('#fffaf0'), { long: 6, tour: 3, lustre: 0.9 })),
  chips: ['#a87c50', '#ffe45a', '#f0e0c0'],
  eyes: (s) => yeuxDansLaFente(s, 0.45, 0.25, 0.14, 0.06),
  squash: { floor: 0.14, sy: 0.18, sx: 0.85, sz: 0.9 },
  rest: 0.16,
  spark: [0.42, 0.46],
  width: 0.7,
  head: 1.15,
  ground: -0.1,
  size: 0.7,
};

/** Décor d'une grosse palourde lisse : zones de croissance et zigzags bruns. */
const hamaguriTeinte = (() => {
  const c = rampe([0, '#8a5c38'], [0.25, '#c89c70'], [0.5, '#ecd6b4'], [0.75, '#c8986c'], [1, '#f6ead4']);
  return (k: number, u: number, p: V3): RGB => {
    const zig = Math.sin(k * 26 + Math.abs(((u * 6) % 2) - 1) * 2.4);
    return fois(c(k), (zig > 0.72 ? 0.72 : Math.sin(k * 55) > 0.8 ? 0.86 : 1) * (0.95 + 0.1 * grain(p)));
  };
})();

export function hamaguri(s: Shape, b: Body): void {
  const f = forme(b, 2);
  peau(s, f, (a, t, p) => {
    // La coquille fermée : le visage perce entre deux valves bien jointes.
    const k = Math.hypot(1 - t, Math.sin(a) * 0.5);
    return irise(hamaguriTeinte(Math.min(1, k), a * 1.4, p), p, 0.07, 7);
  }, { rangs: 9, seg: 16, lustre: 0.66 });
  // Le joint des valves, sur la tranche, et la charnière.
  for (const k of [-1, 1]) membre(s, [[-0.3, 0.2, k * 0.17], [-0.1, 0.08, k * 0.2], [0.14, 0.07, k * 0.18], [0.33, 0.14, k * 0.1]], 0.035, 0.02, rgb('#6a4022'), { long: 10, lustre: 0.4 });
  bille(s, [-0.4, 0.42, 0], 0.09, 0.1, 0.12, rgb('#4a2c18'), 0.5);
}

export function bouclierPalourde(s: Shape): void {
  const n = s.taille;
  // Une valve tenue à bout de bras, côté bombé vers l'avant.
  valve(s, { c: [0.11, -0.2, 0], r: 0.4, ouverture: 1.3, axe: [0, 1, 0], cote: [0, 0, 1], dome: [1, 0, 0], bombe: 0.12, cotes: 5, relief: 0.018 }, (k, i, p) => hamaguriTeinte(k, i / 16 * 4, p), '#f4ece8', '#7a4c2a');
  decaler(s, n, 0.18, -0.01);
}

// --- La Mère Huître : deux vraies valves creuses réunies par une charnière arrière ---

/** Axe de la charnière (parallèle à Z) : le couvercle pivote autour de lui. */
export const CHARNIERE: V3 = [-1.12, 0.42, 0];
/** Ouverture au repos (radians depuis l'horizontale avant) ; ~0,25 = refermée. */
export const OUVERTURE = 1.72;

const FOND = -0.21;

/** Contour de la coquille vu de dessus : arrondi devant, en bec vers la charnière. */
function contour(a: number): [number, number] {
  const c = Math.cos(a);
  const irr = 1 + 0.045 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11);
  const bec = c < 0 ? 1 - 0.55 * c * c : 1;
  return [c * (c > 0 ? 1.04 : 1.14) * irr, Math.sin(a) * 0.96 * bec * irr];
}

/** Hauteur de la lèvre : basse devant (le visage passe), haute à la charnière, ondulée. */
const levre = (a: number): number => 0.39 - 0.12 * Math.cos(a) + 0.045 * Math.sin(a * 7) + 0.025 * Math.sin(a * 13 + 2);

/** Valve basse : une coupe épaisse, feuilletée dehors, nacrée dedans, avec son jus. */
function coupe(s: Shape): void {
  const nu = seg(30, 18);
  const angle = (i: number) => (i / nu) * Math.PI * 2;
  const point = (a: number, k: number, y: number): V3 => {
    const [x, z] = contour(a);
    return [x * k, y, z * k];
  };
  // Dehors : [rayon relatif, hauteur relative] ; chaque strate avance puis rentre.
  const strates: [number, number, string][] = [
    [0, 0, '#34312b'], [0.5, 0.01, '#3c3933'], [0.76, 0.17, '#c0baa6'], [0.73, 0.24, '#2e2c26'],
    [0.91, 0.43, '#cdc7b2'], [0.87, 0.5, '#36332d'], [1.01, 0.72, '#b4ae9a'], [0.98, 0.78, '#3a3731'], [1.08, 1.0, '#85806f'],
  ];
  const teintes = strates.map((r) => rgb(r[2]));
  nappe(
    s, nu, strates.length,
    (i, j) => {
      const a = angle(i);
      const [k, h] = strates[j];
      const rugueux = j > 1 && j < 8 ? 1 + 0.035 * Math.sin(a * 17 + j * 2.3) + 0.022 * Math.sin(a * 29 + j) : 1;
      return point(a, k * rugueux, FOND + (levre(a) - FOND) * h);
    },
    (p, _i, j) => fois(teintes[j], 0.86 + 0.28 * grain(p, 0.7)),
    { boucle: true, lustre: 0.2, dedans: () => [0, 0.9, 0] },
  );
  // Lèvre épaisse (d'épaisseur variable) puis creux de nacre : [rayon, hauteur, teinte].
  const epais = (a: number) => 0.1 + 0.055 * Math.abs(Math.sin(a * 4 + 0.6));
  const creux: ((a: number) => [number, number])[] = [
    (a) => [1.08, levre(a)],
    (a) => [1.05, levre(a) + 0.05],
    (a) => [1.05 - epais(a) * 0.6, levre(a) + 0.055],
    (a) => [1.05 - epais(a), levre(a) + 0.005],
    (a) => [0.82, levre(a) * 0.55],
    () => [0.66, 0.06],
    () => [0, 0.02],
  ];
  const nacre = ['#6e6a60', '#aca694', '#5a4a5a', '#fff4ee', '#e4d0dc', '#c4b4cc', '#d8ccd4'].map(rgb);
  nappe(
    s, nu, creux.length,
    (i, j) => {
      const a = angle(i);
      const [k, y] = creux[j](a);
      return point(a, k, y);
    },
    (p, _i, j) => (j < 3 ? fois(nacre[j], 0.9 + 0.2 * grain(p)) : irise(nacre[j], p, 0.22, 7)),
    { boucle: true, lustre: 0.72, dedans: (p) => [p[0] * 1.3, p[1] - 0.6, p[2] * 1.3] },
  );
  // Le jus : une lame brillante au fond, autour de la chair.
  nappe(
    s, nu, 3,
    (i, j) => point(angle(i), [0.76, 0.6, 0][j], 0.13 + (j === 1 ? 0.012 * Math.sin(i * 1.9) : 0)),
    (_p, i, j) => (j === 0 ? rgb('#f4ecd8') : fois(rgb('#c8c4a0'), i % 5 === 0 ? 1.2 : 1)),
    { boucle: true, lustre: 0.93, dedans: (p) => [p[0], p[1] - 1, p[2]] },
  );
  // Le manteau frisé, au ras du jus, contre la chair.
  const frange: V3[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    frange.push([Math.cos(a) * 0.63, 0.16, Math.sin(a) * 0.57]);
  }
  membre(s, frange, 0.13, 0.13, (_p, i, j) => ((i + j) % 2 ? rgb('#4a4654') : rgb('#8a8290')), { long: 32, tour: 5, lustre: 0.8, aplati: 0.6, plat: [0, 1, 0], onde: (t) => 0.7 + 0.6 * Math.abs(Math.sin(t * 44)) });
}

/** Point de la valve haute : k depuis la charnière (0..1), v en travers (-1..1). */
function pointValve(k: number, v: number, ep: number): V3 {
  const large = 1.14 * (0.13 + 0.87 * Math.sin(Math.PI * k * 0.76) ** 0.75) * (1 + 0.05 * Math.sin(k * 17 + v * 3));
  const long = 2.14 * k * (1 - 0.2 * v * v * k) * (1 + 0.035 * Math.sin(v * 11) * k);
  const bombe = 0.38 * Math.sin(Math.PI * (0.08 + 0.8 * k)) * (1 - 0.65 * v * v);
  return [long, bombe + ep, v * large];
}

/** Valve haute, origine à la charnière, couchée vers l'avant : elle pivote autour. */
export function couvercle(s: Shape): void {
  const point = pointValve;
  const nu = seg(13, 9);
  const vers = (sens: number) => (p: V3): V3 => [p[0], p[1] - sens, p[2]];
  // Dehors : écailles en marches d'escalier, gris sombre et clair.
  const ks = [0, 0.2, 0.36, 0.38, 0.55, 0.57, 0.73, 0.75, 0.89, 0.91, 1];
  const tons = ['#4a463e', '#8a8476', '#c4beaa', '#4c4941', '#b4ae9c', '#46433c', '#beb8a4', '#4a473f', '#aaa492', '#55524a', '#98927f'].map(rgb);
  const marche = [0, 0.02, 0.05, 0, 0.05, 0, 0.05, 0, 0.045, 0, 0.02];
  nappe(
    s, nu, ks.length,
    (i, j) => point(ks[j], (i / (nu - 1)) * 2 - 1, 0.07 + marche[j] + (i % 2 ? 0.035 : 0) * ks[j]),
    (p, i, j) => fois(tons[j], (i % 2 ? 1.08 : 0.9) * (0.86 + 0.28 * grain(p, 0.7))),
    { lustre: 0.2, dedans: vers(1) },
  );
  const nacre = ['#8a7888', '#d8c8d8', '#f4e8ec', '#fff6f0', '#d8d0dc', '#e8dcd4'].map(rgb);
  const ki = [0, 0.22, 0.45, 0.68, 0.87, 1];
  nappe(
    s, nu, ki.length,
    (i, j) => point(ki[j], (i / (nu - 1)) * 2 - 1, -0.04),
    (p, i, j) => irise(fois(nacre[j], i % 2 ? 0.92 : 1.02), p, 0.2, 6),
    { lustre: 0.72, dedans: vers(-1) },
  );
  // Tranche épaisse et irrégulière, tout autour.
  const bord: V3[] = [];
  for (let i = 1; i <= 5; i++) bord.push(point(i / 5, -1, 0.025));
  for (let i = -2; i <= 2; i++) bord.push(point(1, i / 3, 0.025));
  for (let i = 5; i >= 1; i--) bord.push(point(i / 5, 1, 0.025));
  membre(s, bord, 0.15, 0.15, (p, _i, j) => fois(rgb(j % 3 ? '#8a867a' : '#d8d2c0'), 0.85 + 0.3 * grain(p)), { long: 30, tour: 5, lustre: 0.35, onde: (t) => 0.7 + 0.5 * Math.abs(Math.sin(t * 19 + 0.7)) });
}

export function mereHuitre(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const chair = rampe([0, '#8a8478'], [0.3, '#c0baa8'], [0.65, '#ded8c8'], [1, '#f2eee0']);
  peau(s, f, (_a, t, p) => {
    const marbre = Math.sin(p[1] * 9 + Math.sin(p[2] * 7) * 2);
    const c = melange(chair(t), rgb('#c8b4a8'), lisse(0.5, 1, marbre) * 0.5);
    // Ombre de la coquille sur le bas de la chair.
    return irise(fois(c, (0.96 + 0.08 * grain(p)) * (0.78 + 0.22 * lisse(0.12, 0.45, p[1]))), p, 0.1, 4);
  }, { rangs: 14, seg: 26, lustre: 0.8, relief: (a, t) => 1 + 0.02 * Math.sin(a * 7 + t * 9) * lisse(0.9, 0.3, Math.cos(a)) });
  // Le collier de perles et la grosse perle en diadème.
  for (let i = -6; i <= 6; i++) {
    const u = i / 6;
    const z = u * 0.62;
    const y = 0.47 - (1 - u * u) * 0.14;
    perle(s, [face_(f)(z, y, 0.06)[0], y, z], 0.068 + 0.012 * (1 - u * u), '#c8c0e0', '#ffffff', 0.9, 6);
  }
  perle(s, [-0.24, 1.78, 0], 0.24, '#b8b0d8', '#ffffff', 0.93, 12);
  membre(s, [[-0.1, 1.55, -0.27], [0, 1.6, 0], [-0.1, 1.55, 0.27]], 0.07, 0.07, rgb('#e2b33c'), { long: 8, lustre: 0.85 });
  pastille(s, face_(f), 0.38, 0.78, 0.035, 0.035, 0.006, rgb('#4a3830'), { bombe: 0.02, lustre: 0.5 });
}

/** Une fêlure en éclair, du bord vers la charnière, sur le dessus de la valve. */
const fissure = (pts: [number, number][]) => (s: Shape) => {
  membre(s, pts.map(([k, v]) => pointValve(k, v, 0.13)), 0.12, 0.02, rgb('#1c1418'), { long: 7, tour: 3, aplati: 0.4, plat: [0, 0, 1] });
  membre(s, pts.map(([k, v]) => pointValve(k, v, 0.155)), 0.05, 0.012, rgb('#fff4ff'), { long: 7, tour: 3, lustre: 0.95 });
};

export const COUVERCLE_HUITRE: LidDef = {
  hinge: CHARNIERE,
  open: OUVERTURE,
  closed: 0.07,
  build: couvercle,
  cracks: [
    fissure([[1, -0.15], [0.82, 0.08], [0.72, -0.12], [0.55, 0.05]]),
    fissure([[0.97, 0.62], [0.8, 0.4], [0.68, 0.58], [0.5, 0.36]]),
    fissure([[0.96, -0.68], [0.8, -0.42], [0.62, -0.56], [0.45, -0.25]]),
    fissure([[0.55, 0.05], [0.42, 0.45], [0.28, 0.2], [0.16, 0.5]]),
    fissure([[1, 0.3], [0.86, 0.42], [0.8, 0.2], [0.68, 0.34]]),
  ],
  chips: ['#9a9482', '#ffe45a', '#e8e4b8'],
  // La valve basse et le ligament de la charnière ne bougent pas.
  base: (s) => {
    coupe(s);
    membre(s, [[CHARNIERE[0], 0.42, -0.25], [CHARNIERE[0] - 0.08, 0.42, 0], [CHARNIERE[0], 0.42, 0.25]], 0.2, 0.2, (_p, _i, j) => (j % 2 ? rgb('#3a2414') : rgb('#7a5432')), { long: 8, tour: 6, lustre: 0.55 });
  },
  eyes: (s) => yeuxDansLaFente(s, 0.98, 0.43, 0.28, 0.125),
  squash: { floor: 0.08, sy: 0.12, sx: 0.66, sz: 0.74 },
  rest: 0.3,
  spark: [0.85, 0.72],
  width: 1.7,
  head: 2.25,
  ground: -0.2,
  size: 1,
};
