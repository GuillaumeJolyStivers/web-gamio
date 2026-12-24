// Ce que le joueur fait avec Noé dans les menus : ses améliorations (Fil, Jambes, Poches,
// définies dans economy.ts avec les autres), ses emplacements de chaîne et la cuisine de
// ses gestes sur le garde-manger commun. Aucun rendu : l'éditeur de gestes s'y branchera.

import type { SaveData } from '../core/save';
import { canAfford } from './collection';
import { GESTE_NOE } from './gestes';
import { cookNoe } from './noe-carriere';
import { NOE } from './noe-contrat';

export { NOE_UPGRADES } from './economy';

/** Prix en pièces du 5e au 10e emplacement de geste. */
export const NOE_SLOT_COSTS = [15e6, 60e6, 250e6, 800e6, 2e9, 5e9];

export const noeSlotPrice = (s: SaveData): number | undefined => (s.heroes.noe.slots >= NOE.slotsMax ? undefined : NOE_SLOT_COSTS[s.heroes.noe.slots - NOE.slotsMin]);

export function buyNoeSlot(s: SaveData): boolean {
  const p = s.heroes.noe;
  const price = noeSlotPrice(s);
  if (!p.met || price === undefined || s.coins < price) return false;
  s.coins -= price;
  p.slots++;
  // Le nouvel emplacement prend un geste connu encore inutilisé.
  const spare = p.gestes.find((id) => !p.chain.includes(id));
  if (spare && p.chain.length < p.slots) p.chain.push(spare);
  return true;
}

/** Gestes dont il a la fiche et qu'il n'a pas encore préparés. */
export const gesteTodo = (s: SaveData): string[] => s.heroes.noe.sheets.filter((id) => !!GESTE_NOE[id]?.needs && !s.heroes.noe.gestes.includes(id));
export const gesteReady = (s: SaveData): boolean => gesteTodo(s).some((id) => canAfford(s.ingredients, GESTE_NOE[id].needs!));
export const cookGeste = (s: SaveData, id: string): boolean => s.heroes.noe.met && cookNoe(s, s.heroes.noe, id);
