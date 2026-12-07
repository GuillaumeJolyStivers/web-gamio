#!/usr/bin/env node
// Construit le site statique dans _site/ :
//  - copie le hub (hub/)
//  - pour chaque games/<slug>/game.json :
//      build "none" -> copie du dossier tel quel
//      build "vite" -> npm ci + npm run build, copie de dist/
//  - écrit _site/games.json (liste lue par le hub)
import { readdirSync, readFileSync, writeFileSync, existsSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const out = join(root, '_site');
const gamesDir = join(root, 'games');
const onlyHub = process.argv.includes('--no-build-games');

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'games'), { recursive: true });
cpSync(join(root, 'hub'), out, { recursive: true });

const manifest = [];
const slugs = existsSync(gamesDir)
  ? readdirSync(gamesDir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort()
  : [];

for (const slug of slugs) {
  const dir = join(gamesDir, slug);
  const metaPath = join(dir, 'game.json');
  if (!existsSync(metaPath)) { console.warn(`! ${slug}: pas de game.json, ignoré`); continue; }
  const meta = JSON.parse(readFileSync(metaPath, 'utf8'));
  if (meta.hidden) { console.log(`- ${slug}: caché`); continue; }
  const dest = join(out, 'games', slug);
  const build = meta.build ?? 'none';

  if (build === 'none') {
    cpSync(dir, dest, { recursive: true, filter: src => !/node_modules|\/\.git/.test(src) });
  } else if (build === 'vite') {
    if (!onlyHub) {
      console.log(`> ${slug}: npm ci && npm run build`);
      execSync('npm ci && npm run build', { cwd: dir, stdio: 'inherit' });
    }
    const dist = join(dir, 'dist');
    if (!existsSync(dist)) throw new Error(`${slug}: dist/ introuvable après le build`);
    cpSync(dist, dest, { recursive: true });
  } else {
    throw new Error(`${slug}: build "${build}" inconnu (none | vite)`);
  }

  manifest.push({
    slug,
    title: meta.title ?? slug,
    description: meta.description ?? '',
    tags: meta.tags ?? [],
    tier: meta.tier ?? null,
    thumbnail: meta.thumbnail ? `games/${slug}/${meta.thumbnail}` : null,
    url: `games/${slug}/`,
  });
  console.log(`✓ ${slug} (${build})`);
}

writeFileSync(join(out, 'games.json'), JSON.stringify(manifest, null, 2));
writeFileSync(join(out, '.nojekyll'), '');
console.log(`\n${manifest.length} jeu(x) → _site/`);
