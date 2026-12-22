// Audio : node tests/audio.mjs [url] [dossier-fichiers]
// 1) rendu hors-ligne de chaque musique (niveau, crêtes, silence) ; 2) musiques selon le jeu ;
// 3) import et export de .mid.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const url = process.argv[2] ?? 'http://localhost:4173/jeu/';
const midiFile = process.argv[3];
const errors = [];
const fail = (m) => { errors.push(m); console.log('ÉCHEC', m); };
const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, acceptDownloads: true });
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(url + '?debug');
await p.waitForTimeout(500);

// 1) Rendu hors-ligne (12 s par morceau, ou sa durée si plus courte)
const report = await p.evaluate(async () => {
  const { compile, SONGS, Synth } = window.__rpg.audioLab;
  const out = {};
  for (const id of Object.keys(SONGS)) {
    const seq = compile(SONGS[id]);
    const dur = Math.min(12, seq.length + 1);
    const ctx = new OfflineAudioContext(2, Math.ceil(44100 * dur), 44100);
    const master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    const syn = new Synth(ctx, master);
    syn.maxVoices = 1e9;
    for (const e of seq.events) if (e.t < dur) syn.note(e.t, e.inst, e.midi, e.dur, e.vel, e.pan ?? 0);
    const buf = await ctx.startRendering();
    const d = buf.getChannelData(0);
    let sum = 0, peak = 0, clip = 0, nan = 0;
    for (let i = 0; i < d.length; i++) {
      const v = d[i];
      if (Number.isNaN(v)) nan++;
      sum += v * v;
      const a = Math.abs(v);
      if (a > peak) peak = a;
      if (a >= 0.99) clip++;
    }
    // part de fenêtres de 0,5 s silencieuses
    const win = 22050; let silent = 0, wins = 0;
    for (let i = 0; i + win <= d.length; i += win) { let s = 0; for (let j = i; j < i + win; j++) s += d[j] * d[j]; wins++; if (Math.sqrt(s / win) < 0.002) silent++; }
    out[id] = { rms: Math.sqrt(sum / d.length), peak, clip, nan, silentPct: Math.round((silent / wins) * 100), notes: seq.events.length };
  }
  return out;
});
for (const [id, r] of Object.entries(report)) {
  console.log(id.padEnd(10), `RMS ${r.rms.toFixed(3)}  crête ${r.peak.toFixed(2)}  saturation ${r.clip}  silence ${r.silentPct}%`);
  if (r.nan) fail(`${id} : valeurs NaN`);
  if (r.rms < 0.01) fail(`${id} : quasi silencieux`);
  if (r.clip > 50) fail(`${id} : saturation`);
}

// 2) Musique selon le moment du jeu
await p.keyboard.press('KeyN'); // activer le son
await p.waitForTimeout(300);
const playing = () => p.evaluate(() => window.__rpg.music.playing);
await p.waitForTimeout(400);
console.log('titre →', await playing());
if ((await playing()) !== 'titre') fail('pas de musique au titre');
await p.keyboard.press('Enter');
await p.waitForFunction(() => window.__rpg.game.top.id === 'world');
await p.evaluate(() => { for (const id of ['sarn', 'ilore', 'vesperin']) window.__rpg.party.recruit(id); window.__rpg.setFlags({ quete_lanternes: true }); });
await p.waitForTimeout(1200);
console.log('village →', await playing());
if ((await playing()) !== 'village') fail('pas de musique au village');
await p.evaluate(() => { const w = window.__rpg.game.top; w.loadMap('lisiere', 'west'); w.x = w.prevX = 21 * 32 + 16; w.y = w.prevY = 11 * 32 + 28; w.safe = 0; });
await p.waitForFunction(() => window.__rpg.game.top.id === 'battle', null, { timeout: 8000 }).catch(() => fail('pas de combat'));
await p.waitForTimeout(800);
console.log('combat →', await playing());
if ((await playing()) !== 'combat') fail('pas de musique de combat');
for (let i = 0; i < 300 && (await p.evaluate(() => window.__rpg.game.top.id)) !== 'world'; i++) {
  if ((await p.evaluate(() => window.__rpg.game.top.phase)) === 'victory' && !(await p.evaluate(() => window.__rpg._v))) {
    await p.waitForTimeout(300);
    console.log('victoire →', await playing());
    await p.evaluate(() => (window.__rpg._v = 1));
  }
  await p.evaluate(() => window.__rpg.input.press('confirm'));
  await p.waitForTimeout(150);
}
await p.waitForTimeout(1500);
console.log('retour →', await playing());
if ((await playing()) !== 'lisiere') fail('la musique de zone ne revient pas après le combat');

// 3) Import d'un .mid pour « lisiere », puis export
if (midiFile) {
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  await p.evaluate(() => { const s = window.__rpg.game.top; const i = s.menu.items.findIndex((x) => x.label === 'Options'); s.menu.index = i; });
  await p.keyboard.press('Enter');
  await p.waitForTimeout(200);
  await p.evaluate(() => { const s = window.__rpg.game.top; s.menu.index = s.menu.items.length - 2; });
  await p.keyboard.press('Enter'); // Musiques…
  await p.waitForTimeout(400);
  if ((await p.evaluate(() => window.__rpg.game.top.id)) !== 'musicoptions') fail('écran Musiques absent');
  await p.evaluate(() => { window.__rpg.game.top.menu.index = 2; }); // Lisière
  await p.keyboard.press('Enter');
  await p.waitForTimeout(250);
  await p.evaluate(() => { window.__rpg.game.top.sub.index = 1; }); // Importer
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), p.keyboard.press('Enter')]);
  await chooser.setFiles(midiFile);
  await p.waitForTimeout(800);
  const src = await p.evaluate(() => window.__rpg.music.sourceOf('lisiere'));
  console.log('source lisière après import :', src);
  if (src.source !== 'importée') fail('import .mid');
  await p.screenshot({ path: `${process.argv[4] ?? '.'}/musiques.png` });
  await p.evaluate(() => { window.__rpg.game.top.sub.index = 2; }); // Exporter
  const [dl] = await Promise.all([p.waitForEvent('download'), p.keyboard.press('Enter')]);
  const path = await dl.path();
  const head = readFileSync(path).subarray(0, 4).toString('latin1');
  console.log('export :', dl.suggestedFilename(), head);
  if (head !== 'MThd') fail('export .mid invalide');
  await p.evaluate(() => { window.__rpg.game.top.sub.index = 3; }); // Rétablir
  await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  const back = await p.evaluate(() => window.__rpg.music.sourceOf('lisiere'));
  if (back.source !== 'originale') fail('rétablir l’original');
}

await b.close();
console.log(errors.length ? `ERREURS:\n${errors.join('\n')}` : 'Audio OK, aucune erreur console');
process.exit(errors.length ? 1 : 0);
