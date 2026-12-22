// Éléments communs aux décors du bistrot (grill, pâtisserie, la Passe).

import type { Shape } from './lowpoly';
import type { Deco } from './themes';

/** Longueur d'un segment de couloir. */
export const SEG_LEN = 8;
export const FORE_Z = -3.95;
/** Face visible du mur du fond. */
export const WALL = 3.38;

// --- Éléments communs ---------------------------------------------------------------

/** Meuble bas continu : caisson, plateau et portes ou tiroirs. */
export function counter(s: Shape, body: string, topColor: string, lip: string, front: string): void {
  s.box(SEG_LEN, 0.9, 1.15, { color: body, pos: [SEG_LEN / 2, 0.45, 2.82], shade: 0.25 });
  s.box(SEG_LEN, 0.1, 1.32, { color: topColor, pos: [SEG_LEN / 2, 0.97, 2.76], shade: 0 });
  s.box(SEG_LEN, 0.04, 0.02, { color: lip, pos: [SEG_LEN / 2, 0.9, 2.09], shade: 0 });
  for (let k = 0; k < 5; k++) {
    const x = 0.8 + k * 1.6;
    s.box(1.36, 0.6, 0.03, { color: front, pos: [x, 0.45, 2.24], shade: 0.15 });
    s.box(0.45, 0.05, 0.05, { color: lip, pos: [x, 0.66, 2.2], shade: 0 });
  }
}

/** Lampe suspendue qui oscille doucement. */
export function pendant(d: Deco, x: number, z: number, bottom: number, shade: string, glow = '#ffd98a'): void {
  const top = 6.2;
  const len = top - bottom;
  d.move('sway', [x, top, z], (s, g) => {
    s.box(0.04, len - 0.3, 0.04, { color: '#2a2522', pos: [0, -(len - 0.3) / 2, 0], shade: 0 });
    s.cyl(0.34, 0.22, 0.95, 12, { color: shade, pos: [0, -len + 0.22, 0] });
    g.cyl(0.04, 0.72, 0.72, 12, { color: glow, pos: [0, -len + 0.04, 0], shade: 0 });
  });
}

/** Cadre rectangulaire posé sur le mur. */
export function frame(s: Shape, x: number, y: number, w: number, h: number, t: number, color: string, z = WALL - 0.06): void {
  s.box(w + t, t, 0.14, { color, pos: [x, y + h / 2, z], shade: 0 });
  s.box(w + t, t, 0.14, { color, pos: [x, y - h / 2, z], shade: 0 });
  for (const k of [-1, 1]) s.box(t, h, 0.14, { color, pos: [x + (k * w) / 2, y, z], shade: 0 });
}

export function shelf(s: Shape, x: number, y: number, w: number, color: string): void {
  s.box(w, 0.08, 0.42, { color, pos: [x, y, 3.18], shade: 0 });
  for (const k of [-1, 1]) s.box(0.08, 0.26, 0.3, { color, pos: [x + k * (w / 2 - 0.2), y - 0.16, 3.22] });
}

export function jar(s: Shape, x: number, y: number, color: string, h = 0.42): void {
  s.cyl(h, 0.28, 0.3, 10, { color, pos: [x, y + h / 2, 3.18] });
  s.cyl(0.07, 0.24, 0.24, 10, { color: '#d8d2c4', pos: [x, y + h + 0.035, 3.18], shade: 0 });
}
