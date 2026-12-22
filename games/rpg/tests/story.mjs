// Parcours Playwright de l'étape 8 : node tests/story.mjs [url] [dossier-captures]
// Trame principale (Odon, recrutement, route fermée/ouverte), mur de brume, coffre, levier,
// Lanterne (allumage, repos, voyage), journal de quêtes, quête secondaire et écran de fin.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/jeu/';
const out = process.argv[3] ?? '.';
const errors = [];
const fail = (m) => { errors.push(m); console.log('ÉCHEC', m); };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url);
await p.waitForTimeout(700);
await p.evaluate(() => localStorage.clear());
await p.keyboard.press('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.waitForTimeout(900);

const top = () => p.evaluate(() => window.__rpg.game.top.id);
const W = 'window.__rpg.game.stack.find((s) => s.id === "world")';
const world = () => p.evaluate(`(() => { const w = ${W}; return { map: w.map.def.id, x: Math.floor(w.x / 32), y: Math.floor(w.y / 32) }; })()`);
const flags = () => p.evaluate(() => window.__rpg.flags);
const members = () => p.evaluate(() => window.__rpg.party.members.join(','));
const press = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(130); };
const hold = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(100); };
/** Place le héros (tuiles) dans une zone, sans combat immédiat. */
const tp = (map, tx, ty, facing) => p.evaluate(([map, tx, ty, facing, W]) => {
  const w = eval(W);
  if (map && w.map.def.id !== map) w.loadMap(map, 'start');
  w.x = w.prevX = tx * 32 + 16; w.y = w.prevY = ty * 32 + 28; w.facing = facing; w.cam.snap(w.x, w.y - 16); w.safe = 99;
}, [map, tx, ty, facing, W]);
/** Mène un dialogue à son terme ; `picks` = nombre de flèches ↓ à chaque menu de choix. */
const talk = async (picks = []) => {
  for (let i = 0; i < 60; i++) {
    await p.waitForTimeout(160);
    const st = await p.evaluate(() => { const d = window.__rpg.game.top; return d.id === 'dialogue' ? { menu: !!d.menu } : { id: d.id }; });
    if (!st.menu && st.id) return st.id;
    if (st.menu) { const n = picks.shift() ?? 0; for (let k = 0; k < n; k++) await press('ArrowDown'); }
    await press('Enter');
  }
  return top();
};
const interact = async (picks) => { await press('Enter'); await p.waitForTimeout(150); return talk(picks); };

// 1) Seul et sans quête : la route de l'est est fermée
await tp('vieillemeche', 61, 22, 'right');
await hold('ArrowRight', 700);
if ((await top()) !== 'dialogue') fail('la route de l’est devrait être refusée');
await talk();
if ((await world()).map !== 'vieillemeche') fail('le héros est sorti du village sans groupe');

// 2) Odon donne la quête principale
await tp('maison_odon', 9, 5, 'left');
await interact([0]);
let f = await flags();
if (!f.quete_lanternes) fail('Odon n’a pas donné la quête');

// 3) Recrutement : Sarn, Ilore, puis Vesperin après l'énigme
await tp('vieillemeche', 28, 20, 'up');
await interact();
await tp('vieillemeche', 33, 26, 'up');
await interact();
await tp('vieillemeche', 27, 20, 'left');
await interact([1, 0]); // « Une flamme. » puis « Viens avec nous »
await p.waitForTimeout(300);
console.log('groupe', await members());
if ((await members()) !== 'bram,sarn,ilore,vesperin') fail('le groupe n’est pas complet');
const npcs = await p.evaluate(`${W}.npcs.map((n) => n.def.speaker).join(',')`);
if (/sarn|ilore|vesperin/.test(npcs)) fail(`les recrues sont encore sur la place (${npcs})`);
await p.screenshot({ path: `${out}/story-groupe.png` });

