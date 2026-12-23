// Statistiques finales de Gaspard et leur origine. Une seule chaîne de calcul, celle
// du combat : base → améliorations → équipement → Carte du chef. Le détail affiché au
// Vestiaire relit les valeurs après chaque étape, il ne les recalcule pas à part.

import { coinMul, emptyLevels, statsFrom, UPGRADE_BY_ID, type Levels, type UpgradeId } from './economy';
import { applyGear, power, totals, SLOT_LABEL, type AffixKey, type Item } from './gear';
import { effects, renownOf, type Tree, type TreeEffects } from './prestige';
import { healPerSecond, REST_MUL, type HeroStats } from './combat';
import { fmt } from './economy';

export interface StatInput {
  levels: Levels;
  worn: readonly Item[];
  tree: Tree;
  /** Grandes Tournées faites : la Renommée (game/prestige.ts). */
  grands?: number;
}

/** La Carte du chef par-dessus l'équipement. */
export function applyTree(st: HeroStats, fx: TreeEffects): HeroStats {
  return { ...st, atk: st.atk * fx.atk, maxHp: Math.round(st.maxHp * fx.hp), rate: st.rate * fx.rate };
}

export interface Computed {
  stats: HeroStats;
  coins: number;
  /** Comparaison globale : dégâts × √survie × pièces^0,3. */
  power: number;
}

export function computeStats({ levels, worn, tree, grands = 0 }: StatInput): Computed {
  const gear = totals([...worn]);
  const fx = effects(tree);
  const renown = renownOf(grands);
  const chef = applyTree(applyGear(statsFrom(levels), gear), fx);
  const stats = { ...chef, atk: chef.atk * renown };
  const coins = coinMul(levels) * (1 + gear.coins) * fx.coins * renown;
  return { stats, coins, power: power(stats, coins) };
}

export interface StatLine {
  label: string;
  value: string;
  /** « base 10 », « Affûtage +60 », « couteau +45 % »… */
  origin: string[];
}

const dec = (n: number, d = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const big = (n: number) => (n < 100 ? dec(n, 1) : fmt(Math.round(n)));
const pct = (n: number, d = 1) => `${dec(n * 100, d)} %`;

export function statLines(input: StatInput): StatLine[] {
  const { levels, worn, tree } = input;
  const s0 = statsFrom(emptyLevels());
  const s1 = statsFrom(levels);
  const fx = effects(tree);
  const end = computeStats(input);
  const up = (id: UpgradeId) => `${UPGRADE_BY_ID[id].name} niv. ${levels[id]}`;
  const gear = (k: AffixKey, show: (v: number) => string) =>
    worn.flatMap((it) => it.affixes.filter((a) => a.k === k).map((a) => `${SLOT_LABEL[it.slot].toLowerCase()} ${show(a.v)}`));
  const keep = (list: (string | false)[]) => list.filter((x): x is string => !!x);
  const mulPct = (v: number) => `+${pct(v)}`;
  const chef = (m: number) => m !== 1 && `Carte du chef ×${dec(m)}`;
  const renowned = !!input.grands && `Renommée ×${dec(renownOf(input.grands))}`;

  return [
    {
      label: 'Attaque', value: big(end.stats.atk),
      origin: keep([`base ${big(s0.atk)}`, levels.affutage > 0 && `${up('affutage')} +${big(s1.atk - s0.atk)}`, ...gear('atk', mulPct), chef(fx.atk), renowned]),
    },
    {
      label: 'PV', value: big(end.stats.maxHp),
      origin: keep([`base ${big(s0.maxHp)}`, levels.endurance > 0 && `${up('endurance')} +${big(s1.maxHp - s0.maxHp)}`, ...gear('hp', mulPct), chef(fx.hp)]),
    },
    {
      label: 'Vitesse des coups', value: `×${dec(end.stats.rate)}`,
      origin: keep(['base ×1', levels.cadence > 0 && `${up('cadence')} +${dec(s1.rate - s0.rate)}`, ...gear('rate', mulPct), chef(fx.rate)]),
    },
    {
      label: 'Chance de critique', value: pct(end.stats.crit),
      origin: keep([`base ${pct(s0.crit)}`, levels.oeil > 0 && `${up('oeil')} +${pct(s1.crit - s0.crit)}`, ...gear('crit', (v) => `+${dec(v * 100, 1)} pts`), end.stats.crit >= 0.75 && 'plafond 75 %']),
    },
    {
      label: 'Dégâts critiques', value: `×${dec(end.stats.critMul)}`,
      origin: keep([`base ×${dec(s0.critMul)}`, levels.oeil > 0 && `${up('oeil')} +${dec(s1.critMul - s0.critMul)}`, ...gear('critMul', (v) => `+${dec(v)}`)]),
    },
    {
      label: 'Récupération', value: `${big(healPerSecond(end.stats))} PV/s`,
      origin: keep([
        `base ${dec(s0.regen)} PV/s`, levels.recup > 0 && `${up('recup')} +${big(s1.regen - s0.regen)}`,
        ...gear('regen', (v) => `+${dec(v * 100)} % des PV max (+${big(v * end.stats.maxHp)} PV/s)`), `×${REST_MUL} entre deux vagues`,
      ]),
    },
    {
      label: 'Encaissement', value: end.stats.reduc ? `−${pct(end.stats.reduc)}` : '0 %',
      origin: keep(['base 0 %', ...gear('reduc', (v) => `−${pct(v)}`), (end.stats.reduc ?? 0) >= 0.5 && 'plafond 50 %']),
    },
    {
      label: 'Pièces', value: `×${dec(end.coins)}`,
      origin: keep(['base ×1', levels.pourboire > 0 && `${up('pourboire')} +${dec(coinMul(levels) - 1)}`, ...gear('coins', mulPct), chef(fx.coins), renowned]),
    },
  ];
}
