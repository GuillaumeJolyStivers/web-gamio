// Réglages graphiques : types, préréglages et lecture du stockage. Aucune dépendance
// à Babylon : ce fichier sert aussi à la sauvegarde (core/backup.ts) et aux modèles
// (render/matiere.ts).

export const KEY_GFX = 'web-gamio:idle-beatemup:gfx';

export type QualityMode = 'auto' | 'haute' | 'moyenne' | 'basse' | 'ultra' | 'perso';
const MODES: QualityMode[] = ['auto', 'basse', 'moyenne', 'haute', 'ultra', 'perso'];

export type Lissage = 'aucun' | 'fxaa' | 'msaa2' | 'msaa4' | 'msaa8';
export type Ombres = 'aucune' | 'douces' | 'portees';
export type Detail = 'haut' | 'bas';

/** Réglages fins, enregistrés seulement en « Personnalisé ». */
export interface Reglages {
  aa: Lissage;
  /** Échelle de rendu : 1 = la résolution de l'écran. */
  echelle: number;
  ombres: Ombres;
  halo: boolean;
  nettete: boolean;
  etalonnage: boolean;
  vignette: boolean;
  vapeur: boolean;
  detail: Detail;
  aniso: 1 | 4 | 8;
}

export type Limite = 0 | 30 | 60;
export type Compteur = 'aucun' | 'fps' | 'detail';

/** Confort : indépendant des préréglages. */
export interface Confort {
  /** Secousses de caméra, en pour cent. */
  secousses: number;
  limite: Limite;
  compteur: Compteur;
}

export const CONFORT_DEFAUT: Confort = { secousses: 100, limite: 0, compteur: 'aucun' };

export const ECHELLE_MIN = 0.5;
export const ECHELLE_MAX = 2;

export interface Stocke {
  mode: QualityMode;
  /** Palier du mode automatique (0 à 3). */
  step: number;
  reglages: Reglages | null;
  confort: Confort;
}

const obj = (x: unknown): Record<string, unknown> => (typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
const parmi = <T>(v: unknown, liste: readonly T[], sinon: T): T => (liste.includes(v as T) ? (v as T) : sinon);
const vrai = (v: unknown, sinon: boolean): boolean => (typeof v === 'boolean' ? v : sinon);
const nombre = (v: unknown, min: number, max: number, sinon: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : sinon;

/** Reconstruit un contenu valide, y compris depuis l'ancien format {mode, step}. */
export function valider(brut: unknown): Stocke {
  const d = obj(brut);
  let mode = parmi(d.mode, MODES, 'auto');
  const step = Number.isInteger(d.step) ? Math.min(3, Math.max(0, d.step as number)) : 0;
  let reglages: Reglages | null = null;
  if (mode === 'perso') {
    if (d.reglages === undefined) mode = 'auto';
    else {
      const r = obj(d.reglages);
      reglages = {
        aa: parmi<Lissage>(r.aa, ['aucun', 'fxaa', 'msaa2', 'msaa4', 'msaa8'], 'msaa4'),
        // Plancher sous 50 % : un préréglage figé sur un écran très dense.
        echelle: nombre(r.echelle, 0.2, ECHELLE_MAX, 1),
        ombres: parmi<Ombres>(r.ombres, ['aucune', 'douces', 'portees'], 'douces'),
        halo: vrai(r.halo, false),
        nettete: vrai(r.nettete, false),
        etalonnage: vrai(r.etalonnage, false),
        vignette: vrai(r.vignette, true),
        vapeur: vrai(r.vapeur, true),
        detail: parmi<Detail>(r.detail, ['haut', 'bas'], 'haut'),
        aniso: parmi<Reglages['aniso']>(r.aniso, [1, 4, 8], 8),
      };
    }
  }
  const c = obj(d.confort);
  return {
    mode,
    step,
    reglages,
    confort: {
      secousses: Math.round(nombre(c.secousses, 0, 100, 100)),
      limite: parmi<Limite>(c.limite, [0, 30, 60], 0),
      compteur: parmi<Compteur>(c.compteur, ['aucun', 'fps', 'detail'], 'aucun'),
    },
  };
}

export function lire(): Stocke {
  try {
    return valider(JSON.parse(localStorage.getItem(KEY_GFX) ?? '{}'));
  } catch {
    return valider(null);
  }
}

/** Modèles et décor allégés ? */
export function detailBas(d: Stocke): boolean {
  if (d.mode === 'perso') return d.reglages?.detail === 'bas';
  return d.mode === 'basse' || (d.mode === 'auto' && d.step === 3);
}
