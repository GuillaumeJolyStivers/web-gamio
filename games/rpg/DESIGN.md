# RPG 2D — document de cadrage (V1)

Titre de travail : **Les Lanternes de Brumeterre** (à confirmer ; le dossier `games/rpg/`
pourra être renommé ensuite).

## Pitch

Sur un archipel noyé de brume où les esprits se sont éteints, quatre compagnons
rallument les grandes Lanternes pour empêcher la Brume Muette d'effacer le monde.
C'est un RPG au tour par tour en vue de dessus, au ton poétique avec une pointe d'humour.

## Décisions de cadrage

| Sujet | Choix |
|---|---|
| Univers / ton | Fantasy douce-étrange : archipel brumeux, esprits, lanternes. Poétique, avec de l'humour |
| Combat | Tour par tour classique, écran de combat séparé, **groupe de 4**, **tours par rounds** (phase héros, puis phase ennemis) |
| Rencontres | Ennemis **visibles** sur la carte. Les toucher lance le combat, et les surprendre de dos donne un round d'avance |
| Vue / monde | Vue de dessus, **monde ouvert** continu avec villages et **donjons fixes** faits main |
| Progression | Niveaux (XP) + **classes** + équipement + compétences actives + **passifs** |
| Histoire | Trame principale en 3 actes, PNJ aux dialogues courts, 6 à 10 quêtes secondaires, choix de dialogue légers |
| Durée V1 | 45 min à 1 h 30 |
| Graphismes | Pixel art **généré en code**, esthétique 2D « 32 bits » (style Saturn) : **tuiles 32 px**, palettes riches, dégradés, tramage, ombres, parallaxe, lumières additives. Sprites de combat plus grands (64 à 96 px) |
| Audio | Synthé chiptune WebAudio (musique + bruitages), coupé par défaut. **Lecteur MIDI** : `.mid` dans `music/` associés aux zones via `music/tracks.json`, et import local depuis le menu Options (stocké en IndexedDB) |
| Contrôles | Clavier, tactile (croix virtuelle + boutons A/B, menus tapables) et manette (Gamepad API) |
| Stack | Canvas 2D pur + TypeScript via Vite (`base: './'`), `tier: 1`, `build: "vite"` |

## Le groupe (classes originales)

Les quatre héros sont recrutés pendant l'acte 1. Chaque classe a 6 compétences actives
et 4 passifs, débloqués par niveau et par points.

- **Veilleur** : tank. Il protège ses alliés, provoque les ennemis et contre-attaque.
- **Lame-Vent** : dégâts physiques rapides, coups critiques et saignement.
- **Tisseuse de Lueur** : soins, boucliers et retrait des altérations.
- **Chante-Brume** : magie élémentaire (braise, givre, foudre, brume) et zones.

Les ressources sont les PV, plus des **Lueurs** (mana) partagées par classe. L'équipement
comprend une arme, une armure et deux talismans. Les passifs sont des bonus permanents
qu'on équipe dans des emplacements limités, débloqués par niveau. Les faiblesses
élémentaires et les altérations (brûlure, gel, sommeil, poison) sont lisibles à l'écran.

## Boucle de jeu

Explorer le monde → parler aux PNJ et prendre des quêtes → affronter les ennemis visibles
→ gagner de l'XP, de l'or et du butin → s'équiper au village → entrer dans un donjon fixe
(énigme légère, mini-boss, boss) → rallumer une Lanterne, ce qui ouvre la région suivante.

- **Victoire** : vaincre le boss final et rallumer la dernière Lanterne.
- **Défaite** : groupe entier KO → écran game over, puis « Reprendre » à la dernière sauvegarde.

## Contenu V1

- 1 grande région ouverte (plaines, forêt, marais, côte), 2 villages et 1 hameau.
- 3 donjons fixes (Grotte des Échos, Tour Engloutie, Sanctuaire Muet) et un boss final.
- Environ 15 types d'ennemis plus 3 boss, 30 objets d'équipement et 10 consommables.

## Qualité / conventions du dépôt

- Écran titre, pause (Échap/P), game over, lien « ← Jeux » vers `../../`.
- Sauvegarde : 3 emplacements plus une sauvegarde auto (aux points de lanterne et aux
  changements de zone), sous `web-gamio:rpg:*`. Le meilleur score est remplacé par
  le meilleur temps de fin et le niveau max atteint.
