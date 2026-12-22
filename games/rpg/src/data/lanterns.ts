/** Réseau des Lanternes : on peut voyager entre celles qui brûlent. */
export interface LanternNode {
  id: string;
  name: string;
  map: string;
  spawn: string;
  /** Drapeau « allumée » (absent : toujours disponible). */
  flag?: string;
}

export const LANTERN_NET: LanternNode[] = [
  { id: 'village', name: 'Vieille-Mèche', map: 'vieillemeche', spawn: 'lantern' },
  { id: 'grotte', name: 'Grotte des Échos', map: 'grotte_2', spawn: 'lantern', flag: 'lanterne_grotte' },
  { id: 'tour', name: 'Tour Engloutie', map: 'tour_2', spawn: 'lantern', flag: 'lanterne_tour' },
  { id: 'sanctuaire', name: 'Sanctuaire Muet', map: 'sanct_2', spawn: 'lantern', flag: 'lanterne_sanctuaire' },
];
