// Mini-carte : plan du quartier dessiné une fois (routes, îlots, parking, place),
// puis affiché à chaque image centré sur la voiture et tourné dans son sens de
// marche (l'avant de la voiture est toujours en haut).

import type { CityLayout } from '../sim/city';

const SCALE = 0.6; // pixels de plan par mètre

export interface MinimapOverlay {
  route: { x: number[]; z: number[]; loop: boolean; color: string } | null;
  dots: { x: number; z: number; color: string; r: number }[];
}

export class Minimap {
  private readonly plan: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly ox: number;
  private readonly oz: number;
  private size = 0;

  constructor(private readonly canvas: HTMLCanvasElement, city: CityLayout) {
    this.ctx = canvas.getContext('2d')!;
    const margin = 60;
    const { bounds } = city;
    this.ox = bounds.x0 - margin;
    this.oz = bounds.z1 + margin; // le nord en haut
    const w = Math.ceil((bounds.x1 - bounds.x0 + 2 * margin) * SCALE);
    const h = Math.ceil((bounds.z1 - bounds.z0 + 2 * margin) * SCALE);
    this.plan = document.createElement('canvas');
    this.plan.width = w;
    this.plan.height = h;
    const g = this.plan.getContext('2d')!;
    const X = (x: number) => (x - this.ox) * SCALE;
    const Y = (z: number) => (this.oz - z) * SCALE;
    g.fillStyle = '#1b1d2e';
    g.fillRect(0, 0, w, h);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // Chaussées : chaque route tracée à sa largeur, les grands axes plus clairs,
    // la Voie Express (surélevée) par-dessus, en orange.
    for (const pass of [0, 1, 2]) {
      for (const r of city.roads) {
        const big = r.kind === 'boulevard' || r.kind === 'avenue';
        const layer = r.kind === 'highway' ? 2 : big ? 1 : 0;
        if (layer !== pass) continue;
        const path = () => {
          g.beginPath();
          r.points.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.z)) : g.moveTo(X(p.x), Y(p.z))));
          if (r.closed) g.closePath();
        };
        if (layer === 2) {
          g.strokeStyle = '#0d0e18';
          g.lineWidth = (r.width + 6) * SCALE;
          path();
          g.stroke();
        }
        g.strokeStyle = layer === 2 ? '#d98a3a' : big ? '#7a809c' : '#5b6079';
        g.lineWidth = r.width * SCALE;
        path();
        g.stroke();
      }
    }
    g.fillStyle = '#6a7090';
    for (const j of city.junctions) {
      g.beginPath();
      g.arc(X(j.x), Y(j.z), j.r * SCALE, 0, Math.PI * 2);
      g.fill();
    }
    for (const p of city.pads) {
      g.fillStyle = p.kind === 'drift' ? '#3a3f58' : p.kind === 'belvedere' ? '#4a4060' : '#24402f';
      g.beginPath();
      g.arc(X(p.x), Y(p.z), p.r * SCALE, 0, Math.PI * 2);
      g.fill();
      if (p.kind === 'drift' || p.kind === 'belvedere') {
        g.fillStyle = p.kind === 'drift' ? '#38e8ff' : '#ffcc33';
        g.font = '900 16px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.kind === 'drift' ? 'D' : 'B', X(p.x), Y(p.z));
      }
    }
    this.resize();
  }

  resize(): void {
    const css = this.canvas.clientWidth || 160;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.size = Math.round(css * dpr);
    this.canvas.width = this.canvas.height = this.size;
  }

  draw(x: number, z: number, heading: number, overlay?: MinimapOverlay): void {
    const g = this.ctx, s = this.size;
    if (!s) return;
    const zoom = s / 160; // 160 px CSS ~ 270 m de diamètre
    g.clearRect(0, 0, s, s);
    g.save();
    g.beginPath();
    g.arc(s / 2, s / 2, s / 2 - 1, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = '#0d0e18';
    g.fillRect(0, 0, s, s);
    g.translate(s / 2, s / 2);
    g.rotate(-heading);
    g.scale(zoom, zoom);
    g.drawImage(this.plan, -(x - this.ox) * SCALE, -(this.oz - z) * SCALE);
    if (overlay) {
      const X = (px: number) => (px - x) * SCALE, Y = (pz: number) => (z - pz) * SCALE;
      const r = overlay.route;
      if (r) {
        g.strokeStyle = r.color;
        g.globalAlpha = 0.85;
        g.lineWidth = 5;
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i < r.x.length; i += 2) (i ? g.lineTo(X(r.x[i]), Y(r.z[i])) : g.moveTo(X(r.x[i]), Y(r.z[i])));
        if (r.loop) g.closePath();
        else g.lineTo(X(r.x[r.x.length - 1]), Y(r.z[r.z.length - 1]));
        g.stroke();
        g.globalAlpha = 1;
      }
      for (const d of overlay.dots) {
        const dx = X(d.x), dy = Y(d.z);
        if (dx * dx + dy * dy > 200 * 200) continue;
        g.fillStyle = d.color;
        g.beginPath();
        g.arc(dx, dy, d.r / zoom * (s / 160), 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    // Flèche du joueur (toujours vers le haut).
    g.save();
    g.translate(s / 2, s / 2);
    g.scale(s / 160, s / 160);
    g.fillStyle = '#ff3d7f';
    g.strokeStyle = '#fff';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7);
    g.closePath();
    g.fill();
    g.stroke();
    g.restore();
    // Repère du nord sur le bord.
    const r = s / 2 - 10 * (s / 160);
    g.fillStyle = '#ffcc33';
    g.font = `900 ${Math.round(11 * (s / 160))}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('N', s / 2 - Math.sin(heading) * r, s / 2 - Math.cos(heading) * r);
  }
}
