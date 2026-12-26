// Audio WebAudio entièrement synthétisé (aucun fichier son). Coupé par défaut ;
// le contexte n'est créé qu'après une interaction (politique des navigateurs).
// Chaîne : bus sfx / bus music -> master -> compresseur -> sortie.

export type SlashKind = 'taille' | 'eclair' | 'pied' | 'epaule' | 'pommeau' | 'brunoise' | 'service';
export type Matter = 'legume' | 'viande' | 'patisserie';

const MASTER_VOL = 0.6;
const SFX_VOL = 0.9;
const MUSIC_VOL = 0.15;
const MAX_VOICES = 24;
const MIN_GAP_MS = 30;

// Musique : 8 mesures de 16 doubles croches.
const BPM = 104;
const STEP = 60 / BPM / 4;
const BARS = 8;
const LOOKAHEAD = 0.12;
const TICK_MS = 25;

/** [fondamentale de basse, notes de l'accord] en numéros MIDI : Lam7, Ré9, Famaj7, Mi7. */
const AM: [number, number[]] = [33, [60, 64, 67]];
const D9: [number, number[]] = [38, [60, 64, 66]];
const FM: [number, number[]] = [29, [57, 60, 64]];
const E7: [number, number[]] = [28, [56, 59, 62]];
const CHORDS: [number, number[]][] = [AM, D9, AM, D9, FM, E7, AM, E7];

/** Ligne de basse : [pas, demi-tons au-dessus de la fondamentale, durée en pas]. */
const BASS: [number, number, number][] = [[0, 0, 2], [3, 12, 1], [6, 7, 1], [8, 0, 2], [11, 10, 1], [14, 12, 1]];

/** Mélodie originale, mesure par mesure : [pas, note MIDI, durée en pas]. */
const MELODY: [number, number, number][][] = [
  [[2, 76, 2], [5, 72, 1], [7, 74, 2], [10, 69, 3]],
  [[4, 78, 1], [6, 76, 2], [11, 72, 2], [14, 74, 1]],
  [[0, 76, 3], [7, 79, 1], [9, 76, 2], [12, 72, 3]],
  [[3, 74, 1], [4, 72, 1], [6, 69, 4]],
  [[2, 72, 2], [5, 76, 1], [8, 81, 3], [13, 79, 1]],
  [[0, 80, 2], [4, 76, 1], [6, 74, 2], [10, 71, 3]],
  [[2, 69, 1], [3, 72, 1], [5, 76, 2], [9, 74, 1], [11, 72, 2]],
  [[0, 71, 2], [4, 68, 2], [8, 64, 2], [12, 71, 1], [14, 74, 1]],
];

// --- L'izakaya (région 2) -------------------------------------------------------
// Thème original : ré mixolydien à sixte mineure (ré mi fa♯ sol la si♭ do), 92 à la
// noire, basse en 3 + 3 + 2 et cordes pincées à contretemps. Ambiance par-dessus :
// bouillon qui frémit, brouhaha, verres, friture lointaine.
const IZ_BPM = 92;
const IZ_STEP = 60 / IZ_BPM / 4;
/** Fondus d'une région à l'autre (s). */
const FADE_OUT = 0.6;
const FADE_IN = 2;

const IZ_CHORDS: [number, number[]][] = [
  [38, [54, 60, 64]], // Ré9
  [38, [54, 57, 64]], // Ré(add9)
  [31, [55, 58, 64]], // Solm6
  [38, [54, 60, 64]],
  [34, [53, 57, 62]], // Si♭maj7
  [36, [55, 57, 64]], // Do6
  [31, [55, 58, 62]], // Solm
  [33, [55, 62, 64]], // La7sus
];

const IZ_MELODY: [number, number, number][][] = [
  [[0, 69, 2], [3, 74, 1], [6, 76, 2], [10, 72, 1], [12, 74, 3]],
  [[4, 78, 1], [7, 76, 1], [10, 74, 2], [14, 69, 2]],
  [[2, 70, 2], [5, 74, 1], [8, 79, 3], [13, 76, 1]],
  [[0, 78, 2], [3, 74, 2], [9, 72, 1], [11, 69, 3]],
  [[0, 77, 3], [6, 74, 1], [8, 70, 2], [12, 72, 2]],
  [[2, 76, 1], [3, 79, 1], [6, 76, 2], [10, 72, 2], [14, 74, 1]],
  [[0, 70, 2], [4, 74, 2], [8, 76, 1], [11, 70, 3]],
  [[2, 69, 2], [6, 74, 1], [8, 76, 2], [12, 73, 3]],
];

// --- La Cambuse (région 3) ------------------------------------------------------
// Thème original : sol majeur, 112 à la noire, petite danse syncopée de fond de cale.
// Fûts chantants (timbre métallique doux), basse qui rebondit, bois entrechoqués et
// secoueur ; par-dessus, le ressac et des mouettes au loin.
const CA_BPM = 112;
const CA_STEP = 60 / CA_BPM / 4;

const CA_CHORDS: [number, number[]][] = [
  [43, [59, 62, 67]], // Sol
  [36, [60, 64, 67]], // Do
  [38, [60, 62, 66]], // Ré7
  [43, [59, 62, 67]],
  [40, [59, 64, 67]], // Mim
  [33, [60, 64, 69]], // Lam
  [38, [60, 66, 69]], // Ré7
  [43, [62, 67, 71]],
];

const CA_MELODY: [number, number, number][][] = [
  [[0, 74, 2], [3, 79, 1], [6, 78, 2], [10, 74, 1], [12, 71, 2]],
  [[2, 76, 1], [4, 79, 2], [7, 76, 1], [10, 72, 2], [14, 76, 1]],
  [[0, 78, 2], [3, 81, 2], [8, 78, 1], [11, 74, 2], [14, 72, 1]],
  [[0, 71, 2], [4, 74, 1], [6, 79, 3]],
  [[0, 76, 1], [3, 79, 1], [6, 83, 2], [10, 79, 2], [13, 76, 1]],
  [[2, 81, 2], [6, 76, 1], [8, 72, 2], [12, 76, 2]],
  [[0, 74, 1], [2, 78, 1], [4, 81, 2], [8, 84, 2], [11, 81, 1], [14, 78, 1]],
  [[0, 79, 3], [6, 74, 1], [8, 79, 2]],
];

const hz = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);
const vary = (amount = 0.08): number => 1 + (Math.random() * 2 - 1) * amount;

