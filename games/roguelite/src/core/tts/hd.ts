// Client du worker des voix HD (hd.worker.ts) : le fil principal ne fait plus aucune inférence.
import type { Progress } from './store';

/** Priorités de synthèse : réplique à dire tout de suite, réplique de la scène en cours, préparation de l'étage. */
export const PRI = { now: 3, soon: 2, later: 1 } as const;

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { ok: (v: unknown) => void; ko: (e: Error) => void; progress?: Progress }>();

function w() {
  if (!worker) {
    worker = new Worker(new URL('./hd.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ev => {
      const d = ev.data as { id: number; progress?: [number, number]; ok?: boolean; result?: unknown; error?: string };
      const p = pending.get(d.id);
      if (!p) return;
      if (d.progress) return p.progress?.(d.progress[0], d.progress[1]);
      pending.delete(d.id);
      if (d.ok) p.ok(d.result);
      else p.ko(new Error(d.error ?? 'voix HD'));
    };
    worker.onerror = ev => {
      ev.preventDefault?.();
      for (const p of pending.values()) p.ko(new Error('worker des voix HD arrêté'));
      pending.clear();
      worker = null;
    };
  }
  return worker;
}

function call<T>(msg: Record<string, unknown>, progress?: Progress): { id: number; p: Promise<T> } {
  const id = ++seq;
  const p = new Promise<T>((ok, ko) => {
    pending.set(id, { ok: ok as (v: unknown) => void, ko, progress });
    w().postMessage({ ...msg, id });
  });
  return { id, p };
}

export const hdPiperLoad = (model: string, progress?: Progress) => call<number>({ op: 'piperLoad', model }, progress).p;
export const hdKokoroLoad = (progress?: Progress) => call<null>({ op: 'kokoroLoad' }, progress).p;
export const hdSpeakers = (model: string) => call<number>({ op: 'speakers', model }).p;
export const hdPhonemize = (text: string, voice: string) => call<{ phonemes: string; ids: number[] }>({ op: 'phonemize', text, voice }).p;

export interface HdJob {
  id: number;
  p: Promise<{ pcm: Float32Array; rate: number }>;
}
export function hdSpeak(o: { engine: 'piper' | 'kokoro'; voice: string; text: string; speaker?: number; tempo?: number; expr?: number }, pri: number): HdJob {
  return call({ op: 'speak', ...o, pri });
}
/** Rend urgente une synthèse déjà en file (réplique préparée qui va être dite). */
export function hdBump(id: number, pri: number) {
  worker?.postMessage({ op: 'pri', target: id, pri, id: 0 });
}
