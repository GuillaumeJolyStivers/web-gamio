// Outils de sculpture des quatre familles des bouillons : volumes fermés à couleurs
// par sommet (corps, blocs, chapeaux, fils), peinture (dégradés, taches), accessoires
// de voyou et fabrique `bouillon`, qui garde la fiche de `mk` (squelette, rayons,
// points d'attache) et remplace seulement le corps.

import { colonne, lisse, melange, nappe, rgb, tube, type RGB, type Teinte } from '../render/hero-forme';
import type { Shape, V3 } from '../render/lowpoly';
import { seg as detail } from '../render/matiere';
import { mk, type Spec } from './kit';
import type { EnemyDef } from './types';

export { colonne, detail, lisse, melange, nappe, rgb, tube };
export type { RGB, Teinte, V3, Shape };

export const TAU = Math.PI * 2;

// --- Peinture ------------------------------------------------------------------

/** Ondulation lisse et déterministe, à peu près dans [-1, 1]. */
export const vague = (p: V3, f: number): number =>
  Math.sin(p[0] * f + 1.7 * Math.sin(p[2] * f * 1.31 + 0.4)) * 0.55 +
  Math.sin(p[1] * f * 1.23 + 1.9 * Math.sin(p[0] * f * 0.87 + 2.1)) * 0.45;

/** Grain : bruit blanc par sommet, dans [0, 1[. */
export const grain = (p: V3): number => {
  const s = Math.sin(p[0] * 129.898 + p[1] * 782.33 + p[2] * 377.19) * 43758.5453;
  return s - Math.floor(s);
};

export interface Peinture {
  /** Couleurs du bas et du haut, entre y0 et y1. */
  bas: string;
  haut: string;
  y0: number;
  y1: number;
  /** Taches douces : couleur, seuil (0..1, plus haut = plus rare), finesse. */
  tache?: [string, number, number];
  /** Grain fin (± fraction de la couleur). */
  grain?: number;
  /** Ombre au pied du volume (0..1). */
  ombre?: number;
}

export function peint(o: Peinture): (p: V3) => RGB {
  const a = rgb(o.bas);
  const b = rgb(o.haut);
  const t = o.tache ? rgb(o.tache[0]) : a;
  return (p) => {
    const u = (p[1] - o.y0) / (o.y1 - o.y0 || 1);
    let c = melange(a, b, lisse(0, 1, u));
    if (o.tache) c = melange(c, t, lisse(o.tache[1], o.tache[1] + 0.35, vague(p, o.tache[2])));
    const k = (1 - (o.ombre ?? 0.28) * (1 - lisse(-0.05, 0.45, u))) * (1 + (o.grain ?? 0) * (grain(p) - 0.5) * 2);
    return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
  };
}

/** Teinte de base modifiée par une fonction du point. */
export const retouche = (base: (p: V3) => RGB, f: (p: V3, c: RGB) => RGB): ((p: V3) => RGB) => (p) => f(p, base(p));

export const uni = (hex: string, k = 1): RGB => {
  const c = rgb(hex);
  return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
};

// --- Volumes -------------------------------------------------------------------

const pw = (c: number, n: number) => Math.sign(c) * Math.abs(c) ** (2 / n);

export interface OptsCorps {
  seg?: number;
  lustre?: number;
  /** Exposant de la section horizontale (2 = rond, plus = carré). */
  n?: number;
  /** Facteur de rayon selon l'angle (0 = avant) et la hauteur : côtes, plis. */
  relief?: (a: number, y: number) => number;
}

/** Volume de révolution : profil de bas en haut [y, rayon x, rayon z, décalage x]. */
export function corps(s: Shape, profil: number[][], teinte: RGB | ((p: V3, a: number) => RGB), o: OptsCorps = {}): void {
  const seg = detail(o.seg ?? 16, 7);
  const n = o.n ?? 2;
  nappe(
    s, seg, profil.length,
    (i, j) => {
      const [y, rx, rz = rx, cx = 0] = profil[j];
      const a = (i / seg) * TAU;
      const k = o.relief ? o.relief(a, y) : 1;
      return [cx + pw(Math.cos(a), n) * rx * k, y, pw(Math.sin(a), n) * rz * k];
    },
    (p, i) => (typeof teinte === 'function' ? teinte(p, (i / seg) * TAU) : teinte),
    { boucle: true, lustre: o.lustre, dedans: (p) => [0, p[1] * 0.85 + (profil[0][0] + profil[profil.length - 1][0]) * 0.075, 0] },
  );
}