interface ToneOpts {
  type?: OscillatorType;
  f: number;
  /** Fréquence d'arrivée (glissando). */
  f2?: number;
  at?: number;
  dur: number;
  vol: number;
  attack?: number;
  /** Passe-bas optionnel (avec balayage vers lp2). */
  lp?: number;
  lp2?: number;
  q?: number;
  /** Vibrato : [vitesse en Hz, profondeur en Hz]. */
  vib?: [number, number];
}

interface NoiseOpts {
  filter?: BiquadFilterType;
  f: number;
  f2?: number;
  q?: number;
  at?: number;
  dur: number;
  vol: number;
  attack?: number;
}

interface Synth {
  tone(o: ToneOpts): void;
  noise(o: NoiseOpts): void;
  /** Légère variation aléatoire de hauteur. */
  v: number;
}

/** Sifflement de lame simple : balayage d'un bruit filtré. */
function swish(s: Synth, f: number, f2: number, dur: number, vol: number, at = 0, q = 2.5): void {
  s.noise({ filter: 'bandpass', f: f * s.v, f2: f2 * s.v, q, at, dur, attack: dur * 0.3, vol });
}

/** Choc sourd (corps à corps). */
function thud(s: Synth, f: number, dur: number, vol: number, at = 0): void {
  s.tone({ f: f * s.v, f2: f * 0.35, at, dur, vol });
  s.noise({ filter: 'lowpass', f: f * 6, f2: f * 1.5, at, dur: dur * 0.7, vol: vol * 0.7 });
}

/**
 * Sons des variantes de coups. Les coups à plusieurs impacts planifient leurs sons
 * au rythme de l'animation (le combat n'appelle `slash` qu'au premier impact).
 */
const SLASH_VARIANTS: Partial<Record<string, (s: Synth) => void>> = {
  // Taillade montante : le sifflement grimpe haut.
  montante: (s) => {
    swish(s, 350, 4200, 0.3, 0.95);
    s.tone({ f: 140 * s.v, f2: 420, dur: 0.22, attack: 0.04, vol: 0.14 });
  },
  // Fendante : lourde, descendante, qui finit sur la planche.
  fendante: (s) => {
    swish(s, 2400, 300, 0.3, 0.95, 0, 1.8);
    thud(s, 110, 0.22, 0.45, 0.16);
    s.noise({ filter: 'highpass', f: 2800, at: 0.17, dur: 0.04, vol: 0.3 });
  },
  // Revers : deux temps, un retour puis un sifflement plus clair.
  revers: (s) => {
    swish(s, 900, 500, 0.1, 0.45);
    swish(s, 800, 3400, 0.24, 0.9, 0.07);
  },
  // Éclair ras du sol : plus grave et plus long que la coupe éclair.
  eclairBas: (s) => {
    swish(s, 1500, 3600, 0.16, 0.8, 0, 4);
    s.noise({ filter: 'highpass', f: 6000, at: 0.05, dur: 0.12, attack: 0.02, vol: 0.16 });
  },
  // Éclair plongeant : chute aiguë, puis le métal qui tinte.
  eclairHaut: (s) => {
    swish(s, 9000, 2800, 0.14, 0.8, 0, 4);
    s.tone({ f: 2100 * s.v, at: 0.08, dur: 0.24, vol: 0.07 });
  },
  // Pied retourné : souffle de la jambe qui tourne, puis choc.
  retourne: (s) => {
    swish(s, 300, 1100, 0.2, 0.55, 0, 1.2);
    thud(s, 140, 0.18, 0.55, 0.14);
  },
  // Genou : coup sourd, très court, sans sifflement.
  genou: (s) => {
    s.tone({ f: 95 * s.v, f2: 36, dur: 0.17, vol: 0.75 });
    s.noise({ filter: 'lowpass', f: 380, f2: 110, dur: 0.1, vol: 0.55 });
  },
  // Balayage : long raclement au sol.
  balayage: (s) => {
    s.noise({ filter: 'bandpass', f: 350 * s.v, f2: 1300 * s.v, q: 1, dur: 0.36, attack: 0.14, vol: 0.7 });
    thud(s, 90, 0.16, 0.3, 0.2);
  },
  // Saut de crêpe : « hop » montant, puis la retombée à plat.
  crepe: (s) => {
    s.tone({ type: 'triangle', f: 280 * s.v, f2: 720 * s.v, dur: 0.16, attack: 0.02, vol: 0.4 });
    s.noise({ filter: 'lowpass', f: 2000, f2: 250, at: 0.27, dur: 0.11, vol: 0.55 });
    s.tone({ f: 130 * s.v, f2: 55, at: 0.27, dur: 0.14, vol: 0.5 });
  },
  // Double hachage : deux « tchac » sur la planche.
  hachage: (s) => {
    for (const at of [0, 0.38]) {
      swish(s, 700, 2400, 0.1, 0.6, at);
      s.tone({ type: 'square', f: 260 * s.v, f2: 90, at: at + 0.04, dur: 0.07, vol: 0.2, lp: 1800 });
    }
  },
  // Ciseler : quatre petits coups très aigus.
  ciseler: (s) => {
    for (let i = 0; i < 4; i++) swish(s, 4800 + i * 300, 9000, 0.05, 0.6, i * 0.17, 5);
  },
  // Émincer : trois lamelles, un peu plus larges.
  emincer: (s) => {
    for (let i = 0; i < 3; i++) {
      swish(s, 1800 + i * 200, 4200 + i * 300, 0.09, 0.65, i * 0.215, 3);
      s.tone({ type: 'triangle', f: 520 * s.v, f2: 220, at: i * 0.215 + 0.04, dur: 0.04, vol: 0.14 });
    }
  },
  // Chalumeau : souffle de flamme qui s'allume, gronde et crépite.
  chalumeau: (s) => {
    s.tone({ type: 'square', f: 1900, f2: 700, dur: 0.025, vol: 0.1 });
    s.noise({ filter: 'lowpass', f: 250, f2: 2600 * s.v, q: 1.5, at: 0.02, dur: 0.55, attack: 0.12, vol: 0.8 });
    s.noise({ filter: 'highpass', f: 3800, at: 0.04, dur: 0.5, attack: 0.08, vol: 0.14 });
    for (let i = 0; i < 6; i++) s.noise({ filter: 'bandpass', f: 2200 + Math.random() * 2500, q: 7, at: 0.1 + i * 0.065, dur: 0.018, vol: 0.4 });
  },
  // Torchon : le tissu fouette l'air, puis claque.
  torchon: (s) => {
    s.noise({ filter: 'bandpass', f: 600 * s.v, f2: 1700, q: 1.2, dur: 0.12, attack: 0.1, vol: 0.35 });
    s.noise({ filter: 'highpass', f: 2600 * s.v, at: 0.115, dur: 0.035, attack: 0.001, vol: 1 });
    s.tone({ type: 'square', f: 1500 * s.v, f2: 300, at: 0.115, dur: 0.028, vol: 0.22 });
    s.noise({ filter: 'bandpass', f: 1400, q: 1, at: 0.15, dur: 0.1, vol: 0.18 });
  },
  // Plat de la lame : grande claque métallique.
  battoir: (s) => {
    swish(s, 400, 1400, 0.16, 0.6, 0, 1.5);
    s.noise({ filter: 'lowpass', f: 2600, f2: 500, at: 0.11, dur: 0.09, vol: 0.75 });
    for (const [f, vol] of [[390, 0.16], [610, 0.09]]) s.tone({ type: 'triangle', f: f * s.v, at: 0.11, dur: 0.28, vol });
  },
  // Embrochage : la charge, puis la pointe qui pique.
  embrocher: (s) => {
    s.noise({ filter: 'lowpass', f: 300, f2: 1600, dur: 0.18, attack: 0.12, vol: 0.55 });
    swish(s, 2600, 7000, 0.08, 0.75, 0.13, 5);
    s.tone({ f: 120 * s.v, f2: 45, at: 0.17, dur: 0.14, vol: 0.4 });
  },
  // Tournedos : deux passages tournoyants.
  tournedos: (s) => {
    swish(s, 450, 3000, 0.3, 0.85, 0, 2);
    swish(s, 550, 3800, 0.3, 0.95, 0.29, 2);
    s.tone({ f: 170 * s.v, f2: 70, at: 0.29, dur: 0.22, vol: 0.2 });
  },
};

