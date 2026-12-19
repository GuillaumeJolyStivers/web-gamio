// Mini-carte : plan du quartier dessiné une fois (routes, îlots, parking, place),
// puis affiché à chaque image centré sur la voiture et tourné dans son sens de
// marche (l'avant de la voiture est toujours en haut).

import type { CityLayout } from '../sim/city';

const SCALE = 0.6; // pixels de plan par mètre

export class Minimap {
  private readonly plan: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly ox: number;
  private readonly oz: number;
  private size = 0;

  constructor(private readonly canvas: HTMLCanvasElement, city: CityLayout) {
    this.ctx = canvas.getContext('2d')!;
    const margin = 40;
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
    // Fond : immeubles.
    g.fillStyle = '#1b1d2e';
    g.fillRect(0, 0, w, h);
    // Chaussées.
    g.fillStyle = '#5b6079';
    g.fillRect(X(bounds.x0), Y(bounds.z1), (bounds.x1 - bounds.x0) * SCALE, (bounds.z1 - bounds.z0) * SCALE);
    for (const b of city.blocks) {
      g.fillStyle = b.kind === 'parking' ? '#3a3f58' : b.kind === 'plaza' ? '#24402f' : '#1b1d2e';
      g.fillRect(X(b.x0), Y(b.z1), (b.x1 - b.x0) * SCALE, (b.z1 - b.z0) * SCALE);
      if (b.kind === 'parking') {
        g.fillStyle = '#38e8ff';
        g.font = '900 16px system-ui, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('P', X((b.x0 + b.x1) / 2), Y((b.z0 + b.z1) / 2));
      }
    }
    // Avenues plus claires.
    g.fillStyle = '#7a809c';
    for (const l of city.xLines) if (l.avenue) g.fillRect(X(l.pos - l.width / 2), Y(bounds.z1), l.width * SCALE, (bounds.z1 - bounds.z0) * SCALE);
    for (const l of city.zLines) if (l.avenue) g.fillRect(X(bounds.x0), Y(l.pos + l.width / 2), (bounds.x1 - bounds.x0) * SCALE, l.width * SCALE);
    this.resize();
  }

  resize(): void {
    const css = this.canvas.clientWidth || 160;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.size = Math.round(css * dpr);
    this.canvas.width = this.canvas.height = this.size;
  }

  draw(x: number, z: number, heading: number): void {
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
