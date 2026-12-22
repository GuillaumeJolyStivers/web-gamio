/**
 * Synthé chiptune WebAudio : ondes carrées à rapport cyclique variable (12,5 / 25 / 50 %),
 * triangle, bruit, cloche (FM douce) et nappe ; enveloppes ADSR, vibrato retardé.
 * Chaque note crée ses propres nœuds, libérés à la fin de la note.
 */
export type Inst = 'lead' | 'lead2' | 'arp' | 'pad' | 'bass' | 'bass2' | 'bell' | 'kick' | 'snare' | 'hat' | 'crash';
export const INSTS: Inst[] = ['lead', 'lead2', 'arp', 'pad', 'bass', 'bass2', 'bell', 'kick', 'snare', 'hat', 'crash'];

interface Patch {
  wave: 'p12' | 'p25' | 'p50' | 'tri' | 'noise' | 'sine' | 'saw';
  a: number;
  d: number;
  s: number;
  r: number;
  vol: number;
  vib?: number;
  vibDelay?: number;
  /** Filtre passe-bas (Hz). */
  lp?: number;
  /** Glissement de hauteur (demi-tons) pour les percussions. */
  drop?: number;
  /** Seconde oscillatrice (désaccord en centièmes). */
  detune?: number;
}

const PATCHES: Record<Inst, Patch> = {
  lead: { wave: 'p25', a: 0.01, d: 0.12, s: 0.6, r: 0.12, vol: 0.13, vib: 0.25, vibDelay: 0.22 },
  lead2: { wave: 'p50', a: 0.01, d: 0.1, s: 0.55, r: 0.1, vol: 0.11, vib: 0.18, vibDelay: 0.3 },
  arp: { wave: 'p12', a: 0.004, d: 0.16, s: 0.15, r: 0.06, vol: 0.08 },
  pad: { wave: 'saw', a: 0.35, d: 0.4, s: 0.7, r: 0.6, vol: 0.05, lp: 1400, detune: 9 },
  bass: { wave: 'tri', a: 0.005, d: 0.08, s: 0.85, r: 0.06, vol: 0.24 },
  bass2: { wave: 'p50', a: 0.004, d: 0.1, s: 0.6, r: 0.05, vol: 0.09, lp: 900 },
  bell: { wave: 'sine', a: 0.002, d: 0.9, s: 0.0, r: 0.4, vol: 0.12 },
  kick: { wave: 'sine', a: 0.001, d: 0.16, s: 0, r: 0.02, vol: 0.5, drop: 24 },
  snare: { wave: 'noise', a: 0.001, d: 0.13, s: 0, r: 0.03, vol: 0.16, lp: 6000 },
  hat: { wave: 'noise', a: 0.001, d: 0.035, s: 0, r: 0.01, vol: 0.06 },
  crash: { wave: 'noise', a: 0.002, d: 0.9, s: 0, r: 0.2, vol: 0.07 },
};

export function midiToHz(m: number): number {
  return 440 * 2 ** ((m - 69) / 12);
}

export class Synth {
  private waves = new Map<string, PeriodicWave>();
  private noise: AudioBuffer | null = null;
  /** Entrée du bus (avec écho) sur laquelle se branchent les notes. */
  readonly input: GainNode;
  private voices = 0;
  /** Polyphonie maximale (garde-fou en lecture ; levé pour un rendu hors-ligne). */
  maxVoices = 40;

  constructor(
    readonly ctx: BaseAudioContext,
    out: AudioNode,
  ) {
    // bus musique : léger filtre + écho (feedback filtré), comme une petite salle
    this.input = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 9000;
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.27;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const fbTone = ctx.createBiquadFilter();
    fbTone.type = 'lowpass';
    fbTone.frequency.value = 2400;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    this.input.connect(tone);
    tone.connect(out);
    tone.connect(delay);
    delay.connect(fbTone);
    fbTone.connect(fb);
    fb.connect(delay);
    fbTone.connect(wet);
    wet.connect(out);
  }

  private pulse(duty: number): PeriodicWave {
    const key = `p${duty}`;
    let w = this.waves.get(key);
    if (w) return w;
    const N = 48;
    const real = new Float32Array(N);
    const imag = new Float32Array(N);
    for (let n = 1; n < N; n++) real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
    w = this.ctx.createPeriodicWave(real, imag);
    this.waves.set(key, w);
    return w;
  }

