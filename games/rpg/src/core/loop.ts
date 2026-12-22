import { STEP } from '../config';

/**
 * Boucle à pas fixe (60 Hz) avec rendu interpolé.
 * Le temps écoulé est plafonné pour éviter la « spirale de la mort » après un onglet en veille.
 */
export class Loop {
  private acc = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  /** Images par seconde mesurées (lissées). */
  fps = 60;

  constructor(
    private update: (dt: number) => void,
    private render: (alpha: number) => void,
  ) {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop();
      else this.start();
    });
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    const elapsed = Math.min(0.25, (now - this.last) / 1000);
    this.last = now;
    if (elapsed > 0) this.fps += (1 / elapsed - this.fps) * 0.05;
    this.acc += elapsed;
    let steps = 0;
    while (this.acc >= STEP && steps < 8) {
      this.update(STEP);
      this.acc -= STEP;
      steps++;
    }
    if (steps === 8) this.acc = 0;
    this.render(this.acc / STEP);
    this.raf = requestAnimationFrame(this.frame);
  };
}
