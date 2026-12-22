// Combats Playwright : node tests/battle.mjs [url] [dossier-captures]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/jeu/';
const out = process.argv[3] ?? '.';
const errors = [];
const fail = (m) => { errors.push(m); console.log('ÉCHEC', m); };
const b = await chromium.launch();

async function open(viewport, opts = {}) {
  const p = await b.newPage({ viewport, ...opts });
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url);
  await p.waitForTimeout(700);
  await p.evaluate(() => window.__rpg.input.press('confirm'));
  await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
  await p.evaluate(() => { for (const id of ['sarn', 'ilore', 'vesperin']) window.__rpg.party.recruit(id); window.__rpg.setFlags({ quete_lanternes: true }); });
  await p.waitForTimeout(900);
  return p;
}
const top = (p) => p.evaluate(() => window.__rpg.game.top.id);
const goto = (p, map, tx, ty, facing) => p.evaluate(([map, tx, ty, facing]) => {
  const w = window.__rpg.game.stack.find((s) => s.id === 'world');
  w.loadMap(map, 'west');
  w.x = w.prevX = tx * 32 + 16; w.y = w.prevY = ty * 32 + 28; w.facing = facing; w.cam.snap(w.x, w.y - 16);
  w.safe = 0;
}, [map, tx, ty, facing]);
const phase = (p) => p.evaluate(() => { const s = window.__rpg.game.top; return s.id === 'battle' ? s.phase + ':' + s.mode : s.id; });

/** Attaque en boucle (Valider partout) jusqu'à la fin du combat. */
async function autoFight(p, shots = '', max = 400) {
  let shot = 0;
  for (let i = 0; i < max; i++) {
    const ph = await phase(p);
    if (ph === 'world' || ph === 'gameover') return ph;
    if (shots && shot === 0 && ph === 'command:menu') { await p.screenshot({ path: `${out}/${shots}-menu.png` }); shot++; }
    if (shots && shot === 1 && ph === 'command:target') { await p.screenshot({ path: `${out}/${shots}-cible.png` }); shot++; }
    if (shots && shot === 2 && ph.startsWith('exec')) { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${shots}-action.png` }); shot++; }
    if (shots && shot === 3 && ph.startsWith('victory')) { await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${shots}-victoire.png` }); shot++; }
    await p.evaluate(() => window.__rpg.input.press('confirm'));
    await p.waitForTimeout(ph.startsWith('exec') ? 250 : 140);
  }
  return 'timeout';
}

// 1) Brumelins (e en 24,11) : on se place à côté, ils nous repèrent et chargent
const p = await open({ width: 1280, height: 720 });
await goto(p, 'lisiere', 21, 11, 'right');
await p.waitForTimeout(2500);
if ((await top(p)) !== 'battle') fail('pas de combat au contact des Brumelins');
await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/combat-intro.png` });
let r = await autoFight(p, 'combat');
console.log('combat 1 →', r);
if (r !== 'world') fail(`combat 1 : ${r}`);
console.log('groupe', await p.evaluate(() => window.__rpg.party?.heroes.map((h) => `${h.name} niv.${h.level} ${h.hp}PV`)));

// 2) Compétence : Braise de Vesperin contre la Ronce (faiblesse)
await goto(p, 'lisiere', 17, 20, 'right');
await p.waitForFunction(() => window.__rpg.game.top.id === 'battle', null, { timeout: 8000 }).catch(() => fail('pas de combat contre la Ronce'));
await p.waitForFunction(() => { const s = window.__rpg.game.top; return s.id === 'battle' && s.phase === 'command'; }, null, { timeout: 5000 });
// Bram, Sarn, Ilore : attaque ; Vesperin : Compétences → Braise
for (let k = 0; k < 3; k++) { await p.keyboard.press('Enter'); await p.waitForTimeout(120); await p.keyboard.press('Enter'); await p.waitForTimeout(120); }
await p.keyboard.press('ArrowDown'); await p.waitForTimeout(80);
await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/combat-competences.png` });
await p.keyboard.press('Enter'); await p.waitForTimeout(150);
await p.keyboard.press('Enter'); await p.waitForTimeout(900);
await p.screenshot({ path: `${out}/combat-braise.png` });
r = await autoFight(p);
console.log('combat 2 →', r);

// 3) Boss : dialogue puis combat (résultat quelconque, on vérifie le déroulé)
await p.evaluate(() => window.__rpg.party.restore());
await goto(p, 'lisiere', 30, 14, 'up');
await p.keyboard.press('Enter');
await p.waitForTimeout(300);
for (let i = 0; i < 12 && (await top(p)) === 'dialogue'; i++) { await p.keyboard.press('Enter'); await p.waitForTimeout(250); }
await p.waitForTimeout(1500);
if ((await top(p)) !== 'battle') fail('le Gardien ne lance pas de combat');
await p.waitForTimeout(1300);
await p.screenshot({ path: `${out}/combat-boss.png` });
r = await autoFight(p, '', 900);
console.log('boss →', r, await p.evaluate(() => window.__rpg.flags.gardien_vaincu));

// 4) Mobile portrait
const m = await open({ width: 390, height: 844 }, { deviceScaleFactor: 3, hasTouch: true, isMobile: true });
await goto(m, 'lisiere', 21, 11, 'right');
await m.waitForFunction(() => window.__rpg.game.top.id === 'battle', null, { timeout: 8000 }).catch(() => fail('mobile : pas de combat'));
await m.waitForFunction(() => { const s = window.__rpg.game.top; return s.id === 'battle' && s.phase === 'command'; }, null, { timeout: 5000 });
await m.waitForTimeout(300);
await m.screenshot({ path: `${out}/combat-mobile.png` });
r = await autoFight(m);
console.log('mobile →', r);

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Combats OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
