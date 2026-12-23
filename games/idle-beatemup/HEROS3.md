# Troisième héros — le demi-chef de partie à la découpe

## Consigne de l'utilisateur (à respecter à la lettre)
- Un demi-chef de partie à la découpe. **Double couteau**, beaucoup de dégâts, peu résistant.
- Son focus : d'abord **sauter sur la ligne arrière** pour découper les **tireurs**.
- Il reste fragile, mais avec une mécanique d'**esquive** grâce à son agilité.
- Il **réduit la défense** des ennemis pour infliger plus de dégâts.
- Surtout **beaucoup de petits coups**, plutôt que de gros coups.
- Un personnage jeune, 25 à 30 ans, avec un **harnais de poches à couteaux** : il en a un peu partout sur lui.

---

## Décisions
- **Allure : A « Le Ficelé »**, choisie par l'utilisateur. B et C deviennent des tenues du Vestiaire.
- Retenus par défaut, l'utilisateur ne s'étant pas prononcé (modifiables) : nom **Noé « Sifflet »**, arrivée au
  début du Jardin (après Madame la Langouste).
- À surveiller au modèle : un jeune homme de 27 ans, traits un peu plus marqués que sur les croquis (moins de cils).
  Montrer le modèle 3D à l'utilisateur avant de l'animer.

# Proposition (validée pour l'allure ; aucun code du jeu)

Croquis, dans `/tmp/claude-0/s/800883000982/scratchpad/heros3/` : `planche-personnage.png`,
`planche-variantes.png`, `planche-gestes.png`, `trio-en-jeu.png` (les `.svg` et `.js` sont à côté).
Tous les chiffres sont des points de départ, à caler par simulation.

## 1. Identité

| Prénom et surnom | Idée |
|---|---|
| **Noé « Sifflet »** (recommandé) | on taille les poireaux « en sifflets », en biais ; bref et vif comme lui |
| Basile « Chiffonnade » | des rubans très fins, faits très vite |
| Léandre « Biseau » | il ne coupe jamais droit |
| Aurèle « Demi-Lune » | pour le « demi », et la coupe en demi-lunes |

La suite l'appelle Noé. **27 ans.** Vif, précis, susceptible sur un seul sujet : son grade. Il
compte tout (ses coups, ses couteaux, les années sans augmentation), range tout, et ne tient pas
en place : assis, il épluche ; debout, il est déjà passé derrière quelqu'un.

**Demi-chef de partie.** Dans une brigade, une « partie » est un poste (saucier, rôtisseur,
poissonnier…). Le demi-chef de partie vient après le commis et juste avant le chef de partie :
les responsabilités montent, le titre reste à moitié. Lui tient la partie « découpe ».
Blagues de fond : « La moitié du titre, la totalité du boulot. » Il coupe tout en deux, sauf sa
paie, déjà faite. Il réclame la « deuxième moitié » après chaque boss et obtient un quart.

**Avec Gaspard.** C'était son commis, puis son demi-chef. Gaspard a dit « chef de partie,
bientôt », il y a quatre ans. Noé est parti voir ailleurs et revient « en prestation », avec un
tarif. Ils travaillent sans se regarder, parfaitement : c'est ce qui les énerve tous les deux.
**Avec Iris.** Elle mesure, il coupe à l'œil. Elle veut des échantillons de 4 mm ; il les fait à
3,9 et elle le note. Alliance immédiate contre Gaspard sur la question des pauses.

**Façon de parler.** Des bons de commande : très court, des nombres, le vocabulaire du service
(« Derrière ! », « Ça marche ! », « Deux secondes. »). Il répond « Oui chef » à tout le monde,
Iris et les oignons compris. Gaspard fait des phrases sèches et lasses, Iris des phrases longues
et émerveillées ; Noé ne dépasse presque jamais six mots. **« Derrière ! »** est son cri : ce
qu'on crie en cuisine quand on passe dans le dos de quelqu'un avec un couteau.

### 25 répliques

