# NÉANT//PROTOCOLE — design

**Pitch** : FPS roguelite incrémental en 3D low-poly néon. Une Réplique, copie imprimée d'un opérateur,
est réimprimée à chaque mort pour descendre, zone après zone, jusqu'au fond du Puits de Thessa-IV.

## Lore
(Canon validé avec l'utilisateur à la révision du lore de la v3.1 ; la bible fait foi pour le détail.)
- **La Dérive** est une infection micro-organique dont les colonies communiquent par **signaux électriques** :
  branchées sur un système nerveux, elles lisent la mémoire et contrôlent les pensées ; branchées sur un
  circuit, elles pilotent les machines. Elle a été **fabriquée** : c'est l'organe que **l'Auditeur**, être
  vivant venu d'ailleurs et enfoui sous Thessa-IV, a façonné pour explorer la galaxie et se répliquer à
  travers la vie qu'il rencontre. L'Auditeur est curieux, pas belliqueux : il ne devient agressif (par la
  Dérive) que lorsque ses hôtes comprennent ce qui leur arrive et cherchent à le tuer.
- **Le signal de 64 impulsions** est le battement de l'Auditeur (64 coups puis un silence, son rythme de
  sommeil) ; la Dérive s'en sert comme en-tête ; les Bâtisseurs l'ont copié pour l'endormir (la berceuse) ;
  Sand le chante décalé d'un temps pour le tenir.
- **Les Bâtisseurs**, il y a des siècles, ont muré leur Cité avec la Dérive dedans, pour que ce qui écoute
  n'entende rien de plus du monde du dessus. La Corporation a étudié leurs fouilles avant la colonie : les
  cuves du Berceau en viennent.
- **La Corporation savait** : elle a financé l'interface neuronale NX-7 « en cas de contact » et envoyé le
  Dr Aurèle Sand comme sonde. Au forage 7, Ilya Moretti touche la paroi à mains nues (premier contact) ; la
  Dérive gagne la colonie Aube-Grise ; quand les colons comprennent et résistent, elle devient hostile ;
  les rapports automatiques du bureau de Sato rassurent longtemps le siège, et Sand fait taire l'appel de détresse pour qu'on ne vienne pas le
  prendre. La colonie n'émet plus depuis des mois. Le conteneur TH4-0 (un caisson bâtisseur repeint) gagne
  Kessler-9 et l'infection prend l'équipage, puis IRIS.
- **Sand**, lu par la Dérive, a lu en retour : avec son implant, il a contre-piraté l'Auditeur et le tient,
  au prix de son corps devenu un super-Cortex au fond du Puits. La Corporation veut ce corps pour faire de
  la Dérive une arme. L'Auditeur vaincu à l'étage 20 n'était que la part que Sand ne retenait pas.
- **Les Répliques** sont imprimées dans les cuves du Berceau, numérotées par lignée (les copies du joueur
  à partir de 0348 ; R-0001, la Première, est descendue il y a six ans) ; un cycle vaut un jour standard.
  Imprimées, elles sont prévues pour se désagréger dans la nature : les pilotes Titan, immobilisés par la
  Dérive dans leurs coques, ont disparu ainsi. Toute Réplique porte la **Directive d'action pour le bien
  commun**, imposée par le **Conseil de la Charte** (Charte des entités imprimées signée par les
  gouvernements) : elle ne choisit pas pour la Réplique, elle la force à regarder. **Varn**, cadre de la
  Corporation, reste évasive pour ne pas l'activer ; **Pell** glisse en secret le codex dans chaque Réplique
  (ses notes « — P. » apparaissent après la troisième séance du labo).
- **Les fins** : « La consigne » (livrer le corps ; l'ère des insectes) ou « Le bien commun » (détruire le
  corps ; l'Auditeur meurt avec Sand, Pell est emmené). Le jeu continue ensuite « comme avant » pour
  rejouer, hors récit. Une **fin secrète** (« La Charte » : sauver Pell en alertant le Conseil de la
  Charte par une antenne pirate) s'ajoute depuis l'étape 6 de la v3.1 : voir « La fin secrète » plus bas.

## Boss (hôtes de la Dérive)
5 par zone, aux étages 5, 10, 15, 20, 25 puis en cycle. Présentation à l'entrée en
combat, transmissions à 66 % et 33 % de PV, archive récupérée à la mort (codex).
- Station : Superviseur IRIS, Dr Hélène Varga, Le Quart de nuit, Contremaître Okafor, ARCHIVE.
- Colonie : La Moissonneuse, Gouverneur Sato, Les Jumeaux Reyes, La Foreuse-Mère, Le Relais Phare.
- Ruche : La Matrone, Ilya Moretti, L'Architecte, La Voix, L'Œil du Puits.
- Cité Close (v2.0) : Le Contremaître de la Brèche, La Veilleuse, Le Cortex-Archiviste,
  Le Maître-Maçon, L'Écoute.

Chara-design (v3.2.3, après analyse des 25 hôtes en captures studio et arène) :
- **Socle commun** à tous les hôtes (`stylizeBoss`, enemyModels.ts) : contour encré (coque inversée, couleur
  signature assombrie, sur les 48 plus grandes formes), lueur signature qui respire et s'avive en attaque,
  corps relevés par la couleur signature (+3,5 %), métal plafonné à 0,2 (sans reflets, il sortait noir). Les
  hôtes faits à la main (matériaux `keep` : l'Auditeur, Sand) gardent leurs réglages.
- **Neuf hôtes redessinés** (`game/hosts.ts`), chacun avec un point focal humain ou lisible :
  - *Dr Varga* : elle, pâle, en suspension dans sa cuve de soins lumineuse ; scialytique au-dessus ; six bras
    chirurgicaux aux lames lumineuses.
  - *Le Quart de nuit* : six bustes pâles en uniforme, sur deux étages autour d'une colonne de câbles, une bande
    de lumière sur chaque visage ; l'anneau de la pensée commune tourne au sommet.
  - *Gouverneur Sato* : blindé de parade à pattes et tribune ; lui, debout, micro, deux pavillons de
    haut-parleurs, étendard.
  - *Les Jumeaux Reyes* : un seul torse épais fendu par la couture lumineuse de l'infection, deux têtes (une
    droite, une penchée), deux bras puissants et deux grêles.
  - *La Matrone* : reine au thorax dressé, couronne d'épines, tête aux yeux nombreux ; sac à œufs translucide
    où luisent les œufs ; six pattes.
  - *Ilya Moretti* : foreur pâle en combinaison, enraciné dans la Ruche ; sa lampe frontale projette un faisceau.
  - *Le Maître-Maçon* : porte la dernière dalle du mur dans son dos (joints de mortier lumineux) ; truelle
    géante d'où goutte le mortier ; le grand mur plat derrière lui a disparu.
  - *L'Écoute* : serpent-Cortex en hélice continue autour du puits, anneaux lumineux, tête à collerette
    d'écoute ; l'organe central (point faible) au milieu.
  - *Mara Ilunga* : grande et centrale, robe de racines, bras ouverts, sous une arche de trois arbres de mémoire.
  Zones de touche recalées sur la tête de chaque humain (`BOSS_FIT`, enemies.ts).
- **Dix retouches** (v3.2.4, `touchUp` dans `game/hosts.ts`, R-0001 dans enemyModels.ts) : IRIS (œil agrandi,
  iris et pupille, halo de huit écrans qui tourne) ; Okafor (cabine vitrée en saillie, pilote visible, plafonnier,
  bandes de danger, mâchoires lumineuses ; tête = le pilote) ; ARCHIVE (dix visages pâles de l'équipage sur les
  flancs) ; la Moissonneuse (rabatteur à dents qui tourne, diviseurs, phares) ; la Foreuse-Mère (de face, le foret
  n'est plus un disque jaune : goujures en spirale qui tournent avec lui, fissures incandescentes, couronne de
  dents, petite pointe chauffée à blanc ; vérins et phares autour du collier ; coutures incandescentes) ; le Relais Phare (faisceau qui balaie depuis la
  parabole, anneaux d'émission) ; la Voix (tête agrandie, collerette de neuf bouches lumineuses qui tourne) ; la
  Brèche (le grand pan de mur plat retiré) ; R-0001 (×2,5 au lieu de ×2,15, colonne d'aura spectrale, anneau au
  sol, matricule lumineux) ; le Chantre (couronne de 64 glyphes entièrement lumineuse, trois anneaux de
  résonance).

Combat de boss :
- Arène de 24 × 24 cases (96 m), piliers et caisses en couronnes ; PV ×5 par rapport au gabarit.
- Zones sous plafond (station 4,2 m, Ruche 3,8 m) : plafond de l'arène relevé à 10,5 m (`BOSS_CEILING`,
  `ceilingAt`), murs de l'arène montés jusqu'à lui, linteaux au-dessus des ouvertures ; tirs et grenades suivent
  ce plafond ; les lampes montent, leur lumière reste à la hauteur ordinaire (v3.2.3 : Okafor, Varga, la Voix…
  passaient à travers le plafond).
- 21 schémas : anneau, rafale, charge, autoguidés, éventail, laser à sauter, drones, mortier, lames, acide,
  larves, enfouissement, nova, pluie, clones, et depuis la v2.0 spirale, murs à trouée, tir de précision,
  ondes de choc à sauter (`hazards.wave`), frappe orbitale, ruées en chaîne.
- Choix pondéré du schéma : affinité avec la distance (`PAT_FIT`), préférences du boss (répétitions dans sa
  liste), ligne de vue, pas de redite des deux derniers, invocations espacées de 10 s.
- Lecture du joueur (vitesse lissée) pour anticiper ; charges télégraphiées ; strafe à changements de sens,
  esquive latérale sur gros dégâts, contournement par le champ de flux ; enchaînements en phases 2–3.

## Boucle
- **Run sans fin** : on choisit une classe + une zone débloquée. Étages générés (grille de
  salles + couloirs), boss tous les 5 étages. Trouver l'ascenseur pour descendre. Après
  l'étage 10, étages plus grands et difficulté exponentielle.
  Entre deux étages : choisir 1 implant parmi 3 (bonus de run).
- **Étages** : salles spéciales (boutique, défi, autel maudit, terminal), événements dès
  l'étage 6, objectifs bonus, paliers de 10 étages avec gardien, téléporteurs et balise.
- **Thèmes de salle** : 6 par zone (ex. salle des serveurs, cœur du réacteur, hydroponie,
  raffinerie, serre, nid de cristal, ossuaire…). Chacun a son agencement d'obstacles
  (rangées, damier, couronne, îlots, équipements le long des murs), ses modèles de
  piliers et de caisses, ses accessoires muraux, son sol, sa teinte de murs et la
  couleur de ses lampes. Certaines salles ont des angles découpés (formes en L, T, croix),
  les couloirs droits sont rythmés d'arches.
- **Espace de combat** : salles de 24 à 36 m de côté (grandes : 36 à 48 m), un couloir sur deux
  double ; aucun obstacle ne ferme une case sur trois côtés (pas de recoin où se coincer en
  reculant), hors terrasses de la Cité. Vitesse de base +20 % pour toutes les classes.
- **Charognards** : 1 à 3 ennemis isolés par étage dans les couloirs, penchés sur un cadavre
  qu'ils fouillent par à-coups. Ils ne voient que devant eux (8 m en fouillant, 14 m en
  guettant) et entendent à 4,5 m : on peut les prendre à revers.
