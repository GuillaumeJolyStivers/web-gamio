# Idle beat them all « cuisine en guerre » — DESIGN

> Nom de travail. Pistes de titre originales à valider : **Brigade Baston**,
> **Coup de Feu en Cuisine**, **La Mêlée des Fourneaux**. Le dossier sera renommé
> (`games/<slug>/`) une fois le nom choisi.

## Pitch

Les aliments et les ustensiles d'une cuisine géante se sont révoltés. Une brigade de
cuistots bagarreurs remonte la cuisine, du frigo jusqu'au grand four, à coups de
louche et de rouleau à pâtisserie. Le combat est automatique ; le joueur compose les
combos, équipe la brigade et la fait grandir pendant des jours.

## Choix de cadrage (réponses de l'utilisateur)

| Sujet | Choix |
|---|---|
| Univers / ton | Cuisine en guerre : légumes, ustensiles et plats mutants. Cartoon, humour. |
| Idle / action | 100 % automatique. Le joueur ne frappe pas : il **construit** les coups et combos que la brigade exécute seule. |
| Build de combat | **Chaîne de combo par héros** (3 → 6 emplacements, synergies entre coups qui se suivent) **+ règles « si… alors… »** débloquées plus tard (ex. « si boss → super-coup », « si 3+ ennemis → balayage »). |
| Vue / rendu | 3D low-poly, couloir de beat them all en profondeur. Esthétique des moteurs 3D de l'ère PS2 (référence de style seulement). |
| Héros | Équipe à débloquer : on commence avec 1 cuistot, jusqu'à 4 (cogneur, rapide, lourd, soutien). |
| Progression | Améliorations · gains hors ligne · équipement (ustensiles-armes, tabliers, raretés) · prestige « fermer le restaurant » → étoiles de chef · recettes-combos (nouveaux coups débloqués avec des ingrédients lootés). |
| Structure | Zones (frigo, garde-manger, plan de travail, four…) → stages de 10 vagues → boss. Si on bloque, la brigade refarme le stage précédent. |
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
   nouvelles recettes-coups, recrutement de cuistots.
4. Boss tous les 10 vagues ; échec → retour automatique au stage précédent (farm).
5. Quand la progression ralentit : **prestige** → remise à zéro des pièces, niveaux,
   et stages, contre des **étoiles de chef** (bonus permanents, règles conditionnelles).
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

1. **Socle** : projet Vite + TS + Babylon.js (`base: './'`), `game.json` (`hidden: true`
   pendant le dev), canvas plein écran, rendu basse résolution, boucle à delta plafonné,
   pause onglet caché, lien « ← Jeux », états titre / jeu / pause.
2. **Scène et persos low-poly** : couloir de cuisine, cuistot et 3 ennemis (tomate,
   carotte, fourchette) en primitives à couleurs par sommet, animations procédurales
   (marche, frappe, recul, KO), caméra qui suit la brigade.
3. **Combat auto** : IA d'approche et de ciblage, coups avec portée / dégâts / recharge,
   chaîne de combo jouée en boucle, synergies, vagues, stages de 10 vagues, boss, retour
   au stage précédent en cas d'échec.
4. **Économie** : pièces, améliorations, gros nombres, sauvegarde auto + gains hors ligne
   avec écran récap.
5. **Éditeur de combos** : emplacements, glisser-déposer / tap, recettes-coups débloquées
   par ingrédients.
6. **Équipe et équipement** : recrutement de 4 cuistots (classes), drops d'ustensiles et
   de tabliers avec raretés, inventaire.
7. **Prestige** : étoiles de chef, arbre de bonus permanents, règles « si… alors… ».
8. **Contenu** : 4 zones × 5 stages, un boss par zone, courbe d'équilibrage sur plusieurs jours.
9. **Finition** : juice, audio WebAudio + mute, manette, mobile, perfs, `thumb.png`,
   QA Playwright, `hidden` retiré.
