import { Rng } from '../core/rng';

export const CELL = 4; // taille d'une case en mètres
/**
 * Hauteur du plafond de l'arène du boss dans les zones couvertes (station, Ruche), v3.2.3 : les hôtes
 * mesurent jusqu'à 9 m et passaient à travers les 4,2 m (3,8 m) du plafond ordinaire.
 */
export const BOSS_CEILING = 10.5;

/** Salle de l'arène (étage de boss), ou -1. */
export function bossRoomId(level: Level): number {
  return level.isBoss ? (level.rooms.find(r => r.type === 'boss')?.id ?? -1) : -1;
}

/** Hauteur du plafond au point (x, z) : plus haute dans l'arène du boss ; `base` ailleurs (zone sans plafond : base). */
export function ceilingAt(level: Level | null | undefined, base: number, x: number, z: number): number {
  if (!level?.isBoss) return base;
  const id = bossRoomId(level);
  if (id < 0) return base;
  const i = Math.floor(x / CELL);
  const j = Math.floor(z / CELL);
  if (i < 0 || j < 0 || i >= level.w || j >= level.h) return base;
  return level.roomOf[j * level.w + i] === id ? Math.max(base, BOSS_CEILING) : base;
}
/** Côté de l'arène de boss, en cases. */
export const BOSS_ARENA = 24;

export const enum Cell {
  Floor = 0,
  Wall = 1,
  Pillar = 2,
  Crate = 3,
  Door = 4, // sas fermé (dynamique : n'existe qu'à l'exécution)
  Void = 5, // Puits (v3.0) : vide central, infranchissable mais transparent aux tirs et à la vue
}

export const CRATE_HEIGHT = 1.15;

export type EnemyKind =
  | 'rusher' | 'gunner' | 'flyer' | 'heavy' | 'kamikaze' | 'sniper' | 'shielder' | 'summoner'
  | 'charger' | 'leaper' | 'mortar' | 'healer' | 'swarm' | 'cloaker' | 'splitter' | 'boss';
export type RoomType = 'start' | 'exit' | 'combat' | 'loot' | 'vault' | 'boss' | 'shop' | 'challenge' | 'altar' | 'terminal';
export type SpecialKind = 'shop' | 'challenge' | 'altar' | 'terminal';

export interface Special {
  kind: SpecialKind;
  x: number;
  z: number;
  room: number;
}

export interface Room {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  type: RoomType;
  links: number[];
  /** Thème visuel et d'agencement (voir data/themes). */
  theme?: string;
  /** Salle verrouillable par des sas : embuscade, défi ou arène du boss. */
  lock?: 'ambush' | 'challenge' | 'boss';
}

export interface Door {
  i: number;
  j: number;
  room: number;
}

export interface Spawn {
  x: number;
  z: number;
  kind: EnemyKind;
  elite: boolean;
  room: number;
  /** Charognard de couloir : penché sur ce cadavre, il le fouille jusqu'à être dérangé. */
  feed?: { x: number; z: number };
}

export type PickupKind = 'health' | 'cores' | 'artifact' | 'data' | 'weapon' | 'ammo' | 'grenade';

export interface PickupSpawn {
  x: number;
  z: number;
  kind: PickupKind;
}

export interface Level {
  w: number;
  h: number;
  cells: Uint8Array;
  roomOf: Int16Array; // -1 = couloir
  rooms: Room[];
  start: { x: number; z: number; yaw: number };
  exit: { x: number; z: number };
  spawns: Spawn[];
  pickups: PickupSpawn[];
  lights: { x: number; z: number; room: number }[];
  isBoss: boolean;
  vault: boolean;
  specials: Special[];
  teleporters: { x: number; z: number }[];
  doors: Door[];
  /** Tyroliennes extérieures : remplacent certains couloirs (station). */
  ziplines: Zipline[];
  /** Puits (v3.0) : centre et rayon (en cases) du vide central. */
  void?: { ci: number; cj: number; r: number };
  /** Puits : niches scellées par une membrane (case `i, j`, murée) que l'onde du signal ouvre. */
  secrets?: Secret[];
  /** Obstacles fins posés contre les murs (accessoires muraux), ajoutés à la construction. */
  obstacles?: Obstacle[];
  /** Station : part des murs de coque des salles qui reçoivent une baie vitrée (0,3 par défaut). */
  windowChance?: number;
  /** Station : seules ces salles reçoivent des baies vitrées (toutes si absent). */
  windowRooms?: number[];
  /** Pas de superstructure de station derrière les vitres : seulement l'espace et la planète (Berceau). */
  noExterior?: boolean;
  /** Pas de traces d'abandon (sang, corps) : niveau habité (Berceau). */
  clean?: boolean;
  /** Couleur de la plateforme de sortie (vert par défaut). */
  exitColor?: number;
  /** Zones à ciel ouvert : on sort par une porte (et on arrive par une autre) au lieu d'un ascenseur. */
  exitDoor?: DoorFace;
  entryDoor?: DoorFace;
  /** Cadavres fouillés par un charognard dans les couloirs (rendus avec le sang). */
  carcasses?: { x: number; z: number; r: number }[];
  /** Points des murs déjà encombrés (accessoires, consoles) : la narration évite de s'y poser. */
  wallClutter?: { x: number; z: number }[];
}

/** Porte percée dans un mur : centre de la face, normale vers le mur (sortie de la salle). */
export interface Secret {
  i: number;
  j: number;
  /** Direction de la niche depuis la membrane. */
  di: number;
  dj: number;
  open: boolean;
}

export interface DoorFace {
  x: number;
  z: number;
  nx: number;
  nz: number;
}

export interface Obstacle {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  h: number;
}

export interface Zipline {
  a: { x: number; z: number; room: number };
  b: { x: number; z: number; room: number };
}

export interface GenOptions {
  seed: number;
  floor: number;
  boss: boolean;
  vaultChance: number;
  specials?: Partial<Record<SpecialKind, number>>; // probabilité de chaque salle spéciale
  dataCount?: number; // objectif « données » : nombre de fragments
  enemyMult?: number;
  eliteMult?: number;
  rusherBias?: number;
  extraKinds?: EnemyKind[]; // ennemis propres à la zone
  ambushChance?: number; // probabilité qu'une salle de combat soit une embuscade (sas)
  themes?: { id: string; layout: string; weight: number }[]; // thèmes de salle de la zone
  ziplines?: number; // nombre max de couloirs remplacés par des tyroliennes extérieures
  doors?: boolean; // sortie et arrivée par des portes murales (zones à ciel ouvert)
  rings?: boolean; // Puits (v3.0) : salles en anneaux autour d'un vide central
}

export function cellCenter(i: number, j: number) {
  return { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL };
}

