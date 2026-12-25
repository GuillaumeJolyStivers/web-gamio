// Structure de la progression : stages (1 stage = 1 famille), 10 vagues par stage,
// caïd à la 10e, mise à l'échelle des statistiques.

import type { EnemyDef, Role } from '../content/types';
import { placeOf } from './versions';
import { RACINES } from '../content/racines';
import { BULBES, ETE, LEGUMINEUSES } from '../content/legumes';
import { AGNEAU, BOEUF, CHARCUTERIE, VOLAILLE } from '../content/grill';
import { CHOUX, CREMES, FOURNEE, POT_AU_FEU, TARTES } from '../content/patisserie';
import { FAMILLES_IZAKAYA, POSTES_IZAKAYA } from '../content/izakaya';
import { FAMILLES_CAMBUSE, POSTES_CAMBUSE, type PhaseCambuse } from '../content/cambuse';
import type { PhaseIzakaya } from '../content/izakaya';

/**
 * Comportement du caïd à partir d'un seuil de PV (`PHASE_MARKS` dans combat.ts) :
 * burrow s'enterre et ressurgit · summon appelle des renforts · puddle inonde le sol
 * (Gaspard ralentit) · shrink perd une couche (plus petit, plus rapide) · burn aura de
 * feu · spin tourne comme une scie · volley rafale de projectiles · whip fouet à
 * distance qui attire · root piège Gaspard (caramel) · shockwave onde de choc ·
 * shell se referme dans sa coquille · ink jets d'encre · tangle ficelle Gaspard ·
 * tide déclenche sa propre marée.
 */
export type Phase2 = PhaseIzakaya | PhaseCambuse;

export interface Family {
  id: string;
  name: string;
  gang: string;
  /** Poste dans la région : 0, 1, 2, puis 3 pour la Passe. */
  poste: number;
  /** Région (index dans `REGIONS`). */
  region: number;
  roster: Record<Role, EnemyDef>;
  bossLines: string[];
  /** Phases spéciales du caïd (une par seuil : 50 %, ou 66 % et 33 %). */
  phases: Phase2[];
  /** Texte et couleur d'une phase propre à ce caïd (sinon ceux de la phase). */
  cry?: { text: string; color?: string };
  /** Le soutien lâche du gaz lacrymal au lieu de soigner (oignon). */
  gas?: boolean;
  /** La Passe : chaque ennemi vient d'une famille au hasard. */
  mixed?: boolean;
}

export const POSTES = ['Poste légumes', 'Poste grill', 'Poste pâtisserie', 'La Passe'];

export const WAVES_PER_STAGE = 10;

const fam = (
  id: string, name: string, gang: string, poste: number,
  r: { sbire: EnemyDef; rapide: EnemyDef; tireur: EnemyDef; costaud: EnemyDef; soutien: EnemyDef; caid: EnemyDef },
  phases: Phase2[], bossLines: string[], extra: Partial<Family> = {},
): Family => ({ id, name, gang, poste, region: 0, roster: r, phases, bossLines, ...extra });

