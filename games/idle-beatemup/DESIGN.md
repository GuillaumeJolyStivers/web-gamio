# Idle beat them all « cuisine en guerre » — DESIGN

> Nom de travail. Pistes de titre originales à valider : **Brigade Baston**,
> **Coup de Feu en Cuisine**, **La Mêlée des Fourneaux**. Le dossier sera renommé
> (`games/<slug>/`) une fois le nom choisi.

## Pitch

Des ingrédients OGM devenus conscients ont fondé le **Front de libération de la
nourriture** et pris d'assaut les cuisines. Chef Gaspard « Julienne » reprend la sienne,
poste par poste, couteau XL en main, puis part libérer les cuisines du monde entier.
Gaspard enchaîne seul ses combos ; le joueur les compose, déclenche quelques capacités
(ou les laisse partir toutes seules), équipe le héros et le fait grandir pendant des jours. Le bestiaire est détaillé dans [`ENNEMIS.md`](ENNEMIS.md).

## Choix de cadrage (réponses de l'utilisateur)

| Sujet | Choix |
|---|---|
| Univers / ton | Cuisine en guerre : légumes, viandes et pâtisseries OGM devenus conscients, organisés par famille, chaque famille avec son caïd. Voyous cartoon, humour. |
| Idle / action | Frappes automatiques : le joueur **construit** les coups et combos que Gaspard exécute seul. Depuis la V1.1, 4 capacités activables à recharge, avec lancement automatique pour rester idle. |
| Build de combat | **Chaîne de combo par héros** (3 → 6 emplacements, synergies entre coups qui se suivent) **+ règles « si… alors… »** débloquées plus tard (ex. « si boss → super-coup », « si 3+ ennemis → balayage »). |
| Vue / rendu | 3D low-poly, couloir de beat them all en profondeur. Esthétique des moteurs 3D de l'ère PS2 (référence de style seulement). |
| Héros | **V1 : un seul héros, Chef Gaspard « Julienne »** (fiche ci-dessous). Après la V1 : équipe à débloquer jusqu'à 4 (rapide, lourd, soutien). |
| Progression | Améliorations · gains hors ligne · équipement (ustensiles-armes, tabliers, raretés) · prestige « fermer le restaurant » → étoiles de chef · recettes-combos (nouveaux coups débloqués avec des ingrédients lootés). |
| Structure | **Régions = cuisines du monde** → **zones = postes de la brigade** → **1 stage = 1 famille** (10 vagues, caïd à la 10ᵉ) → boss de région. Région 1 (V1) : le bistrot de Gaspard, 3 postes × 4 familles + la Passe. Si on bloque, on refarme le stage précédent. |
| Durée | Session de retour 5-15 min ; progression **longue, plusieurs jours** : gros nombres (notation 1.2K, 3.4M, puis aa/ab…), prestiges multiples. |
| Graphismes / audio | Modèles générés en code, couleurs par sommet, petites textures procédurales, brouillard, rendu net en pleine résolution (V1.1). Bruitages et musique synthétisés en WebAudio. Aucun asset externe. |
| Contrôles | Souris, tactile, clavier **et manette** (Gamepad API, navigation complète des menus). |
| Stack | **Babylon.js** (`@babylonjs/core`, imports ciblés pour alléger le bundle) + Vite + TypeScript. UI en DOM par-dessus le canvas. `tier: 3`, `build: "vite"`, `base: './'`. |

## Boucle de jeu

1. La brigade avance dans le couloir ; les vagues d'ennemis arrivent ; chaque héros joue
   sa chaîne de combo en boucle (et ses règles si débloquées).
2. Ennemis vaincus → **pièces** (monnaie courante), **ingrédients** (recettes),
   **équipement** (drop aléatoire avec rareté).
3. Le joueur dépense : améliorations des stats, nouveaux emplacements de combo,
   nouvelles recettes-coups (recrutement de cuistots après la V1).
4. Boss tous les 10 vagues ; échec → retour automatique au stage précédent (farm).
5. Quand la progression ralentit : **prestige** → remise à zéro des pièces, niveaux,
   et stages, contre des **étoiles de chef** (bonus permanents, règles conditionnelles).
   **Grand prestige** : quand toute la planète est libérée, la carte entière repart à
   zéro avec des bonus permanents plus forts.
6. Hors ligne : gains calculés au retour (plafond 12 h, extensible par prestige) avec
   un écran récapitulatif.

## Conventions qualité (CLAUDE.md)

- Écran titre, pause (Échap/P ou Start), écran récap. Un idle n'a pas de game over :
  la « défaite » est l'échec contre un boss (retour au stage précédent). Le « meilleur
  score » est le **record de stage atteint** et le nombre de prestiges, affichés au titre.
- Sauvegarde auto toutes les 10 s et à la fermeture : `localStorage['web-gamio:<slug>:save']`
  (versionnée, export/import texte). Record : `web-gamio:<slug>:best`.
- Son coupé par défaut, bouton mute, audio démarré après une interaction.
- Lien « ← Jeux » vers `../../`. S'adapte au redimensionnement, portrait et paysage.

## Juice

Hit-stop court sur les coups lourds, tremblement de caméra sur les finishers, chiffres
de dégâts qui sautent, éclaboussures de sauce en particules, ennemis qui s'écrasent
(squash & stretch), nom du combo affiché à l'enchaînement, ralenti sur le coup fatal
d'un boss.

## Plan V1 (par étapes, chacune vérifiée dans Chromium)

1. ✅ **Socle** : projet Vite + TS + Babylon.js (`base: './'`), `game.json` (`hidden: true`
   pendant le dev), canvas plein écran, rendu basse résolution, boucle à delta plafonné,
   pause onglet caché, lien « ← Jeux », états titre / jeu / pause.
2. ✅ **Scène et persos low-poly** : décor du poste légumes, Gaspard (couteau XL, bandana,
   cicatrice) et la famille **Racines** au complet (carotte, radis, panais, betterave,
   céleri-rave, caïd Big Ruta), modèles en code à couleurs par sommet, rig générique
   par rôle, animations procédurales (marche, taillade, recul, KO, attitudes de repos),
   découpe en morceaux selon la matière.
   Paramètres de debug : `?galerie` (bestiaire aligné), `?stage=N`, `?vague=10` (caïd),
   `?anim=taille|eclair|pied|epaule|hit|shrug|bandana|wipe|ko`, `?pieces=5000`,
   `?absence=7200` (simule 2 h d'absence), `?garde-manger` (99 de chaque ingrédient), `?butin` (9 objets de toutes raretés), `?etoiles=30`, `?runbest=20` (stage atteint, pour tester le prestige).
3. ✅ **Combat auto** : IA d'approche et de ciblage, coups avec portée / dégâts / recharge,
   chaîne de combo jouée en boucle, synergies, vagues, stages de 10 vagues, boss, retour
   au stage précédent en cas d'échec.
4. ✅ **Économie** : pièces, améliorations, gros nombres, sauvegarde auto + gains hors ligne
   avec écran récap.
5. ✅ **Éditeur de combos** : emplacements, glisser-déposer / tap, recettes-coups débloquées
   par ingrédients.
6. ✅ **Équipement** : drops de couteaux, bandanas et tabliers avec raretés, inventaire,
   descriptions écrites de la voix de Gaspard.
7. ✅ **Prestige** : étoiles de chef, arbre de bonus permanents, règles « si… alors… ».
8. **Contenu** : région 1 complète, 12 familles et leurs caïds (3 postes) puis le Pot-au-feu
   Suprême à la Passe ; décor par poste ; courbe d'équilibrage sur plusieurs jours.
9. ✅ **Finition** : juice, audio WebAudio + mute, manette, mobile, perfs, `thumb.png`,
   QA Playwright, `hidden` retiré.

## Finition (étape 9)

- **Manette** : A valider, B retour (en jeu : vitesse ×2), Start pause, croix / stick focus (tout le HUD ;
  gauche / droite change une liste de règle), LB / RB onglets, Y Avancer / Farmer,
  Select son.
- **Mobile** : interface propre au téléphone (voir « le passe-plat » plus bas).
- **Ressentis** : blanc prolongé et secousse sur critique, « Service ! » en grand,
  ralenti après le coup fatal d'un caïd, poussière sous les gros gabarits.

## Règles de combat (étape 3)

- **Coups** (`src/game/moves.ts`) : taillade en arc (lourd, multi-cibles), coupe éclair
  (rapide, 2 cibles), coup de pied (corps, projection), coup d'épaule (corps, charge).
- **Chaîne de départ** : pied → taillade → éclair, jouée en boucle.
- **Synergies** (coup précédent → coup suivant) : voir « Coups v2 ».
- **Rôles** : le costaud et le caïd encaissent (seuls les coups lourds brisent leur garde),
  le rapide esquive 30 % des coups non rapides, le tireur reste à distance, le soutien
  soigne (15 %) et protège ses voisins (−30 % de dégâts, barre bleue). 3 ennemis au
  contact au maximum, les autres tournent autour.
- **Caïd** en 2 phases ; Big Ruta : à 50 % il s'enterre et ressurgit sous Gaspard.
- **Échec** : KO, réplique, repli d'un stage et passage en mode farm (le stage boucle sans
  caïd). Le bouton Avancer / Farmer bascule le mode. Après un échec, l'avance reprend
  seule au bout de 1 à 4 tours de farm (un de plus par échec d'affilée) ; un farm choisi au
  bouton, lui, dure jusqu'à ce qu'on reclique.
- **Difficulté** : PV ×1,75 par stage pendant le premier passage de la région puis ×1,45,
  dégâts ×1,32 par stage, +7 % de PV par vague. Le stage 1 se gagne aux stats de départ ; la
  suite demande les améliorations.
- **Vague qui traîne** : au-delà de 90 s (150 s face à un caïd), c'est un échec (repli et
  farm). Sans cette limite, un soutien qui soigne plus vite qu'on ne tape bloquait la partie.

