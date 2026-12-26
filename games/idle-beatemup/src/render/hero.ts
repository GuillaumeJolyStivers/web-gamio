// Chef Gaspard « Julienne » : modèle low-poly généré en code et animations
// procédurales (repos couteau sur l'épaule, marche, garde, taillades, coup de pied,
// coup d'épaule, recul, haussement d'épaules, bandana, coup de torchon).
// Repère : le héros regarde vers +X, le haut est +Y, son côté droit est -Z
// (le côté tourné vers la caméra).

import type { Scene } from '@babylonjs/core/scene';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { materiauHeros, preparer } from './hero-matiere';
import { Shadow } from './shadow';
import { EXTRA_ACTIONS } from './moveAnims';
import { SABRE_ACTIONS } from './moveAnims-sabre';
import type { SabreMove } from '../game/moves-sabre';
import { LELE_ACTIONS } from './moveAnims-lele';
import { AttitudeProps } from './attitude-props';
import type { LeleMove } from '../game/moves-lele';
import { ATTITUDE_ACTIONS, type AttitudeAction } from './attitudes';
import { BUILDERS, type HeroLook, type Part } from './wardrobe';
import type { ExtraMove } from '../game/moves';
import { type Key, type Pose, lerpPose, resolveKeys, sampleKeys, solveTwoBone } from './pose';

type K =
  | 'rootX' | 'rootY' | 'hipsY' | 'lean' | 'twist' | 'side' | 'hipT'
  | 'headP' | 'headY' | 'shrug'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR'
  | 'gx' | 'gy' | 'gz' | 'gRx' | 'gRy' | 'gRz'
  | 'two' | 'lx' | 'ly' | 'lz' | 'lIK' | 'lSh' | 'lElb';

export type HeroAction =
  | 'taille' | 'eclair' | 'pied' | 'epaule' | 'pommeau' | 'brunoise' | 'service'
  | 'hit' | 'shrug' | 'bandana' | 'wipe' | 'ko'
  | ExtraMove
  | SabreMove
  | LeleMove
  | AttitudeAction;

export type { HeroLook };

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

/** Gaspard d'origine : les pièces non précisées sont celles du départ. */
export const DEFAULT_LOOK: HeroLook = { bandana: '#c8321f', apron: '#1d1c1f', blade: '#c9d1d7', handle: '#231b18', shape: 0 };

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
  // École du sabre (src/render/moveAnims-sabre.ts).
  ...(SABRE_ACTIONS as Record<SabreMove, ActionDef>),
  // École du lélé (src/render/moveAnims-lele.ts).
  ...(LELE_ACTIONS as Record<LeleMove, ActionDef>),
  // Attitudes du Vestiaire (src/render/attitudes.ts).
  ...(ATTITUDE_ACTIONS as Record<AttitudeAction, ActionDef>),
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

// Les pièces sont modelées dans wardrobe*.ts ; ici, seulement le squelette.

/** Tête légèrement agrandie : le visage se lit à la distance de jeu. */
const HEAD_SCALE = 1.19;

