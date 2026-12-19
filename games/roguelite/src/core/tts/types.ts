// Synthèse vocale intégrée (v3.1) : types communs aux moteurs (voir core/tts/engine.ts).

export type EngineId = 'espeak' | 'piper' | 'kokoro';

/** Effets appliqués au son de la voix (Web Audio, bus « voix »), chacun de 0 à 1. */
export interface VoiceFx {
  /** Radio : bande étroite, saturation, souffle. */
  radio?: number;
  /** Métal : filtre en peigne (voix dans un casque ou une coque). */
  metal?: number;
  /** Robot : modulation en anneau. */
  robot?: number;
  /** Écho : retard répété. */
  echo?: number;
  /** Réverbération : grande salle. */
  reverb?: number;
  /** Grave : renforce le bas (voix massive). */
  bass?: number;
}

export interface VoiceSpec {
  engine: EngineId;
  /**
   * eSpeak : variante (m1…m7, f1…f5, croak, whisper, whisperf, klatt…).
   * Piper : identifiant du modèle (ex. fr_FR-mls-medium).
   * Kokoro : voix (ex. am_michael) ou mélange « af_heart:0.6+am_adam:0.4 ».
   */
  voice: string;
  /** Piper : numéro de locuteur dans un modèle multi-voix. */
  speaker?: number;
  /** Débit (1 = normal). */
  rate?: number;
  /** Hauteur en demi-tons (−12…+12). */
  pitch?: number;
  /** Piper : expressivité (0 = monocorde, 1 = normal, 1.5 = très varié). */
  expr?: number;
  /** Jeu d'acteur (0 = monocorde, 1 = normal, 2 = théâtral) : variation par phrase, voir acting.ts. */
  acting?: number;
  fx?: VoiceFx;
}

/** Fiche d'un personnage : une voix de base (eSpeak, toujours disponible) et des voix HD par langue. */
export interface CastEntry {
  /** Libellé affiché dans le casting. */
  label: string;
  base: VoiceSpec;
  hd?: Partial<Record<string, VoiceSpec>>;
}
