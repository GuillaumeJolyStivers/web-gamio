// Les dix gestes de « l'école du sabre » (ENNEMIS.md), au format d'`EXTRA_ACTIONS`.
// hero.ts les ajoute à ses actions. Chaque geste suit le même phrasé : armé net,
// immobilité (deux clés presque identiques, pour que la pose vive un peu), trait
// très court, tenue, retour.
//
// Rappels sur les clés : chacune est posée sur la GARDE (pas sur la précédente), il
// faut donc redire tout ce qui s'en écarte, d'où les étalements `...pose`. Lame :
// gRz = -1,57 la couche vers l'avant et gRy la fait alors tourner à l'horizontale
// (0 devant, +1,57 vers la caméra, ±3,14 derrière) ; gRz = 0 la dresse, +1,57 la
// renverse vers l'arrière.

import type { ExtraAction, MoveK } from './moveAnims';
import type { SabreMove } from '../game/moves-sabre';

type P = Partial<Record<MoveK, number>>;
const TAU = Math.PI * 2;
const PORTEE = 0.625;
/** Lame couchée à l'horizontale. */
const PLAT = -Math.PI / 2;

// --- Levée de filets : trois traits horizontaux, haut, milieu, à l'arête -------------

const haut: P = { hipsY: 0.95, lean: 0.1, hipL: 0.45, kneeL: -0.45, hipR: -0.35, kneeR: -0.25, two: 0, lIK: 1, lx: -0.3, ly: 0.35, lz: 0.45, gRz: PLAT };
const milieu: P = { hipsY: 0.76, lean: 0.22, hipL: 0.95, kneeL: -1.25, hipR: -0.35, kneeR: -0.85, two: 0, lIK: 1, lx: -0.35, ly: 0.3, lz: 0.45, gRz: PLAT };
/** Genou droit à terre. */
const arete: P = { hipsY: 0.56, lean: 0.22, hipL: 1.45, kneeL: -1.8, hipR: -0.15, kneeR: -1.6, two: 0, lIK: 1, lx: -0.4, ly: 0.3, lz: 0.45, gRz: PLAT, headP: 0.12 };

// --- Lame au repos : rangée le long du corps --------------------------------------

const range: P = {
  hipsY: 0.9, lean: 0.14, twist: 0.3, headP: 0.34, hipL: 0.55, kneeL: -0.7, hipR: -0.4, kneeR: -0.45,
  two: 0, lIK: 1, lx: 0.12, ly: 0.2, lz: 0.02, gx: 0.14, gy: 0.22, gz: -0.38, gRy: 3.12, gRz: -2.02,
};
const eclairSorti: P = {
  rootX: 0.62, hipsY: 0.72, lean: 0.34, twist: -0.6, headP: -0.12, hipL: 1.15, kneeL: -1.15, hipR: -0.9, kneeR: -0.12,
  two: 0, lIK: 1, lx: -0.45, ly: 0.3, lz: 0.4, gx: 0.6, gy: 0.66, gz: -0.42, gRy: -0.35, gRz: -1.42,
};

// --- Tranche tirée ------------------------------------------------------------

const posee: P = {
  rootX: 0.34, hipsY: 0.76, lean: 0.34, twist: -0.3, headP: 0.14, hipL: 0.95, kneeL: -1.05, hipR: -0.7, kneeR: -0.3,
  two: 0, lIK: 1, lx: -0.35, ly: 0.4, lz: 0.45, gx: 0.6, gy: 0.68, gz: -0.3, gRz: -1.08,
};
const tiree: P = {
  rootX: -0.3, hipsY: 0.78, lean: -0.06, twist: 0.72, headY: -0.55, headP: 0.12, hipL: 0.85, kneeL: -0.2, hipR: -0.35, kneeR: -1.05,
  two: 0, lIK: 1, lx: 0.55, ly: 0.72, lz: 0.2, gx: -0.22, gy: 0.34, gz: -0.55, gRz: -1.98,
};

// --- Contre-courant -----------------------------------------------------------

