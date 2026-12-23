# Iris « Ravigote » : fiche de fabrication (V3)

La fiche d'origine, validée par l'utilisateur, est dans DESIGN.md (« Iris « Ravigote », la saucière »).
Ce document la complète et la remplace là où il diffère.

## Changements dus aux règles posées depuis par l'utilisateur

- **Aucun recul des ennemis.** Mousse au bicarbonate : **Gonflé**, l'ennemi enfle et décolle de quelques
  centimètres ; il flotte sur place, attaque 40 % moins vite. Grasse : **Glissant**, son prochain pas
  ou le prochain coup de Gaspard le fait tomber sur place (étourdi 1 s, une fois).
  Émulsion : les effets passent aux voisins, personne n'est déplacé.
- **Soins en PV fixes**, tirés de la Récupération ; seul l'équipement soigne en %.
- **Niveau graphique de Gaspard** (STYLE.md) pour le modèle, les sauces et l'interface.

## Décisions de conception

- **Arrivée** : après le Pot-au-feu Suprême, avec trois sauces : piquante, acide, grasse. Les trois autres se
  gagnent sur des caïds de l'izakaya et se cuisinent avec les ingrédients par type.
- **Rôle** : préparer et contrôler. Deux héros frappent en même temps : dégâts totaux du duo visés à environ
  1,5 fois Gaspard seul ; le reste de sa valeur vient des réactions et des effets sur Gaspard.
- **PV** : elle ne se fait pas frapper au contact ; seuls les projectiles et les caïds la visent. À terre, elle se relève
  après 8 s ; le combat n'est perdu que si Gaspard tombe.
- **Place à l'écran** : derrière Gaspard, à gauche et un peu vers le fond, jamais cachée ni gênante.

## Répartition

- **Modèle** : src/render/iris*.ts, src/content/cosmetics-iris.ts
- **Chimie** : src/game/sauces.ts, reactions.ts, iris.ts, talents-iris.ts, src/content/lines-iris.ts
- **Effets et sons** : src/render/sauce-fx.ts, src/ui/iris-*.ts, src/core/sauce-sfx.ts
