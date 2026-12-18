import { tr } from './i18n';
import { audio } from './audio';

// Musique procédurale adaptative (v3.1). Deux pistes jouent en permanence, calées sur leur propre
// horloge — une piste calme (exploration, tension) et une piste énergique (combat, intense, boss).
// Cinq niveaux d'intensité : 0 calme · 1 tension · 2 combat · 3 intense · 4 boss (3 phases).
// Chaque niveau règle le volume de cinq couches (nappe, basse, batterie, arpège, lead) et la
// densité des motifs (ghost notes, breaks, fills, basse mobile, arpèges remplis, lead qui évolue
// toutes les 4 mesures). Les changements de niveau sont quantifiés sur la mesure (sur le temps
// pour les montées urgentes), annoncés par un riser et soulignés par une cymbale / un impact.
// Stingers : mort de boss (silence + accord), fin de vague / de combat, mort du joueur ; PV bas :
// filtre global et battement de cœur. Tout est synthétisé, sans fichier audio.
// La piste de combat est transposée dans la tonalité de la piste calme. Le joueur peut choisir
// chacune des deux dans le menu pause. Effets par piste : pompage sur la grosse caisse, délai, réverbération.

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
    id: 'kessler', name: tr('Nuit de Kessler'), genre: 'darksynth', bpm: 112, root: 45, scale: MINOR, prog: [0, 5, 3, 6],
    bass: [0, 0, 7, 0, 0, 0, 7, 0, 0, 0, 7, 0, 0, 7, 0, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.55,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1],
    arp: [0, 4, 7, 4, 0, 4, 7, 9, 0, 4, 7, 4, 2, 4, 7, 11], arpWave: 'square',
    lead: [7, _, _, 6, 4, _, 2, _, 4, _, _, _, _, _, _, _, 7, _, _, 9, 11, _, 9, _, 7, _, 6, _, 4, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1400, pump: 0.75, delay: 0.25, reverb: 0.35,
  },
  neon: {
    id: 'neon', name: tr('Néon liquide'), genre: 'cyberwave', bpm: 102, root: 50, scale: DORIAN, prog: [0, 3, 5, 4],
    bass: [0, _, _, 0, _, _, 4, _, 0, _, _, 0, _, 5, _, 4], bassOct: -1, bassWave: 'square', bassDrive: 0.2,
    kick: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], clap: true,
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1],
    arp: [0, 7, 4, 9, 7, 11, 9, 14, 0, 7, 4, 9, 7, 11, 9, 7], arpWave: 'triangle',
    lead: [9, _, 7, _, 4, _, _, _, 2, _, 4, _, 7, _, _, _, 9, _, 11, _, 14, _, 11, _, 9, _, _, _, 7, _, _, _], leadWave: 'square',
    padWave: 'sawtooth', padBright: 2200, pump: 0.5, delay: 0.45, reverb: 0.5,
  },
  hotes: {
    id: 'hotes', name: tr('Les hôtes'), genre: 'darkwave', bpm: 92, root: 40, scale: PHRYG, prog: [0, 1, 0, 6],
    bass: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.35,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], half: true,
    arp: [0, _, 3, _, 7, _, 3, _, 1, _, 3, _, 7, _, 8, _], arpWave: 'sine',
    lead: [7, _, _, _, 8, _, _, _, 7, _, 5, _, 3, _, _, _, 1, _, _, _, 0, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 800, pump: 0.3, delay: 0.35, reverb: 0.7,
  },
  orbite: {
    id: 'orbite', name: tr('Orbite basse'), genre: tr('synthwave noire'), bpm: 84, root: 47, scale: MINOR, prog: [0, 5, 2, 6],
    bass: [0, _, _, _, 0, _, 0, _, 0, _, _, _, 0, _, 4, _], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.15,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    hat: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0], half: true,
    arp: [0, 4, 7, 11, 14, 11, 7, 4, 0, 4, 7, 11, 14, 11, 7, 4], arpWave: 'triangle',
    lead: [11, _, _, _, 9, _, 7, _, 9, _, _, _, _, _, _, _, 7, _, _, _, 6, _, 4, _, 2, _, _, _, _, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1800, pump: 0.45, delay: 0.5, reverb: 0.65,
  },
  derive: {
    id: 'derive', name: tr('Dérive'), genre: tr('darksynth industriel'), bpm: 122, root: 38, scale: PHRYG, prog: [0, 0, 1, 6],
    bass: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 3, 1, 0], bassOct: 0, bassWave: 'sawtooth', bassDrive: 0.9,
    kick: [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1],
    arp: [0, _, 1, _, 0, _, 7, _, 0, _, 1, _, 8, _, 7, _], arpWave: 'square',
    lead: [7, 8, 7, _, 5, _, 3, _, 1, _, _, _, 0, _, _, _, 7, 8, 10, _, 8, _, 7, _, 5, _, 3, _, 1, _, _, _], leadWave: 'square',
    padWave: 'square', padBright: 900, pump: 0.8, delay: 0.2, reverb: 0.3,
  },
  course: {
    id: 'course', name: tr('Course contre l\'hôte'), genre: 'cyberpunk', bpm: 132, root: 45, scale: HARM, prog: [0, 5, 3, 4],
    bass: [0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 0, 7, 4, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.7,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 2],
    arp: [0, 2, 4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 11, 7, 4, 2], arpWave: 'square',
    lead: [7, _, 9, _, 11, _, 9, 7, 6, _, 4, _, 6, _, 7, _, 11, _, 14, _, 13, _, 11, _, 9, _, 7, _, 6, _, 4, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 2600, pump: 0.85, delay: 0.3, reverb: 0.4,
  },
  veille: {
    id: 'veille', name: tr('Veille'), genre: 'ambient', bpm: 76, root: 45, scale: DORIAN, prog: [0, 3, 0, 5],
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], bassOct: -1, bassWave: 'triangle', bassDrive: 0,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], half: true,
    arp: [0, _, _, 7, _, _, 9, _, _, _, 4, _, _, 11, _, _], arpWave: 'sine',
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 1300, pump: 0, delay: 0.55, reverb: 0.8,
  },
  brume: {
    id: 'brume', name: tr('Brume de rouille'), genre: tr('cyberwave lente'), bpm: 92, root: 43, scale: DORIAN, prog: [0, 4, 3, 1],
    bass: [0, _, _, _, _, _, 0, _, _, _, 4, _, _, _, _, _], bassOct: -1, bassWave: 'square', bassDrive: 0.1,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], half: true,
    arp: [0, 4, 7, 4, 9, 7, 4, 7, 0, 4, 7, 4, 11, 9, 7, 4], arpWave: 'triangle',
    lead: [_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'triangle',
    padWave: 'sawtooth', padBright: 1600, pump: 0.25, delay: 0.5, reverb: 0.6,
  },
  impulsion: {
    id: 'impulsion', name: tr('Impulsion'), genre: 'techno', bpm: 128, root: 45, scale: MINOR, prog: [0, 0, 5, 6],
    bass: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 7], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.6,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], clap: true,
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1],
    arp: [0, 0, 7, 0, 10, 0, 7, 12, 0, 0, 7, 0, 3, 5, 7, 10], arpWave: 'sawtooth',
    lead: [12, _, _, 10, _, _, 7, _, 10, _, _, _, _, _, _, _, 12, _, _, 14, _, _, 15, _, 14, _, 12, _, 10, _, _, _], leadWave: 'square',
    padWave: 'sawtooth', padBright: 1500, pump: 0.85, delay: 0.25, reverb: 0.3,
  },
  surcharge: {
    id: 'surcharge', name: tr('Surcharge'), genre: 'EBM techno', bpm: 124, root: 40, scale: PHRYG, prog: [0, 1, 0, 3],
    bass: [0, 0, 7, 0, 0, 0, 1, 0, 0, 0, 7, 0, 0, 3, 1, 0], bassOct: 0, bassWave: 'sawtooth', bassDrive: 0.85,
    kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hat: [1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 2],
    arp: [7, _, 8, _, 7, _, 5, _, 3, _, 1, _, 0, _, 1, _], arpWave: 'square',
    lead: [7, 8, _, 7, 5, _, 3, _, 1, _, _, _, 0, _, _, _, 7, 8, _, 10, 8, _, 7, _, 5, _, 3, _, 1, _, _, _], leadWave: 'sawtooth',
    padWave: 'square', padBright: 1000, pump: 0.8, delay: 0.2, reverb: 0.3,
  },
  reverberes: {
    id: 'reverberes', name: tr('Réverbères pour personne'), genre: tr('ambient sacré'), bpm: 64, root: 47, scale: PHRYG, prog: [0, 1, 0, 6],
    bass: [0, _, _, _, _, _, _, _, 4, _, _, _, _, _, _, _], bassOct: -2, bassWave: 'sine', bassDrive: 0.05,
    kick: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], half: true,
    arp: [0, _, _, _, 7, _, _, _, 11, _, _, _, 7, _, 4, _], arpWave: 'triangle',
    lead: [_, _, _, _, 4, _, _, _, 3, _, _, _, 1, _, _, _, _, _, _, _, 0, _, _, _, _, _, _, _, _, _, _, _], leadWave: 'sine',
    padWave: 'triangle', padBright: 900, pump: 0, delay: 0.55, reverb: 0.9,
  },
  soixantequatre: {
    id: 'soixantequatre', name: tr('Soixante-quatre impulsions'), genre: tr('darksynth rituel'), bpm: 118, root: 47, scale: HARM, prog: [0, 5, 1, 4],
    bass: [0, _, 0, 0, _, 0, 0, _, 0, _, 0, 0, _, 1, 0, _], bassOct: -1, bassWave: 'sawtooth', bassDrive: 0.6,
    kick: [1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0], snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 2],
    arp: [0, 7, 11, 7, 0, 7, 11, 14, 0, 7, 11, 7, 1, 7, 11, 13], arpWave: 'square',
    lead: [11, _, _, _, 10, _, 8, _, 7, _, _, _, _, _, 8, _, 11, _, _, 13, 14, _, 13, _, 11, _, 10, _, 8, _, _, _], leadWave: 'sawtooth',
    padWave: 'sawtooth', padBright: 1600, pump: 0.6, delay: 0.3, reverb: 0.5,
  },
  menu: {
    id: 'menu', name: tr('Réimpression'), genre: 'ambient darksynth', bpm: 70, root: 50, scale: MINOR, prog: [0, 5, 3, 4],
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

/** Hasard déterministe 0..1 : les variations de motif sont reproductibles pour une même piste et un même graine. */
function hz(a: number, b: number, c = 0) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 2147483629)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const strHash = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h;
};

