# Nouveaux coups : Iris (18 tirs) et Noé (35 gestes)

Conception sur papier, aucun code du jeu modifié. Chiffres de départ, à caler par simulation.
Règles communes : aucun ennemi repoussé, pas de sang, soins en PV fixes.

## 0. Décisions à retenir
- **Iris** : 9 sauces × 2 façons de tirer. La chaîne reste à **9 emplacements, une sauce par emplacement** ; on choisit sa forme. Une sauce ne figure jamais sous ses deux formes.
- **Noé** : 10 gestes de HEROS3 inchangés + 25. **7 gestes partent et 7 arrivent par famille**, et les 25 paires « prend → finit » existent.
- Les sauces, les 8 réactions, les sensibilités et la maîtrise par sauce ne changent pas.

## 1. Iris : 18 tirs

### 1.1 La même sauce sous ses deux formes dans la chaîne ? Non
1. La sauce est l'identité : mêmes réactions, donc la seconde forme ne change que la livraison.
2. Avec les deux formes, on jouerait grasse, piquante, grasse bis, piquante bis : huile pimentée un tir sur deux, et les formes de zone contournent le repos de réaction, qui est **par cible**.
3. Aucune place à ajouter, `uniqueSauceChain` reste valable, l'interface et la sauvegarde restent simples.

**Règles des formes à plusieurs cibles** (à écrire dans le moteur) :
- Seule la **cible principale** peut déclencher une réaction (au plus une par tir).
- Les cibles secondaires sont **nappées** : la sauce se pose sans réagir. Si elles portent déjà un partenaire de réaction, rien n'est posé (la préparation est conservée, aucune paire gratuite).
- Tir en plusieurs impacts : la sauce, la carapace, le critique, la maîtrise et les talents « à chaque tir » comptent **une fois**.
- Une seule zone au sol à la fois (flaque ou rideau) ; la nouvelle remplace l'ancienne. Une zone nappe chaque ennemi une fois.
- Une préparation **posée par nappage** (voisin ou zone) n'est qu'à moitié faite : la réaction qu'elle déclenche est **à demi**, même dans le bon ordre. Un tir direct sur la même sauce la rend entière. (Exception : « Marinade express ».)

### 1.2 Les 9 tirs actuels (inchangés)
| Sauce | Dégâts × att. d'Iris | Cadence | Portée | Une cible, par s |
|---|---|---|---|---|
| Piquante | 0,56 | 0,75 s | 7 | 0,75 (+ brûlure) |
| Acide | 0,46 | 0,70 s | 6,5 | 0,66 |
| Grasse | 0,65 | 0,50 s | 6 | 1,30 |
| Sucrée | 0,80 | 0,65 s | 6 | 1,23 |
| Salée | 0,52 | 0,65 s | 7 | 0,80 |
| Mousse | 0,60 | 0,85 s | 5,5 | 0,71 |
| Chien | 0,62 | 0,65 s | 6,5 | 0,95 |
| Coco givrée | 0,74 | 0,75 s | 6 | 0,99 |
| Boucanée | 0,68 | 0,65 s | 6,5 | 1,05 |

### 1.3 Les 9 secondes formes
Principe : autre chose que la forme de base, à puissance voisine (au plus +10 % sur la meilleure chaîne). « Par s » : cible principale / total si tout touche. Les valeurs en vigueur sont celles de `src/game/formes.ts`, réglées au banc.

