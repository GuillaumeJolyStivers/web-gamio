// Combo recommandé : la meilleure chaîne possible avec les coups connus et les
// emplacements ouverts. On estime les dégâts par seconde de la boucle telle qu'elle se
// joue (dégâts, impacts, cibles, durée d'animation, critiques, synergies, maîtrise,
// garde des gros gabarits, attente de l'ultime, bonus de variété et talents actifs),
// puis on cherche le meilleur ordre. La comparaison de builds utilise le même calcul.

import { Hero } from '../render/hero';
import { moveAnim } from './moveAnim';
import { masteryOf, tuned, type MasteryXp } from './mastery';
import { ULT_GAP, synergyFor, varietyMul, type AttackMove, type MoveDef } from './moves';
import { T, activeTalents, type TalentId } from './talents';
import type { Cond, Effect, Ev } from './talent-effects';

/** Cibles touchées en pratique : la mêlée ne se présente que quelques ennemis à la fois. */
const CROWD = 2.4;
const crowd = (targets: number) => Math.min(CROWD, 1 + 0.6 * (targets - 1));
/** Part des dégâts perdue sur la garde des costauds et des caïds (sauf coups lourds). */
const GUARD_LOSS = 0.12;
/** Valeur d'une seconde d'étourdissement : l'ennemi ne frappe plus. */
const STUN_VALUE = 0.1;
/** Part des cibles qui sont des costauds ou des caïds (« Levée de filets »). */
const BIG_SHARE = 0.3;
/** Part des coups suivants qui retombent sur une cible déjà entaillée. */
const NICK_OVERLAP = 0.6;
/** Largeur de la recherche : chaînes partielles gardées à chaque étape (moins pour les longues, coûteuses à estimer). */
const beamAt = (len: number): number => (len <= 3 ? 120 : len <= 6 ? 40 : 20);

export interface Fighter {
  crit: number;
  critMul: number;
  /** Talents actifs, avec leur rang (aucun par défaut). Leurs bonus permanents de
   * statistiques sont déjà dans les valeurs reçues (game/talent-stats.ts). */
  talents?: ReadonlyMap<TalentId, number>;
  /** Affinités de la lame portée. */
  heavy?: number;
  quick?: number;
}

interface Rated {
  d: MoveDef;
  dur: number;
}

function rate(m: AttackMove, level: number): Rated {
  return { d: tuned(m, level), dur: Hero.duration(moveAnim(m).action) };
}

/** Part moyenne du temps où chaque condition d'un bonus est vraie (hors tags du coup). */
const UPTIME: Partial<Record<Cond, number>> = {
  boss: 0.15, big: 0.3, stunned: 0.2, low: 0.25, healthy: 0.3, hurtHero: 0.2, crowd: 0.5, sauced: 0.4, duo: 0.6,
};
/** Occurrences par coup joué des événements que le coup lui-même ne dit pas. */
const PER_MOVE: Partial<Record<Ev, number>> = { move: 1, kill: 0.5, hurt: 0.3, wave: 0.12, ability: 0.1, boss: 0.01, lowhp: 0.02 };

/** Les effets en données des talents actifs, au rang pris. */
function effectsOf(talents: Fighter['talents']): { e: Effect; rank: number }[] {
  const ids = talents ? [...talents].flatMap(([id, n]) => Array<TalentId>(n).fill(id)) : [];
  return activeTalents(ids).flatMap((a) => a.fx.map((e) => ({ e, rank: a.rank })));
}

/**
 * Dégâts par seconde de la boucle, pour une attaque et une vitesse de 1. `value` : compte
 * aussi ce que vaut un étourdissement (pour choisir), sinon les dégâts seuls (pour comparer).
 */
