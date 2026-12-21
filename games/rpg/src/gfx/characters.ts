import { hash2, hex, mix, Painter, ramp, type RGB } from './pixel';

/**
 * Générateur de personnages 32×48 : quatre directions, cycle de marche en quatre images.
 * Le corps est assemblé à partir de pièces ombrées (tête sphérique, buste et membres
 * cylindriques), puis contouré sélectivement. Chaque classe a sa silhouette et son équipement.
 */

export const FRAME_W = 32;
export const FRAME_H = 48;
export const DIRS = ['down', 'left', 'right', 'up'] as const;
export type Dir = (typeof DIRS)[number];

export interface CharSpec {
  skin: string;
  hair: string;
  hairStyle: 'short' | 'ponytail' | 'long' | 'hood';
  top: string;
  bottom: string;
  boots: string;
  accent: string;
  cape?: string;
  robe?: boolean;
  scarf?: string;
  gear?: 'shield' | 'daggers' | 'staff' | 'orb' | null;
  broad?: boolean;
  seed?: number;
}

/** Les quatre classes du groupe (créations originales). */
export const CLASS_SPECS: Record<'veilleur' | 'lamevent' | 'tisseuse' | 'chantebrume', CharSpec> = {
  veilleur: {
    skin: '#e8b48c', hair: '#6b4428', hairStyle: 'short', top: '#7f95b8', bottom: '#3e4a66', boots: '#4a3626',
    accent: '#c9a24a', cape: '#2f6f78', gear: 'shield', broad: true, seed: 1,
  },
  lamevent: {
    skin: '#f0c49c', hair: '#c4502e', hairStyle: 'ponytail', top: '#5a7a4c', bottom: '#4b3a2e', boots: '#3a2a22',
    accent: '#a07848', scarf: '#3fb3a0', gear: 'daggers', seed: 2,
  },
  tisseuse: {
    skin: '#d99c74', hair: '#d8dcef', hairStyle: 'long', top: '#efe6d2', bottom: '#d8ccb0', boots: '#8a6a48',
    accent: '#d8a63a', robe: true, gear: 'staff', seed: 3,
  },
  chantebrume: {
    skin: '#c98f6c', hair: '#2a2440', hairStyle: 'hood', top: '#5b4a8c', bottom: '#3b3060', boots: '#2e2638',
    accent: '#9fd0ff', cape: '#463a74', robe: true, gear: 'orb', seed: 4,
  },
};

interface Ramps {
  skin: RGB[];
  hair: RGB[];
  top: RGB[];
  bottom: RGB[];
  boots: RGB[];
  accent: RGB[];
  cape: RGB[];
  scarf: RGB[];
}

const EYE: RGB = hex('#1b1830');

