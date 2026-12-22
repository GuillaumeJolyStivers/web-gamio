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
import { type Key, type Pose, lerpPose, resolveKeys, sampleKeys, solveTwoBone } from './pose';

const C = {
  jacket: '#f3f0e8',
  jacketShade: '#d9d4c8',
  apron: '#1d1c1f',
  pants: '#30313a',
  shoes: '#151515',
  sole: '#3b3b3b',
  skin: '#c98d68',
  stubble: '#8c6550',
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
  | 'rootX' | 'rootY' | 'hipsY' | 'lean' | 'twist' | 'side'
  | 'headP' | 'headY' | 'shrug'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR'
  | 'gx' | 'gy' | 'gz' | 'gRx' | 'gRy' | 'gRz'
  | 'two' | 'lx' | 'ly' | 'lz' | 'lIK' | 'lSh' | 'lElb';

export type HeroAction =
  | 'taille' | 'eclair' | 'pied' | 'epaule' | 'pommeau' | 'brunoise' | 'service'
  | 'hit' | 'shrug' | 'bandana' | 'wipe' | 'ko';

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
  rootX: 0, rootY: 0, hipsY: 0.99, lean: 0.02, twist: 0, side: 0,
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
  // Grande taillade en arc, au-dessus de la tête : touche plusieurs ennemis.
  taille: {
    dur: 0.78, from: 'guard', hits: [0.5],
    keys: [
      { t: 0, p: {} },
      { t: 0.36, ease: 'out', p: { hipsY: 0.96, lean: -0.12, twist: -0.35, gx: -0.08, gy: 1.08, gz: -0.18, gRz: 2.0, headP: -0.12 } },
      { t: 0.5, ease: 'in', p: { rootX: 0.25, hipsY: 0.8, lean: 0.42, twist: 0.3, gx: 0.66, gy: 0.22, gz: -0.1, gRz: -2.25, hipL: 0.7, kneeL: -0.7, hipR: -0.5, kneeR: -0.2, headP: 0.15 } },
      { t: 0.72, ease: 'hold', p: { rootX: 0.25, hipsY: 0.8, lean: 0.42, twist: 0.3, gx: 0.66, gy: 0.22, gz: -0.1, gRz: -2.25, hipL: 0.7, kneeL: -0.7, hipR: -0.5, kneeR: -0.2, headP: 0.15 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Coupe éclair façon dégainage, puis pause dramatique.
  eclair: {
    dur: 0.8, from: 'guard', hits: [0.42],
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'out', p: { hipsY: 0.84, twist: 0.55, lean: 0.2, gx: -0.05, gy: 0.3, gz: 0.25, gRx: 1.4, gRz: 1.9, headY: -0.1 } },
      { t: 0.42, ease: 'in', p: { rootX: 0.35, hipsY: 0.86, twist: -0.55, lean: 0.28, gx: 0.55, gy: 0.62, gz: -0.48, gRx: 1.4, gRz: -1.5, hipL: 0.65, kneeL: -0.4, hipR: -0.55, kneeR: -0.1 } },
      { t: 0.78, ease: 'hold', p: { rootX: 0.35, hipsY: 0.86, twist: -0.55, lean: 0.28, gx: 0.55, gy: 0.62, gz: -0.48, gRx: 1.4, gRz: -1.5, hipL: 0.65, kneeL: -0.4, hipR: -0.55, kneeR: -0.1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Coup de pied de face, jambe droite (côté caméra).
  pied: {
    dur: 0.62, from: 'guard', hits: [0.48],
    keys: [
      { t: 0, p: {} },
      { t: 0.32, ease: 'out', p: { lean: -0.22, hipR: 1.25, kneeR: -1.7, hipL: 0.1, kneeL: -0.25, hipsY: 0.95, gy: 0.5, gx: 0.2 } },
      { t: 0.48, ease: 'in', p: { rootX: 0.2, lean: -0.38, hipR: 1.5, kneeR: -0.1, hipL: 0.05, kneeL: -0.2, hipsY: 0.97, gy: 0.52, gx: 0.15 } },
      { t: 0.7, ease: 'hold', p: { rootX: 0.2, lean: -0.38, hipR: 1.5, kneeR: -0.1, hipL: 0.05, kneeL: -0.2, hipsY: 0.97, gy: 0.52, gx: 0.15 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Coup d'épaule : petite charge, l'épaule droite en avant.
  epaule: {
    dur: 0.6, from: 'guard', hits: [0.45],
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'out', p: { rootX: -0.15, twist: 0.5, lean: 0.1, hipsY: 0.86 } },
      { t: 0.45, ease: 'in', p: { rootX: 0.6, twist: -0.75, lean: 0.4, hipsY: 0.88, hipL: 0.7, kneeL: -0.5, hipR: -0.6, kneeR: -0.1, gx: 0.2, gy: 0.35 } },
      { t: 0.65, ease: 'hold', p: { rootX: 0.6, twist: -0.75, lean: 0.4, hipsY: 0.88, hipL: 0.7, kneeL: -0.5, hipR: -0.6, kneeR: -0.1, gx: 0.2, gy: 0.35 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // KO : il tombe à la renverse et reste au sol.
  ko: {
    dur: 1.1, from: 'guard', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.25, ease: 'out', p: { rootX: -0.3, lean: -0.4, headP: -0.4, hipsY: 0.85, gy: 0.8, gx: 0.1 } },
      { t: 0.7, ease: 'in', p: { rootX: -0.7, rootY: -0.62, lean: -1.45, headP: -0.2, hipsY: 0.95, hipL: 1.2, kneeL: -0.6, hipR: 0.9, kneeR: -0.3, gx: 0.5, gy: 0.9, gRz: 1.2, two: 0, lIK: 0, lSh: 2.4 } },
      { t: 1, ease: 'out', p: { rootX: -0.75, rootY: -0.66, lean: -1.5, headP: -0.1, hipsY: 0.95, hipL: 1.1, kneeL: -0.4, hipR: 0.8, kneeR: -0.2, gx: 0.5, gy: 0.95, gRz: 1.3, two: 0, lIK: 0, lSh: 2.5 } },
    ],
  },
  // Coup de pommeau : le manche en avant, dans la figure. Étourdit.
  pommeau: {
    dur: 0.55, from: 'guard', hits: [0.45],
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'out', p: { rootX: -0.1, twist: 0.3, gx: 0.15, gy: 0.75, gz: -0.15, gRz: 0.95, lean: -0.05 } },
      { t: 0.45, ease: 'in', p: { rootX: 0.3, twist: -0.3, lean: 0.3, gx: 0.72, gy: 0.75, gz: -0.12, gRz: 0.95, hipL: 0.6, kneeL: -0.5, hipR: -0.5, kneeR: -0.1 } },
      { t: 0.7, ease: 'hold', p: { rootX: 0.3, twist: -0.3, lean: 0.3, gx: 0.72, gy: 0.75, gz: -0.12, gRz: 0.95, hipL: 0.6, kneeL: -0.5, hipR: -0.5, kneeR: -0.1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Brunoise : trois petits coups secs, comme sur la planche.
  brunoise: {
    dur: 0.9, from: 'guard', hits: [0.22, 0.47, 0.72],
    keys: [
      { t: 0, p: {} },
      { t: 0.12, ease: 'out', p: { gx: 0.35, gy: 0.85, gRz: 0.4, lean: 0.1, hipsY: 0.86 } },
      { t: 0.22, ease: 'in', p: { rootX: 0.1, gx: 0.6, gy: 0.35, gRz: -1.9, lean: 0.3, hipsY: 0.84 } },
      { t: 0.36, ease: 'out', p: { rootX: 0.1, gx: 0.38, gy: 0.85, gRz: 0.4, lean: 0.12, hipsY: 0.86 } },
      { t: 0.47, ease: 'in', p: { rootX: 0.2, gx: 0.62, gy: 0.35, gRz: -1.9, lean: 0.32, hipsY: 0.84 } },
      { t: 0.61, ease: 'out', p: { rootX: 0.2, gx: 0.4, gy: 0.85, gRz: 0.4, lean: 0.12, hipsY: 0.86 } },
      { t: 0.72, ease: 'in', p: { rootX: 0.3, gx: 0.66, gy: 0.3, gRz: -2.1, lean: 0.36, hipsY: 0.82 } },
      { t: 0.85, ease: 'hold', p: { rootX: 0.3, gx: 0.66, gy: 0.3, gRz: -2.1, lean: 0.36, hipsY: 0.82 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // « Service ! » : tourbillon de lame (deux tours), puis le couteau planté au sol.
  service: {
    dur: 1.9, from: 'guard', hits: [0.3, 0.42, 0.54, 0.86],
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'out', p: { hipsY: 0.84, twist: 0.8, gx: 0.1, gy: 0.6, gz: 0.3, gRx: 1.4, gRz: 1.6, lean: 0.1 } },
      { t: 0.36, ease: 'lin', p: { hipsY: 0.9, twist: -2.4, gx: 0.6, gy: 0.62, gz: -0.4, gRx: 1.4, gRz: -1.5, lean: 0.15 } },
      { t: 0.6, ease: 'lin', p: { hipsY: 0.9, twist: -9.0, gx: 0.6, gy: 0.62, gz: -0.4, gRx: 1.4, gRz: -1.5, lean: 0.15 } },
      { t: 0.72, ease: 'out', p: { rootY: 0.35, hipsY: 0.98, twist: -12.2, gx: 0.15, gy: 1.15, gz: -0.15, gRx: 0.1, gRz: 0.6, lean: -0.15 } },
      { t: 0.86, ease: 'in', p: { rootY: 0, rootX: 0.3, hipsY: 0.7, twist: -12.56, gx: 0.55, gy: 0.25, gz: -0.1, gRx: 0.1, gRz: -2.95, lean: 0.55, hipL: 1.0, kneeL: -1.3, hipR: -0.8, kneeR: -0.6, headP: 0.3 } },
      { t: 0.97, ease: 'hold', p: { rootY: 0, rootX: 0.3, hipsY: 0.7, twist: -12.56, gx: 0.55, gy: 0.25, gz: -0.1, gRx: 0.1, gRz: -2.95, lean: 0.55, hipL: 1.0, kneeL: -1.3, hipR: -0.8, kneeR: -0.6, headP: -0.2 } },
      { t: 1, ease: 'io', p: { twist: -12.56 } },
    ],
  },
  hit: {
    dur: 0.38, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.25, ease: 'out', p: { rootX: -0.28, lean: -0.32, headP: -0.35, hipsY: 0.93 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Haussement d'épaules blasé après un KO.
  shrug: {
    dur: 1.1, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'out', p: { shrug: 1, headP: 0.1, headY: 0.35, lSh: -0.55, lElb: 1.5 } },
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

// --- Modèle ------------------------------------------------------------------

function buildTorso(look: HeroLook): Shape {
  const s = new Shape();
  s.cyl(0.7, 0.64, 0.5, 6, { color: C.jacketShade, top: C.jacket, pos: [0, 0.45, 0], scale: [0.72, 1, 1], shade: 0.1 });
  s.box(0.36, 0.14, 0.8, { color: C.jacket, pos: [0, 0.76, 0] });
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
  s.cyl(0.16, 0.16, 0.18, 6, { color: C.skin, pos: [0, 0.06, 0] });
  s.box(0.3, 0.34, 0.28, { color: C.skin, pos: [0.02, 0.28, 0], shade: 0.1 });
  s.box(0.31, 0.13, 0.29, { color: C.stubble, top: C.skin, pos: [0.025, 0.17, 0], shade: 0 }); // barbe de trois jours
  s.box(0.08, 0.1, 0.07, { color: C.skin, pos: [0.19, 0.27, 0], rot: [0, 0, -0.15] });
  s.box(0.04, 0.025, 0.1, { color: '#5a3b2e', pos: [0.17, 0.17, 0], shade: 0 }); // bouche, pli blasé
  for (const z of [-0.075, 0.075]) {
    s.box(0.02, 0.022, 0.06, { color: C.eye, pos: [0.173, 0.3, z], shade: 0 }); // paupières lourdes
    s.box(0.035, 0.03, 0.1, { color: C.hair, pos: [0.168, 0.335, z], rot: [z > 0 ? 0.18 : -0.18, 0, 0], shade: 0 });
    s.box(0.05, 0.09, 0.035, { color: C.skin, pos: [0, 0.28, z * 2.05] });
  }
  // Cicatrice au sourcil droit (côté caméra).
  s.box(0.02, 0.12, 0.022, { color: C.scar, pos: [0.176, 0.32, -0.085], rot: [0.35, 0, 0], shade: 0 });
  s.box(0.17, 0.22, 0.3, { color: C.hair, pos: [-0.08, 0.3, 0] });
  // Bandana rouge noué derrière.
  s.cyl(0.14, 0.33, 0.335, 7, { color: bandanaDark, top: look.bandana, pos: [0.005, 0.42, 0], scale: [1.06, 1, 1.02], shade: 0 });
  s.cyl(0.07, 0.18, 0.33, 7, { color: look.bandana, pos: [0, 0.52, 0], scale: [1.06, 1, 1.02] });
  s.box(0.03, 0.03, 0.03, { color: '#f3e9d8', pos: [0.18, 0.44, -0.08], shade: 0 });
  s.box(0.03, 0.03, 0.03, { color: '#f3e9d8', pos: [0.16, 0.49, 0.06], shade: 0 });
  s.box(0.1, 0.1, 0.11, { color: look.bandana, pos: [-0.2, 0.41, 0] });
  s.box(0.2, 0.06, 0.07, { color: look.bandana, pos: [-0.28, 0.34, 0.04], rot: [0, 0.2, 0.9] });
  s.box(0.17, 0.05, 0.07, { color: bandanaDark, pos: [-0.27, 0.33, -0.04], rot: [0, -0.2, 1.2] });
  return s;
}

function buildUpperArm(): Shape {
  const s = new Shape();
  s.ball(0.24, { color: C.jacket, pos: [0, -0.03, 0] });
  s.cyl(0.3, 0.21, 0.18, 6, { color: C.jacketShade, top: C.jacket, pos: [0, -0.15, 0] });
  return s;
}

function buildForearm(burn: boolean): Shape {
  const s = new Shape();
  s.cyl(0.09, 0.2, 0.2, 6, { color: C.jacket, pos: [0, -0.02, 0], shade: 0.05 }); // manche retroussée
  s.cyl(0.26, 0.15, 0.12, 6, { color: C.skin, pos: [0, -0.17, 0] });
  s.box(0.13, 0.13, 0.13, { color: C.skin, pos: [0, -0.34, 0], shade: 0.1 });
  if (burn) s.box(0.06, 0.1, 0.02, { color: C.burn, pos: [0.01, -0.15, -0.066], shade: 0 });
  return s;
}

function buildThigh(): Shape {
  return new Shape().cyl(0.48, 0.24, 0.19, 6, { color: C.pants, pos: [0, -0.24, 0] });
}

function buildShin(): Shape {
  const s = new Shape();
  s.cyl(0.42, 0.19, 0.15, 6, { color: C.pants, pos: [0, -0.21, 0] });
  s.box(0.36, 0.14, 0.21, { color: C.shoes, pos: [0.07, -0.46, 0], shade: 0.1 });
  s.box(0.37, 0.04, 0.22, { color: C.sole, pos: [0.07, -0.54, 0], shade: 0 });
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
  s.cyl(0.42, 0.085, 0.095, 6, { color: look.handle, pos: [0, 0.0, 0], shade: 0.1 });
  for (const y of [-0.1, 0.03, 0.15]) s.box(0.1, 0.02, 0.02, { color: C.steel, pos: [0, y, 0], shade: 0 });
  s.box(0.11, 0.05, 0.07, { color: C.steel, pos: [0, 0.23, 0] });
  const pts = BLADE_SHAPES[look.shape] ?? BLADE_SHAPES[0];
  s.extrude(pts, 0.035, { color: look.blade, top: shadeHex(look.blade, 1.18), shade: 0.15 });
  const edgeX = Math.max(...pts.map((p) => p[0])) - 0.005;
  s.box(0.004, look.shape === 1 ? 0.85 : 1.2, 0.04, { color: '#eef3f6', pos: [edgeX, look.shape === 1 ? 0.68 : 0.75, 0], shade: 0 }); // fil
  return s;
}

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
  private act: Pose<K> = { ...REST };

  constructor(private scene: Scene) {
    this.mat = vertexColorMaterial(scene, 'heroMat');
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
    this.attach(buildUpperArm(), this.shR);
    this.attach(buildUpperArm(), this.shL);
    this.attach(buildForearm(true), this.elR);
    this.attach(buildForearm(false), this.elL);
    this.knifeMesh = this.attach(buildKnife(this.look), this.grip);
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
    this.knifeMesh = this.attach(buildKnife(this.look), this.grip);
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
    this.action = null;
    this.onHit = null;
    this.onDone = null;
  }

  hurtFlash(): void {
    this.flash = 1;
  }

  update(dt: number): void {
    this.t += dt;
    const t = this.t;

    // Base : repos ↔ garde, plus la marche.
    lerpPose(REST, GUARD, this.combat, this.base);
    const tap = Math.max(0, Math.sin(t * 3.1)) ** 8 * (1 - this.combat) * (1 - this.walk);
    this.base.gy += tap * 0.05;
    this.base.gRz += tap * 0.12;
    this.base.hipsY += Math.sin(t * 1.9) * 0.008;
    if (this.walk > 0.001) {
      const w = this.walk;
      const ph = t * 8.5;
      const sw = Math.sin(ph);
      this.base.hipL += sw * 0.6 * w;
      this.base.hipR -= sw * 0.6 * w;
      this.base.kneeL += -Math.max(0, -Math.cos(ph)) * 0.9 * w;
      this.base.kneeR += -Math.max(0, Math.cos(ph)) * 0.9 * w;
      this.base.hipsY += (Math.abs(Math.cos(ph)) * 0.05 - 0.03) * w;
      this.base.lSh += -sw * 0.5 * w * (1 - this.combat);
      this.base.twist += sw * 0.08 * w;
      this.base.gy += Math.abs(Math.cos(ph)) * 0.02 * w;
    }

    // Action ponctuelle par-dessus.
    let wAct = 0;
    if (this.action) {
      const def = ACTIONS[this.action];
      this.actionT += (dt * (def.hits ? this.rate : 1)) / def.dur;
      const at = Math.min(1, this.actionT);
      sampleKeys(RESOLVED[this.action], at, this.act);
      // Les tours complets (tourbillon) se ramènent à l'angle équivalent le plus proche,
      // pour que le retour en garde ne dévisse pas le torse à l'envers.
      const dTw = this.act.twist - this.base.twist;
      this.act.twist = this.base.twist + Math.atan2(Math.sin(dTw), Math.cos(dTw));
      wAct = def.hold ? Math.min(1, at / 0.08) : Math.min(1, at / 0.08, (1 - at) / 0.1 + 0.0001);
      wAct = Math.max(0, Math.min(1, wAct));
      while (def.hits && this.nextHit < def.hits.length && at >= def.hits[this.nextHit]) {
        const i = this.nextHit++;
        this.onHit?.(i);
      }
      if (this.actionT >= 1 && def.hold) {
        this.actionT = 1;
      } else if (this.actionT >= 1) {
        const done = this.onDone;
        this.action = null;
        this.onDone = null;
        done?.();
      }
    }
    const p = wAct > 0 ? lerpPose(this.base, this.act, wAct, this.pose) : Object.assign(this.pose, this.base);
    this.apply(p);

    // Flash blanc à l'impact reçu.
    if (this.flash > 0) {
      this.flash = Math.max(0, this.flash - dt * 6);
    }
    this.mat.emissiveColor = new Color3(this.flash * 0.8, this.flash * 0.5, this.flash * 0.45);
  }

  private apply(p: Pose<K>): void {
    this.body.position.set(p.rootX, p.rootY, 0);
    this.hips.position.y = p.hipsY;
    this.torso.rotation.set(0, p.twist, -p.lean);
    this.head.rotation.set(0, p.headY - p.twist * 0.5, -p.headP);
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
