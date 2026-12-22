import type { WeaponDef } from './classes';

// Armes secondaires trouvées pendant les runs (2e emplacement, munitions limitées).
export const SECONDARY_WEAPONS: WeaponDef[] = [
  {
    id: 'pompe', name: 'Brise-Coque', kind: 'shotgun', damage: 11, pellets: 9, rpm: 85, mag: 6, reload: 2.2,
    spread: 0.085, range: 32, auto: true, recoil: 0.07, feel: 'pompeLourd', chain: 0, reserve: 5, color: '#ff8a3d',
    desc: 'Fusil à pompe : 9 plombs dévastateurs à courte portée.',
  },
  {
    id: 'pilon', name: 'Pilon', kind: 'launcher', damage: 95, rpm: 65, mag: 4, reload: 2.4,
    spread: 0.01, range: 60, auto: true, recoil: 0.06, chain: 0, reserve: 3, projectileSpeed: 26, radius: 3.8, color: '#ffd400',
    desc: 'Lance-grenades : obus explosifs à l\'impact, idéal contre les groupes.',
  },
  {
    id: 'halo', name: 'Halo', kind: 'plasma', damage: 7, rpm: 900, mag: 90, reload: 2.0,
    spread: 0, range: 10, auto: true, recoil: 0.002, chain: 0, reserve: 3, cone: 0.22, color: '#39ff9f',
    desc: 'Lance-plasma : cône brûlant à courte portée qui touche tout sur son passage.',
  },
  {
    id: 'moulin', name: 'Moulin', kind: 'minigun', damage: 10, rpm: 1150, mag: 140, reload: 3.0,
    spread: 0.032, range: 70, auto: true, recoil: 0.004, chain: 0, reserve: 3, spinUp: 0.7, moveSlow: 0.25, color: '#9be7ff',
    desc: 'Mitrailleuse rotative : longue à lancer, puis un déluge de balles.',
  },
];

export const weaponById = (id: string) => SECONDARY_WEAPONS.find(w => w.id === id);

/** Multiplicateur de dégâts selon le niveau de l'arme (étage où elle a été trouvée). */
export const weaponLevelMult = (level: number) => 1 + 0.1 * Math.max(0, level - 1);

export const GRENADE = { maxCharges: 3, startCharges: 2, radius: 4.5, fuse: 1.4, speed: 17 };
export const grenadeDamage = (floor: number) => 70 * (1 + 0.15 * (floor - 1));