| Sauce : nom | Ce qu'on voit | Geste du corps | Dégâts | Cadence | Portée, cibles | Par s | Effet propre (sauce et réactions inchangées) |
|---|---|---|---|---|---|---|---|
| Piquante : **La Fontaine à Regrets** (jet continu) | un filet rouge qui ne s'arrête pas et grossit | les deux mains sur un pistolet, talons plantés, le recul la fait reculer en glissant | 5 impacts : 0,10 / 0,13 / 0,16 / 0,19 / 0,24 (0,82) | 1,0 s | 5,5 ; 1 (passe au voisin si la cible tombe) | 0,82 / 0,82 | les 5 sur la même cible : brûlure +25 %, et elle encaisse +12 % (caïd +9 %) pendant 5 s |
| Acide : **La Rondelle Ricochet** (ricochet) | une goutte plate qui rebondit d'aliment en aliment | tir de côté à la hanche, comme un palet, puis elle suit des yeux en comptant | 0,36 puis 0,26 puis 0,18 | 0,75 s | 6,5 ; 3 | 0,48 / 1,07 | les deux premiers corrodés ; les trois ramollis : coups −30 % (caïd −20 %) pendant 5 s |
| Grasse : **Le Parquet au Beurre** (flaque) | une flaque dorée qui s'étale devant la mêlée | accroupie, elle étale au ras du sol en demi-cercle | 0,50 à chacun | 0,95 s | 5 ; 3 dans 1,2 m | 0,53 / 1,58 | flaque 5 s : qui y entre tombe, étourdi 0,9 s (caïd 0,4 s), et il est nappé |
| Sucrée : **La Praline à Retardement** (bombe) | une boule de caramel collée qui gonfle, « tic », puis éclate en 1,2 s | lancer par-dessus la tête, puis elle se bouche les oreilles | 1,15 ; 0,60 aux voisins | 1,0 s | 6 ; 1 + 2 dans 1,5 m | 1,15 / 2,35 | voisins collants ; la réaction a lieu à l'éclatement |
| Salée : **L'Averse de Gros Sel** (pluie en cloche) | une gerbe blanche monte, retombe en grains sur l'arrière | genou avancé, pistolet à la verticale, puis elle ouvre un parapluie imaginaire | 0,25 à chacun | 1,0 s | 8 ; 3, ligne arrière d'abord | 0,25 / 0,75 | desséché sur tous : les soutiens sont atteints |
| Mousse : **Le Cumulus Savant** (nuage) | un petit nuage qui dérive lentement le long de la file | elle souffle dessus puis le pousse des deux paumes | 0,145 à chaque traversé | 1,2 s | 7 ; 4 | 0,12 / 0,48 | gonfle au passage (immunité normale) |
| Chien : **Le Confetti d'Oignon-Pays** (éventail) | trois giclées vertes et des brins qui volent | pas chassé, bras qui balaie à plat d'un bout à l'autre | 0,48 ×3 | 0,8 s | 4,5 ; 3 | 0,60 / 1,80 | Mordant entier sur les trois |
| Coco givrée : **La Boule Polaire à Roulettes** (boule au sol) | une boule blanche qui roule, grossit et laisse du givre | geste de joueur de boules, puis elle souffle sur ses doigts | 0,70 / 0,55 / 0,45 | 1,1 s | 6,5 ; 3 en ligne | 0,64 / 1,55 | les trois gelés 1,5 s sur place (caïd compris, puis 3 s de répit), givrés, mèches éteintes |
| Boucanée : **Le Rideau Qui Pique** (écran) | un mur de fumée ambrée devant la mêlée | à reculons, elle agite son tablier comme pour chasser une fumée qu'elle fabrique | 0,38 une fois par ennemi | 1,2 s | 4 ; 4 | 0,32 / 1,27 | rideau 4 s : arrête un projectile puis se déchire ; qui est dedans est enfumé |

**Où chaque seconde forme est le bon choix** (mesuré en combat à deux, contre la forme de base de la même sauce) :

| Situation | Formes |
|---|---|
| Caïd | Fontaine (un peu plus de dégâts), Boule Polaire (moins de PV perdus) |
| Mêlée | Parquet et Boule Polaire (protection), Ricochet et Praline (dégâts) |
| Longue file | Confetti (dégâts), Parquet (protection) |
| Tireurs à l'arrière | Rideau (projectiles arrêtés), Averse, Cumulus |
| Équipe en danger | Rideau, Cumulus |

**Chaîne recommandée** : trois réglages, **Caïd / Mêlée / Défense** ; chacun choisit la chaîne et les formes (sans forme cuisinée, seule la chaîne change).

### 1.4 Apprentissage et coût
La seconde forme demande la sauce de base, une **fiche** (caïd) et une **cuisine**. La maîtrise est **partagée** entre les deux formes. La Grande Tournée garde la fiche, pas la cuisine (comme le reste).

