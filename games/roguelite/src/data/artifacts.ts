import type { Stats } from '../core/stats';

export interface ArtifactDef {
  id: string;
  name: string;
  desc: string; // {v} = valeur au niveau courant
  color: string;
  value: (lvl: number) => string;
  apply: (s: Stats, lvl: number) => void;
}

const pct = (v: number) => `${Math.round(v * 1000) / 10} %`;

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
    value: l => (0.4 * l).toFixed(1), apply: (s, l) => { s.regen += 0.4 * l; } },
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
];

export const artifactById = (id: string) => ARTIFACTS.find(a => a.id === id);

export function artifactUpgradeCost(level: number): number {
  return Math.round(40 * Math.pow(level, 1.7));
}
