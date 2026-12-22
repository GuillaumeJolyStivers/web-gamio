import type { MapDef } from '../map';
import { VIEILLE_MECHE_ROWS } from './vieillemeche-rows';

/** Hameau de Vieille-Mèche : village de départ. */
export const VIEILLE_MECHE: MapDef = {
  id: 'vieillemeche',
  name: 'Hameau de Vieille-Mèche',
  subtitle: 'Les lampes y brûlent depuis mille hivers',
  seed: 4127,
  rows: VIEILLE_MECHE_ROWS,
  houses: {
    A: { w: 4, h: 3, roof: '#a8473f', wall: '#e2d3b4', timber: '#5c3b26', door: 'center', chimney: true, seed: 11, interior: 'maison_brunelle' },
    B: { w: 5, h: 3, roof: '#3f6b9c', wall: '#d9ccb6', timber: '#4f3624', door: 'left', chimney: true, seed: 12, interior: 'maison_odon' },
    C: { w: 4, h: 3, roof: '#6f8c3e', wall: '#e8dcc0', timber: '#6b4630', door: 'center', chimney: false, seed: 13, interior: 'echoppe' },
    D: { w: 3, h: 3, roof: '#8a5a9c', wall: '#dfd0b0', timber: '#5a3a2a', door: 'center', chimney: true, seed: 14 },
  },
  signs: {
    '21,21': '« Vieille-Mèche. Ici, on ne laisse jamais une flamme seule. »',
    '42,21': '« À l’est : la Lisière des Chuchotis. Gardez votre lanterne allumée. »',
  },
  npcs: {
    '1': { speaker: 'sarn', dialogue: 'sarn', if: '!groupe:sarn' },
    '2': { speaker: 'ilore', dialogue: 'ilore', if: '!groupe:ilore' },
    '3': { speaker: 'vesperin', dialogue: 'vesperin', facing: 'right', if: '!groupe:vesperin' },
    '4': { speaker: 'faline', dialogue: 'faline', behavior: 'wander', radius: 3, speed: 28 },
    '5': { speaker: 'pipo', dialogue: 'pipo', behavior: 'wander', radius: 5, speed: 70 },
  },
  // la Lanterne du hameau se ranime dès que la première des trois brûle
  lanterns: { '30,21': { name: 'Vieille-Mèche', spawn: 'lantern', glow: 'lanterne_grotte' } },
  exits: [{ x: 63, y: 22, w: 1, h: 2, to: 'lisiere', spawn: 'west', dir: 'right', if: 'groupe:taille>=4', deny: 'sortie_village' }],
  spawns: { east: { x: 62, y: 22, facing: 'left' } },
  ambient: { color: '#1a1f5c', dark: 0.32 },
  music: 'village',
  fog: 0.6,
  clouds: 0.1,
};
