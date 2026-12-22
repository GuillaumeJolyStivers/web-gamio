# Idle beat them all « cuisine en guerre » — DESIGN

> Nom de travail. Pistes de titre originales à valider : **Brigade Baston**,
> **Coup de Feu en Cuisine**, **La Mêlée des Fourneaux**. Le dossier sera renommé
> (`games/<slug>/`) une fois le nom choisi.

## Pitch

Des ingrédients OGM devenus conscients ont fondé le **Front de libération de la
nourriture** et pris d'assaut les cuisines. Chef Gaspard « Julienne » reprend la sienne,
poste par poste, couteau XL en main, puis part libérer les cuisines du monde entier.
Le combat est automatique ; le joueur compose les combos, équipe le héros et le fait
grandir pendant des jours. Le bestiaire est détaillé dans [`ENNEMIS.md`](ENNEMIS.md).

## Choix de cadrage (réponses de l'utilisateur)

| Sujet | Choix |
|---|---|
| Univers / ton | Cuisine en guerre : légumes, viandes et pâtisseries OGM devenus conscients, organisés par famille, chaque famille avec son caïd. Voyous cartoon, humour. |
| Idle / action | 100 % automatique. Le joueur ne frappe pas : il **construit** les coups et combos que la brigade exécute seule. |
| Build de combat | **Chaîne de combo par héros** (3 → 6 emplacements, synergies entre coups qui se suivent) **+ règles « si… alors… »** débloquées plus tard (ex. « si boss → super-coup », « si 3+ ennemis → balayage »). |
| Vue / rendu | 3D low-poly, couloir de beat them all en profondeur. Esthétique des moteurs 3D de l'ère PS2 (référence de style seulement). |
| Héros | **V1 : un seul héros, Chef Gaspard « Julienne »** (fiche ci-dessous). Après la V1 : équipe à débloquer jusqu'à 4 (rapide, lourd, soutien). |
| Progression | Améliorations · gains hors ligne · équipement (ustensiles-armes, tabliers, raretés) · prestige « fermer le restaurant » → étoiles de chef · recettes-combos (nouveaux coups débloqués avec des ingrédients lootés). |
| Structure | **Régions = cuisines du monde** → **zones = postes de la brigade** → **1 stage = 1 famille** (10 vagues, caïd à la 10ᵉ) → boss de région. Région 1 (V1) : le bistrot de Gaspard, 3 postes × 4 familles + la Passe. Si on bloque, on refarme le stage précédent. |
| Durée | Session de retour 5-15 min ; progression **longue, plusieurs jours** : gros nombres (notation 1.2K, 3.4M, puis aa/ab…), prestiges multiples. |
| Graphismes / audio | Modèles générés en code, couleurs par sommet, petites textures procédurales, brouillard, rendu basse résolution agrandi. Bruitages et musique synthétisés en WebAudio. Aucun asset externe. |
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

- **Manette** : A valider, B retour, Start pause, croix / stick focus (tout le HUD ;
  gauche / droite change une liste de règle), LB / RB onglets, Y Avancer / Farmer,
  Select son.
- **Mobile** : en portrait, l'action descend quand le tiroir est fermé ; en paysage
  téléphone, le panneau est repliable et l'action se décale quand il est ouvert.
- **Ressentis** : blanc prolongé et secousse sur critique, « Service ! » en grand,
  ralenti après le coup fatal d'un caïd, poussière sous les gros gabarits.

## Règles de combat (étape 3)

- **Coups** (`src/game/moves.ts`) : taillade en arc (lourd, multi-cibles), coupe éclair
  (rapide, 2 cibles), coup de pied (corps, projection), coup d'épaule (corps, charge).
- **Chaîne de départ** : pied → taillade → éclair, jouée en boucle.
- **Synergies** (coup précédent → coup suivant) : projection → lourd « Écrasé au sol » ×1,6 ;
  charge → rapide « Ouverture » ×1,4 + critique ; rapide → rapide « Ciseaux » ×1,3 ;
  lourd → corps « Retour de manche » ×1,25.
- **Rôles** : le costaud et le caïd encaissent (seuls les coups lourds brisent leur garde),
  le rapide esquive 30 % des coups non rapides, le tireur reste à distance, le soutien
  soigne (15 %) et protège ses voisins (−30 % de dégâts, barre bleue). 3 ennemis au
  contact au maximum, les autres tournent autour.
- **Caïd** en 2 phases ; Big Ruta : à 50 % il s'enterre et ressurgit sous Gaspard.
- **Échec** : KO, réplique, repli d'un stage et passage en mode farm (le stage boucle sans
  caïd). Le bouton Avancer / Farmer bascule le mode.
- **Difficulté** : PV ×1,55 et dégâts ×1,32 par stage, +7 % de PV par vague. Le stage 1 se
  gagne aux stats de départ ; la suite demandera les améliorations (étape 4).

## Contenu de la région 1 (étape 8)

- **13 stages par cycle** : les 12 familles d'ENNEMIS.md (stages « 1-1 » à « 3-4 »), puis
  « La Passe » (ennemis de toutes les familles et le Pot-au-feu Suprême). Au-delà, la
  région boucle (« 1-1 ·2 », « 1-1 ·3 »…) avec la difficulté qui continue de monter, en
  attendant la région 2.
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
- **Grand prestige** (libération de la planète) : après la V1, quand il y aura plusieurs régions.

## Équipement (étape 6)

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

## Éditeur de combos (étape 5)

- **Chaîne** : 3 emplacements au départ, puis 4e, 5e, 6e à 400, 12K et 400K pièces.
  Gaspard la joue en boucle ; l'éditeur affiche la synergie entre chaque paire de coups,
  y compris le retour au début. Les doublons sont permis (éclair → éclair = Ciseaux).
