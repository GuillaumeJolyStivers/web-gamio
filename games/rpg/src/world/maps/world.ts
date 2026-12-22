import type { MapDef } from '../map';
import * as R from './world-rows';

/**
 * L'archipel au-delà de la Lisière (étape 8) : Bois des Murmures, Grotte des Échos,
 * Marais des Pilotis, Tour Engloutie, Côte des Brisants et Port-Sel, Île du Silence
 * et Sanctuaire Muet. Lignes générées par tools/gen-world.py.
 */

const CAVE = { indoor: true, theme: 'grotte', ambient: { color: '#0a0c1c', dark: 0.62 }, fog: 0, clouds: 0, music: 'donjon', battleBg: 'grotte', crystalColor: '#8fd0ff' } as const;
const TOWER = { indoor: true, theme: 'tour', ambient: { color: '#0a1a2a', dark: 0.56 }, fog: 0, clouds: 0, music: 'donjon', battleBg: 'tour', stoneColor: '#7a9aa0' } as const;

export const FORET: MapDef = {
  id: 'foret',
  name: 'Bois des Murmures',
  subtitle: 'Chaque arbre y répète ce que dit son voisin',
  seed: 9011,
  rows: R.FORET_ROWS,
  signs: {
    [R.FORET_POS.panneau]: '« À l’ouest : la Lisière. Au nord : la Grotte des Échos. À l’est : le Marais des Pilotis. »',
    [R.FORET_POS.stele]: 'stele_bois',
  },
  chests: {
    [R.FORET_POS.coffre_roue]: { item: 'roue' },
    [R.FORET_POS.coffre_or]: { gold: 90 },
    [R.FORET_POS.coffre_rosee]: { item: 'grande_rosee', n: 2 },
  },
  blockers: {
    M: { kind: 'brume', flag: 'lanterne_grotte', text: '@ Un mur de brume ferme la route du marais, épais comme de la laine mouillée. Il faudrait une vraie lumière pour le faire reculer : une Lanterne rallumée, peut-être.' },
  },
  foes: {
    e: { troop: ['loup', 'brumelin'], wander: 3 },
    g: { troop: ['ronce', 'ronce', 'brumelin'], wander: 1 },
    k: { troop: ['chauve_echo', 'chauve_echo'], wander: 2 },
    j: { troop: ['loup', 'lueur', 'lueur'], wander: 3 },
    q: { troop: ['ronce', 'loup'], wander: 2 },
  },
  exits: [
    { x: 0, y: 19, w: 1, h: 2, to: 'lisiere', spawn: 'east', dir: 'left' },
    { x: 55, y: 19, w: 1, h: 2, to: 'marais', spawn: 'west', dir: 'right' },
    { x: 27, y: 0, w: 2, h: 1, to: 'grotte_1', spawn: 'entry', dir: 'up' },
  ],
  spawns: { west: { x: 1, y: 19, facing: 'right' }, east: { x: 54, y: 19, facing: 'left' }, north: { x: 27, y: 1, facing: 'down' } },
  battleBg: 'lisiere',
  music: 'lisiere',
  ambient: { color: '#14203e', dark: 0.45 },
  fog: 0.8,
  clouds: 0.05,
};

export const GROTTE_1: MapDef = {
  ...CAVE,
  id: 'grotte_1',
  name: 'Grotte des Échos',
  subtitle: 'Ce que tu dis ici, tu l’entendras trois fois',
  seed: 9021,
  rows: R.GROTTE_1_ROWS,
  levers: { [R.GROTTE_1_POS.levier]: { flag: 'grotte_grille' } },
  blockers: { G: { kind: 'grille', flag: 'grotte_grille', text: '@ Une grille rouillée barre le couloir. Un mécanisme, quelque part, doit la lever.' } },
  chests: {
    [R.GROTTE_1_POS.coffre_b]: { item: 'eau_vive', n: 2 },
    [R.GROTTE_1_POS.coffre_c]: { item: 'pierre_lune', gold: 60 },
    [R.GROTTE_1_POS.coffre_d]: { item: 'meche' },
  },
  foes: {
    e: { troop: ['chauve_echo', 'chauve_echo'], wander: 2 },
    g: { troop: ['gravillon', 'chauve_echo'], wander: 1 },
    k: { troop: ['feu_glace', 'chauve_echo'], wander: 2 },
    j: { troop: ['gravillon', 'feu_glace'], wander: 2 },
  },
  exits: [
    { x: 19, y: 29, w: 2, h: 1, to: 'foret', spawn: 'north', dir: 'down' },
    { x: 19, y: 0, w: 2, h: 1, to: 'grotte_2', spawn: 'entry', dir: 'up' },
  ],
  spawns: { entry: { x: 19, y: 28, facing: 'up' }, top: { x: 19, y: 1, facing: 'down' } },
};