type LayerName = 'pad' | 'bass' | 'drums' | 'arp' | 'lead';

// ------------------------------------------------------------------------------------------------
// Niveaux d'intensité
//   0 calme · 1 tension · 2 combat · 3 intense · 4 boss (phase 0, 1 à 65 %, 2 à 32 %)
// Chaque niveau règle le volume de chaque couche (stem) : nappe, basse, batterie, arpège, lead.

export const LEVEL_NAMES = ['calme', 'tension', 'combat', 'intense', 'boss'];
type Stems = [number, number, number, number, number];
const STEMS: Stems[] = [
  [0.5, 0.3, 0.22, 0.15, 0.1], // calme
  [0.42, 0.42, 0.4, 0.24, 0.2], // tension (piste calme, pulsation et arpèges plus denses)
  [0.32, 0.46, 0.62, 0.2, 0], // combat (piste de combat : batterie, basse, arpège)
  [0.3, 0.5, 0.7, 0.27, 0.16], // intense (+ lead, ghost notes, charleston en doubles-croches)
  [0.3, 0.54, 0.76, 0.3, 0.24], // boss
];
/** Tempo de la piste de combat : le boss accélère à chaque phase. */
const TEMPO = [1, 1, 1, 1, 1];
const BOSS_TEMPO = [1, 1.035, 1.07];
/** Maintien d'un niveau après la disparition de ce qui l'a déclenché (secondes). */
const HOLD = [0, 3.5, 4.5, 7, 0];

/** Caractère de chaque zone : swing, ghost notes, densité des fills, basse mobile, boucle de lead. */
interface Flavor {
  swing: number; // retard des doubles-croches impaires, en fraction de pas
  ghost: number; // multiplicateur des ghost notes / kicks supplémentaires
  fill: number; // 1 : petit fill toutes les 4 mesures + grand break toutes les 8 ; 0 : grand break seul
  walk: number; // 0..1 : mobilité de la basse
  arpOct: number; // octave de l'arpège
  stutter: boolean; // roulements de charleston (ruche)
  tempo: number; // multiplicateur de tempo en combat
}
const FLAVOR: Record<Style, Flavor> = {
  menu: { swing: 0, ghost: 0, fill: 0, walk: 0, arpOct: 1, stutter: false, tempo: 1 },
  station: { swing: 0, ghost: 0.9, fill: 1, walk: 0.5, arpOct: 1, stutter: false, tempo: 1 }, // nette, techno métallique
  colonie: { swing: 0.14, ghost: 1.3, fill: 1, walk: 1, arpOct: 1, stutter: false, tempo: 1 }, // organique, groove balancé
  ruche: { swing: 0, ghost: 0.8, fill: 1, walk: 0.7, arpOct: 1, stutter: true, tempo: 1.02 }, // insecte : roulements
  cite: { swing: 0, ghost: 0.7, fill: 0, walk: 0.3, arpOct: 2, stutter: false, tempo: 1 }, // rituel, cloches aiguës
  puits: { swing: 0.06, ghost: 1.1, fill: 1, walk: 0.9, arpOct: 1, stutter: false, tempo: 1.03 }, // lourd, pressant
};

interface Stats {
  kick: number; snare: number; hat: number; bass: number; arp: number; lead: number; pad: number; crash: number;
}
const newStats = (): Stats => ({ kick: 0, snare: 0, hat: 0, bass: 0, arp: 0, lead: 0, pad: 0, crash: 0 });

interface DeckCtl {
  flavor: Flavor;
  stats: Stats;
  lite: boolean;
  seed: number;
  hook: (deck: Deck, step: number, t: number) => void;
}