function frame(spec: CharSpec, R: Ramps, dir: 'down' | 'up' | 'left', step: number): Painter {
  const p = new Painter(FRAME_W, FRAME_H);
  const bob = step !== 0 ? 1 : 0;
  const headY = 12 + bob;
  const tTop = 20 + bob;
  const tBot = 33 + bob;
  const broad = spec.broad ? 1 : 0;

  const leg = (x: number, bottom: number, w = 4) => {
    p.shadedColumn(x, tBot - 1, w, bottom - (tBot - 1) - 3, R.bottom, { bias: 0.05 });
    p.shadedColumn(x - (dir === 'left' ? 1 : 0), bottom - 4, w + (dir === 'left' ? 1 : 0), 4, R.boots, { bias: 0.1 });
  };
  const robe = (cx: number, wTop: number, wBot: number) => {
    for (let y = tBot - 3; y <= 44; y++) {
      const k = (y - (tBot - 3)) / (44 - (tBot - 3));
      const hw = (wTop + (wBot - wTop) * k) / 2;
      for (let x = Math.round(cx - hw); x < Math.round(cx + hw); x++) {
        const u = (x - (cx - hw)) / (hw * 2);
        let v = 0.85 - u * 0.7 + (Math.abs(((x - cx) * 3 + step * 2) % 7) < 1 ? -0.12 : 0);
        if (y >= 43) v -= 0.25;
        p.set(x, y, R.top[Math.max(0, Math.min(4, Math.floor(v * 5)))]);
      }
    }
    // pieds qui dépassent
    const f = step === 0 ? 0 : step;
    p.rect(cx - 5 - f, 45, 4, 2, R.boots[1]);
    p.rect(cx + 1 + f, 45, 4, 2, R.boots[1]);
  };
  const torso = (x0: number, x1: number) => {
    for (let y = tTop; y < tBot; y++) {
      // épaules arrondies
      const inset = y === tTop ? 2 : y === tTop + 1 ? 1 : 0;
      for (let x = x0 + inset; x < x1 - inset; x++) {
        const u = (x - x0) / (x1 - x0 - 1);
        const v = 0.9 - u * 0.7 - (y - tTop) / (tBot - tTop) * 0.12;
        p.set(x, y, R.top[Math.max(0, Math.min(4, Math.floor(v * 5)))]);
      }
    }
    // ceinture
    for (let x = x0; x < x1; x++) {
      p.set(x, tBot - 3, R.accent[1]);
      p.set(x, tBot - 2, R.accent[0]);
    }
  };
  const arm = (x: number, swing: number, back = false) => {
    const len = 10;
    const y0 = tTop + 1;
    p.shadedColumn(x, y0 + Math.min(0, swing), 3, len, back ? R.top.slice(0, 3) : R.top, { bias: back ? -0.2 : 0 });
    p.rect(x, y0 + len + swing, 3, 2, R.skin[back ? 1 : 2]);
  };
  const cape = (x0: number, x1: number, yBottom: number, front = false) => {
    for (let y = tTop - 1; y < yBottom; y++) {
      const k = (y - tTop) / (yBottom - tTop);
      const flare = Math.round(k * 3);
      for (let x = x0 - flare; x < x1 + flare; x++) {
        const u = (x - (x0 - flare)) / (x1 - x0 + flare * 2);
        let v = 0.8 - u * 0.6 - (front ? 0 : 0.15);
        if ((x + step) % 5 === 0) v -= 0.15; // plis
        if (y >= yBottom - 1) v -= 0.2;
        p.set(x, y, R.cape[Math.max(0, Math.min(3, Math.floor(v * 4)))]);
      }
    }
  };
  const head = (cx: number) => p.shadedEllipse(cx, headY, 7.5, 7.2, R.skin, { bias: 0.08 });

  const hairCover = (cx: number, test: (x: number, y: number, nx: number, ny: number) => boolean) => {
    for (let y = headY - 9; y <= headY + 8; y++)
      for (let x = cx - 9; x <= cx + 9; x++) {
        const nx = (x + 0.5 - cx) / 8.2;
        const ny = (y + 0.5 - headY) / 8;
        if (nx * nx + ny * ny > 1) continue;
        if (!test(x, y, nx, ny)) continue;
        const l = 0.55 - nx * 0.35 - ny * 0.35 + (hash2(x, y >> 1, spec.seed ?? 0) - 0.5) * 0.2;
        p.set(x, y, R.hair[Math.max(0, Math.min(3, Math.floor(l * 4)))]);
      }
  };

  if (dir === 'down') {
    const cx = 16;
    if (spec.cape) cape(9 - broad, 23 + broad, 40);
    if (spec.robe) robe(cx, 14 + broad * 2, 20);
    else {
      leg(11, 46 - (step === 1 ? 2 : 0));
      leg(17, 46 - (step === -1 ? 2 : 0));
    }
    torso(10 - broad, 22 + broad);
    arm(7 - broad, -step);
    arm(22 + broad, step);
    if (spec.scarf) {
      p.rect(11, tTop - 1, 10, 3, R.scarf[2]);
      p.rect(11, tTop + 1, 10, 1, R.scarf[1]);
      p.rect(19, tTop + 2, 3, 6 + step, R.scarf[1]);
    }
    head(cx);
    if (spec.hairStyle === 'hood') {
      hairCover(cx, () => true);
      // visage dans l'ombre de la capuche
      p.shadedEllipse(cx, headY + 2, 4.8, 4.2, R.skin.map((c) => mix(c, [30, 20, 60], 0.35)) as RGB[]);
      p.set(cx, headY - 9, R.hair[1]);
      p.set(cx + 1, headY - 10, R.hair[0]);
    } else {
      hairCover(cx, (x, _y, nx, ny) => ny < -0.25 + (hash2(x, 0, 9) < 0.5 ? 0.12 : 0) || (Math.abs(nx) > 0.72 && ny < 0.45));
      if (spec.hairStyle === 'long') {
        p.shadedColumn(7, headY, 3, 15, R.hair);
        p.shadedColumn(22, headY, 3, 15, R.hair, { bias: -0.15 });
      }
    }
    // yeux
    const ey = headY + 1;
    p.rect(12, ey, 2, 2, EYE);
    p.rect(18, ey, 2, 2, EYE);
    p.set(12, ey, [235, 240, 255]);
    p.set(18, ey, [235, 240, 255]);
    if (spec.hairStyle !== 'hood') {
      p.set(11, ey + 3, [236, 140, 140]);
      p.set(20, ey + 3, [236, 140, 140]);
    }
    gear(p, spec, R, 'down', step, tTop, tBot);
  } else if (dir === 'up') {
    const cx = 16;
    if (spec.robe) robe(cx, 14 + broad * 2, 20);
    else {
      leg(11, 46 - (step === -1 ? 2 : 0));
      leg(17, 46 - (step === 1 ? 2 : 0));
    }
    torso(10 - broad, 22 + broad);
    arm(7 - broad, step);
    arm(22 + broad, -step);
    gear(p, spec, R, 'up', step, tTop, tBot);
    head(cx);
    hairCover(cx, () => true);
    if (spec.hairStyle === 'ponytail') {
      p.shadedColumn(15, headY + 4, 3, 9 + Math.abs(step), R.hair);
      p.rect(15, headY + 3, 3, 1, R.accent[2]);
    }
    if (spec.hairStyle === 'long') p.shadedColumn(9, headY + 2, 14, 14, R.hair);
    if (spec.scarf) p.rect(11, tTop - 1, 10, 3, R.scarf[2]);
    if (spec.cape) cape(9 - broad, 23 + broad, 37, true);
    if (spec.hairStyle === 'hood') hairCover(cx, () => true);
  } else {
    // profil gauche
    const cx = 15;
    if (spec.cape) cape(15, 22 + broad, 40);
    arm(16, step * 2, true);
    if (spec.robe) robe(16, 12 + broad * 2, 18);
    else {
      leg(14 + step * 3, 46);
      leg(15 - step * 3, 46 - (step !== 0 ? 1 : 0));
    }
    torso(11 - broad, 21 + broad);
    if (spec.scarf) {
      p.rect(12, tTop - 1, 9, 3, R.scarf[2]);
      p.rect(20, tTop, 5 + Math.abs(step), 2, R.scarf[1]);
      p.rect(23 + Math.abs(step), tTop + 1, 2, 3, R.scarf[0]);
    }
    head(cx);
    if (spec.hairStyle === 'hood') {
      hairCover(cx, (_x, _y, nx) => nx > -0.55);
      p.shadedEllipse(cx - 4, headY + 2, 3, 4, R.skin.map((c) => mix(c, [30, 20, 60], 0.35)) as RGB[]);
    } else {
      hairCover(cx, (x, _y, nx, ny) => nx > 0.15 || ny < -0.35 + (hash2(x, 1, 9) < 0.5 ? 0.1 : 0) || (nx > -0.15 && ny < -0.05));
      if (spec.hairStyle === 'ponytail') p.shadedColumn(21, headY - 2, 4, 10 + Math.abs(step), R.hair);
      if (spec.hairStyle === 'long') p.shadedColumn(17, headY, 5, 16, R.hair);
    }
    const ey = headY + 1;
    p.rect(10, ey, 2, 2, EYE);
    p.set(10, ey, [235, 240, 255]);
    p.set(7, headY + 3, R.skin[1]); // nez
    arm(14, -step * 2);
    gear(p, spec, R, 'left', step, tTop, tBot);
  }
  p.outline(0.4);
  return p;
}

