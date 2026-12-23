// Les cinq poses de Noé (pas encore d'animations), au format du lecteur d'images-clés
// (pose.ts). Repère du torse : +X devant, -Z côté droit (celui de la caméra). Chaque
// main a une cible (rx, ry, rz / lx, ly, lz), la direction de sa lame (r?d / l?d) et
// un pôle de coude (r?c / l?c). Les pieds sont posés au sol tout seuls ; `rootY` lève
// tout le corps (saut).

import type { Pose } from './pose';

export type NoeK =
  | 'rootX' | 'rootY' | 'yaw' | 'lean' | 'twist' | 'side' | 'hipT' | 'headP' | 'headY' | 'headR'
  | 'hipL' | 'kneeL' | 'hipR' | 'kneeR' | 'ecL' | 'ecR' | 'piedL' | 'piedR'
  | 'rx' | 'ry' | 'rz' | 'rxd' | 'ryd' | 'rzd' | 'rxc' | 'ryc' | 'rzc'
  | 'lx' | 'ly' | 'lz' | 'lxd' | 'lyd' | 'lzd' | 'lxc' | 'lyc' | 'lzc'
  /** 1 : l'office est rangé à la poitrine et la main gauche compte, index tendu. */
  | 'compte'
  | 'cri' | 'yeux' | 'sourcils';

export type NoePose = 'repos' | 'garde' | 'derriere' | 'esquive' | 'victoire';

/** Repos : déhanché, une lame dans chaque main, pointes en bas. */
export const REPOS: Pose<NoeK> = {
  rootX: 0, rootY: 0, yaw: 0, lean: 0.03, twist: 0.12, side: 0.045, hipT: -0.04, headP: 0.0, headY: -0.02, headR: -0.07,
  hipL: 0.14, kneeL: -0.2, hipR: -0.07, kneeR: -0.05, ecL: 0.1, ecR: 0.09, piedL: 0, piedR: 0,
  rx: 0.1, ry: 0.11, rz: -0.34, rxd: 0.62, ryd: -0.77, rzd: -0.14, rxc: -0.8, ryc: -0.4, rzc: -0.8,
  lx: 0.12, ly: 0.12, lz: 0.33, lxd: 0.66, lyd: -0.72, lzd: 0.2, lxc: -0.8, lyc: -0.4, lzc: 0.8,
  compte: 0, cri: 0, yeux: 0, sourcils: 0,
};

const P = (p: Partial<Pose<NoeK>>): Pose<NoeK> => ({ ...REPOS, ...p });

export const NOE_POSES: Record<NoePose, Pose<NoeK>> = {
  repos: REPOS,
  // Garde basse : bas sur les appuis, l'éminceur en avant, l'office en retrait haut.
  garde: P({
    lean: 0.4, twist: 0.36, side: 0, hipT: 0.1, headP: -0.3, headY: -0.2, headR: 0,
    hipL: 0.95, kneeL: -1.25, hipR: -0.42, kneeR: -0.82, ecL: 0.14, ecR: 0.16, piedR: 0,
    rx: 0.4, ry: 0.2, rz: -0.28, rxd: 0.95, ryd: 0.24, rzd: -0.14, rxc: -0.6, ryc: -0.6, rzc: -0.8,
    lx: 0.27, ly: 0.37, lz: 0.25, lxd: 0.7, lyd: 0.62, lzd: 0.1, lxc: -0.6, lyc: -0.7, lzc: 0.7,
    sourcils: -0.6,
  }),
  // « Derrière ! » : en l'air, les genoux ramassés, l'éminceur lancé devant.
  derriere: P({
    rootX: 0.05, rootY: 0.62, lean: 0.34, twist: 0.22, side: -0.04, hipT: 0.06, headP: -0.2, headY: -0.1, headR: 0.06,
    hipL: 1.45, kneeL: -1.75, hipR: -0.22, kneeR: -1.65, ecL: 0.1, ecR: 0.14, piedL: 0.1, piedR: -0.5,
    rx: 0.46, ry: 0.5, rz: -0.29, rxd: 0.98, ryd: -0.12, rzd: -0.14, rxc: -0.3, ryc: -0.9, rzc: -0.8,
    lx: -0.3, ly: 0.6, lz: 0.34, lxd: -0.86, lyd: 0.5, lzd: 0.12, lxc: -0.2, lyc: -1, lzc: 0.6,
    cri: 1, sourcils: -0.2,
  }),
  // Esquive de côté : le buste se dérobe, un pied glisse, les lames restent prêtes.
  esquive: P({
    rootX: -0.3, lean: -0.3, twist: 0.6, side: 0.24, hipT: 0.22, headP: 0.12, headY: -0.44, headR: -0.16,
    hipL: -0.5, kneeL: -0.95, hipR: 0.72, kneeR: -0.12, ecL: 0.18, ecR: 0.3, piedR: 0.16,
    rx: 0.2, ry: 0.46, rz: -0.44, rxd: 0.62, ryd: 0.74, rzd: -0.24, rxc: -0.5, ryc: -0.8, rzc: -0.7,
    lx: -0.12, ly: 0.42, lz: 0.5, lxd: -0.62, lyd: -0.3, lzd: 0.72, lxc: -0.6, lyc: -0.7, lzc: 0.5,
    sourcils: 0.7,
  }),
  // Victoire : l'éminceur levé, il compte ses couteaux du doigt, menton baissé.
  victoire: P({
    lean: -0.04, twist: 0.3, side: 0.07, hipT: -0.08, headP: 0.24, headY: -0.24, headR: -0.14,
    hipL: 0.24, kneeL: -0.34, hipR: -0.08, kneeR: -0.02, ecL: 0.16, ecR: 0.08,
    rx: 0.16, ry: 0.3, rz: -0.42, rxd: 0.2, ryd: 0.9, rzd: -0.38, rxc: -0.5, ryc: -0.8, rzc: -0.8,
    lx: 0.29, ly: 0.43, lz: 0.02, lxd: 0.1, lyd: 1, lzd: 0.1, lxc: -0.1, lyc: -0.9, lzc: 0.8,
    compte: 1, sourcils: 0.5,
  }),
};
