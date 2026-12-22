# NÉANT//PROTOCOLE — points d'amélioration et plan de route

État au 08/12/2026 : **v1.3** — les 5 phases du plan de route, les retours de jeu (v1.1), la refonte graphique PS1 (v1.2) et les 15 boss (v1.3) sont terminés — FPS jouable, 3 classes × 2 spécialisations, 3 zones,
run sans fin (boss tous les 5 étages, difficulté exponentielle après l'étage 10),
mort → retour à la sélection avec conversion XP → points de compétence,
15 artefacts permanents, sauvegarde par étage, tactile.

---

## 1. Liste des points d'amélioration

### A. Combat et gameplay
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| A1 | **Indicateurs de menace** : flèches pour ennemis hors écran, laser de visée des tireurs, avertissement au sol des attaques de zone | Les dégâts paraissent parfois « venir de nulle part » | S |
| A2 | **Arsenal secondaire** : 4 armes à ramasser en run (fusil à pompe, lance-grenades, lance-flammes plasma, mitrailleuse rotative), 2 emplacements, touche de changement | Une seule arme par classe s'use vite sur une run sans fin | L |
| A3 | **Grenades / consommables** (1 touche, charges limitées) | Outil de contrôle de foule, décisions tactiques | M |
| A4 | **Affixes d'élites** : blindé, rapide, explosif à la mort, régénérant, bouclier réfléchissant | Variété sans nouveaux modèles | M |
| A5 | **2 nouveaux ennemis par zone** (kamikaze, porteur de bouclier, invocateur, sniper) | 4 archétypes deviennent répétitifs après l'étage 10 | L |
| A6 | **Boss uniques par zone** (schémas propres au lieu d'un tronc commun) + boss « gardien de palier » tous les 10 étages | Les boss se ressemblent trop | L |
| A7 | **Mouvement** : glissade, escalade des caisses (mantle) | Fluidité FPS | M |

### B. Run sans fin
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| B1 | **Salles spéciales** : boutique (noyaux de run), salle de défi (vagues → récompense), autel maudit (malus contre bonus), terminal de lore | Rythme et choix pendant l'exploration | L |
| B2 | **Modificateurs d'étage** (coupure de courant, gravité faible, gaz toxique, horde) dès l'étage 6 | Chaque étage doit se distinguer | M |
| B3 | **Paliers de 10 étages** : variation de palette/biome, bonus de palier | Repères de progression dans l'infini | M |
| B4 | **Navigation des grands étages** : balise vers la sortie après 3 min, téléporteurs entre salles éloignées | Les étages 20+ deviennent longs à traverser | S |
| B5 | **Objectifs secondaires** (élite marquée, données à récupérer) → XP bonus | Récompenser l'exploration | M |
| B6 | **Classement local** par zone et par classe (étage, temps, score) | Motivation à long terme | S |

### C. Méta-progression
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| C1 | **Arbres plus profonds** : 2e keystone par spécialisation, nœuds de niveau 20/30/40 | L'arbre complet coûte 53 points pour 49 disponibles au niveau 50 : plus rien à viser ensuite | M |
| C2 | **10 nouveaux artefacts + synergies d'ensemble** (2-3 artefacts liés donnent un bonus) | La collection se termine trop vite | M |
| C3 | **Défis / succès** (ex. « étage 15 sans soin ») → XP et cosmétiques | Objectifs à long terme | M |
| C4 | **Armes de départ alternatives** par classe, débloquées par niveau | Rejouabilité par classe | M |
| C5 | **Cosmétiques** : couleurs de néon de l'arme et du HUD | Récompenses sans casser l'équilibre | S |

### D. Ressenti, visuels, audio
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| D1 | **Audio spatial** (panoramique 3D des tirs ennemis) + bruits de pas | Indispensable pour un FPS : localiser les menaces | M |
| D2 | **Musique procédurale dynamique** (exploration → combat → boss) | Ambiance, montée de tension | M |
| D3 | **Morts en débris**, impacts persistants sur les murs, douilles | Impact des tirs | M |
| D4 | **Décors par zone** : hublots sur l'espace (station), tempête de sable (colonie), œufs pulsants (ruche) | Identité des zones | M |
| D5 | **Transition d'ascenseur** animée (descente, chargement masqué) | Remplace le fondu au noir | S |
| D6 | Animations d'arme (recharge, changement), anticipation des ennemis plus lisible | Polish | M |

### E. Technique et performance
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| E1 | **Masquage par salle** (n'afficher que la salle courante et ses voisines) | Les étages 15+ ont 60 ennemis et de grandes cartes | M |
| E2 | **Qualité adaptative** (résolution ajustée selon les FPS mesurés) | Mobiles et petits PC | S |
| E3 | **Pools / instancing** des ennemis et des objets ramassables | Moins d'allocations en combat | M |
| E4 | **Découper `game.ts`** (≈1500 lignes) en joueur / armes / combat / niveau | Maintenabilité avant les grosses fonctionnalités | M |
| E5 | **Bot de régression Playwright** versionné dans le dossier du jeu | Détecter les régressions à chaque session | S |
| E6 | Migration de sauvegarde versionnée + export/import (copier un code) | Protéger la progression des joueurs | S |

### F. UX et accessibilité
| # | Point | Pourquoi | Effort |
|---|---|---|---|
| F1 | **Tutoriel contextuel** au premier étage de la première run | Les règles de la méta ne sont pas expliquées | S |
| F2 | Remappage des touches, sensibilité tactile séparée, force de la visée assistée | Confort | M |
| F3 | Réduction des secousses/flashs, mode daltonien (couleur des projectiles) | Accessibilité | S |
| F4 | Arbre de compétences sur mobile : appui long = détail | Lisibilité sur téléphone | S |
| F5 | Codex (ennemis rencontrés, lore des zones et artefacts) | Profondeur du monde | M |

Effort : S ≈ quelques heures · M ≈ une demi-session · L ≈ une session ou plus.

---

## 2. Plan de route

Ordre validé : **1 → 5 → 3 → 2 → 4** (renumérotées ci-dessous dans l'ordre de réalisation).

### Phase 1 — Fondations et ressenti · v0.3 · *terminée*
But : que les 30 premières minutes soient solides et lisibles.
- [x] E4 découpage du code (`combat.ts`, `player.ts`, `loot.ts`, `threats.ts`)
- [x] E5 bot de régression (`tests/bot.mjs`, `npm run test:bot`)
- [x] A1 indicateurs de menace (flèches hors écran, lasers de visée, zone de charge du boss)
- [x] D1 audio spatial + bruits de pas et d'atterrissage
- [x] D5 descente animée de l'ascenseur et arrivée
- [x] E1 masquage des objets lointains, ciel de surface en arrière-plan
- [x] E2 qualité adaptative (réglage « auto »)
- [x] F1 tutoriel contextuel (conseils uniques, réactivables)
- [x] F3 accessibilité : secousses, flashs, projectiles haute visibilité, visée assistée, indicateurs
- [x] Rapport de fin : « tué par… », dégâts reçus par source
- [x] Équilibrage des étages 1-15 avec le bot
- [x] Correctifs : joueur coincé dans un mur après un saut phasique, ennemis poussés dans le décor

**Résultats du bot (méta niveau 5, sans artefact au départ)** :

| Classe | Station | Colonie | Ruche |
|---|---|---|---|
| Sentinelle | étage 12-13 | étage 6 | — |
| Spectre | étage 11-12 | — | — |
| Ingénieur | étage 12 | — | étage 5 |

La station est franchissable au-delà de l'étage 10 avec une méta de niveau 5. La colonie
et la ruche demandent davantage de méta-progression, ce qui est voulu (elles se
débloquent plus tard). Le bot ne se met pas à couvert : un joueur humain fait mieux.

**Validé quand** : le bot atteint l'étage 10 avec une méta de niveau 5 ; on joue de façon fluide sur mobile en qualité « bas » ; aucune erreur console.

### Phase 2 — Polish et identité · v0.4 *(ex-phase 5)* · *terminée*
- [x] D4 décors par zone : hublots sur l'espace, conduites et gyrophares (station) ; tempête de sable qui suit le joueur, rafales de brouillard, fûts et mâts clignotants (colonie) ; œufs pulsants, vrilles et flaques bioluminescentes, spores (ruche)
- [x] D3 morts en débris (couleurs du modèle), impacts incandescents persistants sur les murs
- [x] D6 sursaut des ennemis touchés, apparition animée des renforts, pose de sprint et geste de capacité de l'arme, lueur de bouche des ennemis
- [x] D2 musique procédurale à couches (exploration → combat → boss), gamme et tempo propres à chaque zone, volume séparé
- [x] F2 remappage des touches (échange automatique en cas de conflit, noms selon la disposition du clavier)
- [x] F4 arbre de compétences : sélection + panneau de détail + bouton « Améliorer » (lisible sur mobile)
- [x] F5 codex : bestiaire par zone (lore, conseils, éliminations), archives des artefacts
- [x] QA mobile (portrait et paysage), faisceau d'ascenseur en dégradé, nouvelle miniature

Reporté : animations de changement d'arme (arrivent avec l'arsenal secondaire, phase 4).

### Phase 3 — La run sans fin · v0.5 · *terminée*
- [x] B1 salles spéciales, touche « Interagir » (F par défaut, bouton UTILISER en tactile) :
  boutique du marché noir (implants, soin, plan — payés en noyaux de run), défi (3 vagues → implant offert + noyaux + XP),
  autel maudit (2 pactes malus/bonus jusqu'à la fin de la run), terminal (carte complète + journal de lore au codex)
- [x] B2 événements d'étage dès l'étage 6 : coupure de courant, gravité faible, gaz toxique, horde, garde d'élite, surcharge (XP bonus)
- [x] B3 paliers de 10 étages : palette de zone différente à chaque palier, bonus de noyaux, gardien de palier aux étages 10, 20… (PV ×1,5, plus grand)
- [x] B4 navigation : balise de l'ascenseur (repère à l'écran avec distance) après 2 min 30 ou via terminal/plan, téléporteurs reliant deux salles éloignées dans les grands étages, repères des salles spéciales sur la carte
- [x] B5 objectifs secondaires : cible marquée (élite dorée) ou 3 fragments de données → XP et noyaux bonus
- [x] B6 classement local (50 meilleures runs, filtres par zone) depuis l'écran titre

### Phase 4 — Profondeur du combat · v0.6 *(ex-phase 2)* · *terminée*
- [x] A2 arsenal secondaire : Brise-Coque (pompe), Pilon (lance-grenades), Halo (lance-plasma, brûlure), Moulin (mitrailleuse rotative à montée en régime) ; 2e emplacement, niveau d'arme = étage de découverte, réserve limitée (chargeurs jaunes), échange au sol, offre en boutique
- [x] A3 grenades à main (3 max, rebondissent, explosent au contact), touche dédiée
- [x] A4 variantes d'élites dès l'étage 4 : Blindé, Rapide, Volatile, Régénérant, Miroir (halo coloré)
- [x] A5 nouveaux ennemis : kamikaze (cercle d'explosion), tireur d'élite (longue visée), porteur de bouclier (bloque de face), pondeuse (invoque des larves) — 2 par zone, au codex
- [x] A6 boss uniques : IRIS (balayage laser à sauter, drones), Moissonneuse (charges, mortiers, lames), Matrone (enfouissement, flaques d'acide, larves)
- [x] A7 glissade en sprint, escalade des caisses
- [x] D6 animation de changement d'arme (reportée de la phase 2)

### Phase 5 — Méta étendue · v1.0 *(ex-phase 4)* · *terminée*
- [x] C1 arbres plus profonds : Maîtrise de combat (niv. 15), Vétéran (niv. 25), 2 nœuds profonds par spécialisation (niv. 20 et 30) et une 2e clé de voûte (niv. 40) — dont « Seconde vie » pour les Nanites ; niveau max 70, courbe d'XP adoucie
- [x] C2 10 nouveaux artefacts (25 au total) et 6 ensembles à bonus (Arsenal, Reliques, Chasseur, Survie, Machinerie, Pyrotechnie)
- [x] C3 17 succès vérifiés en fin de run (XP pour la classe jouée), statistiques cumulées
- [x] C4 arme de départ alternative par classe au niveau 12 : Fléau (pompe), Écho (fléchettes), Halo-0 (plasma)
- [x] C5 cosmétiques : 12 couleurs de lueur d'arme et d'accent d'interface (dont « Prisme » animée), débloquées par les succès
- [x] E6 export/import de la sauvegarde (code NP1:…) dans les options
- [x] Passe d'équilibrage (bot) : porteurs de bouclier destructibles, kamikazes, boss de la colonie
- [ ] E3 pools/instancing des ennemis — reporté : le masquage par distance suffit pour l'instant ; à reprendre si la fluidité sur mobile pose problème

### v1.1 — Retours de jeu · *terminée*
- [x] Visée souris stable : filtre des à-coups du pointer lock, mouvement brut, détection tactile/souris corrigée sur les appareils hybrides
- [x] **Visée à la mire** (clic droit, maintenir ou basculer ; bouton ◎ en tactile) : mire holographique sur chaque arme, zoom, précision et recul améliorés
- [x] **Sas** : salles d'embuscade, défis et arène du boss se verrouillent jusqu'au nettoyage — on ne peut plus fuir pour se régénérer
- [x] **Diversité des environnements** : 18 thèmes de salle (6 par zone) avec agencements, modèles, sols, teintes et éclairages propres ; salles aux angles découpés ; arches de couloir

### v1.2 — Graphismes affinés, style PS1 · *terminée*
- [x] **Armes refaites** : profils extrudés biseautés, 10 designs distincts (Fléau à pompe et Brise-Coque à double canon, Aiguille à lunette et Écho à tambour…), textures en gros pixels (métal usé, polymère, peinture écaillée, bois, bandes de danger), mire holographique fine ; les armes au sol montrent leur vrai modèle
- [x] **Ennemis** : textures pixel par zone, humanoïdes articulés (cuisses, genouillères, tibias, bottes, épaulettes, casques à visière, masques à gaz, capuches), araignées à pattes à deux segments, drones à rotors, mécas à cockpit, créatures bosselées, boss enrichis
- [x] **Décors** : textures de murs, sols et caisses redessinées (relief, boulons, grilles, pochoirs, coulures de rouille, pores organiques) ; accessoires de thème texturés
- [x] **Effet PS1 léger** (option « Style rétro ») : sommets légèrement tremblants des armes et des ennemis, textures nettes au grossissement, tramage ordonné discret

### v1.3 — Les hôtes de la Dérive · *terminée*
- [x] **15 boss** (5 par zone), rencontrés dans l'ordre aux étages 5, 10, 15, 20, 25 puis en cycle ; chacun avec son modèle, sa séquence d'attaques et ses renforts
- [x] Nouveaux schémas : ondes concentriques, pluie de frappes, invocation de copies ; plafond de renforts dans l'arène
- [x] **Récit** : chaque boss est un hôte de la Dérive — présentation à l'entrée en combat, transmissions à 66 % et 33 % de PV (encart discret), **archive** récupérée à la mort et conservée au codex (« Hôtes de la Dérive »)
- [x] Canon : la Dérive est une infection micro-organique qui conserve le savoir de ses hôtes et s'en sert pour détourner les systèmes informatiques ; premier contact, origine et objectif inconnus

### v1.4 — Coopération, manette, station orbitale · *terminée*
- [x] **Coopération 2 à 4 joueurs** hébergée par un joueur (WebRTC, codes échangés à la main), à terre / réanimation, progression propre à chacun, artefacts au premier qui les prend
- [x] **Manette** (remappable, menus au pad, vibrations) ; **tactile** : viser en tirant, tir automatique, disposition des boutons modifiable
- [x] **Recharges animées** par arme (chargeur, barillet, cartouches une à une, cellule…) et selon la vitesse de rechargement ; sons d'armes plus percutants, recul accru
- [x] **Musiques** : six morceaux darksynth / cyberwave / darkwave / synthwave noire / industriel / boss
- [x] **Station** : baies vitrées sur Thessa-IV en orbite basse ; **tyroliennes extérieures** en apesanteur
- [x] Lisibilité : néons ennemis tamisés hors attaque, bloom adouci ; collisions des accessoires muraux ; butin ramassé automatiquement après nettoyage ; soins et munitions −40 %
- [x] Hitbox du colon contaminé ; sauvegardes conservées d'une version à l'autre (migrations, secours)

### v1.5 — Station habitée, vestiaire, 15 ennemis par zone · *terminée*
- [x] Canon de la Dérive : signaux électriques, contrôle des hôtes et des machines, origine fabriquée
- [x] Bouton « Carte » et grande carte cadrée sur la zone explorée
- [x] Plus d'ennemis par étage, plus variés dès l'étage 1, salles à types mélangés
- [x] Musique dynamique exploration / combat en fondu temps réel ; choix des deux pistes en pause
- [x] Extérieur de station : modules, couloirs vitrés (cadavres, ennemis), panneaux solaires, ponts inférieurs
- [x] Sang et cadavres : parcimonie, bains de sang dans les réfectoires et salles de contrôle
- [x] 15 types d'ennemis par zone (7 nouveaux comportements, modèles et bestiaire par zone), silhouettes propres à chaque zone
- [x] Charge du taureau de forage : dégâts divisés par deux, projection du joueur
- [x] Vestiaire : tenue libre par emplacement (noyaux), armures et équipements de classe débloqués par étage

### v1.6 — Le Juggernaut · *terminée*
- [x] 4ᵉ classe : corps à corps en cône, vol de vie, régénération et armure élevées, inertie
- [x] Rotor de siège : mitrailleuse rotative 3 s contre les volants
- [x] Marteau sismique (onde de choc), gantelet et marteau animés en vue subjective, sons de frappe
- [x] Armure de puissance au vestiaire (Titan, Siège, Bélier, Colosse) et en coopération
- [x] Lore du programme Titan en jeu : fiche au codex, journal de démolition (Colonie), épave Titan (Ruche)

### v1.7 — Vues et rendu · *terminée*
- [x] Station : vitres seulement sur la coque, la station visible par les vitres (modules, couloirs, panneaux, ponts) devant Thessa-IV
- [x] Passe graphique : reflets par zone, ombres de contact, occlusion ambiante feinte, faisceaux de lumière, étalonnage par zone, bloom resserré
- [x] Lampe frontale désactivable : touche L, croix haut, bouton tactile ✦, option mémorisée

### v1.8 — Façade et opérateurs · *terminée*
- [x] Façade extérieure de l'étage visible par les vitres (murs de coque et fenêtres éclairées des autres ailes)
- [x] Vestiaire : plus de tête nue (casques étanches), essayage des pièces sans les acheter
- [x] Opérateurs différenciés : tenue d'origine et carrure par classe, aperçu 3D au déploiement

### v1.9 — Fluidité et options graphiques · *terminée*
- [x] Plus de gel à la première tyrolienne / première vitre : préchauffage au chargement de l'étage
- [x] Sous-menu Graphismes : synchro verticale, limiteur d'images, compteur, échelle de rendu, distance, FXAA, effets un par un

### v1.10 — Version intermédiaire (avant-goût de la 2.0) · *en ligne*
Mise en ligne de la branche à mi-parcours de la 2.0, pour tester le Berceau sur le site.
- Visible par tous : nouveaux modèles d'opérateurs (vestiaire, coopération, épave Titan, échos), gant et
  manche de la vue subjective aux couleurs de la tenue, graphismes « bas » et 30 i/s automatiques sur
  mobile, station sans éléments extérieurs flottants, corrections (Échap qui rouvrait la pause, bouton
  tactile « utiliser » masqué).
- Caché derrière `?dev=hub` (et `?dev=story`) : le Berceau, ses personnages et ses scènes ; visage de Varn
  comparable avec `&varn=0|1|2`.

### v2.0 — Le Berceau et la Cité · *en ligne*

**Objectif.** Deux grosses nouveautés livrées ensemble, appuyées par une expansion du lore :
1. **Le Berceau**, un hub 3D navigable qui remplace les menus et porte des mises en scène narratives.
2. **La Cité souterraine**, quatrième environnement de run.
3. **Narration environnementale** renforcée dans toutes les zones (échos, vignettes, inscriptions, journaux).
4. **Refonte graphique des personnages** : opérateurs, PNJ du Berceau, figurants et échos.

Développement sur la branche, contenu masqué tant qu'il est incomplet, **une seule mise en ligne en 2.0**.

**Fil rouge** (décisions prises, voir plus bas) :
- **Le Berceau** : vaisseau de réimpression de la Corporation en orbite haute de Thessa-IV. C'est là que
  chaque copie d'opérateur sort de la cuve après une mort : le hub est le lieu même de la boucle roguelite.
- **La Cité** : la cité d'une civilisation disparue, tombée sous la Dérive. En perçant un de ses murs, les
  mineurs du forage 7 ont libéré la cause de sa chute : la Dérive. La ville est encore hantée par des
  bio-ordinateurs, des amas de Dérive qui semblent créer et contrôler une partie de la cité… sans en être
  les vrais maîtres. Question centrale de la 2.0 : qui dirige la Dérive, et dans quel but ?
- **Contamination du Berceau** : la Dérive apprend de chaque opérateur tué et remonte la chaîne. Au fil de
  la progression, le hub change (néons qui grésillent, givre organique dans les grilles, messages altérés).

#### Étape 1 — Écriture et direction (la bible d'abord) · *validée*
Écrite dans la bible, section « Univers v2.0 (en préparation) », et validée (noms : Cité Close, Bâtisseurs,
Cortex, Simulacres, Superviseure Odile Varn, Pell ; la Dérive est montée à bord par le transfert de mémoire
entre Répliques ; mission : prélèvements, puis extraction du Cortex-Archiviste vivant à l'étage 15).
- Chronologie complète ; personnages (distribution restreinte : la Superviseure du Berceau, voix de la
  Corporation ; le technicien de cuve ; l'opérateur) ; lieux.
- La Cité : origine, quartiers, 15 ennemis, 5 hôtes et leurs archives, palette et direction artistique.
- Le Berceau : plan des espaces, ambiance, étapes de contamination.
- Arcs narratifs : prologue, retours de mort, jalons par zone, scène finale de la v2.0.
- Catalogue des échos et des vignettes par zone.
- *Fin* : bible validée, décisions tranchées.

#### Étape 2 — Fondations techniques · *terminée*
- Machine d'états de scènes : titre → Berceau → run → réveil au Berceau (le jeu actuel devient le « mode run »).
- Moteur de mise en scène : séquences scriptées (caméra, textes, hologrammes, sons, attente d'action),
  déclenchées par des jalons, passables et rejouables.
- Sauvegarde : drapeaux d'histoire, migration de schéma, aucune perte de progression.
- Systèmes réutilisables : **échos** (rejeu holographique d'un souvenir) et **vignettes** (compositions scénarisées).
- *Fin* : bot, Playwright et coop au vert ; rien de changé pour le joueur.

Réalisé (tout est derrière des drapeaux de développement, `?dev=hub,story` ou `?dev=all`) :
- `core/features.ts` : drapeaux `hub` et `story`, désactivés par défaut.
- Sauvegarde schéma 3 : `meta.story` (drapeaux, scènes vues, échos recueillis) ; migration sans perte,
  drapeau `veteran` posé pour les joueurs qui ont déjà des runs.
- `game/cinematic.ts` : moteur de scènes (caméra interpolée, répliques sous-titrées, sons, fondus, bandes
  cinéma, appels de code, étapes parallèles) ; Échap ou « Passer » saute tout, Espace avance d'une réplique ;
  état de jeu `cinematic` ; scènes vues mémorisées. Données dans `data/scenes.ts`.
- `game/echoes.ts` : échos holographiques (silhouettes d'avatars en shader holo, poses debout, à genoux,
  à terre) qui se rejouent quand on s'approche, sous-titres en haut d'écran, puis rejoignent le codex.
  Données dans `data/echoes.ts`.
- `world/vignettes.ts` : compositions scénarisées le long d'un mur (caisses, fûts, corps, sang, inscriptions,
  lueurs).
- `game/hub.ts` : maquette du Berceau (cuve, coursive, salle tactique, vestiaire) ; on y entre par
  `startHub`, la salle tactique lance la run à l'étage 1 ; aucune run sauvegardée pendant le hub.
- Reste pour l'étape 3 : le réveil au Berceau après la mort et le transfert des menus dans le hub.

#### Étape 3 — Le Berceau (hub navigable) · *terminée (derrière le drapeau `hub`)*
- Le menu principal garde la sélection de l'opérateur, les options et la coopération ; tout le reste
  passe dans le Berceau.
- Espaces :
  - cuve de réimpression (réveil après chaque mort) ;
  - coursive d'observation (Thessa-IV et Kessler-9, vitres-portails réutilisées) ;
  - vestiaire (miroir 3D) ;
  - hangar d'implants (arbre de compétences, artefacts) ;
  - salle tactique (carte holographique de Thessa-IV : classe, arme, zone, puis capsule de largage) ;
  - archives (codex, journaux, échos collectés) ;
  - mur des pertes (classement, succès) ;
  - stand de tir (essayer armes et classes) ;
  - laboratoire de rétro-ingénierie (étude du Cortex capturé, contre-mesures contre la contamination) ;
- On marche jusqu'aux postes et on interagit ; les panneaux actuels s'ouvrent en surimpression.
- Clavier et souris, manette, tactile.
- Coopération : salon depuis le menu principal, comme aujourd'hui. Visiter le Berceau à plusieurs reste
  une piste après la 2.0.
- Budget : moins de 150 appels de dessin, chargement de moins de 2 s, préchauffage.
- *Fin* : boucle Berceau → run → mort → réveil en cuve → Berceau jouable sans passer par les menus.

Réalisé (`?dev=hub`) :
- Plan fait main de 24 × 15 cases (`game/hub.ts`) : coursive d'observation vitrée sur toute la coque nord,
  puis cuve, vestiaire, hangar, salle tactique ; allée centrale ; archives, mur des pertes, stand de tir,
  laboratoire. Apparence propre (blanc clinique, ambre de la Corporation), pas de traces d'abandon.
  Par les baies : seulement l'espace et Thessa-IV (pas la superstructure de la station, réservée à Kessler-9).
- Décor et postes (`game/berceau.ts`), statique fusionné par matériau :
  - cuve : trois cuves, la centrale s'ouvre au réveil (la vitre descend), Répliques en attente dans les
    autres, console de Pell, écran « Réplique n° » ;
  - coursive : bancs, longue-vue (texte d'ambiance sur Thessa-IV et Kessler-9) ;
  - vestiaire : casiers, miroir, mannequin dans la tenue de l'opérateur, drone d'Intendance en ronde ;
  - hangar : râtelier d'implants, établi et schéma holographique, vitrine des artefacts trouvés ;
  - salle tactique : table holographique (Thessa-IV, zones débloquées), projection de la Superviseure Varn
    qui suit l'opérateur du regard, capsule de largage (arche ambre) ;
  - archives (codex), mur des pertes (classement peint au mur, succès), stand de tir (quatre cibles
    articulées, tableau dégâts/s), laboratoire (cellule de confinement vide, en attente d'un Cortex).
- Postes : invite « F » (bouton tactile, bouton manette) ; les écrans existants s'ouvrent en surimpression
  (vestiaire ; arbre et artefacts ; codex ; classement et succès ; déploiement : opérateur, arme, zone ;
  stand : changer d'opérateur sur place ; console de la cuve : lignée et dernier rapport).
- Menu principal réduit : reprendre la run, rejoindre le Berceau (choix de l'opérateur), coopération,
  options. La coopération garde l'ancien parcours par les menus.
- Boucle : capsule → fondu → étage 1 ; mort ou abandon → réveil en cuve (vue depuis la cuve, réplique de
  Pell ou de Varn, puis rapport de run) ; extraction → retour par la capsule. Pause du Berceau : reprendre,
  options, menu principal.
- Mesures : chargement ≈ 1,6 s en rendu logiciel ; 191 appels de dessin pour la scène, contre 218 pour un
  étage de la station (le budget de 150 était irréaliste pour ce moteur : objectif revu à « pas plus qu'un
  étage normal »).
- PNJ provisoires (formes simples) en attendant la refonte de l'étape 3 bis ; répliques d'accueil
  provisoires en attendant les retours de mort complets de l'étape 6.

#### Étape 3 bis — Refonte graphique des personnages et des PNJ du Berceau · *terminée*
Menée en parallèle de l'étape 3 ; terminée avant les mises en scène de l'étape 6, dont les gros plans
reposent sur elle. Le style reste low-poly PS1 (sommets accrochés, textures basse résolution), mais avec
beaucoup plus de détail et de vie.
- **Opérateurs (joueur et coopération)** :
  - nouveau modèle articulé (épaules, coudes, genoux, mains) ; volumes biseautés au lieu de cubes,
    plaques d'armure superposées, câbles et sangles ;
  - textures peintes procédurales : usure, éclats, numéro de série de la Réplique, marquages de classe ;
  - matériaux distincts (tissu, polymère, métal) et détails émissifs (visière, joints, batterie) ;
  - les quatre classes gardent leur silhouette propre ; toutes les pièces du vestiaire refaites sur le
    nouveau modèle, tenues sauvegardées conservées ;
  - mains et avant-bras de la vue subjective raccords avec le modèle.
- **Animation** : squelette procédural (marche, course, saut, recul du tir, mort, poses de cinématique),
  pieds posés au sol, respiration et balancement au repos, transitions fondues.
- **PNJ du Berceau** :
  - **Superviseure Odile Varn** : uniforme de la Corporation, posture rigide, visage modélisé aux
    expressions retenues (froideur), clignements, lèvres synchronisées sur les sous-titres ;
  - **Pell** : vieux mécanicien voûté, combinaison tachée, lunettes de soudure, outils à la ceinture,
    gestes amples ; travaille au pupitre de la cuve ;
  - **drone d'Intendance** : corps flottant, bras manipulateurs, écran-visage à pictogrammes ;
  - **Répliques en cuve** : copies en cours d'impression (ossature, chair en formation, copie achevée),
    liquide et lueur de la cuve.
- **Vie des PNJ** : routines d'ambiance (Pell répare, Varn consulte ses rapports, le drone fait sa ronde),
  regard qui suit le joueur, réaction à l'approche, gestes pendant les répliques.
- **Cinématiques** : modèles qui tiennent le gros plan ; éclairage de portrait (lumière clé, contre-jour).
- **Reprise ailleurs** : échos holographiques, colons et équipages des vignettes et des cadavres sur le
  nouveau modèle.
- **Technique** : tout reste procédural (aucun asset externe, jeu sous 20 Mo) ; géométrie fusionnée par
  personnage, matériaux partagés, deux niveaux de détail. Pas de contrainte propre au mobile (voir
  décision 8).
- *Fin* : captures avant/après validées ; Playwright et coopération au vert.

**Organisation du travail** (décidée avant le lancement) :
1. **Base technique et style, dans la session principale** : nouveau modèle d'opérateur (remplace
   `game/avatar.ts`), squelette et animations, compatibilité des tenues sauvegardées, vestiaire, aperçu 3D,
   coopération, échos. C'est le cœur partagé : une erreur y casse d'autres systèmes.
2. **Puis délégation à des agents Sonnet 5.5, en parallèle** : les pièces isolées, chacune dans son propre
   module avec un cahier des charges (proportions, palette, animation d'attente, budget de pièces) et le
   modèle d'opérateur comme référence de style :
   - PNJ du Berceau : Pell, drone d'Intendance, Superviseure Varn, Répliques en cuve ;
   - accessoires de décor et textures procédurales (usure, marquages, numéros de série) ;
   - variantes à comparer sur captures (ex. trois visages pour Varn).
3. **Relecture et intégration dans la session principale** : vérification sur captures, cohérence avec le
   style PS1, budget, tests (Playwright, coopération), puis validation des captures par l'utilisateur.

Réalisé :
- `game/lowpoly.ts` : boîte à outils commune (prismes biseautés et effilés, UV projetées, usure peinte
  par face, textures 32 px partagées : plaque, tissu, caoutchouc, peau ; fusion des pièces par os et
  par matériau).
- `game/avatar.ts` réécrit : squelette articulé (bassin, abdomen, buste, cou, tête, épaules, coudes,
  poignets, hanches, genoux, chevilles), volumes biseautés, gants à doigts, module de survie dorsal,
  matricule de la Réplique peint sur l'épaule, toutes les pièces du vestiaire refaites (tenues sauvegardées
  conservées). Arme portée par le buste, mains placées par cinématique inverse. Animation : marche,
  course, saut, garde basse ou épaulée, recul, respiration, à terre ; poses : garde-à-vous, à genou, au
  sol, assis affaissé. ≈ 40 maillages et 3 700 triangles par opérateur.
- Branchements : aperçu du vestiaire (repos animé, matricule de la Réplique en service), alliés en
  coopération (foulée, saut, épaulé au tir, recul), échos (poses), mannequin du Berceau (garde-à-vous),
  épave Titan (assise affaissée), vue subjective (gant et manche aux couleurs de la tenue).
- Délégués à des agents Sonnet 5.5, relus et intégrés : Pell (`npc/pell.ts`, assis à son pupitre,
  routines de travail, regard, parole), drone d'Intendance (`npc/drone.ts`, écran à pictogrammes, bras
  articulés), Superviseure Varn (`npc/varn.ts`, trois visages au choix, projection holographique,
  consultation du poignet, parole), Répliques en cuve (`npc/replica.ts`, ossature, chair, copie achevée),
  accessoires du Berceau (`world/berceauProps.ts` : pupitres animés, casiers, râteliers d'implants,
  baies d'archives, table d'examen, signalétique).
- Parole synchronisée : chaque réplique d'une scène anime la bouche (ou l'écran) du personnage qui parle.
- Lampe frontale éteinte par défaut dans le Berceau (vaisseau éclairé).
- Scène du Berceau : ≈ 100 à 140 appels de dessin selon le point de vue (moins qu'un étage normal).
- **Visage de Varn retenu : variante 1** (plus âgée, mèche grise, fines lunettes). En projection, le visage a
  son propre hologramme : plein de face (traits plus sombres que la peau, donc lisibles), presque effacé à
  l'arrière de la tête ; le corps est un peu plus discret. Les variantes 0 et 2 restent visibles avec
  `?dev=hub&varn=0|2`.

#### Étape 4 — La Cité souterraine (zone 4)
- Déblocage : vaincre le boss de l'étage 5 de la Ruche.
- Objectif de mission : capturer un bio-ordinateur (Cortex) et le ramener au Berceau pour l'étudier et le
  rétro-ingénierer (proposition : échantillon aux premiers étages, extraction du Cortex-Archiviste vivant
  à l'étage 15, puis étude au laboratoire au fil des runs).
- Direction artistique :
  - palette propre (ivoire d'os, bleu glacier, or pâle) ;
  - voûte de caverne invisible dans le noir ;
  - réverbères qui n'éclairent rien de vivant ;
  - architecture mêlée (station, colonie, formes inconnues).
- Génération :
  - places, immeubles et halls pour les salles ; rues et ruelles pour les couloirs ;
  - nouveaux thèmes (avenue, appartement figé, marché, temple de mémoire, jardin de pierre…) ;
  - quartiers à identité propre, passerelles et dénivelés.
- Bestiaire : 15 types aux silhouettes propres, sans modèle proche des autres zones (les « Simulacres »,
  copies d'hôtes façonnées à partir de souvenirs…), hitbox ajustées, fiches du codex.
- 5 hôtes boss (étages 5 à 25) avec présentation, transmissions et archives.
- Deux musiques (exploration et combat), ambiance sonore.
- Événements, salles spéciales et objectifs adaptés.
- *Fin* : bot sur 6 étages à plusieurs niveaux ; difficulté au-dessus de la Ruche.

**Réalisé (masqué derrière `?dev=cite`) :**
- Zone `cite` (La Cité Close) : difficulté 3,5 (Ruche 2,6), XP ×3,2 ; débloquée par le boss de l'étage 5 de
  la Ruche (uniquement avec le drapeau tant que la 2.0 n'est pas livrée).
- Quartiers (`data/cite.ts`), un par palier de 5 étages, annoncés à leur premier étage, chacun avec sa
  palette et ses trois thèmes de salle : Rempart (brèche, chantier, chemin de ronde), Avenues Mortes
  (avenue des réverbères, grande place, logis figés), Archives Vives (rayonnages, salle de lecture,
  cristallerie), Forges du Puits (forge, cuves à Simulacres, atelier des maçons), Chœur (nef, margelle,
  reliquaire).
- Rendu : murs de grand appareil ivoire à frise de glyphes et veines de cristal, dallage, voûte de
  caverne avec la ville verticale éclairée au loin et la lueur des puits, murs de 6,4 m couronnés d'une
  corniche, tours percées de fenêtres allumées, passerelles de pierre au-dessus des rues étroites,
  arches bâtisseuses. Nouveaux modèles : colonne cannelée, réverbère, rayonnage de mémoires, statue,
  blocs, foreuse du forage 7, autel, terrasse, alvéoles, frise, lampes de mineurs, margelle de puits.
- Dénivelés : disposition « terrasses » (hautes marches bâtisseuses à 1,15 m, on y monte d'un bond)
  dans le chemin de ronde, les logis, l'atelier et la nef. Le moteur ne gère que deux hauteurs de sol :
  les vrais étages superposés restent hors de portée sans refonte de la physique et de l'IA.
- Bestiaire : 15 modèles propres (agents Sonnet 5.5, `game/cite/enemiesA.ts` et `enemiesB.ts`, contrat
  `CiteKit` exporté par `enemyModels.ts`), hitbox ajustées, fiches du codex, projectiles bleu glacier.
- 5 hôtes (`game/cite/bosses.ts`) : le Contremaître de la Brèche, la Veilleuse, le Cortex-Archiviste,
  le Maître-Maçon, l'Écoute, avec présentation, transmissions, archives et zones de touche propres.
- Missions (`game/citeMission.ts`) : étages 1 à 4, prélever un Cortex rampant (un Cortex est garanti ;
  il lâche un noyau à ramasser, drapeau `cite:cortex`) ; étage 15, neutraliser l'Archiviste, le prélever
  sur un traîneau (joueur ralenti), l'escorter jusqu'à l'ascenseur sous des vagues de Simulacres
  (ascenseur verrouillé tant qu'il n'est pas pris ; drapeau `cite:archiviste`). En coopération,
  l'Archiviste est extrait sans escorte. L'étude au laboratoire viendra avec la narration (étape 5).
- Son : deux pistes (« Réverbères pour personne », ambient ; « Soixante-quatre impulsions », combat),
  nappe grave et signal du puits (64 impulsions régulières) dans l'ambiance.
- Journaux, succès (« Derrière le mur », « Archiviste ») et deux couleurs (ivoire, bleu glacier).

#### Étape 4 bis — Monde ouvert, jour/nuit et progression par zone (drapeau `monde`)
Demandé après l'étape 4, réalisé (masqué derrière `?dev=monde`, la Cité derrière `?dev=cite`) :
- **Portes au lieu des ascenseurs** (colonie, Cité) : la sortie est une porte percée dans un mur de la
  salle la plus lointaine, l'arrivée une autre porte, dos à elle (`world/gates.ts`). La colonie a un sas
  blindé à vantaux coulissants, la Cité une porte monumentale à vantaux de pierre et une clé de cristal.
  Au passage, on se tourne, les battants s'ouvrent, on entre dans le passage, puis fondu ; à l'arrivée,
  les battants se referment derrière. Les portes ne sont posées que devant une case de sol atteignable
  à pied (jamais derrière une terrasse). Textes adaptés (« Trouver la porte », « Porte verrouillée »…).
- **Cycle jour/nuit** (`data/daytime.ts`) : chaque étage avance d'une période (matin, midi, après-midi,
  début de soirée, nuit, puis le cycle reprend ; les boss se battent de nuit). Ciel, astre peint et
  lumière directionnelle alignée, ambiance, brouillard, lampes allumées le soir. Annoncé dans la
  bannière d'étage.
- **Voûte de la Cité** : plafond de roche criblé de minerais luisants (les « étoiles », plus vives la
  nuit) et cristal géant enchâssé qui sert de soleil (éclat et teinte selon l'heure).
- **Contamination des Cortex** : câbles organiques qui rampent le long des façades jusqu'au sol, d'autres
  tendus entre les bâtiments au-dessus des rues, nœuds cristallins qui pulsent au rythme du signal
  (64 impulsions, puis un silence). Les câbles respirent (gonflement lent) et des bulles lumineuses y
  circulent, une tous les 5 m, dans un sens propre à chaque câble (shader, sans coût CPU).
- **Progression** : la zone suivante se débloque en terminant une première fois les 25 étages
  (au lieu du boss de l'étage 5). À la chute de l'hôte de l'étage 25 : extraction automatique précédée
  d'une scène de passage (`data/passages.ts`, Varn, Pell et l'Intendance, caméra autour de l'arène) qui
  justifie la zone suivante par les archives. Le rapport de fin annonce la nouvelle zone. Les zones
  débloquées par les anciennes sauvegardes (boss de l'étage 5) sont refermées au chargement depuis la
  v2.1, sauf si le classement prouve que la zone précédente a été terminée (voir v2.1). En coopération : déblocage sans extraction
  automatique. Passage de la Cité : pas de zone suivante pour l'instant (fin provisoire).

#### Équilibrage de la progression (demandé en cours d'étape 4)
- Arbre de compétences rallongé : troisième palier pour chaque spécialisation (niveaux 55 à 65) et
  prolongement du tronc (Réimpression optimisée, Mémoire de combat, Adaptation, Réserves tactiques,
  Endurance et Précision de série, Protocole NÉANT en 10 rangs). 36 nœuds par classe (au lieu de 23).
- Prix +25 % exacts : économie de points ×4 (4 points par niveau), 5 points par rang (au lieu de 4)
  et 15 par clé de voûte (au lieu de 12) ; niveau max 70 → 180. Une voie complète demande 525 points
  (niveau 133), l'arbre entier 705 (niveau 178) ; auparavant 56 points. Remboursement automatique
  des sauvegardes dont l'arbre dépasse le budget.
- Juggernaut : vitesse 7,4 → 8,3 m/s, accélération 4,5 → 5,5, allonge de mêlée +25 %.

#### Étape 5 — Narration environnementale (toutes les zones)
- **Échos de la Dérive** : elle rejoue en hologrammes électriques les derniers instants qu'elle a lus
  (fidèle au canon) ; 6 à 8 par zone, collectionnés au codex.
- **Vignettes** : 8 à 10 compositions par zone (dernier carré barricadé, laboratoire évacué, dortoir,
  autel improvisé…), placées selon le thème de la salle.
- **Inscriptions et signalétique** : messages aux murs, marquages de la Corporation, graffitis des colons.
- **Journaux** : 10 par zone au lieu de 5.
- **Codex** : refonte en chronologie, personnages et lieux.
- Chaque zone sème des indices sur la Cité et sur les fabricants.
- *Fin* : au moins 2 éléments narratifs par étage, sans nuire à la lisibilité du combat.

**Réalisé (derrière `?dev=story`) :**
- **Échos** (`data/echoes.ts`) : 7 par zone (28), fidèles au canon, chacun avec un indice (glyphes sous la
  peinture de TH4-0, fichier de l'ARCHIVE antérieur aux colons, passe 212 du forage 7, signal de 64
  impulsions, souvenirs « montés par le puits »…). Silhouettes bâtisseuses (≈ 2,6 m, crâne allongé) dans la
  Cité. Un écho ne se rejoue pas tant qu'un ennemi actif est à moins de 14 m.
- **Vignettes** (`world/vignettes.ts`) : kit d'éléments étendu et 9 à 10 compositions par zone, choisies
  selon le thème de la salle (agent Sonnet 5.5, relu).
- **Inscriptions** (`data/inscriptions.ts`) : marquages de la Corporation (pochoir), graffitis (liseré
  sombre, coulures) et glyphes des Bâtisseurs. Six « phrases » de glyphes récurrentes d'une zone à l'autre
  (TH4-0, colons infectés, Ruche, Cité) ; chaque glyphe vu de près compte, et le sens se révèle au codex
  par paliers (2, 5, 9, 14, 20, 28 glyphes relevés).
- **Journaux** : 10 par zone (40), dont les indices sur la Cité et sur ce que savait la Corporation.
- **Codex** (`data/chronicle.ts`) : chronologie (12 jalons), personnages (12), lieux (8), échos et glyphes,
  chaque entrée débloquée par l'une de ses sources (archive d'hôte, écho, journal, zone, drapeau).
- **Placement** (`game/narrative.ts`) : par étage, 1 à 2 vignettes, 2 à 4 inscriptions et un écho (d'abord
  ceux pas encore recueillis), sur des murs dégagés, loin des sorties, des salles spéciales, des pads et des
  accessoires. Tiré de la graine de l'étage (même décor en coopération). Mesuré : 2 à 6 éléments par
  étage sur 36 étages tests, aucun étage sous 2.
- Archive du Contremaître corrigée : 2 304 m (le forage 7 perce le Rempart à 2 300 m, canon).

#### Étape 6 — Mises en scène narratives
- Cinématiques dans le moteur : plans et mouvements de caméra, personnages animés, éclairage, musique,
  sous-titres. Les personnages non joueurs parlent ; les opérateurs (le joueur) restent muets.
- Prologue à la première partie : réveil en cuve, tutoriel intégré au Berceau.
- Retours de mort variés : remarques de la Superviseure, état de la copie.
- Jalons :
  - première victoire sur chaque hôte ;
  - déblocage de chaque zone ;
  - programme Titan ;
  - arrivée dans la Cité ;
  - scène finale de la v2.0 (révélation partielle).
- Contamination progressive du Berceau.
- Toutes les scènes sont passables (Échap) et rejouables depuis les archives.

**Réalisé (derrière `?dev=hub,story`, Cité avec `cite`, passages avec `monde`) :**
- **Registre** (`data/scenes.ts` + `game/storyScenes.ts`) : toutes les scènes du récit au même endroit ;
  chaque scène vue est inscrite dans la sauvegarde et rejouable au codex (section « Scènes », bouton
  « Rejouer ▸ » depuis le Berceau). Échap / « Passer › » partout.
- **Prologue** à la première visite : impression de la copie, Pell, l'Intendance, Varn en transmission,
  plans fixes et travellings dans le Berceau. Il enchaîne sur la **procédure d'accueil** : vestiaire,
  hangar d'implants, salle tactique (objectif « Procédure d'accueil n/3 », remarque de l'Intendance à
  chaque poste).
- **Retours de mort variés** : répliques selon la cause, la profondeur, le nombre de copies imprimées,
  l'état de la copie et le coût cumulé (1 240 crédits par impression) ; abandon et extraction ont les
  leurs.
- **Jalons** joués au retour, dans l'ordre : fiche Titan (premier Juggernaut), première victoire sur
  chacun des 19 hôtes (2 au plus par retour), passages de zone (sur la porte de sortie), arrivée dans la
  Cité (motif de Varn caviardé), puis la **finale v2.0** après l'Écoute ou les 25 étages de la Cité :
  le Berceau passe en alerte, « … réponse reçue. », Varn impose le silence.
- **Contamination du Berceau** (`game/contamination.ts`), en 3 stades (colonie finie → Ruche finie →
  Cité visitée) : répliques de Varn de plus en plus parasitées, néons qui grésillent, givre organique qui
  pulse au rythme des 64 impulsions, cuve 1 condamnée par Pell, 3 échos à bord (coursive, cuve, Varn).
- Tests Playwright : prologue, procédure d'accueil, retours de mort (stades 1 et 3), jalons d'hôtes et
  Titan, finale avec alerte, arrivée dans la Cité, archives et relecture ; régressions Berceau, coop,
  bot. Aucune erreur console.

#### Étape 7 — Intégration, QA, sortie · *terminée, en ligne*
- **Fonctions 2.0 actives par défaut** : Berceau, histoire, Cité, monde ouvert (`?off=…` pour en couper une).
  « v2.0 » sur l'écran titre.
- **Équilibrage par palier** (voir DESIGN, « Équilibrage par palier ») :
  - modèle de progression `tests/paliers.mjs` : niveau, artefacts et noyaux attendus à chaque boss ;
  - bot `--palier zone:étage` équipé au mieux pour ce palier (niveau, arbre, meilleurs artefacts améliorés
    avec les noyaux, meilleurs implants proposés), plus `--spec` et `--loadout` ;
  - 80 combats de boss (4 zones × 5 boss × 4 classes) : la Station était juste (bot vainqueur 18 fois sur
    20, 33 à 172 s) ; Colonie, Ruche et Cité trop faciles en début de zone (boss abattus en 9 à 60 s, ennemis
    ordinaires sans danger) → **rattrapage d'entrée de zone** (PV ×5,7 à ×6,7 et dégâts ×3,7 à ×4,2 à
    l'entrée, effacés vers l'étage 25) ; Foreuse-Mère et Maître-Maçon allégés (étage 20 trop long) ;
  - après réglage : boss vaincus en 45 à 130 s le plus souvent (29 à 225 s selon la classe ; l'Ingénieur
    et sa tourelle sont les plus rapides, le Juggernaut le plus lent) ; bot vainqueur 71 fois sur 72 sur les
    étages 5 à 20 (le seul échec : Maître-Maçon à 1 %) ;
  - étages ordinaires : le bot encaisse (bouclier compris) 15 à 110 % de sa réserve PV + bouclier par étage
    en début de Colonie et de Cité, contre 0 à 80 % à la Station (compteur `encaissé` du bot).
- **Sauvegardes** : une sauvegarde de la v1.10 (construite depuis `main`) s'ouvre sans perte dans la 2.0
  (niveaux, XP, artefacts, noyaux, zones, réglages, touches, run en cours à reprendre). L'arbre de
  compétences, dont les prix ont changé, n'est plus remis à zéro : les anciens rangs sont rachetés aux
  nouveaux prix tant que le budget le permet (27 sur 35 pour un Sentinelle niv. 40), le reste est
  remboursé, avec un avis sur l'écran titre.
- **QA Playwright** sans drapeau : prologue et tutoriel, retours de mort et jalons, contamination, finale,
  archives de scènes, arrivée dans la Cité, missions Cortex et Archiviste, coopération (Station et Cité),
  mobile (écran titre, Berceau au doigt, Cité) : aucune erreur console.
- Bot : passe les cinématiques, affiche les statistiques du personnage.

**Points à corriger** (signalés en jeu)
- [x] **Station orbitale : éléments extérieurs qui flottent dans le vide.** *(corrigé)* Vus par les vitres et depuis
  les tyroliennes, des modules de couloir vitrés (avec leurs ennemis) et des ailes de panneaux solaires ne
  sont rattachés à rien. Pistes relevées dans `world/exterior.ts` :
  - les ailes solaires placées hors du pont (60 % des cas) n'ont aucun mât ni poutre vers la station ;
  - un couloir entre deux modules de hauteurs différentes est posé à la hauteur du plus haut : son autre
    extrémité flotte au-dessus du module bas ;
  - les pylônes des modules autour du pont descendent vers des ponts inférieurs qui ne sont pas forcément
    sous eux.
  Correction : rien n'est plus posé sans attache.
  - Modules au-dessus du pont : placés au-dessus d'une case construite, avec un pylône posé sur le toit,
    décalé vers un bout du module si un câble passe dessous ; sans pylône possible, pas de module.
  - Modules autour du pont : jambe verticale puis poutre en treillis jusqu'à la façade de l'étage la plus
    proche, avec une platine de fixation ; les pylônes qui pendaient vers le vide ont disparu.
  - Couloirs entre modules de hauteurs différentes : gaine verticale du module bas jusqu'au couloir.
  - Couloirs posés sur la coque : uniquement au-dessus de cases construites.
  - Ailes solaires : dehors, montées au bout d'un module (collier sur le sas) ; au-dessus du pont, sur un
    mât posé sur le toit.
  - Gradins inférieurs : poutres porteuses jusqu'au pont courant, à hauteur du plancher.
  Vérifié : comparaison avant/après sur une même graine, 40 étages tirés au hasard sans géométrie
  défectueuse, tyroliennes et vues par les vitres inchangées.
- [x] **Boss trop faciles.** *(corrigé, hors drapeau : s'applique à toutes les zones)* Au bot, IRIS tombait
  en 24 s et la Moissonneuse en 47 s sans réelle menace.
  - PV des boss +400 % (×5).
  - Arène de 24 × 24 cases (96 m) au lieu de 15 × 15, avec deux couronnes de piliers et des îlots de
    caisses ; le boss se réveille dès qu'il voit le joueur à moins de 52 m.
  - 6 nouveaux schémas, 2 à 4 par boss selon son thème : spirale (2 à 4 bras), murs de projectiles à
    trouée mobile, tir de précision anticipé (ligne de visée rouge), ondes de choc au sol **à sauter**,
    frappe orbitale (grille d'impacts, une ou deux cases épargnées), ruées en chaîne.
  - IA : le schéma est tiré selon la distance (proche, moyenne, lointaine), la ligne de vue et les deux
    derniers schémas ; tirs, mortiers, éventails et ruées anticipent la trajectoire du joueur ; charges
    télégraphiées (le boss se campe et s'illumine) ; tourne autour du joueur en changeant de sens sans se
    coincer, esquive de côté quand il encaisse, contourne les piliers quand le joueur se cache ;
    enchaînements de schémas en phases 2 et 3, onde de choc à chaque changement de phase.
  - Mesuré au bot (qui ne saute ni n'esquive) : IRIS tient 84 à 116 s et tombe à 2–26 % avant de le
    tuer ; la Moissonneuse descend à 23 % face au Juggernaut niv. 12. Option `--start N` du bot pour
    commencer à un étage donné, bilan du boss et dégâts par schéma.
- [x] **Déplacements trop lents, salles exiguës, couloirs vides.** *(corrigé, hors drapeau)*
  - Vitesse de base +20 % pour toutes les classes (`BASE_SPEED_MULT`, appliqué après la base de classe) :
    Sentinelle 7,2 m/s, Spectre 8,6, Ingénieur 7,6, Juggernaut 10.
  - Salles plus vastes : 6 à 9 cases de côté (grandes : 9 à 12) au lieu de 4 à 7 (7 à 10) ; carte
    48 + 2 × étage (max 92) ; un couloir sur deux est double. Densité d'ennemis réduite d'autant
    (≈ +20 % d'ennemis par salle).
  - Plus de recoins : un obstacle n'est posé que s'il ne ferme aucune case sur trois côtés (sauf les
    terrasses de la Cité, qu'on escalade) ; rangées, damiers et équipements muraux espacés d'une case de
    plus ; angles découpés réservés aux salles d'au moins 8 × 8.
  - **Charognards** : 1 à 3 par étage dans les couloirs (2 sur le même corps parfois dès l'étage 6), penchés
    sur un cadavre ensanglanté qu'ils fouillent par à-coups (bruit de mastication), puis se redressent et
    regardent autour. Absorbés, ils ne voient le joueur que devant eux (8 m en fouillant, 14 m en guettant)
    et l'entendent à moins de 4,5 m : on peut les surprendre par-derrière.
  - Bot : passe les cinématiques (il restait figé à l'arrivée dans la Cité).

**Décisions prises**
1. **La Cité** : la cité d'une civilisation disparue, attaquée par la Dérive. Les mineurs du forage 7 ont
   percé un de ses murs et libéré la cause de sa chute. Des bio-ordinateurs, amas de Dérive, semblent
   créer et contrôler une partie de la cité, sans en être les véritables maîtres.
2. **Le hub** : le Berceau, un vaisseau.
3. **Le menu principal** garde la sélection de l'opérateur, les options et la coopération ; tout le reste
   (vestiaire, compétences, artefacts, codex, classement, succès, choix de zone et lancement) passe dans le Berceau.
4. **Question ouverte de la 2.0** : qui dirige la Dérive, et quel est son objectif.
5. **Mise en scène poussée** (cinématiques dans le moteur) ; les personnages joués restent muets.
6. **Mission dans la Cité** : récupérer un bio-ordinateur, l'étudier et le rétro-ingénierer pour combattre la
   Dérive installée dans le Berceau, poursuivre la mission et répondre à la question.
7. **Les Répliques** (les opérateurs) gardent les informations des précédentes, sans émotions ; seule compte
   la consigne de la Superviseure. **La Superviseure** est froide, antipathique, et semble leur cacher une
   partie des instructions. Les copies fabriquées par les Cortex s'appellent les **Simulacres**.
8. **Mobile** : plus de contrainte de budget propre au mobile dans la 2.0. Sur téléphone et tablette, le
   jeu passe automatiquement en graphismes « bas » et limite la cadence à 30 i/s (une seule fois ; le
   joueur peut changer ces réglages ensuite). Cela suffit et évite les surchauffes. *(Fait sur la branche.)*

**Risques** : ampleur du chantier (avancer étape par étape, chacune testable) ; régressions de sauvegarde ; narration qui gênerait la lisibilité du combat ; poids du jeu
(moins de 20 Mo).

### v2.1 — Coopération en ligne · *en ligne*
- [x] Menu Coopération refait : opérateur et zone, **Partie rapide** (salon public de la même zone,
  écart de niveau ≤ 60 %, sinon on ouvre un salon public), **Partie privée** (code court de 6
  caractères, sans 0/O/1/I/L), **Rejoindre avec un code** ; codes manuels conservés en repli.
- [x] Serveur de mise en relation `games/roguelite/server/` (Node + `ws`, en mémoire) : salons, partie
  rapide, transport des codes WebRTC, relais de secours si la liaison directe échoue en 12 s.
  Protections : origine du site, débit et taille des messages, 12 connexions par adresse, codes
  anti-devinette, invité limité à son hôte, salon verrouillé au lancement. 6 tests `node --test`.
- [x] Déploiement prévu dans la VM de Choix Film (service `neant-coop` confiné, port 8788, Tailscale
  Funnel sur `/neant`) : `server/deploy/deploy-vm.ps1`, `install.sh`, `server/README.md`.
- [x] Testé à deux navigateurs (Playwright, serveur local) : partie privée en direct, partie rapide par
  le relais, run partagée, salon refusé après lancement, serveur injoignable → codes manuels ; mobile.
- [x] Serveur déployé dans la VM, chemin `/neant` ouvert (depuis le PC de développement).
- [x] Vérifié en production : service actif au démarrage, Funnel `/` (Choix Film) et `/neant` séparés,
  origine du site seule acceptée ; partie à deux sur le site en ligne, run fluide par le relais de secours.
- [x] Règle des 25 étages appliquée à toutes les zones sauf la Station (`enforceZoneRule`, au
  chargement) : elle ne valait en pratique que pour la Cité, les anciennes sauvegardes gardant la Colonie
  et la Ruche ouvertes. Une zone n'est ouverte que si la précédente est terminée (drapeau `zone:<id>:fin`,
  ou classement : run au-delà de l'étage 25, ou extraite à l'étage 25) ; les zones refermées sont
  annoncées sur l'écran titre. Testé sur trois sauvegardes.
- [x] Équipe entièrement à terre : tout le monde se réveille dans son Berceau (l'hôte revenait au menu).
  Un joueur hors service réapparaît à chaque nouvel étage (au moins 30 % des PV) : vérifié à deux.

### v3.0 — Le Puits et la fin · *en ligne*
Bible, section « Univers v3.0 (validé) », écrite avec l'utilisateur :
- **Révélation** : au fond du puits, l'Auditeur, être vivant venu d'ailleurs ; la Dérive est son organe
  sensoriel. En contaminant Aube-Grise, elle a lu le Dr Aurèle Sand, neuro-ingénieur à
  l'interface neuronale expérimentale : ensemble, son esprit et l'implant ont résisté et contre-piraté
  l'Auditeur. Leur guerre, menée à travers tous les contaminés, a causé le massacre. Sand l'a emporté au
  prix de son corps, devenu un super-Cortex qui se bat avec les câbles organiques.
- **Corporation** : elle veut récupérer le corps de Sand pour faire de la Dérive une arme contrôlable par
  des humains. **Varn** est humaine, cadre de la Corporation : elle reste évasive pour que la Réplique
  n'active pas sa **Directive d'action pour le bien commun**, imposée par les gouvernements humains à
  toute impression d'opérateur. **Pell** pousse à tuer Sand et détruire son corps.
- **Le Puits** (zone 5) : anneaux autour d'un vide ; onde du signal toutes les 64 impulsions ;
  les « Lus » ; hôtes R-0001, Mara Ilunga, le Chantre, ce qui reste de l'Auditeur, le Dr Sand.
- **Laboratoire** du Berceau : échantillons, trois branches (Contre-signal, Quarantaine, Lecture).
- **Finale** contre Sand en trois phases, puis un choix par un geste (opérateurs muets jusqu'au bout) :
  - *la consigne* : livrer le corps. Fin sombre et ironique : la Corporation conquiert la galaxie, ses
    dirigeants sont contaminés à leur tour, la Dérive, n'ayant plus rien à vouloir, cesse d'agir pour les
    corps qu'elle tient ; la vie animale s'éteint, l'ère des insectes commence ;
  - *le bien commun* : détruire le corps. On comprend que Pell glisse en secret tout ce qu'il sait (le
    codex) dans chaque nouvelle Réplique pour la pousser à ce choix, au prix de son poste et de sa vie ;
    indices à semer dans le Berceau et le codex.
- **Textes écrits** (bible, « Textes v3.0 ») : scènes au Berceau (nouvelle mission, passage vers le
  Puits, retours de mort), trois séances du laboratoire (le Cortex répond avec la voix de Sand ; Pell
  explique la directive), phrases et archives des cinq hôtes, 6 échos et 6 journaux, placement des
  indices de Pell, finale (combat, choix, les deux fins plan par plan).
- Étapes : écriture → laboratoire → Puits → hôtes → finale → intégration et mise en ligne.
- [x] **Étape 2 — Laboratoire** (drapeau `v3`) : poste du Berceau ouvert après l'Archiviste, spécimen qui
  pulse dans la cuve, échantillons de Dérive (Cité, puis Puits), 12 recherches en 3 branches, recul de la
  contamination, 4 entrées de codex, 3 séances de Pell. Testé (Playwright) : achats, séances 1 et 2,
  contamination 3 → 0, codex, gains sur un étage d'hôte, rien sans le drapeau.
- [x] **Étape 3 — Le Puits** (drapeau `v3`) : zone 5 en anneaux autour d'un vide central (conduit qui bat,
  câbles, fragments de mémoire), signal de 64 impulsions et onde (boucliers, camouflages, renfort ennemi,
  niches cachées), Métronome / Écran de phase / Grenade de contre-signal, 15 Lus dont 4 Répliques lues,
  hôtes en données avec modèles provisoires, journaux, échos, inscriptions, retours de mort, passage
  « La descente » et scène « La nouvelle mission ». Testé (Playwright) : rendu du conduit, onde (bouclier
  50 → 0, tenu avec l'Écran de phase, ennemis renforcés, niches ouvertes), étages d'hôte 5 à 25, fin de la
  Cité → descente → Puits débloqué → finale → nouvelle mission, retours de mort, mobile, 4 autres zones
  sans le drapeau. Bot (équipement du palier cité:25) : étages 1 à 3 du Puits terminés.
  Bot corrigé : la mort ramène au Berceau (fin de run détectée), option `--as zone` pour jouer une zone avec
  l'équipement d'un autre palier.
- [x] **Étape 4 — Hôtes du Puits** (drapeau `v3`) : arène du fond du puits (îlot, anneau de vide, quatre
  passerelles) ; modèles de R-0001, Mara Ilunga, du Chantre et de ce qui reste de l'Auditeur ; schémas
  propres (arsenal tournant des quatre classes, racines, chant calé sur le signal et ondes dirigées, salves
  aveugles d'une bête enchaînée). Testé (Playwright) : rendu des quatre hôtes, chaque schéma déclenché,
  l'Auditeur immobile. Bot (équipement cité:25) : R-0001 en 68 s, Mara en 183 s, le Chantre en 203 s, l'Auditeur en
  223 s (équilibrage à l'étape 6).
- [x] **Étape 5 — Finale** (drapeau `v3`) : Sand en trois phases (câbles ; contre-piratage et signal
  accéléré ; câbles de l'Auditeur à couper), le choix par un geste devant le corps, les deux fins (au fond
  du puits puis au Berceau, cartons illustrés), Accord / Confinement total / Lecture complète comme clés
  de la descente, indices de Pell (codex « — P. », journal de cuve, paquetage). Testé (Playwright) : les
  deux fins de bout en bout (phases, piratage, câbles, choix, scènes, drapeaux, Berceau guéri après « Le
  bien commun »), sans erreur. Bot (équipement cité:25) : Sand encore à 24 % après 7 min (le bot ne vise
  pas les câbles de l'Auditeur) : à reprendre à l'équilibrage.
- [x] **Étape 6 — Intégration** (drapeau `v3`) :
  - *Coop* : la finale se joue à plusieurs. Le choix revient à l'hôte ou, réglage du salon « Choix final au
    fond du Puits », à un vote démocratique (majorité, égalité tranchée par le vote de l'hôte). Câbles de
    l'Auditeur et drones du piratage créés par l'hôte et synchronisés. Testé (Playwright, 2 et 3 joueurs) :
    refus du geste de l'invité en mode hôte, égalité 1–1 → choix de l'hôte, majorité 2–1 → choix des
    invités ; même fin et même Berceau pour tous, sans bannière « liaison perdue ».
  - *Génération* : passe de raccordement des composantes isolées (anneaux coupés) : ~9 % d'échecs
    « Génération de niveau impossible » au Puits → 0 sur 120 graines.
  - *Paliers* : `paliers.json` étendu au Puits (niveau 180, artefacts 240 → 287). Bot : le palier vise en
    priorité les câbles de l'Auditeur. Réglages : Sand PV 1,6 → 0,65, câbles 5 → 2 % de ses PV, Auditeur
    1,3 → 0,85, anneau du Chantre 0,7 → 0,55, rattrapage d'entrée du Puits 4,7 → 3,8 (un Juggernaut
    mourait à l'étage 4).
  - *Mesures* (bot, palier du boss, s de combat ; Sentinelle / Spectre / Ingénieur / Juggernaut) :
    R-0001 112 / 105 / 27 / 121 ; Mara 147 / 129 / 34 / 150 ; Chantre 155 / 108 / 32 / 135 ;
    Auditeur — / 144 / 50 / 127 ; Sand 223 / 160 / 71 / 187. Étages 1 à 4 (palier puits:5) : les trois
    classes testées atteignent R-0001 sans mourir.
  - *Sauvegarde* : une partie 2.x qui a fini la Cité ouvre le Puits sous le drapeau, réveil → « La nouvelle
    mission ». Régressions : les quatre autres zones sans le drapeau ; mobile (repères du choix déplacés
    hors des câbles de Sand).
- [x] **Mise en ligne de la 3.0** : drapeau `v3` activé par défaut (`?off=v3` le coupe), version 3.0 sur
  l'écran titre. Vérifié sans paramètre : une sauvegarde 2.x qui a fini la Cité ouvre le Puits, sans erreur.

### v3.1 — Retours de la 3.0 · *en ligne*
Version courte de corrections, après des parties sur la 3.0.

**Étapes (retours de l'utilisateur)**
1. [x] **Lunettes et visée de précision** : la visée (clic droit ou bouton de visée) ne fonctionne pas avec le fusil
   à rail du Spectre (Aiguille). Retour préliminaire, à reproduire puis corriger ; vérifier **toutes** les
   lunettes et visées : armes de départ et alternatives des quatre classes, armes secondaires, souris,
   tactile et manette.
   *Fait* : cause trouvée : la lunette de l'Aiguille restait un petit disque noir à 22 cm de l'œil, le corps
   du fusil masquait le bas de l'écran et on ne voyait jamais à travers. En visée, la vue passe désormais
   dans l'optique (cercle plein écran, fils, point rouge, arme masquée, grossissement ×3,5, HUD visible).
   Vérifié (Playwright, captures en visée) : les 12 armes (base et alternative des quatre classes, quatre
   secondaires) ont leur réticule au centre ; les mires holographiques fonctionnent ; le Juggernaut (mêlée)
   ne vise pas, comme prévu. Lunette testée à la souris et au bouton tactile ◎ (mobile), sortie au
   rechargement, au changement d'arme et à la mort ; 0 erreur. La manette passe par la même commande.
2. [x] **Personnalisation poussée des armes de classe** : des accessoires à monter sur chaque arme de classe
   (viseur, canon, poignée, crosse, chargeur…), chacun avec ses avantages et ses défauts (ex. un canon plus
   long inflige plus de dégâts mais ralentit la cadence). Chaque pièce change aussi l'arme visuellement
   (vue subjective, vestiaire, avatar vu par les autres). **Modèles visuels des pièces délégués à des agents
   Sonnet.**
   *Fait* : onglet « Armurerie » du hangar (Berceau ou menu), 21 pièces (`data/weaponMods.ts`) : viseur,
   canon, poignée, crosse, chargeur pour les armes à feu ; tête, manche, vérins pour la mêlée ; chacune avec
   avantages et défauts (dégâts, cadence, chargeur, rechargement, dispersion, recul, portée, grossissement,
   mise en visée, déplacement en visée). Achat en noyaux (450 à 1 600), une pièce sert à toute sa famille,
   montage par arme ; fiche comparée à l'arme d'origine et aperçu 3D pivotant. Modèles 3D (agent Sonnet,
   `game/weaponParts.ts`) sur les 8 armes de classe : canon long/court qui déplace la bouche, lunette qui
   donne la vue dans l'optique, chargeurs animés au rechargement, manche qui change l'allonge en mêlée.
   Deux défauts d'origine corrigés au passage : chargeur du Marteau-K qui flottait à côté de la carcasse,
   hampe du marteau Ruine qui ne rejoignait pas la tête. Vérifié : 114 captures en visée (mire à moins de
   2 px du centre pour chaque pièce et combinaisons), rechargements, armes sans pièce identiques à avant,
   achat et montage dans l'interface, effets appliqués en partie, mobile. Les avatars vus en coopération
   portent encore une arme générique : leurs vraies armes, pièces comprises, viennent avec l'étape 3.
3. [x] **Animation poussée du maniement des armes et des personnages** : voir les personnages manier leurs armes.
   En vue subjective, les mains de la Réplique sont visibles et manient l'arme (tir, recharge, changement
   d'arme…), et le recul se ressent davantage. Ces mouvements se voient aussi sur les avatars en coopération.
   *Fait* : mains et avant-bras sur chaque arme (pompe, poignée avant, poignée d'armurerie), recul à ressort
   plus marqué, rechargement main gauche, mêlée, lancer de capacité, inspection ; akimbo (deux armes miroir).
   Coop : gestes ajoutés au paquet d'état (`p[9..14]`, compatible avec un pair plus ancien), avatars qui
   tirent, rechargent, frappent et lancent. Atelier : section « Maniement » (inspecter, allié factice).
4. [x] **Révision du lore** : relire tout le lore (bible, codex, archives d'hôtes, échos, journaux, inscriptions,
   scènes, dialogues, cartons) pour ne laisser aucune incohérence. Rapporter chaque point suspect à
   l'utilisateur avec une proposition : le garder (une explication plausible existe, à rendre visible ou non)
   ou le corriger. Aucune correction sans son accord.
   *Rapport fait* (53 points : 15 incohérences franches, 17 points douteux, 9 questions ouvertes, 12 détails ;
   aucune coquille de nom propre). 14 corrections de texte proposées, 16 points à garder en rendant
   l'explication visible, 6 décisions structurantes (qui a fabriqué la Dérive, origine du signal, échelle
   de temps et matricules, déblocage des notes de Pell, pilotes Titan, continuité après les fins).
   **Corrections appliquées** (trois agents Sonnet, un par groupe de fichiers, puis relecture croisée) dans
   les archives d'hôtes, le codex, les inscriptions, le programme Titan, le labo, les vignettes, les échos, les
   journaux, les passages, les zones, la chronologie (entrées « L'organe », « La Corporation savait », « Le bien
   commun », personnages Sand, Mara Ilunga, le Chantre, l'Auditeur, jalon du Puits), les scènes, la finale,
   les répliques du Berceau et de Pell ; numéros des copies à partir de 0348, notes « — P. » après la séance
   3, mur des pertes (« Répliques perdues »), lore de DESIGN.md réécrit.
   **Décisions de l'utilisateur** :
   - A1 : l'Auditeur a bien façonné la Dérive ; il s'en sert pour explorer et se répliquer à travers la galaxie et la vie qu'il rencontre. Il n'est pas spécialement belliqueux mais curieux. Il ne devient agressif (via la Dérive) que quand il sait que les sujets infectés comprennent ce qui leur arrive et essaient de le tuer.
   - A9 : chaîne unique (battement de l'Auditeur → en-tête de la Dérive → berceuse copiée par les Bâtisseurs → chant décalé de Sand) ; deux phrases ajoutées.
   - A12 : décaler les numéros (copies du joueur à partir de 0348) ; garder « six ans » ; remplacer seulement « trois cycles ».
   - A13 : notes « — P. » visibles seulement après la séance 3 du labo.
   - A2 : les deux — la Dérive devient hostile quand les colons comprennent et tentent de la détruire (règle A1), et Sand fait taire l'appel de détresse pour lui-même (« S'ils venaient, ils me prendraient »).
   - A8 : changer les mots (Varn « maîtrisée » ; phase 3 « la part de l'Auditeur que Sand retenait tire sur ses liens »), mécanique inchangée.
   - B1 : les pilotes Titan ont été immobilisés par la Dérive et se sont entièrement désagrégés : les Répliques imprimées sont prévues pour se désagréger dans la nature (pas de recyclage). → à vérifier avec la réplique de Pell « la Dérive n'y entend rien ».
   - B10 : hors récit, assumé (le jeu continue comme avant la fin pour rejouer ; une phrase le dit à la fin) ; décision définitive à l'étape 6.
   - A3, A4, A6, A7, A10, A14, D12 (Réplique 47) : les 7 corrections de texte appliquées telles que proposées.
   - A5 : la colonie « n'émet plus depuis des mois » ; « La Corporation a longtemps cru parler à un homme ».
   - A11 : adopter (les Bâtisseurs murent la Dérive dedans pour que ce qui écoute n'entende rien de plus).
   - A15 : adopter (réplique de Pell « Normalement ça ne doit pas arriver. Ça arrive de plus en plus. »).
   - B2–B9, B13–B17 : toutes les précisions adoptées telles que proposées.
   - B11 : adopter (Mara du Puits = ce que l'Auditeur a gardé d'elle ; ligne de vie = câble descendu par le forage 7, coupé par Mara ; « automatisée » corrigé).
   - B12 : « l'un des deux est de votre espèce ».
   - Pell en armure (lien B1) : l'armure protège de l'infection mais pas d'une attaque ; à son âge, ses chances de survie en cas d'attaque seraient faibles. Réécrire sa réplique en ce sens (remplace « la Dérive n'y entend rien »).
   - C1, C3, C5, C6 : adoptés (cuves du Berceau issues de fouilles bâtisseuses étudiées par la Corporation ; la Corporation savait et a envoyé Sand comme sonde, NX-7 financé d'avance ; « le contrat » lie la Corporation aux gouvernements, loi sur les entités imprimées ; TH4-0 = caisson bâtisseur repeint).
   - C2 : un cycle = un jour standard (cohérent avec « six ans » gardé et « Cycle 4 120 » ≈ 11 ans de service).
   - C4 : l'Auditeur meurt avec Sand dans « Le bien commun » (trop liés).
   - C9 : l'autorité qui impose la Directive = le Conseil de la Charte (Charte des entités imprimées signée par les gouvernements) ; c'est lui que la fin secrète contactera.
   - D1–D4, D6, D8, D9, D11 : adoptés ; D5, D7, D10 : rien à faire ; C7, C8 : couverts.
5. [x] **Pell et l'armure Titan** : dès que la contamination du Berceau devient visible au-delà d'un certain stade
   (seuil à fixer, proposition : stade 2, quand le givre organique gagne les grilles), Pell revêt d'un coup
   une armure Titan complète (programme du Juggernaut) par-dessus une combinaison isolante. Quand les
   contre-mesures du laboratoire (branche Quarantaine) sont assez avancées, il retire peu à peu le blindage
   mais garde la couche isolante (proposition : une partie à Purge des conduits, une autre à Silence). Une
   fois toutes les contre-mesures achetées (Confinement total), il retire tout et reprend sa tenue
   d'origine. Répliques à écrire, relues avec la révision du lore de l'étape 4.
   *Fait* (`game/npc/pell.ts`, deux lignes dans `berceau.ts` et `game.ts`) : quatre états de tenue (origine,
   armure complète, sans jambières/épaulières/dos après Purge, sans casque/brassards/bottes après Silence),
   seuil au stade brut 2, retour à l'origine à Confinement total ; répliques de changement (Pell, Varn,
   Intendance) au réveil suivant. Vérifié : chaque état en plans large et serré, réveil et prologue avec
   l'armure, aucune erreur console. À relire avec la révision du lore (point B1 : les pilotes Titan).
6. [x] **Fin secrète : sauver Pell** : une troisième fin, cachée, qui permet de sauver Pell. Elle s'obtient en
   mettant en place une antenne pirate pour contacter les autorités qui régulent la Corporation, et leur
   révéler ses agissements avec la Dérive. Piste de départ retenue par l'utilisateur : la puce de Pell
   « sauvegarde — au cas où » (vue dans son tiroir à la fin « Le bien commun »). Détails et conditions
   d'accès à définir avec l'utilisateur au lancement de l'étape (cohérence à vérifier avec la révision du
   lore de l'étape 4).
   *Fait* (voir DESIGN.md, « La fin secrète ») : la puce de Pell se joue après la séance 3 du laboratoire ; trois
   pièces d'antenne en run (parabole en Colonie, bobine en Ruche avec embuscade, cristal en Cité), quatre
   fragments de la fréquence dans des inscriptions et des échos (Station, Colonie, Cité, Puits), mât monté au
   fil des pièces dans la coursive du Berceau, console à cinq cadrans (clavier, tactile, manette), troisième
   option à la finale (hôte ou vote en coopération), fin « La Charte » avec son prix (Sand reste sous garde,
   le Conseil « conserve »), entrées de chronique, deux succès, raccourcis de l'atelier de test. Testé
   (Playwright) : quête complète, fins existantes inchangées, finale en coopération (choix de l'hôte et vote à
   trois), ancienne sauvegarde, 0 erreur.
7. [x] **Doublage intégral** : toutes les répliques doublées (scènes, dialogues du Berceau, transmissions,
   hôtes, Sand et le Cortex, Intendance, échos, retours de mort…), une voix par personnage. À trancher au
   lancement : la source des voix (voix de synthèse générées à l'avance et livrées en fichiers audio, voix du
   navigateur, ou enregistrements), le volume du doublage (aucune clé d'API dans le code ; viser moins de
   20 Mo pour le jeu entier, soit des fichiers compressés et chargés à la demande), et les réglages (volume
   des voix, sous-titres conservés).
   *Décision* : voix de synthèse du navigateur, filtrée par personnage, dans la langue choisie (après l'étape 8).
   *Fait* (`core/voice.ts`) : profil de voix par personnage, scènes, transmissions et échos doublés, musique
   atténuée, options (activer, volume). Pas d'effet radio possible (la synthèse ne passe pas par Web Audio) ;
   qualité selon l'appareil. À écouter en jeu (atelier : « Essayer les voix »).
8. [x] **Localisation des textes** : rendre tous les textes traduisibles (interface, menus, HUD, codex, journaux,
   échos, inscriptions, scènes, cartons…) et choisir la langue dans les options. À trancher au lancement :
   les langues visées (proposition : anglais en premier), et le lien avec le doublage de l'étape 7 (voix en
   français seulement avec sous-titres traduits, ou doublage par langue).
   *Décision* : anglais, espagnol, allemand, italien et portugais, en plus du français.
   *Fait* : 2 811 textes par langue (en, es, de, it, pt-BR), glossaires dans `src/i18n/glossary/`, sélecteur
   dans les options et sur l'écran titre, langue du navigateur par défaut. Vérifié en jeu (titre, options,
   run, finale) dans chaque langue. L'atelier de test reste en français (outil de développement).
9. [x] **Amélioration du HUD** : contenu à préciser avec l'utilisateur au lancement (lisibilité, placement,
   informations affichées, adaptation mobile, cohérence avec les accessoires d'armes de l'étape 2).
   *Fait* (priorités : lisibilité, style, infos manquantes) : barres à traînée, alertes munitions, arcs de
   dégâts, marqueurs touche/crit/élimination ; visière et parasites liés à la contamination (option pour
   les couper) ; boussole d'objectifs, marqueurs d'élites, de butin et de coéquipiers ; deux jauges akimbo.
10. [x] **Mouvement plus fluide** : le déplacement paraît encore un peu rigide ; viser un mouvement plus coulé, dans
    l'esprit des FPS nerveux récents cités par l'utilisateur, **sans changer la vitesse de base** (jugée bonne).
    Pistes à valider au lancement : inertie et accélération plus douces, glissade qui conserve l'élan et
    s'enchaîne avec un saut, contrôle en l'air, escalade et franchissement des rebords (mantle), caméra qui
    accompagne (inclinaison, oscillation). À vérifier : équilibrage (bot), tyroliennes, tactile et manette,
    synchronisation en coopération.
    *Fait* (`game/player.ts`) : démarrage et arrêt progressifs, élan conservé et contrôle en l'air, glissade à
    frottement enchaînable avec un saut qui garde la vitesse, tolérances de saut, franchissement de rebord
    animé (0,3 s), roulis/balancement/tassement de caméra liés aux secousses ; vitesses de base inchangées.
    Mesures (Spectre, graine fixe) : slide-jump 14,7 → 10,1 avant, 15,5 constant après ; caisses franchies
    32/39 → 39/39 ; aucune chute sous le sol ; bot sans régression. Pas de pente dans le jeu : « la glissade
    se prolonge en pente » est remplacé par l'élan conservé à la réception.
11. [x] **Nouvelle classe : le Commando** : cinquième classe, armée de deux pistolets-mitrailleurs tenus en akimbo
    (une arme dans chaque main). À définir au lancement : capacité, arbre de compétences et spécialisations,
    arme alternative, tenue et carrure au vestiaire, place dans le lore (origine, codex), équilibrage par
    palier (bot), synchronisation en coopération. Liens : accessoires des deux armes (étape 2), maniement à
    deux mains visible en vue subjective et sur l'avatar (étape 3), HUD des deux chargeurs (étape 9).
    *Fait (logique ; le rendu des deux armes est fait par l'agent viewmodel/avatar)* : voir DESIGN.md, section
    Classes. Jumeaux Rafale-2 (smg, akimbo, tir alterné), clic droit = tir croisé (pas de visée), capacité
    Surrégime, spés Acrobate / Tempête (36 nœuds), armurerie sans viseur, tenue, succès. Bot station:10 :
    boss en 84 s (Sentinelle 168 s), colonie:10 : 104-111 s (Sentinelle 87 s, Spectre 82 s).
12. [x] **Musique bien plus dynamique** : des musiques qui réagissent davantage à l'action. Pistes à valider au
    lancement : couches qui entrent et sortent selon l'intensité du combat (nombre d'ennemis, PV, élites),
    montées et transitions calées sur la mesure, thèmes propres aux boss et à leurs phases, accents sur
    l'onde du signal au Puits, tempo plus soutenu en combat, tout en gardant le choix des pistes en pause.
    *Fait* : 5 niveaux (calme, tension, combat, intense, boss ×3 phases) en couches, changements sur la mesure,
    risers, stingers (mort de boss, fin de vague, mort), filtre et battement de cœur à PV bas, variations
    toutes les 4/8 mesures, caractère par zone. Atelier : forcer un niveau, état musical. À juger à l'oreille.
13. [x] **Moteur de son : plus de coupures** : l'utilisateur a constaté des **pertes totales du son** pendant
    certains affrontements. État actuel : tous les sons sont synthétisés à la volée (Web Audio), chaque tir
    crée ses propres nœuds, puis tout (bruitages et musique) passe par un seul gain maître et un compresseur ;
    seule une limite de répétition par type de son existe, sans plafond global. Pistes à vérifier en premier :
    une valeur invalide (NaN) transmise à un son spatialisé, qui rend muette toute la chaîne de sortie jusqu'au
    rechargement ; la saturation du moteur audio quand des dizaines de sons partent en même temps ; un
    contexte audio suspendu. Correctifs envisagés : **canaux séparés** (armes, ennemis, impacts, voix,
    musique, interface) avec chacun son volume, son plafond de voix simultanées et une priorité (les sons
    lointains ou répétés cèdent la place), garde-fous sur les positions, et surveillance qui relance le son
    s'il se coupe. Constaté par l'utilisateur **pendant le combat contre Sand** (finale du Puits : câbles,
    piratage, signal accéléré, câbles de l'Auditeur) : reproduire d'abord là avec l'atelier de test (Puits,
    étage 25, phases 1 à 3), puis sur d'autres combats chargés.
    *Fait* : bus par catégorie, plafonds de voix et priorités, garde-fous contre les valeurs non finies,
    surveillance et relance de la sortie, musique sans rattrapage après un blocage. Mesures : contre Sand,
    300 → 73 à 89 sources audio actives au plus ; blocage de 10 s : 144 → 21 ; 1 200 sons en rafale tenus à
    40 voix ; contexte suspendu, fermé ou NaN injecté : le son revient en moins de 2 s. Cause la plus
    probable : saturation du moteur audio par des salves de sons et de notes de musique (l'hypothèse du NaN
    qui verrouille le compresseur n'a pas pu être reproduite dans Chromium). Coupure réelle non reproduite :
    à confirmer en jeu par l'utilisateur.

**Points relevés pendant l'étape 6**
- [ ] Sand : 223 s de combat pour la Sentinelle (cible 70–230 s pour la finale, 45–150 s ailleurs) : à revoir
  selon le ressenti en jeu.
- [ ] Étage 4 du Puits : le Spectre encaisse ~1,6× sa réserve (PV + bouclier) ; il passe, mais de justesse.
- [ ] Mesurer l'Auditeur avec la Sentinelle (non mesuré à l'étape 6).
- [ ] Fluidité du Puits sur mobile (si besoin, reprendre E3 : pools d'ennemis et d'objets).
- [x] **Atelier de test** (`?test`) : sauvegarde séparée, panneau F9 / 🧪 pour lancer n'importe quelle zone et
  n'importe quel étage équipé comme au palier, avancer l'histoire, jouer une scène, et en partie :
  invincible, dégâts ×10/×100, vitesse ×2/×4, téléportations, PV du boss, onde du signal, Sand à terre.
  Testé (Playwright) : Puits 25 équipé (niv. 180, 25 artefacts, 24 implants), Sand en phase 3 puis à terre,
  Cité 12 en Juggernaut, scène « Le bien commun », vraie sauvegarde intacte, panneau sur mobile, 0 erreur.

### v3.2 — Voix intégrées et Berceau · *en ligne*
- [x] **Doublage intégré** (Options › Doublage, mode « intégré » par défaut, « navigateur » en secours) :
  eSpeak (meSpeak dans un worker) pour toutes les répliques, sans téléchargement ; voix HD facultatives à
  télécharger par langue : Piper (fr_FR-upmc, de/es/it/pt/en) et Kokoro (en, fr ff_siwis), mises en cache
  dans le navigateur. Écran Casting : moteur, voix, locuteur, hauteur, débit, effets (radio, métal, robot,
  écho, réverbération, graves) par personnage, mélange de voix Kokoro, export/import.
  Voix HD vérifiées par la session dédiée (transcription Whisper) ; ici, eSpeak et Casting testés, 0 erreur.
- [x] **Armurerie du Berceau** : nouvelle salle (accès depuis la coursive) avec le râtelier des armes de
  classe telles qu'équipées ; le poste ouvre l'onglet Armurerie du hangar.
- [x] **Vitres du Berceau** : plus de murs « transparents » vus à travers les vitres (vitres posées seulement
  sur un mur extérieur plein, passe de scellement de la profondeur).

### v3.2.1 — Retours sur les voix HD · *en ligne*
Retours de l'utilisateur : les voix HD fonctionnent, mais « il y a un freeze avant chaque voix HD » et elles
« manquent de jeu d'acteur, c'est très linéaire ».
- [x] **Plus de gel** : Piper, Kokoro et le phonétiseur tournent dans un worker (file à priorités). Vérifié avec un
  modèle factice lourd (2,6 s de calcul par réplique) : aucun gel (écart entre images inchangé, ≈ 66 ms sous
  Chromium sans GPU) ; une réplique urgente passe devant les répliques préparées (1,3 s au lieu de 5,6 s).
- [x] **Préparation à l'avance** : scène entière dès son lancement ; échos posés et transmissions de l'hôte dès le
  chargement de l'étage.
- [x] **Jeu d'acteur** : direction par phrase (ponctuation, déclinaison, contexte, variation), silences, intensité
  par personnage et curseur « Jeu d'acteur » dans le casting.
- [x] Vérifié avec les vrais modèles (session dédiée) : plus de gel (Piper 1,4 s → 0, Kokoro 13,7 s → 0), découpage sans perte d'intelligibilité (whisper), pauses et intensité corrigées. Rendu à confirmer à l'oreille.

### v3.2.2 — Chara-design des deux derniers hôtes · *en ligne*
Demande de l'utilisateur : rendre plus stylisés l'Auditeur et Sand. Captures de l'existant (deux masses de
blobs violet sombre, sans silhouette ni point focal), propositions, choix « oreille-cathédrale » et
« marionnettiste sur son trône ».
- [x] Socle commun : palette limitée, grandes formes, contour encré, lueurs qui respirent.
- [x] L'Auditeur : pavillon d'écoute géant, tympan lumineux au fond (point faible), coquille enroulée.
- [x] Sand : torse humain agrandi et flottant, halo qui tourne, couronne NX-7 lisible, bras-câbles.
- [x] Zones de touche ajustées (tympan de l'Auditeur, tête de Sand à 6,7 m) ; corps vaincu de Sand éteint.
- [x] Couleur par phase pour Sand (v3.2.5, *en ligne*) : violet-blanc, magenta sous 66 % de PV, rouge et halo chauffé à blanc
  sous 33 % ; fondu d'environ une seconde ; son corps vaincu garde le rouge, presque éteint.

### v3.2.3 — Chara-design de tous les hôtes · *en ligne*
Demande de l'utilisateur : analyser les 25 boss comme l'Auditeur et Sand. Planches par zone (4 angles + arène) :
beaucoup disparaissaient dans leur arène (corps noirs, une seule lueur).
- [x] Socle commun de lisibilité sur tous les hôtes (contour, lueur qui respire, relève, métal plafonné).
- [x] Neuf refontes : Varga, le Quart de nuit, Sato, les Jumeaux Reyes, la Matrone, Moretti, le Maître-Maçon,
  l'Écoute, Mara Ilunga.
- [x] Retour de l'utilisateur : Okafor ne tient pas dans son arène → plafond de l'arène relevé à 10,5 m dans les
  zones couvertes (station, Ruche), pour tous les boss.
- [x] Retouches (v3.2.4, *en ligne*) : IRIS, Okafor, ARCHIVE, la Moissonneuse, la Foreuse-Mère, le Relais Phare, la Voix,
  la Brèche, R-0001, le Chantre (détail dans DESIGN.md, « Chara-design »).

### v3.3 — Netteté du rendu et recul des armes · *prête, pas encore en ligne*
Demandes de l'utilisateur : « la résolution interne du jeu semble trop basse et change beaucoup trop le rendu des
objets en fonction de l'angle et de la distance » ; « un recul vers l'arrière plutôt que de faire monter le canon »,
avec un ressenti différent selon le calibre.
- [x] Silhouettes stables : plus de sommets calés sur une grille (option), anticrénelage ×4, texels lissés sur leurs
  bords, résolution relevée, tramage plus fin.
- [x] Qualité adaptative sans va-et-vient.
- [x] Ennemis reconnaissables à 35 m (relève de leurs couleurs dans l'ombre, option).
- [x] Recul axial, propre à chaque arme (onze ressentis).
- [ ] À mesurer sur un vrai GPU : coût de l'anticrénelage ×4 (tests faits en rendu logiciel).
- [ ] À confirmer en jeu : ressenti du recul de chaque arme.

---

## 3. Décisions déjà prises
- Titre : **NÉANT//PROTOCOLE**.
- Mort (ou abandon) → retour direct à la sélection personnage/zone, avec rapport de run.
- **Extraction** : après chaque boss (étages 5, 10, 15…), l'écran de fin d'étage propose de
  s'extraire. La run se termine avec un bonus d'XP de +30 %, +10 % par boss supplémentaire
  battu dans la run (max +80 %). Marquée ⇪ dans le classement.
  L'XP de la run est convertie en niveaux, donc en points de compétence, pour la classe jouée
  (100 % à la mort, 85 % en cas d'abandon).
- Après l'étage 10, les étages continuent à l'infini : plus grands (jusqu'à 80×80 cases,
  24 salles), plus d'élites, PV +7 % et dégâts +4 % par étage (cumulatifs), boss tous les 5 étages.
