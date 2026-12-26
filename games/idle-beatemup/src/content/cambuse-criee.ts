// La Cambuse, poste 1 : la Criée. Morue, poissons du récif, lambi et coquillages,
// ouassous et langouste (CARAIBES.md). Un fichier de modèles par famille.

import type { FamilleCambuse, PhaseCambuse, TypesCambuse } from './cambuse';
import type { EnemyDef, Role } from './types';
import { MORUE } from './cambuse-criee-morue';
import { RECIF } from './cambuse-criee-recif';
import { LAMBI } from './cambuse-criee-lambi';
import { OUASSOUS } from './cambuse-criee-ouassous';

const fam = (
  id: string, name: string, gang: string, roster: Record<Role, EnemyDef>,
  phases: PhaseCambuse[], bossLines: [string, string],
): FamilleCambuse => ({ id, name, gang, poste: 0, roster, phases, bossLines });

export const FAMILLES_CRIEE: FamilleCambuse[] = [
  fam('morue', 'Morue', 'Les Dessalés', MORUE, ['puddle'],
    ['Vingt-quatre heures de trempage et je suis toujours salé !', 'Moi aussi. Et personne ne change mon eau.']),
  fam('recif', 'Poissons du récif', 'Les Écumeurs', RECIF, ['abordage'],
    ['À l’abordage de l’assiette !', 'C’est toi qui es dedans. Réfléchis.']),
  fam('lambi', 'Lambi et coquillages', 'La Conque', LAMBI, ['shockwave'],
    ['De mon temps, on tapait le lambi avant de le cuire !', 'De ton temps ? Parfait, on reprend les traditions.']),
  fam('ouassous', 'Ouassous et langouste', 'Les Longues Antennes', OUASSOUS, ['whip'],
    ['Je suis au prix du marché, moi, monsieur !', 'Justement. Je n’ai pas les moyens de te laisser partir.']),
];

export const TYPES_CRIEE: TypesCambuse = {
  // Morue
  'miette-morue': ['proteine'], 'filet-sec': ['proteine'], saliere: ['legume'], 'morue-entiere': ['proteine'], 'bassine-trempage': ['proteine'], 'grand-dessale': ['proteine', 'lipide'],
  // Poissons du récif
  'sardine-bandana': ['proteine'], 'poisson-volant': ['proteine'], 'poisson-perroquet': ['proteine'], 'poisson-coffre': ['proteine'], 'citron-vert': ['fruit'], vivaneau: ['proteine'],
  // Lambi et coquillages
  chaubette: ['proteine'], bigorneau: ['proteine'], 'oursin-blanc': ['proteine'], lambi: ['proteine'], 'corne-lambi': ['proteine'], 'grand-pere-lambi': ['proteine'],
  // Ouassous et langouste
  'crevette-pays': ['proteine'], 'crabe-terre': ['proteine'], cirique: ['proteine'], ouassou: ['proteine'], matoutou: ['proteine', 'glucide'], 'madame-langouste': ['proteine'],
};
