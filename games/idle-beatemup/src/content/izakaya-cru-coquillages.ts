// Sculptures des Coquilles Closes : palourde, Saint-Jacques, bulot, sazae, hamaguri,
// la Mère Huître.

import type { Shape } from '../render/lowpoly';
import type { Body } from './kit';
import { bille, derriere, face_, fois, forme, grain, irise, lisse, melange, membre, nappe, pastille, peau, perle, rampe, redresser, rgb, ruban, type RGB, type V3 } from './izakaya-cru-formes';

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
  /** Bord rocheux : épaisseur et bosses de l’ourlet. */
  roc?: number;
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
  nappe(s, nu, nv, (i, j) => point(i, j, -0.035 * (1 - j / nv)), (p, i, j) => irise(fois(melange(fois(nacre, v.roc ? 0.55 : 0.85), nacre, j / (nv - 1)), i % 2 ? 0.9 : 1.02), p, 0.12, 9), { lustre: 0.55, dedans: vers(-1) });
  // Ourlet épais : le bord de la coquille a du corps.
  const bord: V3[] = Array.from({ length: (nu + 1) / 2 }, (_, i) => point(i * 2, nv - 1, 0));
  const o = rgb(ourlet);
  membre(s, bord, (v.roc ?? 0.065) * v.r, (v.roc ?? 0.065) * v.r, (p) => fois(o, 0.8 + 0.4 * grain(p)), { long: bord.length + 3, tour: 5, lustre: 0.45, onde: (t) => (0.45 + 0.55 * Math.sin(Math.PI * t) ** 0.4) * (v.roc ? 1 + 0.45 * Math.abs(Math.sin(t * 23)) : 1) });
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
  const coquille = stries([[0, '#5a3418'], [0.3, '#c89464'], [0.55, '#8a5c38'], [0.8, '#e8c090'], [1, '#f8e4c0']], 0.18);
  // Valve du dessus, soulevée comme un couvercle ; valve du dessous en cuvette.
  valve(s, { c: [-0.34, 0.2, 0], r: 0.66, ouverture: 1.3, axe: [0.14, 0.99, 0], cote: [0, 0, 1], dome: [-0.99, 0.14, 0], bombe: 0.16, cotes: 7 }, coquille, '#ffe8e0', '#9a6438');
  valve(s, { c: [-0.34, 0.12, 0], r: 0.62, ouverture: 1.35, axe: [0.99, -0.06, 0], cote: [0, 0, 1], dome: [-0.06, -0.99, 0], bombe: 0.17, cotes: 7 }, coquille, '#ffe8e0', '#9a6438');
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
  }, { rangs: 11, seg: 18, lustre: 0.66 });
  // Le joint des valves, sur la tranche, et la charnière.
  for (const k of [-1, 1]) membre(s, [[-0.3, 0.2, k * 0.17], [-0.1, 0.08, k * 0.2], [0.14, 0.07, k * 0.18], [0.33, 0.14, k * 0.1]], 0.035, 0.02, rgb('#6a4022'), { long: 10, lustre: 0.4 });
  bille(s, [-0.4, 0.42, 0], 0.09, 0.1, 0.12, rgb('#4a2c18'), 0.5);
}

export function bouclierPalourde(s: Shape): void {
  const n = s.taille;
  // Une valve tenue à bout de bras, côté bombé vers l'avant.
  valve(s, { c: [0.11, -0.2, 0], r: 0.4, ouverture: 1.3, axe: [0, 1, 0], cote: [0, 0, 1], dome: [1, 0, 0], bombe: 0.12, cotes: 5, relief: 0.018 }, (k, i, p) => hamaguriTeinte(k, i / 16 * 4, p), '#f4ece8', '#7a4c2a');
  redresser(s, n, 0.14);
}

export function mereHuitre(s: Shape, b: Body): void {
  const f = forme(b, 2);
  const chair = rampe([0, '#8a8478'], [0.3, '#c0baa8'], [0.65, '#ded8c8'], [1, '#f2eee0']);
  peau(s, f, (_a, t, p) => {
    const marbre = Math.sin(p[1] * 9 + Math.sin(p[2] * 7) * 2);
    const c = melange(chair(t), rgb('#c8b4a8'), lisse(0.5, 1, marbre) * 0.5);
    return irise(fois(c, 0.96 + 0.08 * grain(p)), p, 0.1, 4);
  }, { rangs: 14, seg: 26, lustre: 0.74, relief: (a, t) => 1 + 0.02 * Math.sin(a * 7 + t * 9) * lisse(0.9, 0.3, Math.cos(a)) });
  // Le manteau : un volant sombre et ondulé qui borde la chair.
  const bordure = rampe([0, '#5a5862'], [1, '#2a2834']);
  const volant: V3[] = [];
  for (let i = 0; i <= 12; i++) {
    const a = -2.3 + (i / 12) * 4.6;
    volant.push([-0.3 - 0.06 * Math.cos(a), 0.8 + Math.cos(a) * 0.82, Math.sin(a) * 0.95]);
  }
  membre(s, volant, 0.2, 0.2, (p) => fois(bordure(grain(p)), 1), { long: 32, tour: 5, lustre: 0.75, onde: (t) => 0.75 + 0.45 * Math.abs(Math.sin(t * 34)), aplati: 0.7 });
  // Les deux valves rugueuses, feuilletées.
  const roc = rampe([0, '#3e3c38'], [0.45, '#8a867a'], [0.62, '#5c5a52'], [0.85, '#aaa494'], [1, '#d8d2c0']);
  const ecorce = (k: number, i: number, p: V3): RGB => {
    const feuillet = (k * 6.5 + Math.sin(i * 1.7) * 0.22) % 1;
    return fois(roc(k), (feuillet > 0.72 ? 1.18 : feuillet < 0.2 ? 0.7 : 1) * (0.85 + 0.3 * grain(p, 0.6)));
  };
  valve(s, { c: [-0.55, 0.1, 0], r: 2.3, ouverture: 0.95, axe: [-0.1, 0.995, 0], cote: [0, 0, 1], dome: [-0.995, -0.1, 0], bombe: 0.3, cotes: 8, relief: 0.045, roc: 0.08 }, ecorce, '#d8c4cc', '#6a665c', 17, 7);
  valve(s, { c: [-0.78, 0.14, 0], r: 1.56, ouverture: 1.2, axe: [1, -0.03, 0], cote: [0, 0, 1], dome: [-0.03, -1, 0], bombe: 0.24, cotes: 8, relief: 0.05, roc: 0.08 }, ecorce, '#f0dce0', '#6a665c', 17, 5);
  // Le collier de perles et la grosse perle en diadème.
  for (let i = -6; i <= 6; i++) {
    const u = i / 6;
    const z = u * 0.62;
    const y = 0.45 - (1 - u * u) * 0.17;
    perle(s, [face_(f)(z, y, 0.05)[0], y, z], 0.068 + 0.012 * (1 - u * u), '#c8c0e0', '#ffffff', 0.9, 8);
  }
  perle(s, [-0.3, 1.74, 0], 0.2, '#b8b0d8', '#ffffff', 0.93, 16);
  membre(s, [[-0.18, 1.55, -0.24], [-0.1, 1.6, 0], [-0.18, 1.55, 0.24]], 0.06, 0.06, rgb('#e2b33c'), { long: 8, lustre: 0.85 });
  pastille(s, face_(f), 0.38, 0.78, 0.035, 0.035, 0.006, rgb('#4a3830'), { bombe: 0.02, lustre: 0.5 });
}
