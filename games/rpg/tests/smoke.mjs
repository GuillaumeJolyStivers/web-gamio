// Test de fumée Playwright : node tests/smoke.mjs [url] [dossier-captures]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); // installé globalement dans l'environnement de test

const url = process.argv[2] ?? 'http://localhost:4173/jeu/';
const out = process.argv[3] ?? '.';
const errors = [];
const browser = await chromium.launch();

async function run(name, viewport, opts = {}) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: opts.dpr ?? 1, hasTouch: !!opts.touch, isMobile: !!opts.touch });
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${name}] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[${name}] ${e.message}`));
  await page.goto(url + (opts.query ?? ''));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/${name}-title.png` });
  const top = () => page.evaluate(() => window.__rpg.game.top.id);
  const press = async (k, ms = 80) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(60); };
  if (opts.touch) {
    // toucher « Nouvelle partie » deux fois (sélection puis validation)
    const box = await page.evaluate(() => ({ w: window.__rpg.display.w, h: window.__rpg.display.h }));
    const r = await page.locator('#screen').boundingBox();
    const tapAt = async (ix, iy) => page.touchscreen.tap(r.x + (ix / box.w) * r.width, r.y + (iy / box.h) * r.height);
    // le 1er élément du menu est centré horizontalement vers 60 % - ~1 ligne
    const ui = await page.evaluate(() => window.__rpg.display.ui);
    const y0 = box.h * 0.6 - (3 * 16 * ui + 16 * ui - 7 * ui + 2 * ui) / 2 + 8 * ui + 2 * ui;
    await tapAt(box.w / 2, y0);
    await page.waitForTimeout(100);
    await tapAt(box.w / 2, y0);
  } else {
    await press('Enter');
  }
  await page.waitForTimeout(1300);
  const s1 = await top();
  // marcher
  if (opts.touch) {
    const d = await page.locator('#dpad').boundingBox();
    await page.evaluate(() => {});
    const cx = d.x + d.width / 2, cy = d.y + d.height / 2;
    await page.dispatchEvent('#dpad', 'pointerdown', { pointerId: 7, clientX: cx + 50, clientY: cy, pointerType: 'touch', isPrimary: true });
    await page.waitForTimeout(700);
    await page.dispatchEvent('#dpad', 'pointerup', { pointerId: 7, clientX: cx + 50, clientY: cy, pointerType: 'touch' });
  } else {
    await press('ArrowRight', 700);
    await press('KeyS', 500);
  }
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/${name}-world.png` });
  await press('Escape');
  await page.waitForTimeout(300);
  const s2 = await top();
  await page.screenshot({ path: `${out}/${name}-pause.png` });
  await press('Escape');
  await page.waitForTimeout(200);
  const s3 = await top();
  console.log(name, { afterStart: s1, afterEsc: s2, afterEsc2: s3 });
  await page.close();
}

await run('desktop', { width: 1280, height: 720 });
await run('mobile', { width: 390, height: 844 }, { touch: true, dpr: 3 });
await run('landscape-phone', { width: 844, height: 390 }, { touch: true, dpr: 3 });
// Options + game over (mode debug : Valider en maintenant Retour)
{
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => m.type() === 'error' && errors.push(`[debug] ${m.text()}`));
  page.on('pageerror', (e) => errors.push(`[debug] ${e.message}`));
  await page.goto(url + '?debug');
  await page.waitForTimeout(1200);
  const top = () => page.evaluate(() => window.__rpg.game.top.id);
  await page.keyboard.press('ArrowDown'); // « Continuer » est grisé : saute sur « Options »
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  const opt = await top();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.screenshot({ path: `${out}/options.png` });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const back = await top();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1300);
  await page.keyboard.down('ShiftLeft');
  await page.waitForTimeout(100);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(100);
  await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(3000);
  const go = await top();
  await page.screenshot({ path: `${out}/gameover.png` });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1200);
  const retry = await top();
  const settings = await page.evaluate(() => localStorage.getItem('web-gamio:rpg:settings'));
  console.log('debug', { opt, back, go, retry, settings });
  await page.close();
}
await browser.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Aucune erreur console');
process.exit(errors.length ? 1 : 0);
