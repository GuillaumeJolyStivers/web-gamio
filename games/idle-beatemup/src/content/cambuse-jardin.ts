// Région 3, poste 2 : le Jardin. Racines pays, bananes, courges et légumes, fruits
// (CARAIBES.md, section 2). Un fichier par famille.

import type { FamilleCambuse, TypesCambuse } from './cambuse';
import { RACINES_PAYS } from './cambuse-jardin-racines';
import { BANANES } from './cambuse-jardin-bananes';
import { COURGES } from './cambuse-jardin-courges';
import { FRUITS } from './cambuse-jardin-fruits';

export const FAMILLES_JARDIN: FamilleCambuse[] = [
  {
    id: 'racines-pays', name: 'Racines pays', gang: 'Les Déterrés', poste: 1, roster: RACINES_PAYS, phases: ['burrow'],
    bossLines: ['Cru, je suis redoutable !', 'Vrai. C’est pour ça qu’ici on râpe, on presse, et on cuit.'],
  },
  {
    id: 'bananes', name: 'Bananes', gang: 'Le Régime', poste: 1, roster: BANANES, phases: ['shrink'],
    bossLines: ['Tout le Régime est derrière moi !', 'Un régime. Le seul que je vais finir.'],
  },
  {
    id: 'courges', name: 'Courges et légumes', gang: 'Les Gourdes', poste: 1, roster: COURGES, phases: ['root'],
    bossLines: ['Personne ne m’a jamais fait le tour !', 'Je vais te faire en quartiers. C’est plus court.'],
  },
  {
    id: 'fruits', name: 'Fruits', gang: 'La Bande à Maracudja', poste: 1, roster: FRUITS, phases: ['summon'],
    bossLines: ['J’ai la tête dure !', 'Et de l’eau dedans. Ça explique les décisions.'],
  },
];

export const TYPES_JARDIN: TypesCambuse = {
  'patate-douce': ['glucide'], curcuma: ['legume'], dachine: ['glucide'], igname: ['glucide'], siguine: ['legume'], 'barbe-manioc': ['glucide'],
  'ti-nain': ['glucide'], 'figue-pomme': ['fruit'], 'banane-pesee': ['glucide', 'lipide'], regime: ['fruit'], 'feuille-bananier': ['legume'], 'commandant-plantain': ['glucide', 'fruit'],
  'concombre-pays': ['legume'], 'pois-angole': ['proteine', 'legume'], gombo: ['legume'], christophine: ['legume'], belangere: ['legume'], 'sire-giraumon': ['legume'],
  goyave: ['fruit'], quenette: ['fruit'], maracudja: ['fruit'], corossol: ['fruit'], 'pomme-cannelle': ['fruit'], 'quartier-maitre-coco': ['lipide', 'fruit'],
};
