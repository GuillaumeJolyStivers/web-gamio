// Attitudes de Gaspard (victoire, provocation avant un caïd, repos), au même format
// qu'`ACTIONS` de hero.ts : clés partielles posées sur le repos, la première est
// remplacée par la pose courante. `bandana`, `wipe` et `shrug` (existantes) restent
// dans hero.ts. Repère du torse : +X devant, -Z côté droit (main du couteau).
// Les victoires restent figées sur la dernière pose jusqu'à `stop` ou `play`.

import type { Key } from './pose';
import type { MoveK } from './moveAnims';

export type AttitudeAction =
  | 'victoireEpaule' | 'victoirePoing' | 'victoireSalut' | 'victoireToupie' | 'victoireChef'
  | 'provocPointe' | 'provocViens' | 'provocNuque'
  | 'reposAffutage' | 'reposBaillement'
  | 'victoireMat' | 'provocLele' | 'reposCoco';

export interface Attitude {
  dur: number;
  from: 'rest';
  hold?: boolean;
  keys: Key<MoveK>[];
}

// Couteau posé sur l'épaule (pose de repos), réutilisé par plusieurs attitudes.
const EPAULE = { gx: 0.26, gy: 0.6, gz: -0.36, gRx: 0.12, gRz: 0.95 };

