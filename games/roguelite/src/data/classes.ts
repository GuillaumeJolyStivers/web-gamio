import type { RecoilId } from './recoil';
import { pctText, decimal } from '../core/fmt';
import { applyFit, type ArmorySave, type Fit } from './weaponMods';
import type { Stats, StatFn } from '../core/stats';

export type ClassId = 'sentinelle' | 'spectre' | 'ingenieur' | 'juggernaut' | 'commando';
export type WeaponKind = 'rifle' | 'rail' | 'arc' | 'shotgun' | 'launcher' | 'plasma' | 'minigun' | 'melee' | 'smg';
export type AbilityId = 'shield' | 'dash' | 'turret' | 'rotor' | 'frenzy';

export interface WeaponDef {
  name: string;
  kind: WeaponKind;
  damage: number;
  rpm: number;
  mag: number;
  reload: number; // secondes
  spread: number; // radians
  range: number;
  auto: boolean;
  recoil: number;
  /** Ressenti du recul (data/recoil.ts) ; à défaut, celui du type d'arme. */
  feel?: RecoilId;
  /** Multiplicateur de recul des pièces montées (applyFit). */
  recoilMul?: number;
  chain: number; // rebonds d'arc intégrés
  id?: string;
  pellets?: number; // fusil à pompe
  reserve?: number; // chargeurs de réserve (armes secondaires)
  projectileSpeed?: number; // lance-grenades
  radius?: number; // rayon d'explosion
  cone?: number; // demi-angle du lance-plasma
  spinUp?: number; // secondes pour atteindre la cadence max (mitrailleuse)
  moveSlow?: number; // ralentissement pendant le tir
  color?: string;
  desc?: string;
  /**
   * v3.1 (Commando) : deux armes identiques, une par main, tir alterné droite / gauche.
   * `mag` = total des deux chargeurs, `rpm` = cadence cumulée des deux armes. Pas de visée à la mire :
   * le clic droit passe en « tir croisé » (les deux armes tirent ensemble, plus groupé, déplacement ralenti).
   */
  akimbo?: boolean;
  // --- v3.1 : armurerie (data/weaponMods.ts), renseignés par applyFit
  /** Multiplicateur du grossissement en visée. */
  adsZoom?: number;
  /** Multiplicateur de la vitesse de mise en visée. */
  adsSpeed?: number;
  /** Multiplicateur de la vitesse de déplacement en visée. */
  adsMove?: number;
  /** Le viseur monté est une lunette (vue dans l'optique en visée). */
  scope?: boolean;
  /** Pièces montées, par emplacement (modèle 3D de l'arme). */
  mods?: Fit;
}

export interface SkillNode {
  id: string;
  name: string;
  desc: string; // {v} = valeur au rang courant
  maxRank: number;
  cost: number; // points par rang
  requires: string[];
  spec?: 0 | 1; // n'agit que si la spécialisation est active
  x: number; // colonne (0..4) dans l'affichage
  y: number; // ligne (0..5)
  value: (rank: number) => string;
  apply: StatFn;
  keystone?: boolean;
  minLevel?: number; // niveau de classe requis
}

export interface SpecDef {
  name: string;
  desc: string;
  color: string;
}

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  lore: string;
  color: string;
  weapon: WeaponDef;
  alt: { weapon: WeaponDef; level: number }; // arme de départ alternative
  ability: { id: AbilityId; name: string; desc: string; cooldown: number };
  base: (s: Stats) => void;
  specs: [SpecDef, SpecDef];
  tree: SkillNode[];
}

const pct = (v: number) => pctText(Math.round(v * 100));

// Tronc commun : même structure pour chaque classe, la capacité signature varie.
function trunk(prefix: string, sigName: string): SkillNode[] {
  return [
    {
      id: `${prefix}-hp`, name: 'Blindage sous-cutané', desc: '+{v} PV max',
      maxRank: 5, cost: 1, requires: [], x: 1, y: 0,
      value: r => pct(0.08 * r), apply: (s, r) => { s.maxHp *= 1 + 0.08 * r; },
    },
    {
      id: `${prefix}-dmg`, name: 'Calibrage balistique', desc: '+{v} dégâts',
      maxRank: 5, cost: 1, requires: [], x: 3, y: 0,
      value: r => pct(0.06 * r), apply: (s, r) => { s.damage *= 1 + 0.06 * r; },
    },
    {
      id: `${prefix}-spd`, name: 'Servomoteurs', desc: '+{v} vitesse',
      maxRank: 3, cost: 1, requires: [`${prefix}-hp`], x: 0, y: 1,
      value: r => pct(0.04 * r), apply: (s, r) => { s.moveSpeed *= 1 + 0.04 * r; },
    },
    {
      id: `${prefix}-mag`, name: 'Chargeur étendu', desc: '+{v} munitions, recharge plus rapide',
      maxRank: 3, cost: 1, requires: [`${prefix}-dmg`], x: 4, y: 1,
      value: r => pct(0.12 * r),
      apply: (s, r) => { s.magSize *= 1 + 0.12 * r; s.reloadTime *= 1 - 0.05 * r; },
    },
    {
      id: `${prefix}-regen`, name: 'Microsutures', desc: '+{v} PV/s',
      maxRank: 3, cost: 1, requires: [`${prefix}-hp`], x: 1, y: 1,
      value: r => decimal((0.6 * r).toFixed(1)), apply: (s, r) => { s.regen += 0.6 * r; },
    },
    {
      id: `${prefix}-sig`, name: sigName, desc: '-{v} recharge de capacité, +puissance',
      maxRank: 3, cost: 1, requires: [`${prefix}-dmg`], x: 3, y: 1,
      value: r => pct(0.08 * r),
      apply: (s, r) => { s.abilityCd *= 1 - 0.08 * r; s.abilityPower *= 1 + 0.1 * r; },
    },
    {
      id: `${prefix}-crit`, name: 'Ciblage prédictif', desc: '+{v} chance de critique',
      maxRank: 3, cost: 1, requires: [`${prefix}-regen`, `${prefix}-sig`], x: 2, y: 2,
      value: r => pct(0.03 * r), apply: (s, r) => { s.critChance += 0.03 * r; },
    },
    {
      id: `${prefix}-mastery`, name: 'Maîtrise de combat', desc: '+{v} dégâts et PV max',
      maxRank: 5, cost: 1, requires: [`${prefix}-crit`], x: 2, y: 3.4, minLevel: 15,
      value: r => pct(0.04 * r), apply: (s, r) => { s.damage *= 1 + 0.04 * r; s.maxHp *= 1 + 0.04 * r; },
    },
    {
      id: `${prefix}-veteran`, name: 'Vétéran', desc: '+{v} dégâts des grenades, +1 grenade max au rang 3',
      maxRank: 3, cost: 1, requires: [`${prefix}-mastery`], x: 2, y: 4.8, minLevel: 25,
      value: r => pct(0.15 * r), apply: (s, r) => { s.grenadeDamage *= 1 + 0.15 * r; if (r >= 3) s.grenadeMax += 1; },
    },
  ];
}

