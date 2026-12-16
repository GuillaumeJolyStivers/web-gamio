import type { MetaSave } from '../core/save';
import { saveMeta } from '../core/save';
import { audio } from '../core/audio';
import { tr } from '../core/i18n';

// Tutoriel contextuel : chaque conseil n'apparaît qu'une fois (mémorisé dans la sauvegarde).

export class Tutorial {
  private el: HTMLDivElement;
  private queue: string[] = [];
  private t = 0;
  touch = false;

  constructor(private meta: MetaSave, root: HTMLElement) {
    this.el = document.createElement('div');
    this.el.id = 'hint';
    root.appendChild(this.el);
  }

  /** Affiche un conseil s'il n'a jamais été vu. */
  hint(id: string, desktop: string, touch = desktop) {
    if (this.meta.tutorial[id]) return;
    this.meta.tutorial[id] = true;
    saveMeta(this.meta);
    this.queue.push(this.touch ? touch : desktop);
  }

  update(dt: number) {
    if (this.t > 0) {
      this.t -= dt;
      if (this.t <= 0) this.el.classList.remove('show');
      return;
    }
    const next = this.queue.shift();
    if (!next) return;
    this.el.innerHTML = `<span class="ht">${tr('Conseil')}</span>${next}`;
    this.el.classList.add('show');
    this.t = 6.5;
    audio.play('hint');
  }

  clear() {
    this.queue = [];
    this.t = 0;
    this.el.classList.remove('show');
  }
}
