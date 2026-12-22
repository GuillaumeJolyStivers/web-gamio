import { type EnemyDef, ENEMIES } from '../data/enemies';
import { type Element, ITEMS, SKILLS, type SkillDef, STATUSES, type StatusId, type TargetKind } from '../data/skills';
import type { CombatMods, Hero, Party } from '../game/party';

/**
 * Moteur de combat au tour par tour, sans affichage.
 * Chaque round : phase des héros (ordre de vitesse), puis phase des ennemis.
 * Chaque action produit une liste d'événements que l'écran de combat anime.
 */

export interface Combatant {
  key: string;
  side: 'hero' | 'enemy';
  name: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  atk: number;
  def: number;
  mag: number;
  res: number;
  spd: number;
  crit: number;
  weak: Element[];
  resist: Element[];
  status: Map<string, number>;
  defending: boolean;
  hero?: Hero;
  enemy?: EnemyDef;
  mods: CombatMods;
  /** Emplacement dans la formation. */
  slot: number;
}

export type Action =
  | { kind: 'skill'; actor: Combatant; skill: string; targets: Combatant[] }
  | { kind: 'item'; actor: Combatant; item: string; targets: Combatant[] }
  | { kind: 'defend'; actor: Combatant }
  | { kind: 'flee'; actor: Combatant };

export type BattleEvent =
  | { t: 'act'; actor: Combatant; label: string; fx: Element | 'phys' | 'soin' | 'buff' | 'item'; targets: Combatant[] }
  | { t: 'hit'; target: Combatant; amount: number; crit: boolean; weak: boolean; resist: boolean; fx: Element | 'phys' }
  | { t: 'heal'; target: Combatant; amount: number; mp?: boolean }
  | { t: 'miss'; target: Combatant }
  | { t: 'status'; target: Combatant; status: StatusId; on: boolean }
  | { t: 'ko'; target: Combatant }
  | { t: 'revive'; target: Combatant; amount: number }
  | { t: 'text'; text: string }
  | { t: 'flee'; ok: boolean };

const NO_MODS = (): CombatMods => ({ counter: 0, dmgTaken: 1, healMult: 1, mpRegen: 0, elemMult: 1, costMult: 1, statusResist: 0, immune: new Set() });

/** Coût réel d'une compétence (passif Esprit calme). */
export function skillCost(c: Combatant, base: number): number {
  return Math.max(0, Math.round(base * c.mods.costMult));
}

export function rand(): number {
  return Math.random();
}

export class Battle {
  heroes: Combatant[];
  enemies: Combatant[];
  round = 0;
  fled = false;

  constructor(
    readonly party: Party,
    troop: string[],
  ) {
    this.heroes = party.heroes.map((h, i) => {
      const s = h.stats;
      return {
        key: h.id, side: 'hero', name: h.name, hp: h.hp, maxHp: s.hp, mp: h.mp, maxMp: s.mp,
        atk: s.atk, def: s.def, mag: s.mag, res: s.res, spd: s.spd, crit: h.crit, weak: [], resist: [],
        status: new Map(h.status), defending: false, hero: h, slot: i, mods: h.mods(),
      } satisfies Combatant;
    });
    const counts = new Map<string, number>();
    const total = new Map<string, number>();
    for (const id of troop) total.set(id, (total.get(id) ?? 0) + 1);
    this.enemies = troop.map((id, i) => {
      const e = ENEMIES[id];
      const n = (counts.get(id) ?? 0) + 1;
      counts.set(id, n);
      const suffix = (total.get(id) ?? 0) > 1 ? ` ${'ABCD'[n - 1]}` : '';
      return {
        key: `${id}${i}`, side: 'enemy', name: e.name + suffix, hp: e.hp, maxHp: e.hp, mp: 0, maxMp: 0,
        atk: e.atk, def: e.def, mag: e.mag, res: e.res, spd: e.spd, crit: 0.05, weak: e.weak, resist: e.resist,
        status: new Map(), defending: false, enemy: e, slot: i, mods: NO_MODS(),
      } satisfies Combatant;
    });
  }

  get all(): Combatant[] {
    return [...this.heroes, ...this.enemies];
  }

  alive(side: 'hero' | 'enemy'): Combatant[] {
    return (side === 'hero' ? this.heroes : this.enemies).filter((c) => c.hp > 0);
  }

  outcome(): 'win' | 'lose' | 'fled' | null {
    if (this.fled) return 'fled';
    if (this.alive('enemy').length === 0) return 'win';
    if (this.alive('hero').length === 0) return 'lose';
    return null;
  }

