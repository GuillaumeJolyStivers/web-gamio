// L'équipement des deux héros et les statistiques d'Iris, vus depuis la sauvegarde : qui
// porte quoi, ce que vaut un objet pour SON porteur, le sac commun, et le détail affiché
// dans son écran Stats. Aucun rendu.

import type { SaveData } from '../core/save';
import type { HeroStats } from './combat';
import { IRIS_UPGRADES, fmt, irisBoost } from './economy';
import {
  DUO_INVENTORY_SIZE, INVENTORY_SIZE, IRIS_SLOTS, NOE_SLOTS, SLOTS, SLOT_LABEL, TRIO_INVENTORY_SIZE, armorReduction, bonusValue, capItem, isIrisSlot,
  isNoeSlot, itemStats, sumStats, type AffixKey, type GearSlot, type Item, type StatKey,
} from './gear';
import { IRIS, irisStats, type IrisKit, type IrisStats } from './iris';
import { irisUnlocked, lockedItems } from './profile';
import { noeArrived, noePower } from './noe-gear';
import { computeStats, type StatLine } from './stats';

export type HeroPick = 'gaspard' | 'iris' | 'noe';

export const heroOf = (it: Pick<Item, 'slot'>): HeroPick => (isIrisSlot(it.slot) ? 'iris' : isNoeSlot(it.slot) ? 'noe' : 'gaspard');
export const slotsOf = (hero: HeroPick): GearSlot[] => (hero === 'iris' ? IRIS_SLOTS : hero === 'noe' ? NOE_SLOTS : SLOTS);
export const equippedOf = (s: SaveData, hero: HeroPick): Partial<Record<GearSlot, number>> =>
  hero === 'iris' ? s.heroes.iris.equipped : hero === 'noe' ? s.heroes.noe.equipped : s.equipped;

/** Tout ce qui est sur quelqu'un : jamais dans le sac, jamais vendu. */
export const wornIds = (s: SaveData): Set<number> => new Set([...Object.values(s.equipped), ...Object.values(s.heroes.iris.equipped), ...Object.values(s.heroes.noe.equipped)]);

/** Après une Grande Tournée, les bonus des objets sont bridés au stage atteint (+ 2). */
export const capped = (s: SaveData, it: Item): Item => (s.grands ? capItem(it, s.runBest) : it);

export function wornOf(s: SaveData, hero: HeroPick, eq = equippedOf(s, hero)): Item[] {
  return slotsOf(hero)
    .map((sl) => s.items.find((i) => i.id === eq[sl]))
    .filter((i): i is Item => !!i)
    .map((i) => capped(s, i));
}

export const irisKit = (s: SaveData, eq = s.heroes.iris.equipped): IrisKit => ({
  levels: s.heroes.iris.levels,
  worn: wornOf(s, 'iris', eq),
  cap: s.runBest,
});

/** Gaspard tel qu'il se bat : la base commune d'Iris en vient. */
export const gaspardStats = (s: SaveData): HeroStats =>
  computeStats({ levels: s.levels, worn: wornOf(s, 'gaspard'), tree: s.tree, cap: s.runBest, grands: s.grands }).stats;

export const computeIris = (s: SaveData, eq = s.heroes.iris.equipped): IrisStats => irisStats(gaspardStats(s), irisKit(s, eq));

/** Comparaison globale pour elle : dégâts (tirs, réactions, points faibles) × √survie. */
export function irisPower(st: IrisStats): number {
  const shots = st.atk * st.rate * (1 + st.crit * (st.critMul - 1));
  const chemistry = (1 + 0.35 * st.reaction) * (1 + 0.15 * st.duree) * (1 + 0.3 * st.precis) * (1 + 0.1 * st.carapace);
  const reduc = Math.min(0.5, st.reduc ?? 0);
  const ehp = (st.maxHp / (1 - reduc)) * (1 + 30 * (st.regen / st.maxHp + (st.regenPct ?? 0)));
  return shots * chemistry * Math.sqrt(ehp);
}

/** Puissance du porteur avec cet équipement (Gaspard : même calcul qu'avant Iris). */
export function gearPower(s: SaveData, hero: HeroPick, eq: Partial<Record<GearSlot, number>>): number {
  if (hero === 'iris') return irisPower(computeIris(s, eq));
  if (hero === 'noe') return noePower(s, eq);
  return computeStats({ levels: s.levels, worn: wornOf(s, 'gaspard', eq), tree: {}, cap: s.runBest }).power;
}

