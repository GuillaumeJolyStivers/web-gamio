// Distribution des voix (v3.1) : une fiche par personnage.
//
// - base : eSpeak (inclus dans le jeu, toutes les langues, hors ligne), réglé et filtré par personnage.
// - hd[langue] : voix neuronale téléchargée à la demande (options › Doublage) : Kokoro (anglais surtout,
//   aussi fr/es/it/pt) ou Piper (modèles multi-voix : un téléchargement, des dizaines de locuteurs).
// Locuteurs Piper de l'allemand choisis d'après un balayage des 236 locuteurs de de_DE-mls : hauteur (F0
// médiane), débit, bruit de fond et intelligibilité vérifiée par reconnaissance vocale (tools/voix-scan.md).
// Français : fr_FR-upmc (2 voix nettes, Jessica = 0 et Pierre = 1) plutôt que fr_FR-mls (125 voix mais peu
// intelligibles, voir le balayage) ; les personnages se distinguent par la hauteur, le débit et les effets.
// Le joueur peut tout changer dans le casting (options › Doublage › Casting) ; ses réglages sont
// enregistrés à part (web-gamio:roguelite:cast) et l'emportent sur ces valeurs.
import type { CastEntry, VoiceSpec } from './types';

/** Modèle Piper de chaque langue (multi-voix quand il existe). */
export const PIPER_MODEL: Record<string, string> = {
  fr: 'fr_FR-upmc-medium',
  de: 'de_DE-mls-medium',
  es: 'es_ES-sharvard-medium',
  it: 'it_IT-paola-medium',
  pt: 'pt_BR-faber-medium',
  en: 'en_US-libritts_r-medium',
};

/** Nombre de locuteurs de chaque modèle Piper (pour le casting, avant que le modèle soit ouvert). */
export const PIPER_SPEAKERS: Record<string, number> = { fr: 2, de: 236, es: 2, it: 1, pt: 1, en: 904 };

const k = (voice: string, o: Partial<VoiceSpec> = {}): VoiceSpec => ({ engine: 'kokoro', voice, ...o });
/** Voix Piper de la langue (modèle PIPER_MODEL) : numéro de locuteur. */
const p = (lang: string, speaker: number, o: Partial<VoiceSpec> = {}): VoiceSpec => ({ engine: 'piper', voice: PIPER_MODEL[lang], speaker, ...o });
/** fr_FR-upmc : numéros des deux locuteurs. */
const P_JESSICA = 0;
const P_PIERRE = 1;
const e = (variant: string, o: Partial<VoiceSpec> = {}): VoiceSpec => ({ engine: 'espeak', voice: variant, ...o });

