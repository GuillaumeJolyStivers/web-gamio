import { tr } from './i18n';
import { DEFAULT_OUTFIT, LEGACY_OUTFIT, pieceById, type Outfit, type Slot } from '../data/outfits';
import type { ClassId } from '../data/classes';
import type { ZoneId } from '../data/zones';
import type { ArmorySave } from '../data/weaponMods';
import { TEST_MODE } from './features';

// mode test (« ?test ») : sauvegarde à part, la vraie partie n'est jamais lue ni écrite
const PREFIX = TEST_MODE ? 'web-gamio:roguelite:test:' : 'web-gamio:roguelite:';

export interface ClassProgress {
  level: number;
  xp: number;
  ranks: Record<string, number>;
  spec: 0 | 1 | -1;
  loadout?: 'base' | 'alt'; // arme de départ
}

export type Action = 'forward' | 'back' | 'left' | 'right' | 'jump' | 'sprint' | 'crouch' | 'reload' | 'ability' | 'grenade' | 'swap' | 'interact' | 'map' | 'light' | 'pause';

export const ACTION_LABELS: Record<Action, string> = {
  forward: tr('Avancer'), back: tr('Reculer'), left: tr('Gauche'), right: tr('Droite'), jump: tr('Sauter'),
  sprint: tr('Sprint'), crouch: tr('Glissade'), reload: tr('Recharger'), ability: tr('Capacité'), grenade: tr('Grenade'), swap: tr('Changer d\'arme'), interact: tr('Interagir'), map: tr('Carte'), light: tr('Lampe'), pause: tr('Pause'),
};

export const DEFAULT_KEYS: Record<Action, string> = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space',
  sprint: 'ShiftLeft', crouch: 'KeyC', reload: 'KeyR', ability: 'KeyE', grenade: 'KeyG', swap: 'KeyQ', interact: 'KeyF', map: 'Tab', light: 'KeyL', pause: 'KeyP',
};

/** Actions de la manette (déplacement et visée aux sticks). */
export type PadAction = 'fire' | 'aim' | 'jump' | 'sprint' | 'crouch' | 'reload' | 'ability' | 'grenade' | 'swap' | 'interact' | 'map' | 'light' | 'pause';

export const PAD_LABELS: Record<PadAction, string> = {
  fire: tr('Tirer'), aim: tr('Viser à la mire'), jump: tr('Sauter'), sprint: tr('Sprint'), crouch: tr('Glissade'), reload: tr('Recharger'),
  ability: tr('Capacité'), grenade: tr('Grenade'), swap: tr('Changer d\'arme'), interact: tr('Interagir'), map: tr('Carte'), light: tr('Lampe'), pause: tr('Pause'),
};

/** Disposition « standard » (Xbox / PlayStation) : index des boutons de la Gamepad API. */
export const DEFAULT_PAD: Record<PadAction, number> = {
  fire: 7, aim: 6, jump: 0, interact: 1, reload: 2, swap: 3, grenade: 4, ability: 5,
  map: 8, pause: 9, sprint: 10, crouch: 11, light: 12, // croix haut
};

export interface Settings {
  keys: Record<Action, string>;
  padMap: Record<PadAction, number>;
  padSens: number; // sensibilité du stick de visée
  touchLayout: Record<string, { x: number; y: number; s: number }>; // disposition tactile personnalisée
  sensitivity: number;
  fov: number;
  quality: 'auto' | 'bas' | 'moyen' | 'haut';
  /** Réglages mobiles (graphismes bas, 30 i/s) déjà appliqués une fois. */
  mobileDefaults?: boolean;
  volume: number;
  muted: boolean;
  invertY: boolean;
  shake: number; // 0..1
  reduceFlashes: boolean;
  /** Parasites de l'interface liés à la contamination (absent = activés). */
  hudGlitch?: boolean;
  visibleShots: boolean;
  aimAssist: number; // 0..1, tactile
  threats: boolean;
  aimToggle: boolean; // visée à la mire : basculer au lieu de maintenir
  retro: boolean; // tramage rétro en fin d'image (le tremblement des sommets : gfx.snap)
  musicCalm: string; // piste d'exploration choisie (« auto » = rotation par zone)
  musicCombat: string; // piste de combat choisie
  ziplines: boolean; // tyroliennes extérieures à la place de certains couloirs (station)
  /** Coopération (hôte) : le choix final du Puits se fait au vote (majorité ; égalité : l'hôte). */
  coopVote?: boolean;
  gfx: GfxSettings; // options graphiques détaillées
  flashlight: boolean; // lampe frontale allumée
  autoFire: boolean; // tactile : tir automatique quand un ennemi est sous le réticule
  touchSens: number; // tactile : sensibilité du glisser
  musicVolume: number;
  /** v3.1, étape 7 : doublage par les voix du navigateur. */
  voiceOn?: boolean;
  voiceVolume?: number;
  /** Moteur : synthèse intégrée (eSpeak + HD) ou voix du navigateur. */
  voiceMode?: 'integre' | 'navigateur';
  /** Utiliser les voix HD téléchargées. */
  voiceHd?: boolean;
  cosmetic: { weapon: string; hud: string };
}

