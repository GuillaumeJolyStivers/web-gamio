// Les bonus de talents permanents appliqués aux statistiques (combat, comparaison de builds).

import type { HeroStats } from './combat';
import type { TalentRuntime } from './talent-effects';

export function withTalentStats<S extends HeroStats>(st: S, tk: Pick<TalentRuntime, 'stat'>): S {
  const mul = (v: number, k: 'atk' | 'hp' | 'rate' | 'regen' | 'armor') => v * Math.max(0.2, 1 + tk.stat(k));
  const add = (v: number | undefined, k: 'heavy' | 'quick' | 'reduc') => (tk.stat(k) ? (v ?? 0) + tk.stat(k) : v);
  return {
    ...st,
    atk: mul(st.atk, 'atk'), maxHp: Math.round(mul(st.maxHp, 'hp')), rate: mul(st.rate, 'rate'), regen: mul(st.regen, 'regen'),
    armor: st.armor === undefined ? undefined : mul(st.armor, 'armor'),
    crit: st.crit + tk.stat('crit'), critMul: st.critMul + tk.stat('critMul'),
    heavy: add(st.heavy, 'heavy'), quick: add(st.quick, 'quick'), reduc: add(st.reduc, 'reduc'),
  };
}
