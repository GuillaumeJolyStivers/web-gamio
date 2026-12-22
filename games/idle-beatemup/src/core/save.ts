// Sauvegarde locale versionnée. Clés préfixées web-gamio:<slug>: (CLAUDE.md).

export const SLUG = 'idle-beatemup';
const KEY_SAVE = `web-gamio:${SLUG}:save`;
const KEY_BEST = `web-gamio:${SLUG}:best`;

export const SAVE_VERSION = 1;

export interface SaveData {
  v: number;
  /** Stage le plus avancé jamais atteint (le « meilleur score » d'un idle). */
  bestStage: number;
  prestiges: number;
  /** Stage en cours et mode d'avancée (farm si false). */
  stage: number;
  autoAdvance: boolean;
  muted: boolean;
  /** Horodatage de la dernière sauvegarde (ms), pour les gains hors ligne. */
  lastSeen: number;
}

export function defaultSave(): SaveData {
  return { v: SAVE_VERSION, bestStage: 0, prestiges: 0, stage: 1, autoAdvance: true, muted: true, lastSeen: Date.now() };
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null; // stockage bloqué (navigation privée stricte, iframe…)
  }
}

export function loadSave(): SaveData {
  const raw = storage()?.getItem(KEY_SAVE);
  if (!raw) return defaultSave();
  try {
    const data = JSON.parse(raw) as Partial<SaveData>;
    return migrate(data);
  } catch {
    return defaultSave();
  }
}

/** Point d'entrée des migrations futures : on complète avec les valeurs par défaut. */
function migrate(data: Partial<SaveData>): SaveData {
  return { ...defaultSave(), ...data, v: SAVE_VERSION };
}

export function writeSave(data: SaveData): void {
  data.lastSeen = Date.now();
  const s = storage();
  if (!s) return;
  try {
    s.setItem(KEY_SAVE, JSON.stringify(data));
    const best = Number(s.getItem(KEY_BEST) ?? 0);
    if (data.bestStage > best) s.setItem(KEY_BEST, String(data.bestStage));
  } catch {
    /* quota plein : on ignore, la partie continue */
  }
}
