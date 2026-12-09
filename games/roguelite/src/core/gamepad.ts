import type { Action, PadAction } from './save';

// Manettes (Gamepad API, disposition « standard ») : sticks pour bouger et viser,
// boutons traduits en touches du clavier configurées (tout le jeu les comprend déjà),
// navigation dans les menus (croix / stick, A valider, B retour), vibrations.

export const PAD_BUTTON_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'];

export function padButtonName(i: number) {
  return i < 0 ? '—' : PAD_BUTTON_NAMES[i] ?? `B${i}`;
}

const DEAD = 0.16;

function axis(v: number) {
  const a = Math.abs(v);
  if (a < DEAD) return 0;
  // courbe de réponse : précision au centre, vitesse en bout de course
  const k = (a - DEAD) / (1 - DEAD);
  return Math.sign(v) * Math.pow(k, 1.7);
}

export interface PadHost {
  keys: Set<string>;
  press(code: string): void;
  lookX: number;
  lookY: number;
}

export class Gamepads {
  active = false;
  moveX = 0;
  moveY = 0;
  fire = false;
  aim = false;
  /** Multiplicateur de la vitesse de visée (sensibilité manette / sensibilité souris). */
  lookScale = 1;
  /** Capture d'un bouton pour le remappage. */
  capture: ((button: number) => void) | null = null;
  onActive: (() => void) | null = null;
  private prev: boolean[] = [];
  private held = new Set<string>();
  private sprintLatch = false;
  private navT = 0;
  private gp: Gamepad | null = null;

