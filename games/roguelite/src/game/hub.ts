import { CELL, Cell, type Level, type Room } from '../world/levelgen';

// Le Berceau (v2.0) — squelette de l'étape 2 : un « étage » fait main, sans ennemis, chargé par
// le même pipeline que les runs (déplacements, collisions, interactions, rendu). L'étape 3 le
// remplacera par le vrai vaisseau. On le quitte par la capsule de largage (sortie) : la run commence.

const W = 17;
const H = 11;

export function buildHubLevel(): Level {
  const cells = new Uint8Array(W * H).fill(Cell.Wall);
  const roomOf = new Int16Array(W * H).fill(-1);
  const rooms: Room[] = [];
  const room = (x: number, y: number, w: number, h: number, type: Room['type']) => {
    const id = rooms.length;
    rooms.push({ id, x, y, w, h, type, links: [] });
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) {
        cells[j * W + i] = Cell.Floor;
        roomOf[j * W + i] = id;
      }
    return id;
  };
  const corridor = (x0: number, y0: number, x1: number, y1: number) => {
    for (let j = Math.min(y0, y1); j <= Math.max(y0, y1); j++)
      for (let i = Math.min(x0, x1); i <= Math.max(x0, x1); i++) if (cells[j * W + i] === Cell.Wall) cells[j * W + i] = Cell.Floor;
  };
  const cuve = room(1, 4, 4, 3, 'start'); // cuve de réimpression
  const coursive = room(6, 1, 5, 2, 'combat'); // coursive d'observation
  const tactique = room(12, 4, 4, 3, 'exit'); // salle tactique (capsule de largage)
  const vestiaire = room(6, 8, 5, 2, 'combat'); // vestiaire
  corridor(5, 5, 11, 5);
  corridor(8, 3, 8, 7);
  rooms[cuve].links.push(tactique, coursive, vestiaire);
  const center = (r: number) => ({ x: (rooms[r].x + rooms[r].w / 2) * CELL, z: (rooms[r].y + rooms[r].h / 2) * CELL });
  const s = center(cuve);
  const e = center(tactique);
  return {
    w: W,
    h: H,
    cells,
    roomOf,
    rooms,
    start: { x: s.x, z: s.z, yaw: -Math.PI / 2 },
    exit: { x: e.x, z: e.z },
    spawns: [],
    pickups: [],
    lights: rooms.map(r => ({ ...center(r.id), room: r.id })),
    isBoss: false,
    vault: false,
    specials: [],
    teleporters: [],
    doors: [],
    ziplines: [],
  };
}
