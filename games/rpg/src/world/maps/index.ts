import type { MapDef } from '../map';
import { ECHOPPE, MAISON_BRUNELLE, MAISON_ODON } from './interiors';
import { LISIERE } from './lisiere';
import { VIEILLE_MECHE } from './vieillemeche';

/** Toutes les zones du monde, par identifiant. */
export const MAPS: Record<string, MapDef> = {
  [VIEILLE_MECHE.id]: VIEILLE_MECHE,
  [LISIERE.id]: LISIERE,
  [MAISON_BRUNELLE.id]: MAISON_BRUNELLE,
  [MAISON_ODON.id]: MAISON_ODON,
  [ECHOPPE.id]: ECHOPPE,
};

export const START_MAP = VIEILLE_MECHE.id;