export function worldToCell(x: number, z: number) {
  return { i: Math.floor(x / CELL), j: Math.floor(z / CELL) };
}

export function isSolid(level: Level, i: number, j: number): boolean {
  if (i < 0 || j < 0 || i >= level.w || j >= level.h) return true;
  return level.cells[j * level.w + i] !== Cell.Floor;
}

export function cellAt(level: Level, i: number, j: number): number {
  if (i < 0 || j < 0 || i >= level.w || j >= level.h) return Cell.Wall;
  return level.cells[j * level.w + i];
}

export function generateLevel(opts: GenOptions): Level {
  // Plusieurs essais au cas où la génération échoue (trop peu de salles)
  for (let attempt = 0; attempt < 20; attempt++) {
    const lvl = tryGenerate({ ...opts, seed: opts.seed + attempt * 7919 });
    if (lvl) return lvl;
  }
  throw new Error('Génération de niveau impossible');
}

function tryGenerate(opts: GenOptions): Level | null {
  const rng = new Rng(opts.seed);
  // salles plus vastes (déplacements fluides en combat) : la carte grandit d'autant
  const size = opts.boss ? 50 : Math.min(92, 48 + opts.floor * 2);
  const w = size;
  const h = size;
  const cells = new Uint8Array(w * h).fill(Cell.Wall);
  const roomOf = new Int16Array(w * h).fill(-1);
  const rooms: Room[] = [];

  const carveRoom = (r: Room) => {
    for (let j = r.y; j < r.y + r.h; j++)
      for (let i = r.x; i < r.x + r.w; i++) {
        cells[j * w + i] = Cell.Floor;
        roomOf[j * w + i] = r.id;
      }
  };

  const overlaps = (x: number, y: number, rw: number, rh: number) =>
    rooms.some(o => x < o.x + o.w + 2 && x + rw + 2 > o.x && y < o.y + o.h + 2 && y + rh + 2 > o.y);

  // Puits : vide central (rayon en cases), galerie circulaire tout autour ; les salles restent au-delà
  const ring = opts.rings && !opts.boss
    ? { ci: w / 2, cj: h / 2, r: Math.round(4 + size * 0.04) }
    : null;
  const nearVoid = (x: number, y: number, rw: number, rh: number) => {
    if (!ring) return false;
    const dx = Math.max(x - ring.ci, 0, ring.ci - (x + rw));
    const dy = Math.max(y - ring.cj, 0, ring.cj - (y + rh));
    return Math.hypot(dx, dy) < ring.r + 3.5;
  };

  if (opts.boss) {
    // Salle de départ, antichambre et arène
    // arène de 24 × 24 cases (96 m) : place pour esquiver, ondes et frappes à l'échelle
    const arena: Room = { id: 0, x: 0, y: 0, w: BOSS_ARENA, h: BOSS_ARENA, type: 'boss', links: [] };
    arena.x = Math.floor(w / 2 - arena.w / 2);
    arena.y = 4;
    rooms.push(arena);
    const ante: Room = { id: 1, x: Math.floor(w / 2) - 3, y: arena.y + arena.h + 3, w: 6, h: 5, type: 'loot', links: [] };
    rooms.push(ante);
    const start: Room = { id: 2, x: Math.floor(w / 2) - 2, y: ante.y + ante.h + 3, w: 5, h: 5, type: 'start', links: [] };
    rooms.push(start);
    arena.links.push(1);
    ante.links.push(0, 2);
    start.links.push(1);
  } else {
    const target = Math.min(24, 7 + Math.floor(opts.floor * 0.7));
    for (let tries = 0; tries < 600 && rooms.length < target; tries++) {
      const big = rng.chance(0.2);
      // 24–36 m de côté (grandes : 36–48 m) : de quoi tourner autour des ennemis
      const rw = big ? rng.int(9, 12) : rng.int(6, 9);
      const rh = big ? rng.int(9, 12) : rng.int(6, 9);
      const x = rng.int(1, w - rw - 2);
      const y = rng.int(1, h - rh - 2);
      if (overlaps(x, y, rw, rh) || nearVoid(x, y, rw, rh)) continue;
      rooms.push({ id: rooms.length, x, y, w: rw, h: rh, type: 'combat', links: [] });
    }
    if (rooms.length < 6) return null;
    // Arbre couvrant minimal (Prim) + quelques boucles
    const cx = (r: Room) => r.x + r.w / 2;
    const cy = (r: Room) => r.y + r.h / 2;
    const dist = (a: Room, b: Room) => Math.abs(cx(a) - cx(b)) + Math.abs(cy(a) - cy(b));
    const inTree = new Set<number>([0]);
    const edges: [number, number][] = [];
    while (inTree.size < rooms.length) {
      let best: [number, number] | null = null;
      let bd = Infinity;
      for (const a of inTree)
        for (const b of rooms) {
          if (inTree.has(b.id)) continue;
          const d = dist(rooms[a], b);
          if (d < bd) { bd = d; best = [a, b.id]; }
        }
      if (!best) break;
      inTree.add(best[1]);
      edges.push(best);
    }
    // Boucles : relie quelques paires proches non connectées
    for (const a of rooms)
      for (const b of rooms) {
        if (a.id >= b.id) continue;
        if (edges.some(e => (e[0] === a.id && e[1] === b.id) || (e[0] === b.id && e[1] === a.id))) continue;
        if (dist(a, b) < 20 && rng.chance(0.18)) edges.push([a.id, b.id]);
      }
    for (const [a, b] of edges) {
      rooms[a].links.push(b);
      rooms[b].links.push(a);
    }
  }

  for (const r of rooms) carveRoom(r);

  // Tyroliennes : quelques liaisons longues passent par l'extérieur au lieu d'un couloir.
  // Tirage séparé pour ne pas perturber le reste de la génération.
  const zipEdges = new Set<string>();
  const zipPads: { a: { i: number; j: number; room: number }; b: { i: number; j: number; room: number } }[] = [];
  const reserved = new Set<number>();
  const zipLink = new Map<number, number>();
  if (opts.ziplines && !opts.boss) {
    const zr = new Rng(opts.seed ^ 0x2b1d);
    const span = (a: Room, b: Room) => Math.abs(a.x + a.w / 2 - b.x - b.w / 2) + Math.abs(a.y + a.h / 2 - b.y - b.h / 2);
    const cands: [Room, Room][] = [];
    for (const a of rooms) for (const bid of a.links) if (a.id < bid && span(a, rooms[bid]) >= 11) cands.push([a, rooms[bid]]);
    zr.shuffle(cands);
    const used = new Set<number>();
    for (const [a, b] of cands) {
      if (zipPads.length >= opts.ziplines) break;
      if (used.has(a.id) || used.has(b.id)) continue; // une seule tyrolienne par salle
      // case de bord de salle tournée vers l'autre salle
      const pad = (r: Room, o: Room) => {
        const ti = Math.floor(o.x + o.w / 2);
        const tj = Math.floor(o.y + o.h / 2);
        const dx = ti - (r.x + r.w / 2);
        const dz = tj - (r.y + r.h / 2);
        let i = Math.floor(r.x + r.w / 2);
        let j = Math.floor(r.y + r.h / 2);
        if (Math.abs(dx) * r.h > Math.abs(dz) * r.w) i = dx > 0 ? r.x + r.w - 1 : r.x;
        else j = dz > 0 ? r.y + r.h - 1 : r.y;
        return { i, j, room: r.id };
      };
      const pa = pad(a, b);
      const pb = pad(b, a);
      used.add(a.id);
      used.add(b.id);
      zipEdges.add(`${a.id}-${b.id}`);
      zipPads.push({ a: pa, b: pb });
      const ka = pa.j * w + pa.i;
      const kb = pb.j * w + pb.i;
      zipLink.set(ka, kb);
      zipLink.set(kb, ka);
      reserved.add(ka);
      reserved.add(kb);
    }
  }

  // Couloirs en L entre les centres des salles reliées
  const carved = new Set<string>();
  for (const a of rooms)
    for (const bid of a.links) {
      const key = a.id < bid ? `${a.id}-${bid}` : `${bid}-${a.id}`;
      if (carved.has(key)) continue;
      carved.add(key);
      if (zipEdges.has(key)) continue;
      const b = rooms[bid];
      const ax = Math.floor(a.x + a.w / 2);
      const ay = Math.floor(a.y + a.h / 2);
      const bx = Math.floor(b.x + b.w / 2);
      const by = Math.floor(b.y + b.h / 2);
      const wide = !opts.boss && rng.chance(0.5);
      const horizontalFirst = rng.chance(0.5);
      const dig = (i: number, j: number) => {
        if (i <= 0 || j <= 0 || i >= w - 1 || j >= h - 1) return;
        cells[j * w + i] = Cell.Floor;
      };
      const line = (x0: number, y0: number, x1: number, y1: number) => {
        const dx = Math.sign(x1 - x0);
        const dy = Math.sign(y1 - y0);
        let x = x0;
        let y = y0;
        for (;;) {
          dig(x, y);
          if (wide) dig(x + (dy !== 0 ? 1 : 0), y + (dx !== 0 ? 1 : 0));
          if (x === x1 && y === y1) break;
          if (x !== x1) x += dx;
          else y += dy;
        }
      };
      if (horizontalFirst) {
        line(ax, ay, bx, ay);
        line(bx, ay, bx, by);
      } else {
        line(ax, ay, ax, by);
        line(ax, by, bx, by);
      }
    }

  // Puits : galeries circulaires (autour du vide, puis un anneau extérieur sur les grandes cartes),
  // puis le vide lui-même, qui coupe les couloirs qui le traversaient : ils débouchent sur la galerie
  if (ring) {
    const annulus = (r0: number, r1: number) => {
      for (let j = 1; j < h - 1; j++)
        for (let i = 1; i < w - 1; i++) {
          const d = Math.hypot(i + 0.5 - ring.ci, j + 0.5 - ring.cj);
          if (d >= r0 && d < r1 && cells[j * w + i] === Cell.Wall) cells[j * w + i] = Cell.Floor;
        }
    };
    annulus(ring.r, ring.r + 2.6);
    const outer = ring.r + 2.6 + (w / 2 - ring.r - 2.6) * 0.55;
    if (w >= 64) annulus(outer, outer + 1.6);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (Math.hypot(i + 0.5 - ring.ci, j + 0.5 - ring.cj) < ring.r) cells[j * w + i] = Cell.Void;
  }

  // Puits, étage d'hôte : le fond du puits. Îlot central (où se tient l'hôte) cerné par un anneau de
  // vide, relié au reste de l'arène par quatre passerelles de deux cases
  let arenaVoid: { ci: number; cj: number; r: number } | null = null;
  if (opts.rings && opts.boss) {
    const a = rooms[0];
    const ci = a.x + a.w / 2;
    const cj = a.y + a.h / 2;
    arenaVoid = { ci, cj, r: 5.6 };
    for (let j = a.y; j < a.y + a.h; j++)
      for (let i = a.x; i < a.x + a.w; i++) {
        const d = Math.hypot(i + 0.5 - ci, j + 0.5 - cj);
        const bridge = Math.abs(i + 0.5 - ci) < 1 || Math.abs(j + 0.5 - cj) < 1;
        if (d >= 2.6 && d < arenaVoid.r && !bridge) cells[j * w + i] = Cell.Void;
      }
  }

  // Distances BFS depuis une salle pour choisir départ et sortie
  const bfs = (si: number, sj: number) => {
    const d = new Int32Array(w * h).fill(-1);
    const q: number[] = [sj * w + si];
    d[sj * w + si] = 0;
    for (let k = 0; k < q.length; k++) {
      const c = q[k];
      const i = c % w;
      const j = (c / w) | 0;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
        const n = nj * w + ni;
        if (d[n] >= 0 || cells[n] !== Cell.Floor) continue;
        d[n] = d[c] + 1;
        q.push(n);
      }
      const z = zipLink.get(c);
      if (z !== undefined && d[z] < 0) {
        d[z] = d[c] + 6;
        q.push(z);
      }
    }
    return d;
  };

  const center = (r: Room) => ({ i: Math.floor(r.x + r.w / 2), j: Math.floor(r.y + r.h / 2) });
  let startRoom: Room;
  let exitRoom: Room;
  if (opts.boss) {
    startRoom = rooms[2];
    exitRoom = rooms[0];
  } else {
    // départ : salle la plus petite d'un bord ; sortie : la plus lointaine
    startRoom = rooms.reduce((a, b) => (a.w * a.h <= b.w * b.h ? a : b));
    startRoom.type = 'start';
    const sc = center(startRoom);
    const d = bfs(sc.i, sc.j);
    exitRoom = rooms.reduce((a, b) => {
      const da = d[center(a).j * w + center(a).i];
      const db = d[center(b).j * w + center(b).i];
      return db > da ? b : a;
    });
    exitRoom.type = 'exit';
    // Coffre à artefact : une salle cul-de-sac
    if (rng.chance(opts.vaultChance)) {
      const leaves = rooms.filter(r => r.type === 'combat' && r.links.length === 1);
      const pool = leaves.length ? leaves : rooms.filter(r => r.type === 'combat');
      if (pool.length) rng.pick(pool).type = 'vault';
    }
    // Salles spéciales (boutique, défi, autel, terminal), de préférence en cul-de-sac
    for (const kind of ['shop', 'challenge', 'altar', 'terminal'] as SpecialKind[]) {
      if (!rng.chance(opts.specials?.[kind] ?? 0)) continue;
      const pool = rooms.filter(r => r.type === 'combat');
      if (pool.length < 3) break;
      const leaves = pool.filter(r => r.links.length === 1);
      rng.pick(leaves.length ? leaves : pool).type = kind;
    }
    // Salles de ravitaillement
    const combats = rooms.filter(r => r.type === 'combat');
    rng.shuffle(combats);
    for (let k = 0; k < Math.max(1, Math.floor(combats.length / 4)); k++) combats[k].type = 'loot';
  }

  // Décor bloquant : piliers et caisses, en vérifiant la connexité
  const startC = center(startRoom);
  const floorCount = () => {
    let n = 0;
    for (let k = 0; k < cells.length; k++) if (cells[k] === Cell.Floor) n++;
    return n;
  };
  const reachableAll = () => {
    const d = bfs(startC.i, startC.j);
    let reach = 0;
    for (let k = 0; k < cells.length; k++) if (cells[k] === Cell.Floor && d[k] >= 0) reach++;
    return reach === floorCount();
  };
  // Puits : une galerie circulaire peut rester isolée dans la roche (aucun couloir ne la croise), et un
  // couloir coupé par le vide peut isoler une salle. On relie chaque morceau isolé au reste par le plus
  // court chemin creusé dans la roche (jamais à travers le vide).
  if (ring)
    for (let pass = 0; pass < 40; pass++) {
      const d = bfs(startC.i, startC.j);
      let seed = -1;
      for (let k = 0; k < cells.length; k++) if (cells[k] === Cell.Floor && d[k] < 0) { seed = k; break; }
      if (seed < 0) break;
      // morceau isolé (case de départ comprise), puis BFS à travers la roche vers une case atteinte
      const prev = new Int32Array(w * h).fill(-2);
      const q: number[] = [];
      const comp: number[] = [seed];
      prev[seed] = -1;
      for (let c = 0; c < comp.length; c++) {
        const k = comp[c];
        q.push(k);
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const n = k + dj * w + di;
          if (prev[n] === -2 && cells[n] === Cell.Floor) {
            prev[n] = -1;
            comp.push(n);
          }
        }
      }
      let hit = -1;
      for (let c = 0; c < q.length && hit < 0; c++) {
        const k = q[c];
        const i = k % w;
        const j = (k / w) | 0;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ni = i + di;
          const nj = j + dj;
          if (ni < 1 || nj < 1 || ni >= w - 1 || nj >= h - 1) continue;
          const n = nj * w + ni;
          if (prev[n] !== -2 || cells[n] === Cell.Void) continue;
          prev[n] = k;
          if (cells[n] === Cell.Floor && d[n] >= 0) {
            hit = n;
            break;
          }
          q.push(n);
        }
      }
      if (hit < 0) return null;
      for (let k = prev[hit]; k >= 0 && cells[k] !== Cell.Floor; k = prev[k]) cells[k] = Cell.Floor;
    }
  if (ring && !reachableAll()) return null;
  const isDoorway = (i: number, j: number) => {
    // case de salle adjacente à un couloir (hors salle)
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = (j + dj) * w + (i + di);
      if (cells[n] === Cell.Floor && roomOf[n] === -1) return true;
    }
    return false;
  };
  // Thèmes : une ambiance par salle, différente de ses voisines si possible
  const themes = opts.themes ?? [];
  if (themes.length)
    for (const r of rooms) {
      if (r.type === 'boss') continue;
      const used = new Set(r.links.map(l => rooms[l].theme).filter(Boolean));
      const pool = themes.filter(t => !used.has(t.id));
      r.theme = rng.weighted(pool.length ? pool : themes, t => t.weight).id;
    }
  const layoutOf = (r: Room) => themes.find(t => t.id === r.theme)?.layout ?? 'columns';
  const inRect = (r: Room, i: number, j: number) => i >= r.x && j >= r.y && i < r.x + r.w && j < r.y + r.h;
  const nearCenter = (r: Room, i: number, j: number) => {
    const c = center(r);
    if (reserved.has(j * w + i)) return true; // pad de tyrolienne
    return Math.abs(i - c.i) + Math.abs(j - c.j) <= 1;
  };
  const solidAt = (i: number, j: number) => i < 0 || j < 0 || i >= w || j >= h || cells[j * w + i] !== Cell.Floor;
  /** Recoin : case de sol fermée sur trois côtés (on s'y coince en reculant). */
  const pocket = (i: number, j: number) => {
    if (solidAt(i, j)) return false;
    let n = 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (solidAt(i + di, j + dj)) n++;
    return n >= 3;
  };
  /** Pose un obstacle si la case est libre, hors passage, sans créer de recoin, et que tout reste
   *  accessible (`nook` : recoins tolérés, pour les terrasses qu'on escalade). */
  const block = (r: Room, i: number, j: number, kind: Cell, nook = false) => {
    if (!inRect(r, i, j) || nearCenter(r, i, j)) return false;
    const k = j * w + i;
    if (cells[k] !== Cell.Floor || isDoorway(i, j)) return false;
    cells[k] = kind;
    let bad = false;
    if (!nook)
      for (let dj = -1; dj <= 1 && !bad; dj++) for (let di = -1; di <= 1 && !bad; di++) if ((di || dj) && pocket(i + di, j + dj)) bad = true;
    if (bad || !reachableAll()) {
      cells[k] = Cell.Floor;
      return false;
    }
    return true;
  };
  for (const r of rooms) {
    if (r.type === 'start') continue;
    const area = r.w * r.h;
    if (r.type === 'boss') {
      // piliers symétriques (couronne extérieure et intérieure) et îlots de caisses pour se couvrir ;
      // le centre et l'axe d'entrée restent dégagés
      const pillars = [[4, 4], [19, 4], [4, 19], [19, 19], [8, 8], [15, 8], [8, 15], [15, 15], [2, 11], [21, 12], [11, 2]];
      for (const [oi, oj] of pillars) if (cells[(r.y + oj) * w + r.x + oi] === Cell.Floor) cells[(r.y + oj) * w + r.x + oi] = Cell.Pillar;
      const crates = [[6, 11], [6, 12], [17, 11], [17, 12], [10, 17], [14, 17], [3, 7], [20, 16], [7, 21], [16, 21], [12, 5]];
      for (const [oi, oj] of crates) if (cells[(r.y + oj) * w + r.x + oi] === Cell.Floor) cells[(r.y + oj) * w + r.x + oi] = Cell.Crate;
      continue;
    }
    // Angles découpés : salles en L, en T ou en croix
    if ((r.type === 'combat' || r.type === 'loot') && r.w >= 8 && r.h >= 8 && rng.chance(0.35)) {
      const corners = rng.shuffle([[0, 0], [1, 0], [0, 1], [1, 1]]).slice(0, rng.chance(0.4) ? 2 : 1);
      for (const [cxSide, cySide] of corners) {
        const cw = rng.int(1, Math.max(1, Math.floor(r.w / 3)));
        const ch = rng.int(1, Math.max(1, Math.floor(r.h / 3)));
        const cut: number[] = [];
        let ok = true;
        for (let dj = 0; dj < ch && ok; dj++)
          for (let di = 0; di < cw; di++) {
            const i = cxSide ? r.x + r.w - 1 - di : r.x + di;
            const j = cySide ? r.y + r.h - 1 - dj : r.y + dj;
            if (isDoorway(i, j) || nearCenter(r, i, j)) { ok = false; break; }
            cut.push(j * w + i);
          }
        if (!ok) continue;
        for (const k of cut) cells[k] = Cell.Wall;
        if (!reachableAll()) for (const k of cut) cells[k] = Cell.Floor;
      }
    }
    const lay = layoutOf(r);
    const x0 = r.x + 1;
    const x1 = r.x + r.w - 2;
    const y0 = r.y + 1;
    const y1 = r.y + r.h - 2;
    if (lay === 'rows' && r.w >= 5 && r.h >= 5) {
      // rangées de baies avec allées transversales
      const alongX = r.w >= r.h;
      if (alongX) {
        for (let j = y0; j <= y1; j += 3) for (let i = x0; i <= x1; i++) if ((i - r.x) % 4 !== 0) block(r, i, j, Cell.Pillar);
      } else {
        for (let i = x0; i <= x1; i += 3) for (let j = y0; j <= y1; j++) if ((j - r.y) % 4 !== 0) block(r, i, j, Cell.Pillar);
      }
    } else if (lay === 'terraces' && r.w >= 5 && r.h >= 5) {
      // Cité : terrasses à hauteur de marche bâtisseuse le long des deux grands murs
      // (on y monte d'un bond : position haute), allées de passage tous les 4 m
      const alongX = r.w >= r.h;
      const len = alongX ? r.w : r.h;
      for (const side of [0, 1]) {
        if (side === 1 && rng.chance(0.4)) continue;
        for (let t = 0; t < len; t++) {
          if (t % 5 === 2) continue;
          for (let d = 0; d < 2; d++) {
            const off = side ? (alongX ? r.h : r.w) - 1 - d : d;
            const i = alongX ? r.x + t : r.x + off;
            const j = alongX ? r.y + off : r.y + t;
            block(r, i, j, Cell.Crate, true);
          }
        }
      }
    } else if (lay === 'grid' && r.w >= 5 && r.h >= 5) {
      // bacs en damier (franchissables)
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) if ((i - r.x) % 3 === 1 && (j - r.y) % 3 === 1) block(r, i, j, Cell.Crate);
    } else if (lay === 'ring' && r.w >= 5 && r.h >= 5) {
      // couronne autour du centre
      const c = center(r);
      const d = Math.min(r.w, r.h) >= 7 ? 2 : 1;
      for (const [di, dj] of [[-d, -d], [d, -d], [-d, d], [d, d]]) block(r, c.i + di, c.j + dj, Cell.Pillar);
      if (d === 2) for (const [di, dj] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) block(r, c.i + di, c.j + dj, Cell.Crate);
    } else if (lay === 'clusters') {
      // îlots de 2×2 : caisses et une pile haute
      const n = 1 + Math.floor(area / 22);
      for (let c = 0; c < n; c++) {
        const ai = rng.int(x0, Math.max(x0, x1 - 1));
        const aj = rng.int(y0, Math.max(y0, y1 - 1));
        const tall = rng.int(0, 3);
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([di, dj], k) => {
          if (k === 3 && rng.chance(0.4)) return;
          block(r, ai + di, aj + dj, k === tall && rng.chance(0.6) ? Cell.Pillar : Cell.Crate);
        });
      }
    } else if (lay === 'perimeter' && r.w >= 5 && r.h >= 5) {
      // équipements alignés le long des murs, centre dégagé
      for (let i = r.x + 1; i < r.x + r.w - 1; i += 3) {
        if (rng.chance(0.75)) block(r, i, r.y, Cell.Pillar);
        if (rng.chance(0.75)) block(r, i, r.y + r.h - 1, Cell.Pillar);
      }
      for (let j = r.y + 1; j < r.y + r.h - 1; j += 3) {
        if (rng.chance(0.75)) block(r, r.x, j, Cell.Pillar);
        if (rng.chance(0.75)) block(r, r.x + r.w - 1, j, Cell.Pillar);
      }
      for (let c = 0; c < Math.floor(area / 25); c++) block(r, rng.int(x0, x1), rng.int(y0, y1), Cell.Crate);
    } else if (lay === 'sparse') {
      for (let c = 0; c < Math.floor(area / 18) + 1; c++) block(r, rng.int(x0, x1), rng.int(y0, y1), Cell.Crate);
    } else {
      // colonnes : deux piliers en diagonale + caisses éparses
      if (r.w >= 6 && r.h >= 6 && rng.chance(0.6)) {
        const oi = 1 + rng.int(1, 2);
        const oj = 1 + rng.int(1, 2);
        block(r, r.x + oi, r.y + oj, Cell.Pillar);
        block(r, r.x + r.w - 1 - oi, r.y + r.h - 1 - oj, Cell.Pillar);
      }
      const crates = Math.floor(area / 13) + rng.int(0, 2);
      for (let c = 0; c < crates; c++) block(r, rng.int(x0, x1), rng.int(y0, y1), Cell.Crate);
    }
  }

  // Lumières : centre de chaque salle (+ coins pour les grandes)
  const lights: Level['lights'] = [];
  for (const r of rooms) {
    const c = { x: (r.x + r.w / 2) * CELL, z: (r.y + r.h / 2) * CELL };
    if (r.w * r.h >= 49) {
      let n = 0;
      for (const [fx, fz] of [[0.28, 0.28], [0.72, 0.72], [0.28, 0.72], [0.72, 0.28]]) {
        const lx = (r.x + r.w * fx) * CELL;
        const lz = (r.y + r.h * fz) * CELL;
        const lc = cells[Math.floor(lz / CELL) * w + Math.floor(lx / CELL)];
        if (lc !== Cell.Floor && lc !== Cell.Crate) continue; // pas de lampe dans un angle découpé
        lights.push({ x: lx, z: lz, room: r.id });
        n++;
      }
      if (!n) lights.push({ ...c, room: r.id });
    } else lights.push({ ...c, room: r.id });
  }
  // Lumières de couloir espacées
  let corridorTick = 0;
  for (let j = 1; j < h - 1; j++)
    for (let i = 1; i < w - 1; i++) {
      const k = j * w + i;
      if (cells[k] !== Cell.Floor || roomOf[k] !== -1) continue;
      if (corridorTick++ % 7 === 0) lights.push({ ...cellCenter(i, j), room: -1 });
    }

  // Ennemis
  const spawns: Spawn[] = [];
  const freeCells = (r: Room) => {
    const out: { i: number; j: number }[] = [];
    for (let j = r.y; j < r.y + r.h; j++)
      for (let i = r.x; i < r.x + r.w; i++) if (cells[j * w + i] === Cell.Floor && !reserved.has(j * w + i)) out.push({ i, j });
    return rng.shuffle(out);
  };
  const kinds: EnemyKind[] = ['rusher', 'gunner', 'flyer', 'heavy', ...(opts.extraKinds ?? [])];
  // 15 types par zone : les 4 de base, puis les autres types de la zone apparaissent deux
  // par deux, dans l'ordre de la zone (étage 1 : 2 types de plus, … étage 6 : les 15)
  const extraOrder = opts.extraKinds ?? [];
  const weight = (k: EnemyKind) => {
    const f = opts.floor;
    const idx = extraOrder.indexOf(k);
    if (idx >= 0) {
      const from = 1 + Math.floor(idx / 2);
      if (f < from) return 0;
      return (k === 'swarm' ? 6 : 9) + Math.min(8, (f - from) * 0.8);
    }
    if (k === 'rusher') return 28;
    if (k === 'gunner') return 28;
    if (k === 'flyer') return f >= 2 ? 16 + f * 0.5 : 12;
    if (k === 'heavy') return f >= 2 ? 6 + f : 0;
    return 0;
  };
  // salles ~1,7× plus vastes qu'avant : densité réduite d'autant (≈ +20 % d'ennemis par salle)
  const density = Math.min(0.2, 0.085 + opts.floor * 0.01);
  const eliteChance = Math.min(0.45, 0.06 + opts.floor * 0.012);
  const pickups: PickupSpawn[] = [];
  for (const r of rooms) {
    const free = freeCells(r);
    const at = (c: { i: number; j: number }) => cellCenter(c.i, c.j);
    if (r.type === 'start') continue;
    if (r.type === 'boss') {
      // au fond du puits, l'hôte attend sur l'îlot central
      const c = arenaVoid ? { x: (r.x + r.w / 2) * CELL, z: (r.y + r.h / 2) * CELL } : cellCenter(Math.floor(r.x + r.w / 2), r.y + 9);
      spawns.push({ ...c, kind: 'boss', elite: true, room: r.id });
      continue;
    }
    if (r.type === 'shop' || r.type === 'challenge' || r.type === 'altar' || r.type === 'terminal') continue;
    let count = Math.round(free.length * density * (opts.enemyMult ?? 1) * rng.range(0.8, 1.25));
    if (r.type === 'loot') count = Math.max(1, Math.floor(count * 0.6));
    if (r.type === 'exit') count = Math.max(2, count);
    if (r.type === 'vault') count = Math.max(2, Math.floor(count * 0.8));
    const used = new Set<EnemyKind>();
    for (let n = 0; n < count && free.length > 2; n++) {
      const c = free.pop()!;
      let kind = rng.chance(opts.rusherBias ?? 0) ? 'rusher' : rng.weighted(kinds, weight);
      // groupes mixtes : au-delà de deux ennemis, on évite une salle d'un seul type
      if (n >= 2 && used.size === 1 && used.has(kind)) {
        const others = kinds.filter(k => !used.has(k) && weight(k) > 0);
        if (others.length) kind = rng.weighted(others, weight);
      }
      used.add(kind);
      spawns.push({ ...at(c), kind, elite: r.type === 'vault' ? n < 2 : rng.chance(eliteChance * (opts.eliteMult ?? 1)), room: r.id });
      // l'essaim arrive en meute (la meute compte dans l'effectif de la salle)
      if (kind === 'swarm')
        for (let m = 0; m < 3 && free.length > 2; m++, n++) {
          const c2 = free.pop()!;
          spawns.push({ ...at(c2), kind: 'swarm', elite: false, room: r.id });
        }
    }
    if (r.type === 'loot' && free.length > 3) {
      if (opts.floor >= 2 && rng.chance(0.4)) pickups.push({ ...at(free.pop()!), kind: 'weapon' });
      // soins et munitions réduits de 40 % (grenades inchangées)
      if (rng.chance(0.4)) pickups.push({ ...at(free.pop()!), kind: rng.chance(0.375) ? 'ammo' : 'grenade' });
      if (rng.chance(0.6)) pickups.push({ ...at(free.pop()!), kind: 'health' });
      pickups.push({ ...at(free.pop()!), kind: 'cores' });
      if (rng.chance(0.24)) pickups.push({ ...at(free.pop()!), kind: 'health' });
    } else if (r.type === 'combat' && free.length > 1 && rng.chance(0.25)) {
      pickups.push({ ...at(free.pop()!), kind: rng.chance(0.3) ? 'health' : 'cores' });
    }
    if (r.type === 'vault') {
      const c = cellCenter(Math.floor(r.x + r.w / 2), Math.floor(r.y + r.h / 2));
      // libère la case centrale si un décor l'occupe
      cells[Math.floor(r.y + r.h / 2) * w + Math.floor(r.x + r.w / 2)] = Cell.Floor;
      pickups.push({ ...c, kind: 'artifact' });
    }
  }
  // plafond de performance : au-delà, on garde les élites et on retire des ennemis communs
  const MAX_ENEMIES = 72;
  while (spawns.length > MAX_ENEMIES) {
    const commons = spawns.map((sp, idx) => (sp.elite ? -1 : idx)).filter(idx => idx >= 0);
    if (!commons.length) break;
    spawns.splice(rng.pick(commons), 1);
  }
  // Charognards de couloir : quelques ennemis isolés (1 à 3 par étage), penchés sur un cadavre
  // qu'ils fouillent de temps en temps. Tirage séparé pour ne pas perturber le reste.
  const carcasses: { x: number; z: number; r: number }[] = [];
  if (!opts.boss) {
    const cr = new Rng(opts.seed ^ 0x5ca7);
    const ds = bfs(startC.i, startC.j);
    const nearRoom = (i: number, j: number) => {
      for (let dj = -2; dj <= 2; dj++)
        for (let di = -2; di <= 2; di++) {
          const ni = i + di;
          const nj = j + dj;
          if (ni >= 0 && nj >= 0 && ni < w && nj < h && roomOf[nj * w + ni] >= 0) return true;
        }
      return false;
    };
    const cands: { i: number; j: number; hz: boolean }[] = [];
    for (let j = 1; j < h - 1; j++)
      for (let i = 1; i < w - 1; i++) {
        const k = j * w + i;
        if (cells[k] !== Cell.Floor || roomOf[k] !== -1 || reserved.has(k) || ds[k] < 10 || nearRoom(i, j)) continue;
        // tronçon droit : le corps est couché dans l'axe du couloir
        const hz = !solidAt(i - 1, j) && !solidAt(i + 1, j);
        const vt = !solidAt(i, j - 1) && !solidAt(i, j + 1);
        if (hz || vt) cands.push({ i, j, hz });
      }
    cr.shuffle(cands);
    const want = Math.min(3, 1 + Math.floor(rooms.length / 9));
    for (const c of cands) {
      if (carcasses.length >= want) break;
      const cc = cellCenter(c.i, c.j);
      if (carcasses.some(o => Math.hypot(o.x - cc.x, o.z - cc.z) < 40)) continue;
      carcasses.push({ ...cc, r: (c.hz ? 0 : Math.PI / 2) + cr.range(-0.3, 0.3) });
      const n = opts.floor >= 6 && cr.chance(0.3) ? 2 : 1;
      for (let m = 0; m < n; m++) {
        const side = m ? -1 : cr.chance(0.5) ? 1 : -1;
        const off = 1.15 * side;
        const kind: EnemyKind = cr.chance(0.6) || opts.floor < 2 ? 'rusher' : opts.floor >= 3 && cr.chance(0.4) ? 'heavy' : 'gunner';
        spawns.push({ x: cc.x + (c.hz ? off : cr.range(-0.5, 0.5)), z: cc.z + (c.hz ? cr.range(-0.5, 0.5) : off), kind, elite: false, room: -1, feed: { x: cc.x, z: cc.z } });
      }
    }
  }
  if (opts.boss) {
    const ante = rooms[1];
    const fc = freeCells(ante);
    pickups.push({ ...cellCenter(fc[0].i, fc[0].j), kind: 'health' });
    pickups.push({ ...cellCenter(fc[1].i, fc[1].j), kind: 'health' });
    pickups.push({ ...cellCenter(fc[2].i, fc[2].j), kind: 'cores' });
  }

  // Salles spéciales : point d'interaction au centre (libéré du décor)
  const specials: Special[] = [];
  for (const r of rooms) {
    if (r.type !== 'shop' && r.type !== 'challenge' && r.type !== 'altar' && r.type !== 'terminal') continue;
    const c = center(r);
    cells[c.j * w + c.i] = Cell.Floor;
    specials.push({ kind: r.type, ...cellCenter(c.i, c.j), room: r.id });
  }
  // Fragments de données (objectif secondaire)
  if (opts.dataCount) {
    const pool = rng.shuffle(rooms.filter(r => r.type === 'combat' || r.type === 'loot' || r.type === 'exit'));
    for (let k = 0; k < Math.min(opts.dataCount, pool.length); k++) {
      const fc = freeCells(pool[k]);
      if (fc.length) pickups.push({ ...cellCenter(fc[0].i, fc[0].j), kind: 'data' });
    }
  }
  // Téléporteurs dans les grands étages : une salle proche du départ ↔ une salle aux trois quarts du chemin
  const teleporters: { x: number; z: number }[] = [];
  if (!opts.boss && rooms.length >= 12) {
    const d = bfs(startC.i, startC.j);
    const dist = (r: Room) => d[center(r).j * w + center(r).i];
    const dExit = dist(exitRoom);
    const cands = rooms.filter(r => (r.type === 'combat' || r.type === 'loot') && dist(r) > 0);
    if (cands.length >= 2 && dExit > 30) {
      const a = cands.reduce((x, y) => (dist(y) < dist(x) ? y : x));
      const b = cands.filter(r => r !== a).reduce((x, y) => (Math.abs(dist(y) - dExit * 0.75) < Math.abs(dist(x) - dExit * 0.75) ? y : x));
      for (const r of [a, b]) {
        const c = center(r);
        cells[c.j * w + c.i] = Cell.Floor;
        teleporters.push(cellCenter(c.i, c.j));
      }
    }
  }

  // Sas : cases de couloir adjacentes aux salles verrouillables
  const doors: Door[] = [];
  const doorCellsOf = (r: Room) => {
    const out: { i: number; j: number }[] = [];
    for (let j = r.y - 1; j <= r.y + r.h; j++)
      for (let i = r.x - 1; i <= r.x + r.w; i++) {
        const inX = i >= r.x && i < r.x + r.w;
        const inY = j >= r.y && j < r.y + r.h;
        if (inX === inY) continue; // intérieur ou coin
        if (i <= 0 || j <= 0 || i >= w - 1 || j >= h - 1) continue;
        const k = j * w + i;
        if (cells[k] === Cell.Floor && roomOf[k] === -1) out.push({ i, j });
      }
    return out;
  };
  for (const r of rooms) {
    if (r.type === 'boss') r.lock = 'boss';
    else if (r.type === 'challenge') r.lock = 'challenge';
    else if (r.type === 'combat' && r.w * r.h >= 20 && rng.chance(opts.ambushChance ?? 0)) r.lock = 'ambush';
    if (!r.lock) continue;
    const dc = doorCellsOf(r);
    // couloir longeant la salle : trop de sas, on renonce à l'embuscade
    if (!dc.length || (r.lock === 'ambush' && dc.length > 6)) {
      r.lock = undefined;
      continue;
    }
    for (const c of dc) doors.push({ ...c, room: r.id });
  }

  let sc = cellCenter(startC.i, startC.j);
  const ec = center(exitRoom);
  // Sortie : au centre de la salle (libérée si besoin)
  const exitJ = opts.boss ? exitRoom.y + exitRoom.h - 4 : ec.j;
  cells[exitJ * w + ec.i] = Cell.Floor;
  let exitPos = cellCenter(ec.i, exitJ);
  let yaw = Math.atan2(-(exitPos.x - sc.x), -(exitPos.z - sc.z));
  // Portes murales : la sortie est une porte dans le mur de la salle de sortie (la plus loin du
  // départ), l'arrivée une porte dans un mur de la salle de départ, dos à la porte.
  let exitDoor: DoorFace | undefined;
  let entryDoor: DoorFace | undefined;
  if (opts.doors) {
    // seules les cases de sol déjà accessibles à pied depuis le départ (pas derrière une terrasse)
    const reach = bfs(startC.i, startC.j);
    const faces = (r: Room) => {
      const out: { i: number; j: number; di: number; dj: number }[] = [];
      for (let j = r.y; j < r.y + r.h; j++)
        for (let i = r.x; i < r.x + r.w; i++) {
          if (isDoorway(i, j) || cells[j * w + i] !== Cell.Floor || reach[j * w + i] < 0) continue;
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ni = i + di;
            const nj = j + dj;
            if (ni <= 0 || nj <= 0 || ni >= w - 1 || nj >= h - 1) continue;
            if (cells[nj * w + ni] !== Cell.Wall) continue;
            // la case devant la porte et ses voisines le long du mur ne doivent pas être des passages
            if (isDoorway(i + dj, j + di) || isDoorway(i - dj, j - di)) continue;
            out.push({ i, j, di, dj });
          }
        }
      return out;
    };
    const toFace = (f: { i: number; j: number; di: number; dj: number }): DoorFace => {
      const c = cellCenter(f.i, f.j);
      return { x: c.x + (f.di * CELL) / 2, z: c.z + (f.dj * CELL) / 2, nx: f.di, nz: f.dj };
    };
    const ef = faces(exitRoom);
    if (ef.length) {
      const far = ef.reduce((a, b) => {
        const ca = cellCenter(a.i, a.j);
        const cb = cellCenter(b.i, b.j);
        return Math.hypot(cb.x - sc.x, cb.z - sc.z) > Math.hypot(ca.x - sc.x, ca.z - sc.z) ? b : a;
      });
      cells[far.j * w + far.i] = Cell.Floor;
      exitDoor = toFace(far);
      // point de déclenchement : juste devant le battant
      exitPos = { x: exitDoor.x - far.di * 1.1, z: exitDoor.z - far.dj * 1.1 };
    }
    const sf = faces(startRoom).filter(f => !exitDoor || Math.hypot(toFace(f).x - exitDoor.x, toFace(f).z - exitDoor.z) > 8);
    if (sf.length) {
      const f = sf[rng.int(0, sf.length - 1)];
      cells[f.j * w + f.i] = Cell.Floor;
      entryDoor = toFace(f);
      sc = { x: entryDoor.x - f.di * 1.6, z: entryDoor.z - f.dj * 1.6 };
      // dos à la porte, face à la salle
      yaw = Math.atan2(f.di, f.dj);
    }
  }

  // Puits : niches cachées (2 × 2 cases taillées dans la roche pleine), scellées par une membrane
  // que l'onde du signal dissout ; une récompense attend au fond. Tirage séparé.
  const secrets: Secret[] = [];
  if (ring) {
    const sr = new Rng(opts.seed ^ 0x5ec7);
    const wallAt = (i: number, j: number) => i > 0 && j > 0 && i < w - 1 && j < h - 1 && cells[j * w + i] === Cell.Wall;
    const cands: { i: number; j: number; di: number; dj: number; px: number; pz: number }[] = [];
    for (let j = 2; j < h - 2; j++)
      for (let i = 2; i < w - 2; i++) {
        if (cells[j * w + i] !== Cell.Floor || roomOf[j * w + i] < -1) continue;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const si = i + di;
          const sj = j + dj;
          const px = dj; // perpendiculaire
          const pz = di;
          if (!wallAt(si, sj) || !wallAt(si + px, sj + pz) || !wallAt(si - px, sj - pz)) continue;
          // niche : 2 cases de profondeur × 2 de large, entourée de roche pleine
          let ok = true;
          for (let d = 1; d <= 3 && ok; d++)
            for (let l = -1; l <= 2 && ok; l++) if (!wallAt(si + di * d + px * l, sj + dj * d + pz * l)) ok = false;
          if (ok) cands.push({ i: si, j: sj, di, dj, px, pz });
        }
      }
    sr.shuffle(cands);
    for (const c of cands) {
      if (secrets.length >= 2 + (opts.floor >= 10 ? 1 : 0)) break;
      if (secrets.some(o => Math.abs(o.i - c.i) + Math.abs(o.j - c.j) < 14)) continue;
      for (let d = 1; d <= 2; d++)
        for (let l = 0; l <= 1; l++) {
          const k = (c.j + c.dj * d + c.pz * l) * w + c.i + c.di * d + c.px * l;
          cells[k] = Cell.Floor;
          roomOf[k] = -2;
        }
      secrets.push({ i: c.i, j: c.j, di: c.di, dj: c.dj, open: false });
      const at = cellCenter(c.i + c.di * 2, c.j + c.dj * 2);
      const roll = sr.next();
      pickups.push({ x: at.x + c.px * CELL * 0.5, z: at.z + c.pz * CELL * 0.5, kind: roll < 0.15 ? 'artifact' : roll < 0.55 ? 'cores' : roll < 0.8 ? 'health' : 'weapon' });
    }
  }

  return {
    w, h, cells, roomOf, rooms,
    start: { x: sc.x, z: sc.z, yaw },
    exit: exitPos,
    exitDoor,
    entryDoor,
    spawns, pickups, lights,
    carcasses,
    isBoss: opts.boss,
    vault: rooms.some(r => r.type === 'vault'),
    specials,
    teleporters,
    doors,
    ziplines: zipPads.map(z => ({ a: { ...cellCenter(z.a.i, z.a.j), room: z.a.room }, b: { ...cellCenter(z.b.i, z.b.j), room: z.b.room } })),
    void: ring ? { ...ring } : arenaVoid ?? undefined,
    secrets: secrets.length ? secrets : undefined,
  };
}

