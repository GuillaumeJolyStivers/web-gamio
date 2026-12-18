// Transcription phonétique des voix neuronales (Kokoro et Piper attendent des phonèmes IPA).
//
// - Toutes les langues : piper_phonemize (eSpeak-ng + règles de Piper en WebAssembly, ~18 Mo de données
//   pour toutes les langues), téléchargé une fois avec les voix HD et gardé dans le cache « neant-voix ».
//   C'est la transcription exacte utilisée à l'entraînement des modèles Piper.
// - Anglais de Kokoro : paquet « phonemizer » (inclus, comme kokoro-js) — il ne connaît que l'anglais.
import { fetchCached, cached, type Progress } from './store';
import type { PiperPhonemizeModule } from './vendor/piper-phonemize';

const PP = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
const PP_FILES = [`${PP}.wasm`, `${PP}.data`];

let files: Promise<[ArrayBuffer, ArrayBuffer]> | null = null;
let modP: Promise<PiperPhonemizeModule> | null = null;
let uses = 0;
let sink: ((line: string) => void) | null = null;
/**
 * piper_phonemize réinitialise eSpeak à chaque appel et perd un peu de mémoire : il plante (« Aborted »)
 * après une centaine d'appels. On recrée donc le module régulièrement (≈ 0,1 s, fichiers déjà en mémoire).
 */
const MAX_USES = 40;

/** Télécharge (ou ouvre depuis le cache) le phonétiseur multilingue. */
export function phonemizerLoad(progress?: Progress) {
  if (!files) {
    const sizes = [635212, 18077249];
    const got = [0, 0];
    const report = (i: number) => (l: number) => {
      got[i] = l;
      progress?.(got[0] + got[1], sizes[0] + sizes[1]);
    };
    files = Promise.all([fetchCached(PP_FILES[0], report(0)), fetchCached(PP_FILES[1], report(1))]);
    files.catch(() => (files = null));
  }
  if (!modP) {
    const f = files;
    uses = 0;
    modP = (async () => {
      const [{ createPiperPhonemize }, [wasm, data]] = await Promise.all([import('./vendor/piper-phonemize.js'), f]);
      return createPiperPhonemize({
        print: (s: string) => sink?.(s),
        printErr: (s: string) => console.debug('piper_phonemize :', s),
        wasmBinary: wasm,
        // le module reçoit une copie : il détache le tampon qu'on lui donne
        getPreloadedPackage: () => data.slice(0),
        locateFile: (u: string) => u,
      } as never);
    })();
    modP.catch(() => (modP = null));
  }
  return modP;
}

export async function phonemizerCached() {
  return (await Promise.all(PP_FILES.map(cached))).every(Boolean);
}

export interface Phonemized {
  /** Phonèmes IPA (NFC), phrases séparées par une espace. */
  phonemes: string;
  /** Identifiants Piper (table par défaut de piper-phonemize, avec ^ $ et le remplissage). */
  ids: number[];
}

/** Transcription eSpeak-ng d'un texte (voix eSpeak : fr, de, es, it, pt-br, en-us…). */
export async function phonemizeFull(text: string, espeakVoice: string, retry = true): Promise<Phonemized> {
  if (uses >= MAX_USES) modP = null;
  const m = await phonemizerLoad();
  uses++;
  const lines: string[] = [];
  sink = l => lines.push(l);
  try {
    // une ligne de sortie JSON par paragraphe ; l'appel est synchrone
    m.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text: text.replace(/\s+/g, ' ').trim() }]), '--espeak_data', '/espeak-ng-data']);
  } catch (err) {
    // eSpeak lève un pointeur d'exception (nombre) : voix inconnue ; on recrée le module la prochaine fois
    modP = null;
    if (retry) return phonemizeFull(text, espeakVoice, false);
    throw new Error(`transcription impossible (${espeakVoice}) : ${String(err)}`);
  } finally {
    sink = null;
  }
  const ids: number[] = [];
  const ph: string[] = [];
  for (const l of lines) {
    try {
      const j = JSON.parse(l) as { phoneme_ids: number[]; phonemes: string[] };
      ids.push(...j.phoneme_ids);
      // les phrases s'enchaînent sans espace après la ponctuation finale : on la remet
      ph.push(j.phonemes.join('').replace(/([.!?…])(?=\S)/g, '$1 '));
    } catch {
      /* ligne non JSON : ignorée */
    }
  }
  if (!ids.length) throw new Error('transcription vide');
  return { phonemes: ph.join(' ').normalize('NFC'), ids };
}

const PUNCT = /(\s*[;:,.!?¡¿—…"«»“”()]+\s*)+/g;

/** Phonèmes IPA ; la ponctuation est conservée (elle règle les pauses et l'intonation). */
export async function toPhonemes(text: string, espeakVoice: string): Promise<string> {
  if (!espeakVoice.startsWith('en')) return (await phonemizeFull(text, espeakVoice)).phonemes;
  const { phonemize } = await import('phonemizer');
  const out: string[] = [];
  let last = 0;
  for (const m of text.matchAll(PUNCT)) {
    if (m.index! > last) out.push((await phonemize(text.slice(last, m.index), espeakVoice)).join(' '));
    out.push(m[0]);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push((await phonemize(text.slice(last), espeakVoice)).join(' '));
  return out.join('').replace(/\s+/g, ' ').trim();
}
