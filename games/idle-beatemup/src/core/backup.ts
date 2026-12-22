// Export, import et effacement de la partie : toutes les clés du jeu dans un seul
// texte JSON. Rien de ce qui est importé n'est écrit sans avoir été reconstruit.

import { KEY_BEST, KEY_SAVE, SLUG, SaveError, freezeSaves, sanitizeSave, storage, type SaveData } from './save';

const GAME = `web-gamio:${SLUG}`;
const FORMAT = 1;
const KEY_ABILITIES = `${GAME}:abilities`;
const KEY_GFX = `${GAME}:gfx`;
const MAX_CHARS = 500_000;

export interface Backup {
  date: string;
  save: SaveData;
  best: number;
  abilities: { auto: boolean; cd: Record<string, number>; known: string[] } | null;
  gfx: { mode: string; step: number } | null;
}

function readJson(key: string): unknown {
  try {
    return JSON.parse(storage()?.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}

/** Texte à copier ou télécharger (la partie doit avoir été sauvegardée juste avant). */
export function exportText(save: SaveData): string {
  const cles = {
    save,
    best: Number(storage()?.getItem(KEY_BEST) ?? save.bestStage) || 0,
    abilities: readJson(KEY_ABILITIES),
    gfx: readJson(KEY_GFX),
  };
  return JSON.stringify({ jeu: GAME, format: FORMAT, date: new Date().toISOString(), cles });
}

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const ABILITY_IDS = ['feu', 'cafe', 'flambe', 'service'];

/** Lit et valide un texte importé ; lève `SaveError` avec un message affichable. */
export function parseBackup(text: string): Backup {
  const src = text.trim();
  if (!src) throw new SaveError('Rien à importer : le champ est vide.');
  if (src.length > MAX_CHARS) throw new SaveError('Texte beaucoup trop long pour une sauvegarde.');
  let data: unknown;
  try {
    data = JSON.parse(src);
  } catch {
    throw new SaveError('Texte illisible : il est sans doute tronqué ou modifié.');
  }
  if (!isObj(data) || data.jeu !== GAME) throw new SaveError('Ce n’est pas une sauvegarde de Cuisine en guerre.');
  if (data.format !== FORMAT) throw new SaveError('Format d’export inconnu (version plus récente ?).');
  const keys = data.cles;
  if (!isObj(keys)) throw new SaveError('Sauvegarde incomplète.');
  const save = sanitizeSave(keys.save, true);

  let abilities: Backup['abilities'] = null;
  if (keys.abilities != null) {
    const a = keys.abilities;
    if (!isObj(a)) throw new SaveError('Champ invalide : capacités.');
    const cd: Record<string, number> = {};
    for (const id of ABILITY_IDS) {
      const v = isObj(a.cd) ? Number(a.cd[id]) : 0;
      if (v > 0 && Number.isFinite(v)) cd[id] = v;
    }
    abilities = { auto: a.auto === true, cd, known: ABILITY_IDS.filter((id) => Array.isArray(a.known) && a.known.includes(id)) };
  }
  let gfx: Backup['gfx'] = null;
  if (isObj(keys.gfx) && ['auto', 'haute', 'moyenne', 'basse'].includes(keys.gfx.mode as string)) {
    gfx = { mode: keys.gfx.mode as string, step: Math.min(3, Math.max(0, Math.floor(Number(keys.gfx.step) || 0))) };
  }
  const date = typeof data.date === 'string' && !Number.isNaN(Date.parse(data.date)) ? new Date(data.date).toLocaleDateString('fr-FR') : 'date inconnue';
  const best = Math.max(save.bestStage, Math.min(1500, Math.floor(Number(keys.best) || 0)));
  return { date, save, best, abilities, gfx };
}

/** Écrase la partie par la sauvegarde validée. La page doit être rechargée ensuite. */
export function writeBackup(b: Backup): boolean {
  const s = storage();
  if (!s) return false;
  const next: [string, string | null][] = [
    // Pas de gains hors ligne pour le temps passé entre l'export et l'import.
    [KEY_SAVE, JSON.stringify({ ...b.save, lastSeen: Date.now() })],
    [KEY_BEST, String(b.best)],
    [KEY_ABILITIES, b.abilities && JSON.stringify(b.abilities)],
    [KEY_GFX, b.gfx && JSON.stringify(b.gfx)],
  ];
  const previous = next.map(([k]) => [k, s.getItem(k)] as const);
  const put = (k: string, v: string | null) => (v === null ? s.removeItem(k) : s.setItem(k, v));
  try {
    for (const [k, v] of next) put(k, v);
  } catch {
    // Stockage plein : on remet tout comme avant.
    for (const [k, v] of previous) {
      try {
        put(k, v);
      } catch {
        /* rien à faire de plus */
      }
    }
    return false;
  }
  freezeSaves();
  return true;
}

/** Efface la partie (le réglage de qualité, propre à l'appareil, est gardé). */
export function wipeGame(): void {
  freezeSaves();
  for (const k of [KEY_SAVE, KEY_BEST, KEY_ABILITIES]) storage()?.removeItem(k);
}
