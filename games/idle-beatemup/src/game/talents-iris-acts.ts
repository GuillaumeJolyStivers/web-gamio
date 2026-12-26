// Ce que font sur le terrain les effets de talents d'Iris (game/talent-effects.ts).

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Duo, DuoWorld } from './duo';
import type { IrisBrain } from './iris';
import type { WorldAct } from './talent-effects';

export function talentAct(duo: Duo, iris: IrisBrain, world: DuoWorld, a: WorldAct, rank: number, name: string): void {
  if (!duo.standing) return;
  const h = world.hero();
  const atk = iris.stats.atk;
  const foes = world.foes().filter((f) => f.hp > 0 && f.burrow === 'none' && f.x - h.x < 7 && f.x - h.x > -1.5);
  const t = foes.find((f) => f.id === iris.last?.targetId) ?? [...foes].sort((x, y) => x.x - y.x)[0];
  const near = t ? foes.filter((f) => Math.hypot(f.x - t.x, f.z - t.z) < 1.7 + f.def.radius * 0.5) : [];
  const me = duo.position;
  const say = () => world.fx.number(new Vector3(me.x + 0.3, 2.5, me.z), name, 'loot', '#d9a6ff');
  switch (a.a) {
    case 'zone':
    case 'splash': {
      const list = a.a === 'zone' ? foes : near;
      if (!list.length) return;
      say();
      world.shake(0.2);
      for (const f of list) iris.engine.strike(f.id, atk * a.x * rank);
      break;
    }
    case 'stun': {
      const list = a.all ? foes : t ? [t] : [];
      if (!list.length) return;
      say();
      for (const f of list) {
        world.stun(f.id, a.s * rank * (f.def.role === 'caid' ? 0.4 : 1));
        world.fx.number(new Vector3(f.x, f.view.centerY() + 0.9, f.z), 'Étourdi', 'miss');
      }
      break;
    }
    case 'burn':
      if (!foes.length) return;
      say();
      for (const f of foes) iris.engine.kindle(f.id, atk * a.x * rank, a.s);
      break;
    case 'sauce': {
      // La sauce du dernier jet gicle sur les voisins les plus proches.
      const last = iris.last;
      if (!last || !t) return;
      const list = foes.filter((f) => f !== t).sort((x, y) => Math.hypot(x.x - t.x, x.z - t.z) - Math.hypot(y.x - t.x, y.z - t.z)).slice(0, a.n * rank);
      if (!list.length) return;
      say();
      // Après une seconde forme, la goutte nappe sans réagir.
      for (const f of list) {
        if (last.forme) iris.engine.coat(f.id, last.sauce, { atk });
        else iris.engine.apply(f.id, last.sauce, { atk });
      }
      break;
    }
    case 'heal':
      if (iris.hp >= iris.stats.maxHp) return;
      say();
      iris.heal(iris.stats.regen * a.s * rank);
      break;
    case 'ally':
      say();
      world.healGaspard(h.regen * a.s * rank);
      break;
    case 'hasten':
      say();
      iris.abilities?.hasten(a.s * rank);
      world.hastenGaspard(a.s * rank);
      break;
    case 'block':
      say();
      duo.block(a.s * rank);
      world.cleanInk();
      break;
    case 'quick':
      iris.quick = true;
      say();
      break;
    case 'break':
      if (t) world.breakShell(t.id, a.n * rank);
      break;
    case 'loot':
      world.talentLoot(a.x * rank);
      break;
  }
}
