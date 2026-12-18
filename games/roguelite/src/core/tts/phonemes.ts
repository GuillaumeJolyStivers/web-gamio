// Transcription phonétique (eSpeak-ng compilé en WebAssembly, paquet « phonemizer ») pour les voix
// neuronales : Kokoro et Piper attendent des phonèmes IPA. La ponctuation est conservée telle quelle
// (elle règle les pauses et l'intonation).
import { phonemize } from 'phonemizer';

const PUNCT = /(\s*[;:,.!?¡¿—…"«»“”()]+\s*)+/g;

export async function toPhonemes(text: string, espeakVoice: string): Promise<string> {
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
