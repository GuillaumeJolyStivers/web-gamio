import type { ClassId } from './classes';

// Vestiaire : la tenue de l'opérateur se compose librement, emplacement par emplacement.
// Les pièces de base sont offertes ; les autres s'achètent avec les noyaux (la monnaie des
// artefacts). Les armures et équipements de classe se débloquent en atteignant un étage
// avec la classe correspondante. Purement esthétique : visible dans le vestiaire et par
// les alliés en coopération.

export type Slot = 'head' | 'face' | 'body' | 'legs' | 'feet' | 'armor';

export const SLOTS: { id: Slot; name: string }[] = [
  { id: 'head', name: 'Tête' },
  { id: 'face', name: 'Visage' },
  { id: 'body', name: 'Corps' },
  { id: 'legs', name: 'Pantalon' },
  { id: 'feet', name: 'Chaussures' },
  { id: 'armor', name: 'Équipement' },
];

export interface OutfitPiece {
  id: string;
  slot: Slot;
  name: string;
  /** Forme utilisée par le modèle d'avatar. */
  shape: string;
  /** Prix en noyaux (0 = offerte). */
  cost?: number;
  /** Déblocage par progression : étage atteint avec une classe (ou n'importe laquelle). */
  floor?: number;
  cls?: ClassId;
  desc?: string;
}

