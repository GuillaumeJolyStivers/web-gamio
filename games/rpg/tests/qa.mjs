// QA de l'étape 9 : node tests/qa.mjs [url]
// Toutes les zones : points d'arrivée libres, et chaque sortie franchie à pied mène
// bien à sa destination (en marchant vraiment, collisions comprises).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/';
const errors = [];
const fail = (m) => { errors.push(m); console.log('ÉCHEC', m); };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForTimeout(700);
await p.evaluate(() => localStorage.clear());
await p.keyboard.press('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
// tout est ouvert : groupe complet, obstacles levés
await p.evaluate(() => {
  for (const id of ['sarn', 'ilore', 'vesperin']) window.__rpg.party.recruit(id);
  window.__rpg.setFlags({ quete_lanternes: true, gardien_vaincu: true, lanterne_grotte: true, lanterne_tour: true, grotte_grille: true, tour_grille_a: true, tour_grille_b: true, sanct_grille: true });
});

const W = '(window.__rpg.game.stack.find((s) => s.id === "world"))';
// la liste des zones vient du jeu lui-même (sorties connues de proche en proche)
const todo = ['vieillemeche', 'sanct_1']; // l'île n'est accessible qu'en barque
const seen = new Set();
let exits = 0;
while (todo.length) {
  const id = todo.shift();
  if (seen.has(id)) continue;
  seen.add(id);
  const data = await p.evaluate(`(() => { const w = ${W}; w.loadMap('${id}', 'start'); w.safe = 1e9;
    const m = w.map; const bad = [];
    for (const [k, s] of m.spawns) if (m.boxBlocked(s.px - 7, s.py - 8, 14, 8)) bad.push(k);
    return { bad, exits: m.exits.map((e) => ({ x: e.x, y: e.y, w: e.w, h: e.h, to: e.to, dir: e.dir })) }; })()`);
  if (data.bad.length) fail(`${id} : points d'arrivée dans un mur : ${data.bad.join(', ')}`);
  for (const e of data.exits) {
    if (!seen.has(e.to)) todo.push(e.to);
    const dir = e.dir ?? 'right';
    const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[dir];
    // départ : au centre de la sortie, une tuile en retrait
    const sx = e.x + e.w / 2 + back[0] * 30;
    const sy = e.y + e.h / 2 + 4 + back[1] * 30;
    await p.waitForFunction(() => !window.__rpg.game.transitioning, null, { timeout: 5000 }).catch(() => {});
    await p.evaluate(`(() => { const w = ${W}; w.loadMap('${id}', 'start'); w.safe = 1e9; w.x = w.prevX = ${sx}; w.y = w.prevY = ${sy}; w.facing = '${dir}'; w.cam.snap(w.x, w.y); })()`);
    const key = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[dir];
    await p.keyboard.down(key);
    await p.waitForTimeout(700);
    await p.keyboard.up(key);
    await p.waitForTimeout(800);
    await p.waitForFunction(() => !window.__rpg.game.transitioning, null, { timeout: 5000 }).catch(() => {});
    const now = await p.evaluate(`(() => { const w = ${W}; return { map: w.map.def.id, top: window.__rpg.game.top.id }; })()`);
    exits++;
    if (now.map !== e.to) fail(`${id} → ${e.to} : sortie non franchie (encore dans ${now.map}, écran ${now.top})`);
    if (now.top !== 'world') await p.keyboard.press('Escape');
  }
}
console.log(`${seen.size} zones parcourues, ${exits} sorties franchies`);
await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'QA des zones OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