export const DEFAULT_CAST: Record<string, CastEntry> = {
  pell: {
    label: 'Pell',
    base: e('m3', { pitch: -3, rate: 0.9 }),
    hd: { en: k('bm_george', { rate: 0.9, pitch: -1 }), fr: p('fr', P_PIERRE, { rate: 0.85, pitch: -1 }), de: p('de', 16, { rate: 0.92 }), es: k('em_santa', { rate: 0.92, pitch: -1 }), it: k('im_nicola', { rate: 0.9, pitch: -1 }), pt: k('pm_santa', { rate: 0.92, pitch: -1 }) },
  },
  varn: {
    label: 'Superviseure Varn',
    base: e('f2', { rate: 1.05, fx: { radio: 0.25 } }),
    hd: { en: k('bf_emma', { rate: 1.05, fx: { radio: 0.2 } }), fr: p('fr', P_JESSICA, { rate: 1.08, pitch: -1, fx: { radio: 0.2 } }), de: p('de', 114, { rate: 1.05, fx: { radio: 0.2 } }), es: k('ef_dora', { rate: 1.05, fx: { radio: 0.2 } }), it: k('if_sara', { rate: 1.05, fx: { radio: 0.2 } }), pt: k('pf_dora', { rate: 1.05, fx: { radio: 0.2 } }) },
  },
  intendance: {
    label: 'Intendance',
    base: e('klatt3', { pitch: 3, rate: 1.0, fx: { metal: 0.35, robot: 0.25 } }),
    hd: { en: k('af_nicole', { fx: { metal: 0.3, robot: 0.2 } }), fr: k('ff_siwis', { fx: { metal: 0.3, robot: 0.2 } }), de: p('de', 100, { expr: 0.3, fx: { metal: 0.3, robot: 0.2 } }), es: k('ef_dora', { fx: { metal: 0.3, robot: 0.2 } }), it: k('if_sara', { fx: { metal: 0.3, robot: 0.2 } }), pt: k('pf_dora', { fx: { metal: 0.3, robot: 0.2 } }) },
  },
  sand: {
    label: 'Dr Aurèle Sand',
    base: e('m7', { pitch: -6, rate: 0.85, fx: { bass: 0.5, reverb: 0.3 } }),
    hd: { en: k('am_onyx', { pitch: -3, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }), fr: p('fr', P_PIERRE, { pitch: -5, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }), de: p('de', 194, { pitch: -3, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }), es: k('em_alex', { pitch: -4, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }), it: k('im_nicola', { pitch: -4, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }), pt: k('pm_alex', { pitch: -4, rate: 0.88, fx: { bass: 0.4, reverb: 0.25 } }) },
  },
  cortex: {
    label: 'Cortex (voix de Sand)',
    base: e('m7', { pitch: -9, rate: 0.8, fx: { metal: 0.4, reverb: 0.4 } }),
    hd: { en: k('am_onyx', { pitch: -6, rate: 0.82, fx: { metal: 0.35, reverb: 0.4 } }), fr: p('fr', P_PIERRE, { pitch: -7, rate: 0.82, fx: { metal: 0.35, reverb: 0.4 } }), de: p('de', 194, { pitch: -6, rate: 0.82, fx: { metal: 0.35, reverb: 0.4 } }) },
  },
  voix: {
    label: '??? (la voix)',
    base: e('whisper', { pitch: -8, rate: 0.75, fx: { reverb: 0.7, echo: 0.4 } }),
  },
  conseil: {
    label: 'Conseil de la Charte',
    base: e('f4', { pitch: -1, rate: 0.95, fx: { radio: 0.45 } }),
    hd: { en: k('bf_isabella', { rate: 0.95, fx: { radio: 0.4 } }), fr: k('ff_siwis', { rate: 0.95, pitch: -1, fx: { radio: 0.4 } }), de: p('de', 51, { expr: 0.5, rate: 0.95, fx: { radio: 0.4 } }), es: k('ef_dora', { rate: 0.95, pitch: -2, fx: { radio: 0.4 } }), it: k('if_sara', { rate: 0.95, fx: { radio: 0.4 } }), pt: k('pf_dora', { rate: 0.95, fx: { radio: 0.4 } }) },
  },
  iris: {
    label: 'IRIS',
    base: e('f5', { pitch: 4, rate: 1.05, fx: { robot: 0.45, metal: 0.2 } }),
    hd: { en: k('af_sky', { pitch: 2, fx: { robot: 0.4, metal: 0.2 } }), fr: k('ff_siwis', { pitch: 3, fx: { robot: 0.4, metal: 0.2 } }) },
  },
  mara: {
    label: 'Mara Ilunga',
    base: e('f3', { rate: 0.95, fx: { reverb: 0.3 } }),
    hd: { en: k('af_bella', { rate: 0.95, fx: { reverb: 0.3 } }), fr: p('fr', P_JESSICA, { rate: 0.95, pitch: -2, fx: { reverb: 0.3 } }), de: p('de', 66, { rate: 0.95, fx: { reverb: 0.3 } }) },
  },
  chantre: {
    label: 'Le Chantre',
    base: e('m4', { pitch: -7, rate: 0.75, fx: { reverb: 0.6, echo: 0.3 } }),
    hd: { en: k('bm_lewis', { pitch: -5, rate: 0.78, fx: { reverb: 0.6, echo: 0.3 } }), fr: p('fr', P_PIERRE, { pitch: -3, rate: 0.78, fx: { reverb: 0.6, echo: 0.3 } }) },
  },
  auditeur: {
    label: "L'Auditeur",
    base: e('croak', { pitch: -12, rate: 0.7, fx: { robot: 0.3, reverb: 0.8, bass: 0.6 } }),
  },
  /** Voix des inconnus (échos, journaux) : un profil tiré de leur nom parmi ces deux-là. */
  homme: {
    label: 'Inconnu (homme)',
    base: e('m1', { fx: { radio: 0.15 } }),
    hd: { en: k('am_michael', { fx: { radio: 0.15 } }), fr: p('fr', P_PIERRE, { pitch: 1, fx: { radio: 0.15 } }), de: p('de', 128, { fx: { radio: 0.15 } }), es: k('em_alex', { fx: { radio: 0.15 } }), it: k('im_nicola', { pitch: 1, fx: { radio: 0.15 } }), pt: k('pm_alex', { fx: { radio: 0.15 } }) },
  },
  femme: {
    label: 'Inconnue (femme)',
    base: e('f1', { fx: { radio: 0.15 } }),
    hd: { en: k('af_sarah', { fx: { radio: 0.15 } }), fr: p('fr', P_JESSICA, { pitch: 1, fx: { radio: 0.15 } }), de: p('de', 113, { fx: { radio: 0.15 } }), es: k('ef_dora', { pitch: 1, fx: { radio: 0.15 } }), it: k('if_sara', { pitch: 1, fx: { radio: 0.15 } }), pt: k('pf_dora', { pitch: 1, fx: { radio: 0.15 } }) },
  },
};

