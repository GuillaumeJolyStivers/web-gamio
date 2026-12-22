// Structure de la progression : stages (1 stage = 1 famille), 10 vagues par stage,
// caïd à la 10e, mise à l'échelle des statistiques.

import type { EnemyDef, Role } from '../content/types';
import { RACINES } from '../content/racines';
import { BULBES, ETE, LEGUMINEUSES } from '../content/legumes';
import { AGNEAU, BOEUF, CHARCUTERIE, VOLAILLE } from '../content/grill';
import { CHOUX, CREMES, FOURNEE, POT_AU_FEU, TARTES } from '../content/patisserie';

/**
 * Comportement du caïd en phase 2 (sous 50 % de PV) :
 * burrow s'enterre et ressurgit · summon appelle des renforts · puddle inonde le sol
 * (Gaspard ralentit) · shrink perd une couche (plus petit, plus rapide) · burn aura de
 * feu · spin tourne comme une scie · volley rafale de projectiles · whip fouet à
 * distance qui attire · root piège Gaspard (caramel) · shockwave onde de choc.
 */
export type Phase2 = 'burrow' | 'summon' | 'puddle' | 'shrink' | 'burn' | 'spin' | 'volley' | 'whip' | 'root' | 'shockwave';

export interface Family {
  id: string;
  name: string;
  gang: string;
  /** Poste de la brigade : 0 légumes, 1 grill, 2 pâtisserie, 3 la Passe. */
  poste: number;
  roster: Record<Role, EnemyDef>;
  bossLines: string[];
  /** Phases spéciales du caïd (une par seuil : 50 %, ou 66 % et 33 %). */
  phases: Phase2[];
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
): Family => ({ id, name, gang, poste, roster: r, phases, bossLines, ...extra });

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

export const STAGES_PER_CYCLE = FAMILIES.length;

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
  return FAMILIES[(stage - 1) % STAGES_PER_CYCLE];
}

/** Ennemi d'un rôle pour une famille (la Passe pioche dans les 12 familles). */
export function enemyFor(f: Family, role: Role): EnemyDef {
  if (!f.mixed || role === 'caid') return f.roster[role];
  return FAMILIES[Math.floor(Math.random() * (STAGES_PER_CYCLE - 1))].roster[role];
}

export function waveRoles(wave: number): Role[] {
  return WAVE_ROLES[Math.min(WAVES_PER_STAGE, Math.max(1, wave)) - 1];
}

/** Libellé : « 1-1 » à « 3-4 » (poste-famille), « Passe », puis « ·2 », « ·3 »… par cycle. */
export function stageLabel(stage: number): string {
  const i = (stage - 1) % STAGES_PER_CYCLE;
  const cycle = Math.floor((stage - 1) / STAGES_PER_CYCLE);
  const base = i === STAGES_PER_CYCLE - 1 ? 'Passe' : `${Math.floor(i / 4) + 1}-${(i % 4) + 1}`;
  return cycle > 0 ? `${base} ·${cycle + 1}` : base;
}

/** Multiplicateurs de difficulté. Courbe longue (plusieurs jours) : exponentielle douce. */
export function enemyHpMul(stage: number, wave: number): number {
  return 1.55 ** (stage - 1) * (1 + 0.07 * (wave - 1));
}

export function enemyDmgMul(stage: number): number {
  return 1.32 ** (stage - 1);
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

/** Chance qu'un ennemi lâche son ingrédient, selon son rôle. */
export const DROP_CHANCE: Record<Role, number> = { sbire: 0.35, rapide: 0.4, tireur: 0.5, costaud: 1, soutien: 0.6, caid: 1 };

const ALL_DEFS: EnemyDef[] = FAMILIES.flatMap((f) => Object.values(f.roster));

/** Nom affiché d'un ingrédient (identifiant = id de l'ennemi). */
export function ingredientName(id: string): string {
  const d = ALL_DEFS.find((x) => x.id === id);
  return d ? (d.ingredient ?? d.name) : id;
}
