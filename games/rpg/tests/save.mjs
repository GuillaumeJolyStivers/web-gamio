// Sauvegardes : node tests/save.mjs [url] [dossier-captures]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/jeu/';
const out = process.argv[3] ?? '.';
const errors = [];
const fail = (m) => { errors.push(m); console.log('ÉCHEC', m); };
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
const p = await ctx.newPage();
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
p.on('pageerror', (e) => errors.push(e.message));
const top = () => p.evaluate(() => window.__rpg.game.top.id);
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(120); } };

await p.goto(url);
await p.evaluate(() => localStorage.clear());
await p.reload();
await p.waitForTimeout(700);
const titleItems = await p.evaluate(() => window.__rpg.game.top.menu.items.map((i) => (typeof i.disabled === 'function' ? i.disabled() : !!i.disabled)));
console.log('titre sans sauvegarde — désactivés :', titleItems);
if (!titleItems[1] || !titleItems[2]) fail('Continuer/Charger devraient être grisés sans sauvegarde');
await key('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.evaluate(() => { for (const id of ['sarn', 'ilore', 'vesperin']) window.__rpg.party.recruit(id); window.__rpg.setFlags({ quete_lanternes: true }); });
await p.waitForTimeout(900);

// 1) État de partie particulier
await p.evaluate(() => {
  const pa = window.__rpg.party;
  pa.gold = 777;
  pa.addItem('epee_garde');
  const bram = pa.heroes[0];
  bram.gainXp(90);
  bram.learn(bram.tree.find((n) => n.id === 'vigueur'));
  bram.equipItem('arme', 'epee_garde', pa);
  pa.heroes[1].hp = 33;
});
// 2) Passage à la Lisière (sauvegarde auto au changement de zone)
await p.evaluate(() => { const w = window.__rpg.game.top; w.x = w.prevX = 61 * 32 + 16; w.y = w.prevY = 22 * 32 + 28; w.facing = 'right'; w.cam.snap(w.x, w.y); });
await p.keyboard.down('ArrowRight'); await p.waitForTimeout(900); await p.keyboard.up('ArrowRight');
await p.waitForTimeout(900);
const auto = await p.evaluate(() => JSON.parse(localStorage.getItem('web-gamio:rpg:save:auto') || 'null'));
console.log('sauvegarde auto :', auto && { map: auto.map, gold: auto.gold, place: auto.place });
if (!auto || auto.map !== 'lisiere') fail('pas de sauvegarde automatique au changement de zone');
await p.screenshot({ path: `${out}/save-auto.png` });

// 3) Sauvegarde manuelle dans l'emplacement 1 depuis le menu du groupe
await p.evaluate(() => { const w = window.__rpg.game.top; w.x = w.prevX = 8 * 32 + 16; w.y = w.prevY = 22 * 32 + 28; w.cam.snap(w.x, w.y); w.safe = 99; });
await key('Tab');
await p.evaluate(() => { const r = window.__rpg.game.top.root; r.index = r.items.findIndex((x) => x.label === 'Sauvegarder'); });
await key('Enter');
if ((await top()) !== 'savemenu') fail('le menu de sauvegarde ne s’ouvre pas');
await key('Enter'); // emplacement 1
await p.waitForTimeout(200);
await p.screenshot({ path: `${out}/save-menu.png` });
const slot1 = await p.evaluate(() => !!localStorage.getItem('web-gamio:rpg:save:1'));
if (!slot1) fail('emplacement 1 non écrit');

// 4) Rechargement complet de la page, puis « Continuer »
await p.reload();
await p.waitForTimeout(800);
const idx = await p.evaluate(() => window.__rpg.game.top.menu.index);
if (idx !== 1) fail('« Continuer » n’est pas présélectionné');
await p.screenshot({ path: `${out}/save-titre.png` });
await key('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.waitForTimeout(900);
const st = await p.evaluate(() => {
  const w = window.__rpg.game.top;
  const pa = window.__rpg.party;
  const bram = pa.heroes[0];
  return { map: w.map.def.id, tx: Math.floor(w.x / 32), gold: pa.gold, lv: bram.level, vig: bram.learned.has('vigueur'), arme: bram.equip.arme, sarnHp: pa.heroes[1].hp };
});
console.log('après rechargement :', st);
if (st.map !== 'lisiere' || st.gold !== 777 || !st.vig || st.arme !== 'epee_garde' || st.sarnHp !== 33 || st.tx !== 8) fail('état restauré incorrect');

// 5) Sauvegarde abîmée : ne doit rien casser
await p.evaluate(() => {
  localStorage.setItem('web-gamio:rpg:save:2', '{pas du json');
  localStorage.setItem('web-gamio:rpg:save:3', JSON.stringify({ v: 1, savedAt: '2000-01-01T00:00:00Z', map: 'inconnue', x: -5, y: 'a', facing: 'nord', heroes: [{ id: 'bram', level: 999, hp: 99999, learned: ['???'], equip: { arme: 'baton_saule' }, passives: ['x'] }], items: [['objet_fantome', 3], ['rosee', -2]], flags: null, gold: -10 }));
});
await key('Escape'); await key('Escape');
await p.evaluate(() => { const w = window.__rpg.game.stack.find((s) => s.id === 'world'); w.openPause(); });
await p.waitForTimeout(200);
await p.evaluate(() => { window.__rpg.game.top.menu.index = 3; });
await key('Enter'); // retour au titre
await p.waitForFunction(() => window.__rpg.game.top.id === 'title');
await p.waitForTimeout(800);
await p.evaluate(() => { window.__rpg.game.top.menu.index = 2; });
await key('Enter'); // Charger
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/save-charger.png` });
await p.evaluate(() => { window.__rpg.game.top.menu.index = 3; });
await key('Enter'); // emplacement 3 (bizarre)
await p.waitForFunction(() => window.__rpg.game.top.id === 'world', null, { timeout: 5000 }).catch(() => fail('la sauvegarde abîmée bloque le chargement'));
await p.waitForTimeout(700);
const weird = await p.evaluate(() => { const w = window.__rpg.game.top; const pa = window.__rpg.party; return { map: w.map.def.id, lv: pa.heroes[0].level, hp: pa.heroes[0].hp, max: pa.heroes[0].maxHp, gold: pa.gold, arme: pa.heroes[0].equip.arme ?? null, items: [...pa.items.keys()] }; });
console.log('sauvegarde abîmée chargée :', weird);
if (weird.map !== 'vieillemeche' || weird.lv !== 30 || weird.hp > weird.max || weird.gold !== 0 || weird.arme !== null || weird.items.length) fail('validation de la sauvegarde abîmée');

// 6) Game over → reprise de la dernière sauvegarde
await p.evaluate(() => { const w = window.__rpg.game.top; w.gameOver(); });
await p.waitForFunction(() => window.__rpg.game.top.id === 'gameover');
await p.waitForTimeout(1500);
await key('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.waitForTimeout(800);
console.log('après game over :', await p.evaluate(() => window.__rpg.game.top.map.def.id));

// 7) Mobile : écran de chargement
const m = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true })).newPage();
m.on('pageerror', (e) => errors.push('[mobile] ' + e.message));
await m.goto(url);
await m.evaluate((data) => localStorage.setItem('web-gamio:rpg:save:1', data), JSON.stringify(auto));
await m.reload();
await m.waitForTimeout(700);
await m.evaluate(() => { const t = window.__rpg.game.top; t.menu.index = 2; window.__rpg.input.press('confirm'); });
await m.waitForTimeout(500);
await m.screenshot({ path: `${out}/save-mobile.png` });

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Sauvegardes OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