export const OUTFIT_PIECES: OutfitPiece[] = [
  // --- tête
  // pas de tête nue : la station se traverse aussi par l'extérieur, dans le vide (casques étanches)
  { id: 'h-base', slot: 'head', name: 'Casque d\'opérateur', shape: 'helmet', desc: 'Casque étanche réglementaire.' },
  // casques d'origine de chaque classe (offerts)
  { id: 'h-sen-guard', slot: 'head', name: 'Casque de garde', shape: 'sentry', cls: 'sentinelle', desc: 'Coque fermée, fente de visée.' },
  { id: 'h-spe-phase', slot: 'head', name: 'Masque de phase', shape: 'phase', cls: 'spectre', desc: 'Œil unique, coque lisse.' },
  { id: 'h-ing-tech', slot: 'head', name: 'Casque de maintenance', shape: 'tech', cls: 'ingenieur', desc: 'Lampe latérale, antenne, visière de soudeur.' },
  { id: 'h-com-crest', slot: 'head', name: 'Casque de brèche', shape: 'crest', cls: 'commando', desc: 'Crête de ralliement, coque ouverte sur les côtés pour entendre venir.' },
  { id: 'h-cap', slot: 'head', name: 'Casque à calot de quart', shape: 'cap', cost: 120 },
  { id: 'h-helmet', slot: 'head', name: 'Casque de sécurité', shape: 'safety', cost: 250, desc: 'Bande de sécurité et lampe frontale.' },
  { id: 'h-hood', slot: 'head', name: 'Casque à capuche anti-rouille', shape: 'hood', cost: 300 },
  { id: 'h-crest', slot: 'head', name: 'Casque à crête', shape: 'crest', cost: 600 },
  { id: 'h-jug-helm', slot: 'head', name: 'Heaume Titan', shape: 'jughelm', cls: 'juggernaut' },
  { id: 'h-antenna', slot: 'head', name: 'Casque d\'éclaireur', shape: 'antenna', cost: 900 },
  // --- visage
  { id: 'f-visor', slot: 'face', name: 'Visière standard', shape: 'visor' },
  { id: 'f-goggles', slot: 'face', name: 'Lunettes de soudeur', shape: 'goggles', cost: 150 },
  { id: 'f-mask', slot: 'face', name: 'Masque à gaz', shape: 'mask', cost: 300 },
  { id: 'f-respirator', slot: 'face', name: 'Respirateur de mine', shape: 'respirator', cost: 450 },
  { id: 'f-skull', slot: 'face', name: 'Masque de Dérive', shape: 'skull', cost: 1200, desc: 'Moulé sur un hôte de la Ruche.' },
  // --- corps
  { id: 'b-suit', slot: 'body', name: 'Combinaison d\'opérateur', shape: 'suit' },
  { id: 'b-jacket', slot: 'body', name: 'Blouson de pilote', shape: 'jacket', cost: 200 },
  { id: 'b-vest', slot: 'body', name: 'Gilet tactique', shape: 'vest', cost: 350 },
  { id: 'b-coat', slot: 'body', name: 'Manteau de colon', shape: 'coat', cost: 500 },
  { id: 'b-lab', slot: 'body', name: 'Blouse de laboratoire', shape: 'lab', cost: 500 },
  // --- pantalon
  { id: 'l-suit', slot: 'legs', name: 'Bas de combinaison', shape: 'suit' },
  { id: 'l-cargo', slot: 'legs', name: 'Pantalon cargo', shape: 'cargo', cost: 150 },
  { id: 'l-armored', slot: 'legs', name: 'Jambières renforcées', shape: 'armored', cost: 400 },
  { id: 'l-pads', slot: 'legs', name: 'Genouillères de mineur', shape: 'pads', cost: 250 },
  // --- chaussures
  { id: 'p-boots', slot: 'feet', name: 'Bottes réglementaires', shape: 'boots' },
  { id: 'p-sneakers', slot: 'feet', name: 'Chaussures de pont', shape: 'sneakers', cost: 100 },
  { id: 'p-rangers', slot: 'feet', name: 'Rangers', shape: 'rangers', cost: 250 },
  { id: 'p-mag', slot: 'feet', name: 'Bottes magnétiques', shape: 'mag', cost: 500, desc: 'Pour les sorties sur la coque.' },
  // --- équipement : commun (étages atteints, toutes classes)
  { id: 'a-none', slot: 'armor', name: 'Aucun', shape: 'none' },
  { id: 'a-flak', slot: 'armor', name: 'Gilet pare-éclats', shape: 'flak', floor: 3 },
  { id: 'a-hull', slot: 'armor', name: 'Plaques de coque', shape: 'hull', floor: 15 },
  // --- équipement de classe (étages atteints avec la classe)
  // équipements d'origine de chaque classe (offerts)
  { id: 'a-sen-rig', slot: 'armor', name: 'Gilet de garde', shape: 'guardrig', cls: 'sentinelle', desc: 'Plastron léger et grosse épaulière.' },
  { id: 'a-spe-coils', slot: 'armor', name: 'Bobines de phase', shape: 'coils', cls: 'spectre', desc: 'Sangles croisées et bobines dorsales.' },
  { id: 'a-ing-belt', slot: 'armor', name: 'Ceinture d\'outils', shape: 'toolbelt', cls: 'ingenieur', desc: 'Sacoches, clé et sac à dos radio.' },
  { id: 'a-com-rig', slot: 'armor', name: 'Harnais de brèche', shape: 'harness', cls: 'commando', desc: 'Sangles croisées et chargeurs de rechange à la poitrine.' },
  { id: 'a-com-flak', slot: 'armor', name: 'Gilet de brèche', shape: 'flak', cls: 'commando', floor: 5 },
  { id: 'a-com-plate', slot: 'armor', name: 'Plastron d\'assaut', shape: 'plate', cls: 'commando', floor: 10 },
  { id: 'a-com-pauldrons', slot: 'armor', name: 'Épaulières de ruée', shape: 'pauldrons', cls: 'commando', floor: 20 },
  { id: 'a-sen-plate', slot: 'armor', name: 'Plastron de sentinelle', shape: 'plate', cls: 'sentinelle', floor: 5 },
  { id: 'a-sen-pauldrons', slot: 'armor', name: 'Épaulières de rempart', shape: 'pauldrons', cls: 'sentinelle', floor: 10 },
  { id: 'a-sen-bastion', slot: 'armor', name: 'Exo-armure Bastion', shape: 'bastion', cls: 'sentinelle', floor: 20 },
  { id: 'a-spe-cape', slot: 'armor', name: 'Cape d\'ombre', shape: 'cape', cls: 'spectre', floor: 5 },
  { id: 'a-spe-harness', slot: 'armor', name: 'Harnais furtif', shape: 'harness', cls: 'spectre', floor: 10 },
  { id: 'a-spe-wraith', slot: 'armor', name: 'Manteau spectral', shape: 'wraith', cls: 'spectre', floor: 20 },
  { id: 'a-ing-pack', slot: 'armor', name: 'Sac d\'outils', shape: 'toolpack', cls: 'ingenieur', floor: 5 },
  { id: 'a-ing-arm', slot: 'armor', name: 'Bras mécanique dorsal', shape: 'backarm', cls: 'ingenieur', floor: 10 },
  { id: 'a-ing-frame', slot: 'armor', name: 'Exo-châssis', shape: 'frame', cls: 'ingenieur', floor: 20 },
  { id: 'a-jug-titan', slot: 'armor', name: 'Armure de puissance Titan', shape: 'power', cls: 'juggernaut', desc: 'Armure de démolition lourde, d\'origine.' },
  { id: 'a-jug-siege', slot: 'armor', name: 'Titan « Siège »', shape: 'power-siege', cls: 'juggernaut', floor: 5, desc: 'Cheminées d\'échappement et épaulières renforcées.' },
  { id: 'a-jug-ram', slot: 'armor', name: 'Titan « Bélier »', shape: 'power-ram', cls: 'juggernaut', floor: 10, desc: 'Plaque d\'enfoncement frontale.' },
  { id: 'a-jug-colossus', slot: 'armor', name: 'Titan « Colosse »', shape: 'power-colossus', cls: 'juggernaut', floor: 20, desc: 'Le modèle complet, cœur de réacteur à nu.' },
];

