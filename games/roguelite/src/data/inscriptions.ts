import type { ZoneId } from './zones';

// Inscriptions murales (v2.0) : marquages de la Corporation, graffitis des équipages et des
// colons, et glyphes des Bâtisseurs. Les glyphes sont toujours les mêmes six « phrases », que
// l'on retrouve de zone en zone (gravées sous la peinture du conteneur TH4-0, recopiées par les
// colons infectés, sous la chitine de la Ruche, partout dans la Cité). Plus on en relève, plus
// le codex en livre le sens.

/** Alphabet des Bâtisseurs : 12 signes (dessinés au canvas, affichés au codex par ces caractères). */
export const GLYPH_CHARS = ['◇', '△', '○', '□', '⊓', '⊔', '⊏', '⊐', '⌐', '∧', '∨', '◁'];

export interface GlyphSentence {
  id: number;
  glyphs: number[];
  /** Sens restitué (Pell, puis l'étude du Cortex). */
  meaning: string;
  /** Nombre de glyphes relevés (toutes zones) pour que le sens apparaisse au codex. */
  reveal: number;
}

export const GLYPH_SENTENCES: GlyphSentence[] = [
  { id: 0, glyphs: [2, 9, 4], meaning: '« Écouter » — ou « obéir ». Chez eux, c\'était peut-être le même mot.', reveal: 2 },
  { id: 1, glyphs: [3, 3, 7, 0], meaning: '« Mur ». Toujours gravé près des passages condamnés.', reveal: 5 },
  { id: 2, glyphs: [0, 11, 2, 10], meaning: '« Puits ». Une flèche gravée vers le bas l\'accompagne.', reveal: 9 },
  { id: 3, glyphs: [8, 2, 9, 4, 6], meaning: '« Ne pas répondre ». Une mise en garde, gravée par centaines.', reveal: 14 },
  { id: 4, glyphs: [10, 5, 10, 1, 11], meaning: '« Ceux d\'en bas ». Jamais nommés autrement.', reveal: 20 },
  { id: 5, glyphs: [3, 7, 1, 0, 6, 9, 10], meaning: '« Nous l\'avons murée avec nous. Ce n\'est pas à nous qu\'il fallait la cacher. »', reveal: 28 },
];

export type InscriptionKind = 'corpo' | 'graffiti' | 'glyphe';

export interface InscriptionDef {
  kind: InscriptionKind;
  text?: string;
  /** Glyphes : indice de la phrase. */
  sentence?: number;
  /** Étages où l'inscription peut apparaître (bornes incluses). */
  floors?: [number, number];
  color: string;
  /** v3.1 : n'apparaît qu'une fois la quête de l'antenne lancée (puce de Pell). */
  quete?: boolean;
  /** v3.1 : fragment de la fréquence (1 à 4) ; relevé en le regardant, tant qu'il n'est pas trouvé. */
  fragment?: 1 | 3;
}

const CORP = '#d8dcd0';
const RED = '#c42420';
const RUST = '#ff8a4a';

