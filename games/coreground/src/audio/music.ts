// Musique générée en direct (WebAudio) : une « radio » de morceaux originaux
// composés par un générateur à graine. Trois styles (synthé nocturne, breakbeat,
// deep house), tous les sons sont synthétisés (aucun fichier audio).
//
// Séquenceur à double-croches avec ordonnancement anticipé : un minuteur réveille
// le séquenceur toutes les 25 ms, qui programme les notes des 150 ms suivantes
// sur l'horloge audio (précise, indépendante des images).
//
// L'intensité (0..1) choisit les couches jouées : nappes seules au menu, basse et
// rythmique en balade, tout (arpège, charleston serré) pendant une épreuve.

type Style = 'synth' | 'breaks' | 'deep';

export interface Track {
  title: string;
  style: Style;
  bpm: number;
  seed: number;
  /** Tonique (numéro MIDI). */
  root: number;
}

export const STATION = 'Radio Coreground';

/** Programme de la radio : titres et graines originaux. */
export const TRACKS: Track[] = [
  { title: 'Néon Boulevard', style: 'synth', bpm: 100, seed: 11, root: 45 },
  { title: 'Pluie sur le viaduc', style: 'breaks', bpm: 132, seed: 27, root: 50 },
  { title: 'Rond-point, 3 h du matin', style: 'deep', bpm: 120, seed: 38, root: 43 },
  { title: 'Coupé bleu', style: 'synth', bpm: 106, seed: 52, root: 48 },
  { title: 'Les docks', style: 'breaks', bpm: 138, seed: 64, root: 41 },
  { title: 'Dernier métro', style: 'deep', bpm: 118, seed: 79, root: 46 },
];

/** Progressions en mineur (degrés en demi-tons depuis la tonique, qualité). */
const PROGRESSIONS: [number, 'm' | 'M'][][] = [
  [[0, 'm'], [8, 'M'], [3, 'M'], [10, 'M']],
  [[0, 'm'], [5, 'm'], [8, 'M'], [7, 'M']],
  [[0, 'm'], [10, 'M'], [8, 'M'], [10, 'M']],
  [[0, 'm'], [3, 'M'], [10, 'M'], [5, 'm']],
];

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** Partition d'un morceau : motifs sur 16 pas, générés une fois depuis la graine. */
interface Score {
  kick: number[];
  snare: number[];
  ghost: number[];
  hat: number[];
  open: number[];
  bass: (number | null)[];
  arp: number[];
  prog: [number, 'm' | 'M'][];
  /** Mesures par accord. */
  barsPerChord: number;
}

function compose(track: Track): Score {
  const r = rng(track.seed);
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const steps = (on: number[]) => Array.from({ length: 16 }, (_, i) => (on.includes(i) ? 1 : 0));
  let kick: number[], snare: number[], ghost: number[], hat: number[], open: number[];
  if (track.style === 'breaks') {
    kick = steps(pick([[0, 10], [0, 6, 10], [0, 3, 10, 11]]));
    snare = steps([4, 12]);
    ghost = steps(pick([[7, 9, 15], [2, 9, 14], [7, 13, 15]]));
    hat = Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? 1 : r() < 0.6 ? 0.5 : 0));
    open = steps(pick([[6], [14], [2, 14]]));
  } else if (track.style === 'deep') {
    kick = steps([0, 4, 8, 12]);
    snare = steps([4, 12]);
    ghost = steps(r() < 0.5 ? [15] : [11]);
    hat = steps([1, 3, 5, 7, 9, 11, 13, 15]).map((v) => v * 0.5);
    open = steps([2, 6, 10, 14]);
  } else {
    kick = steps(pick([[0, 8], [0, 8, 11], [0, 6, 8]]));
    snare = steps([4, 12]);
    ghost = steps(r() < 0.5 ? [14] : []);
    hat = Array.from({ length: 16 }, (_, i) => (i % 2 === 0 ? 0.8 : 0.4));
    open = steps([]);
  }
  // Ligne de basse : degrés relatifs à la tonique de l'accord (null = silence).
  const bass: (number | null)[] = [];
  for (let i = 0; i < 16; i++) {
    if (track.style === 'synth') bass.push(i % 2 === 0 ? 0 : r() < 0.5 ? 12 : 0);
    else if (track.style === 'deep') bass.push(i % 4 === 2 ? 0 : i % 4 === 3 && r() < 0.4 ? 7 : null);
    else bass.push(i === 0 || i === 3 || i === 6 || i === 10 ? pick([0, 0, 7, 12]) : r() < 0.15 ? 0 : null);
  }
  // Arpège : indices dans l'accord étendu (0..5).
  const arp = Array.from({ length: 16 }, () => Math.floor(r() * 6));
  return {
    kick, snare, ghost, hat, open, bass, arp,
    prog: pick(PROGRESSIONS),
    barsPerChord: track.style === 'deep' ? 2 : 1,
  };
}