- Game feel : hit-stop, secousses, nombres de dégâts, flash, transitions de combat.

## Plan de la version 1

1. ✅ **Socle** : projet Vite/TS, boucle à pas fixe, gestion des états (titre, monde,
   combat, menu, pause, game over), entrées unifiées clavier/tactile/manette,
   mise à l'échelle entière responsive, `game.json` et lien retour.
2. ✅ **Moteur graphique en code** : générateur de sprites et tuiles 32 px (palettes,
   tramage, ombrage), autotiling, caméra avec zone morte, couches et parallaxe, lumières.
3. ✅ **Monde** : format de carte (données TS), collisions, transitions entre zones,
   PNJ, système de dialogue avec portraits et choix.
4. ✅ **Combat** : écran de combat par rounds, actions (attaque, compétence, objet,
   défense, fuite), IA ennemie simple, éléments, altérations, récompenses.
5. ✅ **Progression** : 4 classes, XP/niveaux, arbre de compétences, passifs, inventaire,
   équipement, boutiques.
6. ✅ **Sauvegardes** : emplacements, sauvegarde auto, reprise après game over.
7. ✅ **Audio** : synthé chiptune et bruitages, lecteur MIDI (parseur `.mid` maison),
   `tracks.json`, import depuis les options, mute.
8. ✅ **Contenu** : la région, les villages, les 3 donjons, les boss, la trame et les quêtes,
   avec équilibrage.
9. ✅ **Finition et QA** : juice, menus tactiles, tests Playwright (bureau et 390×844),
   zéro erreur console, `thumb.png`, poids < 20 Mo.

Chaque étape sera commitée et poussée sur `claude/game-rpg`, avec un jeu jouable dès
l'étape 4 (vertical slice : un village, une zone et un combat).

## Contrôles (socle)

| Action | Clavier | Manette | Tactile |
|---|---|---|---|
| Se déplacer | Flèches / WASD (ZQSD en AZERTY) | Croix, stick gauche | Stick virtuel |
| Valider / parler | Entrée, Espace, J | A | Bouton A, toucher un menu |
| Retour | Retour arrière, K, Maj | B | Bouton B |
| Pause | Échap, P | Start / Select | Bouton II |
| Menu du groupe | Tab, M, I | X / Y | Bouton ≡ |
| Son | N, bouton 🔇 | — | Bouton 🔇 |

Test : `npm run build && npx vite preview --port 4173`, puis
`node tests/smoke.mjs http://localhost:4173/jeu/ <dossier-captures>`.

Organisation provisoire : `index.html` = page d'attente du portail, `jeu/` = prototype.
Quand le jeu sera jouable, il reprendra la racine (demande de la session principale).
Débogage : `?debug` (FPS, coordonnées ; Valider en maintenant Retour = game over ; T = ambiance jour/crépuscule/nuit).
Cartes extérieures : `python3 tools/gen-maps.py` régénère `src/world/maps/*-rows.ts`.
Parcours (dialogues, maisons, zones) : `node tests/world.mjs http://localhost:4173/jeu/ <dossier>`.

## Contenu technique (étape 3)

- Zones : `src/world/maps/` (registre `index.ts`). Légende des lettres dans `src/world/map.ts`.
  Sorties = rectangles + direction de marche ; arrivées nommées (`start`, `entry`, `door:A`…).
- Dialogues : `src/data/dialogues.ts` (nœuds, choix, conditions et drapeaux), personnages
  parlants et voix : `src/data/speakers.ts`, portraits générés : `src/gfx/portraits.ts`.
- PNJ : `src/world/npc.ts` (immobile ou promeneur).

## Combat (étape 4)

- Moteur sans affichage : `src/battle/engine.ts` (rounds : héros par vitesse, puis ennemis ;
  dégâts, éléments, faiblesses/résistances, critiques, esquive, altérations, IA pondérée).
- Données : `src/data/skills.ts` (compétences, altérations, objets), `src/data/enemies.ts`
  (bestiaire), `src/game/party.ts` (classes, statistiques, niveaux).
