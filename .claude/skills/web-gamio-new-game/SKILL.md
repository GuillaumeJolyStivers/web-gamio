---
name: web-gamio-new-game
description: Créer, structurer et livrer un nouveau jeu dans le dépôt web-gamio (games/<slug>/ + game.json, sans build ou avec Vite), puis le vérifier dans Chromium avant de pousser. À utiliser au démarrage de toute session dédiée à un jeu de ce dépôt, ou quand on demande d'ajouter un jeu.
---

# Nouveau jeu web-gamio

Lire `CLAUDE.md` à la racine d'abord : ses règles priment.

## 1. Cadrer (court)

Écrire `games/<slug>/DESIGN.md` : pitch en une phrase, boucle de jeu, contrôles
(clavier + tactile), condition de victoire/défaite, tier choisi, style visuel, idées
« juice ». Garder 10-30 lignes. Le jeu doit être original.

## 2. Choisir le gabarit

| Tier | Stack | build |
|---|---|---|
| 0-1 | `index.html` + `game.js` + `style.css`, Canvas 2D ou DOM | `none` |
| 2 | Phaser 3 ou PixiJS via Vite (`npm create vite@latest`, template vanilla-ts) | `vite` |
| 3-4 | Three.js : partir de `.claude/skills/game-forge/modules/threejs-gameplay-systems/assets/threejs-vite-game/` (copier dans `games/<slug>/`) | `vite` |

Pour `vite`, `vite.config.ts` doit avoir `base: './'`, et `.gitignore` doit
contenir `node_modules` et `dist`. Commiter `package-lock.json`.

## 3. Construire

- Boucle `requestAnimationFrame` à pas de temps delta (plafonné), pause quand l'onglet est caché.
- États : titre → jeu → pause → game over → rejouer.
- Meilleur score : `localStorage['web-gamio:<slug>:best']`.
- Lien « ← Jeux » vers `../../`.
- Pour le game feel, la caméra, l'IA, le procédural et les perfs, charger les modules
  correspondants de `game-forge`.

## 4. Vérifier

```bash
node scripts/build-site.mjs
npx --yes http-server _site -p 8080 -s &
```

Avec Playwright (déjà installé, `require('playwright')`), ouvrir
`http://localhost:8080/games/<slug>/` : aucune erreur console, le canvas n'est pas vide,
simuler quelques touches, faire une capture (deviceScaleFactor 1 pour soi). Tester aussi
une fenêtre de 390x844 (mobile). Produire `thumb.png` (640x360) à partir d'une capture
en jeu.

## 5. Livrer

- Commits en français, uniquement sous `games/<slug>/`.
- Pousser sur la branche `claude/game-<slug>`. Pas de PR sauf demande explicite.
- Résumer à l'utilisateur : comment jouer, ce qui a été vérifié, ce qui reste.
