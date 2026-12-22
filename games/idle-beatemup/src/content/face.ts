// Visages de voyous cartoon : yeux, sourcils froncés, bouche, accessoires.

import type { Shape } from '../render/lowpoly';

export interface FaceOpts {
  /** Profondeur de la surface (x) où poser le visage. */
  x: number;
  y: number;
  /** Écart entre les yeux (z). */
  spread: number;
  size: number;
  brow?: 'colere' | 'sournois' | 'blase';
  mouth?: 'rictus' | 'dents' | 'moue' | 'cri';
  skinDark?: string;
  toothpick?: boolean;
  shades?: boolean;
}

export function face(s: Shape, o: FaceOpts): void {
  const k = o.size;
  const dark = o.skinDark ?? '#3a1d12';
  for (const side of [-1, 1]) {
    const z = side * o.spread;
    if (!o.shades) {
      s.box(0.03 * k, 0.13 * k, 0.1 * k, { color: '#f7f4ea', pos: [o.x, o.y, z], shade: 0 });
      s.box(0.035 * k, 0.07 * k, 0.05 * k, { color: '#140c08', pos: [o.x + 0.005 * k, o.y - 0.015 * k, z + side * -0.015 * k], shade: 0 });
    }
    // Sourcils : inclinés vers le nez (colère) ou en biais (sournois).
    const tilt = o.brow === 'blase' ? 0 : o.brow === 'sournois' ? (side > 0 ? 0.25 : -0.05) : side * 0.45;
    s.box(0.04 * k, 0.035 * k, 0.13 * k, { color: dark, pos: [o.x + 0.01 * k, o.y + 0.09 * k, z], rot: [tilt, 0, 0], shade: 0 });
  }
  if (o.shades) {
    s.box(0.04 * k, 0.09 * k, o.spread * 2 + 0.16 * k, { color: '#101014', pos: [o.x + 0.01 * k, o.y, 0], shade: 0 });
    s.box(0.045 * k, 0.025 * k, 0.05 * k, { color: '#7f8a99', pos: [o.x + 0.012 * k, o.y + 0.02 * k, -o.spread], shade: 0 });
  }
  const my = o.y - 0.17 * k;
  switch (o.mouth ?? 'rictus') {
    case 'dents':
      s.box(0.03 * k, 0.07 * k, 0.2 * k, { color: '#2a0d08', pos: [o.x, my, 0], shade: 0 });
      s.box(0.035 * k, 0.03 * k, 0.17 * k, { color: '#f2eee0', pos: [o.x + 0.003 * k, my + 0.015 * k, 0], shade: 0 });
      break;
    case 'moue':
      s.box(0.03 * k, 0.03 * k, 0.12 * k, { color: dark, pos: [o.x, my, 0], rot: [0.15, 0, 0], shade: 0 });
      break;
    case 'cri':
      s.box(0.03 * k, 0.1 * k, 0.12 * k, { color: '#2a0d08', pos: [o.x, my, 0], shade: 0 });
      break;
    default:
      s.box(0.03 * k, 0.03 * k, 0.16 * k, { color: dark, pos: [o.x, my, 0.02 * k], rot: [-0.2, 0, 0], shade: 0 });
  }
  if (o.toothpick) {
    s.box(0.18 * k, 0.018 * k, 0.018 * k, { color: '#e4cf9a', pos: [o.x + 0.07 * k, my - 0.01 * k, -0.07 * k], rot: [0, 0.3, -0.25], shade: 0 });
  }
}
