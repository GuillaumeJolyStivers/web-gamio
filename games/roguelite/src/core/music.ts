import { audio } from './audio';

// Musique procédurale à couches, pilotée par l'intensité du jeu :
//   0 exploration (nappe + basse lente) · 1 combat (+ batterie, arpège) · 2 boss (+ lead, tempo)
// Séquenceur à anticipation sur l'horloge WebAudio.

type Style = 'menu' | 'station' | 'colonie' | 'ruche';

const SCALES: Record<Style, { root: number; scale: number[]; prog: number[]; bpm: number }> = {
  menu: { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 4], bpm: 70 },
  station: { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 3, 6], bpm: 96 },
  colonie: { root: 45, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 6, 4], bpm: 100 },
  ruche: { root: 40, scale: [0, 1, 3, 5, 6, 8, 10], prog: [0, 1, 4, 0], bpm: 88 },
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class Music {
  private bus: GainNode | null = null;
  private layers: Record<'pad' | 'bass' | 'drums' | 'arp' | 'lead', GainNode> | null = null;
  private timer: number | null = null;
  private style: Style = 'menu';
  private step = 0;
  private nextT = 0;
  private intensity = 0;
  private target = 0;
  private noise: AudioBuffer | null = null;
  volume = 0.5;
  private pending: Style | null = null;

  setVolume(v: number) {
    this.volume = v;
    if (this.bus && audio.ctx) this.bus.gain.setTargetAtTime(v * 0.55, audio.ctx.currentTime, 0.1);
  }

  /** 0 exploration, 1 combat, 2 boss */
  setIntensity(i: number) {
    this.target = i;
  }

  start(style: Style) {
    const ctx = audio.ctx;
    if (!ctx || !audio.master) {
      this.pending = style;
      return;
    }
    this.pending = null;
    if (this.style === style && this.timer !== null) return;
    this.stop();
    this.style = style;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.gain.setTargetAtTime(this.volume * 0.55, ctx.currentTime, 1.2);
    this.bus.connect(audio.master);
    const mk = (v: number) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(this.bus!);
      return g;
    };
    this.layers = { pad: mk(0.5), bass: mk(0.35), drums: mk(0), arp: mk(0), lead: mk(0) };
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    }
    this.step = 0;
    this.nextT = ctx.currentTime + 0.1;
    this.intensity = this.target = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  /** Démarre la musique en attente une fois l'audio débloqué. */
  resumePending() {
    if (this.pending) this.start(this.pending);
  }

  stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    const ctx = audio.ctx;
    if (this.bus && ctx) {
      const b = this.bus;
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => b.disconnect(), 1500);
    }
    this.bus = null;
    this.layers = null;
  }

  private schedule() {
    const ctx = audio.ctx;
    if (!ctx || !this.layers) return;
    // fondus de couches selon l'intensité
    const t = ctx.currentTime;
    this.intensity += (this.target - this.intensity) * 0.05;
    const i = this.intensity;
    const L = this.layers;
    L.drums.gain.setTargetAtTime(Math.min(1, Math.max(0, i)) * 0.55, t, 0.4);
    L.arp.gain.setTargetAtTime(Math.min(1, Math.max(0, i - 0.2)) * 0.22, t, 0.5);
    L.lead.gain.setTargetAtTime(Math.max(0, i - 1.2) * 0.2, t, 0.5);
    L.bass.gain.setTargetAtTime(0.3 + Math.min(1, i) * 0.15, t, 0.5);
    L.pad.gain.setTargetAtTime(0.5 - Math.min(1, i) * 0.15, t, 0.8);
    const cfg = SCALES[this.style];
    const bpm = cfg.bpm * (this.target >= 2 ? 1.25 : this.target >= 1 ? 1.12 : 1);
    const sixteenth = 60 / bpm / 4;
    while (this.nextT < t + 0.12) {
      this.playStep(this.step, this.nextT, sixteenth);
      this.nextT += sixteenth;
      this.step = (this.step + 1) % 64;
    }
  }

  private note(deg: number, octave = 0) {
    const cfg = SCALES[this.style];
    const n = cfg.scale.length;
    const o = Math.floor(deg / n);
    const d = ((deg % n) + n) % n;
    return cfg.root + cfg.scale[d] + 12 * (o + octave);
  }

  private playStep(step: number, t: number, len: number) {
    const ctx = audio.ctx!;
    const L = this.layers!;
    const cfg = SCALES[this.style];
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = cfg.prog[bar % cfg.prog.length];
    const combat = this.target >= 1;
    const boss = this.target >= 2;

    // nappe : un accord par mesure
    if (s === 0) {
      for (const [k, deg] of [chord, chord + 2, chord + 4].entries()) {
        const f = mtof(this.note(deg, 0));
        for (const det of [-6, 7]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = f;
          o.detune.value = det + k;
          const fl = ctx.createBiquadFilter();
          fl.type = 'lowpass';
          fl.frequency.setValueAtTime(400, t);
          fl.frequency.linearRampToValueAtTime(this.style === 'ruche' ? 700 : 1100, t + len * 8);
          fl.frequency.linearRampToValueAtTime(400, t + len * 16);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.05, t + len * 4);
          g.gain.linearRampToValueAtTime(0.0001, t + len * 16.5);
          o.connect(fl).connect(g).connect(L.pad);
          o.start(t);
          o.stop(t + len * 17);
        }
      }
    }
    // basse
    const bassHit = combat ? s % 2 === 0 : s % 8 === 0;
    if (bassHit) {
      const deg = chord + (combat && s % 8 === 6 ? 4 : 0);
      const o = ctx.createOscillator();
      o.type = this.style === 'colonie' ? 'square' : 'sawtooth';
      o.frequency.value = mtof(this.note(deg, -1));
      const fl = ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.setValueAtTime(combat ? 900 : 500, t);
      fl.frequency.exponentialRampToValueAtTime(120, t + len * 1.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * (combat ? 1.8 : 6));
      o.connect(fl).connect(g).connect(L.bass);
      o.start(t);
      o.stop(t + len * 7);
    }
    // batterie
    if (s % 4 === 0 && (combat || s % 8 === 0)) this.kick(t, L.drums);
    if (s === 4 || s === 12) this.snare(t, L.drums);
    if (s % 2 === 0 || (boss && s % 2 === 1)) this.hat(t, L.drums, s % 4 === 2 ? 0.12 : 0.06);
    // arpège
    if (combat) {
      const pattern = [0, 2, 4, 7, 4, 2, 0, 4];
      const deg = chord + pattern[s % 8];
      this.pluck(mtof(this.note(deg, 1)), t, len * 1.5, L.arp);
    }
    // lead du boss
    if (boss && (s === 0 || s === 6 || s === 10)) {
      const melody = [4, 3, 2, 0, 4, 5, 4, 2];
      const deg = chord + melody[(bar * 3 + Math.floor(s / 5)) % melody.length];
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mtof(this.note(deg, 1));
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len * 5);
      o.connect(g).connect(L.lead);
      o.start(t);
      o.stop(t + len * 6);
    }
  }

  private kick(t: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.32);
  }

  private snare(t: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.2);
  }

  private hat(t: number, out: AudioNode, v: number) {
    const ctx = audio.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.06);
  }

  private pluck(freq: number, t: number, dur: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
}

export const music = new Music();
