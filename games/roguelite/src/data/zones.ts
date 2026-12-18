import type { EnemyKind } from '../world/levelgen';
import { tr } from '../core/i18n';
import { feature } from '../core/features';
import type { DayLook } from './daytime';

export type ZoneId = 'station' | 'colonie' | 'ruche' | 'cite' | 'puits';
export type ZoneStyle = 'station' | 'colonie' | 'ruche' | 'cite' | 'puits';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  subtitle: string;
  lore: string;
  difficulty: number; // multiplicateur PV/dégâts ennemis
  xpMult: number;
  unlock: string; // texte de condition
  ceiling: boolean;
  wallHeight: number;
  fog: string;
  fogDensity: number;
  sky: string;
  floor: string;
  floorLine: string;
  wall: string;
  wallLine: string;
  neon: string;
  neon2: string;
  lamp: string;
  ambient: string;
  enemies: Partial<Record<EnemyKind, string>>;
  extra: EnemyKind[]; // les 11 autres types de la zone, dans leur ordre d'apparition (2 par étage)
  boss: string;
  style: ZoneStyle;
  /** Heure du jour de l'étage (zones à ciel ouvert, posée au chargement). */
  day?: DayLook;
}

export const ZONES: ZoneDef[] = [
  {
    id: 'station', name: 'Station Kessler-9', subtitle: 'Orbite basse — secteur quarantaine',
    lore: 'Une station de transit abandonnée par la Corporation. Les systèmes de sécurité tirent sur tout ce qui respire.',
    difficulty: 1, xpMult: 1, unlock: 'Disponible',
    ceiling: true, wallHeight: 4.2,
    fog: '#05070d', fogDensity: 0.045, sky: '#020308',
    floor: '#1a1f2b', floorLine: '#2d3648', wall: '#202838', wallLine: '#3a4660',
    neon: '#25d8ff', neon2: '#ff2e88', lamp: '#9fdcff', ambient: '#1c2a44',
    enemies: {
      rusher: 'Rampeur de maintenance', gunner: 'Garde synthétique', flyer: 'Drone de sécurité', heavy: 'Unité de confinement',
      sniper: 'Œil de veille', shielder: 'Garde anti-émeute', kamikaze: 'Chariot de fret surchargé', summoner: 'Fabricateur de la soute',
      charger: 'Bélier de chargement', leaper: 'Grappin de coque', mortar: 'Artilleur de quarantaine', healer: 'Infirmier automatique',
      swarm: 'Essaim de nettoyeurs', cloaker: 'Ombre de la passerelle', splitter: 'Amas de nanites',
    },
    extra: ['swarm', 'sniper', 'shielder', 'charger', 'healer', 'leaper', 'kamikaze', 'mortar', 'cloaker', 'summoner', 'splitter'],
    boss: 'Superviseure IRIS', style: 'station',
  },
  {
    id: 'colonie', name: 'Colonie Aube-Grise', subtitle: 'Surface de Thessa-IV — tempête de rouille',
    lore: 'Les colons ont cessé d\'émettre il y a des mois. Quelque chose porte encore leurs combinaisons.',
    difficulty: 1.7, xpMult: 1.6, unlock: 'Vaincre le boss de l\'étage 5 de la Station Kessler-9',
    ceiling: false, wallHeight: 5,
    fog: '#1a0d08', fogDensity: 0.04, sky: '#2a120a',
    floor: '#2b2420', floorLine: '#3d332c', wall: '#3a3230', wallLine: '#5a4a40',
    neon: '#ffae35', neon2: '#ff3b2e', lamp: '#ffc27a', ambient: '#3a2418',
    enemies: {
      rusher: 'Colon contaminé', gunner: 'Pillard mercenaire', flyer: 'Sonde de prospection', heavy: 'Exo-foreuse',
      kamikaze: 'Colon piégé', sniper: 'Tireur des crêtes', shielder: 'Mineur à bouclier', summoner: 'Contremaître contaminé',
      charger: 'Taureau de forage', leaper: 'Chien de garde', mortar: 'Mortier de chantier', healer: 'Médecin de la colonie',
      swarm: 'Rats de rouille', cloaker: 'Rôdeur des tempêtes', splitter: 'Colosse de boue',
    },
    extra: ['kamikaze', 'swarm', 'sniper', 'leaper', 'charger', 'mortar', 'shielder', 'healer', 'cloaker', 'summoner', 'splitter'],
    boss: 'La Moissonneuse', style: 'colonie',
  },
  {
    id: 'ruche', name: 'Ruche Sous-Crustale', subtitle: 'Galeries extraterrestres — profondeur inconnue',
    lore: 'Sous la colonie, une structure vivante respire. Elle n\'a pas été construite. Elle a poussé, selon un plan.',
    difficulty: 2.6, xpMult: 2.4, unlock: 'Vaincre le boss de l\'étage 5 de la Colonie Aube-Grise',
    ceiling: true, wallHeight: 3.8,
    fog: '#03080a', fogDensity: 0.055, sky: '#010304',
    floor: '#121a16', floorLine: '#1e2c24', wall: '#16211c', wallLine: '#264034',
    neon: '#39ff9f', neon2: '#b44dff', lamp: '#7dffc4', ambient: '#0f2a20',
    enemies: {
      rusher: 'Larve fouisseuse', gunner: 'Cracheur acide', flyer: 'Spore flottante', heavy: 'Gardien chitineux',
      kamikaze: 'Bulbe explosif', summoner: 'Pondeuse', sniper: 'Épine lointaine', shielder: 'Carapace vivante',
      charger: 'Scarabée bélier', leaper: 'Puce de galerie', mortar: 'Projeteur de spores', healer: 'Nourrice',
      swarm: 'Essaim de larves', cloaker: 'Traqueur translucide', splitter: 'Masse bourgeonnante',
    },
    extra: ['kamikaze', 'swarm', 'summoner', 'leaper', 'splitter', 'healer', 'charger', 'cloaker', 'sniper', 'mortar', 'shielder'],
    boss: 'La Matrone', style: 'ruche',
  },
  {
    id: 'cite', name: 'La Cité Close', subtitle: 'Sous la Ruche — une ville qui n\'est pas humaine',
    lore: 'Derrière le mur du forage 7, des rues. Une ville verticale bâtie autour de puits, par des mains plus grandes que les nôtres, puis murée de l\'intérieur.',
    difficulty: 3.1, xpMult: 3.0, unlock: 'Vaincre le boss de l\'étage 5 de la Ruche Sous-Crustale',
    ceiling: false, wallHeight: 6.4,
    fog: '#070a12', fogDensity: 0.042, sky: '#020308',
    floor: '#2a2824', floorLine: '#3c3933', wall: '#36332d', wallLine: '#55514a',
    neon: '#8fc6ff', neon2: '#f0d9a0', lamp: '#dfe8ff', ambient: '#1c2638',
    enemies: {
      rusher: 'Simulacre coureur', gunner: 'Sentinelle bâtisseuse', flyer: 'Lanterne errante', heavy: 'Colosse de façade',
      kamikaze: 'Pèlerin', sniper: 'Guetteur du Rempart', shielder: 'Gardien d\'archive', summoner: 'Cortex rampant',
      charger: 'Palanquin', leaper: 'Gargouille', mortar: 'Encensoir', healer: 'Cantor',
      swarm: 'Glyphes vivants', cloaker: 'Mime', splitter: 'Mosaïque',
    },
    extra: ['summoner', 'swarm', 'shielder', 'sniper', 'kamikaze', 'leaper', 'healer', 'splitter', 'charger', 'mortar', 'cloaker'],
    boss: 'Le Contremaître de la Brèche', style: 'cite',
  },
  {
    // v3.0 (drapeau « v3 ») : l'organe d'écoute de l'Auditeur, sous l'Écoute
    id: 'puits', name: 'Le Puits', subtitle: 'Sous l\'Écoute — là où la Dérive range ce qu\'elle a lu',
    lore: 'Des anneaux de galeries autour d\'un vide qui bat. Ni humain ni bâtisseur : ici, tout ce que la Dérive a lu est rejoué, mal recopié, dans la roche et dans les corps.',
    difficulty: 3.6, xpMult: 3.5, unlock: 'Terminer les 25 étages de la Cité Close',
    ceiling: false, wallHeight: 7,
    fog: '#07040c', fogDensity: 0.032, sky: '#030106',
    floor: '#2a2430', floorLine: '#463a50', wall: '#221a2a', wallLine: '#5a4870',
    neon: '#b8a0ff', neon2: '#ffa8d0', lamp: '#e8dcff', ambient: '#20183a',
    enemies: {
      rusher: 'Colon lu', gunner: 'Réplique lue (Sentinelle)', flyer: 'Drone lu', heavy: 'Réplique lue (Juggernaut)',
      kamikaze: 'Bulbe lu', sniper: 'Réplique lue (Spectre)', shielder: 'Garde anti-émeute lu', summoner: 'Réplique lue (Ingénieur)',
      charger: 'Taureau lu', leaper: 'Puce lue', mortar: 'Encensoir lu', healer: 'Nourrice lue',
      swarm: 'Rats lus', cloaker: 'Mime lu', splitter: 'Mosaïque lue',
    },
    extra: ['kamikaze', 'swarm', 'sniper', 'shielder', 'leaper', 'summoner', 'healer', 'charger', 'cloaker', 'mortar', 'splitter'],
    boss: 'R-0001, la Première', style: 'puits',
  },
];