/** Variation de la puissance de SON porteur si on équipe l'objet. */
export function gearDelta(s: SaveData, it: Item): number {
  const hero = heroOf(it);
  const eq = equippedOf(s, hero);
  return gearPower(s, hero, { ...eq, [it.slot]: it.id }) / gearPower(s, hero, eq) - 1;
}

/** Ses objets du sac qui feraient baisser sa puissance, hors objets de build. */
export function worseItems(s: SaveData, hero: HeroPick): Item[] {
  const worn = wornIds(s);
  const keep = lockedItems(s);
  return s.items
    .filter((i) => heroOf(i) === hero && !worn.has(i.id) && !keep.has(i.id))
    .map((i) => capped(s, i))
    .filter((i) => gearDelta(s, i) < -0.0001);
}

export function bagSize(s: SaveData): number {
  if (noeArrived(s) || s.items.some((i) => isNoeSlot(i.slot))) return TRIO_INVENTORY_SIZE;
  return irisUnlocked(s) || s.items.some((i) => isIrisSlot(i.slot)) ? DUO_INVENTORY_SIZE : INVENTORY_SIZE;
}

export const bagItems = (s: SaveData): Item[] => {
  const worn = wornIds(s);
  return s.items.filter((i) => !worn.has(i.id));
};

/** Sac plein : le moins utile à son porteur (hors builds) ; `null` s'il reste de la place. */
export function overflowItem(s: SaveData): Item | null {
  const bag = bagItems(s);
  if (bag.length <= bagSize(s)) return null;
  const keep = new Set(lockedItems(s).keys());
  const scored = bag.map((it) => ({ it, d: gearDelta(s, capped(s, it)) }));
  // Un emplacement vide garde son meilleur candidat : sinon les petits bonus partent les premiers.
  for (const hero of ['gaspard', 'iris', 'noe'] as const) {
    for (const sl of slotsOf(hero)) {
      if (equippedOf(s, hero)[sl] !== undefined) continue;
      const best = scored.filter((x) => x.it.slot === sl).sort((a, b) => b.d - a.d)[0];
      if (best) keep.add(best.it.id);
    }
  }
  return scored.filter((x) => !keep.has(x.it.id)).sort((a, b) => a.d - b.d || a.it.rarity - b.it.rarity)[0]?.it ?? null;
}

/** Glouton par emplacement : garde ce qui augmente la puissance du porteur. */
export function equipBest(s: SaveData, hero: HeroPick): void {
  const eq = equippedOf(s, hero);
  // Les emplacements jouent l'un sur l'autre : on repasse tant qu'un choix change.
  for (let pass = 0, changed = true; changed && pass < 4; pass++) {
    changed = false;
    for (const sl of slotsOf(hero)) {
      let best = eq[sl];
      let bestP = gearPower(s, hero, eq);
      for (const it of s.items.filter((i) => i.slot === sl)) {
        const p = gearPower(s, hero, { ...eq, [sl]: it.id });
        if (p > bestP * 1.0001) {
          bestP = p;
          best = it.id;
        }
      }
      if (best !== undefined && best !== eq[sl]) {
        eq[sl] = best;
        changed = true;
      }
    }
  }
}

// --- Écran Stats --------------------------------------------------------------------

