// Effets des nouveaux talents, décrits en données : un seul endroit pour ce qu'ils font,
// le texte affiché (toujours exact, rang par rang) et l'estimation du combo recommandé.
// Le combat (combat.ts, iris.ts, reactions.ts) ne fournit que les accroches.

/** Condition d'un bonus de dégâts : tags du coup, état de la cible, de l'équipe ou sauce. */
export type Cond =
  | 'lourd' | 'rapide' | 'corps'
  | 'boss' | 'big' | 'stunned' | 'low' | 'healthy' | 'synergy' | 'crit' | 'hurtHero' | 'farm' | 'crowd' | 'sauced' | 'duo'
  | 'piquante' | 'acide' | 'brulure' | 'reaction' | 'two' | 'gsauced'
  // Noé : sa cible sur la ligne arrière ou dans la mêlée, épluchée, coup d'un geste enchaîné.
  | 'back' | 'melee' | 'pare' | 'chained';

export type Stat =
  | 'atk' | 'hp' | 'rate' | 'crit' | 'critMul' | 'regen' | 'reduc' | 'armor' | 'heavy' | 'quick'
  | 'coins' | 'ing' | 'item' | 'cd' | 'dur'
  // Noé.
  | 'riposte' | 'appui' | 'draw' | 'cadence' | 'capDur' | 'revive';

export type Ev =
  | 'move' | 'lourd' | 'rapide' | 'corps' | 'synergy' | 'crit' | 'kill' | 'stun' | 'hurt' | 'lowhp' | 'wave' | 'boss' | 'ability'
  | 'shot' | 'react' | 'gsauce' | 'dodge' | 'perfect' | 'chain';

export type Act =
  | { a: 'zone' | 'splash'; x: number }
  | { a: 'stun'; s: number; all?: boolean }
  | { a: 'heal' | 'ally' | 'hasten' | 'block'; s: number }
  | { a: 'buff' | 'haste' | 'guard'; v: number; s: number }
  | { a: 'burn'; x: number; s: number }
  | { a: 'break'; n: number }
  | { a: 'loot'; x: number }
  | { a: 'sauce'; n: number }
  | { a: 'appui'; n: number }
  | { a: 'pare'; n: number; all?: boolean }
  | { a: 'quick' };

export type Effect =
  | { k: 'stat'; s: Stat; v: number }
  | { k: 'dmg'; c: Cond; v: number }
  | { k: 'on'; ev: Ev; every?: number; cd?: number; act: Act };

export const stat = (s: Stat, v: number): Effect => ({ k: 'stat', s, v });
export const dmg = (c: Cond, v: number): Effect => ({ k: 'dmg', c, v });
export const on = (ev: Ev, act: Act, every?: number, cd?: number): Effect => ({ k: 'on', ev, act, every, cd });

// --- Texte -------------------------------------------------------------------

const num = (x: number, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d });
const sign = (v: number) => (v < 0 ? '−' : '+');
const pc = (v: number) => `${sign(v)}${num(Math.abs(v) * 100)} %`;

const COND_TEXT: Record<Cond, string> = {
  lourd: 'des coups lourds', rapide: 'des coups rapides', corps: 'des coups de corps',
  boss: 'sur les caïds', big: 'sur les costauds et les caïds', stunned: 'sur les ennemis étourdis', low: 'sur les ennemis sous 30 % de PV',
  healthy: 'sur les ennemis au-dessus de 80 % de PV', synergy: 'sur les coups en synergie', crit: 'sur les critiques',
  hurtHero: 'quand Gaspard est sous 50 % de PV', farm: 'en farm', crowd: 'à 3 ennemis ou plus', sauced: 'sur les ennemis saucés', duo: 'quand Iris est là',
  piquante: 'des jets de piquante', acide: 'des jets d’acide', brulure: 'des brûlures', reaction: 'des réactions',
  two: 'sur les ennemis à deux sauces', gsauced: 'de Gaspard sur les ennemis saucés',
  back: 'sur la ligne arrière', melee: 'dans la mêlée', pare: 'sur les ennemis à 5 crans de Paré ou plus', chained: 'des gestes enchaînés',
};

