import { defineConfig } from 'vite';

// base './' : le jeu est servi sous /web-gamio/games/<slug>/ sur GitHub Pages.
export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5190 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 2000,
  },
});