/** Options graphiques détaillées (sous-menu « Graphismes »). */
export interface GfxSettings {
  /** Synchronisation verticale : boucle calée sur l'écran (sinon découplée). */
  vsync: boolean;
  /** Limiteur d'images par seconde (0 = illimité). */
  fpsCap: number;
  /** Échelle de la résolution de rendu (× celle du préréglage). */
  renderScale: number;
  /** Distance d'affichage (× la distance de la zone). */
  viewDistance: number;
  /** Anticrénelage : aucun, FXAA (flou léger, peu coûteux) ou multi-échantillonnage ×2, ×4, ×8. */
  aa: 'non' | 'fxaa' | 'x2' | 'x4' | 'x8';
  /** Sommets calés sur une grille d'écran (tremblement PS1) : coupé par défaut depuis la v3.3. */
  snap: boolean;
  /** Relève des ennemis lointains (forme et couleurs visibles dans l'ombre). */
  readable: boolean;
  bloom: boolean;
  bloomStrength: number;
  reflections: boolean;
  contactShadows: boolean;
  ambientOcclusion: boolean;
  lightShafts: boolean;
  grading: boolean;
  grain: boolean;
  /** Densité des particules (étincelles, débris, poussière). */
  particles: number;
  showFps: boolean;
}

export const DEFAULT_GFX: GfxSettings = {
  vsync: true, fpsCap: 0, renderScale: 1, viewDistance: 1, aa: 'x4', snap: false, readable: true, bloom: true, bloomStrength: 1,
  reflections: true, contactShadows: true, ambientOcclusion: true, lightShafts: true, grading: true, grain: true,
  particles: 1, showFps: false,
};

export interface MetaSave {
  v: 1;
  /** Version du schéma (migrations successives, jamais de remise à zéro). */
  schema?: number;
  classes: Record<ClassId, ClassProgress>;
  artifacts: Record<string, number>; // id -> niveau
  cores: number;
  unlocked: ZoneId[];
  best: Record<ZoneId, number>; // meilleur étage atteint
  bestScore: number;
  runs: number;
  settings: Settings;
  tutorial: Record<string, boolean>;
  codex: Record<string, number>; // « zone:type » -> éliminations (0 = rencontré)
  logs: string[]; // journaux de terminal lus (« zone:index »)
  board: BoardEntry[]; // classement local
  achievements: Record<string, number>; // id -> date d'obtention
  lifetime: { kills: number; challenges: number; extractions: number; bosses: number };
  /** Vestiaire : pièces achetées, tenue de chaque classe, meilleur étage par classe. */
  wardrobe?: string[];
  outfits?: Partial<Record<ClassId, Outfit>>;
  classFloors?: Partial<Record<ClassId, number>>;
  /** Avancement de l'histoire (v2.0) : drapeaux, scènes vues, échos collectés. */
  story: StoryState;
  /** v3.0 : échantillons de Dérive pour le laboratoire (recherches dans story.flags « labo:<id> »). */
  samples?: number;
  /** v3.1 : armurerie (pièces achetées, montage de chaque arme de classe). */
  armory?: ArmorySave;
}

