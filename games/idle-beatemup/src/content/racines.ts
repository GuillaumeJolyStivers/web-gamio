// Famille 1 du poste légumes : les Racines, « Les Enracinés ».
// Tous les modèles sont construits en code (repère du corps : origine aux hanches,
// avant = +X, côté caméra = -Z).

import type { Shape } from '../render/lowpoly';
import type { EnemyDef, Hull } from './types';
import { face } from './face';
import { mounts, necklace } from './kit';

const GREEN = '#4f8f2e';
const GREEN_TOP = '#7cb342';
const GOLD = '#e2b33c';

/** Feuille plate (fane) : contour convexe extrudé. */
function leaf(s: Shape, pos: [number, number, number], rot: [number, number, number], len: number, color = GREEN, top = GREEN_TOP): void {
  s.extrude(
    [
      [0, 0],
      [0.06 * len, 0.3 * len],
      [0.05 * len, 0.75 * len],
      [0, len],
      [-0.05 * len, 0.75 * len],
      [-0.06 * len, 0.3 * len],
    ],
    0.03,
    { color, top, pos, rot, shade: 0.1 },
  );
}

/** Encombrement d'un corps de révolution (cône, boule), pour les épaules et les bras. */
function round(y0: number, y1: number, radius: (y: number) => number): Hull {
  const r = (y: number) => radius(Math.min(y1 - (y1 - y0) * 0.12, Math.max(y0 + (y1 - y0) * 0.12, y)));
  return { y0, y1, turn: 0, rx: r, rz: r };
}

/** Rayon d'une boule de rayon `r` centrée en hauteur `cy`, à la hauteur y. */
const ballAt = (r: number, cy: number) => (y: number) => Math.sqrt(Math.max(0, r * r - (y - cy) ** 2));

/** Épaules et encombrement d'un coup. */
function rig(hull: Hull, y: number, armW: number): Pick<EnemyDef, 'shoulder' | 'shoulderL' | 'hull'> {
  return { ...mounts(hull, y, armW), hull };
}

/**
 * Col de fanes de Big Ruta : fourrure et feuilles posées SUR la boule, au-dessus des
 * sourcils, pour que rien ne disparaisse à l'intérieur.
 */
function collar(s: Shape, cy: number, r: number, y: number): void {
  const rr = ballAt(r, cy)(y);
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    // Touffe de fourrure à cheval sur la surface.
    s.ball(0.4, { color: '#2f5e22', top: '#4f8a34', pos: [c * (rr + 0.04), y, sn * (rr + 0.04)], scale: [1, 0.75, 1], shade: 0.2 });
    // Feuille rabattue vers l'extérieur ; plus courte devant, pour dégager le visage.
    const front = c > 0.55;
    const len = front ? 0.24 : 0.42 + (i % 3) * 0.1;
    const lift = front ? 0.3 : -0.25 + (i % 2) * 0.55;
    const out = rr + 0.1 + (Math.cos(lift) * len) / 2;
    s.cyl(len, 0.0, 0.24, 4, {
      color: '#3d7a2b', top: '#6aa84a',
      pos: [c * out, y + (Math.sin(lift) * len) / 2 + 0.05, sn * out],
      rot: [Math.atan2(sn * Math.cos(lift), Math.sin(lift)), 0, -Math.asin(c * Math.cos(lift))],
    });
  }
}