/** Une piste en lecture continue, avec ses effets ; son volume est piloté de l'extérieur. */
class Deck {
  out: GainNode; // niveau de la piste (fondus)
  filter: BiquadFilterNode; // filtre de transition
  sweep: BiquadFilterNode; // filtre automatisé (montées de 8 mesures)
  private duck: GainNode;
  private duck2: GainNode;
  layers: Record<LayerName, GainNode>;
  step = 0;
  nextT: number;
  private nodes: AudioNode[] = [];
  lvl = 0;
  phase = 0;
  tempo = 1;
  /** Instant jusqu'où la piste joue ses notes (sinon elle ne fait qu'avancer son horloge). */
  audibleUntil = Infinity;
  private sd: number;

  constructor(private ctx: BaseAudioContext, dest: AudioNode, public track: Track, public combat: boolean, public transpose: number, private fx: Fx, level: number, private ctl: DeckCtl) {
    this.sd = strHash(track.id) ^ ctl.seed;
    this.out = ctx.createGain();
    this.out.gain.value = level;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = level > 0.5 ? 18000 : 700;
    this.filter.Q.value = 0.7;
    this.filter.connect(this.out).connect(dest);
    this.sweep = ctx.createBiquadFilter();
    this.sweep.type = 'lowpass';
    this.sweep.frequency.value = 16000;
    this.sweep.Q.value = 0.8;
    this.sweep.connect(this.filter);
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
    dlp.connect(this.sweep);
    const conv = ctx.createConvolver();
    conv.buffer = fx.impulse;
    const reverbIn = ctx.createGain();
    reverbIn.gain.value = tr.reverb * 0.6;
    reverbIn.connect(conv).connect(this.sweep);
    this.duck = ctx.createGain();
    this.duck.connect(this.sweep);
    this.duck2 = ctx.createGain(); // pompage léger de l'arpège et du lead
    this.duck2.connect(this.sweep);
    this.nodes.push(delay, fb, dlp, delayIn, conv, reverbIn, this.duck, this.duck2, this.sweep);
    const mk = (v: number, duck: 0 | 1 | 2, sends: [number, number]) => {
      const g = ctx.createGain();
      g.gain.value = v;
      g.connect(duck === 1 ? this.duck : duck === 2 ? this.duck2 : this.sweep);
      const sd = ctx.createGain();
      sd.gain.value = sends[0];
      g.connect(sd).connect(delayIn);
      const sr = ctx.createGain();
      sr.gain.value = sends[1];
      g.connect(sr).connect(reverbIn);
      this.nodes.push(g, sd, sr);
      return g;
    };
    const st = STEMS[combat ? 2 : 0];
    this.lvl = combat ? 2 : 0;
    this.layers = {
      pad: mk(st[0], 1, [0, combat ? 0.7 : 0.8]),
      bass: mk(st[1], 1, [0, 0]),
      drums: mk(st[2], 0, [0, combat ? 0.2 : 0.35]),
      arp: mk(st[3], 2, [0.8, combat ? 0.4 : 0.5]),
      lead: mk(st[4], 2, [0.6, 0.6]),
    };
    this.nextT = ctx.currentTime + 0.1;
  }

  get level() {
    return this.out.gain.value;
  }

  /** Règle les couches, le tempo et la phase du boss à l'instant `t` (appelé sur la mesure). */
  apply(lvl: number, phase: number, t: number) {
    this.lvl = lvl;
    this.phase = phase;
    const st = STEMS[lvl];
    const names: LayerName[] = ['pad', 'bass', 'drums', 'arp', 'lead'];
    names.forEach((n, i) => {
      const g = this.layers[n].gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(st[i], t, 0.18);
    });
    this.tempo = this.combat ? (lvl >= 4 ? BOSS_TEMPO[phase] ?? 1 : TEMPO[lvl]) * this.ctl.flavor.tempo : 1;
  }

  /** Programme les notes jusqu'à `until` ; une piste muette garde son horloge sans jouer. */
  schedule(until: number) {
    const sixteenth = 60 / this.track.bpm / 4 / this.tempo;
    // après un blocage (onglet en arrière-plan, image très longue), ne pas rattraper les pas
    // manqués d'un coup : des centaines de notes lancées ensemble saturent le moteur audio.
    // On saute les pas perdus en gardant le rythme, puis on reprend à l'heure.
    const lag = this.ctx.currentTime - 0.05 - this.nextT;
    if (lag > 0.25) {
      const skip = Math.ceil(lag / sixteenth);
      this.step += skip;
      this.nextT += skip * sixteenth;
    }
    while (this.nextT < until) {
      if (this.step % 4 === 0) this.ctl.hook(this, this.step, this.nextT);
      if (this.nextT < this.audibleUntil) this.playStep(this.step, this.nextT, sixteenth);
      this.nextT += sixteenth;
      this.step++;
    }
  }

