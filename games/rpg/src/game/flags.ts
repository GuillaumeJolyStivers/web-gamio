/**
 * Drapeaux d'histoire : petites valeurs nommées (vrai/faux, compteurs, textes)
 * lues par les dialogues et, plus tard, par les quêtes et la sauvegarde.
 */
export type FlagVal = number | boolean | string;

/** Modification : valeur à écrire, ou `{ add: n }` pour incrémenter un compteur. */
export type FlagSet = Record<string, FlagVal | { add: number }>;

/**
 * Condition :
 * `"a"` (vrai si non nul) · `"!a"` · `"a>=2"` · `"a<3"` · `"a==texte"` · `"a!=1"`,
 * ou un tableau de conditions (toutes requises).
 */
export type Cond = string | string[];

const flags = new Map<string, FlagVal>();

/** Valeurs calculées hors drapeaux (ex. `item:herbe_lune>=3`), branchées par le jeu. */
let resolver: ((key: string) => FlagVal | undefined) | null = null;
export function setResolver(fn: (key: string) => FlagVal | undefined): void {
  resolver = fn;
}
const val = (k: string): FlagVal | undefined => (k.includes(':') && resolver ? resolver(k) ?? flags.get(k) : flags.get(k));

export function getFlag(k: string): FlagVal | undefined {
  return flags.get(k);
}

export function setFlags(set?: FlagSet): void {
  if (!set) return;
  for (const [k, v] of Object.entries(set)) {
    if (typeof v === 'object') flags.set(k, (Number(flags.get(k)) || 0) + v.add);
    else flags.set(k, v);
  }
}

export function check(cond?: Cond | null): boolean {
  if (cond == null) return true;
  if (Array.isArray(cond)) return cond.every((c) => check(c));
  const c = cond.trim();
  if (c.startsWith('!')) return !check(c.slice(1));
  const m = /^([\w:.-]+)\s*(>=|<=|==|!=|>|<)\s*(.+)$/.exec(c);
  if (!m) {
    const v = val(c);
    return v !== undefined && v !== false && v !== 0 && v !== '';
  }
  const [, k, op, raw] = m;
  const v = val(k);
  const num = Number(raw);
  if (!Number.isNaN(num)) {
    const n = Number(v) || 0;
    switch (op) {
      case '>=': return n >= num;
      case '<=': return n <= num;
      case '>': return n > num;
      case '<': return n < num;
      case '==': return n === num;
      case '!=': return n !== num;
    }
  }
  return op === '==' ? String(v) === raw : op === '!=' ? String(v) !== raw : false;
}

export function resetFlags(): void {
  flags.clear();
}

export function exportFlags(): Record<string, FlagVal> {
  return Object.fromEntries(flags);
}

export function importFlags(data: Record<string, FlagVal>): void {
  flags.clear();
  for (const [k, v] of Object.entries(data)) flags.set(k, v);
}