export const zoneById = (id: ZoneId) => ZONES.find(z => z.id === id)!;

/** Zones proposées au joueur : la Cité (v2.0) sans « ?off=cite », le Puits (v3.0) avec « ?dev=v3 ». */
export const zoneVisible = (id: ZoneId) => (id !== 'cite' || feature('cite')) && (id !== 'puits' || feature('v3'));
export const visibleZones = () => ZONES.filter(z => zoneVisible(z.id));

/** Condition de déblocage affichée (v2.0 : terminer les 25 étages de la zone précédente). */
export function unlockText(z: ZoneDef): string {
  if (!feature('monde')) return z.unlock;
  const k = ZONES.indexOf(z);
  return k > 0 ? tr('Terminer les 25 étages de la zone {zone}', { zone: ZONES[k - 1].name }) : z.unlock;
}

/** Zones à ciel ouvert : sortie par des portes murales, cycle jour/nuit (colonie : v2.0, « ?dev=monde »). */
export const doorZone = (style: ZoneStyle) => style === 'cite' || (style === 'colonie' && feature('monde'));

// Run sans fin : un boss tous les 5 étages, difficulté et taille croissantes.
export const BOSS_EVERY = 5;
export const isBossFloor = (f: number) => f % BOSS_EVERY === 0;

