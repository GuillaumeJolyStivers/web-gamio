// Entrées clavier/souris (pointer lock) et tactiles (joystick + glisser pour viser).
// Les touches utilisent e.code (position physique) : ZQSD en AZERTY = WASD en QWERTY.

export class Input {
  keys = new Set<string>();
  private pressed = new Set<string>();
  lookX = 0;
  lookY = 0;
  mouseDown = false;
  mouseRight = false;
  touchMode = false;
  // tactile
  moveX = 0;
  moveY = 0;
  touchFire = false;
  private stickId: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  onPointerLockLost: (() => void) | null = null;
  locked = false;

  constructor(private canvas: HTMLCanvasElement, private touchLayer: HTMLElement) {
    window.addEventListener('keydown', e => {
      if (e.code === 'Tab') e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      this.mouseRight = false;
    });
    document.addEventListener('mousemove', e => {
      if (!this.locked) return;
      this.lookX += e.movementX;
      this.lookY += e.movementY;
    });
    canvas.addEventListener('mousedown', e => {
      if (this.touchMode) return;
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) {
        this.mouseRight = true;
        this.pressed.add('Mouse2');
      }
    });
    window.addEventListener('mouseup', e => {
      if (e.button === 0) this.mouseDown = false;
      if (e.button === 2) this.mouseRight = false;
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => {
      if (this.locked) this.pressed.add('Wheel');
      e.preventDefault();
    }, { passive: false });
    document.addEventListener('pointerlockchange', () => {
      const was = this.locked;
      this.locked = document.pointerLockElement === canvas;
      if (was && !this.locked) {
        this.mouseDown = false;
        this.onPointerLockLost?.();
      }
    });

    // Tactile
    const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    this.touchMode = isTouch;
    touchLayer.addEventListener('touchstart', e => this.onTouchStart(e), { passive: false });
    touchLayer.addEventListener('touchmove', e => this.onTouchMove(e), { passive: false });
    touchLayer.addEventListener('touchend', e => this.onTouchEnd(e), { passive: false });
    touchLayer.addEventListener('touchcancel', e => this.onTouchEnd(e), { passive: false });
    window.addEventListener('touchstart', () => {
      if (!this.touchMode) {
        this.touchMode = true;
        document.body.classList.add('touch');
      }
    }, { passive: true });
    if (isTouch) document.body.classList.add('touch');
  }

  requestLock() {
    if (this.touchMode) return;
    try {
      const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      if (p && typeof p.catch === 'function') p.catch(() => undefined);
    } catch {
      /* certains navigateurs refusent hors geste utilisateur */
    }
  }

  releaseLock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private stickEl() {
    return this.touchLayer.querySelector<HTMLElement>('#stick');
  }

  private onTouchStart(e: TouchEvent) {
    for (const t of Array.from(e.changedTouches)) {
      const target = t.target as HTMLElement;
      if (target.closest('.tbtn')) continue; // géré par les boutons
      e.preventDefault();
      if (t.clientX < window.innerWidth * 0.42 && this.stickId === null) {
        this.stickId = t.identifier;
        this.stickOrigin = { x: t.clientX, y: t.clientY };
        const s = this.stickEl();
        if (s) {
          s.style.left = `${t.clientX}px`;
          s.style.top = `${t.clientY}px`;
          s.classList.add('active');
        }
      } else if (this.lookId === null) {
        this.lookId = t.identifier;
        this.lookLast = { x: t.clientX, y: t.clientY };
      }
    }
  }

  private onTouchMove(e: TouchEvent) {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === this.stickId) {
        e.preventDefault();
        const max = 55;
        let dx = t.clientX - this.stickOrigin.x;
        let dy = t.clientY - this.stickOrigin.y;
        const d = Math.hypot(dx, dy);
        if (d > max) {
          dx = (dx / d) * max;
          dy = (dy / d) * max;
        }
        this.moveX = dx / max;
        this.moveY = -dy / max;
        const knob = this.touchLayer.querySelector<HTMLElement>('#knob');
        if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
      } else if (t.identifier === this.lookId) {
        e.preventDefault();
        this.lookX += (t.clientX - this.lookLast.x) * 2.2;
        this.lookY += (t.clientY - this.lookLast.y) * 2.2;
        this.lookLast = { x: t.clientX, y: t.clientY };
      }
    }
  }

  private onTouchEnd(e: TouchEvent) {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === this.stickId) {
        this.stickId = null;
        this.moveX = this.moveY = 0;
        const s = this.stickEl();
        s?.classList.remove('active');
        const knob = this.touchLayer.querySelector<HTMLElement>('#knob');
        if (knob) knob.style.transform = '';
      } else if (t.identifier === this.lookId) {
        this.lookId = null;
      }
    }
  }

  /** Bouton tactile maintenu ou pression unique. */
  bindButton(el: HTMLElement, onDown: () => void, onUp?: () => void) {
    el.addEventListener('touchstart', e => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('down');
      onDown();
    }, { passive: false });
    const up = (e: Event) => {
      e.preventDefault();
      el.classList.remove('down');
      onUp?.();
    };
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
  }

  press(code: string) {
    this.pressed.add(code);
  }

  wasPressed(...codes: string[]): boolean {
    return codes.some(c => this.pressed.has(c));
  }

  down(...codes: string[]): boolean {
    return codes.some(c => this.keys.has(c));
  }

  consumeLook() {
    const r = { x: this.lookX, y: this.lookY };
    this.lookX = this.lookY = 0;
    return r;
  }

  endFrame() {
    this.pressed.clear();
  }

  resetTouch() {
    this.stickId = null;
    this.lookId = null;
    this.moveX = this.moveY = 0;
    this.touchFire = false;
  }
}
