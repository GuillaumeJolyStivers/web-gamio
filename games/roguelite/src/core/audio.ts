// Effets sonores synthétisés en WebAudio. Démarre après la première interaction.

type Sfx =
  | 'rifle' | 'rail' | 'arc' | 'reload' | 'empty' | 'hit' | 'crit' | 'kill' | 'hurt'
  | 'explode' | 'enemyShot' | 'pickup' | 'core' | 'artifact' | 'ability' | 'dash'
  | 'exit' | 'ui' | 'levelup' | 'boss' | 'shieldBreak' | 'step' | 'land' | 'elevator' | 'hint'
  | 'shotgun' | 'launcher' | 'plasma' | 'minigun' | 'throw' | 'swap' | 'slide' | 'doorLock' | 'doorOpen' | 'aim'
  | 'magOut' | 'magIn' | 'cock' | 'shell' | 'breakOpen' | 'breakClose' | 'cellOut' | 'cellIn' | 'charge' | 'melee' | 'meleeHit' | 'servo' | 'torch' | 'gnaw'
  | 'pulse' | 'signalWave';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export class Audio {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private ambient: { stop(): void } | null = null;
  private last: Partial<Record<Sfx, number>> = {};
  volume = 0.7;
  muted = false;

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    // compresseur en sortie : des tirs plus forts sans saturer
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    this.master.connect(comp).connect(this.ctx.destination);
    this.applyVolume();
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
  }

  applyVolume() {
    if (this.master) this.master.gain.value = this.muted ? 0 : this.volume * 0.6;
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolume();
  }

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  private out: AudioNode | null = null;

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    this.env(g, t, 0.005, vol, dur);
    o.connect(g).connect(this.out ?? this.master!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  /** Claquement très court (attaque d'un tir). */
  private crack(vol: number, delay = 0) {
    this.noise(0.018, vol, 'highpass', 3500, 1800, 0.7, delay);
  }

  /** Coup sourd dans les basses (corps d'un tir). */
  private thump(f0: number, f1: number, dur: number, vol: number, delay = 0) {
    this.tone('sine', f0, f1, dur, vol, delay);
  }

  /** Queue d'écho : bruit filtré qui s'éteint lentement. */
  private tail(dur: number, vol: number, f0: number, f1: number, delay = 0.02) {
    this.noise(dur, vol, 'lowpass', f0, f1, 0.8, delay);
  }

  private noise(dur: number, vol: number, filterType: BiquadFilterType, f0: number, f1: number, q = 1, delay = 0) {
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    this.env(g, t, 0.003, vol, dur);
    src.connect(f).connect(g).connect(this.out ?? this.master!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  /** Position et orientation de l'auditeur (la caméra). */
  setListener(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const l = this.ctx?.listener;
    if (!l) return;
    if (l.positionX) {
      const t = this.ctx!.currentTime;
      l.positionX.setValueAtTime(x, t);
      l.positionY.setValueAtTime(y, t);
      l.positionZ.setValueAtTime(z, t);
      l.forwardX.setValueAtTime(fx, t);
      l.forwardY.setValueAtTime(fy, t);
      l.forwardZ.setValueAtTime(fz, t);
      l.upX.setValueAtTime(0, t);
      l.upY.setValueAtTime(1, t);
      l.upZ.setValueAtTime(0, t);
    } else {
      l.setPosition(x, y, z);
      l.setOrientation(fx, fy, fz, 0, 1, 0);
    }
  }

  /** Joue un son, spatialisé si une position est fournie. */
  play(s: Sfx, vol = 1, pos?: Vec3) {
    if (!this.ctx || !this.master || this.muted) return;
    if (pos) {
      const pan = this.ctx.createPanner();
      pan.panningModel = 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = 3;
      pan.maxDistance = 60;
      pan.rolloffFactor = 1.1;
      if (pan.positionX) {
        pan.positionX.value = pos.x;
        pan.positionY.value = pos.y;
        pan.positionZ.value = pos.z;
      } else pan.setPosition(pos.x, pos.y, pos.z);
      pan.connect(this.master);
      this.out = pan;
      // le panner est libéré par le ramasse-miettes une fois les sources terminées
    }
    try {
      this.playRaw(s, vol);
    } finally {
      this.out = null;
    }
  }

  private playRaw(s: Sfx, vol: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // limite de répétition pour éviter la saturation
    const minGap: Partial<Record<Sfx, number>> = { plasma: 0.06, minigun: 0.05, hit: 0.03, meleeHit: 0.05, enemyShot: 0.04, core: 0.04, hurt: 0.08, kill: 0.03 };
    const gap = minGap[s] ?? 0;
    if (gap && now - (this.last[s] ?? 0) < gap) return;
    this.last[s] = now;
    const v = vol;
    switch (s) {
      case 'rifle':
        this.crack(0.55 * v);
        this.noise(0.09, 0.75 * v, 'lowpass', 4200, 500, 1);
        this.thump(150, 45, 0.13, 0.6 * v);
        this.tone('square', 230, 70, 0.06, 0.12 * v);
        this.tail(0.35, 0.16 * v, 900, 180);
        break;
      case 'rail':
        this.crack(0.7 * v);
        this.tone('sawtooth', 2400, 60, 0.3, 0.26 * v);
        this.noise(0.3, 0.5 * v, 'bandpass', 6000, 300, 2);
        this.thump(110, 30, 0.42, 0.85 * v);
        this.tone('sine', 2600, 2400, 0.22, 0.06 * v, 0.02);
        this.tail(0.8, 0.24 * v, 1400, 140);
        break;
      case 'arc':
        this.noise(0.06, 0.32 * v, 'bandpass', 2600 + Math.random() * 1800, 1100, 6);
        this.tone('square', 900 + Math.random() * 500, 260, 0.05, 0.08 * v);
        this.thump(95, 60, 0.05, 0.18 * v);
        this.noise(0.03, 0.18 * v, 'highpass', 5000, 3000, 1, 0.03);
        break;
      case 'reload':
        this.noise(0.05, 0.25 * v, 'highpass', 2000, 2000, 1);
        this.noise(0.06, 0.3 * v, 'highpass', 1500, 1500, 1, 0.25);
        this.tone('square', 500, 700, 0.04, 0.06 * v, 0.3);
        break;
      case 'empty':
        this.tone('square', 1200, 1100, 0.03, 0.08 * v);
        break;
      case 'hit':
        this.tone('square', 1400, 900, 0.04, 0.08 * v);
        break;
      case 'crit':
        this.tone('triangle', 2200, 1400, 0.08, 0.14 * v);
        this.tone('square', 1500, 1500, 0.04, 0.05 * v);
        break;
      case 'kill':
        this.tone('sawtooth', 400, 60, 0.25, 0.14 * v);
        this.noise(0.25, 0.25 * v, 'lowpass', 1500, 100, 1);
        break;
      case 'hurt':
        this.tone('sawtooth', 160, 70, 0.18, 0.25 * v);
        this.noise(0.1, 0.2 * v, 'lowpass', 900, 200, 1);
        break;
      case 'explode':
        this.noise(0.7, 0.8 * v, 'lowpass', 1800, 60, 0.8);
        this.tone('sine', 110, 30, 0.6, 0.6 * v);
        break;
      case 'gnaw':
        // charognard : déchirures humides et craquements sourds
        this.noise(0.16, 0.16 * v, 'bandpass', 900, 260, 2.5);
        this.noise(0.12, 0.12 * v, 'bandpass', 700, 200, 3, 0.22);
        this.tone('sawtooth', 85, 55, 0.12, 0.05 * v, 0.1);
        this.noise(0.05, 0.1 * v, 'highpass', 2600, 1800, 1, 0.38);
        break;
      case 'enemyShot':
        this.tone('square', 700, 220, 0.12, 0.07 * v);
        break;
      case 'pickup':
        this.tone('sine', 520, 1040, 0.15, 0.2 * v);
        this.tone('sine', 780, 1560, 0.15, 0.12 * v, 0.06);
        break;
      case 'core':
        this.tone('triangle', 1300 + Math.random() * 300, 2200, 0.06, 0.07 * v);
        break;
      case 'artifact':
        [523, 659, 784, 1046].forEach((f, k) => this.tone('triangle', f, f, 0.4, 0.18 * v, k * 0.1));
        break;
      case 'ability':
        this.tone('sawtooth', 120, 600, 0.35, 0.2 * v);
        this.noise(0.4, 0.2 * v, 'bandpass', 400, 3000, 3);
        break;
      case 'dash':
        this.noise(0.25, 0.4 * v, 'bandpass', 600, 4000, 2);
        this.tone('sine', 300, 1200, 0.2, 0.15 * v);
        break;
      case 'exit':
        this.tone('sine', 200, 800, 1.2, 0.25 * v);
        this.noise(1.2, 0.2 * v, 'bandpass', 300, 2000, 4);
        break;
      case 'ui':
        this.tone('square', 880, 880, 0.03, 0.05 * v);
        break;
      case 'levelup':
        [392, 523, 659, 784, 1046].forEach((f, k) => this.tone('square', f, f, 0.18, 0.08 * v, k * 0.08));
        break;
      case 'pulse':
        // Puits : une impulsion du signal, battement grave et sourd
        this.tone('sine', 82, 46, 0.32, 0.5 * v);
        this.tone('triangle', 164, 120, 0.08, 0.12 * v);
        break;
      case 'signalWave':
        // l'onde : souffle qui monte du fond, accord grave qui se déchire
        this.tone('sawtooth', 41, 110, 2.4, 0.22 * v);
        this.tone('sawtooth', 61.5, 165, 2.4, 0.16 * v);
        this.noise(2.6, 0.3 * v, 'bandpass', 120, 1800, 0.8);
        break;
      case 'boss':
        this.tone('sawtooth', 55, 40, 2, 0.35 * v);
        this.tone('sawtooth', 58, 41, 2, 0.3 * v);
        this.noise(2, 0.2 * v, 'lowpass', 400, 60, 1);
        break;
      case 'shotgun':
        this.crack(0.85 * v);
        this.noise(0.2, 1.0 * v, 'lowpass', 2600, 180, 1);
        this.thump(95, 32, 0.28, 0.95 * v);
        this.tone('square', 140, 50, 0.1, 0.12 * v);
        this.tail(0.65, 0.3 * v, 650, 110);
        break;
      case 'launcher':
        this.thump(75, 38, 0.22, 0.85 * v);
        this.noise(0.16, 0.55 * v, 'bandpass', 420, 150, 1.5);
        this.tone('sine', 320, 80, 0.09, 0.3 * v);
        this.noise(0.04, 0.25 * v, 'highpass', 2500, 2000, 1);
        break;
      case 'plasma':
        this.noise(0.09, 0.28 * v, 'bandpass', 1600 + Math.random() * 600, 900, 1.2);
        this.tone('sawtooth', 75, 55, 0.08, 0.09 * v);
        this.noise(0.05, 0.1 * v, 'highpass', 4000, 6000, 1);
        break;
      case 'minigun':
        this.crack(0.32 * v);
        this.noise(0.05, 0.5 * v, 'lowpass', 3200, 600, 1);
        this.thump(130, 60, 0.05, 0.32 * v);
        break;
      case 'melee':
        // gantelet hydraulique : souffle d'air + piston
        this.noise(0.16, 0.38 * v, 'bandpass', 500, 2200, 1.6);
        this.noise(0.05, 0.22 * v, 'highpass', 3000, 1500, 1, 0.02);
        this.tone('sawtooth', 110, 60, 0.08, 0.08 * v);
        break;
      case 'meleeHit':
        // impact sourd et métallique
        this.thump(85, 35, 0.2, 1.0 * v);
        this.noise(0.12, 0.7 * v, 'lowpass', 1800, 150, 1);
        this.tone('square', 190, 60, 0.07, 0.14 * v);
        this.tail(0.3, 0.14 * v, 700, 120);
        break;
      case 'torch':
        // interrupteur de la lampe : double clic sec
        this.noise(0.02, 0.35 * v, 'highpass', 3500, 2500, 1);
        this.tone('square', 1800, 1400, 0.015, 0.06 * v);
        this.noise(0.02, 0.25 * v, 'highpass', 2800, 2000, 1, 0.05);
        break;
      case 'servo':
        this.tone('sawtooth', 160, 420, 0.35, 0.1 * v);
        this.noise(0.35, 0.18 * v, 'bandpass', 900, 3200, 3);
        break;
      case 'throw':
        this.noise(0.15, 0.2 * v, 'bandpass', 700, 2500, 2);
        break;
      case 'swap':
        this.noise(0.05, 0.2 * v, 'highpass', 2500, 2500, 1);
        this.noise(0.05, 0.25 * v, 'highpass', 1800, 1800, 1, 0.12);
        break;
      case 'slide':
        this.noise(0.4, 0.25 * v, 'lowpass', 1500, 300, 1);
        break;
      case 'step':
        this.noise(0.06, 0.12 * v, 'lowpass', 700 + Math.random() * 300, 150, 1);
        break;
      case 'land':
        this.noise(0.12, 0.3 * v, 'lowpass', 600, 80, 1);
        this.tone('sine', 90, 40, 0.1, 0.2 * v);
        break;
      case 'elevator':
        this.tone('sawtooth', 70, 45, 2.2, 0.15 * v);
        this.noise(2.2, 0.25 * v, 'bandpass', 200, 900, 2);
        [330, 440, 554].forEach((f, k) => this.tone('sine', f, f, 0.3, 0.08 * v, 0.2 + k * 0.12));
        break;
      case 'hint':
        this.tone('sine', 1320, 1320, 0.08, 0.06 * v);
        this.tone('sine', 1760, 1760, 0.1, 0.05 * v, 0.07);
        break;
      case 'magOut':
        this.noise(0.04, 0.32 * v, 'highpass', 2600, 2200, 1);
        this.tone('square', 620, 380, 0.03, 0.08 * v);
        this.noise(0.09, 0.16 * v, 'bandpass', 1200, 700, 2, 0.04);
        break;
      case 'magIn':
        this.noise(0.05, 0.55 * v, 'lowpass', 1900, 500, 1);
        this.tone('square', 300, 180, 0.035, 0.16 * v);
        this.noise(0.02, 0.35 * v, 'highpass', 3500, 3000, 1, 0.035);
        break;
      case 'cock':
        this.noise(0.03, 0.42 * v, 'highpass', 3000, 2500, 1);
        this.tone('square', 820, 520, 0.03, 0.1 * v);
        this.noise(0.04, 0.48 * v, 'highpass', 2000, 1500, 1, 0.1);
        this.tone('square', 600, 380, 0.03, 0.1 * v, 0.1);
        break;
      case 'shell':
        this.noise(0.04, 0.3 * v, 'bandpass', 2600, 1500, 3);
        this.tone('triangle', 1250, 900, 0.035, 0.09 * v);
        break;
      case 'breakOpen':
        this.noise(0.05, 0.36 * v, 'highpass', 1800, 1400, 1);
        this.tone('sine', 320, 170, 0.09, 0.16 * v);
        break;
      case 'breakClose':
        this.noise(0.05, 0.6 * v, 'lowpass', 2600, 500, 1);
        this.tone('square', 230, 120, 0.05, 0.2 * v);
        break;
      case 'cellOut':
        this.noise(0.28, 0.25 * v, 'highpass', 3000, 6500, 1);
        this.tone('sine', 620, 190, 0.22, 0.1 * v);
        break;
      case 'cellIn':
        this.noise(0.06, 0.5 * v, 'lowpass', 1600, 300, 1);
        this.tone('square', 260, 150, 0.045, 0.16 * v);
        break;
      case 'charge':
        this.tone('sawtooth', 120, 900, 0.45, 0.1 * v);
        this.tone('sine', 400, 1700, 0.45, 0.07 * v);
        break;
      case 'shieldBreak':
        this.noise(0.3, 0.4 * v, 'highpass', 3000, 800, 1);
        this.tone('triangle', 1600, 200, 0.3, 0.12 * v);
        break;
      case 'doorLock':
        // vérins + claquement + alarme courte
        this.noise(0.5, 0.35 * v, 'bandpass', 400, 120, 1.5);
        this.tone('sawtooth', 110, 55, 0.45, 0.14 * v);
        this.noise(0.08, 0.5 * v, 'lowpass', 900, 100, 1, 0.45);
        [0, 0.22].forEach(d => this.tone('square', 880, 660, 0.14, 0.05 * v, 0.55 + d));
        break;
      case 'doorOpen':
        this.noise(0.6, 0.28 * v, 'bandpass', 180, 600, 1.5);
        this.tone('sine', 80, 160, 0.6, 0.12 * v);
        this.tone('sine', 990, 1320, 0.12, 0.05 * v, 0.6);
        break;
      case 'aim':
        this.noise(0.05, 0.12 * v, 'highpass', 2500, 2500, 1);
        break;
    }
  }

  startAmbient(style: string) {
    this.stopAmbient();
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 2);
    out.connect(this.master);
    const nodes: AudioScheduledSourceNode[] = [];
    const base = style === 'ruche' ? 41 : style === 'colonie' ? 49 : style === 'cite' ? 35 : style === 'puits' ? 29 : 55;
    for (const mul of [1, 1.5, 2.01]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = base * mul;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 220;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + mul * 0.03;
      const lg = ctx.createGain();
      lg.gain.value = 120;
      lfo.connect(lg).connect(f.frequency);
      const g = ctx.createGain();
      g.gain.value = 0.25 / mul;
      o.connect(f).connect(g).connect(out);
      o.start();
      lfo.start();
      nodes.push(o, lfo);
    }
    // souffle (vent / ventilation / respiration)
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = style === 'colonie' ? 500 : 250;
    f.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.value = style === 'colonie' ? 0.35 : 0.18;
    src.connect(f).connect(g).connect(out);
    src.start();
    nodes.push(src);
    // Cité : le signal qui monte du puits, une impulsion grave et régulière (cloche lointaine)
    if (style === 'cite') {
      const pulse = ctx.createOscillator();
      pulse.type = 'sine';
      pulse.frequency.value = 73.4;
      const pg = ctx.createGain();
      pg.gain.value = 0;
      const echo = ctx.createDelay(1.5);
      echo.delayTime.value = 0.9;
      const fb = ctx.createGain();
      fb.gain.value = 0.35;
      pulse.connect(pg);
      pg.connect(out);
      pg.connect(echo).connect(fb).connect(echo);
      fb.connect(out);
      // 64 impulsions par cycle, puis un silence ; programmées à l'avance (cycle de ~90 s)
      const t0 = ctx.currentTime + 3;
      for (let c = 0; c < 6; c++)
        for (let k = 0; k < 64; k++) {
          const t = t0 + c * 90 + k * 1.1;
          pg.gain.setValueAtTime(0, t);
          pg.gain.linearRampToValueAtTime(0.5, t + 0.02);
          pg.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
        }
      pulse.start();
      nodes.push(pulse);
    }
    this.ambient = {
      stop: () => {
        const t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setValueAtTime(out.gain.value, t);
        out.gain.linearRampToValueAtTime(0, t + 0.5);
        for (const n of nodes) n.stop(t + 0.6);
      },
    };
  }

  stopAmbient() {
    this.ambient?.stop();
    this.ambient = null;
  }
}

export const audio = new Audio();