function loop(c: AttackMove[], rated: Map<AttackMove, Rated>, st: Fighter, value: boolean): number {
  const n = c.length;
  if (!n) return 0;
  const has = (id: TalentId) => !!st.talents?.has(id);
  const fx = effectsOf(st.talents);
  const variety = varietyMul(n);
  const plain = c.some((m) => !rated.get(m)!.d.ultimate);
  let prev: AttackMove | null = null;
  let since = ULT_GAP;
  let time = 0;
  let broken = -1;
  let stunned = -1;
  let notches = 0;
  let heavies = 0;
  let head = 0;
  let series = 0;
  let synergies = 0;
  let nicked = -1;
  let nickBonus = 0;
  let dmg = 0;
  let dur = 0;
  let at = 0;
  const warm = n * 3;
  const total = warm + (n > 6 ? n * 8 : n * 12);
  for (let k = 0; k < total; k++) {
    if (plain && since < ULT_GAP) while (rated.get(c[at % n])!.d.ultimate) at++;
    const m: AttackMove = c[at % n];
    at++;
    const { d, dur: base } = rated.get(m)!;
    since = d.ultimate ? 0 : since + 1;
    const heavy = d.tags.includes('lourd');
    const quick = d.tags.includes('rapide');
    const body = d.tags.includes('corps');
    const ram = has('belier') && d.tags.includes('charge');
    const syn = prev === m ? null : synergyFor(prev, m);
    // « Lame au repos » : critique garanti après un coup sans l'étiquette.
    const sure = !!d.condCrit && !(prev && rated.get(prev)!.d.tags.includes(d.condCrit.prevNot));
    prev = m;
    series = syn ? Math.min(T.seriesMax, series + 1) : 0;

    let targets = crowd(d.targets);
    if (has('eventail') && quick && d.targets < 99) targets += T.extraTarget;
    if (ram) targets += T.extraTarget * (CROWD - targets);
    // Le dernier impact a parfois son propre multiplicateur (« Le grand plateau »).
    let hit = (d.dmg * (d.hits - 1) + (d.finalDmg ?? d.dmg)) * targets * variety * (syn?.mult ?? 1);
    if (d.vsBig) hit *= 1 + d.vsBig * BIG_SHARE;
    // « Blaff ! » : plus fort sur une cible étourdie (parfois par les capacités).
    if (d.vsStunned) hit *= 1 + d.vsStunned * (time < stunned ? 1 : 0.1);
    if (time < nicked) hit *= 1 + nickBonus * NICK_OVERLAP;
    if (d.nick) hit *= 1 + Math.min(d.nick.max, (d.nick.perHit * (d.hits - 1)) / 2);

    const billot = has('coupBillot') && heavy && ++heavies % T.billotEvery === 0;
    hit *= 1 + (heavy ? st.heavy ?? 0 : 0) + (quick ? st.quick ?? 0 : 0);
    let stun = d.stun ?? 0;
    if (billot) {
      hit *= T.billotMult;
      stun = Math.max(stun, T.billotStun);
    }
    if (has('teteDure')) {
      head += body ? 2 : 1;
      if (head >= T.headEvery) {
        head -= T.headEvery;
        stun = Math.max(stun, T.headStunS);
      }
    }
    if (has('billot') && heavy && (time < stunned || time < broken)) hit *= T.billotBonus;
    if (has('sonne') && time < stunned) hit *= T.dazed;
    if (has('entaille') && quick) hit *= 1 + T.cutBonus * T.cutMax * 0.7;
    if (ram) hit *= T.ramDmg;
    if (has('serie') && series > 1) hit *= 1 + T.seriesBonus * (series - 1);
    if (has('aiguise')) {
      if (heavy) {
        hit *= 1 + T.notchBonus * notches;
        notches = 0;
      } else notches = Math.min(T.notchMax, notches + 1);
    }
    if (has('decoupe') && heavy) hit *= 1.03;
    if (!heavy) hit *= 1 - GUARD_LOSS * (time < broken ? T.brokenGuard : 1);
    if (has('desossage') && heavy) broken = time + T.brokenS;

    const critMul = st.critMul + (heavy && has('trancheNette') ? T.heavyCritMul : 0);
    const crit = syn?.crit || sure ? 1 : Math.min(1, st.crit + (d.crit ?? 0));
    // « Ouvrir la coco » : le dernier impact est toujours critique.
    hit *= 1 + (d.lastCrit && crit < 1 ? crit + (1 - crit) / d.hits : crit) * (critMul - 1);
    hit += (d.burn ?? 0) * (d.burnS ?? 3) * targets * variety;
    if (syn && has('milleTranches') && ++synergies % T.slicesEvery === 0) hit += T.slicesDmg * CROWD;
    if (value) hit *= 1 + STUN_VALUE * stun;

    let cost = base / (has('poignet') && quick ? T.quickRate : 1);
    // Talents décrits en données : bonus conditionnels et effets qui se déclenchent.
    let bonus = 0;
    let flat = 0;
    for (const { e, rank } of fx) {
      if (e.k === 'dmg') {
        const share = e.c === 'lourd' ? +heavy : e.c === 'rapide' ? +quick : e.c === 'corps' ? +body : e.c === 'synergy' ? +!!syn : e.c === 'crit' ? crit : UPTIME[e.c] ?? 0;
        bonus += e.v * rank * share;
      } else if (e.k === 'on') {
        const per = e.ev === 'lourd' ? +heavy : e.ev === 'rapide' ? +quick : e.ev === 'corps' ? +body : e.ev === 'synergy' ? +!!syn : e.ev === 'crit' ? crit : e.ev === 'stun' ? +!!stun : PER_MOVE[e.ev] ?? 0;
        const freq = Math.min(per / (e.every ?? 1), e.cd ? cost / e.cd : 1);
        const a = e.act;
        if (a.a === 'zone') flat += a.x * rank * CROWD * freq;
        else if (a.a === 'splash') flat += a.x * rank * 1.8 * freq;
        else if (a.a === 'burn') flat += a.x * rank * a.s * CROWD * freq;
        else if (a.a === 'buff') bonus += a.v * rank * Math.min(1, (freq * a.s) / cost);
        else if (a.a === 'haste') cost /= 1 + a.v * rank * Math.min(1, (freq * a.s) / cost);
        else if (a.a === 'stun' && value) flat += STUN_VALUE * a.s * rank * (a.all ? CROWD : 1) * freq;
      }
    }
    hit = hit * (1 + bonus) + flat;
    time += cost;
    if (d.nick) {
      nicked = time + d.nick.duration;
      nickBonus = Math.min(d.nick.max, d.nick.perHit * d.hits);
    }
    if (stun) stunned = time + stun;
    if (k >= warm) {
      dmg += hit;
      dur += cost;
    }
  }
  return dur > 0 ? dmg / dur : 0;
}

const ratings = (moves: AttackMove[], mastery: MasteryXp) => new Map(moves.map((m) => [m, rate(m, masteryOf(mastery[m] ?? 0).level)]));

/** Dégâts par seconde estimés d'une chaîne (attaque, vitesse et talents compris). */
export function chainDps(chain: AttackMove[], mastery: MasteryXp, st: Fighter & { atk: number; rate: number }): number {
  return st.atk * st.rate * loop(chain, ratings(chain, mastery), st, false);
}

export interface Recommendation {
  chain: AttackMove[];
  /** Synergies de la boucle. */
  synergies: number;
  /** Gain estimé sur la chaîne actuelle (0,25 = +25 %) ; 0 si elle est déjà la meilleure. */
  gain: number;
}

export function recommendChain(known: AttackMove[], slots: number, mastery: MasteryXp, stats: Fighter, current: AttackMove[]): Recommendation {
  const rated = ratings(known, mastery);
  const score = (c: AttackMove[]): number => loop(c, rated, stats, true);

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
        .slice(0, beamAt(len))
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
