// Fabrique d'ennemis : un ennemi = une fiche de données (forme du corps, couleurs,
// visage, accessoires de voyou). Le constructeur produit le modèle low-poly, place
// le visage sur la surface avant et calcule le squelette selon le rôle.

import type { Shape } from '../render/lowpoly';
import type { EnemyDef, Matter, Role } from './types';
import { face, type FaceOpts } from './face';

export type Kind = 'ball' | 'cone' | 'long' | 'bean' | 'slab' | 'disc' | 'ring' | 'dome' | 'tower' | 'drum' | 'stick';

export type Acc =
  | 'bandeau' | 'casquette' | 'bonnet' | 'chaine' | 'beret' | 'chapeau' | 'toque'
  | 'noeud' | 'couronne' | 'cigare' | 'boucle' | 'foulard' | 'casque' | 'bandana';

export interface Spec {
  id: string;
  name: string;
  role: Role;
  family: string;
  matter: Matter;
  ingredient?: string;
  kind: Kind;
  /** Largeur (diamètre) et hauteur du corps. */
  w: number;
  h: number;
  /** Épaisseur (z) pour les formes plates. */
  d?: number;
  color: string;
  top?: string;
  /** Couleur d'accent des accessoires. */
  acc?: [Acc, string][];
  face?: Partial<FaceOpts>;
  extra?: (s: Shape, b: Body) => void;
  limb?: string;
  shoe?: string;
  skin: string;
  flesh: string;
  juice: string;
  leaf?: string;
  stain?: number;
  hp: number;
  speed?: number;
  reach?: number;
  cooldown?: number;
  radius?: number;
  scale?: number;
  projectile?: (s: Shape) => void;
  offhand?: (s: Shape) => void;
  fistDeco?: (s: Shape, side: 1 | -1) => void;
}

/** Dimensions utiles du corps construit (pour les accessoires et le visage). */
export interface Body {
  w: number;
  h: number;
  /** Bas et haut du corps (y). */
  y0: number;
  y1: number;
  /** Abscisse de la surface avant à la hauteur y. */
  front: (y: number) => number;
  /** Demi-largeur (z) à la hauteur y. */
  half: (y: number) => number;
  /** Abscisse de la surface avant à la hauteur y, décalée de z sur le côté. */
  surf: (y: number, z: number) => number;
  /** Hauteur où poser un couvre-chef (les boules sont moins hautes que y1). */
  crown: number;
}

const ROLE_RIG: Record<Role, { leg: number; legW: number; arm: number; armW: number; fist: number; speed: number; reach: number; cd: number }> = {
  sbire: { leg: 0.3, legW: 0.07, arm: 0.3, armW: 0.06, fist: 0.12, speed: 1.6, reach: 1.15, cd: 1.6 },
  rapide: { leg: 0.26, legW: 0.06, arm: 0.22, armW: 0.05, fist: 0.1, speed: 3.2, reach: 1.0, cd: 1.1 },
  tireur: { leg: 0.32, legW: 0.065, arm: 0.3, armW: 0.055, fist: 0.11, speed: 1.3, reach: 5.2, cd: 2.2 },
  costaud: { leg: 0.48, legW: 0.14, arm: 0.5, armW: 0.15, fist: 0.27, speed: 1.0, reach: 1.5, cd: 2.6 },
  soutien: { leg: 0.34, legW: 0.08, arm: 0.32, armW: 0.075, fist: 0.13, speed: 1.2, reach: 2.8, cd: 3.0 },
  caid: { leg: 0.7, legW: 0.19, arm: 0.8, armW: 0.22, fist: 0.36, speed: 0.9, reach: 2.4, cd: 2.4 },
};

const GOLD = '#e2b33c';