/** Avancement narratif. Les jalons de progression (hôtes vaincus, zones) se lisent ailleurs. */
export interface StoryState {
  /** Drapeaux libres (valeur : date ou compteur). */
  flags: Record<string, number>;
  /** Scènes déjà vues (rejouables aux archives). */
  scenes: string[];
  /** Échos de la Dérive collectés. */
  echoes: string[];
}

export const emptyStory = (): StoryState => ({ flags: {}, scenes: [], echoes: [] });

export interface BoardEntry {
  zone: ZoneId;
  classId: ClassId;
  floor: number;
  score: number;
  time: number;
  kills: number;
  date: number;
  extracted?: boolean;
}

export interface RunStats {
  kills: number;
  elites: number;
  bosses: number;
  floorsCleared: number;
  damageDealt: number;
  damageTaken: number;
  shots: number;
  hits: number;
  headshots: number;
  time: number;
  cores: number;
  artifactsFound: string[];
  dmgBy?: Record<string, number>; // dégâts reçus par source
  bonusXp?: number; // objectifs secondaires, défis
  samples?: number; // v3.0 : échantillons rapportés au laboratoire
  challenges?: number;
  killedBy?: string;
}

export interface RunSave {
  v: 1;
  classId: ClassId;
  zone: ZoneId;
  floor: number;
  seed: number;
  hp: number; // fraction
  implants: Record<string, number>;
  stats: RunStats;
  looted?: number[]; // étages dont l'artefact a déjà été pris
  pacts?: string[]; // pactes de l'autel maudit
  tierClaimed?: number; // dernier palier dont le bonus a été versé
  citeSample?: boolean; // Cité : échantillon de Cortex prélevé pendant cette run
  secondary?: { id: string; level: number; ammo: number; reserve: number } | null;
  grenades?: number;
  /** v2.0 : « étage » du Berceau (hub) ; jamais sauvegardé comme run en cours. */
  hub?: boolean;
}

export function emptyRunStats(): RunStats {
  return {
    kills: 0, elites: 0, bosses: 0, floorsCleared: 0, damageDealt: 0, damageTaken: 0,
    shots: 0, hits: 0, headshots: 0, time: 0, cores: 0, artifactsFound: [],
  };
}

function defaultMeta(): MetaSave {
  const cls = (): ClassProgress => ({ level: 1, xp: 0, ranks: {}, spec: -1 });
  return {
    v: 1,
    classes: { sentinelle: cls(), spectre: cls(), ingenieur: cls(), juggernaut: cls(), commando: cls() },
    artifacts: {},
    cores: 0,
    unlocked: ['station'],
    best: { station: 0, colonie: 0, ruche: 0, cite: 0, puits: 0 },
    bestScore: 0,
    runs: 0,
    settings: { keys: { ...DEFAULT_KEYS }, padMap: { ...DEFAULT_PAD }, padSens: 1, touchLayout: {}, sensitivity: 1, fov: 78, quality: 'auto', volume: 0.7, muted: false, invertY: false, shake: 1, reduceFlashes: false, visibleShots: false, aimAssist: 0.65, threats: true, aimToggle: false, retro: true, musicCalm: 'auto', musicCombat: 'auto', ziplines: true, gfx: { ...DEFAULT_GFX }, flashlight: true, autoFire: true, touchSens: 1, musicVolume: 0.5, cosmetic: { weapon: 'classe', hud: 'classe' } },
    tutorial: {},
    codex: {},
    logs: [],
    board: [],
    achievements: {},
    lifetime: { kills: 0, challenges: 0, extractions: 0, bosses: 0 },
    story: emptyStory(),
  };
}

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* stockage indisponible : on continue sans sauvegarder */
  }
}

/** Version actuelle du schéma de sauvegarde. */
export const SAVE_SCHEMA = 3;

const isMeta = (m: unknown): m is MetaSave => !!m && typeof m === 'object' && typeof (m as MetaSave).classes === 'object';

/**
 * Chargement tolérant : la sauvegarde survit à toutes les versions du jeu.
 * Aucune sauvegarde n'est jamais écartée pour une question de version : les champs
 * manquants prennent leur valeur par défaut, les champs inconnus sont conservés, et une
 * copie de secours (meta.bak) prend le relais si la sauvegarde principale est illisible.
 */
