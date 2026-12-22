/**
 * Contrôle de cohérence des données du jeu (outil de développement, sans navigateur).
 * Usage : npx esbuild tools/check-data.ts --bundle --platform=node --outfile=/tmp/check.cjs && node /tmp/check.cjs
 * Vérifie : dialogues (nœuds, suites, orateurs, actions), cartes (sorties, arrivées, PNJ,
 * coffres, ennemis, panneaux, Lanternes), boutiques, butins, compétences des ennemis,
 * arbres de compétences et journal de quêtes. Code de sortie 1 au moindre problème.
 */
import { DIALOGUES, type Dialogue } from '../src/data/dialogues';
import { ENEMIES } from '../src/data/enemies';
import { EQUIPMENT } from '../src/data/equipment';
import { LANTERN_NET } from '../src/data/lanterns';
import { PASSIVES } from '../src/data/passives';
import { QUESTS } from '../src/data/quests';
import { SHOPS } from '../src/data/shops';
import { ITEMS, SKILLS } from '../src/data/skills';
import { SPEAKERS } from '../src/data/speakers';
import { TREES } from '../src/data/trees';
import { MAPS } from '../src/world/maps';

const problems: string[] = [];
const bad = (m: string) => problems.push(m);
const isItem = (id: string) => !!ITEMS[id] || !!EQUIPMENT[id];

// Points d'arrivée de chaque carte, recalculés comme dans WorldMap (sans dessiner).
const spawns = new Map<string, Set<string>>();
for (const def of Object.values(MAPS)) {
  const s = new Set<string>(Object.keys(def.spawns ?? {}));
  def.rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '@') s.add(def.indoor ? 'entry' : 'start');
      if (c === '_') s.add('entry');
      if (c === 'L') s.add(def.lanterns?.[`${x},${y}`]?.spawn ?? 'lantern');
      if (def.houses?.[c]) s.add(`door:${c}`);
    }),
  );
  spawns.set(def.id, s);
}
const checkWarp = (where: string, map: string, spawn: string) => {
  if (!MAPS[map]) bad(`${where} : zone inconnue « ${map} »`);
  else if (!spawns.get(map)!.has(spawn)) bad(`${where} : arrivée « ${spawn} » absente de ${map}`);
};

// ---------------------------------------------------------------- Dialogues
function checkDialogue(id: string, d: Dialogue): void {
  if (d.who && !SPEAKERS[d.who]) bad(`dialogue ${id} : orateur inconnu ${d.who}`);
  for (const [, n] of d.start) if (!d.nodes[n]) bad(`dialogue ${id} : départ vers nœud absent ${n}`);
  for (const [nid, node] of Object.entries(d.nodes)) {
    const at = `dialogue ${id}.${nid}`;
    if (node.next && !d.nodes[node.next]) bad(`${at} : suite absente ${node.next}`);
    for (const ch of node.choices ?? []) if (ch.next && !d.nodes[ch.next]) bad(`${at} : choix vers ${ch.next} absent`);
    for (const l of node.lines) {
      const m = /^@(\w+)\s/.exec(l);
      if (m && !SPEAKERS[m[1]]) bad(`${at} : orateur inconnu @${m[1]}`);
    }
    for (const a of (node.action ?? '').split(';').map((x) => x.trim()).filter(Boolean)) {
      const [cmd, x, y] = a.split(':');
      switch (cmd) {
        case 'shop': if (!SHOPS[x]) bad(`${at} : boutique ${x} inconnue`); break;
        case 'join': if (!['sarn', 'ilore', 'vesperin'].includes(x)) bad(`${at} : recrue ${x} inconnue`); break;
        case 'give': case 'take': if (!isItem(x)) bad(`${at} : objet ${x} inconnu`); break;
        case 'warp': checkWarp(at, x, y); break;
        case 'voyage': if (!LANTERN_NET.some((l) => l.id === x)) bad(`${at} : Lanterne ${x} inconnue`); break;
        case 'gold': case 'xp': if (Number.isNaN(Number(x))) bad(`${at} : nombre attendu dans ${a}`); break;
        case 'repos': case 'auberge': case 'fin': break;
        default: bad(`${at} : action inconnue ${a}`);
      }
    }
  }
}
for (const [id, d] of Object.entries(DIALOGUES)) checkDialogue(id, d);

