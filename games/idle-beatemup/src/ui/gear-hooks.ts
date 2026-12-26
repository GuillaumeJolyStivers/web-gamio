// Ce que le panneau Équipement demande, pour le héros affiché : les mêmes boutons servent
// Gaspard et Iris, sur un sac commun.

import type { SaveData } from '../core/save';
import { equipBest, bagItems, bagSize, capped, equippedOf, gearDelta, heroOf, slotsOf, wornIds, worseItems, type HeroPick } from '../game/iris-gear';
import type { Item } from '../game/gear';
import { irisUnlocked, lockedItems } from '../game/profile';
import { noeArrived } from '../game/noe-gear';
import type { GearHooks } from './gear';

export interface GearDeps {
  save: () => SaveData;
  price: (it: Item) => number;
  sell: (id: number) => void;
  /** Équipement modifié : stats, apparence. */
  changed: () => void;
  persist: () => void;
  blip: (pitch: number) => void;
}

export function gearHooks(d: GearDeps, hero: () => HeroPick): GearHooks {
  const s = d.save;
  const mine = () => s().items.filter((i) => heroOf(i) === hero());
  const done = (pitch: number) => {
    d.blip(pitch);
    d.persist();
  };
  return {
    hero,
    slots: () => slotsOf(hero()),
    bag: () => ({ used: bagItems(s()).length, size: bagSize(s()), shared: irisUnlocked(s()) || noeArrived(s()) }),
    locked: () => lockedItems(s()),
    cap: () => s().runBest,
    items: () => mine().map((i) => capped(s(), i)),
    equipped: () => equippedOf(s(), hero()),
    delta: (it) => gearDelta(s(), it),
    price: d.price,
    equip: (id) => {
      const it = s().items.find((i) => i.id === id);
      if (!it) return;
      equippedOf(s(), heroOf(it))[it.slot] = id;
      d.changed();
      done(1.3);
    },
    sell: (id) => {
      d.sell(id);
      done(0.9);
    },
    sellCommons: () => {
      // Les objets d'un build ne partent jamais en lot.
      const keep = lockedItems(s());
      const worn = wornIds(s());
      for (const it of mine()) if (it.rarity === 0 && !keep.has(it.id) && !worn.has(it.id)) d.sell(it.id);
      done(0.9);
    },
    worse: () => worseItems(s(), hero()),
    sellMany: (ids) => {
      // La liste montrée a pu changer entre-temps (objet équipé, build enregistré).
      const ok = new Set(worseItems(s(), hero()).map((i) => i.id));
      for (const id of ids) if (ok.has(id)) d.sell(id);
      done(0.9);
    },
    equipBest: () => {
      equipBest(s(), hero());
      d.changed();
      done(1.3);
    },
  };
}
