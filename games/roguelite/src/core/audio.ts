// Effets sonores synthétisés en WebAudio. Démarre après la première interaction.
//
// Architecture (v3.1, étape 13 : « son sans coupures ») :
//
//   voix (1 par son) → bus de catégorie → gain maître → compresseur → analyseur → sortie
//   musique ────────→ bus « music » ──┘
//
// - Chaque son joué est une « voix » : un petit gain dédié (pour pouvoir la couper proprement),
//   un panneur éventuel (son spatialisé), puis le bus de sa catégorie. Un son ne crée plus de
//   nœuds sans limite : chaque bus a un plafond de voix, le total aussi, et en cas de surcharge
//   on abandonne d'abord les sons les moins prioritaires (lointains, répétés, secondaires).
// - Aucune valeur non finie (NaN, Infinity) n'atteint le graphe : position, volume, auditeur
//   sont vérifiés à l'entrée ; `play()` ne lance jamais d'exception vers le jeu.
// - Une surveillance (toutes les 250 ms) relance proprement la sortie si elle devient muette par
//   accident : contexte suspendu / interrompu / figé, NaN en sortie, compresseur verrouillé.

export type Sfx =
  | 'rifle' | 'rail' | 'arc' | 'reload' | 'empty' | 'hit' | 'crit' | 'kill' | 'hurt'
  | 'explode' | 'enemyShot' | 'pickup' | 'core' | 'artifact' | 'ability' | 'dash'
  | 'exit' | 'ui' | 'levelup' | 'boss' | 'shieldBreak' | 'step' | 'land' | 'elevator' | 'hint'
  | 'shotgun' | 'launcher' | 'plasma' | 'minigun' | 'smg' | 'throw' | 'swap' | 'slide' | 'doorLock' | 'doorOpen' | 'aim'
  | 'magOut' | 'magIn' | 'cock' | 'shell' | 'breakOpen' | 'breakClose' | 'cellOut' | 'cellIn' | 'charge' | 'melee' | 'meleeHit' | 'servo' | 'torch' | 'gnaw'
  | 'pulse' | 'signalWave';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Canaux : chacun a son gain, un plafond de voix simultanées et se mélange avant le compresseur. */
export type BusId = 'weapons' | 'enemies' | 'impact' | 'ui' | 'world' | 'voice' | 'music';

const BUS_IDS: BusId[] = ['weapons', 'enemies', 'impact', 'ui', 'world', 'voice', 'music'];
/** Plafond de voix simultanées par bus (la musique gère ses propres notes). */
const BUS_CAP: Record<BusId, number> = { weapons: 10, enemies: 10, impact: 12, ui: 8, world: 8, voice: 4, music: 0 };
/** Plafond global de voix de bruitage. */
const TOTAL_CAP = 40;
/** Au-delà, un son spatialisé est inaudible : abandonné sans créer de nœud. */
const CULL_DIST = 90;

interface SfxMeta {
  bus: BusId;
  /** 0..10 : plus c'est haut, plus le son est protégé quand ça sature. */
  prio: number;
  /** Voix simultanées maximales de ce même son (défaut 6). */
  max?: number;
  /** Délai minimal entre deux déclenchements (s). */
  gap?: number;
}

