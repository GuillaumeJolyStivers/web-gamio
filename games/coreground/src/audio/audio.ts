// Sons synthétisés en direct (WebAudio), aucun fichier audio :
// moteur selon le régime, crissements de pneus, vent, nitro, passage de
// rapport, chocs, petits jingles de score de glisse. L'audio ne démarre
// qu'après une interaction. Bouton et touche M pour tout couper.
// La musique (radio générée) est dans music.ts.

import type { CarState } from '../sim/types';
import { MusicPlayer, type Track } from './music';

const MUTE_KEY = 'web-gamio:coreground:muted';
const SETTINGS_KEY = 'web-gamio:coreground:audio';

export interface AudioSettings {
  music: boolean;
  musicVolume: number;
  sfxVolume: number;
}

function readSettings(): AudioSettings {
  const def: AudioSettings = { music: true, musicVolume: 0.7, sfxVolume: 0.8 };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
    return {
      music: typeof raw.music === 'boolean' ? raw.music : def.music,
      musicVolume: Number.isFinite(raw.musicVolume) ? Math.max(0, Math.min(1, raw.musicVolume)) : def.musicVolume,
      sfxVolume: Number.isFinite(raw.sfxVolume) ? Math.max(0, Math.min(1, raw.sfxVolume)) : def.sfxVolume,
    };
  } catch {
    return def;
  }
}

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function distortionCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 1024;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = ((1 + amount) * x) / (1 + amount * Math.abs(x));
  }
  return curve;
}

export class GameAudio {
  muted = readMuted();
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private noise!: AudioBuffer;
  private engine!: { o1: OscillatorNode; o2: OscillatorNode; o3: OscillatorNode; filter: BiquadFilterNode; gain: GainNode };
  private skid!: { filter: BiquadFilterNode; gain: GainNode };
  private wind!: { filter: BiquadFilterNode; gain: GainNode };
  private nitro!: { filter: BiquadFilterNode; gain: GainNode };
  private lastGear = 1;
  private lastImpact = 0;
  private lastChainTick = -1;
  private paused = false;
  /** Sortie générale (coupure du son), en aval des effets et de la musique. */
  private out!: GainNode;
  music: MusicPlayer | null = null;
  readonly settings = readSettings();
  /** Appelé à chaque nouveau morceau (affichage du titre). */
  onTrack: ((t: Track) => void) | null = null;

