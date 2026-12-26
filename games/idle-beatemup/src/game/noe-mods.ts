// CE QUE TALENTS ET ÉQUIPEMENT CHANGENT CHEZ NOÉ : un seul objet de réglages, neutre par
// défaut. L'équipement (noe-gear.ts) et les talents (talents-noe.ts) le remplissent, le
// cerveau (noe.ts) le lit par `NoeHost.mods()` à chaque `setStats`. Les plafonds du contrat
// restent appliqués (appuis : 4 au plus, recharge jamais sous 3 s).

import { APPUIS, NOE, PARE } from './noe-contrat';
import type { Active } from './talent-effects';

export interface NoeMods {
  // --- Statistiques (équipement, améliorations) ------------------------------
  /** atk = (atk de Gaspard × NOE.atkMul + atkAdd) × atkMul */
  atkAdd: number;
  atkMul: number;
  /** PV = (PV de Gaspard × NOE.hpMul + hpAdd) × hpMul */
  hpAdd: number;
  hpMul: number;
  /** Ajoutés à la chance (plafonnée à 0,75) et au multiplicateur de critique. */
  crit: number;
  critMul: number;
  /** Vitesse de ses gestes. */
  vitesse: number;
  /** Multiplie le temps de rengaine et de dégaine. */
  degainage: number;
  /** Chance qu'un coup compte double pour le Paré. */
  pare: number;
  /** Multiplie la recharge des appuis. */
  appui: number;
  /** Multiplie les dégâts de ses ripostes. */
  riposte: number;
  /** PV rendus par seconde, en plus : fixes, et part des PV max. */
  regen: number;
  regenPct: number;
  // --- Ses coups (talents) ---------------------------------------------------
  /** Multiplicateurs : tous ses coups, sur un caïd, sur la ligne arrière, dans la mêlée. */
  dmg: number;
  dmgBoss: number;
  dmgBack: number;
  dmgMelee: number;
  /** Chaque n-ième coup est doublé (0 : jamais ; « Double fond » : 10). */
  doubleEvery: number;
  // --- Paré --------------------------------------------------------------------
  /** Coups par cran, crans au plus, force de chaque cran (1 : normale). */
  pareEvery: number;
  pareMax: number;
  parePer: number;
  /** « Peau neuve interdite ». */
  noRegrow: boolean;
  /** « Épluchures » : à la mort, les crans passent au voisin. */
  pareSpread: boolean;
  /** « Passe au chef » : Gaspard lui rend 1 appui quand il frappe un ennemi au maximum de crans. */
  passChef: boolean;
  /** « Mise à nu collective » : multiplicateur des critiques des trois héros sur un ennemi au maximum. */
  maxCritAll: number;
  // --- Chaîne --------------------------------------------------------------------
  cadenceMax: number;
  cadenceBonus: number;
  /** « Main leste » : part de la Cadence gardée sur un raccord raté (0 à 1). */
  cadenceKeep: number;
  /** « Joker » : une fois par boucle, un geste qui se prend avec un petit raccorde. */
  joker: boolean;
  /** « Coup de rein » : après une boucle sans casse, le geste suivant frappe deux fois plus fort. */
  loopBonus: boolean;
  // --- Survie ----------------------------------------------------------------------
  /** Appuis au plus, et recharge en secondes (avant `appui`). */
  appuis: number;
  recharge: number;
  riposteHits: number;
  riposteCd: number;
  /** « Glissade parfaite » (s d'étourdissement). */
  riposteStun: number;
  /** « Appui sur la tête » : un ennemi tombé sous ses coups rend 1 appui. */
  koAppui: boolean;
  /** « Trop tard » : une zone s'esquive toutes les n secondes (0 : jamais). */
  zoneEvery: number;
  /** « Poches cousues » : il empoche au vol ce qui tombe (visible, sans geste). */
  rafle: boolean;
  /** « Intouchable » : bonus de dégâts à 4 appuis (0,25 : +25 %). */
  fullAppuiDmg: number;
  /** « À terre » : durée (s) et part de PV au relevé. */
  downS: number;
  revive: number;
  // --- Capacités -----------------------------------------------------------------
  /** Multiplicateurs des recharges et des durées. */
  capCd: number;
  capDur: number;
  /** « Assaisonnement » : durée des sauces d'Iris sur un ennemi paré (1,3 : +30 %). */
  sauceDur: number;
  /** Talents décrits en données : bonus conditionnels et effets déclenchés (talent-effects.ts). */
  talents: Active[];
}

export const NOE_MODS: Readonly<NoeMods> = {
  atkAdd: 0, atkMul: 1, hpAdd: 0, hpMul: 1, crit: 0, critMul: 0, vitesse: 1, degainage: 1, pare: 0, appui: 1, riposte: 1, regen: 0, regenPct: 0,
  dmg: 1, dmgBoss: 1, dmgBack: 1, dmgMelee: 1, doubleEvery: 0,
  pareEvery: PARE.every, pareMax: PARE.max, parePer: 1, noRegrow: false, pareSpread: false, passChef: false, maxCritAll: 1,
  cadenceMax: NOE.cadence.max, cadenceBonus: NOE.cadence.bonus, cadenceKeep: 0, joker: false, loopBonus: false,
  appuis: APPUIS.max, recharge: APPUIS.recharge, riposteHits: APPUIS.riposte.hits, riposteCd: APPUIS.riposte.cd, riposteStun: 0,
  koAppui: false, zoneEvery: 0, rafle: false, fullAppuiDmg: 0, downS: APPUIS.downS, revive: APPUIS.revive,
  capCd: 1, capDur: 1, sauceDur: 1, talents: [],
};

/** Des réglages neufs et neutres, à modifier librement. */
export const noeMods = (): NoeMods => ({ ...NOE_MODS });