  constructor(private host: PadHost) {
    window.addEventListener('gamepadconnected', () => this.setActive(true));
    window.addEventListener('gamepaddisconnected', () => {
      if (!navigator.getGamepads().some(Boolean)) this.setActive(false);
    });
    window.addEventListener('mousemove', e => {
      if (this.active && Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.setActive(false);
    });
  }

  private setActive(on: boolean) {
    if (this.active === on) return;
    this.active = on;
    document.body.classList.toggle('pad', on);
    this.onActive?.();
  }

  /** À appeler à chaque image. `menu` : navigation dans l'interface au lieu du jeu. */
  poll(dt: number, menu: boolean, map: Record<PadAction, number>, keys: Record<Action, string>) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads.find(p => p && p.connected) ?? null;
    this.gp = gp;
    if (!gp) {
      this.release();
      return;
    }
    const btn = (i: number) => i >= 0 && !!gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.4);
    const now = gp.buttons.map((_, i) => btn(i));
    const pressed = (i: number) => now[i] && !this.prev[i];
    const anyInput = now.some(Boolean) || gp.axes.some(a => Math.abs(a) > 0.35);
    if (anyInput) this.setActive(true);
    if (this.capture) {
      const i = now.findIndex((b, k) => b && !this.prev[k]);
      if (i >= 0) {
        const cb = this.capture;
        this.capture = null;
        cb(i);
      }
      this.prev = now;
      return;
    }
    if (menu) {
      this.release();
      this.navigate(dt, gp, pressed);
      this.prev = now;
      return;
    }
    // --- jeu
    const lx = axis(gp.axes[0] ?? 0);
    const ly = axis(gp.axes[1] ?? 0);
    this.moveX = lx + (now[15] ? 1 : 0) - (now[14] ? 1 : 0);
    this.moveY = -ly + (now[12] && map.interact !== 12 && map.light !== 12 ? 1 : 0) - (now[13] ? 1 : 0);
    const rx = axis(gp.axes[2] ?? 0);
    const ry = axis(gp.axes[3] ?? 0);
    // 2,6 rad/s à fond (avec la sensibilité souris par défaut)
    this.host.lookX += rx * 1180 * this.lookScale * dt;
    this.host.lookY += ry * 820 * this.lookScale * dt;
    this.fire = btn(map.fire);
    this.aim = btn(map.aim);
    // sprint : clic du stick gauche, maintenu tant qu'on pousse vers l'avant
    if (pressed(map.sprint)) this.sprintLatch = !this.sprintLatch;
    if (Math.hypot(lx, ly) < 0.3 || -ly < 0.2) this.sprintLatch = false;
    const want = new Set<string>();
    if (this.sprintLatch) want.add(keys.sprint);
    for (const a of ['jump', 'crouch', 'reload', 'ability', 'grenade', 'swap', 'interact', 'map', 'light', 'pause'] as const) {
      const i = map[a];
      if (i < 0) continue;
      if (now[i]) want.add(keys[a]);
      if (pressed(i)) this.host.press(keys[a]);
    }
    // touches tenues : ajoute / retire sans toucher au clavier
    for (const c of this.held) if (!want.has(c)) this.host.keys.delete(c);
    for (const c of want) this.host.keys.add(c);
    this.held = want;
    this.prev = now;
  }

  private release() {
    for (const c of this.held) this.host.keys.delete(c);
    this.held.clear();
    this.moveX = this.moveY = 0;
    this.fire = this.aim = false;
    this.sprintLatch = false;
  }

  /** Navigation au focus dans l'écran de menu affiché. */
  private navigate(dt: number, gp: Gamepad, pressed: (i: number) => boolean) {
    const screen = document.getElementById('screen');
    if (!screen || !screen.classList.contains('on')) return;
    if (pressed(1) || pressed(9)) {
      const ev = Object.assign(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }), { padNav: true });
      window.dispatchEvent(ev);
      return;
    }
    const items = Array.from(screen.querySelectorAll<HTMLElement>('button, input, select, [data-node], [data-class], [data-zone]')).filter(el => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !(el as HTMLButtonElement).disabled;
    });
    if (!items.length) return;
    let cur = document.activeElement as HTMLElement | null;
    if (!cur || !items.includes(cur)) {
      cur = null;
    }
    if (pressed(0)) {
      if (cur) {
        if (cur instanceof HTMLInputElement && cur.type === 'checkbox') {
          cur.checked = !cur.checked;
          cur.dispatchEvent(new Event('input', { bubbles: true }));
          cur.dispatchEvent(new Event('change', { bubbles: true }));
        } else cur.click();
      } else (screen.querySelector<HTMLElement>('.btn.primary') ?? items[0]).focus();
      return;
    }
    const ax = axis(gp.axes[0] ?? 0);
    const ay = axis(gp.axes[1] ?? 0);
    let dx = (gp.buttons[15]?.pressed ? 1 : 0) - (gp.buttons[14]?.pressed ? 1 : 0);
    let dy = (gp.buttons[13]?.pressed ? 1 : 0) - (gp.buttons[12]?.pressed ? 1 : 0);
    if (!dx && !dy) {
      if (Math.abs(ax) > 0.5) dx = Math.sign(ax);
      else if (Math.abs(ay) > 0.5) dy = Math.sign(ay);
    }
    this.navT -= dt;
    if (!dx && !dy) {
      this.navT = 0;
      return;
    }
    if (this.navT > 0) return;
    this.navT = 0.2;
    if (!cur) {
      (screen.querySelector<HTMLElement>('.btn.primary') ?? items[0]).focus();
      return;
    }
    // curseur sur un réglage : gauche / droite modifient sa valeur
    if (dx && cur instanceof HTMLInputElement && cur.type === 'range') {
      const step = Number(cur.step) || 1;
      cur.value = String(Math.min(Number(cur.max), Math.max(Number(cur.min), Number(cur.value) + dx * step)));
      cur.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    // liste déroulante : gauche / droite changent d'option
    if (dx && cur instanceof HTMLSelectElement) {
      cur.selectedIndex = Math.min(cur.options.length - 1, Math.max(0, cur.selectedIndex + dx));
      cur.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    const r0 = cur.getBoundingClientRect();
    const cx = r0.left + r0.width / 2;
    const cy = r0.top + r0.height / 2;
    let best: HTMLElement | null = null;
    let bestScore = Infinity;
    for (const el of items) {
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      const ex = r.left + r.width / 2 - cx;
      const ey = r.top + r.height / 2 - cy;
      const along = ex * dx + ey * dy;
      if (along <= 4) continue;
      const side = Math.abs(dx ? ey : ex);
      const score = along + side * 2.2;
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    if (best) {
      best.focus();
      best.scrollIntoView({ block: 'nearest' });
    }
  }

  /** Vibration (si la manette la gère). */
  rumble(strength: number, ms: number) {
    const act = (this.gp as (Gamepad & { vibrationActuator?: { playEffect?: (t: string, p: object) => Promise<unknown> } }) | null)?.vibrationActuator;
    if (!this.active || !act?.playEffect) return;
    act.playEffect('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.7) }).catch(() => undefined);
  }
}
