import { tr } from '../core/i18n';
import type { MetaSave, RunStats } from '../core/save';
import type { ZoneId } from './zones';
import { ARTIFACTS, activeSets } from './artifacts';

// Succès : vérifiés en fin de run. Chacun rapporte de l'XP (classe jouée) et certains
// débloquent une couleur cosmétique.

export interface RunSummary {
  zone: ZoneId;
  floor: number;
  outcome: 'mort' | 'abandon' | 'extraction';
  stats: RunStats;
  pacts: number;
  classId?: string;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  xp: number;
  cosmetic?: string;
  check: (meta: MetaSave, run: RunSummary) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'etage5', name: 'Premier palier', desc: 'Atteindre l\'étage 5', xp: 300, cosmetic: 'cyan', check: (_, r) => r.floor >= 5 },
  { id: 'gardien', name: 'Briseur de gardien', desc: 'Vaincre un gardien de palier (étage 10)', xp: 800, cosmetic: 'or', check: (_, r) => r.floor >= 10 && r.stats.bosses >= 2 },
  { id: 'etage20', name: 'Profondeurs', desc: 'Atteindre l\'étage 20', xp: 2000, cosmetic: 'blanc', check: (_, r) => r.floor >= 20 },
  { id: 'colonie', name: 'Pionnier', desc: 'Débloquer la Colonie Aube-Grise', xp: 400, cosmetic: 'orange', check: m => m.unlocked.includes('colonie') },
  { id: 'ruche', name: 'Ruche ouverte', desc: 'Débloquer la Ruche Sous-Crustale', xp: 800, cosmetic: 'vert', check: m => m.unlocked.includes('ruche') },
  { id: 'ruche10', name: 'Cœur de la Ruche', desc: 'Atteindre l\'étage 10 dans la Ruche', xp: 2500, cosmetic: 'violet', check: (_, r) => r.zone === 'ruche' && r.floor >= 10 },
  { id: 'cite', name: 'Derrière le mur', desc: 'Débloquer la Cité Close', xp: 1500, cosmetic: 'ivoire', check: m => m.unlocked.includes('cite') },
  { id: 'cite15', name: 'Archiviste', desc: 'Extraire le Cortex-Archiviste vivant (étage 15 de la Cité)', xp: 4000, cosmetic: 'glacier', check: (_, r) => r.zone === 'cite' && r.floor >= 16 },
  { id: 'boucher', name: 'Boucher', desc: '150 éliminations en une run', xp: 600, cosmetic: 'rouge', check: (_, r) => r.stats.kills >= 150 },
  { id: 'tireur', name: 'Œil de lynx', desc: '40 tirs à la tête en une run', xp: 500, cosmetic: 'rose', check: (_, r) => r.stats.headshots >= 40 },
  { id: 'extraction', name: 'Retour au bercail', desc: 'Réussir une extraction', xp: 300, check: (_, r) => r.outcome === 'extraction' },
  { id: 'pactes', name: 'Âme vendue', desc: 'Sceller 3 pactes en une run', xp: 700, cosmetic: 'sang', check: (_, r) => r.pacts >= 3 },
  { id: 'defis', name: 'Gladiateur', desc: 'Réussir 5 défis (cumulés)', xp: 600, check: m => (m.lifetime?.challenges ?? 0) >= 5 },
  { id: 'collection', name: 'Collectionneur', desc: 'Posséder 10 artefacts', xp: 800, check: m => Object.keys(m.artifacts).length >= 10 },
  { id: 'collection2', name: 'Conservateur', desc: tr('Posséder les {n} artefacts', { n: ARTIFACTS.length }), xp: 3000, cosmetic: 'prisme', check: m => Object.keys(m.artifacts).length >= ARTIFACTS.length },
  { id: 'ensemble', name: 'Panoplie', desc: 'Activer un ensemble d\'artefacts', xp: 500, check: m => activeSets(m.artifacts).length > 0 },
  { id: 'niveau20', name: 'Vétéran', desc: 'Une classe au niveau 20', xp: 1000, check: m => Object.values(m.classes).some(c => c.level >= 20) },
  { id: 'polyvalent', name: 'Polyvalent', desc: 'Sentinelle, Spectre et Ingénieur au niveau 10', xp: 1500, cosmetic: 'glace', check: m => (['sentinelle', 'spectre', 'ingenieur'] as const).every(c => (m.classes[c]?.level ?? 1) >= 10) },
  { id: 'akimbo', name: 'Deux mains, zéro pause', desc: '100 éliminations en une run avec le Commando', xp: 600, check: (_, r) => r.classId === 'commando' && r.stats.kills >= 100 },
  { id: 'radio', name: 'Radio pirate', desc: 'Trouver la fréquence du Conseil de la Charte et monter l\'antenne du Berceau', xp: 1500, check: m => !!m.story?.flags?.['antenne:freq'] },
  { id: 'charte', name: 'Le Conseil entend', desc: 'Appeler le Conseil de la Charte depuis le fond du Puits (fin secrète)', xp: 5000, cosmetic: 'charte', check: m => !!m.story?.flags?.['fin:secrete'] },
  { id: 'hecatombe', name: 'Hécatombe', desc: '2 000 éliminations cumulées', xp: 1500, check: m => (m.lifetime?.kills ?? 0) >= 2000 },
];

export interface CosmeticColor {
  id: string;
  name: string;
  color: string; // 'prisme' = couleur animée
}

export const COSMETICS: CosmeticColor[] = [
  { id: 'classe', name: 'Couleur de classe', color: '' },
  { id: 'cyan', name: 'Cyan orbital', color: '#25d8ff' },
  { id: 'or', name: 'Or de gardien', color: '#ffd400' },
  { id: 'orange', name: 'Rouille', color: '#ff8a3d' },
  { id: 'vert', name: 'Bioluminescence', color: '#39ff9f' },
  { id: 'violet', name: 'Matrone', color: '#b44dff' },
  { id: 'rouge', name: 'Carnage', color: '#ff3355' },
  { id: 'rose', name: 'Néon rose', color: '#ff4fd8' },
  { id: 'sang', name: 'Pacte', color: '#d00040' },
  { id: 'glace', name: 'Glace', color: '#bff4ff' },
  { id: 'ivoire', name: 'Ivoire bâtisseur', color: '#f0e4c8' },
  { id: 'glacier', name: 'Bleu glacier', color: '#8fc6ff' },
  { id: 'blanc', name: 'Lumière blanche', color: '#f4f8ff' },
  { id: 'charte', name: 'Fréquence de la Charte', color: '#7dffd0' },
  { id: 'prisme', name: 'Prisme', color: 'prisme' },
];

/** La couleur est-elle débloquée ? */
export function cosmeticUnlocked(meta: MetaSave, id: string): boolean {
  if (id === 'classe') return true;
  const ach = ACHIEVEMENTS.find(a => a.cosmetic === id);
  return !!ach && !!meta.achievements?.[ach.id];
}

/** Vérifie les succès en fin de run ; renvoie ceux nouvellement obtenus. */
export function checkAchievements(meta: MetaSave, run: RunSummary): AchievementDef[] {
  meta.achievements = meta.achievements ?? {};
  const out: AchievementDef[] = [];
  for (const a of ACHIEVEMENTS) {
    if (meta.achievements[a.id]) continue;
    if (a.check(meta, run)) {
      meta.achievements[a.id] = Date.now();
      out.push(a);
    }
  }
  return out;
}
