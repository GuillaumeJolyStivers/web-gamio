// Atelier de test (« ?test » dans l'adresse) : tester une fonction sans rejouer 15 h de progression.
//
// - Sauvegarde séparée (préfixe « web-gamio:roguelite:test: », voir core/save.ts) : la vraie partie
//   n'est jamais lue ni écrite.
// - Panneau (F9 ou bouton 🧪) : lancer n'importe quelle zone et n'importe quel étage avec l'équipement
//   attendu à ce palier (src/data/paliers.json, le même modèle que le bot), régler l'avancement de
//   l'histoire, jouer une scène, et pendant la partie : invincibilité, dégâts ×10/×100, vitesse ×2/×4,
//   téléportations, PV du boss, onde du signal, raccourcis de la finale.
import type { Game } from '../game/game';
import type { Menus } from './menus';
import { TEST_MODE, testCheats } from '../core/features';
import { saveMeta, clearRun, type MetaSave } from '../core/save';
import { CLASSES, classById, type ClassId } from '../data/classes';
import { ZONES, zoneById, isBossFloor, type ZoneId } from '../data/zones';
import { BOSSES } from '../data/bosses';
import { RESEARCH, laboFlag } from '../data/labo';
import { zoneDoneFlag } from '../data/passages';
import { SCENES } from '../data/scenes';
import { IMPLANTS } from '../data/implants';
import { MOD_PARTS, emptyArmory } from '../data/weaponMods';
import { audio } from '../core/audio';
import { music } from '../core/music';
import { voice } from '../core/voice';
import { resolveSpec, hdInstalled } from '../core/tts/engine';
import { tr } from '../core/i18n';
import { buyNode } from '../core/progression';
import { worldToCell } from '../world/levelgen';
import { buildAvatar, type AvatarModel } from '../game/avatar';
import PALIERS from '../data/paliers.json';

type Palier = { level: number; artifacts: number; cores: number };
const TABLE = PALIERS as Record<string, Record<string, Palier>>;

// mêmes priorités que le bot (tests/bot.mjs) : le joueur « au mieux » garde et améliore ces artefacts
const ART_PRIO = ['coeur', 'plaque', 'oeil', 'graine', 'sangsue', 'sablier', 'lentille', 'carapace', 'larme', 'talisman', 'serment', 'cristal', 'pile', 'fragment', 'batterie', 'boucle', 'eclat', 'relais', 'condensateur', 'gyro', 'ceinture', 'musette', 'canon', 'oracle', 'aimant'];
const IMPLANT_PRIO = ['dmg', 'hp', 'armor', 'dodge', 'regen', 'leech', 'rate', 'shield', 'crit', 'critdmg', 'vamp', 'cd', 'boom', 'chain', 'chainkill', 'pierce', 'reload', 'mag', 'speed', 'greed'];

/** Palier mesuré le plus proche (5, 10… 25) pour une zone et un étage. */
export function palierFor(zone: ZoneId, floor: number): Palier {
  const row = TABLE[zone] ?? TABLE.station;
  return row[String(Math.min(25, Math.max(5, Math.ceil(floor / 5) * 5)))];
}

/** Équipe une classe comme un joueur arrivé à ce palier sans farmer (niveau, arbre, artefacts, noyaux). */
export function equipPalier(meta: MetaSave, cls: ClassId, zone: ZoneId, floor: number, spec: 0 | 1 = 0) {
  const row = palierFor(zone, floor);
  const prog = meta.classes[cls];
  prog.level = row.level;
  prog.xp = 0;
  prog.ranks = {};
  prog.spec = row.level >= 3 ? spec : -1;
  for (let changed = true; changed; ) {
    changed = false;
    for (const n of classById(cls).tree) if (buyNode(meta, cls, n)) changed = true;
  }
  const lv: Record<string, number> = {};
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
      if (lv[a] && lv[a] < 5 && c >= cost) {
        c -= cost;
        lv[a]++;
        changed = true;
      }
    }
  }
  meta.artifacts = lv;
  meta.cores = Math.max(meta.cores, c);
  return row;
}

/** Avancement de l'histoire : tout ce qui précède l'entrée dans `zone` est considéré comme fait. */
export function unlockTo(meta: MetaSave, zone: ZoneId) {
  const idx = ZONES.findIndex(z => z.id === zone);
  const st = meta.story;
  const seen = (id: string) => {
    if (!st.scenes.includes(id)) st.scenes.push(id);
  };
  meta.unlocked = ZONES.slice(0, idx + 1).map(z => z.id);
  st.flags['berceau:visite'] = st.flags['berceau:visite'] || 1;
  st.flags['tuto:actif'] = st.flags['tuto:actif'] || 1;
  st.flags['tuto:fini'] = st.flags['tuto:fini'] || 1;
  seen('prologue');
  meta.logs = meta.logs ?? [];
  for (const z of ZONES.slice(0, idx)) {
    st.flags[zoneDoneFlag(z.id)] = st.flags[zoneDoneFlag(z.id)] || 1;
    meta.best[z.id] = Math.max(meta.best[z.id] ?? 0, 25);
    seen(`passage:${z.id}`);
    for (const b of BOSSES.filter(x => x.zone === z.id)) {
      if (!meta.logs.includes(`boss:${b.id}`)) meta.logs.push(`boss:${b.id}`);
      meta.codex[`boss:${b.id}`] = Math.max(1, meta.codex[`boss:${b.id}`] ?? 0);
      seen(`hote:${b.id}`);
    }
  }
  if (idx >= 3) {
    st.flags['cite:visite'] = st.flags['cite:visite'] || 1;
    seen('cite:arrivee');
  }
  if (idx >= 4) {
    // la Cité est finie : l'Archiviste a été ramené (laboratoire ouvert), finale de la Cité vue
    st.flags['cite:archiviste'] = st.flags['cite:archiviste'] || 1;
    seen('finale');
    seen('v3:mission');
  }
  const cf = (meta.classFloors = meta.classFloors ?? {});
  for (const c of CLASSES) cf[c.id] = Math.max(cf[c.id] ?? 0, idx > 0 ? 26 : 1);
}