function gear(p: Painter, spec: CharSpec, R: Ramps, dir: 'down' | 'up' | 'left', step: number, tTop: number, tBot: number): void {
  switch (spec.gear) {
    case 'shield': {
      const S = ramp('#9aa8c4', 4, 0.42);
      const [x, y, rx] = dir === 'down' ? [24, tTop + 9, 5.5] : dir === 'up' ? [16, tTop + 6, 6.5] : [10, tTop + 8, 3.5];
      p.shadedEllipse(x, y + (dir === 'down' ? step : 0), rx, 6.5, S, { bias: 0.05 });
      p.shadedEllipse(x, y + (dir === 'down' ? step : 0), Math.max(1.5, rx - 2.5), 4, R.cape.length ? R.cape : S, { bias: 0.1 });
      p.rect(Math.round(x) - 1, y - 1 + (dir === 'down' ? step : 0), 2, 2, R.accent[3]);
      break;
    }
    case 'daggers': {
      const M = ramp('#c8ccd8', 3, 0.4);
      if (dir !== 'up') {
        p.rect(dir === 'left' ? 17 : 9, tBot - 4, 2, 4, R.accent[1]);
        p.rect(dir === 'left' ? 17 : 9, tBot, 2, 3, M[2]);
        if (dir === 'down') {
          p.rect(21, tBot - 4, 2, 4, R.accent[1]);
          p.rect(21, tBot, 2, 3, M[2]);
        }
      } else {
        p.line(10, tTop + 2, 21, tTop + 10, M[1]);
        p.line(21, tTop + 2, 10, tTop + 10, M[2]);
      }
      break;
    }
    case 'staff': {
      const WD = ramp('#8a6038', 3, 0.4);
      const x = dir === 'left' ? 9 : dir === 'up' ? 6 : 26;
      for (let y = 6; y < 45; y++) p.set(x, y, WD[y % 6 === 0 ? 0 : 1]);
      p.rect(x - 2, 2, 5, 5, R.accent[2]);
      p.rect(x - 1, 3, 3, 3, [255, 244, 200]);
      break;
    }
    case 'orb': {
      const O = ramp('#8fc8ff', 4, 0.45);
      const fl = step === 0 ? 0 : 1;
      const x = dir === 'left' ? 7 : dir === 'up' ? 27 : 5;
      p.shadedEllipse(x, tTop + 9 - fl, 3.2, 3.2, O, { bias: 0.15 });
      p.set(x - 1, tTop + 8 - fl, [255, 255, 255]);
      break;
    }
  }
}