/** Couleurs proposées pour chaque emplacement (libres). */
export const OUTFIT_COLORS = ['#3a4458', '#6a7385', '#c8ced8', '#1e2a22', '#5a6b3c', '#7a4a2a', '#c0702e', '#8a2430', '#24364f', '#2a5a7a', '#4a2a5a', '#d8b04a', '#101216'];

export interface Outfit {
  pieces: Record<Slot, string>;
  colors: Record<Slot, string>;
}

/** Tenue générique des premières versions (sert à reconnaître les tenues jamais personnalisées). */
export const LEGACY_OUTFIT: Outfit = {
  pieces: { head: 'h-base', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-none' },
  colors: { head: '#3a4458', face: '#101216', body: '#3a4458', legs: '#24364f', feet: '#101216', armor: '#6a7385' },
};

/** Tenue d'origine de chaque classe : silhouettes et couleurs nettement différentes. */
const CLASS_OUTFITS: Record<ClassId, Outfit> = {
  // garde corporatif : casque blanc fermé, uniforme marine, gilet de garde
  sentinelle: {
    pieces: { head: 'h-sen-guard', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-sen-rig' },
    colors: { head: '#c8ced8', face: '#101216', body: '#24364f', legs: '#24364f', feet: '#101216', armor: '#c8ced8' },
  },
  // prototype furtif : noir intégral, accents violets
  spectre: {
    pieces: { head: 'h-spe-phase', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-spe-coils' },
    colors: { head: '#101216', face: '#101216', body: '#101216', legs: '#101216', feet: '#101216', armor: '#4a2a5a' },
  },
  // technicien : combinaison orange haute visibilité, casque jaune
  ingenieur: {
    pieces: { head: 'h-ing-tech', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-ing-belt' },
    colors: { head: '#d8b04a', face: '#101216', body: '#c0702e', legs: '#c0702e', feet: '#7a4a2a', armor: '#3a4458' },
  },
  // armure de puissance de démolition
  juggernaut: {
    pieces: { head: 'h-jug-helm', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-jug-titan' },
    colors: { head: '#6a7385', face: '#101216', body: '#3a4458', legs: '#3a4458', feet: '#101216', armor: '#c0702e' },
  },
  // assaut mobile : combinaison sombre, casque et sangles rose vif
  commando: {
    pieces: { head: 'h-com-crest', face: 'f-visor', body: 'b-suit', legs: 'l-suit', feet: 'p-boots', armor: 'a-com-rig' },
    colors: { head: '#8a2430', face: '#101216', body: '#1e2a22', legs: '#101216', feet: '#101216', armor: '#d8466f' },
  },
};

const clone = (o: Outfit): Outfit => ({ pieces: { ...o.pieces }, colors: { ...o.colors } });

export const DEFAULT_OUTFIT = (cls?: ClassId): Outfit => clone(cls ? CLASS_OUTFITS[cls] : LEGACY_OUTFIT);

export const pieceById = (id: string) => OUTFIT_PIECES.find(p => p.id === id);

/** La pièce est-elle disponible pour cette classe ? (achetée, offerte ou débloquée) */
export function pieceState(p: OutfitPiece, cls: ClassId, owned: string[], classFloors: Partial<Record<ClassId, number>>): 'owned' | 'buy' | 'locked' | 'other' {
  if (p.cls && p.cls !== cls) return 'other';
  if (p.floor !== undefined) {
    const best = p.cls ? classFloors[p.cls] ?? 0 : Math.max(0, ...Object.values(classFloors).map(v => v ?? 0));
    return best >= p.floor ? 'owned' : 'locked';
  }
  if (!p.cost || owned.includes(p.id)) return 'owned';
  return 'buy';
}
