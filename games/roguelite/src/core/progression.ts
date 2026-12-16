import { BASE_SPEED_MULT, baseStats, finalizeStats, type Stats } from './stats';
import { tr } from './i18n';
import { classById, xpForLevel, MAX_CLASS_LEVEL, POINTS_PER_LEVEL, SPEC_LEVEL, type ClassId, type SkillNode } from '../data/classes';
import { ARTIFACTS, activeSets } from '../data/artifacts';
import { implantById } from '../data/implants';
import type { MetaSave, RunStats } from './save';
import { ZONES, zoneById, type ZoneId } from '../data/zones';
import { ZONE_FLOORS, zoneDoneFlag } from '../data/passages';

export function computeStats(meta: MetaSave, classId: ClassId, implants: Record<string, number> = {}): Stats {
  const s = baseStats();
  const cls = classById(classId);
  cls.base(s);
  s.moveSpeed *= BASE_SPEED_MULT;
  const prog = meta.classes[classId];
  for (const node of cls.tree) {
    const r = prog.ranks[node.id] ?? 0;
    if (!r) continue;
    if (node.spec !== undefined && node.spec !== prog.spec) continue;
    node.apply(s, r);
  }
  for (const a of ARTIFACTS) {
    const lvl = meta.artifacts[a.id] ?? 0;
    if (lvl > 0) a.apply(s, lvl);
  }
  for (const set of activeSets(meta.artifacts)) set.apply(s);
  for (const [id, n] of Object.entries(implants)) {
    const imp = implantById(id);
    if (imp && n > 0) imp.apply(s, n);
  }
  return finalizeStats(s);
}

/**
 * Règle de progression (2.0) : chaque zone, sauf la première, ne s'ouvre qu'une fois les 25 étages
 * de la précédente terminés. Les anciennes sauvegardes avaient débloqué des zones en battant le boss
 * de l'étage 5 : elles sont refermées, sauf si le classement prouve que la zone précédente a été
 * terminée (run arrivée au-delà de l'étage 25, ou extraite à l'étage 25), ce qui pose le drapeau.
 * Renvoie les zones refermées.
 */
export function enforceZoneRule(meta: MetaSave): ZoneId[] {
  const flags = meta.story.flags;
  for (const b of meta.board ?? [])
    if (b.floor > ZONE_FLOORS || (b.floor === ZONE_FLOORS && b.extracted)) flags[zoneDoneFlag(b.zone)] = flags[zoneDoneFlag(b.zone)] || b.date || 1;
  const open: ZoneId[] = [ZONES[0].id];
  for (let k = 1; k < ZONES.length; k++) {
    if (!flags[zoneDoneFlag(ZONES[k - 1].id)]) break;
    open.push(ZONES[k].id);
  }
  const closed = meta.unlocked.filter(z => !open.includes(z));
  meta.unlocked = open;
  return closed;
}

export function spentPoints(meta: MetaSave, classId: ClassId): number {
  const cls = classById(classId);
  const prog = meta.classes[classId];
  let n = 0;
  for (const node of cls.tree) n += (prog.ranks[node.id] ?? 0) * node.cost;
  return n;
}

export function totalPoints(meta: MetaSave, classId: ClassId): number {
  return (meta.classes[classId].level - 1) * POINTS_PER_LEVEL;
}

export function availablePoints(meta: MetaSave, classId: ClassId): number {
  return totalPoints(meta, classId) - spentPoints(meta, classId);
}

export type NodeState = 'maxed' | 'buyable' | 'locked' | 'nopoints' | 'otherspec' | 'nospec' | 'level';

export function nodeState(meta: MetaSave, classId: ClassId, node: SkillNode): NodeState {
  const prog = meta.classes[classId];
  const r = prog.ranks[node.id] ?? 0;
  if (r >= node.maxRank) return 'maxed';
  if (node.spec !== undefined) {
    if (prog.level < SPEC_LEVEL || prog.spec === -1) return 'nospec';
    if (prog.spec !== node.spec) return 'otherspec';
  }
  if (node.minLevel && prog.level < node.minLevel) return 'level';
  const reqOk = node.requires.length === 0 || node.requires.some(id => (prog.ranks[id] ?? 0) > 0);
  if (!reqOk) return 'locked';
  if (availablePoints(meta, classId) < node.cost) return 'nopoints';
  return 'buyable';
}

export function buyNode(meta: MetaSave, classId: ClassId, node: SkillNode): boolean {
  if (nodeState(meta, classId, node) !== 'buyable') return false;
  const prog = meta.classes[classId];
  prog.ranks[node.id] = (prog.ranks[node.id] ?? 0) + 1;
  return true;
}

