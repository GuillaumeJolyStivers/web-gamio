// Statistiques finales de Gaspard et leur origine. Une seule chaîne de calcul, celle
// du combat : base → améliorations → équipement → Carte du chef. Le détail affiché au
// Vestiaire relit les valeurs après chaque étape, il ne les recalcule pas à part.

import { coinMul, emptyLevels, statsFrom, UPGRADE_BY_ID, type Levels, type UpgradeId } from './economy';
import { SLOT_LABEL, applyGear, armorReduction, bonusValue, itemStats, power, sumStats, totals, type AffixKey, type Item, type StatKey } from './gear';
import { effects, renownOf, type Tree, type TreeEffects } from './prestige';
import { healPerSecond, REST_MUL, type HeroStats } from './combat';
import { fmt } from './economy';

export interface StatInput {
  levels: Levels;
  worn: readonly Item[];
  tree: Tree;
  /** Stage atteint dans le service en cours : bride les statistiques, fixe l'armure. */
  cap?: number;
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

export function computeStats({ levels, worn, tree, cap, grands = 0 }: StatInput): Computed {
  const gear = totals([...worn]);
  const fixed = sumStats(worn, cap);
  const fx = effects(tree);
  const renown = renownOf(grands);
  const chef = applyTree(applyGear(statsFrom(levels), gear, fixed), fx);
  const stats = { ...chef, atk: chef.atk * renown };
  const gearCoins = fixed.coins + gear.coins;
  const coins = coinMul(levels) * (1 + gearCoins) * fx.coins * renown;
  return { stats, coins, power: power(stats, coins, cap) };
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
  const { levels, worn, tree, cap } = input;
  const stage = cap ?? 1;
  const s0 = statsFrom(emptyLevels());
  const s1 = statsFrom(levels);
  const fx = effects(tree);
  const end = computeStats(input);
  const up = (id: UpgradeId) => `${UPGRADE_BY_ID[id].name} niv. ${levels[id]}`;
  const gear = (k: AffixKey, show: (v: number) => string) =>
    worn.flatMap((it) => it.affixes.filter((a) => a.k === k).map((a) => `bonus ${SLOT_LABEL[it.slot].toLowerCase()} ${show(bonusValue(a))}`));
  /** Part de chaque objet dans une statistique fixe. */
  const fixed = (k: StatKey, show: (v: number) => string) =>
    worn.flatMap((it) => {
      const v = itemStats(it, cap)[k];
      return v ? [`${SLOT_LABEL[it.slot].toLowerCase()} ${v > 0 ? '+' : '−'}${show(Math.abs(v))}`] : [];
    });
  const keep = (list: (string | false)[]) => list.filter((x): x is string => !!x);
  const mulPct = (v: number) => `+${pct(v)}`;
  const chef = (m: number) => m !== 1 && `Carte du chef ×${dec(m)}`;
  const renowned = !!input.grands && `Renommée ×${dec(renownOf(input.grands))}`;

  const taken = Math.min(0.5, (end.stats.reduc ?? 0) + armorReduction(end.stats.armor ?? 0, stage));
  const blade = (['heavy', 'quick', 'vsBig'] as const).filter((k) => end.stats[k]);

  return [
    ...blade.map((k) => ({
      label: { heavy: 'Coups lourds', quick: 'Coups rapides', vsBig: 'Sur les costauds et caïds' }[k],
      value: `+${pct(end.stats[k]!)}`, origin: fixed(k, pct),
    })),
    {
      label: 'Attaque', value: big(end.stats.atk),
      origin: keep([`base ${big(s0.atk)}`, levels.affutage > 0 && `${up('affutage')} +${big(s1.atk - s0.atk)}`, ...fixed('atk', big), ...gear('atk', mulPct), chef(fx.atk), renowned]),
    },
    {
      label: 'PV', value: big(end.stats.maxHp),
      origin: keep([`base ${big(s0.maxHp)}`, levels.endurance > 0 && `${up('endurance')} +${big(s1.maxHp - s0.maxHp)}`, ...fixed('hp', big), ...gear('hp', mulPct), chef(fx.hp)]),
    },
    {
      label: 'Vitesse des coups', value: `×${dec(end.stats.rate)}`,
      origin: keep(['base ×1', levels.cadence > 0 && `${up('cadence')} +${dec(s1.rate - s0.rate)}`, ...fixed('rate', (v) => dec(v)), ...gear('rate', mulPct), chef(fx.rate)]),
    },
    {
      label: 'Chance de critique', value: pct(end.stats.crit),
      origin: keep([`base ${pct(s0.crit)}`, levels.oeil > 0 && `${up('oeil')} +${pct(s1.crit - s0.crit)}`, ...fixed('crit', (v) => `${dec(v * 100, 1)} pts`), ...gear('crit', (v) => `+${dec(v * 100, 1)} pts`), end.stats.crit >= 0.75 && 'plafond 75 %']),
    },
    {
      label: 'Dégâts critiques', value: `×${dec(end.stats.critMul)}`,
      origin: keep([`base ×${dec(s0.critMul)}`, levels.oeil > 0 && `${up('oeil')} +${dec(s1.critMul - s0.critMul)}`, ...gear('critMul', (v) => `+${dec(v)}`)]),
    },
    {
      label: 'Récupération', value: `${big(healPerSecond(end.stats))} PV/s`,
      origin: keep([
        `base ${dec(s0.regen)} PV/s`, levels.recup > 0 && `${up('recup')} +${big(s1.regen - s0.regen)}`, ...fixed('regen', big),
        ...gear('regen', (v) => `+${dec(v * 100)} % des PV max (+${big(v * end.stats.maxHp)} PV/s)`), `×${REST_MUL} entre deux vagues`,
      ]),
    },
    {
      label: 'Encaissement', value: taken ? `−${pct(taken)}` : '0 %',
      origin: keep([
        'base 0 %', ...gear('reduc', (v) => `−${pct(v)}`), ...fixed('armor', (v) => `${big(v)} d’armure`),
        !!end.stats.armor && `armure ${big(end.stats.armor)} : −${pct(armorReduction(end.stats.armor, stage))} au stage actuel`, taken >= 0.5 && 'plafond 50 %',
      ]),
    },
    {
      label: 'Pièces', value: `×${dec(end.coins)}`,
      origin: keep(['base ×1', levels.pourboire > 0 && `${up('pourboire')} +${dec(coinMul(levels) - 1)}`, ...fixed('coins', pct), ...gear('coins', mulPct), chef(fx.coins), renowned]),
    },
  ];
}
