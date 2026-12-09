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
