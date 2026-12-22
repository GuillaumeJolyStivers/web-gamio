// Combo recommandé : la meilleure chaîne possible avec les coups connus et les
// emplacements ouverts. On estime les dégâts par seconde d'une boucle complète avec
// les règles du combat (dégâts, impacts, cibles, durée d'animation, critiques,
// synergies, maîtrise, garde des gros gabarits), puis on cherche le meilleur ordre.

import { Hero } from '../render/hero';
import { moveAnim } from './moveAnim';
import { masteryOf, tuned, type MasteryXp } from './mastery';
import { synergyFor, type AttackMove } from './moves';

/** Cibles touchées en pratique : la mêlée ne se présente que quelques ennemis à la fois. */
const crowd = (targets: number) => Math.min(2.4, 1 + 0.6 * (targets - 1));
/** Part des dégâts perdue sur la garde des costauds et des caïds (sauf coups lourds). */
const GUARD_LOSS = 0.12;
/** Valeur d'une seconde d'étourdissement : l'ennemi ne frappe plus. */
const STUN_VALUE = 0.1;
/** Largeur de la recherche : chaînes partielles gardées à chaque étape. */
const BEAM = 300;

export interface CritStats {
  crit: number;
  critMul: number;
}

interface Rated {
  dmg: number;
  /** Même coup, critique garanti. */
  sure: number;
  dur: number;
}

function rate(m: AttackMove, level: number, st: CritStats): Rated {
  const d = tuned(m, level);
  const n = crowd(d.targets);
  let base = d.dmg * d.hits * n * (1 + STUN_VALUE * (d.stun ?? 0));
  if (!d.tags.includes('lourd')) base *= 1 - GUARD_LOSS;
  const burn = (d.burn ?? 0) * (d.burnS ?? 3) * n;
  const crit = Math.min(1, st.crit + (d.crit ?? 0));
  return { dmg: base * (1 + crit * (st.critMul - 1)) + burn, sure: base * st.critMul + burn, dur: Hero.duration(moveAnim(m).action) };
}

export interface Recommendation {
  chain: AttackMove[];
  /** Synergies de la boucle. */
  synergies: number;
  /** Gain estimé sur la chaîne actuelle (0,25 = +25 %) ; 0 si elle est déjà la meilleure. */
  gain: number;
}

export function recommendChain(known: AttackMove[], slots: number, mastery: MasteryXp, stats: CritStats, current: AttackMove[]): Recommendation {
  const rated = new Map(known.map((m) => [m, rate(m, masteryOf(mastery[m] ?? 0).level, stats)]));
  const hit = (prev: AttackMove, m: AttackMove): number => {
    const r = rated.get(m)!;
    const syn = prev === m ? null : synergyFor(prev, m);
    return syn ? (syn.crit ? r.sure : r.dmg) * syn.mult : r.dmg;
  };
  /** Dégâts par seconde de la boucle (le premier coup suit le dernier). */
  const score = (c: AttackMove[]): number => {
    let dmg = 0;
    let dur = 0;
    c.forEach((m, i) => {
      dmg += hit(c[(i - 1 + c.length) % c.length], m);
      dur += rated.get(m)!.dur;
    });
    return dur > 0 ? dmg / dur : 0;
  };

  const max = Math.min(slots, known.length);
  const min = Math.min(3, max);
  let best = current.filter((m) => rated.has(m)).slice(0, max);
  const before = score(best);
  let top = best.length >= min ? before : -1;
  let beam: AttackMove[][] = known.map((m) => [m]);
  for (let len = 1; len <= max; len++) {
    if (len > 1) {
      beam = beam
        .flatMap((c) => known.filter((m) => !c.includes(m)).map((m) => [...c, m]))
        .map((c) => ({ c, s: score(c) }))
        .sort((a, b) => b.s - a.s)
        .slice(0, BEAM)
        .map((x) => x.c);
    }
    if (len < min) continue;
    for (const c of beam) {
      const s = score(c);
      if (s > top * 1.001) {
        top = s;
        best = c;
      }
    }
  }
  const synergies = best.filter((m, i) => {
    const prev = best[(i - 1 + best.length) % best.length];
    return prev !== m && synergyFor(prev, m);
  }).length;
  return { chain: best, synergies, gain: before > 0 ? top / before - 1 : 0 };
}