export function loadMeta(): MetaSave {
  const d = defaultMeta();
  let m = read<MetaSave>('meta');
  if (!isMeta(m)) m = read<MetaSave>('meta.bak');
  if (!isMeta(m)) return d;
  const merged = normalizeMeta(m, d);
  write('meta.bak', merged); // copie de secours de la dernière sauvegarde lisible
  return merged;
}

const num = (v: unknown, def: number) => (typeof v === 'number' && Number.isFinite(v) ? v : def);

function normalizeMeta(m: MetaSave, d: MetaSave): MetaSave {
  const classes = { ...d.classes } as MetaSave['classes'];
  for (const id of Object.keys(m.classes ?? {}) as ClassId[]) {
    const c = m.classes[id];
    if (!c || typeof c !== 'object') continue;
    classes[id] = { ...d.classes[id], ...c, level: Math.max(1, num(c.level, 1)), xp: num(c.xp, 0), ranks: { ...(c.ranks ?? {}) } };
  }
  const st = { ...d.settings, ...(m.settings ?? {}) } as Settings;
  for (const k of Object.keys(d.settings) as (keyof Settings)[]) {
    const dv = d.settings[k];
    if (typeof dv === 'number') (st as unknown as Record<string, number>)[k] = num(st[k], dv);
    else if (typeof dv === 'boolean' && typeof st[k] !== 'boolean') (st as unknown as Record<string, unknown>)[k] = dv;
  }
  return migrate({
    ...d,
    ...m,
    v: 1,
    cores: num(m.cores, 0),
    samples: num(m.samples, 0),
    classes,
    best: { ...d.best, ...m.best },
    settings: { ...st, keys: { ...DEFAULT_KEYS, ...(m.settings?.keys ?? {}) }, padMap: { ...DEFAULT_PAD, ...(m.settings?.padMap ?? {}) }, touchLayout: { ...(m.settings?.touchLayout ?? {}) }, cosmetic: { ...d.settings.cosmetic, ...(m.settings?.cosmetic ?? {}) }, gfx: { ...DEFAULT_GFX, ...(m.settings?.gfx ?? {}) } },
    tutorial: { ...m.tutorial },
    codex: { ...m.codex },
    logs: [...(m.logs ?? [])],
    board: [...(m.board ?? [])],
    achievements: { ...m.achievements },
    lifetime: { ...d.lifetime, ...m.lifetime },
    artifacts: { ...m.artifacts },
    unlocked: m.unlocked?.length ? m.unlocked : d.unlocked,
    wardrobe: Array.isArray(m.wardrobe) ? m.wardrobe.filter(x => typeof x === 'string') : [],
    outfits: normalizeOutfits(m.outfits),
    story: normalizeStory(m.story),
    classFloors: { ...floorsFromBoard(m.board ?? []), ...(m.classFloors ?? {}) },
  });
}

