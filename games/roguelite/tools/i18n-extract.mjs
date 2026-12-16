// Extraction des textes à traduire (v3.1, étape 8). Voir src/core/i18n.ts.
//
//   node tools/i18n-extract.mjs [--url http://localhost:8080/games/roguelite/]
//
// 1. Analyse statique : premier argument littéral de chaque appel tr(...) dans src/.
// 2. Collecte à l'exécution (Playwright, ?i18ndump) : textes des données traduits sur place au démarrage
//    (localizeDeep) et textes statiques de la page (localizeDom).
// Écrit src/i18n/source.json (liste triée) et, pour chaque langue, src/i18n/todo/<langue>.json : les clés
// manquantes (valeur vide), à traduire puis fusionner avec --merge. Signale les clés obsolètes.
//
//   node tools/i18n-extract.mjs --merge     fusionne todo/<langue>.json (valeurs non vides) dans <langue>.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(SRC, 'i18n');
const LANGS = ['en', 'es', 'de', 'it', 'pt'];
const args = process.argv.slice(2);
const read = f => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
const write = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n');

if (args.includes('--merge')) {
  for (const l of LANGS) {
    const todoF = path.join(OUT, 'todo', `${l}.json`);
    const dict = read(path.join(OUT, `${l}.json`));
    const todo = read(todoF);
    let n = 0;
    for (const [k, v] of Object.entries(todo)) if (typeof v === 'string' && v.trim()) { dict[k] = v; n++; delete todo[k]; }
    write(path.join(OUT, `${l}.json`), dict);
    if (fs.existsSync(todoF)) write(todoF, todo);
    console.log(`${l} : ${n} fusionnées, ${Object.keys(todo).length} restantes`);
  }
  process.exit(0);
}

// --- 1. tr('…') dans le code
const keys = new Map(); // clé -> fichiers
const add = (k, f) => { if (!keys.has(k)) keys.set(k, new Set()); keys.get(k).add(f); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.ts$/.test(e.name) ? [path.join(d, e.name)] : []));
const dynamic = [];
// fichiers dont les étapes de scène sont traduites au moment de jouer (localizeDeep sur les étapes) :
// tous leurs littéraux « texte » sont extraits
const FULL = new Set(['game/storyScenes.ts', 'game/finale.ts']);
const looksText = t => t.length > 1 && /[A-Za-zÀ-ÿ]{2}/.test(t) && (/\s/.test(t) || /^[A-ZÀ-ÖØ-Þ]/.test(t) || /[À-ÿ'’«»…!?.,]/.test(t)) && !/^[a-z0-9_-]+(:[a-z0-9_-]+)+$/.test(t) && !/^[.\/]/.test(t);
for (const file of walk(SRC)) {
  const rel = path.relative(SRC, file);
  if (rel.startsWith('ui/testlab')) continue;
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const visit = n => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'tr' && n.arguments.length) {
      const a = n.arguments[0];
      if (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a)) add(a.text, rel);
      else dynamic.push(`${rel}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`);
    }
    else if (FULL.has(rel.replace(/\\/g, '/')) && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && !ts.isImportDeclaration(n.parent) && looksText(n.text)) add(n.text, rel);
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
const nStatic = keys.size;

// --- 2. collecte à l'exécution
const url = args.includes('--url') ? args[args.indexOf('--url') + 1] : 'http://localhost:8080/games/roguelite/';
const { chromium } = createRequire(import.meta.url)('playwright'); // Playwright global (NODE_PATH)
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.goto(url + '?lang=fr&i18ndump');
await p.waitForFunction(() => typeof window.__i18nDump === 'function' && window.__i18nDump().length > 100, null, { timeout: 60000 });
await p.waitForTimeout(2000);
const dump = await p.evaluate(() => window.__i18nDump());
await b.close();
for (const s of dump) add(s, '(données)');

const junk = s => !/[A-Za-zÀ-ÿ]{2}/.test(s) || /^[a-z0-9_-]+(:[a-z0-9_-]+)+$/.test(s);
const source = [...keys.keys()].filter(s => !junk(s)).sort((a, b) => a.localeCompare(b, 'fr'));
fs.mkdirSync(path.join(OUT, 'todo'), { recursive: true });
write(path.join(OUT, 'source.json'), source);
const set = new Set(source);
console.log(`${source.length} textes (${nStatic} tr statiques, ${dump.length} collectés), ${source.reduce((a, s) => a + s.length, 0)} caractères`);
if (dynamic.length) console.log(`tr() à argument non littéral (non extraits) : ${dynamic.join(', ')}`);
for (const l of LANGS) {
  const dict = read(path.join(OUT, `${l}.json`));
  const todo = {};
  for (const s of source) if (!(s in dict)) todo[s] = '';
  write(path.join(OUT, 'todo', `${l}.json`), todo);
  const obsolete = Object.keys(dict).filter(k => !set.has(k));
  console.log(`${l} : ${Object.keys(todo).length} à traduire, ${obsolete.length} obsolètes`);
}