// 4) La route s'ouvre ; à la Lisière, le mur de brume tient jusqu'au Gardien
await tp('vieillemeche', 61, 22, 'right');
await hold('ArrowRight', 900);
await p.waitForTimeout(900);
if ((await world()).map !== 'lisiere') fail('la route de l’est ne mène pas à la Lisière');
await tp('lisiere', 42, 15, 'right');
await hold('ArrowRight', 600);
if ((await world()).map !== 'lisiere') fail('le mur de brume laisse passer');
if ((await top()) === 'dialogue') await talk();
// coffre de la toupie (4,3), regardé depuis (5,3)
await tp('lisiere', 5, 3, 'left');
await interact();
if (!(await p.evaluate(() => window.__rpg.party.count('toupie')))) fail('coffre de la toupie non ouvert');
await p.evaluate(() => window.__rpg.setFlags({ gardien_vaincu: true }));
await tp('lisiere', 40, 15, 'right');
await p.evaluate(`${W}.map.refresh()`);
await hold('ArrowRight', 2600);
await p.waitForTimeout(900);
const wz = await world();
if (wz.map !== 'foret') fail(`le mur de brume ne s’est pas levé (${wz.map})`);
await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/story-foret.png` });

// 5) Levier de la grotte : la grille se lève
await tp('grotte_1', 4, 13, 'up');
await p.waitForTimeout(200);
const before = await p.evaluate(`${W}.map.isSolid(19, 12)`);
await interact();
const after = await p.evaluate(`${W}.map.isSolid(19, 12)`);
if (!before || after) fail(`la grille ne se lève pas (${before} → ${after})`);

// 6) Lanterne de la grotte : éteinte tant que le boss veille, puis allumée
await tp('grotte_2', 15, 4, 'up');
await interact();
if ((await flags()).lanterne_grotte) fail('Lanterne allumée sans vaincre l’Écho');
await p.evaluate(() => window.__rpg.setFlags({ echo_vaincu: true }));
await p.evaluate(() => { const h = window.__rpg.party.heroes[1]; h.hp = 5; });
await interact();
if (!(await flags()).lanterne_grotte) fail('la Lanterne ne s’allume pas');
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/story-lanterne.png` });
// menu : se reposer, puis voyager vers le hameau
await interact([0]);
if ((await p.evaluate(() => window.__rpg.party.heroes[1].hp)) <= 5) fail('le repos à la Lanterne ne soigne pas');
await press('Enter');
await p.waitForTimeout(300);
await talk([1, 0]); // « Voyager » → première destination (Vieille-Mèche)
await p.waitForTimeout(1500);
if ((await world()).map !== 'vieillemeche') fail(`le voyage n’a pas mené au hameau (${(await world()).map})`);

// 7) Quête secondaire : rendre la toupie à Pipo
await p.evaluate(() => window.__rpg.setFlags({ pipo_toupie: true }));
const pipo = await p.evaluate(`(() => { const n = ${W}.npcs.find((n) => n.def.speaker === 'pipo'); return [Math.floor(n.x / 32), Math.floor(n.y / 32)]; })()`);
await p.evaluate(`(() => { const w = ${W}; const n = w.npcs.find((n) => n.def.speaker === 'pipo'); n.update = () => {}; w.x = w.prevX = n.x + 22; w.y = w.prevY = n.y; w.facing = 'left'; w.cam.snap(w.x, w.y - 16); })()`);
const gold0 = await p.evaluate(() => window.__rpg.party.gold);
await interact();
f = await flags();
if (!f.toupie_rendue) fail(`toupie non rendue à Pipo (${pipo})`);
if ((await p.evaluate(() => window.__rpg.party.gold)) !== gold0 + 60) fail('récompense de Pipo absente');

// 8) Journal de quêtes
await press('Tab');
await p.waitForTimeout(300);
for (let i = 0; i < 5; i++) await press('ArrowDown');
await press('Enter');
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/story-quetes.png` });
const sec = await p.evaluate(() => window.__rpg.game.top.section);
if (sec !== 'quests') fail(`journal de quêtes non ouvert (${sec})`);
await press('Escape');
await press('Escape');
await p.waitForTimeout(300);

// 9) Fin : la dernière Lanterne lance le générique
await p.evaluate(() => window.__rpg.setFlags({ coeur_vaincu: true, lanterne_tour: true }));
await tp('sanct_2', 14, 4, 'up');
await interact();
await p.waitForTimeout(2600);
if ((await top()) !== 'ending') fail(`pas d’écran de fin (${await top()})`);
await p.waitForTimeout(9000);
await p.screenshot({ path: `${out}/story-fin.png` });
const best = await p.evaluate(() => JSON.parse(localStorage.getItem('web-gamio:rpg:best') || '{}'));
if (!best.time) fail('meilleur temps non enregistré');

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Parcours de l’histoire OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