/** Tenues : chaque emplacement inconnu ou absent reprend la valeur par défaut. */
function normalizeOutfits(o: MetaSave['outfits']): MetaSave['outfits'] {
  const out: MetaSave['outfits'] = {};
  for (const [cls, v] of Object.entries(o ?? {}) as [ClassId, Outfit][]) {
    const d = DEFAULT_OUTFIT(cls);
    if (!v || typeof v !== 'object') continue;
    // tenue générique jamais personnalisée (anciennes versions) : remplacée par celle de la classe
    const legacy = (Object.keys(LEGACY_OUTFIT.pieces) as Slot[]).every(s =>
      (v.pieces?.[s] === LEGACY_OUTFIT.pieces[s] || (s === 'head' && v.pieces?.[s] === 'h-none')) && v.colors?.[s] === LEGACY_OUTFIT.colors[s]);
    if (legacy && cls !== 'juggernaut') {
      out[cls] = d;
      continue;
    }
    for (const s of Object.keys(d.pieces) as Slot[]) {
      if (typeof v.pieces?.[s] === 'string' && pieceById(v.pieces[s])?.slot === s) d.pieces[s] = v.pieces[s];
      if (typeof v.colors?.[s] === 'string' && /^#[0-9a-f]{6}$/i.test(v.colors[s])) d.colors[s] = v.colors[s];
    }
    out[cls] = d;
  }
  return out;
}

/** Avancement narratif : types vérifiés, rien de perdu. */
function normalizeStory(s: Partial<StoryState> | undefined): StoryState {
  const out = emptyStory();
  if (!s || typeof s !== 'object') return out;
  for (const [k, v] of Object.entries(s.flags ?? {})) if (typeof v === 'number' && Number.isFinite(v)) out.flags[k] = v;
  out.scenes = Array.isArray(s.scenes) ? s.scenes.filter(x => typeof x === 'string') : [];
  out.echoes = Array.isArray(s.echoes) ? s.echoes.filter(x => typeof x === 'string') : [];
  return out;
}

/** Meilleur étage par classe, reconstitué depuis le classement (anciennes sauvegardes). */
function floorsFromBoard(board: BoardEntry[]) {
  const f: Partial<Record<ClassId, number>> = {};
  for (const b of board) f[b.classId] = Math.max(f[b.classId] ?? 0, b.floor);
  return f;
}

/** Migrations successives du schéma (on ne revient jamais en arrière). */
function migrate(m: MetaSave): MetaSave {
  let v = m.schema ?? 1;
  if (v < 2) {
    migrateCodex(m);
    v = 2;
  }
  if (v < 3) {
    // v2.0 : avancement narratif ; un joueur qui a déjà joué est marqué « vétéran »
    // (le Berceau pourra lui proposer un prologue raccourci)
    m.story = m.story ?? emptyStory();
    if (m.runs > 0) m.story.flags.veteran = m.story.flags.veteran ?? Date.now();
    v = 3;
  }
  m.schema = Math.max(v, SAVE_SCHEMA);
  return m;
}

/** Anciennes entrées « boss » du codex (un boss par zone) → premier hôte de chaque zone. */
function migrateCodex(m: MetaSave): MetaSave {
  const first: Record<string, string> = { station: 'iris', colonie: 'moissonneuse', ruche: 'matrone' };
  for (const [z, id] of Object.entries(first)) {
    const old = m.codex[`${z}:boss`];
    if (old === undefined) continue;
    m.codex[`boss:${id}`] = Math.max(old, m.codex[`boss:${id}`] ?? 0);
    delete m.codex[`${z}:boss`];
  }
  return m;
}

export function saveMeta(m: MetaSave) {
  write('meta', m);
  write('best', m.bestScore);
}

export function loadRun(): RunSave | null {
  const r = read<RunSave>('run');
  // run en cours : acceptée quelle que soit la version, champs manquants complétés
  if (!r || typeof r !== 'object' || !r.classId || !r.zone || typeof r.floor !== 'number') return null;
  return {
    ...r,
    v: 1,
    seed: num(r.seed, 1),
    hp: Math.min(1, Math.max(0.05, num(r.hp, 1))),
    implants: { ...(r.implants ?? {}) },
    stats: { ...emptyRunStats(), ...(r.stats ?? {}) },
  };
}

export function saveRun(r: RunSave) {
  write('run', r);
}

/** Marque l'artefact d'un étage comme récupéré dans la sauvegarde (anti-duplication). */
export function markLooted(floor: number) {
  const r = loadRun();
  if (!r) return;
  r.looted = [...(r.looted ?? []), floor];
  saveRun(r);
}

export function clearRun() {
  try {
    localStorage.removeItem(PREFIX + 'run');
  } catch {
    /* ignoré */
  }
}

/** Code de sauvegarde transférable (progression permanente uniquement). */
export function exportSave(m: MetaSave): string {
  const json = JSON.stringify(m);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return 'NP1:' + btoa(bin);
}

/** Importe un code ; renvoie false s'il est invalide. */
export function importSave(code: string): boolean {
  try {
    const raw = code.trim();
    const head = /^NP\d+:/.exec(raw);
    if (!head) return false;
    const bin = atob(raw.slice(head[0].length));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const m = JSON.parse(new TextDecoder().decode(bytes)) as MetaSave;
    if (!isMeta(m)) return false;
    write('meta', normalizeMeta(m, defaultMeta()));
    write('best', m.bestScore ?? 0);
    return true;
  } catch {
    return false;
  }
}

export function resetAll() {
  try {
    localStorage.removeItem(PREFIX + 'meta');
    localStorage.removeItem(PREFIX + 'run');
    localStorage.removeItem(PREFIX + 'best');
  } catch {
    /* ignoré */
  }
}
