import { type ClassKey, EQUIP_SLOTS, type EquipDef, EQUIPMENT, type EquipSlot, type EquipStats, canEquip, slotOf } from '../data/equipment';
import { passiveSlots } from '../data/passives';
import { type Element, ITEMS, type StatusId } from '../data/skills';
import { type TreeNode, TREES } from '../data/trees';
import type { CharSpec } from '../gfx/characters';
import { CLASS_SPECS } from '../gfx/characters';
import { setResolver } from './flags';

/**
 * Le groupe : quatre héros (classe, niveau, arbre de compétences, passifs équipés,
 * équipement), l'inventaire commun et l'or.
 */
export type ClassId = ClassKey;

export interface Stats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  mag: number;
  res: number;
  spd: number;
}

interface ClassDef {
  name: string;
  base: Stats;
  growth: Stats;
  crit: number;
  start: Partial<Record<EquipSlot, string>>;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  veilleur: {
    name: 'Veilleur',
    base: { hp: 120, mp: 20, atk: 14, def: 16, mag: 6, res: 10, spd: 8 },
    growth: { hp: 14, mp: 2, atk: 2, def: 2.4, mag: 0.6, res: 1.2, spd: 0.7 },
    crit: 0.05,
    start: { arme: 'epee_courte' },
  },
  lamevent: {
    name: 'Lame-Vent',
    base: { hp: 92, mp: 18, atk: 16, def: 9, mag: 6, res: 8, spd: 15 },
    growth: { hp: 10, mp: 2, atk: 2.6, def: 1.2, mag: 0.5, res: 1, spd: 1.4 },
    crit: 0.15,
    start: { arme: 'dagues_fer' },
  },
  tisseuse: {
    name: 'Tisseuse de Lueur',
    base: { hp: 80, mp: 40, atk: 7, def: 8, mag: 14, res: 14, spd: 10 },
    growth: { hp: 9, mp: 4, atk: 0.8, def: 1, mag: 2.2, res: 2, spd: 1 },
    crit: 0.04,
    start: { arme: 'baton_saule' },
  },
  chantebrume: {
    name: 'Chante-Brume',
    base: { hp: 76, mp: 45, atk: 6, def: 7, mag: 17, res: 12, spd: 11 },
    growth: { hp: 8, mp: 4.5, atk: 0.6, def: 0.9, mag: 2.6, res: 1.6, spd: 1.1 },
    crit: 0.05,
    start: { arme: 'orbe_verre' },
  },
};

/** XP totale requise pour atteindre le niveau n (n ≥ 2). */
export function xpForLevel(n: number): number {
  return Math.round(20 * (n - 1) ** 1.6 + 10 * (n - 1));
}

/** Modificateurs de combat issus des passifs et de l'équipement. */
export interface CombatMods {
  counter: number;
  dmgTaken: number;
  healMult: number;
  mpRegen: number;
  elemMult: number;
  costMult: number;
  statusResist: number;
  immune: Set<StatusId>;
  weaponElement?: Element;
  onHit?: { status: StatusId; chance: number };
}

export const STAT_NAMES: Record<keyof Stats | 'crit', string> = {
  hp: 'PV', mp: 'Lueur', atk: 'ATQ', def: 'DÉF', mag: 'MAG', res: 'RÉS', spd: 'VIT', crit: 'CRIT',
};

export class Hero {
  level = 1;
  xp = 0;
  hp: number;
  mp: number;
  status = new Map<string, number>();
  /** Nœuds d'arbre acquis. */
  learned = new Set<string>();
  /** Passifs équipés (ids). */
  passives: string[] = [];
  equip: Partial<Record<EquipSlot, string>> = {};

  constructor(
    readonly id: string,
    readonly name: string,
    readonly cls: ClassId,
  ) {
    for (const n of this.tree) if (n.known) this.learned.add(n.id);
    this.equip = { ...CLASSES[cls].start };
    this.hp = this.maxHp;
    this.mp = this.maxMp;
  }

  get spec(): CharSpec {
    return CLASS_SPECS[this.cls];
  }

