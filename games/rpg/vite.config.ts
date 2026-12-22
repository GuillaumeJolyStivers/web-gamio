import { defineConfig } from 'vite';

// GitHub Pages sert le jeu sous /web-gamio/games/rpg/ : chemins relatifs obligatoires.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
  },
});