const STAT_TEXT: Record<Stat, (v: number) => string> = {
  atk: (v) => `${pc(v)} d’attaque`, hp: (v) => `${pc(v)} de PV`, rate: (v) => `${pc(v)} de vitesse des coups`,
  crit: (v) => `${sign(v)}${num(Math.abs(v) * 100)} point${Math.abs(v) >= 0.02 ? 's' : ''} de critique`,
  critMul: (v) => `${sign(v)}×${num(Math.abs(v), 2)} aux dégâts critiques`,
  regen: (v) => `${pc(v)} de Récupération (PV fixes)`,
  reduc: (v) => `dégâts reçus ${sign(-v)}${num(Math.abs(v) * 100)} %`,
  armor: (v) => `${pc(v)} d’armure d’équipement`, heavy: (v) => `${pc(v)} aux coups lourds (s’ajoute à la lame)`,
  quick: (v) => `${pc(v)} aux coups rapides (s’ajoute à la lame)`, coins: (v) => `${pc(v)} de pièces`, ing: (v) => `${pc(v)} d’ingrédients`,
  riposte: (v) => `${pc(v)} de dégâts des ripostes`, appui: (v) => `appuis retrouvés ${num(v * 100)} % plus vite`,
  draw: (v) => `rengaine et dégaine ${num(v * 100)} % plus courtes`, cadence: (v) => `${sign(v)}${num(Math.abs(v) * 100)} % de dégâts par cran de Cadence`,
  capDur: (v) => `capacités à effet ${pc(v)} plus longues`, revive: (v) => `relevé avec ${num(v * 100)} % de PV en plus`,
  item: (v) => `${pc(v)} de chance d’objet`, cd: (v) => `capacités rechargées ${num(v * 100)} % plus vite`, dur: (v) => `sauces ${pc(v)} plus durables`,
};

const EVERY: Record<Ev, [one: string, many: string]> = {
  move: ['À chaque coup', 'coups'], lourd: ['À chaque coup lourd', 'coups lourds'], rapide: ['À chaque coup rapide', 'coups rapides'],
  corps: ['À chaque coup de corps', 'coups de corps'], synergy: ['À chaque synergie', 'synergies'], crit: ['Sur un critique', 'critiques'],
  kill: ['À chaque ennemi vaincu', 'ennemis vaincus'], stun: ['En étourdissant', 'étourdissements'], hurt: ['Quand on te touche', 'coups reçus'],
  lowhp: ['Sous 35 % de PV', ''], wave: ['À chaque vague', 'vagues'], boss: ['Quand un caïd arrive', ''],
  ability: ['À chaque capacité lancée', 'capacités lancées'], shot: ['À chaque tir', 'tirs'], react: ['À chaque réaction', 'réactions'],
  gsauce: ['Quand Gaspard frappe un ennemi saucé', 'coups de Gaspard sur un ennemi saucé'],
  dodge: ['À chaque esquive', 'esquives'], perfect: ['À chaque riposte', 'ripostes'], chain: ['À chaque geste enchaîné', 'gestes enchaînés'],
};
const FEM: Ev[] = ['synergy', 'wave', 'ability', 'react', 'dodge', 'perfect'];

function evText(e: Extract<Effect, { k: 'on' }>): string {
  const n = e.every ?? 1;
  const base = n > 1 ? `${FEM.includes(e.ev) ? 'Toutes les' : 'Tous les'} ${n} ${EVERY[e.ev][1]}` : EVERY[e.ev][0];
  return e.cd ? `${base} (toutes les ${e.cd} s au plus)` : base;
}

function actText(a: Act, r: number): string {
  switch (a.a) {
    case 'zone': return `une volée frappe tout devant (${num(a.x * r, 2)} × attaque)`;
    case 'splash': return `des éclats frappent autour de la cible (${num(a.x * r, 2)} × attaque)`;
    case 'stun': return `${a.all ? 'tous les ennemis sont étourdis' : 'la cible est étourdie'} ${num(a.s * r)} s`;
    case 'heal': return `rend {${num(a.s * r, 0)}} PV`;
    case 'ally': return `rend {${num(a.s * r, 0)}} PV à Gaspard`;
    case 'hasten': return `les capacités avancent de ${num(a.s * r)} s`;
    case 'block': return `la mousse arrête les projectiles ${num(a.s * r)} s`;
    case 'buff': return `${pc(a.v * r)} de dégâts pendant ${a.s} s`;
    case 'haste': return `${pc(a.v * r)} de vitesse pendant ${a.s} s`;
    case 'guard': return `dégâts reçus −${num(a.v * r * 100)} % pendant ${a.s} s`;
    case 'burn': return `tous les ennemis proches brûlent (${num(a.x * r, 2)} × attaque par seconde, ${a.s} s)`;
    case 'break': return `la garde de la cible casse (${a.n * r} cran${a.n * r > 1 ? 's' : ''} de carapace)`;
    case 'loot': return `pourboire : les pièces de ${num(a.x * r)} sbires`;
    case 'sauce': return `la sauce du jet gicle sur ${a.n * r} voisin${a.n * r > 1 ? 's' : ''}`;
    case 'quick': return 'le tir suivant part deux fois plus vite';
    case 'appui': return `${a.n * r} appui${a.n * r > 1 ? 's' : ''} rendu${a.n * r > 1 ? 's' : ''}`;
    case 'pare': return `+${a.n * r} cran${a.n * r > 1 ? 's' : ''} de Paré ${a.all ? 'à tous les ennemis' : 'à sa cible'}`;
  }
}

