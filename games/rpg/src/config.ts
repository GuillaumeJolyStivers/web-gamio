/** Constantes globales du jeu. */
export const SLUG = 'rpg';
export const STORAGE_PREFIX = `web-gamio:${SLUG}:`;

/** Taille d'une tuile du monde, en pixels internes. */
export const TILE = 32;

/** Côté court visé de la résolution interne (640×360 en paysage 16:9). */
export const BASE_SHORT = 360;

/** Pas de simulation fixe. */
export const STEP = 1 / 60;

export const DEBUG = new URLSearchParams(location.search).has('debug');