1. « Derrière ! » (saut)
2. « Demi-chef. Pas demi-portion. »
3. « Douze. Treize. Quatorze. Je compte, moi. »
4. « Ça marche ! » (changement de cible)
5. « Deux secondes, je change de lame. »
6. « Épluché, paré, au suivant. »
7. « Trop épais. Je recommence. » (l'ennemi survit)
8. « Raté. D'un demi. » (esquive)
9. « Pas touche au harnais. » (esquive parfaite)
10. « La ligne arrière, c'est ma partie. »
11. « Il reste un tireur. Il reste. Il restait. »
12. « Le bon couteau, c'est le suivant. »
13. « Qui a rangé mon économe ? Moi ? Pardon. »
14. « Touché ! Ça, c'est hors forfait. » (encaisse)
15. « Je me pose. Une moitié de minute. » (à terre)
16. « Debout. À mi-temps. » (se relève, 50 % de PV)
17. « Un caïd entier. Je prends les deux moitiés. »
18. « Stage fini. On parle de mon grade ? » (victoire)

Dialogues à trois :

19. Iris : « Tu es chef de quelle partie ? » — Noé : « La moitié. » — Gaspard : « Il exagère. »
20. Noé : « Quatre ans que j'attends. » — Gaspard : « La cuisson lente, ça attendrit. » — Iris : « Pas les demi-chefs. J'ai vérifié. »
21. Gaspard : « Reste près de moi. » — Noé : « Derrière ! » — Gaspard : « Voilà. Il a entendu l'inverse. »
22. Iris : « Il me faut des dés de 4 millimètres. » — Noé : « En voilà soixante. » — Iris : « 3,9. » — Noé : « Oui chef. »
23. Noé : « Qui prend les tireurs ? » — Gaspard : « Toi. » — Noé : « Et les caïds ? » — Gaspard : « Toi aussi, jusqu'à ce que j'arrive. »
24. Iris : « Tu as combien de couteaux ? » — Noé : « Neuf. » — Gaspard : « Et de fourchettes pour manger ? » — Noé : « Je mange debout. »
25. Caïd : « À moi, l'équipage ! » — Noé : « Ils sont coupés. » — Gaspard : « De l'équipage ou en quatre ? » — Iris : « Les deux, je confirme. »

## 2. Apparence

**Silhouette (allure A, « Le Ficelé », recommandée)** : mince, bas sur ses appuis, **deux grands
manches croisés en X** derrière les épaules, **chignon ficelé comme un rôti**, une lame dans
chaque main. Gaspard est large et debout avec une seule grande lame ; Iris est longue avec un
panache : rien ne se confond à 60 px (voir `trio-en-jeu.png`).

| Élément | Choix |
|---|---|
| Veste | courte, bleu cobalt `#2f5fc4`, manches courtes retroussées jaune `#f2c12e`, col écru |
| Pantalon | pied-de-poule bleu et blanc (la tenue de cuisine classique) |
| Harnais | cuir fauve `#c97a2b`, deux bretelles, sangle de poitrine, ceinture, étuis de cuisse |
| Coiffure | chignon noir noué à la ficelle alimentaire blanche et rouge, un brin qui pend |
| Détails | pansement bleu de cuisine sur la pommette, poignets de protection, chaussures antidérapantes à semelle safran |

Le bleu n'est porté par aucun autre héros et tranche sur les décors chauds et verts. Dans la
Cambuse (lagon), le harnais fauve et l'anneau au sol le détachent.

**Au repos**, l'éminceur dans la main droite, l'office dans la gauche. Ce ne sont que des
couteaux de cuisine, rangés dans un harnais de travail ; contre des aliments, sans sang.

| Lame | Place | Famille (couleur du manche) |
|---|---|---|
| Éminceur | main droite (étui dans le dos) | éminceur, rouge |
| Office | poitrine gauche, ou main gauche | les petits, jaune |
| Bec d'oiseau | poitrine gauche | les petits |
| Économe | poitrine droite | les petits |
| Canneleur | poitrine droite | les petits |
| Filet de sole (souple) | dos, manche à l'épaule | filet, bleu clair |
| Couteau à pain | dos, croisé avec le filet | pain, bois |
| Désosseur | ceinture, gauche | désosseur, vert |
| Couteau à huîtres | ceinture, droite | désosseur |
| Fusil, ciseaux à volaille | cuisses | (outils) |

**Vestiaire** : les deux autres allures deviennent des tenues. **B « Le Paquetage »** (calot,
veste noire, rouleau à couteaux en bandoulière) ; **C « La Grande Queue »** (queue de cheval
nouée, veste écrue, harnais vert). Puis une panoplie par jalon : « Le Poissonnier » (tablier
ciré), « L'Écailler » (bretelles en cordage), et des looks d'armes (manches en nacre, lames
damassées). Attitudes : il jongle avec l'économe, aiguise au fusil, recompte ses étuis.

## 3. Placement

**Le saut.** Il part de sa place (devant Iris, à côté de Gaspard, un peu vers la caméra), passe
**au-dessus de la mêlée** en 0,45 s (intouchable en l'air, ombre ronde au sol) et retombe
derrière sa cible, tourné vers Gaspard. Les ennemis ne bougent pas : aucun recul.

**Qui il vise**, dans l'ordre : canonnier à la mèche allumée (son atterrissage l'éteint) ;
tireur le plus entamé ; soutien ; ennemi cupide ou porteur de perroquet. Une consigne réglable
peut mettre en tête « les soutiens », « le caïd » ou « la cible de Gaspard ».

- **Tireur collé** : à moins de 1,2 m de Noé, il ne peut plus tirer et gifle (60 % des dégâts).
  Iris et Gaspard sont tranquilles ; Noé, moins.
- **Pas de ligne arrière** : il prend la file en attente (les ennemis au-delà des trois au
  contact), sinon la cible de Gaspard, par derrière.
- **La ligne arrière tombe** : il enchaîne sur place en prenant la mêlée à revers. Il ne
  retraverse pas à pied.
- **Au caïd** : derrière lui, décalé vers la caméra pour rester visible. Une attaque de caïd sur
  quatre est pour Noé, annoncée par un « ! » et un quart de tour du caïd.
- **Retour** : PV sous 35 % et plus d'appui, ou plus personne : un saut en arrière le ramène près
  de Gaspard (« Au passe. ») ; il repart avec deux appuis. Sous la marée ou un caïd enterré,
  même retour.
- **Ennemis** : un seul de la file d'attente à la fois se retourne contre lui.

**Lisibilité à trois.** Anneau bleu au sol, ses trois appuis en losanges dessous ; un seul
chiffre regroupé par cible (« ×14 » puis le total) en bleu, jamais douze petits ; une seule
traînée de saut ; une seule bulle à la fois pour les trois héros ; à l'arrivée d'un caïd, les
effets de Noé passent sous la barre du caïd.

**Téléphone en portrait : un point à régler.** Aujourd'hui le cadrage du duo montre environ
3,3 m derrière Gaspard et 4,2 m devant, alors qu'un tireur se tient à 5,5 m : la ligne arrière
est hors champ. Proposition : quand Noé y est, la caméra cadre d'Iris à Noé (demi-largeur
jusqu'à 4,6 m, en douceur), ce qui laisse les héros à environ 75 px. Jamais de changement de
règle selon l'écran. Dans l'interface en tiroir : trois barres de vie sur une ligne et les
capacités sur trois rangées d'icônes de 44 px (noms à l'appui long). Cela revient sur « les noms
visibles » du choix actuel à deux héros : à confirmer sur maquette avant de coder.

