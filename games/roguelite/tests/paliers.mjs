// Modèle de progression : niveau, artefacts et noyaux attendus d'un joueur à chaque boss.
//
//   node games/roguelite/tests/paliers.mjs [--url URL]   (serveur de test lancé, voir bot.mjs)
//
// 1. Génère les 25 étages de chaque zone (deux graines) et relève ennemis, élites, PV et noyaux.
// 2. Simule un joueur type qui progresse sans farmer : chaque boss demande deux runs (une mort
//    contre lui, puis une victoire suivie d'une mort deux étages plus loin) ; les zones se suivent
//    (la suivante s'ouvre après les 25 étages de la précédente).
// 3. Écrit src/data/paliers.json (lu par le bot et l'atelier de test) : pour chaque zone et chaque boss (5, 10… 25), le niveau de classe
//    au moment du combat gagnant, le nombre d'artefacts trouvés et les noyaux gagnés.
// Le bot (--palier zone:étage) s'en sert pour équiper son personnage au mieux pour ce palier.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => (x.startsWith('--') ? [...a, [x.slice(2), arr[i + 1]]] : a), []));
const url = args.url ?? 'http://localhost:8080/games/roguelite/?dev=all';
// v3.0 : le Puits (drapeau « v3 », inclus dans ?dev=all) suit la Cité
const ZONES = ['station', 'colonie', 'ruche', 'cite', 'puits'];
const XP_MULT = { station: 1, colonie: 1.6, ruche: 2.4, cite: 3.0, puits: 3.5 };

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
await page.goto(url);
await page.waitForFunction(() => window.__game);
const floors = {};
for (const zone of ZONES) {
  floors[zone] = await page.evaluate(zone => {
    const g = window.__game;
    g.input.requestLock = () => {};
    g.meta.settings.quality = 'bas';
    g.applyQuality();
    document.getElementById('screen').className = '';
    g.showMenuScene(false);
    g.meta.unlocked = ['station', 'colonie', 'ruche', 'cite', 'puits'];
    const out = [];
    for (let f = 1; f <= 25; f++) {
      const acc = { n: 0, elites: 0, hp: 0, cores: 0, bossHp: 0, vault: 0 };
      for (const seed of [101, 202]) {
        g.startRun('sentinelle', zone);
        g.run.seed = seed;
        g.run.floor = f;
        g.loadFloor();
        if (g.cine?.playing) g.cine.skip();
        for (const e of g.enemies) {
          if (e.kind === 'boss') { acc.bossHp += e.maxHp / 2; continue; }
          acc.n += 0.5;
          if (e.elite) acc.elites += 0.5;
          acc.hp += e.maxHp / 2;
          acc.cores += (e.cores * (1 + f * 0.08)) / 2;
        }
        if (g.level.vault) acc.vault += 0.5;
        g.pickups.forEach(p => { if (p.kind === 'cores') acc.cores += (p.value ?? 0) / 2; });
      }
      out.push(acc);
    }
    g.abandonRun?.();
    return out;
  }, zone);
  console.log(zone, floors[zone].map(f => Math.round(f.n)).join(' '));
}
await browser.close();

// --- modèle de joueur ---
const xpForLevel = l => Math.round(120 * Math.pow(l, 1.15) + 80);
let level = 1;
let xp = 0;
let cores = 0;
let artifacts = 0;
const grant = x => {
  xp += x;
  while (level < 180 && xp >= xpForLevel(level)) { xp -= xpForLevel(level); level++; }
};
/** Run qui franchit `cleared` étages, bat `bosses` boss, `extract` : extraction automatique. */
const run = (zone, cleared, bosses, extract = false) => {
  const fl = floors[zone];
  let base = 50 /* précision */;
  let c = 0;
  for (let f = 1; f <= Math.min(25, cleared + 1); f++) {
    const d = fl[f - 1];
    const done = f <= cleared;
    const part = done ? 1 : 0.5; // étage de la mort : la moitié est faite
    base += (5 * d.n + 20 * d.elites + d.hp / 80 + 0.4 * d.n + 10) * part + (done ? 60 : 0);
    if (d.bossHp) base += done ? 220 + d.bossHp / 80 : d.bossHp / 200;
    c += d.cores * 1.1 * part;
    if (done) artifacts += d.vault * 0.6; // salle-coffre visitée 6 fois sur 10
  }
  artifacts += bosses;
  const mult = XP_MULT[zone] * (1 + 0.05 * cleared) * (extract ? 1 + Math.min(0.8, 0.3 + 0.1 * (bosses - 1)) : 1);
  grant(Math.round(base * mult));
  cores += Math.round(c);
};
const table = {};
for (const zone of ZONES) {
  table[zone] = {};
  for (let b = 1; b <= 5; b++) {
    run(zone, 5 * b - 1, b - 1); // mort contre le boss
    table[zone][5 * b] = { level, artifacts: Math.round(artifacts), cores };
    if (b < 5) run(zone, 5 * b + 2, b); // victoire, mort deux étages plus loin
    else run(zone, 25, 5, true); // zone terminée : extraction automatique
  }
}
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'paliers.json');
writeFileSync(file, JSON.stringify(table, null, 1) + '\n');
for (const zone of ZONES) console.log(zone.padEnd(8), Object.entries(table[zone]).map(([f, t]) => `${f}: niv ${t.level}, ${t.artifacts} art., ${t.cores} noy.`).join(' · '));
