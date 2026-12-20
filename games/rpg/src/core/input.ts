import type { Display } from './display';

/** Actions logiques : tout le jeu lit ces actions, jamais les touches brutes. */
export type Action = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'cancel' | 'menu' | 'pause' | 'mute';
export const ACTIONS: Action[] = ['up', 'down', 'left', 'right', 'confirm', 'cancel', 'menu', 'pause', 'mute'];

export type Device = 'keyboard' | 'touch' | 'gamepad' | 'mouse';

/** Disposition par code physique : WASD en QWERTY = ZQSD en AZERTY. */
const KEYMAP: Record<string, Action[]> = {
  ArrowUp: ['up'], KeyW: ['up'],
  ArrowDown: ['down'], KeyS: ['down'],
  ArrowLeft: ['left'], KeyA: ['left'],
  ArrowRight: ['right'], KeyD: ['right'],
  Enter: ['confirm'], NumpadEnter: ['confirm'], Space: ['confirm'], KeyJ: ['confirm'],
  Backspace: ['cancel'], KeyK: ['cancel'], ShiftLeft: ['cancel'], ShiftRight: ['cancel'],
  Escape: ['pause', 'cancel'], KeyP: ['pause'],
  Tab: ['menu'], KeyM: ['menu'], KeyI: ['menu'],
  KeyN: ['mute'],
};