  /** Cibles valides pour un type de cible, du point de vue de `actor`. */
  targetsFor(actor: Combatant, kind: TargetKind): Combatant[] {
    const allies = actor.side === 'hero' ? this.heroes : this.enemies;
    const foes = actor.side === 'hero' ? this.enemies : this.heroes;
    switch (kind) {
      case 'enemy':
      case 'allEnemies':
        return foes.filter((c) => c.hp > 0);
      case 'ally':
      case 'allAllies':
        return allies.filter((c) => c.hp > 0);
      case 'allyKO':
        return allies.filter((c) => c.hp <= 0);
      case 'self':
        return [actor];
    }
  }

  canAct(c: Combatant): boolean {
    return c.hp > 0;
  }

  // ------------------------------------------------------------ Calculs

  private effStat(c: Combatant, k: 'atk' | 'def'): number {
    let v = c[k];
    if (k === 'def' && c.status.has('def_up')) v *= 1.5;
    if (k === 'atk' && c.status.has('atk_up')) v *= 1.4;
    return v;
  }

  private damage(actor: Combatant, target: Combatant, sk: { kind: string; power?: number; element?: Element; id?: string }, out: BattleEvent[], canCounter = true): void {
    const phys = sk.kind === 'phys';
    // l'arme élémentaire teinte les attaques simples
    if (sk.id === 'attaque' && actor.mods.weaponElement) sk = { ...sk, element: actor.mods.weaponElement };
    const a = phys ? this.effStat(actor, 'atk') : actor.mag;
    const d = phys ? this.effStat(target, 'def') : target.res;
    let dmg = (sk.power ?? 1) * a * 1.5 * (50 / (50 + d * 2.2)) * (0.9 + rand() * 0.2);
    const el = sk.element;
    const weak = !!el && target.weak.includes(el);
    const resist = !!el && target.resist.includes(el);
    if (weak) dmg *= 1.6;
    if (resist) dmg *= 0.5;
    if (el) dmg *= actor.mods.elemMult;
    dmg *= target.mods.dmgTaken;
    const crit = phys && rand() < actor.crit;
    if (crit) dmg *= 1.6;
    if (target.defending) dmg *= 0.5;
    // l'esquive : seulement les attaques physiques, contre plus rapide
    if (phys && rand() < Math.max(0, (target.spd - actor.spd) * 0.006 + 0.03)) {
      out.push({ t: 'miss', target });
      return;
    }
    const amount = Math.max(1, Math.round(dmg));
    target.hp = Math.max(0, target.hp - amount);
    out.push({ t: 'hit', target, amount, crit, weak, resist, fx: el ?? 'phys' });
    // réveil et dégel sous les coups
    if (target.hp > 0 && target.status.has('sommeil')) {
      target.status.delete('sommeil');
      out.push({ t: 'status', target, status: 'sommeil', on: false });
    }
    if (target.hp > 0 && el === 'braise' && target.status.has('gel')) {
      target.status.delete('gel');
      out.push({ t: 'status', target, status: 'gel', on: false });
    }
    if (target.hp <= 0) {
      this.ko(target, out);
      return;
    }
    // arme à effet (saignement…)
    if (sk.id === 'attaque' && actor.mods.onHit) this.inflict(target, actor.mods.onHit.status, actor.mods.onHit.chance, out);
    // riposte
    if (phys && canCounter && actor.hp > 0 && target.mods.counter && rand() < target.mods.counter && !this.skipping(target)) {
      out.push({ t: 'text', text: `${target.name} riposte !` });
      this.damage(target, actor, { kind: 'phys', power: 0.8 }, out, false);
    }
  }

  private skipping(c: Combatant): boolean {
    return [...c.status.keys()].some((id) => STATUSES[id as StatusId].skip);
  }

  private ko(target: Combatant, out: BattleEvent[]): void {
    target.status.clear();
    target.defending = false;
    out.push({ t: 'ko', target });
  }

  private inflict(target: Combatant, id: StatusId, chance: number, out: BattleEvent[]): void {
    if (target.hp <= 0) return;
    const boss = target.enemy?.boss;
    let c = boss && STATUSES[id].skip ? chance * 0.4 : chance;
    if (target.mods.immune.has(id)) c = 0;
    if (!STATUSES[id].buff) c *= 1 - target.mods.statusResist;
    if (rand() >= c) return;
    target.status.set(id, STATUSES[id].turns);
    out.push({ t: 'status', target, status: id, on: true });
  }

  // ------------------------------------------------------------ Actions

