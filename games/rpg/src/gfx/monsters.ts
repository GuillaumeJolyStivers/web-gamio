import type { EnemyDef } from '../data/enemies';
import type { Sprite } from './objects';
import { bayer, hash2, mix, Painter, ramp, type RGB } from './pixel';

/**
 * Créatures de la Brume, générées en code. Deux images d'animation (respiration).
 * Taille « terrain » (1×) ; en combat on les dessine à 2× pour garder la même densité
 * de pixels que les héros. Elles regardent vers la droite (vers le groupe).
 */

const cache = new Map<string, Sprite[]>();

function eye(p: Painter, x: number, y: number, size: number, glow: RGB, pupil: RGB = [20, 16, 36]): void {
  p.rect(x, y, size, size + 1, glow);
  p.rect(x + Math.floor(size / 2), y + 1, Math.max(1, Math.ceil(size / 2)), size, pupil);
  p.set(x, y, [255, 255, 255]);
}

function blob(f: number): Sprite {
  const W = 34;
  const H = 30;
  const p = new Painter(W, H);
  const R = ramp('#9fb0e8', 6, 0.42);
  const sq = f ? 1 : 0;
  // traînées de brume au sol
  for (let x = 3; x < W - 3; x++) {
    const y = H - 3 + Math.round(Math.sin(x * 0.7 + f * 2) * 0.8);
    if (bayer(x, y) > 0.4) p.set(x, y, R[2], 150);
  }
  p.shadedEllipse(17, 17 + sq, 13 + sq, 10 - sq, R, { tex: 0.15, seed: 3 });
  // volutes au sommet
  p.shadedEllipse(12, 8 + sq, 4, 3.5, R, { bias: 0.1 });
  p.shadedEllipse(19, 6 + sq, 3, 3, R, { bias: 0.15 });
  // reflet
  p.rect(9, 11 + sq, 3, 1, R[5]);
  p.rect(8, 12 + sq, 1, 2, R[5]);
  eye(p, 17, 15 + sq, 3, [250, 250, 255]);
  eye(p, 24, 15 + sq, 3, [250, 250, 255]);
  p.rect(20, 22 + sq, 4, 1, R[0]);
  p.outline(0.38);
  return { c: p.toCanvas(), ax: 17, ay: 27 };
}

function wisp(f: number): Sprite {
  const W = 30;
  const H = 38;
  const p = new Painter(W, H);
  const C = ramp('#b8a8ff', 6, 0.42);
  // flamme : silhouette effilée qui ondule
  for (let y = 2; y < 30; y++) {
    const k = (y - 2) / 28;
    const hw = Math.sin(k * Math.PI * 0.95) * 9 * (0.5 + k * 0.5);
    const sway = Math.sin(y * 0.35 + f * 2.2) * (1 - k) * 3;
    for (let x = Math.round(15 - hw + sway); x <= Math.round(15 + hw + sway); x++) {
      const u = Math.abs(x - 15 - sway) / Math.max(1, hw);
      let v = 0.95 - u * 0.6 - (1 - k) * 0.25 + (hash2(x, y, f) - 0.5) * 0.15;
      if (k > 0.55) v += 0.15;
      p.set(x, y, C[Math.max(0, Math.min(5, Math.floor(v * 6)))]);
    }
  }
  // cœur pâle
  p.shadedEllipse(15, 22, 5, 5, ramp('#f2eaff', 3, 0.3), { bias: 0.2 });
  eye(p, 14, 20, 2, [40, 20, 70], [255, 200, 120]);
  eye(p, 18, 20, 2, [40, 20, 70], [255, 200, 120]);
  // étincelles
  for (let k = 0; k < 4; k++) p.set(5 + ((k * 7 + f * 3) % 20), 2 + ((k * 5 + f * 4) % 8), C[5]);
  p.outline(0.35);
  return { c: p.toCanvas(), ax: 15, ay: 35 };
}

function plant(f: number): Sprite {
  const W = 40;
  const H = 46;
  const p = new Painter(W, H);
  const V = ramp('#5a7a3a', 6, 0.44);
  const T = ramp('#8a6a4a', 4, 0.4);
  const F = ramp('#c45a8a', 5, 0.42);
  const sway = f ? 1 : -1;
  // racines
  for (let k = 0; k < 5; k++) p.line(8 + k * 6, 44, 20 + (k - 2) * 2, 36, T[1 + (k % 2)]);
  // tiges épineuses
  const stem = (x0: number, dir: number, len: number) => {
    let x = x0;
    for (let y = 40; y > 40 - len; y--) {
      x += Math.sin(y * 0.3 + dir) * 0.6 + sway * 0.08 * (40 - y) * 0.1;
      p.rect(Math.round(x), y, 2, 1, V[2]);
      p.set(Math.round(x), y, V[3]);
      if (y % 5 === 0) p.set(Math.round(x) + (dir > 0 ? 2 : -1), y, T[3]); // épine
    }
  };
  stem(10, -1, 22);
  stem(30, 1, 20);
  stem(20, 0.5, 28);
  // bulbe central
  p.shadedEllipse(20 + sway, 22, 10, 11, V, { tex: 0.2, seed: 5 });
  // fleur-bouche
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + f * 0.3;
    p.shadedEllipse(20 + sway + Math.cos(a) * 6, 13 + Math.sin(a) * 4, 3.5, 3, F, { bias: 0.05 });
  }
  p.shadedEllipse(20 + sway, 13, 3.5, 2.5, ramp('#3a1020', 3, 0.3));
  eye(p, 22 + sway, 21, 2, [255, 230, 120]);
  eye(p, 26 + sway, 22, 2, [255, 230, 120]);
  p.outline(0.38);
  return { c: p.toCanvas(), ax: 20, ay: 43 };
}

