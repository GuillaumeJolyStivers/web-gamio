import type { MapDef } from '../map';
import { LISIERE_ROWS } from './lisiere-rows';

/** Lisière des Chuchotis : clairière et cercle de pierres à l'est du hameau. */
export const LISIERE: MapDef = {
  id: 'lisiere',
  name: 'Lisière des Chuchotis',
  subtitle: 'Les arbres y parlent tout bas',
  seed: 7781,
  rows: LISIERE_ROWS,
  signs: {
    '4,21': '« Vieille-Mèche, à l’ouest. Un feu, une soupe, des voisins. »',
    '42,14': 'brume_dense',
  },
  npcs: {
    '1': { speaker: 'orrin', dialogue: 'orrin', facing: 'down' },
  },
  exits: [{ x: 0, y: 22, w: 1, h: 2, to: 'vieillemeche', spawn: 'east', dir: 'left' }],
  spawns: { west: { x: 1, y: 22, facing: 'right' } },
  ambient: { color: '#16204a', dark: 0.4 },
  fog: 0.9,
  clouds: 0.06,
};
