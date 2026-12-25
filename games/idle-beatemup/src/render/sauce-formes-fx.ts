// Les effets des neuf secondes formes d'Iris (COUPS.md §1.3) : jet continu, ricochet,
// flaque, bombe à retardement, pluie, nuage, éventail, boule qui roule, rideau.
// VISUEL SEULEMENT. Aucun maillage neuf : tout passe par les lots de copies de
// `SauceFx` (aucun appel de dessin de plus). En qualité basse, moins de copies.
// La Fontaine piquante est orange vif, avec ses graines et ses brins de piment vert :
// jamais de flaque ni de gerbe rouge sombre, elle doit se lire comme de la sauce.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { SauceId } from '../game/sauces';
import type { ZoneGenre } from '../game/formes';
import type { SauceTarget } from './sauce-fx';

export type RGB = [number, number, number];
export type LotForme = 'drop' | 'veil' | 'glow' | 'puff' | 'pool';

/** Ce que `SauceFx` prête aux formes. */
export interface Pinceau {
  /** Une copie dessinée pour cette seule image. */
  frame(lot: LotForme, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, a: number, dir?: Vector3 | null): void;
  /** Une particule (vitesse, pesanteur `g`, `stretch`, `grow`, `stick`). */
  bit(lot: 'drop' | 'veil' | 'glow' | 'puff', x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, c: RGB, o?: { g?: number; a?: number; grow?: number; stretch?: number; stick?: boolean }): void;
  timer(dur: number, run: (k: number, t: number, dt: number) => void, end?: () => void, delay?: number): void;
  pond(c: RGB, x: number, z: number, r: number, life?: number): void;
  star(x: number, y: number, z: number, size: number): void;
  /** Centre actuel de la cible. */
  center(t: SauceTarget, out: Vector3): Vector3;
  /** Suit la cible (pour qu'un effet la retrouve après un déplacement). */
  suivre(t: SauceTarget): void;
  q(n: number): number;
  etroit(): boolean;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const pick = <T>(l: readonly T[]): T => l[Math.floor(Math.random() * l.length)];

const BLANC: RGB = [1, 1, 1];
const ORANGE: RGB = [0.98, 0.42, 0.04];
const ORANGE_CLAIR: RGB = [1, 0.7, 0.12];
const GRAINE: RGB = [1, 0.93, 0.6];
const PIMENT_VERT: RGB = [0.35, 0.66, 0.1];
const ACIDE: RGB = [0.76, 0.9, 0.1];
const ACIDE_CLAIR: RGB = [0.96, 1, 0.6];
const BEURRE: RGB = [0.98, 0.74, 0.12];
const BEURRE_CLAIR: RGB = [1, 0.94, 0.62];
const CARAMEL: RGB = [0.8, 0.42, 0.05];
const CARAMEL_CLAIR: RGB = [1, 0.7, 0.26];
const SEL: RGB = [1.15, 1.18, 1.25];
const SEL_OMBRE: RGB = [0.62, 0.7, 0.86];
const MOUSSE: RGB = [0.97, 0.96, 0.94];
const MOUSSE_OMBRE: RGB = [0.78, 0.82, 0.92];
const VERT: RGB = [0.32, 0.64, 0.14];
const VERT_CLAIR: RGB = [0.66, 0.9, 0.3];
const GIVRE: RGB = [0.92, 0.98, 1];
const GLACE: RGB = [0.5, 0.82, 0.92];
const FUMEE: RGB = [0.66, 0.4, 0.17];
const FUMEE_CLAIRE: RGB = [0.92, 0.66, 0.34];
const BRAISE: RGB = [1, 0.62, 0.12];

const tmp = new Vector3();
const tmp2 = new Vector3();

const profondeurs = new WeakMap<TransformNode, number>();

/**
 * De combien avancer un effet vers la salle depuis le centre de la cible. Les très gros
 * (chaudron, coque) débordent largement de leur gabarit et l'avaleraient : on mesure leur
 * modèle, une fois.
 */
function avancee(t: SauceTarget): number {
  const gabarit = t.radius * 0.8;
  if (t.radius < 0.75) return gabarit;
  let d = profondeurs.get(t.root);
  if (d === undefined) {
    const min = t.root.getHierarchyBoundingVectors(true, (m) => m.isVisible && m.isEnabled()).min.z;
    d = Math.min(3, Math.max(gabarit, t.root.getAbsolutePosition().z - min + 0.15));
    profondeurs.set(t.root, d);
  }
  return d;
}

/** Point d'impact d'une cible, côté salle ; garde sa dernière place si elle disparaît. */
function viseur(p: Pinceau, t: SauceTarget, haut = 0.12): () => Vector3 {
  p.suivre(t);
  const dernier = new Vector3();
  const lire = () => {
    if (!t.root.isDisposed() && t.root.isEnabled()) {
      p.center(t, dernier);
      dernier.x -= t.radius * 0.35;
      // Avancé vers la salle, le point descend à l'image : on le remonte d'autant.
      const devant = avancee(t);
      dernier.y += t.height * haut + (devant - t.radius * 0.8) * 0.3;
      dernier.z -= devant;
    }
    return dernier;
  };
  p.center(t, dernier);
  lire();
  return lire;
}

/** Point d'une cloche entre `a` et `b`. */
function cloche(a: Vector3, b: Vector3, u: number, haut: number, out: Vector3): Vector3 {
  Vector3.LerpToRef(a, b, u, out);
  out.y = Math.max(0.05, out.y + Math.sin(Math.PI * u) * haut);
  return out;
}

/** Petite gerbe d'impact, sans flaque. */
function gerbe(p: Pinceau, at: Vector3, couleurs: readonly RGB[], n: number, force = 1): void {
  for (let i = 0; i < p.q(n); i++) {
    const a = rnd(0, 6.3);
    const v = rnd(1, 3) * force;
    p.bit('drop', at.x, at.y, at.z - 0.1, Math.cos(a) * v, Math.sin(a) * v + 1.2, rnd(-0.6, 0.2), rnd(0.2, 0.4), rnd(0.06, 0.12) * force, pick(couleurs), { g: 10, stretch: 0.2 });
  }
}

// --- Jet continu : la Fontaine à Regrets ---------------------------------------

function fontaine(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[], vivant: () => boolean): number[] {
  const coups = [0.14, 0.27, 0.4, 0.53, 0.66];
  const fin = 0.74;
  const viser = viseur(p, cibles[0]);
  const a = new Vector3();
  let prochain = 0;
  p.timer(fin + 0.12, (_k, t) => {
    if (!vivant()) return;
    const from = depart();
    const to = viser();
    const force = clamp01(t / fin); // il grossit
    const tete = clamp01(t / coups[0]);
    const queue = t > fin ? (t - fin) / 0.12 : 0;
    const n = p.q(Math.max(14, Math.round(Vector3.Distance(from, to) * 11)));
    for (let i = 0; i <= n; i++) {
      const u = queue + (tete - queue) * (i / n);
      cloche(from, to, u, 0.16, a);
      a.y += Math.sin(u * 17 - t * 38) * 0.045 * (0.4 + force);
      cloche(from, to, Math.min(1, u + 0.04), 0.16, tmp2).subtractInPlace(a);
      const s = (0.09 + 0.12 * force) * (1 + 0.22 * Math.sin(u * 26 - t * 30));
      p.frame('drop', a.x, a.y, a.z, s, s * 2.2, s, i % 3 ? ORANGE : ORANGE_CLAIR, 1, tmp2);
      // Le cœur clair, et les graines qui voyagent dedans.
      if (i % 3 === 1) p.frame('drop', a.x, a.y + s * 0.22, a.z - s * 0.45, s * 0.34, s * 0.34, s * 0.34, GRAINE, 1);
    }
    while (prochain < coups.length && t >= coups[prochain]) {
      const k = prochain++;
      gerbe(p, to, [ORANGE, ORANGE_CLAIR, GRAINE], 6 + k * 2, 0.8 + k * 0.12);
      for (let i = 0; i < p.q(3); i++) p.bit('drop', to.x, to.y, to.z - 0.15, rnd(-2, 2), rnd(1.5, 3.5), 0, 0.45, 0.09, PIMENT_VERT, { g: 9, stretch: 0.3 });
      for (let i = 0; i < p.q(2 + k); i++) p.bit('glow', to.x + rnd(-0.2, 0.2), to.y + rnd(-0.1, 0.2), to.z - 0.1, rnd(-0.2, 0.2), rnd(0.8, 1.8), 0, rnd(0.25, 0.45), rnd(0.1, 0.18), pick([BRAISE, ORANGE_CLAIR]), { a: 0.85, grow: -0.6 });
    }
  });
  return coups;
}

// --- Ricochet : la Rondelle ----------------------------------------------------

function ricochet(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viseurs = cibles.slice(0, 3).map((c) => viseur(p, c, 0.1));
  const depuis = depart().clone();
  const coups: number[] = [];
  let t = 0.17;
  for (let i = 0; i < viseurs.length; i++) {
    coups.push(t);
    t += 0.24;
  }
  const bond = (i: number, u: number, out: Vector3) => cloche(i ? viseurs[i - 1]() : depuis, viseurs[i](), u, i ? 0.9 : 0.05, out);
  let touche = 0;
  const fin = coups[coups.length - 1];
  p.timer(fin + 0.3, (_k, time) => {
    let i = 0;
    while (i < coups.length - 1 && time > coups[i]) i++;
    const t0 = i ? coups[i - 1] : 0;
    const u = clamp01((time - t0) / (coups[i] - t0));
    if (time <= fin) {
      bond(i, u, tmp);
      // Une rondelle plate qui tourne : large disque, liseré clair, trois pépins.
      const s = p.etroit() ? 0.62 : 0.55;
      p.frame('drop', tmp.x, tmp.y, tmp.z, s, s * 0.3, s, ACIDE, 1);
      p.frame('drop', tmp.x, tmp.y + s * 0.09, tmp.z - 0.02, s * 0.62, s * 0.14, s * 0.62, ACIDE_CLAIR, 1);
      for (let k = 0; k < 3; k++) {
        const a = time * 24 + (k * Math.PI * 2) / 3;
        p.frame('drop', tmp.x + Math.cos(a) * s * 0.34, tmp.y + s * 0.14, tmp.z + Math.sin(a) * s * 0.34 - 0.05, 0.07, 0.05, 0.07, VERT, 1);
      }
      // Sa traînée, en pointillé.
      for (let k = 1; k <= p.q(6); k++) {
        const v = u - k * 0.09;
        if (v < 0) break;
        bond(i, v, tmp2);
        const g = 0.22 - k * 0.025;
        p.frame('drop', tmp2.x, tmp2.y, tmp2.z, g, g * 0.45, g, ACIDE, 1);
      }
    }
    while (touche < coups.length && time >= coups[touche]) {
      const at = viseurs[touche++]();
      gerbe(p, at, [ACIDE, ACIDE_CLAIR], 9);
      p.star(at.x, at.y + 0.1, at.z - 0.2, 0.5);
      p.pond(ACIDE, at.x, at.z + 0.5, 0.6, 1.8);
    }
  });
  return coups;
}

// --- Parquet : la flaque ------------------------------------------------------

function beurre(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viser = viseur(p, cibles[0], -0.3);
  const from = depart().clone();
  const arrivee = 0.26;
  let fait = false;
  p.timer(0.5, (_k, t) => {
    const to = viser();
    const u = clamp01(t / arrivee);
    // La lame de beurre file au ras du sol, large et plate.
    const x = from.x + (to.x - from.x) * u;
    const z = from.z + (to.z + 0.4 - from.z) * u;
    if (t < arrivee) {
      const n = p.q(9);
      for (let i = 0; i < n; i++) {
        const e = i / (n - 1 || 1) - 0.5;
        const y = Math.max(0.1, from.y * (1 - u * 2.5));
        p.frame('drop', x - Math.abs(e) * 0.5 * u, y + Math.sin(i * 2 + t * 30) * 0.03, z + e * 1.3 * u, 0.24, 0.13, 0.24, i % 3 ? BEURRE : BEURRE_CLAIR, 1);
      }
      p.pond(BEURRE, x, z, 0.5, 0.9);
    } else if (!fait) {
      fait = true;
      tmp.set(to.x, 0.15, to.z);
      gerbe(p, tmp, [BEURRE, BEURRE_CLAIR], 14, 1.1);
    }
  });
  return [arrivee];
}

/** La flaque qui reste : or luisant, reflets qui se promènent. */
function flaque(p: Pinceau, centre: Vector3, rayon: number, duree: number, vivant: () => boolean): void {
  const c = centre.clone();
  p.timer(duree, (_k, t) => {
    if (!vivant()) return;
    const grandit = 1 - (1 - clamp01(t / 0.3)) ** 3;
    const a = clamp01((duree - t) / 0.4);
    const r = rayon * grandit;
    p.frame('pool', c.x, 0.024, c.z, r * 2.1, 1, r * 1.55, BEURRE, 0.92 * a);
    p.frame('pool', c.x - r * 0.15, 0.028, c.z - r * 0.1, r * 1.25, 1, r * 0.85, BEURRE_CLAIR, 0.55 * a);
    for (let i = 0; i < p.q(6); i++) {
      const g = t * 0.7 + i * 1.9;
      const k = Math.max(0, Math.sin(t * 4 + i * 2.3));
      p.frame('drop', c.x + Math.cos(g) * r * 0.7, 0.07, c.z + Math.sin(g * 1.3) * r * 0.45, 0.18 * k, 0.05 * k, 0.1 * k, BLANC, a);
    }
  });
}

// --- Praline : la bombe --------------------------------------------------------

function boule(p: Pinceau, x: number, y: number, z: number, d: number, t: number): void {
  p.frame('drop', x, y, z, d, d, d, CARAMEL, 1);
  // Des éclats de noisette et un reflet : on voit qu'elle n'est pas lisse.
  for (let i = 0; i < 5; i++) {
    const a = t * 3 + i * 1.26;
    const h = Math.sin(i * 2.4) * 0.3;
    p.frame('drop', x + Math.cos(a) * d * 0.42, y + h * d, z - Math.abs(Math.sin(a)) * d * 0.42, d * 0.24, d * 0.2, d * 0.24, i % 2 ? GRAINE : CARAMEL_CLAIR, 1);
  }
  p.frame('drop', x - d * 0.2, y + d * 0.24, z - d * 0.44, d * 0.2, d * 0.13, d * 0.06, BLANC, 1);
}

function praline(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viser = viseur(p, cibles[0], 0.3);
  const from = depart().clone();
  const vol = 0.36;
  let fait = false;
  p.timer(vol + 0.02, (_k, t) => {
    const to = viser();
    cloche(from, to, clamp01(t / vol), 1.5, tmp);
    boule(p, tmp.x, tmp.y, tmp.z, 0.3, t * 4);
    if (Math.random() < 0.5) p.bit('drop', tmp.x, tmp.y, tmp.z, 0, -0.2, 0, 0.3, 0.06, CARAMEL_CLAIR, { g: 5 });
    if (!fait && t >= vol) {
      fait = true;
      gerbe(p, to, [CARAMEL, CARAMEL_CLAIR], 7);
    }
  });
  return [vol];
}

/** La praline collée gonfle ; trois « tic » ; `vivant` faux dès qu'elle a éclaté. */
function meche(p: Pinceau, cible: SauceTarget, delai: number, vivant: () => boolean): void {
  const viser = viseur(p, cible, 0.3);
  let tic = 0;
  p.timer(delai + 0.1, (_k, t) => {
    if (!vivant()) return;
    const to = viser();
    const u = clamp01(t / delai);
    const bat = Math.max(0, Math.sin(t * (10 + u * 26)));
    const d = 0.3 + 0.34 * u + 0.07 * bat * u;
    boule(p, to.x + Math.sin(t * 50) * 0.025 * u, to.y, to.z - d * 0.3, d, 0.4);
    // La mèche de sucre filé, et son étincelle.
    p.frame('drop', to.x + 0.04, to.y + d * 0.62, to.z - d * 0.3, 0.05, 0.22, 0.05, GRAINE, 1);
    p.frame('glow', to.x + 0.06, to.y + d * 0.62 + 0.14, to.z - d * 0.3, 0.1 + 0.08 * bat, 0.16 + 0.1 * bat, 0.1, BRAISE, 1);
    if (t >= (tic + 1) * (delai / 3.2) && tic < 3) {
      tic++;
      p.star(to.x, to.y + d * 0.8, to.z - d, 0.4 + tic * 0.12);
    }
  });
}

function eclatement(p: Pinceau, cible: SauceTarget, voisins: SauceTarget[]): void {
  const at = viseur(p, cible, 0.2)().clone();
  p.star(at.x, at.y, at.z - 0.4, 1.3);
  p.frame('drop', at.x, at.y, at.z - 0.2, 1.0, 1.0, 0.8, CARAMEL_CLAIR, 1);
  for (let i = 0; i < p.q(30); i++) {
    const a = rnd(0, 6.3);
    const v = rnd(2.5, 6);
    p.bit('drop', at.x, at.y, at.z - 0.2, Math.cos(a) * v, Math.sin(a) * v * 0.8 + 1.5, rnd(-1.5, 0.5), rnd(0.3, 0.6), rnd(0.08, 0.17), pick([CARAMEL, CARAMEL_CLAIR, GRAINE]), { g: 11, stretch: 0.22, stick: true });
  }
  p.pond(CARAMEL, at.x, at.z + 0.4, 1.6, 2.5);
  for (const v of voisins) {
    const viser = viseur(p, v, 0.15);
    const vol = 0.2;
    let fait = false;
    p.timer(vol + 0.02, (_k, t) => {
      const to = viser();
      cloche(at, to, clamp01(t / vol), 0.6, tmp);
      boule(p, tmp.x, tmp.y, tmp.z, 0.2, t * 9);
      if (!fait && t >= vol) {
        fait = true;
        gerbe(p, to, [CARAMEL, CARAMEL_CLAIR], 9);
        p.pond(CARAMEL, to.x, to.z + 0.4, 0.7, 2);
      }
    });
  }
}

// --- Averse : la pluie en cloche -----------------------------------------------

function averse(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viseurs = cibles.slice(0, 4).map((c) => viseur(p, c, 0.25));
  const from = depart().clone();
  const coups = viseurs.map((_v, i) => 0.6 + i * 0.07);
  const haut = from.y + 1.5;
  let touche = 0;
  p.timer(0.6 + 0.07 * 3 + 0.25, (_k, t) => {
    // La gerbe monte, droit.
    if (t < 0.34) {
      for (let i = 0; i < p.q(16); i++) {
        const v = t / 0.34 - i * 0.05;
        if (v < 0) break;
        const e = Math.sin(i * 7.3) * 0.26 * v;
        p.frame('drop', from.x + e, from.y + (haut - from.y) * (1 - (1 - v) ** 2), from.z + Math.cos(i * 5.1) * 0.15 * v, 0.1, 0.24, 0.1, i % 3 ? SEL : SEL_OMBRE, 1);
      }
    }
    // Puis une averse au-dessus de chacun : des grains en traits, qui tombent dru.
    viseurs.forEach((viser, k) => {
      const u = (t - 0.3 - k * 0.07) / 0.3;
      if (u < 0 || u > 1.5) return;
      const to = viser();
      for (let i = 0; i < p.q(18); i++) {
        const v = u - (i % 6) * 0.09;
        if (v < 0 || v > 1) continue;
        const ex = Math.sin(i * 12.9 + k) * 0.42;
        const ez = Math.sin(i * 4.7) * 0.3;
        const y = haut + 0.2 - (haut + 0.2 - to.y) * v * v;
        p.frame('drop', to.x + ex - (1 - v) * 0.25, y, to.z + ez, 0.085, 0.27, 0.085, i % 4 ? SEL : SEL_OMBRE, 1);
      }
    });
    while (touche < coups.length && t >= coups[touche]) {
      const to = viseurs[touche++]();
      for (let i = 0; i < p.q(12); i++) p.bit('drop', to.x + rnd(-0.3, 0.3), to.y, to.z - 0.1, rnd(-2.2, 2.2), rnd(1, 3.4), rnd(-0.8, 0.4), rnd(0.3, 0.55), rnd(0.05, 0.1), pick([SEL, SEL_OMBRE]), { g: 12, stick: true });
      p.pond(SEL_OMBRE, to.x, to.z + 0.5, 0.7, 1.6);
    }
  });
  return coups;
}

// --- Cumulus : le nuage qui dérive ---------------------------------------------

/** Bosses du nuage : [x, y, z, diamètre]. */
const BOSSES: [number, number, number, number][] = [[0, 0.08, 0, 0.5], [-0.3, -0.02, 0, 0.36], [0.3, -0.02, 0, 0.38], [-0.14, 0.2, 0.05, 0.34], [0.16, 0.18, -0.05, 0.3], [0, -0.08, -0.14, 0.34], [-0.45, -0.06, 0, 0.2], [0.46, -0.06, 0, 0.22]];

function cumulus(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viseurs = cibles.slice(0, 4).map((c) => viseur(p, c, 0.45));
  const from = depart().clone();
  const coups = viseurs.map((_v, i) => 0.45 + i * 0.3);
  const fin = coups[coups.length - 1] + 0.35;
  const c = new Vector3();
  let touche = 0;
  p.timer(fin, (_k, t) => {
    let i = 0;
    while (i < coups.length - 1 && t > coups[i]) i++;
    const t0 = i ? coups[i - 1] : 0;
    const u = clamp01((t - t0) / (coups[i] - t0));
    const a = i ? viseurs[i - 1]() : from;
    Vector3.LerpToRef(a, viseurs[i](), u, c);
    c.y += Math.sin(t * 7) * 0.07;
    const gonfle = clamp01(t / 0.3);
    const fond = clamp01((fin - t) / 0.3);
    for (const [j, [x, y, z, d]] of BOSSES.entries()) {
      if (j > p.q(8)) break;
      const s = d * (0.4 + 0.9 * gonfle) * (1 + 0.07 * Math.sin(t * 9 + j * 2));
      p.frame('veil', c.x + x * gonfle * 1.2, c.y + y * gonfle * 1.2, c.z + z, s, s * 0.86, s, j === 5 ? MOUSSE_OMBRE : MOUSSE, 0.9 * fond);
    }
    // Il bruine en avançant.
    if (Math.random() < 0.6) p.bit('drop', c.x + rnd(-0.35, 0.35), c.y - 0.15, c.z - 0.1, 0, -1.2, 0, 0.35, 0.06, MOUSSE_OMBRE, { g: 4, stretch: 0.3 });
    while (touche < coups.length && t >= coups[touche]) {
      const to = viseurs[touche++]();
      for (let k = 0; k < p.q(8); k++) p.bit('veil', to.x + rnd(-0.35, 0.35), to.y + rnd(-0.5, 0.1), to.z - 0.1, rnd(-0.3, 0.3), rnd(0.2, 0.9), 0, rnd(0.4, 0.8), rnd(0.1, 0.22), MOUSSE, { a: 0.75, grow: 0.5 });
    }
  });
  return coups;
}

// --- Confetti : l'éventail ------------------------------------------------------

function confetti(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const trois = [0, 1, 2].map((i) => cibles[Math.min(i, cibles.length - 1)]);
  const coups: number[] = [];
  trois.forEach((cible, i) => {
    const viser = viseur(p, cible, 0.34 - i * 0.2);
    const lance = i * 0.12;
    const vol = 0.18;
    coups.push(lance + vol);
    let from: Vector3 | null = null;
    let fait = false;
    p.timer(vol * 1.6, (_k, t) => {
      from ??= depart().clone();
      const to = viser();
      const n = p.q(9);
      for (let k = 0; k < n; k++) {
        const v = t / vol - (k / n) * 0.6;
        if (v < 0 || v > 1) continue;
        cloche(from, to, v, [0.55, 0.1, -0.3][i], tmp);
        cloche(from, to, Math.min(1, v + 0.06), [0.55, 0.1, -0.3][i], tmp2).subtractInPlace(tmp);
        const s = 0.13 * (1 - (k / n) * 0.45);
        p.frame('drop', tmp.x, tmp.y, tmp.z, s, s * 2.1, s, k % 3 ? VERT : VERT_CLAIR, 1, tmp2);
      }
      // Les brins et les rondelles de cive s'envolent en éventail.
      if (t < vol) {
        cloche(from, to, t / vol, 0.2, tmp);
        for (let k = 0; k < p.q(2); k++) {
          const plat = Math.random() < 0.5;
          p.bit('drop', tmp.x, tmp.y, tmp.z - 0.1, rnd(-1, 2), rnd(0.5, 3), rnd(-1, 0.5), rnd(0.45, 0.8), plat ? 0.12 : 0.07, pick([VERT, VERT_CLAIR, BLANC, GRAINE]), { g: 6, stretch: plat ? 0 : 0.8 });
        }
      }
      if (!fait && t >= vol) {
        fait = true;
        gerbe(p, to, [VERT, VERT_CLAIR, BLANC], 8);
        p.pond(VERT, to.x, to.z + 0.5, 0.5, 1.6);
      }
    }, undefined, lance);
  });
  return coups;
}

// --- Boule Polaire : elle roule -------------------------------------------------

function polaire(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viseurs = cibles.slice(0, 3).map((c) => viseur(p, c, 0));
  const from = depart().clone();
  const vitesse = 7;
  const pose = 0.12;
  const xs = viseurs.map((v) => v().x);
  const coups: number[] = [];
  let x = from.x;
  let t0 = pose;
  for (const cx of xs) {
    t0 += Math.max(0.12, Math.abs(cx - x) / vitesse);
    x = cx;
    coups.push(t0);
  }
  const fin = coups[coups.length - 1];
  const c = from.clone();
  let touche = 0;
  let trace = 0;
  p.timer(fin + 0.08, (_k, t, dt) => {
    let i = 0;
    while (i < coups.length - 1 && t > coups[i]) i++;
    const a = i ? viseurs[i - 1]() : from;
    const b = viseurs[i]();
    const t1 = i ? coups[i - 1] : pose;
    const u = clamp01((t - t1) / (coups[i] - t1));
    const d = 0.34 + 0.34 * clamp01(t / fin); // elle grossit
    if (t < pose) {
      const k = t / pose;
      c.set(from.x + k * 0.2, from.y + (d / 2 - from.y) * k * k, from.z);
    } else c.set(a.x + (b.x - a.x) * u + (i ? 0 : 0.2 * (1 - u)), d / 2 + Math.abs(Math.sin(t * 16)) * 0.05, a.z + (b.z - a.z) * u);
    p.frame('drop', c.x, c.y, c.z, d, d, d, GIVRE, 1);
    // Des mottes de glace qui tournent avec elle : on la voit rouler.
    for (let k = 0; k < 7; k++) {
      const g = -t * 15 + (k * Math.PI * 2) / 7;
      p.frame('drop', c.x + Math.cos(g) * d * 0.45, c.y + Math.sin(g) * d * 0.45, c.z - d * (0.3 + 0.1 * (k % 2)), d * 0.22, d * 0.22, d * 0.22, k % 2 ? GLACE : GIVRE, 1);
    }
    trace -= dt;
    if (trace <= 0 && t > pose) {
      trace = 0.045;
      p.pond(GLACE, c.x, c.z + 0.05, d * 1.1, 1.4);
      for (let k = 0; k < p.q(3); k++) p.bit('drop', c.x - d * 0.4, rnd(0.05, 0.3), c.z + rnd(-0.3, 0.3), rnd(-1.6, -0.2), rnd(0.5, 2), 0, rnd(0.3, 0.55), rnd(0.05, 0.1), pick([GIVRE, GLACE]), { g: 7 });
    }
    while (touche < coups.length && t >= coups[touche]) {
      const to = viseurs[touche++]();
      gerbe(p, to, [GIVRE, GLACE, BLANC], 12);
      p.star(to.x, to.y + 0.2, to.z - 0.3, 0.55);
    }
  }, () => gerbe(p, c, [GIVRE, GLACE], 16, 1.2));
  return coups;
}

// --- Rideau : l'écran de fumée --------------------------------------------------

function boucane(p: Pinceau, depart: () => Vector3, cibles: SauceTarget[]): number[] {
  const viser = viseur(p, cibles[0], -0.1);
  const from = depart().clone();
  const vol = 0.42;
  p.timer(vol, (_k, t, dt) => {
    const to = viser();
    const u = t / vol;
    for (let i = 0; i < p.q(9); i++) {
      const v = u - i * 0.08;
      if (v < 0) break;
      cloche(from, to, v, 0.35, tmp);
      const s = 0.16 + 0.3 * v + 0.04 * Math.sin(i * 3 + t * 20);
      p.frame('puff', tmp.x - 0.4 * v, tmp.y + Math.sin(i * 2.2 + t * 14) * 0.09, tmp.z, s, s, s, i % 3 ? FUMEE : FUMEE_CLAIRE, 0.75);
    }
    if (Math.random() < dt * 40) p.bit('glow', from.x + rnd(0, 0.4), from.y + rnd(-0.1, 0.2), from.z, rnd(0.4, 1.6), rnd(0, 1), 0, 0.5, 0.07, BRAISE, { a: 0.9 });
  });
  return [vol];
}

/** Le mur de fumée ambrée : des volutes qui montent sans cesse, des escarbilles, un foyer au sol. */
function rideau(p: Pinceau, centre: Vector3, rayon: number, duree: number, vivant: () => boolean): void {
  const c = centre.clone();
  const demi = Math.max(1, rayon);
  p.timer(duree, (_k, t, dt) => {
    if (!vivant()) return;
    const a = clamp01(t / 0.35) * clamp01((duree - t) / 0.5);
    const n = p.q(36);
    for (let i = 0; i < n; i++) {
      // Chaque volute recommence au pied dès qu'elle arrive en haut.
      const h = (t * (0.4 + (i % 5) * 0.05) + (i * 0.618) % 1) % 1;
      const z = c.z + (((i * 0.381) % 1) * 2 - 1) * demi;
      const s = 0.34 + 0.26 * h + 0.06 * Math.sin(i * 7);
      p.frame('puff', c.x + Math.sin(i * 2.7 + t * 2.4) * (0.1 + 0.18 * h), 0.18 + h * 2.3, z, s, s * 1.3, s, i % 3 ? FUMEE : FUMEE_CLAIRE, 0.42 * a * clamp01((1 - h) * 2.5) * clamp01(h * 6 + 0.3));
    }
    p.frame('pool', c.x, 0.022, c.z, 0.85, 1, demi * 2, FUMEE, 0.75 * a);
    if (Math.random() < dt * 14) p.bit('glow', c.x + rnd(-0.25, 0.25), rnd(0.1, 0.5), c.z + rnd(-demi, demi) * 0.7, rnd(-0.3, 0.3), rnd(0.8, 2), 0, rnd(0.4, 0.8), 0.07, BRAISE, { a: 0.95 });
  });
}

// --- Ce que SauceFx expose ------------------------------------------------------

const TIRS: Record<SauceId, (p: Pinceau, depart: () => Vector3, cibles: SauceTarget[], vivant: () => boolean) => number[]> = {
  piquante: fontaine, acide: ricochet, grasse: beurre, sucree: praline, salee: averse, mousse: cumulus, chien: confetti, cocoGivree: polaire, boucanee: boucane,
};

export class FormesFx {
  /** Une seule zone au sol à la fois : changer de numéro éteint la précédente. */
  private numeroZone = 0;
  private genreZone: ZoneGenre | null = null;
  private meches = new Map<SauceTarget, number>();
  private numeroMeche = 0;
  /** Les derniers visés : une zone posée sous un très gros passe devant lui. */
  private vises: SauceTarget[] = [];
  private numeroJet = 0;