## 4. L'esquive : les appuis

- **3 appuis**, visibles sous ses pieds. Un coup qui le vise (contact ou projectile) en dépense
  un : il fait un pas de côté, « Raté ! ». Aucun hasard.
- Un appui revient toutes les **6 s**, un à la fois.
- **Esquive parfaite** : si le coup évité est lourd et annoncé (costaud, caïd, canon), il riposte
  aussitôt : 4 coups éclair sur l'attaquant, +2 de Paré, et la recharge en cours avance de 1 s.
  Une riposte toutes les 3 s au plus.
- **Limites** : les zones (flaque, marée, brûlure) ne s'esquivent pas ; à zéro appui tout
  touche ; chaque lien de nouilles ralentit la recharge de 25 %. Au plus 4 appuis, recharge
  jamais sous 3 s.
- **Pourquoi il reste fragile** : PV = 0,5 × Gaspard, aucune armure ; les appuis comptent des
  coups, pas des dégâts : une nuée de sbires les vide en quelques secondes.
- **Croissance** : chaussures (recharge, riposte), branche « Anguille » (4e appui, riposte plus
  longue, appui rendu sur un KO).
- **À terre** : 10 s, puis il se relève à 50 % avec 2 appuis (« À mi-temps. »). Le combat n'est
  perdu que si Gaspard tombe. Récupération en PV fixes ; seul l'équipement soigne en %.

