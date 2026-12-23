// Petite scène d'arrivée d'Iris : le dialogue avec Gaspard, une réplique à la fois,
// en bas de l'écran. Non bloquante pour la simulation, sautable (« Passer », Échap),
// avance au toucher, et s'efface seule après la dernière réplique.
//
// MODE D'EMPLOI (branchement)
//   const scene = new IrisIntro(document.body);
//   scene.play(ARRIVAL, () => { … });   // après le Pot-au-feu Suprême, une seule fois
// Sert aussi aux autres dialogues (BOSS_TALKS, VICTORY_TALKS…).

import './iris.css';
import { ARRIVAL, type Talk } from '../content/lines-iris';
import { PORTRAIT_GASPARD, PORTRAIT_IRIS } from './iris-icons';

export class IrisIntro {
  private el: HTMLElement;
  private talk: Talk = [];
  private i = 0;
  private timer = 0;
  private done: (() => void) | null = null;

  constructor(host: HTMLElement) {
    this.el = document.createElement('div');
    this.el.className = 'ir-intro';
    this.el.hidden = true;
    host.appendChild(this.el);
    this.el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('[data-skip]')) this.stop();
      else this.next();
    });
  }

  get playing(): boolean {
    return !this.el.hidden;
  }

  play(talk: Talk = ARRIVAL, onDone?: () => void): void {
    this.stop();
    this.talk = talk;
    this.done = onDone ?? null;
    this.i = -1;
    this.el.hidden = false;
    window.addEventListener('keydown', this.onKey, true);
    this.next();
  }

  stop(): void {
    window.clearTimeout(this.timer);
    window.removeEventListener('keydown', this.onKey, true);
    if (this.el.hidden) return;
    this.el.hidden = true;
    const done = this.done;
    this.done = null;
    done?.();
  }

  /** Coupe le dialogue sans le compter comme vu. */
  cancel(): void {
    this.done = null;
    this.stop();
  }

  dispose(): void {
    this.cancel();
    this.el.remove();
  }

  private onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') this.stop();
    else if (!e.repeat) this.next();
  };

  private next(): void {
    window.clearTimeout(this.timer);
    const say = this.talk[++this.i];
    if (!say) {
      this.stop();
      return;
    }
    const iris = say.who === 'iris';
    this.el.innerHTML =
      `<div class="ir-say ${say.who}"><div class="ir-face">${iris ? PORTRAIT_IRIS : PORTRAIT_GASPARD}</div>` +
      `<div class="ir-words" role="status"><b>${iris ? 'Iris « Ravigote »' : 'Gaspard'}</b><p>${say.text}</p></div>` +
      `<button type="button" class="ir-btn" data-skip>Passer <small>${this.i + 1}/${this.talk.length}</small></button></div>`;
    // Le temps de lire : au moins 2,4 s.
    this.timer = window.setTimeout(() => this.next(), Math.max(2400, 1100 + say.text.length * 55));
  }
}
