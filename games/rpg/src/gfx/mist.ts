/**
 * Fond d'ambiance de l'écran titre : ciel nocturne, étoiles, îles en silhouette,
 * lanterne lointaine et bancs de brume en parallaxe. Tout est généré en code.
 */

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Star {
  x: number;
  y: number;
  p: number;
  b: number;
}

export class MistBackdrop {
  private stars: Star[] = [];
  private sky: HTMLCanvasElement | null = null;
  private skyKey = '';
  private islands: HTMLCanvasElement | null = null;

  constructor() {
    const r = rng(7);
    for (let i = 0; i < 140; i++) this.stars.push({ x: r(), y: r() * 0.62, p: r() * Math.PI * 2, b: 0.3 + r() * 0.7 });
  }

  private buildSky(w: number, h: number): void {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d')!;
    // Dégradé en bandes (look 32 bits, pas de dégradé lisse)
    const bands = ['#05061a', '#080b26', '#0c1033', '#121741', '#1a1f50', '#242a5e', '#30346a', '#3d3f73'];
    const bh = Math.ceil((h * 0.78) / bands.length);
    bands.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect(0, i * bh, w, bh + 1);
      // tramage entre deux bandes
      if (i > 0) {
        g.fillStyle = bands[i - 1];
        for (let x = (i % 2); x < w; x += 2) g.fillRect(x, i * bh, 1, 1);
        for (let x = ((i + 1) % 2); x < w; x += 4) g.fillRect(x, i * bh + 2, 1, 1);
      }
    });
    g.fillStyle = '#3d3f73';
    g.fillRect(0, bands.length * bh, w, h);
    this.sky = c;

    // Îles en silhouette
    const isl = document.createElement('canvas');
    isl.width = w;
    isl.height = h;
    const ig = isl.getContext('2d')!;
    const r = rng(42);
    const horizon = Math.round(h * 0.7);
    const drawIsland = (cx: number, width: number, height: number, col: string) => {
      ig.fillStyle = col;
      for (let x = -width / 2; x < width / 2; x++) {
        const t = x / (width / 2);
        const top = Math.round(height * Math.pow(1 - t * t, 0.6) + Math.sin(x * 0.31) * 2 + Math.sin(x * 0.09) * 3);
        ig.fillRect(Math.round(cx + x), horizon - top, 1, top + 4);
      }
    };
    drawIsland(w * 0.18, w * 0.32, h * 0.12, '#151a3c');
    drawIsland(w * 0.82, w * 0.4, h * 0.16, '#151a3c');
    drawIsland(w * 0.55, w * 0.22, h * 0.22, '#0e1230');
    // Arbres pointus sur l'île centrale
    ig.fillStyle = '#0e1230';
    for (let i = 0; i < 9; i++) {
      const tx = Math.round(w * 0.47 + r() * w * 0.16);
      const th = 8 + Math.round(r() * 10);
      const base = horizon - Math.round(h * 0.22 * 0.8);
      for (let y = 0; y < th; y++) {
        const half = Math.round((y / th) * 4);
        ig.fillRect(tx - half, base - th + y, half * 2 + 1, 1);
      }
    }
    // Tour de la lanterne
    const lx = Math.round(w * 0.56);
    const ly = horizon - Math.round(h * 0.22) - 22;
    ig.fillStyle = '#0a0d26';
    ig.fillRect(lx - 3, ly, 6, 26);
    ig.fillRect(lx - 5, ly - 2, 10, 3);
    ig.fillRect(lx - 2, ly - 8, 4, 6);
    // Eau
    ig.fillStyle = '#0b0f2c';
    ig.fillRect(0, horizon, w, h - horizon);
    this.islands = isl;
  }

  render(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const key = `${w}x${h}`;
    if (key !== this.skyKey) {
      this.buildSky(w, h);
      this.skyKey = key;
    }
    ctx.drawImage(this.sky!, 0, 0);
    // Étoiles scintillantes
    for (const s of this.stars) {
      const a = s.b * (0.55 + 0.45 * Math.sin(t * 1.7 + s.p));
      ctx.globalAlpha = a;
      ctx.fillStyle = a > 0.75 ? '#ffffff' : '#9fb3ff';
      ctx.fillRect(Math.round(s.x * w), Math.round(s.y * h), 1, 1);
    }
    ctx.globalAlpha = 1;

    // Halo de la lanterne
    const horizon = Math.round(h * 0.7);
    const lx = Math.round(w * 0.56);
    const ly = horizon - Math.round(h * 0.22) - 27;
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 7.1);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 5; i >= 1; i--) {
      ctx.globalAlpha = 0.06 * pulse;
      ctx.fillStyle = '#ff9a3c';
      const r = i * 9 * pulse;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.drawImage(this.islands!, 0, 0);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(lx - 1, ly - 1, 3, 3);

    // Reflet de la lanterne dans l'eau
    for (let y = horizon + 2; y < h; y += 3) {
      const k = (y - horizon) / (h - horizon);
      const wob = Math.round(Math.sin(t * 3 + y * 0.4) * (2 + k * 6));
      ctx.globalAlpha = 0.35 * (1 - k) * pulse;
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(lx - 2 - Math.round(k * 4) + wob, y, 4 + Math.round(k * 8), 1);
    }
    ctx.globalAlpha = 1;

    // Bancs de brume en parallaxe (trois couches)
    const layers = [
      { y: 0.6, amp: 8, speed: 6, alpha: 0.16, col: '#8fa4e8', thick: 22 },
      { y: 0.74, amp: 10, speed: 11, alpha: 0.2, col: '#a9b9f0', thick: 28 },
      { y: 0.88, amp: 12, speed: 18, alpha: 0.26, col: '#c3cff7', thick: 36 },
    ];
    for (const L of layers) {
      ctx.fillStyle = L.col;
      const base = h * L.y;
      for (let x = 0; x < w; x += 2) {
        const xx = x + t * L.speed;
        const top = base + Math.sin(xx * 0.013) * L.amp + Math.sin(xx * 0.041 + 1.3) * L.amp * 0.4;
        const thick = L.thick * (0.7 + 0.3 * Math.sin(xx * 0.021 + 2));
        // trois strates de densité pour un dégradé tramé
        ctx.globalAlpha = L.alpha * 0.5;
        ctx.fillRect(x, Math.round(top - 4), 2, Math.round(thick + 8));
        ctx.globalAlpha = L.alpha;
        ctx.fillRect(x, Math.round(top), 2, Math.round(thick));
      }
    }
    ctx.globalAlpha = 1;
  }
}