| Seconde forme | Fiche | Cuisine |
|---|---|---|
| Fontaine à Regrets | Marquis Matsutake, V1 | 40 légume, 20 lipide, 3 épice |
| Parquet au Beurre | Dame Kinchaku, V1 | 40 lipide, 20 glucide, 3 épice |
| Rondelle Ricochet | Grand-Père Lambi, V1 | 40 protéine, 20 fruit, 3 épice |
| Praline à Retardement | La Veuve Tourment d'Amour, V1 | 40 glucide, 20 fruit, 3 épice |
| Averse de Gros Sel | Père Saumure, V2+ | 60 légume, 25 protéine, 5 épice |
| Cumulus Savant | Colonel Caillé, V2+ | 60 protéine, 25 glucide, 5 épice |
| Confetti d'Oignon-Pays | Grand Dessalé, V2+ | 60 protéine, 25 légume, 5 épice |
| Boule Polaire | Quartier-Maître Coco, V2+ | 60 fruit, 25 lipide, 5 épice |
| Rideau Qui Pique | Boucan le Fumé, V2+ | 60 protéine, 25 lipide, 5 épice |

## 2. Noé : 35 gestes

Même format que HEROS3 : coups × dégât en multiple de l'attaque de Gaspard (voir point à trancher n° 3), Paré de base 1 cran tous les 3 coups, « +N Paré » en plus. Familles : éminceur, petit (office, bec d'oiseau, économe, canneleur), pain, désosseur (et huîtres), filet. **Fusil et ciseaux** ne font pas une sixième couleur : ils sortent dans la main libre.

### 2.1 Les 10 de HEROS3 (inchangés)
| Geste | Prend → finit | Coups × dégât | Cibles | Effet |
|---|---|---|---|---|
| Tailler en sifflets | éminceur → filet | 6 × 0,17 | 2 | +2 Paré |
| Chiffonnade | éminceur → petit | 10 × 0,09 | 1 | +1 Paré tous les 2 coups |
| Mirepoix | pain → éminceur | 5 × 0,24 | 3 | ôte 1 cran de carapace |
| Paysanne | pain → éminceur | 8 × 0,12 | 4 | +1 Paré à chacun |
| Bâtonnets | désosseur → pain | 9 × 0,14 | 1 | +30 % sur tireurs et caïds |
| Jardinière | filet → petit | 12 × 0,09 | 5 | 3 touchés : 1 appui rendu |
| Tourner | petit → désosseur | 7 × 0,16 | 1 | le 7e coup est critique |
| Canneler | petit → filet | 8 × 0,12 | 2 | garde −50 % 3 s |
| Habiller | filet → désosseur | 5 × 0,20 | 1 | intouchable ; −20 % d'attaque 4 s |
| Peler à vif | désosseur → pain | 11 × 0,11 | 1 | +4 % par cran, puis +3 Paré |

### 2.2 Les 25 nouveaux
**Se prend avec : éminceur**

| Geste (lame) | Prend → finit | Coups × dégât | Durée | Cibles | Effet |
|---|---|---|---|---|---|
| **Coup de fusil** (éminceur + fusil) | éminceur → éminceur | 6 × 0,11 | 0,75 s | 1 | les 3 gestes suivants posent +1 Paré |
| **Julienne** (éminceur) | éminceur → petit | 14 × 0,07 | 0,9 s | 1 | coups les plus serrés : chaque critique pose +1 Paré |
| **Concasser** (éminceur) | éminceur → pain | 7 × 0,13 | 0,9 s | 3 | étourdit 0,4 s |
| **Débrider** (éminceur + ciseaux) | éminceur → désosseur | 6 × 0,15 | 0,85 s | 2 | coupe tous les liens de nouilles (les trois héros) ; éteint une mèche |
| **Rouelles** (éminceur) | éminceur → filet | 9 × 0,11 | 0,9 s | 3 | traverse vers le 2e rang (un tireur derrière est touché) |

**Se prend avec : petit**

| Geste (lame) | Prend → finit | Coups × dégât | Durée | Cibles | Effet |
|---|---|---|---|---|---|
| **Monder** (office) | petit → éminceur | 8 × 0,12 | 0,85 s | 2 | en croix : les crans de la cible ne repoussent plus 5 s |
| **Dents de loup** (office) | petit → petit | 10 × 0,1 | 0,8 s | 2 | zigzag : +1 appui rendu si la cible avait 5 crans |
| **Copeaux** (économe) | petit → pain | 12 × 0,08 | 0,9 s | 3 | +1 Paré à chacun |
| **Historier** (bec d’oiseau) | petit → désosseur | 9 × 0,11 | 0,9 s | 1 | étoile : cible « marquée » 4 s, ripostes et Gaspard +10 % sur elle |
| **Zester** (canneleur) | petit → filet | 11 × 0,09 | 0,8 s | 2 | aveugle 1,5 s : le prochain coup de la cible rate |

