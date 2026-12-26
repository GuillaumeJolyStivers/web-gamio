// Lisibilité de la mêlée, surtout sur petit écran : chiffres décalés quand ils se
// superposent et plafonnés, petits chiffres pour les dégâts d'Iris, et bulles de
// réplique posées au-dessus des têtes (jamais sur un visage ni collées au bord).

import type { Scene } from '@babylonjs/core/scene';
import type { Camera } from '@babylonjs/core/Cameras/camera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Fx, type NumKind } from '../ui/fx';
import { coin, estTel, libre } from '../ui/tel';

interface Affiche {
  el: HTMLElement;
  x: number;
  y: number;
  at: number;
  /** Peut céder sa place (dégâts ordinaires). */
  petit: boolean;
}

/** Téléphone, en portrait ou en paysage. */
export const ecranEtroit = (): boolean => window.innerWidth < 600 || window.innerHeight < 500;

export class FxLisible extends Fx {
  private affiches: Affiche[] = [];
  private derniere: (() => Vector3) | null = null;
  /** Têtes à ne pas couvrir (fournies par le combat). */
  visages: () => Vector3[] = () => [];

  constructor(private calque: HTMLElement, scene: Scene, camera: Camera, private toile: HTMLCanvasElement) {
    super(calque, scene, camera, toile);
  }

  override number(pos: Vector3, text: string, kind: NumKind, color?: string, petit = false): void {
    const now = performance.now();
    this.affiches = this.affiches.filter((a) => a.el.isConnected);
    const etroit = ecranEtroit();
    const cede = petit || kind === 'dmg' || kind === 'guard' || kind === 'miss';
    if (this.affiches.length >= (etroit ? 9 : 16)) {
      const i = this.affiches.findIndex((a) => a.petit);
      // Plein : un ancien chiffre ordinaire s'efface ; sinon le nouveau petit n'apparaît pas.
      if (i >= 0) this.affiches.splice(i, 1)[0].el.style.display = 'none';
      else if (cede) return;
    }
    const at = pos.clone();
    let s = this.project(at);
    const dx = etroit ? 42 : 54;
    for (let k = 0; s && k < 5; k++) {
      const p = s;
      if (!this.affiches.some((a) => now - a.at < 450 && Math.abs(a.x - p.x) < dx && Math.abs(a.y - p.y) < 17)) break;
      at.y += 0.3;
      s = this.project(at);
    }
    super.number(at, text, kind, color);
    const el = this.calque.lastElementChild as HTMLElement;
    if (petit) el.style.fontSize = etroit ? '11px' : '13px';
    else if (etroit && (kind === 'dmg' || kind === 'guard')) el.style.fontSize = '13px';
    if (s) this.affiches.push({ el, x: s.x, y: s.y, at: now, petit: cede });
  }

  /** Téléphone : les chiffres restent dans la place libre du combat. */
  protected override borner(x: number, y: number): [number, number] {
    if (!estTel()) return [x, y];
    return [Math.max(libre.x0 + 30, Math.min(libre.x1 - 30, x)), Math.max(libre.y0 + 10, Math.min(libre.y1 - 8, y))];
  }

  override say(text: string, at: () => Vector3, dur?: number): void {
    this.derniere = at;
    super.say(text, at, dur);
    this.placer();
  }

  override update(dt: number, speed = 1): void {
    super.update(dt, speed);
    this.placer();
  }

  /** La bulle : au-dessus de toutes les têtes, pointe vers celui qui parle, dans l'écran. */
  private placer(): void {
    const el = this.calque.querySelector<HTMLElement>(':scope > .bubble');
    if (!el || el.hidden || !this.derniere) return;
    const s = this.project(this.derniere());
    if (!s) return;
    let haut = s.y;
    for (const v of this.visages()) {
      const p = this.project(v.add(new Vector3(0, 0.45, 0)));
      if (p) haut = Math.min(haut, p.y);
    }
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const tel = estTel();
    const x = Math.max(tel ? libre.x0 + 6 : 12, Math.min((tel ? libre.x1 : this.toile.clientWidth) - w - (tel ? 6 : 12), s.x - w * 0.3));
    const y = Math.max(tel ? libre.y0 + 4 : 8, haut - h - 10);
    // Jamais sur le bouton du coin : la bulle glisse à sa gauche.
    const xx = tel && y < coin.y1 && x + w > coin.x0 - 4 ? Math.max(libre.x0 + 6, coin.x0 - w - 6) : x;
    const t = tel ? coin.annonce : null;
    const yy = t && xx < t.right && xx + w > t.left && y < t.bottom && y + h > t.top ? t.bottom + 4 : y;
    // Ordinateur : le ticket et les boutons de gauche passent devant la scène, la bulle glisse à leur droite.
    let libreX = xx;
    if (!tel) {
      for (const n of document.querySelectorAll('#hud .ticket, #hud .left-col > *, #hud .bossbar')) {
        const r = n.getBoundingClientRect();
        if (r.width && libreX < r.right && libreX + w > r.left && yy < r.bottom && yy + h > r.top) libreX = r.right + 8;
      }
    }
    el.style.transform = `translate(${libreX}px, ${yy}px)`;
  }
}
