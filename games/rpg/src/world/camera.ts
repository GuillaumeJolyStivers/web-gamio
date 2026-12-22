/**
 * Caméra 2D : zone morte, anticipation dans le sens de la marche, lissage
 * exponentiel, bornage à la carte, secousse par « trauma » et interpolation de rendu.
 */
export class Camera {
  x = 0;
  y = 0;
  private px = 0;
  private py = 0;
  /** Décalage d'anticipation lissé. */
  private lookX = 0;
  private lookY = 0;
  private trauma = 0;
  private shakeT = 0;
  /** Taille de la vue (pixels internes). */
  vw = 640;
  vh = 360;
  /** Bornes du monde. */
  bw = 640;
  bh = 360;
  deadzone = { w: 0.1, h: 0.08 };
  lookahead = 28;
  stiffness = 7;

  setView(w: number, h: number): void {
    this.vw = w;
    this.vh = h;
  }

  setBounds(w: number, h: number): void {
    this.bw = w;
    this.bh = h;
  }

  private clamp(v: number, size: number, view: number): number {
    if (size <= view) return (size - view) / 2;
    return Math.max(0, Math.min(size - view, v));
  }

  /** Recentre immédiatement (changement de zone, chargement). */
  snap(tx: number, ty: number): void {
    this.lookX = this.lookY = 0;
    this.x = this.px = this.clamp(tx - this.vw / 2, this.bw, this.vw);
    this.y = this.py = this.clamp(ty - this.vh / 2, this.bh, this.vh);
  }

  /** Ajoute du trauma (0..1) : la secousse vaut trauma². */
  shake(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  update(dt: number, tx: number, ty: number, dirX: number, dirY: number): void {
    this.px = this.x;
    this.py = this.y;
    const k = 1 - Math.exp(-dt * 2.5);
    this.lookX += (dirX * this.lookahead - this.lookX) * k;
    this.lookY += (dirY * this.lookahead * 0.6 - this.lookY) * k;
    const cx = tx + this.lookX - this.vw / 2;
    const cy = ty + this.lookY - this.vh / 2;
    const dzW = this.vw * this.deadzone.w;
    const dzH = this.vh * this.deadzone.h;
    let gx = this.x;
    let gy = this.y;
    if (cx < gx - dzW) gx = cx + dzW;
    if (cx > gx + dzW) gx = cx - dzW;
    if (cy < gy - dzH) gy = cy + dzH;
    if (cy > gy + dzH) gy = cy - dzH;
    const s = 1 - Math.exp(-dt * this.stiffness);
    this.x = this.clamp(this.x + (gx - this.x) * s, this.bw, this.vw);
    this.y = this.clamp(this.y + (gy - this.y) * s, this.bh, this.vh);
    this.trauma = Math.max(0, this.trauma - dt * 1.4);
    this.shakeT += dt;
  }

  /** Position de rendu interpolée, arrondie au pixel, secousse comprise. */
  view(alpha: number): { x: number; y: number } {
    let x = this.px + (this.x - this.px) * alpha;
    let y = this.py + (this.y - this.py) * alpha;
    if (this.trauma > 0) {
      const a = this.trauma * this.trauma * 6;
      x += Math.sin(this.shakeT * 53.1) * a;
      y += Math.sin(this.shakeT * 47.7 + 1.3) * a;
    }
    return { x: Math.round(x), y: Math.round(y) };
  }
}