// Prolongement du tronc commun (niveaux 45 à 85) : colonne centrale, puis deux branches et le
// Protocole NÉANT, dernier nœud de l'arbre.
function trunkLate(prefix: string): SkillNode[] {
  return [
    {
      id: `${prefix}-reprint`, name: 'Réimpression optimisée', desc: '+{v} PV max et dégâts',
      maxRank: 5, cost: 1, requires: [`${prefix}-veteran`], x: 2, y: 6.2, minLevel: 45,
      value: r => pct(0.03 * r), apply: (s, r) => { s.maxHp *= 1 + 0.03 * r; s.damage *= 1 + 0.03 * r; },
    },
    {
      id: `${prefix}-memory`, name: 'Mémoire de combat', desc: '+{v} chance de critique',
      maxRank: 5, cost: 1, requires: [`${prefix}-reprint`], x: 2, y: 7.4, minLevel: 50,
      value: r => pct(0.02 * r), apply: (s, r) => { s.critChance += 0.02 * r; },
    },
    {
      id: `${prefix}-adapt`, name: 'Adaptation', desc: '+{v} vitesse, recharge de capacité plus rapide',
      maxRank: 3, cost: 1, requires: [`${prefix}-memory`], x: 2, y: 8.6, minLevel: 55,
      value: r => pct(0.03 * r), apply: (s, r) => { s.moveSpeed *= 1 + 0.03 * r; s.abilityCd *= 1 - 0.04 * r; },
    },
    {
      id: `${prefix}-reserve`, name: 'Réserves tactiques', desc: '+{v} munitions et dégâts des grenades',
      maxRank: 3, cost: 1, requires: [`${prefix}-adapt`], x: 2, y: 9.8, minLevel: 60,
      value: r => pct(0.1 * r), apply: (s, r) => { s.magSize *= 1 + 0.1 * r; s.grenadeDamage *= 1 + 0.1 * r; },
    },
    {
      id: `${prefix}-endure`, name: 'Endurance de série', desc: '+{v} PV max',
      maxRank: 5, cost: 1, requires: [`${prefix}-reserve`], x: 1, y: 11, minLevel: 70,
      value: r => pct(0.04 * r), apply: (s, r) => { s.maxHp *= 1 + 0.04 * r; },
    },
    {
      id: `${prefix}-precision`, name: 'Précision de série', desc: '+{v} dégâts',
      maxRank: 5, cost: 1, requires: [`${prefix}-reserve`], x: 3, y: 11, minLevel: 75,
      value: r => pct(0.04 * r), apply: (s, r) => { s.damage *= 1 + 0.04 * r; },
    },
    {
      id: `${prefix}-neant`, name: 'Protocole NÉANT', desc: '+{v} dégâts, PV max et vitesse',
      maxRank: 10, cost: 1, requires: [`${prefix}-endure`, `${prefix}-precision`], x: 2, y: 12.2, minLevel: 85, keystone: true,
      value: r => pct(0.02 * r), apply: (s, r) => { s.damage *= 1 + 0.02 * r; s.maxHp *= 1 + 0.02 * r; s.moveSpeed *= 1 + 0.01 * r; },
    },
  ];
}

/** Troisième palier d'une spécialisation (niveaux 55 à 65) : deux nœuds et une clé de voûte. */
function specLate(
  prefix: string, spec: 0 | 1, from: string,
  a: Pick<SkillNode, 'name' | 'desc' | 'value' | 'apply'> & { id: string },
  b: Pick<SkillNode, 'name' | 'desc' | 'value' | 'apply'> & { id: string },
  key: Pick<SkillNode, 'name' | 'desc' | 'apply'> & { id: string },
): SkillNode[] {
  const x0 = spec === 0 ? 0 : 3;
  return [
    { ...a, id: `${prefix}-${a.id}`, maxRank: 5, cost: 1, requires: [from], spec, x: x0, y: 8.6, minLevel: 55 },
    { ...b, id: `${prefix}-${b.id}`, maxRank: 5, cost: 1, requires: [from], spec, x: x0 + 1, y: 8.6, minLevel: 60 },
    { ...key, id: `${prefix}-${key.id}`, value: () => '', maxRank: 1, cost: 3, requires: [`${prefix}-${a.id}`, `${prefix}-${b.id}`], spec, x: x0 + 0.5, y: 9.8, minLevel: 65, keystone: true },
  ];
}