export const GROTTE_2: MapDef = {
  ...CAVE,
  id: 'grotte_2',
  name: 'Grotte des Échos',
  subtitle: 'La salle où les voix se perdent',
  seed: 9022,
  rows: R.GROTTE_2_ROWS,
  signs: { [R.GROTTE_2_POS.stele]: 'stele_grotte' },
  chests: { [R.GROTTE_2_POS.coffre]: { item: 'grande_rosee', n: 2, gold: 80 } },
  lanterns: {
    [R.GROTTE_2_POS.lanterne]: { name: 'la Grotte des Échos', flag: 'lanterne_grotte', requires: 'echo_vaincu', spawn: 'lantern', story: 'lanterne_grotte' },
  },
  foes: {
    e: { troop: ['feu_glace', 'feu_glace'], wander: 2 },
    g: { troop: ['chauve_echo', 'gravillon', 'chauve_echo'], wander: 1 },
    Z: { troop: ['echo'], boss: true, intro: 'echo_intro', flag: 'echo_vaincu', bg: 'grotte' },
  },
  exits: [{ x: 14, y: 23, w: 2, h: 1, to: 'grotte_1', spawn: 'top', dir: 'down' }],
  spawns: { entry: { x: 14, y: 22, facing: 'up' } },
};

export const MARAIS: MapDef = {
  id: 'marais',
  name: 'Marais des Pilotis',
  subtitle: 'Les maisons y ont les pieds dans l’eau',
  seed: 9031,
  rows: R.MARAIS_ROWS,
  houses: {
    A: { w: 4, h: 3, roof: '#5a7a6a', wall: '#cfc4a8', timber: '#4a3a2a', door: 'center', chimney: true, seed: 31, interior: 'auberge_pilotis' },
    B: { w: 3, h: 3, roof: '#7a6a4a', wall: '#d4c8aa', timber: '#4a3626', door: 'center', chimney: false, seed: 32 },
    C: { w: 3, h: 3, roof: '#4a6a7a', wall: '#d8ccb0', timber: '#4f3a2a', door: 'center', chimney: true, seed: 33 },
  },
  signs: {
    [R.MARAIS_POS.panneau]: '« Les Pilotis. Auberge, soupe chaude, bottes sèches (pas garanti). »',
    [R.MARAIS_POS.panneau_sud]: '« Au sud : la Côte des Brisants et Port-Sel. Au nord, sur l’eau : la Tour Engloutie. »',
  },
  npcs: {
    '1': { speaker: 'gus', dialogue: 'gus', facing: 'down' },
    '2': { speaker: 'nella', dialogue: 'nella', behavior: 'wander', radius: 3, speed: 34 },
  },
  chests: {
    [R.MARAIS_POS.herbe_a]: { item: 'herbe_lune' },
    [R.MARAIS_POS.herbe_b]: { item: 'herbe_lune' },
    [R.MARAIS_POS.herbe_c]: { item: 'herbe_lune' },
    [R.MARAIS_POS.coffre_or]: { gold: 160, item: 'sel_clair', n: 2 },
  },
  blockers: {
    M: { kind: 'brume', flag: 'lanterne_tour', text: '@ La brume du sud roule comme une marée. On entend la mer derrière, mais pas un pas de plus n’est possible. La Tour Engloutie, au nord, retient peut-être la clé.' },
  },
  foes: {
    e: { troop: ['crapaud', 'crapaud'], wander: 2 },
    g: { troop: ['vasard', 'ronce_marais'], wander: 2 },
    k: { troop: ['crapaud', 'vasard', 'vasard'], wander: 2 },
    j: { troop: ['ronce_marais', 'ronce_marais'], wander: 1 },
    q: { troop: ['vasard', 'crapaud'], wander: 2 },
    Z: { troop: ['crapaud_roi'], boss: true, intro: 'crapaud_intro', flag: 'crapaud_roi_vaincu', bg: 'marais' },
  },
  exits: [
    { x: 0, y: 21, w: 1, h: 2, to: 'foret', spawn: 'east', dir: 'left' },
    { x: 44, y: 0, w: 2, h: 1, to: 'tour_1', spawn: 'entry', dir: 'up' },
    { x: 30, y: 43, w: 2, h: 1, to: 'cote', spawn: 'north', dir: 'down' },
  ],
  spawns: { west: { x: 1, y: 21, facing: 'right' }, north: { x: 44, y: 1, facing: 'down' }, south: { x: 30, y: 42, facing: 'up' } },
  battleBg: 'marais',
  music: 'marais',
  ambient: { color: '#17283a', dark: 0.42 },
  fog: 1,
  clouds: 0.04,
};