/** Superellipsoïde : boule (e = 2) ou bloc aux arêtes douces (e = 5 à 8). */
export function galet(
  s: Shape, c: V3, r: V3, teinte: Teinte, o: { seg?: number; rangs?: number; e?: number; ev?: number; lustre?: number; bosse?: (p: V3) => number } = {},
): void {
  const seg = detail(o.seg ?? 10, 6);
  const rangs = detail(o.rangs ?? 6, 4);
  const e = o.e ?? 2;
  const ev = o.ev ?? e;
  nappe(
    s, seg, rangs,
    (i, j) => {
      const phi = (j / (rangs - 1) - 0.5) * Math.PI;
      const a = (i / seg) * TAU;
      const h = j === 0 || j === rangs - 1 ? 0 : pw(Math.cos(phi), ev);
      const v: V3 = [pw(Math.cos(a), e) * h * r[0], pw(Math.sin(phi), ev) * r[1], pw(Math.sin(a), e) * h * r[2]];
      const k = o.bosse ? o.bosse([c[0] + v[0], c[1] + v[1], c[2] + v[2]]) : 1;
      return [c[0] + v[0] * k, c[1] + v[1] * k, c[2] + v[2] * k];
    },
    teinte,
    { boucle: true, lustre: o.lustre, dedans: () => c },
  );
}

/** Fil (nouille, cordon, moustache) : tube lisse le long d'une courbe. */
export function fil(
  s: Shape, pts: V3[], d: number, teinte: Teinte,
  o: { long?: number; tour?: number; lustre?: number; fin?: number; ferme?: boolean; plat?: V3; aplati?: number } = {},
): void {
  const long = detail(o.long ?? Math.max(4, (pts.length - 1) * 2), 2);
  tube(
    s, pts,
    (t) => {
      const r = (d / 2) * (1 - (o.fin ?? 0) * t);
      return [r, r * (o.aplati ?? 1)];
    },
    long, detail(o.tour ?? 4, 3), teinte, { lustre: o.lustre, ferme: o.ferme, plat: o.plat },
  );
}

export interface OptsChapeau {
  c: V3;
  /** Rayon et hauteur du dôme. */
  r: number;
  h: number;
  /** Inclinaison (relève l'avant du chapeau pour dégager le visage). */
  penche?: number;
  seg?: number;
  dessus: (p: V3, u: number) => RGB;
  lames: string;
  creux: string;
  pied: number;
  lustre?: number;
}

/** Chapeau de champignon d'un seul tenant : dôme, marge enroulée et lamelles en relief. */
export function chapeau(s: Shape, o: OptsChapeau): void {
  const seg = detail((o.seg ?? 36) / 2, 7) * 2;
  // [rayon relatif, hauteur relative à h, part des lamelles]
  const p: number[][] = [
    [0, 1, 0], [0.4, 0.93, 0], [0.7, 0.74, 0], [0.9, 0.46, 0], [1, 0.16, 0], [0.97, -0.03, 0], [0.86, -0.06, 0],
    [0.83, 0.02, 1], [0.58, 0.14, 1], [o.pied / o.r, 0.12, 1], [0, 0.12, 0],
  ];
  const clair = rgb(o.lames);
  const sombre = rgb(o.creux);
  const t = o.penche ?? 0;
  nappe(
    s, seg, p.length,
    (i, j) => {
      const [k, y, lam] = p[j];
      const a = (i / seg) * TAU;
      const pli = lam && i % 2 ? -0.11 * o.h : 0;
      const x = Math.cos(a) * k * o.r;
      return [o.c[0] + x, o.c[1] + y * o.h + pli + x * t, o.c[2] + Math.sin(a) * k * o.r];
    },
    (q, i, j) => {
      if (j >= 7) return i % 2 ? sombre : clair;
      if (j === 6) return melange(clair, sombre, 0.25);
      return o.dessus(q, j / 5);
    },
    { boucle: true, lustre: o.lustre, dedans: () => [o.c[0], o.c[1] + o.h * 0.3, o.c[2]] },
  );
}

