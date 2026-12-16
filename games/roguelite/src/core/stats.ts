// Statistiques du joueur : base de classe + arbre + artefacts + implants de run.

export interface Stats {
  maxHp: number;
  armor: number; // réduction de dégâts 0..0.75
  regen: number; // PV/s
  shieldMax: number;
  shieldRegen: number; // PV de bouclier/s après 3 s sans dégâts
  moveSpeed: number; // m/s
  damage: number; // multiplicateur
  fireRate: number; // multiplicateur
  critChance: number;
  critMult: number;
  headshotMult: number;
  magSize: number; // multiplicateur
  reloadTime: number; // multiplicateur (plus bas = mieux)
  abilityCd: number; // multiplicateur
  abilityPower: number; // multiplicateur
  lifesteal: number; // fraction des dégâts
  xpGain: number;
  coreGain: number;
  healGain: number;
  explosiveChance: number;
  explosiveDamage: number; // fraction des dégâts de l'impact
  chainChance: number;
  pierce: number;
  dodge: number;
  eliteDamage: number; // multiplicateur contre élites/boss
  // Effets spéciaux (débloqués par les spécialisations)
  killExplode: number; // fraction des PV max de la cible en explosion à la mort
  killResetCd: number; // fraction du temps de recharge rendue par élimination
  killHeal: number; // PV par élimination
  turretCount: number;
  shieldDamage: number; // bonus de dégâts tant que le bouclier est > 0
  dashDamage: number; // dégâts infligés en traversant (Spectre)
  grenadeDamage: number;
  grenadeMax: number;
  secondaryDamage: number;
  ammoGain: number;
  secondWind: number; // survie à un coup fatal (une fois par étage)
  // Corps à corps (Juggernaut)
  meleeDamage: number; // multiplicateur des coups de corps à corps
  meleeLifesteal: number; // fraction des dégâts de mêlée rendue en PV
  meleeRange: number; // multiplicateur de portée
  /** Réactivité des déplacements (accélération au sol, m/s²) : plus bas = plus d'inertie. */
  accel: number;
  knockImmune: number; // > 0 : ignore les projections
  // Mobilité et akimbo (Commando)
  moveDamage: number; // bonus de dégâts (additif) en glissade ou en l'air
  slideSpeed: number; // multiplicateur de la vitesse de glissade
  jumpMul: number; // multiplicateur de la hauteur de saut
  runGun: number; // 0..1 : part de la dispersion due au déplacement qui est annulée
  bloom: number; // multiplicateur de la montée de dispersion en tir prolongé (plus bas = mieux)
  freeShot: number; // chance qu'un tir ne consomme pas de munition
  frenzyKill: number; // secondes de Surrégime gagnées par élimination
}

/** Vitesse de déplacement : bonus global appliqué après la base de la classe (exploration et
 *  combats de boss plus vifs). */
export const BASE_SPEED_MULT = 1.2;

export function baseStats(): Stats {
  return {
    maxHp: 100,
    armor: 0,
    regen: 0,
    shieldMax: 0,
    shieldRegen: 0,
    moveSpeed: 6.2,
    damage: 1,
    fireRate: 1,
    critChance: 0.05,
    critMult: 1.8,
    headshotMult: 1.6,
    magSize: 1,
    reloadTime: 1,
    abilityCd: 1,
    abilityPower: 1,
    lifesteal: 0,
    xpGain: 1,
    coreGain: 1,
    healGain: 1,
    explosiveChance: 0,
    explosiveDamage: 0.6,
    chainChance: 0,
    pierce: 0,
    dodge: 0,
    eliteDamage: 1,
    killExplode: 0,
    killResetCd: 0,
    killHeal: 0,
    turretCount: 1,
    shieldDamage: 0,
    dashDamage: 0,
    grenadeDamage: 1,
    grenadeMax: 3,
    secondaryDamage: 1,
    ammoGain: 1,
    secondWind: 0,
    meleeDamage: 1,
    meleeLifesteal: 0,
    meleeRange: 1,
    accel: 14,
    knockImmune: 0,
    moveDamage: 0,
    slideSpeed: 1,
    jumpMul: 1,
    runGun: 0,
    bloom: 1,
    freeShot: 0,
    frenzyKill: 0,
  };
}

export function finalizeStats(s: Stats): Stats {
  s.armor = Math.min(0.75, s.armor);
  s.critChance = Math.min(0.9, s.critChance);
  s.dodge = Math.min(0.5, s.dodge);
  s.abilityCd = Math.max(0.3, s.abilityCd);
  s.reloadTime = Math.max(0.3, s.reloadTime);
  s.lifesteal = Math.min(0.25, s.lifesteal);
  s.runGun = Math.min(1, s.runGun);
  s.bloom = Math.max(0.3, s.bloom);
  s.freeShot = Math.min(0.6, s.freeShot);
  s.explosiveChance = Math.min(1, s.explosiveChance);
  s.chainChance = Math.min(1, s.chainChance);
  s.maxHp = Math.round(s.maxHp);
  s.shieldMax = Math.round(s.shieldMax);
  return s;
}

export type StatFn = (s: Stats, rank: number) => void;
