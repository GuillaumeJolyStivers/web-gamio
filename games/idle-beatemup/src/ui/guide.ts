// Carte de présentation de Gaspard (non bloquante) et mise en évidence de l'élément
// dont il parle.

import { CARD_SECONDS, type Guide, type StepId } from '../game/guide';
import { placeCard } from './guide-place';
import { estTel, consigne } from './tel';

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
  butin: '.ticket',
  mutinerie: '.ticket',
  abordage: '#hudStage',
  canon: '#hudStage',
  perroquet: '#hudStage',
  carapace: '.heropanel',
  encre: '.heropanel',
  nouilles: '.heropanel',
  iris: '.heropanel',
  sauces: '.tab[data-tab="combo"]',
  reactions: '.tab[data-tab="combo"]',
  irisCapacites: '#irisAbilities',
  tournee: '#starsBtn',
  version: '#mapBtn',
};

/** Sur téléphone, les entrées sont dans la barre de navigation. */
const TARGETS_TEL: Partial<Record<StepId, string>> = {
  boutique: '#telNav [data-nav="up"]',
  chaine: '#telNav [data-nav="combo"]',
  cuisine: '#telNav [data-nav="combo"]',
  maitrise: '#telNav [data-nav="combo"]',
  regles: '#telNav [data-nav="combo"]',
  sauces: '#telNav [data-nav="combo"]',
  reactions: '#telNav [data-nav="combo"]',
  equipement: '#telNav [data-nav="gear"]',
  vestiaire: '#telNav [data-nav="wardrobe"]',
  version: '#telNav [data-nav="map"]',
  maree: '#hud .ticket',
  vitesse: '#pauseBtn',
  etoiles: '#pauseBtn',
  tournee: '#pauseBtn',
};

/** À trois, barres et capacités sont dans un seul bloc (ui/trio.ts). */
function cible(id: StepId): string {
  const s = (estTel() && TARGETS_TEL[id]) || TARGETS[id];
  return document.body.classList.contains('a-trois') && ['.heropanel', '#abilities', '#irisAbilities'].includes(s) ? '#trio' : s;
}

export class GuideCard {
  private title: HTMLElement;
  private line: HTMLElement;
  private todo: HTMLElement;
  private time: HTMLElement;
  private target: HTMLElement | null = null;
  private shown: StepId | null = null;
  private checked = 0;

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
    this.todo.textContent = consigne(step.id, step.todo);
    this.root.hidden = false;
    this.root.style.animation = 'none';
    void this.root.offsetWidth;
    this.root.style.animation = '';
    this.target = document.querySelector<HTMLElement>(cible(step.id));
    this.target?.classList.add('guide-hl');
    this.place(true);
  }

  /** Sans place libre, la carte s'efface plutôt que de cacher des commandes. */
  private place(force = false): void {
    this.checked = performance.now();
    // Téléphone : la carte a sa place réservée (tel.css).
    if (estTel()) {
      this.root.classList.remove('mini');
      Object.assign(this.root.style, { left: '', top: '', right: '', bottom: '', width: '' });
      this.root.style.visibility = document.body.classList.contains('tiroir-plein') ? 'hidden' : '';
      return;
    }
    this.root.style.visibility = placeCard(this.root, force) ? '' : 'hidden';
  }

  /** Jauge du temps restant. */
  tick(): void {
    if (!this.shown) return;
    this.time.style.width = `${Math.max(0, this.guide.left / CARD_SECONDS) * 100}%`;
    // Le HUD bouge sous la carte (tiroir, barre du caïd, taille) : on revérifie sa place.
    if (performance.now() - this.checked > 300) this.place();
    // En attente d'une place : la carte garde tout son temps de lecture.
    if (this.root.style.visibility === 'hidden') this.guide.left = CARD_SECONDS;
  }
}