/** Disque debout face à +X (ou incliné), épais, à bord ondulé : tranches, oreilles. */
export function galette(
  s: Shape, c: V3, ry: number, rz: number, ep: number, teinte: (p: V3, u: number, a: number, face: number) => RGB,
  o: { seg?: number; anneaux?: number[]; bord?: (a: number) => number; voile?: (u: number, a: number) => number; lustre?: number } = {},
): void {
  const seg = detail(o.seg ?? 28, 12);
  const an = o.anneaux ?? [0, 0.55, 0.9, 1];
  // Profil : face arrière du centre au bord, puis face avant du bord au centre.
  const prof: [number, number][] = [...an.map((u): [number, number] => [u, -1]), ...[...an].reverse().map((u): [number, number] => [u, 1])];
  nappe(
    s, seg, prof.length,
    (i, j) => {
      const [u, face] = prof[j];
      const a = (i / seg) * TAU;
      const k = u * (o.bord ? 1 + (o.bord(a) - 1) * u * u : 1);
      const bombe = face * (ep / 2) * (1 - 0.35 * u ** 4);
      return [c[0] + bombe + (o.voile ? o.voile(u, a) : 0), c[1] + Math.cos(a) * k * ry, c[2] + Math.sin(a) * k * rz];
    },
    (p, i, j) => teinte(p, prof[j][0], (i / seg) * TAU, prof[j][1]),
    { boucle: true, lustre: o.lustre, dedans: (p) => [c[0], p[1], p[2]] },
  );
}

// --- Accessoires de voyou -------------------------------------------------------

/** Bandeau de tissu noué, deux pans qui pendent à l'arrière. */
export function bandeau(s: Shape, y: number, rx: number, rz: number, h: number, color: string): void {
  const pli = peint({ bas: color, haut: color, y0: y - h, y1: y + h, grain: 0.08, ombre: 0 });
  corps(
    s,
    [[y - h / 2, rx * 0.97, rz * 0.97], [y - h * 0.38, rx + 0.022, rz + 0.022], [y, rx + 0.012, rz + 0.012], [y + h * 0.38, rx + 0.022, rz + 0.022], [y + h / 2, rx * 0.95, rz * 0.95]],
    (p) => pli(p),
    { seg: 12 },
  );
  galet(s, [-rx - 0.03, y, 0.02], [h * 0.55, h * 0.55, h * 0.6], uni(color, 1.15), { seg: 7, rangs: 5 });
  for (const k of [-1, 1]) {
    fil(s, [[-rx - 0.04, y, 0.02], [-rx - 0.13, y - 0.03, k * 0.07], [-rx - 0.16, y - 0.14, k * 0.12]], h * 0.95, uni(color, 0.9), { long: 4, tour: 4, aplati: 0.25, fin: -0.2, plat: [0, 0, 1] });
  }
}

/** Chaîne en or : un seul tube renflé maillon par maillon. */
export function chaine(s: Shape, y: number, creux: number, rx: (y: number) => number, rz: (y: number) => number, d: number, maillons = 15, ouvert = 1.9): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 5 - 1;
    const h = y - (1 - u * u) * creux;
    const a = u * ouvert;
    pts.push([Math.cos(a) * (rx(h) + d * 0.3), h, Math.sin(a) * (rz(h) + d * 0.3)]);
  }
  const or = peint({ bas: '#c8901c', haut: '#ffd860', y0: y - creux - d, y1: y + d, ombre: 0 });
  tube(
    s, pts,
    (t) => {
      const k = Math.abs(Math.sin(t * maillons * Math.PI));
      return [d * (0.25 + 0.3 * k), d * (0.22 + 0.22 * k)];
    },
    detail(maillons * 3, 24), detail(4, 3), or, { lustre: 0.84, plat: [0, 1, 0] },
  );
}

