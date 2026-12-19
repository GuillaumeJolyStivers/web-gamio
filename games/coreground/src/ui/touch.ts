// Commandes tactiles : zone de direction à gauche (glisser le pouce), boutons à
// droite. Elles remplissent InputManager.touch, lu à chaque tick.

import type { AnalogState } from '../input/input';

const STEER_RANGE = 62; // pixels pour un braquage complet

/** Capture le pointeur si le navigateur le permet (sinon on s'en passe). */
function capture(el: Element, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    /* pointeur déjà relâché : sans conséquence */
  }
}

export function setupTouchControls(target: AnalogState, onUse: () => void): void {
  const zone = document.getElementById('steerZone')!;
  const knob = document.getElementById('steerKnob')!;
  let steerPointer: number | null = null;
  let originX = 0;

  const setSteer = (v: number) => {
    target.steer = Math.max(-1, Math.min(1, v));
    knob.style.transform = `translateX(${target.steer * 46}px)`;
  };

  zone.addEventListener('pointerdown', (e) => {
    if (steerPointer !== null) return;
    steerPointer = e.pointerId;
    originX = e.clientX;
    capture(zone, e.pointerId);
    setSteer(0);
    onUse();
    e.preventDefault();
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== steerPointer) return;
    const dx = e.clientX - originX;
    // Si le pouce dépasse la course, l'origine le suit : on reste réactif.
    if (dx > STEER_RANGE) originX = e.clientX - STEER_RANGE;
    if (dx < -STEER_RANGE) originX = e.clientX + STEER_RANGE;
    setSteer((e.clientX - originX) / STEER_RANGE);
  });
  const endSteer = (e: PointerEvent) => {
    if (e.pointerId !== steerPointer) return;
    steerPointer = null;
    setSteer(0);
  };
  zone.addEventListener('pointerup', endSteer);
  zone.addEventListener('pointercancel', endSteer);

  const bind = (id: string, set: (on: boolean) => void) => {
    const el = document.getElementById(id)!;
    const pointers = new Set<number>();
    const update = () => {
      const on = pointers.size > 0;
      el.classList.toggle('on', on);
      set(on);
    };
    el.addEventListener('pointerdown', (e) => {
      pointers.add(e.pointerId);
      capture(el, e.pointerId);
      onUse();
      update();
      e.preventDefault();
    });
    const release = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      update();
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  bind('tGas', (on) => (target.throttle = on ? 1 : 0));
  bind('tBrake', (on) => (target.brake = on ? 1 : 0));
  bind('tHand', (on) => (target.handbrake = on));
  bind('tNitro', (on) => (target.nitro = on));
}

/** Remet les commandes tactiles au repos (pause, perte de focus). */
export function releaseTouch(target: AnalogState): void {
  target.steer = 0;
  target.throttle = 0;
  target.brake = 0;
  target.handbrake = false;
  target.nitro = false;
  document.querySelectorAll('.tbtn.on').forEach((b) => b.classList.remove('on'));
  const knob = document.getElementById('steerKnob');
  if (knob) knob.style.transform = '';
}
