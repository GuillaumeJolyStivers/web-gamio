import type { Display } from './display';
import type { Input } from './input';

export interface Ctx {
  display: Display;
  input: Input;
  game: Game;
  /** Temps total écoulé (s), pour les animations d'interface. */
  time: number;
}

/** Un état du jeu (écran titre, monde, pause…). */
export abstract class State {
  /** Si vrai, l'état en dessous est dessiné (fenêtres par-dessus le jeu). */
  transparent = false;
  /** Identifiant lisible (tests, débogage). */
  abstract readonly id: string;
  constructor(protected c: Ctx) {}
  enter(): void {}
  exit(): void {}
  /** Appelé quand l'état redevient le sommet de la pile. */
  resume(): void {}
  abstract update(dt: number): void;
  abstract render(ctx: CanvasRenderingContext2D, alpha: number): void;
}

/**
 * Pile d'états + fondus enchaînés. Seul le sommet est mis à jour ;
 * le rendu part du premier état opaque.
 */
export class Game {
  stack: State[] = [];
  private fade = 0; // 0 = transparent, 1 = noir
  private fadeDir = 0;
  private fadeSpeed = 4;
  private pending: (() => void) | null = null;

  get top(): State | undefined {
    return this.stack[this.stack.length - 1];
  }

  get transitioning(): boolean {
    return this.fadeDir !== 0;
  }

  push(s: State): void {
    this.stack.push(s);
    s.enter();
  }

  pop(): void {
    const s = this.stack.pop();
    s?.exit();
    this.top?.resume();
  }

  /** Remplace toute la pile. */
  set(s: State): void {
    while (this.stack.length) this.stack.pop()!.exit();
    this.push(s);
  }

  /** Fondu au noir, exécute `fn`, puis fondu retour. */
  fadeTo(fn: () => void, duration = 0.5): void {
    if (this.fadeDir !== 0) return;
    this.fadeSpeed = 2 / duration;
    this.pending = fn;
    this.fadeDir = 1;
  }

  update(dt: number): void {
    if (this.fadeDir !== 0) {
      this.fade += this.fadeDir * this.fadeSpeed * dt;
      if (this.fadeDir > 0 && this.fade >= 1) {
        this.fade = 1;
        const fn = this.pending;
        this.pending = null;
        fn?.();
        this.fadeDir = -1;
      } else if (this.fadeDir < 0 && this.fade <= 0) {
        this.fade = 0;
        this.fadeDir = 0;
      }
      // Pas d'entrée pendant la première moitié d'un fondu.
      if (this.fadeDir > 0) return;
    }
    this.top?.update(dt);
  }

  render(ctx: CanvasRenderingContext2D, alpha: number, w: number, h: number): void {
    let from = this.stack.length - 1;
    while (from > 0 && this.stack[from].transparent) from--;
    for (let i = Math.max(0, from); i < this.stack.length; i++) this.stack[i].render(ctx, alpha);
    if (this.fade > 0) {
      ctx.globalAlpha = Math.min(1, this.fade);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
  }
}
