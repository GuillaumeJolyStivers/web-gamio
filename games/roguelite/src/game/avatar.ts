import * as THREE from 'three';
import { pieceById, DEFAULT_OUTFIT, type Outfit, type Slot } from '../data/outfits';
import type { ClassId } from '../data/classes';
import { block, prism, charMaterial, decalTexture, PartKit } from './lowpoly';
import { ps1 } from '../core/retro';

// Opérateur (Réplique) — v2.0, étape 3 bis. Modèle articulé assemblé depuis une tenue : chaque
// emplacement (tête, visage, corps, pantalon, chaussures, équipement) ajoute ses pièces sur un
// squelette (bassin, abdomen, buste, cou, tête, épaules, coudes, poignets, hanches, genoux,
// chevilles). Volumes biseautés, usure peinte, matricule de la Réplique et couleur de classe.
// Sert au vestiaire (aperçu), aux alliés en coopération, aux échos, au mannequin du Berceau et
// à l'épave Titan. Orientation : regarde vers +z, pieds à y = 0.

export type AvatarPose = 'idle' | 'attention' | 'kneel' | 'fallen' | 'slump' | 'downed';

export interface AvatarAnim {
  /** Vitesse au sol (m/s). */
  speed?: number;
  /** En l'air (saut, chute). */
  air?: boolean;
  /** Visée (0 : arme basse, 1 : épaulée). */
  aim?: number;
  /** Inclinaison de la visée (rad, positif vers le haut). */
  pitch?: number;
  /** À terre en coopération. */
  downed?: boolean;
}

export interface AvatarRig {
  hips: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  shoulders: [THREE.Group, THREE.Group];
  elbows: [THREE.Group, THREE.Group];
  wrists: [THREE.Group, THREE.Group];
  thighs: [THREE.Group, THREE.Group];
  knees: [THREE.Group, THREE.Group];
  ankles: [THREE.Group, THREE.Group];
}

export interface AvatarModel {
  root: THREE.Group;
  /** Corps entier (sous la racine) : on le couche ou on le décale pour les poses au sol. */
  body: THREE.Group;
  head: THREE.Group;
  /** Hanches (cuisses) gauche puis droite. */
  legs: THREE.Object3D[];
  /** Épaules gauche puis droite. */
  arms: THREE.Object3D[];
  rig: AvatarRig;
  /** Arme tenue (absente pour l'armure Titan, qui frappe aux gantelets). */
  gun: THREE.Object3D | null;
  /** Avance l'animation procédurale (marche, course, saut, visée, respiration). */
  animate(dt: number, a?: AvatarAnim): void;
  /** Pose figée (mannequin, échos, épave). */
  pose(p: AvatarPose): void;
  /** Recul d'un tir (`side` 1 : arme de la main gauche, en akimbo). */
  recoil(side?: 0 | 1): void;
  /** Arme tenue : type (`rifle`, `shotgun`, `rail`, `arc`, `plasma`, `launcher`, `minigun`, `smg`, `melee`) et akimbo. */
  setWeapon(kind: string, akimbo?: boolean): void;
  /** Rechargement de `duration` secondes (la main gauche change le chargeur, la pompe…). */
  reload(duration: number): void;
  /** Coup de mêlée (crosse, poing, marteau). */
  melee(): void;
  /** Geste de capacité (main gauche tendue). */
  cast(): void;
  dispose(): void;
}

export interface AvatarOpts {
  /** Matricule peint sur l'épaule (ex. numéro de Réplique). */
  serial?: string;
}

/** Matricule d'une Réplique (numéro d'impression). */
export const replicaSerial = (n: number) => `R-${String(Math.max(1, Math.floor(n)) % 10000).padStart(4, '0')}`;

// proportions (m) avant la carrure de classe
const HIP_Y = 0.96;
const THIGH = 0.44;
const SHIN = 0.43;
const UPPER = 0.29;
const FORE = 0.26;