/** Région 1, le bistrot de Gaspard : 12 familles puis la Passe (13 stages par cycle). */
export const FAMILIES: Family[] = [
  fam('racines', 'Racines', 'Les Enracinés', 0,
    { sbire: RACINES.CAROTTE, rapide: RACINES.RADIS, tireur: RACINES.PANAIS, costaud: RACINES.BETTERAVE, soutien: RACINES.CELERI, caid: RACINES.BIG_RUTA },
    ['burrow'], ['Big Ruta. Évidemment qu’il a des chevalières.', 'Un rutabaga en fourrure. J’aurai tout vu.']),
  fam('legumineuses', 'Légumineuses', 'La Cosse Nostra', 0, LEGUMINEUSES, ['summon'],
    ['Don Flageolet. On m’a fait une offre que je peux refuser.', 'Un parrain en flageolet. La famille, c’est sacré. Moi, je suis seul.']),
  fam('ete', "Légumes d'été", 'Les Solaires', 0, ETE, ['puddle'],
    ['Une tomate en gilet de cuir. L’été est rude.', 'Elle va éclater. Je le sens. Mes chaussures aussi.']),
  fam('bulbes', 'Bulbes', 'Les Pelures', 0, BULBES, ['shrink'],
    ['Tonton Oignon. Je pleure déjà. Pas d’émotion.', 'Couche après couche. Comme mes cernes.'], { gas: true }),
  fam('boeuf', 'Bœuf', 'Le Syndicat du Bœuf', 1, BOEUF, ['burn'],
    ['Le Baron. En débardeur. À point, j’espère.', 'Un syndicat de steaks. Ils vont réclamer une pause.']),
  fam('agneau', 'Agneau', 'La Bergerie', 1, AGNEAU, ['spin'],
    ['La Couronne. Elle se prend pour une reine. Elle est en os.', 'Un carré qui se croit roi. Classique.']),
  fam('volaille', 'Canard & volaille', 'La Basse-Cour', 1, VOLAILLE, ['volley'],
    ['Madame Magret. Pas d’autographe, merci.', 'Une diva quadrillée. Je vais lui faire un rappel.']),
  fam('charcuterie', 'Charcuterie grillée', 'Les Boyaux', 1, CHARCUTERIE, ['whip'],
    ['Le Vieux Sec. Il était déjà vieux quand j’étais commis.', 'Un saucisson à monocle. Respect. Mais non.']),
  fam('choux', 'Choux', 'Les Choux Furieux', 2, CHOUX, ['root'],
    ['Saint-Honoré. Il va me prêcher le caramel.', 'Une secte de choux. Je savais que la pâtisserie, c’était louche.']),
  fam('tartes', 'Tartes', 'Les Fonds de Tarte', 2, TARTES, ['volley'],
    ['Mamie Clafoutis. Elle crache des noyaux. Comme ma grand-mère.', 'Une mamie. Je ne frappe pas les mamies. Sauf celle-là.']),
  fam('cremes', 'Crèmes & entremets', 'Les Tremblants', 2, CREMES, ['summon'],
    ['Lady Charlotte et sa garde. Très chic. Très friable.', 'Des biscuits en uniforme. On aura tout vu.']),
  fam('fournee', 'Gâteaux & viennoiseries', 'La Fournée', 2, FOURNEE, ['shockwave'],
    ['L’Opéra. Il va chanter. Je vais saigner des oreilles.', 'Un ténor en génoise. Mes tympans sont en vacances.']),
  fam('passe', 'La Passe', 'Tout le Front', 3,
    { ...RACINES_PASSE(), caid: POT_AU_FEU },
    ['summon', 'burn', 'volley'],
    ['Le Pot-au-feu Suprême. Ils ont tous mijoté là-dedans. Même Big Ruta.', 'Le plat du jour, c’est moi. Enfin, c’était prévu comme ça.'],
    { mixed: true }),
];

/** Rôles de base de la Passe (remplacés au hasard par une famille à chaque ennemi). */
function RACINES_PASSE() {
  return { sbire: RACINES.CAROTTE, rapide: RACINES.RADIS, tireur: RACINES.PANAIS, costaud: RACINES.BETTERAVE, soutien: RACINES.CELERI };
}

/**
 * Répliques criées et couleurs propres à un caïd de l'izakaya, quand la phase reprend
 * une mécanique du bistrot (ENNEMIS.md, « Phases des caïds »).
 */
const CRIS: Record<string, { text: string; color?: string }> = {
  poissons: { text: 'Coup de queue !', color: '#bfe6ff' },
  saumure: { text: 'La saumure déborde !', color: '#d9e86a' },
  champignons: { text: 'Spores !', color: '#d8f0a0' },
  friture: { text: 'Toupie !', color: '#ffd46a' },
  riz: { text: 'CLAC !', color: '#ffb050' },
  douceurs: { text: 'Pris dans le mochi !', color: '#ffc8dc' },
};

/** Région 2, l'izakaya : 12 familles puis la Passe (content/izakaya.ts). */
export const FAMILIES_IZAKAYA: Family[] = FAMILLES_IZAKAYA.map((f) => ({ ...f, region: 1, cry: CRIS[f.id] }));

/** Même chose à la Cambuse. */
const CRIS_CAMBUSE: Record<string, { text: string; color?: string }> = {
  lambi: { text: 'POUUUT !', color: '#ffc2a8' },
  courges: { text: 'Pris dans la giraumonade !', color: '#f0a03a' },
  boucaniere: { text: 'Tournebroche !', color: '#ffb070' },
};

/** Région 3, la Cambuse Échouée (content/cambuse.ts). */
export const FAMILIES_CAMBUSE: Family[] = FAMILLES_CAMBUSE.map((f) => ({ ...f, region: 2, cry: CRIS_CAMBUSE[f.id] }));