  /** Nombre de pas avant la prochaine limite de mesure (0 si on y est) ou de temps. */
  stepsToBoundary(beat: boolean) {
    const m = beat ? 4 : 16;
    return (m - (this.step % m)) % m;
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

  note(deg: number, octave = 0) {
    const tr = this.track;
    const n = tr.scale.length;
    const o = Math.floor(deg / n);
    const d = ((deg % n) + n) % n;
    return tr.root + this.transpose + tr.scale[d] + 12 * (o + octave);
  }

  private playStep(step: number, t: number, len: number) {
    const ctx = this.ctx;
    const L = this.layers;
    const tr = this.track;
    const fx = this.fx;
    const fl = this.ctl.flavor;
    const S = this.ctl.stats;
    const lite = this.ctl.lite;
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const ph4 = bar % 4;
    const ph8 = bar % 8;
    const block = Math.floor(bar / 4);
    const chord = tr.prog[bar % tr.prog.length];
    const fight = this.combat;
    const lvl = this.lvl;
    const hi = lvl >= 3;
    const boss = lvl >= 4;
    const bp = this.phase;
    const rnd = (k: number) => hz(this.sd, bar, s * 7 + k);
    const tw = s % 2 === 1 ? t + fl.swing * len : t; // swing des doubles-croches impaires

    // filtre automatisé : s'ouvre sur 6 mesures, se referme sur les deux dernières (break)
    if (s === 0 && (fight ? lvl >= 2 : true)) {
      const sw = this.sweep.frequency;
      const lo = fight ? 1700 : 2400;
      const top = fight ? 17000 : 14000;
      if (ph8 === 0) {
        sw.cancelScheduledValues(t);
        sw.setValueAtTime(lo, t);
        sw.exponentialRampToValueAtTime(top, t + len * 16 * 5);
      } else if (ph8 === 6) {
        sw.cancelScheduledValues(t);
        sw.setValueAtTime(top, t);
        sw.exponentialRampToValueAtTime(lo * (hi ? 0.9 : 1.3), t + len * 16 * 2);
      }
    }

    // nappe : accord tenu sur la mesure, filtre qui respire
    if (s === 0) {
      for (const [k, deg] of [chord, chord + 2, chord + 4, chord + 6].entries()) {
        if (k === 3 && tr.id !== 'neon' && tr.id !== 'orbite' && tr.id !== 'veille') continue;
        const f = mtof(this.note(deg, 0));
        for (const det of lite ? [0] : [-9, 8]) {
          const o = ctx.createOscillator();
          o.type = tr.padWave;
          o.frequency.value = f;
          o.detune.value = det + k * 2;
          const fl2 = ctx.createBiquadFilter();
          fl2.type = 'lowpass';
          fl2.Q.value = 2;
          fl2.frequency.setValueAtTime(tr.padBright * 0.3, t);
          fl2.frequency.linearRampToValueAtTime(tr.padBright, t + len * 8);
          fl2.frequency.linearRampToValueAtTime(tr.padBright * 0.3, t + len * 16);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(lite ? 0.06 : 0.042, t + len * 3);
          g.gain.linearRampToValueAtTime(0.0001, t + len * 16.5);
          o.connect(fl2).connect(g).connect(L.pad);
          o.start(t);
          o.stop(t + len * 17);
        }
        S.pad++;
      }
      // tension : bourdon dissonant (seconde mineure sous la tonique) une mesure sur quatre
      if (!fight && lvl === 1 && ph4 === 0) {
        pluck(ctx, mtof(this.note(0, -2) + 1), t, len * 28, L.pad, 'sawtooth', 0.1);
        S.pad++;
      }
    }

    // --- basse : mobile selon la mesure
    let b = tr.bass[s];
    let boct = tr.bassOct;
    let blen = len * (fight ? 1.6 : 3.5);
    let bvel = 1;
    let playBass = b !== null && (fight || s % 4 === 0);
    if (fight) {
      if (b === null && hi && s % 2 === 0 && rnd(1) < 0.5 + fl.walk * 0.4) {
        b = 0; // pulsation en croches
        bvel = 0.6;
        blen = len * 1.1;
        playBass = true;
      }
      if (ph4 === 3 && s >= 12 && s % 2 === 0 && b === null && rnd(2) < 0.35 + fl.walk * 0.4) {
        b = [2, 4, 3, 1][(s >> 1) & 3]; // note de passage
        bvel = 0.8;
        playBass = true;
      }
      if (ph8 === 5 && playBass && s % 8 === 6) boct += 1; // saut d'octave
      if (ph8 === 3 && s === 8 && fl.walk > 0.6 && playBass) b = (b ?? 0) + 4; // la basse monte d'une quinte
      if (boss && bp >= 1 && b === null && s % 2 === 1 && rnd(3) < 0.35) {
        b = 0;
        bvel = 0.5;
        blen = len;
        playBass = true;
      }
    } else if (lvl >= 1) {
      // tension : croches sourdes sous la nappe
      if (s % 2 === 0) {
        if (b === null) b = 0;
        playBass = true;
        blen = len * 1.5;
        bvel = s % 4 === 0 ? 0.8 : 0.5;
      }
    }
    if (playBass && b !== null) {
      bassNote(ctx, fx, tr, mtof(this.note(chord + b, boct)), t, blen, L.bass, bvel);
      S.bass++;
    }

    // --- batterie
    const half = tr.half && !fight;
    const fillSmall = fight && lvl >= 2 && ph4 === 3 && s >= 12 && fl.fill >= 1 && ph8 !== 7;
    const fillBig = fight && lvl >= 2 && ph8 === 7 && s >= 8;
    const inFill = fillSmall || fillBig;
    let kickOn: number | boolean = tr.kick[s] && (fight || s % 8 === 0);
    let kv = 1;
    if (!fight && lvl >= 1 && s % 4 === 0) {
      kickOn = 1; // tension : pulsation de cœur sur chaque temps
      kv = s % 8 === 0 ? 0.8 : 0.5;
    }
    if (fight && !kickOn && lvl >= 3 && ph4 !== 0 && (s === 7 || s === 10 || s === 14 || s === 15) && rnd(4) < 0.2 * (lvl - 2) * fl.ghost * (bp >= 1 ? 1.5 : 1)) {
      kickOn = 1;
      kv = 0.75;
    }
    if (fillBig && s >= 14) kickOn = 0; // le break respire avant le temps fort
    if (kickOn) {
      kick(ctx, fx, t, L.drums, kv);
      S.kick++;
      this.pump(t, len, kv);
    }
    if (fight && tr.snare[s] && !(half && s < 8) && !inFill) {
      (tr.clap ? clap(ctx, fx, t, L.drums) : snare(ctx, fx, t, L.drums, 1));
      S.snare++;
    } else if (fight && inFill) {
      // roulement : de plus en plus fort, doublé sur la fin du grand break
      const from = fillBig ? 8 : 12;
      const v = 0.3 + 0.6 * ((s - from) / (16 - from));
      snare(ctx, fx, t, L.drums, v);
      S.snare++;
      if (fillBig && s >= 12) {
        snare(ctx, fx, t + len / 2, L.drums, v * 0.8);
        S.snare++;
      }
    } else if (fight && !tr.snare[s] && lvl >= 2 && s % 4 !== 0) {
      // ghost notes : petites caisses claires entre les temps
      const gp = (lvl >= 4 ? 0.38 : lvl >= 3 ? 0.3 : 0.07) * fl.ghost;
      if (rnd(5) < gp && !(s > 12 && ph4 === 3)) {
        snare(ctx, fx, tw, L.drums, 0.22 + rnd(6) * 0.12);
        S.snare++;
      }
    }
    if (boss && bp >= 2 && s % 4 === 2 && !inFill && !tr.snare[s]) {
      snare(ctx, fx, t, L.drums, 0.5); // galop de la phase finale
      S.snare++;
    }
    // charleston
    if (tr.hat[s] && (fight || s % 2 === 0) && !(fillBig && s >= 12)) {
      hat(ctx, fx, tw, L.drums, tr.hat[s] === 2 ? 0.1 : 0.05, tr.hat[s] === 2);
      S.hat++;
    } else if (!fight && lvl >= 1 && s % 2 === 0) {
      hat(ctx, fx, t, L.drums, s % 4 === 2 ? 0.05 : 0.03, s % 4 === 2);
      S.hat++;
    } else if (fight && hi && !tr.hat[s] && !lite && !(fillBig && s >= 12) && rnd(7) < 0.7) {
      hat(ctx, fx, tw, L.drums, 0.024, false); // ghost hats en doubles-croches
      S.hat++;
    }
    if (fight && boss && s % 2 === 1 && !tr.hat[s]) {
      hat(ctx, fx, tw, L.drums, 0.035, false);
      S.hat++;
    }
    if (fight && fl.stutter && lvl >= 3 && ph4 === 3 && s >= 12 && !lite) {
      hat(ctx, fx, t + len / 2, L.drums, 0.03, false); // roulement d'insecte
      S.hat++;
    }
    // temps fort après un break ou toutes les 8 mesures : cymbale
    if (fight && lvl >= 2 && s === 0 && ph8 === 0 && bar > 0) {
      crash(ctx, fx, t, L.drums, hi ? 0.2 : 0.13);
      S.crash++;
    }

    // --- arpège : varie selon la mesure
    let a = tr.arp[s];
    let aoct = fl.arpOct;
    if (ph8 === 7 && fight) a = tr.arp[15 - s]; // lecture à l'envers avant le break
    if (ph4 >= 2 && s >= 8 && a !== null) aoct += 1; // seconde moitié plus haute
    if (a === null && (hi || (!fight && lvl >= 1)) && !lite && (s % 2 === 1 || hi) && rnd(8) < (hi ? 0.62 : 0.4)) {
      const alt = tr.arp[(s + 8) % 16];
      if (alt !== null) a = alt; // doubles-croches : l'arpège se remplit
    }
    if (a !== null) {
      pluck(ctx, mtof(this.note(chord + a, aoct)), tw, len * (fight ? 1.6 : 2.4), L.arp, tr.arpWave, 0.22);
      S.arp++;
    }
    // --- lead : motif de 2 mesures qui évolue toutes les 4 mesures
    const phrase = block % 4;
    const leadOn = fight ? boss || (lvl === 3 && phrase !== 0) : lvl >= 1 ? phrase % 2 === 1 : phrase === 3;
    if (leadOn) {
      const ld = tr.lead[(bar % 2) * 16 + s];
      if (ld !== null) {
        let d = ld;
        if (phrase === 1 && bar % 2 === 1) d += 2; // réponse une tierce plus haut
        else if (phrase === 2 && s >= 8) d += 7; // fin de phrase à l'octave
        else if (phrase === 3 && s % 4 === 0) d -= 2; // chute
        const lv = fight ? (boss ? 1 : 0.8) : lvl >= 1 ? 0.9 : 0.7;
        leadNote(ctx, mtof(this.note(chord + d, 1)), t, len * 2.6, L.lead, tr.leadWave, lv, !lite);
        S.lead++;
        if (boss && bp >= 2 && s % 4 === 0 && !lite) {
          leadNote(ctx, mtof(this.note(chord + d + 7, 1)), t, len * 2, L.lead, tr.leadWave, 0.5, false); // octave doublée
          S.lead++;
        }
      }
    }
  }

  /** Compression « pompée » : la nappe et la basse s'effacent à chaque grosse caisse. */
  private pump(t: number, len: number, v: number) {
    let depth = this.track.pump * (this.combat ? 1 : this.lvl >= 1 ? 0.7 : 0.5) * v;
    if (this.lvl >= 3) depth = Math.min(1, depth * 1.12);
    if (depth <= 0) return;
    this.duck.gain.cancelScheduledValues(t);
    this.duck.gain.setValueAtTime(1 - depth * 0.85, t);
    this.duck.gain.linearRampToValueAtTime(1, t + len * 3.2);
    if (this.lvl >= 2 || this.lvl === 1) {
      this.duck2.gain.cancelScheduledValues(t);
      this.duck2.gain.setValueAtTime(1 - depth * 0.35, t);
      this.duck2.gain.linearRampToValueAtTime(1, t + len * 2.4);
    }
  }
}

interface Fx {
  noise: AudioBuffer;
  shaper: Float32Array;
  impulse: AudioBuffer;
}

/** Ce que le jeu transmet à la musique à chaque image (voir `feed`). */
export interface MusicFeed {
  seen: number; // ennemis éveillés avec ligne de vue, à moins de 26 m
  alert: number; // ennemis éveillés à moins de 45 m (même sans ligne de vue)
  near: number; // ennemis endormis à moins de 16 m
  elites: number; // élites ou ennemis lourds éveillés à proximité
  hp: number; // PV du joueur, 0..1
  boss: boolean; // un boss éveillé est en vie
  bossPhase: number; // 0, 1 (65 %), 2 (32 %)
  dt: number;
}

type Pending = { lvl: number; phase: number; side: 'calm' | 'fight'; urgent: boolean; t0: number };

export class Music {
  private ctx: BaseAudioContext | null = null;
  private offline = false;
  private tOff = 0;
  private bus: GainNode | null = null;
  private tone: BiquadFilterNode | null = null; // filtre global (PV bas, mort)
  private cut: GainNode | null = null; // coupure dramatique
  private gOut: GainNode | null = null; // gestes (montées, impacts, stingers) : hors fondus des pistes
  private calm: Deck | null = null;
  private fight: Deck | null = null;
  private fx: Fx | null = null;
  private timer: number | null = null;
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