  get className(): string {
    return CLASSES[this.cls].name;
  }

  get tree(): TreeNode[] {
    return TREES[this.cls];
  }

  private gear(): EquipDef[] {
    return EQUIP_SLOTS.map((s) => this.equip[s]).filter((id): id is string => !!id).map((id) => EQUIPMENT[id]);
  }

  /** Bonus plats (équipement + nœuds de statistiques). */
  private flat(): Required<EquipStats> {
    const out: Required<EquipStats> = { hp: 0, mp: 0, atk: 0, def: 0, mag: 0, res: 0, spd: 0, crit: 0 };
    const add = (s?: EquipStats) => {
      if (!s) return;
      for (const k of Object.keys(s) as Array<keyof EquipStats>) out[k] += s[k] ?? 0;
    };
    for (const g of this.gear()) add(g.stats);
    for (const n of this.tree) if (n.kind === 'stat' && this.learned.has(n.id)) add(n.stats);
    return out;
  }

  /** Statistiques de base (classe + niveau), sans bonus. */
  baseStats(): Stats {
    const c = CLASSES[this.cls];
    const st = (k: keyof Stats) => Math.round(c.base[k] + c.growth[k] * (this.level - 1));
    return { hp: st('hp'), mp: st('mp'), atk: st('atk'), def: st('def'), mag: st('mag'), res: st('res'), spd: st('spd') };
  }

  /** Statistiques complètes ; `override` permet de comparer un équipement. */
  statsWith(override?: Partial<Record<EquipSlot, string | undefined>>): Stats & { crit: number } {
    const saved = this.equip;
    if (override) this.equip = { ...this.equip, ...override };
    const b = this.baseStats();
    const f = this.flat();
    this.equip = saved;
    const s = { hp: b.hp + f.hp, mp: b.mp + f.mp, atk: b.atk + f.atk, def: b.def + f.def, mag: b.mag + f.mag, res: b.res + f.res, spd: b.spd + f.spd, crit: CLASSES[this.cls].crit + f.crit };
    if (this.hasPassive('vigueur')) s.hp = Math.round(s.hp * 1.1);
    if (this.hasPassive('premier_pas')) s.spd = Math.round(s.spd * 1.2);
    if (this.hasPassive('oeil_vif')) s.crit += 0.1;
    return s;
  }

  get stats(): Stats {
    return this.statsWith();
  }
  get maxHp(): number {
    return this.stats.hp;
  }
  get maxMp(): number {
    return this.stats.mp;
  }
  get crit(): number {
    return this.statsWith().crit;
  }
  get alive(): boolean {
    return this.hp > 0;
  }

  /** Compétences de combat connues, dans l'ordre de l'arbre. */
  get skills(): string[] {
    return this.tree.filter((n) => n.kind === 'skill' && this.learned.has(n.id)).map((n) => n.ref ?? n.id);
  }

  /** Passifs appris (équipés ou non). */
  get knownPassives(): string[] {
    return this.tree.filter((n) => n.kind === 'passive' && this.learned.has(n.id)).map((n) => n.ref ?? n.id);
  }

  hasPassive(id: string): boolean {
    return this.passives.includes(id);
  }

  get passiveSlots(): number {
    return passiveSlots(this.level);
  }

  // ------------------------------------------------------------ Arbre

  get pointsTotal(): number {
    return this.level;
  }
  get pointsSpent(): number {
    return this.tree.filter((n) => this.learned.has(n.id)).reduce((s, n) => s + n.cost, 0);
  }
  get points(): number {
    return this.pointsTotal - this.pointsSpent;
  }

