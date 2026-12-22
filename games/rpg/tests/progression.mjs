// Menu du groupe, arbre, équipement, boutique : node tests/progression.mjs [url] [dossier]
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
const key = async (p, k, n = 1) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(110); } };

const p = await open({ width: 1280, height: 720 });
// donne de l'XP et de l'or pour tester
await p.evaluate(() => { const pa = window.__rpg.party; pa.gold = 900; for (const h of pa.heroes) h.gainXp(90); pa.heroes[0].hp = 40; });

// 1) Menu du groupe
await key(p, 'Tab');
if ((await top(p)) !== 'partymenu') fail('le menu du groupe ne s’ouvre pas');
await p.waitForTimeout(300);
await p.screenshot({ path: `${out}/menu-groupe.png` });

// 2) Objets : Fiole de rosée sur Bram
await key(p, 'ArrowDown'); await key(p, 'Enter'); await key(p, 'Enter'); await key(p, 'Enter');
const hpAfter = await p.evaluate(() => window.__rpg.party.heroes[0].hp);
console.log('PV de Bram après la rosée', hpAfter);
if (hpAfter <= 40) fail('la rosée n’a pas soigné');
await key(p, 'Escape'); await key(p, 'Escape');

// 3) Arbre : Bram apprend Vigueur (col 2, rangée 0) puis Rempart (col 0, rangée 1)
await p.evaluate(() => { const m = window.__rpg.game.top; m.root.index = 3; });
await key(p, 'Enter');
await key(p, 'ArrowRight', 2); await key(p, 'Enter');
await key(p, 'ArrowLeft', 2); await key(p, 'ArrowDown'); await key(p, 'Enter');
await p.waitForTimeout(200);
await p.screenshot({ path: `${out}/menu-arbre.png` });
const learned = await p.evaluate(() => [...window.__rpg.party.heroes[0].learned]);
console.log('Bram a appris', learned);
if (!learned.includes('vigueur') || !learned.includes('rempart')) fail('apprentissage dans l’arbre');
const passives = await p.evaluate(() => window.__rpg.party.heroes[0].passives);
if (!passives.includes('vigueur')) fail('le passif ne s’équipe pas automatiquement');
await key(p, 'Escape');

// 4) Boutique : chez Tobiel (maison C), acheter une Épée de garde
await key(p, 'Escape');
await p.evaluate(() => { const w = window.__rpg.game.top; w.loadMap('echoppe', 'entry'); w.x = w.prevX = 5 * 32 + 16; w.y = w.prevY = 5 * 32 + 28; w.facing = 'up'; w.cam.snap(w.x, w.y); });
await p.waitForTimeout(400);
await key(p, 'Enter');
for (let i = 0; i < 10 && (await p.evaluate(() => { const d = window.__rpg.game.top; return d.id === 'dialogue' && !d.menu; })); i++) await key(p, 'Enter');
if ((await top(p)) !== 'dialogue') fail('pas de dialogue avec Tobiel');
await key(p, 'Enter'); // « Voir la marchandise. »
for (let i = 0; i < 6 && (await top(p)) === 'dialogue'; i++) await key(p, 'Enter');
await p.waitForTimeout(300);
if ((await top(p)) !== 'shop') fail('la boutique ne s’ouvre pas');
await key(p, 'Enter'); // Acheter
await p.evaluate(() => { const s = window.__rpg.game.top; s.menu.index = s.list.indexOf('epee_garde'); });
await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/boutique.png` });
await key(p, 'Enter');
const owned = await p.evaluate(() => window.__rpg.party.count('epee_garde'));
console.log('épées de garde possédées', owned);
if (owned !== 1) fail('achat raté');
await key(p, 'Escape'); await key(p, 'Escape');
await p.waitForTimeout(300);

// 5) Équiper l'épée sur Bram et vérifier l'attaque
const atkBefore = await p.evaluate(() => window.__rpg.party.heroes[0].stats.atk);
await key(p, 'Tab');
await p.evaluate(() => { window.__rpg.game.top.root.index = 2; });
await key(p, 'Enter'); await key(p, 'Enter'); // Arme
await p.waitForTimeout(150);
await p.screenshot({ path: `${out}/menu-equipement.png` });
await key(p, 'Enter');
const atkAfter = await p.evaluate(() => window.__rpg.party.heroes[0].stats.atk);
console.log('ATQ de Bram', atkBefore, '→', atkAfter);
if (atkAfter <= atkBefore) fail('l’équipement ne change pas l’attaque');
await key(p, 'Escape'); await key(p, 'Escape');

// 6) Mobile : menu du groupe et arbre
const m = await open({ width: 390, height: 844 }, { deviceScaleFactor: 3, hasTouch: true, isMobile: true });
await m.evaluate(() => window.__rpg.input.press('menu'));
await m.waitForTimeout(400);
await m.screenshot({ path: `${out}/menu-mobile.png` });
await m.evaluate(() => { const s = window.__rpg.game.top; s.root.index = 3; window.__rpg.input.press('confirm'); });
await m.waitForTimeout(400);
await m.screenshot({ path: `${out}/arbre-mobile.png` });

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Progression OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
