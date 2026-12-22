import { settings, saveSettings } from './storage';

export type Sfx = 'move' | 'confirm' | 'cancel' | 'denied' | 'open' | 'step' | 'door' | 'hit' | 'crit' | 'magic' | 'heal' | 'ko' | 'victory' | 'flee' | 'encounter' | 'levelup' | 'chest' | 'lever' | 'lantern' | 'join';

/**
 * Audio WebAudio : bus musique/effets, coupé par défaut, contexte créé seulement
 * après une interaction. La musique (synthé chiptune, lecteur MIDI) est dans src/audio/.
 */
class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicBus: GainNode | null = null;
  sfxBus: GainNode | null = null;
  private listeners: Array<() => void> = [];
  private unlockListeners: Array<() => void> = [];

  constructor() {
    const unlock = () => {
      const fresh = !this.ctx;
      this.ensure();
      if (this.ctx?.state === 'suspended') void this.ctx.resume();
      if (fresh && this.ctx) for (const fn of this.unlockListeners) fn();
    };
    addEventListener('pointerdown', unlock, { capture: true });
    addEventListener('keydown', unlock, { capture: true });
  }

  private ensure(): void {
    if (this.ctx) return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.applyVolumes();
  }

  /** Appelé une fois, quand le contexte audio existe enfin (premier geste). */
  onUnlock(fn: () => void): void {
    this.unlockListeners.push(fn);
  }

  onChange(fn: () => void): void {
    this.listeners.push(fn);
  }

  applyVolumes(): void {
    if (!this.ctx || !this.master || !this.musicBus || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(settings.muted ? 0 : 0.8, t, 0.02);
    this.musicBus.gain.setTargetAtTime((settings.music / 10) ** 2, t, 0.02);
    this.sfxBus.gain.setTargetAtTime((settings.sfx / 10) ** 2, t, 0.02);
  }

  setMuted(m: boolean): void {
    settings.muted = m;
    saveSettings();
    this.ensure();
    this.applyVolumes();
    for (const fn of this.listeners) fn();
  }

  toggleMute(): void {
    this.setMuted(!settings.muted);
  }

  /** « Bip » de voix pendant l'affichage d'un dialogue (hauteur propre à chaque personnage). */
  voice(pitch: number): void {
    if (settings.muted || !this.ctx || !this.sfxBus) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(pitch * (0.92 + Math.random() * 0.16), t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
    o.connect(g).connect(this.sfxBus);
    o.start(t);
    o.stop(t + 0.06);
  }

  /** Petits bruitages d'interface synthétisés (carré + enveloppe courte). */
  sfx(name: Sfx): void {
    if (settings.muted || !this.ctx || !this.sfxBus) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const blip = (freq: number, start: number, dur: number, type: OscillatorType = 'square', vol = 0.12, slide = 0) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t + start);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + start + dur);
      g.gain.setValueAtTime(0, t + start);
      g.gain.linearRampToValueAtTime(vol, t + start + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0008, t + start + dur);
      o.connect(g).connect(this.sfxBus!);
      o.start(t + start);
      o.stop(t + start + dur + 0.02);
    };
    switch (name) {
      case 'move':
        blip(880, 0, 0.05, 'square', 0.07);
        break;
      case 'confirm':
        blip(660, 0, 0.06);
        blip(990, 0.05, 0.09);
        break;
      case 'cancel':
        blip(520, 0, 0.06);
        blip(350, 0.05, 0.08);
        break;
      case 'denied':
        blip(140, 0, 0.14, 'sawtooth', 0.1);
        break;
      case 'open':
        blip(440, 0, 0.12, 'triangle', 0.18, 440);
        break;
      case 'step':
        blip(90, 0, 0.04, 'triangle', 0.05);
        break;
      case 'hit':
        blip(220, 0, 0.08, 'square', 0.12, -160);
        blip(70, 0, 0.1, 'triangle', 0.2, -30);
        break;
      case 'crit':
        blip(330, 0, 0.06, 'square', 0.14, -200);
        blip(90, 0.02, 0.18, 'sawtooth', 0.12, -50);
        break;
      case 'magic':
        blip(520, 0, 0.18, 'triangle', 0.1, 600);
        blip(780, 0.06, 0.16, 'sine', 0.08, -300);
        break;
      case 'heal':
        [523, 659, 784].forEach((f, i) => blip(f, i * 0.06, 0.14, 'sine', 0.09));
        break;
      case 'ko':
        blip(300, 0, 0.35, 'sawtooth', 0.08, -260);
        break;
      case 'victory':
        [392, 494, 587, 784].forEach((f, i) => blip(f, i * 0.1, i === 3 ? 0.45 : 0.12, 'square', 0.08));
        break;
      case 'levelup':
        [523, 659, 784, 1047].forEach((f, i) => blip(f, i * 0.07, 0.12, 'triangle', 0.1));
        break;
      case 'flee':
        [600, 450, 300].forEach((f, i) => blip(f, i * 0.05, 0.06, 'square', 0.06));
        break;
      case 'encounter':
        blip(110, 0, 0.3, 'sawtooth', 0.1, 220);
        blip(165, 0.08, 0.3, 'square', 0.06, 330);
        break;
      case 'chest':
        [392, 523, 659, 1047].forEach((f, i) => blip(f, i * 0.07, i === 3 ? 0.3 : 0.1, 'triangle', 0.11));
        break;
      case 'lever':
        blip(160, 0, 0.08, 'square', 0.08, -60);
        blip(240, 0.1, 0.14, 'sawtooth', 0.05, -120);
        blip(60, 0.18, 0.4, 'triangle', 0.16, -20);
        break;
      case 'lantern':
        blip(110, 0, 0.9, 'sawtooth', 0.04, 330);
        [523, 659, 784, 1047, 1319].forEach((f, i) => blip(f, 0.25 + i * 0.09, 0.5, 'sine', 0.08));
        break;
      case 'join':
        [392, 523, 659, 784, 659, 784].forEach((f, i) => blip(f, i * 0.08, i === 5 ? 0.4 : 0.1, 'square', 0.06));
        break;
      case 'door':
        blip(180, 0, 0.12, 'sawtooth', 0.05, -80);
        blip(120, 0.1, 0.16, 'triangle', 0.1, -40);
        break;
    }
  }
}

export const audio = new AudioEngine();
