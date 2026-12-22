// Chef Gaspard « Julienne » : modèle low-poly généré en code et animations
// procédurales (repos couteau sur l'épaule, marche, garde, taillades, coup de pied,
// coup d'épaule, recul, haussement d'épaules, bandana, coup de torchon).
// Repère : le héros regarde vers +X, le haut est +Y, son côté droit est -Z
// (le côté tourné vers la caméra).

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape, vertexColorMaterial } from './lowpoly';
import { Shadow } from './shadow';
import { EXTRA_ACTIONS } from './moveAnims';
import type { ExtraMove } from '../game/moves';
import { type Key, type Pose, lerpPose, resolveKeys, sampleKeys, solveTwoBone } from './pose';

const C = {
  jacket: '#f3f0e8',
  jacketShade: '#d9d4c8',
  apron: '#1d1c1f',
  pants: '#30313a',
  shoes: '#151515',
  sole: '#3b3b3b',
  skin: '#e0a57c',
  stubble: '#b07f64',
  hair: '#2b1d16',
  bandana: '#c8321f',
  bandanaDark: '#9b2416',
  towel: '#e6dab4',
  towelStripe: '#b8402c',
  scar: '#efc0ab',
  burn: '#a65848',
  blade: '#c9d1d7',
  bladeTop: '#f3f7f9',
  handle: '#231b18',
  steel: '#8e979e',
  eye: '#18100c',
};

type K =
  | 'rootX' | 'rootY' | 'hipsY' | 'lean' | 'twist' | 'side' | 'hipT'
  | 'headP' | 'headY' | 'shrug'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR'
  | 'gx' | 'gy' | 'gz' | 'gRx' | 'gRy' | 'gRz'
  | 'two' | 'lx' | 'ly' | 'lz' | 'lIK' | 'lSh' | 'lElb';

export type HeroAction =
  | 'taille' | 'eclair' | 'pied' | 'epaule' | 'pommeau' | 'brunoise' | 'service'
  | 'hit' | 'shrug' | 'bandana' | 'wipe' | 'ko'
  | ExtraMove;

/** Coupe produite par chaque coup (forme des morceaux de l'ennemi vaincu). */
export const CUT_OF: Record<string, 'tranches' | 'julienne' | 'des'> = {
  taille: 'tranches',
  eclair: 'julienne',
  pied: 'des',
  epaule: 'des',
  pommeau: 'des',
  brunoise: 'des',
  service: 'julienne',
};

/** Apparence liée à l'équipement : couleurs et forme de lame. */
export interface HeroLook {
  bandana: string;
  apron: string;
  blade: string;
  handle: string;
  /** 0 = couteau de chef, 1 = hachoir, 2 = santoku. */
  shape: number;
}

export const DEFAULT_LOOK: HeroLook = { bandana: C.bandana, apron: C.apron, blade: C.blade, handle: C.handle, shape: 0 };

function shadeHex(hex: string, k: number): string {
  const c = Color3.FromHexString(hex);
  return new Color3(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k)).toHexString();
}

// --- Poses de base -----------------------------------------------------------

const REST: Pose<K> = {
  rootX: 0, rootY: 0, hipsY: 0.99, lean: 0.02, twist: 0, side: 0, hipT: 0,
  headP: 0.04, headY: 0.1, shrug: 0,
  hipL: 0.04, kneeL: -0.04, hipR: -0.04, kneeR: -0.02,
  // Couteau sur l'épaule droite, lame vers l'arrière.
  gx: 0.26, gy: 0.6, gz: -0.3, gRx: 0.12, gRy: 0, gRz: 0.95,
  two: 0, lx: 0.05, ly: 0.12, lz: 0.42, lIK: 0, lSh: 0.08, lElb: 0.25,
};

const GUARD: Pose<K> = {
  ...REST,
  hipsY: 0.9, lean: 0.14, twist: 0.12, headP: -0.05, headY: 0,
  hipL: 0.42, kneeL: -0.55, hipR: -0.32, kneeR: -0.35,
  gx: 0.4, gy: 0.4, gz: -0.12, gRx: 0.1, gRy: 0, gRz: -0.75,
  two: 1,
};

interface ActionDef {
  dur: number;
  keys: Key<K>[];
  /** Instants d'impact (normalisés) : plusieurs pour les coups multiples. */
  hits?: number[];
  /** Repart de la garde (combat) ou du repos. */
  from: 'guard' | 'rest';
  /** Reste figé sur la dernière pose jusqu'au prochain `play` ou `stop`. */
  hold?: boolean;
}

