import type { CharSpec } from './characters';
import { hash2, hex, mix, Painter, ramp, type RGB } from './pixel';

/**
 * Portrait de dialogue 56×56 (buste), généré depuis la même description que le sprite :
 * mêmes couleurs, même coiffure, même équipement. Deux images : yeux ouverts / clignement.
 */
export const PORTRAIT = 56;

const cache = new Map<string, HTMLCanvasElement[]>();

const EYE_COLORS = ['#5a3a22', '#3a6a9c', '#4c7a3a', '#6a4a8a', '#8a6a2a'];

function draw(spec: CharSpec, blink: boolean): HTMLCanvasElement {
  const S = PORTRAIT;
  const p = new Painter(S, S);
  const skin = ramp(spec.skin, 5, 0.32);
  const hair = ramp(spec.hair, 5, 0.42);
  const top = ramp(spec.top, 5, 0.42);
  const acc = ramp(spec.accent, 4, 0.4);
  const cape = spec.cape ? ramp(spec.cape, 4, 0.42) : null;
  const seed = spec.seed ?? 0;
  const cx = 28;
  const cy = 25;
  const hood = spec.hairStyle === 'hood';

  // Cheveux longs derrière la tête
  if (spec.hairStyle === 'long') p.shadedEllipse(cx, cy + 10, 17, 22, hair, { bias: -0.1, tex: 0.2, seed });
  if (spec.hairStyle === 'ponytail') {
    p.shadedEllipse(cx + 14, cy + 4, 5, 12, hair, { tex: 0.2, seed });
    p.rect(cx + 11, cy - 6, 5, 3, acc[2]);
  }
  // Épaules et buste
  const bust = cape ?? top;
  p.shadedEllipse(cx, S + 6, 26, 18, bust, { flat: 0.3 });
  if (cape) p.shadedEllipse(cx, S + 8, 15, 14, top, { flat: 0.3, bias: 0.05 });
  else for (let x = cx - 8; x <= cx + 8; x++) p.set(x, S - 13 + Math.round(Math.abs(x - cx) / 3), top[1]); // col
  if (spec.scarf) {
    const sc = ramp(spec.scarf, 4, 0.4);
    p.shadedEllipse(cx, S - 12, 13, 5, sc, { bias: 0.1 });
    p.shadedEllipse(cx + 9, S - 5, 4, 7, sc);
  }
  if (spec.gear === 'shield') p.shadedEllipse(cx + 22, S - 4, 8, 10, ramp('#9aa8c4', 4, 0.42), { bias: 0.05 });
  if (spec.gear === 'staff') {
    for (let y = 4; y < S; y++) p.set(cx + 22, y, ramp('#8a6038', 3, 0.4)[y % 5 === 0 ? 0 : 1]);
    p.rect(cx + 20, 3, 5, 5, acc[2]);
    p.rect(cx + 21, 4, 3, 3, [255, 244, 200]);
  }
  if (spec.gear === 'orb') {
    p.shadedEllipse(cx - 21, S - 9, 5, 5, ramp('#8fc8ff', 4, 0.45), { bias: 0.15 });
    p.set(cx - 23, S - 12, [255, 255, 255]);
  }
  // Cou
  p.shadedColumn(cx - 5, cy + 12, 10, 8, skin, { bias: -0.15 });
  // Capuche (arrière)
  if (hood) p.shadedEllipse(cx, cy - 1, 19, 19, hair, { tex: 0.15, seed });
  // Tête
  p.shadedEllipse(cx, cy, 14, 15, skin, { bias: 0.05 });
  // Oreilles
  if (!hood) {
    p.shadedEllipse(cx - 14, cy + 2, 2.5, 3.5, skin, { bias: -0.1 });
    p.shadedEllipse(cx + 14, cy + 2, 2.5, 3.5, skin, { bias: -0.2 });
  }
  // Cheveux par-dessus
  if (hood) {
    // bord de capuche qui encadre le visage
    for (let y = cy - 20; y < cy + 12; y++)
      for (let x = cx - 20; x < cx + 20; x++) {
        const nx = (x + 0.5 - cx) / 19;
        const ny = (y + 0.5 - (cy - 1)) / 19;
        const fx = (x + 0.5 - cx) / 11.5;
        const fy = (y + 0.5 - (cy + 3)) / 13;
        if (nx * nx + ny * ny > 1 || fx * fx + fy * fy < 1) continue;
        const l = 0.55 - nx * 0.3 - ny * 0.25 + (hash2(x, y, seed) - 0.5) * 0.15;
        p.set(x, y, hair[Math.max(0, Math.min(4, Math.floor(l * 5)))]);
      }
    p.set(cx, cy - 21, hair[1]);
    p.set(cx + 1, cy - 22, hair[0]);
  } else {
    for (let y = cy - 17; y < cy + 6; y++)
      for (let x = cx - 17; x <= cx + 17; x++) {
        const nx = (x + 0.5 - cx) / 15.5;
        const ny = (y + 0.5 - (cy - 1)) / 16.5;
        if (nx * nx + ny * ny > 1) continue;
        // frange en mèches irrégulières
        const fringe = -0.35 + Math.abs(Math.sin(x * 0.9 + seed)) * 0.16 + (hash2(x, 0, seed) - 0.5) * 0.1;
        const side = Math.abs(nx) > 0.78 && ny < (spec.hairStyle === 'long' ? 1 : 0.35);
        if (ny > fringe && !side) continue;
        let l = 0.6 - nx * 0.3 - ny * 0.3 + (hash2(x >> 1, y, seed) - 0.5) * 0.2;
        if ((x + seed) % 5 === 0) l += 0.12; // reflets en mèches
        p.set(x, y, hair[Math.max(0, Math.min(4, Math.floor(l * 5)))]);
      }
  }
  // Ombre sous la frange / capuche
  const shade = (c: RGB): RGB => mix(c, [40, 20, 60], 0.3);
  for (let x = cx - 10; x <= cx + 10; x++) {
    const y = cy - 6 + Math.round(Math.abs(Math.sin(x * 0.9 + seed)) * 2);
    const c = p.get(x, y);
    if (c) p.set(x, y, shade([c[0], c[1], c[2]]));
  }
  // Visage
  const eye = hex(EYE_COLORS[seed % EYE_COLORS.length]);
  const eyeY = cy + 1;
  for (const ex of [cx - 7, cx + 4]) {
    if (blink) {
      p.rect(ex, eyeY + 2, 4, 1, skin[0]);
      continue;
    }
    p.rect(ex, eyeY, 4, 4, [244, 242, 250]);
    p.rect(ex + 1, eyeY, 3, 4, eye);
    p.rect(ex + 2, eyeY + 1, 1, 2, [20, 16, 30]);
    p.set(ex + 1, eyeY, [255, 255, 255]);
    p.rect(ex, eyeY - 1, 4, 1, [30, 22, 36]); // cil
  }
  // sourcils
  const brow = hood ? skin[0] : hair[0];
  p.rect(cx - 8, eyeY - 4, 5, 1, brow);
  p.rect(cx + 4, eyeY - 4, 5, 1, brow);
  // nez et bouche
  p.set(cx, cy + 6, skin[1]);
  p.set(cx - 1, cy + 7, skin[1]);
  p.rect(cx - 2, cy + 10, 5, 1, mix(skin[0], [140, 40, 50], 0.35));
  p.set(cx - 3, cy + 9, skin[1]);
  // joues
  p.set(cx - 9, cy + 6, [236, 140, 140]);
  p.set(cx - 8, cy + 6, [240, 160, 150]);
  p.set(cx + 8, cy + 6, [236, 140, 140]);
  p.set(cx + 9, cy + 6, [240, 160, 150]);
  if (hood) {
    // le visage est dans l'ombre de la capuche
    for (let y = cy - 12; y < cy + 16; y++)
      for (let x = cx - 12; x < cx + 12; x++) {
        const c = p.get(x, y);
        if (c && y < cy - 4 + (Math.abs(x - cx) > 8 ? 6 : 0)) p.set(x, y, shade([c[0], c[1], c[2]]));
      }
  }
  p.outline(0.38);
  return p.toCanvas();
}

/** [yeux ouverts, clignement]. */
export function portrait(spec: CharSpec): HTMLCanvasElement[] {
  const key = JSON.stringify(spec);
  let c = cache.get(key);
  if (!c) {
    c = [draw(spec, false), draw(spec, true)];
    cache.set(key, c);
  }
  return c;
}
