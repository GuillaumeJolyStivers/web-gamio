import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// GitHub Pages sert le jeu sous /web-gamio/games/rpg/ : chemins relatifs obligatoires.
// Deux pages : la page d'attente du portail (index.html) et le prototype jouable (jeu/).
// Quand le jeu sera jouable, il reprendra la racine et la page d'attente disparaîtra.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    rollupOptions: {
      input: {
        teaser: resolve(import.meta.dirname, 'index.html'),
        jeu: resolve(import.meta.dirname, 'jeu/index.html'),
      },
    },
  },
});
