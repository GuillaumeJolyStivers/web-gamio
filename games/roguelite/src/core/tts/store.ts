// Téléchargement des modèles de voix HD, avec progression, gardés dans le cache du navigateur
// (Cache API « neant-voix ») : un modèle n'est téléchargé qu'une fois.
const CACHE = 'neant-voix';

export type Progress = (loaded: number, total: number) => void;

async function cache(): Promise<Cache | null> {
  try {
    return await caches.open(CACHE);
  } catch {
    return null;
  }
}

/** Le fichier est-il déjà en cache ? */
export async function cached(url: string) {
  const c = await cache();
  return !!(c && (await c.match(url)));
}

/** Récupère un fichier (cache d'abord), en signalant la progression du téléchargement. */
export async function fetchCached(url: string, progress?: Progress): Promise<ArrayBuffer> {
  const c = await cache();
  const hit = c ? await c.match(url) : undefined;
  if (hit) return hit.arrayBuffer();
  const res = await fetch(url);
  if (!res.ok || !res.body) throw new Error(`téléchargement impossible (${res.status}) : ${url}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const parts: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    loaded += value.length;
    progress?.(loaded, total);
  }
  const buf = new Uint8Array(loaded);
  let o = 0;
  for (const p of parts) {
    buf.set(p, o);
    o += p.length;
  }
  if (c) {
    try {
      await c.put(url, new Response(buf.slice().buffer, { headers: { 'content-type': 'application/octet-stream' } }));
    } catch {
      /* cache plein : tant pis, le fichier reste en mémoire */
    }
  }
  return buf.buffer;
}

/** Efface les modèles téléchargés. */
export async function clearVoices() {
  try {
    await caches.delete(CACHE);
    await caches.delete('transformers-cache');
    await caches.delete('kokoro-voices');
  } catch {
    /* rien */
  }
}