export const CAROTTE: EnemyDef = {
  id: 'carotte', name: 'Carotte', role: 'sbire', family: 'racines', matter: 'legume',
  legLen: 0.32, legW: 0.07, armLen: 0.3, armW: 0.06, fist: 0.12, ...rig(round(0, 0.9, (y) => 0.07 + y * 0.19), 0.45, 0.06), hipSpread: 0.1,
  limb: '#3f6d22', shoe: '#2b2b2b',
  body: (s) => {
    s.cyl(1.0, 0.44, 0.1, 7, { color: '#d9651a', top: '#f08a2a', pos: [0, 0.38, 0], shade: 0.15 });
    for (const y of [0.1, 0.32]) s.cyl(0.025, 0.21 + y * 0.35, 0.2 + y * 0.35, 7, { color: '#b9520f', pos: [0, y, 0], shade: 0 });
    s.cyl(0.08, 0.43, 0.42, 7, { color: '#1c1c1c', pos: [0, 0.74, 0], shade: 0 }); // bandeau
    s.box(0.16, 0.05, 0.05, { color: '#1c1c1c', pos: [-0.27, 0.72, 0.04], rot: [0, 0, 0.7] });
    s.box(0.14, 0.05, 0.05, { color: '#1c1c1c', pos: [-0.26, 0.7, -0.04], rot: [0, 0, 1.1] });
    for (const [a, b] of [[0, 0], [0.4, 0.35], [-0.4, -0.3], [0.2, -0.5]]) {
      s.cyl(0.42, 0.0, 0.08, 4, { color: GREEN, top: GREEN_TOP, pos: [b * 0.08, 1.06, a * 0.08], rot: [a, 0, b] });
    }
    face(s, { x: 0.165, y: 0.55, spread: 0.07, size: 0.85, brow: 'colere', mouth: 'rictus' });
  },
  skin: '#e07a22', flesh: '#f6a04a', juice: '#f39a35', sliceD: 0.34, leaf: GREEN,
  hp: 3, speed: 1.6, reach: 1.15, cooldown: 1.6, radius: 0.3,
};

export const RADIS: EnemyDef = {
  id: 'radis', name: 'Radis', role: 'rapide', family: 'racines', matter: 'legume',
  legLen: 0.26, legW: 0.06, armLen: 0.22, armW: 0.05, fist: 0.1, ...rig(round(0, 0.59, ballAt(0.29, 0.3)), 0.3, 0.05), hipSpread: 0.11,
  limb: '#3f6d22', shoe: '#e8e8e8',
  body: (s) => {
    s.ball(0.58, { color: '#b5172f', top: '#e2344b', pos: [0, 0.3, 0], shade: 0.1 });
    s.cyl(0.3, 0.13, 0.0, 5, { color: '#f3efe9', pos: [0, -0.06, 0] });
    leaf(s, [-0.05, 0.56, 0.06], [0.5, 0, -0.3], 0.42);
    leaf(s, [-0.05, 0.56, -0.06], [-0.5, 0, -0.2], 0.36);
    // Casquette à l'envers.
    s.cyl(0.12, 0.34, 0.4, 7, { color: '#22408a', top: '#2f56b0', pos: [0, 0.55, 0] });
    s.box(0.24, 0.03, 0.26, { color: '#1b3270', pos: [-0.27, 0.52, 0] });
    face(s, { x: 0.29, y: 0.34, spread: 0.08, size: 0.85, brow: 'sournois', mouth: 'dents', lid: '#c01e36' });
  },
  skin: '#d02840', flesh: '#f4f1ee', juice: '#f2c3cc', sliceD: 0.42, leaf: GREEN,
  hp: 2, speed: 3.2, reach: 1.0, cooldown: 1.1, radius: 0.3,
};