## Contenu de la région 1 (étape 8)

- **13 stages par cycle** : les 12 familles d'ENNEMIS.md (stages « 1-1 » à « 3-4 »), puis
  « La Passe » (ennemis de toutes les familles et le Pot-au-feu Suprême). Ensuite vient
  l'izakaya, puis les versions (« Versions des restaurants »).
- **Fabrique d'ennemis** (`src/content/kit.ts`) : chaque ennemi est une fiche de données
  (forme du corps, couleurs, visage, accessoires de voyou : chapeau, casquette à
  l'envers, chaîne en or, béret, bandana…) ; le squelette dépend du rôle.
- **Phases des caïds** (sous 50 % de PV ; le Pot-au-feu en a trois, à 70, 45 et 20 %) :
  | Caïd | Phase | Effet |
  |---|---|---|
  | Big Ruta | s'enterre | ressurgit sous Gaspard |
  | Don Flageolet | renforts | appelle la famille |
  | La Cœur-de-Bœuf | inondation | sol glissant, Gaspard frappe 40 % moins vite |
  | Tonton Oignon | perd une couche | plus petit, plus rapide, frappe plus souvent |
  | Le Baron Entrecôte | flambé | aura de feu |
  | La Couronne | scie | traverse Gaspard en tournant |
  | Madame Magret, Mamie Clafoutis | rafale | 5 projectiles en éventail |
  | Le Vieux Sec | fouet | frappe de loin et attire Gaspard |
  | Saint-Honoré | caramel | Gaspard piégé, ne frappe plus 1,6 s |
  | Lady Charlotte | garde | renforts |
  | L'Opéra | aria | onde de choc qui repousse |
  | Pot-au-feu Suprême | renforts, puis feu, puis rafale | reprend les trois postes |
- **Gaz lacrymal** : chez les Bulbes, l'oignon (soutien) fait pleurer Gaspard au lieu de
  soigner : pas de critique et −20 % de dégâts pendant 4 s.
- **Décors par poste** : légumes (carrelage crème et terracotta, cagettes), grill (briques
  sombres, ardoise, grilles à braises, chapelets de saucisses), pâtisserie (pastels,
  présentoirs à gâteaux, sacs de farine), la Passe (inox, lampes chauffantes, assiettes,
  rail à tickets).

## Prestige et règles (étape 7)

- **Fermer le restaurant** (bouton ★ sous Avancer, ou Carte du chef) : possible dès le
  stage 3-2 (10e stage). Étoiles gagnées = ⌊0,05 × (stage atteint − 5)^2,1⌋ : 1 au stage
  10, 6 au stage 15, 14 au stage 20, 21 au stage 23. Confirmation en deux temps.
  On perd pièces, améliorations et stage ; on garde coups, chaîne, emplacements,
  équipement, ingrédients et la carte du chef. Gaspard commente la réouverture.
- **Carte du chef** (bonus permanents, payés en étoiles), trois branches de trois nœuds,
  chacun débloqué par le précédent :
  | Cuisine | Salle | Bureau |
  |---|---|---|
  | Mise en place : attaque +25 %/niv. | Bonne adresse : pièces +20 %/niv. | Départ rapide : réouverture au stage 1 + 2/niv. |
  | Fond de sauce : PV +25 %/niv. | Carnet d'adresses : hors ligne +2 h et +4 % de rendement/niv. | Garde-manger : ingrédients ×(1 + 0,5/niv.) |
  | Règles de cuisine : 1 à 3 règles | Œil de lynx : chance d'objet +25 %/niv. | Coup de feu : vitesse des coups +5 %/niv. |
- **Règles « si… alors… »** (onglet Combos), vérifiées avant chaque coup, dans l'ordre :
  - conditions : un caïd est là, 3 ennemis ou plus au contact, un soutien est debout, un
    tireur est debout, mes PV sont sous 40 %, un ennemi est étourdi, toujours ;
  - actions : « jouer <coup connu> » (remplace le coup suivant de la chaîne, repos 5 s),
    ou « cibler <rôle> » (priorité de cible).
- **Grand prestige** : la Grande Tournée (voir « V2 : carte du monde, passages et Grande Tournée »).

## Équipement (étape 6, statistiques ajoutées en V1.4)

- **Emplacements** : couteau (bonus principal : attaque), bandana (critique), tablier (PV).
  Ce que Gaspard porte se voit : couleur du bandana, couleur du tablier, forme de lame
  (couteau de chef, hachoir, santoku) et métal selon la rareté (terne, acier, bleuté,
  damassé violet, or).
- **Raretés** : Commun, Peu commun, Rare, Épique, Légendaire (×1 à ×4,5 sur les bonus,
  0 à 3 bonus secondaires). Bonus en pourcentage : ils restent utiles quelle que soit la
  puissance des améliorations. Niveau d'objet = stage, +7 % de bonus par niveau.
- **Bonus possibles** : attaque, PV, critique, dégâts critiques, vitesse, régénération,
  pièces, encaissement (réduction des dégâts reçus, plafonnée à 50 %).
- **Chutes** : 1,5 à 6 % selon le rôle ; le caïd lâche toujours un objet, au moins rare.
  Noms et descriptions générés, de la voix de Gaspard (« Il a un nom. Je ne le dirai pas,
  il est timide. »). Annonce à l'écran pour l'épique et le légendaire.
- **Inventaire** de 24 objets, triés par gain de puissance (▲ / ▼ en %), détail et
  comparaison au toucher, Équiper, Vendre, « Équiper le meilleur », « Vendre les
  communs ». Inventaire plein : le moins utile est revendu automatiquement. Touche E.

### Statistiques et bonus

Chaque objet a des **statistiques** fixes (dérivées de son modèle, de son niveau et de sa
rareté par `itemStats`, rien de plus dans la sauvegarde) et, en plus, ses **bonus** en %.
Calcul : (base + améliorations + statistiques) × (1 + bonus).

- **Référence** : ce que valent les améliorations au stage de l'objet (3 niveaux par stage).
  Les valeurs ci-dessous sont des parts de cette référence, pour un objet rare.
- **Qualité** : commun ×0,75 · peu commun ×0,88 · rare ×1 · épique ×1,12 · légendaire ×1,26
  (un défaut, comme la lenteur, ne grandit pas).

| Objet | Statistiques (rare) |
|---|---|
| Couteau de chef | Dégâts 17 %, vitesse +1 %, critique +0,8 pt |
| Hachoir | Dégâts 20 %, vitesse −3,5 %, coups lourds +6 % |
| Santoku | Dégâts 14 %, vitesse +4,5 %, critique +0,8 pt, coups rapides +6 % |
| Désosseur | Dégâts 14,5 %, critique +3 pts |
| Feuille de boucher | Dégâts 21 %, vitesse −6 %, lourds +3 %, costauds et caïds +8 % |
| Bandana / Foulard / Bandeau / Fichu | PV 5 %, puis critique +1,2 pt / Récupération 25 % / vitesse +2,5 % / pièces +6 % |
| Tablier de toile | PV 9 %, armure 2 %, vitesse +1,5 % |
| Tablier de cuir | PV 10 %, armure 7 % |
| Tablier de boucher | PV 12 %, armure 4,5 % |
| Tablier à bavette | PV 17 %, armure 1,8 % |

- **Armure** : part des dégâts arrêtée = armure / (armure + PV de référence du stage) ; avec
  l'encaissement en %, 50 % au plus. **Coups lourds / rapides / gros** : affinités de la
  lame, comptées en combat et par le combo recommandé.
- **Bonus** : ceux d'attaque et de PV comptent désormais à **65 %** (`BONUS_SHARE`), et
  s'affichent à leur valeur réelle. Les autres ne changent pas.
- **Fermeture** : les statistiques sont bridées au stage atteint dans le service en cours
  + 2 (la carte le dit) ; les bonus restent entiers. Sans cela, un vieil objet rendait la
  réouverture triviale.
- **Équilibre** (puissance face à l'ancien calcul) : butin de caïd au stage 13 **+7 %**
  (communs +15 %, rares +13 %, légendaires +6 %) ; au stage 5 +11 %. Un objet au niveau du
  stage ne s'affaiblit pas (au pire −2 %) ; un objet en retard de 4 à 8 niveaux peut perdre
  jusqu'à 11 %. Un commun récent bat souvent un peu commun de 6 niveaux de moins, parfois un
  couteau rare de 8 niveaux de moins (44 %), jamais un légendaire à peine plus ancien.

## Éditeur de combos (étape 5, revu en V1.1)

- **Chaîne** : 3 emplacements au départ, puis 4e au 10e à 400, 12K, 400K, 5M, 40M, 200M et 600M pièces.
  Gaspard la joue en boucle ; l'éditeur affiche la synergie entre chaque paire de coups,
  y compris le retour au début. **Un seul exemplaire de chaque coup** (poser un coup déjà
  présent échange les deux emplacements).
- **Construire** : toucher un emplacement puis un coup (la sélection passe à
  l'emplacement suivant), ou glisser un coup sur un emplacement, ou un emplacement sur
  un autre pour les échanger. Au doigt, on glisse depuis la poignée ⠿ (le reste de la
  carte fait défiler). Défilement automatique près des bords. Touche C : onglet Combos.
- Une pastille signale sur l'onglet Combos qu'une recette est prête.

## Économie (étape 4)

- **Pièces** à chaque KO : sbire 2, rapide 2, tireur 3, costaud 6, soutien 4, caïd 40,
  ×1,47 par stage, ×(1 + 10 % par niveau de Pourboires). Elles volent jusqu'à la bourse.
- **Améliorations** (`src/game/economy.ts`), achat ×1, ×10 ou Max, touches 1-6 et M :
  | Amélioration | Effet par niveau | Coût |
  |---|---|---|
  | Affûtage | attaque 10 + 3/niv., ×2 tous les 25 niveaux | 10 × 1,145ⁿ |
  | Endurance | PV 120 + 25/niv., ×2 tous les 25 niveaux | 10 × 1,145ⁿ |
  | Cadence | vitesse des coups +4 % (max 50) | 40 × 1,3ⁿ |
  | Œil du chef | critique +1 % et ×+0,05 (max 42) | 60 × 1,28ⁿ |
  | Récupération | 1 PV/s + 0,5/niv., ×2 tous les 25 niveaux (voir « Récupération ») | 30 × 1,22ⁿ |
  | Pourboires | pièces +10 % | 80 × 1,32ⁿ |
- **Courbe simulée** (jeu actif) : voir « Équilibrage V1.1 ».
- **Hors ligne** : au retour (chargement ou onglet revenu après plus d'une minute), récap
  avec une note de Gaspard et les pièces gagnées = rythme mesuré en jeu (moyenne
  glissante) × durée (plafond 12 h) × 60 %. Pas d'avancée de stage hors ligne.
- **Grands nombres** : 1.2K, 3.4M, 5.6B, 7.8T puis aa, ab… jusqu'à zz.

## V1.1 — retours de jeu (faite)

Retours : animations lourdes et figées ; acquisition des coups à revoir, et beaucoup
plus de coups ; éviter l'abus de coups identiques ; capacités activables absentes ;
rendu trop grossier. Choix validés : une seule copie de chaque coup mais des variantes
proches ; capacités activables avec lancement automatique ; acquisition mixte fiches de
caïd + cuisine + maîtrise ; ingrédients par type ; rendu net.

Étapes, chacune vérifiée dans Chromium :
1. ✅ **Rendu net**.
2. ✅ **Fluidité des animations**.
3. ✅ **Coups v2**.
4. ✅ **Capacités activables**.
5. ✅ **Rééquilibrage** par simulation. Restent à valider en conditions réelles : téléphone,
   manette physique, vignette.

### Rendu

- Pleine résolution avec anticrénelage (MSAA), ratio de pixels plafonné à 2. Réglage de
  qualité au menu Pause (Auto, Haute, Moyenne, Basse, `render/quality.ts`) : en Auto le
  ratio descend (2 → 1,5 → 1 → 0,75) quand le rythme d'images chute ; en qualité basse,
  ni contre-jour ni filtrage anisotrope.
- Formes rondes à ombrage lissé, arêtes vives gardées sur les formes plates ; textures
  procédurales lissées (trilinéaire + mipmaps).
- Ombres en disque dégradé sous chaque personnage (pas de carte d'ombres).
- Lumière : ambiance hémisphérique chaude, lumière principale, contre-jour froid venu du
  fond qui détache les silhouettes ; éclairage du décor cuit dans les couleurs ; brouillard.

### Fluidité

- Lecteur de poses à images clés avec courbes d'accélération : chaque coup a une
  anticipation, une frappe accélérée, un dépassement et une pose de fin ouverte.
- **Enchaînement direct** : une action part de la pose affichée, sans repasser par la
  garde ; sans coup suivant, retour en douceur (0,36 s).
- Le torse et les jambes mènent le mouvement (35 et 18 ms d'avance), la tête suit (60 ms
  de retard). Marche avec balancier des hanches et contre-rotation des épaules.
- Ennemis : armé, frappe sèche et récupération amortie ; recul élastique à l'impact.

### Coups v2 (24 coups, `game/moves.ts`)

| Coup | Tags | Dégâts (×attaque) | Fiche | Cuisine |
|---|---|---|---|---|
| Taillade en arc | lourd | 1 | connu au départ | — |
| Taillade montante | lourd, projection | 0,95 | 80 KO, ou trouvaille sur un ennemi | 80 légume |
| Taillade fendante | lourd | 1,55 | 300 KO, ou trouvaille sur un ennemi | 200 protéine, 100 légume |
| Revers du chef | lourd, balayage | 1,15 | Vaincre Mamie Clafoutis | 300 glucide, 120 fruit |
| Plat de la lame (étourdit) | lourd, corps | 1,05 | Vaincre le Baron Entrecôte | 250 protéine, 60 lipide |
| Double hachage | lourd | 1 × 2 | Vaincre l’Opéra | 1200 glucide, 900 protéine, 500 lipide |
| Tournedos | lourd, balayage | 0,7 × 2 | Vaincre la Couronne | 1200 protéine, 450 fruit, 30 épice |
| Coupe éclair | rapide | 1,35 | connu au départ | — |
| Éclair ras du sol (étourdit) | rapide, balayage | 1,05 | 500 KO, ou trouvaille sur un ennemi | 250 légume, 100 fruit |
| Éclair plongeant | rapide, charge | 1,6 | Vaincre la Cœur-de-Bœuf | 70 fruit, 80 légume |
| Brunoise | rapide | 0,55 × 3 | 800 KO, ou trouvaille sur un ennemi | 500 légume, 180 fruit |
| Ciseler | rapide | 0,42 × 4 | 2000 KO, ou trouvaille sur un ennemi | 800 légume, 450 fruit, 40 épice |
| Émincer | rapide | 0,5 × 3 | Vaincre Tonton Oignon | 500 légume, 150 fruit, 6 épice |
| Embrochage | charge, rapide | 1,45 | Vaincre Madame Magret | 900 protéine, 400 légume, 200 lipide |
| Coup de pied | corps, projection | 0,7 | connu au départ | — |
| Pied retourné | corps, projection, balayage | 1,1 | 1200 KO, ou trouvaille sur un ennemi | 600 protéine, 300 fruit |
| Coup de genou (étourdit) | corps | 0,9 | 30 KO, ou trouvaille sur un ennemi | 20 légume |
| Balayage de salle (étourdit) | corps, balayage | 0,65 | Vaincre Don Flageolet | 80 protéine |
| Coup d’épaule | corps, charge | 0,8 | Vaincre Big Ruta | 35 légume |
| Coup de pommeau (étourdit) | corps | 0,6 | 160 KO, ou trouvaille sur un ennemi | 40 légume, 40 protéine |
| Saut de crêpe (étourdit) | corps, projection | 1 | Vaincre Saint-Honoré | 120 glucide, 50 lipide |
| Claquement de torchon (étourdit) | rapide, corps | 0,8 | Vaincre le Vieux Sec | 150 protéine, 90 lipide |
| Chalumeau à crème (brûle) | feu | 0,7 | Vaincre Lady Charlotte | 500 glucide, 300 lipide, 20 épice |
| Coup de grâce du chef | lourd, rapide | 1,4 × 4 | Vaincre le Pot-au-feu Suprême | 1200 légume, 2000 protéine, 2000 glucide, 120 épice |

**Synergies** (le coup précédent prépare le suivant ; la première qui convient l'emporte,
fenêtre de 2,5 s) :

| Synergie | Tags | Effet |
|---|---|---|
| Écrasé au sol | projection → lourd | ×1,6 |
| Embrasement | rapide → feu | ×1,5 |
| Au tapis | balayage → lourd | ×1,45 |
| Ouverture | charge → rapide | ×1,4 + critique |
| Saisi à vif | feu → rapide | ×1,35 |
| Ciseaux | rapide → rapide | ×1,3 |
| Élan | corps → charge | ×1,3 |
| Retour de manche | lourd → corps | ×1,25 |

**Fiches-recettes** : la première victoire sur un caïd donne la fiche du coup de sa
famille ; les autres s'obtiennent à un nombre de KO (30 à 2000) ou par trouvaille rare.
Avec la fiche, on cuisine le coup contre des ingrédients. Le « Coup de grâce du chef »
(id `service`) est le coup ultime de chaîne, distinct de la capacité « Service ! ».

**Ingrédients par type** (`game/ingredients.ts`), six jauges au garde-manger :

| Type | Ennemis |
|---|---|
| Légume | Racines, Bulbes, courgette, romarin |
| Fruit | Légumes d'été, tartes, charlotte |
| Protéine | Bœuf, agneau, volaille, légumineuses |
| Glucide | Choux, tartes, gâteaux et viennoiseries, crèmes |
| Lipide | Charcuterie grillée, beurre, peau croustillante, baba |
| Épice (rare) | Caïds uniquement |

Quantité moyenne du type principal : sbire 0,5, rapide 0,6, tireur 0,7, soutien 0,9,
costaud 1,5, caïd 6 ; second type à 35 % de cette quantité ; 1,5 épice par caïd. Le
nœud « Garde-manger » multiplie le tout.

**Maîtrise** (`game/mastery.ts`) : 1 point d'expérience par coup qui touche (réparti sur ses
impacts) ; niveau 10 au maximum, `40 × 1,8^(niveau − 1)` points par niveau (9 870 au
total). +4,5 % de dégâts par niveau, et trois paliers : niveau 3, +1 cible ou portée
+15 % ; niveau 6, étourdissement ou brûlure +50 %, sinon critique +8 % ; niveau 10,
dégâts +15 % (coups qui étourdissent, ultime) ou étourdissement de 0,5 s.

**Leçons** : un quart du niveau en cours contre `⌈niveau / 2⌉` épices et `15 × niveau`
ingrédients du type principal de la recette du coup (légume pour les coups de départ).

### Capacités activables (`game/abilities.ts`)

| Capacité | Clavier | Manette | Recharge | Effet | Déblocage | En auto, part quand |
|---|---|---|---|---|---|---|
| Coup de feu | F | LT / L2 | 35 s | 8 s : dégâts ×1,25, vitesse ×1,15 | départ | un caïd ou 3 ennemis proches |
| Pause café | G | X / Carré | 40 s | rend 30 s de Récupération, puis 3 s par seconde pendant 5 s | départ | PV sous 40 % |
| Flambé | H | RT / R2 | 28 s | 5 s de flammes devant lui, 10 brûlures à 0,2 × attaque | stage 1-3 | un caïd ou 2 ennemis dans la zone |
| Service ! | J | clic stick droit (R3) | 60 s | tourbillon sur tout : 3 × 0,7 puis 2,2 × attaque | 1er caïd | un caïd ou 3 ennemis à portée |

**Lancement automatique** : K, clic du stick gauche (L3) ou l'interrupteur de la barre ;
toutes restent aussi touchables au doigt. Il est coupé par défaut. Recharges et réglage
sont sauvegardés ; un KO coupe les effets en cours.

### Équilibrage V1.1 (simulation)

Méthode : le vrai code de combat, de capacités, de collection et d'économie, rendu 3D
remplacé par des bouchons, avec un joueur automatique (achats au meilleur rendement, coups
cuisinés dès que possible, capacités en auto, prestige après 45 min sans nouveau stage),
sur 72 h de jeu actif et plusieurs graines. Un joueur humain sera un peu plus lent.

| Jalon (jeu actif) | Résultat |
|---|---|
| Stage 1-1 | ~2 min (inchangé) |
| Premier coup cuisiné (genou) | ~1 min |
| Nouveaux coups | 2 à 5 en 30 min, puis un toutes les 15-60 min ; ~12 à 3 h, ~19 à 10 h, les derniers vers 20-30 h |
| Région 1 bouclée (stage 13) | 1 h à 1 h 25 |
| Premier prestige | 2 h 40 à 4 h 50 (stage 16 à 24) |
| Mur sans prestige | stage 23 vers 6 h 30 à 8 h 30 |
| Maîtrise moyenne de la chaîne | ~5 à 1 h, ~8 à 6 h, 10 vers 10-14 h |
| À 72 h | stage 36 à 40 |

Mesures sur cibles immortelles : maîtrise 10 sur toute la chaîne, **+62 à +69 %** de
dégâts ; capacités en auto, **+22 %**.

## Feuille de route validée (V1.2 → V3)

1. **V1.2, corrections et prise en main** : bras des caïds qui traversent le corps, sourcils
   inclinés à l'envers (ennemis tristes au lieu de menaçants) ; décors distincts par poste
   (fonds, premier plan, éléments animés) ; découverte progressive des systèmes, présentée
   par Gaspard ; confort (vitesse ×2, volumes musique et bruitages, export / import de la
   sauvegarde).
   Puis **V1.3, le Vestiaire** : menu de personnalisation des personnages (voir plus bas),
   avec Gaspard seul d'abord mais prévu pour plusieurs héros.
2. **V2, région 2 : l'izakaya** (taverne japonaise générique, aucun lieu réel). 3 postes de
   4 familles (comptoir cru, bouillons, friture et braise) puis le boss de région **Le Bol
   Sans Fond**, un ramen géant : 13 stages. Mécanique propre : la **marée de bouillon**,
   vague annoncée qui traverse le couloir et bouscule tout le monde. Comportements
   nouveaux : carapace à briser au coup lourd, encre qui aveugle, nouilles qui attachent.
   10 nouveaux coups **au sabre**, tirés de la découpe du poisson. Le stage 14 devient le premier stage de l'izakaya (au lieu de
   rejouer le bistrot). Carte du monde et grand prestige.
3. **V2.1** : objectifs, succès, bestiaire commenté par Gaspard.
4. **V3** : deuxième cuistot, **Iris « Ravigote »**, la saucière aux deux pistolets (voir plus bas).

### V1.2, corrections, prise en main et confort (faite)

- **Ennemis et décors** : sourcils remis dans le bon sens (colère, sournois, blasé), épaules
  posées sur la surface du corps et bras coudés qui le contournent ; quatre décors propres
  (`render/themes.ts` : une fiche `Theme` et sa fonction `build` par poste).
- **Découverte progressive** (`game/guide.ts`) : chaque système apparaît au moment où il sert,
  présenté par Gaspard (onze cartes non bloquantes, une à la fois, effacées après 20 s).
  « Tout passer » sur la carte ; relecture dans Pause > Aide. Les parties avancées voient tout.
- **Vitesse ×2** (bouton, V, B à la manette) : deux pas de simulation par image ;
  temporisations du combat en temps de jeu (`enc.after`) ; rythme hors ligne en temps ×1.
- **Volumes** musique et bruitages séparés.
- **Sauvegarde v3** : export et import (texte ou fichier) avec validation stricte et
  confirmation, effacement en double confirmation. Un import ne donne pas de gains hors ligne.

### Demandes de l'utilisateur (après la V1.2)

- **Plus de recul** : les coups de Gaspard ne repoussent plus les ennemis (cela rendait le
  jeu trop facile). Seuls restent leurs propres déplacements : sortie de terre, fin de charge.
  « Projection » n'est plus qu'une étiquette de synergie.
- **Combo recommandé** (`game/recommend.ts`) : bouton de l'éditeur qui compose la meilleure
  chaîne avec les coups connus (dégâts par seconde d'une boucle : impacts, cibles, durée,
  critique, synergies, maîtrise, garde). « Annuler » remet la chaîne d'avant.

### Chaîne : ultime et variété

- **Ultime** (`ULT_GAP`) : un coup `ultimate` (Coup de grâce du chef, plus tard Grand plateau)
  n'est prêt qu'après **5 autres coups** ; en attendant, la chaîne passe au suivant et une
  règle ne le force pas. Le Coup de grâce passe de 1,4 à 1,6 par impact.
- **Variété** (`VARIETY_BONUS`) : **+5 % de dégâts par coup de la chaîne au-delà du
  troisième**, affiché sous la chaîne. Six emplacements font toujours mieux que trois.
- Modèle de dégâts, meilleure chaîne après / avant : −6 % avec tous les coups, +2 à +9 %
  sans l'ultime, +5 % au début.

### Récupération (soins)

Tous les soins sont en **PV fixes**, dérivés d'une seule statistique, la **Récupération**
(PV/s). Seul l'affixe d'équipement `regen` reste en % des PV max par seconde.

| Soin | Valeur |
|---|---|
| Amélioration | (1 + 0,5 × niveau) × 2 tous les 25 niveaux, sans plafond (le coût ×1,22 limite) |
| En combat | Récupération + PV max × affixe, chaque seconde |
| Entre deux vagues | ×10 |
| Pause café | 30 s de Récupération d'un coup, puis 3 s par seconde pendant 5 s |
| Second souffle / Videur | 2 s / 40 s de Récupération (1 PV au moins) |

Le retour à pleine vie (nouveau stage, après un K.O.) ne change pas. Les niveaux déjà
achetés sont gardés tels quels.

Soin par vague, avant → après (hors café), niveaux d'une partie simulée qui investit
(Récupération ≈ 0,6 × Endurance) puis d'une partie qui n'achète jamais Récupération :

| Stage | PV max | Investit : niv. | avant → après | Sans investir : avant → après |
|---|---|---|---|---|
| 1 | 120 | 0 | 23 → 23 | 23 → 23 |
| 5 | ~500 | 6 | 172 → 143 | 108 → 24 |
| 9 | ~870 | 12 | 426 → 260 | 186 → 25 |
| 13 | ~2 800 | 21 | 4 399 → 934 | 2 651 → 1 243 (affixe d'équipement 0,44 %) |

Simulation (vrai combat, achats automatiques) : stage 1-1 gagné sans rien toucher 6 fois
sur 6 ; bistrot fini en 28 à 29 min sans échec en investissant, 40 à 43 min avec 1 à 3
échecs sans Récupération.

### Le Vestiaire (V1.3, menu des personnages)

**Choix validés par l'utilisateur** : build complet, apparence, talents par personnage,
attitudes et répliques ; looks débloqués **en jouant** ; **3 emplacements de sauvegarde de
build** par personnage ; à faire juste après la V1.2.

**Écran plein**, ouvert depuis le HUD ou la Pause (le jeu continue derrière, au ralenti de
rendu) : le personnage en 3D qu'on fait tourner au doigt, à la souris ou au stick, un
sélecteur de héros en haut (Gaspard, puis Iris), les réglages à droite (en bas en portrait).
Le petit panneau en jeu ne garde que l'essentiel : Améliorer, et un accès au Vestiaire.

| Onglet | Contenu |
|---|---|
| **Build** | chaîne (coups ou sauces), équipement, capacités, règles « si… alors… », statistiques détaillées avec leur origine (« Attaque 240 : base 70, couteau +45 %… »), 3 emplacements renommables : enregistrer, charger, comparer |
| **Talents** | un arbre propre au personnage, trois spécialisations, redistribution gratuite |
| **Apparence** | coiffe, tenue, arme, coiffure, couleurs : indépendants des bonus de l'équipement |
| **Attitude** | pose de victoire, provocation avant un caïd, animation de repos, ton des bulles |

- **Builds** : un emplacement retient chaîne, équipement, règles et talents. Si un objet
  enregistré a été vendu, l'emplacement le signale et garde l'objet porté. Un objet utilisé
  par un build ne part jamais dans une vente groupée ou automatique.
- **Talents** (à ne pas confondre avec la Carte du chef, globale et payée en étoiles) : ils
  changent la **façon de jouer**, pas seulement les chiffres. Points gagnés à la première
  victoire sur chaque caïd et à certains paliers de maîtrise ; conservés à la fermeture.
  - Gaspard : **Boucher** (coups lourds, garde brisée, gros critiques), **Émincer** (coups
    rapides, multi-impacts, synergies en série), **Bagarreur** (corps, charge, étourdissement,
    encaissement).
  - Iris (V3) : **Pyromane** (feu, caramélisation), **Acidulée** (corrosion, effervescence),
    **Liante** (contrôle, émulsion, soutien de Gaspard).
- **Apparence** : tout objet trouvé débloque son look pour toujours, même vendu. Tenues
  spéciales données par les caïds, les régions et les fermetures ; les pièces manquantes
  s'affichent en silhouette avec leur condition. Par défaut, le look suit l'équipement.
- **Sauvegarde** : migration de la partie en cours vers « Gaspard, build 1 », et des looks
  des objets déjà possédés.

#### Ce qui est fait (V1.3)

- **Accès** : bouton « Vestiaire » du HUD (présenté par Gaspard au premier caïd ou au premier
  objet) ou de la Pause ; touche B ; Échap, P, B, Retour arrière ou le bouton B de la manette
  referment. LB / RB changent d'onglet, le stick droit fait tourner et zoomer.
- **Rendu** : la scène du jeu n'est **plus dessinée** pendant le Vestiaire (l'aperçu, une
  seconde scène sur le même moteur, prend tout le canvas) ; la simulation continue, à la
  vitesse choisie. C'est ce qui coûte le moins sur téléphone.
- **Onglet Build** : « Mes builds », Chaîne et Équipement (les mêmes éditeurs qu'en jeu),
  Capacités, Stats (`game/stats.ts` : une seule chaîne de calcul pour le combat et le détail).
  Un objet retenu par un build porte un cadenas ; le vendre seul demande confirmation.
- **Points de talent** : 1 par caïd différent battu (13 au bistrot, déduits du meilleur stage
  pour les parties en cours) et 1 à chaque palier de niveaux de maîtrise gagnés, tous coups
  confondus : 4, 10, 18, 28, 40, 55. Talent : 1 point ; majeur : 3. Une branche : 8 points
  (24 pour tout, 19 au plus aujourd'hui). Retirer un talent retire ceux qui en dépendent.
- **Talents de Gaspard** (`game/talents.ts`, chiffres dans `T`), dans l'ordre :

  | Boucher | Émincer | Bagarreur |
  |---|---|---|
  | Désossage : un coup lourd fend 3 s la garde d'un costaud ou d'un caïd (−15 % sur la réduction) | Poignet souple : coups rapides 5 % plus vite | Cuir épais : −8 % de dégâts reçus, −20 % 3 s après un coup de corps |
  | Tranche nette : critiques lourds ×+0,2 | Entailles : +1,5 % par impact rapide sur la cible (3 fois) | Tête dure : un coup sur six, quel qu'il soit, étourdit 0,8 s (corps : compte double) |
  | Sur le billot : lourds +8 % sur étourdi ou garde fendue | En éventail : rapides, portée +10 %, une cible de plus à 12 % | Bélier : charges +15 %, toute la ligne (12 % au-delà) |
  | Découpe en chaîne : un KO lourd reporte 25 % sur le voisin | Sans temps mort : fenêtre de 4 s, +2 % par synergie d'affilée | Sonné, servi : étourdis +10 % |
  | Coup de fusil : les autres coups aiguisent (2 crans, +4 % au lourd suivant) | Tour de main : chaque synergie rend 1 s de recharge | Second souffle : étourdir rend 2 s de Récupération |
  | **Le grand billot** : un lourd sur trois ×1,1, ignore la garde, étourdit 1 s | **Mille tranches** : toutes les 3 synergies, 0,2 × attaque à 4 m | **Videur** : une fois par stage, un coup fatal laisse 40 s de Récupération en PV et sonne tout le monde |

- **Équilibre** (vrai code de combat, mêlée increvable d'un costaud et trois sbires,
  maîtrise 6, critique 20 %) : une branche sur sa chaîne **+10 à +17 %** de dégâts ; la
  meilleure combinaison à 15 points **+15 à +24 %**. Les talents de survie s'ajoutent.
- **Apparence** : vignettes SVG (`ui/wardrobe-icons.ts`), silhouettes grisées avec condition,
  nouveautés signalées par une pastille et une annonce.
- **Attitude** : la pose de victoire est relâchée après 2,4 s ; le repos choisi se joue au
  titre du Vestiaire et parfois entre deux vagues, sans retarder un coup. Trois tons de
  bulles (`game/lines.ts`) : las, sarcastique, taiseux.
- **Barre de vie** : sous-onglet d'Apparence, aperçu vivant des cinq barres de
  `ui/healthbar.ts`, conditions de déblocage ; choix gardé par héros (`heroes.<id>.bar`).
- **Verrous** : au chargement, un look, une attitude ou une barre non débloqués sont retirés.
- **Combo recommandé** (`game/recommend.ts`) : tient compte des talents actifs, de l'attente
  de l'ultime et de la variété ; la comparaison de builds affiche les dégâts estimés.
- **Sauvegarde v4** : à la racine, `looks` (clés de look trouvées, gardées après la vente),
  `caids`, `seen` (nouveautés vues) et `heroes.<id>` = `{ talents, builds[3], look,
  attitudes, tone, bar }` ; un build = `{ name, chain, equipped: { emplacement: { id, name } },
  rules, talents }`. La chaîne, l'équipement et les règles en cours restent à la racine ;
  Iris aura sa fiche dans `heroes`. Migration v1, v2, v3 : la partie en cours devient
  « Build 1 » et rien de déjà débloqué n'est signalé comme nouveau. Import strict :
  identifiants connus, talents dans le budget, `<` et `>` retirés des noms.

### V2 : carte du monde, passages et Grande Tournée

- **Carte** (`ui/worldmap.ts`) : une nappe, un plat par région (13 stages chacune), deux
  cloches « Bientôt ». Ouverte depuis le HUD, la Pause, le titre ou la touche T ; le combat
  continue dessous. Une région est **libérée** quand le boss de sa Passe fait partie des caïds
  vaincus depuis la dernière Tournée (`won`). « Aller jouer » : la région en cours se reprend
  sur place ; sinon à la première étape pas encore libérée de la version choisie (au début si
  elle est finie). Le front ne bouge pas en voyageant.
- **Passage** : scène courte et sautable après le Pot-au-feu (départ pour l'izakaya), version
  festive quand les deux cuisines sont libres. Elle s'efface seule (12 s), puis la carte (9 s).
- **Prestige normal** inchangé. « Départ rapide » ne saute jamais un bistrot pas encore
  libéré (réouverture au stage 13 au plus).
- **Grande Tournée** (grand prestige), depuis la carte, quand les deux régions sont libérées,
  avec double confirmation :
  - on **perd** pièces, améliorations, stages, étoiles et Carte du chef, ingrédients, coups
    cuisinés, chaîne et emplacements, équipement, libération des régions ;
  - on **garde** apparences, barres de vie, fiches-recettes, maîtrise, Vestiaire (talents,
    builds, attitudes), caïds au palmarès, record, KO, fermetures, secrets de maison ;
  - on **gagne** une toque d'or et la Renommée (+50 % d'attaque et de pièces par Tournée).
- **Secrets de maison** (une toque chacun, choisi avant de partir) : Le commis (achat
  automatique des améliorations les moins chères, au quart de la caisse au plus), La mémoire
  des mains (coups, chaîne et emplacements conservés), Le casier cadenassé (couteau porté
  conservé), L'habilleur (le meilleur objet s'enfile seul), Les consignes de la maison (capacités rechargées 50 % plus vite et une
  règle « si… alors… » offerte, 3 au plus). Le commis a un interrupteur dans « Améliorer ».
- **Bride des objets** (même mécanisme que les statistiques fixes, `game/gear.ts`) : un objet
  compte au plus au niveau du stage atteint dans le service + 2. Après une Tournée, les bonus
  en % (`capItem`) et le prix de vente sont bridés aussi, et remontent avec la progression.
- **Simulation** (vrai code, 5 graines, joueur automatique actif) : les deux régions libérées en
  4,2 h au premier tour, 2,6 h au deuxième sans secret (3,8 h avec l'ancienne Renommée de 25 %) ;
  couteau du casier −19 %, mémoire −17 %, consignes −14 % (dispersé). Le casier qui gardait tout
  l'équipement divisait le temps par deux : réduit au couteau. Commis et habilleur ne changent
  rien pour un joueur actif : ils servent à la partie qui tourne seule (bistrot libéré en 1,9 h
  avec le commis, 0,6 h avec commis et habilleur ; bloqué au stage 3 sans eux).
- **Sauvegarde v5** : `won`, `grands`, `perks` (toques disponibles = `grands − perks`).
  Migration v1 à v4 : `won` = caïds du bistrot déduits du meilleur stage ; l'izakaya reste à
  libérer ; le stage en cours est conservé.

### Iris « Ravigote », la saucière (V3)

**Choix validés par l'utilisateur** : attaque à distance avec deux pistolets à sauce,
effets inspirés de la chimie ; **chaîne de sauces** (3 à 6 tirs, l'ordre déclenche les
réactions) ; jeune chimiste exaltée ; look pistolero de cuisine ; violet et citron vert ;
ultime « Réaction en chaîne ! » ; combat **en même temps** que Gaspard ; rejoint l'équipe
**à la fin du bistrot**, après le Pot-au-feu Suprême, avant l'izakaya.

**Identité.** 25 ans, passionnée de cuisine moléculaire. Elle s'émerveille de chaque
explosion et prend des notes en plein combat. Gaspard soupire ; elle prend ça pour un
encouragement. Répliques enthousiastes et précises : « Fascinant ! Il fond ! »

**Look.** Long tablier façon cache-poussière **violet**, foulard et doublure **citron
vert**, holsters à la ceinture, flacons souples de sauce en cartouchière. Clin d'œil : le
violet du jus de chou rouge, indicateur de pH, vire au rose dans l'acide et au vert dans une
base. L'embout des pistolets et la cartouchière prennent la couleur de la sauce tirée.

**Combat.** Elle reste en retrait derrière Gaspard et alterne pistolet gauche et droit. Sa
chaîne se construit dans l'éditeur, comme celle de Gaspard (une seule copie de chaque
sauce). Chaque tir pose sa sauce sur la cible ; si la cible porte déjà une sauce compatible,
elles **réagissent** et sont consommées.

| Sauce | Effet posé | Principe réel |
|---|---|---|
| Piquante | Brûlure : dégâts dans la durée | la capsaïcine déclenche la sensation de brûlure |
| Acide (vinaigre, citron) | Corrosion : la garde et l'armure fondent | l'acide attaque et dénature les protéines |
| Grasse (beurre, huile) | Glissant : dérape, et devient inflammable | les graisses lubrifient et brûlent |
| Sucrée (caramel) | Collant : ralentit | un sirop concentré est visqueux |
| Salée (soja, saumure) | Desséché : soins et résistance réduits | le sel tire l'eau par osmose |
| Mousse au bicarbonate | Gonflé : repoussé plus loin | une base, qui réagit avec les acides |

| Réaction (première → seconde) | Effet | Principe réel |
|---|---|---|
| Grasse → piquante : **huile pimentée** | brûlure forte et longue, qui s'étend | la capsaïcine se dissout dans le gras |
| Sucrée → piquante : **caramélisation** | durcit sur place, casse au coup lourd | le sucre chauffé caramélise et durcit |
| Mousse → acide : **effervescence** | explosion de mousse en zone | acide et base libèrent du CO₂ |
| Acide → grasse : **émulsion** | les deux effets passent aux voisins | la vinaigrette disperse l'un dans l'autre |
| Salée → acide : **marinade** | attendri : dégâts subis en hausse | sel et acide attendrissent les chairs |

Dans l'ordre inverse, la réaction a lieu mais à moitié : l'ordre compte, sans jamais punir.

**Sensibilités par type d'ingrédient** : l'acide marque davantage les protéines, le sel les
légumes (il les fait dégorger), le feu les lipides, la caramélisation les glucides.

**Duo avec Gaspard.** Elle prépare la cible de loin, il la tranche : un ennemi caramélisé
éclate sous un coup lourd, un ennemi mariné prend plus de critiques, un ennemi glissant
part plus loin sous une projection.

**Ultime : « Réaction en chaîne ! »** Elle vide ses deux pistolets en tournoyant : toutes
les sauces déjà posées sur les ennemis réagissent d'un coup.

**À trancher au moment de la V3** : la façon d'obtenir les sauces (proposition : une par
caïd de l'izakaya, cuisinées avec les ingrédients par type), son équipement propre, et le
rééquilibrage, puisque deux héros frappent en même temps.

### V2 : l'izakaya branchée (stages et mécaniques)

- **Régions** (`game/waves.ts`) : 13 stages chacune, aux niveaux 1 à 13 (bistrot) et 14 à 26
  (izakaya) en V1. Au-delà, chaque restaurant se rejoue en versions (voir « Versions des
  restaurants »).
- **Mécaniques** (`game/mecaniques.ts`, fiche dans ENNEMIS.md) : marée, carapaces, encre,
  nouilles ; caïds à phases `shell`, `ink`, `tangle`, `tide` ; condition « la marée arrive »
  (avec un coup à charge, Gaspard attend la vague pour la surfer).
- **Réglages issus de la simulation** : Bol Sans Fond à 20 PV de base (au lieu de 30) ; les
  projectiles en rafale de l'izakaya font les dégâts d'un tireur.
- **Accès aux coups** : les prix des recettes suivent ce qu'on gagne vraiment (quelques dizaines
  d'ingrédients d'un type en quelques stages, moins de deux épices par caïd). Aux anciens prix, un
  joueur cuisinait 3 des 21 recettes du bistrot au stage 13 et aucun coup au sabre au premier
  tour. Aux nouveaux : 14 au stage 13 (11 en laissant le jeu seul) ; la « Levée de filets » est
  offerte par le Capitaine Daurade (utilisable au stage 15), puis un coup tous les un à deux
  stages, huit ou neuf avant le Bol Sans Fond, « Le grand plateau » après lui. Les leçons de
  maîtrise sont ramenées à la même échelle.
- **Renfort de l'izakaya** (`sabreMul`, `game/waves.ts`) : multiplicateur des PV en plus de la
  courbe, ×1,3 au stage 16, ×2,15 au 18, ×2,35 au 20, puis ×1,75 au 26 et ×2,5 à partir du
  27. Les dégâts n'en prennent que 12 %.
- **Anti-blocage** : le soutien s'essouffle après 30 s de vague (plus de soin à 60 s), et un
  ennemi distancé par les charges de Gaspard revient en courant. Sans cela, des vagues
  atteignaient la limite des 90 s et comptaient comme des échecs.
- **Simulation** (vrai code de combat sans rendu, joueur automatique, capacités en auto, sans
  fermeture, trois graines par profil) : stages 18 à 26 en 3 à 8 min en médiane (jusqu'à 10 min
  dans les parties lentes), caïds en 30 à 100 s en médiane (Bol Sans Fond : jusqu'à 2 min avec
  trois coups au sabre seulement). Stage 27 : 7 à 11 min en médiane.
- **Tour 2** : reprise adoucie (PV et dégâts ×0,75 au stage 27, puis ×1,33 et ×1,25 par stage),
  plus le renfort ci-dessus. Une carte de Gaspard signale une fois que c'est le bon moment pour
  fermer ou partir en Tournée.

### Versions des restaurants (V2, V3…)

Demande de l'utilisateur : refaire les restaurants avec une difficulté en plus, depuis la
carte, pour des bonus et de l'argent en proportion. Ce n'est pas un reset.

- **Chaque restaurant a ses versions, indépendantes.** Finir une version ouvre la suivante de
  ce restaurant ; finir le bistrot V1 ouvre aussi l'izakaya V1. On peut rejouer une version
  finie. La **Fermeture** garde les versions ; la **Grande Tournée** les efface (comme la
  libération des régions) et le dit dans « Tu perds ».
- **Stage et niveau** (`game/versions.ts`). Le *stage* est un lieu (restaurant, version,
  étape : bistrot V2 1-1 = 1001, izakaya V3 Passe = 2026). Le *niveau* mesure la difficulté et
  la récompense : PV, dégâts, pièces, niveau des objets, record et étoiles. Une version vaut
  13 niveaux : bistrot V2 = niveaux 14-26 (comme l'izakaya V1), bistrot V3 et izakaya V2 =
  27-39. À l'écran : `1-1 · V2`, `Izakaya 3-4 · V3` ; un record s'écrit « niveau N ».
- **Bonus de version**, en plus du niveau : ingrédients ×(1 + 0,5 par version après la V1),
  chance d'objet ×(1 + 0,25 par version après la V1).
- **Avancée automatique** : après la Passe d'une V1, le restaurant suivant s'il n'est pas
  libéré, sinon la version suivante. Un repli ne sort jamais du restaurant ni de la version ;
  à la première étape, on farme sur place.
- **Choisir son étape** : sur la carte, toute étape libérée (et la première qui reste) se
  choisit. Une étape libérée se farme (« ⟳ Farmer » : vagues 1 à 9 en boucle, sans caïd) ;
  « ▶ Avancer » repart vers les suivantes. Le rythme hors ligne est ramené au niveau de
  l'étape choisie puis remesuré.
- **Pas d'étoiles gratuites** : voyager ne fait monter ni `runBest` ni le record, seul un
  stage battu compte.
- **Sauvegarde** : champ `cleared[région][version - 1]` (0 à 13). Sans ce champ (ancienne
  partie, quel que soit son numéro), l'ancien stage devient un lieu de même niveau et les
  versions de niveau inférieur sont ouvertes. Une partie d'avant la V2, jamais passée à
  l'izakaya, reste au bistrot. `cleared[région][0] = 13` et le boss de la région dans `won`
  vont toujours ensemble : en cas de désaccord, la progression la plus avancée l'emporte.
- **Équilibrage** : le bistrot V2 et au-delà n'offre aucune fiche au sabre, son renfort de PV
  est donc à part (`sabreMul(niveau, 0)` : ×1 jusqu'au niveau 14, ×0,95 au 22, ×0,75 au 26,
  ×1,5 à partir du 27). L'izakaya garde sa rampe. Le renfort « à deux » (`duoHpMul`) est le
  même dans les deux restaurants.
- **Simulation à deux** (vrai code de combat sans rendu, Iris et ses sauces comprises, chaîne
  jusqu'à 10 coups, joueur automatique, trois graines par profil ; un joueur humain sera un
  peu plus lent). Durées pour 13 stages, puis stage et caïd médians :

| Parcours | Joueur actif | Joueur moyen |
|---|---|---|
| Bistrot V1 (1-13, Gaspard seul) | 28 à 31 min · 2 min · 15 s | 26 à 29 min · 2 min · 14 s |
| Izakaya V1 (14-26) | 49 à 65 min · 4,5 min · 41 s | 41 à 65 min · 4 min · 35 s |
| Bistrot V2 (14-26) | 43 à 61 min · 4 min · 35 s | 42 à 48 min · 3,5 min · 30 s |
| Bistrot V3 après l'izakaya V1 (27-39) | 51 à 66 min · 4 min · 45 s | 72 à 83 min · 5,5 min · 57 s |
| Izakaya V2 (27-39) | 1 h 45 à 2 h 05 · 9 min · 94 s | 1 h 15 à 1 h 55 · 6,5 min · 72 s |
| Bistrot V3 sans être passé à l'izakaya | 68 à 97 min · 6,5 min · 63 s | 73 à 118 min · 7,5 min · 72 s |

  Toutes les parties franchissent la Passe V3 (boss en 1 à 3 min 30) et la Passe de l'izakaya
  V2 ; une Fermeture n'a servi que sur les parcours longs (bistrot V3 sans izakaya surtout).
- **Étoiles** : `runBest` monte d'un niveau par victoire. Après une Fermeture, sauter en V3
  rapporte moins vite que rejouer depuis le début (87 étoiles en 63 à 70 min, contre 49 à
  52 min) : pas de boucle rentable.

### Arbres de talents longs (faits, remplacent ceux de la V1.3)

- **78 talents par héros**, trois branches, 195 points pour tout prendre ; choix exclusifs,
  passerelles entre branches, un sommet par branche. Fichiers : `talents-gaspard.ts`,
  `talents-iris.ts`, `talents-layout.ts` (dessin de l'arbre), `talent-effects.ts` (effets en
  données) ; les six talents d'origine de chaque branche gardent leur effet.
- **Points** : caïds battus par version, maîtrise, objectifs marquants (`FEATS`). Les anciennes
  sauvegardes gardent leurs talents. Redistribution gratuite, « Conseil » dépense tout seul.
- **Équilibre simulé** (joueur actif, « Conseil » toujours appliqué, 9 graines, contre la
  version précédente) : bistrot V2 −9 %, V3 −7 %, izakaya V1 jouée après la V2 −25 %, izakaya
  V2 −25 % ; aucune partie bloquée. Accepté pour cette version, à revoir avec la région 3.

### Demandes en cours : Iris et la troisième zone

- **Iris** : animations de tir, équipement à elle et améliorations à elle (fait).
- **Région 3 : un restaurant aux Caraïbes**, avec beaucoup de blagues de pirates (pirates
  génériques et originaux ; on rit de la piraterie et de la cuisine, jamais des gens).

### Interface téléphone : « le passe-plat » (faite)

Active quand l'écran fait au plus 600 px de large ou 520 px de haut (`body.tel`, puis `tel-p`
ou `tel-l`, voir `src/ui/tel.ts`) ; l'ordinateur ne change pas.

- **Barre unique** : Améliorer, Combos, Équipement, Carte, Vestiaire (en bas en portrait, à
  droite en paysage). Une entrée n'apparaît qu'une fois présentée par Gaspard.
- **Tiroir** : mi-hauteur (le combat continue et se recadre au-dessus) ou plein ; la Pause
  l'occupe en entier. Échap / retour le referment.
- **En haut** : stage et vague, pièces, pause (étoile quand une Fermeture rapporte). La
  vitesse, la carte du chef, le son et « ← Jeux » sont dans la Pause.
- **Bloc héros** : deux barres de vie, Avancer / Farmer, une rangée de capacités nommées par
  héros (une seule, avec le portrait pour changer, sur petit écran tiroir ouvert).
- **Raccourcis** : ticket → Carte, pièces → Améliorer, barre de vie → Combos du héros, achat
  éclair (meilleur gain de puissance par pièce, à la quantité choisie), objet meilleur →
  « Équiper ».
- **Cadrage** : la caméra centre l'action dans la place réellement libre, mesurée quelques
  fois par seconde (`mesurer`, puis `Stage.cadrer`) ; chiffres et bulles y restent.

## Après la V1

- Régions suivantes (cuisines du monde), avec une recherche sur les plats typiques de
  chaque restaurant et de chaque poste ; grand prestige à la libération de la planète.
- Recrutement de 3 autres cuistots (rapide, lourd, soutien), avec la même démarche de
  design personnage, puis combos croisés entre héros.

## Fiche personnage : Chef Gaspard « Julienne » (héros de la V1)

**Identité.** Chef de cuisine, homme, la trentaine. Son restaurant a été envahi par
le Front de libération de la nourriture la veille d'une grande soirée : il veut **reprendre SA
cuisine**. Le prestige « fermer le restaurant » est donc naturel : il rouvre, plus fort.

**Rôle.** Cogneur polyvalent : la base de l'éditeur de combos, avec des coups variés.

**Silhouette.** Athlétique aux proportions réalistes, mais stylisé (formes low-poly
franches, mains et lame bien lisibles de loin et sur mobile).

**Tenue et visage.**
- Veste de chef blanche croisée, customisée : manches retroussées, tablier noir noué à la
  taille, torchon sur l'épaule, chaussures de sécurité.
- **Bandana** à la place de la toque (silhouette compacte et nerveuse).
- **Cicatrice** au sourcil et marque de brûlure sur l'avant-bras : le vétéran des coups de feu.
- Palette : **blanc, noir, rouge tomate** (bandana et détails rouges).

**Arme.** **Couteau de chef XL tenu à deux mains.** Style de combat qui mélange :
- de grandes taillades en arc, lourdes, qui touchent plusieurs ennemis ;
- des coupes éclair façon dégainage, avec une pause dramatique avant que les tranches tombent ;
- des coups de corps (épaule, pied, pommeau), utiles comme maillons de combo.

**Impacts.** Au KO, les légumes sont **découpés en morceaux** low-poly qui volent, avec
une éclaboussure de jus. La forme de la découpe (tranches, dés, julienne) dépend du
dernier coup du combo.

**Personnalité.** Désabusé et cynique, il transforme toute situation, même désespérée,
en blague pour ne pas avoir à la subir. Humour sec, jamais méchant envers le joueur.
- **Bulles de réplique** aux moments clés, rares pour ne pas lasser : début de boss, KO,
  montée de niveau, échec contre un boss. Exemples : « Bon. Je note : la carotte, ça
  mord. » / « Trois étoiles au guide. Pour la violence. »
- **Descriptions** des objets et des recettes-coups écrites de sa voix.

**Attitudes (animations de vie).**
- Au repos, couteau posé sur l'épaule, il tapote le dos de la lame.
- Haussement d'épaules blasé après un KO.
- Il resserre son bandana avant un boss : le seul moment où il a l'air sérieux.
- Il ne lâche jamais le torchon : il s'essuie la lame ou le front pendant les temps morts.

**Ultime : « Service ! »**. Un tourbillon de lame découpe tout l'écran en julienne, puis il
plante le couteau au sol. Ralenti et tremblement de caméra. C'est la capacité débloquée au
premier caïd ; sa version de chaîne, débloquée tard, s'appelle « Coup de grâce du chef ».

## Options graphiques (menu Pause, volet « Graphismes »)

- **Préréglages** : Auto (par défaut, s'adapte au rythme d'images), Basse, Moyenne, Haute,
  Ultra (jamais choisi tout seul). Toucher un réglage fin passe en « Personnalisé ».
  Auto, Basse, Moyenne et Haute sont rendus comme avant, sans passe supplémentaire.
- **Code** : `render/graphics-reglages.ts` (types, validation, stockage), `render/graphics.ts`
  (préréglages, application, limite d'images), `render/graphics-chaine.ts` et
  `graphics-shaders.ts` (tampon MSAA, FXAA, netteté, halo, couleurs), `render/graphics-ombres.ts`
  (carte d'ombres portées, sol plan), `ui/graphics-panel.ts`, `ui/fps.ts`.
- **Anticrénelage** : la chaîne n'existe que si un réglage l'exige ; sinon on dessine
  directement dans le canevas. Les caméras de toutes les scènes (dont l'aperçu du Vestiaire)
  visent le tampon ; l'alpha est conservé (le décor du Vestiaire est derrière le canevas).
- **Stockage** : clé `web-gamio:idle-beatemup:gfx`, `{mode, step, reglages?, confort}` ;
  l'ancien format `{mode, step}` se lit tel quel.
- **Écartés** : FXAA ajouté au MSAA (aucun gain visible, image un peu plus floue) ;
  filtrage anisotrope ×16 (indiscernable du ×8) ; flou de mouvement, profondeur de champ,
  occlusion ambiante (sans intérêt dans ce style, l'ombre des creux est déjà peinte).
