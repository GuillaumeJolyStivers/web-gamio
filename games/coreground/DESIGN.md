# Coreground — cahier des charges

Décisions prises avec l'utilisateur le 19/12/2026. Elles priment sur les choix par défaut.

## Pitch

Jeu de street-racing en **monde ouvert** dans une ville fictive découpée en quartiers.
On y conduit des voitures entièrement customisables, avec la direction artistique des
jeux PS2 / Xbox / Dreamcast / GameCube revisitée façon **remaster moderne**.

## Décisions

| Sujet | Choix |
|---|---|
| Nom | **Coreground** (slug `coreground`) |
| Monde | Ville fictive en **plusieurs quartiers** aux ambiances distinctes (par ex. centre-ville néon, port, zone industrielle, route de montagne) |
| Conduite | **Arcade glisse** : drift facile, nitro, forte sensation de vitesse |
| Customisation | **Tout** : visuel carrosserie (peinture, kits, ailerons, jantes, néons, vitres), **vinyles et stickers** avec éditeur simple, **performances** (moteur, turbo, nitro, suspension, pneus, boîte) et **réglages fins** (hauteur, carrossage, rapports, freinage) |
| Modes | Courses de rue (circuit, sprint), drift et défis (radars, sauts), **police et poursuites**, **carrière** (réputation, argent, rivaux, boss de quartier) |
| Voitures | Fictives, aucune marque réelle. Inspirées des années **60, 70, 80, 90, 2000 et 2010**, plus des **revisites néo-rétro** |
| Contrôles | **Clavier**, **manette** (API Gamepad, gâchettes analogiques) et **mobile tactile** |
| Rendu | **Remaster moderne** : formes low-poly et textures de l'époque, mais éclairage PBR, ombres dynamiques, reflets, bloom, flou de vitesse. Préréglages de qualité (le mobile doit rester jouable) |
| Audio | **Musique générée** en direct (WebAudio, électro / breakbeat) et sons synthétisés (moteur selon le régime, crissements, nitro, sirènes). Aucun fichier audio lourd |
| Multijoueur | Solo d'abord, mais **architecture prête pour du multijoueur en ligne plus tard** (pair-à-pair WebRTC) : simulation déterministe et séparée du rendu, état des voitures sérialisable |

## Version 1 (premier jouable)

- **Un quartier complet** explorable.
- 3 ou 4 voitures d'époques différentes.
- Garage : peinture, jantes, quelques kits, néons, et les principales améliorations de performances.
- Quelques courses (circuit et sprint) et épreuves de drift.
- Sauvegarde locale (`localStorage`, préfixe `web-gamio:coreground:`).

Ensuite, dans cet ordre conseillé : autres quartiers, vinyles et éditeur, réglages fins,
police et poursuites, carrière, puis multijoueur.

## Technique

- Tier 3 : **Three.js + Vite + TypeScript**, en partant du gabarit
  `.claude/skills/game-forge/modules/threejs-gameplay-systems/assets/threejs-vite-game/`.
  Dans `game.json`, passer `build` à `"vite"` (`base: './'`).
- Modules `game-forge` utiles : `threejs-game-director`, `threejs-gameplay-systems`,
  `threejs-aaa-graphics-builder`, `camera-systems`, `game-feel`, `procedural-gen`
  (génération de la ville), `game-ai` (pilotes, police), `save-systems`,
  `performance-optimization`, `threejs-qa-release`.
- Budget : moins de 20 Mo pour le jeu. Voitures et ville modélisées en code
  (géométries procédurales), sans gros fichiers.

## Originalité

Aucune reprise de jeux existants : ni noms, ni voitures sous licence, ni villes, ni
interfaces, ni musiques reconnaissables. Coreground s'inspire d'une **époque**, pas d'un jeu.

## Direction graphique (précisée le 19/12/2026)