/** Manette au mapping « standard » (Xbox/PlayStation/Switch Pro via navigateur). */
const PADMAP: Array<[number, Action]> = [
  [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'],
  [0, 'confirm'], [1, 'cancel'], [3, 'menu'], [2, 'menu'], [9, 'pause'], [8, 'pause'],
];

const REPEAT_DELAY = 0.32;
const REPEAT_RATE = 0.09;

export interface Tap {
  x: number;
  y: number;
}

/**
 * Entrées unifiées clavier / manette / tactile / souris.
 * Les appuis sont « verrouillés » jusqu'à la prochaine mise à jour : un appui bref
 * entre deux pas de simulation n'est jamais perdu.
 */
export class Input {
  private keyDown = new Set<Action>();
  private virtDown = new Set<Action>();
  private padDown = new Set<Action>();
  private latch = new Set<Action>();
  private down = new Set<Action>();
  private pressedSet = new Set<Action>();
  private repeatSet = new Set<Action>();
  private hold = new Map<Action, number>();
  private pendingTap: Tap | null = null;
  /** Tap/clic de ce pas de simulation, en pixels internes. */
  tap: Tap | null = null;
  /** Position de la souris (survol des menus), null si inconnue. */
  pointer: Tap | null = null;
  pointerMoved = false;
  device: Device = 'keyboard';
  /** Axe analogique du stick gauche (ou croix virtuelle), -1..1. */
  axisX = 0;
  axisY = 0;
  private virtAxis = { x: 0, y: 0 };
  private padAxis = { x: 0, y: 0 };
  private listeners: Array<(d: Device) => void> = [];

  constructor(display: Display) {
    addEventListener('keydown', (e) => {
      const acts = KEYMAP[e.code];
      if (!acts) return;
      e.preventDefault();
      this.setDevice('keyboard');
      if (e.repeat) return;
      for (const a of acts) {
        this.keyDown.add(a);
        this.latch.add(a);
      }
    });
    addEventListener('keyup', (e) => {
      const acts = KEYMAP[e.code];
      if (!acts) return;
      for (const a of acts) this.keyDown.delete(a);
    });
    addEventListener('blur', () => {
      this.keyDown.clear();
      this.virtDown.clear();
    });

    const c = display.canvas;
    c.addEventListener('pointerdown', (e) => {
      this.setDevice(e.pointerType === 'mouse' ? 'mouse' : 'touch');
      this.pendingTap = display.toInternal(e.clientX, e.clientY);
      if (e.pointerType === 'mouse') this.pointer = this.pendingTap;
    });
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      this.pointer = display.toInternal(e.clientX, e.clientY);
      this.pointerMoved = true;
    });
    c.addEventListener('pointerleave', () => (this.pointer = null));
    c.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  onDeviceChange(fn: (d: Device) => void): void {
    this.listeners.push(fn);
  }

  private setDevice(d: Device): void {
    if (this.device === d) return;
    this.device = d;
    for (const fn of this.listeners) fn(d);
  }

  /** Appelé par les contrôles tactiles. */
  setVirtual(a: Action, on: boolean): void {
    if (on) {
      if (!this.virtDown.has(a)) this.latch.add(a);
      this.virtDown.add(a);
      this.setDevice('touch');
    } else this.virtDown.delete(a);
  }

  setVirtualAxis(x: number, y: number): void {
    this.virtAxis.x = x;
    this.virtAxis.y = y;
  }

  /** Simule un appui (tests, raccourcis). */
  press(a: Action): void {
    this.latch.add(a);
  }

  private pollPad(): void {
    this.padDown.clear();
    this.padAxis.x = this.padAxis.y = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      for (const [i, a] of PADMAP) if (p.buttons[i]?.pressed) this.padDown.add(a);
      const ax = p.axes[0] ?? 0;
      const ay = p.axes[1] ?? 0;
      const mag = Math.hypot(ax, ay);
      if (mag > 0.25) {
        this.padAxis.x = ax;
        this.padAxis.y = ay;
        if (ax < -0.5) this.padDown.add('left');
        if (ax > 0.5) this.padDown.add('right');
        if (ay < -0.5) this.padDown.add('up');
        if (ay > 0.5) this.padDown.add('down');
      }
      if (this.padDown.size > 0) this.setDevice('gamepad');
    }
  }

  /** À appeler au début de chaque pas de simulation. */
  poll(dt: number): void {
    this.pollPad();
    const prev = this.down;
    const next = new Set<Action>([...this.keyDown, ...this.virtDown, ...this.padDown]);
    this.pressedSet.clear();
    this.repeatSet.clear();
    for (const a of ACTIONS) {
      const isDown = next.has(a);
      const was = prev.has(a);
      if ((isDown && !was) || this.latch.has(a)) {
        this.pressedSet.add(a);
        this.repeatSet.add(a);
        this.hold.set(a, 0);
      } else if (isDown) {
        const t = (this.hold.get(a) ?? 0) + dt;
        this.hold.set(a, t);
        if (t >= REPEAT_DELAY) {
          const before = Math.floor((t - dt - REPEAT_DELAY) / REPEAT_RATE);
          const after = Math.floor((t - REPEAT_DELAY) / REPEAT_RATE);
          if (after > before || t - dt < REPEAT_DELAY) this.repeatSet.add(a);
        }
      } else this.hold.delete(a);
    }
    this.latch.clear();
    this.down = next;
    this.tap = this.pendingTap;
    this.pendingTap = null;

    // Axe de déplacement : analogique s'il existe, sinon directions numériques.
    let x = this.padAxis.x || this.virtAxis.x;
    let y = this.padAxis.y || this.virtAxis.y;
    if (x === 0 && y === 0) {
      x = (next.has('right') ? 1 : 0) - (next.has('left') ? 1 : 0);
      y = (next.has('down') ? 1 : 0) - (next.has('up') ? 1 : 0);
    }
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    this.axisX = x;
    this.axisY = y;
  }

  /** Fin du pas : remet à zéro les événements ponctuels. */
  endStep(): void {
    this.pointerMoved = false;
  }

  isDown(a: Action): boolean {
    return this.down.has(a);
  }
  pressed(a: Action): boolean {
    return this.pressedSet.has(a);
  }
  /** Appui avec répétition (navigation dans les menus). */
  repeat(a: Action): boolean {
    return this.repeatSet.has(a);
  }
  /** Consomme un appui pour qu'aucun autre état ne le lise pendant ce pas. */
  consume(a: Action): void {
    this.pressedSet.delete(a);
    this.repeatSet.delete(a);
  }
  consumeTap(): void {
    this.tap = null;
  }
}
