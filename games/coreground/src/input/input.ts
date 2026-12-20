// Entrées : clavier, manette (API Gamepad) et tactile, fusionnées en une seule
// InputFrame quantifiée par tick. La simulation ne voit jamais d'événements DOM.

import { BTN_HANDBRAKE, BTN_NITRO, BTN_RESET, type InputFrame } from '../sim/types';

export type Device = 'keyboard' | 'gamepad' | 'touch';

/** État analogique produit par une source d'entrée (valeurs 0..1, steer -1..1). */
export interface AnalogState {
  steer: number;
  throttle: number;
  brake: number;
  handbrake: boolean;
  nitro: boolean;
}

const KEYS_LEFT = ['ArrowLeft', 'KeyA', 'KeyQ'];
const KEYS_RIGHT = ['ArrowRight', 'KeyD'];
const KEYS_UP = ['ArrowUp', 'KeyW', 'KeyZ'];
const KEYS_DOWN = ['ArrowDown', 'KeyS'];

export class InputManager {
  lastDevice: Device = 'keyboard';
  /** Appelé sur Échap / P / bouton Start / bouton pause tactile. */
  onPause: (() => void) | null = null;

  private readonly keys = new Set<string>();
  private resetQueued = false;
  private padStartWas = false;
  private padResetWas = false;
  /** Rempli par les commandes tactiles (ui/touch.ts). */
  readonly touch: AnalogState = { steer: 0, throttle: 0, brake: 0, handbrake: false, nitro: false };

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) this.onPause?.();
        e.preventDefault();
        return;
      }
      if (e.code === 'KeyR' && !e.repeat) this.resetQueued = true;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.keys.add(e.code);
      this.lastDevice = 'keyboard';
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  /** Demande une remise en piste (bouton du menu pause). */
  queueReset(): void {
    this.resetQueued = true;
  }

  private any(codes: string[]): boolean {
    for (const c of codes) if (this.keys.has(c)) return true;
    return false;
  }

  private readGamepad(): AnalogState | null {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad || !pad.connected) continue;
      const b = (i: number) => pad.buttons[i];
      const val = (i: number) => (b(i) ? b(i).value : 0);
      const pressed = (i: number) => !!b(i) && b(i).pressed;
      let sx = pad.axes[0] ?? 0;
      const dead = 0.12;
      sx = Math.abs(sx) < dead ? 0 : (sx - Math.sign(sx) * dead) / (1 - dead);
      const state: AnalogState = {
        steer: sx + (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0),
        throttle: Math.max(val(7), pressed(12) ? 1 : 0),
        brake: Math.max(val(6), pressed(13) ? 1 : 0),
        handbrake: pressed(0) || pressed(5),
        nitro: pressed(1) || pressed(2),
      };
      const start = pressed(9);
      if (start && !this.padStartWas) this.onPause?.();
      this.padStartWas = start;
      const reset = pressed(3);
      if (reset && !this.padResetWas) this.resetQueued = true;
      this.padResetWas = reset;
      const active = Math.abs(state.steer) > 0.05 || state.throttle > 0.05 || state.brake > 0.05
        || state.handbrake || state.nitro || start;
      if (active) this.lastDevice = 'gamepad';
      return state;
    }
    return null;
  }

  /** Lit toutes les sources et produit l'entrée du prochain tick. */
  sample(): InputFrame {
    const kSteer = (this.any(KEYS_RIGHT) ? 1 : 0) - (this.any(KEYS_LEFT) ? 1 : 0);
    let steer = kSteer;
    let throttle = this.any(KEYS_UP) ? 1 : 0;
    let brake = this.any(KEYS_DOWN) ? 1 : 0;
    let handbrake = this.keys.has('Space');
    let nitro = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');

    const pad = this.readGamepad();
    const sources = pad ? [pad, this.touch] : [this.touch];
    for (const s of sources) {
      if (Math.abs(s.steer) > Math.abs(steer)) steer = s.steer;
      throttle = Math.max(throttle, s.throttle);
      brake = Math.max(brake, s.brake);
      handbrake ||= s.handbrake;
      nitro ||= s.nitro;
    }

    let buttons = 0;
    if (handbrake) buttons |= BTN_HANDBRAKE;
    if (nitro) buttons |= BTN_NITRO;
    if (this.resetQueued) {
      buttons |= BTN_RESET;
      this.resetQueued = false;
    }
    return {
      steer: Math.round(Math.max(-1, Math.min(1, steer)) * 127),
      throttle: Math.round(Math.max(0, Math.min(1, throttle)) * 255),
      brake: Math.round(Math.max(0, Math.min(1, brake)) * 255),
      buttons,
    };
  }
}