const SFX: Record<Sfx, SfxMeta> = {
  // armes et gestes du joueur
  rifle: { bus: 'weapons', prio: 9 }, rail: { bus: 'weapons', prio: 9 }, arc: { bus: 'weapons', prio: 8 },
  shotgun: { bus: 'weapons', prio: 9 }, launcher: { bus: 'weapons', prio: 9 }, plasma: { bus: 'weapons', prio: 8, gap: 0.06 },
  minigun: { bus: 'weapons', prio: 8, gap: 0.05 }, smg: { bus: 'weapons', prio: 8, gap: 0.03 }, melee: { bus: 'weapons', prio: 8 }, throw: { bus: 'weapons', prio: 7 },
  charge: { bus: 'weapons', prio: 7, max: 2 }, ability: { bus: 'weapons', prio: 9, max: 3 }, dash: { bus: 'weapons', prio: 8, max: 3 },
  reload: { bus: 'weapons', prio: 7, max: 2 }, empty: { bus: 'weapons', prio: 7, max: 2 }, swap: { bus: 'weapons', prio: 6, max: 2 },
  aim: { bus: 'weapons', prio: 4, max: 2 }, torch: { bus: 'weapons', prio: 5, max: 2 }, servo: { bus: 'weapons', prio: 6, max: 2 },
  slide: { bus: 'weapons', prio: 5, max: 2 }, magOut: { bus: 'weapons', prio: 6, max: 2 }, magIn: { bus: 'weapons', prio: 6, max: 2 },
  cock: { bus: 'weapons', prio: 6, max: 2 }, shell: { bus: 'weapons', prio: 5, max: 4 }, breakOpen: { bus: 'weapons', prio: 6, max: 2 },
  breakClose: { bus: 'weapons', prio: 6, max: 2 }, cellOut: { bus: 'weapons', prio: 6, max: 2 }, cellIn: { bus: 'weapons', prio: 6, max: 2 },
  // impacts, dégâts, explosions
  hit: { bus: 'impact', prio: 5, max: 4, gap: 0.03 }, crit: { bus: 'impact', prio: 6, max: 3 }, kill: { bus: 'impact', prio: 5, max: 4, gap: 0.03 },
  hurt: { bus: 'impact', prio: 10, max: 2, gap: 0.08 }, explode: { bus: 'impact', prio: 8, max: 4 }, meleeHit: { bus: 'impact', prio: 8, max: 3, gap: 0.05 },
  shieldBreak: { bus: 'impact', prio: 7, max: 2 },
  // ennemis
  enemyShot: { bus: 'enemies', prio: 4, max: 5, gap: 0.04 }, gnaw: { bus: 'enemies', prio: 3, max: 3 }, boss: { bus: 'enemies', prio: 8, max: 2 },
  // interface et récompenses
  ui: { bus: 'ui', prio: 9, max: 3 }, pickup: { bus: 'ui', prio: 7, max: 3 }, core: { bus: 'ui', prio: 5, max: 4, gap: 0.04 },
  artifact: { bus: 'ui', prio: 9, max: 2 }, levelup: { bus: 'ui', prio: 9, max: 2 }, hint: { bus: 'ui', prio: 6, max: 2 },
  // décor et événements du monde
  step: { bus: 'world', prio: 2, max: 2 }, land: { bus: 'world', prio: 4, max: 2 }, elevator: { bus: 'world', prio: 7, max: 1 },
  exit: { bus: 'world', prio: 8, max: 1 }, doorLock: { bus: 'world', prio: 6, max: 2 }, doorOpen: { bus: 'world', prio: 6, max: 2 },
  pulse: { bus: 'world', prio: 6, max: 3 }, signalWave: { bus: 'world', prio: 8, max: 2 },
};

/** Un son en cours : de quoi le couper proprement si on a besoin de sa place. */
interface Voice {
  sfx: Sfx;
  bus: BusId;
  score: number;
  start: number;
  end: number;
  vg: GainNode;
  pan: PannerNode | null;
  src: AudioScheduledSourceNode[];
}

interface Bus {
  gain: GainNode;
  tap: AnalyserNode;
}

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

/** Niveau efficace et présence de valeurs non finies dans un analyseur. */
function readLevel(an: AnalyserNode, buf: Float32Array<ArrayBuffer>): { rms: number; bad: boolean } {
  an.getFloatTimeDomainData(buf);
  let s = 0;
  const n = an.fftSize; // le tampon est partagé : seule sa première partie vient d'être remplie
  for (let k = 0; k < n; k++) {
    const v = buf[k];
    if (!Number.isFinite(v)) return { rms: 0, bad: true };
    s += v * v;
  }
  return { rms: Math.sqrt(s / n), bad: false };
}

