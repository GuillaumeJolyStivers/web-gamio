// Worker des voix HD (v3.2.1) : Piper, Kokoro et le phonétiseur tournent ici, hors du fil principal.
// Avant, l'inférence ONNX (≈ 1 s par réplique) bloquait le jeu : on voyait un gel avant chaque voix HD.
//
// Messages reçus : { id, op, ... } ; renvoyés : { id, progress: [l, t] } pendant un téléchargement, puis
// { id, ok: true, result } ou { id, ok: false, error }. Les synthèses passent par une file à priorités
// (une réplique demandée tout de suite passe devant les répliques préparées à l'avance).
import { piperLoad, piperSpeak, piperSpeakers } from './piper';
import { kokoroLoad, kokoroSpeak } from './kokoro';
import { phonemizeFull } from './phonemes';

type Msg =
  | { id: number; op: 'piperLoad'; model: string }
  | { id: number; op: 'kokoroLoad' }
  | { id: number; op: 'speakers'; model: string }
  | { id: number; op: 'phonemize'; text: string; voice: string }
  | { id: number; op: 'speak'; engine: 'piper' | 'kokoro'; voice: string; text: string; speaker?: number; tempo?: number; expr?: number; pri: number }
  | { id: number; op: 'pri'; target: number; pri: number };

const post = (m: unknown, t: Transferable[] = []) => (self as unknown as Worker).postMessage(m, t);
const progress = (id: number) => (l: number, t: number) => post({ id, progress: [l, t] });

interface Job {
  m: Extract<Msg, { op: 'speak' }>;
  seq: number;
}
const jobs: Job[] = [];
let seq = 0;
let running = false;

async function pump() {
  if (running) return;
  running = true;
  while (jobs.length) {
    // laisse arriver les messages en attente (une réplique urgente doit pouvoir passer devant)
    await new Promise(r => setTimeout(r, 0));
    // priorité la plus haute d'abord, puis la plus ancienne
    jobs.sort((a, b) => b.m.pri - a.m.pri || a.seq - b.seq);
    const { m } = jobs.shift()!;
    try {
      const r =
        m.engine === 'piper'
          ? await piperSpeak(m.voice, m.text, { speaker: m.speaker, tempo: m.tempo, expr: m.expr })
          : await kokoroSpeak(m.voice, m.text, { tempo: m.tempo });
      // copie : le tampon de sortie d'ONNX ne doit pas être détaché
      const pcm = Float32Array.from(r.pcm);
      post({ id: m.id, ok: true, result: { pcm, rate: r.rate } }, [pcm.buffer]);
    } catch (err) {
      post({ id: m.id, ok: false, error: String((err as Error)?.message ?? err) });
    }
  }
  running = false;
}

self.onmessage = async (ev: MessageEvent<Msg>) => {
  const m = ev.data;
  if (m.op === 'speak') {
    jobs.push({ m, seq: seq++ });
    void pump();
    return;
  }
  if (m.op === 'pri') {
    // une réplique préparée devient urgente (elle va être dite)
    const j = jobs.find(x => x.m.id === m.target);
    if (j) j.m.pri = Math.max(j.m.pri, m.pri);
    return;
  }
  try {
    let result: unknown = null;
    if (m.op === 'piperLoad') result = (await piperLoad(m.model, progress(m.id))).cfg.num_speakers;
    else if (m.op === 'kokoroLoad') await kokoroLoad(progress(m.id));
    else if (m.op === 'speakers') result = await piperSpeakers(m.model);
    else if (m.op === 'phonemize') result = await phonemizeFull(m.text, m.voice);
    post({ id: m.id, ok: true, result });
  } catch (err) {
    post({ id: m.id, ok: false, error: String((err as Error)?.message ?? err) });
  }
};
