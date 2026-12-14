// Drapeaux de fonctionnalités. Depuis la 2.0, tout le contenu est actif par défaut (Berceau,
// histoire, Cité, monde ouvert) ; « ?dev=… » reste accepté (tests), « ?off=hub,story… » coupe une
// fonction pour comparer avec l'ancien comportement.

/** Version affichée sur l'écran titre. */
export const GAME_VERSION = '2.0';

/** v3 : contenu de la v3.0 en chantier (laboratoire, Puits, finale), masqué hors « ?dev=v3 ». */
export type Feature = 'hub' | 'story' | 'cite' | 'monde' | 'v3';

const DEFAULTS: Record<Feature, boolean> = { hub: true, story: true, cite: true, monde: true, v3: false };

const enabled = new Set<string>(
  (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('dev') ?? '' : '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
);

const disabled = new Set<string>(
  (typeof location !== 'undefined' ? new URLSearchParams(location.search).get('off') ?? '' : '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean),
);

export function feature(f: Feature): boolean {
  if (disabled.has(f)) return false;
  return enabled.has(f) || enabled.has('all') || DEFAULTS[f];
}

/** Forçage (tests automatisés). */
export function setFeature(f: Feature, on: boolean) {
  if (on) {
    enabled.add(f);
    disabled.delete(f);
  } else {
    enabled.delete(f);
    disabled.add(f);
  }
}
