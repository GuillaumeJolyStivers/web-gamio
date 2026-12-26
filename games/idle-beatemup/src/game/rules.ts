// Règles de cuisine « si… alors… » : Gaspard les consulte avant chaque coup.
// Une règle « jouer un coup » remplace le coup suivant de la chaîne (avec un temps
// de repos par règle) ; une règle « cibler » change sa priorité de cible.

import type { AttackMove } from './moves';
import type { Role } from '../content/types';

export type CondId = 'caid' | 'foule' | 'soutien' | 'tireur' | 'pvBas' | 'etourdi' | 'maree' | 'bourse' | 'toujours';

export type RuleAction = { kind: 'move'; move: AttackMove } | { kind: 'target'; role: Role };

export interface Rule {
  cond: CondId;
  act: RuleAction;
}

export const CONDITIONS: { id: CondId; label: string }[] = [
  { id: 'caid', label: 'un caïd est là' },
  { id: 'foule', label: '3 ennemis ou plus au contact' },
  { id: 'soutien', label: 'un soutien est debout' },
  { id: 'tireur', label: 'un tireur est debout' },
  { id: 'pvBas', label: 'mes PV sont sous 40 %' },
  { id: 'etourdi', label: 'un ennemi est étourdi' },
  { id: 'maree', label: 'la marée arrive' },
  { id: 'bourse', label: 'une bourse est au sol' },
  { id: 'toujours', label: 'toujours' },
];

export const TARGET_ROLES: { role: Role; label: string }[] = [
  { role: 'soutien', label: 'les soutiens' },
  { role: 'tireur', label: 'les tireurs' },
  { role: 'caid', label: 'le caïd' },
  { role: 'costaud', label: 'les costauds' },
  { role: 'rapide', label: 'les rapides' },
];

/** Temps de repos d'une règle « jouer un coup » (s). */
export const RULE_COOLDOWN = 5;

export interface RuleContext {
  hasCaid: boolean;
  melee: number;
  hasSoutien: boolean;
  hasTireur: boolean;
  hpRatio: number;
  hasStunned: boolean;
  /** Une marée est annoncée ou en route (région 2). */
  tide: boolean;
  /** Une bourse est au sol (la Cambuse). */
  butin?: boolean;
}

export function check(c: CondId, x: RuleContext): boolean {
  switch (c) {
    case 'caid':
      return x.hasCaid;
    case 'foule':
      return x.melee >= 3;
    case 'soutien':
      return x.hasSoutien;
    case 'tireur':
      return x.hasTireur;
    case 'pvBas':
      return x.hpRatio < 0.4;
    case 'etourdi':
      return x.hasStunned;
    case 'maree':
      return x.tide;
    case 'bourse':
      return !!x.butin;
    default:
      return true;
  }
}

export function defaultRule(): Rule {
  return { cond: 'soutien', act: { kind: 'target', role: 'soutien' } };
}

/** Encodage compact pour les listes déroulantes : « move:taille », « target:soutien ». */
export function encodeAct(a: RuleAction): string {
  return a.kind === 'move' ? `move:${a.move}` : `target:${a.role}`;
}

export function decodeAct(s: string): RuleAction {
  const [k, v] = s.split(':');
  return k === 'move' ? { kind: 'move', move: v as AttackMove } : { kind: 'target', role: v as Role };
}