  // --- état adaptatif
  /** Niveau réellement joué (0 calme … 4 boss) et phase du boss. */
  level = 0;
  phase = 0;
  /** Niveau voulu (détecté ou forcé). */
  want = 0;
  wantPhase = 0;
  /** Niveau imposé par l'atelier de test (null = automatique). */
  forced: { lvl: number; phase: number } | null = null;
  private pend: Pending | null = null;
  private det = 0; // niveau détecté avec maintien
  private holdT = 0;
  private capUntil = 0; // plafond de niveau après un stinger
  private prevBoss = false;
  private combatStart = 0;
  private lowHp = 0;
  private hbT = 0;
  private toneSet = 20000;
  private deadCut = false;
  stats = newStats();
  private flavor: Flavor = FLAVOR.menu;
  private lite = false;
  lastFeed: MusicFeed | null = null;

  setVolume(v: number) {
    this.volume = v;
    if (this.bus && this.ctx && !this.offline) this.bus.gain.setTargetAtTime(v * 0.55 * this.voiceDuckK, this.ctx.currentTime, 0.1);
  }

  /** Atténuation pendant qu'une voix parle (core/voice.ts). */
  private voiceDuckK = 1;
  voiceDuck(on: boolean) {
    this.voiceDuckK = on ? 0.45 : 1;
    if (this.bus && this.ctx && !this.offline) this.bus.gain.setTargetAtTime(this.volume * 0.55 * this.voiceDuckK, this.ctx.currentTime, on ? 0.15 : 0.6);
  }

  private now() {
    return this.offline ? this.tOff : this.ctx ? this.ctx.currentTime : 0;
  }

  /** Ancienne interface : 0 exploration, 1 combat, 2 boss. */
  setIntensity(i: number) {
    this.setWant(i >= 2 ? 4 : i >= 1 ? 2 : 0, 0);
  }

  /** Force un niveau d'intensité (atelier de test) ; `null` rend la main au jeu. */
  force(lvl: number | null, phase = 0) {
    this.forced = lvl === null ? null : { lvl, phase };
    if (lvl !== null) this.setWant(lvl, phase);
  }

  /**
   * Analyse de la situation, appelée à chaque image par le jeu : détecte le niveau (calme, tension,
   * combat, intense, boss), garde un niveau un moment après la fin de la menace (maintien), puis
   * demande le changement ; il est appliqué sur la prochaine mesure.
   */
  feed(f: MusicFeed) {
    this.lastFeed = f;
    if (!this.ctx) return; // pas encore de contexte audio (avant le premier clic, son coupé) : sans effet
    const dt = Math.min(0.25, f.dt);
    // fin de boss : coupure dramatique
    if (this.prevBoss && !f.boss && this.level >= 4 && this.timer !== null) this.stinger('boss');
    this.prevBoss = f.boss;
    this.lowHp = f.hp < 0.3 ? Math.min(1, 1 - f.hp / 0.3 + 0.15) : 0;
    let d = 0;
    if (f.boss) d = 4;
    else if (f.seen >= 5 || (f.seen >= 3 && f.hp < 0.4) || (f.elites >= 2 && f.seen >= 2) || f.alert >= 9) d = 3;
    else if (f.seen >= 1 || f.alert >= 3) d = 2;
    else if (f.alert >= 1 || f.near >= 1) d = 1;
    if (d >= this.det) {
      this.det = d;
      this.holdT = HOLD[d];
    } else {
      this.holdT -= dt;
      if (this.holdT <= 0) {
        this.det = Math.max(d, this.det - 1);
        this.holdT = HOLD[this.det];
      }
    }
    if (this.forced) {
      this.setWant(this.forced.lvl, this.forced.phase);
      return;
    }
    let lvl = this.det;
    if (this.now() < this.capUntil) lvl = Math.min(lvl, 1);
    this.setWant(lvl, f.boss ? f.bossPhase : 0);
  }