export class MusicPlayer {
  private readonly bus: GainNode;
  private readonly tone: BiquadFilterNode;
  private readonly delaySend: GainNode;
  private readonly reverbSend: GainNode;
  private timer = 0;
  private nextTime = 0;
  private step = 0;
  private trackIndex: number;
  private score: Score;
  private intensity = 0.5;
  private playing = false;
  /** Appelé quand un nouveau morceau commence (titre pour l'affichage). */
  onTrack: ((t: Track) => void) | null = null;

  constructor(private readonly ctx: AudioContext, out: AudioNode, private readonly noise: AudioBuffer, start = 0) {
    this.trackIndex = start % TRACKS.length;
    this.score = compose(TRACKS[this.trackIndex]);
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.55;
    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 6000;
    this.bus.connect(this.tone).connect(out);

    // Écho (croche pointée) et réverbération synthétique.
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 0.35;
    const delay = ctx.createDelay(2);
    const fb = ctx.createGain();
    fb.gain.value = 0.38;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2400;
    this.delaySend.connect(delay).connect(damp).connect(fb).connect(delay);
    damp.connect(this.bus);
    this.delayNode = delay;

    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.3;
    const conv = ctx.createConvolver();
    conv.buffer = this.impulse(2.4);
    this.reverbSend.connect(conv).connect(this.bus);
    this.updateDelay();
  }

  private delayNode: DelayNode;