  /** 'appris' | 'possible' | raison du blocage. */
  nodeState(n: TreeNode): { ok: boolean; learned: boolean; why: string } {
    if (this.learned.has(n.id)) return { ok: false, learned: true, why: 'Acquis' };
    const reqs = n.req ?? [];
    const met = reqs.length === 0 || (n.anyReq ? reqs.some((r) => this.learned.has(r)) : reqs.every((r) => this.learned.has(r)));
    if (!met) {
      const names = reqs.map((r) => this.tree.find((t) => t.id === r)?.name ?? r);
      return { ok: false, learned: false, why: `Requiert ${names.join(n.anyReq ? ' ou ' : ' et ')}` };
    }
    if (this.level < n.level) return { ok: false, learned: false, why: `Niveau ${n.level} requis` };
    if (this.points < n.cost) return { ok: false, learned: false, why: `${n.cost} point${n.cost > 1 ? 's' : ''} requis` };
    return { ok: true, learned: false, why: `Coût : ${n.cost} point${n.cost > 1 ? 's' : ''}` };
  }

  learn(n: TreeNode): boolean {
    if (!this.nodeState(n).ok) return false;
    const before = { hp: this.maxHp, mp: this.maxMp };
    this.learned.add(n.id);
    // un nouveau passif s'équipe tout seul s'il reste de la place
    if (n.kind === 'passive' && this.passives.length < this.passiveSlots) this.passives.push(n.ref ?? n.id);
    this.hp += Math.max(0, this.maxHp - before.hp);
    this.mp += Math.max(0, this.maxMp - before.mp);
    return true;
  }

  togglePassive(id: string): boolean {
    const i = this.passives.indexOf(id);
    const before = { hp: this.maxHp, mp: this.maxMp };
    if (i >= 0) this.passives.splice(i, 1);
    else if (this.passives.length < this.passiveSlots && this.knownPassives.includes(id)) this.passives.push(id);
    else return false;
    this.clamp(before);
    return true;
  }

  /** Après un changement de PV/Lueur max : on garde les points perdus, on plafonne. */
  private clamp(before: { hp: number; mp: number }): void {
    if (this.hp > 0) this.hp = Math.max(1, Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - before.hp)));
    this.mp = Math.min(this.maxMp, this.mp + Math.max(0, this.maxMp - before.mp));
  }

  // ------------------------------------------------------------ Équipement

  /** Équipe un objet de l'inventaire (renvoie l'ancien dans l'inventaire). */
  equipItem(slot: EquipSlot, id: string | undefined, party: Party): boolean {
    if (id) {
      const def = EQUIPMENT[id];
      if (!def || slotOf(slot) !== def.slot || !canEquip(def, this.cls) || !party.useItem(id)) return false;
    }
    const before = { hp: this.maxHp, mp: this.maxMp };
    const old = this.equip[slot];
    if (old) party.addItem(old);
    if (id) this.equip[slot] = id;
    else delete this.equip[slot];
    this.clamp(before);
    return true;
  }

  mods(): CombatMods {
    const gear = this.gear();
    const m: CombatMods = {
      counter: this.hasPassive('riposte') ? 0.25 : 0,
      dmgTaken: this.hasPassive('mur_vivant') ? 0.85 : 1,
      healMult: 1 + (this.hasPassive('main_douce') ? 0.25 : 0) + gear.reduce((s, g) => s + (g.healBonus ?? 0), 0),
      mpRegen: this.hasPassive('source_claire') ? 3 : 0,
      elemMult: this.hasPassive('flamme_vive') ? 1.2 : 1,
      costMult: this.hasPassive('esprit_calme') ? 0.8 : 1,
      statusResist: this.hasPassive('endurance') ? 0.5 : 0,
      immune: new Set(gear.flatMap((g) => g.immune ?? [])),
    };
    const w = this.equip.arme ? EQUIPMENT[this.equip.arme] : undefined;
    if (w?.element) m.weaponElement = w.element;
    if (w?.onHit) m.onHit = w.onHit;
    return m;
  }

  // ------------------------------------------------------------ Progression

  /** Ajoute de l'XP ; renvoie les niveaux gagnés. */
  gainXp(amount: number): { levels: number } {
    let levels = 0;
    this.xp += amount;
    while (this.xp >= xpForLevel(this.level + 1) && this.level < 30) {
      const before = { hp: this.maxHp, mp: this.maxMp };
      this.level++;
      levels++;
      if (this.hp > 0) this.hp += this.maxHp - before.hp;
      this.mp += this.maxMp - before.mp;
    }
    return { levels };
  }
}