/** Réserve d'inscriptions par zone (tirée au sort à chaque étage). */
export const INSCRIPTIONS: Record<ZoneId, InscriptionDef[]> = {
  station: [
    { kind: 'corpo', text: 'QUARANTAINE — PROCÉDURE 7', color: CORP },
    { kind: 'corpo', text: 'PONT C : ACCÈS INTERDIT', color: '#ffcc33' },
    { kind: 'corpo', text: 'IRIS VEILLE SUR VOUS', color: CORP },
    { kind: 'corpo', text: 'CONSERVEZ LES ÉCHANTILLONS', color: CORP },
    { kind: 'graffiti', text: 'ILS ÉCOUTENT LES CÂBLES', color: RED },
    { kind: 'graffiti', text: 'DÉBRANCHEZ-VOUS', color: RED },
    { kind: 'graffiti', text: 'ON A VOTÉ NON', color: RED },
    { kind: 'graffiti', text: 'NE PAS OUVRIR TH4-0', color: '#ffcc33' },
    { kind: 'glyphe', sentence: 0, color: '#9aa4b0' },
    // v3.1 : fragment de la fréquence du Conseil de la Charte (quête de l'antenne)
    { kind: 'corpo', text: 'CHARTE — ALERTE : 3 1 · · ·', color: '#7df9ff', floors: [2, 25], quete: true, fragment: 1 },
    { kind: 'corpo', text: 'CHARTE — ALERTE : 3 1 · · ·', color: '#7df9ff', floors: [2, 25], quete: true, fragment: 1 },
  ],
  colonie: [
    { kind: 'corpo', text: 'AUBE-GRISE — CONCESSION 12', color: CORP },
    { kind: 'corpo', text: 'FORAGE 7 →', color: '#ffcc33' },
    { kind: 'corpo', text: 'DÉCOUVERTE = PROPRIÉTÉ DU SIÈGE', color: CORP },
    { kind: 'graffiti', text: 'APPEL ANNULÉ', color: RUST },
    { kind: 'graffiti', text: 'ÇA BAT SOUS LE SOL', color: RUST },
    { kind: 'graffiti', text: 'NE CREUSEZ PLUS', color: RED },
    { kind: 'graffiti', text: 'SATO NE CLIGNE PLUS', color: RED },
    { kind: 'graffiti', text: 'ILS PORTENT NOS COMBIS', color: RUST },
    { kind: 'glyphe', sentence: 1, color: RUST },
    { kind: 'glyphe', sentence: 0, color: RUST },
  ],
  ruche: [
    { kind: 'graffiti', text: 'R-0112 ÉTAIT ICI', color: '#c8ffe0' },
    { kind: 'graffiti', text: 'LE MUR SONNE CREUX', color: RED },
    { kind: 'graffiti', text: 'SOUS LA RUCHE, DES RUES', color: '#c8ffe0' },
    { kind: 'graffiti', text: '64', color: RED },
    { kind: 'corpo', text: 'PRÉLÈVEMENT PRIORITAIRE', color: CORP },
    { kind: 'glyphe', sentence: 0, color: '#7dffc4' },
    { kind: 'glyphe', sentence: 1, color: '#7dffc4' },
    { kind: 'glyphe', sentence: 2, color: '#7dffc4' },
    { kind: 'glyphe', sentence: 3, color: '#7dffc4' },
  ],
  cite: [
    { kind: 'corpo', text: 'FORAGE 7 — ZONE DE PRIME', color: '#ffcc33' },
    { kind: 'corpo', text: 'PROPRIÉTÉ DE LA CORPORATION', color: CORP },
    { kind: 'graffiti', text: 'ÉLARGIR ICI', color: RUST },
    { kind: 'graffiti', text: 'NE PAS RÉPONDRE', color: RED },
    { kind: 'glyphe', sentence: 0, color: '#f0d9a0' },
    { kind: 'glyphe', sentence: 1, color: '#f0d9a0' },
    { kind: 'glyphe', sentence: 2, color: '#f0d9a0' },
    { kind: 'glyphe', sentence: 3, color: '#f0d9a0' },
    { kind: 'glyphe', sentence: 4, color: '#f0d9a0' },
    { kind: 'glyphe', sentence: 5, color: '#f0d9a0' },
    // v3.1 : fragment de la fréquence (quête de l'antenne)
    { kind: 'graffiti', text: 'POUR APPELER DEHORS : LE SIX D\'ABORD', color: '#7df9ff', floors: [2, 25], quete: true, fragment: 3 },
    { kind: 'graffiti', text: 'POUR APPELER DEHORS : LE SIX D\'ABORD', color: '#7df9ff', floors: [2, 25], quete: true, fragment: 3 },
  ],
  // v3.0 : graffitis d'opérateurs passés avant, consignes de la Corporation, glyphes bâtisseurs rejoués
  puits: [
    { kind: 'corpo', text: 'ACTIF — NE PAS ENDOMMAGER', color: CORP },
    { kind: 'corpo', text: 'PROFONDEUR CIBLE : INCONNUE', color: '#ffcc33' },
    { kind: 'graffiti', text: 'IL NOUS LIT', color: '#ffa8d0' },
    { kind: 'graffiti', text: 'COMPTE JUSQU\'À 64', color: RUST },
    { kind: 'graffiti', text: 'R-0001 EST PASSÉE ICI', color: RED },
    // indice de Pell (étages 21 à 24)
    { kind: 'graffiti', text: 'CE QUE PELL T\'A DONNÉ, GARDE-LE', color: '#7df9ff', floors: [21, 24] },
    { kind: 'graffiti', text: 'CE QUE PELL T\'A DONNÉ, GARDE-LE', color: '#7df9ff', floors: [21, 24] },
    { kind: 'glyphe', sentence: 3, color: '#b8a0ff' },
    { kind: 'glyphe', sentence: 5, color: '#b8a0ff' },
  ],
};
