import type { ClassId } from '../data/classes';
import type { ZoneId } from '../data/zones';

const PREFIX = 'web-gamio:roguelite:';

export interface ClassProgress {
  level: number;
  xp: number;
  ranks: Record<string, number>;
  spec: 0 | 1 | -1;
  loadout?: 'base' | 'alt'; // arme de départ
}

export type Action = 'forward' | 'back' | 'left' | 'right' | 'jump' | 'sprint' | 'crouch' | 'reload' | 'ability' | 'grenade' | 'swap' | 'interact' | 'map' | 'pause';

export const ACTION_LABELS: Record<Action, string> = {
  forward: 'Avancer', back: 'Reculer', left: 'Gauche', right: 'Droite', jump: 'Sauter',
  sprint: 'Sprint', crouch: 'Glissade', reload: 'Recharger', ability: 'Capacité', grenade: 'Grenade', swap: 'Changer d\'arme', interact: 'Interagir', map: 'Carte', pause: 'Pause',
};

export const DEFAULT_KEYS: Record<Action, string> = {
  forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', jump: 'Space',
  sprint: 'ShiftLeft', crouch: 'KeyC', reload: 'KeyR', ability: 'KeyE', grenade: 'KeyG', swap: 'KeyQ', interact: 'KeyF', map: 'Tab', pause: 'KeyP',
};

export interface Settings {
  keys: Record<Action, string>;
  sensitivity: number;
  fov: number;
  quality: 'auto' | 'bas' | 'moyen' | 'haut';
  volume: number;
  muted: boolean;
  invertY: boolean;
  shake: number; // 0..1
  reduceFlashes: boolean;
  visibleShots: boolean;
  aimAssist: number; // 0..1, tactile
  threats: boolean;
  aimToggle: boolean; // visée à la mire : basculer au lieu de maintenir
  retro: boolean; // style PS1 : tremblement des sommets et tramage
  musicVolume: number;
  cosmetic: { weapon: string; hud: string };
}

export interface MetaSave {
  v: 1;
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
}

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
  secondary?: { id: string; level: number; ammo: number; reserve: number } | null;
  grenades?: number;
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
    classes: { sentinelle: cls(), spectre: cls(), ingenieur: cls() },
    artifacts: {},
    cores: 0,
    unlocked: ['station'],
    best: { station: 0, colonie: 0, ruche: 0 },
    bestScore: 0,
    runs: 0,
    settings: { keys: { ...DEFAULT_KEYS }, sensitivity: 1, fov: 78, quality: 'auto', volume: 0.7, muted: false, invertY: false, shake: 1, reduceFlashes: false, visibleShots: false, aimAssist: 0.65, threats: true, aimToggle: false, retro: true, musicVolume: 0.5, cosmetic: { weapon: 'classe', hud: 'classe' } },
    tutorial: {},
    codex: {},
    logs: [],
    board: [],
    achievements: {},
    lifetime: { kills: 0, challenges: 0, extractions: 0, bosses: 0 },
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

export function loadMeta(): MetaSave {
  const d = defaultMeta();
  const m = read<MetaSave>('meta');
  if (!m || m.v !== 1) return d;
  // Fusion défensive avec les valeurs par défaut
  return migrateCodex({
    ...d,
    ...m,
    classes: { ...d.classes, ...m.classes },
    best: { ...d.best, ...m.best },
    settings: { ...d.settings, ...m.settings, keys: { ...DEFAULT_KEYS, ...(m.settings?.keys ?? {}) } },
    tutorial: { ...m.tutorial },
    codex: { ...m.codex },
    logs: [...(m.logs ?? [])],
    board: [...(m.board ?? [])],
    achievements: { ...m.achievements },
    lifetime: { ...d.lifetime, ...m.lifetime },
    artifacts: { ...m.artifacts },
    unlocked: m.unlocked?.length ? m.unlocked : d.unlocked,
  });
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
  return r && r.v === 1 ? r : null;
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
    if (!raw.startsWith('NP1:')) return false;
    const bin = atob(raw.slice(4));
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const m = JSON.parse(new TextDecoder().decode(bytes)) as MetaSave;
    if (m.v !== 1 || !m.classes || !m.settings) return false;
    write('meta', m);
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
