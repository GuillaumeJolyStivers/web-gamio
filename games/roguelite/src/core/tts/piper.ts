// Piper (VITS, licence MIT ; voix sous leurs licences respectives) : voix neuronales par langue,
// dont des modèles multi-voix (fr_FR-mls : 125 locuteurs). Inférence ONNX dans le navigateur.
import { fetchCached, cached, type Progress } from './store';
import { toPhonemes } from './phonemes';

const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';
const ORT_WASM = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';

interface PiperConfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  phoneme_id_map: Record<string, number[]>;
  num_speakers: number;
}

/** Chemin d'un modèle : fr_FR-mls-medium → fr/fr_FR/mls/medium/fr_FR-mls-medium.onnx */
function modelPath(id: string) {
  const [loc, name, quality] = id.split('-');
  return `${HF}/${loc.split('_')[0]}/${loc}/${name}/${quality}/${id}.onnx`;
}

type Ort = typeof import('onnxruntime-web/wasm');
let ortP: Promise<Ort> | null = null;
function ort() {
  ortP ??= import('onnxruntime-web/wasm').then(m => {
    const o = ((m as unknown as { default?: Ort }).default ?? m) as Ort;
    o.env.wasm.wasmPaths = ORT_WASM;
    o.env.wasm.numThreads = 1;
    return o;
  });
  return ortP;
}

const sessions = new Map<string, Promise<{ s: import('onnxruntime-web/wasm').InferenceSession; cfg: PiperConfig }>>();

export async function piperInstalled(id: string) {
  return cached(modelPath(id));
}

/** Télécharge (ou ouvre depuis le cache) un modèle Piper. */
export function piperLoad(id: string, progress?: Progress) {
  if (!sessions.has(id)) {
    const p = (async () => {
      const o = await ort();
      const cfg = JSON.parse(new TextDecoder().decode(await fetchCached(modelPath(id) + '.json'))) as PiperConfig;
      const model = await fetchCached(modelPath(id), progress);
      const s = await o.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
      return { s, cfg };
    })();
    p.catch(() => sessions.delete(id));
    sessions.set(id, p);
  }
  return sessions.get(id)!;
}

/** Synthèse : PCM mono et fréquence d'échantillonnage. */
export async function piperSpeak(id: string, text: string, o: { speaker?: number; tempo?: number; expr?: number }) {
  const { s, cfg } = await piperLoad(id);
  const ortm = await ort();
  const ph = await toPhonemes(text, cfg.espeak.voice);
  const map = cfg.phoneme_id_map;
  const pad = map._?.[0] ?? 0;
  const ids: number[] = [...(map['^'] ?? [1]), pad];
  for (const ch of ph) {
    const m = map[ch];
    if (!m) continue;
    ids.push(...m, pad);
  }
  ids.push(...(map.$ ?? [2]));
  const inf = cfg.inference;
  const expr = o.expr ?? 1;
  const feeds: Record<string, import('onnxruntime-web/wasm').Tensor> = {
    input: new ortm.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ortm.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ortm.Tensor('float32', Float32Array.from([inf.noise_scale * expr, inf.length_scale / Math.max(0.3, o.tempo ?? 1), inf.noise_w * expr]), [3]),
  };
  if (cfg.num_speakers > 1) feeds.sid = new ortm.Tensor('int64', BigInt64Array.from([BigInt(Math.max(0, Math.min(cfg.num_speakers - 1, o.speaker ?? 0)))]), [1]);
  const out = await s.run(feeds);
  return { pcm: out.output.data as Float32Array, rate: cfg.audio.sample_rate, speakers: cfg.num_speakers };
}

/** Nombre de locuteurs d'un modèle chargé. */
export async function piperSpeakers(id: string) {
  return (await piperLoad(id)).cfg.num_speakers;
}
