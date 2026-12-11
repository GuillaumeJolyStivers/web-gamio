import type * as THREE from 'three';

// Personnages non joueurs du Berceau (v2.0, étape 3 bis) : contrat commun des modèles.
// Chaque module de ce dossier exporte un constructeur qui renvoie un NpcModel. Style et outils :
// voir game/lowpoly.ts (volumes biseautés, usure, textures 32 px) et game/avatar.ts (référence).

export interface NpcModel {
  /** Racine posée au sol (y = 0), regard vers +z. */
  root: THREE.Group;
  /** Tête ou « visage » : orientée par update() pour suivre l'opérateur. */
  head: THREE.Object3D;
  /**
   * Animation d'ambiance. `t` : temps (s) ; `dt` : pas (s) ; `look` : position monde de l'opérateur
   * à regarder s'il est proche (null : routine sans regard).
   */
  update(t: number, dt: number, look?: THREE.Vector3 | null): void;
  /** Parole : bouche, écran ou gestes animés tant que `on` (synchronisé sur les sous-titres). */
  talk?(on: boolean): void;
  /** Libère géométries, matériaux et textures propres (pas les textures partagées de lowpoly). */
  dispose(): void;
}
