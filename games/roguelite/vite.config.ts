import { defineConfig, type Plugin } from 'vite';

/**
 * Les moteurs ONNX des voix HD (Piper, Kokoro) chargent leur WebAssembly depuis un CDN au premier usage
 * (core/tts/piper.ts, kokoro.ts) : on ne les recopie pas dans le site (36 Mo inutiles).
 */
const dropOrtWasm = (): Plugin => ({
  name: 'neant-drop-ort-wasm',
  apply: 'build',
  generateBundle(_, bundle) {
    for (const k of Object.keys(bundle)) if (/ort-wasm.*\.wasm$/.test(k)) delete bundle[k];
  },
});

export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 1200 },
  // le worker eSpeak charge la voix de la langue à la demande (import dynamique) : format ES requis
  worker: { format: 'es' },
  plugins: [dropOrtWasm()],
});
