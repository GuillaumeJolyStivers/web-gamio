import type { MetaSave } from '../core/save';

// Laboratoire de rétro-ingénierie (v3.0, étape 2). Pell étudie le Cortex-Archiviste ramené de la
// Cité. Les recherches se paient en échantillons de Dérive (élites et hôtes de la Cité, puis du
// Puits) et s'enchaînent dans trois branches. Achetées : drapeaux « labo:<id> » de meta.story.flags.

export type LaboBranch = 'signal' | 'quarantaine' | 'lecture';

export interface Research {
  id: string;
  branch: LaboBranch;
  rank: 1 | 2 | 3 | 4;
  name: string;
  desc: string;
  cost: number;
  /** Effet encore inactif (il s'appliquera dans le Puits, étape 3). */
  later?: boolean;
}

export const BRANCHES: { id: LaboBranch; name: string; color: string; desc: string }[] = [
  { id: 'signal', name: 'Contre-signal', color: '#b8a0ff', desc: 'Comprendre les 64 impulsions pour s\'en protéger.' },
  { id: 'quarantaine', name: 'Quarantaine', color: '#7dffc4', desc: 'Faire reculer la Dérive qui a gagné le Berceau.' },
  { id: 'lecture', name: 'Lecture', color: '#ffc27a', desc: 'Lire ce que le Cortex a archivé.' },
];

export const RESEARCH: Research[] = [
  { id: 'metronome', branch: 'signal', rank: 1, cost: 20, name: 'Métronome', desc: 'Affiche le rythme du signal : l\'onde suivante est annoncée à l\'écran.', later: true },
  { id: 'phase', branch: 'signal', rank: 2, cost: 45, name: 'Écran de phase', desc: 'Votre bouclier tient pendant l\'onde du signal.', later: true },
  { id: 'contre', branch: 'signal', rank: 3, cost: 80, name: 'Grenade de contre-signal', desc: 'Une grenade qui étourdit les Lus et coupe leurs liens au signal.', later: true },
  { id: 'accord', branch: 'signal', rank: 4, cost: 130, name: 'Accord', desc: 'Accorde l\'équipement sur la berceuse du Chantre : Sand ne peut plus pirater vos armes.', later: true },
  { id: 'filtres', branch: 'quarantaine', rank: 1, cost: 20, name: 'Filtres de grille', desc: 'Les messages ne sont plus altérés ; la contamination du Berceau recule d\'un stade.' },
  { id: 'purge', branch: 'quarantaine', rank: 2, cost: 45, name: 'Purge des conduits', desc: 'Le givre organique recule des grilles ; la contamination recule encore.' },
  { id: 'silence', branch: 'quarantaine', rank: 3, cost: 80, name: 'Silence', desc: 'Les échos cessent d\'apparaître dans le Berceau.' },
  { id: 'confinement', branch: 'quarantaine', rank: 4, cost: 130, name: 'Confinement total', desc: 'Le Berceau est sain. Et la Dérive ne pourra plus remonter par la cuve. Au fond du puits : un câble de l\'Auditeur en moins.' },
  { id: 'fragments', branch: 'lecture', rank: 1, cost: 20, name: 'Décodeur de fragments', desc: 'Le Cortex livre ses premières fiches. Codex : « Le porteur NX-7 ».' },
  { id: 'index', branch: 'lecture', rank: 2, cost: 45, name: 'Index Sand', desc: 'Une voix humaine dans le signal. Codex : « La laisse ».' },
  { id: 'correlation', branch: 'lecture', rank: 3, cost: 80, name: 'Corrélation', desc: 'Les ordres du siège recoupés avec le catalogue. Codex : « Le marché ».' },
  { id: 'lecture', branch: 'lecture', rank: 4, cost: 130, name: 'Lecture complète', desc: 'Tout ce que le Cortex sait de Sand et de la Corporation. Codex : « La directive ». Au fond du puits : vous savez où frapper (Sand encaisse +25 %).' },
];

export const laboFlag = (id: string) => `labo:${id}`;
export const hasResearch = (meta: MetaSave, id: string) => !!meta.story.flags[laboFlag(id)];
export const researchCount = (meta: MetaSave) => RESEARCH.filter(r => hasResearch(meta, r.id)).length;

/** Le laboratoire ouvre quand l'Archiviste a été ramené (mission de la Cité). */
export const laboOpen = (meta: MetaSave) => !!meta.story.flags['cite:archiviste'];

export type ResearchState = 'done' | 'buyable' | 'poor' | 'locked';

export function researchState(meta: MetaSave, r: Research): ResearchState {
  if (hasResearch(meta, r.id)) return 'done';
  const prev = RESEARCH.find(x => x.branch === r.branch && x.rank === r.rank - 1);
  if (prev && !hasResearch(meta, prev.id)) return 'locked';
  return (meta.samples ?? 0) >= r.cost ? 'buyable' : 'poor';
}

export function buyResearch(meta: MetaSave, r: Research): boolean {
  if (researchState(meta, r) !== 'buyable') return false;
  meta.samples = (meta.samples ?? 0) - r.cost;
  meta.story.flags[laboFlag(r.id)] = Date.now();
  return true;
}

/** Recul de la contamination du Berceau : un stade par recherche de quarantaine, tout au confinement. */
export function quarantineRelief(meta: MetaSave): number {
  if (hasResearch(meta, 'confinement')) return 3;
  return ['filtres', 'purge', 'silence'].filter(id => hasResearch(meta, id)).length;
}

/** Séances de Pell avec le Cortex : première recherche, moitié des recherches, lecture complète. */
export function dueSeance(meta: MetaSave): string | null {
  const seen = meta.story.scenes;
  const n = researchCount(meta);
  if (n >= 1 && !seen.includes('labo:seance1')) return 'labo:seance1';
  if (n >= 6 && !seen.includes('labo:seance2')) return 'labo:seance2';
  if (hasResearch(meta, 'lecture') && !seen.includes('labo:seance3')) return 'labo:seance3';
  return null;
}