- **Construire** : toucher un emplacement puis un coup (la sélection passe à
  l'emplacement suivant), ou glisser un coup sur un emplacement, ou un emplacement sur
  un autre pour les échanger. Au doigt, on glisse depuis la poignée ⠿ (le reste de la
  carte fait défiler). Défilement automatique près des bords. Touche C : onglet Combos.
- **Ingrédients** : chaque ennemi lâche le sien (sbire 35 %, rapide 40 %, tireur 50 %,
  soutien 60 %, costaud et caïd 100 % ; Big Ruta lâche une « Fane de Big Ruta »).
- **Recettes-coups** :
  | Coup | Tags | Recette |
  |---|---|---|
  | Coup d'épaule | corps, charge | 15 carottes, 4 betteraves |
  | Coup de pommeau (étourdit 1,6 s) | corps | 10 panais, 10 radis |
  | Brunoise (3 coups) | rapide | 20 radis, 20 carottes, 6 céleris-raves |
  | Service ! (ultime, tourbillon + couteau planté, 4 impacts) | lourd, rapide | 3 fanes de Big Ruta, 12 betteraves, 12 céleris-raves |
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
  | Récupération | régénération +0,2 %/s (max 40) | 30 × 1,22ⁿ |
  | Pourboires | pièces +10 % | 80 × 1,32ⁿ |
- **Courbe simulée** (jeu actif, achats gloutons) : région 1 bouclée en ~1 h, stage 17 vers
  2 h, mur vers le stage 20-23 après 6-10 h : c'est là que le prestige prendra le relais.
- **Hors ligne** : au retour (chargement ou onglet revenu après plus d'une minute), récap
  avec une note de Gaspard et les pièces gagnées = rythme mesuré en jeu (moyenne
  glissante) × durée (plafond 12 h) × 60 %. Pas d'avancée de stage hors ligne.
- **Grands nombres** : 1.2K, 3.4M, 5.6B, 7.8T puis aa, ab… jusqu'à zz.

## V1.1 — retours de jeu (à faire)

Retours : animations lourdes et figées ; acquisition des coups à revoir, et beaucoup
plus de coups ; éviter l'abus de coups identiques ; capacités activables absentes ;
rendu trop grossier. Choix validés :

- **Coups identiques** : une seule copie de chaque coup dans la chaîne, mais beaucoup
  de coups existent en variantes proches (taillade montante, descendante, en revers…)
  pour une chorégraphie variée.
- **Capacités activables** : 3 à 4 capacités à recharge (ex. « Coup de feu », rage
  temporaire ; « Flambé », zone de feu ; « Pause café », soin ; « Service ! », ultime),
  touches 1-4, tactile, manette, avec une option « lancer automatiquement » pour rester
  idle quand on ne regarde pas et hors ligne. Le jeu n'est donc plus 100 % automatique.
- **Acquisition des coups (~24 coups)** : chaque caïd vaincu donne la fiche-recette du coup
  typique de sa famille ; les ingrédients servent à cuisiner puis améliorer les coups ;
  chaque coup gagne des niveaux de maîtrise à l'usage (dégâts, effets en plus).
- **Ingrédients par type** (et non plus par ennemi) : chaque ennemi lâche des ingrédients
  de son type nutritionnel ; les recettes demandent des quantités par type.
  | Type | Ennemis |
  |---|---|
  | Légume | Racines, Bulbes, céleri, courgette, ciboulette, romarin |
  | Fruit | Légumes d'été (tomate, piment, poivron, aubergine), fruits des tartes et de la charlotte |
  | Protéine | Bœuf, agneau, volaille, légumineuses |
  | Glucide | Choux, tartes, gâteaux et viennoiseries, crèmes sucrées |
  | Lipide | Charcuterie grillée, beurre, peau croustillante, crème, baba |
  | Épice (rare) | Caïds uniquement : recettes avancées et améliorations de maîtrise |
  Un ennemi « mixte » lâche son type principal et parfois un second (ex. la Tarte Tatin :
  glucide, parfois fruit). Le garde-manger affiche six jauges au lieu d'une liste.
- **Rendu** : pleine résolution avec anti-crénelage, modèles plus détaillés (plus de
  facettes, ombrage lisse sur les formes rondes), ombres douces au sol, éclairage plus
  travaillé ; le style low-poly coloré reste, en plus propre.
- **Fluidité** : transitions plus souples entre poses, anticipation et accompagnement des
  coups, enchaînement direct d'un coup au suivant sans retour en garde, marche plus
  souple, réactions des ennemis moins raides.

Plan proposé, par étapes, chacune vérifiée dans Chromium :
1. **Rendu net** : pleine résolution, anti-crénelage, ombres, lissage des formes rondes,
   modèles de Gaspard et des ennemis affinés.
2. **Fluidité des animations** : refonte du lecteur de poses (fondus, courbes, enchaînements),
   retouche de toutes les actions de Gaspard et des ennemis.
3. **Coups v2** : ~24 coups (variantes comprises) avec leurs animations, une copie par
   chaîne, fiches-recettes des caïds, cuisine et maîtrise, éditeur adapté, migration des
   sauvegardes.
4. **Capacités activables** : 4 capacités, barre de boutons, recharges, option auto,
   clavier, tactile, manette, sons.
5. **Rééquilibrage et QA** : simulation, test mobile et manette, mise à jour de la vignette.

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

**Coup ultime : « Service ! »** (le dernier maillon de combo, débloqué tard). Un tourbillon
de lame découpe tout l'écran en julienne, puis il plante le couteau au sol en criant
« Service ! ». Ralenti et tremblement de caméra.
