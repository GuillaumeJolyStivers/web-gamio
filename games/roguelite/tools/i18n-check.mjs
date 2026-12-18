// Vérifie un dictionnaire de traduction : node tools/i18n-check.mjs <fichier.json> [--source src/i18n/source.json]
// Contrôle : clés connues, aucune valeur vide, mêmes {variables}, mêmes balises HTML et mêmes <kbd>.
import fs from 'node:fs';
const [file] = process.argv.slice(2).filter(a => !a.startsWith('--'));
const src = JSON.parse(fs.readFileSync(new URL('../src/i18n/source.json', import.meta.url), 'utf8'));
const dict = JSON.parse(fs.readFileSync(file, 'utf8'));
const set = new Set(src);
const vars = s => (s.match(/\{[\p{L}\w]+\}/gu) ?? []).sort().join(' ');
const tags = s => (s.match(/<\/?[a-z]+[^>]*>/gi) ?? []).map(t => t.replace(/\s.*>/, '>').toLowerCase()).sort().join('');
const errs = [];
for (const [k, v] of Object.entries(dict)) {
  if (!set.has(k)) errs.push(`clé inconnue : ${k.slice(0, 60)}`);
  else if (typeof v !== 'string' || !v.trim()) errs.push(`vide : ${k.slice(0, 60)}`);
  else {
    if (vars(k) !== vars(v)) errs.push(`variables ${vars(k)} ≠ ${vars(v)} : ${k.slice(0, 60)}`);
    if (tags(k) !== tags(v)) errs.push(`balises différentes : ${k.slice(0, 60)}`);
  }
}
const missing = src.filter(k => !(k in dict));
console.log(`${file} : ${Object.keys(dict).length} traduites, ${missing.length} manquantes, ${errs.length} erreurs`);
for (const e of errs.slice(0, 40)) console.log('  ' + e);
process.exit(errs.length ? 1 : 0);