  /** Demande un niveau ; le changement est appliqué sur la prochaine mesure de la piste concernée. */
  private setWant(lvl: number, phase: number) {
    if (!this.calm && !this.fight) {
      this.want = lvl;
      this.wantPhase = phase;
      return;
    }
    if (!this.fight) lvl = Math.min(lvl, this.style === 'menu' ? 0 : 1);
    if (lvl !== 4) phase = 0;
    this.want = lvl;
    this.wantPhase = phase;
    if (lvl === this.level && phase === this.phase) {
      this.pend = null;
      return;
    }
    if (this.pend && this.pend.lvl === lvl && this.pend.phase === phase) return;
    const side = lvl >= 2 ? 'fight' : 'calm';
    const from = this.level;
    const urgent = (lvl === 4 && from < 4) || (lvl >= 3 && from <= 1) || (lvl === 4 && phase !== this.phase);
    const hadPend = !!this.pend;
    this.pend = { lvl, phase, side, urgent, t0: this.now() };
    if (hadPend || !this.ctx) return;
    // montée annoncée : « riser » jusqu'à la limite de mesure, roulement de caisse claire sur la fin
    if (lvl > from && this.gOut && this.fx) {
      const deck = side === 'fight' ? this.fight : this.calm;
      if (!deck) return;
      const six = 60 / deck.track.bpm / 4 / deck.tempo;
      const eta = deck.nextT + deck.stepsToBoundary(urgent ? true : false) * six - this.now();
      if (eta > 0.45 && eta < 4) riser(this.ctx, this.fx, this.now() + 0.02, eta - 0.02, this.gOut, lvl >= 3);
    }
  }

  /** Changement de niveau à l'instant `t` : fondu croisé des pistes, couches, tempo, gestes. */
  private commit(to: number, phase: number, t: number) {
    const ctx = this.ctx;
    if (!ctx || !this.gOut || !this.fx) return;
    const from = this.level;
    const toFight = to >= 2 && !!this.fight;
    const fromFight = from >= 2;
    const c = this.calm;
    const f = this.fight;
    if (toFight && !fromFight) {
      if (c) {
        c.audibleUntil = t + 3.5;
        c.out.gain.cancelScheduledValues(t);
        c.out.gain.setTargetAtTime(0, t, 0.5);
        c.filter.frequency.cancelScheduledValues(t);
        c.filter.frequency.setTargetAtTime(600, t, 0.4);
      }
      if (f) {
        f.audibleUntil = Infinity;
        f.out.gain.cancelScheduledValues(t);
        f.out.gain.setTargetAtTime(1, t, 0.08);
        f.filter.frequency.cancelScheduledValues(t);
        f.filter.frequency.setValueAtTime(1600, t);
        f.filter.frequency.setTargetAtTime(18000, t, 0.35);
        this.combatStart = t;
      }
    } else if (!toFight && fromFight) {
      if (c) {
        c.audibleUntil = Infinity;
        c.out.gain.cancelScheduledValues(t);
        c.out.gain.setTargetAtTime(1, t, 0.6);
        c.filter.frequency.cancelScheduledValues(t);
        c.filter.frequency.setValueAtTime(900, t);
        c.filter.frequency.setTargetAtTime(18000, t, 0.9);
      }
      if (f) {
        f.audibleUntil = t + 4.5;
        f.out.gain.cancelScheduledValues(t);
        f.out.gain.setTargetAtTime(0, t, 1.0);
        f.filter.frequency.cancelScheduledValues(t);
        f.filter.frequency.setTargetAtTime(700, t, 1.0);
      }
    }
    const dest = toFight ? f : c;
    dest?.apply(toFight ? to : Math.min(to, 1), phase, t);
    // gestes
    if (to > from || phase > this.phase) {
      crash(ctx, this.fx, t, this.gOut, to >= 4 ? 0.34 : to >= 3 ? 0.26 : 0.2);
      this.stats.crash++;
      if (to >= 4 && (from < 4 || phase > this.phase)) boom(ctx, t, this.gOut, 0.7 + phase * 0.1);
      else if (to >= 3) boom(ctx, t, this.gOut, 0.45);
    } else if (from >= 2 && to <= 1 && t - this.combatStart > 5 && !this.deadCut) {
      this.flourish(t); // fin de combat : petit accent mélodique
    }
    this.level = to;
    this.phase = phase;
    this.pend = null;
  }

  /** Appelé par chaque piste à chaque temps : applique le changement en attente sur la limite voulue. */
  private onStep(deck: Deck, step: number, t: number) {
    const p = this.pend;
    if (!p) return;
    if ((deck.combat ? 'fight' : 'calm') !== p.side) return;
    const bar = step % 16 === 0;
    if (bar || (p.urgent && step % 4 === 0)) this.commit(p.lvl, p.phase, t);
  }

  /** Petite phrase ascendante dans la tonalité de la piste calme (accent de fin de vague / de combat). */
  private flourish(t: number) {
    const d = this.calm ?? this.fight;
    if (!d || !this.ctx || !this.gOut) return;
    const idx = [0, 2, 4, 7, 9];
    idx.forEach((deg, k) => pluck(this.ctx!, mtof(d.note(deg, 1)), t + k * 0.09, 1.6, this.gOut!, 'triangle', 0.16));
    this.stats.arp += idx.length;
  }

  /**
   * Coupures dramatiques : `boss` (mort d'un boss : silence, impact, accord de soulagement),
   * `wave` (fin de vague : cymbale et petite phrase), `death` (le son s'étouffe).
   */
  stinger(kind: 'boss' | 'wave' | 'death') {
    const ctx = this.ctx;
    if (!ctx || !this.gOut || !this.fx || !this.cut || this.timer === null) return;
    const t = this.now() + 0.03;
    if (kind === 'wave') {
      crash(ctx, this.fx, t, this.gOut, 0.25);
      this.flourish(t + 0.05);
      return;
    }
    if (kind === 'death') {
      if (this.deadCut) return;
      this.deadCut = true;
      boom(ctx, t, this.gOut, 0.9);
      this.cut.gain.cancelScheduledValues(t);
      this.cut.gain.setTargetAtTime(0.0, t + 0.15, 0.7);
      return;
    }
    // mort d'un boss
    this.cut.gain.cancelScheduledValues(t);
    this.cut.gain.setTargetAtTime(0.05, t, 0.025);
    this.cut.gain.setTargetAtTime(1, t + 1.7, 0.6);
    boom(ctx, t, this.gOut, 1);
    crash(ctx, this.fx, t, this.gOut, 0.4);
    this.capUntil = t + 7;
    this.combatStart = t;
    this.det = 0;
    this.holdT = 0;
    // retour immédiat au calme, pendant le silence
    this.commit(0, 0, t + 0.05);
    const d = this.calm;
    if (d) {
      [0, 2, 4, 7].forEach((deg, k) => pluck(ctx, mtof(d.note(deg, k === 3 ? 1 : 0)), t + 1.75, 4.5, this.gOut!, 'triangle', 0.17));
      this.stats.pad += 4;
    }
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
    this.ctx = ctx;
    this.begin(out, style, seed, boss);
    if (this.timer === null) this.timer = window.setInterval(() => this.schedule(), 25);
  }

