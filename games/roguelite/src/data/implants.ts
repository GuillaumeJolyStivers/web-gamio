import type { Stats } from '../core/stats';

// Implants : bonus temporaires choisis entre deux étages (perdus en fin de run).
export interface ImplantDef {
  id: string;
  name: string;
  desc: string;
  rarity: 0 | 1 | 2; // commun, rare, prototype
  max: number; // cumul maximal
  apply: (s: Stats, stacks: number) => void;
}

export const RARITY_NAMES = ['Commun', 'Rare', 'Prototype'];
export const RARITY_COLORS = ['#b8c4d6', '#4fd1ff', '#ff4fd8'];

export const IMPLANTS: ImplantDef[] = [
  { id: 'dmg', name: 'Surcadenceur', desc: '+12 % dégâts', rarity: 0, max: 6, apply: (s, n) => { s.damage *= 1 + 0.12 * n; } },
  { id: 'hp', name: 'Greffe dermique', desc: '+20 PV max', rarity: 0, max: 6, apply: (s, n) => { s.maxHp += 20 * n; } },
  { id: 'rate', name: 'Gâchette neurale', desc: '+10 % cadence de tir', rarity: 0, max: 5, apply: (s, n) => { s.fireRate *= 1 + 0.1 * n; } },
  { id: 'speed', name: 'Tendons synthétiques', desc: '+7 % vitesse', rarity: 0, max: 4, apply: (s, n) => { s.moveSpeed *= 1 + 0.07 * n; } },
  { id: 'mag', name: 'Magasin à compression', desc: '+25 % munitions', rarity: 0, max: 4, apply: (s, n) => { s.magSize *= 1 + 0.25 * n; } },
  { id: 'reload', name: 'Servo-chargeur', desc: '-15 % temps de recharge', rarity: 0, max: 3, apply: (s, n) => { s.reloadTime *= Math.pow(0.85, n); } },
  { id: 'regen', name: 'Pompe à nanites', desc: '+1 PV/s', rarity: 0, max: 5, apply: (s, n) => { s.regen += n; } },
  { id: 'crit', name: 'Œil de faucon', desc: '+6 % chance de critique', rarity: 0, max: 5, apply: (s, n) => { s.critChance += 0.06 * n; } },
  { id: 'armor', name: 'Maille de titane', desc: '+6 % armure', rarity: 1, max: 4, apply: (s, n) => { s.armor += 0.06 * n; } },
  { id: 'shield', name: 'Projecteur de bouclier', desc: '+30 bouclier', rarity: 1, max: 4, apply: (s, n) => { s.shieldMax += 30 * n; s.shieldRegen += 6 * n; } },
  { id: 'cd', name: 'Refroidisseur cryo', desc: '-15 % recharge de capacité', rarity: 1, max: 3, apply: (s, n) => { s.abilityCd *= Math.pow(0.85, n); } },
  { id: 'leech', name: 'Siphon', desc: '+3 % vol de vie', rarity: 1, max: 3, apply: (s, n) => { s.lifesteal += 0.03 * n; } },
  { id: 'boom', name: 'Ogives volatiles', desc: '+12 % chance d\'explosion', rarity: 1, max: 4, apply: (s, n) => { s.explosiveChance += 0.12 * n; } },
  { id: 'chain', name: 'Bobine de Tesla', desc: '+15 % chance de rebond électrique', rarity: 1, max: 4, apply: (s, n) => { s.chainChance += 0.15 * n; } },
  { id: 'critdmg', name: 'Pointes de diamant', desc: '+40 % dégâts critiques', rarity: 1, max: 3, apply: (s, n) => { s.critMult += 0.4 * n; } },
  { id: 'pierce', name: 'Noyau perforant', desc: 'Les tirs traversent 1 ennemi de plus', rarity: 2, max: 2, apply: (s, n) => { s.pierce += n; } },
  { id: 'vamp', name: 'Protocole vampire', desc: 'Chaque élimination rend 5 PV', rarity: 2, max: 3, apply: (s, n) => { s.killHeal += 5 * n; } },
  { id: 'chainkill', name: 'Réaction en chaîne', desc: 'Les ennemis éliminés explosent', rarity: 2, max: 2, apply: (s, n) => { s.killExplode += 0.25 * n; } },
  { id: 'dodge', name: 'Brouilleur optique', desc: '+10 % esquive', rarity: 2, max: 2, apply: (s, n) => { s.dodge += 0.1 * n; } },
  { id: 'greed', name: 'Contrat de récupération', desc: '+30 % noyaux et +15 % XP', rarity: 1, max: 3, apply: (s, n) => { s.coreGain += 0.3 * n; s.xpGain += 0.15 * n; } },
];

export const implantById = (id: string) => IMPLANTS.find(i => i.id === id);