/**
 * Tempérament de chaque personnage : intensité du jeu d'acteur par défaut (acting.ts), quelle que soit la
 * voix. Les IA restent presque plates ; le Chantre et Sand jouent large ; Varn, militaire, se contient.
 */
export const ACTING: Record<string, number> = {
  pell: 1.15,
  varn: 0.85,
  intendance: 0.25,
  sand: 1.3,
  cortex: 0.6,
  voix: 0.5,
  conseil: 0.7,
  iris: 0.35,
  mara: 1.1,
  chantre: 1.5,
  auditeur: 0.3,
  homme: 1,
  femme: 1,
};

/** Voix Kokoro disponibles par langue (le modèle est commun ; une voix = un petit fichier). */
export const KOKORO_VOICES: Record<string, string[]> = {
  en: ['af_heart', 'af_bella', 'af_nicole', 'af_sarah', 'af_sky', 'af_nova', 'af_kore', 'af_aoede', 'af_alloy', 'af_river', 'af_jessica', 'am_michael', 'am_fenrir', 'am_puck', 'am_onyx', 'am_echo', 'am_eric', 'am_liam', 'am_adam', 'bf_emma', 'bf_isabella', 'bf_alice', 'bf_lily', 'bm_george', 'bm_fable', 'bm_lewis', 'bm_daniel'],
  fr: ['ff_siwis'],
  es: ['ef_dora', 'em_alex', 'em_santa'],
  it: ['if_sara', 'im_nicola'],
  pt: ['pf_dora', 'pm_alex', 'pm_santa'],
  de: [],
};

/** Variantes eSpeak proposées dans le casting. */
export const ESPEAK_VARIANTS = ['m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'f1', 'f2', 'f3', 'f4', 'f5', 'croak', 'whisper', 'whisperf', 'klatt', 'klatt2', 'klatt3'];

/** Personnage d'une réplique : identifiant de scène, ou nom affiché (radio, échos). */
export function castKey(who: string): string {
  const k = who.trim().toLowerCase();
  if (DEFAULT_CAST[k]) return k;
  const alias: [RegExp, string][] = [
    [/pell/, 'pell'],
    [/varn/, 'varn'],
    [/intendan|stewardship|intendenza|intendencia|intendência|intendanz/, 'intendance'],
    [/cortex|córtex/, 'cortex'],
    [/sand/, 'sand'],
    [/conseil|council|consejo|consiglio|conselho|rat\b|charta/, 'conseil'],
    [/iris/, 'iris'],
    [/mara|ilunga/, 'mara'],
    [/chantre|cantor|cantore|kantor/, 'chantre'],
    [/auditeur|listener|oyente|ascoltatore|ouvinte|lauscher/, 'auditeur'],
    [/^\?\?\?$/, 'voix'],
  ];
  for (const [re, id] of alias) if (re.test(k)) return id;
  // inconnu : homme ou femme, stable selon le nom
  let h = 2166136261;
  for (let i = 0; i < k.length; i++) h = Math.imul(h ^ k.charCodeAt(i), 16777619);
  return (h >>> 0) % 2 ? 'homme' : 'femme';
}
