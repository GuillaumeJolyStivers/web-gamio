import { audio } from './audio';

// Musique procédurale : plusieurs morceaux (darksynth, cyberwave, darkwave, synthwave
// noire, industriel…) en rotation selon la zone et l'étage. Chaque morceau est décrit par
// des motifs ; les couches suivent l'intensité du jeu :
//   0 exploration (nappe, basse) · 1 combat (+ batterie, arpège) · 2 boss (+ lead).
// Chaîne d'effets : compression « pompée » sur la grosse caisse, délai, réverbération.

type Style = 'menu' | 'station' | 'colonie' | 'ruche';
type Wave = OscillatorType;

interface Track {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  root: number; // note MIDI de la tonique
  scale: number[];
  prog: number[]; // degrés d'accord, une mesure chacun
  // motifs sur 16 doubles-croches (null = silence)
  bass: (number | null)[]; // degré relatif à l'accord
  bassOct: number;
  bassWave: Wave;
  bassDrive: number; // saturation 0..1
  kick: number[]; // 1 = coup
  snare: number[];
  hat: number[]; // 0 rien, 1 fermé, 2 ouvert
  clap?: boolean; // claps au lieu de caisse claire
  arp: (number | null)[];
  arpWave: Wave;
  lead: (number | null)[]; // 32 pas (2 mesures)
  leadWave: Wave;
  padWave: Wave;
  padBright: number; // ouverture du filtre de nappe (Hz)
  pump: number; // profondeur du pompage 0..1
  delay: number; // retour du délai 0..1
  reverb: number; // envoi en réverbération 0..1
  half?: boolean; // batterie en demi-temps
}

const _ = null;
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYG = [0, 1, 3, 5, 7, 8, 10];
const HARM = [0, 2, 3, 5, 7, 8, 11];