export function buildAvatar(outfit: Outfit | undefined, classColor: string, cls?: ClassId, opts: AvatarOpts = {}): AvatarModel {
  const o = outfit ?? DEFAULT_OUTFIT(cls);
  const shape = (s: Slot) => pieceById(o.pieces[s])?.shape ?? 'none';
  const hd = shape('head');
  const fc = shape('face');
  const bd = shape('body');
  const lg = shape('legs');
  const ft = shape('feet');
  const ar = shape('armor');
  const power = ar.startsWith('power');

  // --- matériaux (par avatar : couleurs de la tenue ; textures partagées)
  const mats: THREE.Material[] = [];
  const M = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };
  const glowCol = new THREE.Color(classColor).multiplyScalar(0.85);
  const cHead = M(charMaterial('plate', o.colors.head));
  const cFace = M(charMaterial('plate', o.colors.face));
  const cBody = M(charMaterial('cloth', o.colors.body));
  const cLegs = M(charMaterial('cloth', o.colors.legs));
  const cFeet = M(charMaterial('rubber', o.colors.feet));
  const cArmor = M(charMaterial('plate', o.colors.armor));
  const cArmorCloth = M(charMaterial('cloth', o.colors.armor));
  const dark = M(charMaterial('rubber', '#2a2e36'));
  const metal = M(charMaterial('plate', '#8a93a3'));
  const glow = M(charMaterial('glow', glowCol));
  const glass = M(charMaterial('glass', '#7fc8e8'));
  const sleeve = bd === 'lab' ? M(charMaterial('cloth', '#e4e6ea')) : cBody;
  const textures: THREE.Texture[] = [];

  // --- squelette
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const G = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const hips = G(body, 0, HIP_Y, 0);
  const spine = G(hips, 0, 0.08, 0);
  const chest = G(spine, 0, 0.18, 0);
  const neck = G(chest, 0, 0.37, 0);
  const head = G(neck, 0, 0.05, 0);
  const shoulders = [G(chest, -0.235, 0.29, 0), G(chest, 0.235, 0.29, 0)] as [THREE.Group, THREE.Group];
  const elbows = [G(shoulders[0], 0, -UPPER, 0), G(shoulders[1], 0, -UPPER, 0)] as [THREE.Group, THREE.Group];
  const wrists = [G(elbows[0], 0, -FORE, 0), G(elbows[1], 0, -FORE, 0)] as [THREE.Group, THREE.Group];
  const thighs = [G(hips, -0.105, -0.03, 0), G(hips, 0.105, -0.03, 0)] as [THREE.Group, THREE.Group];
  const knees = [G(thighs[0], 0, -THIGH, 0), G(thighs[1], 0, -THIGH, 0)] as [THREE.Group, THREE.Group];
  const ankles = [G(knees[0], 0, -SHIN, 0), G(knees[1], 0, -SHIN, 0)] as [THREE.Group, THREE.Group];
  const rig: AvatarRig = { hips, spine, chest, neck, head, shoulders, elbows, wrists, thighs, knees, ankles };

  const kit = new PartKit();
  const P = (bone: THREE.Object3D, m: THREE.Material, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wear = 0.1) => kit.add(bone, m, g, x, y, z, rx, ry, rz, wear);
  const B = block;
  const sides = [-1, 1] as const;

  // ================================================================ sous-combinaison
  // bassin, abdomen, buste
  P(hips, cLegs, B(0.34, 0.17, 0.21, { wt: 0.33, dt: 0.22 }), 0, -0.02, 0);
  P(spine, cBody, B(0.3, 0.2, 0.19, { wt: 0.34, dt: 0.21, c: 0.04 }), 0, 0.09, 0);
  P(spine, dark, B(0.31, 0.05, 0.2), 0, 0.02, 0);
  P(chest, cBody, B(0.4, 0.38, 0.23, { wt: 0.46, dt: 0.25, c: 0.05 }), 0, 0.18, 0);
  // col étanche, connecteur du casque
  P(chest, dark, prism(0.1, 0.13, 0.06, 10), 0, 0.38, 0);
  P(neck, dark, prism(0.07, 0.08, 0.09, 8), 0, 0.02, 0);
  // bras
  for (const k of [0, 1]) {
    const s = sides[k];
    const sh = shoulders[k];
    P(sh, sleeve, B(0.14, 0.11, 0.15, { c: 0.035 }), s * 0.01, -0.02, 0);
    P(sh, sleeve, B(0.115, UPPER - 0.03, 0.125, { wt: 0.13, dt: 0.135, c: 0.03 }), 0, -UPPER / 2, 0);
    P(elbows[k], dark, prism(0.055, 0.055, 0.1, 6), 0, 0, 0, 0, 0, Math.PI / 2);
    P(elbows[k], sleeve, B(0.1, FORE - 0.04, 0.11, { wt: 0.115, dt: 0.12, c: 0.03 }), 0, -FORE / 2 + 0.01, 0);
    // gant : manchette, paume, doigts repliés, pouce
    const w = wrists[k];
    P(w, dark, B(0.11, 0.05, 0.12, { c: 0.02 }), 0, 0.01, 0);
    P(w, dark, B(0.085, 0.09, 0.105, { c: 0.02 }), 0, -0.05, 0.005);
    P(w, dark, B(0.08, 0.055, 0.045, { c: 0.012 }), 0, -0.1, 0.035, 0.5);
    P(w, dark, B(0.03, 0.06, 0.03, { c: 0.01 }), -s * 0.045, -0.06, 0.04, 0.3, 0, -s * 0.4);
  }
  // jambes
  for (const k of [0, 1]) {
    const wide = lg === 'cargo' ? 1.12 : 1;
    P(thighs[k], cLegs, B(0.15 * wide, THIGH - 0.02, 0.16 * wide, { wt: 0.17 * wide, dt: 0.175 * wide, c: 0.035 }), 0, -THIGH / 2, 0);
    P(knees[k], dark, prism(0.06, 0.06, 0.13, 6), 0, 0, 0, 0, 0, Math.PI / 2);
    P(knees[k], cLegs, B(0.12, SHIN - 0.03, 0.13, { wt: 0.135, dt: 0.145, c: 0.03 }), 0, -SHIN / 2, 0);
  }

  // ================================================================ tête
  // visage de la Réplique derrière la visière : cagoule sombre, regard qui luit faiblement
  const faceGlow = M(charMaterial('glow', glowCol.clone().multiplyScalar(0.55)));
  P(head, dark, B(0.2, 0.23, 0.21, { c: 0.05 }), 0, 0.13, 0);
  for (const s of sides) P(head, faceGlow, B(0.045, 0.014, 0.01, { c: 0.003 }), s * 0.048, 0.155, 0.103, 0, 0, 0, 0);
  const sealed = hd !== 'jughelm' && hd !== 'phase' && hd !== 'sentry';
  if (sealed || hd === 'sentry') {
    // casque étanche : calotte, nuque, flancs, mentonnière, visière transparente cerclée
    P(head, cHead, B(0.31, 0.2, 0.33, { wt: 0.25, dt: 0.28, c: 0.06, shift: -0.01 }), 0, 0.235, -0.01);
    P(head, cHead, B(0.31, 0.16, 0.16, { c: 0.04 }), 0, 0.085, -0.08);
    for (const s of sides) P(head, cHead, B(0.045, 0.2, 0.22, { c: 0.015 }), s * 0.145, 0.12, 0.02);
    P(head, cHead, B(0.24, 0.07, 0.1, { wt: 0.27, c: 0.025 }), 0, 0.015, 0.1);
    P(head, dark, prism(0.15, 0.16, 0.05, 10), 0, -0.02, 0);
    if (hd !== 'sentry') {
      P(head, glass, B(0.235, 0.13, 0.03, { wt: 0.22, c: 0.012 }), 0, 0.14, 0.125, 0, 0, 0, 0);
      P(head, dark, B(0.26, 0.025, 0.04), 0, 0.215, 0.12);
      P(head, dark, B(0.26, 0.025, 0.04), 0, 0.068, 0.12);
    }
  }
  if (hd === 'sentry') {
    // casque de garde : face fermée, fente de visée, mâchoire, oreillettes, crête de calotte
    P(head, cHead, B(0.27, 0.15, 0.05, { wt: 0.25, c: 0.015 }), 0, 0.145, 0.14);
    P(head, glow, B(0.21, 0.022, 0.02, { c: 0.005 }), 0, 0.165, 0.168, 0, 0, 0, 0);
    P(head, dark, B(0.22, 0.07, 0.09, { wt: 0.18, c: 0.02 }), 0, 0.03, 0.13, -0.25);
    for (const s of sides) P(head, dark, prism(0.055, 0.055, 0.05, 8), s * 0.17, 0.13, 0.0, 0, 0, Math.PI / 2);
    P(head, dark, B(0.05, 0.05, 0.3, { c: 0.015 }), 0, 0.345, -0.01);
  } else if (hd === 'phase') {
    // masque de phase : coque lisse ovoïde, œil unique, ailerons dorsaux
    const egg = new THREE.IcosahedronGeometry(0.17, 1);
    egg.scale(0.95, 1.08, 1.12);
    P(head, cHead, egg, 0, 0.14, 0, 0, 0, 0, 0.06);
    P(head, glow, B(0.12, 0.022, 0.02, { c: 0.005 }), 0, 0.16, 0.183, 0, 0, 0, 0);
    P(head, glow, new THREE.IcosahedronGeometry(0.026, 0), 0.03, 0.16, 0.19, 0, 0, 0, 0);
    // crête dorsale basse, du sommet à la nuque
    P(head, cHead, B(0.025, 0.05, 0.22, { wt: 0.012, dt: 0.16, c: 0.006 }), 0, 0.29, -0.07, -0.35);
    P(head, dark, prism(0.1, 0.13, 0.06, 10), 0, -0.005, 0);
  } else if (hd === 'tech') {
    // casque de maintenance : visière de soudeur relevée, lampe latérale, antenne radio
    P(head, dark, B(0.26, 0.15, 0.025, { c: 0.01 }), 0, 0.33, 0.07, -1.15);
    P(head, dark, prism(0.035, 0.04, 0.08, 8), 0.165, 0.18, 0.05, Math.PI / 2);
    P(head, glow, prism(0.028, 0.028, 0.01, 8), 0.165, 0.18, 0.093, Math.PI / 2, 0, 0, 0);
    P(head, dark, prism(0.008, 0.008, 0.28, 4), -0.12, 0.44, -0.09);
    P(head, glow, new THREE.IcosahedronGeometry(0.02, 0), -0.12, 0.585, -0.09, 0, 0, 0, 0);
  } else if (hd === 'jughelm') {
    // heaume Titan : cloche épaisse, fente de visée, mentonnière, crête
    P(head, cHead, B(0.36, 0.33, 0.38, { wt: 0.31, dt: 0.34, c: 0.06 }), 0, 0.15, 0);
    P(head, glow, B(0.24, 0.03, 0.02, { c: 0.006 }), 0, 0.17, 0.19, 0, 0, 0, 0);
    P(head, dark, B(0.28, 0.1, 0.1, { wt: 0.24, c: 0.025 }), 0, 0.03, 0.16);
    for (const s of sides) P(head, cHead, B(0.05, 0.18, 0.2, { c: 0.015 }), s * 0.19, 0.12, 0);
    P(head, cHead, B(0.07, 0.05, 0.34, { c: 0.015 }), 0, 0.335, 0);
  }
  if (hd === 'cap') {
    P(head, cBody, B(0.29, 0.07, 0.3, { c: 0.02 }), 0, 0.36, -0.005);
    P(head, cBody, B(0.24, 0.02, 0.12, { c: 0.006 }), 0, 0.335, 0.18);
  } else if (hd === 'safety') {
    P(head, M(charMaterial('plate', '#d8b04a')), prism(0.165, 0.17, 0.045, 12), 0, 0.235, -0.01);
    P(head, dark, prism(0.035, 0.035, 0.04, 8), 0, 0.3, 0.14, Math.PI / 2);
    P(head, glow, prism(0.026, 0.026, 0.01, 8), 0, 0.3, 0.161, Math.PI / 2, 0, 0, 0);
  } else if (hd === 'hood') {
    P(head, cBody, B(0.36, 0.14, 0.36, { wt: 0.3, c: 0.04 }), 0, 0.31, -0.03);
    P(head, cBody, B(0.36, 0.32, 0.07, { c: 0.02 }), 0, 0.15, -0.18);
    P(head, cBody, B(0.38, 0.1, 0.36, { c: 0.03 }), 0, -0.03, -0.04);
  } else if (hd === 'crest') {
    P(head, glow, B(0.03, 0.09, 0.28, { c: 0.008 }), 0, 0.375, -0.01, 0, 0, 0, 0);
  } else if (hd === 'antenna') {
    P(head, dark, prism(0.008, 0.008, 0.36, 4), 0.11, 0.47, -0.08);
    P(head, glow, new THREE.IcosahedronGeometry(0.025, 0), 0.11, 0.66, -0.08, 0, 0, 0, 0);
  }
  // visage (accessoires devant la visière)
  const fz = hd === 'jughelm' ? 0.2 : hd === 'phase' ? 0.18 : 0.15;
  if (fc === 'visor' && sealed) P(head, glow, B(0.2, 0.012, 0.01, { c: 0.003 }), 0, 0.185, fz - 0.01, 0, 0, 0, 0);
  else if (fc === 'goggles') {
    for (const s of sides) P(head, cFace, prism(0.045, 0.045, 0.05, 8), s * 0.058, 0.16, fz + 0.01, Math.PI / 2);
    P(head, dark, B(0.31, 0.025, 0.02), 0, 0.16, fz - 0.005);
  } else if (fc === 'mask' || fc === 'respirator') {
    P(head, cFace, B(0.2, 0.12, 0.06, { wt: 0.16, c: 0.02 }), 0, 0.05, fz);
    P(head, dark, prism(0.045, 0.055, 0.08, 8), 0, 0.03, fz + 0.06, Math.PI / 2);
    if (fc === 'mask') for (const s of sides) P(head, glow, prism(0.035, 0.035, 0.015, 8), s * 0.058, 0.16, fz + 0.012, Math.PI / 2, 0, 0, 0);
    else for (const s of sides) P(head, cFace, prism(0.035, 0.035, 0.08, 6), s * 0.1, 0.03, fz + 0.03, Math.PI / 2, 0, s * 0.6);
  } else if (fc === 'skull') {
    const bone = M(charMaterial('plate', '#d8d4c4'));
    P(head, bone, B(0.21, 0.22, 0.05, { wt: 0.18, c: 0.02 }), 0, 0.13, fz);
    for (const s of sides) P(head, glow, B(0.05, 0.035, 0.01, { c: 0.004 }), s * 0.05, 0.16, fz + 0.03, 0, 0, 0, 0);
    P(head, dark, B(0.1, 0.015, 0.01), 0, 0.065, fz + 0.03);
  }

  // ================================================================ corps
  if (bd === 'suit') {
    // combinaison : liseré de classe et coutures
    P(chest, glow, B(0.26, 0.018, 0.01, { c: 0.004 }), 0, 0.3, 0.128, 0, 0, 0, 0);
    for (const s of sides) P(chest, glow, B(0.01, 0.018, 0.01), s * 0.13, 0.3, 0.128, 0, 0, 0, 0);
  } else if (bd === 'jacket') {
    P(chest, cBody, B(0.44, 0.36, 0.27, { wt: 0.5, dt: 0.29, c: 0.05 }), 0, 0.17, 0);
    P(chest, cBody, B(0.46, 0.08, 0.3, { c: 0.03 }), 0, 0.34, -0.01);
    P(chest, dark, B(0.015, 0.32, 0.012), 0.02, 0.17, 0.145);
  } else if (bd === 'vest') {
    P(chest, dark, B(0.44, 0.34, 0.28, { wt: 0.48, dt: 0.29, c: 0.04 }), 0, 0.17, 0);
    for (let k = 0; k < 3; k++) P(chest, cBody, B(0.1, 0.1, 0.05, { c: 0.015 }), -0.13 + k * 0.13, 0.1, 0.16);
  } else if (bd === 'coat' || bd === 'lab') {
    P(chest, sleeve, B(0.44, 0.38, 0.27, { wt: 0.49, dt: 0.29, c: 0.05 }), 0, 0.18, 0);
    // pans du manteau, attachés au bassin
    P(hips, sleeve, B(0.42, 0.5, 0.27, { wt: 0.36, dt: 0.24, c: 0.04 }), 0, -0.2, 0);
    P(chest, dark, B(0.012, 0.34, 0.012), 0.03, 0.18, 0.15);
  }

  // ================================================================ jambes et pieds
  for (const k of [0, 1]) {
    const s = sides[k];
    if (lg === 'cargo') for (const side of sides) P(thighs[k], cLegs, B(0.05, 0.13, 0.11, { c: 0.015 }), side * 0.1, -0.27, 0.01);
    if (lg === 'armored') {
      P(thighs[k], cArmor, B(0.17, 0.2, 0.05, { wt: 0.15, c: 0.02 }), 0, -0.2, 0.095);
      P(knees[k], cArmor, B(0.15, 0.28, 0.05, { wt: 0.13, c: 0.02 }), 0, -0.19, 0.085);
    }
    if (lg === 'pads' || lg === 'armored') P(knees[k], lg === 'pads' ? dark : cArmor, B(0.13, 0.11, 0.07, { c: 0.025 }), 0, -0.01, 0.075);
    // chaussures
    const a = ankles[k];
    const fh = ft === 'sneakers' ? 0.075 : ft === 'mag' ? 0.13 : 0.1;
    P(a, cFeet, B(0.125, fh, 0.27, { wt: 0.115, dt: 0.22, c: 0.025, shift: -0.02 }), 0, -0.07 + fh / 2, 0.045);
    P(a, dark, B(0.13, 0.025, 0.28, { c: 0.008 }), 0, -0.058, 0.045);
    if (ft === 'boots' || ft === 'rangers' || ft === 'mag') P(knees[k], cFeet, B(0.135, ft === 'boots' ? 0.12 : 0.2, 0.15, { c: 0.025 }), 0, -SHIN + (ft === 'boots' ? 0.07 : 0.11), 0);
    if (ft === 'mag') P(a, glow, B(0.13, 0.015, 0.25, { c: 0.004 }), 0, -0.045, 0.045, 0, 0, 0, 0);
    if (ft === 'sneakers') P(a, M(charMaterial('rubber', '#e8e8e8')), B(0.128, 0.02, 0.275, { c: 0.006 }), 0, -0.06, 0.045);
    void s;
  }

  // ================================================================ équipement
  const backFree = !['toolpack', 'backarm', 'frame', 'toolbelt', 'bastion', 'coils', 'cape', 'wraith'].includes(ar) && !power;
  if (backFree) {
    // module de survie dorsal : cartouche et cellules d'énergie
    P(chest, dark, B(0.26, 0.26, 0.09, { wt: 0.22, c: 0.025 }), 0, 0.2, -0.16);
    for (let k = 0; k < 3; k++) P(chest, glow, B(0.04, 0.012, 0.01), -0.06 + k * 0.06, 0.24, -0.208, 0, 0, 0, 0);
  }
  const plateVest = (h = 0.34) => P(chest, cArmor, B(0.46, h, 0.3, { wt: 0.5, dt: 0.31, c: 0.05 }), 0, 0.2, 0, 0, 0, 0, 0.14);
  if (ar === 'flak' || ar === 'plate' || ar === 'bastion') {
    plateVest();
    if (ar !== 'flak') P(chest, glow, B(0.16, 0.05, 0.01, { c: 0.01 }), 0, 0.27, 0.16, 0, 0, 0, 0);
    if (ar === 'flak') for (let k = 0; k < 2; k++) P(chest, cArmorCloth, B(0.11, 0.09, 0.05, { c: 0.015 }), -0.08 + k * 0.16, 0.1, 0.17);
  }
  if (ar === 'hull') for (let k = 0; k < 3; k++) P(chest, cArmor, B(0.42, 0.09, 0.05, { wt: 0.44, c: 0.015 }), 0, 0.06 + k * 0.12, 0.13, 0.1);
  const pauldron = (k: number, big: number) => {
    const s = sides[k];
    P(shoulders[k], cArmor, B(0.2 * big, 0.1 * big, 0.21 * big, { wt: 0.15 * big, c: 0.03 }), s * 0.03, 0.04, 0, 0, 0, -s * 0.25, 0.14);
    P(shoulders[k], cArmor, B(0.17 * big, 0.09, 0.18 * big, { c: 0.025 }), s * 0.04, -0.06, 0, 0, 0, -s * 0.15, 0.14);
  };
  if (ar === 'pauldrons' || ar === 'bastion') for (const k of [0, 1]) pauldron(k, 1.15);
  if (ar === 'bastion') {
    P(chest, cArmor, B(0.4, 0.42, 0.16, { wt: 0.36, c: 0.04 }), 0, 0.2, -0.2);
    for (const s of sides) P(chest, dark, prism(0.045, 0.05, 0.36, 6), s * 0.12, 0.3, -0.3);
    for (const s of sides) P(chest, glow, prism(0.035, 0.035, 0.012, 6), s * 0.12, 0.485, -0.3, 0, 0, 0, 0);
  }
  if (ar === 'cape' || ar === 'wraith') {
    const long = ar === 'wraith';
    P(chest, cArmorCloth, B(0.46, long ? 1.25 : 0.88, 0.03, { wt: 0.4, c: 0.012 }), 0, long ? -0.24 : -0.06, -0.165, 0.1);
    if (long) P(chest, glow, B(0.44, 0.02, 0.035), 0, -0.86, -0.225, 0.1, 0, 0, 0);
  }
  if (ar === 'harness' || ar === 'wraith') for (const s of sides) P(chest, dark, B(0.045, 0.46, 0.27, { c: 0.01 }), s * 0.1, 0.18, 0, 0, 0, s * 0.35);
  if (ar === 'toolpack' || ar === 'backarm' || ar === 'frame') {
    P(chest, cArmor, B(0.36, 0.38, 0.17, { wt: 0.32, c: 0.035 }), 0, 0.19, -0.2);
    P(chest, glow, B(0.07, 0.07, 0.01), 0.1, 0.3, -0.287, 0, 0, 0, 0);
  }
  if (ar === 'backarm' || ar === 'frame') {
    const arm = G(chest, 0.17, 0.42, -0.24);
    arm.rotation.set(0.5, 0, -0.4);
    P(arm, dark, B(0.06, 0.42, 0.06, { c: 0.015 }), 0, 0.2, 0);
    P(arm, cArmor, B(0.12, 0.09, 0.12, { c: 0.025 }), 0, 0.43, 0);
    P(arm, glow, B(0.03, 0.08, 0.03), 0, 0.5, 0.05, 0, 0, 0, 0);
  }
  if (ar === 'frame') {
    for (const s of sides) {
      P(chest, metal, B(0.035, 0.7, 0.035), s * 0.24, 0.0, -0.17);
      P(thighs[s < 0 ? 0 : 1], metal, B(0.03, 0.4, 0.03), s * 0.09, -0.21, -0.09);
      P(knees[s < 0 ? 0 : 1], metal, B(0.03, 0.38, 0.03), s * 0.08, -0.2, -0.08);
    }
  }
  if (ar === 'guardrig') {
    plateVest(0.32);
    P(chest, glow, B(0.2, 0.035, 0.01, { c: 0.008 }), 0, 0.28, 0.16, 0, 0, 0, 0);
    // grosse épaulière gauche (bras du bouclier), plus discrète à droite
    pauldron(0, 1.3);
    P(shoulders[1], cArmor, B(0.15, 0.08, 0.17, { wt: 0.12, c: 0.025 }), 0.03, 0.04, 0, 0, 0, -0.25, 0.14);
    P(hips, dark, B(0.4, 0.06, 0.26, { c: 0.015 }), 0, 0.06, 0);
    for (const s of sides) P(hips, dark, B(0.08, 0.1, 0.06, { c: 0.015 }), s * 0.13, 0.03, 0.13);
  }
  if (ar === 'coils') {
    // sangles croisées, ceinture fine, deux bobines de phase lumineuses dans le dos, pan avant
    for (const s of sides) P(chest, dark, B(0.045, 0.52, 0.27, { c: 0.01 }), 0, 0.18, 0, 0, 0, s * 0.62);
    P(hips, dark, B(0.36, 0.04, 0.24), 0, 0.06, 0);
    for (const s of sides) {
      P(chest, cArmor, prism(0.055, 0.055, 0.3, 8), s * 0.09, 0.2, -0.16);
      for (let k = 0; k < 3; k++) P(chest, glow, new THREE.TorusGeometry(0.06, 0.009, 4, 10), s * 0.09, 0.1 + k * 0.1, -0.16, Math.PI / 2, 0, 0, 0);
    }
    P(hips, cArmorCloth, B(0.13, 0.42, 0.02, { wt: 0.1, c: 0.008 }), 0.1, -0.2, 0.125, 0, 0, 0.05);
  }
  if (ar === 'toolbelt') {
    // ceinture d'outils, sacoches, clé, sac radio et antenne, bandes réfléchissantes
    P(hips, cArmor, B(0.4, 0.07, 0.27, { c: 0.015 }), 0, 0.06, 0);
    const leather = M(charMaterial('rubber', '#7a4a2a'));
    for (const [x, z] of [[-0.18, 0.1], [0.18, 0.1], [-0.22, -0.04]] as const) P(hips, leather, B(0.09, 0.11, 0.08, { c: 0.015 }), x, 0.0, z);
    P(hips, metal, B(0.03, 0.22, 0.015), 0.23, -0.06, 0.05, 0, 0, 0.2);
    P(chest, cArmor, B(0.34, 0.36, 0.16, { wt: 0.3, c: 0.035 }), 0, 0.19, -0.2);
    P(chest, glow, B(0.22, 0.05, 0.01), 0, 0.3, -0.282, 0, 0, 0, 0);
    P(chest, dark, prism(0.008, 0.008, 0.46, 4), 0.12, 0.6, -0.22);
    const refl = M(charMaterial('plate', '#e8e8d0'));
    for (const y of [0.1, 0.27]) P(chest, refl, B(0.465, 0.03, 0.26, { c: 0.008 }), 0, y, 0, 0, 0, 0, 0.04);
  }
  // armure de puissance (Juggernaut) : carcasse massive, réacteur dorsal, gantelets, jambières
  if (power) {
    const siege = ar === 'power-siege' || ar === 'power-colossus';
    const ram = ar === 'power-ram' || ar === 'power-colossus';
    P(chest, cArmor, B(0.66, 0.46, 0.44, { wt: 0.74, dt: 0.46, c: 0.07 }), 0, 0.2, 0.0, 0, 0, 0, 0.16);
    P(spine, dark, B(0.5, 0.22, 0.38, { c: 0.04 }), 0, 0.08, 0);
    for (let k = 0; k < 3; k++) P(spine, cArmor, B(0.44 - k * 0.05, 0.06, 0.05, { c: 0.015 }), 0, 0.02 + k * 0.07, 0.2);
    P(chest, cArmor, B(0.5, 0.1, 0.44, { wt: 0.44, c: 0.03 }), 0, 0.46, -0.01);
    P(chest, glow, prism(0.055, 0.055, 0.02, 8), 0, 0.24, 0.235, Math.PI / 2, 0, 0, 0);
    // réacteur dorsal
    P(chest, dark, B(0.46, 0.5, 0.22, { wt: 0.42, c: 0.04 }), 0, 0.22, -0.3);
    for (let k = 0; k < 3; k++) P(chest, glow, B(0.32, 0.03, 0.01), 0, 0.1 + k * 0.1, -0.412, 0, 0, 0, 0);
    for (const k of [0, 1]) {
      const s = sides[k];
      P(shoulders[k], cArmor, B(0.32, 0.2, 0.38, { wt: 0.24, dt: 0.32, c: 0.05 }), s * 0.06, 0.05, 0, 0, 0, -s * 0.22, 0.16);
      P(shoulders[k], dark, B(0.26, 0.05, 0.32, { c: 0.015 }), s * 0.06, -0.06, 0, 0, 0, -s * 0.22);
      P(shoulders[k], cArmor, B(0.2, UPPER, 0.22, { c: 0.04 }), 0, -UPPER / 2, 0);
      P(elbows[k], cArmor, B(0.22, FORE, 0.24, { wt: 0.24, dt: 0.26, c: 0.045 }), 0, -FORE / 2, 0);
      // poing blindé
      P(wrists[k], dark, B(0.2, 0.16, 0.21, { c: 0.04 }), 0, -0.07, 0.01);
      P(wrists[k], glow, B(0.21, 0.03, 0.04), 0, -0.02, 0.1, 0, 0, 0, 0);
      P(thighs[k], cArmor, B(0.22, THIGH - 0.04, 0.25, { wt: 0.24, dt: 0.26, c: 0.045 }), 0, -THIGH / 2, 0);
      P(knees[k], cArmor, B(0.22, SHIN - 0.03, 0.26, { wt: 0.24, dt: 0.27, c: 0.045 }), 0, -SHIN / 2, 0.01);
      P(knees[k], dark, B(0.16, 0.12, 0.08, { c: 0.025 }), 0, -0.02, 0.13);
      P(ankles[k], dark, B(0.22, 0.15, 0.34, { wt: 0.2, c: 0.04 }), 0, -0.0, 0.06);
      if (siege) {
        P(chest, dark, prism(0.05, 0.06, 0.4, 6), s * 0.16, 0.6, -0.34);
        P(chest, glow, prism(0.04, 0.04, 0.02, 6), s * 0.16, 0.8, -0.34, 0, 0, 0, 0);
      }
      if (ar === 'power-colossus') P(shoulders[k], glow, B(0.05, 0.2, 0.06), s * 0.17, 0.12, 0.05, 0, 0, -s * 0.4, 0);
    }
    if (ram) {
      P(chest, cArmor, B(0.58, 0.32, 0.08, { wt: 0.5, c: 0.025 }), 0, 0.15, 0.27, -0.15);
      P(chest, M(charMaterial('plate', '#d8b04a')), B(0.5, 0.03, 0.01), 0, 0.27, 0.305, -0.15, 0, 0, 0);
    }
    if (ar === 'power-colossus') P(chest, glow, new THREE.IcosahedronGeometry(0.09, 1), 0, 0.22, 0.24, 0, 0, 0, 0);
  }

  // ================================================================ arme tenue
  // l'arme est portée par le buste ; les mains la rejoignent par cinématique inverse
  let gun: THREE.Group | null = null;
  let gun2: THREE.Group | null = null;
  /** Un modèle par type d'arme (un seul visible) ; `gun` est le porteur animé. */
  const variants: Record<string, THREE.Group> = {};
  /** Distance de la main gauche sur l'arme (z) selon le type. */
  const GRIPZ: Record<string, number> = { rifle: 0.3, shotgun: 0.38, rail: 0.38, launcher: 0.3, heavy: 0.26, minigun: 0.2, smg: 0.22, melee: 0.1 };
  const buildGun = (kind: string, g: THREE.Group, sx = 1) => {
    const X = (x: number) => x * sx;
    switch (kind) {
      case 'shotgun':
        P(g, dark, B(0.06, 0.1, 0.34, { c: 0.015 }), 0, 0, 0.08);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.1, 0.02, 0.2);
        P(g, metal, B(0.035, 0.04, 0.5, { c: 0.01 }), 0, 0.03, 0.5);
        P(g, metal, B(0.03, 0.03, 0.42, { c: 0.01 }), 0, -0.012, 0.46);
        P(g, dark, B(0.07, 0.065, 0.16, { c: 0.015 }), 0, -0.02, 0.38);
        P(g, dark, B(0.05, 0.08, 0.16, { c: 0.015 }), 0, -0.02, -0.15);
        P(g, glow, B(0.012, 0.012, 0.2), X(0.032), 0.03, 0.12, 0, 0, 0, 0);
        break;
      case 'rail':
        P(g, dark, B(0.05, 0.09, 0.5, { c: 0.012 }), 0, 0, 0.15);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.1, 0.02, 0.2);
        P(g, metal, B(0.028, 0.03, 0.66, { c: 0.008 }), 0, 0.025, 0.7);
        P(g, metal, B(0.028, 0.03, 0.66, { c: 0.008 }), 0, -0.015, 0.7);
        P(g, glow, B(0.04, 0.012, 0.3), 0, 0.005, 0.7, 0, 0, 0, 0);
        P(g, dark, B(0.05, 0.07, 0.22, { c: 0.012 }), 0, -0.01, -0.2);
        P(g, metal, B(0.04, 0.05, 0.2), 0, 0.075, 0.2);
        break;
      case 'launcher':
        P(g, dark, B(0.1, 0.1, 0.52, { c: 0.02 }), 0, 0.01, 0.28);
        P(g, metal, B(0.12, 0.12, 0.08, { c: 0.02 }), 0, 0.01, 0.58);
        P(g, glow, B(0.05, 0.05, 0.02), 0, 0.01, 0.63, 0, 0, 0, 0);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.11, 0.02, 0.2);
        P(g, dark, B(0.04, 0.1, 0.05, { c: 0.01 }), 0, -0.09, 0.32);
        P(g, metal, B(0.13, 0.13, 0.13, { c: 0.02 }), 0, 0.01, 0.06);
        break;
      case 'heavy':
        P(g, dark, B(0.09, 0.11, 0.36, { c: 0.02 }), 0, 0, 0.12);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.1, 0.02, 0.2);
        P(g, metal, B(0.06, 0.06, 0.2, { c: 0.015 }), 0, 0.01, 0.4);
        P(g, glow, B(0.07, 0.07, 0.03), 0, 0.01, 0.52, 0, 0, 0, 0);
        P(g, glow, B(0.014, 0.014, 0.26), X(0.048), 0.03, 0.14, 0, 0, 0, 0);
        break;
      case 'minigun':
        P(g, dark, B(0.12, 0.12, 0.3, { c: 0.02 }), 0, 0, 0.1);
        P(g, metal, B(0.09, 0.09, 0.5, { c: 0.02 }), 0, 0, 0.52);
        P(g, metal, B(0.12, 0.12, 0.03), 0, 0, 0.78);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.12, 0.02, 0.2);
        P(g, dark, B(0.1, 0.12, 0.16, { c: 0.02 }), X(-0.1), -0.09, 0.1);
        P(g, glow, B(0.012, 0.012, 0.3), X(0.062), 0.03, 0.14, 0, 0, 0, 0);
        break;
      case 'smg':
        P(g, dark, B(0.052, 0.09, 0.3, { c: 0.012 }), 0, 0, 0.06);
        P(g, dark, B(0.04, 0.11, 0.05, { c: 0.01 }), 0, -0.1, 0.0, 0.2);
        P(g, metal, B(0.036, 0.04, 0.16, { c: 0.01 }), 0, 0.012, 0.3);
        P(g, dark, B(0.034, 0.12, 0.05, { c: 0.01 }), 0, -0.1, 0.12, -0.1);
        P(g, glow, B(0.01, 0.01, 0.2), X(0.028), 0.025, 0.08, 0, 0, 0, 0);
        break;
      case 'melee':
        P(g, dark, B(0.045, 0.045, 0.7, { c: 0.01 }), 0, 0, 0.3);
        P(g, metal, B(0.2, 0.16, 0.22, { c: 0.03 }), 0, 0, 0.7);
        P(g, glow, B(0.21, 0.04, 0.05), 0, 0, 0.82, 0, 0, 0, 0);
        break;
      default:
        P(g, dark, B(0.06, 0.1, 0.42, { c: 0.015 }), 0, 0, 0.12);
        P(g, dark, B(0.04, 0.12, 0.05, { c: 0.01 }), 0, -0.1, 0.02, 0.2);
        P(g, metal, B(0.04, 0.05, 0.24, { c: 0.01 }), 0, 0.02, 0.42);
        P(g, dark, B(0.05, 0.08, 0.14, { c: 0.015 }), 0, -0.02, -0.15);
        P(g, glow, B(0.012, 0.012, 0.3), X(0.032), 0.025, 0.14, 0, 0, 0, 0);
    }
  };
  if (!power) {
    gun = G(chest, 0.1, 0.1, 0.28);
    for (const k of ['rifle', 'shotgun', 'rail', 'launcher', 'heavy', 'minigun', 'smg', 'melee']) {
      variants[k] = G(gun, 0, 0, 0);
      buildGun(k, variants[k]);
      variants[k].visible = k === 'rifle';
    }
    // seconde arme (akimbo), tenue de la main gauche
    gun2 = G(chest, -0.1, 0.1, 0.28);
    buildGun('smg', gun2, -1);
    gun2.visible = false;
  }

  // ================================================================ matricule et marquage de classe
  const serial = (opts.serial ?? `R-${String(Math.floor(Math.random() * 9000) + 1000)}`).toUpperCase();
  const decal = decalTexture((g, w, h) => {
    g.fillStyle = classColor;
    g.fillRect(0, 0, 6, h);
    g.fillRect(w - 6, 0, 6, h);
    g.fillStyle = 'rgba(230,235,240,0.9)';
    g.font = 'bold 15px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(serial.slice(0, 7), w / 2, h / 2 + 1);
  });
  textures.push(decal);
  const decalMat = M(ps1(new THREE.MeshBasicMaterial({ map: decal, transparent: true, alphaTest: 0.3, color: 0xbfc6cf })));
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.065), decalMat);
  // sur le haut du bras gauche, côté extérieur
  plaque.position.set(-(power ? 0.11 : 0.064), -0.1, 0);
  plaque.rotation.y = -Math.PI / 2;
  shoulders[0].add(plaque);
  kit.geos.push(plaque.geometry);

  if (power) neck.position.y += 0.07;
  kit.build();

  // carrures : la Sentinelle est large, le Spectre fin et élancé, l'Ingénieur trapu
  const build: Partial<Record<ClassId, [number, number]>> = { sentinelle: [1.1, 1.02], spectre: [0.9, 1.05], ingenieur: [1.05, 0.95], juggernaut: [1.05, 1.04], commando: [0.95, 1.0] };
  const [bw, bh] = (cls && build[cls]) ?? [1, 1];
  body.scale.set(bw, bh, bw);

  // ================================================================ animation
  const st = { phase: 0, t: 0, recoil: 0, recoil2: 0, aim: 0, air: 0, frozen: false, reloadT: 0, reloadMax: 1, meleeT: 0, meleeSide: 0, castT: 0, akimbo: false, kind: 'rifle', gripZ: 0.3 };
  const set = (g: THREE.Object3D, x: number, y = 0, z = 0) => g.rotation.set(x, y, z);
  const reset = () => {
    for (const g of [hips, spine, chest, neck, head, ...shoulders, ...elbows, ...wrists, ...thighs, ...knees, ...ankles]) g.rotation.set(0, 0, 0);
    hips.position.set(0, HIP_Y, 0);
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
  };
  // cinématique inverse à deux os (épaule → coude → poignet), dans le repère du buste
  const ikS = new THREE.Vector3();
  const ikD = new THREE.Vector3();
  const ikU = new THREE.Vector3();
  const ikP = new THREE.Vector3();
  const ikF = new THREE.Vector3();
  const ikQ = new THREE.Quaternion();
  const DOWN = new THREE.Vector3(0, -1, 0);
  const HAND = FORE + 0.06;
  const reach = (k: number, target: THREE.Vector3, pole: THREE.Vector3) => {
    ikS.copy(shoulders[k].position);
    ikD.subVectors(target, ikS);
    const c = Math.min(UPPER + HAND - 0.002, Math.max(0.05, ikD.length()));
    ikD.normalize();
    const cosA = (UPPER * UPPER + c * c - HAND * HAND) / (2 * UPPER * c);
    const alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
    // direction du bras : tournée de alpha depuis l'axe épaule-cible, vers le pôle (coude)
    ikP.copy(pole).addScaledVector(ikD, -pole.dot(ikD)).normalize();
    ikU.copy(ikD).multiplyScalar(Math.cos(alpha)).addScaledVector(ikP, Math.sin(alpha)).normalize();
    shoulders[k].quaternion.setFromUnitVectors(DOWN, ikU);
    // avant-bras : de l'extrémité du bras vers la cible, exprimé dans le repère de l'épaule
    ikF.copy(target).sub(ikS).addScaledVector(ikU, -UPPER).normalize();
    ikQ.copy(shoulders[k].quaternion).invert();
    elbows[k].quaternion.setFromUnitVectors(DOWN, ikF.applyQuaternion(ikQ));
  };
  const gripR = new THREE.Vector3();
  const gripL = new THREE.Vector3();
  const poleR = new THREE.Vector3(0.6, -1, -0.5).normalize();
  const poleL = new THREE.Vector3(-0.7, -1, -0.2).normalize();
  const gunMat = new THREE.Matrix4();
  const tgt = new THREE.Vector3();
  const sm = (x: number) => x * x * (3 - 2 * x);
  const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
  /** Instant ph de la séquence [a, b] borné à [0, 1]. */
  const seg = (ph: number, a: number, b: number) => clamp01((ph - a) / (b - a));
  /** Bras : arme basse (k = 0) ou épaulée (k = 1), visée inclinée de `pitch`. */
  const holdArms = (k: number, pitch: number) => {
    const rl = st.reloadT > 0 ? 1 - st.reloadT / st.reloadMax : -1;
    const mel = st.meleeT > 0 ? Math.sin((1 - st.meleeT / 0.32) * Math.PI) : 0;
    const cst = st.castT > 0 ? Math.sin((1 - st.castT / 0.5) * Math.PI) : 0;
    if (power || !gun) {
      // gantelets : garde haute, poings serrés ; coup de poing d'un bras, lancer de l'autre
      const arm = st.meleeSide;
      for (const i of [0, 1]) {
        const punch = i === arm ? mel : 0;
        const throwing = i === 0 ? cst : 0;
        set(shoulders[i], -0.35 - 0.25 * k - punch * 1.0 - throwing * 0.9, (i ? -1 : 1) * punch * 0.3, (i ? 1 : -1) * 0.12);
        set(elbows[i], -1.25 - 0.2 * k + punch * 1.1 + throwing * 0.9);
      }
      chest.rotation.y += (arm ? -1 : 1) * mel * 0.35;
      return;
    }
    const lr = (a: number, b: number) => a + (b - a) * k;
    const rc = st.recoil;
    // rechargement : l'arme se baisse et s'incline pour exposer le chargeur
    const tilt = rl >= 0 ? sm(seg(rl, 0, 0.14)) * (1 - sm(seg(rl, 0.88, 1))) : 0;
    const kk = k * (1 - 0.7 * tilt);
    const lk = (a: number, b: number) => a + (b - a) * kk;
    const lowK = (cst > 0 ? cst * 0.5 : 0) + tilt * 0.2;
    if (st.akimbo && gun2) {
      // deux armes : une par main, chacune plus basse et plus écartée
      for (const [g, side, rec] of [[gun, 1, st.recoil], [gun2, -1, st.recoil2]] as const) {
        g.position.set(side * lr(0.14, 0.18), lr(0.02, 0.29) - lowK * 0.1, lr(0.25, 0.3) - rec * 0.13 - mel * 0.2);
        g.rotation.set(lk(0.35, -pitch) - rec * 0.07 + (rl >= 0 ? tilt * 0.5 : 0), side * lr(-0.3, -0.04), side * lr(0.25, 0) + (rl >= 0 ? side * tilt * 0.4 : 0));
        g.updateMatrix();
      }
      gripR.set(0, -0.06, 0.0).applyMatrix4(gun.matrix);
      gripL.set(0, -0.06, 0.0).applyMatrix4(gun2.matrix);
      reach(1, gripR, poleR);
      reach(0, gripL, poleL);
      set(wrists[1], -0.2 + rc * 0.3, 0, 0);
      set(wrists[0], -0.2 + st.recoil2 * 0.3, 0, 0);
      return;
    }
    gun.position.set(lr(0.06, 0.11), lr(0.08, 0.3) - lowK * 0.12, lr(0.24, 0.3) - rc * 0.15 - mel * 0.3);
    gun.rotation.set(lk(0.45, -pitch) - rc * 0.07 - mel * 0.3, lr(-0.85, -0.04) + mel * 0.5, lr(0.3, 0) + tilt * 0.55);
    gun.updateMatrix();
    // poignée (main droite) et garde-main (main gauche), dans le repère du buste
    gripR.set(0, -0.06, 0.0).applyMatrix4(gun.matrix);
    const gz = st.gripZ;
    gripL.set(0, -0.05, gz).applyMatrix4(gun.matrix);
    if (rl >= 0) {
      // main gauche : va au chargeur, le retire, le remet, puis arme (ou pompe) avant de revenir
      const drop = sm(seg(rl, 0.14, 0.34)) * (1 - sm(seg(rl, 0.34, 0.5)));
      const toMag = sm(seg(rl, 0.1, 0.22)) * (1 - sm(seg(rl, 0.72, 0.86)));
      const shell = st.kind === 'shotgun' || st.kind === 'launcher';
      // point d'appui : sous l'arme, au niveau du chargeur
      tgt.set(0, -0.16 - drop * 0.34, 0.1 + (shell ? 0.2 : 0)).applyMatrix4(gun.matrix);
      if (shell) tgt.y += Math.sin(rl * 28) * 0.03 * (1 - drop);
      const cock = sm(seg(rl, 0.78, 0.86)) * (1 - sm(seg(rl, 0.9, 1)));
      gripL.lerp(tgt, toMag);
      if (cock > 0) {
        gunMat.copy(gun.matrix);
        tgt.set(0.05, 0.05, 0.05 + 0.05 * cock).applyMatrix4(gunMat);
        gripL.lerp(tgt, cock);
      }
    }
    if (cst > 0) {
      // lancer : la main gauche quitte l'arme et se tend vers l'avant, paume ouverte
      tgt.set(-0.12 + 0.02 * cst, 0.32 + 0.05 * cst, 0.5 + 0.2 * cst);
      gripL.lerp(tgt, sm(Math.min(1, cst * 1.6)));
    }
    reach(1, gripR, poleR);
    reach(0, gripL, poleL);
    set(wrists[1], -0.2 + rc * 0.35, 0, 0);
    set(wrists[0], 0.1 - (cst > 0 ? cst * 0.5 : 0), 0, 0.4 * (1 - cst));
  };
  const animate = (dt: number, a: AvatarAnim = {}) => {
    if (st.frozen) return;
    st.t += dt;
    reset();
    if (a.downed) {
      // à terre : allongé sur le dos, un bras levé
      body.rotation.x = -Math.PI / 2 + 0.15;
      body.position.y = 0.25;
      set(shoulders[1], -2.4, 0, 0.3);
      set(elbows[1], -0.6);
      set(thighs[0], -0.3);
      set(knees[0], 0.6);
      return;
    }
    const speed = Math.max(0, a.speed ?? 0);
    const amp = Math.min(1, speed / 5.5);
    st.phase += dt * speed * 4.4;
    st.air += ((a.air ? 1 : 0) - st.air) * Math.min(1, dt * 10);
    st.aim += ((a.aim ?? 0) - st.aim) * Math.min(1, dt * 12);
    st.recoil = Math.max(0, st.recoil - dt * 5);
    st.recoil2 = Math.max(0, st.recoil2 - dt * 5);
    st.reloadT = Math.max(0, st.reloadT - dt);
    st.meleeT = Math.max(0, st.meleeT - dt);
    st.castT = Math.max(0, st.castT - dt);
    const ph = st.phase;
    // jambes : foulée, genou qui plie en arrière, pied gardé à plat
    for (const k of [0, 1]) {
      const p = ph + k * Math.PI;
      const swing = Math.sin(p) * 0.62 * amp;
      const bend = Math.max(0, Math.sin(p + 1.1)) * 1.15 * amp + 0.06;
      const tuck = st.air;
      set(thighs[k], -swing * (1 - tuck) - tuck * (k ? 0.85 : 0.35), 0, (k ? 1 : -1) * 0.03);
      set(knees[k], bend * (1 - tuck) + tuck * (k ? 1.4 : 0.7));
      set(ankles[k], -(thighs[k].rotation.x + knees[k].rotation.x) * 0.85);
    }
    // bassin et buste : rebond, inclinaison vers l'avant, contre-rotation
    hips.position.y = HIP_Y - 0.03 * amp + Math.abs(Math.cos(ph)) * 0.045 * amp - st.air * 0.04;
    hips.rotation.y = Math.sin(ph) * 0.12 * amp;
    spine.rotation.x = 0.12 * amp + st.air * 0.1;
    spine.rotation.y = -Math.sin(ph) * 0.1 * amp;
    // respiration au repos
    const breathe = Math.sin(st.t * 1.7) * 0.02 * (1 - amp);
    chest.rotation.x = -breathe - Math.max(st.recoil, st.recoil2) * 0.14;
    neck.rotation.x = breathe * 0.5 - spine.rotation.x * 0.6;
    head.rotation.y = Math.sin(st.t * 0.37) * 0.12 * (1 - amp) * (1 - st.aim);
    // bras : arme tenue (avec balancement léger), ou bras qui balancent pour l'armure Titan
    const pitch = a.pitch ?? 0;
    holdArms(st.aim, pitch);
    if (power && st.aim < 0.5) for (const k of [0, 1]) shoulders[k].rotation.x += Math.sin(ph + (k ? 0 : Math.PI)) * 0.5 * amp;
    // l'arme suit le pas
    if (gun) gun.position.y += Math.sin(ph * 2) * 0.012 * amp;
  };
  const pose = (p: AvatarPose) => {
    reset();
    st.frozen = p !== 'idle';
    if (gun) gun.visible = p !== 'attention' && p !== 'fallen';
    if (p === 'idle') {
      animate(0);
      return;
    }
    if (p === 'attention') {
      // garde-à-vous (mannequin) : bras le long du corps, menton droit
      for (const k of [0, 1]) {
        set(shoulders[k], 0.02, 0, (k ? 1 : -1) * 0.08);
        set(elbows[k], -0.12);
        set(wrists[k], 0, (k ? -1 : 1) * 0.4);
      }
    } else if (p === 'kneel') {
      // genou droit à terre, bras gauche sur la cuisse, tête basse
      hips.position.y = HIP_Y - 0.42;
      set(thighs[0], -1.45);
      set(knees[0], 1.5);
      set(ankles[0], 0);
      set(thighs[1], 0.15);
      set(knees[1], 1.55);
      set(ankles[1], 0.6);
      spine.rotation.x = 0.25;
      set(shoulders[0], -0.9, 0, -0.1);
      set(elbows[0], -0.9);
      set(shoulders[1], -0.3, 0, 0.1);
      set(elbows[1], -1.2);
      head.rotation.x = 0.35;
    } else if (p === 'fallen') {
      // étendu sur le flanc
      body.rotation.z = Math.PI / 2;
      body.position.set(0.15, 0.22, 0);
      set(shoulders[1], -1.4, 0, 0.3);
      set(elbows[1], -0.3);
      set(thighs[0], -0.6);
      set(knees[0], 0.9);
      set(thighs[1], -0.2);
      set(knees[1], 0.4);
      head.rotation.z = -0.3;
    } else if (p === 'slump') {
      // assis contre une paroi, affaissé : jambes tendues, buste penché, bras ballants, tête basse
      hips.position.y = 0.16;
      for (const k of [0, 1]) {
        set(thighs[k], -1.45, 0, (k ? -1 : 1) * 0.16);
        set(knees[k], 0.12);
        set(ankles[k], 0.3);
        set(shoulders[k], 0.25, 0, (k ? -1 : 1) * 0.22);
        set(elbows[k], -0.3);
      }
      spine.rotation.x = 0.35;
      head.rotation.x = 0.55;
    } else if (p === 'downed') {
      st.frozen = false;
      animate(0, { downed: true });
      st.frozen = true;
    }
  };
  animate(0);

  return {
    root,
    body,
    head,
    legs: thighs,
    arms: shoulders,
    rig,
    gun,
    animate,
    pose,
    recoil(side: 0 | 1 = 0) {
      if (side === 1) st.recoil2 = 1;
      else st.recoil = 1;
    },
    setWeapon(kind: string, akimbo = false) {
      if (!gun) return;
      const k = variants[kind] ? kind : kind === 'plasma' || kind === 'arc' ? 'heavy' : 'rifle';
      st.kind = kind;
      st.akimbo = akimbo && !!gun2;
      for (const n in variants) variants[n].visible = n === k;
      if (gun2) gun2.visible = st.akimbo;
      if (st.akimbo) for (const n in variants) variants[n].visible = n === 'smg';
      st.gripZ = GRIPZ[k] ?? 0.3;
    },
    reload(duration: number) {
      st.reloadMax = Math.max(0.3, duration);
      st.reloadT = st.reloadMax;
    },
    melee() {
      st.meleeT = 0.32;
      st.meleeSide ^= 1;
    },
    cast() {
      st.castT = 0.5;
    },
    dispose() {
      for (const g of kit.geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
