// Compteur d'images : FPS, ou détail (temps d'image, 1 % le plus lent, résolution,
// appels de dessin, triangles). Mesuré sur les images réellement dessinées, à
// l'horloge : la vitesse ×2 ne le trompe pas. Rafraîchi trois fois par seconde.

import type { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import type { Compteur } from '../render/graphics-reglages';

const PERIODE = 330;
/** Images gardées pour le « 1 % le plus lent » (environ 10 s à 60 images/s). */
const HISTOIRE = 600;

export class CompteurImages {
  private el = document.createElement('div');
  private quoi: Compteur = 'aucun';
  private durees = new Float32Array(HISTOIRE);
  private tri = new Float32Array(HISTOIRE);
  private n = 0;
  private i = 0;
  private precedente = 0;
  private debutPeriode = 0;
  private images = 0;
  private somme = 0;
  private veille = 0;

  constructor(
    private engine: Engine,
    private scene: Scene,
  ) {
    this.el.className = 'fps';
    this.el.hidden = true;
    this.el.setAttribute('aria-hidden', 'true');
    document.body.appendChild(this.el);
  }

  mode(quoi: Compteur): void {
    if (quoi === this.quoi) return;
    this.quoi = quoi;
    this.el.dataset.mode = quoi;
    this.el.hidden = true;
    this.n = this.i = this.images = this.somme = 0;
    this.precedente = 0;
    window.clearInterval(this.veille);
    // Carte ou scène de passage : plus d'image dessinée, le compteur s'efface.
    if (quoi !== 'aucun') this.veille = window.setInterval(() => (this.el.hidden ||= performance.now() - this.precedente > 700), 500);
    if (quoi !== 'aucun' && performance.now() - this.precedente > 700) this.el.hidden = true;
  }

  private get appels(): { current: number; fetchNewFrame: () => void } {
    return (this.engine as unknown as { _drawCalls: { current: number; fetchNewFrame: () => void } })._drawCalls;
  }

  debut(): void {
    if (this.quoi === 'detail') this.appels.fetchNewFrame();
  }

  fin(): void {
    if (this.quoi === 'aucun') return;
    const t = performance.now();
    const d = t - this.precedente;
    // Reprise après une coupure (carte, onglet caché) : pas une image lente.
    if (!this.precedente || d > 1000) {
      this.precedente = this.debutPeriode = t;
      this.images = this.somme = 0;
      return;
    }
    this.precedente = t;
    this.durees[this.i] = d;
    this.i = (this.i + 1) % HISTOIRE;
    if (this.n < HISTOIRE) this.n++;
    this.images++;
    this.somme += d;
    if (t - this.debutPeriode < PERIODE) return;
    this.debutPeriode = t;
    this.ecrire(this.somme / this.images);
    this.images = this.somme = 0;
  }

  private ecrire(moyenne: number): void {
    const fr = (v: number, p = 1) => v.toFixed(p).replace('.', ',');
    let texte = `${Math.round(1000 / moyenne)} FPS`;
    if (this.quoi === 'detail') {
      const tri = this.tri.subarray(0, this.n);
      tri.set(this.durees.subarray(0, this.n));
      tri.sort();
      const k = Math.max(1, Math.round(this.n / 100));
      let lent = 0;
      for (let j = this.n - k; j < this.n; j++) lent += tri[j];
      const triangles = this.scene.getActiveIndices() / 3;
      const res = `${this.engine.getRenderWidth()}×${this.engine.getRenderHeight()}`;
      const appels = this.appels.current;
      // En portrait, la place est comptée (320 px de large) : libellés courts.
      texte += window.matchMedia('(max-width: 600px)').matches
        ? ` · ${fr(moyenne, 0)} ms\n1 % : ${fr(lent / k, 0)} ms\n${res}\n${appels} ap. ${fr(triangles / 1000, 0)}k tri`
        : ` · ${fr(moyenne)} ms\n1 % lent ${fr(lent / k)} ms\n${res}\n${appels} appels · ${fr(triangles / 1000)}k tri.`;
    }
    this.el.textContent = texte;
    this.el.hidden = false;
  }
}
