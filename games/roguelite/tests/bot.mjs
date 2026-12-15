// Bot de régression : joue des runs complètes en simulation accélérée dans Chromium.
//
//   node scripts/build-site.mjs && npx http-server _site -p 8080 -s   (à la racine du dépôt)
//   node games/roguelite/tests/bot.mjs [--url URL] [--class sentinelle] [--zone station]
//        [--level 5] [--floors 10] [--minutes 25] [--runs 1] [--zip off] [--start 1]
//        [--palier station:10] [--spec 0|1] [--loadout base|alt] [--as puits]
//
// --palier zone:étage : personnage équipé au mieux pour ce palier (src/data/paliers.json, voir
// paliers.mjs) : niveau attendu, points répartis, meilleurs artefacts trouvés et améliorés avec
// les noyaux gagnés, implants des étages précédents choisis au mieux ; la run commence à l'étage.
//
// Le bot navigue avec un champ de distances (BFS), vise l'ennemi visible le plus proche,
// utilise sa capacité, ramasse les objets et prend la sortie. La simulation avance à pas
// fixes de 1/60 s, indépendamment du rendu. Code de sortie 1 en cas d'erreur console.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = await import('playwright'));
}

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => (a.startsWith('--') ? [...acc, [a.slice(2), arr[i + 1]]] : acc), []),
);
const url = args.url ?? 'http://localhost:8080/games/roguelite/';
const opts = {
  cls: args.class ?? 'sentinelle',
  zone: args.zone ?? 'station',
  level: Number(args.level ?? 5),
  floors: Number(args.floors ?? 10),
  minutes: Number(args.minutes ?? 25),
  runs: Number(args.runs ?? 1),
  seed: args.seed !== undefined ? Number(args.seed) : null,
  zip: args.zip !== 'off',
  debug: args.debug === '1',
  start: Number(args.start ?? 1),
  spec: Number(args.spec ?? 0),
  loadout: args.loadout ?? 'base',
  artifacts: null,
};

// artefacts par ordre d'intérêt au combat (le joueur « au mieux » garde et améliore ceux-ci d'abord)
const ART_PRIO = ['coeur', 'plaque', 'oeil', 'graine', 'sangsue', 'sablier', 'lentille', 'carapace', 'larme', 'talisman', 'serment', 'cristal', 'pile', 'fragment', 'batterie', 'boucle', 'eclat', 'relais', 'condensateur', 'gyro', 'ceinture', 'musette', 'canon', 'oracle', 'aimant'];
if (args.palier) {
  const [zone, floor] = args.palier.split(':');
  const table = JSON.parse(readFileSync(new URL('../src/data/paliers.json', import.meta.url), 'utf8'));
  const row = table[zone][Math.min(25, Math.ceil(Number(floor) / 5) * 5)];
  const lv = {};
  for (let k = 0; k < row.artifacts; k++) {
    const miss = ART_PRIO.find(a => !lv[a]);
    if (miss) lv[miss] = 1;
    else {
      const up = ART_PRIO.find(a => lv[a] < 5);
      if (!up) break;
      lv[up]++;
    }
  }
  let c = row.cores;
  for (let changed = true; changed; ) {
    changed = false;
    for (const a of ART_PRIO) {
      const cost = Math.round(40 * Math.pow(lv[a] ?? 0, 1.7));
      if (lv[a] && lv[a] < 5 && c >= cost) { c -= cost; lv[a]++; changed = true; }
    }
  }
  // --as puits : joue une autre zone avec l'équipement de ce palier (zone sans palier mesuré)
  Object.assign(opts, { zone: args.as ?? zone, start: Number(args.start ?? floor), level: row.level, artifacts: lv });
  if (args.floors === undefined) opts.floors = opts.start;
  console.log(`palier ${zone}:${floor} → niv. ${row.level}, artefacts ${Object.entries(lv).map(([a, l]) => a + l).join(' ')}`);
}

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 320, height: 180 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('console', m => { if (m.type() === 'log' && m.text().startsWith('stats:')) console.log(m.text()); });
page.on('pageerror', e => errors.push(`pageerror: ${e.message}`));
await page.goto(url);
await page.waitForFunction(() => window.__game);
await page.evaluate(() => {
  // implants par ordre d'intérêt au combat
  const PRIO = ['dmg', 'hp', 'armor', 'dodge', 'regen', 'leech', 'rate', 'shield', 'crit', 'critdmg', 'vamp', 'cd', 'boom', 'chain', 'chainkill', 'pierce', 'reload', 'mag', 'speed', 'greed'];
  window.__bestImplant = opts => (opts.length ? [...opts].sort((a, b) => PRIO.indexOf(a.id) - PRIO.indexOf(b.id))[0].id : null);
});

