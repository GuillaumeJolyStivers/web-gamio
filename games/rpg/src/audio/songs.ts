import { arp, bassLine, pads, type SongDef, times, waltzChords } from './sequence';

/**
 * Musiques originales du jeu (compositions écrites pour ce projet).
 * Chaque morceau : tempo, boucle, et des voix en notation compacte (voir sequence.ts).
 * Les accompagnements sont générés à partir des grilles d'accords.
 */

// ------------------------------------------------------------ Titre : « La lanterne lointaine »
const T_CH = 'Dm Bb F C Dm Gm Bb A7 Bb F Gm A Dm Bb Gm A7';
const titre: SongDef = {
  id: 'titre',
  name: 'La lanterne lointaine',
  bpm: 72,
  loop: true,
  parts: [
    {
      inst: 'lead',
      vel: 0.75,
      notes: `A4:6 G4:2 F4:4 E4:4 | D4:8 F4:4 A4:4 | C5:6 A4:2 G4:4 F4:4 | E4:12 G4:4 |
        A4:4 D5:4 C5:4 A4:4 | Bb4:6 A4:2 G4:8 | F4:4 G4:4 A4:4 Bb4:4 | A4:12 C#5:4 |
        D5:6 C5:2 Bb4:4 A4:4 | A4:6 G4:2 F4:8 | G4:4 A4:4 Bb4:4 D5:4 | C#5:8 E5:4 C#5:4 |
        D5:6 E5:2 F5:4 E5:4 | D5:8 C5:4 Bb4:4 | A4:4 Bb4:4 G4:4 E4:4 | A4:16`,
    },
    { inst: 'arp', vel: 0.55, pan: -0.3, notes: arp(T_CH, [0, 2, 1, 2, 3, 2, 1, 2], 2, 4) },
    { inst: 'pad', vel: 0.7, notes: pads(T_CH, 3) },
    { inst: 'bass', vel: 0.7, notes: bassLine(T_CH, 'fifth', 2) },
    { inst: 'bell', vel: 0.35, pan: 0.4, notes: times('r:12 A5:4', 8) + ' ' + times('r:12 D6:4', 8) },
  ],
};

// ------------------------------------------------------------ Village : « Vieille-Mèche » (valse)
const V_CH = 'G D Em C G Am D D7 C G Am Em C D G G';
const village: SongDef = {
  id: 'village',
  name: 'Vieille-Mèche',
  bpm: 112,
  loop: true,
  parts: [
    {
      inst: 'lead2',
      vel: 0.8,
      notes: `D5:4 B4:2 C5:2 D5:4 | A4:6 B4:2 A4:4 | G4:4 B4:4 E5:4 | E5:6 D5:2 C5:4 |
        B4:4 D5:4 G5:4 | E5:6 D5:2 C5:4 | B4:4 A4:4 F#4:4 | A4:12 |
        G4:4 E5:4 D5:4 | D5:6 B4:2 G4:4 | A4:4 C5:4 E5:4 | D5:6 C5:2 B4:4 |
        C5:4 E5:4 G5:4 | F#5:6 E5:2 D5:4 | G5:8 D5:4 | G4:12`,
    },
    { inst: 'bass', vel: 0.75, notes: bassLine(V_CH, 'waltz', 2, 12).replace(/:12/g, ':4 r:8') },
    { inst: 'arp', vel: 0.5, pan: 0.25, notes: waltzChords(V_CH, 4) },
    { inst: 'drums', vel: 0.5, notes: times('k:4 h~:4 h~:4', 16) },
  ],
};