/** Une région compte toujours 13 stages (12 familles et la Passe). */
export const REGION_LENGTH = 13;
export const STAGES_PER_CYCLE = REGION_LENGTH;

// --- API des régions (utilisée aussi par la carte du monde) ----------------------
// Chaque restaurant a ses versions (V1, V2…) : `game/versions.ts` dit ce que désigne un
// numéro de stage, et quel NIVEAU (difficulté, récompense) il vaut.
// Les index de région partent de 0.

export interface Region {
  index: number;
  id: 'bistrot' | 'izakaya' | 'cambuse';
  /** « Le bistrot de Gaspard ». */
  name: string;
  /** « Bistrot », « Izakaya ». */
  short: string;
  postes: string[];
  /** Décor d'un poste : `themeBase + poste` (render/themes.ts). */
  themeBase: number;
  /** Les 13 stages, dans l'ordre. */
  families: Family[];
}

export const REGIONS: Region[] = [
  { index: 0, id: 'bistrot', name: 'Le bistrot de Gaspard', short: 'Bistrot', postes: POSTES, themeBase: 0, families: FAMILIES },
  { index: 1, id: 'izakaya', name: 'L’izakaya', short: 'Izakaya', postes: POSTES_IZAKAYA, themeBase: 4, families: FAMILIES_IZAKAYA },
  { index: 2, id: 'cambuse', name: 'La Cambuse Échouée', short: 'Cambuse', postes: POSTES_CAMBUSE, themeBase: 8, families: FAMILIES_CAMBUSE },
];

/** Région du stage. */
export function regionOf(stage: number): Region {
  return REGIONS[placeOf(stage).region % REGIONS.length];
}

/**
 * La seule vérité sur les régions libérées : le boss de sa Passe fait partie des caïds vaincus
 * depuis la dernière Grande Tournée (`save.won`). Jamais le record, qui survit à la Tournée.
 */
export function isRegionFree(region: number | Region, won: readonly string[]): boolean {
  const r = typeof region === 'number' ? REGIONS[region] : region;
  return won.includes(r.families[REGION_LENGTH - 1].roster.caid.id);
}

/** Composition des vagues 1 à 10 (par rôle). La 10e est celle du caïd. */
const WAVE_ROLES: Role[][] = [
  ['sbire', 'sbire'],
  ['sbire', 'rapide', 'sbire'],
  ['sbire', 'tireur', 'sbire'],
  ['costaud', 'sbire', 'sbire'],
  ['soutien', 'sbire', 'rapide', 'tireur'],
  ['sbire', 'sbire', 'rapide', 'sbire'],
  ['costaud', 'tireur', 'sbire', 'soutien'],
  ['rapide', 'rapide', 'sbire', 'tireur', 'sbire'],
  ['costaud', 'costaud', 'soutien', 'sbire'],
  ['caid', 'sbire', 'sbire'],
];

export function familyOf(stage: number): Family {
  return regionOf(stage).families[placeOf(stage).step - 1];
}

/** Ennemi d'un rôle pour une famille (la Passe pioche dans les 12 familles de SA région). */
export function enemyFor(f: Family, role: Role): EnemyDef {
  if (!f.mixed || role === 'caid') return f.roster[role];
  return REGIONS[f.region].families[Math.floor(Math.random() * (REGION_LENGTH - 1))].roster[role];
}

export function waveRoles(wave: number): Role[] {
  return WAVE_ROLES[Math.min(WAVES_PER_STAGE, Math.max(1, wave)) - 1];
}

/**
 * Libellé d'un STAGE (un lieu) : « 1-1 » à « 3-4 » (poste-famille) puis « Passe » au bistrot,
 * « Izakaya 1-1 » à « Izakaya Passe » ; « · V2 », « · V3 »… à partir de la deuxième version.
 * Un niveau (record, étoiles) s'écrit « niveau N », jamais avec cette fonction.
 */
export function stageLabel(stage: number): string {
  const p = placeOf(stage);
  const r = regionOf(stage);
  const base = p.step === REGION_LENGTH ? 'Passe' : `${Math.floor((p.step - 1) / 4) + 1}-${((p.step - 1) % 4) + 1}`;
  const named = r.index ? `${r.short} ${base}` : base;
  return p.version > 1 ? `${named} · V${p.version}` : named;
}

