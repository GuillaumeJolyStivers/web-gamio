// Glisser au doigt sur téléphone (chaînes de combos et de sauces) : sans poignée, on
// maintient puis on tire ; un geste de côté part tout de suite ; un geste vertical fait
// défiler. Près d'un bord, la liste défile toute seule, même doigt immobile.

const HOLD = 260;
/** Défilement près d'un bord, en pixels par milliseconde. */
const SPEED = 0.45;

export class DragTel {
  private timer = 0;
  private frame = 0;
  private x = 0;
  private y = 0;
  private held = false;
  private last = 0;
  private move: ((e: PointerEvent) => void) | null = null;

  constructor(
    private root: HTMLElement,
    private slots: string,
  ) {
    // Une fois l'objet en main, le geste ne doit plus faire défiler.
    root.addEventListener('touchmove', (e) => this.held && e.preventDefault(), { passive: false });
    root.addEventListener('contextmenu', (e) => document.body.classList.contains('tel') && e.preventDefault());
  }

  /** Vrai tant qu'on ignore si le doigt veut glisser ou défiler. */
  get waiting(): boolean {
    return this.move !== null;
  }

  press(e: PointerEvent, lift: () => void, drop: () => void): void {
    this.stop();
    const { clientX: x0, clientY: y0, pointerId: id } = e;
    const start = () => {
      this.unwatch();
      this.held = true;
      this.x = x0;
      this.y = y0;
      lift();
    };
    this.timer = window.setTimeout(start, HOLD);
    this.move = (m: PointerEvent) => {
      if (m.pointerId !== id) return;
      const dx = Math.abs(m.clientX - x0);
      const dy = Math.abs(m.clientY - y0);
      if (Math.hypot(dx, dy) < 8) return;
      if (dx > dy * 1.3) start();
      else {
        this.unwatch();
        drop();
      }
    };
    // En capture : la décision est prise avant que l'éditeur ne traite le même mouvement.
    window.addEventListener('pointermove', this.move, true);
  }

  /** Suit le doigt ; faux hors téléphone (l'appelant garde alors son défilement). */
  follow(e: PointerEvent): boolean {
    if (!this.held) return false;
    this.x = e.clientX;
    this.y = e.clientY;
    if (!this.frame) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
    return true;
  }

  stop(): void {
    this.unwatch();
    this.held = false;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private unwatch(): void {
    clearTimeout(this.timer);
    if (this.move) window.removeEventListener('pointermove', this.move, true);
    this.move = null;
  }

  private tick = (now: number): void => {
    if (!this.held) return;
    // Même vitesse quelle que soit la cadence d'images.
    const step = Math.round(Math.min(80, Math.max(0, now - this.last)) * SPEED);
    this.last = now;
    let box: HTMLElement | null = this.root;
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    if (box) {
      const r = box.getBoundingClientRect();
      const views = box.querySelector<HTMLElement>('.views');
      const top = r.top + (views && getComputedStyle(views).position === 'sticky' ? views.offsetHeight : 0);
      const before = box.scrollTop;
      if (this.y < top + 30) box.scrollTop -= step;
      else if (this.y > r.bottom - 44) box.scrollTop += step;
      if (box.scrollTop !== before) {
        // La cible a bougé sous le doigt : on remet la surbrillance à jour.
        for (const s of this.root.querySelectorAll('.over')) s.classList.remove('over');
        document.elementFromPoint(this.x, this.y)?.closest(this.slots)?.classList.add('over');
      }
    }
    this.frame = requestAnimationFrame(this.tick);
  };
}