**Se prend avec : pain**

| Geste (lame) | Prend → finit | Coups × dégât | Durée | Cibles | Effet |
|---|---|---|---|---|---|
| **Écroûter** (pain) | pain → petit | 6 × 0,19 | 0,9 s | 2 | ôte 1 cran de carapace ; ignore la garde |
| **Croûtons** (pain) | pain → pain | 12 × 0,09 | 0,95 s | 3 | les KO font sauter des croûtons : 0,15 sur les voisins |
| **Casser la croûte de sel** (talon du couteau à pain) | pain → désosseur | 4 × 0,26 | 0,85 s | 2 | boucliers de soutien −50 % de PV |
| **Araser** (pain) | pain → désosseur | 7 × 0,14 | 0,95 s | 5 | à hauteur de tête : toute la mêlée ; +25 % sur les cibles à moins de 3 crans |
| **Ouvrir en deux** (pain) | pain → filet | 6 × 0,17 | 0,85 s | 1 | +4 Paré d’un coup (l’ouvreur de boucle) |

**Se prend avec : désosseur**

| Geste (lame) | Prend → finit | Coups × dégât | Durée | Cibles | Effet |
|---|---|---|---|---|---|
| **Dénerver** (désosseur) | désosseur → éminceur | 8 × 0,13 | 0,9 s | 1 | −30 % d’attaque 4 s ; +25 % sur les costauds |
| **Manchonner** (désosseur) | désosseur → éminceur | 7 × 0,15 | 0,85 s | 2 | +25 % sur tireurs et soutiens |
| **Détacher la noix** (couteau à huîtres) | désosseur → petit | 5 × 0,21 | 0,85 s | 1 | ôte 2 crans de carapace ; bouclier de soutien ignoré |
| **Crapaudine** (désosseur + ciseaux) | désosseur → désosseur | 10 × 0,11 | 0,95 s | 2 | les crans de la cible passent au voisin à sa mort |
| **Dégraisser** (désosseur) | désosseur → filet | 9 × 0,11 | 0,85 s | 1 | la cible ne reçoit plus de soins 4 s ; +2 Paré si elle est soignée ou cupide |

**Se prend avec : filet**

| Geste (lame) | Prend → finit | Coups × dégât | Durée | Cibles | Effet |
|---|---|---|---|---|---|
| **Escaloper** (filet) | filet → éminceur | 7 × 0,14 | 0,9 s | 3 | en biais : critique +15 % |
| **Dépouiller** (filet) | filet → petit | 4 × 0,23 | 0,85 s | 1 | l’arrachée : le dernier coup ôte la carapace entière si Paré ≥ 6, sinon +2 Paré |
| **Portefeuille** (filet) | filet → pain | 8 × 0,13 | 0,85 s | 2 | ouvre : la cible prend les critiques à +25 % de dégâts 4 s |
| **Goujonnettes** (filet) | filet → pain | 13 × 0,08 | 0,95 s | 4 | 13 lanières réparties ; la recharge d’appui avance de 1 s |
| **Quadriller** (filet) | filet → filet | 12 × 0,085 | 0,9 s | 1 | +2 Paré ; les brûlures et réactions d’Iris sur elle +15 % |

Précisions : « ligne arrière » passe par la consigne de saut, inchangée. « Marquée » et les autres malus ne se cumulent pas avec eux-mêmes et respectent les plafonds de HEROS3 §5 (+50 %, +25 % sur caïd). Étourdissements et pertes d'attaque : 40 % de leur durée sur un caïd.

**Maîtrise d'un geste** (mêmes courbes) : niv. 3 +1 cible ; niv. 6 +1 cran de Paré ; niv. 10 dégâts +10 %.

