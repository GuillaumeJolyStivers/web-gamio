// Structure de la progression : stages (1 stage = 1 famille), 10 vagues par stage,
// caïd à la 10e, mise à l'échelle des statistiques.

import type { EnemyDef, Role } from '../content/types';
import { RACINES } from '../content/racines';
import { BULBES, ETE, LEGUMINEUSES } from '../content/legumes';
import { AGNEAU, BOEUF, CHARCUTERIE, VOLAILLE } from '../content/grill';
import { CHOUX, CREMES, FOURNEE, POT_AU_FEU, TARTES } from '../content/patisserie';
import { FAMILLES_IZAKAYA, POSTES_IZAKAYA, type PhaseIzakaya } from '../content/izakaya';

/**
 * Comportement du caïd à partir d'un seuil de PV (`PHASE_MARKS` dans combat.ts) :
 * burrow s'enterre et ressurgit · summon appelle des renforts · puddle inonde le sol
 * (Gaspard ralentit) · shrink perd une couche (plus petit, plus rapide) · burn aura de
 * feu · spin tourne comme une scie · volley rafale de projectiles · whip fouet à
 * distance qui attire · root piège Gaspard (caramel) · shockwave onde de choc ·
 * shell se referme dans sa coquille · ink jets d'encre · tangle ficelle Gaspard ·
 * tide déclenche sa propre marée.
 */
export type Phase2 = PhaseIzakaya;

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

/** Une région compte toujours 13 stages (12 familles et la Passe). */
export const REGION_LENGTH = 13;
export const STAGES_PER_CYCLE = REGION_LENGTH;

// --- API des régions (utilisée aussi par la carte du monde) ----------------------
// Les régions se suivent : stages 1-13 le bistrot, 14-26 l'izakaya. Au-delà, on refait
// le tour des deux régions (stages 27-39 puis 40-52, etc.), en plus difficile : les
// multiplicateurs de PV et de dégâts continuent simplement de monter avec le stage.
// Les index de région partent de 0.

export interface Region {
  index: number;
  id: 'bistrot' | 'izakaya';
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
];

/** Stages d'un tour du monde (toutes les régions). */
export const WORLD_LENGTH = REGIONS.length * REGION_LENGTH;

/** Région du stage. */
export function regionOf(stage: number): Region {
  return REGIONS[Math.floor((Math.max(1, stage) - 1) / REGION_LENGTH) % REGIONS.length];
}

/** Tour du monde du stage : 0 au premier passage, 1 ensuite… */
export function tourOf(stage: number): number {
  return Math.floor((Math.max(1, stage) - 1) / WORLD_LENGTH);
}

/** Premier stage d'une région (au tour demandé). */
export function firstStage(region: number | Region, tour = 0): number {
  const i = typeof region === 'number' ? region : region.index;
  return tour * WORLD_LENGTH + i * REGION_LENGTH + 1;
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
  return regionOf(stage).families[(Math.max(1, stage) - 1) % REGION_LENGTH];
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
 * Libellé : « 1-1 » à « 3-4 » (poste-famille) puis « Passe » au bistrot, « Izakaya 1-1 » à
 * « Izakaya Passe » ensuite ; « ·2 », « ·3 »… à partir du deuxième tour du monde.
 */
export function stageLabel(stage: number): string {
  const i = (Math.max(1, stage) - 1) % REGION_LENGTH;
  const r = regionOf(stage);
  const tour = tourOf(stage);
  const base = i === REGION_LENGTH - 1 ? 'Passe' : `${Math.floor(i / 4) + 1}-${(i % 4) + 1}`;
  const named = r.index ? `${r.short} ${base}` : base;
  return tour > 0 ? `${named} ·${tour + 1}` : named;
}

/**
 * Renfort des ennemis à partir de l'izakaya : il compense les coups au sabre, cuisinés
 * au fil des stages (un tous les un à deux). Il monte vite entre les stages 16 et 20, là où la chaîne se remplit, puis se tasse ;
 * il remonte au stage 27 puis reste constant. Les dégâts n'en prennent qu'une petite part.
 */
const SABRE_RAMP: [stage: number, mul: number][] = [[14, 1], [16, 1.3], [18, 2.15], [20, 2.35], [22, 2.1], [24, 1.95], [26, 1.75], [27, 2.5]];
const SABRE_DMG_SHARE = 0.12;

export function sabreMul(stage: number): number {
  let prev = SABRE_RAMP[0];
  if (stage <= prev[0]) return prev[1];
  for (const next of SABRE_RAMP) {
    if (stage <= next[0]) return prev[1] + ((next[1] - prev[1]) * (stage - prev[0])) / (next[0] - prev[0] || 1);
    prev = next;
  }
  return prev[1];
}

/**
 * Multiplicateurs de difficulté, calés par simulation (DESIGN.md, « Équilibrage V1.1 » et « V2 »).
 * PV : ×1,75 par stage sur le premier passage du bistrot, puis ×1,45 à l'izakaya.
 * Deuxième tour (stage 27 et après) : un cran plus bas à la reprise, puis une montée plus
 * régulière (PV ×1,33, dégâts ×1,25 par stage) : la Fermeture et la Grande Tournée restent
 * intéressantes sans être obligatoires.
 */
/** Passé le Pot-au-feu, Iris est là : les ennemis encaissent davantage (le duo frappe ~1,5 fois plus). */
export const DUO_HP = 1.3;
/** Au tour suivant : moins fort, pour garder la reprise douce. */
export const DUO_HP_TOUR = 1.1;
/** Seul endroit où le numéro de stage décide du renfort « à deux » (izakaya et après). */
export const duoHpMul = (stage: number): number => (stage > WORLD_LENGTH ? DUO_HP_TOUR : stage > REGION_LENGTH ? DUO_HP : 1);

export function enemyHpMul(stage: number, wave: number): number {
  const first = Math.min(stage, STAGES_PER_CYCLE) - 1;
  const after = Math.max(0, stage - WORLD_LENGTH);
  const tour = after ? 0.75 * 1.33 ** after : 1;
  return 1.75 ** first * 1.45 ** Math.max(0, stage - STAGES_PER_CYCLE - after) * tour * sabreMul(stage) * duoHpMul(stage) * (1 + 0.07 * (wave - 1));
}

/** Dégâts : ×1,32 par stage au premier tour. Le tout premier est adouci pour être gagnable sans rien acheter. */
export function enemyDmgMul(stage: number): number {
  if (stage === 1) return 0.75;
  const after = Math.max(0, stage - WORLD_LENGTH);
  return 1.32 ** (stage - 1 - after) * (after ? 0.75 * 1.25 ** after : 1) * (1 + SABRE_DMG_SHARE * (sabreMul(stage) - 1));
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
