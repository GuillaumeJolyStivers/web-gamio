import { STORAGE_PREFIX } from '../config';

/** Accès localStorage préfixé `web-gamio:rpg:`, tolérant aux navigateurs qui le bloquent. */
export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(STORAGE_PREFIX + key);
      if (raw == null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch {
      /* stockage plein ou interdit : on continue sans sauvegarder */
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem(STORAGE_PREFIX + key);
    } catch {
      /* ignoré */
    }
  },
};

export interface Settings {
  muted: boolean;
  music: number; // 0..10
  sfx: number; // 0..10
  textSpeed: number; // 1 lent · 2 normal · 3 rapide
}

const DEFAULT_SETTINGS: Settings = { muted: true, music: 7, sfx: 8, textSpeed: 2 };

export const settings: Settings = { ...DEFAULT_SETTINGS, ...storage.get<Partial<Settings>>('settings', {}) };

export function saveSettings(): void {
  storage.set('settings', settings);
}
