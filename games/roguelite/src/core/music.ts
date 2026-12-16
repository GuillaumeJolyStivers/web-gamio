import { audio } from './audio';

// Musique procédurale dynamique : deux pistes jouent en permanence, calées sur leur propre
// horloge — une piste calme pour l'exploration, une piste énergique (techno, darksynth)
// pour le combat. Le jeu fait glisser l'une vers l'autre en temps réel (fondu de volume et
// de filtre) ; la piste de combat est transposée dans la tonalité de la piste calme pour que
// le passage ne s'entende pas. Le joueur peut choisir chacune des deux dans le menu pause.
// Chaîne d'effets par piste : compression « pompée » sur la grosse caisse, délai, réverbération.

type Style = 'menu' | 'station' | 'colonie' | 'ruche' | 'cite' | 'puits';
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
  veille: {
    id: 'veille', name: 'Veille', genre: 'ambient', bpm: 76, root: 45, scale: DORIAN, prog: [0, 3, 0, 5],
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], bassOct: -1, bassWave: 'triangle', bassDrive: 0,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], half: true,
    arp: [0, _, _, 7, _, _, 9, _, _, _, 4, _, _, 11, _, _], arpWave: 'sine',
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 1300, pump: 0, delay: 0.55, reverb: 0.8,
  },
  brume: {
    id: 'brume', name: 'Brume de rouille', genre: 'cyberwave lente', bpm: 92, root: 43, scale: DORIAN, prog: [0, 4, 3, 1],
    bass: [0, _, _, _, _, _, 0, _, _, _, 4, _, _, _, _, _], bassOct: -1, bassWave: 'square', bassDrive: 0.1,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], half: true,
    arp: [0, 4, 7, 4, 9, 7, 4, 7, 0, 4, 7, 4, 11, 9, 7, 4], arpWave: 'triangle',
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 1600, pump: 0.25, delay: 0.5, reverb: 0.6,
  },
  impulsion: {
    id: 'impulsion', name: 'Impulsion', genre: 'techno', bpm: 128, root: 45, scale: MINOR, prog: [0, 0, 5, 6],
    bass: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.6,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], clap: true,
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1],
    arp: [0, 0, 7, 0, 10, 0, 7, 12, 0, 0, 7, 0, 3, 5, 7, 10], arpWave: 'sawtooth',
    lead: [12, _, _, 10, _, _, 7, _, 10, _, _, _, _, _, _, _, 12, _, _, 14, _, _, 15, _, 14, _, 12, _, 10, _, _, _], leadWave: 'square',
    padWave: 'sawtooth', padBright: 1500, pump: 0.85, delay: 0.25, reverb: 0.3,
  },
  surcharge: {
    id: 'surcharge', name: 'Surcharge', genre: 'EBM techno', bpm: 124, root: 40, scale: PHRYG, prog: [0, 1, 0, 3],
    bass: [0, 0, 7, 0, 0, 0, 1, 0, 0, 0, 7, 0, 0, 3, 1, 0], bassOct: 0, bassWave: 'sawtooth', bassDrive: 0.85,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 2],
    arp: [7, _, 8, _, 7, _, 5, _, 3, _, 1, _, 0, _, 1, _], arpWave: 'square',
    lead: [7, 8, _, 7, 5, _, 3, _, 1, _, _, _, 0, _, _, _, 7, 8, _, 10, 8, _, 7, _, 5, _, 3, _, 1, _, _, _], leadWave: 'sawtooth',
    padWave: 'square', padBright: 1000, pump: 0.8, delay: 0.2, reverb: 0.3,
  },
  reverberes: {
    id: 'reverberes', name: 'Réverbères pour personne', genre: 'ambient sacré', bpm: 64, root: 47, scale: PHRYG, prog: [0, 1, 0, 6],
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], bassOct: -2, bassWave: 'sine', bassDrive: 0.05,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], half: true,
    arp: [0, _, _, _, 7, _, _, _, 11, _, _, _, 7, _, 4, _], arpWave: 'triangle',
    lead: [_, _, _, _, 4, _, _, _, 3, _, _, _, 1, _, _, _, _, _, _, _, 0, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'sine',
    padWave: 'triangle', padBright: 900, pump: 0, delay: 0.55, reverb: 0.9,
  },
  soixantequatre: {
    id: 'soixantequatre', name: 'Soixante-quatre impulsions', genre: 'darksynth rituel', bpm: 118, root: 47, scale: HARM, prog: [0, 5, 1, 4],
    bass: [0, _, 0, 0, _, 0, 0, _, 0, _, 0, 0, _, 1, 0, _], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.6,
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 2],
    arp: [0, 7, 11, 7, 0, 7, 11, 14, 0, 7, 11, 7, 1, 7, 11, 13], arpWave: 'square',
    lead: [11, _, _, _, 10, _, 8, _, 7, _, _, _, _, _, 8, _, 11, _, _, 13, 14, _, 13, _, 11, _, 10, _, 8, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1600, pump: 0.6, delay: 0.3, reverb: 0.5,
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


/** Pistes calmes (exploration) et énergiques (combat), dans l'ordre du menu. */
export const CALM_TRACKS = ['orbite', 'hotes', 'neon', 'veille', 'brume', 'reverberes'];
export const COMBAT_TRACKS = ['kessler', 'impulsion', 'surcharge', 'derive', 'course', 'soixantequatre'];

/** Rotation par zone quand le choix est « automatique ». */
const POOLS: Record<Style, { calm: string[]; combat: string[] }> = {
  menu: { calm: ['menu'], combat: [] },
  station: { calm: ['orbite', 'neon', 'veille'], combat: ['kessler', 'impulsion', 'surcharge'] },
  colonie: { calm: ['hotes', 'brume', 'orbite'], combat: ['derive', 'kessler', 'impulsion'] },
  ruche: { calm: ['hotes', 'veille', 'brume'], combat: ['derive', 'surcharge', 'impulsion'] },
  cite: { calm: ['reverberes', 'veille', 'reverberes', 'hotes'], combat: ['soixantequatre', 'derive', 'soixantequatre', 'surcharge'] },
  puits: { calm: ['veille', 'brume', 'reverberes'], combat: ['soixantequatre', 'surcharge', 'soixantequatre', 'derive'] },
};

export const trackLabel = (id: string) => (TRACKS[id] ? `${TRACKS[id].name} — ${TRACKS[id].genre}` : id);

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

type LayerName = 'pad' | 'bass' | 'drums' | 'arp' | 'lead';

/** Une piste en lecture continue, avec ses effets ; son volume est piloté de l'extérieur. */
class Deck {
  out: GainNode; // niveau de la piste (fondus)
  filter: BiquadFilterNode; // filtre de transition
  private duck: GainNode;
  layers: Record<LayerName, GainNode>;
  step = 0;
  nextT: number;
  private nodes: AudioNode[] = [];

  constructor(private ctx: AudioContext, dest: AudioNode, public track: Track, public combat: boolean, public transpose: number, private fx: Fx, level: number) {
    this.out = ctx.createGain();
    this.out.gain.value = level;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = level > 0.5 ? 18000 : 700;
    this.filter.Q.value = 0.7;
    this.filter.connect(this.out).connect(dest);
    const tr = track;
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
    dlp.connect(this.filter);
    const conv = ctx.createConvolver();
    conv.buffer = fx.impulse;
    const reverbIn = ctx.createGain();
    reverbIn.gain.value = tr.reverb * 0.6;
    reverbIn.connect(conv).connect(this.filter);
    this.duck = ctx.createGain();
    this.duck.connect(this.filter);
    this.nodes.push(delay, fb, dlp, delayIn, conv, reverbIn, this.duck);
    const mk = (v: number, ducked: boolean, sends: [number, number]) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(ducked ? this.duck : this.filter);
      const sd = ctx.createGain();
      sd.gain.value = sends[0];
      g.connect(sd).connect(delayIn);
      const sr = ctx.createGain();
      sr.gain.value = sends[1];
      g.connect(sr).connect(reverbIn);
      this.nodes.push(g, sd, sr);
      return g;
    };
    // mixage selon le rôle : l'exploration reste aérée, le combat pousse batterie et basse
    this.layers = combat
      ? { pad: mk(0.32, true, [0, 0.7]), bass: mk(0.46, true, [0, 0]), drums: mk(0.62, false, [0, 0.2]), arp: mk(0.2, false, [0.8, 0.4]), lead: mk(0, false, [0.6, 0.6]) }
      : { pad: mk(0.5, true, [0, 0.8]), bass: mk(0.3, true, [0, 0]), drums: mk(0.22, false, [0, 0.35]), arp: mk(0.15, false, [0.8, 0.5]), lead: mk(0, false, [0.6, 0.6]) };
    this.nextT = ctx.currentTime + 0.1;
  }

  get level() {
    return this.out.gain.value;
  }

  /** Programme les notes jusqu'à `until` ; une piste muette garde son horloge sans jouer. */
  schedule(until: number, audible: boolean, boss: boolean) {
    const sixteenth = 60 / this.track.bpm / 4;
    // après un blocage (onglet en arrière-plan, image très longue), ne pas rattraper les pas
    // manqués d'un coup : des centaines de notes lancées ensemble saturent le moteur audio.
    // On saute les pas perdus en gardant le rythme, puis on reprend à l'heure.
    const lag = this.ctx.currentTime - 0.05 - this.nextT;
    if (lag > 0.25) {
      const skip = Math.ceil(lag / sixteenth);
      this.step = (this.step + skip) % 64;
      this.nextT += skip * sixteenth;
    }
    while (this.nextT < until) {
      if (audible) this.playStep(this.step, this.nextT, sixteenth, boss);
      this.nextT += sixteenth;
      this.step = (this.step + 1) % 64;
    }
  }

  dispose(fade: number) {
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, fade / 3);
    setTimeout(() => {
      this.out.disconnect();
      for (const n of this.nodes) n.disconnect();
    }, fade * 1000 + 600);
  }

  /** Abandon immédiat (pas de fondu) : coupe la sortie de la piste. */
  drop() {
    this.out.gain.cancelScheduledValues(0);
    this.out.gain.value = 0;
    this.out.disconnect();
    for (const n of this.nodes) n.disconnect();
  }

  private note(deg: number, octave = 0) {
    const tr = this.track;
    const n = tr.scale.length;
    const o = Math.floor(deg / n);
    const d = ((deg % n) + n) % n;
    return tr.root + this.transpose + tr.scale[d] + 12 * (o + octave);
  }

  private playStep(step: number, t: number, len: number, boss: boolean) {
    const ctx = this.ctx;
    const L = this.layers;
    const tr = this.track;
    const fx = this.fx;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = tr.prog[bar % tr.prog.length];
    const combat = this.combat;
    L.lead.gain.setTargetAtTime(combat && boss ? 0.22 : 0, t, 0.6);

    // nappe : accord tenu sur la mesure, filtre qui respire
    if (s === 0) {
      for (const [k, deg] of [chord, chord + 2, chord + 4, chord + 6].entries()) {
        if (k === 3 && tr.id !== 'neon' && tr.id !== 'orbite' && tr.id !== 'veille') continue;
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
    // basse (exploration : une note sur quatre, longue)
    const b = tr.bass[s];
    if (b !== null && (combat || s % 4 === 0)) bassNote(ctx, fx, tr, mtof(this.note(chord + b, tr.bassOct)), t, len * (combat ? 1.6 : 3.5), L.bass);
    // batterie (exploration : grosse caisse en demi-temps et charleston léger)
    const half = tr.half && !combat;
    if (tr.kick[s] && (combat || s % 8 === 0)) {
      kick(ctx, fx, t, L.drums);
      this.pump(t, len);
    }
    if (tr.snare[s] && combat && (!half || s >= 8)) (tr.clap ? clap(ctx, fx, t, L.drums) : snare(ctx, fx, t, L.drums));
    if (tr.hat[s] && (combat || s % 2 === 0)) hat(ctx, fx, t, L.drums, tr.hat[s] === 2 ? 0.1 : 0.05, tr.hat[s] === 2);
    if (combat && boss && s % 2 === 1) hat(ctx, fx, t, L.drums, 0.035, false);
    // arpège
    const a = tr.arp[s];
    if (a !== null) pluck(ctx, mtof(this.note(chord + a, 1)), t, len * (combat ? 1.6 : 2.4), L.arp, tr.arpWave);
    // lead (boss)
    const ld = tr.lead[(bar % 2) * 16 + s];
    if (ld !== null && combat && boss) leadNote(ctx, mtof(this.note(chord + ld, 1)), t, len * 2.6, L.lead, tr.leadWave);
  }

  /** Compression « pompée » : la nappe et la basse s'effacent à chaque grosse caisse. */
  private pump(t: number, len: number) {
    const depth = this.track.pump * (this.combat ? 1 : 0.5);
    if (depth <= 0) return;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(1 - depth * 0.85, t);
    this.duck.gain.linearRampToValueAtTime(1, t + len * 3.2);
  }
}

interface Fx {
  noise: AudioBuffer;
  shaper: Float32Array;
  impulse: AudioBuffer;
}

export class Music {
  private bus: GainNode | null = null;
  private calm: Deck | null = null;
  private fight: Deck | null = null;
  private fx: Fx | null = null;
  private timer: number | null = null;
  private target = 0;
  private inCombat = false;
  private style: Style = 'menu';
  private seed = 0;
  private boss = false;
  volume = 0.5;
  /** Choix du joueur : identifiant de piste, ou « auto » (rotation par zone). */
  choice = { calm: 'auto', combat: 'auto' };
  private pending: { style: Style; seed: number; boss: boolean } | null = null;
  /** Pistes en cours (affichées dans le menu pause). */
  current = '';
  calmId = '';
  combatId = '';

  setVolume(v: number) {
    this.volume = v;
    if (this.bus && audio.ctx) this.bus.gain.setTargetAtTime(v * 0.55, audio.ctx.currentTime, 0.1);
  }

  /** 0 exploration, 1 combat, 2 boss */
  setIntensity(i: number) {
    this.target = i;
  }

  /** Choix des pistes (menu pause) : appliqué tout de suite, en fondu. */
  choose(calm: string, combat: string) {
    this.choice = { calm, combat };
    if (this.timer !== null) this.load(true);
  }

  /** Lance la musique d'une zone ; `seed` fait tourner les pistes, `boss` impose la piste de boss. */
  start(style: Style, seed = 0, boss = false) {
    const ctx = audio.ctx;
    const out = audio.bus('music');
    if (!ctx || !out) {
      this.pending = { style, seed, boss };
      return;
    }
    this.pending = null;
    this.style = style;
    this.seed = seed;
    this.boss = boss;
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      this.bus.gain.setTargetAtTime(this.volume * 0.55, ctx.currentTime, 1.2);
      this.bus.connect(out);
    }
    if (!this.fx) this.fx = makeFx(ctx);
    this.load(false);
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 25);
  }

  private pick(kind: 'calm' | 'combat') {
    const ch = this.choice[kind];
    if (this.style !== 'menu' && ch !== 'auto' && TRACKS[ch]) return ch;
    if (kind === 'combat' && this.boss && this.style !== 'menu') return 'course';
    const pool = POOLS[this.style][kind];
    return pool.length ? pool[Math.abs(this.seed) % pool.length] : '';
  }

  /** (Re)charge les deux pistes ; une piste inchangée continue sans coupure. */
  private load(quick: boolean) {
    const ctx = audio.ctx!;
    const calmId = this.pick('calm');
    const fightId = this.pick('combat');
    if (calmId !== this.calmId || !this.calm) {
      this.calm?.dispose(quick ? 1.5 : 2.5);
      this.calm = calmId ? new Deck(ctx, this.bus!, TRACKS[calmId], false, 0, this.fx!, this.inCombat ? 0 : 1) : null;
      if (this.calm && !this.inCombat) {
        this.calm.out.gain.value = 0;
        this.calm.out.gain.setTargetAtTime(1, ctx.currentTime, quick ? 0.4 : 0.9);
      }
      this.calmId = calmId;
    }
    if (fightId !== this.combatId || (fightId && !this.fight)) {
      this.fight?.dispose(quick ? 1.5 : 2);
      this.fight = null;
      if (fightId) {
        // transposée dans la tonalité de la piste calme (au plus près)
        let d = 0;
        if (this.calm) {
          d = (((this.calm.track.root - TRACKS[fightId].root) % 12) + 12) % 12;
          if (d > 6) d -= 12;
        }
        this.fight = new Deck(ctx, this.bus!, TRACKS[fightId], true, d, this.fx!, 0);
        if (this.inCombat) this.fight.out.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
        // les deux horloges démarrent ensemble : temps forts alignés au premier passage
        if (this.calm) this.fight.nextT = Math.max(this.fight.nextT, this.calm.nextT);
      }
      this.combatId = fightId;
    }
    this.current = [this.calm ? `Exploration : ${trackLabel(this.calmId)}` : '', this.fight ? `Combat : ${trackLabel(this.combatId)}` : ''].filter(Boolean).join(' · ');
  }

  /** Démarre la musique en attente une fois l'audio débloqué. */
  resumePending() {
    if (this.pending) this.start(this.pending.style, this.pending.seed, this.pending.boss);
  }

  /** La musique est en train de jouer (ou doit l'être). */
  get active() {
    return this.timer !== null && (!!this.calm || !!this.fight);
  }

  /**
   * Reconstruit toute la chaîne musicale (nouveau contexte audio, ou nœuds corrompus par une valeur
   * non finie) : les anciennes pistes sont abandonnées sans fondu, puis la zone est relancée.
   */
  reset() {
    const was = this.timer !== null || !!this.pending;
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    for (const d of [this.calm, this.fight]) {
      try {
        d?.drop();
      } catch {
        /* nœuds d'un contexte fermé */
      }
    }
    try {
      this.bus?.disconnect();
    } catch {
      /* idem */
    }
    this.calm = this.fight = null;
    this.calmId = this.combatId = '';
    this.bus = null;
    this.fx = null;
    this.inCombat = false;
    if (was) this.start(this.style, this.seed, this.boss);
  }

  stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.calm?.dispose(1);
    this.fight?.dispose(1);
    this.calm = this.fight = null;
    this.calmId = this.combatId = '';
    const ctx = audio.ctx;
    if (this.bus && ctx) {
      const b = this.bus;
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => b.disconnect(), 1500);
    }
    this.bus = null;
  }

  private schedule() {
    const ctx = audio.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const want = this.target >= 1 && !!this.fight;
    if (want !== this.inCombat) {
      this.inCombat = want;
      // fondu croisé : le combat entre vite (au rythme de l'action), l'exploration revient
      // lentement ; les filtres se ferment et s'ouvrent pour que le passage reste discret
      const c = this.calm;
      const f = this.fight;
      if (c) {
        c.out.gain.cancelScheduledValues(t);
        c.out.gain.setTargetAtTime(want ? 0 : 1, t, want ? 0.7 : 1.3);
        c.filter.frequency.cancelScheduledValues(t);
        c.filter.frequency.setTargetAtTime(want ? 600 : 18000, t, want ? 0.5 : 1.2);
      }
      if (f) {
        f.out.gain.cancelScheduledValues(t);
        f.out.gain.setTargetAtTime(want ? 1 : 0, t, want ? 0.45 : 1.6);
        f.filter.frequency.cancelScheduledValues(t);
        f.filter.frequency.setValueAtTime(want ? 900 : f.filter.frequency.value, t);
        f.filter.frequency.setTargetAtTime(want ? 18000 : 700, t, want ? 0.6 : 1.4);
      }
    }
    const boss = this.target >= 2;
    // en arrière-plan le navigateur n'appelle plus la minuterie que 1 fois par seconde : voir plus loin
    const until = t + (document.hidden ? 1.3 : 0.12);
    if (this.calm) this.calm.schedule(until, !this.inCombat || this.calm.level > 0.02, boss);
    if (this.fight) this.fight.schedule(until, this.inCombat || this.fight.level > 0.02, boss);
  }
}

