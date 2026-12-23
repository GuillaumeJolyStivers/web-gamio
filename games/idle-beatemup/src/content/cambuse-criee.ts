// BOUCHON posé par K0 : ce fichier est à REMPLACER par le lot (criee).

import { famille, types } from './cambuse-bouchons';
import type { FamilleCambuse, TypesCambuse } from './cambuse';

export const FAMILLES_CRIEE: FamilleCambuse[] = [
  famille('morue', 'Morue', 'Les Dessalés', 0, ['miette-morue:Miette de morue', 'filet-sec:Filet sec', 'saliere:Salière de gros sel', 'morue-entiere:Morue entière', 'bassine-trempage:Bassine de trempage', 'grand-dessale:Le Grand Dessalé'], ['puddle'],
    ['Vingt-quatre heures de trempage et je suis toujours salé !', 'Moi aussi. Et personne ne change mon eau.']),
  famille('recif', 'Poissons du récif', 'Les Écumeurs', 0, ['sardine-bandana:Sardine à bandana', 'poisson-volant:Poisson volant', 'poisson-perroquet:Poisson-perroquet', 'poisson-coffre:Poisson-coffre', 'citron-vert:Citron vert', 'vivaneau:Vivaneau Rouge-Gueule'], ['abordage'],
    ['À l’abordage de l’assiette !', 'C’est toi qui es dedans. Réfléchis.']),
  famille('lambi', 'Lambi et coquillages', 'La Conque', 0, ['chaubette:Chaubette', 'bigorneau:Bigorneau noir', 'oursin-blanc:Oursin blanc', 'lambi:Lambi', 'corne-lambi:Corne de lambi', 'grand-pere-lambi:Grand-Père Lambi'], ['shockwave'],
    ['De mon temps, on tapait le lambi avant de le cuire !', 'De ton temps ? Parfait, on reprend les traditions.']),
  famille('ouassous', 'Ouassous et langouste', 'Les Longues Antennes', 0, ['crevette-pays:Crevette pays', 'crabe-terre:Crabe de terre', 'cirique:Cirique', 'ouassou:Ouassou', 'matoutou:Matoutou', 'madame-langouste:Madame la Langouste'], ['whip'],
    ['Je suis au prix du marché, moi, monsieur !', 'Justement. Je n’ai pas les moyens de te laisser partir.']),
];

export const TYPES_CRIEE: TypesCambuse = types(FAMILLES_CRIEE, 'proteine');
