// Région 3 : BOUCHONS provisoires (formes simples) pour rendre la Cambuse jouable avant
// que les familles et les décors des lots soient livrés. Plus rien ne doit l'importer à la fin.

import { mk, shot, type Kind } from './kit';
import type { EnemyDef, Role } from './types';
import type { FamilleCambuse, PhaseCambuse, TypesCambuse } from './cambuse';
import type { IngType } from '../game/ingredients';

const FORME: Record<Role, { kind: Kind; w: number; h: number; hp: number; color: string }> = {
  sbire: { kind: 'ball', w: 0.6, h: 0.65, hp: 3, color: '#3f9a8a' },
  rapide: { kind: 'bean', w: 0.42, h: 0.8, hp: 2, color: '#d9a03a' },
  tireur: { kind: 'long', w: 0.42, h: 0.85, hp: 2, color: '#6a8ac0' },
  costaud: { kind: 'drum', w: 1.0, h: 1.25, hp: 7, color: '#8a6a4a' },
  soutien: { kind: 'dome', w: 0.75, h: 0.75, hp: 4, color: '#3f7a35' },
  caid: { kind: 'tower', w: 1.8, h: 2.4, hp: 14, color: '#d8432f' },
};

export function ennemi(id: string, name: string, role: Role, family: string, over: { hp?: number; color?: string } = {}): EnemyDef {
  const f = FORME[role];
  const color = over.color ?? f.color;
  return mk({
    id, name, role, family, matter: 'legume', kind: f.kind, w: f.w, h: f.h, color, top: color,
    skin: color, flesh: '#f4e4c0', juice: color, hp: over.hp ?? f.hp,
    projectile: role === 'tireur' ? shot.pellet('#6a4a2a') : undefined,
  });
}

const ROLES: Role[] = ['sbire', 'rapide', 'tireur', 'costaud', 'soutien', 'caid'];

/** `membres` : « id:Nom » dans l'ordre sbire, rapide, tireur, costaud, soutien, caïd. */
export function famille(
  id: string, name: string, gang: string, poste: number, membres: string[], phases: PhaseCambuse[], bossLines: [string, string],
): FamilleCambuse {
  const roster = Object.fromEntries(ROLES.map((role, i) => {
    const [eid, nom] = membres[i].split(':');
    return [role, ennemi(eid, nom, role, id)];
  })) as Record<Role, EnemyDef>;
  return { id, name, gang, poste, roster, phases, bossLines };
}

export function types(familles: FamilleCambuse[], t: IngType): TypesCambuse {
  return Object.fromEntries(familles.flatMap((f) => Object.values(f.roster).map((d) => [d.id, [t]]))) as TypesCambuse;
}
