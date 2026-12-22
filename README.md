# Web Gamio

Petits jeux à jouer dans le navigateur, publiés sur GitHub Pages.

<p align="center">
  <a href="https://guillaumejolystivers.github.io/web-gamio/">
    <img src="https://img.shields.io/badge/%E2%96%B6%20Jouer%20maintenant-Ouvrir%20Web%20Gamio-ffcc33?style=for-the-badge&labelColor=0f1020" alt="▶ Jouer maintenant : ouvrir Web Gamio">
  </a>
</p>

| Jeu | Lien |
|---|---|
| Orbitale (arcade 2D) | [▶ Jouer](https://guillaumejolystivers.github.io/web-gamio/games/arcade/) |
| Coreground (street-racing 3D en monde ouvert) | [▶ Jouer](https://guillaumejolystivers.github.io/web-gamio/games/coreground/) |
| Cuisine en guerre (idle beat them all 3D) | [▶ Jouer](https://guillaumejolystivers.github.io/web-gamio/games/idle-beatemup/) |
| Les Lanternes de Brumeterre (RPG 2D au tour par tour) | [▶ Jouer](https://guillaumejolystivers.github.io/web-gamio/games/rpg/) |
| NÉANT//PROTOCOLE (FPS roguelite 3D) | [▶ Jouer](https://guillaumejolystivers.github.io/web-gamio/games/roguelite/) |

## Développement

- Chaque jeu vit dans `games/<slug>/` avec un `game.json`.
- `node scripts/build-site.mjs` construit le site dans `_site/`.
- Le déploiement est automatique à chaque push sur `main`
  (Réglages du dépôt → Pages → Source : **GitHub Actions**).

Voir `CLAUDE.md` pour les conventions.