export interface CharSheet {
  /** 4 colonnes (images) × 4 lignes (down, left, right, up). */
  canvas: HTMLCanvasElement;
}

const sheets = new Map<string, HTMLCanvasElement>();

export function charSheet(spec: CharSpec): HTMLCanvasElement {
  const key = JSON.stringify(spec);
  const hit = sheets.get(key);
  if (hit) return hit;
  const R: Ramps = {
    skin: ramp(spec.skin, 4, 0.3),
    hair: ramp(spec.hair, 4, 0.4),
    top: ramp(spec.top, 5, 0.4),
    bottom: ramp(spec.bottom, 4, 0.4),
    boots: ramp(spec.boots, 3, 0.4),
    accent: ramp(spec.accent, 4, 0.4),
    cape: ramp(spec.cape ?? spec.top, 4, 0.42),
    scarf: ramp(spec.scarf ?? spec.accent, 3, 0.4),
  };
  const sheet = new Painter(FRAME_W * 4, FRAME_H * 4);
  const steps = [0, 1, 0, -1];
  DIRS.forEach((d, row) => {
    steps.forEach((s, col) => {
      const src = d === 'right' ? frame(spec, R, 'left', s) : frame(spec, R, d, s);
      sheet.blit(src, col * FRAME_W, row * FRAME_H, d === 'right');
    });
  });
  const c = sheet.toCanvas();
  sheets.set(key, c);
  return c;
}

/** Dessine l'image (dir, frame) d'une planche, pieds en (x, y). */
export function drawChar(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, dir: Dir, fr: number, x: number, y: number): void {
  const row = DIRS.indexOf(dir);
  ctx.drawImage(sheet, (fr & 3) * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H, Math.round(x - FRAME_W / 2), Math.round(y - FRAME_H + 2), FRAME_W, FRAME_H);
}