export function resetTree(meta: MetaSave, classId: ClassId) {
  meta.classes[classId].ranks = {};
}

/**
 * Sauvegardes antérieures à la hausse des prix (v1.x → 2.0) : une classe qui a dépensé plus de
 * points qu'elle n'en possède voit son arbre racheté aux nouveaux prix, rang par rang dans l'ordre
 * de l'arbre, tant que le budget le permet ; le reste est remboursé. Renvoie, par classe concernée,
 * les rangs conservés et les rangs remboursés.
 */
export function refundOverspent(meta: MetaSave): { id: ClassId; kept: number; refunded: number }[] {
  const out: { id: ClassId; kept: number; refunded: number }[] = [];
  for (const id of Object.keys(meta.classes) as ClassId[]) {
    const cls = classById(id);
    if (!cls) continue;
    if (availablePoints(meta, id) >= 0) continue;
    const old = { ...meta.classes[id].ranks };
    const total = Object.values(old).reduce((a, b) => a + b, 0);
    resetTree(meta, id);
    // rachat : passes successives (les prérequis d'abord), sans dépasser les anciens rangs
    for (let changed = true; changed; ) {
      changed = false;
      for (const node of cls.tree) {
        const prog = meta.classes[id];
        if ((prog.ranks[node.id] ?? 0) < (old[node.id] ?? 0) && buyNode(meta, id, node)) changed = true;
      }
    }
    const kept = Object.values(meta.classes[id].ranks).reduce((a, b) => a + b, 0);
    out.push({ id, kept, refunded: total - kept });
  }
  return out;
}

export interface XpBreakdown {
  lines: { label: string; value: number }[];
  total: number;
  mult: number;
}

export function computeRunXp(stats: RunStats, zone: ZoneId, xpGain: number, outcome: 'mort' | 'abandon' | 'extraction'): XpBreakdown {
  const z = zoneById(zone);
  const acc = stats.shots > 0 ? stats.hits / stats.shots : 0;
  const lines = [
    { label: tr('Éliminations ({n})', { n: stats.kills }), value: stats.kills * 5 },
    { label: tr('Élites ({n})', { n: stats.elites }), value: stats.elites * 20 },
    { label: tr('Boss ({n})', { n: stats.bosses }), value: stats.bosses * 220 },
    { label: tr('Étages franchis ({n})', { n: stats.floorsCleared }), value: stats.floorsCleared * 60 },
    { label: tr('Dégâts infligés ({n})', { n: Math.round(stats.damageDealt) }), value: Math.round(stats.damageDealt / 80) },
    { label: tr('Tirs à la tête ({n})', { n: stats.headshots }), value: stats.headshots * 2 },
    { label: tr('Précision ({n} %)', { n: Math.round(acc * 100) }), value: Math.round(acc * 100) },
    { label: tr('Temps de survie ({t})', { t: formatTime(stats.time) }), value: Math.round(stats.time / 10) },
    { label: tr('Objectifs, défis et événements'), value: Math.round(stats.bonusXp ?? 0) },
  ];
  const base = lines.reduce((a, l) => a + l.value, 0);
  // bonus de profondeur : plus on descend, plus chaque action rapporte
  const depth = 1 + 0.05 * stats.floorsCleared;
  let mult = z.xpMult * xpGain * depth;
  if (outcome === 'abandon') mult *= 0.85;
  if (outcome === 'extraction') mult *= 1 + extractionBonus(stats.bosses);
  return { lines, total: Math.round(base * mult), mult };
}

/** Bonus d'XP d'une extraction volontaire après un boss : +30 %, puis +10 % par boss supplémentaire (max +80 %). */
export function extractionBonus(bosses: number): number {
  return Math.min(0.8, 0.3 + 0.1 * Math.max(0, bosses - 1));
}

export function grantXp(meta: MetaSave, classId: ClassId, xp: number): number {
  const prog = meta.classes[classId];
  let levels = 0;
  prog.xp += xp;
  while (prog.level < MAX_CLASS_LEVEL && prog.xp >= xpForLevel(prog.level)) {
    prog.xp -= xpForLevel(prog.level);
    prog.level++;
    levels++;
  }
  if (prog.level >= MAX_CLASS_LEVEL) prog.xp = 0;
  return levels;
}

export function formatTime(t: number): string {
  const s = Math.floor(t);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function runScore(stats: RunStats, zone: ZoneId): number {
  const z = zoneById(zone);
  return Math.round((stats.kills * 10 + stats.elites * 40 + stats.bosses * 500 + stats.floorsCleared * 150) * z.xpMult);
}