export const TRACKS: Record<string, Track> = {
  kessler: {
    id: 'kessler', name: 'Nuit de Kessler', genre: 'darksynth', bpm: 112, root: 45, scale: MINOR, prog: [0, 5, 3, 6],
    bass: [0, 0, 7, 0, 0, 0, 7, 0, 0, 0, 7, 0, 0, 7, 0, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.55,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1],
    arp: [0, 4, 7, 4, 0, 4, 7, 9, 0, 4, 7, 4, 2, 4, 7, 11], arpWave: 'square',
    lead: [7, _, _, 6, 4, _, 2, _, 4, _, _, _, _, _, _, _, 7, _, _, 9, 11, _, 9, _, 7, _, 6, _, 4, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1400, pump: 0.75, delay: 0.25, reverb: 0.35,
  },
  neon: {
    id: 'neon', name: 'Néon liquide', genre: 'cyberwave', bpm: 102, root: 50, scale: DORIAN, prog: [0, 3, 5, 4],
    bass: [0, _, _, 0, _, _, 4, _, 0, _, _, 0, _, 5, _, 4], bassOct: -1, bassWave: 'square', bassDrive: 0.2,
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], clap: true,
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1],
    arp: [0, 7, 4, 9, 7, 11, 9, 14, 0, 7, 4, 9, 7, 11, 9, 7], arpWave: 'triangle',
    lead: [9, _, 7, _, 4, _, _, _, 2, _, 4, _, 7, _, _, _, 9, _, 11, _, 14, _, 11, _, 9, _, _, _, 7, _, _, _], leadWave: 'square',
    padWave: 'sawtooth', padBright: 2200, pump: 0.5, delay: 0.45, reverb: 0.5,
  },
  hotes: {
    id: 'hotes', name: 'Les hôtes', genre: 'darkwave', bpm: 92, root: 40, scale: PHRYG, prog: [0, 1, 0, 6],
    bass: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.35,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], half: true,
    arp: [0, _, 3, _, 7, _, 3, _, 1, _, 3, _, 7, _, 8, _], arpWave: 'sine',
    lead: [7, _, _, _, 8, _, _, _, 7, _, 5, _, 3, _, _, _, 1, _, _, _, 0, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 800, pump: 0.3, delay: 0.35, reverb: 0.7,
  },
  orbite: {
    id: 'orbite', name: 'Orbite basse', genre: 'synthwave noire', bpm: 84, root: 47, scale: MINOR, prog: [0, 5, 2, 6],
    bass: [0, _, _, _, 0, _, 0, _, 0, _, _, _, 0, _, 4, _], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.15,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], half: true,
    arp: [0, 4, 7, 11, 14, 11, 7, 4, 0, 4, 7, 11, 14, 11, 7, 4], arpWave: 'triangle',
    lead: [11, _, _, _, 9, _, 7, _, 9, _, _, _, _, _, _, _, 7, _, _, _, 6, _, 4, _, 2, _, _, _, _, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1800, pump: 0.45, delay: 0.5, reverb: 0.65,
  },
  derive: {
    id: 'derive', name: 'Dérive', genre: 'darksynth industriel', bpm: 122, root: 38, scale: PHRYG, prog: [0, 0, 1, 6],
    bass: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 1, 0], bassOct: 0, bassWave: 'sawtooth', bassDrive: 0.9,
    kick: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1],
    arp: [0, _, 1, _, 0, _, 7, _, 0, _, 1, _, 8, _, 7, _], arpWave: 'square',
    lead: [7, 8, 7, _, 5, _, 3, _, 1, _, _, _, 0, _, _, _, 7, 8, 10, _, 8, _, 7, _, 5, _, 3, _, 1, _, _, _], leadWave: 'square',
    padWave: 'square', padBright: 900, pump: 0.8, delay: 0.2, reverb: 0.3,
  },
  course: {
    id: 'course', name: 'Course contre l\'hôte', genre: 'cyberpunk', bpm: 132, root: 45, scale: HARM, prog: [0, 5, 3, 4],
    bass: [0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 4, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.7,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 2],
    arp: [0, 2, 4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 11, 7, 4, 2], arpWave: 'square',
    lead: [7, _, 9, _, 11, _, 9, 7, 6, _, 4, _, 6, _, 7, _, 11, _, 14, _, 13, _, 11, _, 9, _, 7, _, 6, _, 4, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 2600, pump: 0.85, delay: 0.3, reverb: 0.4,
  },
  menu: {
    id: 'menu', name: 'Réimpression', genre: 'ambient darksynth', bpm: 70, root: 50, scale: MINOR, prog: [0, 5, 3, 4],
    bass: [0, _, _, _, _, _, _, _, 0, _, _, _, _, _, _, _], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.1,
    kick: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    arp: [0, _, _, 4, _, _, 7, _, _, 11, _, _, 7, _, _, _], arpWave: 'sine',
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 1100, pump: 0, delay: 0.5, reverb: 0.8,
  },
};

