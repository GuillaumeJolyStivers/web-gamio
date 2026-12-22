import type { MapDef } from '../map';
import { AUBERGE_PILOTIS, ECHOPPE, ECHOPPE_SEL, MAISON_BRUNELLE, MAISON_ODON } from './interiors';
import { LISIERE } from './lisiere';
import { VIEILLE_MECHE } from './vieillemeche';
import { COTE, FORET, GROTTE_1, GROTTE_2, MARAIS, SANCT_1, SANCT_2, TOUR_1, TOUR_2 } from './world';

/** Toutes les zones du monde, par identifiant. */
export const MAPS: Record<string, MapDef> = Object.fromEntries(
  [
    VIEILLE_MECHE, LISIERE, MAISON_BRUNELLE, MAISON_ODON, ECHOPPE,
    FORET, GROTTE_1, GROTTE_2, MARAIS, AUBERGE_PILOTIS, TOUR_1, TOUR_2, COTE, ECHOPPE_SEL, SANCT_1, SANCT_2,
  ].map((m) => [m.id, m]),
);

export const START_MAP = VIEILLE_MECHE.id;
