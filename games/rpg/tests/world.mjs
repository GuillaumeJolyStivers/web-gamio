// Parcours Playwright de l'étape 3 : node tests/world.mjs [url] [dossier-captures]
// Dialogues avec choix, entrée/sortie de maison, changement de zone, PNJ promeneurs.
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
await p.keyboard.press('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.waitForTimeout(900);

const top = () => p.evaluate(() => window.__rpg.game.top.id);
const world = () => p.evaluate(() => { const w = window.__rpg.game.stack.find((s) => s.id === 'world'); return { map: w.map.def.id, x: Math.floor(w.x / 32), y: Math.floor(w.y / 32) }; });
const tp = (tx, ty, facing) => p.evaluate(([tx, ty, facing]) => { const w = window.__rpg.game.top; w.x = w.prevX = tx * 32 + 16; w.y = w.prevY = ty * 32 + 28; w.facing = facing; w.cam.snap(w.x, w.y - 16); }, [tx, ty, facing]);
const hold = async (k, ms) => { await p.keyboard.down(k); await p.waitForTimeout(ms); await p.keyboard.up(k); await p.waitForTimeout(80); };
const press = async (k) => { await p.keyboard.press(k); await p.waitForTimeout(120); };
/** Avance le dialogue jusqu'à un menu de choix ou la fin. */
const advance = async (max = 20) => {
  for (let i = 0; i < max; i++) {
    const st = await p.evaluate(() => { const d = window.__rpg.game.top; return d.id === 'dialogue' ? { menu: !!d.menu } : null; });
    if (!st || st.menu) return st;
    await press('Enter');
    await p.waitForTimeout(250);
  }
};

// 1) Vesperin (3) est en (26,20) : on se place à sa droite, tourné vers la gauche
await tp(27, 20, 'left');
await p.waitForTimeout(200);
await press('Enter');
if ((await top()) !== 'dialogue') fail('le dialogue de Vesperin ne s’ouvre pas');
await p.waitForTimeout(600);
await p.screenshot({ path: `${out}/dlg-vesperin.png` });
let st = await advance();
if (!st?.menu) fail('pas de choix dans l’énigme');
await p.screenshot({ path: `${out}/dlg-choix.png` });
await press('ArrowDown'); // « Une flamme. »
await press('Enter');
// sans la quête d'Odon, Vesperin ne propose que « Merci pour l'énigme. »
if ((await advance())?.menu) { await press('Enter'); await advance(); }
await p.waitForTimeout(400);
if ((await top()) !== 'world') fail('le dialogue ne se ferme pas');
const flag = await p.evaluate(() => window.__rpg.flags?.vesperin_enigme);
console.log('drapeau énigme', flag);

// 2) Entrer chez Brunelle (maison A, porte vers (22-23, 14)), puis ressortir
await tp(22, 14, 'up');
await p.evaluate(() => { const w = window.__rpg.game.top; w.x = w.prevX = 23 * 32; });
await hold('ArrowUp', 400);
await p.waitForTimeout(900);
let wz = await world();
if (wz.map !== 'maison_brunelle') fail(`pas entré dans la maison (${wz.map})`);
await p.screenshot({ path: `${out}/interieur.png` });
await hold('ArrowDown', 900);
await p.waitForTimeout(900);
wz = await world();
if (wz.map !== 'vieillemeche') fail(`pas ressorti (${wz.map})`);
console.log('retour devant la porte', wz);

// 3) Vers la Lisière par la route de l'est
// seul et sans quête, la route est fermée : on recrute d'abord le groupe
await p.evaluate(() => { for (const id of ['sarn', 'ilore', 'vesperin']) window.__rpg.party.recruit(id); window.__rpg.setFlags({ quete_lanternes: true }); });
await tp(61, 22, 'right');
await hold('ArrowRight', 900);
await p.waitForTimeout(900);
wz = await world();
if (wz.map !== 'lisiere') fail(`pas arrivé à la Lisière (${wz.map})`);
await p.waitForTimeout(500);
await p.screenshot({ path: `${out}/lisiere.png` });

// 4) Orrin : menu à choix qui boucle, puis « Au revoir »
await tp(18, 15, 'up');
await press('Enter');
st = await advance();
if (!st?.menu) fail('pas de menu chez Orrin');
await press('ArrowDown'); // « Que faites-vous si loin ? »
await press('Enter');
st = await advance();
if (!st?.menu) fail('le menu d’Orrin ne revient pas');
// le menu revient sur « Que vendez-vous ? » → boutique
await press('Enter');
await advance();
await p.waitForTimeout(300);
if ((await top()) !== 'shop') fail('la besace d’Orrin ne s’ouvre pas');
await press('Escape'); // quitter la boutique (menu racine : Échap = partir)
await p.waitForTimeout(300);
if ((await top()) !== 'world') fail('la boutique ne se ferme pas');
await tp(18, 15, 'up');
await press('Enter');
st = await advance();
await press('ArrowUp'); // « Au revoir. »
await press('Enter');
await advance();
await p.waitForTimeout(400);
if ((await top()) !== 'world') fail('dialogue d’Orrin non fermé');

// 5) Mobile : boîte de dialogue en haut, toucher pour avancer
const m = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
m.on('pageerror', (e) => errors.push('[mobile] ' + e.message));
await m.goto(url);
await m.waitForTimeout(700);
await m.evaluate(() => window.__rpg.input.press('confirm'));
await m.waitForFunction(() => window.__rpg.game.top.id === 'world');
await m.waitForTimeout(900);
await m.evaluate(() => { const w = window.__rpg.game.top; w.x = w.prevX = 29 * 32 + 16; w.y = w.prevY = 19 * 32 + 28; w.facing = 'left'; w.cam.snap(w.x, w.y - 16); });
await m.touchscreen.tap(100, 400);
await m.waitForTimeout(100);
await m.evaluate(() => window.__rpg.input.press('confirm'));
await m.waitForTimeout(900);
await m.screenshot({ path: `${out}/dlg-mobile.png` });
console.log('mobile', await m.evaluate(() => window.__rpg.game.top.id));

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Parcours OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
