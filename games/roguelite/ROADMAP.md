# NÉANT//PROTOCOLE — points d'amélioration et plan de route

État au 08/12/2026 : **v0.2** — FPS jouable, 3 classes × 2 spécialisations, 3 zones,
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

### Phase 1 — Fondations et ressenti · v0.3
But : que les 30 premières minutes soient solides et lisibles.
- E4 découpage du code, E5 bot de régression
- A1 indicateurs de menace, D1 audio spatial + pas, D5 transition d'ascenseur
- E1 masquage par salle, E2 qualité adaptative
- F1 tutoriel, F3 options d'accessibilité
- Équilibrage des étages 1-15 avec le bot

**Validé quand** : le bot atteint l'étage 10 avec une méta de niveau 5 ; on joue de façon fluide sur mobile en qualité « bas » ; aucune erreur console.

### Phase 2 — Profondeur du combat · v0.4
- A2 arsenal secondaire, A3 grenades
- A4 affixes d'élites, A5 deux nouveaux ennemis par zone
- A6 boss uniques par zone
- D3 débris et impacts

**Validé quand** : chaque zone a 6 ennemis + 1 boss propre ; une run d'1 h propose au moins 3 armes différentes.

### Phase 3 — La run sans fin · v0.5
- B1 salles spéciales, B2 modificateurs d'étage
- B3 paliers de 10 étages + boss gardien, B4 navigation
- B5 objectifs secondaires, B6 classement local
- D2 musique dynamique

**Validé quand** : deux étages consécutifs ne se ressemblent jamais ; atteindre l'étage 30 demande des choix de build.

### Phase 4 — Méta étendue · v0.6
- C1 arbres plus profonds, C2 nouveaux artefacts + synergies
- C3 défis/succès, C4 armes de départ, C5 cosmétiques
- E6 export/import de sauvegarde

**Validé quand** : une classe demande plus de 20 h pour être complète ; chaque spécialisation permet au moins 2 builds viables.

### Phase 5 — Polish et contenu · v1.0
- D4 décors par zone, D6 animations
- F2 remappage, F4 arbre mobile, F5 codex
- Passe d'équilibrage globale, QA mobile complète, nouvelle miniature

---

## 3. Décisions déjà prises
- Titre : **NÉANT//PROTOCOLE**.
- Mort (ou abandon) → retour direct à la sélection personnage/zone, avec rapport de run.
  L'XP de la run est convertie en niveaux, donc en points de compétence, pour la classe jouée
  (100 % à la mort, 85 % en cas d'abandon).
- Après l'étage 10, les étages continuent à l'infini : plus grands (jusqu'à 80×80 cases,
  24 salles), plus d'élites, PV +7 % et dégâts +4 % par étage (cumulatifs), boss tous les 5 étages.