export const ATTITUDE_ACTIONS: Record<AttitudeAction, Attitude> = {
  // --- Victoires --------------------------------------------------------------
  // Couteau sur l'épaule, regard caméra, menton levé.
  victoireEpaule: {
    dur: 1.8, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { hipsY: 0.9, lean: 0.18, headP: 0.2, gy: 0.46, gRz: 0.5 } },
      { t: 0.4, ease: 'out', p: { ...EPAULE, gy: 0.68, gRz: 1.2, hipsY: 1.0, lean: -0.08, twist: -0.35, headY: 0.55, headP: -0.14, hipL: 0.14, kneeL: -0.05, hipR: -0.2 } },
      { t: 0.55, ease: 'io', p: { ...EPAULE, gy: 0.6, gRz: 0.9, hipsY: 0.97, lean: -0.05, twist: -0.3, side: 0.06, headY: 0.5, headP: -0.1, hipL: 0.14, hipR: -0.18, lIK: 1, lx: 0.06, ly: 0.16, lz: 0.34 } },
      { t: 1, ease: 'io', p: { ...EPAULE, hipsY: 0.98, lean: -0.06, twist: -0.3, side: 0.07, headY: 0.52, headP: -0.12, hipL: 0.16, hipR: -0.18, lIK: 1, lx: 0.06, ly: 0.16, lz: 0.34 } },
    ],
  },
  // Deux coups de poing en l'air, sobre mais sincère.
  victoirePoing: {
    dur: 1.7, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { hipsY: 0.84, lean: 0.2, headP: 0.2, lIK: 1, lx: 0.4, ly: 0.45, lz: 0.3, hipL: 0.35, kneeL: -0.55, hipR: -0.25, kneeR: -0.4 } },
      { t: 0.33, ease: 'out', p: { hipsY: 1.02, rootY: 0.14, lean: -0.14, headP: -0.25, lIK: 1, lx: 0.24, ly: 1.34, lz: 0.5, twist: -0.2 } },
      { t: 0.48, ease: 'io', p: { hipsY: 0.93, rootY: 0, lean: 0.05, headP: -0.05, lIK: 1, lx: 0.36, ly: 0.82, lz: 0.42, hipL: 0.2, kneeL: -0.25, hipR: -0.15, kneeR: -0.2 } },
      { t: 0.64, ease: 'out', p: { hipsY: 1.0, lean: -0.12, headP: -0.22, headY: 0.4, lIK: 1, lx: 0.22, ly: 1.38, lz: 0.5, twist: -0.3, hipL: 0.14, hipR: -0.16 } },
      { t: 1, ease: 'io', p: { hipsY: 0.98, lean: -0.08, headP: -0.14, headY: 0.45, lIK: 1, lx: 0.22, ly: 1.34, lz: 0.5, twist: -0.3, hipL: 0.14, hipR: -0.16 } },
    ],
  },
  // Révérence de fin de service : lame écartée, main sur le cœur.
  victoireSalut: {
    dur: 2.1, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.22, ease: 'io', p: { gx: 0.14, gy: 0.3, gz: -0.55, gRx: -0.2, gRz: 2.2, lIK: 1, lx: 0.32, ly: 0.58, lz: 0.08, lean: -0.08, headP: -0.12 } },
      { t: 0.5, ease: 'io', p: { rootX: -0.06, gx: -0.02, gy: 0.34, gz: -0.6, gRx: -0.3, gRz: 2.05, lIK: 1, lx: 0.34, ly: 0.56, lz: 0.02, lean: 0.72, headP: 0.3, hipsY: 0.93, hipL: -0.3, kneeL: -0.1, hipR: 0.45, kneeR: -0.6 } },
      { t: 0.74, ease: 'io', p: { rootX: -0.06, gx: -0.02, gy: 0.34, gz: -0.6, gRx: -0.3, gRz: 2.05, lIK: 1, lx: 0.34, ly: 0.56, lz: 0.02, lean: 0.76, headP: 0.34, hipsY: 0.92, hipL: -0.3, kneeL: -0.1, hipR: 0.45, kneeR: -0.6 } },
      { t: 1, ease: 'io', p: { gx: 0.14, gy: 0.32, gz: -0.56, gRx: -0.2, gRz: 2.15, lIK: 1, lx: 0.32, ly: 0.58, lz: 0.08, lean: 0.06, headY: 0.4, headP: -0.05 } },
    ],
  },
  // Un tour complet, puis la lame brandie au ciel.
  victoireToupie: {
    dur: 1.9, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { hipsY: 0.8, twist: 0.8, gx: 0.1, gy: 0.56, gz: 0.2, gRx: 1.4, gRz: 1.5, lean: 0.12, hipL: 0.35, kneeL: -0.6, hipR: -0.25, kneeR: -0.45 } },
      { t: 0.48, ease: 'in', p: { hipsY: 0.94, rootY: 0.2, twist: -3.2, gx: 0.58, gy: 0.6, gz: -0.4, gRx: 1.4, gRz: -1.5 } },
      { t: 0.68, ease: 'out', p: { hipsY: 0.98, rootY: 0, twist: -6.5, gx: 0.28, gy: 1.1, gz: -0.62, gRx: -0.3, gRz: -0.25, two: 0, lean: -0.14, headP: -0.3, hipL: 0.22, hipR: -0.24 } },
      { t: 1, ease: 'io', p: { hipsY: 0.99, twist: -6.5, gx: 0.3, gy: 1.12, gz: -0.62, gRx: -0.3, gRz: -0.2, lean: -0.12, headP: -0.24, headY: 0.3, hipL: 0.2, hipR: -0.22, lIK: 1, lx: 0.1, ly: 0.22, lz: 0.36 } },
    ],
  },
  // « Parfait. » : la main aux lèvres, puis le baiser lancé.
  victoireChef: {
    dur: 2.0, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.25, ease: 'io', p: { lIK: 1, lx: 0.34, ly: 1.0, lz: 0.08, headP: 0.1, headY: -0.05, lean: 0.04 } },
      { t: 0.45, ease: 'io', p: { lIK: 1, lx: 0.3, ly: 1.02, lz: 0.08, headP: 0.14, lean: 0.08, hipsY: 0.96 } },
      { t: 0.62, ease: 'out', p: { lIK: 1, lx: 0.56, ly: 1.16, lz: 0.42, headP: -0.24, headY: -0.15, lean: -0.14, hipsY: 1.0, twist: 0.15 } },
      { t: 1, ease: 'io', p: { lIK: 1, lx: 0.5, ly: 1.08, lz: 0.5, headP: -0.14, headY: 0.25, lean: -0.08, twist: -0.15 } },
    ],
  },
  // --- Provocations (avant un caïd) -------------------------------------------
  // Il pointe la lame sur le caïd, à une main, et ne bouge plus.
  provocPointe: {
    dur: 1.5, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { gx: 0.12, gy: 0.82, gz: -0.3, gRz: 0.9, twist: -0.35, lean: -0.08, hipsY: 0.94 } },
      { t: 0.38, ease: 'in', p: { rootX: 0.14, gx: 0.56, gy: 0.72, gz: -0.3, gRz: -1.5, twist: 0.4, lean: 0.1, hipsY: 0.9, hipL: 0.5, kneeL: -0.5, hipR: -0.42, kneeR: -0.15, headP: 0.06, headY: -0.3, lSh: -0.5, lElb: 0.5 } },
      { t: 0.75, ease: 'io', p: { rootX: 0.16, gx: 0.58, gy: 0.7, gz: -0.3, gRz: -1.54, twist: 0.42, lean: 0.12, hipsY: 0.89, hipL: 0.52, kneeL: -0.52, hipR: -0.44, kneeR: -0.15, headP: 0.1, headY: -0.3, lSh: -0.55, lElb: 0.55 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // « Viens. » : la main gauche appelle deux fois.
  provocViens: {
    dur: 1.6, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'out', p: { lIK: 1, lx: 0.66, ly: 0.7, lz: 0.3, twist: -0.4, headY: 0.2, headP: -0.08, hipsY: 0.93, hipL: 0.3, kneeL: -0.4, hipR: -0.3, kneeR: -0.3 } },
      { t: 0.34, ease: 'io', p: { lIK: 1, lx: 0.34, ly: 0.92, lz: 0.24, twist: -0.3, headY: 0.18, headP: -0.14, lean: -0.08, hipsY: 0.95, hipL: 0.3, kneeL: -0.4, hipR: -0.3, kneeR: -0.3 } },
      { t: 0.48, ease: 'io', p: { lIK: 1, lx: 0.66, ly: 0.7, lz: 0.3, twist: -0.4, headY: 0.2, headP: -0.08, hipsY: 0.93, hipL: 0.3, kneeL: -0.4, hipR: -0.3, kneeR: -0.3 } },
      { t: 0.62, ease: 'io', p: { lIK: 1, lx: 0.32, ly: 0.94, lz: 0.24, twist: -0.28, headY: 0.18, headP: -0.16, lean: -0.1, hipsY: 0.95, hipL: 0.3, kneeL: -0.4, hipR: -0.3, kneeR: -0.3 } },
      { t: 0.8, ease: 'io', p: { lIK: 1, lx: 0.55, ly: 0.7, lz: 0.32, twist: -0.3, headY: 0.15, hipsY: 0.94 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Il fait craquer sa nuque d'un côté, puis de l'autre, et se campe.
  provocNuque: {
    dur: 1.6, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { gz: -0.48, side: 0.16, headY: -0.55, headP: -0.2, shrug: 0.8, lSh: -0.3, lElb: 0.9 } },
      { t: 0.3, ease: 'in', p: { gz: -0.48, side: 0.2, headY: -0.7, headP: -0.26, shrug: 1.1, lSh: -0.32, lElb: 0.95 } },
      { t: 0.5, ease: 'io', p: { gz: -0.48, side: -0.16, headY: 0.6, headP: -0.2, shrug: 0.8, lSh: -0.3, lElb: 0.9 } },
      { t: 0.62, ease: 'in', p: { gz: -0.48, side: -0.2, headY: 0.75, headP: -0.26, shrug: 1.1, lSh: -0.32, lElb: 0.95 } },
      { t: 0.82, ease: 'out', p: { hipsY: 0.86, lean: 0.14, headP: 0.2, headY: 0, gy: 0.46, gx: 0.36, gRz: -0.6, two: 1, hipL: 0.45, kneeL: -0.6, hipR: -0.35, kneeR: -0.4 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // --- La Cambuse -------------------------------------------------------------
  // Le lélé planté comme un mât (attitude-props.ts), la main en visière vers l'horizon.
  victoireMat: {
    dur: 2.2, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { gx: 0.4, gy: 0.5, gz: -0.42, gRz: 0, gRx: 0, hipsY: 0.94, lean: 0.06 } },
      { t: 0.3, ease: 'in', p: { gx: 0.42, gy: 0.3, gz: -0.46, gRz: 0, gRx: 0, hipsY: 0.86, lean: 0.18, hipL: 0.3, kneeL: -0.4, hipR: -0.25, kneeR: -0.3 } },
      { t: 0.52, ease: 'out', p: { gx: 0.4, gy: 0.34, gz: -0.48, gRz: 0, gRx: -0.05, hipsY: 1.0, lean: -0.08, twist: -0.2, lIK: 1, lx: 0.3, ly: 1.12, lz: 0.16, headP: -0.12, headY: 0.35, hipL: 0.22, hipR: -0.2 } },
      { t: 0.75, ease: 'io', p: { gx: 0.4, gy: 0.34, gz: -0.48, gRz: 0, gRx: -0.05, hipsY: 0.99, lean: 0.04, twist: -0.35, lIK: 1, lx: 0.32, ly: 1.11, lz: 0.14, headP: -0.08, headY: 0.7, hipL: 0.22, hipR: -0.2 } },
      { t: 1, ease: 'io', p: { gx: 0.4, gy: 0.34, gz: -0.48, gRz: 0, gRx: -0.05, hipsY: 0.99, lean: 0.02, twist: -0.1, lIK: 1, lx: 0.31, ly: 1.12, lz: 0.15, headP: -0.1, headY: 0.1, hipL: 0.2, hipR: -0.2 } },
    ],
  },
  // Deux mains sur le manche, il fait tourner, puis montre l'assiette.
  provocLele: {
    dur: 2.1, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.14, ease: 'io', p: { gx: 0.44, gy: 0.36, gz: -0.06, gRz: 0, gRx: 0, two: 1, hipsY: 0.9, lean: 0.1, headP: 0.14, hipL: 0.3, kneeL: -0.4, hipR: -0.3, kneeR: -0.3 } },
      { t: 0.55, ease: 'io', p: { gx: 0.46, gy: 0.4, gz: -0.06, gRz: -0.12, gRx: 0, two: 1, hipsY: 0.92, lean: 0.06, headP: 0.1, twist: 0.16 } },
      { t: 0.7, ease: 'out', p: { gx: 0.2, gy: 0.6, gz: -0.38, gRz: 0.6, two: 0, lIK: 1, lx: 0.66, ly: 0.52, lz: 0.16, lean: 0.16, headP: 0.0, twist: -0.3, headY: 0.2 } },
      { t: 0.86, ease: 'io', p: { gx: 0.2, gy: 0.6, gz: -0.38, gRz: 0.6, two: 0, lIK: 1, lx: 0.68, ly: 0.56, lz: 0.16, lean: 0.14, headP: -0.08, twist: -0.3, headY: 0.3 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Il boit à la paille, sans quitter l'air las.
  reposCoco: {
    dur: 2.8, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { lIK: 1, lx: 0.34, ly: 0.66, lz: 0.2, headP: 0.14 } },
      { t: 0.36, ease: 'io', p: { lIK: 1, lx: 0.27, ly: 0.82, lz: 0.08, headP: 0.2, lean: 0.06 } },
      { t: 0.72, ease: 'io', p: { lIK: 1, lx: 0.27, ly: 0.83, lz: 0.08, headP: 0.12, lean: 0.02, shrug: 0.3 } },
      { t: 0.86, ease: 'io', p: { lIK: 1, lx: 0.34, ly: 0.62, lz: 0.22, headP: -0.16, lean: -0.06 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // --- Repos ------------------------------------------------------------------
  // Il affûte : la lame devant lui, la main gauche va et vient le long du fil.
  reposAffutage: {
    dur: 2.6, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { gx: 0.22, gy: 0.36, gz: -0.18, gRz: -1.15, headP: 0.32, headY: -0.15, lean: 0.08, lIK: 1, lx: 0.4, ly: 0.5, lz: -0.08 } },
      { t: 0.27, ease: 'io', p: { gx: 0.22, gy: 0.36, gz: -0.18, gRz: -1.15, headP: 0.34, lean: 0.1, lIK: 1, lx: 0.68, ly: 0.62, lz: -0.1 } },
      { t: 0.38, ease: 'io', p: { gx: 0.22, gy: 0.36, gz: -0.18, gRz: -1.15, headP: 0.32, lean: 0.08, lIK: 1, lx: 0.4, ly: 0.5, lz: -0.08 } },
      { t: 0.49, ease: 'io', p: { gx: 0.22, gy: 0.36, gz: -0.18, gRz: -1.15, headP: 0.34, lean: 0.1, lIK: 1, lx: 0.68, ly: 0.62, lz: -0.1 } },
      { t: 0.6, ease: 'io', p: { gx: 0.22, gy: 0.36, gz: -0.18, gRz: -1.15, headP: 0.32, lean: 0.08, lIK: 1, lx: 0.4, ly: 0.5, lz: -0.08 } },
      // Il vérifie le fil à l'œil.
      { t: 0.76, ease: 'io', p: { gx: 0.44, gy: 0.72, gz: -0.24, gRz: -1.3, headP: 0.04, headY: -0.35, twist: 0.2 } },
      { t: 0.86, ease: 'io', p: { gx: 0.44, gy: 0.72, gz: -0.24, gRz: -1.3, headP: 0.06, headY: -0.35, twist: 0.2 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Long bâillement, le bras gauche s'étire.
  reposBaillement: {
    dur: 2.4, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { lIK: 1, lx: 0.34, ly: 0.98, lz: 0.1, headP: -0.2, lean: -0.08, shrug: 0.6 } },
      { t: 0.38, ease: 'io', p: { lIK: 1, lx: 0.32, ly: 1.0, lz: 0.1, headP: -0.36, lean: -0.14, shrug: 0.9 } },
      { t: 0.56, ease: 'io', p: { lIK: 1, lx: -0.02, ly: 1.34, lz: 0.62, headP: -0.3, headY: 0.2, lean: -0.2, side: -0.1, shrug: 1.1, gy: 0.7, gRz: 1.2, hipsY: 1.01 } },
      { t: 0.72, ease: 'io', p: { lIK: 1, lx: -0.08, ly: 1.36, lz: 0.62, headP: -0.26, headY: 0.2, lean: -0.22, side: -0.12, shrug: 1.1, gy: 0.72, gRz: 1.25, hipsY: 1.01 } },
      { t: 0.88, ease: 'io', p: { headP: 0.25, lean: 0.08, hipsY: 0.96, shrug: 0 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
};
