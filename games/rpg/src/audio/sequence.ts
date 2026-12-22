import type { Inst } from './synth';

/**
 * Séquence musicale (en secondes) et compilateur d'une notation compacte.
 *
 * Notation d'une voix : jetons séparés par des espaces (`|` = barre, ignorée).
 *  - `A4:6`  note la4 pendant 6 doubles croches ; sans `:n`, la durée précédente.
 *  - `C4+E4+G4:16` accord ; `r:4` silence ; `-:4` prolonge la note précédente.
 *  - suffixes `!` (accent) et `~` (doux).
 *  - percussions : `k` grosse caisse, `s` caisse claire, `h` charleston, `c` cymbale.
 */
export interface NoteEv {
  t: number;
  dur: number;
  midi: number;
  inst: Inst;
  vel: number;
  pan?: number;
}

export interface Sequence {
  name: string;
  events: NoteEv[];
  /** Durée totale (s). */
  length: number;
  loop: boolean;
  /** Début de la boucle (s), 0 par défaut. */
  loopStart?: number;
  bpm?: number;
}

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const DRUM: Record<string, [Inst, number]> = { k: ['kick', 36], s: ['snare', 38], h: ['hat', 42], c: ['crash', 49] };

export function noteToMidi(n: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(n);
  if (!m) throw new Error(`Note invalide : ${n}`);
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export interface PartDef {
  inst: Inst | 'drums';
  notes: string;
  vel?: number;
  pan?: number;
}

export interface SongDef {
  id: string;
  name: string;
  bpm: number;
  loop: boolean;
  parts: PartDef[];
}

/** Compile une chanson en séquence d'événements. */
export function compile(song: SongDef): Sequence {
  const step = 60 / song.bpm / 4; // une double croche
  const events: NoteEv[] = [];
  let length16 = 0;
  for (const part of song.parts) {
    let pos = 0;
    let dur = 4;
    let last: NoteEv[] = [];
    for (const raw of part.notes.split(/\s+/)) {
      if (!raw || raw === '|') continue;
      const [rawPitch, d] = raw.split(':');
      let pitch = rawPitch;
      let accent = 1;
      if (pitch.endsWith('!')) {
        accent = 1.25;
        pitch = pitch.slice(0, -1);
      } else if (pitch.endsWith('~')) {
        accent = 0.65;
        pitch = pitch.slice(0, -1);
      }
      if (d) dur = Number(d);
      if (pitch === '-') {
        for (const e of last) e.dur += dur * step;
      } else if (pitch !== 'r') {
        last = pitch.split('+').map((p) => {
          const vel = Math.min(1, (part.vel ?? 0.8) * accent);
          if (part.inst === 'drums') {
            const [inst, midi] = DRUM[p] ?? DRUM.h;
            return { t: pos * step, dur: dur * step * 0.9, midi, inst, vel };
          }
          return { t: pos * step, dur: dur * step * 0.92, midi: noteToMidi(p), inst: part.inst as Inst, vel, pan: part.pan };
        });
        events.push(...last);
      }
      pos += dur;
    }
    length16 = Math.max(length16, pos);
  }
  events.sort((a, b) => a.t - b.t);
  return { name: song.name, events, length: length16 * step, loop: song.loop, bpm: song.bpm };
}

// ------------------------------------------------------------ Aides à la composition

const QUAL: Record<string, number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11],
  sus2: [0, 2, 7], sus4: [0, 5, 7], dim: [0, 3, 6], add9: [0, 4, 7, 14], m6: [0, 3, 7, 9],
};

/** Notes MIDI d'un accord (« Dm », « Bb », « A7 »…) avec fondamentale dans l'octave donnée. */
export function chordTones(name: string, oct: number): number[] {
  const m = /^([A-G][#b]?)(.*)$/.exec(name)!;
  const root = noteToMidi(`${m[1]}${oct}`);
  return (QUAL[m[2]] ?? QUAL['']).map((i) => root + i);
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiName(m: number): string {
  return `${NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
}

/**
 * Arpège : pour chaque accord (une mesure de `bar` doubles croches), répète le motif
 * `pattern` (indices dans les notes de l'accord, étendues à l'octave) en pas de `stepLen`.
 */
export function arp(chords: string, pattern: number[], stepLen: number, oct: number, bar = 16): string {
  const out: string[] = [];
  for (const c of chords.split(/\s+/).filter(Boolean)) {
    const tones = chordTones(c, oct);
    const ext = [...tones, ...tones.map((t) => t + 12), ...tones.map((t) => t + 24)];
    let n = 0;
    for (let pos = 0; pos < bar; pos += stepLen, n++) out.push(`${midiName(ext[pattern[n % pattern.length]])}:${stepLen}`);
  }
  return out.join(' ');
}

/** Basse : fondamentale (« root »), fondamentale/quinte (« fifth ») ou croches octaviées (« drive »). */
export function bassLine(chords: string, style: 'root' | 'fifth' | 'drive' | 'waltz', oct: number, bar = 16): string {
  const out: string[] = [];
  for (const c of chords.split(/\s+/).filter(Boolean)) {
    const [r, , f] = chordTones(c, oct);
    const R = midiName(r);
    const F = midiName(f);
    const O = midiName(r + 12);
    if (style === 'root') out.push(`${R}:${bar}`);
    else if (style === 'fifth') out.push(`${R}:${bar / 2} ${F}:${bar / 2}`);
    else if (style === 'waltz') out.push(`${R}:${bar}`);
    else for (let i = 0; i < bar / 2; i++) out.push(`${i % 4 === 3 ? O : R}:2`);
  }
  return out.join(' ');
}

/** Accords tenus (nappe) : une mesure par accord. */
export function pads(chords: string, oct: number, bar = 16): string {
  return chords
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => `${chordTones(c, oct).slice(0, 3).map(midiName).join('+')}:${bar}`)
    .join(' ');
}

/** Accompagnement de valse (« oum-pa-pa ») : temps 2 et 3 en accords. */
export function waltzChords(chords: string, oct: number): string {
  return chords
    .split(/\s+/)
    .filter(Boolean)
    .map((c) => {
      const t = chordTones(c, oct).slice(1, 3).map(midiName).join('+');
      return `r:4 ${t}:4 ${t}:4`;
    })
    .join(' ');
}

export function times(s: string, n: number): string {
  return Array(n).fill(s).join(' ');
}
