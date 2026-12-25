// « Chaîne recommandée » de Noé : la meilleure boucle de dominos avec les gestes connus,
// pour un caïd seul, une mêlée ou la ligne arrière. On estime les dégâts par seconde de la
// boucle telle qu'elle se joue (coups, durée d'animation, dégaine quand la chaîne casse,
// Cadence, cibles touchées, bonus du geste, maîtrise, et ce que vaut le Paré posé), puis
// on cherche le meilleur ordre par faisceau.

import { NOE_ACTIONS } from '../render/noe';
import { GESTE_NOE, type GesteDef } from './gestes';
import { masteryOf } from './mastery';
import { NOE, PARE, noeVarietyMul } from './noe-contrat';

export type NoeSituation = 'caid' | 'melee' | 'arriere';
export const SITUATIONS: [NoeSituation, string][] = [['caid', 'Caïd'], ['melee', 'Mêlée'], ['arriere', 'Ligne arrière']];

/** Largeur du faisceau. */
const BEAM = 60;

/** Ce qu'un geste vaut pour la situation, hors Cadence : dégâts en multiple de son attaque. */
function value(g: GesteDef, mode: NoeSituation, level: number): number {
  const x = g.fx;
  const targets = g.targets + (level >= 3 ? 1 : 0);
  // Les cibles en plus reçoivent 60 % par coup, au plus 2,4 fois le total d'une cible.
  const extra = x.spread ? 0 : Math.min(1.4, 0.6 * (targets - 1));
  let d = g.hits * g.dmg * (level >= 10 ? 1.1 : 1);
  if (mode === 'melee') d *= 1 + extra * 0.8;
  if (mode === 'arriere') d *= (1 + Math.min(1, extra) * 0.3) * (x.reach2 ? 1.35 : 1);
  if (x.bonus) {
    const often: Partial<Record<string, number>> = {
      caid: mode === 'caid' ? 1 : 0, tireur: mode === 'arriere' ? 0.8 : 0.15, soutien: mode === 'arriere' ? 0.3 : 0.1, costaud: mode === 'melee' ? 0.3 : 0.1,
    };
    const share = x.bonus.roles.reduce((s, r) => s + (often[r] ?? 0), 0);
    d *= 1 + (x.bonus.mul - 1) * Math.min(1, share);
  }
  if (x.finisher) d *= 1 + x.finisher.per * (mode === 'caid' ? 8 : 4);
  if (x.critLast) d *= 1 + 0.8 / g.hits;
  if (x.critPlus) d *= 1 + x.critPlus * 0.8;
  if (x.below) d *= mode === 'melee' ? 1.1 : 1.03;
  if (x.splash && mode === 'melee') d += x.splash * 2;
  // Carapace, garde et bouclier : surtout utiles contre les gros.
  const big = mode === 'caid' ? 1 : mode === 'melee' ? 0.4 : 0.15;
  d += ((x.shell ?? 0) * 0.15 + (x.guardCut ? 0.2 : 0) + (x.ignoreGuard ? 0.12 : 0) + (x.rip ? 0.2 : 0)) * big;
  if (x.ignoreShield) d += 0.08;
  // La survie compte un peu : il est fragile.
  d += (x.weaken ? x.weaken.k * 0.4 : 0) + (x.untouchable ? 0.12 : 0) + (x.stun ? x.stun * 0.25 : 0) + (x.blind ? 0.08 : 0);
  d += (x.appuiTargets && mode === 'melee' ? 0.1 : 0) + (x.hasteAppui ? 0.06 : 0) + (x.appuiCrans ? 0.05 : 0);
  return d;
}

/** Crans que le geste pose sur sa cible. */
function crans(g: GesteDef, level: number): number {
  const x = g.fx;
  return g.hits / PARE.every + (x.pare ?? 0) + (level >= 6 ? 1 : 0) + (x.pareEvery ? g.hits / x.pareEvery : 0) + (x.careCrit ? g.hits * 0.25 : 0) + (x.nextPare ? 3 : 0) + (x.finisher?.then ?? 0) * 0.5;
}

/** Valeur par seconde de la boucle (le dernier geste raccorde, ou non, au premier). */
export function scoreNoeChain(chain: readonly string[], mastery: Record<string, number>, mode: NoeSituation): number {
  const gs = chain.map((id) => GESTE_NOE[id]).filter(Boolean);
  if (!gs.length) return 0;
  let cad = 0;
  let prev = gs[gs.length - 1];
  let dmg = 0;
  let time = 0;
  let pare = 0;
  // Deux tours pour que la Cadence s'installe ; seul le second compte.
  for (let turn = 0; turn < 2; turn++) {
    for (const g of gs) {
      const chained = prev.finit === g.prend;
      cad = chained ? Math.min(NOE.cadence.max, cad + 1) : 0;
      prev = g;
      if (!turn) continue;
      const level = masteryOf(mastery[g.id] ?? 0).level;
      dmg += value(g, mode, level) * (1 + NOE.cadence.bonus * cad);
      time += NOE_ACTIONS[g.id].dur + (chained ? 0 : NOE.draw);
      pare += crans(g, level);
    }
  }
  // Le Paré : plafonné, et plus long à monter qu'à profiter sur un ennemi qui tombe vite.
  const stacks = Math.min(PARE.max, (pare / time) * (mode === 'caid' ? 3 : mode === 'melee' ? 1.2 : 1.5));
  // La variété : chaque geste de plus dans la boucle renforce tous les autres.
  return (dmg / time) * (1 + stacks * (mode === 'caid' ? PARE.ownBoss + PARE.boss : PARE.own)) * noeVarietyMul(gs.length);
}

/** Raccords par boucle. */
export const links = (chain: readonly string[]): number =>
  chain.length < 2 ? 0 : chain.filter((id, i) => GESTE_NOE[id].finit === GESTE_NOE[chain[(i + 1) % chain.length]].prend).length;

export interface NoeReco {
  chain: string[];
  links: number;
  /** Gain estimé sur la chaîne actuelle (0,1 : +10 %). */
  gain: number;
}

export function recommendNoe(known: readonly string[], slots: number, mastery: Record<string, number>, mode: NoeSituation, current: readonly string[] = []): NoeReco {
  const ids = known.filter((id) => GESTE_NOE[id]);
  const len = Math.min(slots, ids.length);
  let best: string[] = [];
  let bestScore = -1;
  let beam: string[][] = ids.map((id) => [id]);
  for (let n = 1; n <= len; n++) {
    const scored = beam.map((c) => ({ c, s: scoreNoeChain(c, mastery, mode) })).sort((a, b) => b.s - a.s);
    // Une boucle plus courte peut valoir mieux : on la garde, à partir de quatre gestes.
    if (n >= Math.min(4, len) && scored[0] && scored[0].s > bestScore) {
      best = scored[0].c;
      bestScore = scored[0].s;
    }
    if (n === len) break;
    const seen = new Set<string>();
    beam = [];
    for (const { c } of scored) {
      if (seen.size >= BEAM) break;
      // Mêmes gestes et même dernier : un seul représentant.
      const key = `${[...c].sort().join()}|${c[c.length - 1]}`;
      if (seen.has(key)) continue;
      seen.add(key);
      for (const id of ids) if (!c.includes(id)) beam.push([...c, id]);
    }
  }
  const now = scoreNoeChain(current, mastery, mode);
  if (current.length && now >= bestScore) return { chain: [...current], links: links(current), gain: 0 };
  return { chain: best, links: links(best), gain: now > 0 ? bestScore / now - 1 : 0 };
}
