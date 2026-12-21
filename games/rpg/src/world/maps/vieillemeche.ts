import type { MapDef } from '../map';
import { VIEILLE_MECHE_ROWS } from './vieillemeche-rows';

/** Hameau de Vieille-Mèche : carte de démonstration du moteur graphique (étape 2). */
export const VIEILLE_MECHE: MapDef = {
  id: 'vieillemeche',
  name: 'Hameau de Vieille-Mèche',
  subtitle: 'Les lampes y brûlent depuis mille hivers',
  seed: 4127,
  rows: VIEILLE_MECHE_ROWS,
  houses: {
    A: { w: 4, h: 3, roof: '#a8473f', wall: '#e2d3b4', timber: '#5c3b26', door: 'center', chimney: true, seed: 11 },
    B: { w: 5, h: 3, roof: '#3f6b9c', wall: '#d9ccb6', timber: '#4f3624', door: 'left', chimney: true, seed: 12 },
    C: { w: 4, h: 3, roof: '#6f8c3e', wall: '#e8dcc0', timber: '#6b4630', door: 'center', chimney: false, seed: 13 },
    D: { w: 3, h: 3, roof: '#8a5a9c', wall: '#dfd0b0', timber: '#5a3a2a', door: 'center', chimney: true, seed: 14 },
  },
  signs: {
    '21,21': '« Vieille-Mèche. Ici, on ne laisse jamais une flamme seule. »',
    '42,21': '« Vers la Forêt des Chuchotis. Gardez votre lanterne allumée. »',
  },
  npcs: {
    '1': { cls: 'lamevent', name: 'Sarn', line: "Sarn, Lame-Vent : « Le vent tourne. Ça sent la brume froide, celle qui ne repart pas. »" },
    '2': { cls: 'tisseuse', name: 'Ilore', line: "Ilore, Tisseuse de Lueur : « Approche, je sens la fatigue dans tes pas. »" },
    '3': { cls: 'chantebrume', name: 'Vesperin', line: "Vesperin, Chante-Brume : « La brume chante, tu sais. Il suffit de lui répondre juste. »" },
  },
  ambient: { color: '#1a1f5c', dark: 0.32 },
  fog: 0.6,
  clouds: 0.1,
};