export const PANAIS: EnemyDef = {
  id: 'panais', name: 'Panais', role: 'tireur', family: 'racines', matter: 'legume',
  legLen: 0.32, legW: 0.065, armLen: 0.3, armW: 0.055, fist: 0.11, ...rig(round(0, 1.0, (y) => 0.05 + y * 0.17), 0.52, 0.055), hipSpread: 0.1,
  limb: '#6d6a3a', shoe: '#4a3426',
  body: (s) => {
    s.cyl(1.15, 0.46, 0.06, 7, { color: '#cbbd8c', top: '#e9dfb8', pos: [0, 0.45, 0], shade: 0.15 });
    for (const y of [0.15, 0.4, 0.62]) s.cyl(0.02, 0.07 + y * 0.29, 0.07 + y * 0.29, 7, { color: '#b2a372', pos: [0, y, 0], shade: 0 });
    // Bonnet gris à pompon.
    s.cyl(0.22, 0.3, 0.46, 7, { color: '#555a62', top: '#6b7079', pos: [0, 1.0, 0] });
    s.ball(0.12, { color: '#d9d4c8', pos: [0, 1.14, 0] });
    face(s, { x: 0.17, y: 0.66, spread: 0.07, size: 0.85, brow: 'sournois', mouth: 'moue', toothpick: true, lid: '#d8ca98' });
  },
  projectile: (s) => {
    s.extrude([[0, 0], [0.12, 0.02], [0.16, 0.1], [0.06, 0.14], [-0.04, 0.08]], 0.02, { color: '#efe6c6', top: '#d6c99a', shade: 0 });
  },
  skin: '#dccf9f', flesh: '#f4efd9', juice: '#ede3bf', sliceD: 0.3, leaf: GREEN,
  hp: 2, speed: 1.3, reach: 5.2, cooldown: 2.2, radius: 0.3,
};

export const BETTERAVE: EnemyDef = {
  id: 'betterave', name: 'Betterave', role: 'costaud', family: 'racines', matter: 'legume',
  legLen: 0.5, legW: 0.14, armLen: 0.6, armW: 0.16, fist: 0.28, ...rig(round(0, 1.29, ballAt(0.65, 0.64)), 0.72, 0.16), hipSpread: 0.25,
  limb: '#5a1a33', shoe: '#1b1b1b',
  body: (s) => {
    s.ball(1.3, { color: '#4f0d2b', top: '#8c1c4e', pos: [0, 0.64, 0], shade: 0.15 });
    s.cyl(0.35, 0.18, 0.0, 5, { color: '#5e1234', pos: [0, -0.08, 0] });
    for (const [z, r] of [[0, 0], [0.15, 0.3], [-0.15, -0.3]] as const) {
      s.cyl(0.42, 0.05, 0.07, 5, { color: '#a3214f', pos: [0, 1.42, z], rot: [r, 0, 0] });
      leaf(s, [0, 1.6, z * 1.8], [r * 1.6, 0, 0.1], 0.6, '#3d5e2a', '#5f8a3a');
    }
    necklace(s, 0.085, (u) => {
      const y = 0.72 - (1 - u * u) * 0.28;
      const r = ballAt(0.65, 0.64)(y) + 0.035;
      return [r * Math.cos(u * 1.6), y, r * Math.sin(u * 1.6)];
    });
    face(s, { x: 0.645, y: 0.82, spread: 0.16, size: 1.45, brow: 'colere', mouth: 'dents', skinDark: '#240414' });
  },
  skin: '#7a1641', flesh: '#a3205a', juice: '#8b0f3e', sliceD: 0.8, leaf: '#3d5e2a', stain: 9,
  hp: 7, speed: 1.0, reach: 1.5, cooldown: 2.6, radius: 0.62,
};

