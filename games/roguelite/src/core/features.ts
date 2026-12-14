// Drapeaux de fonctionnalités : le contenu de la v2.0 (Berceau, histoire) reste masqué tant
// qu'il n'est pas prêt. Pour le tester, ajouter « ?dev=hub,story,cite,monde » à l'adresse du jeu.

export type Feature = 'hub' | 'story' | 'cite' | 'monde';

const DEFAULTS: Record<Feature, boolean> = { hub: false, story: false, cite: false, monde: false };

const enabled = new Set<string>(
  (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('dev') ?? '' : '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
);

export function feature(f: Feature): boolean {
  return enabled.has(f) || enabled.has('all') || DEFAULTS[f];
}

/** Forçage (tests automatisés). */
export function setFeature(f: Feature, on: boolean) {
  if (on) enabled.add(f);
  else enabled.delete(f);
}