## 5. La réduction de défense : « Paré »

*Parer* : en cuisine, débarrasser un aliment de ce qui dépasse. Chaque petit coup enlève une
épluchure. (« Entaillé » est écarté : Gaspard a déjà « Mille entailles ».)

- **1 cran de Paré tous les 3 coups** reçus de Noé (certains gestes en ajoutent). 10 au plus.
- Chaque cran : **+2,5 % de dégâts subis des trois héros** (+25 % à 10) ; la garde des costauds
  et caïds perd 5 % de sa force par cran (moitié à 10) ; 10 crans posés ôtent 1 cran de carapace.
- Sans coup pendant 4 s, l'ennemi « repousse » : −2 crans par seconde.
- Image : des épluchures qui volent, des taches claires sur l'aliment, « PARÉ 6 » sur sa barre.

| Avec | Ce qui se passe |
|---|---|
| Coup `lourd` de Gaspard sur Paré 10 | « Mise à nu » : +25 % sur ce coup, puis retour à 5 |
| Acide d'Iris | les crans ne repoussent plus tant que la corrosion dure |
| Réactions, brûlures | profitent du « dégâts subis » comme tout le reste |
| Bouclier de soutien | inchangé (le travail de l'acide reste à Iris) |
| Cupide avec une part de butin | après 8 coups, « Poche décousue » : la bourse retombe, son bonus part |
| Mutinerie | Noé ne vise pas le mutin, et son Paré s'efface |
| Perroquet | Noé saute sur le porteur ; 10 coups font fuir l'oiseau |
| Canonnier, abordage | son atterrissage éteint la mèche ; un abordeur est « sur son terrain » |

**Plafonds.** Caïds : +1,5 % par cran (+15 % au plus). Tous bonus de « dégâts subis » confondus
(Paré, marinade, salée, démoralisé) : +50 % au plus, **+25 % contre un caïd**. Ses ripostes et
son ultime : au plus 6 % des PV d'un caïd par déclenchement.

## 6. Sa chaîne : les dominos de lames

Gaspard enchaîne des **étiquettes**, Iris des **réactions sur la cible**. Noé enchaîne **le
couteau qu'il a en main** : chaque geste se prend avec une famille et finit avec une autre.

- Si le geste suivant commence avec le couteau tenu : **Enchaîné**, sans pause, +1 cran de
  **Cadence** (+8 % de dégâts par cran, 5 au plus).
- Sinon il rengaine et dégaine : 0,35 s, Cadence à zéro.
- Dans l'éditeur, chaque geste est un domino à deux couleurs ; les raccords qui collent
  s'allument. Une boucle parfaite existe à 8 et à 10 gestes, mais le meilleur dégât en demande
  parfois une cassée.

| Geste | Prend → finit | Coups × dégât (att. de Gaspard) | Cibles | Effet |
|---|---|---|---|---|
| **Tailler en sifflets** | éminceur → filet | 6 × 0,17 | 2 | coupes en biais, +2 Paré |
| **Chiffonnade** | éminceur → petit | 10 × 0,09 | 1 | rubans : +1 Paré tous les 2 coups |
| **Mirepoix** | pain → éminceur | 5 × 0,24 | 3 | gros dés, ôte 1 cran de carapace |
| **Paysanne** | pain → éminceur | 8 × 0,12 | 4 | ras du sol, +1 Paré à chacun |
| **Bâtonnets** | désosseur → pain | 9 × 0,14 | 1 | piqués droits, +30 % sur tireurs et caïds |
| **Jardinière** | filet → petit | 12 × 0,09 | 5 | tour complet ; 3 touchés : 1 appui rendu |
| **Tourner** | petit → désosseur | 7 × 0,16 | 1 | sept faces : le 7e coup est critique |
| **Canneler** | petit → filet | 8 × 0,12 | 2 | glissade ; garde −50 % pendant 3 s |
| **Habiller** | filet → désosseur | 5 × 0,20 | 1 | plonge de haut (intouchable), ébarbe : −20 % d'attaque 4 s |
| **Peler à vif** | désosseur → pain | 11 × 0,11 | 1 | finisseur : +4 % par cran présent, puis +3 Paré |

Brunoise, Émincer, Ciseler et la Levée de filets restent à Gaspard. **4 gestes à l'arrivée**
(sifflets, jardinière, canneler, paysanne : trois raccords sur quatre, la casse se voit) ; les
six autres sur les caïds suivants : Plantain (chiffonnade), Giraumon (tourner : « Personne ne
m'a jamais fait le tour ! »), Bondamanjak (bâtonnets), Boucan (habiller), Gros Bokit
(mirepoix), Commodore (peler à vif). Emplacements : 4 à 8, payés en pièces. Variété et maîtrise
comme pour les deux autres.

### 5 capacités

| Capacité | Recharge | Effet |
|---|---|---|
| **Derrière !** (arrivée) | 30 s | saute sur la cible de la consigne, geste suivant critique, +1 appui |
| **Coupe-file** (arrivée) | 38 s | traverse toute la ligne, 1 coup et 3 Paré à chacun |
| **Chaud devant !** | 35 s | 6 s : Paré posé deux fois plus vite |
| **Entre deux plats** | 45 s | 3 appuis rendus ; 4 s où chaque esquive est parfaite |
| **Tout le harnais !** (ultime) | 60 s | les neuf lames l'une après l'autre : 40 petits coups répartis, chacun monte à Paré 10 |

### Améliorations et équipement

Il hérite des améliorations communes (comme Iris) : attaque 0,6 ×, PV 0,5 × Gaspard. Trois
améliorations propres, en pièces, sur le même système que celles en cours pour Iris : **Fil**
(dégâts de ses coups), **Jambes** (recharge des appuis), **Poches** (temps de dégainage).

| Emplacement | Affixes | Exemples |
|---|---|---|
| **La paire de couteaux** | attaque, critique, Paré | « Lames jumelles de l'écailler » |
| **Le harnais** | PV, vitesse, dégainage | « Harnais à douze poches » (« Il en reste trois vides. Pour les heures sup. ») |
| **Les chaussures antidérapantes** | recharge d'appui, riposte, soin en % | « Semelles de plongeur » |

### Talents : 3 branches de 24 (6 paliers de 3 petits talents et 1 majeur)

| Branche | Idée directrice | Les 6 majeurs, dans l'ordre |
|---|---|---|
| **L'Anguille** (esquive) | rester vivant là où c'est dangereux, et le faire payer | Pas chassé (4e appui) · Riposte en croix (8 coups) · Appui sur la tête (un KO rend un appui) · Trop tard (une zone s'esquive toutes les 20 s) · Glissade parfaite (la riposte étourdit 0,6 s) · Intouchable (à 4 appuis, +25 % de dégâts) |
| **Le Pareur** (équipe) | préparer la viande des autres | Épluchures (le Paré passe au voisin à la mort) · À blanc (12 crans) · Passe au chef (Gaspard rend 1 appui quand il frappe un Paré 10) · Assaisonnement (les sauces durent +30 % sur un Paré) · Peau neuve interdite (les crans ne repoussent plus) · Mise à nu collective (à 10, tous les héros critiquent plus) |
| **La Rafale** (harnais) | toujours plus de coups, sans casser la chaîne | Main leste (un raccord raté garde la moitié de la Cadence) · Double fond (chaque 10e coup est doublé) · Joker (un « petit » raccorde avec tout, une fois par boucle) · Cadence 7 crans · Poches cousues (il ramasse le butin en passant) · Coup de rein (boucle sans casse : un geste offert) |

Chaque palier a ses petits talents chiffrés (dégâts, critique, Paré, recharge, PV, capacités),
et les arbres suivent le chantier des arbres longs pour les points à gagner.

## 7. Arrivée dans le jeu

**Recommandé : après Madame la Langouste (Cambuse 1-4, niveau 30), à partir du Jardin.** Le
joueur connaît déjà le Butin ; les tireurs et canonniers commencent à peser ; il lui reste neuf
stages et six gestes à gagner avec Noé. Un joueur déjà plus loin le reçoit au chargement ; il
reste après une fermeture et dans les V2.

**Scène** (Jardin, 3e vague) : une Dachine bombarde Gaspard. « Derrière ! » : une ombre passe
par-dessus tout le monde, sept coups, la Dachine tombe en frites. Noé se relève, range.
Noé : « Tu avais dit "bientôt". » — Gaspard : « On est bientôt. » — Iris : « Ça fait quatre ans.
J'ai la date. » — Noé : « Demi-tarif. » — Gaspard : « Demi-pause. » — Noé : « Ça marche. »

**Équilibre à trois.** Visée : environ 1,35 fois le duo en simulation, Paré compris.
- Ennemis : PV × 1,25 quand il est là (× 1,1 au premier stage, × 1,25 ensuite ; × 1,1 aux tours
  suivants), en plus du renfort du duo. Leurs dégâts ne changent pas.
- Vagues : un tireur remplace un sbire dans les vagues 6 et 9, pour lui donner du travail
  (6 vagues sur 10 avec tireur au lieu de 4), à vérifier contre la survie d'Iris.
- Pièces : **une seule bourse, pas de partage** ; ses améliorations et emplacements sont une
  dépense en plus, calée pour ne pas ralentir ceux de Gaspard et d'Iris de plus d'un cinquième.

**Coût de rendu.** Modèle ≤ 8 000 triangles, harnais fondu dans le corps ; deux couteaux en main
tirés de gabarits partagés ; anneau, losanges et traînées instanciés : 6 appels de dessin au
plus en tout. En « bas » : ni étuis détaillés ni traînées. Les dix coups d'un geste ne font
qu'un chiffre et un son sur trois. Le pire cas (trois héros, 5 ennemis, Mutinerie, sauces) est
à mesurer dès le pilote : 90 appels et 90 000 triangles restent la limite.

## 8. Lots et risques

| Lot | Contenu | Fichiers surtout | Après |
|---|---|---|---|
| 0 | Passer de « duo » à « équipe » (cibles, projectiles, K.O., sauvegarde), un seul auteur | `game/duo.ts`, `combat.ts`, `core/save.ts` | Cambuse, téléphone et chantier Iris fusionnés |
| 1 | Modèle, harnais, 9 lames, 3 tenues | `render/noe*.ts`, `content/cosmetics-noe.ts` | validation des croquis |
| 2 | Saut, esquive, 10 gestes, K.O. | `render/noe-poses.ts` | 1 (squelette) |
| 3 | Cerveau : dominos, Paré, appuis, consignes, capacités ; simulation | `game/noe.ts`, `gestes.ts`, `pare.ts` | 0 (interfaces) |
| 4 | Effets et sons | `render/decoupe-fx.ts`, `core/decoupe-sfx.ts` | 3 |
| 5 | HUD à trois, éditeur de dominos, Vestiaire, carnet, guide | `ui/noe-*.ts`, maquette portrait d'abord | 0 |
| 6 | Améliorations, équipement, 72 talents | `game/noe-shop.ts`, `talents-noe.ts` | systèmes d'Iris en place |
| 7 | Arrivée, répliques, barre de vie et portrait | `content/lines-noe.ts`, `render/noe-portrait.ts` | 1 |
| 8 | Équilibrage et recette mobile | — | tous |

Pilote conseillé : Noé jouable avec 4 gestes, les appuis et le Paré, sur un stage à tireurs.

**Risques.** (1) Le lot 0 touche le cœur du combat : à faire seul, avant les autres. (2) Portrait :
cadrage et 14 capacités. (3) Paré + réactions + critiques peuvent s'emballer : plafonds et
simulation à trois obligatoires. (4) Beaucoup de petits coups = chiffres, sons et calculs : tout
regrouper. (5) Il peut voler la vedette à Gaspard : ses dégâts restent forts sur la ligne
arrière, moyens en zone. (6) Ne rien lancer tant que la Cambuse, le téléphone et l'équipement
d'Iris bougent dans les mêmes fichiers.

## 9. Trois questions

1. **Son nom** : Noé « Sifflet », Basile « Chiffonnade », Léandre « Biseau » ou Aurèle
   « Demi-Lune » ? *Recommandé : Noé « Sifflet ».*
2. **Son allure** : A « Le Ficelé », B « Le Paquetage » ou C « La Grande Queue » ?
   *Recommandé : A (la plus lisible en petit) ; B et C deviennent des tenues du Vestiaire.*
3. **Son arrivée** : au début du Jardin (après Madame la Langouste) ou seulement à la fin de la
   Cambuse ? *Recommandé : au début du Jardin, pour qu'il ait ses gestes à gagner.*
