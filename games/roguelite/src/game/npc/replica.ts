import * as THREE from 'three';
import { block, prism, charMaterial, PartKit } from '../lowpoly';
import type { NpcModel } from './types';

// Répliques en cours d'impression (Berceau) : la figure flottante d'une cuve de réimpression, à trois
// stades : armature imprimée (« ossature »), musculature en formation (« chair ») et copie achevée
// (« achevee »). La cuve (verre, liquide) existe ailleurs : ici, uniquement le corps, les câbles
// ombilicaux, l'anneau laser d'impression et les colonnes de bulles, dans un rayon < 1,15 m.
// Mêmes articulations et proportions que l'opérateur (game/avatar.ts), pose légèrement recroquevillée.

export type ReplicaStage = 'ossature' | 'chair' | 'achevee';

// proportions (m), identiques à l'opérateur
const HIP_Y = 0.96;
const THIGH = 0.44;
const SHIN = 0.43;
const UPPER = 0.29;
const FORE = 0.26;
/** Décalage vertical du corps : la figure flotte, centrée vers y ≈ 1,4. */
const FLOAT_Y = 0.5;
/** Haut de la cuve (monde) d'où pendent les câbles. */
const VAT_TOP = 2.9;

const BUBBLES = 40;

export function buildVatReplica(stage: ReplicaStage): NpcModel {
  const mats: THREE.Material[] = [];
  const own: THREE.BufferGeometry[] = [];
  const M = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };
  const bone = M(charMaterial('plate', '#ece6d2'));
  const metal = bone; // un seul matériau d'os : peu de maillages après fusion
  const r1 = M(charMaterial('flat', '#6a1d1f'));
  const r2 = M(charMaterial('flat', '#b04a58'));
  const fib = r1;
  const skin = M(charMaterial('skin', '#b9a79c'));
  const lid = M(charMaterial('rubber', '#8a746e'));
  const neural = M(charMaterial('glow', '#4fc3cf'));
  const cableM = M(charMaterial('rubber', '#3a3f48'));
  
  // --- squelette (mêmes articulations que l'opérateur)
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = FLOAT_Y;
  root.add(body);
  const G = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const hips = G(body, 0, HIP_Y, 0);
  const spine = G(hips, 0, 0.08, 0);
  const chest = G(spine, 0, 0.18, 0);
  const neck = G(chest, 0, 0.37, 0);
  const head = G(neck, 0, 0.05, 0);
  const shoulders = [G(chest, -0.235, 0.29, 0), G(chest, 0.235, 0.29, 0)];
  const elbows = [G(shoulders[0], 0, -UPPER, 0), G(shoulders[1], 0, -UPPER, 0)];
  const wrists = [G(elbows[0], 0, -FORE, 0), G(elbows[1], 0, -FORE, 0)];
  const thighs = [G(hips, -0.105, -0.03, 0), G(hips, 0.105, -0.03, 0)];
  const knees = [G(thighs[0], 0, -THIGH, 0), G(thighs[1], 0, -THIGH, 0)];
  const ankles = [G(knees[0], 0, -SHIN, 0), G(knees[1], 0, -SHIN, 0)];

  const kit = new PartKit();
  const P = (b: THREE.Object3D, m: THREE.Material, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wear = 0.08) =>
    kit.add(b, m, g, x, y, z, rx, ry, rz, wear);
  const B = block;
  const sides = [-1, 1] as const;
  const ico = (r: number, d = 0, sx = 1, sy = 1, sz = 1) => {
    const g = new THREE.IcosahedronGeometry(r, d);
    g.scale(sx, sy, sz);
    return g;
  };
  /** Anneau elliptique à plat (côte, cerclage de crâne). */
  const ring = (rx: number, rz: number, tube: number, tub = 10) => {
    const g = new THREE.TorusGeometry(1, tube, 3, tub);
    g.rotateX(Math.PI / 2);
    g.scale(rx, 1, rz);
    return g;
  };
  /** Tige centrée sur y : à poser à mi-longueur du segment. */
  const rod = (len: number, r = 0.017, seg = 5) => prism(r, r, len, seg);

  // ================================================================ OSSATURE (armature)
  const armature = (lite: boolean, bare: { [k: string]: boolean } = {}) => {
    const withHands = true;
    // bassin : sacrum, ailes iliaques, cerclage métal
    P(hips, bone, B(0.1, 0.12, 0.06, { c: 0.02 }), 0, 0, -0.07);
    for (const s of sides) P(hips, bone, B(0.14, 0.1, 0.035, { wt: 0.1, c: 0.012 }), s * 0.1, 0.01, 0.0, 0, s * 0.5, s * 0.25);
    P(hips, metal, ring(0.17, 0.115, 0.012, 10), 0, 0.035, 0);
    P(hips, metal, ring(0.15, 0.1, 0.01, 10), 0, -0.07, 0);
    // colonne : vertèbres empilées (abdomen puis buste)
    for (let i = 0; i < 4; i++) P(spine, bone, prism(0.026, 0.03, 0.04, 5), 0, 0.01 + i * 0.045, -0.07);
    for (let i = 0; i < 5; i++) P(chest, bone, prism(0.024, 0.028, 0.04, 5), 0, 0.03 + i * 0.07, -0.085);
    // cage thoracique en entretoises : côtes (anneaux), sternum, montants
    const nRibs = lite ? 3 : 5;
    for (let i = 0; i < nRibs; i++) {
      const k = i / (nRibs - 1);
      P(chest, bone, ring(0.19 - 0.02 * Math.abs(k - 0.35), 0.11, 0.01, 10), 0, 0.07 + i * 0.065, -0.005);
    }
    P(chest, bone, rod(0.3, 0.014), 0, 0.2, 0.105);
    for (const s of sides) {
      P(chest, bone, rod(0.34, 0.01, 4), s * 0.17, 0.2, 0.0);
      P(chest, metal, rod(0.32, 0.01, 4), s * 0.1, 0.2, 0.09, 0.1);
      // clavicules
      P(chest, bone, rod(0.18, 0.012), s * 0.11, 0.35, 0.03, 0, 0, Math.PI / 2 + s * 0.12);
    }
    // cou : trois vertèbres
    for (let i = 0; i < 3; i++) P(neck, bone, prism(0.02, 0.024, 0.035, 5), 0, 0.0 + i * 0.04, -0.01);
    // crâne en treillis : cerclages, méridiens, mâchoire, orbites
    P(head, bone, ring(0.088, 0.1, 0.008, 10), 0, 0.07, 0);
    P(head, bone, ring(0.108, 0.12, 0.008, 10), 0, 0.14, 0);
    P(head, bone, ring(0.09, 0.105, 0.008, 10), 0, 0.2, 0);
    P(head, bone, ring(0.05, 0.06, 0.008, 8), 0, 0.255, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      P(head, bone, rod(0.2, 0.007, 4), Math.sin(a) * 0.095, 0.15, Math.cos(a) * 0.105, Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18);
    }
    P(head, bone, B(0.14, 0.035, 0.1, { wt: 0.1, c: 0.01 }), 0, 0.045, 0.045);
    P(head, bone, B(0.12, 0.02, 0.05, { c: 0.006 }), 0, 0.08, 0.1);
    for (const s of sides) P(head, metal, ico(0.024, 0), s * 0.045, 0.15, 0.08);
    // membres : tiges, rotules métal, mains en doigts de fil
    for (const k of [0, 1]) {
      const s = sides[k];
      P(shoulders[k], metal, ico(0.04, 0), 0, 0, 0);
      P(shoulders[k], bone, rod(UPPER - 0.04, 0.017), 0, -UPPER / 2, 0);
      P(elbows[k], metal, ico(0.032, 0), 0, 0, 0);
      P(elbows[k], bone, rod(FORE - 0.03, 0.014), 0, -FORE / 2, 0);
      P(wrists[k], metal, ico(0.025, 0), 0, 0, 0);
      if (withHands) {
        P(wrists[k], bone, B(0.07, 0.07, 0.02, { c: 0.006 }), 0, -0.055, 0);
        for (let f = 0; f < (lite ? 2 : 4); f++) P(wrists[k], bone, rod(0.07, 0.005, 3), (f - (lite ? 0.5 : 1.5)) * 0.02 * (lite ? 2 : 1), -0.12, 0.002, 0.15);
        P(wrists[k], bone, rod(0.055, 0.006, 3), -s * 0.045, -0.07, 0.02, 0.2, 0, -s * 0.6);
      }
      P(thighs[k], metal, ico(0.05, 0), 0, 0, 0);
      if (!bare['t' + k]) P(thighs[k], bone, rod(THIGH - 0.05, 0.022), 0, -THIGH / 2, 0);
      P(knees[k], metal, ico(0.038, 0), 0, 0, 0);
      P(knees[k], bone, rod(SHIN - 0.05, 0.018), 0, -SHIN / 2, 0);
      P(ankles[k], metal, ico(0.03, 0), 0, 0, 0);
      // pied : voûte, talon, orteils
      P(ankles[k], bone, B(0.06, 0.03, 0.18, { wt: 0.05, c: 0.01 }), 0, -0.03, 0.05);
      P(ankles[k], bone, rod(0.06, 0.006, 3), 0, -0.035, 0.15, Math.PI / 2);
    }
  };

  /** Fibre musculaire fine (ossature, chair) : long fuseau rouge-brun. */
  const fiber = (b: THREE.Object3D, m: THREE.Material, len: number, x: number, y: number, z: number, w = 0.02, rx = 0, rz = 0) =>
    P(b, m, B(w, len, w, { wt: w * 0.4, dt: w * 0.4, c: w * 0.25 }), x, y, z, rx, 0, rz, 0.15);

  if (stage === 'ossature') {
    armature(false);
    // quelques fibres rouge-brun qui s'enroulent aux os (chair naissante)
    for (const k of [0, 1]) {
      const s = sides[k];
      fiber(thighs[k], fib, 0.34, s * 0.03, -0.22, 0.04, 0.026);
      fiber(thighs[k], fib, 0.3, -s * 0.03, -0.22, 0.03, 0.02, 0, s * 0.08);
      fiber(knees[k], fib, 0.26, 0, -0.2, -0.035, 0.022);
      fiber(shoulders[k], fib, 0.22, s * 0.02, -0.14, 0.03, 0.02);
    }
    fiber(chest, fib, 0.22, 0.09, 0.2, 0.115, 0.024, 0, 0.1);
    fiber(chest, fib, 0.18, -0.12, 0.22, 0.1, 0.02, 0, -0.1);
    fiber(spine, fib, 0.16, 0.05, 0.08, 0.075, 0.02);
    fiber(neck, fib, 0.1, -0.03, 0.03, 0.03, 0.016);
  }

  // ================================================================ CHAIR (musculature presque formée)
  if (stage === 'chair') {
    // armature visible là où la chair manque : bras gauche (avant-bras nu), tibia droit, flanc gauche
    armature(true, { t0: true });
    // bassin et abdomen
    P(hips, r1, B(0.34, 0.15, 0.2, { wt: 0.33, dt: 0.21, c: 0.04 }), 0, -0.03, 0.005);
    P(spine, r1, B(0.28, 0.2, 0.17, { wt: 0.32, dt: 0.19, c: 0.04 }), 0, 0.09, 0.015);
    for (const s of sides) for (let i = 0; i < 3; i++) P(spine, r2, B(0.09, 0.055, 0.03, { c: 0.01 }), s * 0.052, 0.04 + i * 0.058, 0.108, 0, 0, 0, 0.14);
    // buste : pectoral droit, dorsaux, trapèzes ; flanc gauche laissé nu
    P(chest, r1, B(0.2, 0.34, 0.2, { wt: 0.22, dt: 0.22, c: 0.04 }), 0.1, 0.19, 0.0);
    P(chest, r2, B(0.17, 0.12, 0.05, { wt: 0.19, c: 0.02 }), 0.1, 0.27, 0.12, -0.12, 0, 0, 0.14);
    P(chest, r2, B(0.12, 0.1, 0.05, { c: 0.02 }), -0.14, 0.28, 0.1, -0.12, 0, 0, 0.14);
    P(chest, r1, B(0.4, 0.3, 0.07, { wt: 0.44, c: 0.03 }), 0, 0.2, -0.12);
    P(chest, r1, B(0.25, 0.07, 0.15, { wt: 0.12, c: 0.02 }), 0, 0.36, -0.03);
    fiber(chest, fib, 0.2, -0.12, 0.14, 0.108, 0.02, 0, 0.12);
    fiber(neck, r1, 0.1, 0.045, 0.03, 0.01, 0.04);
    // tête : muscles de la mâchoire et tempe, crâne encore à nu de l'autre côté
    P(head, r1, B(0.06, 0.1, 0.1, { c: 0.02 }), 0.085, 0.08, 0.03);
    P(head, r1, B(0.05, 0.08, 0.08, { c: 0.015 }), 0.08, 0.17, 0.04);
    P(head, r1, B(0.12, 0.05, 0.1, { c: 0.015 }), 0, 0.03, 0.04);
    P(head, r1, B(0.14, 0.09, 0.05, { c: 0.02 }), 0, 0.06, 0.1);
    P(head, r1, B(0.14, 0.1, 0.06, { c: 0.02 }), 0, 0.13, -0.09);
    for (const k of [0, 1]) {
      const s = sides[k];
      // épaule et bras
      P(shoulders[k], r1, ico(0.075, 0, 1, 0.95, 1), s * 0.015, -0.015, 0, 0, 0, 0, 0.14);
      P(shoulders[k], r1, B(0.1, UPPER - 0.06, 0.11, { wt: 0.13, dt: 0.13, c: 0.03 }), 0, -UPPER / 2 + 0.01, 0.005);
      P(shoulders[k], r1, B(0.07, 0.15, 0.05, { wt: 0.08, c: 0.02 }), 0, -0.1, 0.06, 0, 0, 0, 0.14);
      P(elbows[k], r1, B(0.09, 0.07, 0.09, { c: 0.025 }), 0, -0.01, 0);
      // avant-bras : couvert à droite, à nu à gauche (armature visible + fibres)
      if (k === 1) {
        P(elbows[k], r1, B(0.095, FORE - 0.08, 0.1, { wt: 0.11, dt: 0.11, c: 0.025 }), 0, -FORE / 2 + 0.04, 0);
        P(wrists[k], r1, B(0.08, 0.09, 0.08, { c: 0.02 }), 0, -0.055, 0);
      } else {
        fiber(elbows[k], fib, 0.2, 0.03, -0.14, 0.03, 0.02);
        fiber(elbows[k], fib, 0.18, -0.03, -0.12, -0.02, 0.018);
      }
      // cuisse : bloc, quadriceps et ischio en facettes
      P(thighs[k], r1, B(0.15, THIGH - 0.06, 0.16, { wt: 0.19, dt: 0.19, c: 0.04 }), 0, -THIGH / 2 + 0.02, 0);
      P(thighs[k], r2, B(0.1, 0.26, 0.06, { wt: 0.11, c: 0.025 }), 0, -0.17, 0.09, 0, 0, 0, 0.14);
      P(knees[k], r1, B(0.11, 0.08, 0.11, { c: 0.025 }), 0, -0.005, 0);
      // jambe : mollet à gauche ; tibia droit nu (armature et fibres)
      if (k === 0) {
        P(knees[k], r1, B(0.12, SHIN - 0.1, 0.13, { wt: 0.14, dt: 0.15, c: 0.03 }), 0, -0.17, -0.01);
        P(knees[k], r1, B(0.08, 0.2, 0.06, { c: 0.02 }), 0, -0.14, -0.08, 0, 0, 0, 0.14);
        P(ankles[k], r1, B(0.08, 0.05, 0.16, { wt: 0.07, c: 0.015 }), 0, -0.03, 0.05);
      } else {
        fiber(knees[k], fib, 0.28, 0.03, -0.2, -0.03, 0.024);
        fiber(knees[k], fib, 0.22, -0.03, -0.19, -0.03, 0.02);
      }
    }
  }

  // ================================================================ ACHEVÉE (mannequin lisse)
  if (stage === 'achevee') {
    P(hips, skin, B(0.34, 0.17, 0.21, { wt: 0.33, dt: 0.22, c: 0.05 }), 0, -0.02, 0, 0, 0, 0, 0.04);
    P(spine, skin, B(0.3, 0.2, 0.19, { wt: 0.34, dt: 0.21, c: 0.05 }), 0, 0.09, 0, 0, 0, 0, 0.04);
    P(chest, skin, B(0.4, 0.38, 0.23, { wt: 0.46, dt: 0.25, c: 0.06 }), 0, 0.18, 0, 0, 0, 0, 0.04);
    P(chest, skin, prism(0.07, 0.1, 0.07, 10), 0, 0.38, 0, 0, 0, 0, 0.04);
    P(neck, skin, prism(0.055, 0.065, 0.1, 8), 0, 0.02, 0, 0, 0, 0, 0.04);
    // tête : ovoïde lisse, mâchoire, nez à peine esquissé, paupières closes (fines lignes)
    P(head, skin, ico(0.125, 1, 0.92, 1.12, 1.02), 0, 0.15, 0, 0, 0, 0, 0.03);
    P(head, skin, B(0.12, 0.07, 0.11, { wt: 0.15, c: 0.03 }), 0, 0.045, 0.03, 0, 0, 0, 0.03);
    P(head, skin, B(0.024, 0.045, 0.03, { wt: 0.016, c: 0.008 }), 0, 0.13, 0.13, -0.2, 0, 0, 0.03);
    for (const s of sides) {
      P(head, lid, B(0.05, 0.008, 0.01, { c: 0.002 }), s * 0.046, 0.162, 0.121, 0, 0, s * 0.06, 0);
      P(head, skin, B(0.016, 0.04, 0.03, { c: 0.006 }), s * 0.115, 0.15, 0, 0, 0, 0, 0.03);
    }
    P(head, lid, B(0.04, 0.006, 0.01, { c: 0.002 }), 0, 0.075, 0.125, 0, 0, 0, 0);
    for (const k of [0, 1]) {
      const s = sides[k];
      P(shoulders[k], skin, ico(0.07, 0, 1, 0.95, 1), s * 0.012, -0.015, 0, 0, 0, 0, 0.04);
      P(shoulders[k], skin, B(0.115, UPPER - 0.03, 0.125, { wt: 0.13, dt: 0.135, c: 0.035 }), 0, -UPPER / 2, 0, 0, 0, 0, 0.04);
      P(elbows[k], skin, ico(0.05, 0), 0, 0, 0, 0, 0, 0, 0.04);
      P(elbows[k], skin, B(0.1, FORE - 0.04, 0.11, { wt: 0.115, dt: 0.12, c: 0.03 }), 0, -FORE / 2 + 0.01, 0, 0, 0, 0, 0.04);
      // main de mannequin : moufle et pouce
      P(wrists[k], skin, B(0.085, 0.11, 0.045, { wt: 0.07, c: 0.015 }), 0, -0.06, 0, 0, 0, 0, 0.04);
      P(wrists[k], skin, B(0.03, 0.06, 0.03, { c: 0.01 }), -s * 0.045, -0.06, 0.02, 0.2, 0, -s * 0.4, 0.04);
      P(thighs[k], skin, B(0.15, THIGH - 0.02, 0.16, { wt: 0.17, dt: 0.175, c: 0.04 }), 0, -THIGH / 2, 0, 0, 0, 0, 0.04);
      P(knees[k], skin, ico(0.06, 0), 0, 0, 0.005, 0, 0, 0, 0.04);
      P(knees[k], skin, B(0.12, SHIN - 0.03, 0.13, { wt: 0.135, dt: 0.145, c: 0.03 }), 0, -SHIN / 2, 0, 0, 0, 0, 0.04);
      P(ankles[k], skin, B(0.085, 0.06, 0.2, { wt: 0.075, dt: 0.17, c: 0.02 }), 0, -0.03, 0.05, 0, 0, 0, 0.04);
      // interface neuronale : fins filets lumineux le long des membres
      P(shoulders[k], neural, B(0.008, UPPER - 0.06, 0.008, { c: 0.002 }), s * 0.02, -UPPER / 2, -0.066, 0, 0, 0, 0);
      P(elbows[k], neural, B(0.008, FORE - 0.06, 0.008, { c: 0.002 }), s * 0.012, -FORE / 2, -0.058, 0, 0, 0, 0);
      P(thighs[k], neural, B(0.008, THIGH - 0.06, 0.008, { c: 0.002 }), s * 0.03, -THIGH / 2, 0.088, 0, 0, 0, 0);
      P(knees[k], neural, B(0.008, SHIN - 0.08, 0.008, { c: 0.002 }), s * 0.022, -SHIN / 2, 0.073, 0, 0, 0, 0);
    }
    // colonne : filet central dorsal, branches latérales, port de nuque
    P(spine, neural, B(0.012, 0.2, 0.01, { c: 0.003 }), 0, 0.09, -0.107, 0, 0, 0, 0);
    P(chest, neural, B(0.012, 0.4, 0.01, { c: 0.003 }), 0, 0.2, -0.127, 0, 0, 0, 0);
    for (let i = 0; i < 3; i++) for (const s of sides) P(chest, neural, B(0.1, 0.008, 0.008, { c: 0.002 }), s * 0.06, 0.1 + i * 0.1, -0.128, 0, 0, s * -0.12, 0);
    P(chest, neural, B(0.2, 0.01, 0.01, { c: 0.003 }), 0, 0.36, -0.1, 0, 0, 0, 0);
    P(neck, neural, B(0.012, 0.1, 0.01, { c: 0.003 }), 0, 0.02, -0.062, 0, 0, 0, 0);
    P(head, neural, B(0.012, 0.18, 0.01, { c: 0.003 }), 0, 0.15, -0.133, 0, 0, 0, 0);
  }

  // ================================================================ câbles ombilicaux (repère du corps)
  const topY = VAT_TOP - FLOAT_Y;
  const cableDefs: [number[], number[], number][] = [
    // [haut x,z], [point d'attache x,y,z], rayon
    [[-0.38, -0.25], [0.0, 1.63, -0.09], 0.02],
    [[0.34, -0.3], [-0.1, 1.45, -0.125], 0.016],
    [[0.05, -0.45], [0.1, 1.33, -0.13], 0.016],
    [[-0.1, 0.25], [0.0, 1.08, -0.11], 0.014],
  ];
  for (const [top, end, r] of cableDefs) {
    const pts = [
      new THREE.Vector3(top[0], topY, top[1]),
      new THREE.Vector3(top[0] * 0.8, topY - 0.45, top[1] - 0.04),
      new THREE.Vector3(end[0] + top[0] * 0.5, (topY + end[1]) / 2 - 0.15, end[2] - 0.2),
      new THREE.Vector3(end[0] + top[0] * 0.1, end[1] + 0.12, end[2] - 0.06),
      new THREE.Vector3(end[0], end[1], end[2] + 0.015),
    ];
    P(body, cableM, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, r, 4), 0, 0, 0, 0, 0, 0, 0.12);
  }

  const built = kit.build();
  void built;
  own.push(...kit.geos);

  // ================================================================ anneau laser d'impression
  let laser: THREE.Mesh | null = null;
  let halo: THREE.Mesh | null = null;
  if (stage !== 'achevee') {
    const lg = new THREE.TorusGeometry(0.62, 0.012, 4, 28);
    lg.rotateX(Math.PI / 2);
    const lm = M(new THREE.MeshBasicMaterial({ color: '#7df9ff' }));
    laser = new THREE.Mesh(lg, lm);
    const hg = new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28, 1, true);
    const hm = M(new THREE.MeshBasicMaterial({ color: '#7df9ff', transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    halo = new THREE.Mesh(hg, hm);
    own.push(lg, hg);
    laser.add(halo);
    root.add(laser);
  }

  // ================================================================ bulles
  const bg = new THREE.IcosahedronGeometry(1, 0);
  const bm = M(new THREE.MeshBasicMaterial({ color: '#b8f5ff', transparent: true, opacity: 0.5, depthWrite: false }));
  const bubbles = new THREE.InstancedMesh(bg, bm, BUBBLES);
  bubbles.frustumCulled = false;
  own.push(bg);
  root.add(bubbles);
  const bub = Array.from({ length: BUBBLES }, (_, i) => {
    const col = i % 5;
    const a = (col / 5) * Math.PI * 2 + 0.6;
    const rad = 0.72 + ((i * 7) % 3) * 0.1;
    return {
      x: Math.sin(a) * rad,
      z: Math.cos(a) * rad,
      ph: (i * 0.618034) % 1,
      sp: 0.12 + ((i * 13) % 7) * 0.02,
      r: 0.012 + ((i * 11) % 5) * 0.006,
      w: i * 1.7,
    };
  });
  const dummy = new THREE.Object3D();
  const updateBubbles = (t: number) => {
    const y0 = 0.4;
    const span = 2.35;
    bub.forEach((b, i) => {
      const k = (b.ph + t * b.sp) % 1;
      const env = Math.min(1, k * 8, (1 - k) * 8);
      dummy.position.set(b.x + Math.sin(t * 1.3 + b.w) * 0.03, y0 + k * span, b.z + Math.cos(t * 1.1 + b.w) * 0.03);
      dummy.scale.setScalar(b.r * (0.4 + 0.6 * env));
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    });
    bubbles.instanceMatrix.needsUpdate = true;
  };
  updateBubbles(0);

  // ================================================================ pose et animation
  // flottaison : buste légèrement penché, genoux fléchis, bras repliés devant
  const base = {
    spine: -0.12,
    neck: 0.1,
    sh: [-0.45, -0.38],
    shz: [-0.2, 0.2],
    el: [-0.75, -0.6],
    wr: [-0.1, -0.1],
    th: [-0.5, -0.38],
    kn: [0.85, 0.65],
    an: [0.35, 0.3],
  };
  const pose = (t: number) => {
    const w = (f: number, p: number, a: number) => Math.sin(t * f + p) * a;
    hips.rotation.x = 0.1 + w(0.5, 0, 0.03);
    spine.rotation.x = base.spine + w(0.6, 0.5, 0.03);
    chest.rotation.x = w(0.55, 1.2, 0.02);
    neck.rotation.x = base.neck + w(0.7, 2.0, 0.04);
    head.rotation.y = w(0.3, 0.4, 0.12);
    head.rotation.z = w(0.35, 1.0, 0.03);
    for (const k of [0, 1]) {
      const p = k * 1.9;
      shoulders[k].rotation.x = base.sh[k] + w(0.8, p, 0.12);
      shoulders[k].rotation.z = base.shz[k] + w(0.65, p + 1, 0.08);
      elbows[k].rotation.x = base.el[k] + w(0.9, p + 0.6, 0.14);
      wrists[k].rotation.x = base.wr[k] + w(1.1, p + 1.5, 0.12);
      thighs[k].rotation.x = base.th[k] + w(0.6, p + 0.3, 0.1);
      knees[k].rotation.x = base.kn[k] + w(0.75, p + 1.1, 0.12);
      ankles[k].rotation.x = base.an[k] + w(0.9, p + 2.2, 0.1);
    }
  };
  pose(0);

  return {
    root,
    head,
    update(t: number, _dt: number) {
      // dérive lente, rotation douce (reste de face à ± 0,4 rad)
      body.position.set(Math.sin(t * 0.37) * 0.05, FLOAT_Y + Math.sin(t * 0.6) * 0.06, Math.cos(t * 0.29) * 0.04);
      body.rotation.y = Math.sin(t * 0.22) * 0.4;
      body.rotation.z = Math.sin(t * 0.41 + 1) * 0.04;
      pose(t);
      updateBubbles(t);
      if (laser) {
        const k = 0.5 - 0.5 * Math.cos(t * 0.8);
        laser.position.y = 0.45 + k * 2.2;
        laser.scale.setScalar(1 + Math.sin(t * 6) * 0.015);
      }
    },
    dispose() {
      for (const g of own) g.dispose();
      for (const m of mats) m.dispose();
      bubbles.dispose();
      root.removeFromParent();
    },
  };
}
