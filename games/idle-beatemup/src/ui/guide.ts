// Carte de présentation de Gaspard (non bloquante) et mise en évidence de l'élément
// dont il parle.

import { CARD_SECONDS, type Guide, type StepId } from '../game/guide';

/** Élément mis en évidence par chaque présentation. */
const TARGETS: Record<StepId, string> = {
  bienvenue: '.heropanel',
  boutique: '#shop',
  capacites: '#abilities',
  avancer: '#advanceBtn',
  vitesse: '#speedBtn',
  chaine: '.tab[data-tab="combo"]',
  cuisine: '.tab[data-tab="combo"]',
  maitrise: '.tab[data-tab="combo"]',
  equipement: '.tab[data-tab="gear"]',
  etoiles: '#starsBtn',
  regles: '.tab[data-tab="combo"]',
  vestiaire: '#wardrobeBtn',
  maree: '#hudStage',
  carapace: '.heropanel',
  encre: '.heropanel',
  nouilles: '.heropanel',
  iris: '.heropanel',
  sauces: '.tab[data-tab="combo"]',
  reactions: '.tab[data-tab="combo"]',
  irisCapacites: '#irisAbilities',
  tournee: '#starsBtn',
};

export class GuideCard {
  private title: HTMLElement;
  private line: HTMLElement;
  private todo: HTMLElement;
  private time: HTMLElement;
  private target: HTMLElement | null = null;
  private shown: StepId | null = null;

  constructor(
    private root: HTMLElement,
    private guide: Guide,
    onPress: () => void,
  ) {
    this.title = root.querySelector('.g-title')!;
    this.line = root.querySelector('.g-line')!;
    this.todo = root.querySelector('.g-todo')!;
    this.time = root.querySelector('.g-time')!;
    root.querySelector('.g-ok')!.addEventListener('click', () => {
      onPress();
      guide.dismiss();
    });
    root.querySelector('.g-skip')!.addEventListener('click', () => {
      onPress();
      guide.skipAll();
    });
    // Toucher l'élément montré vaut « compris ».
    document.addEventListener('click', (e) => {
      if (this.target && this.shown !== 'bienvenue' && this.target.contains(e.target as Node)) queueMicrotask(() => guide.dismiss());
    }, true);
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  sync(): void {
    const step = this.guide.current;
    if ((step?.id ?? null) === this.shown) return;
    this.target?.classList.remove('guide-hl');
    this.target = null;
    this.shown = step?.id ?? null;
    if (!step) {
      if (this.root.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      this.root.hidden = true;
      return;
    }
    this.title.textContent = step.title;
    this.line.textContent = `« ${step.line} »`;
    this.todo.textContent = step.todo;
    this.root.hidden = false;
    this.root.style.animation = 'none';
    void this.root.offsetWidth;
    this.root.style.animation = '';
    this.target = document.querySelector<HTMLElement>(TARGETS[step.id]);
    this.target?.classList.add('guide-hl');
  }

  /** Jauge du temps restant. */
  tick(): void {
    if (this.shown) this.time.style.width = `${Math.max(0, this.guide.left / CARD_SECONDS) * 100}%`;
  }
}
