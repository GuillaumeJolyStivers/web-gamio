// Qualité graphique : réglage manuel (menu Pause) ou automatique d'après le
// rythme d'images réel. Le coût du rendu vient du nombre de pixels : on joue
// donc surtout sur le ratio de pixels (2 → 1,5 → 1 → 0,75).

export type QualityMode = 'auto' | 'haute' | 'moyenne' | 'basse';

export const QUALITY_MODES: { id: QualityMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'haute', label: 'Haute' },
  { id: 'moyenne', label: 'Moyenne' },
  { id: 'basse', label: 'Basse' },
];

const KEY = 'web-gamio:idle-beatemup:gfx';
/** Paliers du mode automatique (ratio de pixels maximal). */
const STEPS = [2, 1.5, 1, 0.75];
const FIXED: Record<Exclude<QualityMode, 'auto' | 'moyenne'>, number> = { haute: 2, basse: 0.75 };

/** Sous ce rythme on baisse d'un palier ; au-dessus du second, on remonte. */
const SLOW_FPS = 40;
const FAST_FPS = 56;
const WARMUP_S = 2.5;
const WINDOW_S = 3;
const FAST_WINDOWS = 5;

export class Quality {
  mode: QualityMode = 'auto';
  /** Palier courant du mode automatique. */
  private step = 0;
  private warm = WARMUP_S;
  private time = 0;
  private frames = 0;
  private fast = 0;
  /** Dernière baisse, à vérifier : si elle n'apporte rien, on l'annule. */
  private trial: { from: number; fps: number } | null = null;
  /** Le rythme est bridé par autre chose que les pixels (économie d'énergie, CPU). */
  private capped = false;
  /** Paliers trop lourds sur cet appareil (on n'y remonte pas). */
  private ceiling = 0;
  private onChange: () => void = () => {};

  constructor() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { mode?: string; step?: number };
      if (QUALITY_MODES.some((m) => m.id === d.mode)) this.mode = d.mode as QualityMode;
      if (Number.isInteger(d.step)) this.step = Math.min(STEPS.length - 1, Math.max(0, d.step!));
    } catch {
      // Stockage indisponible ou abîmé : réglage par défaut.
    }
  }

  listen(cb: () => void): void {
    this.onChange = cb;
  }

  /** Ratio de pixels à rendre sur cet écran. */
  get ratio(): number {
    const dpr = window.devicePixelRatio || 1;
    // Moyenne : un cran sous l'écran, quel qu'il soit.
    if (this.mode === 'moyenne') return Math.min(dpr * 0.85, 1.25);
    return Math.min(dpr, this.mode === 'auto' ? STEPS[this.step] : FIXED[this.mode]);
  }

  /** Dernier palier : on coupe aussi contre-jour, brouillard et anisotropie. */
  get low(): boolean {
    return this.mode === 'basse' || (this.mode === 'auto' && this.step === STEPS.length - 1);
  }

  setMode(mode: QualityMode): void {
    this.mode = mode;
    this.step = 0;
    this.ceiling = 0;
    this.capped = false;
    this.trial = null;
    this.reset();
    this.save();
    this.onChange();
  }

  /** À appeler après un redimensionnement ou un retour sur l'onglet. */
  reset(): void {
    this.warm = WARMUP_S;
    this.time = 0;
    this.frames = 0;
    this.fast = 0;
  }

  /** Une image vient d'être rendue, `dt` secondes après la précédente. */
  sample(dt: number): void {
    if (this.mode !== 'auto' || this.capped || document.hidden) return;
    // Un accroc isolé (chargement, fenêtre déplacée) ne compte pas.
    if (dt > 0.6) return;
    if (this.warm > 0) {
      this.warm -= dt;
      return;
    }
    this.time += dt;
    this.frames++;
    if (this.time < WINDOW_S) return;
    const fps = this.frames / this.time;
    this.time = 0;
    this.frames = 0;
    this.measure(fps);
  }

  private measure(fps: number): void {
    const trial = this.trial;
    this.trial = null;
    if (trial && fps < trial.fps * 1.12) {
      this.go(trial.from);
      this.ceiling = 0;
      this.capped = true;
      return;
    }
    if (fps < SLOW_FPS) {
      this.fast = 0;
      // Palier suivant qui change vraiment quelque chose sur cet écran.
      const dpr = window.devicePixelRatio || 1;
      let next = this.step + 1;
      while (next < STEPS.length - 1 && Math.min(dpr, STEPS[next]) >= this.ratio) next++;
      if (next >= STEPS.length) return;
      if (fps < SLOW_FPS / 2 && next < STEPS.length - 1) next++;
      this.trial = { from: this.step, fps };
      this.ceiling = Math.max(this.ceiling, this.step + 1);
      this.go(next);
    } else if (fps >= FAST_FPS) {
      if (++this.fast >= FAST_WINDOWS && this.step > this.ceiling) {
        this.fast = 0;
        this.go(this.step - 1);
      }
    } else this.fast = 0;
  }

  private go(step: number): void {
    this.step = step;
    this.warm = 1;
    this.save();
    this.onChange();
  }

  private save(): void {
    try {
      localStorage.setItem(KEY, JSON.stringify({ mode: this.mode, step: this.step }));
    } catch {
      // Stockage plein ou interdit : le réglage ne survivra pas au rechargement.
    }
  }
}

/** Réglages du décor selon le niveau de détail (voir stage.ts). `detail` multiplie le
 * nombre de facettes des volumes tournés et des grilles peintes. */
export const DECOR_QUALITE = {
  haut: { detail: 1, anisotropie: 8 },
  bas: { detail: 0.6, anisotropie: 1 },
};
