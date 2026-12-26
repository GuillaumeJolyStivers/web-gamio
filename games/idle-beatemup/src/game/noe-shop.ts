// Ce que le joueur fait avec Noé dans les menus : ses améliorations (Fil, Jambes, Poches,
// définies dans economy.ts avec les autres), ses emplacements de chaîne, la cuisine de ses
// gestes sur le garde-manger commun et ses builds enregistrés. Aucun rendu : l'éditeur de
// gestes (ui/noe-chain.ts) s'y branche.

import type { SaveData } from '../core/save';
import { canAfford } from './collection';
import { GESTE_NOE } from './gestes';
import type { GearSlot } from './gear';
import { NOE_SLOTS } from './gear';
import { cookNoe } from './noe-carriere';
import { NOE } from './noe-contrat';
import { caidsBeaten, type NoeBuild } from './profile';
import { validTalents } from './talents';
import { noePoints } from './talents-noe-acts';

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

/** Pose un geste sur un emplacement ; déjà en place ailleurs, les deux sont échangés. */
export function placeGeste(chain: readonly string[], i: number, id: string): string[] {
  const out = [...chain];
  const j = out.indexOf(id);
  const at = Math.min(i, out.length);
  if (j >= 0) {
    if (at < out.length) [out[j], out[at]] = [out[at], out[j]];
    else out.push(...out.splice(j, 1));
  } else out[at] = id;
  return out;
}

// --- Builds ------------------------------------------------------------------------

export function noeSnapshot(s: SaveData, name: string): NoeBuild {
  const p = s.heroes.noe;
  const equipped: NonNullable<NoeBuild['equipped']> = {};
  for (const sl of NOE_SLOTS) {
    const it = s.items.find((i) => i.id === p.equipped[sl]);
    if (it) equipped[sl] = { id: it.id, name: it.name };
  }
  return { name, chain: [...p.chain], consigne: p.consigne, talents: [...p.talents], equipped };
}

export interface NoeLoaded {
  chain: string[];
  consigne: NoeBuild['consigne'];
  talents: string[];
  equipped: Partial<Record<GearSlot, number>>;
  /** Objets du build qui ne sont plus là : l'objet porté reste. */
  missing: { slot: GearSlot; name: string }[];
}

/** Ce que donnerait le build aujourd'hui, sans rien modifier. */
export function noeResolve(s: SaveData, b: NoeBuild): NoeLoaded {
  const p = s.heroes.noe;
  const equipped = { ...p.equipped };
  const missing: NoeLoaded['missing'] = [];
  for (const sl of NOE_SLOTS) {
    const ref = b.equipped?.[sl];
    if (!ref) continue;
    if (s.items.some((i) => i.id === ref.id && i.slot === sl)) equipped[sl] = ref.id;
    else missing.push({ slot: sl, name: ref.name });
  }
  // Gestes oubliés depuis (Grande Tournée) : retirés ; emplacements d'alors non rachetés : coupés.
  const chain = [...new Set(b.chain.filter((id) => p.gestes.includes(id)))].slice(0, p.slots);
  const points = noePoints(s, caidsBeaten(s));
  return { chain: chain.length ? chain : [...p.chain], consigne: b.consigne, talents: validTalents(b.talents, points.total, 'noe'), equipped, missing };
}
