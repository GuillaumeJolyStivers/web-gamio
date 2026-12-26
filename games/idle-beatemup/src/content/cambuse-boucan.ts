// Région 3, poste 3, le Boucan : quatre familles (CARAIBES.md), leurs phases, les
// répliques et les types nutritionnels. Un fichier par famille.

import type { FamilleCambuse, TypesCambuse } from './cambuse';
import { EPICES } from './cambuse-boucan-epices';
import { BOUCANIERE } from './cambuse-boucan-boucane';
import { FRITS } from './cambuse-boucan-frits';
import { DOUX_AMERS } from './cambuse-boucan-douceurs';

export const FAMILLES_BOUCAN: FamilleCambuse[] = [
  {
    id: 'epices', name: 'Épices', gang: 'Les Brûlants', poste: 2, roster: EPICES, phases: ['burn'],
    bossLines: ['Goûte-moi, si tu l’oses !', 'Non. J’ai goûté à vingt ans. J’ai encore chaud.'],
  },
  {
    id: 'boucaniere', name: 'Boucané et boudin', gang: 'La Boucanière', poste: 2, roster: BOUCANIERE, phases: ['spin'],
    bossLines: ['Six heures dans la fumée, et pas une ride !', 'Si. Toute la peau.'],
  },
  {
    id: 'frits', name: 'Beignets et pâtes', gang: 'Les Frits', poste: 2, roster: FRITS, phases: ['volley'],
    bossLines: ['Je suis plein à craquer !', 'Sandwich qui avoue. On n’a même pas à l’interroger.'],
  },
  {
    id: 'doux-amers', name: 'Douceurs', gang: 'Les Doux-Amers', poste: 2, roster: DOUX_AMERS, phases: ['perroquet'],
    bossLines: ['Mon mari est parti en mer chercher du pain…', 'Depuis quand ? Ah. Il a trouvé une boulangerie.'],
  },
];

export const TYPES_BOUCAN: TypesCambuse = {
  cive: ['legume'], 'piment-vege': ['legume'], 'bois-dinde': ['legume'], gingembre: ['legume'],
  'colombo-poudre': ['legume', 'glucide'], bondamanjak: ['fruit'],
  'boudin-creole': ['lipide', 'proteine'], 'queue-salee': ['lipide', 'proteine'], 'aile-boucanee': ['proteine'],
  'travers-boucane': ['proteine', 'lipide'], 'colombo-cabri': ['proteine'], 'boucan-fume': ['proteine', 'lipide'],
  accra: ['glucide', 'proteine'], dombre: ['glucide'], kassave: ['glucide'], 'pain-beurre': ['glucide', 'lipide'],
  'bassine-friture': ['lipide'], 'gros-bokit': ['glucide', 'lipide'],
  'sucre-coco': ['glucide', 'lipide'], canne: ['glucide'], 'sorbet-coco': ['lipide', 'glucide'],
  'blanc-manger': ['lipide', 'glucide'], 'confiture-goyave': ['fruit'], 'veuve-tourment': ['glucide', 'fruit'],
};