  private noiseBuf(): AudioBuffer {
    if (this.noise) return this.noise;
    const len = this.ctx.sampleRate;
    const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    // bruit « 8 bits » : valeurs maintenues par paquets (grain plus rétro)
    let v = 0;
    for (let i = 0; i < len; i++) {
      if (i % 3 === 0) v = Math.random() * 2 - 1;
      d[i] = v;
    }
    this.noise = b;
    return b;
  }

  /** Joue une note. `vel` 0..1, `dur` en secondes (tenue avant relâchement). */
  note(time: number, inst: Inst, midi: number, dur: number, vel = 0.8, pan = 0): void {
    if (this.voices > this.maxVoices) return; // garde-fou de polyphonie
    const p = PATCHES[inst];
    const ctx = this.ctx;
    const g = ctx.createGain();
    const peak = p.vol * vel;
    const end = time + Math.max(dur, p.a + 0.01);
    // enveloppe ADSR
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + p.a);
    g.gain.setTargetAtTime(peak * p.s, time + p.a, p.d / 3 + 0.001);
    g.gain.setValueAtTime(p.s > 0 ? peak * p.s : 0.0001, end);
    g.gain.setTargetAtTime(0, end, p.r / 3 + 0.001);
    const stop = end + p.r + 0.05 + (p.s === 0 ? p.d : 0);
    let node: AudioNode = g;
    if (p.lp) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = p.lp;
      g.connect(f);
      node = f;
    }
    if (pan && 'createStereoPanner' in ctx) {
      const sp = (ctx as AudioContext).createStereoPanner();
      sp.pan.value = pan;
      node.connect(sp);
      node = sp;
    }
    node.connect(this.input);
    const sources: AudioScheduledSourceNode[] = [];
    if (p.wave === 'noise') {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf();
      src.loop = true;
      // hauteur du bruit : plus aigu pour les cymbales
      src.playbackRate.value = inst === 'hat' || inst === 'crash' ? 1.6 : 0.8;
      src.connect(g);
      sources.push(src);
    } else {
      const mk = (detune = 0) => {
        const o = ctx.createOscillator();
        if (p.wave === 'p12') o.setPeriodicWave(this.pulse(0.125));
        else if (p.wave === 'p25') o.setPeriodicWave(this.pulse(0.25));
        else if (p.wave === 'p50') o.setPeriodicWave(this.pulse(0.5));
        else o.type = p.wave === 'tri' ? 'triangle' : p.wave === 'saw' ? 'sawtooth' : 'sine';
        const hz = midiToHz(midi);
        o.frequency.setValueAtTime(p.drop ? hz * 2 ** (p.drop / 12) : hz, time);
        if (p.drop) o.frequency.exponentialRampToValueAtTime(hz, time + 0.08);
        o.detune.value = detune;
        if (p.vib) {
          const lfo = ctx.createOscillator();
          const lg = ctx.createGain();
          lfo.frequency.value = 5.5;
          lg.gain.setValueAtTime(0, time);
          lg.gain.setValueAtTime(0, time + (p.vibDelay ?? 0));
          lg.gain.linearRampToValueAtTime(p.vib * 30, time + (p.vibDelay ?? 0) + 0.2);
          lfo.connect(lg).connect(o.detune);
          lfo.start(time);
          lfo.stop(stop);
        }
        o.connect(g);
        sources.push(o);
      };
      mk();
      if (p.detune) mk(p.detune);
      if (inst === 'bell') {
        // cloche : partiel inharmonique qui s'éteint vite
        const o2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        o2.frequency.value = midiToHz(midi) * 2.76;
        g2.gain.setValueAtTime(peak * 0.5, time);
        g2.gain.setTargetAtTime(0, time, 0.08);
        o2.connect(g2).connect(node === g ? this.input : node);
        o2.start(time);
        o2.stop(stop);
      }
    }
    this.voices++;
    for (const s of sources) {
      s.start(time);
      s.stop(stop);
    }
    sources[0].onended = () => {
      this.voices--;
      g.disconnect();
    };
  }
}