export const TOUR_1: MapDef = {
  ...TOWER,
  id: 'tour_1',
  name: 'Tour Engloutie',
  subtitle: 'Les marches descendent plus qu’elles ne montent',
  seed: 9041,
  rows: R.TOUR_1_ROWS,
  signs: { [R.TOUR_1_POS.stele]: 'stele_tour' },
  levers: {
    [R.TOUR_1_POS.levier_a]: { flag: 'tour_grille_a' },
    [R.TOUR_1_POS.levier_b]: { flag: 'tour_grille_b' },
  },
  blockers: {
    G: { kind: 'grille', flag: 'tour_grille_a', text: '@ Une herse couverte d’algues. Sur le mur, une flèche gravée pointe vers l’aile ouest.' },
    H: { kind: 'grille', flag: 'tour_grille_b', text: '@ Une seconde herse, plus lourde. Une flèche gravée pointe vers l’aile est.' },
  },
  chests: {
    [R.TOUR_1_POS.coffre_huile]: { item: 'huile' },
    [R.TOUR_1_POS.coffre_est]: { item: 'voile_nacre' },
    [R.TOUR_1_POS.coffre_hall]: { item: 'eau_vive', n: 2, gold: 120 },
  },
  foes: {
    e: { troop: ['armure_vide', 'noye'], wander: 2 },
    g: { troop: ['silure', 'silure'], wander: 2 },
    k: { troop: ['noye', 'silure'], wander: 1 },
    j: { troop: ['armure_vide', 'armure_vide'], wander: 1 },
  },
  exits: [
    { x: 17, y: 31, w: 2, h: 1, to: 'marais', spawn: 'north', dir: 'down' },
    { x: 17, y: 0, w: 2, h: 1, to: 'tour_2', spawn: 'entry', dir: 'up' },
  ],
  spawns: { entry: { x: 17, y: 30, facing: 'up' }, top: { x: 17, y: 1, facing: 'down' } },
};

export const TOUR_2: MapDef = {
  ...TOWER,
  id: 'tour_2',
  name: 'Tour Engloutie',
  subtitle: 'Le pont du capitaine',
  seed: 9042,
  rows: R.TOUR_2_ROWS,
  chests: {
    [R.TOUR_2_POS.coffre_a]: { item: 'marteau_phare' },
    [R.TOUR_2_POS.coffre_b]: { item: 'elixir', gold: 150 },
  },
  lanterns: {
    [R.TOUR_2_POS.lanterne]: { name: 'la Tour Engloutie', flag: 'lanterne_tour', requires: 'capitaine_vaincu', spawn: 'lantern', story: 'lanterne_tour' },
  },
  foes: {
    e: { troop: ['noye', 'noye'], wander: 2 },
    g: { troop: ['armure_vide', 'silure'], wander: 2 },
    Z: { troop: ['capitaine'], boss: true, intro: 'capitaine_intro', flag: 'capitaine_vaincu', bg: 'tour' },
  },
  exits: [{ x: 13, y: 21, w: 2, h: 1, to: 'tour_1', spawn: 'top', dir: 'down' }],
  spawns: { entry: { x: 13, y: 20, facing: 'up' } },
};

export const COTE: MapDef = {
  id: 'cote',
  name: 'Côte des Brisants',
  subtitle: 'Port-Sel, où le vent a goût de sel',
  seed: 9051,
  rows: R.COTE_ROWS,
  houses: {
    A: { w: 4, h: 3, roof: '#3f6b8c', wall: '#e8e0cc', timber: '#5a4a3a', door: 'center', chimney: false, seed: 51, interior: 'echoppe_sel' },
    B: { w: 5, h: 3, roof: '#a85a3f', wall: '#e2d8c4', timber: '#4f3a2a', door: 'left', chimney: true, seed: 52 },
    C: { w: 3, h: 3, roof: '#6a8aa8', wall: '#ece4d0', timber: '#5a4a3a', door: 'center', chimney: true, seed: 53 },
    D: { w: 3, h: 3, roof: '#8a7a5a', wall: '#e0d4bc', timber: '#4a3a2a', door: 'center', chimney: false, seed: 54 },
  },
  signs: { [R.COTE_POS.panneau]: '« Port-Sel. Ici, on répare les filets, les barques et les cœurs. »' },
  npcs: {
    '1': { speaker: 'ancien', dialogue: 'ancien', behavior: 'wander', radius: 2, speed: 24 },
    '2': { speaker: 'maelle', dialogue: 'maelle', facing: 'left' },
    '3': { speaker: 'passeur', dialogue: 'passeur', facing: 'up' },
    '4': { speaker: 'mousse', dialogue: 'mousse', behavior: 'wander', radius: 4, speed: 60 },
  },
  chests: {
    [R.COTE_POS.coffre_ouest]: { gold: 220 },
    [R.COTE_POS.coffre_est]: { item: 'manteau_ecume' },
    [R.COTE_POS.coffre_plage]: { item: 'grande_rosee', n: 3 },
  },
  foes: {
    e: { troop: ['loup_embrun', 'loup_embrun'], wander: 3 },
    g: { troop: ['murene', 'lueur_salee'], wander: 2 },
    k: { troop: ['lueur_salee', 'lueur_salee'], wander: 2 },
    j: { troop: ['loup_embrun', 'murene'], wander: 2 },
  },
  exits: [{ x: 30, y: 0, w: 2, h: 1, to: 'marais', spawn: 'south', dir: 'up' }],
  spawns: { north: { x: 30, y: 1, facing: 'down' }, quai: { x: 30, y: 31, facing: 'up' } },
  battleBg: 'cote',
  music: 'cote',
  ambient: { color: '#2a2a5a', dark: 0.22 },
  fog: 0.5,
  clouds: 0.12,
};

