# NÉANT//PROTOCOLE — consignes de session

Complète le CLAUDE.md racine (ce fichier ne concerne que `games/roguelite/`).

## Mise en ligne

- Ne fusionner sur `main` (déploiement GitHub Pages) que sur demande explicite de l'utilisateur.
- Procédure : `git fetch origin main && git checkout -B main origin/main && git merge --no-edit claude/game-roguelite && git push origin main`,
  puis suivre le workflow (`gh api repos/guillaumejolystivers/web-gamio/actions/runs?head_sha=<sha>`) jusqu'à `success`.

## Bible du jeu : à mettre à jour à CHAQUE mise en ligne

Règle demandée par l'utilisateur : après chaque déploiement réussi sur `main`, mettre à jour
la bible **sans attendre qu'il le demande**, dans le même tour.

- Bible : document Claude Docs https://claude.ai/artifact/2koxsoz9m1PJRJ65SJBMhL
  (projet `0e37101f-8934-42a7-bcea-1173a007f2b3`, onglet / nœud `fed16259-87a7`).
- À mettre à jour selon ce qui a été livré : sections concernées (classes, bestiaire, zones,
  station, direction artistique, commandes, lore…), le paragraphe « La vX.Y est en ligne »
  de la feuille de route et une nouvelle ligne en tête du tableau « Versions livrées ».
- Relire d'abord les blocs à modifier (lecture `view` avec `sinceRev`, ou `search`), puis
  éditer directement (document créé pour ce projet, pas de suggestions).
- Garder la cohérence avec DESIGN.md et ROADMAP.md, mis à jour dans le même commit que le code.

## Rappels

- Textes et commits en français ; commits terminés par les lignes d'attribution de la session.
- Vérifier avec Playwright (Chromium) et le bot `tests/bot.mjs` avant de pousser.
- Atelier de test pour l'utilisateur : `?test` dans l'adresse (sauvegarde séparée, panneau F9). Ajouter
  au panneau (`src/ui/testlab.ts`) un raccourci pour chaque nouvelle fonction difficile à atteindre.

## Serveur de coopération (`server/`)

- Mise en relation de la coop (salons à code, partie rapide, relais de secours) : Node + `ws`, hors du
  site statique (le build Vite ne l'embarque pas). Voir `server/README.md`.
- Il tourne dans la VM de Choix Film, derrière Tailscale Funnel (`/neant`) ; l'adresse est
  `COOP_SERVER_DEFAULT` dans `src/core/matchServer.ts`. Le déploiement se fait depuis le PC de
  l'utilisateur (`server/deploy/deploy-vm.ps1`) : la session n'a pas accès à son réseau.
- Tests : `cd server && npm test`, puis le jeu avec `?coop=ws://localhost:8788` contre un serveur
  local (`ALLOWED_ORIGINS=http://localhost:8080 npm start`).
