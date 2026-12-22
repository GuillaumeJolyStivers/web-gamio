// Toute la vérification en une commande : npm test (compile, puis lance ce script).
// Contrôle des données, puis chaque parcours Playwright sur la version compilée (vite preview).
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tmp = mkdtempSync(join(tmpdir(), 'rpg-tests-'));
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit' }).status === 0;
const results = [];

// 1) Données (sans navigateur)
const bundle = join(tmp, 'check.cjs');
results.push(['données', run('npx', ['esbuild', 'tools/check-data.ts', '--bundle', '--platform=node', `--outfile=${bundle}`, '--log-level=error']) && run('node', [bundle])]);

// petit fichier MIDI pour le test d'import
const ev = Buffer.from([0x00, 0x90, 60, 90, 0x81, 0x70, 0x80, 60, 0, 0x00, 0xff, 0x2f, 0x00]);
const head = Buffer.from('MThd\0\0\0\x06\0\0\0\x01\x01\xe0', 'latin1');
const len = Buffer.alloc(4);
len.writeUInt32BE(ev.length);
const mid = join(tmp, 'test.mid');
writeFileSync(mid, Buffer.concat([head, Buffer.from('MTrk'), len, ev]));

// 2) Parcours dans Chromium
const server = spawn('npx', ['vite', 'preview', '--port', '4173', '--strictPort'], { stdio: 'ignore', detached: true });
await new Promise((r) => setTimeout(r, 2500));
const url = 'http://localhost:4173/jeu/';
try {
  for (const t of ['smoke', 'world', 'battle', 'progression', 'save', 'story', 'qa'])
    results.push([t, run('node', [`tests/${t}.mjs`, url, tmp])]);
  results.push(['audio', run('node', ['tests/audio.mjs', url, mid, tmp])]);
} finally {
  process.kill(-server.pid);
}

console.log('\n' + results.map(([n, ok]) => `${ok ? '✓' : '✗'} ${n}`).join('\n'));
console.log(`captures : ${tmp}`);
process.exit(results.every(([, ok]) => ok) ? 0 : 1);