function wolf(f: number): Sprite {
  const W = 54;
  const H = 40;
  const p = new Painter(W, H);
  const G = ramp('#7a84a8', 6, 0.44);
  const breathe = f ? 1 : 0;
  // queue
  for (let k = 0; k < 10; k++) p.shadedEllipse(6 + k * 0.6, 16 - k * 0.5 + (f ? 1 : 0), 3, 2.5, G, { bias: -0.1 });
  // pattes arrière, corps, pattes avant
  p.shadedColumn(12, 26, 4, 11, G, { bias: -0.15 });
  p.shadedColumn(17, 27, 4, 10, G, { bias: -0.05 });
  p.shadedEllipse(23, 22 - breathe, 15, 8 + breathe, G, { tex: 0.2, seed: 7 });
  p.shadedColumn(31, 27, 4, 10, G, { bias: -0.1 });
  p.shadedColumn(36, 26, 4, 11, G);
  // tête
  p.shadedEllipse(39, 15, 8, 7, G, { tex: 0.15, seed: 8 });
  p.polygon([[42, 14], [52, 17], [50, 21], [42, 20]], G[2]); // museau
  p.rect(50, 17, 2, 2, [20, 18, 30]);
  p.polygon([[34, 9], [36, 2], [39, 9]], G[3]); // oreilles
  p.polygon([[39, 9], [42, 3], [44, 10]], G[2]);
  eye(p, 42, 13, 2, [180, 230, 255], [20, 40, 80]);
  p.line(44, 21, 49, 21, [240, 240, 255]); // crocs
  // brume aux pattes
  for (let x = 8; x < 44; x++)
    for (let y = 33; y < 39; y++) if (bayer(x, y) < (y - 32) / 8 && hash2(x, y, f) > 0.3) p.set(x, y, mix(G[4], [220, 230, 255], 0.5), 170);
  p.outline(0.36);
  return { c: p.toCanvas(), ax: 26, ay: 37 };
}

function golem(f: number): Sprite {
  const W = 64;
  const H = 70;
  const p = new Painter(W, H);
  const S = ramp('#8e8a80', 6, 0.46);
  const M = ramp('#5f8f3c', 5, 0.44);
  const lift = f ? 1 : 0;
  const rock = (x: number, y: number, rx: number, ry: number, seed: number) => {
    for (let yy = Math.floor(y - ry); yy <= y + ry; yy++)
      for (let xx = Math.floor(x - rx); xx <= x + rx; xx++) {
        const nx = (xx + 0.5 - x) / rx;
        const ny = (yy + 0.5 - y) / ry;
        const jag = 1 + (hash2(Math.round(Math.atan2(ny, nx) * 4), seed, 2) - 0.5) * 0.25;
        if (nx * nx + ny * ny > jag * jag) continue;
        const fx = Math.round(nx * 2) / 2;
        const fy = Math.round(ny * 2) / 2;
        const v = 0.58 - fx * 0.28 - fy * 0.32 + (hash2(xx >> 1, yy >> 1, seed) - 0.5) * 0.15;
        let c: RGB = S[Math.max(0, Math.min(5, Math.floor(v * 6)))];
        if (ny < -0.3 && hash2(xx >> 1, yy >> 1, seed + 9) < 0.6) c = M[Math.max(0, Math.min(4, Math.floor((v + 0.1) * 5)))];
        p.set(xx, yy, c);
      }
  };
  rock(20, 58, 9, 9, 1); // jambes
  rock(42, 58, 9, 9, 2);
  rock(31, 38 - lift, 20, 16, 3); // torse
  rock(10, 40 - lift * 2, 8, 12, 4); // bras
  rock(53, 42 - lift, 9, 13, 5);
  rock(32, 17 - lift, 11, 10, 6); // tête
  // yeux et fissure lumineuse
  p.rect(33, 15 - lift, 3, 2, [255, 170, 60]);
  p.rect(39, 15 - lift, 3, 2, [255, 170, 60]);
  p.set(34, 15 - lift, [255, 240, 200]);
  p.set(40, 15 - lift, [255, 240, 200]);
  for (let y = 30; y < 46; y++) p.set(31 + Math.round(Math.sin(y * 0.8) * 1.5), y - lift, [255, 150, 60]);
  p.outline(0.36);
  return { c: p.toCanvas(), ax: 32, ay: 67 };
}

const MAKERS: Record<EnemyDef['sprite'], (f: number) => Sprite> = { blob, wisp, plant, wolf, golem };

/** [image A, image B] d'une créature. */
export function monsterFrames(kind: EnemyDef['sprite']): Sprite[] {
  let s = cache.get(kind);
  if (!s) {
    s = [MAKERS[kind](0), MAKERS[kind](1)];
    cache.set(kind, s);
  }
  return s;
}

/** Version tournée vers la gauche (pour la carte quand la créature va à gauche). */
const flipCache = new Map<HTMLCanvasElement, HTMLCanvasElement>();
export function flipped(c: HTMLCanvasElement): HTMLCanvasElement {
  let f = flipCache.get(c);
  if (!f) {
    f = document.createElement('canvas');
    f.width = c.width;
    f.height = c.height;
    const g = f.getContext('2d')!;
    g.translate(c.width, 0);
    g.scale(-1, 1);
    g.drawImage(c, 0, 0);
    flipCache.set(c, f);
  }
  return f;
}