let failed = false;
for (let r = 0; r < opts.runs; r++) {
  const result = await page.evaluate(o => {
    const g = window.__game;
    g.input.requestLock = () => {};
    g.input.releaseLock = () => {};
    g.meta.settings.quality = 'bas';
    g.applyQuality();
    document.getElementById('screen').className = '';
    g.showMenuScene(false);
    // méta simulée : niveau demandé, points répartis dans le tronc puis la 1re spécialisation
    const prog = g.meta.classes[o.cls];
    prog.level = o.level;
    prog.ranks = {};
    prog.spec = o.level >= 3 ? o.spec : -1;
    prog.loadout = o.loadout;
    if (o.artifacts) g.meta.artifacts = { ...o.artifacts };
    g.meta.unlocked = ['station', 'colonie', 'ruche', 'cite', 'puits'];
    g.meta.settings.ziplines = o.zip;
    return { ok: true };
  }, opts);
  if (!result.ok) break;
  // achat glouton des nœuds disponibles
  await page.evaluate(o => {
    const g = window.__game;
    const tree = window.__classes.find(c => c.id === o.cls).tree;
    let changed = true;
    while (changed) {
      changed = false;
      for (const n of tree) if (window.__buyNode(g.meta, o.cls, n)) changed = true;
    }
    g.startRun(o.cls, o.zone);
    if (o.seed !== null) g.run.seed = o.seed;
    // --start N : commence directement à l'étage N (ex. 5 pour un boss)
    if (o.start > 1) {
      // implants des étages précédents, choisis au mieux parmi les trois proposés
      if (o.artifacts) for (let f = 1; f < o.start; f++) {
        g.run.floor = f;
        const id = window.__bestImplant(g.implantOptions());
        if (id) g.run.implants[id] = (g.run.implants[id] ?? 0) + 1;
      }
      g.run.floor = o.start;
    }
    if (o.seed !== null || o.start > 1) g.loadFloor();
    const st = g.stats;
    console.log(`stats: PV ${st.maxHp}, armure ${Math.round(st.armor * 100)} %, bouclier ${st.shieldMax}, régén ${st.regen.toFixed(1)}/s, vol de vie ${Math.round(st.lifesteal * 100)} %, esquive ${Math.round(st.dodge * 100)} %, dégâts ×${st.damage.toFixed(2)}, crit ${Math.round(st.critChance * 100)} %`);
  }, opts);

  const stats = await page.evaluate(o => new Promise(resolve => {
    const g = window.__game;
    const Vec = g.p.pos.constructor;
    const CELL = 4;
    let simTime = 0;
    let stuckT = 0;
    let lastPos = g.p.pos.clone();
    let flow = null;
    let flowTarget = -1;
    let strafe = 1;
    let floorT = 0;
    let lastStats = null;
    let lastKills = 0;
    let lastKillT = 0;
    let stuckLogged = false;
    let floorNo = 0;
    const log = [];
    // suivi du boss de l'étage : PV restants et durée du combat
    let bossPct = null;
    let bossT = 0;
    let bossName = '';
    // dégâts du boss par schéma (en cours au moment du coup)
    const byPat = {};
    const dmgOrig = g.combat.damagePlayer.bind(g.combat);
    let rawFloor = 0;
    g.combat.damagePlayer = (d, at, src, ...rest) => {
      rawFloor += d * (1 - g.stats.armor); // encaissé, bouclier compris (hors esquive)
      const b = g.enemies.find(e => e.kind === 'boss' && e.name === src);
      if (b) { const k = b.recent[0] ?? '?'; byPat[k] = (byPat[k] ?? 0) + d; }
      return dmgOrig(d, at, src, ...rest);
    };
    const step = () => {
      for (let n = 0; n < 600; n++) {
        if (g.state === 'choice') {
          const opt = g.implantOptions();
          g.chooseImplant(window.__bestImplant(opt));
          log.push(`étage ${g.run.floor - 1} fini à ${Math.round(simTime)} s, PV ${Math.round(g.p.hp)}, encaissé ${Math.round(rawFloor)} (PV max ${Math.round(g.stats.maxHp)} + bouclier ${Math.round(g.stats.shieldMax)})`);
          rawFloor = 0;
        }
        // mort : retour au menu, ou réveil dans le Berceau (v2.0, run de Berceau)
        if (!g.run || g.state === 'menu' || g.run.hub) {
          return resolve({ ended: true, log, simTime, dmgBy: lastStats && lastStats.dmgBy, boss: bossName && { name: bossName, pct: bossPct, t: Math.round(bossT), byPat } });
        }
        if (g.cine?.playing) g.cine.skip(); // cinématiques (arrivée dans la Cité…) : passées
        if (g.state === 'transition') { g.update(1 / 60); simTime += 1 / 60; continue; }
        const boss = g.enemies.find(e => e.kind === 'boss');
        if (boss) {
          bossName = boss.name;
          bossPct = Math.round((boss.hp / boss.maxHp) * 100);
          if (boss.active && !boss.dead) bossT += 1 / 60;
        }
        if (g.run.floor > o.floors || simTime > o.minutes * 60) {
          const r = g.run;
          return resolve({ ended: false, floor: r.floor, log, simTime, kills: r.stats.kills, hp: Math.round(g.p.hp), dmgBy: r.stats.dmgBy, boss: bossName && { name: bossName, pct: bossPct, t: Math.round(bossT), byPat } });
        }
        const p = g.p;
        const lvl = g.level;
        lastStats = g.run.stats;
        if (g.run.floor !== floorNo) { floorNo = g.run.floor; floorT = 0; lastKillT = 0; stuckLogged = false; }
        floorT += 1 / 60;
        if (o.debug && Math.round(floorT * 60) % 300 === 0) log.push(`  [${Math.round(floorT)} s] joueur ${p.pos.x.toFixed(1)},${p.pos.y.toFixed(1)},${p.pos.z.toFixed(1)} tyrolienne=${!!g.zip.ride} ennemis=${g.enemies.filter(e => !e.dead).length}`);
        if (g.run.stats.kills !== lastKills) { lastKills = g.run.stats.kills; lastKillT = floorT; }
        const frustrated = floorT - lastKillT > 40 && !g.bossAlive;
        if (frustrated && !stuckLogged) {
          stuckLogged = true;
          const near = g.enemies.filter(e => !e.dead && e.pos.distanceTo(p.pos) < 15).map(e => `${e.name}@${e.pos.x.toFixed(1)},${e.pos.y.toFixed(1)},${e.pos.z.toFixed(1)} case ${lvl.cells[Math.floor(e.pos.z / CELL) * lvl.w + Math.floor(e.pos.x / CELL)]} los=${e.hasLos} actif=${e.active} hp=${Math.round(e.hp)}`);
          const cellOf = (x, z) => lvl.cells[Math.floor(z / CELL) * lvl.w + Math.floor(x / CELL)];
          log.push(`  ! 40 s sans élimination à l'étage ${floorNo} (graine ${g.run.seed}, joueur ${p.pos.x.toFixed(1)},${p.pos.y.toFixed(2)},${p.pos.z.toFixed(1)} case ${cellOf(p.pos.x, p.pos.z)}) : ${near.join(' | ') || 'aucun ennemi proche'}`);
        }
        // cible : ennemi visible le plus proche, sinon objectif
        let target = null;
        let td = 1e9;
        // finale : les câbles de l'Auditeur d'abord (Sand n'encaisse presque rien tant qu'ils tiennent)
        const cables = g.enemies.some(e => e.anchor && !e.dead);
        for (const e of g.enemies) {
          if (e.dead) continue;
          const d = e.pos.distanceTo(p.pos) - (cables && e.anchor ? 40 : 0);
          if (d < td && (d < 30 || e.anchor) && (e.hasLos || e.anchor)) { td = d; target = e; }
        }
        if (target?.anchor) td = target.pos.distanceTo(p.pos);
        const eye = g.camera.position;
        if (target) {
          const c = target.bodyCenter(new Vec());
          p.yaw = Math.atan2(-(c.x - eye.x), -(c.z - eye.z));
          p.pitch = Math.atan2(c.y - eye.y, Math.hypot(c.x - eye.x, c.z - eye.z));
          g.input.mouseDown = true;
        } else g.input.mouseDown = false;
        if (p.ammo === 0) g.input.press('act:reload');
        if (target && p.abilityT <= 0 && (td < 10 || target.kind === 'boss')) g.input.press('act:ability');
        // navigation : vers un ennemi vivant connu, un soin si blessé, sinon la sortie
        let goal = null;
        const alive = g.enemies.filter(e => !e.dead);
        const heal = g.pickups.find(pk => pk.kind === 'health');
        if (heal && p.hp < g.stats.maxHp * 0.5) goal = { x: heal.x, z: heal.z };
        else if (target?.anchor && td >= 12) goal = { x: target.pos.x, z: target.pos.z };
        else if (alive.length && !(target && td < 12)) {
          const near = alive.reduce((a, b) => (a.pos.distanceTo(p.pos) < b.pos.distanceTo(p.pos) ? a : b));
          goal = { x: near.pos.x, z: near.pos.z };
        }
        // après 90 s sur un étage (hors boss), on file vers la sortie
        if (!alive.length || ((floorT > 90 || frustrated) && !g.bossAlive && !(target && td < 12))) goal = { x: lvl.exit.x, z: lvl.exit.z };
        let mx = 0, mz = 0;
        if (goal) {
          const gi = Math.floor(goal.x / CELL), gj = Math.floor(goal.z / CELL);
          const key = gj * lvl.w + gi;
          if (key !== flowTarget || !flow) { flow = window.__flowField(lvl, gi, gj, 200, true); flowTarget = key; }
          const pi = Math.floor(p.pos.x / CELL), pj = Math.floor(p.pos.z / CELL);
          let best = flow[pj * lvl.w + pi], bx = goal.x, bz = goal.z;
          for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            const ni = pi + di, nj = pj + dj;
            if (ni < 0 || nj < 0 || ni >= lvl.w || nj >= lvl.h) continue;
            const d = flow[nj * lvl.w + ni];
            if (d >= 0 && d < best) {
              if (di && dj && (lvl.cells[pj * lvl.w + ni] !== 0 || lvl.cells[nj * lvl.w + pi] !== 0)) continue;
              best = d; bx = (ni + 0.5) * CELL; bz = (nj + 0.5) * CELL;
            }
          }
          if (best === 0) { bx = goal.x; bz = goal.z; }
          // tyrolienne : si le pad d'en face rapproche du but, on s'y accroche
          for (const z of lvl.ziplines ?? []) for (const [a, o] of [[z.a, z.b], [z.b, z.a]]) {
            const ka = Math.floor(a.z / CELL) * lvl.w + Math.floor(a.x / CELL);
            const ko = Math.floor(o.z / CELL) * lvl.w + Math.floor(o.x / CELL);
            // la tyrolienne est sur le chemin si le champ l'a empruntée
            if (flow[ko] < 0 || flow[ka] !== flow[ko] + 1 || flow[ka] > flow[pj * lvl.w + pi]) continue;
            const ai = Math.floor(a.x / CELL), aj = Math.floor(a.z / CELL);
            if (Math.abs(ai - pi) > 1 || Math.abs(aj - pj) > 1) continue;
            if (Math.hypot(p.pos.x - a.x, p.pos.z - a.z) < 1.4) { if (!g.zip.ride) g.zip.start(a, o); }
            else { bx = a.x; bz = a.z; }
          }
          // direction monde -> axes locaux (avant / droite)
          const dx = bx - p.pos.x, dz = bz - p.pos.z;
          const l = Math.hypot(dx, dz) || 1;
          const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
          const rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
          mz = (dx * fx + dz * fz) / l;
          mx = (dx * rx + dz * rz) / l;
        }
        if (frustrated) target = null;
        if (target && td < 12) {
          // combat : esquive latérale (mêlée : on fonce au contact)
          if (Math.random() < 0.01) strafe = -strafe;
          if (g.arsenal.weapon.kind === 'melee') {
            mx = strafe * 0.25;
            mz = td > 2.2 ? 1 : 0.15;
          } else {
            mx = strafe;
            mz = td < 5 ? -0.6 : 0.2;
          }
        }
        g.input.moveX = mx;
        g.input.moveY = mz;
        // anti-blocage
        stuckT += 1 / 60;
        if (stuckT > 2) {
          if (p.pos.distanceTo(lastPos) < 0.5) { strafe = -strafe; g.input.press('act:jump'); }
          lastPos.copy(p.pos);
          stuckT = 0;
        }
        g.update(1 / 60);
        g.input.endFrame();
        simTime += 1 / 60;
      }
      setTimeout(step, 0);
    };
    step();
  }), opts);
  const verdict = stats.ended ? `mort à l'étage ${stats.log.length + opts.start}` : `étage ${stats.floor} atteint`;
  console.log(`[run ${r + 1}] ${opts.cls} / ${opts.zone} / niv. ${opts.level} → ${verdict} en ${Math.round(stats.simTime / 60)} min simulées`);
  for (const l of stats.log) console.log('   ', l);
  if (stats.boss) console.log(`    boss ${stats.boss.name} : ${stats.boss.pct} % de PV restants, ${stats.boss.t} s de combat`);
  if (stats.boss && Object.keys(stats.boss.byPat).length) console.log('    par schéma :', Object.entries(stats.boss.byPat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join(' · '));
  if (stats.dmgBy) {
    const top = Object.entries(stats.dmgBy).sort((a, b) => b[1] - a[1]).slice(0, 5);
    console.log('    dégâts reçus :', top.map(([k, v]) => `${k} ${Math.round(v)}`).join(' · '));
  }
  // remet l'état titre pour la run suivante
  await page.evaluate(() => { const g = window.__game; if (g.run) g.quitToTitle(); });
}

if (errors.length) {
  failed = true;
  console.log('Erreurs console :');
  for (const e of errors.slice(0, 20)) console.log('  ', e);
}
await browser.close();
process.exit(failed ? 1 : 0);