const ACTIONS: Record<HeroAction, ActionDef> = {
  // Variantes des coups v2 (src/render/moveAnims.ts).
  ...(EXTRA_ACTIONS as Record<ExtraMove, ActionDef>),
  // Chaque coup : anticipation (armé), frappe accélérée, dépassement, puis une
  // pose de fin « ouverte » d'où le coup suivant peut repartir directement. La
  // première clé est remplacée à l'exécution par la pose courante.
  // Grande taillade en arc, au-dessus de la tête : touche plusieurs ennemis.
  taille: {
    dur: 0.78, from: 'guard', hits: [0.5],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.06, hipsY: 0.93, lean: -0.08, twist: -0.32, gx: 0.02, gy: 0.98, gz: -0.18, gRz: 1.7, headP: -0.08 } },
      { t: 0.38, ease: 'out', p: { rootX: -0.14, hipsY: 0.97, lean: -0.18, twist: -0.5, gx: -0.1, gy: 1.12, gz: -0.18, gRz: 2.2, headP: -0.14 } },
      { t: 0.5, ease: 'in', p: { rootX: 0.27, hipsY: 0.8, lean: 0.42, twist: 0.3, gx: 0.66, gy: 0.22, gz: -0.1, gRz: -2.15, hipL: 0.7, kneeL: -0.7, hipR: -0.5, kneeR: -0.2, headP: 0.15 } },
      { t: 0.63, ease: 'out', p: { rootX: 0.36, hipsY: 0.76, lean: 0.52, twist: 0.58, gx: 0.5, gy: 0.08, gz: 0.08, gRz: -2.75, hipL: 0.75, kneeL: -0.82, hipR: -0.55, kneeR: -0.2, headP: 0.24 } },
      { t: 1, ease: 'io', p: { rootX: 0.2, hipsY: 0.85, lean: 0.26, twist: 0.3, gx: 0.46, gy: 0.28, gz: -0.04, gRz: -1.7, hipL: 0.55, kneeL: -0.65, hipR: -0.4, kneeR: -0.3, headP: 0.04 } },
    ],
  },
  // Coupe éclair façon dégainage, puis pause dramatique.
  eclair: {
    dur: 0.8, from: 'guard', hits: [0.42],
    keys: [
      { t: 0, p: {} },
      { t: 0.22, ease: 'io', p: { rootX: -0.06, hipsY: 0.84, twist: 0.52, lean: 0.18, gx: -0.02, gy: 0.34, gz: 0.22, gRx: 1.35, gRz: 1.7, headY: -0.1 } },
      { t: 0.33, ease: 'out', p: { rootX: -0.14, hipsY: 0.8, twist: 0.7, lean: 0.24, gx: -0.1, gy: 0.28, gz: 0.28, gRx: 1.42, gRz: 2.05, headY: -0.16 } },
      { t: 0.42, ease: 'in', p: { rootX: 0.35, hipsY: 0.86, twist: -0.55, lean: 0.28, gx: 0.55, gy: 0.62, gz: -0.48, gRx: 1.4, gRz: -1.45, hipL: 0.65, kneeL: -0.4, hipR: -0.55, kneeR: -0.1 } },
      { t: 0.53, ease: 'out', p: { rootX: 0.48, hipsY: 0.83, twist: -0.8, lean: 0.33, gx: 0.46, gy: 0.66, gz: -0.58, gRx: 1.4, gRz: -1.95, hipL: 0.72, kneeL: -0.5, hipR: -0.62, kneeR: -0.1, headY: 0.12 } },
      { t: 0.76, ease: 'io', p: { rootX: 0.46, hipsY: 0.85, twist: -0.72, lean: 0.3, gx: 0.47, gy: 0.64, gz: -0.55, gRx: 1.4, gRz: -1.85, hipL: 0.68, kneeL: -0.48, hipR: -0.6, kneeR: -0.12, headY: 0.14 } },
      { t: 1, ease: 'io', p: { rootX: 0.24, twist: -0.22, lean: 0.2, gx: 0.46, gy: 0.46, gz: -0.3, gRx: 0.6, gRz: -1.15, hipL: 0.5, kneeL: -0.55, hipR: -0.4, kneeR: -0.3 } },
    ],
  },
  // Coup de pied de face, jambe droite (côté caméra).
  pied: {
    dur: 0.62, from: 'guard', hits: [0.48],
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { rootX: -0.08, lean: 0.2, hipsY: 0.86, hipR: 0.3, kneeR: -1.1, hipL: 0.3, kneeL: -0.55, gy: 0.46, gx: 0.3 } },
      { t: 0.34, ease: 'out', p: { rootX: -0.06, lean: -0.22, hipR: 1.25, kneeR: -1.85, hipL: 0.06, kneeL: -0.3, hipsY: 0.95, gy: 0.54, gx: 0.2, twist: 0.3 } },
      { t: 0.48, ease: 'in', p: { rootX: 0.22, lean: -0.38, hipR: 1.55, kneeR: -0.06, hipL: 0.05, kneeL: -0.18, hipsY: 0.98, gy: 0.52, gx: 0.14, twist: -0.12 } },
      { t: 0.62, ease: 'out', p: { rootX: 0.3, lean: -0.46, hipR: 1.68, kneeR: 0.02, hipL: -0.02, kneeL: -0.14, hipsY: 0.99, gy: 0.56, gx: 0.08, twist: -0.22 } },
      { t: 0.82, ease: 'io', p: { rootX: 0.24, lean: -0.12, hipR: 0.95, kneeR: -1.35, hipL: 0.2, kneeL: -0.4, hipsY: 0.94, gy: 0.46, gx: 0.28, twist: 0 } },
      { t: 1, ease: 'io', p: { rootX: 0.12, lean: 0.18, hipR: 0.0, kneeR: -0.5, hipL: 0.42, kneeL: -0.6, hipsY: 0.87, gy: 0.4, gx: 0.4 } },
    ],
  },
  // Coup d'épaule : petite charge, l'épaule droite en avant.
  epaule: {
    dur: 0.6, from: 'guard', hits: [0.45],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { rootX: -0.14, twist: 0.45, lean: 0.06, hipsY: 0.85, gx: 0.3 } },
      { t: 0.32, ease: 'out', p: { rootX: -0.24, twist: 0.64, lean: -0.02, hipsY: 0.79, hipL: 0.55, kneeL: -0.85, hipR: -0.2, kneeR: -0.6, gx: 0.26, gy: 0.38 } },
      { t: 0.45, ease: 'in', p: { rootX: 0.62, twist: -0.75, lean: 0.42, hipsY: 0.88, hipL: 0.7, kneeL: -0.5, hipR: -0.6, kneeR: -0.1, gx: 0.2, gy: 0.35, headP: 0.1 } },
      { t: 0.6, ease: 'out', p: { rootX: 0.78, twist: -0.9, lean: 0.52, hipsY: 0.85, hipL: 0.82, kneeL: -0.65, hipR: -0.7, kneeR: -0.05, gx: 0.14, gy: 0.3, headP: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.36, twist: -0.22, lean: 0.2, hipsY: 0.88, hipL: 0.5, kneeL: -0.55, hipR: -0.42, kneeR: -0.3, gx: 0.34, gy: 0.4 } },
    ],
  },
  // KO : il tombe à la renverse, rebondit et reste au sol.
  ko: {
    dur: 1.1, from: 'guard', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.25, ease: 'out', p: { rootX: -0.3, lean: -0.4, headP: -0.4, hipsY: 0.85, gy: 0.8, gx: 0.1 } },
      { t: 0.66, ease: 'in', p: { rootX: -0.72, rootY: -0.66, lean: -1.52, headP: -0.1, hipsY: 0.95, hipL: 1.25, kneeL: -0.55, hipR: 0.95, kneeR: -0.25, gx: 0.5, gy: 0.95, gRz: 1.25, two: 0, lIK: 0, lSh: 2.5 } },
      { t: 0.8, ease: 'out', p: { rootX: -0.76, rootY: -0.52, lean: -1.38, headP: 0.2, hipsY: 0.95, hipL: 1.35, kneeL: -0.7, hipR: 1.05, kneeR: -0.5, gx: 0.45, gy: 0.85, gRz: 1.1, two: 0, lIK: 0, lSh: 2.2 } },
      { t: 1, ease: 'in', p: { rootX: -0.76, rootY: -0.66, lean: -1.5, headP: -0.15, hipsY: 0.95, hipL: 1.1, kneeL: -0.4, hipR: 0.8, kneeR: -0.2, gx: 0.5, gy: 0.95, gRz: 1.3, two: 0, lIK: 0, lSh: 2.5 } },
    ],
  },
  // Coup de pommeau : le manche en avant, dans la figure. Étourdit.
  pommeau: {
    dur: 0.55, from: 'guard', hits: [0.45],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { rootX: -0.08, twist: 0.3, gx: 0.2, gy: 0.72, gz: -0.15, gRz: 0.85, lean: -0.02 } },
      { t: 0.32, ease: 'out', p: { rootX: -0.14, twist: 0.45, gx: 0.06, gy: 0.82, gz: -0.18, gRz: 1.1, lean: -0.12, hipsY: 0.93 } },
      { t: 0.45, ease: 'in', p: { rootX: 0.3, twist: -0.3, lean: 0.3, gx: 0.72, gy: 0.75, gz: -0.12, gRz: 0.95, hipL: 0.6, kneeL: -0.5, hipR: -0.5, kneeR: -0.1, hipsY: 0.87 } },
      { t: 0.6, ease: 'out', p: { rootX: 0.38, twist: -0.45, lean: 0.37, gx: 0.8, gy: 0.68, gz: -0.1, gRz: 0.75, hipL: 0.66, kneeL: -0.6, hipR: -0.55, kneeR: -0.1, hipsY: 0.85, headP: 0.1 } },
      { t: 1, ease: 'io', p: { rootX: 0.18, twist: -0.08, lean: 0.18, gx: 0.48, gy: 0.52, gz: -0.12, gRz: 0.1, hipL: 0.48, kneeL: -0.55, hipR: -0.38, kneeR: -0.3 } },
    ],
  },
  // Brunoise : trois petits coups secs, comme sur la planche, avec rebond.
  brunoise: {
    dur: 0.9, from: 'guard', hits: [0.22, 0.47, 0.72],
    keys: [
      { t: 0, p: {} },
      { t: 0.14, ease: 'io', p: { gx: 0.33, gy: 0.9, gRz: 0.55, lean: 0.06, hipsY: 0.9, twist: -0.1 } },
      { t: 0.22, ease: 'in', p: { rootX: 0.1, gx: 0.6, gy: 0.35, gRz: -1.9, lean: 0.3, hipsY: 0.84, twist: 0.22 } },
      { t: 0.28, ease: 'out', p: { rootX: 0.12, gx: 0.58, gy: 0.3, gRz: -2.15, lean: 0.34, hipsY: 0.82, twist: 0.26 } },
      { t: 0.39, ease: 'io', p: { rootX: 0.12, gx: 0.36, gy: 0.9, gRz: 0.55, lean: 0.08, hipsY: 0.9, twist: -0.1 } },
      { t: 0.47, ease: 'in', p: { rootX: 0.21, gx: 0.62, gy: 0.35, gRz: -1.9, lean: 0.32, hipsY: 0.84, twist: 0.22 } },
      { t: 0.53, ease: 'out', p: { rootX: 0.23, gx: 0.6, gy: 0.3, gRz: -2.15, lean: 0.36, hipsY: 0.82, twist: 0.26 } },
      { t: 0.64, ease: 'io', p: { rootX: 0.22, gx: 0.34, gy: 0.98, gRz: 0.8, lean: 0.02, hipsY: 0.92, twist: -0.18 } },
      { t: 0.72, ease: 'in', p: { rootX: 0.32, gx: 0.66, gy: 0.3, gRz: -2.1, lean: 0.38, hipsY: 0.81, twist: 0.3 } },
      { t: 0.82, ease: 'out', p: { rootX: 0.36, gx: 0.6, gy: 0.2, gRz: -2.45, lean: 0.44, hipsY: 0.78, twist: 0.38, headP: 0.12 } },
      { t: 1, ease: 'io', p: { rootX: 0.2, gx: 0.48, gy: 0.34, gRz: -1.5, lean: 0.24, hipsY: 0.86, twist: 0.24 } },
    ],
  },
  // « Service ! » : tourbillon de lame (deux tours), puis le couteau planté au sol.
  service: {
    dur: 1.9, from: 'guard', hits: [0.3, 0.42, 0.54, 0.86],
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { hipsY: 0.82, twist: 0.85, gx: 0.1, gy: 0.6, gz: 0.3, gRx: 1.4, gRz: 1.6, lean: 0.1 } },
      { t: 0.36, ease: 'in', p: { hipsY: 0.9, twist: -2.4, gx: 0.6, gy: 0.62, gz: -0.4, gRx: 1.4, gRz: -1.5, lean: 0.15 } },
      { t: 0.6, ease: 'lin', p: { hipsY: 0.9, twist: -9.0, gx: 0.6, gy: 0.62, gz: -0.4, gRx: 1.4, gRz: -1.5, lean: 0.15 } },
      { t: 0.74, ease: 'out', p: { rootY: 0.35, hipsY: 0.98, twist: -12.2, gx: 0.15, gy: 1.15, gz: -0.15, gRx: 0.1, gRz: 0.6, lean: -0.18 } },
      { t: 0.86, ease: 'in', p: { rootY: 0, rootX: 0.3, hipsY: 0.7, twist: -12.56, gx: 0.55, gy: 0.25, gz: -0.1, gRx: 0.1, gRz: -2.95, lean: 0.55, hipL: 1.0, kneeL: -1.3, hipR: -0.8, kneeR: -0.6, headP: 0.3 } },
      { t: 0.91, ease: 'out', p: { rootY: 0, rootX: 0.34, hipsY: 0.64, twist: -12.62, gx: 0.57, gy: 0.2, gz: -0.1, gRx: 0.1, gRz: -3.05, lean: 0.64, hipL: 1.08, kneeL: -1.45, hipR: -0.82, kneeR: -0.68, headP: 0.38 } },
      { t: 1, ease: 'io', p: { rootX: 0.3, hipsY: 0.72, twist: -12.56, gx: 0.55, gy: 0.28, gz: -0.1, gRx: 0.1, gRz: -2.8, lean: 0.46, hipL: 0.95, kneeL: -1.2, hipR: -0.75, kneeR: -0.55, headP: -0.2 } },
    ],
  },
  hit: {
    dur: 0.38, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'out', p: { rootX: -0.28, lean: -0.32, headP: -0.38, hipsY: 0.93, twist: -0.12, gy: 0.5 } },
      { t: 0.62, ease: 'io', p: { rootX: -0.14, lean: 0.24, headP: 0.14, hipsY: 0.86, twist: 0.18, gy: 0.36 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Haussement d'épaules blasé après un KO.
  shrug: {
    dur: 1.1, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'out', p: { shrug: 1.2, headP: 0.12, headY: 0.4, lSh: -0.62, lElb: 1.55, lean: -0.06 } },
      { t: 0.45, ease: 'io', p: { shrug: 1, headP: 0.1, headY: 0.35, lSh: -0.55, lElb: 1.5 } },
      { t: 0.65, ease: 'hold', p: { shrug: 1, headP: 0.1, headY: 0.35, lSh: -0.55, lElb: 1.5 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Il resserre son bandana avant un boss.
  bandana: {
    dur: 1.5, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.25, ease: 'out', p: { lIK: 1, lx: -0.2, ly: 1.24, lz: 0.12, headP: 0.25 } },
      { t: 0.45, ease: 'io', p: { lIK: 1, lx: -0.28, ly: 1.18, lz: 0.2, headP: 0.32 } },
      { t: 0.55, ease: 'io', p: { lIK: 1, lx: -0.2, ly: 1.24, lz: 0.12, headP: 0.25 } },
      { t: 0.65, ease: 'io', p: { lIK: 1, lx: -0.28, ly: 1.18, lz: 0.2, headP: 0.32 } },
      { t: 0.8, ease: 'io', p: { headP: -0.1, headY: 0.25 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Coup de torchon sur la lame pendant les temps morts.
  wipe: {
    dur: 2.4, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { gx: 0.32, gy: 0.5, gz: -0.28, gRx: 1.5, gRz: -1.5, headP: 0.3, headY: -0.2, lIK: 1, lx: 0.45, ly: 0.55, lz: -0.12 } },
      { t: 0.45, ease: 'io', p: { gx: 0.32, gy: 0.5, gz: -0.28, gRx: 1.5, gRz: -1.5, headP: 0.3, headY: -0.2, lIK: 1, lx: 1.15, ly: 0.55, lz: -0.12 } },
      { t: 0.55, ease: 'io', p: { gx: 0.32, gy: 0.5, gz: -0.28, gRx: 1.5, gRz: -1.5, headP: 0.3, headY: -0.2, lIK: 1, lx: 0.5, ly: 0.55, lz: -0.12 } },
      { t: 0.8, ease: 'io', p: { gx: 0.32, gy: 0.5, gz: -0.28, gRx: 1.5, gRz: -1.5, headP: 0.3, headY: -0.2, lIK: 1, lx: 1.15, ly: 0.55, lz: -0.12 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
};

const RESOLVED = Object.fromEntries(
  Object.entries(ACTIONS).map(([k, a]) => [k, resolveKeys(a.from === 'guard' ? GUARD : REST, a.keys)]),
) as Record<HeroAction, ReturnType<typeof resolveKeys<K>>>;

type Resolved = ReturnType<typeof resolveKeys<K>>;

/** Décalages entre parties du corps (s) : le torse mène, la tête suit. */
const LEAD_TORSO: K[] = ['rootX', 'lean', 'twist', 'side', 'hipT', 'hipsY'];
const LEAD_LEGS: K[] = ['hipL', 'kneeL', 'hipR', 'kneeR'];
const LAG_HEAD: K[] = ['headP', 'headY', 'shrug'];

/** Durée du retour vers la posture de base quand aucun coup n'enchaîne (s). */
const TAIL = 0.36;

const smooth01 = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

// --- Modèle ------------------------------------------------------------------

function buildTorso(look: HeroLook): Shape {
  const s = new Shape();
  s.cyl(0.7, 0.64, 0.5, 6, { color: C.jacketShade, top: C.jacket, pos: [0, 0.45, 0], scale: [0.72, 1, 1], shade: 0.1 });
  s.rbox(0.37, 0.15, 0.74, 0.075, { color: C.jacket, pos: [0, 0.755, 0] }); // carrure
  s.cyl(0.09, 0.3, 0.36, 6, { color: C.jacket, pos: [0, 0.85, 0] });
  // Veste croisée : deux colonnes de boutons.
  for (const y of [0.62, 0.48, 0.34]) {
    for (const z of [-0.09, 0.1]) s.box(0.03, 0.035, 0.035, { color: '#2a2a2a', pos: [0.235, y, z], shade: 0 });
  }
  s.box(0.02, 0.5, 0.025, { color: C.jacketShade, pos: [0.232, 0.47, 0.01], shade: 0 });
  // Tablier noir noué à la taille.
  s.cyl(0.46, 0.55, 0.64, 6, { color: look.apron, pos: [0.02, -0.01, 0], scale: [0.8, 1, 1.02], shade: 0.3 });
  s.box(0.08, 0.07, 0.06, { color: look.apron, pos: [-0.26, 0.2, 0] });
  s.box(0.03, 0.26, 0.05, { color: look.apron, pos: [-0.28, 0.06, 0.04], rot: [0, 0, 0.15] });
  s.box(0.03, 0.22, 0.05, { color: look.apron, pos: [-0.28, 0.07, -0.05], rot: [0, 0, -0.1] });
  // Torchon sur l'épaule gauche (+Z).
  s.box(0.44, 0.05, 0.2, { color: C.towel, pos: [0, 0.86, 0.3] });
  s.box(0.04, 0.34, 0.19, { color: C.towel, top: C.towel, pos: [0.21, 0.68, 0.3] });
  s.box(0.042, 0.05, 0.195, { color: C.towelStripe, pos: [0.21, 0.6, 0.3], shade: 0 });
  s.box(0.04, 0.26, 0.19, { color: C.towel, pos: [-0.21, 0.72, 0.3] });
  return s;
}

function buildHead(look: HeroLook): Shape {
  const bandanaDark = shadeHex(look.bandana, 0.75);
  const s = new Shape();
  s.cyl(0.16, 0.16, 0.18, 8, { color: C.skin, pos: [0, 0.06, 0] });
  s.rbox(0.3, 0.34, 0.28, 0.1, { color: C.skin, pos: [0.02, 0.28, 0], shade: 0.1 });
  // Barbe de trois jours : mâchoire et menton.
  s.rbox(0.308, 0.145, 0.288, 0.072, { color: C.stubble, top: C.skin, pos: [0.022, 0.182, 0], shade: 0 });
  s.rbox(0.085, 0.1, 0.07, 0.03, { color: C.skin, pos: [0.172, 0.262, 0], rot: [0, 0, -0.12], shade: 0.08 }); // nez
  s.box(0.02, 0.022, 0.1, { color: '#5a3b2e', pos: [0.172, 0.175, 0], rot: [0.08, 0, 0], shade: 0 }); // bouche, pli blasé
  for (const z of [-0.072, 0.072]) {
    s.box(0.012, 0.038, 0.066, { color: '#f4ede4', pos: [0.169, 0.3, z], shade: 0 }); // blanc de l'œil
    s.box(0.012, 0.034, 0.026, { color: C.eye, pos: [0.175, 0.297, z * 0.96], shade: 0 }); // iris
    s.box(0.018, 0.016, 0.072, { color: shadeHex(C.skin, 0.78), pos: [0.173, 0.321, z], shade: 0 }); // paupière lourde
    s.box(0.035, 0.028, 0.102, { color: C.hair, pos: [0.165, 0.347, z], rot: [z > 0 ? 0.18 : -0.18, 0, 0], shade: 0 });
    s.rbox(0.055, 0.09, 0.035, 0.016, { color: C.skin, pos: [0, 0.28, z * 2.1] }); // oreilles
  }
  // Cicatrice au sourcil droit (côté caméra).
  s.box(0.016, 0.13, 0.018, { color: C.scar, pos: [0.184, 0.33, -0.092], rot: [0.35, 0, 0], shade: 0 });
  s.rbox(0.19, 0.24, 0.3, 0.085, { color: C.hair, pos: [-0.075, 0.3, 0] });
  // Bandana rouge noué derrière.
  s.cyl(0.14, 0.33, 0.335, 7, { color: bandanaDark, top: look.bandana, pos: [0.005, 0.42, 0], scale: [1.06, 1, 1.02], shade: 0 });
  s.cyl(0.07, 0.18, 0.33, 7, { color: look.bandana, pos: [0, 0.52, 0], scale: [1.06, 1, 1.02] });
  s.box(0.03, 0.03, 0.03, { color: '#f3e9d8', pos: [0.18, 0.44, -0.08], shade: 0 });
  s.box(0.03, 0.03, 0.03, { color: '#f3e9d8', pos: [0.16, 0.49, 0.06], shade: 0 });
  s.rbox(0.1, 0.1, 0.11, 0.04, { color: look.bandana, pos: [-0.2, 0.41, 0] });
  s.box(0.2, 0.06, 0.07, { color: look.bandana, pos: [-0.28, 0.34, 0.04], rot: [0, 0.2, 0.9] });
  s.box(0.17, 0.05, 0.07, { color: bandanaDark, pos: [-0.27, 0.33, -0.04], rot: [0, -0.2, 1.2] });
  return s;
}

function buildUpperArm(): Shape {
  const s = new Shape();
  s.ball(0.18, { color: C.jacket, pos: [0, -0.03, 0] });
  s.cyl(0.3, 0.175, 0.16, 8, { color: C.jacketShade, top: C.jacket, pos: [0, -0.15, 0] });
  return s;
}

/** `side` : +1 main gauche, -1 main droite (côté du pouce). */
function buildForearm(burn: boolean, side: 1 | -1): Shape {
  const s = new Shape();
  s.cyl(0.075, 0.175, 0.18, 8, { color: C.jacket, pos: [0, -0.02, 0], shade: 0.05 }); // manche retroussée
  s.ball(0.155, { color: C.jacket, pos: [0, 0.01, 0], shade: 0.05 });
  s.cyl(0.26, 0.15, 0.11, 8, { color: C.skin, pos: [0, -0.17, 0], shade: 0.08 });
  // Main : paume, rangée de doigts repliés et pouce.
  s.rbox(0.12, 0.13, 0.12, 0.045, { color: C.skin, pos: [0, -0.34, 0], shade: 0.1 });
  s.rbox(0.07, 0.075, 0.125, 0.032, { color: C.skin, top: shadeHex(C.skin, 1.08), pos: [0.045, -0.375, 0], shade: 0.12 });
  s.rbox(0.055, 0.09, 0.045, 0.022, { color: C.skin, pos: [0.055, -0.325, -0.058 * side], rot: [0, 0, 0.4], shade: 0.08 });
  if (burn) s.box(0.06, 0.1, 0.02, { color: C.burn, pos: [0.01, -0.15, -0.062], shade: 0 });
  return s;
}

function buildThigh(): Shape {
  const s = new Shape();
  s.ball(0.24, { color: C.pants, pos: [0, -0.02, 0] });
  s.cyl(0.47, 0.24, 0.18, 8, { color: C.pants, pos: [0, -0.24, 0], shade: 0.08 });
  return s;
}

function buildShin(): Shape {
  const s = new Shape();
  s.ball(0.19, { color: C.pants, pos: [0, 0, 0] });
  s.cyl(0.42, 0.185, 0.15, 8, { color: C.pants, pos: [0, -0.21, 0] });
  // Chaussure de sécurité : bout arrondi, semelle.
  s.rbox(0.36, 0.15, 0.21, 0.07, { color: C.shoes, top: '#2c2c30', pos: [0.07, -0.458, 0], shade: 0.1 });
  s.rbox(0.385, 0.05, 0.228, 0.022, { color: C.sole, pos: [0.072, -0.535, 0], shade: 0 });
  return s;
}

const BLADE_SHAPES: [number, number][][] = [
  // Couteau de chef XL : dos droit, tranchant courbe vers la pointe (côté +X local).
  [[-0.035, 0.25], [0.26, 0.25], [0.26, 0.95], [0.2, 1.3], [0.09, 1.52], [-0.035, 1.62]],
  // Hachoir : large rectangle, coin arrondi.
  [[-0.035, 0.25], [0.42, 0.25], [0.42, 1.12], [0.34, 1.2], [-0.035, 1.2]],
  // Santoku : pointe en bec, vers le dos.
  [[-0.035, 0.25], [0.28, 0.25], [0.28, 1.0], [0.18, 1.32], [-0.035, 1.48]],
];

function buildKnife(look: HeroLook): Shape {
  const s = new Shape();
  s.cyl(0.42, 0.085, 0.095, 8, { color: look.handle, pos: [0, 0.0, 0], shade: 0.1 });
  s.ball(0.11, { color: C.steel, pos: [0, -0.21, 0], scale: [1, 0.6, 1] }); // pommeau
  for (const y of [-0.1, 0.03, 0.15]) s.box(0.1, 0.02, 0.02, { color: C.steel, pos: [0, y, 0], shade: 0 });
  s.rbox(0.13, 0.055, 0.075, 0.022, { color: C.steel, pos: [0.005, 0.23, 0] }); // mitre
  const pts = BLADE_SHAPES[look.shape] ?? BLADE_SHAPES[0];
  s.extrude(pts, 0.034, { color: look.blade, top: shadeHex(look.blade, 1.12), shade: 0.12 });
  // Biseau du tranchant : il suit le contour, de la garde à la pointe.
  const bevel = shadeHex(look.blade, 1.3);
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const k0 = 0.055;
    const k1 = i + 1 === pts.length - 1 ? 0.012 : 0.055;
    s.extrude([[x0 - k0, y0], [x0, y0], [x1, y1], [x1 - k1 * 0.6, y1 - k1 * 0.6]], 0.04, { color: bevel, shade: 0 });
  }
  return s;
}

/** Tête légèrement agrandie : le visage se lit à la distance de jeu. */
const HEAD_SCALE = 1.16;

// --- Gaspard -----------------------------------------------------------------

export class Hero {
  readonly root: TransformNode;
  readonly mat: StandardMaterial;
  private body: TransformNode;
  private hips: TransformNode;
  private torso: TransformNode;
  private head: TransformNode;
  private legL: TransformNode;
  private legR: TransformNode;
  private kneeL: TransformNode;
  private kneeR: TransformNode;
  private shR: TransformNode;
  private shL: TransformNode;
  private elR: TransformNode;
  private elL: TransformNode;
  private grip: TransformNode;
  private qR = new Quaternion();
  private qL = new Quaternion();
  private qFK = new Quaternion();
  private look: HeroLook = { ...DEFAULT_LOOK };
  private torsoMesh!: Mesh;
  private headMesh!: Mesh;
  private knifeMesh!: Mesh;
  /** Lame : même couleurs par sommet, avec un reflet. */
  private knifeMat: StandardMaterial;
  private shadow: Shadow;

  private t = 0;
  /** 0 = repos (couteau sur l'épaule), 1 = garde de combat. */
  combat = 0;
  /** Vitesse des coups (multiplicateur). */
  rate = 1;
  /** 0 = immobile, 1 = marche. */
  walk = 0;
  private action: HeroAction | null = null;
  private actionT = 0;
  private onHit: ((i: number) => void) | null = null;
  private nextHit = 0;
  private onDone: (() => void) | null = null;
  private flash = 0;

  private pose: Pose<K> = { ...REST };
  private base: Pose<K> = { ...REST };
  private side: Pose<K> = { ...REST };
  /** Clés de l'action en cours, la première étant la pose au moment du lancement. */
  private keys: Resolved = RESOLVED.hit;
  /** Retour en douceur depuis la dernière pose d'une action terminée. */
  private tail: Pose<K> | null = null;
  private tailT = 0;
  private walkPhase = 0;

  constructor(private scene: Scene) {
    this.mat = vertexColorMaterial(scene, 'heroMat');
    this.knifeMat = vertexColorMaterial(scene, 'knifeMat');
    this.knifeMat.specularColor = new Color3(0.55, 0.57, 0.6);
    this.knifeMat.specularPower = 40;
    this.shadow = new Shadow(scene, 1.05);
    const s = scene;
    this.root = new TransformNode('gaspard', s);
    this.body = this.node('body', this.root, 0, 0, 0);
    this.hips = this.node('hips', this.body, 0, 0.99, 0);
    this.legR = this.node('legR', this.hips, 0, 0, -0.14);
    this.legL = this.node('legL', this.hips, 0, 0, 0.14);
    this.kneeR = this.node('kneeR', this.legR, 0, -0.47, 0);
    this.kneeL = this.node('kneeL', this.legL, 0, -0.47, 0);
    this.torso = this.node('torso', this.hips, 0, 0, 0);
    this.head = this.node('head', this.torso, 0.01, 0.86, 0);
    this.shR = this.node('shR', this.torso, 0, 0.74, -0.36);
    this.shL = this.node('shL', this.torso, 0, 0.74, 0.36);
    this.elR = this.node('elR', this.shR, 0, -0.29, 0);
    this.elL = this.node('elL', this.shL, 0, -0.29, 0);
    this.grip = this.node('grip', this.torso, 0, 0, 0);

    this.attach(buildThigh(), this.legR);
    this.attach(buildThigh(), this.legL);
    this.attach(buildShin(), this.kneeR);
    this.attach(buildShin(), this.kneeL);
    this.torsoMesh = this.attach(buildTorso(this.look), this.torso);
    this.headMesh = this.attach(buildHead(this.look), this.head);
    this.headMesh.scaling.setAll(HEAD_SCALE);
    this.attach(buildUpperArm(), this.shR);
    this.attach(buildUpperArm(), this.shL);
    this.attach(buildForearm(true, -1), this.elR);
    this.attach(buildForearm(false, 1), this.elL);
    this.knifeMesh = this.attach(buildKnife(this.look), this.grip);
    this.knifeMesh.material = this.knifeMat;
    this.knifeMesh.position.y = -0.08; // la main droite tient le haut du manche
  }

  private node(name: string, parent: TransformNode, x: number, y: number, z: number): TransformNode {
    const n = new TransformNode(name, this.scene);
    n.parent = parent;
    n.position.set(x, y, z);
    return n;
  }

  private attach(shape: Shape, parent: TransformNode): Mesh {
    const m = shape.mesh(`${parent.name}Mesh`, this.scene, this.mat);
    m.parent = parent;
    return m;
  }

  /** Change l'apparence (équipement) : reconstruit torse, tête et couteau. */
  setLook(look: HeroLook): void {
    const same = JSON.stringify(look) === JSON.stringify(this.look);
    if (same) return;
    this.look = { ...look };
    this.torsoMesh.dispose();
    this.headMesh.dispose();
    this.knifeMesh.dispose();
    this.torsoMesh = this.attach(buildTorso(this.look), this.torso);
    this.headMesh = this.attach(buildHead(this.look), this.head);
    this.headMesh.scaling.setAll(HEAD_SCALE);
    this.knifeMesh = this.attach(buildKnife(this.look), this.grip);
    this.knifeMesh.material = this.knifeMat;
    this.knifeMesh.position.y = -0.08;
  }

  get busy(): boolean {
    return this.action !== null;
  }

  get currentAction(): HeroAction | null {
    return this.action;
  }

  /** Lance une action ; `onHit(i)` est appelé à chaque impact. */
  play(a: HeroAction, onHit?: (i: number) => void, onDone?: () => void): void {
    // Enchaînement direct : l'action part de la pose affichée, sans repasser en garde.
    const from = this.wrapTwist({ ...this.pose });
    const keys = RESOLVED[a];
    this.keys = [{ ...keys[0], p: from }, ...keys.slice(1)];
    this.tail = null;
    this.action = a;
    this.actionT = 0;
    this.nextHit = 0;
    this.onHit = onHit ?? null;
    this.onDone = onDone ?? null;
  }

  /** Durée d'une action (s). */
  static duration(a: HeroAction): number {
    return ACTIONS[a].dur;
  }

  /** Interrompt l'action en cours (fin du KO). */
  stop(): void {
    if (this.action) this.startTail();
    this.action = null;
    this.onHit = null;
    this.onDone = null;
  }

  hurtFlash(): void {
    this.flash = 1;
  }

  /** Ramène les tours complets (tourbillon) à l'angle équivalent le plus proche. */
  private wrapTwist(p: Pose<K>): Pose<K> {
    const d = p.twist - this.base.twist;
    p.twist = this.base.twist + Math.atan2(Math.sin(d), Math.cos(d));
    return p;
  }

  private startTail(): void {
    this.tail = this.wrapTwist({ ...this.pose });
    this.tailT = 0;
  }

  /** Posture de base : repos ↔ garde, respiration et marche. */
  private updateBase(dt: number): void {
    const t = this.t;
    const b = this.base;
    lerpPose(REST, GUARD, smooth01(this.combat), b);
    const w = smooth01(this.walk);
    const still = 1 - w;
    const c = this.combat;

    // Repos : il tapote le dos de la lame.
    const tap = Math.max(0, Math.sin(t * 3.1)) ** 8 * (1 - c) * still;
    b.gy += tap * 0.05;
    b.gRz += tap * 0.12;

    // Respiration, plus ample en garde ; chaque partie a son léger retard.
    const br = Math.sin(t * 2.4);
    b.hipsY += br * (0.008 + 0.01 * c) * still;
    b.lean += br * 0.022 * c * still;
    b.headP -= Math.sin(t * 2.4 - 0.5) * 0.02 * still;
    b.gy += Math.sin(t * 2.4 - 0.9) * (0.008 + 0.018 * c) * still;
    b.gRz += Math.sin(t * 2.4 - 1.3) * 0.035 * c * still;
    b.twist += Math.sin(t * 1.2) * 0.035 * c * still;
    b.shrug += (br + 1) * 0.07 * still;

    if (w <= 0.001) {
      this.walkPhase = 0;
      return;
    }
    // Marche : balancier des hanches, rebond, épaules en contre-rotation.
    this.walkPhase += dt * 8.4;
    const ph = this.walkPhase;
    const sw = Math.sin(ph);
    const co = Math.cos(ph);
    b.hipL += sw * 0.58 * w;
    b.hipR -= sw * 0.58 * w;
    b.kneeL -= (Math.max(0, co) ** 2 * 0.95 + Math.max(0, -co) * 0.12) * w;
    b.kneeR -= (Math.max(0, -co) ** 2 * 0.95 + Math.max(0, co) * 0.12) * w;
    b.hipsY += (-Math.cos(ph * 2) * 0.032 - 0.012) * w;
    b.lean += (0.07 + Math.cos(ph * 2 - 0.7) * 0.025) * w;
    b.hipT += sw * 0.14 * w;
    b.twist -= sw * 0.17 * w;
    b.side += co * 0.055 * w;
    b.headP -= Math.cos(ph * 2 - 1.1) * 0.035 * w;
    b.lSh -= Math.sin(ph - 0.25) * 0.55 * w * (1 - c);
    b.lElb += (0.25 + Math.max(0, -sw) * 0.3) * w * (1 - c);
    b.gy -= Math.cos(ph * 2 - 0.9) * 0.028 * w;
    b.gRz += Math.sin(ph * 2 - 1.2) * 0.06 * w;
  }

  update(dt: number): void {
    this.t += dt;
    this.updateBase(dt);

    // Action ponctuelle : elle remplace la base, en partant de la pose courante.
    if (this.action) {
      const def = ACTIONS[this.action];
      const speed = def.hits ? this.rate : 1;
      this.actionT += (dt * speed) / def.dur;
      const at = Math.min(1, this.actionT);
      const p = this.pose;
      sampleKeys(this.keys, at, p);
      // Les décalages s'installent progressivement pour ne pas sauter au départ.
      const ramp = smooth01(at / 0.3) * (1 - smooth01((at - 0.8) / 0.2));
      const offset = (sec: number, names: K[]) => {
        sampleKeys(this.keys, Math.min(1, Math.max(0, at + (sec / def.dur) * ramp)), this.side);
        for (const k of names) p[k] = this.side[k];
      };
      offset(0.035, LEAD_TORSO);
      offset(0.018, LEAD_LEGS);
      offset(-0.06, LAG_HEAD);
      while (def.hits && this.nextHit < def.hits.length && at >= def.hits[this.nextHit]) {
        const i = this.nextHit++;
        this.onHit?.(i);
      }
      this.apply(p);
      if (this.actionT >= 1 && def.hold) {
        this.actionT = 1;
      } else if (this.actionT >= 1) {
        const done = this.onDone;
        this.startTail();
        this.action = null;
        this.onDone = null;
        done?.();
      }
    } else if (this.tail) {
      this.tailT += (dt * this.rate) / TAIL;
      lerpPose(this.tail, this.base, smooth01(this.tailT), this.pose);
      if (this.tailT >= 1) this.tail = null;
      this.apply(this.pose);
    } else {
      Object.assign(this.pose, this.base);
      this.apply(this.pose);
    }

    // Flash blanc à l'impact reçu.
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 6);
    }
    this.mat.emissiveColor.set(this.flash * 0.8, this.flash * 0.5, this.flash * 0.45);
    this.knifeMat.emissiveColor.copyFrom(this.mat.emissiveColor);

    this.body.computeWorldMatrix(true);
    const at = this.body.getAbsolutePosition();
    const down = Math.min(1, Math.max(0, -this.pose.lean - 0.5));
    this.shadow.place(at.x, at.z, Math.max(0, this.pose.rootY), 1 + down * 0.8);
  }

  private apply(p: Pose<K>): void {
    this.body.position.set(p.rootX, p.rootY, 0);
    this.hips.position.y = p.hipsY;
    this.hips.position.z = p.side * 0.3;
    this.hips.rotation.y = p.hipT;
    this.torso.rotation.set(p.side, p.twist - p.hipT, -p.lean);
    this.head.rotation.set(-p.side * 0.7, p.headY - p.twist * 0.5, -p.headP);
    this.legL.rotation.set(-0.05, 0, p.hipL);
    this.legR.rotation.set(0.05, 0, p.hipR);
    this.kneeL.rotation.z = p.kneeL;
    this.kneeR.rotation.z = p.kneeR;
    this.shR.position.y = 0.74 + p.shrug * 0.07;
    this.shL.position.y = 0.74 + p.shrug * 0.07;

    // Couteau : position et orientation de la poignée (espace du torse).
    this.grip.position.set(p.gx, p.gy, p.gz);
    this.grip.rotation.set(p.gRx, p.gRy, p.gRz);
    this.grip.computeWorldMatrix(true);

    // Bras droit : la main suit toujours le haut du manche.
    const gm = this.grip.getWorldMatrix();
    const torsoInv = this.torso.computeWorldMatrix(true).clone().invert();
    const toTorso = (lx: number, ly: number, lz: number) =>
      Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(lx, ly, lz), gm), torsoInv);
    const rHand = toTorso(0, 0, 0);
    solveTwoBone(this.shR, this.elR, rHand, new Vector3(-0.4, -1, -0.7), 0.29, 0.34, this.qR);

    // Bras gauche : sur le manche (deux mains), sur une cible libre, ou au repos.
    const ik = Math.max(p.two, p.lIK);
    if (ik > 0.01) {
      const free = new Vector3(p.lx, p.ly, p.lz);
      const onGrip = toTorso(0, -0.2, 0);
      const target = Vector3.Lerp(free, onGrip, p.two / Math.max(ik, 1e-4) > 1 ? 1 : p.two / Math.max(ik, 1e-4));
      const beta = solveTwoBone(this.shL, this.elL, target, new Vector3(-0.4, -1, 0.7), 0.29, 0.34, this.qL);
      if (ik < 1) {
        Quaternion.FromEulerAnglesToRef(0, 0, p.lSh, this.qFK);
        Quaternion.SlerpToRef(this.qFK, this.qL, ik, this.qL);
        this.shL.rotationQuaternion = this.qL;
        this.elL.rotation.z = p.lElb + (beta - p.lElb) * ik;
      }
    } else {
      Quaternion.FromEulerAnglesToRef(0.08, 0, p.lSh, this.qL);
      this.shL.rotationQuaternion = this.qL;
      this.elL.rotation.z = p.lElb;
    }
  }
}
