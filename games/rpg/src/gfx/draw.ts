/** Primitives de dessin d'interface : fenêtres façon consoles 32 bits. */

export const PAL = {
  ink: '#0a0b1e',
  text: '#f2f4ff',
  dim: '#8c93b8',
  gold: '#ffd27a',
  lantern: '#ffb347',
  mist: '#bcd0ff',
  danger: '#ff6b7a',
  ok: '#8ef0b0',
  winTop: '#2a3c94',
  winBot: '#0d1440',
  winEdge: '#dfe8ff',
  winShade: '#6f86d6',
};

const gradCache = new Map<string, CanvasGradient>();

/**
 * Fenêtre à dégradé bleu, double liseré clair/sombre et coins arrondis,
 * légèrement translucide.
 */
export function drawWindow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha = 0.94): void {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  const key = `${y}:${h}`;
  let grad = gradCache.get(key);
  if (!grad) {
    grad = ctx.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, PAL.winTop);
    grad.addColorStop(1, PAL.winBot);
    if (gradCache.size > 64) gradCache.clear();
    gradCache.set(key, grad);
  }
  const prev = ctx.globalAlpha;
  // Ombre portée
  ctx.globalAlpha = prev * 0.45;
  ctx.fillStyle = '#000';
  ctx.fillRect(x + 3, y + 3, w, h);
  ctx.globalAlpha = prev * alpha;
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
  ctx.globalAlpha = prev;
  // Liseré extérieur sombre
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(x + 2, y, w - 4, 1);
  ctx.fillRect(x + 2, y + h - 1, w - 4, 1);
  ctx.fillRect(x, y + 2, 1, h - 4);
  ctx.fillRect(x + w - 1, y + 2, 1, h - 4);
  ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillRect(x + w - 2, y + 1, 1, 1);
  ctx.fillRect(x + 1, y + h - 2, 1, 1);
  ctx.fillRect(x + w - 2, y + h - 2, 1, 1);
  // Liseré clair
  ctx.fillStyle = PAL.winEdge;
  ctx.fillRect(x + 2, y + 1, w - 4, 1);
  ctx.fillRect(x + 1, y + 2, 1, h - 4);
  ctx.fillStyle = PAL.winShade;
  ctx.fillRect(x + 2, y + h - 2, w - 4, 1);
  ctx.fillRect(x + w - 2, y + 2, 1, h - 4);
  // Reflet interne
  ctx.globalAlpha = prev * 0.18;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 3, y + 3, w - 6, 1);
  ctx.globalAlpha = prev;
}

/** Curseur de sélection animé (main en forme de flamme de lanterne). */
export function drawCursor(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, s = 1): void {
  const bob = Math.round(Math.sin(t * 8) * 1.5) * s;
  const px = (dx: number, dy: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + bob + dx * s, y + dy * s, s, s);
  };
  const rows = ['..o..', '.oyo.', 'oyWyo', '.oyo.', '..o..'];
  const colors: Record<string, string> = { o: '#c2541b', y: PAL.lantern, W: '#fff6d8' };
  rows.forEach((r, dy) => {
    for (let dx = 0; dx < r.length; dx++) if (r[dx] !== '.') px(dx, dy, colors[r[dx]]);
  });
}

export function rectContains(r: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }): boolean {
  return p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
}