/** Béret mou posé de travers. */
export function beret(s: Shape, c: V3, r: number, color: string): void {
  const [x, y, z] = c;
  const t = peint({ bas: color, haut: color, y0: y, y1: y + r, grain: 0.07, ombre: 0 });
  nappe(
    s, 12, 5,
    (i, j) => {
      const [k, h] = [[0.62, 0], [1.06, 0.12], [1, 0.34], [0.55, 0.48], [0, 0.5]][j];
      const a = (i / 12) * TAU;
      return [x + Math.cos(a) * k * r, y + h * r - Math.cos(a) * k * r * 0.18 + Math.sin(a) * k * r * 0.14, z + Math.sin(a) * k * r];
    },
    (p, _i, j) => (j === 0 ? uni(color, 0.55) : t(p)),
    { boucle: true, dedans: () => [x, y + r * 0.2, z] },
  );
  fil(s, [[x, y + r * 0.45, z], [x - 0.02, y + r * 0.66, z]], r * 0.16, uni(color, 0.8), { long: 2, tour: 4 });
}

/** Contour d'un écu (z, y), réparti sur `n` points : haut droit, pointe en bas. */
function contourEcu(a: number): [number, number] {
  const c = Math.cos(a);
  const sn = Math.sin(a);
  return sn >= 0 ? [pw(c, 6), pw(sn, 6) * 0.82] : [c * (1 - 0.18 * sn * sn) * (Math.abs(c) ** 0.15), -(Math.abs(sn) ** 1.15) * 1.18];
}

/**
 * Bouclier de soutien en écu, face à +X (la main est redressée par le rig) : champ
 * bombé, gros cerclage d'une autre couleur et ombon au centre.
 */
export function ecu(s: Shape, o: { w: number; champ: (p: V3) => RGB; bord: string; ombon: string }): void {
  const [x, y] = [0.11, -0.1];
  const r = o.w / 2;
  const seg = detail(16, 12);
  const at = (a: number, k: number, bombe: number): V3 => {
    const [z, h] = contourEcu(a);
    return [x + bombe, y + h * r * k, z * r * k];
  };
  const dos = rgb('#4a2c18');
  for (const [face, bombe] of [[1, 0.055], [-1, -0.012]]) {
    const rangs = face > 0 ? [1, 0.62, 0] : [1, 0];
    nappe(s, seg, rangs.length, (i, j) => {
      const k = rangs[j];
      return at((i / seg) * TAU, k, bombe * (1 - k * k));
    }, (p) => (face > 0 ? o.champ(p) : dos), { boucle: true, lustre: 0.5, dedans: (p) => [p[0] - face, p[1], p[2]] });
  }
  const tour: V3[] = [];
  for (let i = 0; i < 16; i++) tour.push(at((i / 16) * TAU, 1, 0.004));
  fil(s, tour, r * 0.24, peint({ bas: o.bord, haut: o.bord, y0: y - r, y1: y + r, ombre: 0 }), { long: 20, tour: 4, lustre: 0.7, ferme: true });
  galet(s, [x + 0.06, y, 0], [r * 0.16, r * 0.26, r * 0.26], uni(o.ombon), { seg: 8, rangs: 4, lustre: 0.8 });
}

// --- Fabrique --------------------------------------------------------------------

export interface Sculpture extends Omit<Spec, 'sculpt' | 'acc'> {
  /** Corps et accessoires sculptés, avant = +X ; le visage commun vient ensuite. */
  sculpte: (s: Shape) => void;
  /** Visage : abscisse de la surface à hauteur des yeux. */
  vx: number;
  /** Demi-largeur de la courbure sous le visage (absente = face plate). */
  vr?: number;
  /** Couleur des paupières. */
  lid: string;
}

/** Fiche de `mk` (rôle, encombrement, rayons, visage) avec un corps entièrement sculpté. */
export function bouillon(sp: Sculpture): EnemyDef {
  const { sculpte, vx, vr, lid } = sp;
  const surf = vr ? (_y: number, z: number) => vx * Math.sqrt(Math.max(0, 1 - (z / vr) ** 2)) + 0.006 : undefined;
  return mk({ ...sp, sculpt: (s) => sculpte(s), face: { x: vx + 0.006, lid, surf, ...sp.face } });
}
