import type { MetaSave } from '../core/save';
import { feature } from '../core/features';
import { quarantineRelief } from '../data/labo';

// Contamination progressive du Berceau (v2.0, étape 6) : la Dérive est montée à bord.
//   1 — après la Colonie : néons qui grésillent, messages altérés ;
//   2 — après la Ruche : givre organique dans les grilles, une cuve condamnée ;
//   3 — après l'entrée dans la Cité : des échos apparaissent dans le Berceau même.

export function contaminationStage(meta: MetaSave): 0 | 1 | 2 | 3 {
  // v3.0 : les recherches de quarantaine du laboratoire font reculer la contamination
  const relief = feature('v3') ? quarantineRelief(meta) : 0;
  // fin « Le bien commun » : Sand et l'Auditeur meurent ensemble (trop liés) ; la Dérive perd son maître, le Berceau guérit
  if (feature('v3') && meta.story.flags['fin:bien']) return 0;
  return Math.max(0, rawStage(meta) - relief) as 0 | 1 | 2 | 3;
}

function rawStage(meta: MetaSave): 0 | 1 | 2 | 3 {
  if (meta.story.flags['cite:visite']) return 3;
  if (meta.unlocked.includes('cite') || meta.story.flags['zone:ruche:fin']) return 2;
  if (meta.unlocked.includes('ruche') || meta.story.flags['zone:colonie:fin']) return 1;
  return 0;
}

/** Message altéré : quelques caractères remplacés par du bruit (plus fréquent avec la contamination). */
export function corrupt(text: string, stage: number, rnd = Math.random): string {
  if (stage < 1) return text;
  const p = 0.03 + 0.03 * stage;
  return [...text].map(c => (c !== ' ' && rnd() < p ? '▒░▓'[Math.floor(rnd() * 3)] : c)).join('');
}
