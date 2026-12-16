import { pctText, decimal } from '../core/fmt';
import type { Stats } from '../core/stats';

export interface ArtifactDef {
  id: string;
  name: string;
  desc: string; // {v} = valeur au niveau courant
  color: string;
  value: (lvl: number) => string;
  apply: (s: Stats, lvl: number) => void;
}

const pct = (v: number) => pctText(decimal(Math.round(v * 1000) / 10));

export const ARTIFACT_MAX_LEVEL = 5;

export const ARTIFACTS: ArtifactDef[] = [
  { id: 'coeur', name: 'Cœur de Dérive', desc: '+{v} PV max', color: '#ff4d6d',
    value: l => pct(0.06 * l), apply: (s, l) => { s.maxHp *= 1 + 0.06 * l; } },
  { id: 'lentille', name: 'Lentille fracturée', desc: '+{v} chance de critique', color: '#9be7ff',
    value: l => pct(0.03 * l), apply: (s, l) => { s.critChance += 0.03 * l; } },
  { id: 'oracle', name: 'Puce Oracle', desc: '+{v} XP gagnée', color: '#c3a6ff',
    value: l => pct(0.06 * l), apply: (s, l) => { s.xpGain += 0.06 * l; } },
  { id: 'batterie', name: 'Batterie froide', desc: '-{v} recharge de capacité', color: '#6ee7ff',
    value: l => pct(0.05 * l), apply: (s, l) => { s.abilityCd *= 1 - 0.05 * l; } },
  { id: 'gyro', name: 'Gyroscope noir', desc: '+{v} vitesse', color: '#a0a0b8',
    value: l => pct(0.03 * l), apply: (s, l) => { s.moveSpeed *= 1 + 0.03 * l; } },
  { id: 'graine', name: 'Graine de nanites', desc: '+{v} PV/s', color: '#5cffa0',
    value: l => decimal((0.4 * l).toFixed(1)), apply: (s, l) => { s.regen += 0.4 * l; } },
  { id: 'boucle', name: 'Chargeur en boucle', desc: '+{v} munitions, recharge plus rapide', color: '#ffd166',
    value: l => pct(0.06 * l), apply: (s, l) => { s.magSize *= 1 + 0.06 * l; s.reloadTime *= 1 - 0.04 * l; } },
  { id: 'eclat', name: 'Éclat ardent', desc: '+{v} chance d\'explosion', color: '#ff8a3d',
    value: l => pct(0.04 * l), apply: (s, l) => { s.explosiveChance += 0.04 * l; } },
  { id: 'relais', name: 'Relais d\'arc', desc: '+{v} chance de rebond électrique', color: '#7df9ff',
    value: l => pct(0.04 * l), apply: (s, l) => { s.chainChance += 0.04 * l; } },
  { id: 'sangsue', name: 'Sangsue cybernétique', desc: '+{v} vol de vie', color: '#d00000',
    value: l => pct(0.01 * l), apply: (s, l) => { s.lifesteal += 0.01 * l; } },
  { id: 'plaque', name: 'Plaque de Kessler', desc: '+{v} armure', color: '#8d99ae',
    value: l => pct(0.03 * l), apply: (s, l) => { s.armor += 0.03 * l; } },
  { id: 'aimant', name: 'Aimant à noyaux', desc: '+{v} noyaux récoltés', color: '#ffb703',
    value: l => pct(0.1 * l), apply: (s, l) => { s.coreGain += 0.1 * l; } },
  { id: 'oeil', name: 'Œil de la Matrone', desc: '+{v} dégâts contre élites et boss', color: '#80ffdb',
    value: l => pct(0.07 * l), apply: (s, l) => { s.eliteDamage *= 1 + 0.07 * l; } },
  { id: 'sablier', name: 'Sablier fêlé', desc: '+{v} cadence de tir', color: '#f4a261',
    value: l => pct(0.04 * l), apply: (s, l) => { s.fireRate *= 1 + 0.04 * l; } },
  { id: 'talisman', name: 'Talisman du colon', desc: '+{v} soins reçus et bouclier', color: '#e9c46a',
    value: l => pct(0.08 * l), apply: (s, l) => { s.healGain *= 1 + 0.08 * l; s.shieldMax += 5 * l; s.shieldRegen += 2 * l; } },
  { id: 'condensateur', name: 'Condensateur stellaire', desc: '+{v} dégâts des explosions', color: '#ffae35',
    value: l => pct(0.12 * l), apply: (s, l) => { s.explosiveDamage += 0.12 * l; } },
  { id: 'fragment', name: 'Fragment d\'IRIS', desc: '+{v} dégâts des tirs à la tête', color: '#ff2e88',
    value: l => pct(0.1 * l), apply: (s, l) => { s.headshotMult += 0.1 * l; } },
  { id: 'ceinture', name: 'Ceinture de grenadier', desc: '+{v} dégâts des grenades (+1 grenade au niv. 3)', color: '#ff5a1f',
    value: l => pct(0.12 * l), apply: (s, l) => { s.grenadeDamage *= 1 + 0.12 * l; if (l >= 3) s.grenadeMax += 1; } },
  { id: 'musette', name: 'Musette du munitionnaire', desc: '+{v} munitions de réserve', color: '#ffd400',
    value: l => pct(0.15 * l), apply: (s, l) => { s.ammoGain += 0.15 * l; } },
  { id: 'canon', name: 'Canon greffé', desc: '+{v} dégâts des armes secondaires', color: '#9be7ff',
    value: l => pct(0.06 * l), apply: (s, l) => { s.secondaryDamage *= 1 + 0.06 * l; } },
  { id: 'cristal', name: 'Cristal de phase', desc: '+{v} esquive', color: '#c77dff',
    value: l => pct(0.025 * l), apply: (s, l) => { s.dodge += 0.025 * l; } },
  { id: 'serment', name: 'Serment du gardien', desc: '+{v} bouclier max', color: '#4fd1ff',
    value: l => `${12 * l}`, apply: (s, l) => { s.shieldMax += 12 * l; s.shieldRegen += 2 * l; } },
  { id: 'carapace', name: 'Éclat de carapace', desc: '+{v} PV max', color: '#39ff9f',
    value: l => `${12 * l}`, apply: (s, l) => { s.maxHp += 12 * l; } },
  { id: 'pile', name: 'Pile à fusion', desc: '+{v} cadence et recharge plus rapide', color: '#7df9ff',
    value: l => pct(0.03 * l), apply: (s, l) => { s.fireRate *= 1 + 0.03 * l; s.reloadTime *= 1 - 0.03 * l; } },
  { id: 'larme', name: 'Larme de la Matrone', desc: 'Chaque élimination rend {v} PV', color: '#b44dff',
    value: l => decimal(1.5 * l), apply: (s, l) => { s.killHeal += 1.5 * l; } },
];

