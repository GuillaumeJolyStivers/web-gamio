// Les dix gestes de « l'école du lélé » (CARAIBES.md, § 4), au format d'`EXTRA_ACTIONS`.
// Une silhouette par coup, lisible de loin : paumes qui se frottent sur le manche dressé
// tête en bas, ratissage de côté, saut à la louche, long armé immobile, lélé traîné au
// sol, pilonnage vertical, trois coups de gourdin, roulade, moulinet, grande touille.
//
// Rappels (voir moveAnims-sabre.ts) : chaque clé est posée sur la GARDE. gRz = -1,57
// couche le lélé vers l'avant (gRy le tourne alors à l'horizontale), 0 le dresse tête en
// l'air, ±3,14 le met tête en bas. Les étoiles du lélé sont à 1,1 m de la poignée.

import type { ExtraAction, MoveK } from './moveAnims';
import type { LeleMove } from '../game/moves-lele';

type P = Partial<Record<MoveK, number>>;
const TAU = Math.PI * 2;
const PORTEE = 0.625;
const PLAT = -Math.PI / 2;

/** La main gauche quitte le manche et vise un point du torse. */
const libre = (lx: number, ly: number, lz: number): P => ({ two: 0, lIK: 1, lx, ly, lz });

const GESTES: Record<LeleMove, ExtraAction> = {
  // Tour de lélé : tête en bas devant lui, il roule le manche entre ses paumes, qui
  // glissent en sens inverse ; il s'enfonce puis se redresse à mesure que ça monte.
  tourLele: {
    dur: 1.1, from: 'guard', hits: [0.24, 0.36, 0.48, 0.6, 0.72],
    keys: (() => {
      const paumes = (s: number, k: number): P => ({
        rootX: 0.08, hipsY: 0.7 + k * 0.022, lean: 0.34 - k * 0.02, twist: -s * 0.2, headP: 0.3 - k * 0.04, shrug: s * 0.3,
        hipL: 0.95, kneeL: -1.15, hipR: -0.3, kneeR: -0.95,
        ...libre(0.46 + s * 0.16, 0.74 + k * 0.025, 0.02),
        gx: 0.46 - s * 0.15, gy: 0.74 + k * 0.025, gz: -0.24, gRz: -2.92, gRy: 0,
      });
      return [
        { t: 0, p: {} },
        { t: 0.14, ease: 'io', p: paumes(1, 0) },
        ...[0.2, 0.26, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68].map((t, i) => ({ t, ease: 'io' as const, p: paumes(i % 2 ? 1 : -1, i / 2) })),
        { t: 0.74, ease: 'io', p: paumes(1, 5) },
        // Il remonte le lélé, la mousse avec.
        { t: 0.86, ease: 'out', p: { rootX: 0.06, hipsY: 0.94, lean: -0.08, headP: -0.2, ...libre(0.1, 0.5, 0.5), gx: 0.5, gy: 0.98, gz: -0.34, gRz: -2.3 } },
        { t: 1, ease: 'io', p: { rootX: 0.1, gx: 0.45, gy: 0.45, gz: -0.2, gRz: -1.0 } },
      ];
    })(),
  },

  // Chiquetaille : le lélé à l'horizontale pique puis ratisse vers lui, un coup à
  // gauche, un coup à droite, de plus en plus large.
  chiquetaille: {
    dur: 0.95, from: 'guard', hits: [0.26, 0.4, 0.54, 0.7],
    keys: (() => {
      const pique = (s: number, y: number, x: number): P => ({
        rootX: x, hipsY: 0.74, lean: 0.4, twist: -s * 0.45, headP: 0.2, hipL: 1.0, kneeL: -1.1, hipR: -0.6, kneeR: -0.45,
        two: 1, gx: 0.66, gy: y, gz: -0.26, gRz: -1.95, gRy: s * 0.42,
      });
      const ratisse = (s: number, x: number): P => ({
        rootX: x - 0.12, hipsY: 0.84, lean: -0.02, twist: s * 0.7, headP: 0.1, headY: -s * 0.25, hipL: 0.6, kneeL: -0.45, hipR: -0.3, kneeR: -0.8,
        two: 1, gx: 0.14, gy: 0.58, gz: -0.3 - s * 0.16, gRz: -1.3, gRy: -s * 0.55,
      });
      return [
        { t: 0, p: {} },
        { t: 0.14, ease: 'io', p: ratisse(1, 0) },
        { t: 0.26, ease: 'in', p: pique(1, 0.6, 0.18) },
        { t: 0.34, ease: 'out', p: ratisse(-1, 0.2) },
        { t: 0.4, ease: 'in', p: pique(-1, 0.46, 0.26) },
        { t: 0.48, ease: 'out', p: ratisse(1, 0.28) },
        { t: 0.54, ease: 'in', p: pique(1, 0.68, 0.34) },
        { t: 0.63, ease: 'out', p: { ...ratisse(-1, 0.34), gy: 0.95, gRz: -0.6 } },
        { t: 0.7, ease: 'in', p: pique(-1, 0.42, 0.46) },
        { t: 0.86, ease: 'out', p: { ...ratisse(1, 0.4), gx: 0.2, twist: 0.8 } },
        { t: 1, ease: 'io', p: { rootX: 0.16, gx: 0.45, gy: 0.42, gz: -0.2, gRz: -1.1 } },
      ];
    })(),
  },

  // Lâcher à la cuillère : il bondit, lélé levé comme une louche, la main gauche pince
  // la pâte au bout ; il la lâche de haut et retombe accroupi devant la friture.
  lacherCuillere: {
    dur: 1.0, from: 'guard', hits: [0.56],
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { hipsY: 0.62, lean: 0.34, hipL: 1.0, kneeL: -1.6, hipR: 0.1, kneeR: -1.3, gx: 0.3, gy: 0.3, gRz: -2.1, ...libre(0.4, 0.3, 0.2) } },
      { t: 0.34, ease: 'out', p: { rootX: 0.16, rootY: 1.0, hipsY: 1.0, lean: -0.2, headP: -0.25, hipL: 1.4, kneeL: -2.1, hipR: 0.3, kneeR: -1.8, gx: 0.14, gy: 1.14, gz: -0.4, gRz: 0.75, ...libre(0.1, 1.2, 0.42) } },
      { t: 0.45, ease: 'out', p: { rootX: 0.26, rootY: 1.14, hipsY: 1.0, lean: -0.24, headP: -0.2, hipL: 1.5, kneeL: -2.2, hipR: 0.4, kneeR: -1.9, gx: 0.1, gy: 1.16, gz: -0.4, gRz: 0.95, ...libre(0.3, 1.25, 0.3) } },
      { t: 0.56, ease: 'in', p: { rootX: 0.5, rootY: 0.34, hipsY: 0.86, lean: 0.56, headP: 0.2, hipL: 1.2, kneeL: -1.4, hipR: -0.4, kneeR: -1.0, gx: 0.68, gy: 0.54, gz: -0.3, gRz: -2.05, ...libre(-0.3, 0.9, 0.55) } },
      { t: 0.66, ease: 'out', p: { rootX: 0.54, rootY: 0, hipsY: 0.55, lean: 0.62, headP: 0.3, hipL: 1.45, kneeL: -1.85, hipR: -0.2, kneeR: -1.6, gx: 0.64, gy: 0.34, gz: -0.3, gRz: -2.15, ...libre(-0.4, 0.75, 0.55) } },
      // Il se protège des éclaboussures.
      { t: 0.84, ease: 'io', p: { rootX: 0.34, hipsY: 0.76, lean: -0.18, twist: 0.35, headP: 0.1, headY: -0.45, shrug: 0.8, gx: 0.3, gy: 0.5, gRz: -1.5, ...libre(0.5, 1.0, 0.0) } },
      { t: 1, ease: 'io', p: { rootX: 0.2, gx: 0.45, gy: 0.42, gRz: -1.0 } },
    ],
  },

  // Blaff ! : un armé immense, à deux mains, dos cambré, TENU ; puis un seul plongeon
  // de tout le corps, lélé tête la première.
  blaff: {
    dur: 1.15, from: 'guard', hits: [0.56],
    keys: (() => {
      const arme: P = { rootX: -0.24, hipsY: 0.96, lean: -0.42, twist: 0, headP: -0.32, hipL: 0.7, kneeL: -0.6, hipR: -0.35, kneeR: -0.5, two: 1, gx: -0.02, gy: 1.2, gz: -0.2, gRz: 1.75 };
      const plonge: P = { rootX: 0.56, hipsY: 0.6, lean: 0.74, headP: 0.34, hipL: 1.4, kneeL: -1.6, hipR: -0.95, kneeR: -0.45, two: 1, gx: 0.66, gy: 0.36, gz: -0.18, gRz: -2.3 };
      return [
        { t: 0, p: {} },
        { t: 0.2, ease: 'io', p: arme },
        { t: 0.34, ease: 'io', p: { ...arme, rootY: 0.06, lean: -0.5, gRz: 2.0, shrug: 0.8 } },
        { t: 0.46, ease: 'io', p: { ...arme, rootY: 0.1, lean: -0.52, gRz: 2.08, shrug: 1 } },
        { t: 0.56, ease: 'in', p: plonge },
        { t: 0.66, ease: 'out', p: { ...plonge, hipsY: 0.55, lean: 0.82, gy: 0.3, gRz: -2.45 } },
        // Il reste là, trempé.
        { t: 0.82, ease: 'lin', p: { ...plonge, hipsY: 0.57, lean: 0.7, headY: -0.4, headP: 0.05 } },
        { t: 1, ease: 'io', p: { rootX: 0.24, gx: 0.45, gy: 0.42, gRz: -1.1, two: 1 } },
      ];
    })(),
  },

  // Roussir : un genou à terre, les étoiles raclent le sol, de ses pieds jusqu'au plus
  // loin, en un long arc ; puis il souffle la fumée.
  roussir: {
    dur: 1.05, from: 'guard', hits: [0.52],
    keys: (() => {
      const sol: P = { hipsY: 0.54, lean: 0.46, headP: 0.32, hipL: 1.45, kneeL: -1.85, hipR: -0.15, kneeR: -1.6, two: 1 };
      return [
        { t: 0, p: {} },
        { t: 0.2, ease: 'io', p: { ...sol, rootX: -0.14, twist: 0.8, headY: -0.35, gx: -0.08, gy: 0.42, gz: -0.5, gRz: -2.05, gRy: 2.3 } },
        { t: 0.3, ease: 'lin', p: { ...sol, rootX: -0.1, twist: 0.7, gx: 0.02, gy: 0.34, gz: -0.55, gRz: -2.25, gRy: 1.9 } },
        { t: 0.42, ease: 'lin', p: { ...sol, rootX: 0.06, twist: 0.3, gx: 0.34, gy: 0.3, gz: -0.55, gRz: -2.3, gRy: 0.9 } },
        { t: 0.52, ease: 'lin', p: { ...sol, rootX: 0.3, lean: 0.56, twist: -0.1, gx: 0.66, gy: 0.3, gz: -0.3, gRz: -2.12, gRy: 0.05 } },
        { t: 0.66, ease: 'out', p: { ...sol, rootX: 0.4, lean: 0.6, twist: -0.6, gx: 0.55, gy: 0.34, gz: -0.1, gRz: -2.1, gRy: -0.8 } },
        { t: 0.84, ease: 'io', p: { rootX: 0.22, hipsY: 0.9, lean: -0.04, headP: -0.16, shrug: 0.6, two: 0, lIK: 1, lx: 0.42, ly: 0.98, lz: 0.05, gx: 0.22, gy: 0.62, gz: -0.4, gRz: 0.6 } },
        { t: 1, ease: 'io', p: { rootX: 0.14, gx: 0.45, gy: 0.42, gRz: -1.0 } },
      ];
    })(),
  },

  // Coup de pilon : lélé dressé, genou levé, puis le bas du manche s'enfonce tout droit
  // au sol à ses pieds, de tout son poids. Une seconde fois pour le plaisir.
  coupPilon: {
    dur: 1.05, from: 'guard', hits: [0.54],
    keys: (() => {
      const haut: P = { hipsY: 0.99, lean: -0.14, headP: -0.12, hipR: 1.35, kneeR: -1.95, hipL: 0.1, kneeL: -0.15, two: 1, gx: 0.42, gy: 1.08, gz: -0.3, gRz: 0.06 };
      const bas: P = { rootX: 0.14, hipsY: 0.52, lean: 0.36, headP: 0.3, shrug: -0.4, hipL: 1.35, kneeL: -1.9, hipR: 0.75, kneeR: -1.75, two: 1, gx: 0.6, gy: 0.3, gz: -0.26, gRz: -0.1 };
      return [
        { t: 0, p: {} },
        { t: 0.24, ease: 'io', p: haut },
        { t: 0.4, ease: 'io', p: { ...haut, rootY: 0.12, gy: 1.16, lean: -0.2 } },
        { t: 0.54, ease: 'in', p: bas },
        { t: 0.62, ease: 'out', p: { ...bas, hipsY: 0.6, gy: 0.46 } },
        { t: 0.7, ease: 'in', p: bas },
        // Il tourne le pilon dans le mortier.
        { t: 0.8, ease: 'io', p: { ...bas, twist: 0.3, gRz: -0.14, gx: 0.54, gz: -0.36 } },
        { t: 0.88, ease: 'io', p: { ...bas, twist: -0.3, gRz: -0.05, gx: 0.62, gz: -0.18 } },
        { t: 1, ease: 'io', p: { rootX: 0.1, gx: 0.45, gy: 0.42, gRz: -1.0 } },
      ];
    })(),
  },

  // Ouvrir la coco : la main gauche tient la noix en l'air, deux petits coups secs, puis
  // il recule très loin et la fend.
  ouvrirCoco: {
    dur: 1.1, from: 'guard', hits: [0.24, 0.46, 0.76],
    keys: (() => {
      const tient: P = { rootX: 0.04, hipsY: 0.86, lean: 0.1, hipL: 0.6, kneeL: -0.65, hipR: -0.4, kneeR: -0.35, ...libre(0.6, 0.66, 0.02), headP: 0.14 };
      const arme: P = { ...tient, twist: 0.35, gx: 0.14, gy: 0.98, gz: -0.55, gRz: 0.8 };
      const tape: P = { ...tient, rootX: 0.14, twist: -0.25, lean: 0.24, gx: 0.34, gy: 0.82, gz: -0.3, gRz: -1.3 };
      return [
        { t: 0, p: {} },
        { t: 0.14, ease: 'io', p: arme },
        { t: 0.24, ease: 'in', p: tape },
        { t: 0.36, ease: 'out', p: arme },
        { t: 0.46, ease: 'in', p: tape },
        // Grand élan : tout le buste part en arrière.
        { t: 0.64, ease: 'io', p: { ...tient, rootX: -0.14, twist: 0.95, lean: -0.3, headY: -0.5, gx: -0.14, gy: 1.14, gz: -0.55, gRz: 1.9 } },
        { t: 0.76, ease: 'in', p: { ...tient, rootX: 0.36, hipsY: 0.72, twist: -0.6, lean: 0.46, hipL: 1.1, kneeL: -1.2, hipR: -0.8, kneeR: -0.3, gx: 0.6, gy: 0.5, gz: -0.26, gRz: -1.85 } },
        { t: 0.88, ease: 'out', p: { ...tient, rootX: 0.38, hipsY: 0.74, twist: -0.75, lean: 0.4, ...libre(0.0, 0.6, 0.7), gx: 0.4, gy: 0.36, gz: -0.26, gRz: -2.2 } },
        { t: 1, ease: 'io', p: { rootX: 0.16, gx: 0.45, gy: 0.42, gRz: -1.0 } },
      ];
    })(),
  },

  // Rouler le dombré : il se met en boule, roule à travers la file (la rotation du corps
  // est posée par lele-fx.ts) et se relève en pointant le lélé comme une rame.
  roulerDombre: {
    dur: 1.0, from: 'guard', hits: [0.64],
    keys: (() => {
      const boule: P = { hipsY: 0.55, lean: 0.95, headP: 0.6, shrug: 1, hipL: 2.0, kneeL: -2.5, hipR: 1.85, kneeR: -2.45, two: 1, gx: 0.4, gy: 0.42, gz: -0.42, gRz: PLAT, gRy: 1.57 };
      return [
        { t: 0, p: {} },
        { t: 0.14, ease: 'io', p: { rootX: -0.14, hipsY: 0.7, lean: 0.3, hipL: 1.1, kneeL: -1.5, hipR: -0.2, kneeR: -1.2, gx: 0.2, gy: 0.5, gRz: -1.57 } },
        { t: 0.24, ease: 'out', p: boule },
        { t: 0.55, ease: 'lin', p: boule },
        { t: 0.64, ease: 'out', p: { rootX: 0.3, hipsY: 0.76, lean: 0.34, headP: -0.2, hipL: 1.3, kneeL: -1.35, hipR: -1.0, kneeR: -0.15, two: 1, gx: 0.66, gy: 0.62, gz: -0.3, gRz: -1.6 } },
        { t: 0.82, ease: 'lin', p: { rootX: 0.32, hipsY: 0.8, lean: 0.26, twist: -0.2, headP: -0.24, hipL: 1.2, kneeL: -1.25, hipR: -0.9, kneeR: -0.15, two: 1, gx: 0.64, gy: 0.64, gz: -0.3, gRz: -1.5 } },
        { t: 1, ease: 'io', p: { rootX: 0.16, gx: 0.45, gy: 0.42, gRz: -1.0 } },
      ];
    })(),
  },

  // Lélé en moulinet : bras tendus, lélé à plat à hauteur de ventre, trois tours en
  // sautillant ; il finit étourdi, jambes écartées.
  leleMoulinet: {
    dur: 1.15, from: 'guard', hits: [0.28, 0.43, 0.58, 0.73],
    keys: (() => {
      const bras = (tours: number, y: number, saut: number): P => ({
        rootY: saut, hipsY: 0.86, lean: 0.08, twist: -tours * TAU, hipL: 0.45, kneeL: -0.55, hipR: -0.35, kneeR: -0.5,
        two: 1, gx: 0.66, gy: y, gz: -0.32, gRz: PLAT, gRy: 0.1,
      });
      return [
        { t: 0, p: {} },
        { t: 0.16, ease: 'io', p: { ...bras(0, 0.5, 0), twist: 1.2, gRy: 1.0, headY: -0.5, hipsY: 0.7, hipL: 1.1, kneeL: -1.4, hipR: -0.2, kneeR: -1.1 } },
        { t: 0.3, ease: 'in', p: bras(0.55, 0.56, 0.06) },
        { t: 0.45, ease: 'lin', p: bras(1.35, 0.5, 0.2) },
        { t: 0.6, ease: 'lin', p: bras(2.15, 0.6, 0.06) },
        { t: 0.75, ease: 'lin', p: bras(2.95, 0.52, 0.2) },
        { t: 0.86, ease: 'out', p: { ...bras(3, 0.56, 0), twist: -3 * TAU - 0.5, side: 0.18, lean: -0.1, hipsY: 0.8, hipL: 0.7, kneeL: -0.8, hipR: -0.7, kneeR: -0.3, gy: 0.4, gRz: -1.9 } },
        { t: 0.93, ease: 'io', p: { ...bras(3, 0.56, 0), twist: -3 * TAU + 0.25, side: -0.16, headP: 0.1, gy: 0.4, gRz: -1.9 } },
        { t: 1, ease: 'io', p: { rootX: 0.1, twist: -3 * TAU, gx: 0.45, gy: 0.42, gRz: -1.0 } },
      ];
    })(),
  },

  // La grande marmite : il plonge le lélé dans un énorme faitout qui monte du sol et
  // touille à grands cercles de tout le corps, puis arrache le tout vers le ciel.
  grandeMarmite: {
    dur: 2.3, from: 'guard', hits: [0.32, 0.48, 0.64, 0.84],
    keys: (() => {
      /** Un point de la grande touille : angle `a` sur le cercle. */
      const touille = (a: number, ample: number): P => ({
        rootX: 0.14 + Math.cos(a) * 0.1 * ample, hipsY: 0.74 + Math.sin(a) * 0.05, lean: 0.3 + Math.cos(a) * 0.24 * ample,
        twist: Math.sin(a) * 0.6 * ample, side: Math.sin(a) * 0.14 * ample, headP: 0.22, hipL: 0.95, kneeL: -1.1, hipR: -0.55, kneeR: -0.55,
        two: 1, gx: 0.46 + Math.cos(a) * 0.2 * ample, gy: 0.82, gz: -0.3 + Math.sin(a) * 0.28 * ample, gRz: -2.7, gRy: Math.sin(a) * 0.5,
      });
      const cercle = [0.26, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72].map((t, i) => ({ t, ease: 'lin' as const, p: touille(i * (Math.PI / 1.7), 0.65 + i * 0.09) }));
      return [
        { t: 0, p: {} },
        // Il lève le lélé à deux mains, comme pour ouvrir le service.
        { t: 0.1, ease: 'io', p: { hipsY: 0.98, lean: -0.24, headP: -0.3, two: 1, gx: 0.2, gy: 1.2, gz: -0.3, gRz: 0.1, hipL: 0.5, kneeL: -0.3, hipR: -0.4, kneeR: -0.2 } },
        { t: 0.19, ease: 'in', p: touille(0, 0.4) },
        ...cercle,
        { t: 0.78, ease: 'io', p: { rootX: 0.2, hipsY: 0.52, lean: 0.6, headP: 0.3, hipL: 1.45, kneeL: -1.85, hipR: -0.2, kneeR: -1.55, two: 1, gx: 0.62, gy: 0.42, gz: -0.28, gRz: -2.6 } },
        { t: 0.84, ease: 'in', p: { rootX: 0.14, rootY: 0.5, hipsY: 1.02, lean: -0.34, headP: -0.4, hipL: 0.9, kneeL: -1.3, hipR: -0.3, kneeR: -0.9, two: 1, gx: 0.24, gy: 1.22, gz: -0.3, gRz: 0.25 } },
        { t: 0.93, ease: 'out', p: { rootX: 0.14, hipsY: 0.92, lean: -0.1, headP: -0.1, two: 0, lIK: 1, lx: 0.0, ly: 0.2, lz: 0.55, gx: 0.3, gy: 1.06, gz: -0.45, gRz: 0.1 } },
        { t: 1, ease: 'io', p: { rootX: 0.1, gx: 0.45, gy: 0.45, gz: -0.2, gRz: -1.0 } },
      ];
    })(),
  },
};

/** Même garde-fou qu'au sabre : la poignée reste à portée du bras droit. */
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

export const LELE_ACTIONS = Object.fromEntries(
  Object.entries(GESTES).map(([id, a]) => [id, aPortee(a)]),
) as Record<LeleMove, ExtraAction>;

/** Forme des morceaux d'un ennemi vaincu. */
export const LELE_CUTS: Record<LeleMove, 'tranches' | 'julienne' | 'des'> = {
  tourLele: 'julienne', chiquetaille: 'julienne', lacherCuillere: 'des', blaff: 'des', roussir: 'des',
  coupPilon: 'des', ouvrirCoco: 'tranches', roulerDombre: 'des', leleMoulinet: 'julienne', grandeMarmite: 'des',
};

/** Coups qui avancent : fenêtre pendant laquelle répartir `dash`. */
export const LELE_DASH: Partial<Record<LeleMove, [number, number]>> = {
  lacherCuillere: [0.2, 0.55],
  roulerDombre: [0.24, 0.6],
};
