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
  foes: {
    e: { troop: ['brumelin', 'brumelin'], wander: 2 },
    g: { troop: ['ronce', 'brumelin'], wander: 1 },
    k: { troop: ['lueur', 'lueur', 'brumelin'], wander: 3 },
    j: { troop: ['brumelin', 'lueur'], wander: 2 },
    q: { troop: ['loup'], wander: 3 },
    Z: { troop: ['gardien'], boss: true, intro: 'gardien', flag: 'gardien_vaincu', bg: 'cercle' },
  },
  battleBg: 'lisiere',
  exits: [{ x: 0, y: 22, w: 1, h: 2, to: 'vieillemeche', spawn: 'east', dir: 'left' }],
  spawns: { west: { x: 1, y: 22, facing: 'right' } },
  ambient: { color: '#16204a', dark: 0.4 },
  music: 'lisiere',
  fog: 0.9,
  clouds: 0.06,
};
