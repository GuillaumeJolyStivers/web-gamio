import { Gamepads } from './gamepad';

// Entrées clavier/souris (pointer lock), tactiles (joystick + glisser pour viser) et manettes.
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
  touchAim = false;
  /** Sensibilité du glisser tactile (réglage). */
  touchSens = 1;
  private fireId: number | null = null;
  private fireLast = { x: 0, y: 0 };
  private stickId: number | null = null;
  private stickOrigin = { x: 0, y: 0 };
  private lookId: number | null = null;
  private lookLast = { x: 0, y: 0 };
  onPointerLockLost: (() => void) | null = null;
  onModeChange: (() => void) | null = null;
  private lockTime = 0;
  private avgMove = 0;
  spikes = 0;
  locked = false;

  pad: Gamepads;

  constructor(private canvas: HTMLCanvasElement, private touchLayer: HTMLElement) {
    this.pad = new Gamepads(this);
    window.addEventListener('keydown', e => {
      if ((e as KeyboardEvent & { padNav?: boolean }).padNav) return; // « retour » de la manette dans les menus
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
      // Certains navigateurs (Chrome sous Windows notamment) envoient des mouvements
      // aberrants en souris capturée : juste après la capture, ou par à-coups isolés.
      // On ignore ces pics pour garder une visée stable.
      if (performance.now() - this.lockTime < 120) return;
      const dx = e.movementX;
      const dy = e.movementY;
      const mag = Math.hypot(dx, dy);
      if (mag > 280 && mag > this.avgMove * 10) {
        this.spikes++;
        return;
      }
      this.avgMove = this.avgMove * 0.85 + mag * 0.15;
      this.lookX += dx;
      this.lookY += dy;
    });
    // un vrai mouvement de souris sur un appareil hybride repasse en mode clavier/souris
    window.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse' && this.touchMode && (Math.abs(e.movementX) + Math.abs(e.movementY) > 2)) {
        this.touchMode = false;
        document.body.classList.remove('touch');
        this.onModeChange?.();
      }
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
      if (this.locked) {
        this.lockTime = performance.now();
        this.lookX = this.lookY = 0;
      }
      if (was && !this.locked) {
        this.mouseDown = false;
        this.onPointerLockLost?.();
      }
    });

    // Tactile
    // tactile seulement si le pointeur principal est grossier et qu'aucune souris n'est présente
    const isTouch = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
    this.touchMode = isTouch;
    touchLayer.addEventListener('touchstart', e => this.onTouchStart(e), { passive: false });
    touchLayer.addEventListener('touchmove', e => this.onTouchMove(e), { passive: false });
    touchLayer.addEventListener('touchend', e => this.onTouchEnd(e), { passive: false });
    touchLayer.addEventListener('touchcancel', e => this.onTouchEnd(e), { passive: false });
    window.addEventListener('touchstart', () => {
      if (!this.touchMode) {
        this.touchMode = true;
        document.body.classList.add('touch');
        this.onModeChange?.();
      }
    }, { passive: true });
    if (isTouch) document.body.classList.add('touch');
  }

  requestLock() {
    if (this.touchMode) return;
    // mouvement « brut » (sans accélération du système) quand le navigateur le permet :
    // plus précis et évite une partie des à-coups
    const plain = () => {
      try {
        const p = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (p && typeof p.catch === 'function') p.catch(() => undefined);
      } catch {
        /* refus hors geste utilisateur */
      }
    };
    try {
      const req = this.canvas.requestPointerLock as unknown as (o?: { unadjustedMovement?: boolean }) => Promise<void> | undefined;
      const p = req.call(this.canvas, { unadjustedMovement: true });
      if (p && typeof p.catch === 'function') p.catch((err: Error) => {
        if (err?.name === 'NotSupportedError') plain();
      });
    } catch {
      plain();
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
        this.lookX += (t.clientX - this.lookLast.x) * 2.2 * this.touchSens;
        this.lookY += (t.clientY - this.lookLast.y) * 2.2 * this.touchSens;
        this.lookLast = { x: t.clientX, y: t.clientY };
      } else if (t.identifier === this.fireId) {
        // glisser le doigt posé sur TIR fait viser en même temps
        e.preventDefault();
        this.lookX += (t.clientX - this.fireLast.x) * 2.2 * this.touchSens;
        this.lookY += (t.clientY - this.fireLast.y) * 2.2 * this.touchSens;
        this.fireLast = { x: t.clientX, y: t.clientY };
      }
    }
  }

  /** Bouton de tir : maintenu = tir, et le doigt peut glisser pour viser. */
  bindFire(el: HTMLElement) {
    el.addEventListener('touchstart', e => {
      e.preventDefault();
      e.stopPropagation();
      const t = e.changedTouches[0];
      this.fireId = t.identifier;
      this.fireLast = { x: t.clientX, y: t.clientY };
      this.touchFire = true;
      el.classList.add('down');
    }, { passive: false });
    const up = (e: TouchEvent) => {
      for (const t of Array.from(e.changedTouches)) {
        if (t.identifier !== this.fireId) continue;
        e.preventDefault();
        this.fireId = null;
        this.touchFire = false;
        el.classList.remove('down');
      }
    };
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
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
    this.fireId = null;
  }
}