export class Party {
  /** Les quatre héros, recrutés ou non. */
  roster: Hero[];
  /** Membres actifs, dans l'ordre de la formation. */
  members: string[] = ['bram'];
  gold = 60;
  /** Inventaire commun : consommables, objets de quête et équipement non porté. */
  items = new Map<string, number>([
    ['rosee', 4],
    ['sel_clair', 2],
    ['meche', 1],
    ['braise_flacon', 2],
  ]);

  constructor() {
    this.roster = [
      new Hero('bram', 'Bram', 'veilleur'),
      new Hero('sarn', 'Sarn', 'lamevent'),
      new Hero('ilore', 'Ilore', 'tisseuse'),
      new Hero('vesperin', 'Vesperin', 'chantebrume'),
    ];
  }

  /** Membres actifs (combat, menus). */
  get heroes(): Hero[] {
    return this.members.map((id) => this.roster.find((h) => h.id === id)!).filter(Boolean);
  }

  /** Recrute un héros : il rejoint au niveau du meneur, avec ses points et sa santé. */
  recruit(id: string): Hero | null {
    if (this.members.includes(id)) return null;
    const h = this.roster.find((x) => x.id === id);
    if (!h) return null;
    const lead = this.heroes[0];
    if (lead && h.level < lead.level) {
      h.xp = Math.max(h.xp, lead.xp);
      h.gainXp(0);
    }
    h.hp = h.maxHp;
    h.mp = h.maxMp;
    this.members.push(id);
    this.members.sort((a, b) => this.roster.findIndex((x) => x.id === a) - this.roster.findIndex((x) => x.id === b));
    return h;
  }

  get alive(): Hero[] {
    return this.heroes.filter((h) => h.alive);
  }

  count(id: string): number {
    return this.items.get(id) ?? 0;
  }

  addItem(id: string, n = 1): void {
    this.items.set(id, this.count(id) + n);
  }

  useItem(id: string): boolean {
    const n = this.count(id);
    if (n <= 0) return false;
    if (n === 1) this.items.delete(id);
    else this.items.set(id, n - 1);
    return true;
  }

  /** Consommables utilisables (menus de combat et d'objets) : pas les objets de quête. */
  consumables(): Array<[string, number]> {
    return [...this.items.entries()].filter(([id]) => !!ITEMS[id] && !ITEMS[id].key);
  }

  /** Objets de quête. */
  keyItems(): Array<[string, number]> {
    return [...this.items.entries()].filter(([id]) => !!ITEMS[id]?.key);
  }

  take(id: string, n = 1): boolean {
    if (this.count(id) < n) return false;
    for (let i = 0; i < n; i++) this.useItem(id);
    return true;
  }

  /** Équipement non porté. */
  gear(): Array<[string, number]> {
    return [...this.items.entries()].filter(([id]) => !!EQUIPMENT[id]);
  }

  /** Repos complet (Lanterne, auberge…). */
  restore(): void {
    for (const h of this.roster) {
      h.hp = h.maxHp;
      h.mp = h.maxMp;
      h.status.clear();
    }
  }
}

/** Groupe de la partie en cours. */
export let party = new Party();

export function newParty(): void {
  party = new Party();
}

/** Prix d'un objet quelconque (consommable ou équipement). */
export function priceOf(id: string): number {
  return ITEMS[id]?.price ?? EQUIPMENT[id]?.price ?? 0;
}

export function nameOf(id: string): string {
  return ITEMS[id]?.name ?? EQUIPMENT[id]?.name ?? id;
}

// Conditions de dialogue sur l'inventaire et le groupe : `item:herbe_lune>=3`, `groupe:taille>=4`.
setResolver((k) => {
  if (k.startsWith('item:')) return party.count(k.slice(5));
  if (k === 'groupe:taille') return party.members.length;
  if (k === 'groupe:or') return party.gold;
  if (k === 'groupe:niveau') return party.heroes[0]?.level ?? 1;
  if (k.startsWith('groupe:')) return party.members.includes(k.slice(7));
  return undefined;
});