  resolve(act: Action): BattleEvent[] {
    const out: BattleEvent[] = [];
    const actor = act.actor;
    actor.defending = false;
    if (actor.hp <= 0) return out;

    if (act.kind === 'defend') {
      actor.defending = true;
      out.push({ t: 'act', actor, label: 'Défense', fx: 'buff', targets: [actor] });
      return out;
    }
    if (act.kind === 'flee') {
      const mySpd = this.alive('hero').reduce((s, c) => s + c.spd, 0) / Math.max(1, this.alive('hero').length);
      const foeSpd = this.alive('enemy').reduce((s, c) => s + c.spd, 0) / Math.max(1, this.alive('enemy').length);
      const boss = this.enemies.some((e) => e.enemy?.boss);
      const ok = !boss && rand() < 0.55 + (mySpd - foeSpd) * 0.03;
      out.push({ t: 'act', actor, label: 'Fuite', fx: 'buff', targets: [] });
      out.push({ t: 'flee', ok });
      if (boss) out.push({ t: 'text', text: 'Impossible de fuir ce combat !' });
      if (ok) this.fled = true;
      return out;
    }
    if (act.kind === 'item') {
      const it = ITEMS[act.item];
      if (!this.party.useItem(it.id)) return out;
      out.push({ t: 'act', actor, label: it.name, fx: it.damage ? it.damage.element : 'item', targets: act.targets });
      for (const tg of this.retarget(actor, it.target, act.targets)) {
        if (it.heal && tg.hp > 0) out.push(this.heal(tg, it.heal));
        if (it.mp && tg.hp > 0) {
          const real = Math.min(it.mp, tg.maxMp - tg.mp);
          tg.mp += real;
          out.push({ t: 'heal', target: tg, amount: real, mp: true });
        }
        if (it.cure) this.cure(tg, out);
        if (it.revive && tg.hp <= 0) this.revive(tg, it.revive, out);
        if (it.damage) {
          let dmg = it.damage.power * (0.9 + rand() * 0.2);
          const weak = tg.weak.includes(it.damage.element);
          const resist = tg.resist.includes(it.damage.element);
          if (weak) dmg *= 1.6;
          if (resist) dmg *= 0.5;
          const amount = Math.round(dmg);
          tg.hp = Math.max(0, tg.hp - amount);
          out.push({ t: 'hit', target: tg, amount, crit: false, weak, resist, fx: it.damage.element });
          if (tg.hp <= 0) this.ko(tg, out);
        }
      }
      return out;
    }

    const sk = SKILLS[act.skill];
    const cost = skillCost(actor, sk.cost);
    if (actor.mp < cost) {
      out.push({ t: 'text', text: `${actor.name} n'a plus assez de Lueur.` });
      return out;
    }
    actor.mp -= cost;
    const targets = this.retarget(actor, sk.target, act.targets);
    const fx = sk.kind === 'heal' || sk.kind === 'cure' || sk.kind === 'revive' ? 'soin' : sk.kind === 'buff' ? 'buff' : (sk.element ?? 'phys');
    out.push({ t: 'act', actor, label: sk.id === 'attaque' ? '' : sk.name, fx, targets });
    for (const tg of targets) this.applySkill(actor, tg, sk, out);
    return out;
  }

  /** Si une cible est tombée entre-temps, on se rabat sur une autre cible valide. */
  private retarget(actor: Combatant, kind: TargetKind, chosen: Combatant[]): Combatant[] {
    const valid = this.targetsFor(actor, kind);
    if (kind === 'allEnemies' || kind === 'allAllies') return valid;
    const keep = chosen.filter((c) => valid.includes(c));
    if (keep.length) return keep;
    return valid.length ? [valid[0]] : [];
  }

  private applySkill(actor: Combatant, tg: Combatant, sk: SkillDef, out: BattleEvent[]): void {
    switch (sk.kind) {
      case 'phys':
      case 'mag':
        for (let h = 0; h < (sk.hits ?? 1); h++) if (tg.hp > 0 && actor.hp > 0) this.damage(actor, tg, sk, out);
        if (sk.status && tg.hp > 0) this.inflict(tg, sk.status.id, sk.status.chance, out);
        break;
      case 'heal': {
        const amount = sk.selfHeal ? Math.round(tg.maxHp * sk.selfHeal) : Math.round(((sk.power ?? 1) * actor.mag * 1.6 + 12) * actor.mods.healMult);
        out.push(this.heal(tg, amount));
        break;
      }
      case 'buff':
        if (sk.status && tg.hp > 0) {
          tg.status.set(sk.status.id, STATUSES[sk.status.id].turns);
          out.push({ t: 'status', target: tg, status: sk.status.id, on: true });
        }
        break;
      case 'cure':
        this.cure(tg, out);
        break;
      case 'revive':
        this.revive(tg, sk.power ?? 0.3, out);
        break;
    }
  }

  private heal(tg: Combatant, amount: number): BattleEvent {
    const real = Math.min(amount, tg.maxHp - tg.hp);
    tg.hp += real;
    return { t: 'heal', target: tg, amount: real };
  }

  private cure(tg: Combatant, out: BattleEvent[]): void {
    for (const id of [...tg.status.keys()]) {
      if (STATUSES[id as StatusId].buff) continue;
      tg.status.delete(id);
      out.push({ t: 'status', target: tg, status: id as StatusId, on: false });
    }
  }