export const SANCT_1: MapDef = {
  id: 'sanct_1',
  name: 'Île du Silence',
  subtitle: 'Même la mer y parle à voix basse',
  seed: 9061,
  rows: R.SANCT_1_ROWS,
  stoneColor: '#c8c0dc',
  npcs: { '1': { speaker: 'passeur', dialogue: 'passeur_ile', facing: 'up' } },
  levers: { [R.SANCT_1_POS.levier]: { flag: 'sanct_grille' } },
  blockers: { G: { kind: 'grille', flag: 'sanct_grille', text: '@ Une grille d’argent terni. Derrière, l’allée monte vers le Sanctuaire. On aperçoit un levier dans le jardin, à l’ouest.' } },
  chests: {
    [R.SANCT_1_POS.coffre_colosse]: { item: 'elixir', n: 2, gold: 300 },
    [R.SANCT_1_POS.coffre_ouest]: { item: 'lames_maree' },
    [R.SANCT_1_POS.coffre_nord]: { item: 'eau_vive', n: 3 },
  },
  foes: {
    e: { troop: ['ombre_muette', 'aile_silence'], wander: 2 },
    g: { troop: ['aile_silence', 'aile_silence'], wander: 2 },
    k: { troop: ['sentinelle', 'ombre_muette'], wander: 1 },
    j: { troop: ['ombre_muette', 'ombre_muette'], wander: 1 },
    Z: { troop: ['colosse_sel'], boss: true, intro: 'colosse_intro', flag: 'colosse_vaincu', bg: 'sanctuaire' },
  },
  exits: [{ x: 21, y: 0, w: 2, h: 1, to: 'sanct_2', spawn: 'entry', dir: 'up' }],
  spawns: { quai: { x: 21, y: 30, facing: 'up' }, top: { x: 21, y: 1, facing: 'down' } },
  battleBg: 'sanctuaire',
  music: 'donjon',
  ambient: { color: '#1a1238', dark: 0.45 },
  fog: 0.9,
  clouds: 0.03,
};

export const SANCT_2: MapDef = {
  indoor: true,
  theme: 'sanctuaire',
  id: 'sanct_2',
  name: 'Sanctuaire Muet',
  subtitle: 'Le cœur de la brume bat ici',
  seed: 9062,
  rows: R.SANCT_2_ROWS,
  stoneColor: '#c8c0dc',
  chests: {
    [R.SANCT_2_POS.coffre_a]: { item: 'elixir' },
    [R.SANCT_2_POS.coffre_b]: { item: 'meche', n: 2 },
  },
  lanterns: {
    [R.SANCT_2_POS.lanterne]: { name: 'le Sanctuaire Muet', flag: 'lanterne_sanctuaire', requires: 'coeur_vaincu', spawn: 'lantern', story: 'lanterne_sanctuaire' },
  },
  foes: {
    e: { troop: ['sentinelle', 'sentinelle'], wander: 1 },
    g: { troop: ['ombre_muette', 'aile_silence', 'ombre_muette'], wander: 2 },
    k: { troop: ['sentinelle', 'aile_silence'], wander: 1 },
    Z: { troop: ['coeur'], boss: true, intro: 'coeur_intro', flag: 'coeur_vaincu', bg: 'sanctuaire' },
  },
  exits: [{ x: 14, y: 27, w: 2, h: 1, to: 'sanct_1', spawn: 'top', dir: 'down' }],
  spawns: { entry: { x: 14, y: 26, facing: 'up' } },
  battleBg: 'sanctuaire',
  music: 'donjon',
  ambient: { color: '#100a24', dark: 0.58 },
  fog: 0,
  clouds: 0,
};
