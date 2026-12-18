// Piper (VITS, licence MIT ; voix sous leurs licences respectives) : voix neuronales par langue,
// dont des modèles multi-voix (fr_FR-mls : 125 locuteurs). Inférence ONNX dans le navigateur.
import { fetchCached, cached, type Progress } from './store';
import { phonemizeFull, phonemizerLoad } from './phonemes';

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
      // modèle + phonétiseur multilingue (téléchargés en parallèle, progression cumulée)
      const a = [0, 0];
      const t = [0, 0];
      const rep = (i: number) => (l: number, tot: number) => {
        a[i] = l;
        t[i] = tot;
        progress?.(a[0] + a[1], t[0] + t[1]);
      };
      const [model] = await Promise.all([fetchCached(modelPath(id), rep(0)), phonemizerLoad(rep(1))]);
      const s = await o.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
      return { s, cfg };
    })();
    p.catch(() => sessions.delete(id));
    sessions.set(id, p);
  }
  return sessions.get(id)!;
}

/** Une inférence à la fois par moteur (les scènes préparent plusieurs répliques en parallèle). */
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(f: () => Promise<T>): Promise<T> {
  const p = queue.then(f, f);
  queue = p.catch(() => undefined);
  return p;
}

/** Synthèse : PCM mono et fréquence d'échantillonnage. */
export async function piperSpeak(id: string, text: string, o: { speaker?: number; tempo?: number; expr?: number }) {
  const { s, cfg } = await piperLoad(id);
  const ortm = await ort();
  // identifiants de phonèmes calculés par piper-phonemize (même table que l'entraînement des modèles)
  const { ids } = await phonemizeFull(text, cfg.espeak.voice);
  const inf = cfg.inference;
  const expr = o.expr ?? 1;
  const scales = Float32Array.from([inf.noise_scale * expr, inf.length_scale / Math.max(0.3, o.tempo ?? 1), inf.noise_w * expr]);
  const sid = BigInt(Math.max(0, Math.min(cfg.num_speakers - 1, o.speaker ?? 0)));
  // tout le texte d'un tenant (phrases séparées par « $ ^ ») : synthétiser phrase par phrase et recoller
  // ralentit nettement les voix MLS et les rend moins intelligibles (vérifié avec whisper)
  const feeds: Record<string, import('onnxruntime-web/wasm').Tensor> = {
    input: new ortm.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
    input_lengths: new ortm.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ortm.Tensor('float32', scales, [3]),
  };
  if (cfg.num_speakers > 1) feeds.sid = new ortm.Tensor('int64', BigInt64Array.from([sid]), [1]);
  const out = await serial(() => s.run(feeds));
  return { pcm: out.output.data as Float32Array, rate: cfg.audio.sample_rate, speakers: cfg.num_speakers };
}

/** Nombre de locuteurs d'un modèle chargé. */
export async function piperSpeakers(id: string) {
  return (await piperLoad(id)).cfg.num_speakers;
}
