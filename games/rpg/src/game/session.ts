/** État de la session de jeu en cours (hors sauvegarde de réglages). */
export const session = {
  /** Temps de jeu cumulé, en secondes (compté seulement en partie). */
  playtime: 0,
  /** Le chronomètre tourne-t-il ? (faux à l'écran titre et au game over) */
  running: false,
  /** Dernier emplacement utilisé (pour proposer le même à la sauvegarde suivante). */
  lastSlot: '1' as string,
};
