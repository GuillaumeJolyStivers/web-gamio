// Animations des variantes de coups, au même format que `ACTIONS` de hero.ts.
// Fichier de données : hero.ts les ajoute à ses actions (les clés partielles sont
// posées sur la garde ; la première est remplacée par la pose courante).

import type { Key } from './pose';
import type { ExtraMove } from '../game/moves';

export type MoveK =
  | 'rootX' | 'rootY' | 'hipsY' | 'lean' | 'twist' | 'side' | 'hipT'
  | 'headP' | 'headY' | 'shrug'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR'
  | 'gx' | 'gy' | 'gz' | 'gRx' | 'gRy' | 'gRz'
  | 'two' | 'lx' | 'ly' | 'lz' | 'lIK' | 'lSh' | 'lElb';

export interface ExtraAction {
  dur: number;
  from: 'guard' | 'rest';
  /** Instants d'impact : autant que `hits` du coup dans moves.ts. */
  hits: number[];
  keys: Key<MoveK>[];
}

export const EXTRA_ACTIONS: Record<ExtraMove, ExtraAction> = {
  // Taillade montante : la lame part du sol et finit au-dessus de la tête.
  montante: {
    dur: 0.74, from: 'guard', hits: [0.48],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.06, hipsY: 0.78, lean: 0.36, twist: -0.4, gx: 0.12, gy: 0.14, gz: -0.3, gRz: 2.6, hipL: 0.7, kneeL: -0.95, headP: 0.12 } },
      { t: 0.36, ease: 'out', p: { rootX: -0.1, hipsY: 0.73, lean: 0.44, twist: -0.55, gx: 0.02, gy: 0.1, gz: -0.34, gRz: 2.9, hipL: 0.78, kneeL: -1.1 } },
      { t: 0.48, ease: 'in', p: { rootX: 0.28, hipsY: 0.94, lean: 0.02, twist: 0.2, gx: 0.72, gy: 0.62, gz: -0.12, gRz: -1.3, hipL: 0.45, kneeL: -0.4, headP: -0.05 } },
      { t: 0.62, ease: 'out', p: { rootX: 0.3, hipsY: 1.02, lean: -0.22, twist: 0.52, gx: 0.34, gy: 1.14, gz: -0.05, gRz: 0.45, hipL: 0.2, kneeL: -0.18, hipR: -0.25, kneeR: -0.1, headP: -0.24 } },
      { t: 1, ease: 'io', p: { rootX: 0.16, hipsY: 0.93, lean: 0.0, twist: 0.25, gx: 0.32, gy: 0.82, gz: -0.1, gRz: 0.3 } },
    ],
  },
  // Fendante : grand élan au-dessus de la tête, coup droit dans l'axe.
  fendante: {
    dur: 0.92, from: 'guard', hits: [0.56],
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'io', p: { rootX: -0.1, hipsY: 0.98, lean: -0.2, twist: 0, gx: 0.04, gy: 1.2, gz: -0.04, gRz: 1.9, headP: -0.2 } },
      { t: 0.45, ease: 'out', p: { rootX: -0.14, rootY: 0.1, hipsY: 1.0, lean: -0.3, gx: -0.06, gy: 1.24, gz: -0.02, gRz: 2.35, headP: -0.24, hipL: 0.6, kneeL: -0.9, hipR: -0.1, kneeR: -0.8 } },
      { t: 0.56, ease: 'in', p: { rootX: 0.36, rootY: 0, hipsY: 0.72, lean: 0.62, gx: 0.72, gy: 0.14, gz: -0.04, gRz: -2.35, hipL: 0.95, kneeL: -1.15, hipR: -0.7, kneeR: -0.35, headP: 0.25 } },
      { t: 0.72, ease: 'out', p: { rootX: 0.4, hipsY: 0.66, lean: 0.74, gx: 0.66, gy: 0.04, gz: -0.04, gRz: -2.55, hipL: 1.02, kneeL: -1.3, hipR: -0.75, kneeR: -0.45, headP: 0.32 } },
      { t: 1, ease: 'io', p: { rootX: 0.22, hipsY: 0.82, lean: 0.34, gx: 0.5, gy: 0.24, gz: -0.08, gRz: -1.7, headP: 0.08 } },
    ],
  },
  // Revers : l'arc repart de l'autre côté, à l'horizontale.
  revers: {
    dur: 0.76, from: 'guard', hits: [0.48],
    keys: [
      { t: 0, p: {} },
      { t: 0.22, ease: 'io', p: { rootX: -0.05, twist: 0.75, lean: 0.1, hipsY: 0.87, gx: 0.02, gy: 0.58, gz: 0.3, gRx: 1.4, gRz: 1.3, headY: -0.3 } },
      { t: 0.35, ease: 'out', p: { rootX: -0.1, twist: 1.0, lean: 0.12, hipsY: 0.85, gx: -0.08, gy: 0.6, gz: 0.36, gRx: 1.45, gRz: 1.8, headY: -0.45 } },
      { t: 0.48, ease: 'in', p: { rootX: 0.28, twist: -0.3, lean: 0.24, hipsY: 0.84, gx: 0.72, gy: 0.56, gz: -0.12, gRx: 1.45, gRz: -0.9, hipL: 0.65, kneeL: -0.55, headY: 0 } },
      { t: 0.63, ease: 'out', p: { rootX: 0.34, twist: -1.05, lean: 0.26, hipsY: 0.83, gx: 0.2, gy: 0.54, gz: -0.6, gRx: 1.4, gRz: -2.2, hipL: 0.68, kneeL: -0.6, headY: 0.45 } },
      { t: 1, ease: 'io', p: { rootX: 0.18, twist: -0.45, lean: 0.18, gx: 0.36, gy: 0.46, gz: -0.36, gRx: 0.7, gRz: -1.4, headY: 0.15 } },
    ],
  },
  // Coupe éclair au ras du sol : fente très basse, lame à l'horizontale.
  eclairBas: {
    dur: 0.78, from: 'guard', hits: [0.44],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.1, hipsY: 0.66, lean: 0.4, twist: 0.6, gx: 0.0, gy: 0.14, gz: 0.2, gRx: 1.4, gRz: 1.7, hipL: 1.05, kneeL: -1.6, hipR: -0.3, kneeR: -1.2 } },
      { t: 0.34, ease: 'out', p: { rootX: -0.16, hipsY: 0.62, lean: 0.44, twist: 0.75, gx: -0.08, gy: 0.1, gz: 0.26, gRx: 1.45, gRz: 2.05 } },
      { t: 0.44, ease: 'in', p: { rootX: 0.55, hipsY: 0.6, lean: 0.52, twist: -0.5, gx: 0.72, gy: 0.06, gz: -0.4, gRx: 1.5, gRz: -1.3, hipL: 1.2, kneeL: -1.35, hipR: -0.95, kneeR: -0.25, headP: -0.3 } },
      { t: 0.74, ease: 'out', p: { rootX: 0.68, hipsY: 0.6, lean: 0.5, twist: -0.82, gx: 0.45, gy: 0.08, gz: -0.6, gRx: 1.5, gRz: -2.0, hipL: 1.2, kneeL: -1.35, hipR: -0.95, kneeR: -0.25, headP: -0.3, headY: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.3, hipsY: 0.82, lean: 0.24, twist: -0.25, gx: 0.45, gy: 0.3, gz: -0.3, gRx: 0.6, gRz: -1.3 } },
    ],
  },
  // Éclair plongeant : un bond, puis la pointe en piqué.
  eclairHaut: {
    dur: 0.86, from: 'guard', hits: [0.52],
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { hipsY: 0.7, lean: 0.3, gx: 0.12, gy: 0.4, gRz: 0.6, hipL: 0.9, kneeL: -1.4, hipR: -0.1, kneeR: -1.2 } },
      { t: 0.38, ease: 'out', p: { rootX: 0.14, rootY: 0.75, hipsY: 1.0, lean: -0.16, gx: -0.02, gy: 1.16, gz: -0.1, gRz: 1.3, hipL: 1.0, kneeL: -1.7, hipR: 0.4, kneeR: -1.6, headP: 0.2 } },
      { t: 0.52, ease: 'in', p: { rootX: 0.56, rootY: 0.06, hipsY: 0.74, lean: 0.55, gx: 0.78, gy: 0.2, gz: -0.12, gRz: -1.95, hipL: 0.95, kneeL: -1.1, hipR: -0.8, kneeR: -0.5, headP: 0.1 } },
      { t: 0.76, ease: 'out', p: { rootX: 0.66, rootY: 0, hipsY: 0.64, lean: 0.64, gx: 0.74, gy: 0.1, gz: -0.12, gRz: -2.2, hipL: 1.1, kneeL: -1.4, hipR: -0.85, kneeR: -0.7, headP: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.3, hipsY: 0.86, lean: 0.2, gx: 0.48, gy: 0.36, gz: -0.12, gRz: -1.1 } },
    ],
  },
  // Pied retourné : un tour complet, la jambe tendue à hauteur de tête.
  retourne: {
    dur: 0.86, from: 'guard', hits: [0.56],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { twist: 0.7, hipsY: 0.86, lean: 0.14, gx: 0.3, gy: 0.5, hipL: 0.3, kneeL: -0.6 } },
      { t: 0.42, ease: 'in', p: { twist: -2.6, hipsY: 0.96, lean: -0.3, side: 0.2, hipR: 1.0, kneeR: -1.7, hipL: 0, kneeL: -0.2, gx: 0.15, gy: 0.6 } },
      { t: 0.56, ease: 'lin', p: { rootX: 0.25, twist: -6.0, hipsY: 1.0, lean: -0.55, side: 0.1, hipR: 1.95, kneeR: -0.05, hipL: 0, kneeL: -0.1, gx: 0.1, gy: 0.62 } },
      { t: 0.72, ease: 'out', p: { rootX: 0.3, twist: -6.9, lean: -0.4, hipR: 1.7, kneeR: -0.25, hipsY: 0.98, gx: 0.1, gy: 0.6 } },
      { t: 1, ease: 'io', p: { rootX: 0.14, twist: -6.2, lean: 0.16, hipR: -0.2, kneeR: -0.45, hipL: 0.42, kneeL: -0.55, hipsY: 0.89 } },
    ],
  },
  // Coup de genou : il saisit et remonte le genou.
  genou: {
    dur: 0.56, from: 'guard', hits: [0.46],
    keys: [
      { t: 0, p: {} },
      { t: 0.22, ease: 'io', p: { rootX: -0.06, lean: 0.3, hipsY: 0.84, hipR: -0.5, kneeR: -0.7, gx: 0.34, gy: 0.62, gz: -0.3, gRz: 0.6, two: 0, lIK: 1, lx: 0.55, ly: 0.7, lz: 0.2 } },
      { t: 0.46, ease: 'in', p: { rootX: 0.4, lean: -0.24, hipsY: 1.0, hipR: 1.75, kneeR: -2.2, hipL: -0.1, kneeL: -0.15, gx: 0.28, gy: 0.5, gz: -0.36, gRz: 0.8, two: 0, lIK: 1, lx: 0.4, ly: 0.42, lz: 0.2 } },
      { t: 0.64, ease: 'out', p: { rootX: 0.45, lean: -0.3, hipsY: 1.01, hipR: 1.85, kneeR: -2.3, gx: 0.26, gy: 0.5, gz: -0.36, gRz: 0.85, two: 0, lIK: 1, lx: 0.36, ly: 0.42, lz: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.16, lean: 0.14 } },
    ],
  },
  // Balayage : accroupi, la jambe fauche tout le devant.
  balayage: {
    dur: 0.82, from: 'guard', hits: [0.5],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { hipsY: 0.56, lean: 0.34, twist: 0.9, hipT: 0.5, hipL: 1.3, kneeL: -2.1, hipR: 0.4, kneeR: -0.4, gx: 0.2, gy: 0.5, gz: 0.1 } },
      { t: 0.5, ease: 'in', p: { rootX: 0.18, hipsY: 0.52, lean: 0.1, twist: -0.4, hipT: -0.6, side: 0.2, hipL: 1.4, kneeL: -2.2, hipR: 1.45, kneeR: -0.05, gx: 0.1, gy: 0.55, gz: 0.2 } },
      { t: 0.66, ease: 'out', p: { rootX: 0.2, hipsY: 0.53, lean: 0.14, twist: -0.9, hipT: -1.2, side: 0.14, hipL: 1.35, kneeL: -2.15, hipR: 1.3, kneeR: -0.1, gx: 0.12, gy: 0.55, gz: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.1, hipsY: 0.84 } },
    ],
  },
  // Saut de crêpe : il passe la lame dessous et envoie tout par-dessus l'épaule.
  crepe: {
    dur: 0.8, from: 'guard', hits: [0.44],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: 0.05, hipsY: 0.7, lean: 0.52, gx: 0.5, gy: 0.06, gz: -0.12, gRz: -1.85, hipL: 0.9, kneeL: -1.3, hipR: -0.3, kneeR: -0.9, headP: -0.2 } },
      { t: 0.44, ease: 'in', p: { rootX: 0.36, hipsY: 0.94, lean: -0.05, gx: 0.66, gy: 0.72, gz: -0.12, gRz: -0.9, hipL: 0.5, kneeL: -0.45 } },
      { t: 0.62, ease: 'out', p: { rootX: 0.24, hipsY: 1.03, lean: -0.42, gx: 0.0, gy: 1.16, gz: -0.1, gRz: 1.45, hipL: 0.2, kneeL: -0.15, hipR: -0.2, kneeR: -0.1, headP: -0.35 } },
      { t: 1, ease: 'io', p: { rootX: 0.1, lean: -0.02, gx: 0.26, gy: 0.68, gRz: 0.3 } },
    ],
  },
  // Double hachage : deux coups lourds, du même geste.
  hachage: {
    dur: 1.0, from: 'guard', hits: [0.34, 0.72],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { rootX: -0.04, lean: -0.12, hipsY: 0.96, gx: 0.14, gy: 1.08, gz: -0.3, gRz: 1.5, twist: -0.35 } },
      { t: 0.34, ease: 'in', p: { rootX: 0.22, lean: 0.46, hipsY: 0.76, gx: 0.66, gy: 0.18, gz: -0.12, gRz: -2.2, twist: 0.25, hipL: 0.75, kneeL: -0.85 } },
      { t: 0.42, ease: 'out', p: { rootX: 0.24, lean: 0.5, hipsY: 0.74, gx: 0.64, gy: 0.14, gRz: -2.35, twist: 0.3 } },
      { t: 0.58, ease: 'io', p: { rootX: 0.2, lean: -0.14, hipsY: 0.97, gx: 0.12, gy: 1.14, gz: 0.1, gRz: 1.7, twist: 0.4 } },
      { t: 0.72, ease: 'in', p: { rootX: 0.42, lean: 0.56, hipsY: 0.72, gx: 0.68, gy: 0.1, gz: -0.1, gRz: -2.35, twist: -0.25, hipL: 0.85, kneeL: -1.0, hipR: -0.6, kneeR: -0.25 } },
      { t: 0.82, ease: 'out', p: { rootX: 0.44, lean: 0.62, hipsY: 0.69, gx: 0.66, gy: 0.04, gRz: -2.55, twist: -0.3 } },
      { t: 1, ease: 'io', p: { rootX: 0.2, lean: 0.24, hipsY: 0.86, gx: 0.48, gy: 0.34, gRz: -1.4 } },
    ],
  },
  // Ciseler : quatre petits coups très rapides, poignet seul.
  ciseler: {
    dur: 0.92, from: 'guard', hits: [0.22, 0.4, 0.58, 0.76],
    keys: [
      { t: 0, p: {} },
      { t: 0.13, ease: 'io', p: { gx: 0.44, gy: 0.68, gRz: -0.2, lean: 0.24, hipsY: 0.85, headP: 0.2 } },
      { t: 0.22, ease: 'in', p: { rootX: 0.06, gx: 0.6, gy: 0.36, gRz: -1.85, lean: 0.34, hipsY: 0.83, headP: 0.24 } },
      { t: 0.31, ease: 'out', p: { rootX: 0.08, gx: 0.48, gy: 0.64, gz: -0.18, gRz: -0.4, headP: 0.2 } },
      { t: 0.4, ease: 'in', p: { rootX: 0.14, gx: 0.66, gy: 0.34, gz: -0.18, gRz: -1.85, headP: 0.24, twist: 0.2 } },
      { t: 0.49, ease: 'out', p: { rootX: 0.16, gx: 0.48, gy: 0.64, gz: -0.04, gRz: -0.4, twist: 0.05 } },
      { t: 0.58, ease: 'in', p: { rootX: 0.22, gx: 0.68, gy: 0.34, gz: -0.04, gRz: -1.85, twist: 0.1 } },
      { t: 0.67, ease: 'out', p: { rootX: 0.24, gx: 0.48, gy: 0.68, gz: -0.14, gRz: -0.3, twist: 0.15 } },
      { t: 0.76, ease: 'in', p: { rootX: 0.3, gx: 0.7, gy: 0.3, gz: -0.14, gRz: -2.0, twist: 0.25 } },
      { t: 1, ease: 'io', p: { rootX: 0.16, gx: 0.48, gy: 0.4, gRz: -1.2, lean: 0.2 } },
    ],
  },
  // Émincer : la lame reste à plat et file de droite à gauche, trois fois.
  emincer: {
    dur: 0.9, from: 'guard', hits: [0.24, 0.48, 0.72],
    keys: [
      { t: 0, p: {} },
      { t: 0.14, ease: 'io', p: { twist: 0.55, gx: 0.3, gy: 0.5, gz: 0.22, gRx: 1.4, gRz: 0.9, hipsY: 0.85 } },
      { t: 0.24, ease: 'in', p: { rootX: 0.1, twist: -0.55, gx: 0.6, gy: 0.5, gz: -0.42, gRx: 1.45, gRz: -1.4, hipsY: 0.84 } },
      { t: 0.38, ease: 'io', p: { rootX: 0.12, twist: 0.55, gx: 0.34, gy: 0.4, gz: 0.22, gRx: 1.4, gRz: 0.9 } },
      { t: 0.48, ease: 'in', p: { rootX: 0.2, twist: -0.55, gx: 0.64, gy: 0.4, gz: -0.42, gRx: 1.45, gRz: -1.4 } },
      { t: 0.62, ease: 'io', p: { rootX: 0.22, twist: 0.65, gx: 0.32, gy: 0.64, gz: 0.24, gRx: 1.4, gRz: 1.0 } },
      { t: 0.72, ease: 'in', p: { rootX: 0.34, twist: -0.75, gx: 0.62, gy: 0.6, gz: -0.5, gRx: 1.45, gRz: -1.7, lean: 0.28 } },
      { t: 1, ease: 'io', p: { rootX: 0.16, twist: -0.2, gx: 0.46, gy: 0.46, gz: -0.24, gRx: 0.6, gRz: -1.1 } },
    ],
  },
  // Chalumeau : couteau sur l'épaule, chalumeau tendu de la main gauche.
  chalumeau: {
    dur: 0.95, from: 'guard', hits: [0.5],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.08, two: 0, lIK: 1, lx: 0.1, ly: 0.5, lz: 0.3, gx: 0.26, gy: 0.6, gz: -0.3, gRz: 0.95, twist: 0.4, lean: -0.05, headY: -0.2 } },
      { t: 0.5, ease: 'in', p: { rootX: 0.28, two: 0, lIK: 1, lx: 0.95, ly: 0.66, lz: 0.05, gx: 0.2, gy: 0.62, gz: -0.34, gRz: 1.05, twist: -0.55, lean: 0.2, hipL: 0.7, kneeL: -0.6 } },
      { t: 0.74, ease: 'out', p: { rootX: 0.2, two: 0, lIK: 1, lx: 0.9, ly: 0.7, lz: 0.05, gx: 0.2, gy: 0.62, gz: -0.34, gRz: 1.05, twist: -0.5, lean: -0.14, headP: -0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.08 } },
    ],
  },
  // Claquement de torchon : un fouet de la main gauche, long et sec.
  torchon: {
    dur: 0.66, from: 'guard', hits: [0.5],
    keys: [
      { t: 0, p: {} },
      { t: 0.28, ease: 'io', p: { rootX: -0.1, two: 0, lIK: 1, lx: -0.55, ly: 1.05, lz: 0.4, gx: 0.26, gy: 0.6, gz: -0.3, gRz: 0.95, twist: 0.6, headY: -0.3 } },
      { t: 0.5, ease: 'in', p: { rootX: 0.34, two: 0, lIK: 1, lx: 1.1, ly: 0.56, lz: -0.05, gx: 0.2, gy: 0.58, gz: -0.34, gRz: 1.05, twist: -0.75, lean: 0.3, hipL: 0.8, kneeL: -0.6, hipR: -0.55, kneeR: -0.15 } },
      { t: 0.62, ease: 'out', p: { rootX: 0.3, two: 0, lIK: 1, lx: 0.55, ly: 0.6, lz: 0.15, gx: 0.2, gy: 0.58, gz: -0.34, gRz: 1.05, twist: -0.5, lean: 0.22 } },
      { t: 1, ease: 'io', p: { rootX: 0.1 } },
    ],
  },
  // Plat de la lame : grand arc de côté, comme une batte.
  battoir: {
    dur: 0.86, from: 'guard', hits: [0.54],
    keys: [
      { t: 0, p: {} },
      { t: 0.3, ease: 'io', p: { rootX: -0.14, twist: -1.0, lean: -0.1, gx: -0.06, gy: 0.84, gz: -0.42, gRx: 0.6, gRy: 1.5, gRz: 1.35, headY: 0.5, hipsY: 0.93 } },
      { t: 0.42, ease: 'out', p: { rootX: -0.18, twist: -1.15, lean: -0.14, gx: -0.14, gy: 0.9, gz: -0.42, gRx: 0.7, gRy: 1.5, gRz: 1.6 } },
      { t: 0.54, ease: 'in', p: { rootX: 0.34, twist: 0.35, lean: 0.3, gx: 0.74, gy: 0.52, gz: -0.05, gRx: 1.0, gRy: 1.5, gRz: -1.4, headY: 0, hipsY: 0.82, hipL: 0.75, kneeL: -0.7 } },
      { t: 0.7, ease: 'out', p: { rootX: 0.4, twist: 0.9, lean: 0.3, gx: 0.3, gy: 0.5, gz: 0.32, gRx: 1.3, gRy: 1.3, gRz: -2.1, headY: -0.35 } },
      { t: 1, ease: 'io', p: { rootX: 0.18, twist: 0.35, gx: 0.42, gy: 0.44, gz: 0, gRx: 0.3, gRy: 0.3, gRz: -1.1 } },
    ],
  },
  // Embrochage : pointe en avant, longue fente.
  embrocher: {
    dur: 0.72, from: 'guard', hits: [0.45],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.2, hipsY: 0.8, twist: -0.6, lean: 0.12, gx: 0.02, gy: 0.5, gz: -0.3, gRz: -1.57 } },
      { t: 0.45, ease: 'in', p: { rootX: 0.6, hipsY: 0.72, twist: 0.35, lean: 0.4, gx: 0.86, gy: 0.5, gz: -0.14, gRz: -1.57, hipL: 1.15, kneeL: -1.2, hipR: -0.95, kneeR: -0.1, headP: -0.2 } },
      { t: 0.66, ease: 'out', p: { rootX: 0.74, hipsY: 0.7, twist: 0.4, lean: 0.44, gx: 0.9, gy: 0.5, gz: -0.14, gRz: -1.57, hipL: 1.2, kneeL: -1.3, hipR: -1.0, kneeR: -0.1, headP: -0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.34, hipsY: 0.86, lean: 0.2, gx: 0.48, gy: 0.44, gRz: -1.0 } },
    ],
  },
  // Tournedos : deux tours sur lui-même, lame tendue.
  tournedos: {
    dur: 1.1, from: 'guard', hits: [0.42, 0.68],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { hipsY: 0.8, twist: 0.85, gx: 0.1, gy: 0.54, gz: 0.3, gRx: 1.4, gRz: 1.6, lean: 0.12 } },
      { t: 0.42, ease: 'in', p: { rootX: 0.15, hipsY: 0.88, twist: -2.6, gx: 0.66, gy: 0.54, gz: -0.4, gRx: 1.45, gRz: -1.5, lean: 0.18 } },
      { t: 0.68, ease: 'lin', p: { rootX: 0.3, hipsY: 0.88, twist: -8.9, gx: 0.66, gy: 0.5, gz: -0.4, gRx: 1.45, gRz: -1.5, lean: 0.18 } },
      { t: 0.84, ease: 'out', p: { rootX: 0.34, hipsY: 0.84, twist: -12.9, gx: 0.5, gy: 0.44, gz: -0.4, gRx: 1.3, gRz: -1.7, lean: 0.24 } },
      { t: 1, ease: 'io', p: { rootX: 0.18, twist: -12.56, gx: 0.42, gy: 0.42, gz: -0.18, gRx: 0.4, gRz: -1.0 } },
    ],
  },
};

/** Forme des morceaux de l'ennemi vaincu, par variante. */
export const EXTRA_CUTS: Record<ExtraMove, 'tranches' | 'julienne' | 'des'> = {
  montante: 'tranches', fendante: 'tranches', revers: 'tranches', eclairBas: 'julienne', eclairHaut: 'julienne',
  retourne: 'des', genou: 'des', balayage: 'des', crepe: 'des', hachage: 'des', ciseler: 'julienne',
  emincer: 'julienne', chalumeau: 'des', torchon: 'des', battoir: 'tranches', embrocher: 'julienne', tournedos: 'tranches',
};
