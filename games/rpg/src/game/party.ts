import type { CharSpec } from '../gfx/characters';
import { CLASS_SPECS } from '../gfx/characters';

/**
 * Le groupe : quatre héros, inventaire, or. Version minimale pour les combats ;
 * l'étape 5 ajoute l'arbre de compétences, les passifs et l'équipement.
 */
export type ClassId = keyof typeof CLASS_SPECS;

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
  /** Compétences débloquées par niveau. */
  skills: Array<[number, string]>;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  veilleur: {
    name: 'Veilleur',
    base: { hp: 120, mp: 20, atk: 14, def: 16, mag: 6, res: 10, spd: 8 },
    growth: { hp: 14, mp: 2, atk: 2, def: 2.4, mag: 0.6, res: 1.2, spd: 0.7 },
    crit: 0.05,
    skills: [[1, 'provocation'], [1, 'coup_bouclier'], [3, 'rempart']],
  },
  lamevent: {
    name: 'Lame-Vent',
    base: { hp: 92, mp: 18, atk: 16, def: 9, mag: 6, res: 8, spd: 15 },
    growth: { hp: 10, mp: 2, atk: 2.6, def: 1.2, mag: 0.5, res: 1, spd: 1.4 },
    crit: 0.15,
    skills: [[1, 'double_entaille'], [2, 'lame_saignante'], [4, 'bourrasque']],
  },
  tisseuse: {
    name: 'Tisseuse de Lueur',
    base: { hp: 80, mp: 40, atk: 7, def: 8, mag: 14, res: 14, spd: 10 },
    growth: { hp: 9, mp: 4, atk: 0.8, def: 1, mag: 2.2, res: 2, spd: 1 },
    crit: 0.04,
    skills: [[1, 'soin'], [1, 'purification'], [3, 'lueur_partagee'], [5, 'ravivage']],
  },
  chantebrume: {
    name: 'Chante-Brume',
    base: { hp: 76, mp: 45, atk: 6, def: 7, mag: 17, res: 12, spd: 11 },
    growth: { hp: 8, mp: 4.5, atk: 0.6, def: 0.9, mag: 2.6, res: 1.6, spd: 1.1 },
    crit: 0.05,
    skills: [[1, 'braise'], [1, 'givre'], [2, 'berceuse'], [4, 'foudre']],
  },
};

/** XP totale requise pour atteindre le niveau n (n ≥ 2). */
export function xpForLevel(n: number): number {
  return Math.round(20 * (n - 1) ** 1.6 + 10 * (n - 1));
}

export class Hero {
  level = 1;
  xp = 0;
  hp: number;
  mp: number;
  status = new Map<string, number>();

  constructor(
    readonly id: string,
    readonly name: string,
    readonly cls: ClassId,
  ) {
    this.hp = this.maxHp;
    this.mp = this.maxMp;
  }

  get spec(): CharSpec {
    return CLASS_SPECS[this.cls];
  }

  private stat(k: keyof Stats): number {
    const c = CLASSES[this.cls];
    return Math.round(c.base[k] + c.growth[k] * (this.level - 1));
  }

  get maxHp(): number {
    return this.stat('hp');
  }
  get maxMp(): number {
    return this.stat('mp');
  }
  get stats(): Stats {
    return { hp: this.maxHp, mp: this.maxMp, atk: this.stat('atk'), def: this.stat('def'), mag: this.stat('mag'), res: this.stat('res'), spd: this.stat('spd') };
  }
  get crit(): number {
    return CLASSES[this.cls].crit;
  }
  get skills(): string[] {
    return CLASSES[this.cls].skills.filter(([lv]) => lv <= this.level).map(([, id]) => id);
  }
  get alive(): boolean {
    return this.hp > 0;
  }

  /** Ajoute de l'XP ; renvoie les niveaux gagnés et les nouvelles compétences. */
  gainXp(amount: number): { levels: number; learned: string[] } {
    const before = this.skills;
    let levels = 0;
    this.xp += amount;
    while (this.xp >= xpForLevel(this.level + 1) && this.level < 30) {
      const oldHp = this.maxHp;
      const oldMp = this.maxMp;
      this.level++;
      levels++;
      if (this.hp > 0) this.hp += this.maxHp - oldHp;
      this.mp += this.maxMp - oldMp;
    }
    return { levels, learned: this.skills.filter((s) => !before.includes(s)) };
  }
}

export class Party {
  heroes: Hero[];
  gold = 30;
  items = new Map<string, number>([
    ['rosee', 4],
    ['sel_clair', 2],
    ['meche', 1],
    ['braise_flacon', 2],
  ]);

  constructor() {
    this.heroes = [
      new Hero('bram', 'Bram', 'veilleur'),
      new Hero('sarn', 'Sarn', 'lamevent'),
      new Hero('ilore', 'Ilore', 'tisseuse'),
      new Hero('vesperin', 'Vesperin', 'chantebrume'),
    ];
  }

  get alive(): Hero[] {
    return this.heroes.filter((h) => h.alive);
  }

  addItem(id: string, n = 1): void {
    this.items.set(id, (this.items.get(id) ?? 0) + n);
  }

  useItem(id: string): boolean {
    const n = this.items.get(id) ?? 0;
    if (n <= 0) return false;
    if (n === 1) this.items.delete(id);
    else this.items.set(id, n - 1);
    return true;
  }

  /** Repos complet (auberge, Lanterne…). */
  restore(): void {
    for (const h of this.heroes) {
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