  /** Construit la chaîne (bus → filtre global → coupure) et charge les pistes. */
  private begin(out: AudioNode, style: Style, seed: number, boss: boolean) {
    const ctx = this.ctx!;
    this.style = style;
    this.seed = seed;
    this.boss = boss;
    this.flavor = FLAVOR[style];
    this.lite = !this.offline && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
    this.prevBoss = false;
    this.pend = null;
    this.level = 0;
    this.phase = 0;
    this.want = 0;
    this.det = 0;
    this.holdT = 0;
    this.capUntil = 0;
    this.deadCut = false;
    if (!this.bus) {
      this.bus = ctx.createGain();
      this.bus.gain.value = 0;
      if (this.offline) this.bus.gain.value = this.volume * 0.55;
      else this.bus.gain.setTargetAtTime(this.volume * 0.55, ctx.currentTime, 1.2);
      this.tone = ctx.createBiquadFilter();
      this.tone.type = 'lowpass';
      this.tone.frequency.value = 20000;
      this.tone.Q.value = 0.5;
      this.toneSet = 20000;
      this.cut = ctx.createGain();
      this.gOut = ctx.createGain();
      this.cut.connect(this.tone);
      this.gOut.connect(this.tone);
      this.tone.connect(this.bus).connect(out);
    }
    if (!this.fx) this.fx = makeFx(ctx);
    this.cut!.gain.cancelScheduledValues(0);
    this.cut!.gain.value = 1;
    this.load(false);
  }

  private pick(kind: 'calm' | 'combat') {
    const ch = this.choice[kind];
    if (this.style !== 'menu' && ch !== 'auto' && TRACKS[ch]) return ch;
    if (kind === 'combat' && this.boss && this.style !== 'menu') return 'course';
    const pool = POOLS[this.style][kind];
    return pool.length ? pool[Math.abs(this.seed) % pool.length] : '';
  }

  private deckCtl(): DeckCtl {
    return { flavor: this.flavor, stats: this.stats, lite: this.lite, seed: this.seed, hook: (d, s, t) => this.onStep(d, s, t) };
  }

  /** (Re)charge les deux pistes ; une piste inchangée continue sans coupure. */
  private load(quick: boolean) {
    const ctx = this.ctx!;
    const dest = this.cut!;
    const inFight = this.level >= 2;
    const calmId = this.pick('calm');
    const fightId = this.pick('combat');
    if (calmId !== this.calmId || !this.calm) {
      this.calm?.dispose(quick ? 1.5 : 2.5);
      this.calm = calmId ? new Deck(ctx, dest, TRACKS[calmId], false, 0, this.fx!, inFight ? 0 : 1, this.deckCtl()) : null;
      if (this.calm && !inFight) {
        if (!this.offline) {
          this.calm.out.gain.value = 0;
          this.calm.out.gain.setTargetAtTime(1, ctx.currentTime, quick ? 0.4 : 0.9);
        }
        this.calm.apply(Math.min(this.level, 1), 0, ctx.currentTime);
      } else if (this.calm) this.calm.audibleUntil = Infinity;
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
        this.fight = new Deck(ctx, dest, TRACKS[fightId], true, d, this.fx!, 0, this.deckCtl());
        this.fight.audibleUntil = -1;
        if (inFight) {
          this.fight.out.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
          this.fight.audibleUntil = Infinity;
          this.fight.apply(this.level, this.phase, ctx.currentTime);
        }
        // les deux horloges démarrent ensemble : temps forts alignés au premier passage
        if (this.calm) this.fight.nextT = Math.max(this.fight.nextT, this.calm.nextT);
      }
      this.combatId = fightId;
    }
    if (!this.fight && this.level >= 2) {
      this.level = 0;
      this.calm?.apply(0, 0, ctx.currentTime);
    }
    this.current = [this.calm ? tr('Exploration : {piste}', { piste: trackLabel(this.calmId) }) : '', this.fight ? tr('Combat : {piste}', { piste: trackLabel(this.combatId) }) : ''].filter(Boolean).join(' · ');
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
    this.bus = this.tone = this.cut = this.gOut = null;
    this.fx = null;
    this.pend = null;
    this.level = 0;
    this.phase = 0;
    if (was) this.start(this.style, this.seed, this.boss);
  }

  stop() {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.calm?.dispose(1);
    this.fight?.dispose(1);
    this.calm = this.fight = null;
    this.calmId = this.combatId = '';
    const ctx = this.ctx;
    if (this.bus && ctx) {
      const b = this.bus;
      b.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
      setTimeout(() => b.disconnect(), 1500);
    }
    this.bus = this.tone = this.cut = this.gOut = null;
    this.pend = null;
    this.level = 0;
    this.phase = 0;
  }

