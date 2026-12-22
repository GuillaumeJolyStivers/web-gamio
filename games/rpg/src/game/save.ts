import { storage } from '../core/storage';
import { canEquip, EQUIP_SLOTS, EQUIPMENT, type EquipSlot } from '../data/equipment';
import { PASSIVES } from '../data/passives';
import { ITEMS, STATUSES } from '../data/skills';
import type { Dir } from '../gfx/characters';
import { MAPS } from '../world/maps';
import { exportFlags, type FlagVal, importFlags } from './flags';
import { newParty, party } from './party';
import { session } from './session';

/**
 * Sauvegardes : 3 emplacements manuels + 1 automatique, dans localStorage
 * (`web-gamio:rpg:save:<emplacement>`). Format JSON versionné ; au chargement,
 * tout identifiant inconnu est ignoré et les valeurs sont bornées, pour qu'une
 * sauvegarde ancienne ou abîmée ne casse jamais la partie.
 */
export const SAVE_VERSION = 1;
export type SlotId = 'auto' | '1' | '2' | '3';
export const SLOTS: SlotId[] = ['auto', '1', '2', '3'];

export interface HeroSave {
  id: string;
  level: number;
  xp: number;
  hp: number;
  mp: number;
  status: Array<[string, number]>;
  learned: string[];
  passives: string[];
  equip: Partial<Record<EquipSlot, string>>;
}

export interface SaveData {
  v: number;
  savedAt: string;
  playtime: number;
  map: string;
  x: number;
  y: number;
  facing: Dir;
  /** Nom du lieu (affichage dans la liste). */
  place: string;
  flags: Record<string, FlagVal>;
  gold: number;
  items: Array<[string, number]>;
  heroes: HeroSave[];
  /** Membres actifs du groupe (absent dans les anciennes sauvegardes : tous). */
  members?: string[];
}

export interface Position {
  map: string;
  x: number;
  y: number;
  facing: Dir;
}

const key = (slot: SlotId) => `save:${slot}`;

/** Instantané de la partie en cours. */
export function snapshot(pos: Position): SaveData {
  return {
    v: SAVE_VERSION,
    savedAt: new Date().toISOString(),
    playtime: Math.floor(session.playtime),
    map: pos.map,
    x: Math.round(pos.x),
    y: Math.round(pos.y),
    facing: pos.facing,
    place: MAPS[pos.map]?.name ?? pos.map,
    flags: exportFlags(),
    gold: party.gold,
    items: [...party.items.entries()],
    members: [...party.members],
    heroes: party.roster.map((h) => ({
      id: h.id,
      level: h.level,
      xp: h.xp,
      hp: h.hp,
      mp: h.mp,
      status: [...h.status.entries()],
      learned: [...h.learned],
      passives: [...h.passives],
      equip: { ...h.equip },
    })),
  };
}

/** Écrit une sauvegarde ; renvoie faux si le navigateur refuse (quota, mode privé…). */
export function write(slot: SlotId, data: SaveData): boolean {
  try {
    localStorage.setItem(`web-gamio:rpg:${key(slot)}`, JSON.stringify(data));
    session.lastSlot = slot;
    return true;
  } catch {
    return false;
  }
}

export function read(slot: SlotId): SaveData | null {
  const d = storage.get<SaveData | null>(key(slot), null);
  return isSave(d) ? d : null;
}

export function remove(slot: SlotId): void {
  storage.remove(key(slot));
}

/** La sauvegarde la plus récente (pour « Continuer » et après un game over). */
export function latest(): { slot: SlotId; data: SaveData } | null {
  let best: { slot: SlotId; data: SaveData } | null = null;
  for (const slot of SLOTS) {
    const data = read(slot);
    if (data && (!best || data.savedAt > best.data.savedAt)) best = { slot, data };
  }
  return best;
}