export function effectLine(e: Effect, rank: number): string {
  if (e.k === 'stat') return STAT_TEXT[e.s](e.v * rank);
  if (e.k === 'dmg') return `${pc(e.v * rank)} de dégâts ${COND_TEXT[e.c]}`;
  return `${evText(e)} : ${actText(e.act, rank)}`;
}

export function describe(fx: readonly Effect[], rank = 1): string {
  const s = fx.map((e) => effectLine(e, rank)).join(' ; ');
  return `${s.charAt(0).toUpperCase()}${s.slice(1)}.`;
}

// --- Exécution ---------------------------------------------------------------

export type WorldAct = Exclude<Act, { a: 'buff' | 'haste' | 'guard' }>;

/** Ce que le combat sait faire pour un talent. */
export interface TkHost {
  act(a: WorldAct, rank: number, name: string): void;
  /** Un effet temporaire commence : on le dit à l'écran. */
  show(name: string): void;
}

export interface Active {
  name: string;
  rank: number;
  fx: readonly Effect[];
}

interface Trigger {
  e: Extract<Effect, { k: 'on' }>;
  rank: number;
  name: string;
  n: number;
  wait: number;
}

export class TalentRuntime {
  private stats: Partial<Record<Stat, number>> = {};
  private dmgs: { c: Cond; v: number }[] = [];
  private triggers: Trigger[] = [];
  private buffs: { a: 'buff' | 'haste' | 'guard'; v: number; t: number; name: string }[] = [];
  private busy = false;
  host: TkHost | null = null;

  /** Recharge les effets ; les compteurs des talents gardés sont conservés. */
  set(list: readonly Active[]): void {
    const old = this.triggers;
    this.stats = {};
    this.dmgs = [];
    this.triggers = [];
    for (const t of list) {
      for (const e of t.fx) {
        if (e.k === 'stat') this.stats[e.s] = (this.stats[e.s] ?? 0) + e.v * t.rank;
        else if (e.k === 'dmg') this.dmgs.push({ c: e.c, v: e.v * t.rank });
        else {
          const prev = old.find((x) => x.name === t.name && x.e === e);
          this.triggers.push({ e, rank: t.rank, name: t.name, n: prev?.n ?? 0, wait: prev?.wait ?? 0 });
        }
      }
    }
    this.buffs = this.buffs.filter((b) => this.triggers.some((t) => t.name === b.name));
  }

  stat(s: Stat): number {
    return this.stats[s] ?? 0;
  }

  /** Multiplicateur des dégâts : les bonus qui s'appliquent s'additionnent. */
  mul(has: (c: Cond) => boolean): number {
    let sum = 0;
    for (const d of this.dmgs) if (has(d.c)) sum += d.v;
    return Math.max(0.1, 1 + sum);
  }

  private buff(a: 'buff' | 'haste' | 'guard'): number {
    let v = 0;
    for (const b of this.buffs) if (b.a === a) v += b.v;
    return v;
  }

  get buffDmg(): number {
    return 1 + this.buff('buff');
  }

  get buffRate(): number {
    return 1 + this.buff('haste');
  }

  /** Part des dégâts reçus qui reste (effets temporaires). */
  get buffTaken(): number {
    return Math.max(0.4, 1 - this.buff('guard'));
  }

  update(dt: number): void {
    for (const t of this.triggers) if (t.wait > 0) t.wait -= dt;
    if (!this.buffs.length) return;
    for (const b of this.buffs) b.t -= dt;
    this.buffs = this.buffs.filter((b) => b.t > 0);
  }

  /** Changement de stage ou KO : les effets en cours s'arrêtent, les recharges restent. */
  clear(): void {
    this.buffs = [];
  }

  /** Exécute `fn` sans que ce qu'il cause (un ennemi vaincu…) déclenche d'autres talents. */
  quiet(fn: () => void): void {
    const was = this.busy;
    this.busy = true;
    try {
      fn();
    } finally {
      this.busy = was;
    }
  }

  fire(ev: Ev): void {
    // Un effet ne se déclenche pas lui-même (volée → vaincu → volée…).
    if (this.busy) return;
    for (const t of this.triggers) {
      if (t.e.ev !== ev) continue;
      t.n++;
      if (t.n < (t.e.every ?? 1)) continue;
      if (t.wait > 0) continue;
      t.n = 0;
      t.wait = t.e.cd ?? 0;
      const a = t.e.act;
      if (a.a === 'buff' || a.a === 'haste' || a.a === 'guard') {
        const old = this.buffs.find((b) => b.name === t.name && b.a === a.a);
        if (old) old.t = a.s;
        else {
          this.buffs.push({ a: a.a, v: a.v * t.rank, t: a.s, name: t.name });
          this.host?.show(t.name);
        }
        continue;
      }
      this.quiet(() => this.host?.act(a as WorldAct, t.rank, t.name));
    }
  }
}