// ------------------------------------------------------------ Lisière : « Les Chuchotis »
const L_CH = 'Em C Am B Em C D B7';
const lisiere: SongDef = {
  id: 'lisiere',
  name: 'Les Chuchotis',
  bpm: 84,
  loop: true,
  parts: [
    {
      inst: 'bell',
      vel: 0.8,
      notes: `B4:8 r:4 G4:4 | E5:12 r:4 | C5:4 B4:4 A4:8 | D#5:12 r:4 |
        E5:6 F#5:2 G5:8 | E5:8 D5:4 C5:4 | D5:4 F#4:4 A4:8 | B4:16`,
    },
    { inst: 'arp', vel: 0.38, pan: -0.35, notes: arp(L_CH, [0, 1, 2, 3, 4, 3, 2, 1], 1, 4) },
    { inst: 'bass', vel: 0.6, notes: bassLine(L_CH, 'root', 2) },
    { inst: 'pad', vel: 0.55, notes: pads(L_CH, 3) },
    { inst: 'drums', vel: 0.35, notes: times('r:2 h~:2 r:4 r:2 h~:2 r:2 h~:2', 8) },
  ],
};

// ------------------------------------------------------------ Intérieur : « Au coin du feu »
const I_CH = 'F Am Bb C Dm Bb Gm C';
const interieur: SongDef = {
  id: 'interieur',
  name: 'Au coin du feu',
  bpm: 66,
  loop: true,
  parts: [
    {
      inst: 'lead',
      vel: 0.6,
      notes: `A4:4 C5:4 F5:6 E5:2 | E5:8 C5:8 | D5:6 C5:2 Bb4:4 D5:4 | C5:12 r:4 |
        F5:4 E5:4 D5:4 A4:4 | Bb4:6 C5:2 D5:8 | G4:4 A4:4 Bb4:4 E5:4 | E5:8 C5:8`,
    },
    { inst: 'arp', vel: 0.45, pan: 0.3, notes: arp(I_CH, [0, 1, 2, 1], 4, 3) },
    { inst: 'bass', vel: 0.6, notes: bassLine(I_CH, 'root', 2) },
    { inst: 'bell', vel: 0.25, pan: -0.4, notes: arp(I_CH, [5, 4], 8, 4) },
  ],
};

// ------------------------------------------------------------ Combat : « Brume hostile »
const C_CH = 'Am F G E Am F Dm E F G Am Am F G E E';
const combat: SongDef = {
  id: 'combat',
  name: 'Brume hostile',
  bpm: 150,
  loop: true,
  parts: [
    {
      inst: 'lead',
      vel: 0.85,
      notes: `A4:2 C5:2 E5:4 D5:2 C5:2 B4:4 | C5:4 A4:4 F4:4 A4:4 | B4:2 D5:2 G5:4 F5:2 E5:2 D5:4 | E5:8 G#4:8 |
        A4:2 C5:2 E5:4 A5:4 G5:4 | F5:4 E5:2 D5:2 C5:4 A4:4 | D5:4 F5:4 A5:4 G5:2 F5:2 | E5:4 D5:2 C5:2 B4:4 G#4:4 |
        F5:6 E5:2 D5:4 C5:4 | D5:6 C5:2 B4:4 G4:4 | A4:4 E5:4 A5:8 | G5:2 F5:2 E5:2 D5:2 C5:4 B4:4 |
        A4:4 C5:4 F5:4 A5:4 | G5:4 F5:4 D5:4 B4:4 | G#5:8 E5:8 | E5:4 F5:2 E5:2 D5:4 B4:4`,
    },
    { inst: 'bass2', vel: 0.9, notes: bassLine(C_CH, 'drive', 2) },
    { inst: 'bass', vel: 0.5, notes: bassLine(C_CH, 'drive', 1) },
    { inst: 'lead2', vel: 0.35, pan: 0.35, notes: arp(C_CH, [1, 2, 1, 2], 4, 4).replace(/(\S+):4/g, 'r:2 $1:2') },
    {
      inst: 'drums',
      vel: 0.7,
      notes: times(`k+h:2 h:2 s+h:2 h:2 k+h:2 k+h:2 s+h:2 h:2`, 7) + ' k+c:2 h:2 s:2 h:2 k:2 s:2 s:2 s:2 ' + times(`k+h:2 h:2 s+h:2 h:2 k+h:2 k+h:2 s+h:2 h:2`, 7) + ' k:2 s:2 s:2 s:2 s:2 s:2 s!:2 s!:2',
    },
  ],
};

