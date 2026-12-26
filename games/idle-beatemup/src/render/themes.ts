// Décors des postes : types, mode d'emploi et liste THEMES. Un thème = UN FICHIER
// (themes-<nom>.ts) qui exporte un `Theme` : couleurs, réglages et `build(d, seg)`, qui
// habille un segment de couloir. Index de THEMES = celui passé à `stage.setTheme`.
//
// REPÈRE d'un segment : x de 0 à SEG_LEN (8 m), sol à y = 0. Zone de combat
// z ∈ [-2,6 ; 1,6] : RIEN n'y est posé. Meubles du fond z ∈ [2,1 ; 3,4], face du mur à
// z = MUR (3,38). Premier plan z = AVANT (-3,95), bas (< 0,75). La caméra regarde vers
// +z, de légèrement en haut ; on voit le mur jusqu'à y ≈ 5. Les segments se répètent
// (i % 3 donne la variante) : raccords nets en x = 0 et x = 8.
//
// REFAIRE UN DÉCOR (voir themes-legumes.ts, le décor vitrine)
// 1. Outils de decor-outils.ts, tous empilés dans `d.s` (rien de plus à dessiner) :
//    bloc (boîte chanfreinée), tour (volume tourné : pots, légumes, abat-jour), tube,
//    plateau / lambris (bois veiné), facade (porte à moulures), carreaux (crédence,
//    briques), enduit (grand pan peint), drape (tissu plié, auvent, rideau), brosse
//    (inox), faces / panneau (plans libres), teinte / melange / bruit.
//    `Shape` de lowpoly.ts reste utilisable (ball, cyl, box, extrude, rbox).
// 2. MATIÈRE = le lustre : 0 mat (tissu, enduit, terre), 0,3 bois ciré, 0,5 émail,
//    0,8 inox et cuivre. Options `lustre` des outils, ou `s.lustrer(v, depuis)` pour
//    les primitives de Shape (avec `const depuis = s.taille` avant).
// 3. MODELÉ peint : jamais un grand volume d'une couleur unie (dégradé, bruit, veines).
//    Pas de lumière à calculer : decor-lumiere.ts cuit clé chaude, froid, occlusion au
//    sol, reflets, fondu de l'arrière-plan et compression des clairs. Ne pas mettre de
//    blanc pur ; rester plus sombre et moins saturé que les personnages.
//    `d.g` = surfaces lumineuses (flammes, ciel, ampoules), couleurs telles quelles.
// 4. MUR : `flatWall: false` pour le construire soi-même (carreaux + enduit, de y = 0 à
//    6), sinon `wall` / `wallMap` habillent un mur plat.
// 5. SOL : `floor` = [case A, case B, joint] donne le carrelage commun (decor-textures :
//    carreaux de 0,5 m, usure, reflets, contraste adouci). Autre motif : `floorMap`
//    (+ `floorSize`). Contact du comptoir, dégradé de profondeur et ombres sous les
//    objets posés au sol sont automatiques ; `d.ombre` pour le reste, `d.lueur` pour
//    la lumière d'une fenêtre ou d'une lampe.
// 6. VIE : `d.move(mouvement, pivot, (s, g) => …)` (modeler autour du pivot),
//    `d.steam(x, y, z)`. Un `move` = un appel de dessin : 3 au plus par segment.
// 7. `ambiance: { brume, desat, fondu, ton, haut, sol }` règle la lumière du thème.
//
// BUDGET : 45 appels de dessin et 30 000 triangles pour tout le décor à l'écran (environ
// 3 segments visibles), soit ~8 000 triangles par segment. `d.bas` : alléger en qualité
// basse (les outils réduisent déjà leurs divisions).
//
import type { Scene } from '@babylonjs/core/scene';
import type { Texture } from '@babylonjs/core/Materials/Textures/texture';
import type { Ambiance } from './decor-lumiere';
import type { Shape, V3 } from './lowpoly';
import { legumes } from './themes-legumes';
import { grill } from './themes-grill';
import { patisserie } from './themes-patisserie';
import { passe } from './themes-passe';
import { cru } from './themes-cru';
import { bouillons } from './themes-bouillons';
import { friture } from './themes-braise';
import { passeIzakaya } from './themes-passe-izakaya';

import { criee } from './themes-criee';
import { jardin } from './themes-jardin';
import { boucan } from './themes-boucan';
import { passeCambuse } from './themes-passe-cambuse';

export { SEG_LEN } from './themes-commun';

/**
 * Mouvement d'un élément : lampe qui oscille, broche qui tourne, flammes, rideau qui
 * ondule en profondeur (flap), bulle ou étincelle qui monte de `size` (bubble), poisson
 * qui va et vient de ± `size` (swim), lueur qui palpite (pulse), couvercle qui
 * tressaute (rattle), bon de commande qui volette (flutter).
 */
export type Motion = 'sway' | 'spin' | 'flicker' | 'flap' | 'bubble' | 'swim' | 'pulse' | 'rattle' | 'flutter';

/** Ce dont dispose une fonction de décor. */
export interface Deco {
  /** Géométrie fixe, éclairage précalculé. */
  s: Shape;
  /** Géométrie fixe lumineuse (flammes, vitres de four, ciel) : couleurs pures. */
  g: Shape;
  /** Élément mobile, modelé autour de son pivot `at` (`s` éclairé, `g` lumineux). */
  move(motion: Motion, at: V3, build: (s: Shape, g: Shape) => void, size?: number): void;
  /** Volutes de vapeur montant de la source (réduites en bas détail). */
  steam(x: number, y: number, z: number, size?: number): void;
  /** Ombre de contact au sol, ellipse de demi-axes rx, rz (masquée en bas détail). */
  ombre(x: number, z: number, rx: number, rz: number, force?: number): void;
  /** Flaque de lumière au sol (fenêtre, lampe). */
  lueur(x: number, z: number, rx: number, rz: number, color?: string, force?: number): void;
  /** Qualité basse : sauter les petits détails. */
  bas: boolean;
}

export interface Theme {
  /** Sol : deux couleurs en damier et joint. */
  floor: [string, string, string];
  wall: [string, string, string];
  wallTile: number;
  /** Couleur du vide et du brouillard. */
  bg: string;
  /** `false` : le thème construit son propre mur (ouvertures). */
  flatWall?: boolean;
  /** Textures sur mesure (planches, briques), 2 m sur 2 m, à la place du carrelage. */
  floorMap?: (scene: Scene) => Texture;
  wallMap?: (scene: Scene) => Texture;
  /** Taille au sol d'une texture `floorMap`, en mètres (2 par défaut). */
  floorSize?: number;
  /** Réglages de la lumière peinte (voir decor-lumiere.ts). */
  ambiance?: Partial<Ambiance>;
  build: (d: Deco, seg: number) => void;
}

/** Index = poste. Bistrot : 0 légumes, 1 grill, 2 pâtisserie, 3 la Passe. Izakaya :
 * 4 comptoir cru, 5 bouillons, 6 friture et braise, 7 la Passe. Cambuse : 8 la Criée,
 * 9 le Jardin, 10 le Boucan, 11 la Passe. */
export const THEMES: Theme[] = [legumes, grill, patisserie, passe, cru, bouillons, friture, passeIzakaya, criee, jardin, boucan, passeCambuse];