function isSave(d: unknown): d is SaveData {
  if (!d || typeof d !== 'object') return false;
  const s = d as Partial<SaveData>;
  return typeof s.v === 'number' && s.v <= SAVE_VERSION && typeof s.map === 'string' && Array.isArray(s.heroes) && Array.isArray(s.items);
}

const num = (v: unknown, lo: number, hi: number, dflt: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : dflt);

/** Remet le jeu dans l'état sauvegardé ; renvoie la position où réapparaître. */
export function apply(d: SaveData): Position {
  newParty();
  importFlags(d.flags && typeof d.flags === 'object' ? d.flags : {});
  session.playtime = num(d.playtime, 0, 1e8, 0);
  party.gold = Math.round(num(d.gold, 0, 9_999_999, 0));
  party.items.clear();
  for (const [id, n] of d.items ?? []) if ((ITEMS[id] || EQUIPMENT[id]) && n > 0) party.items.set(id, Math.min(99, Math.round(n)));
  for (const hs of d.heroes ?? []) {
    const h = party.roster.find((x) => x.id === hs.id);
    if (!h) continue;
    h.level = Math.round(num(hs.level, 1, 30, 1));
    h.xp = Math.round(num(hs.xp, 0, 1e7, 0));
    const nodes = new Set(h.tree.map((n) => n.id));
    for (const id of hs.learned ?? []) if (nodes.has(id)) h.learned.add(id);
    h.equip = {};
    for (const slot of EQUIP_SLOTS) {
      const id = hs.equip?.[slot];
      if (id && EQUIPMENT[id] && canEquip(EQUIPMENT[id], h.cls)) h.equip[slot] = id;
    }
    h.passives = (hs.passives ?? []).filter((p) => PASSIVES[p] && h.knownPassives.includes(p)).slice(0, h.passiveSlots);
    h.status = new Map((hs.status ?? []).filter(([s]) => s in STATUSES));
    h.hp = Math.round(num(hs.hp, 0, h.maxHp, h.maxHp));
    h.mp = Math.round(num(hs.mp, 0, h.maxMp, h.maxMp));
  }
  const ids = party.roster.map((h) => h.id);
  const members = Array.isArray(d.members) ? d.members.filter((m) => ids.includes(m)) : ids;
  party.members = members.length ? [...new Set(members)] : ['bram'];
  if (!party.members.includes('bram')) party.members.unshift('bram');
  // si tout le groupe était à terre (sauvegarde étrange), on relève le meneur
  if (party.heroes.every((h) => h.hp <= 0)) party.heroes[0].hp = 1;
  const map = MAPS[d.map] ? d.map : 'vieillemeche';
  const facing: Dir = ['up', 'down', 'left', 'right'].includes(d.facing) ? d.facing : 'down';
  return { map, x: num(d.x, 0, 1e5, 0), y: num(d.y, 0, 1e5, 0), facing };
}

export function formatPlaytime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return `${h} h ${String(m).padStart(2, '0')}`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// ------------------------------------------------------------ Fichier

/** Télécharge une sauvegarde au format JSON. */
export function exportToFile(d: SaveData): void {
  const blob = new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lanternes-brumeterre-${d.savedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Ouvre le sélecteur de fichier ; renvoie la sauvegarde lue, ou null. */
export function importFromFile(): Promise<SaveData | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f || f.size > 200_000) return resolve(null);
      f.text()
        .then((txt) => {
          try {
            const d = JSON.parse(txt);
            resolve(isSave(d) ? d : null);
          } catch {
            resolve(null);
          }
        })
        .catch(() => resolve(null));
    };
    input.click();
  });
}

// ------------------------------------------------------------ Records

export interface BestRecord {
  /** Meilleur temps de fin (secondes). */
  time?: number;
  /** Plus haut niveau atteint par un héros. */
  level?: number;
}

export function updateBest(): void {
  const best = storage.get<BestRecord>('best', {});
  const lv = Math.max(...party.heroes.map((h) => h.level));
  if (!best.level || lv > best.level) storage.set('best', { ...best, level: lv });
}