/**
 * Renfort des ennemis à partir de l'izakaya : il compense les coups au sabre, cuisinés
 * au fil des stages (un tous les un à deux). Il monte vite entre les niveaux 16 et 20, là où la chaîne se remplit, puis se tasse ;
 * il remonte au niveau 27 puis reste constant. Les dégâts n'en prennent qu'une petite part.
 */
const SABRE_RAMP: Ramp = [[14, 1.2], [16, 1.55], [18, 2.6], [20, 2.8], [22, 2.5], [24, 2.35], [26, 2.1], [27, 3]];
/**
 * Bistrot V2 et au-delà : il n'offre aucune fiche au sabre, sa rampe reste donc bien plus
 * douce que celle de l'izakaya (DESIGN.md, « Versions des restaurants »).
 */
const BISTROT_RAMP: Ramp = [[13, 1.1], [14, 1.375], [18, 1.5], [22, 1.56], [26, 1.375], [27, 3.5]];
/** La Cambuse (niveaux 27 à 39, puis V2…) : rampe propre, calée par simulation à deux héros. */
const CAMBUSE_RAMP: Ramp = [[27, 1.6], [30, 1.54], [33, 1.49], [36, 1.32], [38, 1.27], [39, 1.27]];
const SABRE_DMG_SHARE = 0.12;

type Ramp = [level: number, mul: number][];

export function sabreMul(level: number, region = 1): number {
  const ramp = region === 0 ? BISTROT_RAMP : region === 2 ? CAMBUSE_RAMP : SABRE_RAMP;
  let prev = ramp[0];
  if (level <= prev[0]) return prev[1];
  for (const next of ramp) {
    if (level <= next[0]) return prev[1] + ((next[1] - prev[1]) * (level - prev[0])) / (next[0] - prev[0] || 1);
    prev = next;
  }
  return prev[1];
}

/** Dernier niveau de la première montée : au-delà, la courbe repart adoucie. */
const SOFTEN_AT = 26;

/** Passé le Pot-au-feu, Iris est là : les ennemis encaissent davantage (le duo frappe ~1,5 fois plus). */
export const DUO_HP = 1.3;
/** Au tour suivant : moins fort, pour garder la reprise douce. */
export const DUO_HP_TOUR = 1.1;
/** Seul endroit où le niveau décide du renfort « à deux » (niveau 14 et après, tout restaurant). */
export const duoHpMul = (level: number): number => (level > SOFTEN_AT ? DUO_HP_TOUR : level > STAGES_PER_CYCLE ? DUO_HP : 1);

/**
 * Multiplicateurs de difficulté, calés par simulation (DESIGN.md, « Équilibrage V1.1 » et « V2 »).
 * Ils raisonnent en NIVEAU (`levelOf(stage)`, game/versions.ts) ; `region` ne sert qu'au
 * renfort du sabre.
 * PV : ×1,75 par niveau jusqu'au 13, puis ×1,45 jusqu'au 26.
 * Niveau 27 et après : un cran plus bas à la reprise, puis une montée plus régulière
 * (PV ×1,33, dégâts ×1,25 par niveau) : la Fermeture et la Grande Tournée restent
 * intéressantes sans être obligatoires.
 */
export function enemyHpMul(level: number, wave: number, region = 1): number {
  const first = Math.min(level, STAGES_PER_CYCLE) - 1;
  const after = Math.max(0, level - SOFTEN_AT);
  const soft = after ? 0.75 * 1.33 ** after : 1;
  return 1.75 ** first * 1.45 ** Math.max(0, level - STAGES_PER_CYCLE - after) * soft * sabreMul(level, region) * duoHpMul(level) * (1 + 0.07 * (wave - 1));
}

/** Dégâts : ×1,32 par niveau jusqu'au 26. Le tout premier est adouci pour être gagnable sans rien acheter. */
export function enemyDmgMul(level: number, region = 1): number {
  if (level === 1) return 0.75;
  const after = Math.max(0, level - SOFTEN_AT);
  return 1.32 ** (level - 1 - after) * (after ? 0.75 * 1.25 ** after : 1) * (1 + SABRE_DMG_SHARE * (sabreMul(level, region) - 1));
}

/** Points de vie de base (avant multiplicateurs) : `def.hp` × 10. */
export const HP_UNIT = 10;

/** Dégâts de base par rôle. */
export const ROLE_DMG: Record<Role, number> = {
  sbire: 4,
  rapide: 3,
  tireur: 5,
  costaud: 10,
  soutien: 0,
  caid: 9,
};