L'utilisateur a refusé le rendu low-poly à facettes. Cible : **modèles « type PS2 »**,
lisses et détaillés (carrosseries arrondies d'environ 15 000 triangles, détails peints
dans les textures comme à l'époque : vitres, joints, calandres, façades), avec un
éclairage moderne : reflets de chaussée mouillée, halos (bloom), cônes de lumière.
Les carrosseries sont générées par `src/render/car/` à partir d'un jeu de paramètres
(`design.ts`) : chaque voiture fictive sera un nouveau jeu de paramètres.

**Validé par l'utilisateur : tout le reste du jeu (quartiers, voitures, garage, interfaces)
se fait dans ce style.**

## Avancement de la version 1

Choix validés le 19/12/2026 : premier quartier = **centre-ville néon** (de nuit permanente
jusqu'au 22/12/2026, cycle jour / nuit depuis),
avec un **trafic civil léger** (piétons et police plus tard). Depuis l'étape 7,
`index.html` est le jeu (l'ancienne page d'attente et `play.html` ont été retirés).

**Version 1 terminée le 19/12/2026** (étapes 1 à 7).

1. [x] **Socle technique** : Vite + TypeScript, simulation à pas fixe (60 Hz) séparée du
   rendu, entrées clavier / manette / tactile, caméra de poursuite, compteur. Parking d'essai.
2. [x] **Conduite arcade** : glisse pilotée par angle (frein à main ou coup de frein en
   virage, contre-braquage pour sortir), nitro rechargée en glissant, chaînes de glisse
   avec multiplicateur (record local), fumée, traces de gomme, étincelles, flammes,
   flou de vitesse, sons synthétisés (moteur, pneus, vent, nitro, chocs), bouton son.
3. [x] **Le quartier** : centre-ville généré par graine (`CITY_SEED`). **Tracé courbe, pas de
   quadrillage** (demande de l'utilisateur : peu d'angles droits, seulement aux carrefours) :
   Boulevard des Néons en anneau, rond-point central à fontaine, Grande Avenue et Rue de la
   Gare sinueuses, rues de liaison en T, aire de glisse circulaire. ~550 immeubles alignés sur
   les rues, devantures et enseignes fictives, feux tricolores, lampadaires, arbres. La zone
   roulable est l'union des rubans de route et des carrefours. Remise en piste sur la route
   la plus proche, mini-carte. Trafic civil léger ajouté à l'étape 5.
   **Relief et élévations** (demande de l'utilisateur) : collines (jusqu'à ~19 m), Voie Express
   sur viaduc à 9 m (passages supérieurs au-dessus des avenues et du rond-point), Montée du
   Belvédère, Allée des Arcades, Rue des Docks, bosses de saut. La simulation gère l'altitude
   (suivi de chaussée, sauts, réception) et ne tient compte que des chaussées du même niveau.
4. [x] **4 voitures fictives** (même générateur de carrosserie, styles et conduites différents) :
   Bastion 68 (muscle car années 60 : couple, poupe joueuse, phares ronds, chromes), Pulse 84
   (petite sportive années 80 : agile, phares escamotables), Sora R9 (coupé années 90 :
   équilibré, grand aileron), Lumen S (néo-rétro : la plus rapide, bandeaux LED). Choix sur
   l'écran titre (clavier, manette, tactile), mémorisé. **Qualité graphique** Bas / Moyen /
   Haut (ombres, bloom, reflets, résolution), mémorisée ; Moyen par défaut sur mobile.
5. [x] **Épreuves, pilotes IA et trafic** : 6 épreuves lancées depuis un menu ou depuis
   des colonnes de lumière en ville (s'arrêter dedans) :
   - circuits *Anneau des Néons* (2 tours du boulevard) et *Tour du Centre* (2 tours) ;
   - sprints *Voie Express* (par le viaduc) et *Descente du Belvédère* ;
   - glisse *Aire de glisse* (60 s) et *Lacets des Théâtres* (tracé à finir en 42 s).
   Tracés construits en enchaînant les routes par leurs carrefours (`route.ts`), grille de
   départ (joueur en dernière position), compte à rebours, portique départ / arrivée,
   bornes tous les 150 m, place, tour, chrono, « mauvais sens », résultats avec médaille
   (or / argent / bronze) et records locaux (`web-gamio:coreground:events`).
   Pilotes IA (`ai.ts`) : même physique et mêmes entrées que le joueur, poursuite d'un point
   du tracé, vitesse limitée par les virages à venir, choix de file pour doubler (voitures
   lentes ou venant en face), élastique léger, nitro en ligne droite, remise en piste
   s'ils restent bloqués. Trafic civil (`traffic.ts`) : 18 voitures sur leur file de
   droite, choix aux carrefours, ralentissent derrière un obstacle, le contournent après
   2 s, s'arrêtent un moment après un choc. Collisions entre voitures (3 cercles par
   caisse). Tout reste déterministe, générateur aléatoire compris (état dans les
   instantanés) : vérifié par deux parties identiques et par une reprise d'instantané.
   Médailles de glisse à recalibrer après des parties réelles.
6. [x] **Garage, économie, sauvegarde** :
   - **Atelier en 3D** (`render/garage.ts`), construit sous la ville et affiché à sa place :
     béton ciré, bardage, rideau métallique, enseigne néon, servantes, pneus, pont
     élévateur, voiture sur plateau tournant. Glisser pour tourner autour. L'image est
     recentrée sur la zone libre à côté du panneau (sur le côté ou en bas sur mobile).
   - **Voitures** : la Sora R9 est offerte, puis Pulse 84 (9 000 cr), Bastion 68
     (15 000 cr) et Lumen S (26 000 cr).
   - **Performances** (`sim/upgrades.ts`) : moteur, transmission, pneus et châssis,
     nitro, 3 niveaux chacun (1 500 / 3 500 / 7 000 cr). Elles modifient la fiche technique
     de façon déterministe, et les adversaires reçoivent les mêmes niveaux que le joueur.
   - **Apparence** : peinture (14 teintes), jantes (6), aileron (aucun, becquet, grand),
     écope de capot, néons sous caisse (6 couleurs, halo au sol).
   - **Crédits** : gains selon la médaille (100 / 60 / 40 % d'un barème par épreuve,
     15 % pour une simple participation) et 1 cr pour 10 points de glisse en balade libre.
     3 000 cr au départ.
   - **Sauvegarde** : une clé unique `web-gamio:coreground:save`, versionnée et nettoyée à
     la lecture. Elle reprend la première fois les anciennes clés du prototype (record de
     chaîne, épreuves). Bouton « Effacer la sauvegarde » dans la pause.
7. [x] **Musique, menus, finitions** :
   - **Radio Coreground** (`audio/music.ts`) : 6 morceaux originaux composés en direct par un
     générateur à graine, en trois styles : synthé nocturne, breakbeat, deep house.
     Batterie, basse, nappes, arpèges et accords sont tous synthétisés (WebAudio), avec
     écho et réverbération. Chaque morceau a une structure (intro, couplet, break,
     refrain) sur 64 mesures, puis passe au suivant.
   - L'intensité suit le jeu : nappes au menu, rythmique en balade, tout pendant une épreuve.
   - Le titre s'affiche à chaque morceau ; touche N pour passer au suivant.
   - Le son démarre à la première interaction ; M coupe tout.
   - **Menu Réglages** (écran titre et pause) : musique activée ou coupée, volumes de la
     musique et des effets (`web-gamio:coreground:audio`), morceau suivant, qualité
     graphique, aide aux commandes, effacement de la sauvegarde.
   - **Menus à la manette** : croix ou stick pour se déplacer, A pour valider, B pour revenir.
     Au clavier, les flèches haut et bas font de même.
   - **Écran de chargement** pendant la construction de la ville.
   - `index.html` devient le jeu, vignette refaite à partir d'une course,
     description mise à jour dans `game.json`.

### À faire ensuite (demandes de l'utilisateur, hors version 1 sauf mention)

- [x] **Cycle jour / nuit** (demandé le 19/12/2026, fait le 22/12/2026) : `render/dayCycle.ts`
  interpole des ambiances clés selon l'heure (nuit, aube, matin, midi, après-midi, heure dorée,
  crépuscule) et pilote ciel, soleil, lune, étoiles, nuages, brume, ombres, reflets, halo,
  lampadaires, fenêtres, enseignes et phares. Une journée dure environ 12 minutes (4 de jour,
  3 d'aube et de soir, 5 de nuit). Purement visuel : la simulation n'en dépend pas. Heure
  affichée, réglage Cycle / Jour / Soir / Nuit (`web-gamio:coreground:time`). L'atelier garde
  son éclairage au néon.

## Architecture

- `src/sim/` : simulation pure (ni Three.js ni DOM). Entrées quantifiées par tick
  (`InputFrame`, 4 octets), état sérialisable (`Simulation.snapshot()/restore()`),
  trigonométrie maison (`dmath.ts`) pour un résultat identique sur tous les navigateurs.
- `src/render/` : Three.js, lit l'état et interpole entre deux ticks. Voitures IA en pleine
  définition (sans projecteur réel), trafic en modèles légers (`trafficView.ts`), repères
  d'épreuve (`eventMarkers.ts`).
- **Sol d'un seul tenant** (`render/ground.ts`, corrigé le 22/12/2026) : rues, carrefours et
  aires épousent `city.terrain`, en rendu comme en physique (aucune marche). Trottoirs et
  bordures sont découpés sur le contour de la zone roulable (`groundDist`), celle qui retient
  les voitures. Seuls les rampes et le viaduc ont leur propre altitude (`LaneSegment.follow`
  faux), avec un pied à plat tant qu'ils chevauchent le boulevard. En plein saut, la voiture
  reste au-dessus de la route ; en dernier recours elle est remise en piste.
- `src/input/`, `src/ui/` : clavier, manette, tactile, écrans.
- `src/game/profile.ts` : profil du joueur (crédits, voitures, records), prix et barèmes.
- `src/net/` : interface `Transport` (vide en solo, WebRTC plus tard).
