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

## Chimie : chiffres finals (ils remplacent les valeurs ci-dessus)

Code : `game/sauces.ts`, `reactions.ts`, `iris.ts`, `talents-iris.ts`, `content/lines-iris.ts`.
Le mode d'emploi du branchement est en tête de `reactions.ts`, `iris.ts` et `talents-iris.ts`.
Au branchement, verser aussi `TYPES_IZAKAYA` dans `ENEMY_TYPES` (sensibilités en région 2).

Attaque d'Iris : 0,75 × celle de Gaspard ; PV 0,7 × ; à terre 8 s, relève à 60 %.

| Sauce | Dégâts | Cadence | Portée | Durée | Effet | Fort / faible | Obtention |
|---|---|---|---|---|---|---|---|
| Piquante | 0,56 | 0,75 s | 7 m | 4 s | brûlure 0,2 × att./s | lipide ×1,3 / fruit ×0,85 | arrivée |
| Acide | 0,46 | 0,70 s | 6,5 m | 5 s | garde et boucliers : reste 65 % (caïd 75 %), ronge la carapace | protéine ×1,3 / fruit ×0,85 | arrivée |
| Grasse | 0,65 | 0,50 s | 6 m | 6 s | chute : étourdi 1 s (toutes les 6 s au plus) | légume ×1,2 / lipide ×0,85 | arrivée |
| Sucrée | 0,80 | 0,65 s | 6 m | 4 s | marche ×0,55, attaque ×0,85 | glucide ×1,3 / lipide ×0,9 | Capitaine Daurade |
| Salée | 0,52 | 0,65 s | 7 m | 6 s | soins ×0,4, dégâts subis +4 % | légume ×1,3 / glucide ×0,9 | Père Saumure |
| Mousse | 0,60 | 0,85 s | 5,5 m | 3 s | flotte 2 s, attaque ×0,6, savonne l'encre | fruit ×1,3 / protéine ×0,9 | Colonel Caillé |

| Réaction (ordre plein) | Effet plein (ordre inverse : la moitié) |
|---|---|
| Grasse → piquante | brûlure 1 × att./s 6 s, puis 2 voisins à 55 % |
| Sucrée → piquante | figé 2,5 s ; coup lourd ×2,6 (caïd ×1,45) et éclats 1,8 × att. sur 3 voisins |
| Mousse → acide | 3 × att., 5 cibles, rayon 1,8 m, 2 crans de carapace |
| Acide → grasse | corrosion et glissade 6 s sur la cible et 3 voisins, 0,8 × att. |
| Salée → acide | dégâts subis +12 %, critique +8 pts, 5 s |

Règles du moteur : **la sauce du dessus réagit** (la dernière posée) ; deux couches au plus par
ennemi ; une même réaction attend 3 s (caïd 5 s) sur la même cible ; un effet propagé ne réagit
pas et ne se repropage pas. Marée : rince sauces, feu et caramel ; la marinade reste.
Caïds : tout ce qu'Iris leur fait passe à 60 % ; une réaction au plus 6 % de leurs PV, les
brûlures 2 % par seconde ; figés 0,8 s puis 8 s d'immunité ; dégâts subis au plus +20 %.

**Variété** : comme Gaspard, chaque sauce différente au-delà de la 3e ajoute 5 % aux dégâts
d'Iris (`varietyMul`). La meilleure boucle de six égale la meilleure de cinq, et encaisse moins.

**Talents** (branche complète / sans le majeur, sur une chaîne adaptée, mêlée) : Pyromane
+22 % / +19 % (caïd +15 %), Acidulée +21 % / +9 % (caïd +16 %), Liante +22 % / +13 %.

**Chaîne recommandée** : remplit tous les emplacements ; poids de paires précalculés
(`ALONE`, `NEXT`, `SKIP`, `TRIOS` dans `iris.ts`), quelques millisecondes. Ces tables sont à
recalculer si les chiffres des sauces changent.