export const CELERI: EnemyDef = {
  id: 'celeri', name: 'Céleri-rave', role: 'soutien', family: 'racines', matter: 'legume',
  legLen: 0.34, legW: 0.08, armLen: 0.32, armW: 0.075, fist: 0.13, ...rig(round(0, 0.86, ballAt(0.43, 0.43)), 0.26, 0.075), hipSpread: 0.14,
  limb: '#6b6044', shoe: '#3b2f22',
  body: (s) => {
    s.ball(0.86, { color: '#a99c6a', top: '#cfc495', pos: [0, 0.43, 0], shade: 0.15 });
    const knobs: [number, number, number][] = [[0.3, 0.2, 0.2], [-0.25, 0.55, 0.25], [0.15, 0.7, -0.25], [-0.3, 0.3, -0.25], [0.05, 0.12, -0.36]];
    for (const p of knobs) s.ball(0.2, { color: '#b5a874', pos: p });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      s.cyl(0.3, 0.04, 0.01, 4, { color: '#7c6a45', pos: [Math.cos(a) * 0.22, 0.0, Math.sin(a) * 0.22], rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] });
    }
    for (const z of [-0.08, 0.08]) s.cyl(0.26, 0.06, 0.08, 5, { color: '#7aa84a', pos: [-0.05, 0.92, z] });
    // Casquette plate de vieux briscard.
    s.cyl(0.07, 0.46, 0.5, 8, { color: '#454a36', top: '#5a6046', pos: [0, 0.82, 0] });
    s.box(0.16, 0.03, 0.4, { color: '#3c4030', pos: [0.28, 0.8, 0] });
    face(s, { x: 0.435, y: 0.5, spread: 0.11, size: 1.0, brow: 'blase', lid: '#b9ac7a', mouth: 'moue' });
  },
  // Bouclier de radicelles tressées.
  offhand: (s) => {
    s.cyl(0.07, 0.7, 0.7, 8, { color: '#6e5a37', top: '#8f7849', rot: [0, 0, Math.PI / 2], pos: [0.12, 0.05, 0] });
    s.cyl(0.09, 0.22, 0.22, 8, { color: '#a99c6a', rot: [0, 0, Math.PI / 2], pos: [0.14, 0.05, 0] });
    for (const y of [-0.18, 0, 0.18]) s.box(0.02, 0.03, 0.62, { color: '#5b4a2c', pos: [0.165, 0.05 + y, 0], shade: 0 });
  },
  skin: '#bdb07e', flesh: '#efe8cf', juice: '#e2dcb8', sliceD: 0.6, leaf: '#7aa84a',
  hp: 4, speed: 1.2, reach: 2.8, cooldown: 3.0, radius: 0.45,
};

export const BIG_RUTA: EnemyDef = {
  id: 'big-ruta', name: 'Big Ruta', role: 'caid', family: 'racines', matter: 'legume', ingredient: 'Fane de Big Ruta',
  legLen: 0.72, legW: 0.19, armLen: 1.02, armW: 0.24, fist: 0.38, ...rig(round(0, 2.34, ballAt(1.175, 1.17)), 1.18, 0.24), hipSpread: 0.45,
  limb: '#4a3a1c', shoe: '#121212',
  body: (s) => {
    s.ball(2.35, { color: '#d9ae45', top: '#6d2f6c', pos: [0, 1.17, 0], shade: 0.12 });
    s.cyl(0.5, 0.3, 0.0, 5, { color: '#b38d36', pos: [0, -0.1, 0] });
    s.cyl(0.4, 0.22, 0.4, 6, { color: '#5a2a5a', pos: [0, 2.42, 0] });
    // Manteau de fanes : col de fourrure verte posé sur le haut de la boule.
    collar(s, 1.17, 1.175, 1.94);
    necklace(s, 0.13, (u) => {
      const y = 1.3 - (1 - u * u) * 0.46;
      const r = ballAt(1.175, 1.17)(y) + 0.05;
      return [r * Math.cos(u * 1.65), y, r * Math.sin(u * 1.65)];
    });
    face(s, { x: 1.175, y: 1.42, spread: 0.26, size: 2.3, brow: 'colere', mouth: 'rictus', shades: true, toothpick: true, skinDark: '#2a1530' });
  },
  // Chevalières en or.
  fistDeco: (s) => {
    s.box(0.12, 0.12, 0.5, { color: GOLD, top: '#f6dc7a', pos: [0.2, 0.08, 0], shade: 0 });
    s.box(0.14, 0.12, 0.14, { color: '#c0392b', pos: [0.24, 0.08, -0.12], shade: 0 });
  },
  skin: '#c79a3c', flesh: '#f2d27a', juice: '#e8c25a', sliceD: 1.0, leaf: '#3d7a2b',
  hp: 14, speed: 0.9, reach: 2.4, cooldown: 2.4, radius: 1.35, scale: 1.2,
};

export const RACINES = { CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA };
export const RACINES_LIST: EnemyDef[] = [CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA];