/** Centre et rayon de dégagement de la tête, dans le repère du torse. */
const HEAD_Y = 1.22;
const HEAD_R = 0.25;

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
  private handR: TransformNode;
  private handL: TransformNode;
  private apronR: TransformNode;
  private apronL: TransformNode;
  private qR = new Quaternion();
  private qL = new Quaternion();
  private qFK = new Quaternion();
  private qHandR = new Quaternion();
  private qHandL = new Quaternion();
  private qGrip = new Quaternion();
  private look: HeroLook = { ...DEFAULT_LOOK };
  /** Un maillage par partie du corps, reconstruit quand l'apparence change. */
  private meshes = new Map<Part, Mesh>();
  private joints!: Record<Part, TransformNode>;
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
  /** Objets tenus le temps d'une attitude (lélé planté, noix de coco). */
  private attitudeProps: AttitudeProps | null = null;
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
    this.mat = materiauHeros(scene, 'heroMat');
    this.shadow = new Shadow(scene, 1.05);
    const s = scene;
    this.root = new TransformNode('gaspard', s);
    this.body = this.node('body', this.root, 0, 0, 0);
    this.hips = this.node('hips', this.body, 0, 0.99, 0);
    this.legR = this.node('legR', this.hips, 0, 0, -0.14);
    this.legL = this.node('legL', this.hips, 0, 0, 0.14);
    this.kneeR = this.node('kneeR', this.legR, 0, -0.47, 0);
    this.kneeL = this.node('kneeL', this.legL, 0, -0.47, 0);
    // Le tablier pend à la hanche, au même pivot que les cuisses.
    this.apronR = this.node('apronR', this.hips, 0, 0, -0.14);
    this.apronL = this.node('apronL', this.hips, 0, 0, 0.14);
    this.torso = this.node('torso', this.hips, 0, 0, 0);
    this.head = this.node('head', this.torso, 0.01, 0.86, 0);
    this.shR = this.node('shR', this.torso, 0, 0.74, -0.36);
    this.shL = this.node('shL', this.torso, 0, 0.74, 0.36);
    this.elR = this.node('elR', this.shR, 0, -0.29, 0);
    this.elL = this.node('elL', this.shL, 0, -0.29, 0);
    this.grip = this.node('grip', this.torso, 0, 0, 0);
    // Les mains sont au bout des avant-bras, mais orientées d'après ce qu'elles tiennent.
    this.handR = this.node('handR', this.elR, 0, -0.34, 0);
    this.handL = this.node('handL', this.elL, 0, -0.34, 0);

    this.joints = {
      thighR: this.legR, thighL: this.legL, apronR: this.apronR, apronL: this.apronL, shinR: this.kneeR, shinL: this.kneeL,
      torso: this.torso, head: this.head, armR: this.shR, armL: this.shL,
      foreR: this.elR, foreL: this.elL, handR: this.handR, handL: this.handL, knife: this.grip,
    };
    this.dress();
  }

  private node(name: string, parent: TransformNode, x: number, y: number, z: number): TransformNode {
    const n = new TransformNode(name, this.scene);
    n.parent = parent;
    n.position.set(x, y, z);
    return n;
  }

  /** (Re)construit tous les maillages selon `look`, en libérant les précédents. */
  private dress(): void {
    for (const part of Object.keys(this.joints) as Part[]) {
      this.meshes.get(part)?.dispose();
      this.meshes.delete(part);
      const parent = this.joints[part];
      const shape = BUILDERS[part](this.look);
      // Sans tablier ni pan de manteau, rien à dessiner.
      if (shape.empty) continue;
      const m = preparer(shape.mesh(`${part}Mesh`, this.scene, this.mat));
      m.parent = parent;
      if (part === 'head') m.scaling.setAll(HEAD_SCALE);
      if (part === 'knife') m.position.y = -0.08; // la main droite tient le haut du manche
      this.meshes.set(part, m);
    }
  }

  /** Change l'apparence (équipement ou Vestiaire). */
  setLook(look: HeroLook): void {
    if (JSON.stringify(look) === JSON.stringify(this.look)) return;
    this.look = { ...look };
    this.dress();
  }

  /** Point visé par l'aperçu : milieu de la tête, du buste ou de la lame (monde). */
  anchor(part: 'head' | 'torso' | 'knife'): Vector3 {
    const m = this.meshes.get(part)!;
    // Tête : hauteur fixe au-dessus du cou, pour qu'une toque ne décale pas le cadre.
    if (part === 'head') return Vector3.TransformCoordinates(new Vector3(0, 0.37, 0), m.computeWorldMatrix(true));
    m.computeWorldMatrix(true);
    return m.getBoundingInfo().boundingBox.centerWorld.clone();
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
    (this.attitudeProps ??= new AttitudeProps(this.scene)).update(this.action, this.actionT, { main: this.handL, torse: this.torso, lame: () => this.meshes.get('knife') });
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
    this.apronL.rotation.set(-0.05, 0, Math.max(0, p.hipL));
    this.apronR.rotation.set(0.05, 0, Math.max(0, p.hipR));
    this.shR.position.y = 0.74 + p.shrug * 0.07;
    this.shL.position.y = 0.74 + p.shrug * 0.07;

    // Couteau : position et orientation de la poignée (espace du torse).
    this.grip.position.set(p.gx, p.gy, p.gz);
    Quaternion.FromEulerAnglesToRef(p.gRx, p.gRy, p.gRz, this.qGrip);
    this.clearHead(p);
    this.grip.rotationQuaternion = this.qGrip;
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

    // Poignets : les poings se ferment autour du manche.
    const manche = new Vector3(0, 1, 0).applyRotationQuaternion(this.qGrip);
    this.orientHand(this.handR, this.qHandR, this.shR, this.elR, manche, 1);
    this.orientHand(this.handL, this.qHandL, this.shL, this.elL, manche, Math.min(1, Math.max(0, p.two)));
  }

  /**
   * Quand la lame ou les mains passeraient dans la tête (armés au-dessus du crâne),
   * on écarte un peu la poignée côté caméra et on incline la lame. L'effet est
   * continu : pas de saut entre deux images, et les deux mains restent sur le manche.
   */
  private clearHead(p: Pose<K>): void {
    const axe = new Vector3(0, 1, 0).applyRotationQuaternion(this.qGrip);
    let need = 0;
    let along = 0.5;
    for (let i = 0; i <= 14; i++) {
      // Du bas du manche à la pointe (repère de la poignée).
      const t = -0.15 + i * 0.11;
      const x = p.gx + axe.x * t;
      const y = p.gy + axe.y * t;
      const z = p.gz + axe.z * t;
      const d = Math.hypot(x - 0.02, (y - HEAD_Y) * 0.85);
      // Au-delà de l'oreille opposée, la lame est passée de l'autre côté : on laisse.
      const n = smooth01((HEAD_R - d) / 0.12) * Math.max(0, z + HEAD_R) * smooth01((0.34 - z) / 0.2);
      if (n > need) {
        need = n;
        along = Math.max(0.35, t);
      }
    }
    if (need <= 0) return;
    const shift = Math.min(0.1, need);
    this.grip.position.z -= shift;
    const tilt = Math.min(0.42, (need - shift) / along);
    Quaternion.RotationAxis(new Vector3(1, 0, 0), -tilt * Math.sign(axe.y || 1)).multiplyToRef(this.qGrip, this.qGrip);
  }

  /**
   * Oriente une main : son axe de prise suit le manche (`tenue` = 1) ou reste celui
   * d'un poing libre, pouce devant (0). Le poignet arrive toujours de l'avant-bras.
   */
  private orientHand(hand: TransformNode, q: Quaternion, sh: TransformNode, el: TransformNode, manche: Vector3, tenue: number): void {
    const bras = sh.rotationQuaternion!.multiply(Quaternion.RotationAxis(new Vector3(0, 0, 1), el.rotation.z));
    const axe = manche.applyRotationQuaternion(Quaternion.Inverse(bras));
    Vector3.LerpToRef(new Vector3(1, 0, 0), axe, tenue, axe);
    if (axe.lengthSquared() < 1e-4) axe.set(1, 0, 0);
    axe.normalize();
    // Direction de l'avant-bras, ramenée à angle droit du manche.
    const x = new Vector3(0, -1, 0).addInPlace(axe.scale(axe.y));
    if (x.lengthSquared() < 1e-4) x.set(1, 0, 0).subtractInPlace(axe.scale(axe.x));
    x.normalize();
    Quaternion.RotationQuaternionFromAxisToRef(x, axe, Vector3.Cross(x, axe), q);
    hand.rotationQuaternion = q;
  }
}
