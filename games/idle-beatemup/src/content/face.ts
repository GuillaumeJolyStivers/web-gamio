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
  /** Couleur des paupières (la peau à hauteur des yeux). */
  lid?: string;
  toothpick?: boolean;
  shades?: boolean;
}

export function face(s: Shape, o: FaceOpts): void {
  const k = o.size;
  const dark = o.skinDark ?? '#3a1d12';
  const mood = o.brow ?? 'colere';
  const lid = o.lid ?? '#8a5a3a';
  for (const side of [-1, 1]) {
    const z = side * o.spread;
    if (!o.shades) {
      // Œil : blanc et pupille (baissée quand il est blasé, en coin quand il est sournois).
      const look = mood === 'sournois' ? 0.018 : side * -0.015;
      const down = mood === 'blase' ? 0.032 : mood === 'colere' ? 0.015 : 0.01;
      s.box(0.03 * k, 0.13 * k, 0.1 * k, { color: '#f7f4ea', pos: [o.x, o.y, z], shade: 0 });
      s.box(0.035 * k, 0.065 * k, 0.05 * k, { color: '#140c08', pos: [o.x + 0.005 * k, o.y - down * k, z + look * k], shade: 0 });
      // Paupières : lourdes et droites (blasé), mi-closes en biais (sournois).
      if (mood === 'blase') {
        s.box(0.036 * k, 0.065 * k, 0.108 * k, { color: lid, pos: [o.x + 0.004 * k, o.y + 0.036 * k, z], shade: 0 });
        s.box(0.038 * k, 0.014 * k, 0.108 * k, { color: dark, pos: [o.x + 0.005 * k, o.y + 0.002 * k, z], shade: 0 });
      } else if (mood === 'sournois') {
        const h = side > 0 ? 0.035 : 0.05;
        s.box(0.036 * k, h * k, 0.108 * k, { color: lid, pos: [o.x + 0.004 * k, o.y + (0.068 - h / 2) * k, z], shade: 0 });
      }
    }
    // Sourcils. Inclinaison : un angle de signe `-side` abaisse le bout côté nez.
    let tilt: number;
    let by: number;
    let thick = 0.04;
    if (mood === 'blase') {
      // Plats, bas et mous.
      tilt = side * 0.04;
      by = 0.092;
      thick = 0.028;
    } else if (mood === 'sournois') {
      // Un sourcil froncé, l'autre haut perché en accent circonflexe.
      tilt = side > 0 ? 0.22 : 0.42;
      by = side > 0 ? 0.135 : 0.07;
      thick = 0.03;
    } else {
      // Colère : un V épais qui mord sur les yeux.
      tilt = -side * 0.52;
      by = 0.08;
      thick = 0.048;
    }
    s.box(0.04 * k, thick * k, 0.135 * k, { color: dark, pos: [o.x + 0.012 * k, o.y + by * k, z], rot: [tilt, 0, 0], shade: 0 });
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