const dec = (n: number, d = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
const big = (n: number) => (n < 100 ? dec(n, 1) : fmt(Math.round(n)));
const pct = (n: number, d = 1) => `${dec(n * 100, d)} %`;

/** Chaque statistique d'Iris : la base commune, puis ce qu'elle y ajoute. */
export function irisStatLines(s: SaveData): StatLine[] {
  const g = gaspardStats(s);
  const worn = wornOf(s, 'iris');
  const base = irisStats(g);
  const end = irisStats(g, irisKit(s));
  const up = irisBoost(s.heroes.iris.levels, IRIS.downS);
  const name = (id: string) => IRIS_UPGRADES.find((u) => u.id === id)!.name;
  const lv = s.heroes.iris.levels;
  const fixed = (k: StatKey, show: (v: number) => string) =>
    worn.flatMap((it) => {
      const v = itemStats(it, s.runBest)[k];
      return v ? [`${SLOT_LABEL[it.slot].toLowerCase()} ${v > 0 ? '+' : '−'}${show(Math.abs(v))}`] : [];
    });
  const bonus = (k: AffixKey, show: (v: number) => string) =>
    worn.flatMap((it) => it.affixes.filter((a) => a.k === k).map((a) => `bonus ${SLOT_LABEL[it.slot].toLowerCase()} ${show(bonusValue(a))}`));
  const keep = (l: (string | false)[]) => l.filter((x): x is string => !!x);
  const plus = (v: number) => `+${pct(v)}`;
  const taken = end.reduc ?? 0;
  const armor = sumStats(worn, s.runBest).armor;
  return [
    {
      label: 'Attaque', value: big(end.atk),
      origin: keep([`base commune ${big(base.atk)} (${pct(IRIS.atkMul, 0)} de Gaspard)`, ...fixed('atk', big), ...bonus('atk', plus), lv.pression > 0 && `${name('pression')} ×${dec(up.atk)}`]),
    },
    {
      label: 'PV', value: big(end.maxHp),
      origin: keep([`base commune ${big(base.maxHp)} (${pct(IRIS.hpMul, 0)} de Gaspard)`, ...fixed('hp', big), ...bonus('hp', plus), lv.blouse > 0 && `${name('blouse')} ×${dec(up.hp)}`]),
    },
    {
      label: 'Cadence', value: `×${dec(end.rate)}`,
      origin: keep([`base commune ×${dec(base.rate)}`, ...fixed('rate', (v) => dec(v)), ...bonus('rate', plus), lv.debit > 0 && `${name('debit')} ×${dec(up.rate)}`]),
    },
    {
      label: 'Chance de critique', value: pct(end.crit),
      origin: keep([`base commune ${pct(base.crit)}`, ...fixed('crit', (v) => `${dec(v * 100, 1)} pts`), ...bonus('crit', (v) => `+${dec(v * 100, 1)} pts`), lv.dosage > 0 && `${name('dosage')} +${pct(up.crit)}`, end.crit >= 0.75 && 'plafond 75 %']),
    },
    {
      label: 'Dégâts critiques', value: `×${dec(end.critMul)}`,
      origin: keep([`base commune ×${dec(base.critMul)}`, ...bonus('critMul', (v) => `+${dec(v)}`), lv.dosage > 0 && `${name('dosage')} +${dec(up.critMul)}`]),
    },
    {
      label: 'Dégâts des réactions', value: `+${pct(end.reaction)}`,
      origin: keep(['base 0 %', ...bonus('reaction', plus), lv.chimie > 0 && `${name('chimie')} +${pct(up.reaction)}`]),
    },
    {
      label: 'Durée des sauces', value: `+${pct(end.duree)}`,
      origin: keep(['base 0 %', ...bonus('duree', plus), lv.chimie > 0 && `${name('chimie')} +${pct(up.duree)}`]),
    },
    { label: 'Sauce précise (sur un point faible)', value: `+${pct(end.precis)}`, origin: keep(['base 0 %', ...bonus('precis', plus)]) },
    { label: 'Casse-carapace (par jet)', value: pct(end.carapace), origin: keep(['base 0 %', ...bonus('carapace', plus)]) },
    {
      label: 'Récupération', value: `${big(end.regen + end.maxHp * (end.regenPct ?? 0))} PV/s`,
      origin: keep([
        `base commune ${big(base.regen)} PV/s`, ...fixed('regen', big), ...bonus('regen', (v) => `+${dec(v * 100)} % des PV max`),
        lv.convalescence > 0 && `${name('convalescence')} +${big(up.regen)} PV/s`, `×${IRIS.restMul} entre deux vagues`,
      ]),
    },
    {
      label: 'Encaissement', value: taken ? `−${pct(taken)}` : '0 %',
      origin: keep([
        `base commune ${base.reduc ? `−${pct(base.reduc)}` : '0 %'}`, ...bonus('reduc', (v) => `−${pct(v)}`),
        !!armor && `armure ${big(armor)} : −${pct(armorReduction(armor, s.runBest))} au niveau atteint`, taken >= 0.5 && 'plafond 50 %',
      ]),
    },
    {
      label: 'Temps à terre', value: `${dec(end.downS, 1)} s`,
      origin: keep([`base ${IRIS.downS} s`, lv.convalescence > 0 && `${name('convalescence')} −${dec(IRIS.downS - end.downS, 1)} s`, `elle se relève à ${pct(IRIS.reviveHp, 0)} des PV`]),
    },
  ];
}
