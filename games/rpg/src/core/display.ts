import { BASE_SHORT } from '../config';

/**
 * Canvas en basse résolution mis à l'échelle par un facteur entier (pixels nets).
 * La résolution interne s'adapte à la fenêtre : le côté court vaut ~360 px internes,
 * le côté long suit le format de l'écran (paysage comme portrait).
 */
export class Display {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  /** Taille interne (pixels du jeu). */
  w = 640;
  h = 360;
  /** Pixels physiques par pixel interne. */
  scale = 1;
  /** Facteur d'agrandissement de l'interface (texte lisible sur mobile). */
  ui = 1;
  private listeners: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D indisponible');
    this.ctx = ctx;
    this.resize();
    addEventListener('resize', () => this.resize());
    // Les barres d'adresse mobiles changent la hauteur sans toujours émettre resize.
    window.visualViewport?.addEventListener('resize', () => this.resize());
  }

  onResize(fn: () => void): void {
    this.listeners.push(fn);
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const vw = window.visualViewport?.width ?? innerWidth;
    const vh = window.visualViewport?.height ?? innerHeight;
    const pw = Math.max(1, Math.floor(vw * dpr));
    const ph = Math.max(1, Math.floor(vh * dpr));
    const scale = Math.max(1, Math.floor(Math.min(pw, ph) / BASE_SHORT));
    // Limite le côté long pour ne pas révéler une carte entière sur les écrans très larges.
    const w = Math.min(Math.floor(pw / scale), 960);
    const h = Math.min(Math.floor(ph / scale), 960);
    this.scale = scale;
    this.w = w;
    this.h = h;
    // Texte : au moins ~12 px CSS de hauteur pour une glyphe de 7 px.
    this.ui = Math.max(1, Math.ceil((12 * dpr) / (7 * scale)));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.canvas.style.width = `${(w * scale) / dpr}px`;
    this.canvas.style.height = `${(h * scale) / dpr}px`;
    this.ctx.imageSmoothingEnabled = false;
    for (const fn of this.listeners) fn();
  }

  /** Convertit des coordonnées client (CSS) en pixels internes. */
  toInternal(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * this.w,
      y: ((clientY - r.top) / r.height) * this.h,
    };
  }
}
