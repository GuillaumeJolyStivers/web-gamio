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

function blob(f: number, tint?: string): Sprite {
  const W = 34;
  const H = 30;
  const p = new Painter(W, H);
  const R = ramp(tint ?? '#9fb0e8', 6, 0.42);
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

function wisp(f: number, tint?: string): Sprite {
  const W = 30;
  const H = 38;
  const p = new Painter(W, H);
  const C = ramp(tint ?? '#b8a8ff', 6, 0.42);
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

function plant(f: number, tint?: string): Sprite {
  const W = 40;
  const H = 46;
  const p = new Painter(W, H);
  const V = ramp(tint ?? '#5a7a3a', 6, 0.44);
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

function wolf(f: number, tint?: string): Sprite {
  const W = 54;
  const H = 40;
  const p = new Painter(W, H);
  const G = ramp(tint ?? '#7a84a8', 6, 0.44);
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

function golem(f: number, tint?: string): Sprite {
  const W = 64;
  const H = 70;
  const p = new Painter(W, H);
  const S = ramp(tint ?? '#8e8a80', 6, 0.46);
  const M = ramp(tint ? '#bfe0e8' : '#5f8f3c', 5, 0.44);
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

function bat(f: number, tint?: string): Sprite {
  const W = 46;
  const H = 42;
  const p = new Painter(W, H);
  const B = ramp(tint ?? '#6a5a8e', 6, 0.44);
  const up = f ? -4 : 3;
  // ailes membraneuses (battement)
  for (const side of [-1, 1]) {
    const cx = 23;
    const tip: [number, number] = [cx + side * 22, 12 + up];
    p.polygon([[cx + side * 4, 14], tip, [cx + side * 18, 22 + up / 2], [cx + side * 12, 19], [cx + side * 8, 24]], B[1]);
    p.line(cx + side * 4, 14, tip[0], tip[1], B[3]);
    p.line(cx + side * 9, 16, cx + side * 12, 19, B[2]);
  }
  p.shadedEllipse(23, 18, 7, 8, B, { tex: 0.2, seed: 4 });
  p.polygon([[18, 12], [17, 5], [21, 10]], B[3]); // oreilles
  p.polygon([[26, 10], [29, 5], [28, 12]], B[3]);
  eye(p, 24, 15, 2, [255, 120, 140], [60, 10, 20]);
  eye(p, 28, 15, 2, [255, 120, 140], [60, 10, 20]);
  p.set(25, 21, [240, 240, 255]);
  p.set(28, 21, [240, 240, 255]);
  p.line(21, 26, 20, 28, B[2]); // pattes
  p.line(25, 26, 26, 28, B[2]);
  p.outline(0.38);
  return { c: p.toCanvas(), ax: 23, ay: 40 };
}

function frog(f: number, tint?: string): Sprite {
  const W = 48;
  const H = 36;
  const p = new Painter(W, H);
  const G = ramp(tint ?? '#4f8a5a', 6, 0.44);
  const Y = ramp('#e8d890', 4, 0.3);
  const sq = f ? 1 : 0;
  p.shadedEllipse(10, 30, 7, 4, G, { bias: -0.15 }); // patte arrière
  p.shadedEllipse(24, 22 + sq, 18, 11 - sq, G, { tex: 0.25, seed: 6 });
  p.shadedEllipse(26, 27 + sq, 13, 5, Y, { bias: 0.1 }); // ventre
  p.shadedEllipse(36, 31, 5, 3, G, { bias: -0.05 }); // patte avant
  // yeux globuleux
  p.shadedEllipse(28, 11 + sq, 5, 5, G, { bias: 0.1 });
  p.shadedEllipse(38, 12 + sq, 5, 5, G, { bias: 0.1 });
  eye(p, 28, 9 + sq, 3, [255, 220, 90]);
  eye(p, 38, 10 + sq, 3, [255, 220, 90]);
  p.line(30, 21 + sq, 44, 20 + sq, G[0]); // bouche
  // pustules
  for (let k = 0; k < 7; k++) p.set(12 + ((k * 7) % 22), 16 + ((k * 5) % 8), G[5]);
  if (f) p.shadedEllipse(44, 24, 3, 3, ramp('#ffb0c0', 3, 0.3)); // gorge gonflée
  p.outline(0.38);
  return { c: p.toCanvas(), ax: 24, ay: 34 };
}

function fish(f: number, tint?: string): Sprite {
  const W = 50;
  const H = 40;
  const p = new Painter(W, H);
  const F = ramp(tint ?? '#5a8aa8', 6, 0.44);
  const bob = f ? 1 : -1;
  const y0 = 16 + bob;
  p.polygon([[10, y0], [1, y0 - 8 + bob], [4, y0], [1, y0 + 8 - bob]], F[2]); // queue
  p.shadedEllipse(26, y0, 17, 9, F, { tex: 0.2, seed: 9 });
  p.polygon([[20, y0 - 8], [28, y0 - 15], [32, y0 - 8]], F[3]); // nageoire dorsale
  p.polygon([[24, y0 + 6], [28, y0 + 12], [31, y0 + 6]], F[1]);
  for (let x = 14; x < 38; x += 4) p.line(x, y0 - 5, x + 1, y0 + 5, F[1]); // écailles
  eye(p, 36, y0 - 3, 3, [230, 250, 255], [10, 30, 50]);
  p.line(40, y0 + 3, 43, y0 + 2, F[0]);
  p.line(40, y0 + 4, 42, y0 + 6, [240, 240, 255]); // dents
  // filets de brume sous le ventre (il « nage » dans l'air)
  for (let x = 10; x < 40; x++)
    for (let y = 30; y < 38; y++) if (bayer(x, y) < (38 - y) / 10 && hash2(x, y, f + 3) > 0.45) p.set(x, y, mix(F[4], [220, 235, 255], 0.5), 150);
  p.outline(0.36);
  return { c: p.toCanvas(), ax: 25, ay: 38 };
}

function armor(f: number, tint?: string): Sprite {
  const W = 44;
  const H = 60;
  const p = new Painter(W, H);
  const A = ramp(tint ?? '#7a7f96', 6, 0.46);
  const lift = f ? 1 : 0;
  p.shadedColumn(14, 40, 6, 18, A, { bias: -0.1 }); // jambes
  p.shadedColumn(24, 40, 6, 18, A, { bias: 0 });
  p.shadedEllipse(22, 30 - lift, 12, 13, A, { tex: 0.12, seed: 2 }); // torse
  p.shadedEllipse(10, 22 - lift, 6, 5, A, { bias: 0.1 }); // épaulières
  p.shadedEllipse(34, 22 - lift, 6, 5, A, { bias: 0.15 });
  p.shadedEllipse(22, 11 - lift, 8, 9, A, { tex: 0.1, seed: 3 }); // heaume
  p.rect(17, 11 - lift, 12, 2, [16, 12, 30]); // visière
  p.rect(20, 11 - lift, 2, 2, [140, 255, 220]);
  p.rect(25, 11 - lift, 2, 2, [140, 255, 220]);
  p.line(22, 2 - lift, 22, 4 - lift, A[4]); // cimier
  // lance
  p.line(39, 4, 39, 56, [110, 80, 60]);
  p.polygon([[37, 6], [39, 0], [41, 6]], A[5]);
  p.shadedEllipse(37, 32 - lift, 3, 3, A, { bias: 0.1 }); // gantelet
  // algues/rouille
  for (let k = 0; k < 8; k++) p.set(14 + ((k * 5) % 16), 28 + ((k * 3) % 12) - lift, [90, 120, 80]);
  p.outline(0.38);
  return { c: p.toCanvas(), ax: 22, ay: 58 };
}

function shade(f: number, tint?: string): Sprite {
  const W = 38;
  const H = 52;
  const p = new Painter(W, H);
  const S = ramp(tint ?? '#3c3458', 6, 0.42);
  for (let y = 4; y < 48; y++) {
    const k = (y - 4) / 44;
    const hw = 4 + k * 11 - (k > 0.8 ? (k - 0.8) * 30 : 0);
    const sway = Math.sin(y * 0.25 + f * 1.8) * k * 2;
    for (let x = Math.round(19 - hw + sway); x <= Math.round(19 + hw + sway); x++) {
      if (k > 0.8 && hash2(x, y, f) < (k - 0.8) * 4) continue;
      const u = (x - 19 - sway) / Math.max(1, hw);
      const v = 0.6 - u * 0.35 - k * 0.2 + (hash2(x >> 1, y >> 1, 7) - 0.5) * 0.12;
      p.set(x, y, S[Math.max(0, Math.min(5, Math.floor(v * 6)))]);
    }
  }
  p.shadedEllipse(19, 10, 7, 7, S, { bias: 0.15 }); // capuche
  p.shadedEllipse(20, 11, 4, 4, ramp('#0a0814', 2, 0.2)); // visage creux
  p.rect(18, 10, 1, 2, [220, 230, 255]);
  p.rect(22, 10, 1, 2, [220, 230, 255]);
  // bras tendus
  p.line(26, 20, 33, 24 + (f ? 1 : 0), S[3]);
  p.line(33, 24 + (f ? 1 : 0), 35, 23, S[4]);
  p.outline(0.34);
  return { c: p.toCanvas(), ax: 19, ay: 50 };
}

function heart(f: number, tint?: string): Sprite {
  const W = 84;
  const H = 88;
  const p = new Painter(W, H);
  const C = ramp(tint ?? '#5a4a9e', 6, 0.46);
  const pulse = f ? 2 : 0;
  // vrilles de brume
  for (let k = 0; k < 7; k++) {
    let x = 42;
    let y = 50;
    const a = (k / 7) * Math.PI * 2 + 0.3;
    for (let i = 0; i < 32; i++) {
      x += Math.cos(a + Math.sin(i * 0.3 + f) * 0.6) * 1.2;
      y += Math.sin(a + Math.sin(i * 0.3 + f) * 0.6) * 1.0 + 0.25;
      p.rect(Math.round(x), Math.round(y), 2, 2, C[1 + (i % 2)]);
    }
  }
  // cœur cristallin (deux lobes + pointe)
  p.shadedEllipse(32, 38, 15 + pulse, 15 + pulse, C, { tex: 0.18, seed: 4 });
  p.shadedEllipse(52, 38, 15 + pulse, 15 + pulse, C, { tex: 0.18, seed: 5 });
  p.polygon([[18 - pulse, 44], [66 + pulse, 44], [42, 76 + pulse]], C[2]);
  p.shadedEllipse(42, 52, 18, 18, C, { tex: 0.15, seed: 6 });
  // facettes
  p.line(32, 28, 42, 52, C[4]);
  p.line(52, 28, 42, 52, C[4]);
  p.line(42, 52, 42, 72, C[1]);
  // œil
  p.shadedEllipse(42, 46, 8, 5 + (f ? 0 : 1), ramp('#f0eaff', 3, 0.3), { bias: 0.2 });
  p.shadedEllipse(42, 46, 3, 4, ramp('#ff6a8a', 3, 0.3));
  p.rect(41, 45, 2, 3, [20, 10, 30]);
  // éclats flottants
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + f * 0.4;
    p.shadedEllipse(42 + Math.cos(a) * 36, 44 + Math.sin(a) * 30, 2.5, 3.5, C, { bias: 0.25 });
  }
  p.outline(0.36);
  return { c: p.toCanvas(), ax: 42, ay: 84 };
}

const MAKERS: Record<EnemyDef['sprite'], (f: number, tint?: string) => Sprite> = { blob, wisp, plant, wolf, golem, bat, frog, fish, armor, shade, heart };

/** [image A, image B] d'une créature (teinte facultative : variantes de couleur). */
export function monsterFrames(kind: EnemyDef['sprite'], tint?: string): Sprite[] {
  const key = `${kind}:${tint ?? ''}`;
  let s = cache.get(key);
  if (!s) {
    s = [MAKERS[kind](0, tint), MAKERS[kind](1, tint)];
    cache.set(key, s);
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