// Bonus d'ensemble : posséder toutes les pièces d'un ensemble (n'importe quel niveau).
export interface ArtifactSet {
  id: string;
  name: string;
  pieces: string[];
  desc: string;
  apply: (s: Stats) => void;
}

export const ARTIFACT_SETS: ArtifactSet[] = [
  { id: 'arsenal', name: 'Arsenal de l\'opérateur', pieces: ['canon', 'musette', 'ceinture'], desc: '+1 grenade max, +15 % dégâts des armes secondaires',
    apply: s => { s.grenadeMax += 1; s.secondaryDamage *= 1.15; } },
  { id: 'reliques', name: 'Reliques de la Dérive', pieces: ['coeur', 'oeil', 'larme'], desc: '+10 % PV max, +10 % dégâts contre élites et boss',
    apply: s => { s.maxHp *= 1.1; s.eliteDamage *= 1.1; } },
  { id: 'chasseur', name: 'Instruments du chasseur', pieces: ['lentille', 'fragment', 'sablier'], desc: '+30 % dégâts critiques',
    apply: s => { s.critMult += 0.3; } },
  { id: 'survie', name: 'Protocole de survie', pieces: ['plaque', 'serment', 'graine', 'carapace'], desc: '+6 % armure, +1 PV/s',
    apply: s => { s.armor += 0.06; s.regen += 1; } },
  { id: 'machinerie', name: 'Machinerie', pieces: ['batterie', 'relais', 'pile'], desc: '-10 % recharge de capacité, +10 % rebond électrique',
    apply: s => { s.abilityCd *= 0.9; s.chainChance += 0.1; } },
  { id: 'pyro', name: 'Pyrotechnie', pieces: ['eclat', 'condensateur'], desc: '+8 % chance d\'explosion',
    apply: s => { s.explosiveChance += 0.08; } },
];

export const activeSets = (owned: Record<string, number>) => ARTIFACT_SETS.filter(set => set.pieces.every(p => (owned[p] ?? 0) > 0));

export const artifactById = (id: string) => ARTIFACTS.find(a => a.id === id);

export function artifactUpgradeCost(level: number): number {
  return Math.round(40 * Math.pow(level, 1.7));
}