/**
 * Rattrapage d'entrée de zone (2.0) : on arrive dans une zone avec la puissance acquise dans la
 * précédente (niveau, artefacts au maximum), alors que la difficulté de la zone repart d'en bas.
 * Mesuré au bot équipé au mieux pour chaque palier (tests/paliers.mjs) : les boss des étages 5 à
 * 15 tombaient en 10 à 40 s, et les ennemis ordinaires n'entamaient plus les PV. Les étages du début
 * de zone sont donc relevés (PV ×(1 + B), dégâts ×(1 + B)^0,75 : un coup coûte ~5–7 % des PV
 * effectifs, comme à la Station) et l'écart s'efface vers la fin de la zone (τ = 5 étages dès l'étage 5).
 */
const ENTRY_BOOST: Partial<Record<ZoneId, number>> = { colonie: 4.7, ruche: 5.7, cite: 4.7, puits: 3.8 };

export function zoneEntry(zone: ZoneId, f: number) {
  const b = (ENTRY_BOOST[zone] ?? 0) * Math.exp(-(Math.max(5, f) - 5) / 5);
  return { hp: 1 + b, dmg: Math.pow(1 + b, 0.75) };
}

/** Multiplicateurs de difficulté d'un étage (linéaire jusqu'à 10, puis exponentiel). */
export function floorScaling(f: number) {
  const over = Math.max(0, f - 10);
  return {
    hp: (1 + 0.15 * (f - 1)) * Math.pow(1.07, over),
    dmg: (1 + 0.07 * (f - 1)) * Math.pow(1.04, over),
    boss: 1 + 0.4 * Math.max(0, Math.floor(f / BOSS_EVERY) - 1),
  };
}