// ------------------------------------------------------------ Boss : « Le Gardien de pierre »
const B_CH = 'Dm Eb Dm C Bb A Bb A7';
const boss: SongDef = {
  id: 'boss',
  name: 'Le Gardien de pierre',
  bpm: 132,
  loop: true,
  parts: [
    {
      inst: 'lead',
      vel: 0.85,
      notes: `D5:4 F5:4 A5:6 G5:2 | G5:4 Bb5:4 Eb5:8 | F5:4 E5:2 D5:2 A4:8 | G4:4 C5:4 E5:4 G5:4 |
        F5:6 D5:2 Bb4:4 D5:4 | C#5:8 E5:4 A5:4 | D5:4 F5:4 Bb5:4 A5:4 | G5:4 E5:4 C#5:4 A4:4`,
    },
    { inst: 'pad', vel: 0.8, notes: pads(B_CH, 3) },
    { inst: 'bass2', vel: 1, notes: bassLine(B_CH, 'drive', 2) },
    { inst: 'bass', vel: 0.6, notes: bassLine(B_CH, 'drive', 1) },
    {
      inst: 'drums',
      vel: 0.8,
      notes: 'k+c:2 h:2 s:2 k:2 k+h:2 h:2 s:2 h:2 ' + times('k+h:2 h:2 s:2 k:2 k+h:2 h:2 s:2 h:2', 6) + ' k:2 s:2 k:2 s:2 s:2 s:2 s!:2 s!:2',
    },
  ],
};

// ------------------------------------------------------------ Donjons : « Les salles sans écho »
const D_CH = 'Dm Dm Bb A Gm Gm A A';
const donjon: SongDef = {
  id: 'donjon',
  name: 'Les salles sans écho',
  bpm: 76,
  loop: true,
  parts: [
    {
      inst: 'bell',
      vel: 0.7,
      notes: `D5:8 r:4 F5:4 | E5:12 r:4 | D5:4 C5:4 Bb4:8 | A4:12 r:4 |
        G4:6 A4:2 Bb4:8 | D5:8 C5:4 Bb4:4 | A4:4 C#5:4 E5:8 | D5:16`,
    },
    { inst: 'pad', vel: 0.65, notes: pads(D_CH, 3) },
    { inst: 'bass', vel: 0.6, notes: bassLine(D_CH, 'root', 2) },
    { inst: 'arp', vel: 0.3, pan: 0.35, notes: arp(D_CH, [0, 2, 1, 2], 4, 3) },
    { inst: 'drums', vel: 0.3, notes: times('k:8 h~:4 r:4', 8) },
  ],
};

// ------------------------------------------------------------ Marais : « Pieds dans l'eau »
const M_CH = 'Gm Eb F D Gm Eb Cm D';
const marais: SongDef = {
  id: 'marais',
  name: 'Pieds dans l’eau',
  bpm: 96,
  loop: true,
  parts: [
    {
      inst: 'lead2',
      vel: 0.7,
      notes: `G4:3 Bb4:3 D5:2 C5:4 Bb4:4 | G4:4 Eb5:6 D5:2 C5:4 | A4:3 C5:3 F5:2 Eb5:4 D5:4 | F#4:8 A4:4 D5:4 |
        G5:3 F5:3 D5:2 Bb4:8 | Eb5:4 D5:4 C5:4 Bb4:4 | C5:3 Eb5:3 G5:2 F5:4 Eb5:4 | D5:12 r:4`,
    },
    { inst: 'arp', vel: 0.4, pan: -0.3, notes: arp(M_CH, [0, 1, 2, 1, 0, 1, 2, 3], 2, 3) },
    { inst: 'bass', vel: 0.7, notes: bassLine(M_CH, 'fifth', 2) },
    { inst: 'drums', vel: 0.4, notes: times('k:3 h~:3 h~:2 s:4 h~:4', 8) },
  ],
};