### 2.3 Contrôle du graphe
Script : `dominos.mjs` (`node dominos.mjs`), sortie complète dans `dominos.txt`, même dossier.
- 35 noms uniques ; 7 sortants et 7 entrants par famille ; les 25 paires existent.
- Chacun des 35 gestes figure dans une boucle parfaite à 4, 6, 8 et 10.
- Une cible : 0,88 à 1,48 par seconde (moyenne 1,15). Mêlée : 0,88 à 2,87 (moyenne 1,77). 8,3 coups par geste en moyenne.
- Pas de boucle écrasante : entre la 1re et la 10e boucle trouvées, 1 à 7 % à 4 emplacements, moins de 2,5 % à 6, 8 et 10. Caïd, mêlée et ligne arrière ont des gagnantes différentes.
- Chaque geste atteint au moins 94 % de la meilleure boucle à 6 dans un des trois cas.
- Seule exception de budget : **Mirepoix** (inchangé) est fort sur une cible et en mêlée ; à surveiller.
- Limite : modèle simplifié (ni maîtrise, ni talents, ni capacités, apport du duo forfaitaire), recherche en faisceau. À refaire avec le vrai code.

## 3. Acquisition

### 3.1 Règles
- Une fiche tombe quand on bat le caïd dans la version demandée **ou plus haute**, avec le héros dans l'équipe. **Rien de rétroactif** : un vétéran rebat le caïd, il n'y a pas d'avalanche au chargement.
- Au plus une fiche Noé et une fiche Iris par caïd et par combat. Si un caïd doit les deux versions d'un coup, la V1 d'abord.
- Le Carnet dit où aller : « Vaincre Big Ruta en V2 ».
- Fiche puis cuisine, comme les coups de Gaspard (prix sur l'échelle du lélé). Grande Tournée : fiches gardées, cuisine à refaire ; les 4 gestes de départ restent.
- Les caïds et fiches existants ne bougent pas. `sheetsOnKill` doit recevoir la version.

### 3.2 Noé, V1 de la Cambuse : un geste par stage
4 à l'arrivée (sifflets, jardinière, canneler, paysanne), puis :

| Stage | Caïd | Geste | Cuisine |
|---|---|---|---|
| 1-5 | Barbe-Manioc | Portefeuille (ajout) | offert tout prêt (referme la première boucle, à 5) |
| 1-6 | Plantain | Chiffonnade | 26 glucide, 1 épice |
| 1-7 | Giraumon | Tourner | 28 légume, 1 épice |
| 1-8 | Coco | Manchonner (ajout) | 26 fruit, 1 épice |
| 1-9 | Bondamanjak | Bâtonnets | 30 fruit, 2 épice |
| 1-10 | Boucan | Habiller | 32 protéine, 2 épice |
| 1-11 | Gros Bokit | Mirepoix | 34 glucide, 2 épice |
| 1-12 | La Veuve | Monder (ajout) | 34 glucide, 2 épice |
| 1-13 | Commodore | Peler à vif | 36 protéine, 3 épice |

Contrôlé par le script : boucle parfaite de 5 dès 1-5, de 8 dès 1-8, de 10 à 1-13. Seul Tourner reste hors boucle pendant un stage (1-7). Au départ, la chaîne est volontairement cassée (HEROS3).

### 3.3 Noé, V2 (12 gestes) et V3 (10 gestes)
Prix V2 : 45 du type principal + 12 d'un second + 3 épice. V3 : 65 + 20 + 5.

| Version | Restaurant | Geste ← caïd (types : principal + second) |
|---|---|---|
| V2+ | Bistrot | Copeaux ← Big Ruta (lég + prot) ; Julienne ← Tonton Oignon (lég + fruit) ; Dénerver ← Baron Entrecôte (prot + lip) ; Crapaudine ← Madame Magret (prot + lég) |
| V2+ | Izakaya | Escaloper ← Capitaine Daurade (prot + lég) ; Détacher la noix ← Mère Huître (prot + lip) ; Rouelles ← Père Binchotan (prot + glu) ; Dents de loup ← Maman Kamameshi (glu + lég) |
| V2+ | Cambuse | Dépouiller ← Vivaneau (prot + lég) ; Débrider ← Madame la Langouste (prot + fruit) ; Concasser ← Barbe-Manioc (glu + lég) ; Croûtons ← Gros Bokit (glu + lip) |
| V3+ | Bistrot | Dégraisser ← Vieux Sec (lip + prot) ; Ouvrir en deux ← l'Opéra (glu + lip) ; Araser ← Mamie Clafoutis (glu + fruit) ; Historier ← Saint-Honoré (glu + lip) |
| V3+ | Izakaya | Coup de fusil ← Duc Croustillant (lip + prot) ; Quadriller ← Maître Poulpe (prot + lég) ; Casser la croûte de sel ← Père Saumure (lég + fruit) |
| V3+ | Cambuse | Goujonnettes ← Grand Dessalé (prot + lég) ; Zester ← Plantain (glu + fruit) ; Écroûter ← Commodore (prot + glu) |

Total : 4 offerts + 9 en V1 + 12 + 10 = 35. Iris : 9 actuels + 4 secondes formes en V1 + 5 en V2 = 18. Le Bistrot V2 (niveaux 14 à 26) est facile pour qui arrive de la Cambuse : quatre fiches rapides, freinées par les épices.

## 4. Animation

Chaque famille partage un squelette (appuis, rythme, retour en garde, sortie du couteau suivant) ; chaque geste a sa **signature** : silhouette, trajectoire ou accessoire que les autres n'ont pas.

### 4.1 Noé : 25 gestes, 6 familles
| Famille | Base commune | Geste : signature |
|---|---|---|
| A. Billot (4) | bas, mains serrées, rafale verticale | **Julienne** : les doigts repliés en griffe reculent à chaque coup. **Concasser** : il tient la pointe d'une main, bascule le couteau en arc. **Croûtons** : scie horizontale puis quadrillage, miettes qui sautent. **Dents de loup** : zigzag, les épaules suivent gauche-droite. |
| B. Grande passe (4) | pas glissé, lame à plat, long arc | **Rouelles** : avance par petits bonds, rondelles en file derrière lui. **Araser** : une seule fauche à hauteur de tête, un tour complet sur un pied. **Escaloper** : couché en biais, la lame presque parallèle au sol. **Dépouiller** : il coince un bout du pied et tire en reculant, arrachée finale. |
| C. Travail en main (5) | debout, coudes près du corps, poignet qui tourne | **Monder** : croix, puis il tire la « peau » à deux doigts. **Historier** : langue tirée, petites étoiles de profil. **Zester** : long ruban en spirale qu'il fait claquer. **Copeaux** : économe à bout de bras, copeaux en fontaine. **Détacher la noix** : torsion du poignet, « clac », la main en coupelle. |
| D. Pointe et contournement (4) | fente, coups d'estoc, il passe sur le côté | **Manchonner** : raclette vers soi en remontant. **Dénerver** : un long filet tiré entre deux doigts. **Dégraisser** : petits coups en glissant à genoux. **Croûte de sel** : quatre coups de talon, puis le couvercle qui se soulève. |
| E. Outil à deux mains (3) | les deux mains occupées devant la poitrine | **Fusil** : aiguisage croisé très rapide, étincelles, puis une taille. **Débrider** : ciseaux « clic clic », la ficelle qu'on déroule en grand. **Crapaudine** : il longe de bas en haut aux ciseaux puis ouvre des deux bras. |
| F. Ouverture (5) | lame horizontale puis écartement | **Ouvrir en deux** : main à plat sur le dessus, scie au milieu, soulève le chapeau. **Portefeuille** : ouvre comme un livre, referme d'un doigt. **Écroûter** : quatre faces en tournant d'un quart à chaque fois. **Goujonnettes** : treize lanières en reculant, il les compte de la tête. **Quadriller** : deux passes croisées à 45°, pose de peintre. |

Règle de contrôle : deux gestes d'une même famille diffèrent sur au moins deux points parmi hauteur, direction, nombre de mains, déplacement.

### 4.2 Iris : 9 tirs, 3 familles (mains droite et gauche par la même fonction)
| Famille | Base commune | Signature par tir |
|---|---|---|
| Jet tenu (2) | appuis larges, visée continue | Fontaine : glisse en arrière. Cumulus : souffle et pousse des paumes. |
| Lancer (4) | armé, détente, suivi | Ricochet : à la hanche. Praline : par-dessus la tête, oreilles bouchées. Confetti : balayage en pas chassé. Boule : roulé au sol sur une jambe. |
| Arrosage de zone (3) | le corps décrit un arc | Parquet : accroupie. Averse : bras à la verticale. Rideau : à reculons, tablier secoué. |

### 4.3 Charge par lot (volumes, pas des durées)
| Lot | Contenu | Volume estimé |
|---|---|---|
| Noé A + B | 8 gestes | ~170 lignes |
| Noé C + D | 9 gestes | ~190 lignes |
| Noé E + F | 8 gestes, fusil et ciseaux en main libre | ~180 lignes |
| Iris | 9 gestes | ~230 lignes |
| Effets Iris | jet, ricochet, flaque, bombe, pluie, nuage, éventail, boule, rideau | 9 effets, ~300 lignes |
| Effets Noé | réutiliser traînées et épluchures ; accessoires (copeaux, ficelle, couvercle, ruban) instanciés | ~200 lignes |

Repères : un geste de Noé actuel fait environ 20 lignes (`noe-gestes.ts`).

## 5. Interface (téléphone d'abord)

**Noé, 35 gestes**
- Chaîne en ruban de dominos à deux couleurs, raccords allumés, défilement horizontal.
- 5 onglets « Se prend avec » : **7 gestes par onglet**, sans long défilement. Couleur + pictogramme du couteau (jamais la couleur seule).
- En touchant un emplacement, l'onglet qui raccorde avec le précédent s'ouvre ; ceux qui raccordent aussi avec le suivant sont marqués « des deux côtés ».
- Filtres : Raccorde · Paré · Ligne arrière · Mêlée · Maîtrise. Gestes non appris groupés en bas avec leur source.
- Ligne de 56 px : pictogramme, nom, finit (pastille), coups × total, cibles ; détail à l'appui long.

**Iris, 18 tirs** : 9 lignes, une par sauce, avec un sélecteur à deux boutons (forme de base / seconde, cadenas et source sinon). La forme choisie vaut pour la chaîne, les règles « si… alors… » et le Grand nappage. La chaîne montre l'icône de la forme sous la couleur de la sauce.

**Chaîne recommandée**
- Noé : recherche en faisceau comme `recommendChain`, gestes connus, avec Cadence, Paré et dégainage ; trois réglages « Caïd / Mêlée / Ligne arrière » selon la consigne. Précalculer au changement, pas à chaque ouverture.
- Iris : garder `NEXT`/`SKIP` (les réactions ne changent pas), passer `ALONE` à 18 valeurs, puis choisir les formes (512 combinaisons au plus). `TRIOS` reste la base, la forme corrige. Recaler sur le banc.

**Maîtrise et talents**
- Iris : maîtrise par sauce inchangée, `IRIS_MASTERY_POINTS` aussi.
- Noé : maîtrise par geste ; points de talent sur les paliers `MASTERY_POINTS` (14), à vérifier avec 35 gestes.
- Talents d'Iris à adapter : Décapant et Zeste (cible principale seulement), Casse-carapace (une fois par tir), Braise (un attisement par tir), Goûte-moi ça (nappage à 1 coup), « La goutte de trop » et « Paquet-cadeau » (nappent sans réagir). Les talents « à chaque tir » se déclenchent moins avec les formes lentes : normal.
- Talents de Noé (HEROS3) : « Joker » vaut pour tout geste qui se prend avec un petit ; « Main leste » prend de la valeur tant que la collection est courte ; « À blanc » (12 crans) voir point à trancher n° 4.

**Sauvegarde**
- `heroes.iris` : `forms2` (cuisinées), `sheets2` (fiches), `form` (`Partial<Record<SauceId, 2>>`). `chain` reste une liste de `SauceId`.
- `heroes.noe` : `moves`, `sheets`, `mastery`, `chain`, `slots`, `builds`.
- Les builds gardent les formes. Champs absents = valeurs de départ ; version de sauvegarde +1 ; identifiants inconnus nettoyés. Aucune donnée existante renommée.

## 6. Lots, ordre, risques

**Préalables** : fusion Cambuse terminée ; pour Noé, lot 0 « équipe » (HEROS3 §8) et les lots 1 à 2 (modèle et 10 gestes, en cours dans `noe-wt`).

| Ordre | Lot | Fichiers (sous `games/idle-beatemup/src/`) | En parallèle |
|---|---|---|---|
| 1 | **S. Socle** : identifiants, champs de sauvegarde, fiches par version | `core/save.ts`, `game/collection.ts`, `game/iris-shop.ts`, `game/combat.ts` (appel des fiches) | seul, un auteur |
| 2 | **I1** formes et nappage sans réaction | `game/sauces.ts`, `game/reactions.ts`, `game/iris.ts`, `game/duo.ts` | avec N1 |
| 2 | **N1** 35 gestes, Paré, dominos, effets propres | `game/gestes.ts`, `game/noe.ts`, `game/pare.ts` | avec I1 |
| 3 | **I2** gestes d'Iris | `render/iris-tirs-formes.ts` (neuf), une ligne dans `render/iris-tirs.ts` | oui |
| 3 | **I3** effets et sons d'Iris | `render/sauce-fx.ts`, `core/sauce-sfx.ts` | oui |
| 3 | **N2a, N2b, N2c** animations | `render/noe-gestes-ab.ts`, `-cd.ts`, `-ef.ts` (neufs), index dans `noe-gestes.ts` | oui, trois auteurs |
| 3 | **N3** effets et sons de découpe | `render/decoupe-fx.ts`, `core/decoupe-sfx.ts` | oui |
| 3 | **U1** interface d'Iris | `ui/iris-chain.ts`, `ui/iris-icons.ts`, `ui/iris-codex.ts` | oui |
| 3 | **U2** éditeur de dominos | `ui/noe-chain.ts`, `ui/noe-icons.ts` (maquette portrait avant) | oui |
| 4 | **R** chaînes recommandées, talents touchés | `game/iris.ts`, `game/recommend.ts` ou `game/noe-recommend.ts`, `game/talents-iris*.ts` | un auteur, après I1 |
| 5 | **E** simulation, équilibrage, recette mobile | tous | à la fin |

**Risques**
- Le Paré sature vite (moyenne 3,4 crans par seconde et par cible, plafond 10) : les « +N Paré » ne servent qu'au changement de cible.
- Formes de zone + Grand nappage + « Réaction en chaîne ! » : plus d'ennemis saucés, donc un ultime plus fort et plus souvent ; vérifier les plafonds sur caïd.
- Mordant, Enfumé et Givré en zone renforcent la défense de l'équipe : mesurer la survie.
- Variété : +12 % par emplacement au-delà de 6. Si Noé monte à 10, l'inclure dans la visée « 1,35 fois le duo ».
- Coût de rendu : beaucoup de petits coups, zones, nuages ; un chiffre regroupé par cible, géométries instanciées, mesurer le pire cas à trois héros.
- 40 fiches nouvelles (31 pour Noé, 9 pour Iris) sur les mêmes caïds et le même garde-manger que Gaspard : jouer une partie complète pour vérifier le rythme des ingrédients.
- `iris.ts`, `reactions.ts`, `combat.ts` et `save.ts` sont très partagés : un seul auteur à la fois.

## 7. Points à trancher
1. **Iris** : une forme par sauce dans la chaîne (recommandé). L'autre choix, 18 emplaçables avec doublons de sauce, demande de nouveaux garde-fous et un nouvel équilibrage.
2. **Emplacements de Noé** : HEROS3 dit 4 à 8 mais cite aussi des boucles à 10. Recommandé avec 35 gestes : 4 à 10.
3. **Échelle des dégâts de Noé** : le tableau de HEROS3 dit « att. de Gaspard », son texte dit « attaque 0,6 × ». Recommandé : un seul coefficient `NOE.atkMul`, calé pour 1,35 fois le duo ; les tableaux restent relatifs entre eux.
4. **Paré** : garder 1 cran tous les 3 coups, ou tous les 4 pour que les « +N Paré » comptent ?
5. **Boucle cassée** : HEROS3 dit que le meilleur dégât en demande parfois une. Avec 35 gestes, ce n'est plus vrai qu'en début de collection (les meilleures trouvées sont toutes parfaites). Recommandé : l'accepter.

**Tranché (en attendant l'avis de l'utilisateur sur le n° 1)** : 2 → 4 à 10 emplacements ; 3 → coefficient unique `NOE.atkMul` ; 4 → 1 cran tous les 4 coups ; 5 → accepté.
