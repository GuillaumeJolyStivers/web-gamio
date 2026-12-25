// Les talents de Noé en jeu : ce que ses majeurs règlent (noe-mods.ts), ce que ses bonus
// chiffrés ajoutent, ce que ses effets font sur le terrain, et ses points.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { NOE, APPUIS } from './noe-contrat';
import type { NoeMods } from './noe-mods';
import type { NoeAlly } from './noe';
import type { AllyWorld } from './team';
import { activeTalents, pointsFor, tkOf, type Feats, type Points } from './talents';
import { stat, type Active, type WorldAct } from './talent-effects';
import { NOE_TALENT_BY_ID, type NoeMajorId, type NoeTalentId } from './talents-noe';

/** Les réglages de chaque majeur. */
const MAJORS: Record<NoeMajorId, (m: NoeMods, more: Active[]) => void> = {
  an_passchasse: (m) => (m.appuis = APPUIS.ceil),
  an_croix: (m) => (m.riposteHits = APPUIS.riposte.hits * 2),
  an_tete: (m) => (m.koAppui = true),
  an_troptard: (m) => (m.zoneEvery = 20),
  an_glisse: (m) => (m.riposteStun = 0.6),
  an_intouchable: (m) => (m.fullAppuiDmg = 0.25),
  pa_epluchures: (m) => (m.pareSpread = true),
  pa_ablanc: (m) => (m.pareMax = 12),
  pa_passe: (m) => (m.passChef = true),
  pa_assaison: (m) => (m.sauceDur = 1.3),
  pa_peau: (m) => (m.noRegrow = true),
  pa_miseanu: (m) => (m.maxCritAll = 1.1),
  ra_leste: (m) => (m.cadenceKeep = 0.5),
  ra_fond: (m) => (m.doubleEvery = 10),
  ra_joker: (m) => (m.joker = true),
  ra_sept: (m) => (m.cadenceMax = NOE.cadence.max + 2),
  ra_poches: (m, more) => {
    m.rafle = true;
    more.push({ name: NOE_TALENT_BY_ID.ra_poches.name, rank: 1, fx: [stat('item', 0.1), stat('ing', 0.1)] });
  },
  ra_rein: (m) => (m.loopBonus = true),
};

/** Ajoute les talents pris aux réglages reçus (neutres, ou déjà remplis par l'équipement). */
export function applyNoeTalents(m: NoeMods, ids: readonly string[]): NoeMods {
  const taken = ids.filter((id): id is NoeTalentId => Object.hasOwn(NOE_TALENT_BY_ID, id));
  const tk = tkOf(taken);
  m.atkMul *= 1 + tk.stat('atk');
  m.hpMul *= 1 + tk.stat('hp');
  m.crit += tk.stat('crit');
  m.critMul += tk.stat('critMul');
  m.riposte *= 1 + tk.stat('riposte');
  m.appui /= 1 + tk.stat('appui');
  m.vitesse *= 1 + tk.stat('rate');
  m.degainage *= Math.max(0.4, 1 - tk.stat('draw'));
  m.cadenceBonus += tk.stat('cadence');
  m.capCd /= 1 + tk.stat('cd');
  m.capDur *= 1 + tk.stat('capDur');
  m.revive = Math.min(0.9, m.revive + tk.stat('revive'));
  const more: Active[] = [];
  for (const id of new Set(taken)) MAJORS[id as NoeMajorId]?.(m, more);
  m.talents = [...activeTalents(taken), ...more];
  return m;
}

/** Ses points : les caïds et les objectifs de l'équipe, et la maîtrise de ses gestes. */
export const noePoints = (
  s: Feats & { heroes: { noe: { gestes: string[]; mastery: Record<string, number>; talents: string[] } } }, caids: number,
): Points => pointsFor(caids, s.heroes.noe.gestes, s.heroes.noe.mastery, s.heroes.noe.talents as NoeTalentId[], 'noe', s);

/** Effet d'un talent sur le terrain (`atk` : son attaque). */
export function noeTalentAct(noe: NoeAlly, world: AllyWorld, atk: number, a: WorldAct, rank: number, name: string): void {
  if (!noe.standing) return;
  const me = noe.position;
  const foes = world.foes().filter((f) => f.hp > 0 && f.burrow === 'none' && Math.abs(f.x - me.x) < 7);
  const t = [...foes].sort((x, y) => Math.abs(x.x - me.x) - Math.abs(y.x - me.x))[0];
  const say = () => world.fx.number(new Vector3(me.x, 2.4, me.z), name, 'loot', '#8fc0ff');
  switch (a.a) {
    case 'zone':
    case 'splash': {
      const list = a.a === 'zone' ? foes : t ? foes.filter((f) => Math.hypot(f.x - t.x, f.z - t.z) < 1.7 + f.def.radius * 0.5) : [];
      if (!list.length) return;
      say();
      world.shake(0.15);
      for (const f of list) world.hurtFoe(f.id, atk * a.x * rank, '#8fc0ff', false, false);
      break;
    }
    case 'stun':
      if (!t) return;
      say();
      for (const f of a.all ? foes : [t]) world.stun(f.id, a.s * rank * (f.def.role === 'caid' ? 0.4 : 1));
      break;
    case 'pare': {
      // « À tous » vaut aussi pour la vague qui arrive, encore loin.
      const list = a.all ? world.foes().filter((f) => f.hp > 0 && f.burrow === 'none') : t ? [t] : [];
      if (!list.length) return;
      say();
      for (const f of list) noe.pare.add(f.id, a.n * rank);
      break;
    }
    case 'appui':
      if (noe.appuis.n >= noe.appuis.max) return;
      say();
      noe.appuis.gain(a.n * rank);
      break;
    case 'heal':
      if (noe.hp >= noe.maxHp) return;
      say();
      noe.heal(world.hero().regen * NOE.hpMul * a.s * rank);
      break;
    case 'ally':
      say();
      world.healGaspard(world.hero().regen * a.s * rank);
      break;
    case 'hasten':
      say();
      noe.hasten(a.s * rank);
      break;
    default:
      break;
  }
}