// ------------------------------------------------------------ Côte : « Le chant de Port-Sel » (valse marine)
const S_CH = 'D G D A D G A D';
const cote: SongDef = {
  id: 'cote',
  name: 'Le chant de Port-Sel',
  bpm: 108,
  loop: true,
  parts: [
    {
      inst: 'lead2',
      vel: 0.8,
      notes: `A4:4 D5:4 F#5:4 | G5:6 F#5:2 E5:4 | F#5:4 D5:4 A4:4 | E5:12 |
        F#5:4 A5:4 F#5:4 | G5:4 B5:4 G5:4 | A5:6 G5:2 E5:4 | D5:12`,
    },
    { inst: 'bass', vel: 0.75, notes: bassLine(S_CH, 'waltz', 2, 12).replace(/:12/g, ':4 r:8') },
    { inst: 'arp', vel: 0.45, pan: 0.25, notes: waltzChords(S_CH, 4) },
    { inst: 'bell', vel: 0.22, pan: -0.4, notes: times('r:8 A5:4', 8) },
    { inst: 'drums', vel: 0.45, notes: times('k:4 h~:4 h~:4', 8) },
  ],
};

// ------------------------------------------------------------ Jingles
const victoire: SongDef = {
  id: 'victoire',
  name: 'Lueur gagnée',
  bpm: 126,
  loop: false,
  parts: [
    { inst: 'lead2', vel: 0.9, notes: 'E5:2 G5:2 C6:4 B5:2 G5:2 A5:4 | G5:2 E5:2 F5:2 D5:2 C5:8 | r:2 G5:2 E5:2 G5:2 C6:8' },
    { inst: 'lead', vel: 0.5, notes: 'C5:2 E5:2 G5:4 G5:2 E5:2 F5:4 | E5:2 C5:2 D5:2 B4:2 G4:8 | r:2 E5:2 C5:2 E5:2 E5:8' },
    { inst: 'bass', vel: 0.8, notes: 'C3:4 G2:4 F2:4 G2:4 | C3:8 G2:8 | C3:16' },
    { inst: 'drums', vel: 0.7, notes: 'k+c:4 s:4 k:4 s:4 | k:4 s:4 k:2 s:2 s:2 s:2 | c:16' },
  ],
};

const gameover: SongDef = {
  id: 'gameover',
  name: 'La brume se referme',
  bpm: 58,
  loop: false,
  parts: [
    { inst: 'lead', vel: 0.6, notes: 'E5:4 D5:4 C5:4 B4:4 | A4:8 C5:8 | B4:8 G#4:8 | A4:16' },
    { inst: 'pad', vel: 0.7, notes: pads('Am F E Am', 3) },
    { inst: 'bass', vel: 0.6, notes: 'A2:16 F2:16 E2:16 A2:16' },
  ],
};

export const SONGS: Record<string, SongDef> = { titre, village, lisiere, interieur, donjon, marais, cote, combat, boss, victoire, gameover };

/** Contextes musicaux et leur nom affiché (menu Options). */
export const MUSIC_CONTEXTS: Array<{ id: string; name: string }> = [
  { id: 'titre', name: 'Écran titre' },
  { id: 'village', name: 'Village' },
  { id: 'lisiere', name: 'Lisière' },
  { id: 'interieur', name: 'Intérieurs' },
  { id: 'donjon', name: 'Donjons' },
  { id: 'marais', name: 'Marais' },
  { id: 'cote', name: 'Côte' },
  { id: 'combat', name: 'Combat' },
  { id: 'boss', name: 'Boss' },
  { id: 'victoire', name: 'Victoire' },
  { id: 'gameover', name: 'Game over' },
];
