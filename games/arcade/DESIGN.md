# Orbitale — design

## Concepts envisagés
1. **Orbitale** — un satellite tourne seul autour d'une étoile instable ; on ne contrôle que l'anneau (intérieur / milieu / extérieur) pour esquiver débris, éruptions et météores tout en ramassant des étincelles.
2. **Prisme** — un vaisseau change de couleur pour absorber les éclats de sa teinte et laisser passer les autres ; chaque couleur ajoutée accélère le rythme.
3. **Contrepoids** — un pendule à deux masses : on bascule le pivot d'une masse à l'autre pour traverser une grotte qui se resserre.

**Choix : Orbitale.** Deux entrées seulement (rentrer / sortir), lisible sur mobile, parties courtes, beaucoup de place pour le « juice ».

## Pitch
Tu es une sonde en orbite forcée autour d'une étoile qui s'emballe : change d'anneau au bon moment pour survivre et grappiller l'énergie.

## Boucle
- La sonde avance seule, de plus en plus vite. Le joueur choisit l'anneau (3 anneaux).
- Étincelles jaunes : +10 × multiplicateur, le multiplicateur monte (×8 max) et retombe si on est touché ou si une étincelle s'éteint.
- Dangers, introduits progressivement : débris à contresens (dès 0 s), éruptions d'anneau annoncées par un clignotement (dès ~15 s), météores radiaux annoncés par une ligne rouge (dès ~35 s).
- 3 boucliers ; un bouclier vert apparaît de temps en temps. Partie typique : 1 à 3 minutes.
- Score = étincelles + survie (1 pt / 0,5 s). Meilleur score : `localStorage` `web-gamio:arcade:best`.

## Contrôles
- Clavier : ↑ / W / → / D = anneau extérieur ; ↓ / S / ← / A = anneau intérieur ; Échap / P = pause ; M = son.
- Tactile : moitié droite = extérieur, moitié gauche = intérieur ; boutons pause et son.

## Technique & style
Tier 1, Canvas 2D, aucune dépendance. Néon sur fond spatial sombre : étoile pulsante qui rougit avec la difficulté, anneaux fins, traînée cyan.
Sons synthétisés en WebAudio (démarrent au premier geste, bouton mute mémorisé).

## Juice
Trauma-shake quadratique, hit-stop 90 ms, flash, squash de la sonde au changement d'anneau, gerbes de particules, textes « +30 » qui montent, ralenti à la mort.
