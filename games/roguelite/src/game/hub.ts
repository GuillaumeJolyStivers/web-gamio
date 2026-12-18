import { CELL, Cell, type Level, type Room } from '../world/levelgen';
import { zoneById, type ZoneDef } from '../data/zones';
import { tr } from '../core/i18n';

// Le Berceau (v2.0, étape 3) : le vaisseau de réimpression de la Corporation, en orbite haute de
// Thessa-IV. Un « étage » fait main, sans ennemis, chargé par le même pipeline que les runs
// (déplacements, collisions, rendu). Neuf espaces : la cuve (réveil après chaque mort), la coursive
// d'observation (baies vitrées sur toute la coque nord), le vestiaire, le hangar d'implants, la salle
// tactique (table holographique et capsule de largage), les archives, le mur des pertes, le stand de
// tir, le laboratoire de rétro-ingénierie et (v3.1) l'armurerie, sous le stand de tir.
//
//   y  0 ########################
//      1 #CCCCCCCCCCCCCCCCCCCCCC#   C coursive d'observation (coque nord, vitrée)
//      2 #CCCCCCCCCCCCCCCCCCCCCC#
//      3 ###.#####.####.#####.###
//      4 #RRRRR#VVVV#HHHHH#TTTTT#   R cuve · V vestiaire · H hangar · T salle tactique
//      5 #RRRRR#VVVV#HHHHH#TTTTT#
//      6 #RRRRR#VVVV#HHHHH#TTTTT#
//      7 #RRRRR##.###HHHHH#TTTTT#
//      8 ###...............TTTTT#   allée centrale
//      9 ###.#####.####.######.##
//     10 #AAAAA#PPPP#SSSSSSS#LLL#   A archives · P mur des pertes · S stand de tir · L laboratoire
//     11 #AAAAA#PPPP#SSSSSSS#LLL#
//     12 #AAAAA#PPPP#SSSSSSS#LLL#
//     13 #AAAAA#######.######LLL#
//     14 ###########YYYYYYY######   Y armurerie (v3.1 : pièces d'armes, râteliers des classes)
//     15 ###########YYYYYYY######
//     16 ###########YYYYYYY######
//     17 ###########YYYYYYY######
//     18 ########################

export const HUB_W = 24;
export const HUB_H = 19;

export type HubSpace = 'cuve' | 'coursive' | 'vestiaire' | 'hangar' | 'tactique' | 'archives' | 'pertes' | 'stand' | 'labo' | 'armurerie';

/** Ordre de création des salles (indice = identifiant de salle). */
export const HUB_ROOMS: { id: HubSpace; name: string; x: number; y: number; w: number; h: number; type: Room['type'] }[] = [
  { id: 'cuve', name: 'Cuve de réimpression', x: 1, y: 4, w: 5, h: 4, type: 'start' },
  { id: 'coursive', name: 'Coursive d\'observation', x: 1, y: 1, w: 22, h: 2, type: 'combat' },
  { id: 'vestiaire', name: 'Vestiaire', x: 7, y: 4, w: 4, h: 3, type: 'combat' },
  { id: 'hangar', name: 'Hangar d\'implants', x: 12, y: 4, w: 5, h: 4, type: 'combat' },
  { id: 'tactique', name: 'Salle tactique', x: 18, y: 4, w: 5, h: 5, type: 'exit' },
  { id: 'archives', name: 'Archives', x: 1, y: 10, w: 5, h: 4, type: 'combat' },
  { id: 'pertes', name: 'Mur des pertes', x: 7, y: 10, w: 4, h: 3, type: 'combat' },
  { id: 'stand', name: 'Stand de tir', x: 12, y: 10, w: 7, h: 3, type: 'combat' },
  { id: 'labo', name: 'Laboratoire de rétro-ingénierie', x: 20, y: 10, w: 3, h: 4, type: 'combat' },
  { id: 'armurerie', name: 'Armurerie', x: 12, y: 14, w: 7, h: 4, type: 'combat' },
];

/** Rectangle d'une salle en mètres. */
export function hubRect(id: HubSpace) {
  const r = HUB_ROOMS.find(x => x.id === id)!;
  return { x0: r.x * CELL, z0: r.y * CELL, x1: (r.x + r.w) * CELL, z1: (r.y + r.h) * CELL, cx: (r.x + r.w / 2) * CELL, cz: (r.y + r.h / 2) * CELL };
}