// Les spécialisations occupent les lignes 3 à 5 : colonne 0-1 (spec 0) et 3-4 (spec 1).
export const CLASSES: ClassDef[] = [
  {
    id: 'sentinelle',
    name: 'Sentinelle',
    role: 'Assaut lourd',
    lore: 'Châssis de garde corporatif. Encaisse, avance, ne recule jamais.',
    color: '#4fd1ff',
    weapon: {
      name: 'Fusil Marteau-K', kind: 'rifle', damage: 14, rpm: 600, mag: 32, reload: 1.6,
      spread: 0.014, range: 80, auto: true, recoil: 0.012, chain: 0,
    },
    alt: { level: 12, weapon: {
      name: 'Fusil à pompe Fléau', kind: 'shotgun', damage: 9, pellets: 8, rpm: 95, mag: 8, reload: 2.0,
      spread: 0.08, range: 28, auto: true, recoil: 0.06, chain: 0,
    } },
    ability: {
      id: 'shield', name: 'Bouclier cinétique', cooldown: 16,
      desc: 'Surcharge de bouclier pendant 6 s : -60 % de dégâts reçus et onde de choc.',
    },
    base: s => { s.maxHp = 140; s.armor = 0.1; s.shieldMax = 30; s.shieldRegen = 8; s.moveSpeed = 6; },
    specs: [
      { name: 'Bastion', desc: 'Armure, bouclier et dégâts tant que le bouclier tient.', color: '#4fd1ff' },
      { name: 'Démolisseur', desc: 'Munitions explosives et réactions en chaîne.', color: '#ff8a3d' },
    ],
    tree: [
      ...trunk('se', 'Condensateurs de bouclier'),
      { id: 'se-b1', name: 'Plaques réactives', desc: '+{v} armure', maxRank: 5, cost: 1, requires: ['se-crit'], spec: 0, x: 0, y: 3,
        value: r => pct(0.04 * r), apply: (s, r) => { s.armor += 0.04 * r; } },
      { id: 'se-b2', name: 'Bouclier résonant', desc: '+{v} bouclier max et régénération', maxRank: 3, cost: 1, requires: ['se-b1'], spec: 0, x: 1, y: 4,
        value: r => `${20 * r}`, apply: (s, r) => { s.shieldMax += 20 * r; s.shieldRegen += 4 * r; } },
      { id: 'se-b3', name: 'Inertie', desc: '+{v} PV max supplémentaires', maxRank: 3, cost: 1, requires: ['se-b1'], spec: 0, x: 0, y: 4,
        value: r => `${15 * r}`, apply: (s, r) => { s.maxHp += 15 * r; } },
      { id: 'se-b4', name: 'Forteresse', desc: 'Tant que le bouclier tient : +{v} dégâts', maxRank: 1, cost: 3, requires: ['se-b2', 'se-b3'], spec: 0, x: 0.5, y: 5, keystone: true,
        value: () => pctText(30), apply: s => { s.shieldDamage += 0.3; } },
      { id: 'se-d1', name: 'Munitions instables', desc: '+{v} chance d\'explosion à l\'impact', maxRank: 5, cost: 1, requires: ['se-crit'], spec: 1, x: 4, y: 3,
        value: r => pct(0.06 * r), apply: (s, r) => { s.explosiveChance += 0.06 * r; } },
      { id: 'se-d2', name: 'Charge creuse', desc: '+{v} dégâts d\'explosion', maxRank: 3, cost: 1, requires: ['se-d1'], spec: 1, x: 3, y: 4,
        value: r => pct(0.25 * r), apply: (s, r) => { s.explosiveDamage += 0.25 * r; } },
      { id: 'se-d3', name: 'Cadence de siège', desc: '+{v} cadence de tir', maxRank: 3, cost: 1, requires: ['se-d1'], spec: 1, x: 4, y: 4,
        value: r => pct(0.06 * r), apply: (s, r) => { s.fireRate *= 1 + 0.06 * r; } },
      { id: 'se-d4', name: 'Chaîne de détonation', desc: 'Les ennemis éliminés explosent ({v} de leurs PV max)', maxRank: 1, cost: 3, requires: ['se-d2', 'se-d3'], spec: 1, x: 3.5, y: 5, keystone: true,
        value: () => pctText(35), apply: s => { s.killExplode += 0.35; } },
      { id: 'se-b5', name: 'Égide', desc: '+{v} régénération du bouclier', maxRank: 3, cost: 1, requires: ['se-b4'], spec: 0, x: 0, y: 6.2, minLevel: 20,
        value: r => `${6 * r}/s`, apply: (s, r) => { s.shieldRegen += 6 * r; } },
      { id: 'se-b6', name: 'Contre-attaque', desc: '+{v} dégâts', maxRank: 3, cost: 1, requires: ['se-b4'], spec: 0, x: 1, y: 6.2, minLevel: 30,
        value: r => pct(0.05 * r), apply: (s, r) => { s.damage *= 1 + 0.05 * r; } },
      { id: 'se-b7', name: 'Rempart', desc: '+60 bouclier max, +20 % dégâts tant qu\'il tient', maxRank: 1, cost: 3, requires: ['se-b5', 'se-b6'], spec: 0, x: 0.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.shieldMax += 60; s.shieldDamage += 0.2; } },
      { id: 'se-d5', name: 'Charges lourdes', desc: '+{v} dégâts des grenades', maxRank: 3, cost: 1, requires: ['se-d4'], spec: 1, x: 3, y: 6.2, minLevel: 20,
        value: r => pct(0.2 * r), apply: (s, r) => { s.grenadeDamage *= 1 + 0.2 * r; } },
      { id: 'se-d6', name: 'Amorces sensibles', desc: '+{v} chance d\'explosion', maxRank: 3, cost: 1, requires: ['se-d4'], spec: 1, x: 4, y: 6.2, minLevel: 30,
        value: r => pct(0.05 * r), apply: (s, r) => { s.explosiveChance += 0.05 * r; } },
      { id: 'se-d7', name: 'Pluie de feu', desc: '+2 grenades max, explosions +50 %', maxRank: 1, cost: 3, requires: ['se-d5', 'se-d6'], spec: 1, x: 3.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.grenadeMax += 2; s.explosiveDamage += 0.5; } },
      ...specLate('se', 0, 'se-b7',
        { id: 'b8', name: 'Matrice dissipative', desc: '+{v} armure', value: r => pct(0.02 * r), apply: (s, r) => { s.armor += 0.02 * r; } },
        { id: 'b9', name: 'Surcharge du bouclier', desc: '+{v} bouclier max', value: r => `${12 * r}`, apply: (s, r) => { s.shieldMax += 12 * r; } },
        { id: 'b10', name: 'Citadelle', desc: '+40 bouclier max, +25 % dégâts tant qu\'il tient', apply: s => { s.shieldMax += 40; s.shieldDamage += 0.25; } }),
      ...specLate('se', 1, 'se-d7',
        { id: 'd8', name: 'Poudre noire', desc: '+{v} dégâts d\'explosion', value: r => pct(0.1 * r), apply: (s, r) => { s.explosiveDamage += 0.1 * r; } },
        { id: 'd9', name: 'Détonateurs', desc: '+{v} chance d\'explosion', value: r => pct(0.03 * r), apply: (s, r) => { s.explosiveChance += 0.03 * r; } },
        { id: 'd10', name: 'Apocalypse', desc: 'Les éliminations explosent encore plus (+25 % PV max), +1 grenade', apply: s => { s.killExplode += 0.25; s.grenadeMax += 1; } }),
      ...trunkLate('se'),
    ],
  },
  {
    id: 'spectre',
    name: 'Spectre',
    role: 'Infiltration de précision',
    lore: 'Prototype de reconnaissance à phase instable. Frappe une fois, frappe juste.',
    color: '#c77dff',
    weapon: {
      name: 'Fusil à rail Aiguille', kind: 'rail', damage: 64, rpm: 105, mag: 6, reload: 1.8,
      spread: 0, range: 120, auto: true, recoil: 0.045, chain: 0,
    },
    alt: { level: 12, weapon: {
      name: 'Fusil à fléchettes Écho', kind: 'rail', damage: 30, rpm: 240, mag: 12, reload: 1.6,
      spread: 0.004, range: 100, auto: true, recoil: 0.025, feel: 'flechette', chain: 0,
    } },
    ability: {
      id: 'dash', name: 'Saut phasique', cooldown: 6,
      desc: 'Bond de 9 m, intangible. Le tir suivant (2 s) inflige double dégâts.',
    },
    base: s => { s.maxHp = 105; s.dodge = 0.08; s.killHeal = 4; s.regen = 0.5; s.moveSpeed = 7.2; s.critChance = 0.15; s.critMult = 2.2; s.pierce = 1; s.headshotMult = 2; },
    specs: [
      { name: 'Lame fantôme', desc: 'Critiques dévastateurs et sauts qui tranchent.', color: '#c77dff' },
      { name: 'Tireur d\'élite', desc: 'Perforation, tirs à la tête et cadence.', color: '#7dffb2' },
    ],
    tree: [
      ...trunk('sp', 'Bobines de phase'),
      { id: 'sp-l1', name: 'Fil du rasoir', desc: '+{v} dégâts critiques', maxRank: 5, cost: 1, requires: ['sp-crit'], spec: 0, x: 0, y: 3,
        value: r => pct(0.15 * r), apply: (s, r) => { s.critMult += 0.15 * r; } },
      { id: 'sp-l2', name: 'Lame de phase', desc: 'Le saut inflige {v} dégâts aux ennemis traversés', maxRank: 3, cost: 1, requires: ['sp-l1'], spec: 0, x: 1, y: 4,
        value: r => `${60 * r}`, apply: (s, r) => { s.dashDamage += 60 * r; } },
      { id: 'sp-l3', name: 'Évanescence', desc: '+{v} esquive', maxRank: 3, cost: 1, requires: ['sp-l1'], spec: 0, x: 0, y: 4,
        value: r => pct(0.05 * r), apply: (s, r) => { s.dodge += 0.05 * r; } },
      { id: 'sp-l4', name: 'Moisson', desc: 'Chaque élimination rend {v} de la recharge du saut', maxRank: 1, cost: 3, requires: ['sp-l2', 'sp-l3'], spec: 0, x: 0.5, y: 5, keystone: true,
        value: () => pctText(50), apply: s => { s.killResetCd += 0.5; } },
      { id: 'sp-t1', name: 'Canon allongé', desc: '+{v} dégâts des tirs à la tête', maxRank: 5, cost: 1, requires: ['sp-crit'], spec: 1, x: 4, y: 3,
        value: r => pct(0.2 * r), apply: (s, r) => { s.headshotMult += 0.2 * r; } },
      { id: 'sp-t2', name: 'Bobines rapides', desc: '+{v} cadence de tir', maxRank: 3, cost: 1, requires: ['sp-t1'], spec: 1, x: 3, y: 4,
        value: r => pct(0.1 * r), apply: (s, r) => { s.fireRate *= 1 + 0.1 * r; } },
      { id: 'sp-t3', name: 'Barillet', desc: '+{v} munitions', maxRank: 3, cost: 1, requires: ['sp-t1'], spec: 1, x: 4, y: 4,
        value: r => pct(0.2 * r), apply: (s, r) => { s.magSize *= 1 + 0.2 * r; } },
      { id: 'sp-t4', name: 'Perforateur', desc: 'Les tirs traversent {v} ennemis de plus', maxRank: 1, cost: 3, requires: ['sp-t2', 'sp-t3'], spec: 1, x: 3.5, y: 5, keystone: true,
        value: () => '3', apply: s => { s.pierce += 3; } },
      { id: 'sp-l5', name: 'Pas de l\'ombre', desc: '+{v} esquive', maxRank: 3, cost: 1, requires: ['sp-l4'], spec: 0, x: 0, y: 6.2, minLevel: 20,
        value: r => pct(0.03 * r), apply: (s, r) => { s.dodge += 0.03 * r; } },
      { id: 'sp-l6', name: 'Instinct', desc: '+{v} chance de critique', maxRank: 3, cost: 1, requires: ['sp-l4'], spec: 0, x: 1, y: 6.2, minLevel: 30,
        value: r => pct(0.03 * r), apply: (s, r) => { s.critChance += 0.03 * r; } },
      { id: 'sp-l7', name: 'Exécuteur', desc: '+100 % dégâts critiques, +25 % de recharge rendue par élimination', maxRank: 1, cost: 3, requires: ['sp-l5', 'sp-l6'], spec: 0, x: 0.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.critMult += 1; s.killResetCd += 0.25; } },
      { id: 'sp-t5', name: 'Balistique', desc: '+{v} dégâts des tirs à la tête', maxRank: 3, cost: 1, requires: ['sp-t4'], spec: 1, x: 3, y: 6.2, minLevel: 20,
        value: r => pct(0.15 * r), apply: (s, r) => { s.headshotMult += 0.15 * r; } },
      { id: 'sp-t6', name: 'Armurier', desc: '+{v} dégâts des armes secondaires', maxRank: 3, cost: 1, requires: ['sp-t4'], spec: 1, x: 4, y: 6.2, minLevel: 30,
        value: r => pct(0.08 * r), apply: (s, r) => { s.secondaryDamage *= 1 + 0.08 * r; } },
      { id: 'sp-t7', name: 'Œil du vide', desc: '+2 perforations, +15 % dégâts', maxRank: 1, cost: 3, requires: ['sp-t5', 'sp-t6'], spec: 1, x: 3.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.pierce += 2; s.damage *= 1.15; } },
      ...specLate('sp', 0, 'sp-l7',
        { id: 'l8', name: 'Lame affûtée', desc: '+{v} dégâts critiques', value: r => pct(0.1 * r), apply: (s, r) => { s.critMult += 0.1 * r; } },
        { id: 'l9', name: 'Ombre', desc: '+{v} esquive', value: r => pct(0.02 * r), apply: (s, r) => { s.dodge += 0.02 * r; } },
        { id: 'l10', name: 'Fantôme parfait', desc: 'Le saut inflige +150 dégâts, +25 % de recharge rendue par élimination', apply: s => { s.dashDamage += 150; s.killResetCd += 0.25; } }),
      ...specLate('sp', 1, 'sp-t7',
        { id: 't8', name: 'Lunette', desc: '+{v} dégâts des tirs à la tête', value: r => pct(0.1 * r), apply: (s, r) => { s.headshotMult += 0.1 * r; } },
        { id: 't9', name: 'Rail chargé', desc: '+{v} dégâts', value: r => pct(0.04 * r), apply: (s, r) => { s.damage *= 1 + 0.04 * r; } },
        { id: 't10', name: 'Ligne de mire', desc: '+2 perforations, +15 % cadence', apply: s => { s.pierce += 2; s.fireRate *= 1.15; } }),
      ...trunkLate('sp'),
    ],
  },
  {
    id: 'ingenieur',
    name: 'Ingénieur',
    role: 'Contrôle technologique',
    lore: 'Technicien de maintenance reprogrammé. Ses machines se battent pour lui.',
    color: '#ffd166',
    weapon: {
      name: 'Lance-arc Ohm-3', kind: 'arc', damage: 10, rpm: 760, mag: 48, reload: 1.7,
      spread: 0.02, range: 32, auto: true, recoil: 0.006, chain: 1,
    },
    alt: { level: 12, weapon: {
      name: 'Projecteur Halo-0', kind: 'plasma', damage: 6, rpm: 900, mag: 100, reload: 1.8,
      spread: 0, range: 9, auto: true, recoil: 0.002, chain: 0, cone: 0.2,
    } },
    ability: {
      id: 'turret', name: 'Drone-tourelle', cooldown: 12,
      desc: 'Déploie une tourelle autonome pendant 12 s.',
    },
    base: s => { s.maxHp = 115; s.armor = 0.06; s.regen = 0.8; s.moveSpeed = 6.3; s.chainChance = 0.15; },
    specs: [
      { name: 'Essaim', desc: 'Plus de tourelles, plus puissantes.', color: '#ffd166' },
      { name: 'Nanites', desc: 'Vol de vie, soins et survie.', color: '#5cffa0' },
    ],
    tree: [
      ...trunk('in', 'Usine portative'),
      { id: 'in-e1', name: 'Firmware offensif', desc: '+{v} puissance des tourelles', maxRank: 5, cost: 1, requires: ['in-crit'], spec: 0, x: 0, y: 3,
        value: r => pct(0.15 * r), apply: (s, r) => { s.abilityPower *= 1 + 0.15 * r; } },
      { id: 'in-e2', name: 'Arc ramifié', desc: '+{v} chance de rebond d\'arc', maxRank: 3, cost: 1, requires: ['in-e1'], spec: 0, x: 1, y: 4,
        value: r => pct(0.1 * r), apply: (s, r) => { s.chainChance += 0.1 * r; } },
      { id: 'in-e3', name: 'Production en série', desc: '-{v} recharge de capacité', maxRank: 3, cost: 1, requires: ['in-e1'], spec: 0, x: 0, y: 4,
        value: r => pct(0.08 * r), apply: (s, r) => { s.abilityCd *= 1 - 0.08 * r; } },
      { id: 'in-e4', name: 'Essaim', desc: 'Déploie {v} tourelles à la fois', maxRank: 1, cost: 3, requires: ['in-e2', 'in-e3'], spec: 0, x: 0.5, y: 5, keystone: true,
        value: () => '2', apply: s => { s.turretCount += 1; } },
      { id: 'in-n1', name: 'Nanites voraces', desc: '+{v} vol de vie', maxRank: 5, cost: 1, requires: ['in-crit'], spec: 1, x: 4, y: 3,
        value: r => pct(0.012 * r), apply: (s, r) => { s.lifesteal += 0.012 * r; } },
      { id: 'in-n2', name: 'Recyclage', desc: '+{v} soins reçus', maxRank: 3, cost: 1, requires: ['in-n1'], spec: 1, x: 3, y: 4,
        value: r => pct(0.2 * r), apply: (s, r) => { s.healGain *= 1 + 0.2 * r; } },
      { id: 'in-n3', name: 'Exosquelette', desc: '+{v} PV max', maxRank: 3, cost: 1, requires: ['in-n1'], spec: 1, x: 4, y: 4,
        value: r => `${15 * r}`, apply: (s, r) => { s.maxHp += 15 * r; } },
      { id: 'in-n4', name: 'Nuée réparatrice', desc: 'Chaque élimination rend {v} PV', maxRank: 1, cost: 3, requires: ['in-n2', 'in-n3'], spec: 1, x: 3.5, y: 5, keystone: true,
        value: () => '6', apply: s => { s.killHeal += 6; } },
      { id: 'in-e5', name: 'Surcadençage', desc: '+{v} puissance des tourelles', maxRank: 3, cost: 1, requires: ['in-e4'], spec: 0, x: 0, y: 6.2, minLevel: 20,
        value: r => pct(0.1 * r), apply: (s, r) => { s.abilityPower *= 1 + 0.1 * r; } },
      { id: 'in-e6', name: 'Conducteurs', desc: '+{v} chance de rebond d\'arc', maxRank: 3, cost: 1, requires: ['in-e4'], spec: 0, x: 1, y: 6.2, minLevel: 30,
        value: r => pct(0.05 * r), apply: (s, r) => { s.chainChance += 0.05 * r; } },
      { id: 'in-e7', name: 'Usine autonome', desc: '+1 tourelle, -20 % recharge', maxRank: 1, cost: 3, requires: ['in-e5', 'in-e6'], spec: 0, x: 0.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.turretCount += 1; s.abilityCd *= 0.8; } },
      { id: 'in-n5', name: 'Bain de nanites', desc: '+{v} PV/s', maxRank: 3, cost: 1, requires: ['in-n4'], spec: 1, x: 3, y: 6.2, minLevel: 20,
        value: r => (0.8 * r).toFixed(1), apply: (s, r) => { s.regen += 0.8 * r; } },
      { id: 'in-n6', name: 'Sangsues', desc: '+{v} vol de vie', maxRank: 3, cost: 1, requires: ['in-n4'], spec: 1, x: 4, y: 6.2, minLevel: 30,
        value: r => pct(0.01 * r), apply: (s, r) => { s.lifesteal += 0.01 * r; } },
      { id: 'in-n7', name: 'Seconde vie', desc: 'Une fois par étage, survit à un coup fatal avec 30 % PV', maxRank: 1, cost: 3, requires: ['in-n5', 'in-n6'], spec: 1, x: 3.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.secondWind += 1; } },
      ...specLate('in', 0, 'in-e7',
        { id: 'e8', name: 'Blindage des drones', desc: '+{v} puissance des tourelles', value: r => pct(0.08 * r), apply: (s, r) => { s.abilityPower *= 1 + 0.08 * r; } },
        { id: 'e9', name: 'Logistique', desc: '-{v} recharge de capacité', value: r => pct(0.04 * r), apply: (s, r) => { s.abilityCd *= 1 - 0.04 * r; } },
        { id: 'e10', name: 'Légion', desc: '+1 tourelle, +10 % chance de rebond d\'arc', apply: s => { s.turretCount += 1; s.chainChance += 0.1; } }),
      ...specLate('in', 1, 'in-n7',
        { id: 'n8', name: 'Hémostase', desc: '+{v} PV/s', value: r => (0.5 * r).toFixed(1), apply: (s, r) => { s.regen += 0.5 * r; } },
        { id: 'n9', name: 'Siphon', desc: '+{v} vol de vie', value: r => pct(0.008 * r), apply: (s, r) => { s.lifesteal += 0.008 * r; } },
        { id: 'n10', name: 'Immortel', desc: 'Une survie de plus par étage, +30 % soins reçus', apply: s => { s.secondWind += 1; s.healGain *= 1.3; } }),
      ...trunkLate('in'),
    ],
  },
  {
    id: 'juggernaut',
    name: 'Juggernaut',
    role: 'Mêlée blindée',
    lore: 'Armure de puissance de démolition, câblée à un pilote réimprimé. Lente à arrêter, impossible à arrêter.',
    color: '#ff6b3d',
    weapon: {
      name: 'Gantelet-pilon Titan', kind: 'melee', damage: 60, rpm: 115, mag: 1, reload: 0.1,
      spread: 0, range: 3.2, auto: true, recoil: 0.04, chain: 0, cone: 0.85,
      desc: 'Coup de poing hydraulique qui frappe tous les ennemis devant vous.',
    },
    alt: { level: 12, weapon: {
      name: 'Marteau sismique Ruine', kind: 'melee', damage: 112, rpm: 62, mag: 1, reload: 0.1,
      spread: 0, range: 3.6, auto: true, recoil: 0.07, chain: 0, cone: 1.0, radius: 2.6,
      desc: 'Coup lent qui ébranle le sol autour de l\'impact.',
    } },
    ability: {
      id: 'rotor', name: 'Rotor de siège', cooldown: 11,
      desc: 'Le gantelet se déploie en mitrailleuse rotative pendant 3 s : idéal contre les ennemis volants.',
    },
    // allonge et vitesse de base relevées : il doit pouvoir rejoindre ses cibles et les atteindre
    base: s => { s.maxHp = 175; s.armor = 0.3; s.regen = 3; s.moveSpeed = 8.3; s.accel = 5.5; s.meleeRange = 1.25; s.meleeLifesteal = 0.2; s.critChance = 0.06; },
    specs: [
      { name: 'Broyeur', desc: 'Coups plus lourds, plus larges, vol de vie.', color: '#ff6b3d' },
      { name: 'Forteresse mobile', desc: 'Armure, régénération et rotor prolongé.', color: '#ffc14d' },
    ],
    tree: [
      ...trunk('ju', 'Rotors surcompressés'),
      { id: 'ju-b1', name: 'Pistons renforcés', desc: '+{v} dégâts de corps à corps', maxRank: 5, cost: 1, requires: ['ju-crit'], spec: 0, x: 0, y: 3,
        value: r => pct(0.1 * r), apply: (s, r) => { s.meleeDamage *= 1 + 0.1 * r; } },
      { id: 'ju-b2', name: 'Allonge', desc: '+{v} portée de corps à corps', maxRank: 3, cost: 1, requires: ['ju-b1'], spec: 0, x: 1, y: 4,
        value: r => pct(0.1 * r), apply: (s, r) => { s.meleeRange *= 1 + 0.1 * r; } },
      { id: 'ju-b3', name: 'Soif de métal', desc: '+{v} vol de vie au corps à corps', maxRank: 3, cost: 1, requires: ['ju-b1'], spec: 0, x: 0, y: 4,
        value: r => pct(0.04 * r), apply: (s, r) => { s.meleeLifesteal += 0.04 * r; } },
      { id: 'ju-b4', name: 'Broyeur', desc: '+{v} cadence de frappe, coups critiques +40 %', maxRank: 1, cost: 3, requires: ['ju-b2', 'ju-b3'], spec: 0, x: 0.5, y: 5, keystone: true,
        value: () => pctText(20), apply: s => { s.fireRate *= 1.2; s.critMult += 0.4; } },
      { id: 'ju-f1', name: 'Plaques composites', desc: '+{v} armure', maxRank: 5, cost: 1, requires: ['ju-crit'], spec: 1, x: 4, y: 3,
        value: r => pct(0.03 * r), apply: (s, r) => { s.armor += 0.03 * r; } },
      { id: 'ju-f2', name: 'Recycleur sanguin', desc: '+{v} PV/s', maxRank: 3, cost: 1, requires: ['ju-f1'], spec: 1, x: 3, y: 4,
        value: r => (0.8 * r).toFixed(1), apply: (s, r) => { s.regen += 0.8 * r; } },
      { id: 'ju-f3', name: 'Moteur de rotor', desc: '+{v} durée et puissance du rotor', maxRank: 3, cost: 1, requires: ['ju-f1'], spec: 1, x: 4, y: 4,
        value: r => pct(0.15 * r), apply: (s, r) => { s.abilityPower *= 1 + 0.15 * r; } },
      { id: 'ju-f4', name: 'Inarrêtable', desc: '+{v} PV max, ignore les projections', maxRank: 1, cost: 3, requires: ['ju-f2', 'ju-f3'], spec: 1, x: 3.5, y: 5, keystone: true,
        value: () => '40', apply: s => { s.maxHp += 40; s.knockImmune = 1; } },
      { id: 'ju-b5', name: 'Élan', desc: '+{v} vitesse', maxRank: 3, cost: 1, requires: ['ju-b4'], spec: 0, x: 0, y: 6.2, minLevel: 20,
        value: r => pct(0.04 * r), apply: (s, r) => { s.moveSpeed *= 1 + 0.04 * r; } },
      { id: 'ju-b6', name: 'Onde de choc', desc: '+{v} dégâts de corps à corps', maxRank: 3, cost: 1, requires: ['ju-b4'], spec: 0, x: 1, y: 6.2, minLevel: 30,
        value: r => pct(0.08 * r), apply: (s, r) => { s.meleeDamage *= 1 + 0.08 * r; } },
      { id: 'ju-b7', name: 'Démolisseur de coques', desc: '+30 % dégâts de corps à corps, +8 % vol de vie', maxRank: 1, cost: 3, requires: ['ju-b5', 'ju-b6'], spec: 0, x: 0.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.meleeDamage *= 1.3; s.meleeLifesteal += 0.08; } },
      { id: 'ju-f5', name: 'Blindage réactif', desc: '+{v} armure', maxRank: 3, cost: 1, requires: ['ju-f4'], spec: 1, x: 3, y: 6.2, minLevel: 20,
        value: r => pct(0.02 * r), apply: (s, r) => { s.armor += 0.02 * r; } },
      { id: 'ju-f6', name: 'Cadence du rotor', desc: '-{v} recharge du rotor', maxRank: 3, cost: 1, requires: ['ju-f4'], spec: 1, x: 4, y: 6.2, minLevel: 30,
        value: r => pct(0.08 * r), apply: (s, r) => { s.abilityCd *= 1 - 0.08 * r; } },
      { id: 'ju-f7', name: 'Titan', desc: '+60 PV max, +2 PV/s, survit une fois par étage à un coup fatal', maxRank: 1, cost: 3, requires: ['ju-f5', 'ju-f6'], spec: 1, x: 3.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.maxHp += 60; s.regen += 2; s.secondWind += 1; } },
      ...specLate('ju', 0, 'ju-b7',
        { id: 'b8', name: 'Masse d\'acier', desc: '+{v} dégâts de corps à corps', value: r => pct(0.06 * r), apply: (s, r) => { s.meleeDamage *= 1 + 0.06 * r; } },
        { id: 'b9', name: 'Bras télescopique', desc: '+{v} portée de corps à corps', value: r => pct(0.05 * r), apply: (s, r) => { s.meleeRange *= 1 + 0.05 * r; } },
        { id: 'b10', name: 'Séisme', desc: '+25 % dégâts de corps à corps, +10 % cadence de frappe', apply: s => { s.meleeDamage *= 1.25; s.fireRate *= 1.1; } }),
      ...specLate('ju', 1, 'ju-f7',
        { id: 'f8', name: 'Carcasse', desc: '+{v} PV max', value: r => `${15 * r}`, apply: (s, r) => { s.maxHp += 15 * r; } },
        { id: 'f9', name: 'Rotor étendu', desc: '+{v} durée et puissance du rotor', value: r => pct(0.08 * r), apply: (s, r) => { s.abilityPower *= 1 + 0.08 * r; } },
        { id: 'f10', name: 'Bastion vivant', desc: '+8 % armure, +2 PV/s', apply: s => { s.armor += 0.08; s.regen += 2; } }),
      ...trunkLate('ju'),
    ],
  },
  {
    id: 'commando',
    name: 'Commando',
    role: 'Assaut mobile en akimbo',
    lore: 'Réplique imprimée « en urgence » pour les sas de la station : deux pistolets-mitrailleurs, aucune patience. Sa fiche de lignée tient en un mot : « Vite ».',
    color: '#ff4d8d',
    weapon: {
      name: 'Jumeaux Rafale-2', kind: 'smg', akimbo: true, damage: 5.5, rpm: 1500, mag: 60, reload: 1.5,
      spread: 0.03, range: 45, auto: true, recoil: 0.006, chain: 0, moveSlow: 0,
      desc: 'Deux pistolets-mitrailleurs, un par main. Dispersion qui monte en tir prolongé ; clic droit : tir croisé.',
    },
    alt: { level: 12, weapon: {
      name: 'Jumeaux Grondin-4', kind: 'smg', akimbo: true, damage: 9.5, rpm: 900, mag: 40, reload: 1.7,
      spread: 0.022, range: 55, auto: true, recoil: 0.01, feel: 'smgLourd', chain: 0, moveSlow: 0,
      desc: 'Calibre plus lourd : cadence moindre, balles plus franches, dispersion plus sage.',
    } },
    ability: {
      id: 'frenzy', name: 'Surrégime', cooldown: 14,
      desc: 'Pendant 6 s : +40 % de cadence, +25 % de vitesse, aucune munition consommée (chargeurs pleins). Chaque élimination prolonge la fièvre.',
    },
    // mobile et fragile : tire en courant, glisse loin, saute haut
    base: s => { s.maxHp = 110; s.armor = 0.04; s.regen = 0.4; s.moveSpeed = 7; s.critChance = 0.08; s.slideSpeed = 1.2; s.jumpMul = 1.1; s.runGun = 0.6; s.moveDamage = 0.1; s.frenzyKill = 0.3; },
    specs: [
      { name: 'Acrobate', desc: 'Glissades, sauts et tir en mouvement : plus on bouge, plus on frappe.', color: '#ff4d8d' },
      { name: 'Tempête', desc: 'Cadence, chargeurs et Surrégime prolongé : un mur de plomb.', color: '#ffd24d' },
    ],
    tree: [
      ...trunk('co', 'Culasses jumelées'),
      { id: 'co-b1', name: 'Pieds légers', desc: '+{v} dégâts en glissade ou en l\'air', maxRank: 5, cost: 1, requires: ['co-crit'], spec: 0, x: 0, y: 3,
        value: r => pct(0.05 * r), apply: (s, r) => { s.moveDamage += 0.05 * r; } },
      { id: 'co-b2', name: 'Patin magnétique', desc: '+{v} vitesse de glissade', maxRank: 3, cost: 1, requires: ['co-b1'], spec: 0, x: 1, y: 4,
        value: r => pct(0.07 * r), apply: (s, r) => { s.slideSpeed += 0.07 * r; } },
      { id: 'co-b3', name: 'Ressorts', desc: '+{v} hauteur de saut', maxRank: 3, cost: 1, requires: ['co-b1'], spec: 0, x: 0, y: 4,
        value: r => pct(0.05 * r), apply: (s, r) => { s.jumpMul += 0.05 * r; } },
      { id: 'co-b4', name: 'Tourbillon', desc: 'Plus aucune dispersion due au déplacement, +20 % dégâts en glissade ou en l\'air', maxRank: 1, cost: 3, requires: ['co-b2', 'co-b3'], spec: 0, x: 0.5, y: 5, keystone: true,
        value: () => '', apply: s => { s.runGun += 1; s.moveDamage += 0.2; } },
      { id: 'co-d1', name: 'Culasses allégées', desc: '+{v} cadence de tir', maxRank: 5, cost: 1, requires: ['co-crit'], spec: 1, x: 4, y: 3,
        value: r => pct(0.05 * r), apply: (s, r) => { s.fireRate *= 1 + 0.05 * r; } },
      { id: 'co-d2', name: 'Chargeurs jumelés', desc: '+{v} munitions', maxRank: 3, cost: 1, requires: ['co-d1'], spec: 1, x: 3, y: 4,
        value: r => pct(0.15 * r), apply: (s, r) => { s.magSize *= 1 + 0.15 * r; } },
      { id: 'co-d3', name: 'Canons rayés', desc: '-{v} de dispersion en tir prolongé', maxRank: 3, cost: 1, requires: ['co-d1'], spec: 1, x: 4, y: 4,
        value: r => pct(0.12 * r), apply: (s, r) => { s.bloom *= 1 - 0.12 * r; } },
      { id: 'co-d4', name: 'Fusillade', desc: '{v} des tirs ne consomment pas de munition, +10 % cadence', maxRank: 1, cost: 3, requires: ['co-d2', 'co-d3'], spec: 1, x: 3.5, y: 5, keystone: true,
        value: () => pctText(20), apply: s => { s.freeShot += 0.2; s.fireRate *= 1.1; } },
      { id: 'co-b5', name: 'Esquive de combat', desc: '+{v} esquive', maxRank: 3, cost: 1, requires: ['co-b4'], spec: 0, x: 0, y: 6.2, minLevel: 20,
        value: r => pct(0.03 * r), apply: (s, r) => { s.dodge += 0.03 * r; } },
      { id: 'co-b6', name: 'Élan', desc: '+{v} vitesse', maxRank: 3, cost: 1, requires: ['co-b4'], spec: 0, x: 1, y: 6.2, minLevel: 30,
        value: r => pct(0.04 * r), apply: (s, r) => { s.moveSpeed *= 1 + 0.04 * r; } },
      { id: 'co-b7', name: 'Funambule', desc: '+25 % dégâts en glissade ou en l\'air, +8 % esquive', maxRank: 1, cost: 3, requires: ['co-b5', 'co-b6'], spec: 0, x: 0.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.moveDamage += 0.25; s.dodge += 0.08; } },
      { id: 'co-d5', name: 'Rappel de gâchette', desc: '+{v} s de Surrégime par élimination', maxRank: 3, cost: 1, requires: ['co-d4'], spec: 1, x: 3, y: 6.2, minLevel: 20,
        value: r => (0.15 * r).toFixed(2), apply: (s, r) => { s.frenzyKill += 0.15 * r; } },
      { id: 'co-d6', name: 'Fièvre du plomb', desc: '+{v} PV par élimination', maxRank: 3, cost: 1, requires: ['co-d4'], spec: 1, x: 4, y: 6.2, minLevel: 30,
        value: r => `${r}`, apply: (s, r) => { s.killHeal += r; } },
      { id: 'co-d7', name: 'Pluie de plomb', desc: '+25 % cadence, +30 % munitions', maxRank: 1, cost: 3, requires: ['co-d5', 'co-d6'], spec: 1, x: 3.5, y: 7.4, minLevel: 40, keystone: true,
        value: () => '', apply: s => { s.fireRate *= 1.25; s.magSize *= 1.3; } },
      ...specLate('co', 0, 'co-b7',
        { id: 'b8', name: 'Semelles aimantées', desc: '+{v} vitesse de glissade', value: r => pct(0.04 * r), apply: (s, r) => { s.slideSpeed += 0.04 * r; } },
        { id: 'b9', name: 'Réflexes câblés', desc: '+{v} esquive', value: r => pct(0.02 * r), apply: (s, r) => { s.dodge += 0.02 * r; } },
        { id: 'b10', name: 'Acrobate parfait', desc: '+30 % dégâts en glissade ou en l\'air, +10 % vitesse', apply: s => { s.moveDamage += 0.3; s.moveSpeed *= 1.1; } }),
      ...specLate('co', 1, 'co-d7',
        { id: 'd8', name: 'Gâchettes huilées', desc: '+{v} cadence de tir', value: r => pct(0.03 * r), apply: (s, r) => { s.fireRate *= 1 + 0.03 * r; } },
        { id: 'd9', name: 'Bandoulières', desc: '+{v} munitions', value: r => pct(0.08 * r), apply: (s, r) => { s.magSize *= 1 + 0.08 * r; } },
        { id: 'd10', name: 'Tempête parfaite', desc: '+10 % de tirs gratuits, +15 % puissance du Surrégime, +0,2 s par élimination', apply: s => { s.freeShot += 0.1; s.abilityPower *= 1.15; s.frenzyKill += 0.2; } }),
      ...trunkLate('co'),
    ],
  },
];