function makeFx(ctx: AudioContext): Fx {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const shaper = new Float32Array(1024);
  for (let k = 0; k < 1024; k++) shaper[k] = Math.tanh(((k / 1023) * 2 - 1) * 3.2);
  // réponse impulsionnelle de réverbération (bruit décroissant, stéréo)
  const n = Math.floor(ctx.sampleRate * 2.6);
  const impulse = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = impulse.getChannelData(c);
    for (let k = 0; k < n; k++) ch[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / n, 2.6);
  }
  return { noise, shaper, impulse };
}

function bassNote(ctx: AudioContext, fx: Fx, tr: Track, freq: number, t: number, dur: number, out: AudioNode) {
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
  if (tr.bassDrive > 0.05) {
    const ws = ctx.createWaveShaper();
    ws.curve = fx.shaper as Float32Array<ArrayBuffer>;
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

function kick(ctx: AudioContext, fx: Fx, t: number, out: AudioNode) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(1.0, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.36);
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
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
function snare(ctx: AudioContext, fx: Fx, t: number, out: AudioNode) {
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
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

function clap(ctx: AudioContext, fx: Fx, t: number, out: AudioNode) {
  for (const d of [0, 0.012, 0.024]) {
    const src = ctx.createBufferSource();
    src.buffer = fx.noise;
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

function hat(ctx: AudioContext, fx: Fx, t: number, out: AudioNode, v: number, open: boolean) {
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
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

function pluck(ctx: AudioContext, freq: number, t: number, dur: number, out: AudioNode, wave: Wave) {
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

function leadNote(ctx: AudioContext, freq: number, t: number, dur: number, out: AudioNode, wave: Wave) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
  g.gain.setValueAtTime(0.09, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 3200;
  fl.connect(g).connect(out);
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

export const music = new Music();

// liens avec le moteur audio (surveillance de la sortie) : voir core/audio.ts
audio.hooks.musicActive = () => music.active && music.volume > 0.02;
audio.hooks.resetMusic = () => music.reset();