/** Point de réveil : devant la cuve centrale, face à la salle. */
export const HUB_WAKE = { x: 1.5 * CELL, z: 6 * CELL, yaw: -Math.PI / 2 };
/** Capsule de largage (sortie) dans la salle tactique. */
export const HUB_CAPSULE = { x: 22 * CELL, z: 7 * CELL };

/** Apparence du Berceau : base « station », blanc clinique et ambre de la Corporation. */
export function hubZone(): ZoneDef {
  return {
    ...zoneById('station'),
    name: tr('Le Berceau'),
    subtitle: tr('Vaisseau de réimpression · orbite haute de Thessa-IV'),
    fog: '#070a0e',
    fogDensity: 0.022,
    floor: '#1d232b',
    floorLine: '#36414f',
    wall: '#262e39',
    wallLine: '#44526a',
    neon: '#7df9ff',
    neon2: '#ffb347',
    lamp: '#e6f3ff',
    ambient: '#3c4a5e',
  };
}

export function buildHubLevel(): Level {
  const W = HUB_W;
  const H = HUB_H;
  const cells = new Uint8Array(W * H).fill(Cell.Wall);
  const roomOf = new Int16Array(W * H).fill(-1);
  const rooms: Room[] = [];
  for (const r of HUB_ROOMS) {
    const id = rooms.length;
    rooms.push({ id, x: r.x, y: r.y, w: r.w, h: r.h, type: r.type, links: [] });
    for (let j = r.y; j < r.y + r.h; j++)
      for (let i = r.x; i < r.x + r.w; i++) {
        cells[j * W + i] = Cell.Floor;
        roomOf[j * W + i] = id;
      }
  }
  const corridor = (x0: number, y0: number, x1: number, y1: number) => {
    for (let j = Math.min(y0, y1); j <= Math.max(y0, y1); j++)
      for (let i = Math.min(x0, x1); i <= Math.max(x0, x1); i++) if (cells[j * W + i] === Cell.Wall) cells[j * W + i] = Cell.Floor;
  };
  // accès à la coursive
  corridor(3, 3, 3, 3);
  corridor(9, 3, 9, 3);
  corridor(14, 3, 14, 3);
  corridor(20, 3, 20, 3);
  // allée centrale et accès du bas
  corridor(3, 8, 17, 8);
  corridor(9, 7, 9, 7);
  corridor(3, 9, 3, 9);
  corridor(9, 9, 9, 9);
  corridor(14, 9, 14, 9);
  corridor(21, 9, 21, 9);
  // armurerie : passage depuis le stand de tir
  corridor(15, 13, 15, 13);
  const link = (a: number, b: number) => {
    rooms[a].links.push(b);
    rooms[b].links.push(a);
  };
  for (let k = 0; k < rooms.length; k++) if (k !== 1) link(1, k);
  const center = (r: Room) => ({ x: (r.x + r.w / 2) * CELL, z: (r.y + r.h / 2) * CELL });
  return {
    w: W,
    h: H,
    cells,
    roomOf,
    rooms,
    start: { ...HUB_WAKE },
    exit: { ...HUB_CAPSULE },
    spawns: [],
    pickups: [],
    // une lumière par salle, deux pour la coursive
    lights: [
      ...rooms.filter(r => r.id !== 1).map(r => ({ ...center(r), room: r.id })),
      { x: 6 * CELL, z: 2 * CELL, room: 1 },
      { x: 18 * CELL, z: 2 * CELL, room: 1 },
    ],
    isBoss: false,
    vault: false,
    specials: [],
    teleporters: [],
    doors: [],
    ziplines: [],
    windowChance: 0.85,
    // baies : coursive, salle tactique, labo et armurerie (pas derrière les cuves, les baies de
    // données ni le mur des pertes ; le stand de tir donne désormais sur l'armurerie)
    windowRooms: [1, 4, 8, 9],
    exitColor: 0xffb347,
    clean: true,
    // le Berceau est un vaisseau en orbite haute : par les baies, seulement l'espace et Thessa-IV
    noExterior: true,
  };
}
