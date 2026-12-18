// Localisation (v3.1, étape 8).
//
// Principe : le français reste la langue source, écrit tel quel dans le code. Chaque langue est un
// dictionnaire « texte français exact → traduction » (src/i18n/<langue>.json), chargé au démarrage
// (boot.ts) avant le reste du jeu. Changer de langue enregistre le choix puis recharge la page.
//
// - Données (classes, boss, codex, échos…) : `localizeDeep` remplace sur place les chaînes des objets
//   exportés (liste dans src/i18n/targets.ts), en sautant les champs techniques (id, kind…).
// - Interface et textes composés : `tr('Étage {n} — {zone}', { n, zone })`. La clé est le texte français
//   avec ses {variables} ; il doit être écrit en littéral pour que l'extraction le trouve.
// - Atelier de test : `window.__i18nDump()` rend la liste des textes source vus (données + tr appelés).

export const LANGS = [
  { id: 'fr', name: 'Français' },
  { id: 'en', name: 'English' },
  { id: 'es', name: 'Español' },
  { id: 'de', name: 'Deutsch' },
  { id: 'it', name: 'Italiano' },
  { id: 'pt', name: 'Português' },
] as const;
export type Lang = (typeof LANGS)[number]['id'];

const KEY = 'web-gamio:roguelite:lang';
let lang: Lang = 'fr';
let dict: Record<string, string> = {};
/** Textes source rencontrés (pour l'extraction) : actif seulement en mode collecte. */
let seen: Set<string> | null = null;

export function currentLang(): Lang {
  return lang;
}

function pick(): Lang {
  const ok = (v: unknown): v is Lang => LANGS.some(l => l.id === v);
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (ok(q)) return q;
    const s = localStorage.getItem(KEY);
    if (ok(s)) return s;
  } catch {
    /* stockage indisponible */
  }
  const nav = (navigator.language || 'fr').slice(0, 2).toLowerCase();
  return ok(nav) ? nav : 'fr';
}

const loaders = import.meta.glob<{ default: Record<string, string> }>(['../i18n/*.json', '!../i18n/source.json']);

/** Choisit la langue et charge son dictionnaire (avant d'importer le jeu). */
export async function initLang() {
  lang = pick();
  try {
    if (new URLSearchParams(location.search).has('i18ndump')) seen = new Set();
  } catch {
    /* rien */
  }
  document.documentElement.lang = lang;
  if (lang === 'fr') return;
  const load = loaders[`../i18n/${lang}.json`];
  if (!load) return;
  try {
    dict = (await load()).default ?? {};
  } catch {
    dict = {};
  }
}

/** Enregistre la langue et recharge la page. */
export function setLang(l: Lang) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* rien */
  }
  const u = new URL(location.href);
  u.searchParams.delete('lang');
  location.replace(u.toString());
}

function fill(s: string, vars?: Record<string, unknown>) {
  if (!vars) return s;
  return s.replace(/\{([\p{L}\w]+)\}/gu, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Traduit un texte de l'interface (clé = texte français, variables entre accolades). */
export function tr(fr: string, vars?: Record<string, unknown>): string {
  seen?.add(fr);
  return fill(dict[fr] ?? fr, vars);
}

/** Traduit les textes statiques d'une page (nœuds texte rognés + title/placeholder/aria-label). */
export function localizeDom(root: ParentNode) {
  const attrs = ['title', 'placeholder', 'aria-label'];
  const fix = (el: Element) => {
    for (const a of attrs) {
      const v = el.getAttribute(a);
      if (!v || !v.trim()) continue;
      seen?.add(v);
      const t = dict[v];
      if (t !== undefined) el.setAttribute(a, t);
    }
  };
  if (root instanceof Element) fix(root);
  root.querySelectorAll('*').forEach(fix);
  const base: Node = root as unknown as Node;
  const w = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) nodes.push(n as Text);
  for (const n of nodes) {
    const parent = n.parentElement;
    if (parent && (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE')) continue;
    const raw = n.nodeValue ?? '';
    const t = raw.trim();
    if (!t || !/[A-Za-zÀ-ÿ]{2}/.test(t)) continue;
    seen?.add(t);
    const r = dict[t];
    if (r !== undefined) n.nodeValue = raw.replace(t, r);
  }
}

/** Champs jamais traduits (identifiants, références techniques). */
const SKIP = new Set(['id', 'kind', 'key', 'type', 'zone', 'zoneId', 'cls', 'classId', 'requires', 'flag', 'flags', 'scene', 'speakerId', 'icon', 'color', 'colour', 'shape', 'style', 'track', 'sfx', 'sound', 'mesh', 'model', 'variant', 'slot', 'part', 'anchor', 'enemy', 'enemies', 'bossId', 'url', 'src', 'href', 'theme', 'palette', 'font', 'ability', 'weapon', 'outfit', 'when', 'stat', 'stats', 'pattern', 'patterns', 'anim', 'pose', 'mood', 'music', 'shader', 'tex', 'texture', 'mat', 'material']);

/** Ressemble à du texte affiché (pas un identifiant ni un code). */
function isText(s: string) {
  if (/^[a-z0-9_-]+(:[a-z0-9_-]+)+$/.test(s)) return false;
  if (/^(Key|Digit|Arrow|Numpad|Shift|Control|Alt|Meta)[A-Za-z0-9]*$|^(Space|Tab|Escape|Enter|Backspace)$/.test(s)) return false;
  return s.length > 1 && (/\s/.test(s) || /[A-ZÀ-ÖØ-Þ]/.test(s[0]) || /[À-ÿ'’«»…!?.,:]/.test(s));
}

function isAccessor(o: object, k: string) {
  const d = Object.getOwnPropertyDescriptor(o, k);
  return !!d && (d.get !== undefined || d.set !== undefined);
}

/** Traduit sur place toutes les chaînes d'un objet de données (récursif). */
export function localizeDeep(obj: unknown, depth = 0, done = new WeakSet<object>()): void {
  if (!obj || typeof obj !== 'object' || depth > 12 || done.has(obj as object)) return;
  done.add(obj as object);
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i++) {
      const v = obj[i];
      if (typeof v === 'string') {
        if (isText(v)) {
          seen?.add(v);
          const t = dict[v];
          if (t !== undefined) obj[i] = t;
        }
      } else localizeDeep(v, depth + 1, done);
    }
    return;
  }
  // instances de classes (Three.js…) : on ne touche qu'aux objets simples
  const proto = Object.getPrototypeOf(obj);
  if (proto !== Object.prototype && proto !== null) return;
  const o = obj as Record<string, unknown>;
  for (const k of Object.keys(o)) {
    const v = o[k];
    // un champ technique n'est ignoré que s'il porte une chaîne : `ability: { name, desc }` ou `enemies: { kind: nom }` sont traduits
    if (SKIP.has(k) && (typeof v === 'string' || (Array.isArray(v) && v.every(x => typeof x === 'string')))) continue;
    if (typeof v === 'string') {
      if (isText(v)) {
        seen?.add(v);
        const t = dict[v];
        if (t !== undefined && !isAccessor(o, k)) o[k] = t;
      }
    } else if (v && typeof v === 'object') localizeDeep(v, depth + 1, done);
  }
}

// collecte pour l'extraction (?i18ndump) : voir tools/i18n-extract.mjs
Object.assign(window as object, {
  __i18nDump: () => (seen ? [...seen] : []),
  __i18n: { tr, currentLang },
});