  private impulse(seconds: number): AudioBuffer {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  get track(): Track {
    return TRACKS[this.trackIndex];
  }

  private updateDelay(): void {
    const beat = 60 / this.track.bpm;
    this.delayNode.delayTime.value = beat * 0.75;
  }

  start(): void {
    if (this.playing) return;
    this.playing = true;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.onTrack?.(this.track);
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop(): void {
    this.playing = false;
    clearInterval(this.timer);
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** Volume de la musique (0..1). */
  setVolume(v: number): void {
    this.bus.gain.setTargetAtTime(0.55 * v, this.ctx.currentTime, 0.1);
  }

  /** 0 = menus (nappes), 0.7 = balade, 1 = épreuve. Filtre et couches suivent. */
  setIntensity(v: number): void {
    if (Math.abs(v - this.intensity) < 0.01) return;
    this.intensity = v;
    this.tone.frequency.setTargetAtTime(900 + v * v * 8000, this.ctx.currentTime, 0.6);
  }

  nextTrack(): void {
    this.trackIndex = (this.trackIndex + 1) % TRACKS.length;
    this.score = compose(this.track);
    this.step = 0;
    this.updateDelay();
    this.onTrack?.(this.track);
  }

  private schedule(): void {
    const ahead = this.ctx.currentTime + 0.15;
    // Onglet en arrière-plan : le minuteur ralentit, on ne rattrape pas le retard.
    if (this.nextTime < this.ctx.currentTime - 0.3) this.nextTime = this.ctx.currentTime + 0.05;
    while (this.nextTime < ahead) {
      this.playStep(this.step, this.nextTime);
      const sixteenth = 60 / this.track.bpm / 4;
      // Léger swing sur les breakbeats et la deep house.
      const swing = this.track.style === 'synth' ? 0 : (this.step % 2 === 0 ? 0.08 : -0.08) * sixteenth;
      this.nextTime += sixteenth + swing;
      this.step++;
      // 64 mesures par morceau, puis le suivant.
      if (this.step >= 16 * 64) this.nextTrack();
    }
  }

  /** Joue un pas (double-croche) : batterie, basse, nappe, arpège selon la section. */
  private playStep(step: number, t: number): void {
    const sc = this.score, tr = this.track;
    const i = step % 16;
    const bar = Math.floor(step / 16);
    // Structure : intro (4), couplet (12), break (8), refrain (16), break (8), refrain (16).
    const sectionBar = bar % 64;
    const intro = sectionBar < 4;
    const breakdown = (sectionBar >= 16 && sectionBar < 24) || (sectionBar >= 40 && sectionBar < 48);
    const chorus = (sectionBar >= 24 && sectionBar < 40) || sectionBar >= 48;
    const I = this.intensity;
    const chordIdx = Math.floor(bar / sc.barsPerChord) % sc.prog.length;
    const [deg, qual] = sc.prog[chordIdx];
    const chordRoot = tr.root + deg;
    const third = qual === 'm' ? 3 : 4;
    const fill = sectionBar % 8 === 7 && i >= 12;

    // Batterie.
    const drums = !breakdown && I > 0.35;
    if (drums && !intro && sc.kick[i] && I > 0.5) this.kick(t, 0.9);
    if (drums && !intro && (sc.snare[i] || (fill && i % 2 === 1))) this.snare(t, tr.style === 'deep' ? 'clap' : 'snare', fill ? 0.5 : 0.75);
    if (drums && !intro && sc.ghost[i]) this.snare(t, 'snare', 0.22);
    if (drums && sc.hat[i]) this.hat(t, false, sc.hat[i] * (chorus ? 0.32 : 0.24));
    if (drums && sc.open[i] && I > 0.6) this.hat(t, true, 0.16);
    if (breakdown && i === 0 && bar % 2 === 0 && I > 0.35) this.kick(t, 0.35);

    // Basse.
    const b = sc.bass[i];
    if (b !== null && !intro && I > 0.3 && !(breakdown && bar % 8 < 6)) {
      this.bass(t, mtof(chordRoot - 12 + b), tr.style === 'breaks' ? 0.22 : 0.16);
    }

    // Nappe : un accord par changement d'harmonie.
    if (i === 0 && bar % sc.barsPerChord === 0) {
      const dur = (60 / tr.bpm) * 4 * sc.barsPerChord;
      this.pad(t, [chordRoot + 12, chordRoot + 12 + third, chordRoot + 19, chordRoot + 22], dur, breakdown ? 0.06 : 0.045);
    }

    // Arpège (refrains, et en épreuve).
    if ((chorus || breakdown) && I > 0.75 && (tr.style !== 'deep' || i % 2 === 0)) {
      const notes = [0, third, 7, 10, 12, 12 + third];
      const n = chordRoot + 24 + notes[sc.arp[i]];
      this.arp(t, mtof(n), 0.05);
    }
    // Stabs d'accords pour la deep house.
    if (tr.style === 'deep' && !breakdown && !intro && (i === 3 || i === 10) && I > 0.5) {
      for (const n of [0, third, 7, 10]) this.stab(t, mtof(chordRoot + 12 + n), 0.035);
    }
  }

  // ---- Instruments ----

  private env(t: number, peak: number, attack: number, decay: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return g;
  }

  private kick(t: number, v: number): void {
    const o = this.ctx.createOscillator();
    o.frequency.setValueAtTime(155, t);
    o.frequency.exponentialRampToValueAtTime(44, t + 0.12);
    const g = this.env(t, v, 0.003, 0.34);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 0.4);
  }

  private noiseHit(t: number, type: BiquadFilterType, freq: number, q: number, v: number, decay: number): AudioNode {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.env(t, v, 0.002, decay);
    src.connect(f).connect(g).connect(this.bus);
    src.start(t, Math.random() * 1.5);
    src.stop(t + decay + 0.05);
    return g;
  }

  private snare(t: number, kind: 'snare' | 'clap', v: number): void {
    if (kind === 'clap') {
      for (let k = 0; k < 3; k++) this.noiseHit(t + k * 0.011, 'bandpass', 1300, 1.2, v * 0.7, 0.09);
      const tail = this.noiseHit(t + 0.03, 'bandpass', 1300, 1, v * 0.4, 0.2);
      tail.connect(this.reverbSend);
      return;
    }
    const body = this.noiseHit(t, 'bandpass', 1900, 0.8, v * 0.8, 0.17);
    body.connect(this.reverbSend);
    const o = this.ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const g = this.env(t, v * 0.5, 0.002, 0.1);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 0.15);
  }

  private hat(t: number, open: boolean, v: number): void {
    this.noiseHit(t, 'highpass', open ? 6500 : 8000, 0.5, v, open ? 0.24 : 0.045);
  }

  private bass(t: number, f: number, v: number): void {
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const o2 = this.ctx.createOscillator();
    o2.type = 'square';
    o2.frequency.value = f * 0.5;
    o2.detune.value = 6;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = 6;
    filt.frequency.setValueAtTime(180, t);
    filt.frequency.exponentialRampToValueAtTime(240 + this.intensity * 900, t + 0.02);
    filt.frequency.exponentialRampToValueAtTime(160, t + 0.2);
    const g = this.env(t, v, 0.005, 0.22);
    o.connect(filt);
    o2.connect(filt);
    filt.connect(g).connect(this.bus);
    o.start(t);
    o2.start(t);
    o.stop(t + 0.3);
    o2.stop(t + 0.3);
  }

  private pad(t: number, notes: number[], dur: number, v: number): void {
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + dur * 0.3);
    g.gain.setValueAtTime(v, t + dur * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05);
    filt.connect(g);
    g.connect(this.bus);
    g.connect(this.reverbSend);
    for (const n of notes) {
      for (const det of [-9, 9]) {
        const o = this.ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mtof(n);
        o.detune.value = det;
        o.connect(filt);
        o.start(t);
        o.stop(t + dur * 1.1);
      }
    }
  }

  private arp(t: number, f: number, v: number): void {
    const o = this.ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = f;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 2600;
    const g = this.env(t, v, 0.004, 0.14);
    o.connect(filt).connect(g);
    g.connect(this.bus);
    g.connect(this.delaySend);
    o.start(t);
    o.stop(t + 0.2);
  }

  private stab(t: number, f: number, v: number): void {
    const o = this.ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(2400, t);
    filt.frequency.exponentialRampToValueAtTime(500, t + 0.18);
    const g = this.env(t, v, 0.004, 0.2);
    o.connect(filt).connect(g);
    g.connect(this.bus);
    g.connect(this.delaySend);
    o.start(t);
    o.stop(t + 0.25);
  }
}