  /** État lisible pour l'atelier de test. */
  describe() {
    const f = this.lastFeed;
    const nm = (l: number) => LEVEL_NAMES[l] ?? '?';
    const bits = [
      `niveau ${nm(this.level)}${this.level === 4 ? ` (phase ${this.phase + 1})` : ''}`,
      this.pend ? `→ ${nm(this.pend.lvl)} à la mesure` : `voulu ${nm(this.want)}`,
      this.forced ? 'FORCÉ' : 'auto',
      this.lowHp > 0 ? `PV bas ${Math.round(this.lowHp * 100)} %` : '',
      f ? `vus ${f.seen} · alertes ${f.alert} · proches ${f.near} · élites ${f.elites} · PV ${Math.round(f.hp * 100)} %` : '',
      this.calm ? `calme « ${this.calm.track.name} » ${this.calm.track.bpm} bpm` : '',
      this.fight ? `combat « ${this.fight.track.name} » ${Math.round(this.fight.track.bpm * this.fight.tempo)} bpm` : '',
    ];
    return bits.filter(Boolean).join(' · ');
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.tone) return;
    const t = this.now();
    // changement en attente depuis trop longtemps (pistes décalées, onglet en arrière-plan) : sans attendre la mesure
    if (this.pend && t - this.pend.t0 > 3.2) this.commit(this.pend.lvl, this.pend.phase, t + 0.05);
    this.mixState(t);
    this.tick(t);
  }

  private tick(t: number) {
    const until = t + (!this.offline && document.hidden ? 1.3 : 0.12);
    if (this.calm) this.calm.schedule(until);
    if (this.fight) this.fight.schedule(until);
  }

  /** PV bas : filtre global qui se ferme, battement de cœur sous la musique. */
  private mixState(t: number) {
    if (!this.tone || !this.gOut || this.offline) return;
    const f = this.deadCut ? 300 : this.lowHp > 0 ? 3000 - this.lowHp * 1700 : 20000;
    if (Math.abs(f - this.toneSet) > 40) {
      this.toneSet = f;
      this.tone.frequency.setTargetAtTime(f, t, f > 5000 ? 0.6 : 0.4);
    }
    if (this.lowHp > 0 && !this.deadCut && !document.hidden) {
      if (this.hbT < t - 1) this.hbT = t + 0.05;
      while (this.hbT < t + 0.15) {
        thump(this.ctx!, this.hbT, this.gOut, 0.5 * this.lowHp + 0.2);
        thump(this.ctx!, this.hbT + 0.23, this.gOut, 0.32 * this.lowHp + 0.12);
        this.hbT += 1.15 - this.lowHp * 0.45;
      }
    }
  }

  /**
   * Rendu hors ligne (outils de test) : joue une zone selon un scénario `[temps, niveau, phase]`
   * et renvoie l'audio stéréo. Sans effet sur la musique en cours.
   */
  async renderOffline(o: { style: Style; seed?: number; boss?: boolean; seconds: number; script: [number, number, number?][]; sampleRate?: number; calm?: string; combat?: string }) {
    const sr = o.sampleRate ?? 22050;
    const off = new OfflineAudioContext(2, Math.ceil(o.seconds * sr), sr);
    const m = new Music();
    m.offline = true;
    m.ctx = off;
    m.volume = 0.5;
    if (o.calm || o.combat) m.choice = { calm: o.calm ?? 'auto', combat: o.combat ?? 'auto' };
    m.begin(off.destination, o.style, o.seed ?? 0, !!o.boss);
    m.timer = -1;
    const script = [...o.script].sort((a, b) => a[0] - b[0]);
    let k = 0;
    for (let T = 0; T < o.seconds; T += 0.025) {
      m.tOff = T;
      while (k < script.length && script[k][0] <= T) {
        const [, l, ph] = script[k];
        if (l === 9) m.stinger('boss');
        else if (l === 10) m.stinger('wave');
        else m.setWant(l, ph ?? 0);
        k++;
      }
      if (m.pend && T - m.pend.t0 > 3.2) m.commit(m.pend.lvl, m.pend.phase, T + 0.05);
      m.tick(T);
    }
    const buf = await off.startRendering();
    return { sampleRate: sr, left: buf.getChannelData(0), right: buf.getChannelData(1), stats: m.stats, levelAt: m.level };
  }
}

function makeFx(ctx: BaseAudioContext): Fx {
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

function bassNote(ctx: BaseAudioContext, fx: Fx, tr: Track, freq: number, t: number, dur: number, out: AudioNode, vel = 1) {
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
  g.gain.exponentialRampToValueAtTime(0.28 * vel, t + 0.008);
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

function kick(ctx: BaseAudioContext, fx: Fx, t: number, out: AudioNode, vel = 1) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(160, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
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
function snare(ctx: BaseAudioContext, fx: Fx, t: number, out: AudioNode, vel = 1) {
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1900;
  f.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.45 * vel, t);
  g.gain.setValueAtTime(0.32 * vel, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + 0.22);
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  const go = ctx.createGain();
  go.gain.setValueAtTime(0.3 * vel, t);
  go.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  o.connect(go).connect(out);
  o.start(t);
  o.stop(t + 0.12);
}

function clap(ctx: BaseAudioContext, fx: Fx, t: number, out: AudioNode) {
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

function hat(ctx: BaseAudioContext, fx: Fx, t: number, out: AudioNode, v: number, open: boolean) {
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

function pluck(ctx: BaseAudioContext, freq: number, t: number, dur: number, out: AudioNode, wave: Wave, vol = 0.22) {
  const o = ctx.createOscillator();
  o.type = wave;
  o.frequency.value = freq;
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.setValueAtTime(4200, t);
  fl.frequency.exponentialRampToValueAtTime(600, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl).connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function leadNote(ctx: BaseAudioContext, freq: number, t: number, dur: number, out: AudioNode, wave: Wave, vel: number, vibrato: boolean) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.11 * vel, t + 0.02);
  g.gain.setValueAtTime(0.09 * vel, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const fl = ctx.createBiquadFilter();
  fl.type = 'lowpass';
  fl.frequency.value = 3200;
  fl.connect(g).connect(out);
  let lg: GainNode | null = null;
  if (vibrato) {
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.5;
    lg = ctx.createGain();
    lg.gain.value = 9;
    lfo.connect(lg);
    lfo.start(t);
    lfo.stop(t + dur + 0.05);
  }
  for (const det of [-8, 8]) {
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.value = freq;
    o.detune.value = det;
    lg?.connect(o.detune);
    o.connect(fl);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

/** Cymbale / crash : bruit aigu qui s'éteint. */
function crash(ctx: BaseAudioContext, fx: Fx, t: number, out: AudioNode, v: number) {
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
  const f = ctx.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = 5200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  src.connect(f).connect(g).connect(out);
  src.start(t, Math.random() * 0.1);
  src.stop(t + 1.35);
}

/** Impact grave (sub qui tombe) pour les moments forts. */
function boom(ctx: BaseAudioContext, t: number, out: AudioNode, v: number) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(95, t);
  o.frequency.exponentialRampToValueAtTime(28, t + 0.9);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55 * v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 1.35);
}

/** Battement de cœur (PV bas). */
function thump(ctx: BaseAudioContext, t: number, out: AudioNode, v: number) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(70, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.5 * v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.22);
}

/** Montée (riser) : bruit filtré et glissando qui montent jusqu'à `dur`, roulement de caisse claire sur la fin. */
function riser(ctx: BaseAudioContext, fx: Fx, t: number, dur: number, out: AudioNode, roll: boolean) {
  const src = ctx.createBufferSource();
  src.buffer = fx.noise;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.8;
  f.frequency.setValueAtTime(300, t);
  f.frequency.exponentialRampToValueAtTime(9000, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(roll ? 0.2 : 0.13, t + dur);
  g.gain.setValueAtTime(0.0001, t + dur + 0.01);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + dur + 0.05);
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(1400, t + dur);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.035, t + dur);
  og.gain.setValueAtTime(0.0001, t + dur + 0.01);
  const of = ctx.createBiquadFilter();
  of.type = 'lowpass';
  of.frequency.value = 2400;
  o.connect(of).connect(og).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
  if (roll && dur > 0.9) {
    const n = 8;
    for (let k = 0; k < n; k++) snare(ctx, fx, t + dur - 0.55 + k * (0.55 / n) * (1 - k * 0.04), out, 0.25 + 0.5 * (k / n));
  }
}

export const music = new Music();

// liens avec le moteur audio (surveillance de la sortie) : voir core/audio.ts
audio.hooks.musicActive = () => music.active && music.volume > 0.02;
audio.hooks.resetMusic = () => music.reset();