function body(s: Shape, sp: Spec): Body {
  const { w, h } = sp;
  const d = sp.d ?? w;
  const c = { color: sp.color, top: sp.top ?? sp.color, shade: 0.15 };
  let y0 = 0;
  let front = (_y: number) => w / 2;
  let half = (_y: number) => d / 2;
  switch (sp.kind) {
    case 'ball':
      s.ball(w, { ...c, pos: [0, h / 2, 0], scale: [1, h / w, d / w] });
      front = (y) => (w / 2) * Math.sqrt(Math.max(0, 1 - ((y - h / 2) / (h / 2)) ** 2));
      half = (y) => (d / 2) * Math.sqrt(Math.max(0, 1 - ((y - h / 2) / (h / 2)) ** 2));
      break;
    case 'bean':
      s.ball(w, { ...c, pos: [0, h / 2, 0], scale: [0.85, h / w, 1] });
      front = (y) => ((w * 0.85) / 2) * Math.sqrt(Math.max(0, 1 - ((y - h / 2) / (h / 2)) ** 2));
      half = (y) => (w / 2) * Math.sqrt(Math.max(0, 1 - ((y - h / 2) / (h / 2)) ** 2));
      break;
    case 'cone':
      y0 = -0.12;
      s.cyl(h, w, w * 0.18, 7, { ...c, pos: [0, y0 + h / 2, 0] });
      front = (y) => (w * 0.09 + ((y - y0) / h) * w * 0.41) * 0.98;
      half = front;
      break;
    case 'long':
      s.cyl(h, w * 0.9, w, 7, { ...c, pos: [0, h / 2, 0] });
      s.cyl(0.08, w * 0.6, w * 0.9, 7, { ...c, pos: [0, h + 0.04, 0] });
      front = () => w * 0.46;
      half = front;
      break;
    case 'slab':
      // Morceau de viande debout : large face avant (w), épaisseur d, arrondi en haut.
      s.cyl(h * 0.8, 1, 1, 8, { ...c, pos: [0, h * 0.4, 0], scale: [d, 1, w] });
      s.ball(1, { ...c, color: sp.top ?? sp.color, pos: [0, h * 0.8, 0], scale: [d, h * 0.4, w] });
      front = () => d / 2;
      half = () => w / 2;
      break;
    case 'disc':
      // Disque debout (tarte, galette) : face plate vers l'avant.
      s.cyl(d, w, w, 10, { ...c, pos: [0, w / 2, 0], rot: [0, 0, Math.PI / 2] });
      s.cyl(d * 0.6, w * 0.84, w * 0.84, 10, { color: sp.top ?? sp.color, pos: [d * 0.35, w / 2, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
      front = () => d * 0.66;
      half = (y) => Math.sqrt(Math.max(0, (w / 2) ** 2 - (y - w / 2) ** 2));
      break;
    case 'ring': {
      // Couronne (Paris-Brest, couronne d'agneau) : tore approché par des boules.
      const R = w / 2 - d / 2;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        s.ball(d * 1.1, { ...c, pos: [0, w / 2 + Math.sin(a) * R, Math.cos(a) * R] });
      }
      s.cyl(d * 0.5, R * 1.3, R * 1.3, 8, { color: sp.top ?? sp.color, pos: [0.05, w / 2, 0], rot: [0, 0, Math.PI / 2], shade: 0 });
      front = () => d * 0.6;
      half = () => w / 2;
      break;
    }
    case 'dome':
      s.cyl(h * 0.45, w, w * 0.92, 8, { ...c, pos: [0, h * 0.22, 0] });
      s.ball(w, { color: sp.top ?? sp.color, pos: [0, h * 0.45, 0], scale: [1, (h * 1.1) / w, 1] });
      front = (y) => (y < h * 0.45 ? w / 2 : (w / 2) * Math.sqrt(Math.max(0, 1 - ((y - h * 0.45) / (h * 0.55)) ** 2)));
      half = front;
      break;
    case 'tower': {
      // Gâteau à étages.
      const n = 3;
      for (let i = 0; i < n; i++) {
        const ww = w * (1 - i * 0.22);
        s.cyl(h / n, ww, ww, 9, { color: i % 2 ? (sp.top ?? sp.color) : sp.color, pos: [0, (h / n) * (i + 0.5), 0], shade: 0.1 });
      }
      front = (y) => (w / 2) * (1 - Math.min(n - 1, Math.floor((y / h) * n)) * 0.22);
      half = front;
      break;
    }
    case 'drum':
      s.cyl(h, w, w, 9, { ...c, pos: [0, h / 2, 0] });
      front = () => w / 2;
      half = front;
      break;
    case 'stick':
      s.box(w, h, d, { ...c, pos: [0, h / 2, 0] });
      front = () => w / 2;
      half = () => d / 2;
      break;
  }
  const flat = sp.kind === 'slab' || sp.kind === 'stick' || sp.kind === 'disc' || sp.kind === 'ring';
  const oval = sp.kind === 'ball' || sp.kind === 'bean' || sp.kind === 'dome';
  const surf = (y: number, z: number): number => {
    const f = front(y);
    if (flat) return f;
    if (oval) return f * Math.sqrt(Math.max(0, 1 - (z / Math.max(0.01, half(y))) ** 2));
    return Math.sqrt(Math.max(0, f * f - z * z));
  };
  const y1 = y0 + h;
  const crown = y1 - h * (sp.kind === 'ball' || sp.kind === 'bean' ? 0.05 : sp.kind === 'dome' ? 0.03 : 0);
  return { w, h, y0, y1, front, half, surf, crown };
}

/** Bande plaquée sur la surface avant, de ya à yb, centrée en z (rayures, gilet, côtes). */
export function strip(s: Shape, b: Body, z: number, ya: number, yb: number, width: number, color: string): void {
  const n = 5;
  const dy = (yb - ya) / n;
  for (let i = 0; i < n; i++) {
    const y = ya + dy * (i + 0.5);
    const x0 = b.surf(y - dy / 2, z);
    const x1 = b.surf(y + dy / 2, z);
    s.box(0.05, Math.hypot(dy, x1 - x0) * 1.05, width, { color, pos: [(x0 + x1) / 2, y, z], rot: [0, 0, Math.atan2(x0 - x1, dy)], shade: 0 });
  }
}

/** Cerclage (lunettes, monocle) face à +X : quatre barres, l'œil reste visible. */
export function rim(s: Shape, x: number, y: number, z: number, d: number, color: string): void {
  const t = d * 0.13;
  for (const k of [-1, 1]) {
    s.box(0.03, t, d, { color, pos: [x, y + (k * d) / 2, z], shade: 0 });
    s.box(0.03, d, t, { color, pos: [x, y, z + (k * d) / 2], shade: 0 });
  }
}

function accessory(s: Shape, b: Body, kind: Acc, color: string): void {
  const top = b.crown;
  const r = Math.max(0.12, Math.min(b.w * 0.34, b.half(b.y1 - b.h * 0.12)));
  switch (kind) {
    case 'bandeau': {
      const y = b.y1 - b.h * 0.2;
      const rr = b.half(y) + 0.01;
      s.cyl(0.08, rr * 2.05, rr * 2.05, 8, { color, pos: [0, y, 0], shade: 0 });
      s.box(0.15, 0.05, 0.05, { color, pos: [-rr - 0.05, y - 0.02, 0.04], rot: [0, 0, 0.7] });
      break;
    }
    case 'bandana': {
      const y = top - b.h * 0.08;
      s.cyl(0.12, r * 1.6, r * 2.1, 8, { color, pos: [0, y, 0], shade: 0.05 });
      s.box(0.12, 0.1, 0.1, { color, pos: [-r - 0.04, y, 0] });
      break;
    }
    case 'casquette':
      s.cyl(0.12, r * 1.7, r * 2, 8, { color, pos: [0, top + 0.02, 0] });
      s.box(r * 1.1, 0.03, r * 1.4, { color, pos: [-r * 1.05, top - 0.01, 0], shade: 0.3 }); // à l'envers
      break;
    case 'bonnet':
      s.cyl(0.22, r * 1.2, r * 2, 8, { color, pos: [0, top + 0.06, 0] });
      s.ball(0.12, { color: '#e8e2d6', pos: [0, top + 0.2, 0] });
      break;
    case 'beret':
      s.cyl(Math.max(0.07, r * 0.28), r * 2.1, r * 1.8, 9, { color, pos: [0.04, top + 0.03, 0], rot: [0, 0, 0.12] });
      s.box(0.04, 0.08, 0.04, { color, pos: [0.04, top + 0.07 + Math.max(0, r * 0.14 - 0.03), 0] });
      break;
    case 'chapeau':
      s.cyl(0.03, r * 3.1, r * 3.1, 10, { color, pos: [0, top + 0.01, 0] });
      s.cyl(0.24, r * 1.6, r * 1.8, 10, { color, pos: [0, top + 0.14, 0] });
      s.cyl(0.05, r * 1.82, r * 1.82, 10, { color: '#b8302a', pos: [0, top + 0.05, 0], shade: 0 });
      break;
    case 'toque':
      s.cyl(0.08, r * 1.8, r * 1.8, 9, { color: '#f4f1e8', pos: [0, top + 0.03, 0] });
      s.ball(r * 2.4, { color: '#ffffff', pos: [0, top + 0.28, 0], scale: [1, 0.9, 1] });
      break;
    case 'couronne': {
      const r = Math.min(0.5, b.w * 0.3);
      s.cyl(0.12, r * 1.6, r * 1.6, 8, { color: GOLD, top: '#f6dc7a', pos: [0, top + 0.05, 0], shade: 0 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        s.cyl(0.18, 0, 0.1, 4, { color: GOLD, pos: [Math.cos(a) * r * 0.75, top + 0.19, Math.sin(a) * r * 0.75], shade: 0 });
      }
      break;
    }
    case 'casque':
      s.ball(r * 2.3, { color, pos: [0, top, 0], scale: [1, 0.6, 1] });
      break;
    case 'noeud': {
      const y = b.y1 - b.h * 0.08;
      const k = Math.max(1, b.w * 0.8);
      const x = b.front(y) + 0.03;
      s.box(0.07 * k, 0.1 * k, 0.07 * k, { color, pos: [x + 0.02, y, 0], shade: 0 });
      s.box(0.05 * k, 0.14 * k, 0.16 * k, { color, pos: [x, y, 0.1 * k], rot: [0.5, 0, 0], shade: 0 });
      s.box(0.05 * k, 0.14 * k, 0.16 * k, { color, pos: [x, y, -0.1 * k], rot: [-0.5, 0, 0], shade: 0 });
      break;
    }
    case 'chaine': {
      const cy = b.y0 + b.h * 0.42;
      for (let i = -6; i <= 6; i++) {
        const u = i / 6;
        const y = cy - (1 - u * u) * b.h * 0.12;
        const z = u * b.half(y) * 0.8;
        const k = b.w + 0.4;
        s.rbox(0.036 * k, (i % 2 ? 0.03 : 0.046) * k, 0.052 * k, 0.014 * k, { color: GOLD, top: '#f6dc7a', pos: [b.surf(y, z) + 0.018, y, z], rot: [0.2 * i, 0, 0], shade: 0 });
      }
      break;
    }
    case 'foulard': {
      // Foulard noué en pointe, sous la bouche.
      const y = b.y0 + b.h * 0.3;
      const hw = b.half(y) * 0.55;
      s.extrude([[-hw, 0], [0, -b.h * 0.2], [hw, 0]], 0.05, { color, pos: [b.front(y) + 0.02, y, 0], rot: [0, Math.PI / 2, 0], shade: 0 });
      s.box(0.07, b.h * 0.05, hw * 2.2, { color, pos: [b.front(y) + 0.01, y, 0], shade: 0.15 });
      break;
    }
    case 'cigare': {
      const y = b.y0 + b.h * 0.5;
      s.box(0.22, 0.05, 0.05, { color: '#5a3a24', pos: [b.front(y) + 0.09, y, -0.06], rot: [0, 0.3, -0.1], shade: 0 });
      s.box(0.03, 0.05, 0.05, { color: '#ff7a3c', pos: [b.front(y) + 0.2, y - 0.01, -0.1], shade: 0 });
      break;
    }
    case 'boucle': {
      const y = b.y0 + b.h * 0.62;
      const d = 0.09 * Math.max(1, b.h * 0.9);
      s.cyl(0.04, d, d, 6, { color: GOLD, top: '#f6dc7a', pos: [0.02, y - d, b.half(y) + 0.03], rot: [Math.PI / 2, 0, 0], shade: 0 });
      break;
    }
  }
}

/** Construit une fiche d'ennemi complète à partir d'une spécification. */
export function mk(sp: Spec): EnemyDef {
  const rig = ROLE_RIG[sp.role];
  const legLen = rig.leg;
  const round = sp.kind === 'disc' || sp.kind === 'ring';
  // Le soutien tient son bouclier bas pour laisser voir son visage.
  const sy = (round ? sp.w : sp.h) * (sp.role === 'soutien' ? 0.3 : 0.5);
  const width = sp.kind === 'slab' || round ? sp.w : (sp.d ?? sp.w);
  const halfAtShoulder = width * (round ? 0.45 : sp.kind === 'slab' ? 0.54 : 0.48);
  // Le corps pivote vers la caméra (le rig le présente presque de profil).
  const turn = sp.role === 'caid' ? -0.2 : sp.role === 'costaud' ? -0.4 : -0.55;
  return {
    id: sp.id, name: sp.name, role: sp.role, family: sp.family, matter: sp.matter, ingredient: sp.ingredient,
    legLen, legW: rig.legW, armLen: rig.arm, armW: rig.armW, fist: rig.fist,
    shoulder: [0, sy, -(halfAtShoulder + rig.armW * 0.6)],
    hipSpread: Math.min(0.45, Math.max(0.1, width * 0.22)),
    limb: sp.limb ?? '#4a3a2a',
    shoe: sp.shoe ?? '#1c1c1c',
    body: (s) => {
      const b = body(s, sp);
      for (const [a, c] of sp.acc ?? []) accessory(s, b, a, c);
      const fy = b.y0 + b.h * (sp.kind === 'disc' || sp.kind === 'ring' ? 0.58 : 0.6);
      const k = Math.max(0.7, Math.min(2.4, (sp.kind === 'disc' || sp.kind === 'ring' ? sp.w : Math.min(sp.w, sp.h)) * 1.25));
      // Le visage se pose devant le point le plus bombé entre sourcils et bouche.
      const fx = Math.max(b.front(fy + 0.09 * k), b.front(fy), b.front(fy - 0.17 * k));
      face(s, { x: fx + 0.004, y: fy, spread: 0.075 * k, size: k, brow: 'colere', mouth: 'rictus', ...sp.face });
      sp.extra?.(s, b);
      s.turn(turn);
    },
    offhand: sp.offhand,
    projectile: sp.projectile,
    fistDeco: sp.fistDeco ?? (sp.role === 'caid' ? goldRings : undefined),
    skin: sp.skin, flesh: sp.flesh, juice: sp.juice,
    sliceD: Math.max(0.25, Math.min(1.0, Math.min(sp.w, sp.h) * 0.7)),
    leaf: sp.leaf, stain: sp.stain,
    hp: sp.hp,
    speed: sp.speed ?? rig.speed,
    reach: sp.reach ?? rig.reach,
    cooldown: sp.cooldown ?? rig.cd,
    radius: sp.radius ?? Math.max(0.28, Math.min(1.4, Math.max(sp.w, sp.d ?? sp.w) * 0.5)),
    scale: sp.scale,
  };
}

function goldRings(s: Shape): void {
  s.box(0.12, 0.12, 0.5, { color: GOLD, top: '#f6dc7a', pos: [0.2, 0.08, 0], shade: 0 });
}

/** Projectiles courants. */
export const shot = {
  pellet: (color: string, d = 0.14) => (s: Shape) => s.ball(d, { color, shade: 0.1 }),
  chip: (color: string) => (s: Shape) => s.extrude([[0, 0], [0.12, 0.02], [0.16, 0.1], [0.06, 0.14], [-0.04, 0.08]], 0.03, { color, shade: 0 }),
  stick: (color: string) => (s: Shape) => s.box(0.3, 0.04, 0.04, { color, shade: 0 }),
  blob: (color: string) => (s: Shape) => s.ball(0.2, { color, top: '#ffffff', shade: 0 }),
};

/** Boucliers de soutien. */
export function shield(color: string, top: string) {
  return (s: Shape) => {
    s.cyl(0.07, 0.68, 0.68, 8, { color, top, rot: [0, 0, Math.PI / 2], pos: [0.12, 0.05, 0] });
    s.cyl(0.09, 0.22, 0.22, 8, { color: top, rot: [0, 0, Math.PI / 2], pos: [0.14, 0.05, 0] });
  };
}
