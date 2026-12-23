// Poses et actions d'Iris, au format du lecteur d'images-clés (pose.ts). Repère du
// torse : +X devant, -Z côté droit (celui de la caméra). Chaque main a une cible
// (rx, ry, rz / lx, ly, lz), une orientation d'objet tenu (rR*, angles en radians ;
// canon vers +X), et trois interrupteurs : `G` pistolet en main (sinon à l'étui),
// `H` poignet orienté par la pose (sinon dans le prolongement du bras), `S` moulinet.
//
// INSTANTS DE TIR (fraction de la durée ; `onHit(i)` est appelé à chacun) :
//   tirG, tirD : 0,34 (un projectile, bec gauche ou droit) ;
//   tirDouble  : 0,40 (i = 0 bec droit) et 0,42 (i = 1 bec gauche) ;
//   ultime     : huit tirs de 0,22 à 0,71, i pair = droit, impair = gauche,
//                puis le neuvième (i = 8) à 0,86 : la réaction en chaîne.
// `coteDuTir` donne le bec à employer.

import { type Key, type Pose, resolveKeys } from './pose';

export type IrisK =
  | 'rootX' | 'rootY' | 'hipsY' | 'lean' | 'twist' | 'side' | 'hipT' | 'headP' | 'headY' | 'headR' | 'shrug'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR'
  | 'rx' | 'ry' | 'rz' | 'rRx' | 'rRy' | 'rRz' | 'rG' | 'rH' | 'rS'
  | 'lx' | 'ly' | 'lz' | 'lRx' | 'lRy' | 'lRz' | 'lG' | 'lH' | 'lS'
  | 'carnet' | 'crayon' | 'f1' | 'f1x' | 'f1y' | 'f1z' | 'f2' | 'f2x' | 'f2y' | 'f2z' | 'bouche' | 'yeux' | 'sourcils';

export type IrisAction =
  | 'tirG' | 'tirD' | 'tirDouble' | 'recharge' | 'degaine' | 'rengaine' | 'emerveille' | 'hit' | 'ko' | 'releve'
  | 'victoireEclat' | 'victoireNote' | 'provocation' | 'arrivee' | 'ultime'
  | 'reposGribouille' | 'reposFlacon' | 'reposObserve'
  | 'victoireDrapeau' | 'provocMaracas' | 'reposPerroquet';

/** Repos : elle gribouille dans son carnet. */
export const REPOS: Pose<IrisK> = {
  rootX: 0, rootY: 0, hipsY: 0.928, lean: 0.01, twist: -0.06, side: 0.035, hipT: 0, headP: 0.2, headY: 0.06, headR: -0.06, shrug: 0,
  hipL: 0.08, kneeL: -0.12, hipR: -0.05, kneeR: -0.01,
  rx: 0.27, ry: 0.4, rz: -0.07, rRx: 0, rRy: 0, rRz: 0, rG: 0, rH: 0, rS: 0,
  lx: 0.24, ly: 0.33, lz: 0.13, lRx: 0, lRy: 0, lRz: 0, lG: 0, lH: 0, lS: 0,
  carnet: 1, crayon: 1, f1: 0, f1x: 0.3, f1y: 0.5, f1z: -0.2, f2: 0, f2x: 0.3, f2y: 0.5, f2z: 0.2, bouche: 0, yeux: 0, sourcils: 0,
};

/** Garde : de trois quarts, un pistolet pointé, l'autre prêt. */
export const GARDE: Pose<IrisK> = {
  ...REPOS,
  hipsY: 0.875, lean: 0.11, twist: 0.04, side: 0, headP: -0.02, headY: -0.04, headR: 0.05,
  hipL: 0.44, kneeL: -0.58, hipR: -0.3, kneeR: -0.28,
  rx: 0.36, ry: 0.36, rz: -0.39, rRy: 0.14, rRz: 0.02, rG: 1, rH: 1,
  lx: 0.33, ly: 0.53, lz: 0.2, lRy: -0.04, lRz: 0.14, lG: 1, lH: 1,
  carnet: 0, crayon: 0,
};

export interface IrisActionDef {
  dur: number;
  keys: Key<IrisK>[];
  hits?: number[];
  from: 'guard' | 'rest';
  hold?: boolean;
}

// Mains aux étuis (repère du torse, buste droit).
const ETUIS = { rx: 0.09, ry: 0.1, rz: -0.22, rRz: -1.57, rRy: 0, rH: 1, lx: 0.09, ly: 0.1, lz: 0.22, lRz: -1.57, lRy: 0, lH: 1 };
// Armes à la main, au repos haut : pour les attitudes jouées hors combat.
const ARMEE = { rG: 1, rH: 1, lG: 1, lH: 1, carnet: 0, crayon: 0 };

const tir = (p: 'r' | 'l'): IrisActionDef => {
  const s = p === 'r' ? -1 : 1;
  const k = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([n, v]) => [n.startsWith('$') ? p + n.slice(1) : n, v]));
  const bas = p === 'r' ? 0 : 0.14;
  return {
    dur: 0.44, from: 'guard', hits: [0.34],
    keys: [
      { t: 0, p: {} },
      { t: 0.2, ease: 'out', p: k({ $x: 0.25, $y: 0.42 + bas, $z: 0.3 * s, $Rz: 0.3, twist: 0.22 * s + 0.04, lean: 0.05, hipsY: 0.89 }) },
      { t: 0.34, ease: 'in', p: k({ $x: 0.52, $y: 0.47 + bas * 0.6, $z: 0.2 * s, $Rz: 0.0, $Ry: -0.04 * s, twist: -0.3 * s + 0.04, lean: 0.17, rootX: 0.07, hipsY: 0.855, headY: 0.08 * s, bouche: 0 }) },
      { t: 0.5, ease: 'out', p: k({ $x: 0.33, $y: 0.55 + bas * 0.6, $z: 0.22 * s, $Rz: 0.62, twist: -0.16 * s + 0.04, lean: 0.0, rootX: -0.05, hipsY: 0.885, headP: -0.1 }) },
      { t: 1, ease: 'io', p: {} },
    ],
  };
};