export class Audio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private music: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted: boolean;
  /** Volumes réglés au menu Pause (0 à 1). */
  private sfxLevel = 1;
  private musicLevel = 1;

  private voices: number[] = [];
  private lastPlayed = new Map<string, number>();
  private paused = false;

  // Destination et instant de référence de la note en cours de construction.
  private out: AudioNode | null = null;
  private t0 = 0;

  private musicWanted = false;
  private intensity = 0;
  private timer: number | null = null;
  private run: GainNode | null = null;
  private step = 0;
  private nextTime = 0;
  /** Région dont on joue le thème : 0 bistrot, 1 izakaya. */
  private region = 0;

  constructor(muted: boolean) {
    this.muted = muted;
  }

  /** À appeler depuis un gestionnaire d'interaction (clic, touche, tap). */
  unlock(): void {
    try {
      this.paused = false;
      if (!this.ctx) this.build();
      if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') void this.ctx.resume().catch(() => {});
      this.startScheduler();
    } catch {
      // Pas de son sur cet appareil : le jeu continue sans.
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(m ? 0 : MASTER_VOL, this.ctx.currentTime, 0.02);
    }
    if (m) this.stopScheduler();
    else this.startScheduler();
  }

  setVolumes(sfx: number, music: number): void {
    this.sfxLevel = sfx;
    this.musicLevel = music;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.sfx?.gain.setTargetAtTime(SFX_VOL * sfx, now, 0.02);
    this.music?.gain.setTargetAtTime(MUSIC_VOL * music, now, 0.02);
  }

  suspend(): void {
    this.paused = true;
    this.stopScheduler();
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend().catch(() => {});
  }

  resume(): void {
    this.paused = false;
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {});
    this.startScheduler();
  }

  // ------------------------------------------------------------------ Bruitages

  /** Petit « tchac » de couteau sur planche, pour l'interface. */
  blip(pitch = 1): void {
    this.ui(pitch);
  }

  /** Clic d'interface. */
  ui(pitch = 1): void {
    this.play('ui', 0.1, () => {
      this.tone({ type: 'square', f: 520 * pitch, f2: 180 * pitch, dur: 0.08, vol: 0.14, lp: 3200 });
      this.noise({ filter: 'highpass', f: 3500, dur: 0.025, vol: 0.08 });
    });
  }

  /**
   * Sifflement de lame ou coup porté, selon le mouvement : un coup d'origine
   * (`SlashKind`) ou une variante des coups v2 ; un nom inconnu sonne comme la taillade.
   */
  slash(kind: SlashKind | (string & {})): void {
    this.play(`slash:${kind}`, 0.7, () => {
      const v = vary();
      const variant = SLASH_VARIANTS[kind];
      if (variant) {
        variant({ tone: (o) => this.tone(o), noise: (o) => this.noise(o), v });
        return;
      }
      switch (kind) {
        case 'taille':
          this.noise({ filter: 'bandpass', f: 500 * v, f2: 2600 * v, q: 2.2, dur: 0.28, attack: 0.09, vol: 0.95 });
          this.tone({ f: 190 * v, f2: 80, dur: 0.22, attack: 0.05, vol: 0.12 });
          break;
        case 'eclair':
          this.noise({ filter: 'bandpass', f: 3200 * v, f2: 8000 * v, q: 4, dur: 0.09, attack: 0.02, vol: 0.8 });
          break;
        case 'pied':
          this.noise({ filter: 'lowpass', f: 900, f2: 200, dur: 0.14, vol: 0.4 });
          this.tone({ f: 150 * v, f2: 45, dur: 0.16, vol: 0.55 });
          break;
        case 'epaule':
          this.noise({ filter: 'lowpass', f: 500, f2: 150, dur: 0.2, attack: 0.02, vol: 0.45 });
          this.tone({ f: 105 * v, f2: 38, dur: 0.24, vol: 0.6 });
          break;
        case 'pommeau':
          this.tone({ type: 'triangle', f: 260 * v, f2: 90, dur: 0.1, vol: 0.5 });
          this.tone({ f: 880 * v, dur: 0.06, vol: 0.08 });
          break;
        case 'brunoise':
          for (let i = 0; i < 6; i++) {
            this.noise({ filter: 'bandpass', f: (2200 + i * 450) * v, f2: (4500 + i * 450) * v, q: 3.5, at: i * 0.045, dur: 0.05, attack: 0.01, vol: 0.65 });
          }
          break;
        case 'service':
          this.noise({ filter: 'bandpass', f: 700 * v, f2: 5200 * v, q: 2.5, dur: 0.4, attack: 0.18, vol: 0.85 });
          this.tone({ f: 1760, at: 0.24, dur: 0.35, vol: 0.09 });
          this.tone({ f: 2637, at: 0.27, dur: 0.3, vol: 0.06 });
          break;
        default:
          this.noise({ filter: 'bandpass', f: 500 * v, f2: 2600 * v, q: 2.2, dur: 0.28, attack: 0.09, vol: 0.95 });
      }
    });
  }

  /** Impact sur un ennemi selon sa matière. */
  hit(matter: Matter, heavy = false): void {
    this.play(`hit:${matter}:${heavy}`, 0.3, () => {
      const v = vary(0.12);
      const k = heavy ? 1.35 : 1;
      if (matter === 'legume') {
        // Tchac croquant puis giclée juteuse.
        this.noise({ filter: 'highpass', f: 2200 * v, dur: 0.045 * k, vol: 0.45 * k });
        this.tone({ type: 'triangle', f: 420 * v, f2: 140, dur: 0.07 * k, vol: 0.3 * k });
        this.noise({ filter: 'bandpass', f: 1400 * v, f2: 600, q: 5, at: 0.03, dur: 0.1 * k, vol: 0.22 });
      } else if (matter === 'viande') {
        // Floc charnu et grésillement.
        this.noise({ filter: 'lowpass', f: 800 * v, f2: 180, q: 4, dur: 0.12 * k, vol: 0.55 * k });
        this.tone({ f: 170 * v, f2: 60, dur: 0.12 * k, vol: 0.4 * k });
        for (let i = 0; i < (heavy ? 6 : 4); i++) {
          this.noise({ filter: 'highpass', f: 5000, at: 0.06 + i * 0.025 + Math.random() * 0.012, dur: 0.018, vol: 0.1 });
        }
      } else {
        // Pouf mou et crémeux.
        this.noise({ filter: 'lowpass', f: 1300 * v, f2: 250, q: 0.7, dur: 0.17 * k, attack: 0.02, vol: 0.45 * k });
        this.tone({ f: 260 * v, f2: 110, dur: 0.14 * k, attack: 0.015, vol: 0.28 * k });
      }
      if (heavy) this.tone({ f: 90, f2: 38, dur: 0.22, vol: 0.5 });
    });
  }

  /** Découpe finale : rafale de micro-tranches puis retombée selon la matière. */
  cut(matter: Matter): void {
    this.play(`cut:${matter}`, 0.55, () => {
      const base = matter === 'legume' ? 3200 : matter === 'viande' ? 1500 : 2000;
      for (let i = 0; i < 4; i++) {
        const at = i * 0.042;
        this.noise({ filter: 'bandpass', f: base * vary(0.2), q: 2, at, dur: 0.04, vol: 0.45 });
        this.tone({ type: 'triangle', f: (matter === 'viande' ? 220 : 480) * (1 + i * 0.12), f2: 120, at, dur: 0.045, vol: 0.18 });
      }
      if (matter === 'legume') {
        this.noise({ filter: 'bandpass', f: 1800, f2: 500, q: 4, at: 0.17, dur: 0.18, vol: 0.3 });
      } else if (matter === 'viande') {
        this.noise({ filter: 'lowpass', f: 700, f2: 150, q: 4, at: 0.17, dur: 0.2, vol: 0.55 });
        this.noise({ filter: 'highpass', f: 5500, at: 0.2, dur: 0.28, attack: 0.03, vol: 0.09 });
      } else {
        this.noise({ filter: 'lowpass', f: 1500, f2: 200, at: 0.17, dur: 0.25, attack: 0.03, vol: 0.45 });
        this.tone({ f: 330, f2: 660, at: 0.18, dur: 0.12, vol: 0.14 });
      }
    });
  }

  /** Coup encaissé sur la garde : métal sourd. */
  guard(): void {
    this.play('guard', 0.35, () => {
      for (const [f, vol] of [[311, 0.22], [467, 0.14], [829, 0.08]]) {
        this.tone({ type: 'triangle', f: f * vary(0.03), dur: 0.22, vol, lp: 1800 });
      }
      this.noise({ filter: 'lowpass', f: 1200, dur: 0.06, vol: 0.35 });
    });
  }

  /** Esquive : petit souffle. */
  miss(): void {
    this.play('miss', 0.2, () => {
      this.noise({ filter: 'bandpass', f: 900 * vary(), f2: 350, q: 1.5, dur: 0.18, attack: 0.07, vol: 0.28 });
    });
  }

  /** Gaspard touché : grognement synthétique. */
  hurt(): void {
    this.play('hurt', 0.3, () => {
      const v = vary(0.1);
      this.tone({ type: 'sawtooth', f: 165 * v, f2: 85 * v, dur: 0.24, attack: 0.02, vol: 0.35, lp: 900, lp2: 350, q: 7, vib: [28, 9] });
      this.noise({ filter: 'bandpass', f: 650, q: 3, dur: 0.14, vol: 0.18 });
    });
  }

  /** Tintement de pièce. */
  coin(): void {
    this.play('coin', 0.25, () => {
      const v = vary(0.07);
      this.tone({ type: 'square', f: 1568 * v, dur: 0.06, vol: 0.07, lp: 6000 });
      this.tone({ f: 2349 * v, at: 0.045, dur: 0.2, vol: 0.14 });
      this.tone({ f: 4699 * v, at: 0.045, dur: 0.1, vol: 0.04 });
    });
  }

  /** Achat : deux notes montantes. */
  buy(): void {
    this.play('buy', 0.3, () => this.notes([[76, 0, 0.1], [83, 0.085, 0.2]], 'square', 0.12));
  }

  /** Objet trouvé : arpège d'autant plus long et brillant que la rareté (0..4) est haute. */
  loot(rarity: number): void {
    const r = Math.max(0, Math.min(4, Math.round(rarity) || 0));
    this.play(`loot:${r}`, 1.2, () => {
      const scale = [72, 76, 79, 84, 88, 91, 96];
      for (let i = 0; i < 3 + r; i++) {
        const last = i === 2 + r;
        this.tone({ type: 'triangle', f: hz(scale[i]), at: i * 0.075, dur: last ? 0.35 + r * 0.1 : 0.16, vol: 0.2 });
        if (r >= 2) this.tone({ f: hz(scale[i] + 12), at: i * 0.075 + 0.02, dur: 0.2, vol: 0.03 + r * 0.01 });
      }
      if (r >= 3) this.noise({ filter: 'highpass', f: 7000, at: 0.2, dur: 0.6, attack: 0.2, vol: 0.06 });
    }, r >= 3);
  }

  /** Synergie déclenchée : accord bref. */
  combo(): void {
    this.play('combo', 0.4, () => {
      this.notes([[69, 0, 0.3], [73, 0, 0.3], [76, 0, 0.3], [81, 0.05, 0.3]], 'sawtooth', 0.085, 3200);
    });
  }

  /** Arrivée d'un caïd : gong grave puis roulement. */
  bossIntro(): void {
    this.play('bossIntro', 1.9, () => {
      for (const [f, vol] of [[65, 0.45], [97.5, 0.22], [153, 0.14], [211, 0.09], [347, 0.05]]) {
        this.tone({ f, f2: f * 0.985, dur: 1.6, vol, vib: [5, f * 0.008] });
      }
      this.noise({ filter: 'lowpass', f: 2500, f2: 200, dur: 0.6, vol: 0.3 });
      for (let i = 0; i < 16; i++) {
        this.noise({ filter: 'bandpass', f: 220, q: 1.2, at: 0.7 + i * 0.055, dur: 0.07, vol: 0.1 + i * 0.025 });
      }
    }, true);
  }

  /** Changement de phase d'un caïd : grondement. */
  bossPhase(): void {
    this.play('bossPhase', 1, () => {
      this.tone({ type: 'sawtooth', f: 48, f2: 82, dur: 0.95, attack: 0.25, vol: 0.45, lp: 220, lp2: 600, q: 5, vib: [13, 6] });
      this.noise({ filter: 'lowpass', f: 150, f2: 500, q: 3, dur: 0.95, attack: 0.35, vol: 0.5 });
    }, true);
  }

  /** Stage terminé : petite fanfare. */
  stageClear(): void {
    this.play('stageClear', 1, () => {
      this.notes([[72, 0, 0.14], [76, 0.12, 0.14], [79, 0.24, 0.14], [76, 0.36, 0.1], [84, 0.47, 0.5]], 'square', 0.11, 3500);
      this.notes([[48, 0, 0.3], [55, 0.24, 0.2], [60, 0.47, 0.5]], 'triangle', 0.22);
    }, true);
  }

  /** Échec : trombone triste descendant. */
  failure(): void {
    this.play('failure', 1.9, () => {
      const notes: [number, number, number][] = [[58, 0, 0.34], [57, 0.38, 0.34], [56, 0.76, 0.34], [55, 1.14, 0.75]];
      notes.forEach(([n, at, dur], i) => {
        const last = i === notes.length - 1;
        this.tone({
          type: 'sawtooth', f: hz(n), f2: hz(last ? n - 1.5 : n - 0.3), at, dur, attack: 0.05, vol: 0.28,
          lp: 350, lp2: last ? 700 : 1400, q: 5, vib: last ? [6, 5] : undefined,
        });
      });
    }, true);
  }

  /** Prestige : grande fanfare. */
  prestige(): void {
    this.play('prestige', 2.4, () => {
      this.notes([
        [67, 0, 0.14], [72, 0.14, 0.14], [76, 0.28, 0.14], [79, 0.42, 0.34], [76, 0.8, 0.14], [79, 0.94, 0.14],
        [84, 1.1, 1.1], [88, 1.1, 1.1], [91, 1.16, 1],
      ], 'square', 0.085, 3800);
      this.notes([[48, 0, 0.4], [53, 0.42, 0.36], [55, 0.8, 0.28], [48, 1.1, 1.1]], 'triangle', 0.25);
      this.noise({ filter: 'highpass', f: 6000, at: 1.1, dur: 1.1, vol: 0.12 });
    }, true);
  }

  /** Brûlure : grésillement. */
  burn(): void {
    this.play('burn', 0.55, () => {
      this.noise({ filter: 'highpass', f: 4200, dur: 0.5, attack: 0.04, vol: 0.2 });
      for (let i = 0; i < 8; i++) {
        this.noise({ filter: 'bandpass', f: 2500 * vary(0.4), q: 6, at: Math.random() * 0.45, dur: 0.02, vol: 0.45 });
      }
    });
  }

  /** Éclaboussure de liquide. */
  splash(): void {
    this.play('splash', 0.45, () => {
      this.noise({ filter: 'bandpass', f: 2400, f2: 400, q: 1.2, dur: 0.35, attack: 0.02, vol: 0.45 });
      for (let i = 0; i < 4; i++) {
        const f = 350 * vary(0.35);
        this.tone({ f, f2: f * 2.4, at: 0.08 + i * 0.07, dur: 0.06, vol: 0.14 });
      }
    });
  }

  /** Onde de choc. */
  shockwave(): void {
    this.play('shockwave', 0.65, () => {
      this.tone({ f: 130, f2: 30, dur: 0.6, vol: 0.7 });
      this.noise({ filter: 'lowpass', f: 3000, f2: 100, q: 2, dur: 0.55, attack: 0.015, vol: 0.5 });
    });
  }

  // ---------------------------------------------------------------------- Marée

  /** La marée de bouillon s'annonce : deux gouttes, puis le bouillon qui gronde. */
  tideWarning(): void {
    this.play('tideWarning', 1.3, () => {
      for (const [at, f] of [[0, 620], [0.22, 780]]) this.tone({ f, f2: f * 2.1, at, dur: 0.09, vol: 0.3 });
      this.tone({ f: 46, f2: 92, at: 0.3, dur: 1, attack: 0.7, vol: 0.45 });
      this.noise({ filter: 'lowpass', f: 90, f2: 420, q: 4, at: 0.3, dur: 1, attack: 0.75, vol: 0.55 });
    }, true);
  }

  /** La vague traverse le couloir : montée, déferlante, puis les bulles qui retombent. */
  tide(): void {
    this.play('tide', 2.1, () => {
      this.noise({ filter: 'lowpass', f: 220, f2: 2200, q: 1.2, dur: 0.75, attack: 0.55, vol: 0.85 });
      this.noise({ filter: 'bandpass', f: 1800, f2: 280, q: 0.9, at: 0.6, dur: 1.35, attack: 0.08, vol: 0.7 });
      this.tone({ f: 75, f2: 34, at: 0.55, dur: 1, attack: 0.06, vol: 0.55 });
      for (let i = 0; i < 9; i++) {
        const f = 240 * vary(0.45);
        this.tone({ f, f2: f * 2.2, at: 0.85 + i * 0.1 + Math.random() * 0.05, dur: 0.07, vol: 0.16 - i * 0.012 });
      }
    }, true);
  }

  // ------------------------------------------------------------------- Musique

  /** Change de thème avec un fondu ; sans effet si c'est déjà le bon. */
  setRegion(region: number): void {
    if (region === this.region) return;
    this.region = region;
    this.step = 0;
    if (this.timer === null || !this.run || !this.ctx) return;
    this.stopScheduler(FADE_OUT);
    this.startScheduler(FADE_IN);
  }

  startMusic(): void {
    this.musicWanted = true;
    this.startScheduler();
  }

  stopMusic(): void {
    this.musicWanted = false;
    this.stopScheduler();
    this.step = 0;
  }

  /** 0 : groove normal ; 1 : couche de combat de caïd. */
  setMusicIntensity(x: number): void {
    this.intensity = Math.max(0, Math.min(1, x || 0));
  }

  private startScheduler(fadeIn = 0): void {
    const ctx = this.ctx;
    if (!ctx || !this.music || !this.musicWanted || this.muted || this.paused || this.timer !== null) return;
    try {
      this.run = ctx.createGain();
      this.run.connect(this.music);
      if (fadeIn > 0) {
        this.run.gain.setValueAtTime(0, ctx.currentTime);
        this.run.gain.linearRampToValueAtTime(1, ctx.currentTime + fadeIn);
      }
      this.nextTime = ctx.currentTime + 0.05;
      this.tick();
    } catch {
      this.stopScheduler();
    }
  }

  private stopScheduler(fade = 0.02): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    const run = this.run;
    this.run = null;
    if (!run || !this.ctx) return;
    // Fondu court : les notes déjà planifiées sont coupées avec leur bus.
    run.gain.cancelScheduledValues(this.ctx.currentTime);
    run.gain.setTargetAtTime(0, this.ctx.currentTime, fade);
    window.setTimeout(() => run.disconnect(), 200 + fade * 4000);
  }

  private tick = (): void => {
    const ctx = this.ctx;
    if (!ctx || !this.run) return;
    try {
      // Après un onglet ralenti, on repart du présent au lieu de rattraper.
      if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
      while (this.nextTime < ctx.currentTime + LOOKAHEAD) {
        if (this.region === 1) this.playIzakaya(this.step, this.nextTime);
        else if (this.region === 2) this.playCambuse(this.step, this.nextTime);
        else this.playStep(this.step, this.nextTime);
        this.nextTime += this.region === 1 ? IZ_STEP : this.region === 2 ? CA_STEP : STEP;
        this.step = (this.step + 1) % (BARS * 16);
      }
    } catch {
      // Une note ratée ne doit pas arrêter la boucle.
    }
    this.timer = window.setTimeout(this.tick, TICK_MS);
  };

  private playStep(step: number, time: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const [root, chord] = CHORDS[bar];
    const x = this.intensity;
    this.out = this.run;
    // Léger swing sur les doubles croches impaires.
    this.t0 = time + (s % 2 ? STEP * 0.16 : 0);

    // Batterie.
    if (s === 0 || s === 7 || s === 10) this.tone({ f: 140, f2: 45, dur: 0.14, vol: s === 7 ? 0.45 : 0.75 });
    if (s === 4 || s === 12) {
      this.noise({ filter: 'bandpass', f: 1900, q: 0.8, dur: 0.14, vol: 0.5 });
      this.tone({ type: 'triangle', f: 210, f2: 150, dur: 0.08, vol: 0.25 });
    }
    if (s % 2 === 0) this.noise({ filter: 'highpass', f: 7500, dur: s === 14 ? 0.12 : 0.035, vol: s % 4 === 2 ? 0.22 : 0.13 });

    // Basse.
    for (const [at, semi, len] of BASS) {
      if (at !== s) continue;
      this.tone({ type: 'sawtooth', f: hz(root + semi), dur: len * STEP, vol: 0.38, lp: 900, lp2: 220, q: 3 });
      this.tone({ f: hz(root + semi), dur: len * STEP, vol: 0.35 });
      if (x > 0.05) this.tone({ type: 'square', f: hz(root + semi + 12), dur: len * STEP * 0.8, vol: 0.16 * x, lp: 1400 });
    }

    // Accords d'orgue sur les contretemps.
    if (s === 2 || s === 10) {
      for (const n of chord) this.tone({ type: 'triangle', f: hz(n), dur: STEP * 1.3, attack: 0.012, vol: 0.11 });
    }

    // Piano électrique : fondamentale douce et harmonique brève.
    for (const [at, note, len] of MELODY[bar]) {
      if (at !== s) continue;
      const dur = len * STEP + 0.12;
      this.tone({ f: hz(note), dur, vol: 0.24, vib: [5.5, 3] });
      this.tone({ type: 'triangle', f: hz(note) * 2.003, dur: dur * 0.4, vol: 0.07 });
    }

    // Couche de caïd : charleys serrés, caisse fantôme, grosse caisse et tom.
    if (x > 0.05) {
      if (s % 2 === 1) this.noise({ filter: 'highpass', f: 9000, dur: 0.03, vol: 0.18 * x });
      if (s === 3 || s === 14) this.tone({ f: 130, f2: 45, dur: 0.12, vol: 0.55 * x });
      if (s === 9 || s === 15) this.noise({ filter: 'bandpass', f: 1600, q: 1, dur: 0.07, vol: 0.3 * x });
      if (bar % 2 === 1 && s >= 13) this.tone({ f: 220 - (s - 13) * 45, f2: 70, dur: 0.14, vol: 0.45 * x });
    }
  }

  private playCambuse(step: number, time: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const [root, chord] = CA_CHORDS[bar];
    const x = this.intensity;
    this.out = this.run;
    this.t0 = time + (s % 2 ? CA_STEP * 0.14 : 0);

    // Grosse caisse sur les temps forts, bois entrechoqués en 3 puis 2, secoueur.
    if (s === 0 || s === 8) this.tone({ f: 125, f2: 46, dur: 0.15, vol: 0.62 });
    if ((bar % 2 === 0 ? [0, 6, 12] : [4, 8]).includes(s)) this.tone({ type: 'triangle', f: 1480, f2: 1360, dur: 0.035, vol: 0.14 });
    if (s === 4 || s === 12) this.noise({ filter: 'bandpass', f: 1500, q: 1.4, dur: 0.09, vol: 0.34 });
    this.noise({ filter: 'highpass', f: 7800, dur: 0.03, attack: 0.01, vol: s % 4 === 2 ? 0.17 : 0.07 });

    // Basse bondissante.
    for (const [at, semi, len] of [[0, 0, 2], [3, 0, 2], [6, 7, 2], [8, 12, 2], [11, 7, 2], [14, 4, 1]]) {
      if (at !== s) continue;
      const third = semi === 4 && chord.some((n) => (n - root) % 12 === 3) ? 3 : semi;
      this.tone({ type: 'triangle', f: hz(root + third), dur: len * CA_STEP, vol: 0.46, lp: 800 });
      this.tone({ f: hz(root + third), dur: len * CA_STEP * 1.1, vol: 0.3 });
    }

    // Accords courts à contretemps.
    if (s % 4 === 2) for (const n of chord) this.tone({ type: 'triangle', f: hz(n), dur: CA_STEP * 0.9, attack: 0.006, vol: 0.085 });

    // Fûts chantants : fondamentale, octave désaccordée et douzième brève.
    for (const [at, note, len] of CA_MELODY[bar]) {
      if (at !== s) continue;
      const dur = len * CA_STEP + 0.14;
      this.tone({ f: hz(note), dur, vol: 0.23, vib: [6, 2.5] });
      this.tone({ f: hz(note) * 2.01, dur: dur * 0.6, vol: 0.09 });
      this.tone({ type: 'triangle', f: hz(note) * 3.02, dur: dur * 0.25, vol: 0.045 });
    }

    // Ressac toutes les deux mesures, mouettes de loin en loin.
    if (s === 0 && bar % 2 === 0) this.noise({ filter: 'lowpass', f: 250, f2: 1100, q: 0.7, dur: CA_STEP * 26, attack: CA_STEP * 14, vol: 0.16 });
    if (s === 8 && (bar === 2 || bar === 6) && Math.random() < 0.6) {
      for (let i = 0; i < 2; i++) this.tone({ f: 1800 * vary(0.1), f2: 1150, at: i * 0.22, dur: 0.18, attack: 0.04, vol: 0.05 });
    }

    // Couche de caïd : tambours serrés et cuivre grave.
    if (x > 0.05) {
      if (s === 3 || s === 10 || s === 14) this.tone({ f: 110, f2: 48, dur: 0.12, vol: 0.55 * x });
      if (s % 2 === 1) this.noise({ filter: 'bandpass', f: 900, q: 2, dur: 0.05, vol: 0.2 * x });
      if (s % 4 === 0) this.tone({ type: 'sawtooth', f: hz(root + 12), dur: CA_STEP * 2.4, vol: 0.13 * x, lp: 1200, lp2: 350 });
    }
  }

  // ---------------------------------------------------------------- La Cambuse

  /** « Gling » : une bourse tombe au sol. */
  purse(): void {
    this.play('purse', 0.25, () => {
      for (const [i, f] of [2093, 2794, 3520].entries()) this.tone({ f: f * vary(0.02), at: i * 0.05, dur: 0.22, vol: 0.12 });
      this.noise({ filter: 'bandpass', f: 5000, q: 2, dur: 0.06, vol: 0.18 });
    });
  }

  /** Gaspard l'empoche. */
  takePurse(): void {
    this.play('takePurse', 0.25, () => this.notes([[79, 0, 0.09], [83, 0.06, 0.09], [86, 0.12, 0.2]], 'triangle', 0.2));
  }

  /** Un matelot la prend. */
  stolen(): void {
    this.play('stolen', 0.3, () => this.notes([[67, 0, 0.1], [61, 0.08, 0.22]], 'square', 0.11, 2400));
  }

  /** Mutinerie : corne et roulement. */
  mutiny(): void {
    this.play('mutiny', 1.3, () => {
      for (const [at, f] of [[0, 147], [0.32, 196]]) {
        this.tone({ type: 'sawtooth', f, f2: f * 1.01, at, dur: 0.6, attack: 0.05, vol: 0.28, lp: 1500, vib: [6, 2] });
        this.tone({ type: 'sawtooth', f: f * 1.5, at, dur: 0.55, attack: 0.07, vol: 0.14, lp: 1800 });
      }
      for (let i = 0; i < 12; i++) this.noise({ filter: 'bandpass', f: 250, q: 1.2, at: i * 0.05, dur: 0.06, vol: 0.12 + i * 0.02 });
    }, true);
  }

  /** La corde qui file. */
  rope(): void {
    this.play('rope', 0.5, () => {
      this.noise({ filter: 'bandpass', f: 500, f2: 2600, q: 3, dur: 0.7, attack: 0.3, vol: 0.34 });
      this.tone({ type: 'sawtooth', f: 90, f2: 140, dur: 0.5, attack: 0.1, vol: 0.12, lp: 600, vib: [22, 8] });
    });
  }

  /** Atterrissage sur les planches. */
  land(): void {
    this.play('land', 0.25, () => {
      this.tone({ f: 130, f2: 50, dur: 0.18, vol: 0.5 });
      this.noise({ filter: 'lowpass', f: 900, f2: 200, dur: 0.16, vol: 0.4 });
    });
  }

  /** Mèche qui grésille pendant `dur` secondes. */
  fuse(dur: number): void {
    this.play('fuse', 0.8, () => {
      this.noise({ filter: 'highpass', f: 4500, dur, attack: 0.1, vol: 0.14 });
      for (let i = 0; i < dur * 9; i++) this.noise({ filter: 'bandpass', f: 3000 * vary(0.3), q: 6, at: Math.random() * dur, dur: 0.018, vol: 0.34 });
    });
  }

  /** Coup de canon à noix de coco. */
  cannon(): void {
    this.play('cannon', 0.4, () => {
      this.tone({ f: 110, f2: 34, dur: 0.4, vol: 0.7 });
      this.noise({ filter: 'lowpass', f: 1800, f2: 150, q: 1.5, dur: 0.35, vol: 0.55 });
    });
  }

  /** « Pschit. » */
  snuff(): void {
    this.play('snuff', 0.3, () => this.noise({ filter: 'highpass', f: 6500, f2: 2500, dur: 0.3, attack: 0.02, vol: 0.34 }));
  }

  /** Perroquet. */
  squawk(): void {
    this.play('squawk', 0.5, () => {
      for (const [at, f] of [[0, 900], [0.14, 1250]]) {
        this.tone({ type: 'sawtooth', f: f * vary(0.06), f2: f * 0.7, at, dur: 0.13, attack: 0.012, vol: 0.14, lp: 3200, q: 6, vib: [38, 120] });
      }
    });
  }

  private playIzakaya(step: number, time: number): void {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const [root, chord] = IZ_CHORDS[bar];
    const x = this.intensity;
    this.out = this.run;
    this.t0 = time + (s % 2 ? IZ_STEP * 0.08 : 0);

    // Percussions feutrées : grosse caisse, balai, petit clic sur le rebord, secoueur.
    if (s === 0 || s === 10) this.tone({ f: 115, f2: 42, dur: 0.17, vol: 0.6 });
    if (s === 4 || s === 12) this.noise({ filter: 'bandpass', f: 2600, q: 0.6, dur: 0.22, attack: 0.05, vol: 0.3 });
    if (s === 7 || (bar % 2 === 1 && s === 15)) this.tone({ type: 'square', f: 1150, f2: 800, dur: 0.025, vol: 0.09, lp: 3000 });
    if (s % 2 === 1) this.noise({ filter: 'highpass', f: 8200, dur: 0.028, attack: 0.008, vol: s % 4 === 3 ? 0.13 : 0.07 });

    // Contrebasse : 3 + 3 + 2, avec la quinte puis l'octave.
    for (const [at, semi, len] of [[0, 0, 3], [6, 7, 3], [12, 12, 2], [14, 7, 2]]) {
      if (at !== s) continue;
      this.tone({ type: 'triangle', f: hz(root + semi), dur: len * IZ_STEP, vol: 0.5, lp: 700 });
      this.tone({ f: hz(root + semi), dur: len * IZ_STEP * 1.1, vol: 0.35 });
    }

    // Nappe douce en début de mesure, accord pincé à contretemps.
    if (s === 0) for (const n of chord) this.tone({ f: hz(n), dur: IZ_STEP * 15, attack: 0.5, vol: 0.045, vib: [4, 1.5] });
    if (s === 3 || s === 11) for (const n of chord) this.tone({ type: 'triangle', f: hz(n), dur: 0.16, vol: 0.075 });

    // Lames pincées : fondamentale ronde et partiel aigu très bref.
    for (const [at, note, len] of IZ_MELODY[bar]) {
      if (at !== s) continue;
      const dur = len * IZ_STEP + 0.18;
      this.tone({ f: hz(note), dur, vol: 0.27 });
      this.tone({ f: hz(note) * 3.99, dur: 0.07, vol: 0.06 });
    }

    // Caïd : la basse se double, charleys et tom.
    if (x > 0.05) {
      if (s % 2 === 0) this.tone({ type: 'sawtooth', f: hz(root + 12), dur: IZ_STEP * 1.4, vol: 0.13 * x, lp: 1100, lp2: 300 });
      if (s % 2 === 0) this.noise({ filter: 'highpass', f: 9000, dur: 0.03, vol: 0.16 * x });
      if (s === 3 || s === 6 || s === 14) this.tone({ f: 150, f2: 60, dur: 0.14, vol: 0.45 * x });
      if (s === 8) this.noise({ filter: 'bandpass', f: 1500, q: 1, dur: 0.09, vol: 0.3 * x });
    }

    this.ambience(step);
  }

  /** Ambiance de la salle : discrète, sous la musique. */
  private ambience(step: number): void {
    // Le bouillon frémit.
    if (Math.random() < 0.2) {
      const f = 180 + Math.random() * 260;
      this.tone({ f, f2: f * 1.9, at: Math.random() * IZ_STEP, dur: 0.05, vol: 0.05 });
    }
    // Brouhaha : une houle de voix sans paroles toutes les deux mesures.
    if (step % 32 === 5) this.noise({ filter: 'bandpass', f: 420 * vary(0.2), f2: 560 * vary(0.3), q: 2.5, dur: 2.6, attack: 1.2, vol: 0.09 });
    if (step % 16 === 9 && Math.random() < 0.3) {
      // Deux verres qui se touchent.
      const f = 2500 * vary(0.12);
      this.tone({ f, dur: 0.35, vol: 0.04 });
      this.tone({ f: f * 1.26, at: 0.07, dur: 0.28, vol: 0.03 });
    }
    // La friture, au fond.
    if (step % 48 === 30) this.noise({ filter: 'highpass', f: 5200, dur: 1.4, attack: 0.3, vol: 0.035 });
  }

  // ------------------------------------------------------------------- Interne

  private build(): void {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    comp.connect(ctx.destination);
    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : MASTER_VOL;
    master.connect(comp);
    const sfx = ctx.createGain();
    sfx.gain.value = SFX_VOL * this.sfxLevel;
    sfx.connect(master);
    const music = ctx.createGain();
    music.gain.value = MUSIC_VOL * this.musicLevel;
    music.connect(master);
    // Deux secondes de bruit blanc, partagées par tous les sons.
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.ctx = ctx;
    this.master = master;
    this.sfx = sfx;
    this.music = music;
    this.noiseBuf = buf;
  }

  /**
   * Joue un bruitage : ignore un son identique trop rapproché et plafonne le
   * nombre de voix. `priority` passe outre le plafond (jingles rares).
   */
  private play(key: string, length: number, make: () => void, priority = false): void {
    const ctx = this.ctx;
    if (!ctx || !this.sfx || this.muted || this.paused) return;
    try {
      const now = performance.now();
      if (now - (this.lastPlayed.get(key) ?? -Infinity) < MIN_GAP_MS) return;
      const t = ctx.currentTime;
      this.voices = this.voices.filter((end) => end > t);
      if (!priority && this.voices.length >= MAX_VOICES) return;
      this.lastPlayed.set(key, now);
      this.voices.push(t + length);
      this.out = this.sfx;
      this.t0 = t;
      make();
    } catch {
      // Le son ne doit jamais interrompre le jeu.
    }
  }

  private notes(list: [number, number, number][], type: OscillatorType, vol: number, lp?: number): void {
    for (const [n, at, dur] of list) this.tone({ type, f: hz(n), at, dur, vol, lp });
  }

  private tone(o: ToneOpts): void {
    const ctx = this.ctx!;
    const t = this.t0 + (o.at ?? 0);
    const end = t + o.dur;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, end);
    const nodes: AudioNode[] = [osc];
    if (o.vib) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = o.vib[0];
      depth.gain.value = o.vib[1];
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(end + 0.02);
      nodes.push(lfo, depth);
    }
    let last: AudioNode = osc;
    if (o.lp) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = o.q ?? 1;
      filter.frequency.setValueAtTime(o.lp, t);
      if (o.lp2) filter.frequency.exponentialRampToValueAtTime(o.lp2, end);
      last = last.connect(filter);
      nodes.push(filter);
    }
    this.envelope(osc, last, nodes, t, end, o.vol, o.attack);
    osc.start(t);
    osc.stop(end + 0.02);
  }

  private noise(o: NoiseOpts): void {
    const ctx = this.ctx!;
    const t = this.t0 + (o.at ?? 0);
    const end = t + o.dur;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter ?? 'bandpass';
    filter.Q.value = o.q ?? 1;
    filter.frequency.setValueAtTime(o.f, t);
    if (o.f2) filter.frequency.exponentialRampToValueAtTime(o.f2, end);
    this.envelope(src, src.connect(filter), [src, filter], t, end, o.vol, o.attack);
    src.start(t, Math.random() * 1.5);
    src.stop(end + 0.02);
  }

  /** Enveloppe attaque/déclin, branchement sur le bus et libération des nœuds. */
  private envelope(
    source: AudioScheduledSourceNode,
    last: AudioNode,
    nodes: AudioNode[],
    t: number,
    end: number,
    vol: number,
    attack = 0.004,
  ): void {
    const g = this.ctx!.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(attack, (end - t) * 0.8));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    last.connect(g).connect(this.out!);
    nodes.push(g);
    source.onended = () => {
      for (const n of nodes) n.disconnect();
    };
  }
}