const glisse: P = {
  hipsY: 0.53, lean: 0.56, twist: 0.3, headP: -0.36, hipL: 1.45, kneeL: -1.4, hipR: -0.95, kneeR: -0.65,
  two: 0, lIK: 1, lx: 0.55, ly: 0.5, lz: 0.3, gx: -0.12, gy: 0.34, gz: -0.55, gRy: 2.95, gRz: -1.7,
};

const GESTES: Record<SabreMove, ExtraAction> = {
  leveeFilets: {
    dur: 1.28, from: 'guard', hits: [0.27, 0.52, 0.8],
    keys: [
      { t: 0, p: {} },
      // Premier filet, à hauteur de poitrine.
      { t: 0.14, ease: 'io', p: { ...haut, rootX: -0.08, twist: 0.6, gx: 0.02, gy: 0.82, gz: -0.55, gRy: 2.75 } },
      { t: 0.21, ease: 'lin', p: { ...haut, rootX: -0.1, twist: 0.66, gx: 0.0, gy: 0.83, gz: -0.55, gRy: 2.85 } },
      { t: 0.27, ease: 'in', p: { ...haut, rootX: 0.16, twist: -0.4, gx: 0.66, gy: 0.78, gz: -0.3, gRy: 0.0 } },
      { t: 0.32, ease: 'out', p: { ...haut, rootX: 0.19, twist: -0.62, gx: 0.45, gy: 0.77, gz: -0.12, gRy: -1.1 } },
      // Deuxième, au revers, plus bas.
      { t: 0.44, ease: 'io', p: { ...milieu, rootX: 0.1, twist: -0.6, gx: 0.42, gy: 0.5, gz: -0.12, gRy: -1.35 } },
      { t: 0.52, ease: 'in', p: { ...milieu, rootX: 0.28, twist: 0.3, gx: 0.66, gy: 0.46, gz: -0.4, gRy: 0.35 } },
      { t: 0.58, ease: 'out', p: { ...milieu, rootX: 0.3, twist: 0.65, gx: 0.16, gy: 0.46, gz: -0.6, gRy: 2.1 } },
      // L'arête : un genou à terre, au ras de la planche.
      { t: 0.69, ease: 'io', p: { ...arete, rootX: 0.1, twist: 0.65, gx: 0.0, gy: 0.3, gz: -0.55, gRy: 2.8 } },
      { t: 0.74, ease: 'lin', p: { ...arete, rootX: 0.08, twist: 0.7, gx: -0.02, gy: 0.3, gz: -0.55, gRy: 2.88 } },
      { t: 0.8, ease: 'in', p: { ...arete, rootX: 0.38, twist: -0.35, gx: 0.68, gy: 0.24, gz: -0.34, gRy: 0.0 } },
      { t: 0.92, ease: 'out', p: { ...arete, rootX: 0.42, twist: -0.62, gx: 0.45, gy: 0.3, gz: -0.14, gRy: -1.15 } },
      { t: 1, ease: 'io', p: { rootX: 0.2, hipsY: 0.8, twist: -0.2, gx: 0.45, gy: 0.4, gz: -0.3, gRz: -1.2, two: 0, lIK: 1, lx: 0.0, ly: 0.2, lz: 0.45 } },
    ],
  },

  // Pointe à la charnière : la main gauche tient la coquille, estoc court, le
  // poignet tourne (gRx roule la lame autour de son axe), puis fait levier.
  couteauHuitre: {
    dur: 1.0, from: 'guard', hits: [0.46],
    keys: [
      { t: 0, p: {} },
      { t: 0.18, ease: 'io', p: { rootX: -0.08, hipsY: 0.8, lean: 0.3, twist: 0.45, headP: 0.24, two: 0, lIK: 1, lx: 0.58, ly: 0.52, lz: 0.16, gx: -0.02, gy: 0.5, gz: -0.48, gRz: -1.4, hipL: 0.75, kneeL: -0.95, hipR: -0.3, kneeR: -0.75 } },
      { t: 0.34, ease: 'lin', p: { rootX: -0.14, hipsY: 0.77, lean: 0.34, twist: 0.6, headP: 0.28, two: 0, lIK: 1, lx: 0.58, ly: 0.5, lz: 0.16, gx: -0.14, gy: 0.52, gz: -0.48, gRz: -1.36, hipL: 0.8, kneeL: -1.05, hipR: -0.3, kneeR: -0.85 } },
      { t: 0.46, ease: 'in', p: { rootX: 0.42, hipsY: 0.74, lean: 0.4, twist: -0.38, headP: 0.1, two: 0, lIK: 1, lx: 0.45, ly: 0.36, lz: 0.3, gx: 0.64, gy: 0.82, gz: -0.3, gRz: -1.22, hipL: 1.1, kneeL: -1.15, hipR: -0.85, kneeR: -0.15 } },
      // Il tourne, sans les doigts.
      { t: 0.62, ease: 'io', p: { rootX: 0.45, hipsY: 0.73, lean: 0.42, twist: -0.42, side: 0.16, headP: 0.14, two: 0, lIK: 1, lx: 0.42, ly: 0.34, lz: 0.3, gx: 0.64, gy: 0.82, gz: -0.3, gRx: 3.1, gRz: -1.22, hipL: 1.12, kneeL: -1.2, hipR: -0.85, kneeR: -0.15 } },
      { t: 0.72, ease: 'out', p: { rootX: 0.36, hipsY: 0.84, lean: 0.14, twist: -0.3, headP: -0.08, two: 0, lIK: 1, lx: 0.4, ly: 0.3, lz: 0.32, gx: 0.54, gy: 0.94, gz: -0.36, gRx: 3.1, gRz: -0.62, hipL: 0.85, kneeL: -0.8, hipR: -0.6, kneeR: -0.2 } },
      { t: 0.84, ease: 'lin', p: { rootX: 0.35, hipsY: 0.85, lean: 0.12, twist: -0.28, headP: -0.08, two: 0, lIK: 1, lx: 0.4, ly: 0.3, lz: 0.32, gx: 0.53, gy: 0.96, gz: -0.36, gRx: 3.1, gRz: -0.58, hipL: 0.82, kneeL: -0.78, hipR: -0.58, kneeR: -0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.16, gx: 0.45, gy: 0.42, gz: -0.2, gRz: -1.1 } },
    ],
  },

  // Mille entailles : lame tenue haut, pointe vers le bas, qui pique six fois.
  attendri: {
    dur: 1.18, from: 'guard', hits: [0.32, 0.4, 0.48, 0.56, 0.64, 0.72],
    keys: (() => {
      const corps: P = { two: 0, lIK: 1, lx: -0.28, ly: 0.22, lz: 0.22, hipL: 0.8, kneeL: -0.85, hipR: -0.55, kneeR: -0.4 };
      const arme: P = { ...corps, rootX: -0.04, hipsY: 0.93, lean: -0.02, twist: 0.45, headP: 0.1, gx: 0.04, gy: 1.04, gz: -0.55, gRz: -2.02 };
      const pique = (i: number, x: number, y: number, z: number): P => ({ ...corps, rootX: 0.16 + i * 0.035, hipsY: 0.8, lean: 0.3, twist: -0.3, headP: 0.2, gx: x, gy: y, gz: z, gRz: -2.06 });
      const retrait = (i: number, z: number): P => ({ ...corps, rootX: 0.12 + i * 0.035, hipsY: 0.84, lean: 0.2, twist: 0.08, headP: 0.18, gx: 0.08, gy: 0.98, gz: z, gRz: -1.92 });
      return [
        { t: 0, p: {} },
        { t: 0.17, ease: 'io', p: arme },
        { t: 0.26, ease: 'lin', p: { ...arme, gx: 0.0, gy: 1.07, twist: 0.52 } },
        { t: 0.32, ease: 'in', p: pique(0, 0.66, 0.74, -0.36) },
        { t: 0.36, ease: 'out', p: retrait(0, -0.2) },
        { t: 0.4, ease: 'in', p: pique(1, 0.6, 0.55, -0.14) },
        { t: 0.44, ease: 'out', p: retrait(1, -0.45) },
        { t: 0.48, ease: 'in', p: pique(2, 0.68, 0.84, -0.44) },
        { t: 0.52, ease: 'out', p: retrait(2, -0.24) },
        { t: 0.56, ease: 'in', p: pique(3, 0.56, 0.5, -0.5) },
        { t: 0.6, ease: 'out', p: retrait(3, -0.12) },
        { t: 0.64, ease: 'in', p: pique(4, 0.68, 0.72, -0.1) },
        { t: 0.68, ease: 'out', p: retrait(4, -0.4) },
        { t: 0.72, ease: 'in', p: pique(5, 0.7, 0.55, -0.32) },
        // Il chasse la goutte et garde la pose.
        { t: 0.83, ease: 'out', p: { ...corps, rootX: 0.24, hipsY: 0.88, lean: 0.06, twist: 0.3, headP: 0.3, gx: 0.3, gy: 0.36, gz: -0.55, gRz: -2.3 } },
        { t: 0.9, ease: 'lin', p: { ...corps, rootX: 0.23, hipsY: 0.89, lean: 0.05, twist: 0.32, headP: 0.32, gx: 0.29, gy: 0.36, gz: -0.55, gRz: -2.33 } },
        { t: 1, ease: 'io', p: { rootX: 0.14, gx: 0.42, gy: 0.4, gRz: -1.1 } },
      ];
    })(),
  },

  // Pelage au ruban : trois tours qui montent, des chevilles aux épaules, main
  // gauche écartée pour l'équilibre.
  ruban: {
    dur: 1.3, from: 'guard', hits: [0.34, 0.53, 0.72],
    keys: (() => {
      const bras: P = { two: 0, lIK: 1, lx: -0.25, ly: 0.7, lz: 0.85, gRz: PLAT };
      return [
        { t: 0, p: {} },
        { t: 0.15, ease: 'io', p: { ...bras, hipsY: 0.6, lean: 0.34, twist: 0.95, headY: -0.4, headP: 0.1, gx: 0.02, gy: 0.22, gz: -0.55, gRy: 2.3, hipL: 1.25, kneeL: -1.7, hipR: -0.2, kneeR: -1.35 } },
        { t: 0.21, ease: 'lin', p: { ...bras, hipsY: 0.58, lean: 0.36, twist: 1.1, headY: -0.45, headP: 0.1, gx: 0.0, gy: 0.22, gz: -0.55, gRy: 2.45, hipL: 1.28, kneeL: -1.75, hipR: -0.2, kneeR: -1.4 } },
        { t: 0.34, ease: 'in', p: { ...bras, rootX: 0.1, hipsY: 0.68, lean: 0.24, twist: -TAU + 0.1, gx: 0.6, gy: 0.3, gz: -0.42, gRy: 0.15, hipL: 0.9, kneeL: -1.2, hipR: -0.3, kneeR: -0.9 } },
        { t: 0.53, ease: 'lin', p: { ...bras, rootX: 0.22, hipsY: 0.86, lean: 0.14, twist: -2 * TAU + 0.1, gx: 0.6, gy: 0.52, gz: -0.42, gRy: 0.15, hipL: 0.55, kneeL: -0.65, hipR: -0.3, kneeR: -0.45 } },
        { t: 0.72, ease: 'lin', p: { ...bras, rootX: 0.32, rootY: 0.14, hipsY: 0.99, lean: 0.04, twist: -3 * TAU + 0.1, gx: 0.6, gy: 0.76, gz: -0.42, gRy: 0.15, gRz: -1.42, hipL: 0.3, kneeL: -0.5, hipR: -0.25, kneeR: -0.6 } },
        // Emporté par l'élan, il finit bras ouverts, lame haute : le ruban est entier.
        { t: 0.84, ease: 'out', p: { ...bras, rootX: 0.3, rootY: 0, hipsY: 0.94, lean: -0.06, twist: -3 * TAU - 0.6, headP: -0.14, gx: 0.42, gy: 0.98, gz: -0.5, gRy: -0.25, gRz: -0.75, hipL: 0.45, kneeL: -0.45, hipR: -0.45, kneeR: -0.2 } },
        { t: 0.91, ease: 'lin', p: { ...bras, rootX: 0.29, hipsY: 0.94, lean: -0.07, twist: -3 * TAU - 0.64, headP: -0.16, gx: 0.41, gy: 0.99, gz: -0.5, gRy: -0.25, gRz: -0.72, hipL: 0.45, kneeL: -0.45, hipR: -0.45, kneeR: -0.2 } },
        { t: 1, ease: 'io', p: { rootX: 0.16, twist: -3 * TAU, gx: 0.45, gy: 0.44, gz: -0.3, gRz: -1.1 } },
      ];
    })(),
  },

  // Tranches transparentes : penché sur la planche, main gauche à plat, cinq traits
  // en biais tirés vers soi, lame couchée.
  lamesTransparentes: {
    dur: 1.2, from: 'guard', hits: [0.23, 0.37, 0.51, 0.65, 0.79],
    keys: (() => {
      const corps: P = { two: 0, lIK: 1, lx: 0.46, ly: 0.34, lz: 0.16, hipL: 0.75, kneeL: -0.95, hipR: -0.45, kneeR: -0.5, gRx: 1.3 };
      const leve = (i: number): P => ({ ...corps, rootX: i * 0.06, hipsY: 0.82, lean: 0.34, twist: -0.18, headP: 0.22, gx: 0.6, gy: 0.96, gz: -0.36, gRy: -0.1, gRz: -0.3 });
      const tire = (i: number): P => ({ ...corps, rootX: 0.05 + i * 0.065, hipsY: 0.76, lean: 0.46, twist: 0.35, headP: 0.28, gx: 0.06, gy: 0.34, gz: -0.55, gRy: -0.3, gRz: -1.7 });
      return [
        { t: 0, p: {} },
        { t: 0.12, ease: 'io', p: leve(0) },
        { t: 0.17, ease: 'lin', p: { ...leve(0), gy: 0.99, gx: 0.62, gRz: -0.24 } },
        { t: 0.23, ease: 'in', p: tire(0) },
        { t: 0.31, ease: 'io', p: leve(1) },
        { t: 0.37, ease: 'in', p: tire(1) },
        { t: 0.45, ease: 'io', p: leve(2) },
        { t: 0.51, ease: 'in', p: tire(2) },
        { t: 0.59, ease: 'io', p: leve(3) },
        { t: 0.65, ease: 'in', p: tire(3) },
        { t: 0.73, ease: 'io', p: leve(4) },
        { t: 0.79, ease: 'in', p: tire(4) },
        { t: 0.9, ease: 'out', p: { ...tire(4), gx: -0.04, gy: 0.32, twist: 0.5, headP: 0.14 } },
        { t: 1, ease: 'io', p: { rootX: 0.2, gx: 0.45, gy: 0.4, gz: -0.25, gRz: -1.1 } },
      ];
    })(),
  },

  // Tranche tirée : lame posée loin devant, immobile, puis une seule longue
  // traction jusque derrière la hanche, comme on bande un arc.
  trancheTiree: {
    dur: 1.3, from: 'guard', hits: [0.56],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'io', p: { ...posee, gy: 0.82, gRz: -0.7 } },
      { t: 0.3, ease: 'out', p: posee },
      { t: 0.42, ease: 'lin', p: { ...posee, rootX: 0.37, lean: 0.37, gx: 0.62, gRz: -1.02 } },
      { t: 0.66, ease: 'io', p: tiree },
      { t: 0.84, ease: 'lin', p: { ...tiree, rootX: -0.34, gx: -0.25, gy: 0.33, lean: -0.08 } },
      { t: 1, ease: 'io', p: { rootX: 0.0, gx: 0.36, gy: 0.4, gz: -0.3, gRz: -1.1 } },
    ],
  },

  // Aller-retour mi-cuit : à genoux, il passe la lame sur la braise, puis un trait
  // ardent à l'aller et un autre au retour.
  misACuit: {
    dur: 1.3, from: 'guard', hits: [0.62],
    keys: (() => {
      const braise: P = { rootX: -0.04, hipsY: 0.57, lean: 0.34, twist: 0.1, headP: 0.3, two: 0, lIK: 1, lx: 0.42, ly: 0.4, lz: 0.36, hipL: 1.4, kneeL: -1.75, hipR: -0.15, kneeR: -1.6, gz: -0.4, gRz: PLAT, gRy: -0.2 };
      const debout: P = { hipsY: 0.86, lean: 0.14, two: 0, lIK: 1, lx: -0.35, ly: 0.45, lz: 0.45, hipL: 0.75, kneeL: -0.75, hipR: -0.55, kneeR: -0.3, gRz: PLAT };
      return [
        { t: 0, p: {} },
        { t: 0.16, ease: 'io', p: { ...braise, gx: 0.62, gy: 0.26 } },
        { t: 0.27, ease: 'io', p: { ...braise, gx: 0.28, gy: 0.24, twist: 0.3 } },
        { t: 0.37, ease: 'io', p: { ...braise, gx: 0.64, gy: 0.25, twist: -0.05 } },
        { t: 0.52, ease: 'io', p: { ...debout, rootX: -0.14, twist: 0.7, headY: -0.3, gx: -0.02, gy: 0.82, gz: -0.55, gRy: 2.75 } },
        { t: 0.56, ease: 'lin', p: { ...debout, rootX: -0.16, twist: 0.75, headY: -0.32, gx: -0.04, gy: 0.83, gz: -0.55, gRy: 2.85 } },
        // Aller…
        { t: 0.62, ease: 'in', p: { ...debout, rootX: 0.34, hipsY: 0.76, twist: -0.45, gx: 0.66, gy: 0.54, gz: -0.3, gRy: -0.15 } },
        { t: 0.68, ease: 'out', p: { ...debout, rootX: 0.37, hipsY: 0.75, twist: -0.65, gx: 0.44, gy: 0.5, gz: -0.12, gRy: -1.2 } },
        // … retour, en remontant.
        { t: 0.77, ease: 'io', p: { ...debout, rootX: 0.42, twist: 0.15, gx: 0.66, gy: 0.82, gz: -0.4, gRy: 0.25, gRz: -1.0 } },
        { t: 0.9, ease: 'out', p: { ...debout, rootX: 0.42, hipsY: 0.93, lean: -0.04, twist: 0.45, headP: -0.12, gx: 0.34, gy: 1.04, gz: -0.55, gRy: 0.3, gRz: -0.45 } },
        { t: 1, ease: 'io', p: { rootX: 0.18, gx: 0.45, gy: 0.42, gz: -0.25, gRz: -1.1 } },
      ];
    })(),
  },

  // Contre-courant : il s'aplatit, glisse sous les coups lame derrière lui, et le
  // trait sort à l'arrivée.
  courant: {
    dur: 1.15, from: 'guard', hits: [0.62],
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { ...glisse, rootX: -0.3, hipsY: 0.62, lean: 0.4 } },
      { t: 0.24, ease: 'lin', p: { ...glisse, rootX: -0.34, hipsY: 0.6, lean: 0.42 } },
      { t: 0.38, ease: 'out', p: { ...glisse, rootX: 0.25 } },
      { t: 0.54, ease: 'lin', p: { ...glisse, rootX: 0.55, gRy: 3.05 } },
      { t: 0.62, ease: 'in', p: { rootX: 0.66, hipsY: 0.72, lean: 0.34, twist: -0.4, headP: -0.14, hipL: 1.15, kneeL: -1.15, hipR: -0.9, kneeR: -0.2, two: 0, lIK: 1, lx: -0.35, ly: 0.35, lz: 0.45, gx: 0.66, gy: 0.54, gz: -0.36, gRy: 0.0, gRz: -1.35 } },
      { t: 0.71, ease: 'out', p: { rootX: 0.68, hipsY: 0.9, lean: 0.0, twist: -0.75, headP: -0.2, hipL: 0.7, kneeL: -0.5, hipR: -0.7, kneeR: -0.1, two: 0, lIK: 1, lx: -0.45, ly: 0.3, lz: 0.42, gx: 0.46, gy: 1.0, gz: -0.45, gRy: 0.6, gRz: -0.75 } },
      { t: 0.86, ease: 'lin', p: { rootX: 0.69, hipsY: 0.91, lean: -0.02, twist: -0.78, headP: -0.22, hipL: 0.7, kneeL: -0.5, hipR: -0.7, kneeR: -0.1, two: 0, lIK: 1, lx: -0.46, ly: 0.3, lz: 0.42, gx: 0.45, gy: 1.01, gz: -0.45, gRy: 0.6, gRz: -0.72 } },
      { t: 1, ease: 'io', p: { rootX: 0.3, gx: 0.45, gy: 0.45, gz: -0.25, gRz: -1.1 } },
    ],
  },

  // Lame au repos : rangée, silence, un éclair, rengainée. La cible tombe après.
  couteauAuRepos: {
    dur: 1.3, from: 'guard', hits: [0.49],
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: range },
      // Presque rien ne bouge : il respire à peine et s'enfonce d'un cheveu.
      { t: 0.44, ease: 'lin', p: { ...range, hipsY: 0.83, lean: 0.24, headP: 0.4, hipL: 0.75, kneeL: -1.0, hipR: -0.45, kneeR: -0.65 } },
      { t: 0.49, ease: 'out', p: eclairSorti },
      { t: 0.66, ease: 'lin', p: { ...eclairSorti, rootX: 0.66, twist: -0.66, gRy: -0.45, lx: -0.48 } },
      // Il range la lame, sans se presser.
      { t: 0.82, ease: 'io', p: { ...range, rootX: 0.5, hipsY: 0.95, lean: 0.04, headP: 0.14 } },
      { t: 0.93, ease: 'lin', p: { ...range, rootX: 0.48, hipsY: 0.97, lean: 0.0, headP: 0.2 } },
      { t: 1, ease: 'io', p: { rootX: 0.24, gx: 0.3, gy: 0.34, gz: -0.32, gRy: 1.2, gRz: -1.6, two: 0 } },
    ],
  },

  // Le grand plateau : cinq traits croisés (dont un tour et deux en l'air), il
  // retombe et se fige, puis « sert ».
  grandPlateau: {
    dur: 2.0, from: 'guard', hits: [0.17, 0.25, 0.34, 0.45, 0.54, 0.83],
    keys: (() => {
      const une: P = { two: 0, lIK: 1, lx: -0.4, ly: 0.45, lz: 0.45 };
      const fige: P = { ...une, rootX: 0.3, hipsY: 0.56, lean: 0.4, twist: 0.7, headP: 0.34, headY: -0.3, hipL: 1.45, kneeL: -1.8, hipR: -0.2, kneeR: -1.55, lx: 0.5, ly: 0.4, lz: 0.25, gx: -0.2, gy: 0.62, gz: -0.55, gRy: 3.0, gRz: -1.1 };
      const servi: P = { ...une, rootX: 0.36, hipsY: 0.9, lean: 0.5, twist: -0.25, headP: 0.2, hipL: 0.6, kneeL: -0.55, hipR: -0.5, kneeR: -0.2, lx: -0.38, ly: 0.3, lz: 0.15, gx: 0.66, gy: 0.5, gz: -0.3, gRz: -1.12 };
      return [
        { t: 0, p: {} },
        { t: 0.1, ease: 'io', p: { ...une, rootX: -0.14, hipsY: 0.82, lean: 0.0, twist: 0.6, gx: -0.02, gy: 1.04, gz: -0.55, gRz: 1.15, hipL: 0.7, kneeL: -0.9, hipR: -0.3, kneeR: -0.7 } },
        // 1 : en biais, de l'épaule à la cheville.
        { t: 0.17, ease: 'in', p: { ...une, rootX: 0.2, hipsY: 0.74, lean: 0.34, twist: -0.4, gx: 0.66, gy: 0.46, gz: -0.3, gRz: -1.9, hipL: 1.0, kneeL: -1.1, hipR: -0.7, kneeR: -0.2 } },
        // 2 : en remontant.
        { t: 0.25, ease: 'io', p: { ...une, rootX: 0.26, hipsY: 0.92, lean: -0.06, twist: -0.6, gx: 0.5, gy: 1.0, gz: -0.45, gRz: -0.45, hipL: 0.6, kneeL: -0.5, hipR: -0.55, kneeR: -0.2 } },
        // 3 : un tour complet, lame à plat.
        { t: 0.34, ease: 'io', p: { ...une, rootX: 0.3, hipsY: 0.8, lean: 0.18, twist: -TAU, gx: 0.64, gy: 0.56, gz: -0.38, gRz: PLAT, hipL: 0.8, kneeL: -0.9, hipR: -0.5, kneeR: -0.45 } },
        // 4 : il bondit et tranche de haut.
        { t: 0.4, ease: 'out', p: { ...une, rootX: 0.3, rootY: 0.95, hipsY: 0.99, lean: -0.22, twist: -TAU + 0.5, headP: -0.1, gx: 0.02, gy: 1.1, gz: -0.55, gRz: 1.3, hipL: 1.35, kneeL: -2.0, hipR: -0.1, kneeR: -1.7 } },
        { t: 0.45, ease: 'in', p: { ...une, rootX: 0.38, rootY: 0.9, lean: 0.34, twist: -TAU - 0.4, gx: 0.66, gy: 0.4, gz: -0.3, gRz: -2.15, hipL: 1.4, kneeL: -2.0, hipR: -0.2, kneeR: -1.6 } },
        // 5 : et remonte, toujours en l'air.
        { t: 0.54, ease: 'in', p: { ...une, rootX: 0.42, rootY: 0.66, lean: -0.14, twist: -TAU - 0.55, headP: -0.1, gx: 0.44, gy: 1.04, gz: -0.48, gRz: -0.25, hipL: 0.9, kneeL: -1.3, hipR: -0.5, kneeR: -1.2 } },
        // Retombée : le gel.
        { t: 0.63, ease: 'in', p: { ...fige, twist: -TAU + 0.7 } },
        { t: 0.76, ease: 'lin', p: { ...fige, twist: -TAU + 0.74, hipsY: 0.55, headP: 0.38 } },
        { t: 0.83, ease: 'in', p: { ...servi, twist: -TAU - 0.25 } },
        { t: 0.95, ease: 'lin', p: { ...servi, twist: -TAU - 0.28, lean: 0.56, hipsY: 0.88, gy: 0.48 } },
        { t: 1, ease: 'io', p: { rootX: 0.18, twist: -TAU, gx: 0.45, gy: 0.42, gz: -0.25, gRz: -1.1 } },
      ];
    })(),
  },
};