// ---------------------------------------------------------------- Cartes
for (const def of Object.values(MAPS)) {
  const at = `carte ${def.id}`;
  const W = def.rows[0].length;
  def.rows.forEach((r, i) => r.length !== W && bad(`${at} : ligne ${i} de largeur ${r.length} (au lieu de ${W})`));
  const cell = (k: string) => {
    const [x, y] = k.split(',').map(Number);
    return def.rows[y]?.[x];
  };
  for (const e of def.exits ?? []) {
    checkWarp(`${at} sortie`, e.to, e.spawn);
    if (e.deny && !DIALOGUES[e.deny]) bad(`${at} : dialogue de refus ${e.deny} absent`);
  }
  if (def.doorExit) checkWarp(`${at} porte`, def.doorExit.to, def.doorExit.spawn);
  for (const [k, h] of Object.entries(def.houses ?? {})) if (h.interior) checkWarp(`${at} maison ${k}`, h.interior, 'entry');
  for (const [k, n] of Object.entries(def.npcs ?? {})) {
    if (!SPEAKERS[n.speaker]) bad(`${at} PNJ ${k} : orateur ${n.speaker} inconnu`);
    if (!DIALOGUES[n.dialogue]) bad(`${at} PNJ ${k} : dialogue ${n.dialogue} absent`);
    if (!def.rows.some((r) => r.includes(k))) bad(`${at} : PNJ ${k} déclaré mais absent de la carte`);
  }
  for (const [k, f] of Object.entries(def.foes ?? {})) {
    for (const t of f.troop) if (!ENEMIES[t]) bad(`${at} ennemi ${k} : créature ${t} inconnue`);
    if (f.intro && !DIALOGUES[f.intro]) bad(`${at} ennemi ${k} : intro ${f.intro} absente`);
    if (!def.rows.some((r) => r.includes(k))) bad(`${at} : ennemi ${k} déclaré mais absent de la carte`);
  }
  for (const [k, c] of Object.entries(def.chests ?? {})) {
    if (cell(k) !== '$') bad(`${at} : coffre déclaré en ${k} mais la case est « ${cell(k)} »`);
    if (c.item && !isItem(c.item)) bad(`${at} coffre ${k} : objet ${c.item} inconnu`);
  }
  for (const k of Object.keys(def.levers ?? {})) if (cell(k) !== 'Q') bad(`${at} : levier déclaré en ${k} mais la case est « ${cell(k)} »`);
  for (const [k, l] of Object.entries(def.lanterns ?? {})) {
    if (cell(k) !== 'L') bad(`${at} : Lanterne déclarée en ${k} mais la case est « ${cell(k)} »`);
    if (l.story && !DIALOGUES[l.story]) bad(`${at} Lanterne : histoire ${l.story} absente`);
  }
  for (const [k, txt] of Object.entries(def.signs ?? {})) if (cell(k) !== 'n') bad(`${at} : panneau déclaré en ${k} mais la case est « ${cell(k)} » (${txt.slice(0, 20)})`);
  for (const [k, b] of Object.entries(def.blockers ?? {})) if (!def.rows.some((r) => r.includes(k))) bad(`${at} : obstacle ${k} (${b.kind}) absent de la carte`);
  // chaque coffre/levier/panneau posé doit être déclaré (sinon : contenu par défaut)
  def.rows.forEach((r, y) =>
    [...r].forEach((c, x) => {
      const k = `${x},${y}`;
      if (c === '$' && !def.chests?.[k]) bad(`${at} : coffre en ${k} sans contenu déclaré`);
      if (c === 'n' && !def.signs?.[k]) bad(`${at} : panneau en ${k} sans texte`);
    }),
  );
}
for (const l of LANTERN_NET) checkWarp(`réseau des Lanternes ${l.id}`, l.map, l.spawn);

// ---------------------------------------------------------------- Le reste
for (const [id, s] of Object.entries(SHOPS)) {
  if (!SPEAKERS[s.keeper]) bad(`boutique ${id} : marchand ${s.keeper} inconnu`);
  for (const it of s.stock) if (!isItem(it.id)) bad(`boutique ${id} : article ${it.id} inconnu`);
}
for (const e of Object.values(ENEMIES)) {
  for (const m of e.ai) if (!SKILLS[m.skill]) bad(`ennemi ${e.id} : compétence ${m.skill} inconnue`);
  for (const [d] of e.drops ?? []) if (!isItem(d)) bad(`ennemi ${e.id} : butin ${d} inconnu`);
}
for (const [cls, nodes] of Object.entries(TREES))
  for (const n of nodes) {
    if (n.kind === 'skill' && !SKILLS[n.ref ?? n.id]) bad(`arbre ${cls} : compétence ${n.ref ?? n.id} inconnue`);
    if (n.kind === 'passive' && !PASSIVES[n.ref ?? n.id]) bad(`arbre ${cls} : passif ${n.ref ?? n.id} inconnu`);
    for (const r of n.req ?? []) if (!nodes.some((x) => x.id === r)) bad(`arbre ${cls} : prérequis ${r} inconnu`);
  }
if (new Set(QUESTS.map((q) => q.id)).size !== QUESTS.length) bad('journal : identifiants de quête en double');

const stats = `${Object.keys(MAPS).length} zones, ${Object.keys(DIALOGUES).length} dialogues, ${Object.keys(ENEMIES).length} créatures, ${Object.keys(EQUIPMENT).length} équipements, ${Object.keys(ITEMS).length} objets`;
if (problems.length) {
  console.log(`${problems.length} problème(s) :\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Données cohérentes (${stats}).`);