// Champ de distance BFS (8 directions sans couper les coins) pour la navigation des ennemis.
export function flowField(level: Level, si: number, sj: number, maxDist = 40, zips = false): Int16Array {
  const { w, h, cells } = level;
  // option : les tyroliennes relient leurs deux pads (navigation du joueur automatique)
  const link = new Map<number, number>();
  if (zips)
    for (const z of level.ziplines ?? []) {
      const ka = Math.floor(z.a.z / CELL) * w + Math.floor(z.a.x / CELL);
      const kb = Math.floor(z.b.z / CELL) * w + Math.floor(z.b.x / CELL);
      link.set(ka, kb);
      link.set(kb, ka);
    }
  const d = new Int16Array(w * h).fill(-1);
  if (si < 0 || sj < 0 || si >= w || sj >= h) return d;
  const q = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  q[tail++] = sj * w + si;
  d[sj * w + si] = 0;
  while (head < tail) {
    const c = q[head++];
    const i = c % w;
    const j = (c / w) | 0;
    if (d[c] >= maxDist) continue;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
        const n = nj * w + ni;
        if (d[n] >= 0 || cells[n] !== Cell.Floor) continue;
        if (di && dj && (cells[j * w + ni] !== Cell.Floor || cells[nj * w + i] !== Cell.Floor)) continue;
        d[n] = d[c] + 1;
        q[tail++] = n;
      }
    const z = link.get(c);
    if (z !== undefined && d[z] < 0) {
      d[z] = d[c] + 1;
      q[tail++] = z;
    }
  }
  return d;
}