  private revive(tg: Combatant, ratio: number, out: BattleEvent[]): void {
    if (tg.hp > 0) return;
    tg.hp = Math.max(1, Math.round(tg.maxHp * ratio));
    out.push({ t: 'revive', target: tg, amount: tg.hp });
  }

  // ------------------------------------------------------------ Tours

  /** Début du tour d'un combattant : dégâts sur la durée, tour sauté. */
  startTurn(c: Combatant): { events: BattleEvent[]; skip: boolean } {
    const events: BattleEvent[] = [];
    let skip = false;
    for (const [id] of c.status) {
      const def = STATUSES[id as StatusId];
      if (def.dot && c.hp > 0) {
        const amount = Math.max(1, Math.round(c.maxHp * def.dot * (c.enemy?.boss ? 0.4 : 1)));
        c.hp = Math.max(0, c.hp - amount);
        events.push({ t: 'hit', target: c, amount, crit: false, weak: false, resist: false, fx: id === 'brulure' ? 'braise' : 'phys' });
        if (c.hp <= 0) this.ko(c, events);
      }
      if (def.hot && c.hp > 0 && c.hp < c.maxHp) {
        const amount = Math.min(c.maxHp - c.hp, Math.max(1, Math.round(c.maxHp * def.hot)));
        c.hp += amount;
        events.push({ t: 'heal', target: c, amount });
      }
      if (def.skip && c.hp > 0) skip = true;
    }
    if (skip) {
      const why = c.status.has('sommeil') ? 'dort' : c.status.has('gel') ? 'est gelé' : 'est sonné';
      events.push({ t: 'text', text: `${c.name} ${why}…` });
    }
    return { events, skip };
  }

  /** Fin de round : les durées diminuent. */
  endRound(): BattleEvent[] {
    const out: BattleEvent[] = [];
    this.round++;
    for (const c of this.all) {
      c.defending = false;
      if (c.hp > 0 && c.mods.mpRegen) c.mp = Math.min(c.maxMp, c.mp + c.mods.mpRegen);
      for (const [id, n] of [...c.status]) {
        if (n <= 1) {
          c.status.delete(id);
          if (c.hp > 0) out.push({ t: 'status', target: c, status: id as StatusId, on: false });
        } else c.status.set(id, n - 1);
      }
    }
    return out;
  }

  /** Ordre d'action d'un camp (vitesse, avec un peu d'aléa). */
  order(side: 'hero' | 'enemy'): Combatant[] {
    return this.alive(side)
      .map((c) => ({ c, k: c.spd * (0.85 + rand() * 0.3) }))
      .sort((a, b) => b.k - a.k)
      .map((x) => x.c);
  }

  /** Choix de l'IA ennemie : coups pondérés, cible au hasard (sauf provocation). */
  enemyAction(e: Combatant): Action {
    const def = e.enemy!;
    const moves = def.ai.filter((m) => (m.hpBelow === undefined || e.hp / e.maxHp < m.hpBelow) && (!m.unlessStatus || !e.status.has(m.unlessStatus)));
    const total = moves.reduce((s, m) => s + m.weight, 0);
    let r = rand() * total;
    let pick = moves[0];
    for (const m of moves) {
      if ((r -= m.weight) <= 0) {
        pick = m;
        break;
      }
    }
    const sk = SKILLS[pick.skill];
    let targets: Combatant[];
    if (sk.target === 'self') targets = [e];
    else if (sk.target === 'allEnemies') targets = this.alive('hero');
    else {
      const heroes = this.alive('hero');
      const taunt = heroes.find((h) => h.status.has('provoc'));
      targets = [taunt && rand() < 0.8 ? taunt : heroes[Math.floor(rand() * heroes.length)]];
    }
    return { kind: 'skill', actor: e, skill: sk.id, targets };
  }

  /** Recopie PV/PM/altérations dans le groupe, et calcule les récompenses. */
  finish(): { xp: number; gold: number; drops: string[] } {
    for (const c of this.heroes) {
      const h = c.hero!;
      h.hp = c.hp;
      h.mp = c.mp;
      h.status = new Map([...c.status].filter(([id]) => !STATUSES[id as StatusId].buff && !STATUSES[id as StatusId].skip));
    }
    if (this.outcome() !== 'win') return { xp: 0, gold: 0, drops: [] };
    let xp = 0;
    let gold = 0;
    const drops: string[] = [];
    for (const e of this.enemies) {
      xp += e.enemy!.xp;
      gold += e.enemy!.gold;
      for (const [item, p] of e.enemy!.drops ?? []) if (rand() < p) drops.push(item);
    }
    return { xp, gold, drops };
  }
}
