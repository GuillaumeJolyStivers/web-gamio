import type { ClassKey, EquipStats } from './equipment';

/**
 * Arbres de compétences (un par classe), sur une grille de 3 colonnes × 4 rangées.
 * Un point par niveau. Un nœud demande ses prérequis (un seul suffit si `anyReq`)
 * et un niveau minimal. Les nœuds de départ (`known`) sont acquis d'office.
 */
export interface TreeNode {
  id: string;
  name: string;
  kind: 'skill' | 'passive' | 'stat';
  /** Compétence ou passif débloqué (même id que le nœud si absent). */
  ref?: string;
  stats?: EquipStats;
  cost: number;
  level: number;
  req?: string[];
  anyReq?: boolean;
  known?: boolean;
  col: number;
  row: number;
}

export const TREES: Record<ClassKey, TreeNode[]> = {
  veilleur: [
    { id: 'provocation', name: 'Provocation', kind: 'skill', cost: 0, level: 1, known: true, col: 0, row: 0 },
    { id: 'coup_bouclier', name: 'Coup de bouclier', kind: 'skill', cost: 0, level: 1, known: true, col: 1, row: 0 },
    { id: 'vigueur', name: 'Vigueur', kind: 'passive', cost: 1, level: 1, col: 2, row: 0 },
    { id: 'rempart', name: 'Rempart', kind: 'skill', cost: 1, level: 2, req: ['provocation'], col: 0, row: 1 },
    { id: 'riposte', name: 'Riposte', kind: 'passive', cost: 1, level: 2, req: ['coup_bouclier'], col: 1, row: 1 },
    { id: 'v_robuste', name: 'Robustesse', kind: 'stat', stats: { def: 4, hp: 20 }, cost: 1, level: 2, req: ['vigueur'], col: 2, row: 1 },
    { id: 'mur_vivant', name: 'Mur vivant', kind: 'passive', cost: 2, level: 4, req: ['rempart'], col: 0, row: 2 },
    { id: 'frappe_sismique', name: 'Frappe sismique', kind: 'skill', cost: 2, level: 4, req: ['riposte'], col: 1, row: 2 },
    { id: 'endurance', name: 'Endurance', kind: 'passive', cost: 1, level: 3, req: ['v_robuste'], col: 2, row: 2 },
    { id: 'v_ancien', name: 'Force ancienne', kind: 'stat', stats: { atk: 5, def: 5 }, cost: 2, level: 6, req: ['mur_vivant', 'frappe_sismique'], anyReq: true, col: 1, row: 3 },
  ],
  lamevent: [
    { id: 'double_entaille', name: 'Double entaille', kind: 'skill', cost: 0, level: 1, known: true, col: 0, row: 0 },
    { id: 'lame_saignante', name: 'Lame saignante', kind: 'skill', cost: 0, level: 1, known: true, col: 1, row: 0 },
    { id: 'premier_pas', name: 'Premier pas', kind: 'passive', cost: 1, level: 1, col: 2, row: 0 },
    { id: 'concentration', name: 'Concentration', kind: 'skill', cost: 1, level: 2, req: ['double_entaille'], col: 0, row: 1 },
    { id: 'oeil_vif', name: 'Œil vif', kind: 'passive', cost: 1, level: 2, req: ['lame_saignante'], col: 1, row: 1 },
    { id: 'l_agile', name: 'Agilité', kind: 'stat', stats: { spd: 3, atk: 2 }, cost: 1, level: 2, req: ['premier_pas'], col: 2, row: 1 },
    { id: 'bourrasque', name: 'Bourrasque', kind: 'skill', cost: 2, level: 3, req: ['concentration'], col: 0, row: 2 },
    { id: 'tempete_lames', name: 'Tempête de lames', kind: 'skill', cost: 2, level: 5, req: ['oeil_vif'], col: 1, row: 2 },
    { id: 'endurance', name: 'Endurance', kind: 'passive', cost: 1, level: 3, req: ['l_agile'], col: 2, row: 2 },
    { id: 'l_ancien', name: 'Lame ancienne', kind: 'stat', stats: { atk: 6, crit: 0.05 }, cost: 2, level: 6, req: ['bourrasque', 'tempete_lames'], anyReq: true, col: 1, row: 3 },
  ],
  tisseuse: [
    { id: 'soin', name: 'Soin', kind: 'skill', cost: 0, level: 1, known: true, col: 0, row: 0 },
    { id: 'purification', name: 'Purification', kind: 'skill', cost: 0, level: 1, known: true, col: 1, row: 0 },
    { id: 'source_claire', name: 'Source claire', kind: 'passive', cost: 1, level: 1, col: 2, row: 0 },
    { id: 'lueur_partagee', name: 'Lueur partagée', kind: 'skill', cost: 1, level: 2, req: ['soin'], col: 0, row: 1 },
    { id: 'regeneration', name: 'Régénération', kind: 'skill', cost: 1, level: 2, req: ['purification'], col: 1, row: 1 },
    { id: 't_sage', name: 'Sagesse', kind: 'stat', stats: { mag: 3, mp: 8 }, cost: 1, level: 2, req: ['source_claire'], col: 2, row: 1 },
    { id: 'ravivage', name: 'Ravivage', kind: 'skill', cost: 2, level: 4, req: ['lueur_partagee'], col: 0, row: 2 },
    { id: 'main_douce', name: 'Main douce', kind: 'passive', cost: 1, level: 3, req: ['regeneration'], col: 1, row: 2 },
    { id: 'vigueur', name: 'Vigueur', kind: 'passive', cost: 1, level: 3, req: ['t_sage'], col: 2, row: 2 },
    { id: 'benediction', name: 'Bénédiction', kind: 'skill', cost: 2, level: 6, req: ['ravivage', 'main_douce'], anyReq: true, col: 1, row: 3 },
  ],
  chantebrume: [
    { id: 'braise', name: 'Braise', kind: 'skill', cost: 0, level: 1, known: true, col: 0, row: 0 },
    { id: 'givre', name: 'Givre', kind: 'skill', cost: 0, level: 1, known: true, col: 1, row: 0 },
    { id: 'esprit_calme', name: 'Esprit calme', kind: 'passive', cost: 1, level: 1, col: 2, row: 0 },
    { id: 'foudre', name: 'Foudre', kind: 'skill', cost: 1, level: 3, req: ['braise'], col: 0, row: 1 },
    { id: 'berceuse', name: 'Berceuse de brume', kind: 'skill', cost: 1, level: 2, req: ['givre'], col: 1, row: 1 },
    { id: 'c_erudit', name: 'Érudition', kind: 'stat', stats: { mag: 3, mp: 8 }, cost: 1, level: 2, req: ['esprit_calme'], col: 2, row: 1 },
    { id: 'nova_braise', name: 'Nova de braise', kind: 'skill', cost: 2, level: 4, req: ['foudre'], col: 0, row: 2 },
    { id: 'eclat_givre', name: 'Éclat de givre', kind: 'skill', cost: 2, level: 4, req: ['berceuse'], col: 1, row: 2 },
    { id: 'flamme_vive', name: 'Flamme vive', kind: 'passive', cost: 1, level: 3, req: ['c_erudit'], col: 2, row: 2 },
    { id: 'c_grand', name: 'Grand chant', kind: 'stat', stats: { mag: 6, res: 4 }, cost: 2, level: 6, req: ['nova_braise', 'eclat_givre'], anyReq: true, col: 1, row: 3 },
  ],
};
