# Web Gamio

Petits jeux à jouer dans le navigateur, publiés sur GitHub Pages.

- Chaque jeu vit dans `games/<slug>/` avec un `game.json`.
- `node scripts/build-site.mjs` construit le site dans `_site/`.
- Le déploiement est automatique à chaque push sur `main`
  (Réglages du dépôt → Pages → Source : **GitHub Actions**).

Voir `CLAUDE.md` pour les conventions.
