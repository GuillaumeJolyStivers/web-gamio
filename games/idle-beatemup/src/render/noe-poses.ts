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

/** Repos : sur ses appuis, l'éminceur devant, l'office qui pointe derrière. */
export const REPOS: Pose<NoeK> = {
  rootX: 0, rootY: 0, yaw: 0, lean: 0.3, twist: 0.16, side: 0.03, hipT: -0.02, headP: -0.24, headY: -0.08, headR: -0.07,
  hipL: 0.56, kneeL: -0.76, hipR: -0.36, kneeR: -0.32, ecL: 0.13, ecR: 0.13, piedL: 0, piedR: 0,
  rx: 0.43, ry: 0.2, rz: -0.39, rxd: 0.9, ryd: -0.4, rzd: -0.24, rxc: -0.5, ryc: -0.7, rzc: -0.8,
  lx: 0.4, ly: 0.52, lz: 0.22, lxd: 0.66, lyd: 0.75, lzd: 0.04, lxc: -0.4, lyc: -0.8, lzc: 0.8,
  compte: 0, cri: 0, yeux: 0, sourcils: 0,
};

const P = (p: Partial<Pose<NoeK>>): Pose<NoeK> => ({ ...REPOS, ...p });

export const NOE_POSES: Record<NoePose, Pose<NoeK>> = {
  repos: REPOS,
  // Garde basse : bas sur les appuis, l'éminceur en avant, l'office en retrait haut.
  garde: P({
    lean: 0.55, twist: 0.26, side: 0, hipT: 0.1, headP: -0.46, headY: -0.16, headR: 0,
    hipL: 0.95, kneeL: -1.25, hipR: -0.44, kneeR: -0.82, ecL: 0.14, ecR: 0.16, piedR: 0,
    rx: 0.48, ry: 0.28, rz: -0.37, rxd: 0.92, ryd: 0.3, rzd: -0.24, rxc: -0.5, ryc: -0.7, rzc: -0.8,
    lx: 0.4, ly: 0.66, lz: 0.22, lxd: 0.38, lyd: 0.92, lzd: 0.04, lxc: -0.3, lyc: -0.9, lzc: 0.8,
    sourcils: -0.6,
  }),
  // « Derrière ! » : en l'air, les genoux ramassés, l'éminceur lancé devant.
  derriere: P({
    rootX: 0.05, rootY: 0.62, lean: 0.44, twist: 0.26, side: -0.04, hipT: 0.06, headP: -0.2, headY: -0.1, headR: 0.06,
    hipL: 1.45, kneeL: -1.75, hipR: -0.22, kneeR: -1.65, ecL: 0.1, ecR: 0.14, piedL: 0.1, piedR: -0.5,
    rx: 0.46, ry: 0.5, rz: -0.37, rxd: 0.95, ryd: 0.02, rzd: -0.3, rxc: -0.3, ryc: -0.9, rzc: -0.8,
    lx: -0.28, ly: 0.7, lz: 0.42, lxd: -0.75, lyd: 0.62, lzd: 0.22, lxc: -0.2, lyc: -1, lzc: 0.6,
    cri: 1, sourcils: -0.2,
  }),
  // Esquive de côté : le buste se dérobe, un pied glisse, les lames restent prêtes.
  esquive: P({
    rootX: -0.34, lean: -0.55, twist: 0.42, side: 0.4, hipT: 0.16, headP: 0.3, headY: 0.06, headR: -0.3,
    hipL: -0.22, kneeL: -0.55, hipR: 1.15, kneeR: -1.75, ecL: 0.12, ecR: 0.34, piedR: -0.35,
    rx: 0.46, ry: 0.36, rz: -0.26, rxd: 0.7, ryd: 0.68, rzd: 0.2, rxc: -0.3, ryc: -0.9, rzc: -0.8,
    lx: -0.32, ly: 0.58, lz: 0.57, lxd: -0.85, lyd: 0.4, lzd: 0.35, lxc: -0.3, lyc: -0.9, lzc: 0.5,
    sourcils: 0.7,
  }),
  // Victoire : l'éminceur levé, il compte ses couteaux du doigt, menton baissé.
  victoire: P({
    lean: -0.04, twist: 0.3, side: 0.07, hipT: -0.08, rootX: 0, headP: 0.34, headY: -0.14, headR: -0.14,
    hipL: 0.24, kneeL: -0.34, hipR: -0.08, kneeR: -0.02, ecL: 0.16, ecR: 0.08,
    rx: 0.16, ry: 0.3, rz: -0.42, rxd: 0.2, ryd: 0.9, rzd: -0.38, rxc: -0.5, ryc: -0.8, rzc: -0.8,
    lx: 0.34, ly: 0.43, lz: -0.07, lxd: 0.1, lyd: 1, lzd: 0.1, lxc: -0.1, lyc: -0.9, lzc: 0.8,
    compte: 1, sourcils: 0.5,
  }),
};
