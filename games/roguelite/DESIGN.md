# NÉANT//PROTOCOLE — design

**Pitch** : FPS roguelite incrémental en 3D low-poly néon. Un opérateur cybernétique
est réimprimé à chaque mort pour nettoyer trois sites corrompus par la Dérive.

## Boucle
- **Run** : on choisit une classe + une zone débloquée. 10 étages générés (grille de salles
  + couloirs), boss aux étages 5 et 10. Trouver l'ascenseur pour descendre.
  Entre deux étages : choisir 1 implant parmi 3 (bonus de run).
- **Sauvegarde** automatique au début de chaque étage (« Reprendre » sur l'écran titre).
- **Fin de run** (mort, abandon ou victoire) : l'XP de la classe est calculée à partir des
  stats (éliminations, élites, boss, étages, dégâts, précision, temps) ; mort = 70 %.
- **Méta** : niveaux de classe → points → arbre de compétences (tronc commun + 2
  spécialisations, une seule active, changement gratuit au hangar).
- **Artefacts** : objets uniques trouvés en run (salles-coffres, boss), conservés à vie,
  bonus passifs, améliorables (niv. 1-5) avec des Noyaux récoltés en run.
- **Zones** : Station orbitale Kessler-9 → Colonie Aube-Grise (boss étage 5 de la station)
  → Ruche Sous-Crustale (boss étage 5 de la colonie).

## Classes
- **Sentinelle** (fusil d'assaut, bouclier cinétique) : Bastion / Démolisseur.
- **Spectre** (fusil à rail, saut phasique) : Lame fantôme / Tireur d'élite.
- **Ingénieur** (lance-arc, drone-tourelle) : Essaim / Nanites.

## Contrôles
- Clavier/souris : ZQSD/WASD, souris (pointer lock), clic tir, R recharge, Maj sprint,
  Espace saut, E/clic droit capacité, Échap/P pause, M son.
- Tactile : joystick gauche, glisser à droite pour viser, boutons tir/capacité/recharge/
  saut, visée assistée légère.

## Technique
Tier 3, Three.js + Vite. Niveau en grille (collisions cercle/grille, raycast DDA pour le
tir), murs en InstancedMesh, pool de lumières ponctuelles, bloom optionnel (qualité).
SFX synthétisés en WebAudio. Tout est procédural, aucun asset externe.

## Juice
Recul + secousse caméra (trauma²), flash de bouche, traceurs, étincelles, flash blanc des
ennemis touchés, hitmarker, vignette de dégâts, hit-stop sur élimination d'élite/boss.
