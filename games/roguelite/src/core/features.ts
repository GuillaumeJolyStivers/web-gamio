// Drapeaux de fonctionnalités. Depuis la 2.0 (et la 3.0), tout le contenu est actif par défaut (Berceau,
// histoire, Cité, monde ouvert, Puits) ; « ?dev=… » reste accepté (tests), « ?off=hub,story… » coupe une
// fonction pour comparer avec l'ancien comportement.

/** Version affichée sur l'écran titre. */
export const GAME_VERSION = '3.2.4';

/** v3 : contenu de la v3.0 (laboratoire, Puits, finale) ; « ?off=v3 » le coupe. */
export type Feature = 'hub' | 'story' | 'cite' | 'monde' | 'v3';

const DEFAULTS: Record<Feature, boolean> = { hub: true, story: true, cite: true, monde: true, v3: true };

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

/**
 * Atelier de test (« ?test » dans l'adresse) : sauvegarde séparée (préfixe « test: », la vraie partie
 * n'est jamais touchée) et panneau de test (F9 ou bouton 🧪) pour aller directement à n'importe quel
 * contenu. Voir ui/testlab.ts.
 */
export const TEST_MODE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');

/** Réglages de l'atelier de test, lus par le combat et la boucle de jeu. Neutres hors mode test. */
export const testCheats = {
  /** Aucun dégât reçu. */
  god: false,
  /** Multiplicateur des dégâts infligés par le joueur. */
  dmg: 1,
  /** Vitesse de la simulation (1, 2, 4). */
  speed: 1,
};