/** Huit tirs en toupie : les bras s'écartent, le corps fait quatre tours. */
function ultime(): IrisActionDef {
  const bras = { rx: 0.34, ry: 0.55, rz: -0.55, rRy: 0.75, rRz: 0.05, lx: -0.14, ly: 0.55, lz: 0.6, lRy: -2.4, lRz: 0.05 };
  const tours = Math.PI * 2;
  const keys: Key<IrisK>[] = [
    { t: 0, p: {} },
    { t: 0.1, ease: 'io', p: { hipsY: 0.76, twist: 0.9, lean: 0.24, rx: 0.14, ry: 0.42, rz: 0.12, rRy: -1.2, lx: 0.14, ly: 0.52, lz: -0.1, lRy: 1.2, hipL: 0.6, kneeL: -1.0, hipR: -0.4, kneeR: -0.8, yeux: 0, headP: 0.2, bouche: 0, sourcils: -0.3 } },
    { t: 0.2, ease: 'out', p: { ...bras, hipsY: 0.93, rootY: 0.12, twist: -0.6, lean: -0.04, hipL: 0.2, kneeL: -0.5, hipR: -0.14, kneeR: -0.15, bouche: 1, sourcils: 1, headP: -0.08 } },
  ];
  // Huit claquements : à chacun, la main qui tire se tend et le bec se relève.
  for (let i = 0; i < 8; i++) {
    const t = 0.22 + i * 0.07;
    const d = i % 2 === 0;
    keys.push({ t, ease: 'lin', p: { ...bras, twist: -0.6 - (tours * 3 * (i + 0.5)) / 8, rootY: 0.18 + 0.12 * Math.sin((i / 7) * Math.PI), hipsY: 0.93, ...(d ? { rx: 0.46, rz: -0.6 } : { lx: -0.22, lz: 0.68 }), hipL: 0.24, kneeL: -0.7, hipR: -0.1, kneeR: -0.2, bouche: 1, sourcils: 1 } });
    keys.push({ t: t + 0.034, ease: 'lin', p: { ...bras, twist: -0.6 - (tours * 3 * (i + 1)) / 8, rootY: 0.18 + 0.12 * Math.sin((i / 7) * Math.PI), ...(d ? { rRz: 0.5 } : { lRz: 0.5 }), hipL: 0.24, kneeL: -0.7, hipR: -0.1, kneeR: -0.2, bouche: 1, sourcils: 1 } });
  }
  const fin = -tours * 3;
  keys.push(
    { t: 0.8, ease: 'out', p: { twist: fin + 0.3, rootY: 0.34, hipsY: 0.96, rx: 0.1, ry: 0.98, rz: -0.34, rRz: 1.5, rRy: 0, lx: 0.1, ly: 0.98, lz: 0.34, lRz: 1.5, lRy: 0, hipL: 0.6, kneeL: -1.3, hipR: -0.1, kneeR: -0.9, headP: -0.3, bouche: 1, sourcils: 1 } },
    { t: 0.86, ease: 'in', p: { twist: fin, rootY: 0, hipsY: 0.72, rx: 0.5, ry: 0.34, rz: -0.42, rRz: -0.1, rRy: 0.3, lx: 0.5, ly: 0.36, lz: 0.4, lRz: -0.1, lRy: -0.3, hipL: 0.9, kneeL: -1.3, hipR: -0.6, kneeR: -0.6, lean: 0.4, headP: -0.2, bouche: 0 } },
    { t: 1, ease: 'io', p: { twist: fin - 0.12, hipsY: 0.86, rx: 0.14, ry: 0.76, rz: -0.48, rRz: 1.45, rRy: 0, lx: 0.3, ly: 0.36, lz: 0.34, lRz: 0, hipL: 0.4, kneeL: -0.5, hipR: -0.3, kneeR: -0.2, lean: 0.02, headP: -0.12, headY: 0.35, headR: 0.16, bouche: 0, yeux: 0 } },
  );
  return { dur: 2.6, from: 'guard', hits: [0.22, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.71, 0.86], keys };
}