type Preset = { id: string; label: string; apply(m: MetaSave): void };
const PRESETS: Preset[] = [
  { id: 'berceau', label: 'Berceau visité (prologue et accueil faits)', apply: m => unlockTo(m, 'station') },
  ...ZONES.slice(1).map(z => ({ id: z.id, label: `Zone ouverte : ${z.name} (zones précédentes finies)`, apply: (m: MetaSave) => unlockTo(m, z.id) })),
  {
    id: 'labo', label: 'Puits ouvert + toutes les recherches du labo', apply: m => {
      unlockTo(m, 'puits');
      for (const r of RESEARCH) m.story.flags[laboFlag(r.id)] = m.story.flags[laboFlag(r.id)] || 1;
      for (const s of ['labo:seance1', 'labo:seance2', 'labo:seance3']) if (!m.story.scenes.includes(s)) m.story.scenes.push(s);
    },
  },
  // v3.1 : tenue de Pell (armure Titan) ; les répliques de changement se rejouent au prochain réveil
  ...([['pell1', 'Pell : armure Titan complète', []], ['pell2', 'Pell : après Purge des conduits', ['purge']], ['pell3', 'Pell : après Silence', ['purge', 'silence']], ['pell0', 'Pell : tenue d\'origine (Confinement total)', ['purge', 'silence', 'confinement']]] as [string, string, string[]][]).map(([id, label, res]) => ({
    id, label, apply: (m: MetaSave) => {
      unlockTo(m, 'cite');
      for (const r of ['filtres', 'purge', 'silence', 'confinement']) delete m.story.flags[laboFlag(r)];
      m.story.flags[laboFlag('filtres')] = 1;
      for (const r of res) m.story.flags[laboFlag(r)] = 1;
      delete m.story.flags['pell:tenue'];
      delete m.story.flags['fin:bien'];
    },
  })),
  { id: 'fin:consigne', label: 'Fin « La consigne » choisie (scène au prochain réveil)', apply: m => endPreset(m, 'consigne') },
  { id: 'fin:bien', label: 'Fin « Le bien commun » choisie (scène au prochain réveil)', apply: m => endPreset(m, 'bien') },
  // v3.1, étape 6 : la fin secrète « sauver Pell »
  { id: 'antenne:puce', label: 'Antenne : séance 3 vue, la puce de Pell se joue au prochain réveil', apply: m => antennePreset(m, 'puce') },
  { id: 'antenne:quete', label: 'Antenne : quête lancée, aucune pièce, aucun fragment', apply: m => antennePreset(m, 'quete') },
  { id: 'antenne:montee', label: 'Antenne : 3 pièces montées, fréquence à trouver (fragments relevés)', apply: m => antennePreset(m, 'montee') },
  { id: 'fin:secrete', label: 'Fin secrète : tout prêt (antenne montée, fréquence réglée) — puis « Aller à la finale »', apply: m => antennePreset(m, 'prete') },
];

/** Fin secrète : états de la quête de l'antenne pirate (labo complet, séance 3 vue). */
function antennePreset(m: MetaSave, etat: 'puce' | 'quete' | 'montee' | 'prete') {
  unlockTo(m, 'puits');
  for (const r of RESEARCH) m.story.flags[laboFlag(r.id)] = m.story.flags[laboFlag(r.id)] || 1;
  for (const s of ['labo:seance1', 'labo:seance2', 'labo:seance3']) if (!m.story.scenes.includes(s)) m.story.scenes.push(s);
  const f = m.story.flags;
  for (const k of Object.keys(f)) if (k.startsWith('antenne:') || k.startsWith('freq:')) delete f[k];
  m.story.echoes = m.story.echoes.filter(e => e !== 'colonie:appel' && e !== 'puits:r0001');
  m.story.scenes = m.story.scenes.filter(s => s !== 'antenne:puce' && s !== 'fin:secrete');
  delete f['fin:secrete'];
  if (etat === 'puce') return;
  f['antenne:quete'] = Date.now();
  m.story.scenes.push('antenne:puce');
  if (etat === 'quete') return;
  revealFragments(m);
  for (const n of [1, 2, 3]) f[`antenne:p${n}`] = Date.now();
  if (etat === 'prete') f['antenne:freq'] = Date.now();
}

/** Les quatre fragments de la fréquence (inscriptions et échos) comme relevés. */
function revealFragments(m: MetaSave) {
  m.story.flags['freq:1'] = Date.now();
  m.story.flags['freq:3'] = Date.now();
  for (const e of ['colonie:appel', 'puits:r0001']) if (!m.story.echoes.includes(e)) m.story.echoes.push(e);
}