/**
 * Ramène la poignée à portée du bras droit (épaule en (0 ; 0,74 ; -0,36) dans le
 * repère du torse, bras tendu 0,63 m) : sinon la main lâche le manche.
 */
function aPortee(a: ExtraAction): ExtraAction {
  return {
    ...a,
    keys: a.keys.map((k) => {
      const { gx, gy, gz } = k.p;
      if (gx === undefined || gy === undefined) return k;
      const z = gz ?? -0.12;
      const d = Math.hypot(gx, gy - 0.74, z + 0.36);
      if (d <= PORTEE) return k;
      const f = PORTEE / d;
      return { ...k, p: { ...k.p, gx: gx * f, gy: 0.74 + (gy - 0.74) * f, gz: -0.36 + (z + 0.36) * f } };
    }),
  };
}

export const SABRE_ACTIONS = Object.fromEntries(
  Object.entries(GESTES).map(([id, a]) => [id, aPortee(a)]),
) as Record<SabreMove, ExtraAction>;

/** Forme des morceaux d'un ennemi vaincu (repli si sabre-fx ne le sépare pas). */
export const SABRE_CUTS: Record<SabreMove, 'tranches' | 'julienne' | 'des'> = {
  leveeFilets: 'tranches', couteauHuitre: 'des', attendri: 'julienne', ruban: 'julienne', lamesTransparentes: 'tranches',
  trancheTiree: 'tranches', misACuit: 'tranches', courant: 'tranches', couteauAuRepos: 'tranches', grandPlateau: 'tranches',
};

/**
 * Coups qui avancent : fenêtre (instants normalisés) pendant laquelle répartir
 * `dash`, au lieu de déplacer Gaspard d'un bloc au premier impact.
 */
export const SABRE_DASH: Partial<Record<SabreMove, [number, number]>> = {
  couteauHuitre: [0.34, 0.46],
  courant: [0.24, 0.6],
};
