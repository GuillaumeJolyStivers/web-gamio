import type { Action, Input } from './input';

/**
 * Contrôles tactiles en DOM par-dessus le canvas : croix analogique à gauche,
 * boutons A/B à droite, Menu et Pause en haut. Affichés dès qu'un doigt touche l'écran,
 * masqués quand le clavier ou la manette reprennent la main.
 */
export function setupTouch(input: Input): void {
  const root = document.getElementById('touch') as HTMLElement;
  const dpad = document.getElementById('dpad') as HTMLElement;
  const knob = dpad.querySelector('.knob') as HTMLElement;

  const show = (on: boolean) => {
    root.hidden = !on;
  };
  if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) show(true);
  addEventListener('touchstart', () => show(true), { passive: true });
  input.onDeviceChange((d) => {
    if (d === 'keyboard' || d === 'gamepad') show(false);
    if (d === 'touch') show(true);
  });

  // --- Croix / stick virtuel ---
  let padPointer: number | null = null;
  const dirs: Action[] = ['up', 'down', 'left', 'right'];
  const setDirs = (x: number, y: number) => {
    const on = { up: y < -0.38, down: y > 0.38, left: x < -0.38, right: x > 0.38 } as Record<string, boolean>;
    for (const d of dirs) input.setVirtual(d, on[d]);
    input.setVirtualAxis(x, y);
  };
  const movePad = (e: PointerEvent) => {
    const r = dpad.getBoundingClientRect();
    const rad = r.width / 2;
    let x = (e.clientX - (r.left + rad)) / rad;
    let y = (e.clientY - (r.top + rad)) / rad;
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    if (m < 0.2) setDirs(0, 0);
    else setDirs(x, y);
    knob.style.transform = `translate(${x * rad * 0.55}px, ${y * rad * 0.55}px)`;
  };
  const releasePad = () => {
    padPointer = null;
    setDirs(0, 0);
    knob.style.transform = '';
  };
  dpad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    padPointer = e.pointerId;
    try {
      dpad.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur synthétique */
    }
    movePad(e);
  });
  dpad.addEventListener('pointermove', (e) => {
    if (e.pointerId === padPointer) movePad(e);
  });
  dpad.addEventListener('pointerup', (e) => e.pointerId === padPointer && releasePad());
  dpad.addEventListener('pointercancel', (e) => e.pointerId === padPointer && releasePad());

  // --- Boutons ---
  for (const btn of root.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
    const action = btn.dataset.action as Action;
    const up = () => {
      btn.classList.remove('on');
      input.setVirtual(action, false);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        btn.setPointerCapture(e.pointerId);
      } catch {
        /* pointeur synthétique */
      }
      btn.classList.add('on');
      input.setVirtual(action, true);
      navigator.vibrate?.(8);
    });
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
