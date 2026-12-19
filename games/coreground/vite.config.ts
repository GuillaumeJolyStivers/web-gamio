import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// base './' : le jeu est servi sous /web-gamio/games/coreground/ sur GitHub Pages.
// Deux pages : index.html (page d'attente) et play.html (prototype jouable).
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5188 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        play: resolve(import.meta.dirname, 'play.html'),
      },
    },
  },
});
