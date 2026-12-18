// Worker eSpeak (meSpeak, GPL) : synthèse de base, hors ligne, toutes les langues du jeu.
// Reçoit { id, text, lang, variant, pitch, speed } et renvoie le WAV (8 bits non signés → ArrayBuffer).
// @ts-expect-error module CommonJS sans types
import meSpeak from 'mespeak';
import config from 'mespeak/src/mespeak_config.json';

const VOICES: Record<string, () => Promise<{ default: unknown }>> = {
  fr: () => import('mespeak/voices/fr.json'),
  en: () => import('mespeak/voices/en/en-us.json'),
  de: () => import('mespeak/voices/de.json'),
  es: () => import('mespeak/voices/es.json'),
  it: () => import('mespeak/voices/it.json'),
  pt: () => import('mespeak/voices/pt.json'),
};
const loaded = new Map<string, string>();
meSpeak.loadConfig(config);

async function voiceId(lang: string) {
  if (loaded.has(lang)) return loaded.get(lang)!;
  const v = (await (VOICES[lang] ?? VOICES.fr)()).default as { voice_id: string };
  meSpeak.loadVoice(v);
  loaded.set(lang, v.voice_id);
  return v.voice_id;
}

self.onmessage = async (ev: MessageEvent) => {
  const { id, text, lang, variant, pitch, speed } = ev.data as { id: number; text: string; lang: string; variant: string; pitch: number; speed: number };
  try {
    const voice = await voiceId(lang);
    const wav = meSpeak.speak(text, { rawdata: 'arraybuffer', voice, variant, pitch, speed }) as ArrayBuffer | null;
    if (!wav) throw new Error('eSpeak : rien produit');
    (self as unknown as Worker).postMessage({ id, wav }, [wav]);
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