  /** À appeler sur une interaction de l'utilisateur (politique des navigateurs). */
  start(): void {
    if (this.ctx) {
      void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.noise = makeNoise(ctx);
    this.out = ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 1;
    this.master = ctx.createGain();
    this.master.gain.value = this.paused ? 0 : 0.7 * this.settings.sfxVolume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    this.master.connect(this.out);
    this.out.connect(comp).connect(ctx.destination);
    this.music = new MusicPlayer(ctx, this.out, this.noise, Math.floor(Math.random() * 6));
    this.music.onTrack = (t) => this.onTrack?.(t);
    this.music.setVolume(this.settings.musicVolume);
    if (this.settings.music) this.music.start();

    // Moteur : dent de scie + carré + sous-harmonique, saturés puis filtrés.
    const o1 = ctx.createOscillator();
    o1.type = 'sawtooth';
    const o2 = ctx.createOscillator();
    o2.type = 'square';
    const o3 = ctx.createOscillator();
    o3.type = 'sine';
    const mix = ctx.createGain();
    mix.gain.value = 0.5;
    const g2 = ctx.createGain();
    g2.gain.value = 0.35;
    const g3 = ctx.createGain();
    g3.gain.value = 0.9;
    o1.connect(mix);
    o2.connect(g2).connect(mix);
    o3.connect(g3).connect(mix);
    const shaper = ctx.createWaveShaper();
    shaper.curve = distortionCurve(6);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 3;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    mix.connect(shaper).connect(filter).connect(gain).connect(this.master);
    for (const o of [o1, o2, o3]) o.start();
    this.engine = { o1, o2, o3, filter, gain };

    this.skid = this.noiseLayer('bandpass', 1100, 2.2);
    this.wind = this.noiseLayer('lowpass', 420, 0.7);
    this.nitro = this.noiseLayer('bandpass', 2400, 1.4);
  }

  private noiseLayer(type: BiquadFilterType, freq: number, q: number): { filter: BiquadFilterNode; gain: GainNode } {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(0, Math.random() * 1.5);
    return { filter, gain };
  }

  setMuted(m: boolean): void {
    this.muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* stockage indisponible : le réglage ne sera pas retenu */
    }
    if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.settings));
    } catch {
      /* ignoré */
    }
  }

  setMusicEnabled(on: boolean): void {
    this.settings.music = on;
    this.saveSettings();
    if (!this.music) return;
    if (on) this.music.start();
    else this.music.stop();
  }

  setMusicVolume(v: number): void {
    this.settings.musicVolume = v;
    this.saveSettings();
    this.music?.setVolume(v);
  }

  setSfxVolume(v: number): void {
    this.settings.sfxVolume = v;
    this.saveSettings();
    if (this.ctx) this.master.gain.setTargetAtTime(this.paused ? 0 : 0.7 * v, this.ctx.currentTime, 0.05);
  }

  /** Coupe le son pendant la pause et sur l'écran titre. */
  setPaused(p: boolean): void {
    this.paused = p;
    if (this.ctx) this.master.gain.setTargetAtTime(p ? 0 : 0.7 * this.settings.sfxVolume, this.ctx.currentTime, 0.08);
  }

  /** Bip du compte à rebours (aigu pour le départ) et petit carillon d'arrivée. */
  beep(kind: 'low' | 'high' | 'finish'): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const notes = kind === 'finish' ? [660, 880, 1320] : [kind === 'high' ? 1046 : 523];
    notes.forEach((f, k) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.value = f;
      const t0 = ctx.currentTime + k * 0.11;
      const len = kind === 'high' ? 0.5 : 0.16;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.16 * Math.max(0.05, this.settings.sfxVolume), t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + len);
      o.connect(g).connect(this.out);
      o.start(t0);
      o.stop(t0 + len + 0.05);
    });
  }

  /** Met à jour les sons d'après l'état de la voiture du joueur. */
  update(s: CarState, throttle: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const speed = Math.hypot(s.vx, s.vz);

    // Moteur : fréquence selon le régime, timbre et volume selon l'accélérateur.
    const f = 34 + s.rpm * 165 + (s.boost ? 8 : 0);
    this.engine.o1.frequency.setTargetAtTime(f, t, 0.03);
    this.engine.o2.frequency.setTargetAtTime(f * 0.5 * 1.006, t, 0.03);
    this.engine.o3.frequency.setTargetAtTime(f * 0.5, t, 0.03);
    this.engine.filter.frequency.setTargetAtTime(260 + s.rpm * 2100 + throttle * 900, t, 0.05);
    this.engine.gain.gain.setTargetAtTime(0.13 + throttle * 0.17 + s.rpm * 0.06, t, 0.06);

    // Crissements : selon la glisse, hauteur selon la vitesse.
    const skid = s.slip > 0.3 && speed > 3 ? Math.min(1, (s.slip - 0.3) * 1.8) : 0;
    this.skid.gain.gain.setTargetAtTime(skid * 0.32, t, 0.05);
    this.skid.filter.frequency.setTargetAtTime(900 + Math.min(speed, 40) * 18, t, 0.1);

    // Vent : monte avec la vitesse.
    this.wind.gain.gain.setTargetAtTime(Math.min(1, speed / 55) ** 2 * 0.28, t, 0.2);
    this.wind.filter.frequency.setTargetAtTime(300 + speed * 14, t, 0.2);

    // Nitro : souffle aigu qui monte.
    this.nitro.gain.gain.setTargetAtTime(s.boost ? 0.22 : 0, t, s.boost ? 0.04 : 0.15);
    this.nitro.filter.frequency.setTargetAtTime(s.boost ? 3400 : 1800, t, 0.4);

    // Passage de rapport : petite coupure et claquement.
    if (s.gear !== this.lastGear && s.gear > 1 && s.gear > this.lastGear) {
      this.engine.gain.gain.setValueAtTime(0.05, t);
      this.burst(0.18, 1800, 0.06);
    }
    this.lastGear = s.gear;

    // Choc.
    if (s.impact > this.lastImpact + 0.12) this.burst(0.5 * s.impact + 0.2, 260, 0.25);
    this.lastImpact = s.impact;

    // Fin de chaîne de glisse : jingle (réussie) ou buzz (perdue).
    if (s.lastChainTick !== this.lastChainTick && this.lastChainTick !== -1) {
      if (s.lastChain > 0) this.chime([880, 1320, 1760]);
      else if (s.lastChain < 0) this.chime([220, 165], 'sawtooth');
    }
    this.lastChainTick = s.lastChainTick;
  }

  /** Bruit filtré bref (claquement, choc). */
  private burst(volume: number, freq: number, dur: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  private chime(freqs: number[], type: OscillatorType = 'triangle'): void {
    const ctx = this.ctx!;
    const t0 = ctx.currentTime;
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const g = ctx.createGain();
      const t = t0 + i * 0.07;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      o.connect(g).connect(this.master);
      o.start(t);
      o.stop(t + 0.3);
    });
  }
}