- **Sas** : portes blindées qui se ferment pendant un défi, contre le boss (arène scellée)
  et dans les **salles d'embuscade** (dès l'étage 2, 20 à 45 % des salles de combat) :
  impossible de fuir pour se régénérer. Les sas se rouvrent quand la salle est nettoyée
  (bonus de noyaux et d'XP) ; sécurité : réouverture après 90 s (embuscade) ou 180 s (défi).
- **Sauvegarde** automatique au début de chaque étage (« Reprendre » sur l'écran titre).
- **Fin de run** (mort ou abandon) : retour direct à la sélection personnage/zone avec un
  rapport. L'XP (éliminations, élites, boss, étages, dégâts, précision, temps, × zone ×
  profondeur) est convertie en niveaux → points de compétence de la classe jouée
  (abandon = 85 %). Après un boss, on peut **s'extraire** : fin de run avec +30 % d'XP
  (+10 % par boss supplémentaire, max +80 %).
- **Méta** : niveaux de classe → points → arbre de compétences (tronc commun + 2
  spécialisations, une seule active, changement gratuit au hangar).
- **Artefacts** : 25 objets uniques trouvés en run (salles-coffres, boss), conservés à vie,
  bonus passifs, améliorables (niv. 1-5) avec des Noyaux ; 6 ensembles à bonus.
- **Succès** (17) : XP et couleurs cosmétiques. Arme de départ alternative au niveau 12.
  Niveau max 70. Sauvegarde exportable (code).
- **Zones** : Station orbitale Kessler-9 → Colonie Aube-Grise (boss étage 5 de la station)
  → Ruche Sous-Crustale (boss étage 5 de la colonie).

## Classes
Arbre de compétences (par classe) : tronc commun, deux spécialisations à trois paliers, puis un
prolongement commun jusqu'au *Protocole NÉANT* (niveau 85). 36 nœuds. 4 points par niveau ; un rang
coûte 5 points et une clé de voûte 15 (prix +25 % exacts). Niveau max 180 : une voie complète
(tronc + une spécialisation) coûte 525 points (niveau 133), l'arbre entier 705 (niveau 178).
Les sauvegardes dont l'arbre dépasse le budget sont remboursées au chargement.
- **Sentinelle** (fusil d'assaut, bouclier cinétique) : Bastion / Démolisseur.
- **Spectre** (fusil à rail, saut phasique) : Lame fantôme / Tireur d'élite.
- **Ingénieur** (lance-arc, drone-tourelle) : Essaim / Nanites.
- **Juggernaut** (gantelet-pilon, rotor de siège) : Broyeur / Forteresse mobile. Armure de
  puissance lourde : 175 PV, 30 % d'armure, 3 PV/s, 20 % de vol de vie au corps à corps.
  Rapide (10 m/s, 8,3 avant le bonus général) mais avec de l'inertie (accélération 5,5 contre 14). Allonge de base
  +25 % sur toutes ses armes de mêlée. Les coups frappent tous les ennemis dans un cône devant
  soi et repoussent les petits ; les boucliers frontaux ne les arrêtent pas.
  Lore en jeu (codex « Programme Titan », 3 entrées) : fiche technique au premier
  déploiement d'un Juggernaut ; journal de l'équipe de démolition du forage 7 sur un terminal
  de la Colonie (après deux journaux lus) ; épave Titan vide, affaissée contre une paroi, dans
  la Ruche (40 % des étages non-boss dès l'étage 2, même tirage en coop). Arme alternative (niv. 12) : marteau sismique Ruine, plus
  lent, onde de choc au sol (rayon 2,6 m, épargne les volants). Capacité *Rotor de siège* :
  le gantelet se déploie en mitrailleuse rotative pendant 3 s (× puissance de capacité),
  la réponse aux ennemis volants. Clé de voûte *Inarrêtable* : ignore les projections.
- **Commando** (v3.1 étape 11 ; deux pistolets-mitrailleurs en akimbo, Surrégime) : Acrobate / Tempête.
  Assaut mobile : 110 PV, 4 % d'armure, 0,4 PV/s, vitesse 7 (avant bonus général), 8 % de critique.
  Arme de départ *Jumeaux Rafale-2* (`kind: 'smg'`, `akimbo: true`) : 5,5 dégâts, 1 500 coups/min cumulés
  (une balle par main, tir alterné droite/gauche), 60 munitions au total (deux chargeurs de 30), rechargement
  1,5 s, dispersion 0,03 qui monte en tir prolongé (jusqu'à ×3,2 du réglage de l'arme, retombe en ~0,5 s).
  Arme alternative (niv. 12) : *Jumeaux Grondin-4*, 9,5 dégâts, 900 coups/min, 40 munitions, plus sage.
  **Pas de visée à la mire** : le clic droit (ou le bouton de visée tactile / gâchette de manette) passe en
  **tir croisé** : les deux armes tirent ensemble, dispersion ×0,55, même cadence cumulée, déplacement
  −20 % pendant le tir. Mobilité : tir en courant avec seulement 40 % de la pénalité de dispersion de
  déplacement (`runGun`), glissade plus longue (+20 %), saut plus haut (+10 %), +10 % de dégâts en glissade
  ou en l'air (`moveDamage`). Capacité *Surrégime* (14 s) : 6 s de cadence +40 %, vitesse +25 %, chargeurs
  pleins et aucune munition consommée ; chaque élimination ajoute 0,3 s (plafond 12 s). Spé *Acrobate* :
  dégâts en mouvement, glissade, saut, esquive (clés de voûte Tourbillon, Funambule, Acrobate parfait) ;
  spé *Tempête* : cadence, chargeurs, dispersion, tirs gratuits, Surrégime prolongé (Fusillade, Pluie de
  plomb, Tempête parfaite). Armurerie : mêmes pièces que les armes à feu sauf le viseur (pas de visée) ;
  le montage s'applique aux deux armes. Tenue d'origine : casque de brèche à crête, harnais de brèche
  rose vif ; équipements débloqués aux étages 5, 10, 20 avec la classe. Succès « Deux mains, zéro pause ».
  Toujours disponible dès le début (comme les autres classes).
  Lore : Réplique imprimée en urgence pour les sas de la station, fiche de lignée « Vite ».

## Opérateurs et personnages (v2.0)
Modèle d'opérateur articulé (`game/avatar.ts`) : squelette complet, volumes biseautés low-poly, usure
peinte, matricule de la Réplique, liseré et détails lumineux de classe. L'arme est portée par le buste et
tenue à deux mains (cinématique inverse) ; animation procédurale de marche, course, saut, visée et recul.
Les personnages du Berceau (Pell, drone d'Intendance, projection de Varn, Répliques en cuve) suivent le
contrat `game/npc/types.ts` (routine d'ambiance, regard vers l'opérateur, parole synchronisée sur les
sous-titres des scènes). Outils partagés : `game/lowpoly.ts`.
La Superviseure Varn (visage retenu : mèche grise, fines lunettes) apparaît en projection : visage
plein et lisible de face, arrière de la tête presque transparent, corps en hologramme plus discret.

## Armurerie (v3.1, `data/weaponMods.ts`)
Onglet « Armurerie » du hangar (poste Hangar du Berceau, ou Hangar du menu) : des accessoires pour les huit
armes de classe (arme de départ et arme alternative de chaque classe ; pas les armes secondaires).
- **Emplacements** : armes à feu : viseur, canon, poignée, crosse, chargeur ; mêlée (Juggernaut) : tête de
  frappe, manche, vérins. Chaque emplacement reçoit la pièce d'origine (aucun effet) ou un accessoire.
- **Avantages et défauts** (multiplicateurs, cumulés, jamais sous 20 % de l'arme d'origine) :

  | Pièce | Avantages | Défauts |
  | --- | --- | --- |
  | Point rouge compact | mise en visée +35 % | grossissement −45 % |
  | Mire holographique | (remplace une lunette) | — |
  | Lunette ×3,5 | vue dans la lunette, dispersion −15 % | mise en visée −35 %, déplacement en visée −20 % |
  | Canon long | dégâts +15 %, portée +25 % | cadence −12 %, mise en visée −10 % |
  | Canon court | cadence +12 %, mise en visée +15 % | dégâts −8 %, dispersion +20 %, portée −15 % |
  | Frein de bouche | recul −35 %, dispersion −10 % | dégâts −5 % |
  | Poignée verticale | recul −25 % | mise en visée −10 % |
  | Poignée d'angle | mise en visée +25 % | recul +8 % |
  | Stabilisateur | dispersion −30 % | déplacement en visée −15 % |
  | Crosse lourde | recul −30 % | mise en visée −12 %, déplacement en visée −8 % |
  | Crosse squelette | mise en visée +20 %, déplacement en visée +15 % | recul +15 % |
  | Crosse repliée | mise en visée +30 %, déplacement en visée +20 % | dispersion +25 %, recul +20 % |
  | Chargeur étendu | chargeur +40 % | rechargement +20 % |
  | Chargeur à languette | rechargement −30 % | chargeur −15 % |
  | Chargeur tambour | chargeur +100 % | rechargement +45 %, mise en visée −15 %, déplacement en visée −5 % |
  | Tête lestée | dégâts +22 % | vitesse de frappe −15 % |
  | Arêtes tranchantes | vitesse de frappe +15 % | dégâts −10 % |
  | Manche allongé | allonge +30 % | vitesse de frappe −8 % |
  | Manche court | vitesse de frappe +12 % | allonge −15 % |
  | Vérins renforcés | dégâts +12 % | vitesse de frappe −6 % |
  | Vérins à détente rapide | vitesse de frappe +18 % | dégâts −4 % |
- **Achat** en noyaux (450 à 1 600) ; une pièce achetée sert à toutes les armes de sa famille (armes à feu ou
  mêlée), chaque arme garde son montage (`meta.armory` : pièces possédées, montage par arme).
- **Fiche** : valeurs de l'arme montée et écart avec l'arme d'origine (vert : mieux, rouge : moins bien),
  pastilles d'effets sur chaque pièce, aperçu 3D de l'arme montée qu'on fait pivoter.
- **À l'écran** : chaque pièce change le modèle de l'arme en vue subjective (`game/weaponParts.ts`) ; la mire
  suit le viseur monté (une lunette donne la vue dans l'optique). Les avatars vus par les autres joueurs
  portent encore une arme générique : leurs armes réelles, pièces comprises, arrivent avec l'étape 3.
- Atelier de test : « Toutes les pièces d'armes ».

## Vestiaire
Écran dédié (titre → Vestiaire) avec aperçu 3D pivotant. Tenue propre à chaque classe,
composée librement : tête, visage, corps, pantalon, chaussures, équipement, avec une couleur
par emplacement. Les tenues s'achètent avec les noyaux (la monnaie des artefacts). Les
armures et équipements de classe se débloquent en atteignant des étages avec la classe
(Sentinelle : plastron 5, épaulières 10, exo-armure Bastion 20 ; Spectre : cape, harnais,
manteau spectral ; Ingénieur : sac d'outils, bras dorsal, exo-châssis ; Juggernaut : armure
de puissance Titan et heaume d'origine, variantes Siège 5, Bélier 10, Colosse 20 ; communs : gilet
pare-éclats 3, plaques de coque 15). Esthétique uniquement ; visible par les alliés en coop.
Chaque classe a sa tenue d'origine (offerte) et sa carrure : Sentinelle large, casque de garde
blanc fermé, gilet de garde et grosse épaulière, uniforme marine ; Spectre fin et élancé, masque
de phase noir à œil unique, sangles et bobines de phase violettes ; Ingénieur trapu,
combinaison orange à bandes réfléchissantes, casque jaune de maintenance (lampe, antenne,
visière de soudeur), ceinture d'outils et sac radio ; Juggernaut en armure Titan. Les tenues
génériques jamais personnalisées passent à la tenue de classe. Aperçu 3D de l'opérateur sur
l'écran de déploiement.
Pas de tête nue : la station se traverse aussi dans le vide (tyroliennes), toutes les têtes
sont des casques étanches (casque d'opérateur offert par défaut ; calot et capuche se portent
par-dessus). **Essayage** : cliquer une pièce non possédée (à acheter ou verrouillée) la montre
sur l'aperçu sans l'acheter ; bandeau « Acheter et équiper » / « Annuler l'essai » ; la tenue
enregistrée ne contient jamais de pièce non possédée.

## Combat
- Arme de classe (munitions infinies) + arme secondaire trouvée (pompe, lance-grenades,
  lance-plasma, mitrailleuse rotative), grenades, glissade, escalade des caisses.
- Ennemis : 15 types par zone, chacun nommé et modélisé pour sa zone. 4 de base (assaut,
  tireur, volant, lourd), puis deux nouveaux par étage jusqu'à l'étage 6 : kamikaze, tireur
  d'élite, bouclier, invocateur, chargeur (charge en ligne droite qui projette le joueur), sauteur (bond), mortier
  (impacts annoncés au sol), soigneur (rayon de soin), essaim (meutes), rôdeur camouflé
  (invisible de loin), scissipare (se divise en essaim). Élites à variantes, boss uniques.

## Contrôles
- Clavier/souris (remappable) : ZQSD/WASD, souris, clic tir, R recharge, Maj sprint,
  C glissade, Espace saut, clic droit visée à la mire (maintenir ou basculer), E capacité,
  G grenade, A(Q)/molette/1-2 arme,
  F interagir, Tab carte, L lampe frontale (allumer/éteindre, mémorisé ; aussi dans les
  options, croix haut à la manette, bouton ✦ en tactile), Échap/P pause, M son. Bouton « Carte » sous la minimap (et clic sur
  la minimap) : grande carte cadrée sur la zone explorée, avec légende et tyroliennes.
- Tactile : joystick gauche, glisser à droite pour viser, boutons tir/capacité/recharge/
  saut/visée à la mire (◎, bascule), visée assistée légère. Glisser depuis TIR vise en
  tirant ; tir automatique optionnel dès qu'un ennemi est sous le réticule ; disposition et
  taille des boutons modifiables (Options → Commandes tactiles).
- Manette (API Gamepad, disposition standard) : sticks, gâchettes tir/visée, actions
  remappables, navigation des menus au pad, vibrations.
- **Mouvement (v3.1)** : coulé, vitesses inchangées (marche, sprint ×1,45). Au sol, démarrage et arrêt
  progressifs (≈ 0,1 s), demi-tour plus vif, on longe les murs. En l'air, l'élan est conservé et la
  trajectoire s'infléchit (40 m/s²) ; sans commande, la vitesse ne baisse que de 15 %/s. Glissade (sprint +
  C) à 1,9× la vitesse de base (plafond 2,1×), qui conserve l'élan, s'infléchit à gauche/droite et dure
  jusqu'à 1,1 s ; recul 0,9 s. Sauter en glissade garde toute la vitesse (slide-jump) ; une glissade
  demandée juste avant l'atterrissage part à la réception. Saut tolérant (0,1 s après un rebord, 0,12 s
  avant l'atterrissage). Rebords : en sautant contre une caisse, on se hisse dessus en 0,3 s et on repart
  avec 80 % de l'élan, dans la direction où l'on pousse. Caméra : roulis (1,7° en marche, 3° en
  glissade), balancement de marche, tassement à la réception, liés à l'option « Secousses » (0 = aucun)
  et atténués à la mire. Réglages en tête de `game/player.ts`.

## Interface / HUD (v3.1, étape 9 ; `ui/hud.ts`, `ui/hudfx.ts`, `ui/hudmarks.ts`)

DOM + CSS uniquement ; le HUD n'écrit dans le DOM que lorsqu'une valeur change (barres en `scaleX`, animations en `transform` / `opacity`, flashs en Web Animations), donc aucune réécriture de mise en page par image.

- **Habillage « visière de la réplique »** : coins de visière aux couleurs d'accent, lignes de balayage très légères, bande de balayage lente, animation d'apparition au lancement d'une partie (`#hud.boot`).
- **Lisibilité en combat** :
  - PV : segments de 10 %, traînée claire de perte récente (maintenue 0,45 s puis résorbée), barre et vignette qui clignotent sous 30 % (plus vite sous 15 %) ; bouclier avec traînée, éclat quand il casse et valeur chiffrée ;
  - munitions : chargeur / réserve, rouge sous 25 %, clignotement à vide, messages « CHARGEUR BAS », « RECHARGER ! », « RÉSERVE VIDE », barre de rechargement qui se remplit, grenades en anneaux ; capacité : anneau de recharge, secondes restantes, éclat quand elle est prête ;
  - **akimbo (Commando)** : `WeaponDef.akimbo` → deux jauges G / D (chaque main = la moitié du total, la main droite prend l'éventuel tir impair) ; le grand nombre reste le total des deux chargeurs ;
  - dégâts : jusqu'à 6 arcs directionnels autour du réticule (taille et durée selon les dégâts, un arc existant dans la même direction est relancé) ; marqueurs de touche (blanc), critique (jaune, plus long, anneau) et élimination (rouge, croix épaisse, anneau qui s'étend).
- **Boussole** (haut, centre ; sur mobile, pleine largeur à gauche de la mini-carte) : cap en degrés, N/E/S/O, repères pour la sortie (grisée tant que le boss vit), l'hôte, la cible marquée, les câbles de Sand, boutique / défi / autel / terminal / téléporteur découverts, coéquipiers ; hors champ le repère reste collé au bord, estompé.
- **Marqueurs dans le monde** (`HudMarks`, lecture seule sur le jeu) : élites et boss (flèche sur un ovale autour du réticule quand ils sont hors écran), butin proche (13 m : arme, artefact, données, noyau, soin si PV < 60 %), coéquipiers (nom, distance, PV, « À TERRE » clignotant). L'ovale évite les coins (boutons tactiles, mini-carte). Sélection 4 fois par seconde, positions à chaque image.
- **Contamination** : les paliers du Berceau (`contaminationStage`) règlent le niveau de parasites de l'interface (0 / 0,22 / 0,5 / 0,85) : à bas niveau un tremblement rare de quelques blocs, à haut niveau bandes de parasites, décalage chromatique du texte, texte altéré un instant, coins qui scintillent. Coupé par l'option « Parasites de l'interface (contamination) » (`settings.hudGlitch`), par « Réduire les flashs » ou par `prefers-reduced-motion` (le clignotement PV bas devient statique dans ces cas).
- **Atelier de test** (section « HUD ») : contamination forcée 0 / 50 / 100 % ou automatique, dégâts directionnels, PV bas / critiques, marqueurs de touche, coéquipiers factices (`HudMarks.fake`).

## Coopération
- 2 à 4 joueurs, hébergée par un joueur, en WebRTC pair-à-pair. Menu Coopération (v2.1) :
  opérateur, zone, puis **Partie rapide** (salon public de la même zone et de niveau proche,
  sinon on en ouvre un), **Partie privée** (code court `K7F-3QX` à donner à ses amis) ou
  **Rejoindre avec un code**. Un petit serveur de mise en relation (`server/`, Node + WebSocket,
  dans la VM de Choix Film derrière Tailscale Funnel, chemin `/neant`) transporte les codes de
  connexion WebRTC ; la partie elle-même passe d'un joueur à l'autre. Si la liaison directe
  n'aboutit pas en 12 s, les messages de jeu passent par le serveur (relais de secours). Salon
  verrouillé au lancement de la run. Rien n'est stocké.
- Sans serveur (injoignable, ou `?coop=off`) : **codes manuels**, comme avant (l'hôte crée un
  code d'invitation par joueur, l'invité renvoie un code de réponse ; un STUN public sert
  seulement à traverser les NAT). `?coop=URL` change de serveur, `&coopforce=relay` force le relais.
- L'hôte simule les ennemis (ils visent le joueur le plus proche) et diffuse l'état ~15 fois
  par seconde ; chacun simule ses déplacements et ses tirs, l'hôte applique les dégâts.
- Progression propre à chacun (classe, implants, noyaux, XP) ; butin instancié, sauf les
  artefacts, au premier qui les ramasse. Les éliminations récompensent tout le monde.
- 0 PV → à terre 35 s : un allié relève (≈2,5 s). Sinon « hors service » : on réapparaît à l'étage
  suivant (au moins 30 % des PV). Équipe entièrement à terre → fin de run : chacun se réveille dans
  la cuve de son Berceau (comme en solo).
- Un joueur sur l'ascenseur fait descendre tout le groupe. Hôte perdu → l'invité continue seul.
- **Visée à la mire** : chaque arme porte une mire holographique. À la mire : zoom (×1,5 ;
  ×2 à l'Écho, faible au pompe et à la mitrailleuse), dispersion −65 %, recul −40 %,
  déplacement −35 %, sensibilité réduite d'autant que le zoom ; incompatible avec le sprint.
- **Lunette** (v3.1, fusil à rail Aiguille du Spectre, `hasScope` du modèle d'arme) : en fin de visée,
  la vue passe dans l'optique : cercle plein écran, fils fins et point rouge au centre, arme masquée,
  grossissement ×3,5 (sensibilité réduite d'autant) ; le HUD reste visible. On en sort au rechargement,
  au changement d'arme, en pause de scène et à la mort. Souris, tactile (◎) et manette.

## Direction artistique
Low-poly sombre + néons, façon PS1 « léger » : textures en gros pixels nets (canvas
procéduraux), armes en profils extrudés biseautés, tramage ordonné 4×4 discret en fin d'image.

**Netteté et lisibilité (v3.3)** : un objet doit rester reconnaissable à toute distance et sous tout angle.
- *Silhouettes stables* : le calage des sommets sur une grille de 3 px (tremblement PS1) déformait les ennemis
  lointains ; il est devenu une option, coupée par défaut (`gfx.snap`).
- *Anticrénelage* : multi-échantillonnage ×4 par défaut (`gfx.aa` : aucun, FXAA, ×2, ×4, ×8), sur la seule cible
  du post-traitement où la scène est dessinée ; en qualité basse, celui du canvas (fixé au lancement).
- *Texels nets anticrénelés* (`crispTexture`, `core/retro.ts`) : même dessin en gros pixels, mais le bord de
  chaque texel est lissé sur un pixel d'écran ; plus de scintillement selon l'angle. Anisotropie ×8.
- *Ennemis lisibles au loin* (`readable`, option) : de 5 à 25 m, un peu de la couleur propre du corps s'ajoute à
  l'éclairage et le brouillard l'efface moins (35 % au plus).
- *Résolution* : densité d'écran jusqu'à ×1,5 en qualité moyenne (×1,25 avant), ×1 en basse (0,8 avant) ;
  échelle de rendu de 50 à 200 %.
- *Qualité adaptative* calme : six paliers (anticrénelage, puis résolution et halo ; jamais sous 60 %), baisse
  après 4 s lentes, remontée après 8 s fluides, jamais vers un palier qui vient d'échouer. Avant, la résolution
  montait et descendait toutes les 2 s, jusqu'à 50 %.
- *Tramage* plus fin (un point par pixel CSS, 72 niveaux au lieu de 40) et grain réduit : ils brouillaient les
  objets sombres.
- Mesuré à résolution égale contre un rendu suréchantillonné (×4), quatre ennemis à 18 et 35 m : écart divisé par
  3 à 4, scintillement en mouvement par 2,3 à 3,6.

Rendu (passe graphique v1.6) :
- **Reflets** : carte d'environnement procédurale par zone (pièce aux couleurs de la zone,
  plafonniers, bandeaux de néon), filtrée une fois en PMREM ; intensité 0,55 station,
  0,35 colonie, 0,3 ruche, 0,7 sur l'arme. Aucun coût par image.
- **Ancrage** : ombres de contact sous chaque ennemi (rétrécissent avec l'altitude des
  volants) ; occlusion ambiante feinte en dégradés au pied des murs, sur le sol le long des
  murs et sous le plafond (instanciée).
- **Faisceaux** : cônes additifs en dégradé sous chaque lampe (poussière en suspension).
- **Étalonnage** par zone dans la passe finale (relevé des noirs teinté, gain, contraste,
  saturation, vignette, grain léger) fusionné avec le tramage PS1 : station bleu acier,
  colonie rouille chaude, ruche vert profond. Bloom au seuil relevé (0,82) : seules les
  vraies sources fleurissent. Qualité « bas » : sans post-traitement, comme avant.
- Coût mesuré : environ +6 appels de dessin par image (OA, faisceaux, ombres de contact).

**Options → Graphismes…** (sous-menu, appliqué à chaud, mémorisé) : préréglage de qualité,
échelle de rendu (50–200 %), anticrénelage, distance d'affichage (70–150 %) ; synchronisation verticale
(activée : boucle calée sur l'écran ; désactivée : boucle découplée, le navigateur affiche
toujours à sa fréquence, sans déchirure) ; limiteur 30/60/90/120/144/165/240 i/s ou illimité ;
compteur d'images ; tramage rétro, ennemis lisibles au loin, sommets tremblants, halo (et son intensité), reflets, ombres de contact,
occlusion ambiante, faisceaux, étalonnage et vignette, grain, densité des particules.
Sur téléphone et tablette, le premier lancement règle automatiquement la qualité sur « bas » et le
limiteur sur 30 i/s (évite les surchauffes) ; le joueur peut les changer ensuite. La qualité « auto »
(et « bas », sans descendre sous 0,8) cale ses seuils d'adaptation sur la cadence visée, pour ne pas prendre le limiteur pour un ralentissement.

## Station orbitale
Baies vitrées et couloirs d'observation sur Thessa-IV en orbite basse : planète, nuages,
tempêtes de rouille, lumières de la colonie et veines de la Dérive côté nuit, nébuleuse et
étoiles, calculés dans un shader à partir de la direction de vue. **Tyroliennes** : certains
couloirs sont remplacés par un câble extérieur (pad jaune, montée par une trappe, traversée
en apesanteur au-dessus de la coque, intouchable pendant le trajet ; désactivables).
Vue de l'extérieur, Kessler-9 reste une station : modules d'habitat cylindriques sur pylônes
(certains au-dessus du pont, on passe dessous), couloirs vitrés où l'on aperçoit cadavres,
sang et quelques ennemis qui errent, ailes de panneaux solaires, radiateurs, paraboles, et les
ponts inférieurs en gradins.
**Règle d'ancrage** : rien ne flotte. Un module au-dessus du pont repose sur un pylône posé sur une
case construite ; un module autour du pont est relié à la façade la plus proche par une poutre en
treillis ; un couloir entre deux modules de hauteurs différentes descend au module bas par une gaine ;
une aile solaire prolonge un module ou repose sur un mât ; les gradins inférieurs sont reliés au pont
par des poutres porteuses. Un élément qui ne peut pas être attaché sans croiser un câble n'est pas posé.

**Cohérence des vitres** (règles de génération) : une baie vitrée n'est posée que sur la coque,
c'est-à-dire un mur derrière lequel il n'y a plus que du mur plein jusqu'au bord de la carte
(50 à 60 vitres par étage). La superstructure ci-dessus existe à chaque étage de la station,
pas seulement pendant les tyroliennes : par les vitres, on voit la coque du pont courant
(plancher et avant-toit taillés à la forme réelle de l'étage, rebord de 1 m, feux de position,
et façade : un panneau de coque par face de mur du contour, tourné vers l'extérieur donc
invisible depuis la salle où l'on est ; les baies vitrées y sont des fenêtres éclairées, ou
éteintes une fois sur trois),
les modules, couloirs vitrés, ailes solaires et ponts inférieurs, avec Thessa-IV derrière
(horizon relevé dans les vitres). Rendu : chaque vitre pose un masque de stencil puis le fond
spatial à profondeur infinie ; l'extérieur, éclairé par un soleil précalculé (insensible aux
lumières intérieures et au brouillard), n'est dessiné que dans ce masque, avec la vraie
parallaxe. Il n'est rendu que si une vitre proche est dans le champ (la caméra voit alors
jusqu'à 330 m). En tyrolienne, le masque est levé et l'extérieur se voit en entier.
**Préchauffage** au chargement de l'étage : le dôme d'espace et le soleil existent dès le
départ (soleil à intensité nulle, pour ne jamais changer le nombre de lumières en cours de
jeu), puis un rendu invisible de tout l'étage sans élimination hors champ, dans le même
tampon que le vrai rendu, compile les shaders et envoie géométries et textures au GPU.
La première tyrolienne ou la première vitre ne fige plus l'image (mesuré : gel de 1,8 s
ramené à une image normale).

## Traces de l'abandon
Sang au sol et aux murs, cadavres (combinaisons d'équipage, de colons ; corps pris dans la
résine dans la Ruche). Avec parcimonie (1 salle sur 5, quelques traînées dans les couloirs),
sauf les **réfectoires, cantines et salles de contrôle**, lieux du massacre.

## Technique
Tier 3, Three.js + Vite. Niveau en grille (collisions cercle/grille, raycast DDA pour le
tir), murs en InstancedMesh, pool de lumières ponctuelles, bloom optionnel (qualité).
SFX synthétisés en WebAudio. Tout est procédural, aucun asset externe.
Musique adaptative (voir « Musique adaptative ») : une piste calme et une piste énergique (techno,
darksynth) jouent en continu ; cinq niveaux d'intensité, transitions sur la mesure, couches et
variations, stingers (piste de combat transposée dans la tonalité de la piste calme). Le menu pause
permet de choisir chacune des deux (ou la rotation automatique par zone). 10 pistes : Orbite
basse, Les hôtes, Néon liquide, Veille, Brume de rouille / Nuit de Kessler, Impulsion,
Surcharge, Dérive, Course contre l'hôte (boss). Sauvegardes versionnées (schéma, migrations, copie de secours).
Accessoires muraux avec boîtes de collision ; butin des ennemis ramassé automatiquement
une fois la salle nettoyée.

### Fondations de la v2.0
Drapeaux de fonctionnalités (`core/features.ts`) : `hub`, `story`, `cite`, `monde`, **tous actifs par défaut
depuis la 2.0**. `?off=hub,story…` en coupe un pour comparer avec l'ancien comportement ; `?dev=…` reste
accepté par les tests. Version affichée sur l'écran titre (`GAME_VERSION`).
- **Sauvegarde schéma 3** : `meta.story` = drapeaux d'histoire, scènes vues, échos recueillis.
- **Scènes** (`game/cinematic.ts`, données `data/scenes.ts`) : suites d'étapes (caméra, réplique, attente,
  son, fondu, bandes cinéma, appel, parallèle). État de jeu `cinematic` ; Échap/« Passer » saute, Espace
  avance d'une réplique. Les opérateurs restent muets : seuls Varn, Pell, l'Intendance et des voix parlent.
- **Échos** (`game/echoes.ts`, données `data/echoes.ts`) : la Dérive rejoue un souvenir en hologrammes
  (silhouettes d'avatars, shader à balayage) quand le joueur approche ; sous-titres en haut d'écran ; l'écho
  rejoint le codex.
- **Vignettes** (`world/vignettes.ts`) : petites scènes figées posées contre un mur (caisses, fûts, corps,
  sang, inscriptions peintes, lueurs).
- **Berceau** (`game/hub.ts`, `game/berceau.ts`, drapeau `hub`) : le vaisseau de réimpression, étage 0 fait
  main, sans ennemis ni sauvegarde de run. Dix espaces : cuve de réimpression (réveil après chaque mort),
  coursive d'observation, vestiaire, hangar d'implants, salle tactique (table holographique, projection de
  Varn, capsule de largage), archives, mur des pertes, stand de tir, laboratoire de rétro-ingénierie et (v3.1) armurerie, sous le
  stand de tir : établi des pièces d'armes (ouvre l'armurerie) et râtelier où l'arme de chaque classe est exposée
  telle qu'elle est montée.
  On marche jusqu'aux postes et on interagit (F, bouton tactile, manette) : les écrans de méta s'ouvrent en
  surimpression. Le menu principal ne garde que la reprise de run, l'entrée au Berceau (choix de
  l'opérateur), la coopération et les options. Mort ou abandon : réveil en cuve puis rapport ; extraction :
  retour par la capsule. La coopération passe toujours par les menus.

### La Cité Close (zone 4)
- Ville verticale des Bâtisseurs sous la Ruche. Palette : ivoire d'os, bleu glacier #8fc6ff, or pâle
  #f0d9a0, lampes blanc-bleu #dfe8ff ; la Dérive y est blanche et cristalline.
- Pas de plafond : la voûte est invisible dans le noir ; au loin, des tours éclairées (texture de ciel)
  et, sur place, des murs-façades de 6,4 m dont certains montent en tours à fenêtres allumées.
- Quartiers par palier de 5 étages (`data/cite.ts`) : palette et thèmes de salle propres.
- Proportions bâtisseuses : colonnes épaisses, portes et arches de plus de 4 m, terrasses de 1,15 m.
- Modèles d'ennemis et de boss de la zone dans `game/cite/` (contrat `CiteKit`) : matériaux pierre
  ivoire, basalte veiné, or pâle ; lueur bleu glacier qui s'allume avant l'attaque.
- Missions de la Corporation (`game/citeMission.ts`), affichées en « Ordre : » sous l'objectif.

### Narration environnementale (v2.0, drapeau `story`)
- Par étage (`game/narrative.ts`) : 1–2 vignettes, 2–4 inscriptions, un écho ; murs dégagés, à l'écart des
  sorties, salles spéciales, pads et accessoires (`level.wallClutter`). Graine de l'étage.
- Échos : hologrammes (avatars ou silhouettes bâtisseuses) qui rejouent un souvenir quand on approche, hors
  combat ; recueillis au codex.
- Glyphes : alphabet de 12 signes, 6 phrases récurrentes ; déchiffrement par paliers de glyphes relevés.
- Codex : chronologie, personnages, lieux, échos, glyphes en tête ; puis bestiaire, journaux, Titan,
  artefacts.

### Mises en scène (v2.0, drapeaux `hub` + `story`)
- Registre unique de scènes (`data/scenes.ts`, `game/storyScenes.ts`) ; une scène vue est rejouable au
  codex depuis le Berceau. Les PNJ parlent, l'opérateur reste muet ; tout est passable.
- Première visite : prologue puis procédure d'accueil guidée (vestiaire → hangar → salle tactique).
- Retour au Berceau : réveil ou retour d'extraction avec des répliques selon la cause, la profondeur, les
  copies et le coût, puis les jalons en attente (Titan, hôtes vaincus, finale).
- Contamination du Berceau (`game/contamination.ts`) : stades 1–3 selon la progression ; texte parasité,
  néons, givre organique, cuve 1 condamnée, échos à bord ; alerte rouge pendant la finale.

### Monde v2.0 (drapeau `monde`)
- Zones à ciel ouvert (colonie, Cité) : sortie et arrivée par des portes murales (`world/gates.ts`).
- Cycle jour/nuit par étage (`data/daytime.ts`) : matin, midi, après-midi, début de soirée, nuit.
  Colonie : soleil derrière la tempête, étoiles la nuit. Cité : voûte de roche à minerais luisants et
  cristal-soleil. Lumière directionnelle `sun` alignée sur l'astre peint dans le ciel.
- Cité : câbles organiques des Cortex sur les façades, nœuds pulsant au rythme du signal ; les câbles
  respirent et des bulles lumineuses y circulent (déformation dans le shader, attributs par câble).
- Progression : zone suivante débloquée en terminant les 25 étages une première fois ; extraction
  automatique et scène de passage (`data/passages.ts`), drapeaux `zone:<id>:fin`. Règle appliquée à
  toutes les zones sauf la Station, y compris aux anciennes sauvegardes (refermées au chargement si la
  zone précédente n'a pas été terminée ; avis sur l'écran titre).

## Pell et l'armure Titan (v3.1, `game/npc/pell.ts`)
La tenue de Pell suit la contamination du Berceau (`pellOutfit`, états 0 à 3, testés à chaque réveil) :
- dès que le stade brut atteint 2 (après la Ruche, avant tout recul du labo), il revêt d'un coup une armure
  Titan récupérée à la soute 4 (coque pleine, aucun réseau embarqué : « la Dérive n'y entend rien »), rouille
  écaillée, pochoir « T-07 », casque à visière ambrée, par-dessus une combinaison isolante gris-vert ;
- la branche Quarantaine du labo la lui fait retirer par morceaux : « Purge des conduits » (jambières,
  épaulières, bloc dorsal), puis « Silence » (casque, brassards, bottes) ; plastron et gantelets restent sur
  la combinaison isolante ;
- « Confinement total » (toutes les contre-mesures) : il reprend sa tenue d'origine ; « Le bien commun » aussi.
Chaque changement est annoncé une fois au réveil suivant par quelques répliques (Pell, Varn, Intendance ;
drapeau `pell:tenue`). Atelier de test : quatre préréglages « Pell : … ».

## Moteur de son (v3.1, `core/audio.ts`, `core/music.ts`)
- Chaîne : voix → bus de catégorie (armes, ennemis, impacts, interface, monde, voix, musique) → gain maître →
  compresseur → analyseur → sortie. Chaque son est une voix qu'on peut couper. Plafonds : 40 voix au total
  (12 impacts, 10 armes, 10 ennemis, 8 interface, 8 monde, 4 voix) et 6 par type de son par défaut.
- Saturation : on abandonne d'abord les sons peu prioritaires (priorité du son moins la distance / 20) ; les
  sons du joueur (blessure, armes, interface) passent avant ceux des ennemis ; rien au-delà de 90 m.
- Garde-fous : aucune valeur non finie (volume, position, auditeur) n'entre dans le graphe ; `play()` ne
  lance jamais d'exception vers le jeu.
- Surveillance toutes les 250 ms : contexte suspendu repris, compresseur ou bus remplacé en cas de NaN ou
  de sortie muette, contexte reconstruit s'il est fermé ou figé, musique relancée si elle disparaît. La
  musique saute les pas manqués après un blocage au lieu de les rattraper (onglet caché : 1,3 s d'avance).
- Le bus « voix » est prêt pour le doublage (étape 7). Diagnostic : `__audio.snapshot()` ; atelier de test :
  « État du son », « Simuler une coupure ».

### Musique adaptative (v3.1, étape 12, `core/music.ts`)
- **Cinq niveaux** : 0 calme · 1 tension · 2 combat · 3 intense · 4 boss (phase 1, 2 à 65 %, 3 à 32 %).
  Chaque niveau règle cinq couches (nappe, basse, batterie, arpège, lead) et la densité des motifs. Deux pistes
  tournent en permanence (calme : niveaux 0-1 ; combat : niveaux 2-4), la seconde transposée dans la tonalité de la première.
- **Déclencheurs** (`music.feed()`, appelé à chaque image par `game.ts`) : tension = ennemi éveillé à moins de 45 m
  ou ennemi endormi à moins de 16 m ; combat = au moins un ennemi éveillé en vue à moins de 26 m (ou 3 en alerte) ;
  intense = 5 ennemis en vue, ou 3 avec PV < 40 %, ou 2 élites/lourds + 2 en vue, ou 9 en alerte ; boss = boss éveillé.
  Un niveau est maintenu après la menace (tension 3,5 s, combat 4,5 s, intense 7 s) pour éviter les va-et-vient.
- **Transitions quantifiées** : le changement est appliqué à la prochaine mesure de la piste concernée (au prochain
  temps pour les montées urgentes : boss, saut calme → intense, changement de phase), jamais au-delà de 3,2 s.
  Une montée est annoncée par un riser (bruit filtré + glissando, roulement de caisse claire vers l'intense) et marquée
  par une cymbale et un impact grave ; les phases du boss accélèrent le tempo (+3,5 %, +7 %) et ajoutent hats, galop de caisse claire, lead doublé.
- **Variations** (déterministes par piste et graine) : ghost notes et grosse caisse supplémentaires, ghost hats en
  doubles-croches, petit fill toutes les 4 mesures, grand break (roulement, silence, retour cymbale) toutes les 8,
  basse mobile (pulsation en croches, notes de passage, sauts d'octave), arpège qui monte à la seconde moitié, se lit à
  l'envers avant le break et se remplit en intense, lead de 2 mesures qui se transforme toutes les 4 mesures, filtre qui
  s'ouvre sur 6 mesures puis se ferme sur 2, pompage de la grosse caisse (nappe, basse, un peu l'arpège et le lead).
- **Zones** : station = nette, techno ; colonie = swing, basse très mobile ; ruche = roulements de charleston, tempo +2 % ;
  cité = rituel, arpèges aux cloches (octave haute), peu de fills ; puits = lourd, swing léger, tempo +3 %.
- **Coupures** : mort d'un boss = silence (≈1,7 s), impact, retour au calme et accord de soulagement ; fin de vague de défi
  ou fin d'un combat de plus de 5 s = cymbale + petite phrase ascendante ; mort du joueur = le son s'étouffe ;
  PV < 30 % = filtre global qui se ferme et battement de cœur sous la musique.
- **Légèreté** : environ 8 sources audio en exploration, 25 à 30 en boss, hors effets ; elles sont créées à la note,
  pas de fichier audio ; mode allégé sur écran tactile (une seule oscillation de nappe, pas de vibrato, pas de ghost hats).
  Les effets de jeu n'en sont pas affectés (plafonds du bus de la musique inchangés, aucune voix refusée en combat de boss).
- Atelier de test (section Son) : forcer calme / tension / combat / intense / boss (3 phases), retour en automatique,
  état musical courant, stingers de boss et de vague. `__music.describe()`, `__music.renderOffline({...})` (rendu hors ligne).

## Langues et doublage (v3.1, étapes 8 et 7)

**Localisation** (`core/i18n.ts`, `boot.ts`, `i18n/`) : français (langue source, écrit dans le code), anglais,
espagnol, allemand, italien, portugais (Brésil).
- Un dictionnaire par langue `i18n/<langue>.json` : « texte français exact → traduction ». `boot.ts` le charge
  avant d'évaluer le jeu ; changer de langue (options ou coin de l'écran titre) enregistre
  `web-gamio:roguelite:lang` et recharge la page. `?lang=xx` force une langue. Par défaut : la langue du navigateur.
- Données exportées (classes, boss, codex, échos…) : traduites sur place au démarrage (`localizeDeep`, liste des
  modules dans `i18n/targets.ts`, champs techniques sautés, énumérations ignorées). Page : `localizeDom`.
  Interface et textes composés : `tr('Étage {n}', { n })`, toujours avec un littéral. Scènes : étapes traduites
  au moment de jouer.
- Nombres : `core/fmt.ts` (`pctText`, `decimal`) selon la langue.
- Coop : aucun texte traduit sur le réseau (ids seulement), chaque joueur voit sa langue.
- Outils : `node tools/i18n-extract.mjs` (serveur local requis) écrit `i18n/source.json` et
  `i18n/todo/<langue>.json` (textes manquants) ; `--merge` fusionne ; `node tools/i18n-check.mjs i18n/<l>.json`
  vérifie variables `{x}` et balises. Glossaires dans `i18n/glossary/`. Un texte sans traduction s'affiche en français.

**Doublage** (`core/voice.ts` + `core/tts/`) : trois moteurs, choisis par personnage et par langue.
- **eSpeak** (meSpeak, GPL, dans un worker, `tts/espeak*.ts`) : inclus dans le jeu (~1,8 Mo), hors ligne, toutes
  les langues ; c'est la voix de base de chaque personnage (variantes m1…m7, f1…f5, croak, whisper, klatt…,
  hauteur, débit). Une réplique se calcule en 0,2–0,8 s.
- **Voix HD**, téléchargées à la demande (options › Doublage), gardées dans le cache du navigateur
  (Cache API `neant-voix` ; Kokoro dans `transformers-cache`), inférence ONNX en WebAssembly (un fil : le site
  n'est pas isolé cross-origin). Depuis la v3.2.1, Piper, Kokoro et le phonétiseur tournent dans un worker
  (`tts/hd.worker.ts`, client `tts/hd.ts`) : avant, l'inférence (≈ 1 s) bloquait le fil principal et le jeu gelait
  avant chaque voix HD. Une inférence à la fois, par file à priorités : réplique à dire tout de suite > scène en
  cours > préparation de l'étage ; une réplique préparée qui doit être dite passe devant (`hdBump`).
  Mesuré (écart maximal entre deux images, `requestAnimationFrame`, Chromium logiciel à ~30 images/s, 50 ms au
  repos) pendant la synthèse de 3 répliques : v3.2 sur le fil principal, image figée 1,4 s (Piper) et 13,7 s
  (Kokoro) ; v3.2.1 avec le worker, 50 ms (Piper) et 67 ms (Kokoro, cœurs du processeur partagés) :
  - **Kokoro** (Apache 2.0, `tts/kokoro.ts`) : modèle `onnx-community/Kokoro-82M-v1.0-ONNX` quantifié q8, toujours
    sur WebAssembly (WebGPU exigerait le modèle fp32 de 326 Mo et échoue quand `navigator.gpu` n'a pas d'adaptateur).
    Anglais (27 voix) et fr/es/it/pt (voix ff_siwis, ef_dora, em_alex, em_santa, if_sara, im_nicola, pf_dora,
    pm_alex, pm_santa) ; mélanges « a:0.6+b:0.4 » (moyenne pondérée des vecteurs de style `.bin`, 510 Ko par voix).
  - **Piper** (MIT, `tts/piper.ts`, onnxruntime-web 1.31) : un modèle par langue — `fr_FR-upmc-medium`
    (2 locuteurs : Jessica, Pierre), `de_DE-mls-medium` (236), `es_ES-sharvard-medium` (2), `it_IT-paola-medium`,
    `pt_BR-faber-medium`, `en_US-libritts_r-medium` (904). Les voix MLS (allemand) synthétisent la réplique d'un
    seul tenant (phrase par phrase, elles ralentissent et deviennent peu intelligibles) ; les autres phrase par
    phrase, pour le jeu d'acteur.
  - **Transcription phonétique** (`tts/phonemes.ts`) : piper_phonemize (eSpeak-ng + règles de Piper en WebAssembly,
    `@diffusionstudio/piper-wasm` 1.0.0, colle ES dans `tts/vendor/`) pour toutes les langues — identifiants
    exacts de Piper, phonèmes IPA pour Kokoro (affriquées ʧ ʤ ʦ ʣ, sans traits d'union). Le paquet phonemizer
    (anglais seulement) sert encore à l'anglais de Kokoro. piper_phonemize perd de la mémoire à chaque appel
    (plantage après ~100 répliques) : le module est recréé tous les 40 appels.
  - **Téléchargements mesurés** : phonétiseur 18,7 Mo (commun, une fois) ; Kokoro 92,4 Mo (+ 0,5 Mo par voix) ;
    Piper fr 76,8 Mo, de 77,0 Mo, es 76,8 Mo, en 78,6 Mo, it 63,2 Mo, pt 63,2 Mo (+ fichier .json). L'écran
    affiche le total avec le phonétiseur (Kokoro ≈ 111 Mo, Piper fr ≈ 95 Mo).
  - **Hôtes externes** : huggingface.co (modèles, voix), qui redirige vers us.aws.cdn.hf.co / cas-bridge.xethub.hf.co ;
    cdn.jsdelivr.net (runtimes ONNX `onnxruntime-web@1.31.1` et `@huggingface/transformers@3.8.1`, piper_phonemize),
    non recopiés dans le site (voir vite.config.ts).
  - **Temps de synthèse mesurés** (Chromium, Xeon 4 cœurs, sans GPU) : Piper ≈ 1,2 s médiane pour une réplique de
    6 s (≈ 0,2 × temps réel ; première réplique après chargement 1,5–5 s ; 0,8–1,3 s pour une réplique de 3
    phrases découpée) ; Kokoro 8–15 s pour 3,5–6 s de voix (≈ 2,3 × temps réel), 12–17 s découpée en 3 phrases
    (contre 7–13 s d'un tenant) : la préparation à l'avance compte, les répliques Kokoro peuvent arriver en retard
    sur une machine lente.
  - **Distribution** : locuteurs de_DE-mls choisis d'après un balayage des 236 locuteurs (F0 médiane, débit, bruit
    de fond, intelligibilité vérifiée par whisper) : `tools/voix-scan.md`. En français, fr_FR-mls (125 locuteurs)
    a été balayé aussi mais écarté : livres audio peu intelligibles (WER 0,3–0,5 pour les meilleurs sur une phrase
    courante) ; fr_FR-upmc est net, ses deux voix sont déclinées par hauteur, débit et effets. Kokoro est la voix HD par défaut en
    anglais, espagnol, italien, portugais et pour Intendance/Conseil/IRIS en français ; Piper ailleurs.
- Choix d'une voix : casting du joueur (`web-gamio:roguelite:cast`) › distribution par défaut (`tts/cast.ts`) ;
  la voix HD de la langue si son moteur est installé, sinon la voix eSpeak ; en dernier recours la voix du
  navigateur (mode « Voix du navigateur » au choix). Effets par personnage sur le bus « voix » (`tts/fx.ts` :
  radio, métal, robot, écho, réverbération, grave).
- **Jeu d'acteur** (`tts/acting.ts`, v3.2.1) : une réplique d'un tenant sonnait linéaire. Elle est découpée en
  phrases (6 au plus), chacune avec sa direction : « ! » plus haut (+1,5 demi-ton), plus vite, plus fort, plus
  varié ; « ? » plus haut ; « … » plus lent, plus bas, plus doux ; première phrase avec l'élan, les suivantes
  qui retombent (déclinaison) ; radio plus pressée, échos plus lents ; petite variation stable tirée du texte ;
  silences entre phrases (0,2–0,5 s) et fondus de 8 ms ; les bords silencieux de chaque phrase synthétisée sont
  rognés (40 ms gardés avant la voix, 80 ms après), sinon Piper et Kokoro ajoutaient 0,2–0,4 s de chaque côté et
  les pauses atteignaient 0,9–1,3 s. Hauteur par phrase : rééchantillonnage, débit compensé à la synthèse,
  plafonnés à ±2,5 demi-tons et ×0,75–1,3.
  Mesures (session voix HD, whisper-small, F0 par phrase) sur 3 répliques de 3 phrases (« ! », « ? », « … ») :
  le découpage ne dégrade ni fr_FR-upmc ni Kokoro (transcriptions aussi bonnes ou meilleures qu'en un tenant,
  frontières de phrases plus nettes), d'où split=false pour les seules voix MLS. Les modèles varient d'eux-mêmes
  de 2–3 demi-tons d'une phrase à l'autre : les premiers réglages (±1 demi-ton, ±7 % de débit, écart-type 0,95
  demi-ton entre phrases) se perdaient dans ce bruit ; ils ont été portés à ~1,6× (écart-type 1,7 demi-ton,
  corrélation prévu/mesuré 0,75), sans clic aux raccords ni perte d'intelligibilité. Intensité par personnage (`ACTING` dans `tts/cast.ts`, curseur « Jeu d'acteur » du casting,
  0 à 2) : Intendance 0,25, IRIS 0,35, Auditeur 0,3, Cortex 0,6, Conseil 0,7, Varn 0,85, Pell 1,15, Sand 1,3,
  Chantre 1,5. Vaut pour eSpeak (hauteur et débit passés au moteur) comme pour les voix HD.
- **Préparation à l'avance** (v3.2.1) : toute la scène est calculée dès son lancement (les deux répliques
  suivantes en priorité) ; à chaque étage, les répliques des échos posés et les transmissions de l'hôte (lore
  et phases) sont préparées dès le chargement, en arrière-plan. En mémoire : 96 répliques au plus.
- Priorités : scène > écho > radio (une radio en attente au plus) ; les cinématiques attendent la fin de la
  réplique (au plus 3× la durée prévue) ; la musique est atténuée pendant une voix.
- Options › Doublage : voix activées, volume, moteur, voix HD (téléchargement avec progression, effacer) ;
  Casting : voix, hauteur, débit, jeu d'acteur, expressivité (Piper), effets, écoute, export/import JSON du casting.
  Atelier : « Voix : distribution », « Casting… », « Essayer les voix ».
- Licences : eSpeak/meSpeak sous GPL (voir `THIRD_PARTY.md`), Kokoro Apache 2.0, Piper MIT (voix sous leurs
  licences propres).

## Recul des armes (v3.3, `data/recoil.ts`)
L'arme part **vers l'arrière, dans l'axe du canon**, puis revient ; le canon ne se relève plus que de 2° au plus
(12 à 37° avant). Chaque arme a son ressenti (`RECOIL`, `feel` dans sa fiche) : course, raideur et amortissement du
retour, bourrade dans l'épaule (la vue recule, selon le réglage de secousse), secousse, vibration de la manette.

| Arme | Course (un tir) | Retour en ligne | Vue |
|---|---|---|---|
| Halo-0, Halo (plasma) | 0,3 cm | — (poussée continue) | — |
| Ohm-3 (arc) | 1,1 cm | 90 ms | 0,1 cm |
| Rafale-2 | 2,1 cm | 75 ms | 0,1 cm |
| Moulin | 2,5 cm | 80 ms | 0,3 cm |
| Grondin-4 | 4 cm | ≈ 100 ms | 0,3 cm |
| Marteau-K | 5 cm | 120 ms | 0,7 cm |
| Écho | 7 cm | 175 ms | 1,2 cm |
| Fléau | 11 cm | 275 ms | 4 cm |
| Aiguille | 11 cm | 360 ms | 4 cm |
| Brise-Coque | 14 cm | 320 ms | 5,5 cm |
| Pilon | 13 cm | 470 ms | 6 cm |

En rafale, chaque coup repart de la position courante : l'arme reste calée en arrière et vibre. À la mire, la course
est réduite de 45 % et la mire reste dans l'axe. Les pièces d'armurerie qui changent le recul agissent sur tout
(`recoilMul`). L'à-coup de la vue vers le haut est réduit à 35 % ; la dérive de visée en tir prolongé est inchangée.

## Juice
Recul + secousse caméra (trauma²), flash de bouche, traceurs, étincelles, flash blanc des
ennemis touchés, hitmarker, vignette de dégâts, hit-stop sur élimination d'élite/boss.

### Atelier de test (`?test`, `ui/testlab.ts`)
Pour tester une fonction sans rejouer toute la progression. Ajouter `?test` à l'adresse du jeu (en local ou
en ligne) :
- **Sauvegarde séparée** : préfixe `web-gamio:roguelite:test:` ; la vraie partie n'est ni lue ni écrite.
- **Panneau** (F9, ou bouton 🧪 TEST) qui met le jeu en pause :
  - *Aller directement à* : classe, spécialisation, zone, étage (1 à 25, hôtes nommés) ou Berceau, puis
    Lancer. Options : équipé comme au palier (même modèle que le bot, `src/data/paliers.json` : niveau,
    arbre acheté, artefacts améliorés avec les noyaux, implants des étages précédents) et histoire avancée
    jusqu'à cette zone (zones précédentes finies, hôtes vaincus et leurs scènes vues, Archiviste ramené).
  - *Pendant la partie* : invincible, dégâts infligés ×10 / ×100, vitesse du jeu ×2 / ×4 (pas de
    simulation entiers), soigner, implants au maximum, révéler la carte, aller à la sortie, étage suivant,
    étage d'hôte suivant, tuer les ennemis ; boss : y aller, phase 2, phase 3, 5 %, abattre ; Puits :
    lancer l'onde, couper les câbles de l'Auditeur, Sand à terre (le choix final).
  - *Histoire et ressources* : préréglages (Berceau visité, chaque zone ouverte, Puits + toutes les
    recherches, une des deux fins choisie : sa scène se joue au prochain réveil), +100 000 noyaux,
    +200 échantillons.
  - *Scènes* : jouer n'importe quelle scène du registre (depuis l'écran titre, on entre au Berceau) ;
    passer la scène en cours.
  - *Profil* : effacer la sauvegarde de test, quitter le mode test.
- Hors `?test`, rien n'est chargé ni affiché (les réglages `testCheats` restent neutres).

### Équilibrage par palier (2.0)
- **Modèle de progression** (`tests/paliers.mjs` → `src/data/paliers.json`) : les 25 étages de chaque zone sont
  générés (deux graines) pour relever ennemis, élites, PV et noyaux ; un joueur type progresse sans farmer
  (chaque boss demande deux runs : une mort contre lui, puis une victoire suivie d'une mort deux étages plus
  loin ; extraction automatique à l'étage 25) ; zones dans l'ordre. On en tire, pour chaque boss, le niveau
  de classe, les artefacts trouvés et les noyaux gagnés. Niveaux attendus : Station 5 / 13 / 24 / 38 / 56,
  Colonie 69 → 101, Ruche 116 → 153, Cité 173 → 180.
- **Bot au mieux** (`tests/bot.mjs --palier zone:étage`) : ce niveau, points répartis, meilleurs artefacts
  (ordre de combat : Cœur de Dérive, Plaque de Kessler, Œil de la Matrone…) améliorés avec les noyaux,
  implants des étages précédents choisis au mieux parmi les trois proposés.
- **Rattrapage d'entrée de zone** (`zoneEntry`, `data/zones.ts`) : on arrive dans une zone avec la puissance
  de la précédente. Les étages du début de Colonie, Ruche et Cité sont relevés (PV ×(1 + B), dégâts
  ×(1 + B)^0,75, B = 4,7 / 5,7 / 4,7), l'écart s'efface vers la fin de la zone (τ = 5 étages dès l'étage 5).
  La Station n'est pas concernée. Foreuse-Mère et Maître-Maçon (gardiens de l'étage 20) allégés.
- **Cible** : au palier prévu, le bot (qui ne saute ni n'esquive) bat le boss en 45 à 150 s de combat ; un
  joueur qui esquive a de la marge, un joueur sous-équipé doit farmer un peu.
- **Le Puits (v3.0)** : niveau attendu 180 (plafond), artefacts 240 → 287, XP ×3,5 ; B = 3,8. Hôtes réglés
  (PV relatifs) : R-0001 inchangée, Auditeur 0,85, Sand 0,65 avec des câbles de l'Auditeur à 2 % de ses PV ;
  anneau du chant du Chantre à 55 % des dégâts de base. La finale (Sand) vise 70 à 230 s : c'est le combat
  le plus long du jeu, en trois phases.

### v3.0 (en ligne ; drapeau `v3` actif par défaut, `?off=v3` le coupe)
- **Laboratoire** (`data/labo.ts`, panneau du poste « labo » du Berceau) : ouvert quand l'Archiviste a été
  ramené (`cite:archiviste`). Le Cortex-Archiviste, réduit, flotte dans la cuve de confinement et pulse au
  rythme du signal (64 battements de 1,1 s, puis un silence).
- **Échantillons de Dérive** (`meta.samples`) : 20 à la livraison de l'Archiviste, puis dans la Cité (et le
  Puits) une fois le labo ouvert : élites 1 sur 4, hôtes 6, gardiens 10. Comptés pendant la run
  (`run.stats.samples`), versés à la sauvegarde en fin de run quelle que soit l'issue.
- **12 recherches** en trois branches de 4 rangs (coûts 20, 45, 80, 130 ; 825 en tout), drapeaux
  `labo:<id>` :
  - *Contre-signal* (Métronome, Écran de phase, Grenade de contre-signal, Accord) : effets dans le Puits ;
  - *Quarantaine* (Filtres de grille, Purge des conduits, Silence, Confinement total) : chaque recherche fait
    reculer la contamination du Berceau d'un stade (tout au confinement) ; les filtres rendent les
    transmissions de Varn intactes ;
  - *Lecture* (Décodeur de fragments, Index Sand, Corrélation, Lecture complète) : quatre entrées de codex
    (« Le porteur NX-7 », « La laisse », « Le marché », « La directive »).
- **Séances de Pell** (scènes rejouables, plans serrés sur la cuve) : après la première recherche, après la
  sixième, et après « Lecture complète ». Le Cortex parle avec la voix de Sand (locuteur `cortex`).
- **Le Puits** (zone 5, `puits`, style `puits`) : ouvert en terminant les 25 étages de la Cité (avec le
  drapeau, le passage « La descente » remplace la fin provisoire « La réponse »). Difficulté 3,6, XP ×3,5,
  rattrapage d'entrée 4,7. Noir abyssal, violet `#b8a0ff`, blanc d'os, veines rose pâle ; pas de cycle
  jour/nuit, les lampes battent avec le signal.
  - **Génération en anneaux** (`levelgen`, option `rings`) : vide central (`Cell.Void`, rayon 4 + 4 % de la
    carte), galerie circulaire de 2,6 cases tout autour, second anneau sur les cartes de 64 cases et plus ;
    les salles restent au-delà, les couloirs coupés par le vide débouchent sur la galerie. Le vide bloque
    les corps mais pas la vue ni les tirs (`raycastWorld`, projectiles et grenades y tombent).
  - **Le conduit** (`world/puits.ts`) : parois qui plongent de 30 m (anneaux de veines lumineuses, peau
    additive hors brouillard), membrane du fond qui luit, câbles de Cortex qui descendent de la Cité,
    fragments de mémoire en suspension, spores qui montent. Sol percé (`holedFloorGeometry`), pas de terrain
    extérieur. Thèmes de salle : galeries de tissu et fragments de mémoire matérialisés (coursive de
    Kessler-9, rue d'Aube-Grise, galerie de la Ruche, cuves du Berceau, tous « lus ») ; les vignettes sont
    tirées de toutes les autres zones.
  - **Le signal** (`game/signal.ts`) : 64 impulsions de 0,625 s (40 s), puis une onde part du vide (du centre
    de l'arène aux étages d'hôte) et balaie l'étage en 3,2 s, puis 3 s de silence ; première onde ~25 s après
    l'arrivée. Au passage : bouclier du joueur vidé et régénération suspendue 2,5 s, boucliers ennemis et
    camouflages coupés 4,5 s, ennemis renforcés (+25 % dégâts, +20 % vitesse ; pas les hôtes), membranes
    des niches dissoutes.
  - **Niches cachées** : 2 (3 dès l'étage 10) alcôves de 2 × 2 cases taillées dans la roche, scellées par une
    membrane ; récompense au fond (noyaux, soin, arme, parfois un artefact).
  - **Contre-signal** (labo) : Métronome = compteur à l'écran (rose à 56/64) ; Écran de phase = le bouclier
    tient ; Grenade de contre-signal = les grenades étourdissent les Lus 2,5 s et les soustraient à la
    prochaine onde (12 s). Accord : pour la finale (étape 5).
  - **Les Lus** : souvenirs recopiés. 11 modèles d'autres zones (colons, drones et gardes de Kessler-9,
    bulbes, puces et nourrices de la Ruche, encensoirs, mimes et mosaïques de la Cité), lavés vers l'os et le
    violet, gestes saccadés (animation quantifiée, à-coups du corps) ; 4 **Répliques lues** (Sentinelle,
    Spectre, Ingénieur, Juggernaut) bâties sur le modèle d'opérateur, avec l'éclat violet de la lecture.
  - **Le fond du puits** (arène des hôtes) : l'arène de 24 × 24 cases garde son vide central, réduit à un
    anneau (rayon 2,6 à 5,6 cases) autour d'un îlot où se tient l'hôte, relié par quatre passerelles de deux
    cases. Le signal part du centre de l'arène.
  - **Hôtes** (`game/puits/bosses.ts`, R-0001 dans `enemyModels.ts`) :
    - *R-0001, la Première* (5) : une Réplique géante (modèle d'opérateur ×2,15) aux quatre armes de classe
      dans le dos. Elle **rejoue les classes tour à tour** (toutes les 9 s, 5 s en phase 3), arme en main
      et couleur des tirs comprises : Sentinelle (rafales, éventail, murs), Spectre (tir précis, ruées),
      Ingénieur (drones lus, orbes, frappe orbitale), Juggernaut (charges, ondes, lames).
    - *Mara Ilunga* (10) : (modèle redessiné en v3.2.3, voir « Chara-design ») l'agronome portée par des racines, dans une forêt de mémoire (arbres d'os aux
      feuillages de cristal). Schéma **racines** : des éruptions filent en ligne de l'hôte vers le joueur
      (une ligne de plus par phase) ; plus spores, anneaux, colons lus.
    - *Le Chantre* (15) : Bâtisseur aux bras levés, couronne de 64 glyphes. Il **frappe sur le temps** (il
      attend l'impulsion du signal, 0,7 s au plus) et son **chant** lance une onde du signal depuis lui
      (42 m : bouclier coupé, Lus renforcés), avec un anneau de projectiles.
    - *Ce qui reste de l'Auditeur* (20) : « l'oreille-cathédrale » (v3.2.2) : un immense pavillon d'écoute
      ouvert vers le joueur, carapace presque noire et chair rose dedans, côtes magenta qui s'allument par
      vagues, lèvre d'os ; le tympan blanc luit au fond de la cloche (point faible). La gorge s'enroule en
      coquille segmentée par-dessus le dos, couronne de lames de cristal ; six tentacules lentes sur les côtés
      et l'arrière (aucune devant le tympan) ; **enchaîné** à l'îlot par cinq câbles qui plongent dans le
      puits (immobile). **Salves
      aveugles** : impacts au hasard tout autour (Lus compris) et un sur le joueur, puis un silence de 3 à
      4,6 s.
    - *Le Dr Sand* (25) : la finale, ci-dessous. Modèle (v3.2.2) : « le marionnettiste sur son trône » : un
      torse humain grand et pâle (2,4× l'ancien) flotte au-dessus d'un dôme noir veiné de méridiens de
      lumière, dans un halo de cristal qui tourne ; couronne NX-7 (anneau et sept électrodes aux pointes
      lumineuses), bandeau de lumière à la place des yeux ; bras ouverts dont la peau cède au câble au coude ;
      colonne de câbles et vertèbres entre le dôme et le bassin ; dossier de six lames de cristal ; anneau
      de câbles bas et rampants (aucun devant lui). Point faible : la tête (6,7 m). **Couleurs par phase**
      (v3.2.5, `setPhase`) : violet-blanc, magenta sous 66 % de PV, rouge et halo chauffé à blanc sous 33 %,
      en fondu ; déduites des PV, donc identiques chez les invités de la coopération.
    - *Style des deux derniers hôtes* (v3.2.2) : palette limitée (corps presque noirs, une couleur
      signature, blanc d'os pour ce qui reste humain), grandes formes à facettes larges, contour encré
      (coque inversée), lueurs qui respirent (`kit.drive`, plus vives quand l'hôte vise). Leurs matériaux
      échappent au lavis « souvenir » des Lus (`userData.keep`) ; chaque matériau retrouve sa propre émission
      après le flash d'impact (`userData.emi`). Captures avant/après : atelier de test, étages 20 et 25.
  - **La finale** (`game/finale.ts`) :
    - *Arrivée* : le paquetage révèle la charge de Pell (« au cas où — P. ») ; à 34 m de l'îlot, Sand parle
      (« Encore une. Ils impriment plus vite que je ne lis. »).
    - *Phase 1, les câbles* : fouets (arc d'impacts), empalements (trois à cinq, sous les pas du joueur),
      saisies (un câble se tend 0,9 s, puis tire le joueur vers lui et frappe), et des attaques d'hôtes lues
      (racines…). Sand est immobile au centre de l'îlot.
    - *Phase 2, le contre-piratage* : l'interface se brouille (HUD décalé, mini-carte éteinte) et deux drones
      lus surgissent à côté du joueur ; les ondes du signal s'accélèrent (×1,6). La recherche **Accord** en
      protège entièrement.
    - *Phase 3, l'Auditeur se réveille* : quatre **câbles de l'Auditeur** (trois avec Confinement total)
      remontent du vide sur l'anneau extérieur ; tant qu'il en reste un, Sand ne prend que 25 % des dégâts, et
      la bête frappe au hasard autour d'eux. Signal ×1,9. **Lecture complète** : Sand prend +25 %.
    - *Le choix* : Sand à zéro ne meurt pas. Scène du canal partagé (Sand, Varn, Pell), puis deux repères
      devant le corps : **Prélever** (ordre de Varn, harnais bleu) ou **Détruire** (la charge de Pell,
      ambre). La sortie reste fermée tant que le choix n'est pas fait.
    - *Les deux fins*, en deux temps (au fond du puits, puis au Berceau, rejouables depuis les archives) :
      « La consigne » (le corps remonte ; Varn : « Actif récupéré » ; cartons : flottes, commande, conseil,
      corps arrêtés, coursives envahies, insectes sur une coque de Kessler-9, « L'ère des insectes ») et
      « Le bien commun » (trois bips, « Merci… la berceuse est finie », le signal se tait ; au Berceau la
      contamination est levée pour de bon, Varn découvre les 412 anomalies, des agents emmènent Pell, la puce
      « sauvegarde — au cas où »). Drapeaux `fin:consigne`, `fin:bien`. Le jeu continue après la fin.
    - *Cartons* (`game/cards.ts`, étape de cinématique `card`) : illustrations peintes au canevas en gros
      pixels, lent zoom, légende.
    - *En coopération* : le choix revient à l'**hôte** (les invités voient « Le choix revient à l'hôte »),
      ou, si l'hôte l'a réglé dans le salon (« Choix final au fond du Puits »), au **vote démocratique** :
      chacun vote devant le corps (vote modifiable), le décompte s'affiche à tous ; quand toute l'équipe a
      voté, la majorité l'emporte, et en cas d'égalité le vote de l'hôte. Un joueur qui quitte la partie ne
      bloque pas le vote. L'hôte crée les câbles de l'Auditeur et les drones du piratage ; chaque joueur
      subit le brouillage sur son propre équipement (et son propre Accord l'en protège). Tous jouent la fin
      décidée et se réveillent dans leur Berceau.
  - **La fin secrète** (v3.1, étape 6 ; `game/antenne.ts`, `ui/frequence.ts`) — sauver Pell :
    - *Départ* : après la séance 3 du laboratoire (« Lecture complète »), un jalon au réveil joue « La puce
      de Pell » (`antenne:puce`) : la puce « sauvegarde — au cas où » (preuves et protocole du Conseil de la
      Charte, que le siège brouille depuis le Berceau). Drapeau `antenne:quete`.
    - *Trois pièces* (drapeaux `antenne:p1..p3`, objets de run, 40 % par étage hors hôtes à partir de
      l'étage 3, même tirage pour toute l'équipe, dans l'une des trois salles les plus reculées, contre un
      mur ; « signal faible » à 26 m, la lueur ne devient nette que de près) : *parabole de relais* (Colonie),
      *bobine d'émission* (Ruche, enfouie dans un cocon : la prendre réveille une embuscade), *amplificateur
      à cristal* (Cité). Enregistrées dès le ramassage. Indices : scène de la puce et chronique.
    - *Fréquence* (drapeau `antenne:freq`) : cinq chiffres, **3 1 7 6 4**, en quatre fragments qui n'existent
      qu'une fois la quête lancée : pochoir « CHARTE — ALERTE : 3 1 » (Station), écho « L'appel qu'on a fait
      taire » (Colonie : « canal trente et un, fenêtre sept »), graffiti « LE SIX D'ABORD » (Cité), écho
      « R-0001, la Première » (Puits : « un six, puis un quatre »). Un inscription se relève en la regardant
      (`freq:1`, `freq:3`) ; un écho entre dans `story.echoes`. Chaque fragment a son entrée de chronique.
    - *Montage* : un mât dans la coursive d'observation (extrémité est) se dresse avec la quête, la parabole,
      la bobine et l'amplificateur s'y ajoutent au fil des pièces (diodes rouges, puis vertes une fois la
      fréquence réglée, halo autour de la parabole) ; Pell commente chaque pièce au réveil suivant.
      Pell garde sa tenue (`pellOutfit` n'est pas modifié).
    - *Console* (poste « antenne », `ui/frequence.ts`) : carnet des pièces et des fragments (avec « où
      chercher » pour les manquants) et cinq cadrans ▲ ▼ : clavier (← →, ↑ ↓ ou chiffres, Entrée), tactile
      (grands boutons) et manette (navigation au focus). Aucun retour partiel : seule la bonne fréquence répond.
    - *À la finale* : antenne montée et fréquence réglée → un troisième repère (turquoise, au nord du corps),
      « Brancher l'antenne pirate et appeler le Conseil de la Charte », et deux répliques de Pell et de Sand
      dans la scène du choix. En coopération, la troisième option passe par le même mécanisme (choix de l'hôte,
      ou vote : majorité relative, égalité tranchée par le vote de l'hôte) ; elle existe pour qui a l'antenne
      prête (l'hôte ou un votant). Drapeau `fin:secrete` (scène `fin:secrete` au Berceau, succès « Radio
      pirate » et « Le Conseil entend », couleur « Fréquence de la Charte »).
    - *Déroulé et prix* : Pell ouvre la ligne ; Varn ordonne de couper, l'Intendance coupe la liaison du
      Berceau ; Sand prête sa voix (elle traverse la roche) mais le chant glisse d'un temps et l'Auditeur
      s'agite ; le Conseil répond. Au Berceau : le Conseil saisit le vaisseau, la Corporation est dessaisie,
      les 412 anomalies deviennent des pièces à conviction, Pell est témoin protégé. Mais Sand reste au fond
      sous garde, la Dérive n'est pas finie, Thessa-IV est mise sous scellés et le Conseil « conserve » plus
      qu'il ne sauve. Cartons « antenne » et « charte » (`game/cards.ts`).
  - **Indices de Pell** : notes « — P. » dans cinq fiches du codex (les gravures de TH4-0, la Matrone…),
    journal d'entretien de la cuve au laboratoire après la première séance (écritures hors protocole entre
    3 h et 4 h, sous l'identifiant P.), la charge dans le paquetage, l'écho R-0112 et le graffiti des
    étages 21 à 24.
  - **Textes** : 9 journaux de terminal, 6 échos (R-0112 aux étages 11–15), inscriptions (« CE QUE PELL T'A
    DONNÉ, GARDE-LE » aux étages 21–24), retours de mort propres au Puits (l'Intendance « corrige une
    anomalie », Pell : « Corrigée. Si on veut. »), scène « La nouvelle mission » après la finale de la Cité.

