// Apparence d'Iris et assemblage de ses pièces : la tête (iris-tete.ts), le corps et
// le manteau (iris-corps.ts), les pistolets et le petit matériel (iris-equip.ts).

import { Patron } from './iris-squelette';
import { tete } from './iris-tete';
import { corps } from './iris-corps';
import { materiel } from './iris-equip';

/** Apparence complète ; les identifiants de pièces sont ceux du catalogue sans préfixe. */
export interface IrisLook {
  coiffure: string;
  cheveux: string;
  /** Couleur de la mèche teinte. */
  mecheColor: string;
  yeux: string;
  /** `ronde`, `carree`, `soudeur`, `visiere` ou `aucune`. */
  lunettes: string;
  /** Lunettes pendues au cou plutôt que relevées dans les cheveux. */
  lunettesAuCou: boolean;
  monture: string;
  manteau: string;
  manteauColor: string;
  doublure: string;
  foulard: string;
  foulardColor: string;
  pistolets: string;
  /** Poignées des pistolets. */
  pistoletColor: string;
  pistoletMetal: string;
}

export const IRIS_LOOK: IrisLook = {
  coiffure: 'tornade', cheveux: '#c4521f', mecheColor: '#c2e434', yeux: '#2fa58c',
  lunettes: 'ronde', lunettesAuCou: false, monture: '#d9a441',
  manteau: 'cache', manteauColor: '#7a37a8', doublure: '#bbe032',
  foulard: 'noue', foulardColor: '#bbe032',
  pistolets: 'pompe', pistoletColor: '#7a37a8', pistoletMetal: '#d9a441',
};

/** Sculpte tout : `peau` est le corps opaque, `verre` les réservoirs transparents. */
export function tailler(look: IrisLook): { peau: Patron; verre: Patron } {
  const peau = new Patron();
  const verre = new Patron();
  tete(peau, look);
  corps(peau, look);
  materiel(peau, verre, look);
  return { peau, verre };
}
