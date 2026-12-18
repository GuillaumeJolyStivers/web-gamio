// Client du worker eSpeak : une requête = un WAV.
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { ok: (b: ArrayBuffer) => void; ko: (e: Error) => void }>();

function w() {
  if (!worker) {
    worker = new Worker(new URL('./espeak.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ev => {
      const { id, wav, error } = ev.data as { id: number; wav?: ArrayBuffer; error?: string };
      const p = pending.get(id);
      if (!p) return;
      pending.delete(id);
      if (wav) p.ok(wav);
      else p.ko(new Error(error ?? 'eSpeak'));
    };
    worker.onerror = () => {
      for (const p of pending.values()) p.ko(new Error('eSpeak indisponible'));
      pending.clear();
      worker = null;
    };
  }
  return worker;
}

/** eSpeak : hauteur 0–99 (50 = normal), débit en mots par minute. */
export function espeakSpeak(text: string, lang: string, variant: string, semitones = 0, rate = 1): Promise<ArrayBuffer> {
  const id = ++seq;
  return new Promise((ok, ko) => {
    pending.set(id, { ok, ko });
    w().postMessage({ id, text, lang, variant, pitch: Math.round(Math.max(0, Math.min(99, 50 + semitones * 4))), speed: Math.round(175 * Math.max(0.5, Math.min(2, rate))) });
  });
}