export const IRIS_ACTIONS: Record<IrisAction, IrisActionDef> = {
  tirD: tir('r'),
  tirG: tir('l'),
  tirDouble: {
    dur: 0.66, from: 'guard', hits: [0.4, 0.42],
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rx: 0.16, ry: 0.5, rz: -0.24, rRz: 0.6, lx: 0.16, ly: 0.56, lz: 0.22, lRz: 0.6, lean: -0.06, hipsY: 0.9, twist: 0, sourcils: -0.4 } },
      { t: 0.4, ease: 'in', p: { rx: 0.52, ry: 0.44, rz: -0.19, rRz: 0, rRy: 0, lx: 0.52, ly: 0.5, lz: 0.19, lRz: 0, lRy: 0, lean: 0.24, rootX: 0.1, hipsY: 0.82, twist: 0, headP: 0.06, bouche: 1 } },
      { t: 0.6, ease: 'out', p: { rx: 0.22, ry: 0.62, rz: -0.4, rRz: 0.95, lx: 0.22, ly: 0.66, lz: 0.4, lRz: 0.95, lean: -0.16, rootX: -0.18, rootY: 0.06, hipsY: 0.89, headP: -0.14, bouche: 1, sourcils: 0.8 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Elle rengaine, jongle avec deux flacons, les vide dans les réservoirs, dégaine.
  recharge: {
    dur: 1.7, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.12, ease: 'io', p: { ...ETUIS, hipsY: 0.91, lean: 0.04, headP: 0.2, hipL: 0.2, kneeL: -0.3, hipR: -0.1, kneeR: -0.1 } },
      { t: 0.15, ease: 'lin', p: { ...ETUIS, rG: 0, lG: 0, hipsY: 0.91 } },
      { t: 0.26, ease: 'out', p: { rG: 0, lG: 0, rH: 0, lH: 0, rx: 0.34, ry: 0.42, rz: -0.24, lx: 0.34, ly: 0.42, lz: 0.24, f1: 1, f1x: 0.36, f1y: 0.45, f1z: -0.22, f2: 1, f2x: 0.36, f2y: 0.45, f2z: 0.22, headP: 0.05, hipsY: 0.89, bouche: 0 } },
      // Premier lancer croisé.
      { t: 0.4, ease: 'out', p: { rG: 0, lG: 0, rH: 0, lH: 0, rx: 0.34, ry: 0.56, rz: -0.2, lx: 0.34, ly: 0.38, lz: 0.24, f1: 1, f1x: 0.3, f1y: 1.08, f1z: 0.0, f2: 1, f2x: 0.36, f2y: 0.42, f2z: 0.22, headP: -0.34, sourcils: 0.8, bouche: 1 } },
      { t: 0.52, ease: 'io', p: { rG: 0, lG: 0, rH: 0, lH: 0, rx: 0.34, ry: 0.4, rz: -0.24, lx: 0.36, ly: 0.56, lz: 0.2, f1: 1, f1x: 0.36, f1y: 0.45, f1z: 0.22, f2: 1, f2x: 0.3, f2y: 1.12, f2z: 0.0, headP: -0.36, headY: 0.1, sourcils: 1, bouche: 1 } },
      { t: 0.64, ease: 'io', p: { rG: 0, lG: 0, rH: 0, lH: 0, rx: 0.34, ry: 0.56, rz: -0.2, lx: 0.34, ly: 0.4, lz: 0.24, f1: 1, f1x: 0.28, f1y: 1.0, f1z: -0.04, f2: 1, f2x: 0.36, f2y: 0.46, f2z: -0.22, headP: -0.26, sourcils: 0.8 } },
      // Les deux d'un coup dans les réservoirs : on presse.
      { t: 0.76, ease: 'io', p: { rG: 0, lG: 0, rH: 0, lH: 0, rx: 0.2, ry: 0.3, rz: -0.2, lx: 0.2, ly: 0.3, lz: 0.2, f1: 1, f1x: 0.2, f1y: 0.26, f1z: -0.2, f2: 1, f2x: 0.2, f2y: 0.26, f2z: 0.2, headP: 0.24, yeux: 0, hipsY: 0.9 } },
      { t: 0.84, ease: 'out', p: { ...ETUIS, rG: 0, lG: 0, f1: 0, f2: 0, hipsY: 0.87, headP: 0.1, yeux: 1 } },
      { t: 0.87, ease: 'lin', p: { ...ETUIS, hipsY: 0.87 } },
      { t: 1, ease: 'out', p: {} },
    ],
  },
  degaine: {
    dur: 0.85, from: 'guard',
    keys: [
      { t: 0, p: { ...REPOS } },
      { t: 0.3, ease: 'io', p: { ...ETUIS, rG: 0, lG: 0, carnet: 0, crayon: 0, hipsY: 0.82, lean: 0.16, headP: -0.06, sourcils: -0.4 } },
      { t: 0.34, ease: 'lin', p: { ...ETUIS, rG: 1, lG: 1, carnet: 0, crayon: 0, hipsY: 0.82, lean: 0.16 } },
      { t: 0.64, ease: 'out', p: { rx: 0.36, ry: 0.7, rz: -0.34, lx: 0.36, ly: 0.74, lz: 0.32, rS: 6.283, lS: 6.283, rRz: 0.1, lRz: 0.1, hipsY: 0.93, lean: -0.04, rootY: 0.05 } },
      { t: 1, ease: 'io', p: { rS: 6.283, lS: 6.283 } },
    ],
  },
  rengaine: {
    dur: 0.8, from: 'rest',
    keys: [
      { t: 0, p: { ...GARDE } },
      { t: 0.35, ease: 'out', p: { ...ARMEE, rx: 0.34, ry: 0.56, rz: -0.34, lx: 0.34, ly: 0.58, lz: 0.32, rS: -6.283, lS: -6.283 } },
      { t: 0.62, ease: 'io', p: { ...ETUIS, rG: 1, lG: 1, carnet: 0, crayon: 0, rS: -6.283, lS: -6.283, headP: 0.2 } },
      { t: 0.66, ease: 'lin', p: { ...ETUIS, rG: 0, lG: 0, rS: -6.283, lS: -6.283 } },
      { t: 1, ease: 'io', p: { rS: -6.283, lS: -6.283 } },
    ],
  },
  // Une réaction ! Elle sautille, les yeux ronds.
  emerveille: {
    dur: 1.6, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.12, ease: 'io', p: { hipsY: 0.82, lean: 0.14, hipL: 0.3, kneeL: -0.7, hipR: -0.2, kneeR: -0.55, bouche: 1, sourcils: 1 } },
      { t: 0.28, ease: 'out', p: { hipsY: 0.95, rootY: 0.2, lean: -0.1, twist: -0.12, rx: 0.14, ry: 0.7, rz: -0.54, rRz: 1.4, lx: 0.14, ly: 0.7, lz: 0.54, lRz: 1.5, lRy: 0, rRy: 0, headP: -0.2, headR: 0.14, hipL: 0.1, kneeL: -0.9, hipR: -0.05, kneeR: -0.15, bouche: 1, sourcils: 1.2 } },
      { t: 0.44, ease: 'in', p: { hipsY: 0.85, rootY: 0, lean: 0.12, rx: 0.18, ry: 0.6, rz: -0.5, rRz: 1.3, lx: 0.18, ly: 0.6, lz: 0.5, lRz: 1.4, headP: -0.05, hipL: 0.3, kneeL: -0.6, hipR: -0.2, kneeR: -0.45, bouche: 1, sourcils: 1 } },
      { t: 0.6, ease: 'out', p: { hipsY: 0.94, rootY: 0.09, lean: -0.04, rx: 0.14, ry: 0.72, rz: -0.54, rRz: 1.45, lx: 0.14, ly: 0.72, lz: 0.54, lRz: 1.5, headP: -0.14, headR: -0.12, hipL: 0.1, kneeL: -0.2, hipR: -0.1, kneeR: -0.1, bouche: 1, sourcils: 1.2 } },
      { t: 0.78, ease: 'io', p: { hipsY: 0.9, rootY: 0, lean: 0.14, rx: 0.3, ry: 0.55, rz: -0.3, rRz: 1.0, lx: 0.3, ly: 0.55, lz: 0.3, lRz: 1.0, headP: 0.08, headR: -0.05, bouche: 0, sourcils: 0.6 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  hit: {
    dur: 0.42, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'out', p: { rootX: -0.24, lean: -0.34, headP: -0.3, headR: 0.2, hipsY: 0.9, twist: -0.2, rx: 0.14, ry: 0.5, rz: -0.54, rRz: 0.9, lx: 0.2, ly: 0.56, lz: 0.5, lRz: 0.7, bouche: 2, yeux: 1, sourcils: -0.5 } },
      { t: 0.6, ease: 'io', p: { rootX: -0.12, lean: 0.2, headP: 0.14, hipsY: 0.83, twist: 0.16, bouche: 2, yeux: 1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  ko: {
    dur: 1.15, from: 'guard', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'out', p: { rootX: -0.24, lean: -0.4, headP: -0.36, hipsY: 0.86, rx: 0.14, ry: 0.86, rz: -0.44, rRz: 1.4, lx: 0.14, ly: 0.86, lz: 0.44, lRz: 1.4, bouche: 1, yeux: 0, sourcils: 1 } },
      { t: 0.64, ease: 'in', p: { rootX: -0.5, rootY: -0.68, lean: -1.5, headP: -0.05, hipsY: 0.9, hipL: 1.35, kneeL: -0.7, hipR: 1.0, kneeR: -0.2, rx: 0.1, ry: 0.72, rz: -0.66, rRz: 0.4, rRy: 1.4, lx: 0.1, ly: 0.72, lz: 0.66, lRz: 0.4, lRy: -1.4, bouche: 2, yeux: 1 } },
      { t: 0.8, ease: 'out', p: { rootX: -0.52, rootY: -0.58, lean: -1.34, headP: 0.2, hipsY: 0.9, hipL: 1.5, kneeL: -0.9, hipR: 1.2, kneeR: -0.55, rx: 0.14, ry: 0.68, rz: -0.6, rRy: 1.4, lx: 0.14, ly: 0.68, lz: 0.6, lRy: -1.4, bouche: 2, yeux: 1 } },
      { t: 1, ease: 'in', p: { rootX: -0.52, rootY: -0.69, lean: -1.48, headP: -0.12, headR: 0.28, hipsY: 0.9, hipL: 1.2, kneeL: -0.45, hipR: 0.95, kneeR: -0.15, rx: 0.02, ry: 0.6, rz: -0.62, rRz: 0, rRy: 1.6, lx: 0.02, ly: 0.6, lz: 0.62, lRz: 0, lRy: -1.6, bouche: 2, yeux: 1 } },
    ],
  },
  // Elle se redresse sur son séant, secoue la tête, bondit sur ses pieds.
  releve: {
    dur: 1.5, from: 'guard',
    keys: [
      { t: 0, p: {} },
      { t: 0.24, ease: 'io', p: { rootX: -0.36, rootY: -0.64, lean: -0.34, headP: 0.24, hipsY: 0.9, hipL: 1.5, kneeL: -0.9, hipR: 1.35, kneeR: -0.5, rx: -0.1, ry: 0.16, rz: -0.36, rRz: -0.6, rRy: 0.6, lx: -0.1, ly: 0.16, lz: 0.36, lRz: -0.6, lRy: -0.6, yeux: 1, bouche: 2 } },
      { t: 0.36, ease: 'io', p: { rootX: -0.34, rootY: -0.64, lean: -0.22, headP: 0.1, headY: 0.55, headR: 0.2, hipsY: 0.9, hipL: 1.5, kneeL: -0.9, hipR: 1.35, kneeR: -0.5, rx: -0.08, ry: 0.18, rz: -0.36, lx: -0.08, ly: 0.18, lz: 0.36, yeux: 1 } },
      { t: 0.46, ease: 'io', p: { rootX: -0.32, rootY: -0.62, lean: -0.18, headY: -0.55, headR: -0.2, hipsY: 0.9, hipL: 1.45, kneeL: -0.9, hipR: 1.3, kneeR: -0.5, rx: -0.06, ry: 0.2, rz: -0.36, lx: -0.06, ly: 0.2, lz: 0.36, yeux: 0 } },
      { t: 0.66, ease: 'io', p: { rootX: -0.14, rootY: -0.1, lean: 0.52, headP: -0.25, hipsY: 0.6, hipL: 1.25, kneeL: -2.0, hipR: 0.1, kneeR: -1.3, rx: 0.3, ry: 0.28, rz: -0.3, lx: 0.3, ly: 0.28, lz: 0.3, bouche: 0, sourcils: -0.4 } },
      { t: 0.82, ease: 'out', p: { rootX: 0, rootY: 0.16, lean: -0.08, hipsY: 0.93, hipL: 0.5, kneeL: -1.1, hipR: -0.1, kneeR: -0.4, rx: 0.26, ry: 0.76, rz: -0.34, rRz: 1.45, lx: 0.3, ly: 0.54, lz: 0.26, bouche: 1, sourcils: 1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // Victoire 1 : bond, les deux becs au ciel, clin d'œil à la caméra.
  victoireEclat: {
    dur: 1.9, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { ...ARMEE, hipsY: 0.76, lean: 0.24, rx: 0.3, ry: 0.3, rz: -0.2, lx: 0.3, ly: 0.3, lz: 0.2, hipL: 0.5, kneeL: -1.0, hipR: -0.35, kneeR: -0.8 } },
      { t: 0.36, ease: 'out', p: { ...ARMEE, rootY: 0.34, hipsY: 0.95, lean: -0.14, twist: -0.3, rx: -0.04, ry: 0.84, rz: -0.64, rRz: 1.35, lx: -0.04, ly: 0.98, lz: 0.56, lRz: 1.45, headP: -0.26, hipL: 0.7, kneeL: -1.6, hipR: -0.1, kneeR: -1.3, bouche: 1, sourcils: 1, rS: 6.283, lS: 6.283 } },
      { t: 0.56, ease: 'in', p: { ...ARMEE, rootY: 0, hipsY: 0.83, lean: 0.1, twist: -0.36, rx: 0.02, ry: 0.66, rz: -0.58, rRz: 1.4, lx: 0.24, ly: 0.4, lz: 0.34, lRz: -0.2, hipL: 0.45, kneeL: -0.7, hipR: -0.2, kneeR: -0.5, rS: 6.283, lS: 6.283 } },
      { t: 0.76, ease: 'out', p: { ...ARMEE, hipsY: 0.93, side: 0.1, lean: -0.06, twist: -0.4, rx: 0.0, ry: 0.62, rz: -0.6, rRz: 1.42, lx: 0.04, ly: 0.16, lz: 0.32, lRz: -0.9, headY: 0.55, headR: 0.2, headP: -0.08, hipL: 0.16, kneeL: -0.1, hipR: -0.25, kneeR: -0.3, rS: 6.283, lS: 6.283 } },
      { t: 1, ease: 'io', p: { ...ARMEE, hipsY: 0.932, side: 0.11, lean: -0.07, twist: -0.4, rx: 0.0, ry: 0.61, rz: -0.6, rRz: 1.44, lx: 0.04, ly: 0.16, lz: 0.32, lRz: -0.9, headY: 0.57, headR: 0.22, headP: -0.1, hipL: 0.16, kneeL: -0.1, hipR: -0.26, kneeR: -0.32, rS: 6.283, lS: 6.283 } },
    ],
  },
  // Victoire 2 : vite, c'est noté ! Elle écrit, puis brandit le carnet.
  victoireNote: {
    dur: 2.3, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.14, ease: 'io', p: { headP: 0.34, lean: 0.14, hipsY: 0.9, rx: 0.28, ry: 0.42, rz: -0.04, carnet: 1, crayon: 1, sourcils: 0.5 } },
      { t: 0.22, ease: 'io', p: { headP: 0.36, lean: 0.15, rx: 0.3, ry: 0.4, rz: 0.04, carnet: 1, crayon: 1 } },
      { t: 0.3, ease: 'io', p: { headP: 0.34, lean: 0.14, rx: 0.27, ry: 0.43, rz: -0.08, carnet: 1, crayon: 1 } },
      { t: 0.38, ease: 'io', p: { headP: 0.36, lean: 0.15, rx: 0.3, ry: 0.4, rz: 0.04, carnet: 1, crayon: 1 } },
      { t: 0.46, ease: 'io', p: { headP: 0.34, lean: 0.14, rx: 0.27, ry: 0.43, rz: -0.06, carnet: 1, crayon: 1 } },
      // Point final, puis le bond.
      { t: 0.58, ease: 'io', p: { headP: 0.1, lean: 0.04, rx: 0.3, ry: 0.5, rz: -0.02, hipsY: 0.8, hipL: 0.4, kneeL: -0.9, hipR: -0.3, kneeR: -0.7, carnet: 1, crayon: 1, bouche: 1, sourcils: 1 } },
      { t: 0.76, ease: 'out', p: { rootY: 0.26, hipsY: 0.94, lean: -0.1, twist: -0.3, headP: -0.2, headY: 0.35, lx: 0.28, ly: 0.98, lz: 0.36, rx: 0.14, ry: 0.96, rz: -0.44, hipL: 0.5, kneeL: -1.3, hipR: 0, kneeR: -0.9, carnet: 1, crayon: 1, bouche: 1, sourcils: 1.2 } },
      { t: 1, ease: 'in', p: { hipsY: 0.93, side: 0.08, lean: -0.05, twist: -0.34, headP: -0.08, headY: 0.45, headR: 0.18, lx: 0.3, ly: 0.82, lz: 0.32, rx: 0.14, ry: 0.86, rz: -0.44, hipL: 0.18, kneeL: -0.14, hipR: -0.22, kneeR: -0.3, carnet: 1, crayon: 1, bouche: 0, sourcils: 0.5 } },
    ],
  },
  // « Cobaye numéro un ! » : moulinet, puis elle vise, l'autre pistolet sur l'épaule.
  provocation: {
    dur: 1.8, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.14, ease: 'io', p: { ...ETUIS, carnet: 0, crayon: 0, rG: 0, lG: 0, hipsY: 0.87, lean: 0.1 } },
      { t: 0.18, ease: 'lin', p: { ...ETUIS, ...ARMEE } },
      { t: 0.4, ease: 'out', p: { ...ARMEE, rx: 0.34, ry: 0.55, rz: -0.34, rRz: 0.1, lx: 0.3, ly: 0.5, lz: 0.3, rS: 12.566, lS: 6.283, hipsY: 0.92 } },
      { t: 0.54, ease: 'in', p: { ...ARMEE, rootX: 0.1, rx: 0.54, ry: 0.55, rz: -0.24, rRz: 0, lx: -0.02, ly: 0.64, lz: 0.3, lRz: 2.1, twist: 0.3, lean: 0.08, headY: -0.2, headR: -0.14, hipsY: 0.89, hipL: 0.45, kneeL: -0.45, hipR: -0.4, kneeR: -0.15, rS: 12.566, lS: 6.283, sourcils: -0.5 } },
      { t: 0.82, ease: 'io', p: { ...ARMEE, rootX: 0.12, rx: 0.55, ry: 0.56, rz: -0.24, rRz: 0.04, lx: -0.02, ly: 0.65, lz: 0.3, lRz: 2.15, twist: 0.32, lean: 0.09, headY: -0.2, headR: -0.16, hipsY: 0.885, hipL: 0.46, kneeL: -0.46, hipR: -0.4, kneeR: -0.15, rS: 12.566, lS: 6.283, sourcils: -0.5, yeux: 0 } },
      { t: 1, ease: 'io', p: { rS: 12.566, lS: 6.283 } },
    ],
  },
  // Entrée dans l'équipe : elle déboule, dérape, fait sauter ses pistolets, salue.
  arrivee: {
    dur: 2.6, from: 'rest',
    keys: [
      { t: 0, p: { rootX: -3.2, lean: 0.3, hipL: 0.7, kneeL: -0.3, hipR: -0.6, kneeR: -1.0, rx: -0.14, ry: 0.3, rz: -0.34, lx: 0.3, ly: 0.5, lz: 0.3, carnet: 0, crayon: 0, bouche: 1 } },
      { t: 0.08, ease: 'lin', p: { rootX: -2.5, rootY: 0.1, lean: 0.3, hipL: -0.6, kneeL: -1.0, hipR: 0.7, kneeR: -0.3, rx: 0.3, ry: 0.5, rz: -0.3, lx: -0.14, ly: 0.3, lz: 0.34, carnet: 0, crayon: 0, bouche: 1 } },
      { t: 0.16, ease: 'lin', p: { rootX: -1.7, lean: 0.3, hipL: 0.7, kneeL: -0.3, hipR: -0.6, kneeR: -1.0, rx: -0.14, ry: 0.3, rz: -0.34, lx: 0.3, ly: 0.5, lz: 0.3, carnet: 0, crayon: 0, bouche: 1 } },
      { t: 0.24, ease: 'lin', p: { rootX: -0.95, rootY: 0.1, lean: 0.26, hipL: -0.6, kneeL: -1.0, hipR: 0.7, kneeR: -0.3, rx: 0.3, ry: 0.5, rz: -0.3, lx: -0.14, ly: 0.3, lz: 0.34, carnet: 0, crayon: 0, bouche: 1 } },
      // Dérapage.
      { t: 0.36, ease: 'out', p: { rootX: 0.16, lean: -0.3, hipsY: 0.78, hipL: 0.85, kneeL: -0.2, hipR: -0.3, kneeR: -1.2, rx: 0.1, ry: 0.7, rz: -0.6, lx: 0.1, ly: 0.7, lz: 0.6, carnet: 0, crayon: 0, bouche: 1, sourcils: 1 } },
      { t: 0.48, ease: 'io', p: { ...ETUIS, carnet: 0, crayon: 0, rootX: 0, hipsY: 0.85, lean: 0.14, rG: 0, lG: 0 } },
      { t: 0.51, ease: 'lin', p: { ...ETUIS, ...ARMEE, hipsY: 0.85 } },
      { t: 0.66, ease: 'out', p: { ...ARMEE, rx: 0.3, ry: 0.9, rz: -0.4, rRz: 1.3, lx: 0.3, ly: 0.9, lz: 0.4, lRz: 1.3, rS: 12.566, lS: 12.566, rootY: 0.22, hipsY: 0.94, lean: -0.1, headP: -0.2, hipL: 0.4, kneeL: -1.1, hipR: -0.1, kneeR: -0.7, bouche: 1, sourcils: 1 } },
      { t: 0.8, ease: 'io', p: { ...ARMEE, rx: 0.08, ry: 0.78, rz: -0.48, rRz: 1.5, lx: 0.14, ly: 0.2, lz: 0.34, lRz: -0.8, rS: 12.566, lS: 12.566, hipsY: 0.93, side: 0.1, twist: -0.36, headY: 0.5, headR: 0.2, hipL: 0.16, kneeL: -0.1, hipR: -0.24, kneeR: -0.3, bouche: 0 } },
      { t: 0.9, ease: 'io', p: { ...ARMEE, rx: 0.08, ry: 0.8, rz: -0.5, rRz: 1.2, lx: 0.14, ly: 0.2, lz: 0.34, lRz: -0.8, rS: 12.566, lS: 12.566, hipsY: 0.93, side: 0.1, twist: -0.36, headY: 0.5, headR: 0.2, hipL: 0.16, hipR: -0.24, yeux: 0 } },
      { t: 1, ease: 'io', p: { rS: 12.566, lS: 12.566 } },
    ],
  },
  ultime: ultime(),
  // Repos : elle s'applique, la langue presque dehors, puis relit.
  reposGribouille: {
    dur: 2.8, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.12, ease: 'io', p: { headP: 0.36, lean: 0.12, rx: 0.3, ry: 0.4, rz: 0.04 } },
      { t: 0.2, ease: 'io', p: { headP: 0.38, lean: 0.13, rx: 0.26, ry: 0.43, rz: -0.09 } },
      { t: 0.28, ease: 'io', p: { headP: 0.36, lean: 0.12, rx: 0.3, ry: 0.4, rz: 0.03 } },
      { t: 0.36, ease: 'io', p: { headP: 0.38, lean: 0.13, rx: 0.26, ry: 0.43, rz: -0.08 } },
      // Le crayon au menton : une idée…
      { t: 0.54, ease: 'io', p: { headP: -0.2, headY: 0.3, headR: 0.16, rx: 0.18, ry: 0.72, rz: -0.08, sourcils: 0.8, lean: -0.04 } },
      { t: 0.7, ease: 'io', p: { headP: -0.24, headY: 0.34, headR: 0.18, rx: 0.19, ry: 0.73, rz: -0.08, sourcils: 1, lean: -0.05 } },
      { t: 0.8, ease: 'out', p: { headP: 0.3, rx: 0.3, ry: 0.42, rz: -0.02, bouche: 1, sourcils: 1, rootY: 0.05, lean: 0.1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  reposFlacon: {
    dur: 2.6, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.24, ry: 0.56, rz: -0.34, f1: 1, f1x: 0.26, f1y: 0.58, f1z: -0.34, lx: 0.02, ly: 0.14, lz: 0.3, headP: 0 } },
      { t: 0.24, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.26, ry: 0.72, rz: -0.34, f1: 1, f1x: 0.28, f1y: 0.76, f1z: -0.34, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.35 } },
      { t: 0.32, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.24, ry: 0.54, rz: -0.32, f1: 1, f1x: 0.26, f1y: 0.54, f1z: -0.32, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.35 } },
      { t: 0.4, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.26, ry: 0.72, rz: -0.34, f1: 1, f1x: 0.28, f1y: 0.76, f1z: -0.34, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.36 } },
      { t: 0.48, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.24, ry: 0.54, rz: -0.32, f1: 1, f1x: 0.26, f1y: 0.54, f1z: -0.32, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.36 } },
      // Elle regarde au travers, ravie.
      { t: 0.66, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.34, ry: 0.78, rz: -0.18, f1: 1, f1x: 0.37, f1y: 0.82, f1z: -0.17, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.14, headP: -0.14, headR: -0.14, sourcils: 1, bouche: 1, lean: -0.05 } },
      { t: 0.84, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.35, ry: 0.79, rz: -0.18, f1: 1, f1x: 0.38, f1y: 0.83, f1z: -0.17, lx: 0.02, ly: 0.14, lz: 0.3, headY: 0.14, headP: -0.16, headR: -0.16, sourcils: 1, bouche: 0, lean: -0.06 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // La Cambuse. Victoire : la louche brandie, un torchon monte comme un pavillon.
  victoireDrapeau: {
    dur: 2.4, from: 'rest', hold: true,
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.26, ry: 0.4, rz: -0.36, hipsY: 0.86, headP: 0.2, lean: 0.12 } },
      { t: 0.34, ease: 'out', p: { carnet: 0, crayon: 0, rx: 0.3, ry: 0.62, rz: -0.44, hipsY: 0.95, lean: -0.08, headP: -0.16, headY: 0.2, lx: 0.3, ly: 0.56, lz: 0.2, hipL: 0.2, hipR: -0.2, bouche: 1, sourcils: 1 } },
      // La main gauche hisse.
      { t: 0.5, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.3, ry: 0.62, rz: -0.44, lx: 0.34, ly: 0.82, lz: -0.2, headP: -0.2, headY: -0.2 } },
      { t: 0.62, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.3, ry: 0.62, rz: -0.44, lx: 0.33, ly: 0.6, lz: -0.22, headP: -0.24, headY: -0.2 } },
      { t: 0.74, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.3, ry: 0.62, rz: -0.44, lx: 0.34, ly: 0.86, lz: -0.2, headP: -0.3, headY: -0.2 } },
      // Salut.
      { t: 1, ease: 'io', p: { carnet: 0, crayon: 0, rx: 0.3, ry: 0.64, rz: -0.44, lx: 0.2, ly: 1.02, lz: 0.16, hipsY: 0.93, side: 0.08, twist: -0.3, headY: 0.45, headP: -0.1, hipL: 0.16, hipR: -0.22, bouche: 1, sourcils: 0.6 } },
    ],
  },
  // Deux fioles en maracas, puis elle lit l'étiquette, de près.
  provocMaracas: {
    dur: 2.2, from: 'rest',
    keys: [
      { t: 0, p: {} },
      ...[0.1, 0.2, 0.3, 0.4, 0.5].map((t, i): Key<IrisK> => ({ t, ease: 'io', p: {
        carnet: 0, crayon: 0, f1: 1, f2: 1, bouche: 1, sourcils: 0.8, hipsY: i % 2 ? 0.86 : 0.93, side: i % 2 ? 0.1 : -0.1,
        rx: 0.3, ry: i % 2 ? 0.74 : 0.52, rz: -0.36, f1x: 0.33, f1y: i % 2 ? 0.78 : 0.56, f1z: -0.36,
        lx: 0.3, ly: i % 2 ? 0.52 : 0.74, lz: 0.36, f2x: 0.33, f2y: i % 2 ? 0.56 : 0.78, f2z: 0.36,
      } })),
      { t: 0.66, ease: 'io', p: { carnet: 0, crayon: 0, f1: 1, f2: 1, rx: 0.34, ry: 0.72, rz: -0.14, f1x: 0.37, f1y: 0.76, f1z: -0.13, lx: 0.24, ly: 0.34, lz: 0.28, f2x: 0.27, f2y: 0.38, f2z: 0.28, headP: 0.08, headY: -0.12, lean: 0.1, sourcils: -0.4, bouche: 0 } },
      { t: 0.86, ease: 'io', p: { carnet: 0, crayon: 0, f1: 1, f2: 1, rx: 0.33, ry: 0.73, rz: -0.12, f1x: 0.36, f1y: 0.77, f1z: -0.11, lx: 0.24, ly: 0.34, lz: 0.28, f2x: 0.27, f2y: 0.38, f2z: 0.28, headP: 0.12, headY: -0.14, lean: 0.14, sourcils: 1, bouche: 1 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  // « Pipette. » Elle répète au perroquet perché sur sa main.
  reposPerroquet: {
    dur: 3.2, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.16, ease: 'io', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.62, lz: 0.3, rx: 0.18, ry: 0.3, rz: -0.24, headY: -0.4, headP: 0.02 } },
      { t: 0.3, ease: 'io', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.64, lz: 0.3, rx: 0.34, ry: 0.68, rz: -0.02, headY: -0.45, bouche: 1, sourcils: 1, headR: 0.12 } },
      { t: 0.42, ease: 'io', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.63, lz: 0.3, rx: 0.3, ry: 0.6, rz: -0.04, headY: -0.45, bouche: 0, headR: -0.08 } },
      { t: 0.54, ease: 'io', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.64, lz: 0.3, rx: 0.34, ry: 0.68, rz: -0.02, headY: -0.45, bouche: 1, sourcils: 1, headR: 0.14 } },
      { t: 0.7, ease: 'io', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.63, lz: 0.3, rx: 0.2, ry: 0.32, rz: -0.22, headY: -0.4, headP: 0.04, bouche: 0 } },
      { t: 0.84, ease: 'out', p: { carnet: 0, crayon: 0, lx: 0.3, ly: 0.66, lz: 0.3, rx: 0.2, ry: 0.5, rz: -0.3, headY: -0.3, headP: -0.14, bouche: 1, sourcils: 1.2, rootY: 0.08 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
  reposObserve: {
    dur: 2.6, from: 'rest',
    keys: [
      { t: 0, p: {} },
      { t: 0.22, ease: 'io', p: { lean: 0.36, hipsY: 0.85, headP: -0.3, headY: -0.3, hipL: 0.4, kneeL: -0.5, hipR: -0.2, kneeR: -0.3, lx: 0.14, ly: 0.2, lz: 0.26, rx: 0.2, ry: 0.72, rz: -0.14, carnet: 1, sourcils: -0.3 } },
      { t: 0.42, ease: 'io', p: { lean: 0.38, hipsY: 0.84, headP: -0.32, headY: -0.5, headR: 0.18, hipL: 0.4, kneeL: -0.5, hipR: -0.2, kneeR: -0.3, lx: 0.14, ly: 0.2, lz: 0.26, rx: 0.2, ry: 0.72, rz: -0.14, sourcils: 0.6 } },
      { t: 0.62, ease: 'io', p: { lean: 0.38, hipsY: 0.84, headP: -0.3, headY: 0.1, headR: -0.2, hipL: 0.4, kneeL: -0.5, hipR: -0.2, kneeR: -0.3, lx: 0.14, ly: 0.2, lz: 0.26, rx: 0.2, ry: 0.72, rz: -0.14, sourcils: 1, bouche: 1 } },
      { t: 0.82, ease: 'io', p: { headP: 0.32, lean: 0.1, rx: 0.29, ry: 0.41, rz: 0.02, bouche: 0 } },
      { t: 1, ease: 'io', p: {} },
    ],
  },
};

export const IRIS_POSES = Object.fromEntries(
  Object.entries(IRIS_ACTIONS).map(([k, a]) => [k, resolveKeys(a.from === 'guard' ? GARDE : REPOS, a.keys)]),
) as Record<IrisAction, ReturnType<typeof resolveKeys<IrisK>>>;

/** Bec d'où part le tir `i` de l'action `a`. */
export function coteDuTir(a: IrisAction, i: number): 'D' | 'G' {
  if (a === 'tirG') return 'G';
  return i % 2 === 0 ? 'D' : 'G';
}
