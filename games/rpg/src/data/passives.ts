/**
 * Passifs : appris dans l'arbre, puis équipés dans un nombre limité d'emplacements
 * (1 au niveau 1, 2 au niveau 4, 3 au niveau 8).
 */
export interface PassiveDef {
  id: string;
  name: string;
  desc: string;
}

export const PASSIVES: Record<string, PassiveDef> = {
  vigueur: { id: 'vigueur', name: 'Vigueur', desc: 'PV max +10 %.' },
  endurance: { id: 'endurance', name: 'Endurance', desc: 'Résiste une fois sur deux aux altérations.' },
  riposte: { id: 'riposte', name: 'Riposte', desc: '25 % de chances de contre-attaquer un coup physique.' },
  mur_vivant: { id: 'mur_vivant', name: 'Mur vivant', desc: 'Dégâts subis −15 %.' },
  oeil_vif: { id: 'oeil_vif', name: 'Œil vif', desc: 'Chances de critique +10 %.' },
  premier_pas: { id: 'premier_pas', name: 'Premier pas', desc: 'Vitesse +20 %.' },
  main_douce: { id: 'main_douce', name: 'Main douce', desc: 'Soins prodigués +25 %.' },
  source_claire: { id: 'source_claire', name: 'Source claire', desc: 'Regagne 3 points de Lueur à chaque round.' },
  flamme_vive: { id: 'flamme_vive', name: 'Flamme vive', desc: 'Dégâts élémentaires +20 %.' },
  esprit_calme: { id: 'esprit_calme', name: 'Esprit calme', desc: 'Les compétences coûtent 20 % de Lueur en moins.' },
};

export function passiveSlots(level: number): number {
  return level >= 8 ? 3 : level >= 4 ? 2 : 1;
}
