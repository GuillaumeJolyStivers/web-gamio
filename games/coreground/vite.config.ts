import { defineConfig } from 'vite';

// base './' : le jeu est servi sous /web-gamio/games/coreground/ sur GitHub Pages.
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5188 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
});