// Économie de points ×4 (4 points par niveau) puis prix +25 % : exactement 5 points par rang
// (au lieu de 4) et 15 par clé de voûte (au lieu de 12).
export const POINTS_PER_LEVEL = 4;
export const COST_MULT = 1.25;
for (const c of CLASSES) for (const n of c.tree) n.cost = Math.round(n.cost * POINTS_PER_LEVEL * COST_MULT);

/** Mitrailleuse du rotor de siège (capacité du Juggernaut). */
export const ROTOR_GUN: WeaponDef = {
  name: 'Rotor de siège', kind: 'minigun', damage: 8, rpm: 1500, mag: 999, reload: 0.1,
  spread: 0.035, range: 60, auto: true, recoil: 0.004, chain: 0, spinUp: 0.12, color: '#ff6b3d',
};

export const classById = (id: ClassId) => CLASSES.find(c => c.id === id)!;

/** Classe avec l'arme de départ choisie au hangar (si débloquée). */
export function classWithLoadout(id: ClassId, level: number, loadout: 'base' | 'alt' | undefined, armory?: ArmorySave): ClassDef {
  const c = classById(id);
  const alt = loadout === 'alt' && level >= c.alt.level;
  const w = alt ? c.alt.weapon : c.weapon;
  // v3.1 : pièces de l'armurerie montées sur cette arme
  const fitted = applyFit(w, armory?.fit[`${id}:${alt ? 'alt' : 'base'}`]);
  return fitted === c.weapon ? c : { ...c, weapon: fitted };
}

export const SPEC_LEVEL = 3;
export const MAX_CLASS_LEVEL = 180;

export function xpForLevel(level: number): number {
  // XP nécessaire pour passer de level à level+1
  return Math.round(120 * Math.pow(level, 1.15) + 80);
}