export class Audio {
  ctx: AudioContext | null = null;
  /** Gain maître (entrée de la chaîne de sortie). */
  master: GainNode | null = null;
  private comp: DynamicsCompressorNode | null = null;
  private pre: AnalyserNode | null = null;
  private post: AnalyserNode | null = null;
  private buses = {} as Record<BusId, Bus>;
  private noiseBuf: AudioBuffer | null = null;
  private ambient: { stop(): void } | null = null;
  private ambientStyle: string | null = null;
  private last: Partial<Record<Sfx, number>> = {};
  private voices: Voice[] = [];
  private cur: Voice | null = null;
  private srcActive = 0;
  private lx = 0;
  private ly = 0;
  private lz = 0;
  private lastListener = [0, 0, 0, 0, 0, -1];
  private watch: number | null = null;
  private resuming = false;
  private lvBuf: Float32Array<ArrayBuffer> = new Float32Array(1024);
  private tickN = 0;
  private deadTicks = 0;
  private quietTicks = 0;
  private frozenTicks = 0;
  private lastCtxTime = -1;
  private lastCompReset = -99;
  private lastMusicReset = -99;
  private lastCtxReset = -99;
  volume = 0.7;
  muted = false;
  /** Liens avec la musique (renseignés par music.ts : pas d'import circulaire). */
  hooks = { musicActive: () => false, resetMusic: () => {} };
  /** Compteurs de diagnostic (voir `snapshot()`). */
  stats = { played: 0, droppedCap: 0, droppedGap: 0, droppedFar: 0, droppedBad: 0, stolen: 0, errors: 0, compResets: 0, busResets: 0, musicResets: 0, ctxResets: 0, resumes: 0, nanSeen: 0, maxSrc: 0, maxVoices: 0 };

  private createContext(): boolean {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return false;
    const ctx = new AC();
    this.ctx = ctx;
    ctx.addEventListener('statechange', () => {
      if (this.ctx === ctx && ctx.state !== 'running') this.tryResume();
    });
    this.voices = [];
    this.cur = null;
    this.srcActive = 0;
    this.master = ctx.createGain();
    this.pre = ctx.createAnalyser();
    this.pre.fftSize = 1024;
    this.post = ctx.createAnalyser();
    this.post.fftSize = 1024;
    this.master.connect(this.pre);
    this.buildCompressor();
    for (const id of BUS_IDS) this.buses[id] = this.makeBus();
    this.applyVolume();
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
    return true;
  }

  /** Compresseur en sortie : des tirs plus forts sans saturer. Reconstruit si la sortie se fige. */
  private buildCompressor() {
    const ctx = this.ctx!;
    const old = this.comp;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.002;
    comp.release.value = 0.16;
    this.master!.connect(comp);
    comp.connect(this.post!);
    this.post!.connect(ctx.destination);
    this.comp = comp;
    if (old) {
      try { this.master!.disconnect(old); } catch { /* déjà détaché */ }
      try { old.disconnect(); } catch { /* idem */ }
    }
  }

  private makeBus(): Bus {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.gain.value = 1;
    const tap = ctx.createAnalyser();
    tap.fftSize = 512;
    gain.connect(this.master!);
    gain.connect(tap);
    return { gain, tap };
  }

  /** Entrée d'un canal (la musique y branche son propre gain). Null tant que l'audio n'est pas débloqué. */
  bus(id: BusId): GainNode | null {
    return this.buses[id]?.gain ?? null;
  }