- Écran : `src/states/battle.ts` (paysage : formation de côté ; portrait : héros de dos).
- Ennemis visibles : `src/world/foe.ts`. Surprise si on les touche de dos sans être vu,
  embuscade s'ils nous rattrapent alors qu'on leur tourne le dos. Repos : la grande Lanterne.
- Équilibrage vérifié par simulation (300 combats par groupe) : combats courants en ~3 rounds,
  Gardien moussu au niveau 3 ≈ 50 % de victoires en attaque simple, ~100 % en jouant bien.
- Test : `node tests/battle.mjs http://localhost:4173/jeu/ <dossier>`.

## Progression (étape 5)

- Arbres de compétences (`src/data/trees.ts`) : 10 nœuds par classe sur une grille 3×4
  (compétences, passifs, bonus de statistiques), 1 point par niveau, prérequis et niveau minimal.
- Passifs (`src/data/passives.ts`) : 1 emplacement, 2 au niveau 4, 3 au niveau 8.
- Équipement (`src/data/equipment.ts`) : arme propre à la classe, armure, 2 talismans ;
  effets : élément d'arme, saignement, immunités, bonus de soin.
- Boutiques (`src/data/shops.ts`) : l'Échoppe de la Mèche (maison au toit vert, Maître Tobiel)
  et la besace d'Orrin (pièces rares après la victoire sur le Gardien).
- Menu du groupe : Tab / M / I, bouton Y de la manette ou ≡ sur mobile (`src/states/partymenu.ts`).
- Test : `node tests/progression.mjs http://localhost:4173/jeu/ <dossier>`.

## Sauvegardes (étape 6)

- `src/game/save.ts` : 3 emplacements + sauvegarde auto, clés `web-gamio:rpg:save:<1|2|3|auto>`,
  format JSON versionné (`v`), validation au chargement (identifiants inconnus ignorés, bornes).
- Sauvegarde auto : changement de zone, repos à la Lanterne, victoire sur un boss, onglet masqué.
- Sauvegarde manuelle : menu du groupe ou menu pause. Export/import en fichier `.json`.
- Titre : « Continuer » (la plus récente) et « Charger ». Game over : reprise de la dernière sauvegarde.
- Record local : plus haut niveau atteint (`web-gamio:rpg:best`), et meilleur temps une fois le jeu fini.
- Test : `node tests/save.mjs http://localhost:4173/jeu/ <dossier>`.

## Audio (étape 7)

- Synthé chiptune `src/audio/synth.ts` : carrés 12,5/25/50 %, triangle, bruit, cloche, nappe,
  ADSR, vibrato, écho ; un synthé par morceau pour des fondus enchaînés propres.
- Compositions originales `src/audio/songs.ts` (notation compacte décrite dans `sequence.ts`) :
  titre, village (valse), lisière, intérieur, combat, boss, victoire, game over.
- Lecteur MIDI maison `src/audio/midi.ts` (formats 0/1, tempo, statut courant, canal 10 =
  batterie, marqueurs `loopStart`/`loopEnd`) et export `.mid`.
- Priorité des sources : `.mid` importé (Options → Musiques, IndexedDB) > `music/tracks.json`
  (fichiers dans `public/music/`) > composition intégrée.
- Test : `node tests/audio.mjs http://localhost:4173/jeu/ <fichier.mid> <dossier>`
  (rendu hors-ligne de chaque morceau : niveau, crêtes, absence de silence ; import/export).

## Contenu (étape 8)

**Trame.** Bram commence seul. Odon le scribe donne la quête des trois Lanternes ; Sarn et
Ilore rejoignent sur la place, Vesperin après son énigme (les recrues quittent la place).
La route de l'est s'ouvre quand le groupe est complet. Le Gardien moussu lève le mur de
brume de la Lisière ; chaque Lanterne rallumée dissipe la brume qui barre la zone suivante.
La dernière Lanterne lance l'épilogue et le générique (`EndingState` : temps de jeu,
meilleur temps dans `web-gamio:rpg:best`).

**Monde** (lignes générées par `tools/gen-world.py`, qui vérifie aussi que tout coffre,
levier, PNJ et sortie est accessible) :

