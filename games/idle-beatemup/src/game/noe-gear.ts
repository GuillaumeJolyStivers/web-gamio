// Ce que l'équipement et les améliorations de Noé changent, vus depuis la sauvegarde : ses
// réglages de combat (game/noe-mods.ts), ce que vaut un objet pour lui, et son apparence.
// Aucun rendu.

import type { SaveData } from '../core/save';
import { composeNoeLook } from '../content/cosmetics-noe';
import type { NoeLook } from '../render/noe-matiere';
import { noeBoost } from './economy';
import { BONUS_SHARE, SLOTS, capItem, sumStats, totals, type GearSlot, type Item } from './gear';
import { NOE } from './noe-contrat';
import { NOE_CORDAGE, NOE_SLOTS } from './noe-items';
import { noeMods, type NoeMods } from './noe-mods';
import { computeStats } from './stats';

/** Il est arrivé : rien ne tombe pour lui avant, et rien ne le concerne. */
export const noeArrived = (s: SaveData): boolean => s.heroes.noe.met;

export function noeWorn(s: SaveData, eq: Partial<Record<GearSlot, number>> = s.heroes.noe.equipped): Item[] {
  return NOE_SLOTS.map((sl) => s.items.find((i) => i.id === eq[sl]))
    .filter((i): i is Item => !!i)
    .map((i) => (s.grands ? capItem(i, s.runBest) : i));
}

/** Réglages neutres, puis les champs que ses améliorations et son équipement remplissent.
 * Les champs des talents restent neutres : ils s'appliquent ensuite sur le même objet. */
export function noeGearMods(s: SaveData, eq = s.heroes.noe.equipped): NoeMods {
  const worn = noeWorn(s, eq);
  const t = totals(worn);
  const f = sumStats(worn, s.runBest);
  const up = noeBoost(s.heroes.noe.levels);
  return {
    ...noeMods(),
    atkAdd: f.atk * NOE.atkMul,
    atkMul: (1 + BONUS_SHARE * t.atk) * up.atk,
    hpAdd: f.hp * NOE.hpMul,
    hpMul: 1 + BONUS_SHARE * t.hp,
    crit: f.crit + t.crit,
    critMul: t.critMul,
    vitesse: (1 + f.rate) * (1 + Math.min(0.06, t.rate)) * up.vitesse,
    degainage: up.degainage * (1 - Math.min(0.6, t.draw)),
    pare: Math.min(0.5, t.pare),
    appui: up.appui * (1 - Math.min(0.35, t.appui)),
    riposte: 1 + Math.min(0.75, t.riposte),
    regen: f.regen,
    regenPct: t.regen,
  };
}

/** Comparaison globale pour lui : petits coups (vitesse, critique, Paré) × √survie (PV, appuis). */
export function noePower(s: SaveData, eq = s.heroes.noe.equipped): number {
  const worn = SLOTS.map((sl) => s.items.find((i) => i.id === s.equipped[sl])).filter((i): i is Item => !!i);
  const g = computeStats({ levels: s.levels, worn: s.grands ? worn.map((i) => capItem(i, s.runBest)) : worn, tree: s.tree, cap: s.runBest, grands: s.grands }).stats;
  const m = noeGearMods(s, eq);
  const atk = (g.atk * NOE.atkMul + m.atkAdd) * m.atkMul;
  const crit = Math.min(0.75, g.crit + m.crit);
  const dps = atk * m.vitesse * (1 + crit * (g.critMul + m.critMul - 1)) * (1 + 0.3 * m.pare) * (1 + 0.08 * (m.riposte - 1)) * (1 + 0.08 * (1 - m.degainage));
  const hp = (g.maxHp * NOE.hpMul + m.hpAdd) * m.hpMul;
  const ehp = (hp / Math.sqrt(m.appui)) * (1 + 30 * (m.regen / hp + m.regenPct));
  return dps * Math.sqrt(ehp);
}

/** Son apparence : ce qu'il porte, sauf là où le Vestiaire a choisi. */
export function noeLook(s: SaveData): NoeLook {
  const choice = s.heroes.noe.look;
  const look = composeNoeLook(choice);
  for (const it of noeWorn(s)) {
    if (it.slot === 'paire') {
      if (!choice.metal) look.damas = it.rarity >= 3;
      if (!choice.arme) look.nacre = it.rarity >= 4;
    } else if (it.slot === 'harnais') {
      if (!choice.accColor && !choice.accessoire) {
        look.harnais = it.color;
        look.cordage = it.base === NOE_CORDAGE;
      }
    } else if (it.slot === 'chaussures') look.semelle = it.color;
  }
  return look;
}
