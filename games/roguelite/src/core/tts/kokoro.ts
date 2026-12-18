// Kokoro-82M (licence Apache 2.0) : voix neuronales de grande qualité. Le paquet kokoro-js ne gère que
// l'anglais ; on fait la transcription nous-mêmes (phonemes.ts) pour le français, l'espagnol,
// l'italien et le portugais, et on calcule les mélanges de voix (« af_heart:0.6+am_adam:0.4 »).
import { fetchCached, cached, type Progress } from './store';
import { toPhonemes, phonemizerLoad } from './phonemes';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const VOICE_URL = (v: string) => `https://huggingface.co/${MODEL}/resolve/main/voices/${v}.bin`;
/** Version de transformers.js installée (package-lock) : son runtime ONNX sur le CDN. */
const ORT_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/';
/** Voix eSpeak par préfixe de voix Kokoro (noms reconnus par piper_phonemize : « fr », pas « fr-fr »). */
const ESPEAK: Record<string, string> = { a: 'en-us', b: 'en', f: 'fr', e: 'es', i: 'it', p: 'pt-br' };

type Tts = import('kokoro-js').KokoroTTS;
let ttsP: Promise<Tts> | null = null;
const KEY = 'web-gamio:roguelite:kokoro';

export function kokoroInstalled() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

/** Télécharge (ou ouvre depuis le cache) le modèle Kokoro (~90 Mo en q8). */
export function kokoroLoad(progress?: Progress) {
  if (!ttsP) {
    ttsP = (async () => {
      const { KokoroTTS, env } = await import('kokoro-js');
      // runtime ONNX depuis le CDN (non recopié dans le site, voir vite.config.ts)
      env.wasmPaths = ORT_CDN;
      const files = new Map<string, { loaded: number; total: number }>();
      const emit = () => {
        let l = 0;
        let t = 0;
        for (const f of files.values()) {
          l += f.loaded;
          t += f.total;
        }
        progress?.(l, t);
      };
      // phonétiseur multilingue (français, espagnol, italien, portugais), en parallèle du modèle
      const pp = phonemizerLoad((l, t) => {
        files.set('phonemize', { loaded: l, total: t });
        emit();
      });
      // WebAssembly + modèle quantifié q8 (92 Mo) partout : WebGPU demanderait le modèle fp32 (326 Mo)
      // et échoue quand navigator.gpu existe sans adaptateur utilisable.
      const tts = await KokoroTTS.from_pretrained(MODEL, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (p.status !== 'progress' || !p.file) return;
          files.set(p.file, { loaded: p.loaded ?? 0, total: p.total ?? 0 });
          emit();
        },
      } as never);
      await pp;
      try {
        localStorage.setItem(KEY, '1');
      } catch {
        /* rien */
      }
      return tts;
    })();
    ttsP.catch(() => (ttsP = null));
  }
  return ttsP;
}

const styles = new Map<string, Float32Array>();
async function style(v: string): Promise<Float32Array> {
  if (!styles.has(v)) styles.set(v, new Float32Array(await fetchCached(VOICE_URL(v))));
  return styles.get(v)!;
}

/** Mélange « a:0.6+b:0.4 » → vecteur de style moyen pondéré. */
async function mix(spec: string): Promise<{ data: Float32Array; lang: string }> {
  const parts = spec.split('+').map(s => {
    const [n, w] = s.split(':');
    return { n: n.trim(), w: w ? Number(w) : 1 };
  });
  const sum = parts.reduce((a, p) => a + p.w, 0) || 1;
  const vecs = await Promise.all(parts.map(p => style(p.n)));
  const out = new Float32Array(vecs[0].length);
  parts.forEach((p, i) => {
    const v = vecs[i];
    for (let k = 0; k < out.length; k++) out[k] += (v[k] * p.w) / sum;
  });
  return { data: out, lang: parts[0].n[0] };
}

let queue: Promise<unknown> = Promise.resolve();

export async function kokoroSpeak(voice: string, text: string, o: { tempo?: number }) {
  const tts = await kokoroLoad();
  const { data, lang } = await mix(voice);
  let ph = await toPhonemes(text, ESPEAK[lang] ?? 'en-us');
  if (lang === 'a' || lang === 'b') ph = ph.replace(/ʲ/g, 'j').replace(/r/g, 'ɹ').replace(/x/g, 'k').replace(/ɬ/g, 'l');
  // autres langues : conventions de Kokoro (misaki, EspeakG2P) — affriquées en un symbole, sans traits d'union
  else ph = ph.replace(/-/g, '').replace(/tʃ/g, 'ʧ').replace(/dʒ/g, 'ʤ').replace(/ts/g, 'ʦ').replace(/dz/g, 'ʣ');
  const { input_ids } = (tts as unknown as { tokenizer: (t: string, o: object) => { input_ids: { dims: number[] } } }).tokenizer(ph, { truncation: true });
  const n = Math.min(Math.max(input_ids.dims.at(-1)! - 2, 0), 509);
  const { Tensor } = await import('@huggingface/transformers');
  const inputs = {
    input_ids,
    style: new Tensor('float32', data.slice(n * 256, n * 256 + 256), [1, 256]),
    speed: new Tensor('float32', [Math.max(0.5, Math.min(2, o.tempo ?? 1))], [1]),
  };
  const run = () => (tts as unknown as { model: (i: object) => Promise<{ waveform: { data: Float32Array } }> }).model(inputs);
  // une inférence à la fois (les scènes préparent plusieurs répliques en parallèle)
  const job = queue.then(run, run);
  queue = job.catch(() => undefined);
  const { waveform } = await job;
  return { pcm: waveform.data, rate: 24000 };
}

export async function kokoroVoiceCached(v: string) {
  return cached(VOICE_URL(v));
}