| Zone | Contenu | Niveau visé |
|---|---|---|
| Vieille-Mèche, Lisière | départ, recrutement, Gardien moussu | 1 → 4 |
| Bois des Murmures | carrefour, stèle, roue d'Orrin | 5-6 |
| Grotte des Échos (2 salles) | levier et grille, Écho-sans-voix, Lanterne 1 | 7 |
| Marais des Pilotis | hameau et auberge, herbes de lune, Crapaud-roi (optionnel) | 8-9 |
| Tour Engloutie (2 salles) | deux leviers, deux herses, Capitaine noyé, Lanterne 2 | 10 |
| Côte des Brisants, Port-Sel | échoppe, phare, passeur | 11 |
| Île du Silence, Sanctuaire Muet | grille, Colosse de sel (optionnel), Cœur de la Brume Muette, Lanterne 3 | 12-13 |

**Moteur.**
- Objets dynamiques (`map.ts`, `refresh()`) : coffres `$` (drapeau `coffre:<zone>:<x,y>`),
  leviers `Q`, obstacles (grille, brume, éboulis) liés à un drapeau, Lanternes `L`
  configurables (drapeau, condition d'allumage, dialogue d'histoire, point d'arrivée).
- Lanterne allumée : se reposer ou voyager vers une autre Lanterne allumée (`data/lanterns.ts`).
- Conditions `if` sur les PNJ, les ennemis et les sorties (sortie fermée : dialogue `deny`).
- Actions de dialogue, enchaînables avec `;` : `join:héros`, `give:objet:n`, `take:objet:n`,
  `gold:n`, `xp:n`, `warp:zone:arrivée`, `voyage:lanterne`, `auberge`, `shop:id`, `repos`, `fin`.
- Conditions calculées : `item:x>=n`, `groupe:taille`, `groupe:<héros>`, `groupe:or`.
- Journal de quêtes (menu du groupe → Quêtes, `data/quests.ts`) : quête principale et
  six quêtes secondaires (toupie de Pipo, herbes de Brunelle, roue d'Orrin, stèles d'Odon,
  Crapaud-roi, huile du phare).
- 19 nouvelles créatures (6 nouveaux gabarits de sprites et des variantes de teinte),
  5 décors de combat (grotte, marais, tour, côte, sanctuaire), 9 équipements de fin de jeu,
  3 musiques (donjons, marais, côte), 8 nouveaux personnages.

**Équilibrage.** `tools/balance.ts` simule chaque étape (niveau et équipement attendus),
en jeu « réfléchi » et en attaque simple seulement :
`npx esbuild tools/balance.ts --bundle --platform=node --outfile=/tmp/b.cjs && node /tmp/b.cjs`.
Les boss sont gagnés à coup sûr en jouant bien, rarement en attaquant à l'aveugle.

**Tests.** `node tests/story.mjs http://localhost:4173/jeu/ <dossier>` : route fermée,
quête d'Odon, recrutement, mur de brume, coffre, levier, Lanterne (allumage, repos, voyage),
quête de Pipo, journal, écran de fin.

## Finitions et QA (étape 9)

- **Tout vérifier** : `npm test` (compile, puis contrôle des données et les huit parcours
  Playwright sur `vite preview`).
- **Contrôle des données** (`tools/check-data.ts`, sans navigateur) : dialogues (nœuds,
  suites, orateurs, actions), sorties et points d'arrivée, PNJ, coffres, leviers, panneaux,
  Lanternes, boutiques, butins, compétences ennemies, arbres et journal.
- **QA des zones** (`tests/qa.mjs`) : les 16 zones, chaque point d'arrivée libre, chaque
  sortie franchie à pied dans le vrai jeu. A corrigé une caisse qui bloquait la sortie de
  l'échoppe du village.
- **Mobile** : en-tête de boutique qui s'agrandit (l'or ne chevauche plus la réplique ni
  le bouton « Partir »), menus de choix limités à la largeur de la boîte, bannière de zone
  masquée sous les dialogues, générique sans croix directionnelle et passable au toucher.
- **Performance** : le sol est généré par tranches de quelques millisecondes par image
  (générateur interruptible), le plus proche du regard d'abord, puis toute la carte en
  tâche de fond. Plus de gel en marchant ; 60 i/s sur ordinateur ; carte lue une fois
  par morceau dans une grille. Build : environ 370 Ko.
- La Lanterne du hameau se ranime dès que la première des trois brûle.
- Vignette `public/thumb.png` tirée du jeu (Lanterne de la Grotte des Échos).