/** Morceaux joués dans chaque zone (rotation d'un étage à l'autre). */
const POOLS: Record<Style, string[]> = {
  menu: ['menu'],
  station: ['kessler', 'orbite', 'neon'],
  colonie: ['derive', 'kessler', 'hotes'],
  ruche: ['hotes', 'derive', 'orbite'],
};

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class Music {
  private bus: GainNode | null = null;
  private duck: GainNode | null = null; // nappe + basse, pompées par la grosse caisse
  private layers: Record<'pad' | 'bass' | 'drums' | 'arp' | 'lead', GainNode> | null = null;
  private timer: number | null = null;
  private track: Track = TRACKS.menu;
  private step = 0;
  private nextT = 0;
  private intensity = 0;
  private target = 0;
  private noise: AudioBuffer | null = null;
  private shaper: Float32Array | null = null;
  volume = 0.5;
  private pending: { style: Style; seed: number; boss: boolean } | null = null;
  /** Morceau en cours (affiché dans l'interface). */
  current = '';

  setVolume(v: number) {
    this.volume = v;
    if (this.bus && audio.ctx) this.bus.gain.setTargetAtTime(v * 0.55, audio.ctx.currentTime, 0.1);
  }

  /** 0 exploration, 1 combat, 2 boss */
  setIntensity(i: number) {
    this.target = i;
  }

  /** Lance la musique d'une zone ; `seed` choisit le morceau, `boss` le morceau de combat final. */
  start(style: Style, seed = 0, boss = false) {
    const ctx = audio.ctx;
    if (!ctx || !audio.master) {
      this.pending = { style, seed, boss };
      return;
    }
    this.pending = null;
    const pool = POOLS[style];
    const id = boss ? 'course' : pool[Math.abs(seed) % pool.length];
    if (this.track.id === id && this.timer !== null) return;
    this.stop();
    this.track = TRACKS[id];
    this.current = `${this.track.name} — ${this.track.genre}`;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.gain.setTargetAtTime(this.volume * 0.55, ctx.currentTime, 1.2);
    this.bus.connect(audio.master);
    // effets : délai pointé et réverbération synthétique
    const tr = this.track;
    const delay = ctx.createDelay(2);
    delay.delayTime.value = (60 / tr.bpm) * 0.75;
    const fb = ctx.createGain();
    fb.gain.value = tr.delay * 0.55;
    const dlp = ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 2400;
    const delayIn = ctx.createGain();
    delayIn.gain.value = tr.delay;
    delayIn.connect(delay);
    delay.connect(dlp).connect(fb).connect(delay);
    dlp.connect(this.bus);
    const conv = ctx.createConvolver();
    conv.buffer = this.impulse(2.6);
    const reverbIn = ctx.createGain();
    reverbIn.gain.value = tr.reverb * 0.6;
    reverbIn.connect(conv).connect(this.bus);
    this.duck = ctx.createGain();
    this.duck.connect(this.bus);
    const mk = (v: number, ducked: boolean, sends: [number, number]) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(ducked ? this.duck! : this.bus!);
      const sd = ctx.createGain();
      sd.gain.value = sends[0];
      g.connect(sd).connect(delayIn);
      const sr = ctx.createGain();
      sr.gain.value = sends[1];
      g.connect(sr).connect(reverbIn);
      return g;
    };
    this.layers = {
      pad: mk(0.5, true, [0, 0.8]),
      bass: mk(0.35, true, [0, 0]),
      drums: mk(0, false, [0, 0.25]),
      arp: mk(0, false, [0.8, 0.4]),
      lead: mk(0, false, [0.6, 0.6]),
    };
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    }
    if (!this.shaper) {
      this.shaper = new Float32Array(1024);
      for (let k = 0; k < 1024; k++) {
        const x = (k / 1023) * 2 - 1;
        this.shaper[k] = Math.tanh(x * 3.2);
      }
    }
    this.step = 0;
    this.nextT = ctx.currentTime + 0.1;
    this.intensity = this.target = 0;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  /** Démarre la musique en attente une fois l'audio débloqué. */
  resumePending() {
    if (this.pending) this.start(this.pending.style, this.pending.seed, this.pending.boss);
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
    this.duck = null;
    this.layers = null;
  }

  /** Réponse impulsionnelle de réverbération (bruit décroissant, stéréo). */
  private impulse(sec: number) {
    const ctx = audio.ctx!;
    const n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / n, 2.6);
    }
    return b;
  }

  private schedule() {
    const ctx = audio.ctx;
    if (!ctx || !this.layers) return;
    const t = ctx.currentTime;
    this.intensity += (this.target - this.intensity) * 0.05;
    const i = this.intensity;
    const L = this.layers;
    L.drums.gain.setTargetAtTime(Math.min(1, Math.max(0, i)) * 0.6, t, 0.4);
    L.arp.gain.setTargetAtTime(Math.min(1, Math.max(0, i - 0.2)) * 0.2 + (this.track.id === 'menu' ? 0.12 : 0), t, 0.5);
    L.lead.gain.setTargetAtTime(Math.max(0, i - 1.2) * 0.22, t, 0.5);
    L.bass.gain.setTargetAtTime(0.28 + Math.min(1, i) * 0.16, t, 0.5);
    L.pad.gain.setTargetAtTime(0.5 - Math.min(1, i) * 0.12, t, 0.8);
    const tr = this.track;
    const bpm = tr.bpm * (this.target >= 2 ? 1.06 : 1);
    const sixteenth = 60 / bpm / 4;
    while (this.nextT < t + 0.12) {
      this.playStep(this.step, this.nextT, sixteenth);
      this.nextT += sixteenth;
      this.step = (this.step + 1) % 64;
    }
  }

  private note(deg: number, octave = 0) {
    const tr = this.track;
    const n = tr.scale.length;
    const o = Math.floor(deg / n);
    const d = ((deg % n) + n) % n;
    return tr.root + tr.scale[d] + 12 * (o + octave);
  }

  private playStep(step: number, t: number, len: number) {
    const ctx = audio.ctx!;
    const L = this.layers!;
    const tr = this.track;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = tr.prog[bar % tr.prog.length];
    const combat = this.target >= 1;
    const boss = this.target >= 2;

    // nappe : accord tenu sur la mesure, filtre qui respire
    if (s === 0) {
      for (const [k, deg] of [chord, chord + 2, chord + 4, chord + 6].entries()) {
        if (k === 3 && tr.id !== 'neon' && tr.id !== 'orbite') continue;
        const f = mtof(this.note(deg, 0));
        for (const det of [-9, 8]) {
          const o = ctx.createOscillator();
          o.type = tr.padWave;
          o.frequency.value = f;
          o.detune.value = det + k * 2;
          const fl = ctx.createBiquadFilter();
          fl.type = 'lowpass';
          fl.Q.value = 2;
          fl.frequency.setValueAtTime(tr.padBright * 0.3, t);
          fl.frequency.linearRampToValueAtTime(tr.padBright, t + len * 8);
          fl.frequency.linearRampToValueAtTime(tr.padBright * 0.3, t + len * 16);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.042, t + len * 3);
          g.gain.linearRampToValueAtTime(0.0001, t + len * 16.5);
          o.connect(fl).connect(g).connect(L.pad);
          o.start(t);
          o.stop(t + len * 17);
        }
      }
    }
    // basse (exploration : une note sur quatre)
    const b = tr.bass[s];
    if (b !== null && (combat || s % 4 === 0)) this.bassNote(mtof(this.note(chord + b, tr.bassOct)), t, len * (combat ? 1.6 : 3.5), L.bass);
    // batterie
    const half = tr.half && !boss;
    if (tr.kick[s] && (combat || s % 8 === 0)) {
      this.kick(t, L.drums);
      this.pump(t, len);
    }
    if (tr.snare[s] && combat && (!half || s >= 8)) (tr.clap ? this.clap(t, L.drums) : this.snare(t, L.drums));
    if (tr.hat[s] && combat) this.hat(t, L.drums, tr.hat[s] === 2 ? 0.1 : 0.05, tr.hat[s] === 2);
    if (boss && s % 2 === 1) this.hat(t, L.drums, 0.035, false);
    // arpège
    const a = tr.arp[s];
    if (a !== null && (combat || tr.id === 'menu')) this.pluck(mtof(this.note(chord + a, 1)), t, len * 1.6, L.arp, tr.arpWave);
    // lead (boss)
    const ld = tr.lead[(bar % 2) * 16 + s];
    if (ld !== null && boss) this.leadNote(mtof(this.note(chord + ld, 1)), t, len * 2.6, L.lead, tr.leadWave);
  }

  /** Compression « pompée » : la nappe et la basse s'effacent à chaque grosse caisse. */
  private pump(t: number, len: number) {
    const d = this.duck;
    const depth = this.track.pump;
    if (!d || depth <= 0) return;
    d.gain.cancelScheduledValues(t);
    d.gain.setValueAtTime(1 - depth * 0.85, t);
    d.gain.linearRampToValueAtTime(1, t + len * 3.2);
  }

  private bassNote(freq: number, t: number, dur: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const tr = this.track;
    const o = ctx.createOscillator();
    o.type = tr.bassWave;
    o.frequency.value = freq;
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = freq / 2;
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 6;
    fl.frequency.setValueAtTime(1400 + tr.bassDrive * 1200, t);
    fl.frequency.exponentialRampToValueAtTime(140, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let src: AudioNode = fl;
    if (tr.bassDrive > 0.05 && this.shaper) {
      const ws = ctx.createWaveShaper();
      ws.curve = this.shaper as Float32Array<ArrayBuffer>;
      const pre = ctx.createGain();
      pre.gain.value = 0.6 + tr.bassDrive * 2;
      const post = ctx.createGain();
      post.gain.value = 0.5;
      fl.connect(pre).connect(ws).connect(post);
      src = post;
    }
    o.connect(fl);
    const sub = ctx.createGain();
    sub.gain.value = 0.5;
    o2.connect(sub).connect(g);
    src.connect(g);
    g.connect(out);
    o.start(t);
    o2.start(t);
    o.stop(t + dur + 0.05);
    o2.stop(t + dur + 0.05);
  }

  private kick(t: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(1.0, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.36);
    // attaque cliquante
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 3000;
    const gc = ctx.createGain();
    gc.gain.setValueAtTime(0.25, t);
    gc.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
    src.connect(f).connect(gc).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.02);
  }

  /** Caisse claire à réverbération « gated » (années 80). */
  private snare(t: number, out: AudioNode) {
    const ctx = audio.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 1900;
    f.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45, t);
    g.gain.setValueAtTime(0.32, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.22);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    const go = ctx.createGain();
    go.gain.setValueAtTime(0.3, t);
    go.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(go).connect(out);
    o.start(t);
    o.stop(t + 0.12);
  }

  private clap(t: number, out: AudioNode) {
    const ctx = audio.ctx!;
    for (const d of [0, 0.012, 0.024]) {
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1300;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.3, t + d);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + (d === 0.024 ? 0.16 : 0.02));
      src.connect(f).connect(g).connect(out);
      src.start(t + d, Math.random() * 0.5);
      src.stop(t + d + 0.18);
    }
  }

  private hat(t: number, out: AudioNode, v: number, open: boolean) {
    const ctx = audio.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.18 : 0.045));
    src.connect(f).connect(g).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + 0.2);
  }

  private pluck(freq: number, t: number, dur: number, out: AudioNode, wave: Wave) {
    const ctx = audio.ctx!;
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.value = freq;
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.setValueAtTime(4200, t);
    fl.frequency.exponentialRampToValueAtTime(600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl).connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private leadNote(freq: number, t: number, dur: number, out: AudioNode, wave: Wave) {
    const ctx = audio.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    g.gain.setValueAtTime(0.09, t + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const fl = ctx.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = 3200;
    fl.connect(g).connect(out);
    // deux oscillateurs désaccordés + vibrato
    for (const det of [-8, 8]) {
      const o = ctx.createOscillator();
      o.type = wave;
      o.frequency.value = freq;
      o.detune.value = det;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 5.5;
      const lg = ctx.createGain();
      lg.gain.value = 9;
      lfo.connect(lg).connect(o.detune);
      o.connect(fl);
      o.start(t);
      lfo.start(t);
      o.stop(t + dur + 0.05);
      lfo.stop(t + dur + 0.05);
    }
  }
}

export const music = new Music();