  /** Volume d'un canal (0..1.5) : réglage futur (voix, musique…). */
  setBusGain(id: BusId, v: number) {
    const b = this.buses[id];
    if (b && finite(v)) b.gain.gain.value = clamp(v, 0, 1.5);
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.tryResume();
      return;
    }
    if (!this.createContext()) return;
    if (this.watch === null) {
      this.watch = window.setInterval(() => this.watchdog(), 250);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) this.tryResume();
      });
    }
  }

  private tryResume() {
    const ctx = this.ctx;
    if (!ctx || this.resuming) return;
    if (ctx.state === 'running') return;
    if ((ctx.state as string) === 'closed') {
      this.resetContext('fermé');
      return;
    }
    this.resuming = true;
    this.stats.resumes++;
    ctx.resume().then(() => { this.resuming = false; }, () => { this.resuming = false; });
  }

  applyVolume() {
    if (this.master) this.master.gain.value = this.muted ? 0 : clamp(this.volume, 0, 2) * 0.6;
  }

  setMuted(m: boolean) {
    this.muted = m;
    this.applyVolume();
  }

  // ---------------------------------------------------------------------------------------------
  // Surveillance de la sortie

  private watchdog() {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      this.tickN++;
      if ((ctx.state as string) !== 'running') {
        this.tryResume();
        this.deadTicks = this.quietTicks = this.frozenTicks = 0;
        return;
      }
      // l'horloge du contexte doit avancer (un périphérique perdu la fige sans changer d'état)
      if (!document.hidden) {
        if (ctx.currentTime === this.lastCtxTime) this.frozenTicks++;
        else this.frozenTicks = 0;
        if (this.frozenTicks >= 12) {
          this.frozenTicks = 0;
          this.resetContext('horloge figée');
          return;
        }
      }
      this.lastCtxTime = ctx.currentTime;
      const comp = this.comp;
      const pre = readLevel(this.pre!, this.lvBuf);
      const post = readLevel(this.post!, this.lvBuf);
      const compBad = !!comp && !Number.isFinite(comp.reduction as number);
      // NaN dans le graphe : trouver le canal fautif, puis refaire le compresseur
      if (pre.bad || post.bad || compBad) {
        this.stats.nanSeen++;
        for (const id of BUS_IDS) {
          if (readLevel(this.buses[id].tap, this.lvBuf).bad) this.resetBus(id);
        }
        this.resetCompressor('valeur non finie');
        return;
      }
      // entrée audible mais sortie muette : compresseur verrouillé
      if (pre.rms > 0.003 && post.rms < 1e-5) this.deadTicks++;
      else this.deadTicks = 0;
      if (this.deadTicks >= 4) {
        this.deadTicks = 0;
        if (this.tickN - this.lastCompReset < 40 && this.lastCompReset > 0) this.resetContext('compresseur verrouillé');
        else this.resetCompressor('sortie muette');
        return;
      }
      // la musique devrait sonner mais rien n'arrive au maître : relancer la musique
      const expectMusic = !this.muted && this.volume > 0.02 && !document.hidden && this.hooks.musicActive();
      if (expectMusic && pre.rms < 1e-4) this.quietTicks++;
      else this.quietTicks = 0;
      if (this.quietTicks >= 28) {
        this.quietTicks = 0;
        if (this.tickN - this.lastMusicReset > 80) {
          this.lastMusicReset = this.tickN;
          this.stats.musicResets++;
          this.hooks.resetMusic();
        }
      }
    } catch {
      this.stats.errors++;
    }
  }

  private resetCompressor(_why: string) {
    if (!this.ctx) return;
    this.stats.compResets++;
    this.lastCompReset = this.tickN;
    this.buildCompressor();
  }

  /** Remplace un canal (ses voix sont coupées) : sert quand une valeur non finie y est coincée. */
  private resetBus(id: BusId) {
    const ctx = this.ctx;
    if (!ctx) return;
    this.stats.busResets++;
    const old = this.buses[id];
    for (const v of this.voices.filter(x => x.bus === id)) this.killVoice(v, true);
    try { old.gain.disconnect(); } catch { /* déjà détaché */ }
    this.buses[id] = this.makeBus();
    if (id === 'music') this.hooks.resetMusic();
  }

  /** Dernier recours : nouveau contexte, nouvelle chaîne ; musique et ambiance relancées. */
  private resetContext(_why: string) {
    const old = this.ctx;
    if (!old) return;
    // pas plus d'une reconstruction toutes les 3 s
    if (this.tickN - this.lastCtxReset < 12 && this.lastCtxReset > 0) return;
    this.lastCtxReset = this.tickN;
    this.stats.ctxResets++;
    this.stopAmbientNow();
    old.close().catch(() => { /* déjà fermé */ });
    this.ctx = null;
    this.resuming = false;
    this.lastCtxTime = -1;
    this.deadTicks = this.quietTicks = this.frozenTicks = 0;
    if (!this.createContext()) return;
    this.setListener(this.lastListener[0], this.lastListener[1], this.lastListener[2], this.lastListener[3], this.lastListener[4], this.lastListener[5]);
    this.hooks.resetMusic();
    if (this.ambientStyle) this.startAmbient(this.ambientStyle);
    this.tryResume();
  }

  /** Chiffres de diagnostic : état du contexte, voix actives par canal, niveaux de sortie. */
  snapshot() {
    const per: Record<string, number> = {};
    const now = this.ctx?.currentTime ?? 0;
    for (const v of this.voices) if (v.end > now) per[v.bus] = (per[v.bus] ?? 0) + 1;
    return { state: this.ctx?.state ?? 'none', voices: this.voices.filter(v => v.end > now).length, perBus: per, sources: this.srcActive, ...this.stats };
  }

  // ---------------------------------------------------------------------------------------------
  // Synthèse : chaque appel se rattache à la voix courante

  private env(g: GainNode, t: number, a: number, peak: number, d: number) {
    const p = finite(peak) ? Math.max(0.0002, peak) : 0.0002;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  private attach(src: AudioScheduledSourceNode, end: number) {
    const v = this.cur!;
    v.src.push(src);
    if (end > v.end) v.end = end;
    this.srcActive++;
    this.stats.maxSrc = Math.max(this.stats.maxSrc, this.srcActive);
    src.onended = () => {
      this.srcActive--;
      src.disconnect();
    };
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    if (!this.cur || !finite(f0) || !finite(f1) || !finite(dur) || !finite(vol)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(clamp(f0, 20, 20000), t);
    o.frequency.exponentialRampToValueAtTime(clamp(f1, 20, 20000), t + dur);
    this.env(g, t, 0.005, vol, dur);
    o.connect(g).connect(this.cur.vg);
    o.start(t);
    o.stop(t + dur + 0.05);
    this.attach(o, t + dur + 0.06);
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
    if (!this.cur || !finite(f0) || !finite(f1) || !finite(dur) || !finite(vol) || !finite(q)) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filterType;
    f.Q.value = clamp(q, 0.0001, 30);
    f.frequency.setValueAtTime(clamp(f0, 20, 20000), t);
    f.frequency.exponentialRampToValueAtTime(clamp(f1, 20, 20000), t + dur);
    const g = ctx.createGain();
    this.env(g, t, 0.003, vol, dur);
    src.connect(f).connect(g).connect(this.cur.vg);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
    this.attach(src, t + dur + 0.06);
  }

  /** Position et orientation de l'auditeur (la caméra). Toute valeur non finie est ignorée. */
  setListener(x: number, y: number, z: number, fx: number, fy: number, fz: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!finite(x) || !finite(y) || !finite(z) || !finite(fx) || !finite(fy) || !finite(fz)) {
      this.stats.droppedBad++;
      return;
    }
    // orientation : vecteur normalisé, jamais nul ni parallèle à « haut » (calcul d'azimut dégénéré)
    let len = Math.hypot(fx, fy, fz);
    if (len < 1e-4) {
      fx = this.lastListener[3];
      fy = this.lastListener[4];
      fz = this.lastListener[5];
      len = 1;
    }
    fx /= len;
    fy /= len;
    fz /= len;
    if (Math.abs(fy) > 0.995) {
      const h = Math.hypot(fx, fz);
      const k = h > 1e-4 ? 0.0998 / h : 0;
      fx = h > 1e-4 ? fx * k : 0;
      fz = h > 1e-4 ? fz * k : -0.0998;
      fy = Math.sign(fy) * 0.995;
    }
    const lim = 1e5;
    x = clamp(x, -lim, lim);
    y = clamp(y, -lim, lim);
    z = clamp(z, -lim, lim);
    this.lx = x;
    this.ly = y;
    this.lz = z;
    this.lastListener = [x, y, z, fx, fy, fz];
    const l = ctx.listener;
    try {
      if (l.positionX) {
        const t = ctx.currentTime;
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
    } catch {
      this.stats.errors++;
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Voix : admission, priorité, plafonds

  private killVoice(v: Voice, now = false) {
    const ctx = this.ctx;
    const i = this.voices.indexOf(v);
    if (i >= 0) this.voices.splice(i, 1);
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      v.vg.gain.cancelScheduledValues(t);
      v.vg.gain.setTargetAtTime(0, t, 0.008);
      for (const s of v.src) {
        try { s.stop(t + (now ? 0.001 : 0.04)); } catch { /* déjà arrêtée */ }
      }
      window.setTimeout(() => {
        try { v.vg.disconnect(); v.pan?.disconnect(); } catch { /* déjà détaché */ }
      }, 120);
    } catch {
      this.stats.errors++;
    }
  }

  /** Cherche la place d'une nouvelle voix : renvoie les voix à couper, ou null si elle est refusée. */
  private admit(sfx: Sfx, bus: BusId, score: number, now: number): Voice[] | null {
    // purge des voix terminées
    this.voices = this.voices.filter(v => v.end > now);
    const meta = SFX[sfx];
    const out: Voice[] = [];
    const rules: [(v: Voice) => boolean, number][] = [
      [v => v.sfx === sfx, meta.max ?? 6],
      [v => v.bus === bus, BUS_CAP[bus]],
      [() => true, TOTAL_CAP],
    ];
    for (const [match, cap] of rules) {
      const pool = this.voices.filter(v => match(v) && !out.includes(v));
      if (pool.length < cap) continue;
      // victime : le moins prioritaire, à égalité la plus ancienne
      let worst = pool[0];
      for (const v of pool) if (v.score < worst.score || (v.score === worst.score && v.start < worst.start)) worst = v;
      if (score < worst.score) return null;
      out.push(worst);
    }
    return out;
  }

  /** Joue un son, spatialisé si une position est fournie. Ne lance jamais d'exception. */
  play(s: Sfx, vol = 1, pos?: Vec3) {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.muted) return;
    const meta = SFX[s];
    if (!meta) return;
    if (!finite(vol) || vol <= 0) {
      if (!finite(vol)) this.stats.droppedBad++;
      return;
    }
    if ((ctx.state as string) === 'closed') return;
    let dist = 0;
    if (pos) {
      if (!pos || !finite(pos.x) || !finite(pos.y) || !finite(pos.z)) {
        this.stats.droppedBad++;
        return;
      }
      dist = Math.hypot(pos.x - this.lx, pos.y - this.ly, pos.z - this.lz);
      if (dist > CULL_DIST) {
        this.stats.droppedFar++;
        return;
      }
    }
    const now = ctx.currentTime;
    // limite de répétition pour éviter la saturation
    if (meta.gap && now - (this.last[s] ?? -9) < meta.gap) {
      this.stats.droppedGap++;
      return;
    }
    const score = meta.prio - dist / 20 + Math.min(vol, 1.5) * 0.1;
    let voice: Voice | null = null;
    try {
      const victims = this.admit(s, meta.bus, score, now);
      if (!victims) {
        this.stats.droppedCap++;
        return;
      }
      for (const v of victims) {
        this.stats.stolen++;
        this.killVoice(v);
      }
      this.last[s] = now;
      const bus = this.buses[meta.bus];
      const vg = ctx.createGain();
      let pan: PannerNode | null = null;
      if (pos) {
        pan = ctx.createPanner();
        pan.panningModel = 'equalpower';
        pan.distanceModel = 'inverse';
        pan.refDistance = 3;
        pan.maxDistance = 60;
        pan.rolloffFactor = 1.1;
        const lim = 1e5;
        if (pan.positionX) {
          pan.positionX.value = clamp(pos.x, -lim, lim);
          pan.positionY.value = clamp(pos.y, -lim, lim);
          pan.positionZ.value = clamp(pos.z, -lim, lim);
        } else pan.setPosition(pos.x, pos.y, pos.z);
        vg.connect(pan).connect(bus.gain);
      } else vg.connect(bus.gain);
      voice = { sfx: s, bus: meta.bus, score, start: now, end: now + 0.05, vg, pan, src: [] };
      this.cur = voice;
      this.synth(s, clamp(vol, 0, 4));
      this.voices.push(voice);
      this.stats.played++;
      this.stats.maxVoices = Math.max(this.stats.maxVoices, this.voices.length);
    } catch {
      this.stats.errors++;
      if (voice) this.killVoice(voice, true);
    } finally {
      this.cur = null;
    }
  }

  private synth(s: Sfx, v: number) {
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
      case 'smg':
        // pistolet-mitrailleur : claquement sec et court, léger décalage de hauteur à chaque coup
        this.crack(0.4 * v);
        this.noise(0.04, 0.45 * v, 'lowpass', 3600 + Math.random() * 600, 700, 1);
        this.thump(150 + Math.random() * 25, 70, 0.04, 0.3 * v);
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
    this.ambientStyle = style;
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 2);
    out.connect(this.buses.world.gain);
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
    this.ambientStyle = null;
    this.stopAmbientNow();
  }

  private stopAmbientNow() {
    try {
      this.ambient?.stop();
    } catch {
      /* contexte déjà fermé */
    }
    this.ambient = null;
  }
}

export const audio = new Audio();
// accès de diagnostic (console, tests automatisés) : __audio.snapshot()
(globalThis as unknown as { __audio?: Audio }).__audio = audio;