  constructor(private p: Pinceau) {}

  tir(sauce: SauceId, depart: () => Vector3, cibles: SauceTarget[]): number[] {
    if (!cibles.length) return [];
    this.vises = cibles;
    const jet = this.numeroJet;
    return TIRS[sauce](this.p, depart, cibles, () => this.numeroJet === jet);
  }

  /** Elle tombe : le jet continu s'arrête net (ce qui est déjà parti vole). */
  couperJet(): void {
    this.numeroJet++;
  }

  zone(genre: ZoneGenre, centre: Vector3, rayon: number, duree: number): void {
    const moi = ++this.numeroZone;
    this.genreZone = genre;
    // Sous un très gros, le centre de la règle est dans son ventre : on avance le dessin.
    const gros = this.vises.find((t) => t.radius >= 0.75 && !t.root.isDisposed() && Math.hypot(t.root.position.x - centre.x, t.root.position.z - centre.z) < 0.8);
    // Le mur se plante devant lui, côté cuisine ; la flaque s'étale devant ses pieds.
    if (gros) centre = genre === 'rideau' ? new Vector3(centre.x - gros.radius - 0.4, centre.y, centre.z - 0.8) : new Vector3(centre.x, centre.y, centre.z - avancee(gros) * 0.7);
    (genre === 'flaque' ? flaque : rideau)(this.p, centre, rayon, duree, () => this.numeroZone === moi);
  }

  zoneFin(genre: ZoneGenre): void {
    if (this.genreZone === genre) this.numeroZone++;
  }

  bombe(cible: SauceTarget, delai: number): void {
    const moi = ++this.numeroMeche;
    this.meches.set(cible, moi);
    meche(this.p, cible, delai, () => this.meches.get(cible) === moi);
  }

  eclate(cible: SauceTarget, voisins: SauceTarget[]): void {
    this.meches.delete(cible);
    eclatement(this.p, cible, voisins);
  }

  clear(): void {
    this.numeroZone++;
    this.meches.clear();
  }
}
