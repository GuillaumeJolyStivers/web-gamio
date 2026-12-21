import { bayer, fbm, makeCanvas, Painter, vnoiseTiled } from './pixel';

/**
 * Éclairage 2D : un voile d'ambiance (crépuscule, nuit, donjon) est percé par des
 * sources de lumière, puis un halo coloré est ajouté en mode additif.
 * Les dégradés sont quantifiés en paliers tramés pour rester « pixel ».
 */

export interface Light {
  x: number;
  y: number;
  /** Rayon en pixels. */
  r: number;
  /** Couleur du halo additif. */
  color: string;
  /** 0..1 : intensité du halo coloré. */
  glow?: number;
  /** Amplitude de vacillement (0 = stable). */
  flicker?: number;
  seed?: number;
}

export interface Ambient {
  /** Couleur du voile. */
  color: string;
  /** Opacité du voile, 0 = plein jour. */
  dark: number;
}

const maskCache = new Map<number, HTMLCanvasElement>();
const glowCache = new Map<string, HTMLCanvasElement>();

/** Disque de lumière : alpha en 6 paliers, bords de palier tramés. */
function maskSprite(r: number): HTMLCanvasElement {
  r = Math.max(8, Math.round(r / 4) * 4);
  let c = maskCache.get(r);
  if (c) return c;
  const size = r * 2;
  const p = new Painter(size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d >= 1) continue;
      const v = Math.pow(1 - d, 0.9);
      const steps = 6;
      const f = v * steps;
      let k = Math.floor(f);
      if (f - k > bayer(x, y)) k++;
      p.set(x, y, [255, 255, 255], Math.min(255, (k / steps) * 255));
    }
  c = p.toCanvas();
  maskCache.set(r, c);
  return c;
}

function glowSprite(r: number, color: string): HTMLCanvasElement {
  r = Math.max(8, Math.round(r / 4) * 4);
  const key = `${r}${color}`;
  let c = glowCache.get(key);
  if (c) return c;
  const size = r * 2;
  const [cv, g] = makeCanvas(size, size);
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, color + '88');
  grad.addColorStop(1, color + '00');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  // quantification légère : on ré-échantillonne l'alpha en paliers tramés
  const img = g.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4 + 3;
      const a = img.data[i] / 255;
      const f = a * 8;
      let k = Math.floor(f);
      if (f - k > bayer(x, y)) k++;
      img.data[i] = (k / 8) * 255;
    }
  g.putImageData(img, 0, 0);
  glowCache.set(key, cv);
  c = cv;
  return c;
}

export class Lighting {
  private canvas: HTMLCanvasElement;
  private g: CanvasRenderingContext2D;

  constructor() {
    [this.canvas, this.g] = makeCanvas(16, 16);
  }

  /** Dessine le voile percé de lumières puis les halos additifs. Coordonnées écran. */
  render(ctx: CanvasRenderingContext2D, w: number, h: number, ambient: Ambient, lights: Light[], t: number): void {
    const visible = lights.filter((l) => l.x + l.r > 0 && l.y + l.r > 0 && l.x - l.r < w && l.y - l.r < h);
    if (ambient.dark > 0.01) {
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      const g = this.g;
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.clearRect(0, 0, w, h);
      g.fillStyle = ambient.color;
      g.globalAlpha = ambient.dark;
      g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      for (const l of visible) {
        const fl = l.flicker ? 1 - l.flicker * (0.5 + 0.5 * Math.sin(t * 9 + (l.seed ?? 0)) * Math.sin(t * 3.7 + (l.seed ?? 0) * 2)) : 1;
        const m = maskSprite(l.r);
        g.globalAlpha = fl;
        g.drawImage(m, Math.round(l.x - m.width / 2), Math.round(l.y - m.height / 2));
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      ctx.drawImage(this.canvas, 0, 0);
    }
    // Halos colorés (visibles même de jour, plus forts de nuit)
    ctx.globalCompositeOperation = 'lighter';
    for (const l of visible) {
      if (!l.glow) continue;
      const fl = l.flicker ? 1 - l.flicker * 0.6 * (0.5 + 0.5 * Math.sin(t * 11 + (l.seed ?? 0))) : 1;
      ctx.globalAlpha = Math.min(1, l.glow * fl * (0.35 + ambient.dark));
      const s = glowSprite(l.r * 0.75, l.color);
      ctx.drawImage(s, Math.round(l.x - s.width / 2), Math.round(l.y - s.height / 2));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}

// ---------------------------------------------------------------- Atmosphère

let fogTex: HTMLCanvasElement | null = null;
let cloudTex: HTMLCanvasElement | null = null;

function fogTexture(): HTMLCanvasElement {
  if (fogTex) return fogTex;
  const S = 128;
  const p = new Painter(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const v = vnoiseTiled(x / 16, y / 16, S / 16, 811) * 0.6 + vnoiseTiled(x / 8, y / 8, S / 8, 823) * 0.4;
      const a = Math.max(0, (v - 0.5) * 1.6);
      const f = a * 4;
      let k = Math.floor(f);
      if (f - k > bayer(x, y)) k++;
      if (k > 0) p.set(x, y, [214, 224, 255], Math.min(255, k * 40));
    }
  fogTex = p.toCanvas();
  return fogTex;
}

function cloudTexture(): HTMLCanvasElement {
  if (cloudTex) return cloudTex;
  const S = 256;
  const p = new Painter(S, S);
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const v = vnoiseTiled(x / 128, y / 128, S / 128, 901) * 0.75 + vnoiseTiled(x / 64, y / 64, S / 64, 907) * 0.25;
      if (v < 0.58) continue;
      if (v < 0.63 && bayer(x, y) > 0.5) continue;
      p.set(x, y, [12, 16, 48], 255);
    }
  cloudTex = p.toCanvas();
  return cloudTex;
}

function tileTexture(ctx: CanvasRenderingContext2D, tex: HTMLCanvasElement, offX: number, offY: number, w: number, h: number, scale = 1): void {
  const tw = tex.width * scale;
  const th = tex.height * scale;
  const ox = -(((Math.round(offX) % tw) + tw) % tw);
  const oy = -(((Math.round(offY) % th) + th) % th);
  for (let y = oy; y < h; y += th) for (let x = ox; x < w; x += tw) ctx.drawImage(tex, x, y, tw, th);
}

/** Ombres de nuages qui glissent sur le sol (ancrées au monde). */
export function drawCloudShadows(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number, t: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.globalAlpha = alpha;
  tileTexture(ctx, cloudTexture(), camX / 2 - t * 4, camY / 2 - t * 1.5, w, h, 2);
  ctx.globalAlpha = 1;
}

/** Deux nappes de brume en parallaxe (plus rapides que la caméra : premier plan). */
export function drawFog(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number, t: number, density: number): void {
  if (density <= 0) return;
  const tex = fogTexture();
  ctx.globalAlpha = 0.28 * density;
  tileTexture(ctx, tex, camX * 1.15 + t * 6, camY * 1.15 + Math.sin(t * 0.2) * 6, w, h, 1);
  ctx.globalAlpha = 0.2 * density;
  tileTexture(ctx, tex, (camX * 1.35 - t * 9) / 2, (camY * 1.35) / 2 + 40, w, h, 2);
  ctx.globalAlpha = 1;
}

/** Variation douce de densité de brume (utile pour des zones plus ou moins brumeuses). */
export function fogDensityAt(x: number, y: number): number {
  return fbm(x * 0.002, y * 0.002, 4242, 2);
}