function endPreset(m: MetaSave, e: 'consigne' | 'bien') {
  unlockTo(m, 'puits');
  delete m.story.flags['fin:consigne'];
  delete m.story.flags['fin:bien'];
  m.story.scenes = m.story.scenes.filter(s => !s.startsWith('fin:'));
  m.story.flags[`fin:${e}`] = Date.now();
  m.story.flags[zoneDoneFlag('puits')] = 1;
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CSS = `
#tl-btn{position:fixed;top:250px;right:12px;z-index:10000;font:600 12px/1 system-ui,sans-serif;padding:8px 10px;border-radius:8px;border:1px solid #7dffc4;background:rgba(6,20,16,.85);color:#7dffc4;cursor:pointer}
#tl-panel{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:10001;overflow-y:auto;background:rgba(8,12,16,.96);color:#dfe8ee;border-left:1px solid #2c4a40;font:13px/1.4 system-ui,sans-serif;padding:12px 14px 40px;box-sizing:border-box;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;user-select:text}
#tl-panel.hidden{display:none}
#tl-panel h2{margin:0 0 4px;font-size:16px;color:#7dffc4;display:flex;justify-content:space-between;align-items:center}
#tl-panel h3{margin:14px 0 6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#9fb3c0}
#tl-panel .tl-note{color:#8aa0ad;font-size:12px;margin:2px 0 8px}
#tl-panel .tl-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0}
#tl-panel select{background:#141c22;color:#e8f0f4;border:1px solid #33434e;border-radius:6px;padding:7px 6px;font:inherit;min-height:34px;max-width:100%}
#tl-panel button{background:#16242c;color:#e8f0f4;border:1px solid #33505e;border-radius:6px;padding:7px 10px;font:inherit;min-height:34px;cursor:pointer}
#tl-panel button:hover{border-color:#7dffc4}
#tl-panel button.go{background:#0f3b2c;border-color:#3fbf8f;color:#bfffe6;font-weight:600}
#tl-panel button.on{background:#3b2f0f;border-color:#ffd166;color:#ffe7a8}
#tl-panel button:disabled{opacity:.35;cursor:default}
#tl-panel label{display:flex;gap:6px;align-items:center;cursor:pointer}
#tl-panel .tl-state{background:#101820;border:1px solid #23323c;border-radius:6px;padding:6px 8px;font-size:12px;color:#b9c9d3}
#tl-panel .tl-x{min-height:28px;padding:2px 10px}
`;

export function initTestLab(g: Game, menus: Menus) {
  if (!TEST_MODE) return;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const btn = document.createElement('button');
  btn.id = 'tl-btn';
  btn.type = 'button';
  btn.title = 'Atelier de test (F9)';
  btn.textContent = '🧪 TEST';
  document.body.appendChild(btn);
  const panel = document.createElement('div');
  panel.id = 'tl-panel';
  panel.className = 'hidden';
  document.body.appendChild(panel);
  // le panneau garde ses clics et ses touches pour lui
  for (const ev of ['pointerdown', 'mousedown', 'touchstart', 'click', 'keydown', 'wheel'] as const) panel.addEventListener(ev, e => e.stopPropagation());

  const sel = { cls: 'sentinelle' as ClassId, zone: 'station' as ZoneId, floor: '5', equip: true, unlock: true, spec: 0 as 0 | 1, scene: SCENES[0]?.id ?? '', preset: 'puits' };
  let pausedByPanel = false;
  let timer = 0;

  const open = () => {
    if (g.state === 'playing') {
      g.openOverlay();
      pausedByPanel = true;
    }
    // la souris doit être libre (pendant une scène, le jeu peut la garder capturée)
    g.input.releaseLock();
    panel.classList.remove('hidden');
    render();
    timer = window.setInterval(renderState, 500);
  };
  const close = () => {
    panel.classList.add('hidden');
    window.clearInterval(timer);
    if (pausedByPanel && g.state === 'overlay') g.closeOverlay();
    pausedByPanel = false;
  };
  const toggle = () => (panel.classList.contains('hidden') ? open() : close());
  btn.addEventListener('click', e => {
    e.stopPropagation();
    toggle();
  });
  window.addEventListener('keydown', e => {
    if (e.code === 'F9') {
      e.preventDefault();
      toggle();
    }
  }, true);

  const inRun = () => !!g.run && !g.run.hub && !!g.level;
  const save = () => saveMeta(g.meta);
  const toast = (t: string) => g.hud.notify(`<b>Test :</b> ${t}`, '#7dffc4', 2.5);

  /** Quitte proprement ce qui est à l'écran (menu, pause, scène) avant de charger autre chose. */
  const leaveScreen = () => {
    if (g.cine.playing) g.cine.skip();
    menus.hide();
    g.showMenuScene(false);
    pausedByPanel = false;
  };

  const launch = () => {
    const m = g.meta;
    const hub = sel.floor === 'hub';
    const floor = hub ? 1 : Number(sel.floor);
    if (sel.unlock) unlockTo(m, sel.zone);
    let info = '';
    if (sel.equip) {
      const row = equipPalier(m, sel.cls, sel.zone, hub ? 5 : floor, sel.spec);
      info = ` · niv. ${row.level}, ${row.artifacts} artefacts`;
    }
    save();
    clearRun();
    leaveScreen();
    close();
    if (hub) {
      g.startHub(sel.cls, sel.zone, 'menu');
    } else {
      g.startRun(sel.cls, sel.zone);
      const run = g.run!;
      // implants des étages précédents, choisis au mieux parmi les trois proposés (comme le bot)
      if (sel.equip) for (let f = 1; f < floor; f++) {
        run.floor = f;
        const opts = g.implantOptions();
        const best = [...opts].sort((a, b) => rank(a.id) - rank(b.id))[0];
        if (best) run.implants[best.id] = (run.implants[best.id] ?? 0) + 1;
      }
      run.floor = floor;
      if (floor > 1) g.loadFloor();
    }
    toast(`${classById(sel.cls).name}, ${zoneById(sel.zone).name}, ${hub ? 'Berceau' : `étage ${floor}`}${info}`);
  };
  const rank = (id: string) => {
    const k = IMPLANT_PRIO.indexOf(id);
    return k < 0 ? 99 : k;
  };

  const living = () => g.enemies.filter(e => !e.dead);
  const tp = (x: number, z: number) => {
    const p = g.p;
    p.pos.set(x, Math.max(0, p.pos.y), z);
    p.vel.set(0, 0, 0);
    p.knockT = 0;
  };
  const near = (x: number, z: number, d = 7) => {
    // case libre la plus proche à ~d m de la cible, du côté du joueur
    const p = g.p.pos;
    const a = Math.atan2(p.z - z, p.x - x);
    tp(x + Math.cos(a) * d, z + Math.sin(a) * d);
  };
  const kill = (e: (typeof g.enemies)[number]) => g.combat.applyDamage(e, e.hp * 1000 + 1e6, false, false, e.pos.clone(), null, 0);
  const sand = () => (g.boss?.bossDef?.id === 'sand' ? g.boss : null);

  const FAKE_KINDS = ['rifle', 'shotgun', 'rail', 'plasma', 'launcher', 'minigun', 'smg', 'smg+', 'melee'];
  let fakeAlly: { model: AvatarModel; t: number; kind: number; raf: number; last: number; paused?: boolean } | null = null;
  const setFakeWeapon = () => {
    if (!fakeAlly) return;
    const k = FAKE_KINDS[fakeAlly.kind];
    fakeAlly.model.setWeapon(k.replace('+', ''), k.endsWith('+'));
    toast(`allié factice : ${k === 'smg+' ? 'smg akimbo' : k}`);
  };
  const stopFakeAlly = (gg: Game) => {
    if (!fakeAlly) return;
    cancelAnimationFrame(fakeAlly.raf);
    gg.scene.remove(fakeAlly.model.root);
    fakeAlly.model.dispose();
    fakeAlly = null;
  };
  const actions: Record<string, () => void> = {
    launch,
    god: () => {
      testCheats.god = !testCheats.god;
      toast(testCheats.god ? 'invincible' : 'dégâts reçus normaux');
    },
    'dmg:1': () => (testCheats.dmg = 1),
    'dmg:10': () => (testCheats.dmg = 10),
    'dmg:100': () => (testCheats.dmg = 100),
    'speed:1': () => (testCheats.speed = 1),
    'speed:2': () => (testCheats.speed = 2),
    'speed:4': () => (testCheats.speed = 4),
    // --- HUD (v3.1, étape 9)
    'glitch:0': () => hudGlitch(0),
    'glitch:50': () => hudGlitch(0.5),
    'glitch:100': () => hudGlitch(1),
    'glitch:auto': () => {
      g.hud.fx.force(null);
      toast('parasites : niveau de la partie');
    },
    hurtdir: () => {
      // quatre directions autour du réticule (devant, droite, derrière, gauche), puis une en diagonale
      [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.7].forEach((a, k) => setTimeout(() => g.hud.hurt(8 + k * 4, a), k * 160));
      toast('dégâts directionnels simulés');
    },
    lowhp: () => {
      g.p.hp = Math.max(1, g.stats.maxHp * 0.22);
      g.p.shield = 0;
      toast('PV bas (22 %, bouclier à 0)');
    },
    critlow: () => {
      g.p.hp = Math.max(1, g.stats.maxHp * 0.08);
      toast('PV critiques (8 %)');
    },
    hitkinds: () => {
      (['hit', 'crit', 'kill'] as const).forEach((k, i) => setTimeout(() => g.hud.hit(k), i * 450));
    },
    mate: () => {
      if (g.hudMarks.fake.length) {
        g.hudMarks.fake = [];
        g.hud.root.querySelector('#team')?.classList.add('hidden');
        return toast('coéquipiers factices retirés');
      }
      const fx = -Math.sin(g.p.yaw);
      const fz = -Math.cos(g.p.yaw);
      const at = (d: number, side: number) => ({ x: g.p.pos.x + fx * d - fz * side, z: g.p.pos.z + fz * d + fx * side, y: g.p.pos.y });
      g.hudMarks.fake = [
        { name: 'Vesper', color: '#7dffc4', ...at(14, 4), hp: 0.8, downed: false },
        { name: 'Korr', color: '#ffb703', ...at(-9, -3), hp: 0.15, downed: true },
      ];
      toast('2 coéquipiers factices (un vivant, un à terre)');
    },
    heal: () => {
      g.p.hp = g.stats.maxHp;
      g.p.shield = g.stats.shieldMax;
      toast('PV et bouclier pleins');
    },
    map: () => {
      g.seen.fill(1);
      g.exitSeen = true;
      toast('carte révélée');
    },
    exit: () => {
      const ex = g.level!.exit;
      near(ex.x, ex.z, 3);
      toast('devant la sortie');
    },
    next: () => {
      if (g.bossAlive && g.boss) kill(g.boss);
      close();
      g.floorComplete();
    },
    nextBoss: () => {
      const run = g.run!;
      let f = run.floor + 1;
      while (!isBossFloor(f)) f++;
      run.floor = f;
      close();
      g.loadFloor();
      toast(`étage ${f} (hôte)`);
    },
    killAll: () => {
      let n = 0;
      for (const e of living()) if (e !== g.boss && !e.anchor) {
        kill(e);
        n++;
      }
      toast(`${n} ennemis éliminés`);
    },
    toBoss: () => {
      const b = g.boss;
      if (!b) return toast('pas de boss à cet étage');
      near(b.pos.x, b.pos.z, 12);
      b.alert();
      toast(b.name);
    },
    'boss:67': () => bossTo(0.65),
    'boss:34': () => bossTo(0.32),
    'boss:5': () => bossTo(0.05),
    killBoss: () => {
      if (!g.boss) return toast('pas de boss');
      for (const a of living().filter(e => e.anchor)) kill(a);
      kill(g.boss);
    },
    wave: () => {
      if (!g.signal.active) return toast('pas de signal ici (Puits seulement)');
      g.signal.t = 64 * 0.625 - 0.4;
      toast('onde dans un instant');
    },
    cables: () => {
      const a = living().filter(e => e.anchor);
      for (const e of a) kill(e);
      toast(a.length ? `${a.length} câbles coupés` : 'aucun câble (phase 3 de Sand)');
    },
    sandDown: () => {
      const s = sand();
      if (!s) return toast('Sand n\'est pas là (Puits, étage 25)');
      for (const a of living().filter(e => e.anchor)) kill(a);
      near(s.pos.x, s.pos.z, 9);
      kill(s);
      close();
    },
    preset: () => {
      const p = PRESETS.find(x => x.id === sel.preset);
      if (!p) return;
      p.apply(g.meta);
      save();
      toast(p.label);
    },
    equipOnly: () => {
      const row = equipPalier(g.meta, sel.cls, sel.zone, sel.floor === 'hub' ? 5 : Number(sel.floor), sel.spec);
      save();
      if (g.run) g.loadFloor();
      toast(`${classById(sel.cls).name} niv. ${row.level}, ${row.artifacts} artefacts`);
    },
    // v3.1, étape 6 : fin secrète
    'ant:quete': () => {
      g.meta.story.flags['antenne:quete'] = g.meta.story.flags['antenne:quete'] || Date.now();
      save();
      toast('quête de l\'antenne lancée (les pièces et les fragments apparaissent en run)');
    },
    'ant:p1': () => givePiece(1),
    'ant:p2': () => givePiece(2),
    'ant:p3': () => givePiece(3),
    'ant:frag': () => {
      g.meta.story.flags['antenne:quete'] = g.meta.story.flags['antenne:quete'] || Date.now();
      revealFragments(g.meta);
      save();
      toast('fragments relevés : 3 · 1 · 7 · 6 · 4 (à saisir à la console de l\'antenne)');
    },
    'ant:freq': () => {
      g.meta.story.flags['antenne:quete'] = g.meta.story.flags['antenne:quete'] || Date.now();
      g.meta.story.flags['antenne:freq'] = Date.now();
      revealFragments(g.meta);
      save();
      toast('fréquence réglée (l\'option « Conseil de la Charte » existe à la finale)');
    },
    ant0: () => {
      antennePreset(g.meta, 'puce');
      save();
      toast('quête de l\'antenne remise à zéro');
    },
    finSecrete: () => {
      antennePreset(g.meta, 'prete');
      sel.zone = 'puits';
      sel.floor = '25';
      sel.unlock = true;
      launch();
      toast('finale de Sand, antenne prête : abattez Sand (bouton « Sand à terre »)');
    },
    cores: () => {
      g.meta.cores += 100000;
      save();
      toast('+100 000 noyaux');
    },
    parts: () => {
      const arm = (g.meta.armory ??= emptyArmory());
      arm.owned = MOD_PARTS.map(p => p.id);
      save();
      toast('toutes les pièces d\'armes achetées (armurerie du hangar)');
    },
    samples: () => {
      g.meta.samples = (g.meta.samples ?? 0) + 200;
      save();
      toast('+200 échantillons');
    },
    implants: () => {
      const run = g.run;
      if (!run) return;
      for (const i of IMPLANTS) run.implants[i.id] = i.max;
      g.recomputeStats();
      toast('tous les implants au maximum');
    },
    // doublage (v3.1, étape 7) : distribution des voix et essai de chaque personnage
    voices: () => {
      const names = ['pell', 'varn', 'intendance', 'sand', 'cortex', 'voix', 'conseil', 'iris', 'mara', 'chantre', 'auditeur', 'Moretti'];
      const lines = names.map(n => {
        const sp = resolveSpec(n);
        return `${n} → ${sp.engine} ${sp.voice}${sp.engine === 'piper' ? ' #' + (sp.speaker ?? 0) : ''}`;
      });
      toast(`voix ${voice.mode()} · HD : ${Object.keys(hdInstalled()).join(', ') || 'aucune'}<br>${lines.join('<br>')}`);
    },
    casting: () => {
      menus.casting(() => menus.hide());
    },
    voiceTest: () => {
      const lines: [string, string][] = [
        ['intendance', tr('Cuve réinitialisée. Réplique suivante en cours d\'impression.')],
        ['pell', tr('Les câbles ! Coupe ce qui le relie à la bête, sinon tu ne l\'entameras pas !')],
        ['sand', tr('« Ces câbles étaient à lui. Maintenant ce sont mes bras. »')],
        ['varn', tr('Intrusion détectée dans l\'équipement de l\'opérateur.')],
      ];
      let k = 0;
      const next = () => {
        if (k >= lines.length) return;
        const [who, text] = lines[k++];
        toast(`${who} : ${text}`);
        voice.say(who, text, 'scene');
        const wait = () => (voice.busy() ? setTimeout(wait, 200) : setTimeout(next, 400));
        setTimeout(wait, 300);
      };
      next();
    },
    sound: () => {
      const s = audio.snapshot();
      toast(`son ${s.state} · ${s.voices} voix · ${s.sources} sources (max ${s.maxSrc}) · refusés ${s.droppedCap} · relances ${s.resumes + s.ctxResets + s.compResets + s.busResets}`);
    },
    // maniement visible des armes (v3.1) : inspecter l'arme, et un allié factice qui tire / recharge / frappe / lance
    inspect: () => g.viewModel?.inspect(),
    fakeAlly: () => {
      if (fakeAlly) return stopFakeAlly(g);
      if (!g.run) return toast('Lance d\'abord une partie');
      const model = buildAvatar(undefined, '#59d7ff', 'sentinelle', { serial: 'R-0042' });
      const yaw = g.p.yaw;
      model.root.position.set(g.p.pos.x - Math.sin(yaw) * 3.2, g.p.pos.y, g.p.pos.z - Math.cos(yaw) * 3.2);
      model.root.rotation.y = yaw;
      g.scene.add(model.root);
      fakeAlly = { model, t: 0, kind: 0, raf: 0, last: performance.now() };
      (window as unknown as { __fakeAlly?: unknown }).__fakeAlly = fakeAlly;
      setFakeWeapon();
      const loop = () => {
        const f = fakeAlly;
        if (!f) return;
        f.raf = requestAnimationFrame(loop);
        if (f.paused) return; // pilotée à la main (captures de test)
        const now = performance.now();
        const dt = Math.min(0.05, (now - f.last) / 1000);
        f.last = now;
        const before = f.t;
        f.t += dt;
        const cyc = f.t % 6;
        const was = before % 6;
        const hit = (a: number) => was < a && cyc >= a;
        if (hit(0.2) || hit(0.5) || hit(0.8) || hit(1.1)) f.model.recoil(hit(0.5) || hit(1.1) ? 1 : 0);
        if (hit(2)) f.model.reload(2);
        if (hit(4.6)) f.model.melee();
        if (hit(5.2)) f.model.cast();
        f.model.animate(dt, { speed: 0, aim: cyc < 1.6 ? 1 : 0, pitch: 0 });
      };
      fakeAlly.raf = requestAnimationFrame(loop);
    },
    fakeAllyNext: () => {
      if (!fakeAlly) return;
      fakeAlly.kind = (fakeAlly.kind + 1) % FAKE_KINDS.length;
      setFakeWeapon();
    },
    stBoss: () => music.stinger('boss'),
    stWave: () => music.stinger('wave'),
    musAuto: () => {
      music.force(null);
      toast('musique : automatique');
    },
    musState: () => toast(music.describe()),
    soundCut: () => {
      // simule une coupure : le contexte audio est suspendu ; la surveillance doit le relancer seule
      void audio.ctx?.suspend();
      toast('son suspendu : il doit revenir seul en moins de 2 s');
    },
    scene: () => playScene(sel.scene),
    skip: () => {
      if (g.cine.playing) g.cine.skip();
    },
    reset: () => {
      if (!confirm('Effacer la sauvegarde de test ? (votre vraie partie n\'est pas concernée)')) return;
      for (const k of Object.keys(localStorage)) if (k.startsWith('web-gamio:roguelite:test:')) localStorage.removeItem(k);
      location.reload();
    },
    quit: () => {
      const u = new URL(location.href);
      u.searchParams.delete('test');
      location.href = u.toString();
    },
  };

  function hudGlitch(v: number) {
    g.hud.fx.force(v);
    toast(`contamination de l'interface forcée à ${Math.round(v * 100)} %`);
  }

  function givePiece(n: 1 | 2 | 3) {
    g.meta.story.flags['antenne:quete'] = g.meta.story.flags['antenne:quete'] || Date.now();
    g.meta.story.flags[`antenne:p${n}`] = Date.now();
    save();
    toast(`pièce d'antenne ${n} donnée (montée au prochain réveil au Berceau)`);
  }

  function bossTo(r: number) {
    const b = g.boss;
    if (!b) return toast('pas de boss à cet étage');
    // Sand : les câbles de l'Auditeur ne protègent plus pendant ce saut
    b.hp = Math.max(1, b.maxHp * r);
    b.alert();
    toast(`${b.name} à ${Math.round(r * 100)} %`);
  }

  function playScene(id: string) {
    const go = () => {
      close();
      if (!g.playScene(id)) toast(`scène introuvable : ${id}`);
    };
    if (g.level && (g.state === 'playing' || g.state === 'overlay')) return go();
    // pas de niveau chargé (écran titre) : on entre au Berceau, puis on joue la scène
    leaveScreen();
    close();
    if (!g.startHub(sel.cls, sel.zone, 'switch')) return;
    const wait = window.setInterval(() => {
      if (g.cine.playing || g.state !== 'playing') return;
      window.clearInterval(wait);
      g.playScene(id);
    }, 200);
  }

  function stateText() {
    const run = g.run;
    const where = !run ? 'écran titre' : run.hub ? `Berceau (${zoneById(run.zone).name})` : `${zoneById(run.zone).name}, étage ${run.floor}`;
    const cls = run ? classById(run.classId) : null;
    const lvl = cls ? ` · ${cls.name} niv. ${g.meta.classes[cls.id].level}` : '';
    const b = g.boss && !g.boss.dead ? ` · ${g.boss.name} ${Math.round((g.boss.hp / g.boss.maxHp) * 100)} %` : '';
    const pos = run && g.level ? (() => {
      const c = worldToCell(g.p.pos.x, g.p.pos.z);
      return ` · case ${c.i},${c.j}`;
    })() : '';
    return `${esc(where)}${esc(lvl)}${esc(b)}${pos} · ${living().length} ennemis · état ${g.state}`;
  }
  function renderState() {
    const el = panel.querySelector('#tl-state');
    if (el) el.innerHTML = stateText();
  }

  function render() {
    const opt = (v: string, label: string, cur: string) => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}>${esc(label)}</option>`;
    const floors = ['hub', ...Array.from({ length: 25 }, (_, k) => String(k + 1))];
    const bossName = (z: ZoneId, f: number) => BOSSES.filter(b => b.zone === z)[f / 5 - 1]?.name ?? 'hôte';
    const floorLabel = (f: string) => (f === 'hub' ? 'Berceau (hub)' : isBossFloor(Number(f)) ? `Étage ${f} — ${bossName(sel.zone, Number(f))}` : `Étage ${f}`);
    const run = inRun();
    const on = (v: boolean) => (v ? ' on' : '');
    const dis = run ? '' : ' disabled';
    const row = palierFor(sel.zone, sel.floor === 'hub' ? 5 : Number(sel.floor));
    panel.innerHTML = `
      <h2><span>🧪 Atelier de test</span><button class="tl-x" data-a="close">✕</button></h2>
      <p class="tl-note">Sauvegarde de test séparée : votre vraie partie n'est pas touchée. F9 ouvre et ferme ce panneau.</p>
      <div class="tl-state" id="tl-state">${stateText()}</div>

      <h3>Aller directement à</h3>
      <div class="tl-row">
        <select data-k="cls">${CLASSES.map(c => opt(c.id, c.name, sel.cls)).join('')}</select>
        <select data-k="spec">${opt('0', 'Spécialisation 1', String(sel.spec))}${opt('1', 'Spécialisation 2', String(sel.spec))}</select>
      </div>
      <div class="tl-row">
        <select data-k="zone">${ZONES.map(z => opt(z.id, z.name, sel.zone)).join('')}</select>
        <select data-k="floor">${floors.map(f => opt(f, floorLabel(f), sel.floor)).join('')}</select>
      </div>
      <label><input type="checkbox" data-k="equip"${sel.equip ? ' checked' : ''}> Équipé comme au palier (niv. ${row.level}, ${row.artifacts} artefacts, implants des étages précédents)</label>
      <label><input type="checkbox" data-k="unlock"${sel.unlock ? ' checked' : ''}> Histoire avancée jusqu'à cette zone</label>
      <div class="tl-row"><button class="go" data-a="launch">▶ Lancer</button><button data-a="equipOnly">Équiper seulement</button></div>

      <h3>Pendant la partie</h3>
      <div class="tl-row">
        <button class="${on(testCheats.god)}" data-a="god">Invincible ${testCheats.god ? 'ON' : 'OFF'}</button>
        <button data-a="heal"${dis}>Soigner</button>
        <button data-a="implants"${dis}>Implants max</button>
      </div>
      <div class="tl-row">Dégâts infligés
        <button class="${on(testCheats.dmg === 1)}" data-a="dmg:1">×1</button><button class="${on(testCheats.dmg === 10)}" data-a="dmg:10">×10</button><button class="${on(testCheats.dmg === 100)}" data-a="dmg:100">×100</button>
      </div>
      <div class="tl-row">Vitesse du jeu
        <button class="${on(testCheats.speed === 1)}" data-a="speed:1">×1</button><button class="${on(testCheats.speed === 2)}" data-a="speed:2">×2</button><button class="${on(testCheats.speed === 4)}" data-a="speed:4">×4</button>
      </div>
      <div class="tl-row">
        <button data-a="map"${dis}>Révéler la carte</button>
        <button data-a="exit"${dis}>Aller à la sortie</button>
        <button data-a="next"${dis}>Étage suivant</button>
        <button data-a="nextBoss"${dis}>Étage d'hôte suivant</button>
        <button data-a="killAll"${dis}>Tuer les ennemis</button>
      </div>
      <div class="tl-row">Boss
        <button data-a="toBoss"${dis}>Y aller</button>
        <button data-a="boss:67"${dis}>Phase 2</button>
        <button data-a="boss:34"${dis}>Phase 3</button>
        <button data-a="boss:5"${dis}>5 %</button>
        <button data-a="killBoss"${dis}>Abattre</button>
      </div>
      <div class="tl-row">Puits
        <button data-a="wave"${dis}>Lancer l'onde</button>
        <button data-a="cables"${dis}>Couper les câbles</button>
        <button data-a="sandDown"${dis}>Sand à terre → le choix</button>
      </div>

      <h3>HUD</h3>
      <div class="tl-row">Contamination
        <button class="${on(g.hud.fx.forced === 0)}" data-a="glitch:0">0 %</button><button class="${on(g.hud.fx.forced === 0.5)}" data-a="glitch:50">50 %</button><button class="${on(g.hud.fx.forced === 1)}" data-a="glitch:100">100 %</button><button class="${on(g.hud.fx.forced === null)}" data-a="glitch:auto">Auto</button>
      </div>
      <div class="tl-row">
        <button data-a="hurtdir"${dis}>Dégâts directionnels</button>
        <button data-a="lowhp"${dis}>PV bas</button>
        <button data-a="critlow"${dis}>PV critiques</button>
        <button data-a="hitkinds"${dis}>Touche / crit / kill</button>
        <button class="${on(g.hudMarks.fake.length > 0)}" data-a="mate"${dis}>Coéquipiers factices</button>
      </div>

      <h3>Histoire et ressources</h3>
      <div class="tl-row"><select data-k="preset">${PRESETS.map(p => opt(p.id, p.label, sel.preset)).join('')}</select><button data-a="preset">Appliquer</button></div>
      <div class="tl-row"><button data-a="cores">+100 000 noyaux</button><button data-a="samples">+200 échantillons</button><button data-a="parts">Toutes les pièces d'armes</button></div>
      <div class="tl-row">Fin secrète
        <button data-a="ant:quete">Lancer la quête</button><button data-a="ant:p1">Pièce 1</button><button data-a="ant:p2">Pièce 2</button><button data-a="ant:p3">Pièce 3</button>
        <button data-a="ant:frag">Révéler la fréquence</button><button data-a="ant:freq">Fréquence réglée</button><button data-a="ant0">Remise à zéro</button>
        <button class="go" data-a="finSecrete">▶ Aller à la finale (tout prêt)</button>
      </div>
      <p class="tl-note">L'avancement s'applique à la sauvegarde de test ; les scènes en attente se jouent au prochain réveil au Berceau.</p>

      <h3>Son</h3>
      <div class="tl-row"><button data-a="sound">État du son</button><button data-a="soundCut">Simuler une coupure</button></div>
      <div class="tl-row"><button data-a="voices">Voix : distribution</button><button data-a="casting">Casting…</button><button data-a="voiceTest">Essayer les voix</button></div>
      <div class="tl-row">Musique
        <button data-m="0">Calme</button><button data-m="1">Tension</button><button data-m="2">Combat</button><button data-m="3">Intense</button>
        <button data-m="4:0">Boss</button><button data-m="4:1">Boss phase 2</button><button data-m="4:2">Boss phase 3</button>
        <button data-a="musAuto">Auto</button><button data-a="musState">État</button>
      </div>
      <p class="tl-note">${music.describe() || 'musique arrêtée'}</p>
      <div class="tl-row"><button data-a="stBoss">Stinger : mort de boss</button><button data-a="stWave">Stinger : fin de vague</button></div>

      <h3>Maniement</h3>
      <div class="tl-row"><button data-a="inspect"${dis}>Inspecter l'arme</button><button data-a="fakeAlly"${dis}>Allié factice ${fakeAlly ? 'ON' : 'OFF'}</button><button data-a="fakeAllyNext"${fakeAlly ? '' : ' disabled'}>Arme suivante</button></div>

      <h3>Scènes</h3>
      <div class="tl-row"><select data-k="scene">${SCENES.map(s => opt(s.id, `${s.title} (${s.id})`, sel.scene)).join('')}</select><button data-a="scene">Jouer</button><button data-a="skip"${g.cine.playing ? '' : ' disabled'}>Passer la scène en cours</button></div>

      <h3>Profil de test</h3>
      <div class="tl-row"><button data-a="reset">Effacer la sauvegarde de test</button><button data-a="quit">Quitter le mode test</button></div>`;
    panel.querySelectorAll<HTMLElement>('[data-a]').forEach(el => el.addEventListener('click', () => {
      const a = el.dataset.a!;
      if (a === 'close') return close();
      actions[a]?.();
      if (!panel.classList.contains('hidden')) render();
    }));
    panel.querySelectorAll<HTMLElement>('[data-m]').forEach(el => el.addEventListener('click', () => {
      const [l, ph] = el.dataset.m!.split(':').map(Number);
      music.force(l, ph || 0);
      toast(`musique forcée : ${['calme', 'tension', 'combat', 'intense', 'boss'][l]}${l === 4 ? ` (phase ${(ph || 0) + 1})` : ''} — appliquée à la prochaine mesure`);
      if (!panel.classList.contains('hidden')) render();
    }));
    panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-k]').forEach(el => el.addEventListener('change', () => {
      const k = el.dataset.k as keyof typeof sel;
      const v = el instanceof HTMLInputElement && el.type === 'checkbox' ? el.checked : el.value;
      (sel as Record<string, unknown>)[k] = k === 'spec' ? (Number(v) as 0 | 1) : v;
      render();
    }));
  }
}
