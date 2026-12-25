// La carrière de Noé dans la sauvegarde : son arrivée (HEROS3 §7), ses fiches et leur
// cuisine (COUPS §3). Aucun rendu ici. Rien n'est rétroactif : une fiche ne tombe que
// d'un caïd battu avec lui dans l'équipe.

import { GESTE_NOE, GESTES_DEPART, GESTES_NOE, type GesteDef } from './gestes';
import { NOE } from './noe-contrat';
import type { NoeProfile } from './profile';
import { ING_TYPES, type Larder } from './ingredients';
import { clearedIn, placeOf, stageAt, type Cleared } from './versions';

/** La Cambuse, et le stage de l'arrivée (le premier du Jardin). */
const CAMBUSE = 2;
const JARDIN = 5;
export const NOE_STAGE = stageAt(CAMBUSE, 1, JARDIN);
export const NOE_AFTER = 'madame-langouste';
/** La vague de la scène. */
export const NOE_WAVE = 3;

/**
 * Doit-il arriver ? `scene` : au Jardin, la scène se joue à la 3e vague ; `now` : le joueur
 * est déjà plus loin, il le reçoit tout de suite ; `null` : pas encore.
 */
export function noeArrival(s: { caids: readonly string[]; cleared: Cleared }, stage: number): 'scene' | 'now' | null {
  if (!s.caids.includes(NOE_AFTER)) return null;
  if (clearedIn(s.cleared, CAMBUSE, 1) >= JARDIN || clearedIn(s.cleared, CAMBUSE, 2) > 0) return 'now';
  const p = placeOf(stage);
  return p.region === CAMBUSE && p.version === 1 && p.step >= JARDIN ? 'scene' : null;
}

/** Il rejoint l'équipe avec ses quatre gestes. */
export function meetNoe(p: NoeProfile): void {
  if (p.met) return;
  p.met = true;
  for (const id of GESTES_DEPART) learn(p, id);
}

/** Un geste appris entre dans la chaîne s'il reste un emplacement. */
function learn(p: NoeProfile, id: string): void {
  if (!p.gestes.includes(id)) p.gestes.push(id);
  p.sheets = p.sheets.filter((x) => x !== id);
  if (!p.chain.includes(id) && p.chain.length < p.slots) p.chain.push(id);
}

/**
 * La fiche que ce caïd lui doit (une seule par combat, la plus petite version d'abord).
 * Un geste sans recette est offert tout prêt.
 */
export function grantNoeSheet(p: NoeProfile, caid: string, version: number): GesteDef | null {
  if (!p.met) return null;
  const owed = GESTES_NOE.filter((g) => g.sheet?.caid === caid && g.sheet.version <= version && !p.gestes.includes(g.id) && !p.sheets.includes(g.id))
    .sort((a, b) => a.sheet!.version - b.sheet!.version)[0];
  if (!owed) return null;
  if (owed.needs) p.sheets.push(owed.id);
  else learn(p, owed.id);
  return owed;
}

export function cookNoe(s: { ingredients: Larder }, p: NoeProfile, id: string): boolean {
  const g = GESTE_NOE[id];
  if (!g?.needs || !p.sheets.includes(id) || p.gestes.includes(id)) return false;
  const needs = g.needs;
  if (!ING_TYPES.every((t) => s.ingredients[t] >= (needs[t] ?? 0))) return false;
  for (const t of ING_TYPES) s.ingredients[t] -= needs[t] ?? 0;
  learn(p, id);
  return true;
}

/**
 * La Grande Tournée le fait repartir, comme Iris : il reviendra au début du Jardin.
 * Sa maîtrise, ses talents, ses fiches et ses apparences restent.
 */
export function partirNoe(p: NoeProfile): void {
  if (!p.met) return;
  p.met = false;
  p.parti = true;
}

/** Grande Tournée : les fiches restent, la cuisine est à refaire, les quatre de départ restent. */
export function tourNoe(p: NoeProfile): void {
  if (!p.met) return;
  const ready = p.gestes.filter((id) => !GESTE_NOE[id]?.needs);
  for (const id of p.gestes) if (GESTE_NOE[id]?.needs && !p.sheets.includes(id)) p.sheets.push(id);
  p.gestes = [...new Set([...GESTES_DEPART, ...ready])];
  p.slots = NOE.slotsMin;
  p.chain = GESTES_DEPART.slice(0, p.slots);
}
