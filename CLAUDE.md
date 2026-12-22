# Web Gamio

Collection de petits jeux jouables dans le navigateur, publiée sur GitHub Pages.
Langue du projet : français (textes des jeux, commits, docs).

## Structure

```
hub/                    page d'accueil (liste les jeux depuis games.json)
games/<slug>/           un dossier par jeu, totalement autonome
games/<slug>/game.json  métadonnées lues par le build
scripts/build-site.mjs  construit _site/ (hub + jeux + games.json)
.github/workflows/      déploiement Pages sur push vers main
.claude/skills/         game-forge (gamedev) + web-gamio-new-game (gabarit)
```

## Règle d'or : un jeu = un dossier = une session

- Chaque jeu est développé dans **sa propre session Claude** et **sa propre branche**
  `claude/game-<slug>`.
- Une session de jeu ne modifie **que** `games/<slug>/`. Elle ne touche ni au hub,
  ni au build, ni aux autres jeux. Si un changement commun est nécessaire, le signaler
  au lieu de le faire.
- Pas de dépendance entre jeux. Ce qui est partagé est copié, pas importé.
- **La session principale** (celle qui a créé les autres) s'occupe uniquement de la page
  d'accueil (`hub/`, `scripts/`, `.github/`, `README.md`, conventions) et de la création des
  sous-sessions de jeu. Une session de jeu **ne lui envoie pas de messages** : pas de
  `send_message` vers `@parent`, ni pour un compte rendu, ni pour un push. Elle rend compte à
  l'utilisateur dans sa propre session. Si un changement hors de son dossier est nécessaire,
  elle le dit à l'utilisateur, qui le transmet.

## game.json

```json
{
  "title": "Nom affiché",
  "description": "Une phrase.",
  "tags": ["2d", "arcade"],
  "tier": 1,
  "build": "none",
  "thumbnail": "thumb.png"
}
```

- `tier` : 0 DOM pur · 1 canvas 2D · 2 moteur 2D (Phaser/Pixi) · 3 Three.js · 4 3D lourde · 5 export moteur (Godot…)
- `build` : `"none"` (dossier copié tel quel, `index.html` à la racine) ou
  `"vite"` (`npm ci && npm run build`, sortie `dist/`, **`base: './'` obligatoire**).
- `hidden: true` pour masquer un jeu en cours.

## Contraintes GitHub Pages

- Site statique uniquement, servi sous `/web-gamio/` : **tous les chemins relatifs**
  (`./assets/x.png`, jamais `/assets/x.png`).
- Fichiers < 50 Mo, viser < 20 Mo par jeu. Pas de clé d'API dans le code.
- Sauvegardes : `localStorage` avec une clé préfixée `web-gamio:<slug>:`.

## Qualité attendue pour chaque jeu

- Écran titre, pause (Échap/P), game over avec rejouer, meilleur score local.
- Clavier **et** tactile (mobile) ; s'adapte au redimensionnement.
- Son coupé par défaut ou bouton mute ; l'audio démarre après une interaction.
- Aucune erreur console. Vérifier avec Playwright (Chromium déjà installé) :
  `node scripts/build-site.mjs && npx http-server _site -p 8080` puis capture.
- Bouton/lien « ← Jeux » qui renvoie vers `../../`.
- Créations originales uniquement : pas de copie de jeux existants (nom, personnages,
  graphismes, musique, niveaux).

## Skills

- `game-forge` : routeur gamedev (Three.js + modules génériques : game feel, caméra,
  IA, procédural, sauvegardes, perf, QA). Utiliser les modules génériques pour les
  jeux 2D.
- `web-gamio-new-game` : créer le squelette d'un nouveau jeu conforme à ce fichier.

## Commandes

- Build complet : `node scripts/build-site.mjs`
- Build sans recompiler les jeux Vite : `node scripts/build-site.mjs --no-build-games`
