/**
 * Boîte à outils pixel art procédural : couleurs, rampes à décalage de teinte,
 * tramage ordonné (Bayer), bruit de valeur, « peintre » sur ImageData, contours sélectifs.
 */

export type RGB = [number, number, number];
export type RGBA = [number, number, number, number];

// ---------------------------------------------------------------- Aléatoire

/** Hachage entier 2D → [0, 1). Déterministe, sans état. */
export function hash2(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Générateur pseudo-aléatoire (mulberry32). */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- Bruit

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Bruit de valeur 2D lissé, [0, 1). */
export function vnoise(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const a = hash2(xi, yi, seed);
  const b = hash2(xi + 1, yi, seed);
  const c = hash2(xi, yi + 1, seed);
  const d = hash2(xi + 1, yi + 1, seed);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

/** Somme d'octaves (fbm), normalisée [0, 1). */
export function fbm(x: number, y: number, seed = 0, octaves = 3): number {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += vnoise(x, y, seed + i * 101) * amp;
    norm += amp;
    amp *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / norm;
}

/** Bruit périodique (tuilable) de période `p` cellules. */
export function vnoiseTiled(x: number, y: number, p: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = smooth(x - xi);
  const yf = smooth(y - yi);
  const m = (v: number) => ((v % p) + p) % p;
  const a = hash2(m(xi), m(yi), seed);
  const b = hash2(m(xi + 1), m(yi), seed);
  const c = hash2(m(xi), m(yi + 1), seed);
  const d = hash2(m(xi + 1), m(yi + 1), seed);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
}

// ---------------------------------------------------------------- Tramage

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Seuil de Bayer 4×4 en (x, y), ]0, 1[. */
export function bayer(x: number, y: number): number {
  return BAYER4[(y & 3) * 4 + (x & 3)];
}

/**
 * Quantifie une valeur continue v ∈ [0,1] sur n niveaux avec tramage ordonné :
 * les transitions entre deux teintes deviennent des damiers, comme sur console 32 bits.
 */
export function ditherIndex(v: number, n: number, x: number, y: number, strength = 1): number {
  const f = Math.max(0, Math.min(0.9999, v)) * (n - 1);
  const i = Math.floor(f);
  const frac = f - i;
  const t = 0.5 + (bayer(x, y) - 0.5) * strength;
  return Math.min(n - 1, frac > t ? i + 1 : i);
}

// ---------------------------------------------------------------- Couleurs

export function hex(c: string): RGB {
  const v = parseInt(c.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export function toHex([r, g, b]: RGB): string {
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function mix(a: RGB, b: RGB, t: number): RGB {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round) as RGB;
}

function rgbToHsl([r, g, b]: RGB): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  h = ((h % 1) + 1) % 1;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  if (s === 0) return [l * 255, l * 255, l * 255].map(Math.round) as RGB;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const f = (t: number) => {
    t = ((t % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255)) as RGB;
}

/**
 * Rampe de n teintes autour d'une couleur de base, du plus sombre au plus clair.
 * Les ombres glissent vers le bleu-violet, les lumières vers le jaune :
 * c'est ce qui donne la richesse des palettes « 32 bits ».
 */
export function ramp(base: string, n = 5, spread = 0.36, hueShift = 0.06): RGB[] {
  const [h, s, l] = rgbToHsl(hex(base));
  const out: RGB[] = [];
  for (let i = 0; i < n; i++) {
    const k = n === 1 ? 0 : (i / (n - 1)) * 2 - 1; // -1 … 1
    // vers 0.66 (bleu) dans les ombres, vers 0.15 (jaune) dans les lumières
    const target = k < 0 ? 0.68 : 0.14;
    let dh = target - h;
    if (dh > 0.5) dh -= 1;
    if (dh < -0.5) dh += 1;
    const hh = h + dh * hueShift * Math.abs(k) * 2.2;
    const ss = s * (1 + (k < 0 ? -0.05 : -0.18) * Math.abs(k)) + (k < 0 ? 0.06 * -k : 0);
    const ll = l + k * spread * (k < 0 ? Math.min(l, 0.5) * 1.6 : (1 - l) * 1.2);
    out.push(hslToRgb(hh, ss, ll));
  }
  return out;
}

// ---------------------------------------------------------------- Canvas

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const g = c.getContext('2d', { willReadFrequently: false })!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Lumière directionnelle commune (haut-gauche, vers l'avant). */
export const LIGHT = (() => {
  const v = [-0.55, -0.7, 0.55];
  const m = Math.hypot(v[0], v[1], v[2]);
  return v.map((x) => x / m) as [number, number, number];
})();

/**
 * Peintre par pixel sur un buffer RGBA, avec formes ombrées, puis export canvas.
 * Toutes les coordonnées sont entières (pixels du sprite).
 */
export class Painter {
  readonly data: Uint8ClampedArray;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8ClampedArray(w * h * 4);
  }

  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  set(x: number, y: number, c: RGB | RGBA, a = 255): void {
    x |= 0;
    y |= 0;
    if (!this.inside(x, y)) return;
    const i = (y * this.w + x) * 4;
    const alpha = c.length === 4 ? c[3] : a;
    if (alpha >= 255) {
      this.data[i] = c[0];
      this.data[i + 1] = c[1];
      this.data[i + 2] = c[2];
      this.data[i + 3] = 255;
      return;
    }
    // mélange « source-over »
    const sa = alpha / 255;
    const da = this.data[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa <= 0) return;
    for (let k = 0; k < 3; k++) this.data[i + k] = (c[k] * sa + this.data[i + k] * da * (1 - sa)) / oa;
    this.data[i + 3] = oa * 255;
  }

  get(x: number, y: number): RGBA | null {
    if (!this.inside(x, y)) return null;
    const i = (y * this.w + x) * 4;
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  alphaAt(x: number, y: number): number {
    if (!this.inside(x, y)) return 0;
    return this.data[(y * this.w + x) * 4 + 3];
  }

  clear(x: number, y: number): void {
    if (!this.inside(x, y)) return;
    this.data[(y * this.w + x) * 4 + 3] = 0;
  }

  rect(x: number, y: number, w: number, h: number, c: RGB | RGBA): void {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }

  /**
   * Ellipse ombrée comme une sphère aplatie, quantifiée sur la rampe avec tramage.
   * `bias` éclaircit (+) ou assombrit (-) ; `tex` ajoute un grain de bruit.
   */
  shadedEllipse(cx: number, cy: number, rx: number, ry: number, rmp: RGB[], o: { bias?: number; tex?: number; seed?: number; flat?: number } = {}): void {
    const bias = o.bias ?? 0;
    const tex = o.tex ?? 0;
    const flat = o.flat ?? 0;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        const d = nx * nx + ny * ny;
        if (d > 1) continue;
        const nz = Math.sqrt(1 - d);
        let l = -(nx * LIGHT[0] + ny * LIGHT[1]) * (1 - flat) + nz * LIGHT[2];
        l = l * 0.62 + 0.38 + bias;
        if (tex) l += (hash2(x, y, o.seed ?? 3) - 0.5) * tex;
        this.set(x, y, rmp[ditherIndex(l, rmp.length, x, y)]);
      }
    }
  }

  /** Cylindre vertical (troncs, jambes, poteaux) ombré gauche → droite. */
  shadedColumn(x: number, y: number, w: number, h: number, rmp: RGB[], o: { bias?: number; tex?: number; seed?: number } = {}): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        const u = w <= 1 ? 0 : (xx - x) / (w - 1); // 0 gauche … 1 droite
        let l = 0.85 - u * 0.65 + (o.bias ?? 0);
        if (o.tex) l += (hash2(xx, yy, o.seed ?? 5) - 0.5) * o.tex;
        this.set(xx, yy, rmp[ditherIndex(l, rmp.length, xx, yy)]);
      }
  }

  /** Polygone plein (règle pair-impair), couleur unie. */
  polygon(pts: Array<[number, number]>, c: RGB | RGBA): void {
    const ys = pts.map((p) => p[1]);
    const y0 = Math.floor(Math.min(...ys));
    const y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const sy = y + 0.5;
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  }

  line(x0: number, y0: number, x1: number, y1: number, c: RGB | RGBA): void {
    x0 |= 0;
    y0 |= 0;
    x1 |= 0;
    y1 |= 0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }

  /**
   * Contour sélectif : chaque pixel transparent voisin d'un pixel opaque prend
   * une version très sombre (et bleutée) de ce voisin. Plus doux qu'un contour noir.
   */
  outline(strength = 0.42, minAlpha = 128): void {
    const src = new Uint8ClampedArray(this.data);
    const w = this.w;
    const h = this.h;
    const op = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] >= minAlpha;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (op(x, y)) continue;
        let n = -1;
        if (op(x, y + 1)) n = ((y + 1) * w + x) * 4;
        else if (op(x - 1, y)) n = (y * w + x - 1) * 4;
        else if (op(x + 1, y)) n = (y * w + x + 1) * 4;
        else if (op(x, y - 1)) n = ((y - 1) * w + x) * 4;
        if (n < 0) continue;
        const i = (y * w + x) * 4;
        this.data[i] = src[n] * strength * 0.8 + 10;
        this.data[i + 1] = src[n + 1] * strength * 0.8 + 8;
        this.data[i + 2] = src[n + 2] * strength + 24;
        this.data[i + 3] = 255;
      }
  }

  /** Assombrit les pixels opaques bordant le vide en bas/droite (volume). */
  innerShade(amount = 0.18): void {
    const src = new Uint8ClampedArray(this.data);
    const w = this.w;
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (src[i + 3] < 128) continue;
        const below = y + 1 < this.h ? src[((y + 1) * w + x) * 4 + 3] : 0;
        const right = x + 1 < w ? src[(y * w + x + 1) * 4 + 3] : 0;
        if (below < 128 || right < 128) for (let k = 0; k < 3; k++) this.data[i + k] = src[i + k] * (1 - amount);
      }
  }

  toCanvas(): HTMLCanvasElement {
    const [c, g] = makeCanvas(this.w, this.h);
    g.putImageData(new ImageData(new Uint8ClampedArray(this.data), this.w, this.h), 0, 0);
    return c;
  }

  /** Dessine un autre peintre (ou un sous-rectangle) par-dessus, avec miroir optionnel. */
  blit(src: Painter, dx: number, dy: number, flipX = false): void {
    for (let y = 0; y < src.h; y++)
      for (let x = 0; x < src.w; x++) {
        const i = (y * src.w + x) * 4;
        const a = src.data[i + 3];
        if (!a) continue;
        const tx = flipX ? dx + src.w - 1 - x : dx + x;
        this.set(tx, dy + y, [src.data[i], src.data[i + 1], src.data[i + 2]], a);
      }
  }
}
