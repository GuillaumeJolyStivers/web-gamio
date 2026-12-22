import { TILE } from '../config';
import { DIALOGUES, type Dialogue, narration } from '../data/dialogues';
import type { Dir } from '../gfx/characters';
import type { BackdropKind } from '../gfx/backdrop';
import type { Ambient, Light } from '../gfx/light';
import type { FoeDef } from './foe';
import {
  barrel, bed, blocker, boat, bookshelf, brazier, bush, chest, crate, crystal, doorway, fence, greatLantern, hearth, house,
  type HouseStyle, lever, oak, pillar, pine, plant, reeds, rock, sign, type Sprite, stool, table, well,
} from '../gfx/objects';
import { check, type Cond } from '../game/flags';
import { hash2 } from '../gfx/pixel';
import { CHUNK, type GroundSource, groundChunkSteps, type Shadow, Ter } from '../gfx/terrain';

/**
 * Format de carte (une zone) : une lettre par tuile + dictionnaires (maisons, PNJ, panneaux),
 * sorties vers d'autres zones et points d'arrivée nommés.
 *
 * Terrain : `~` eau · `s` sable · `.` herbe · `:` chemin · `#` pavés · `f` sous-bois ·
 *   `F` forêt dense (arbres auto, infranchissable) · `m` pré fleuri ·
 *   `,` parquet · `X` mur · `u` tapis · `v` vide · `w` vase · `a` sol de grotte ·
 *   `i` dalles · `l` marbre.
 * Objets : `T` chêne · `P` pin · `b` buisson · `r`/`R` rocher · `L` Lanterne · `W` puits ·
 *   `n` panneau · `=` clôture · `x` caisse · `o` tonneau · `S` bibliothèque · `h` âtre ·
 *   `B` lit (2 tuiles de haut) · `t` table · `c` tabouret · `p` plante · `_` porte de sortie ·
 *   `A`–`E` maisons (coin haut-gauche, si déclarées) · `1`–`9` PNJ · `@` départ ·
 *   ennemis : les lettres déclarées dans `foes` (par convention `e g j k q Z`) ·
 *   `$` coffre · `Q` levier · `I` pilier · `y` cristal · `%` brasero · `z` roseaux · `O` barque ·
 *   obstacles : les lettres déclarées dans `blockers` (grille, brume, éboulis).
 */

export interface HouseDef extends HouseStyle {
  /** Carte de l'intérieur ; sans elle, la porte est fermée. */
  interior?: string;
}

export type Behavior = 'static' | 'wander';

export interface NpcDef {
  speaker: string;
  dialogue: string;
  behavior?: Behavior;
  /** Rayon de promenade, en tuiles. */
  radius?: number;
  speed?: number;
  facing?: Dir;
  /** Présent seulement si la condition est vraie. */
  if?: Cond;
}

export interface ChestDef {
  item?: string;
  n?: number;
  gold?: number;
}

export interface LanternDef {
  /** Nom affiché dans le menu de voyage. */
  name: string;
  /** Drapeau « allumée » ; absent = Lanterne-repos toujours active (village). */
  flag?: string;
  /** Condition pour pouvoir l'allumer (boss vaincu…). */
  requires?: Cond;
  /** Point d'arrivée quand on voyage jusqu'ici. */
  spawn: string;
  /** Lanterne-repos même éteinte (celle du village). */
  always?: boolean;
  /** Sans drapeau propre : paraît allumée quand cette condition est vraie. */
  glow?: Cond;
  /** Dialogue joué juste après l'avoir allumée. */
  story?: string;
}

export interface BlockerDef {
  kind: 'grille' | 'brume' | 'eboulis';
  /** L'obstacle disparaît quand ce drapeau est vrai. */
  flag: string;
  /** Réplique quand on s'y heurte. */
  text: string;
}

export interface ExitDef {
  /** Rectangle déclencheur, en tuiles. */
  x: number;
  y: number;
  w: number;
  h: number;
  to: string;
  spawn: string;
  /** Direction de marche requise (évite les sorties accidentelles). */
  dir?: Dir;
  /** Sortie ouverte seulement si la condition est vraie ; sinon dialogue `deny`. */
  if?: Cond;
  deny?: string;
}

export interface SpawnDef {
  x: number;
  y: number;
  facing: Dir;
}

export interface MapDef {
  id: string;
  name: string;
  subtitle?: string;
  seed: number;
  rows: string[];
  indoor?: boolean;
  houses?: Record<string, HouseDef>;
  signs?: Record<string, string>;
  npcs?: Record<string, NpcDef>;
  exits?: ExitDef[];
  spawns?: Record<string, SpawnDef>;
  /** Pour un intérieur : où mène la porte `_`. */
  doorExit?: { to: string; spawn: string };
  foes?: Record<string, FoeDef>;
  /** Décor des combats de la zone. */
  battleBg?: BackdropKind;
  /** Contexte musical (voir src/audio/songs.ts). */
  music?: string;
  /** Thème des murs (maison, grotte, tour, sanctuaire). */
  theme?: string;
  chests?: Record<string, ChestDef>;
  levers?: Record<string, { flag: string }>;
  blockers?: Record<string, BlockerDef>;
  lanterns?: Record<string, LanternDef>;
  /** Couleur des piliers et cristaux. */
  stoneColor?: string;
  crystalColor?: string;
  ambient: Ambient;
  fog: number;
  clouds: number;
}

export interface WorldObject {
  sprite: Sprite;
  /** Pied du sprite (coordonnées monde). */
  x: number;
  y: number;
  /** Peut masquer le héros (transparence quand il passe derrière). */
  tall: boolean;
  interact?: Dialogue;
  /** Point d'interaction (pixels monde) ; par défaut, le pied de l'objet. */
  ix?: number;
  iy?: number;
  /** Flammes animées (âtre) : position relative au pied. */
  fire?: { dx: number; dy: number };
  /** Objet dont l'état dépend des drapeaux (voir `refresh`). */
  dyn?: {
    kind: 'chest' | 'lever' | 'blocker' | 'lantern';
    key: string;
    tx: number;
    ty: number;
    chest?: ChestDef;
    flag?: string;
    blocker?: BlockerDef;
    lantern?: LanternDef;
  };
  hidden?: boolean;
  /** Lumière liée (Lanterne allumée). */
  light?: Light;
}

export interface NpcSpawn {
  def: NpcDef;
  x: number;
  y: number;
}

/** Sortie en pixels monde. */
export interface Exit {
  x: number;
  y: number;
  w: number;
  h: number;
  to: string;
  spawn: string;
  dir?: Dir;
  if?: Cond;
  deny?: string;
}

const TERRAIN: Record<string, number> = {
  '~': Ter.Water, s: Ter.Sand, '.': Ter.Grass, ':': Ter.Dirt, '#': Ter.Stone, f: Ter.Forest, F: Ter.Forest, m: Ter.Meadow,
  ',': Ter.Wood, X: Ter.Wall, u: Ter.Rug, v: Ter.Void, w: Ter.Mud, a: Ter.Cave, i: Ter.Tiles, l: Ter.Marble,
};

/** Objets posés sur un terrain déterminé (sinon : vote des voisins). */
const FIXED_GROUND: Record<string, number> = { _: Ter.Wood };

export class WorldMap implements GroundSource {
  readonly cols: number;
  readonly rows: number;
  readonly seed: number;
  readonly theme?: string;
  /** La carte contient de l'eau (dessinée sous le sol, même en intérieur). */
  hasWater = false;
  readonly terrain: Uint8Array;
  readonly solid: Uint8Array;
  private occ: Uint8Array;
  readonly objects: WorldObject[] = [];
  readonly npcs: NpcSpawn[] = [];
  readonly foes: Array<{ def: FoeDef; x: number; y: number }> = [];
  readonly lights: Light[] = [];
  readonly shadows: Shadow[] = [];
  readonly exits: Exit[] = [];
  /** Objets dont l'état dépend des drapeaux. */
  readonly dyns: WorldObject[] = [];
  readonly spawns = new Map<string, SpawnDef & { px: number; py: number }>();
  private outside: number;
  private chunks = new Map<string, HTMLCanvasElement>();

  constructor(readonly def: MapDef) {
    const rows = def.rows;
    this.rows = rows.length;
    this.cols = rows[0].length;
    this.seed = def.seed;
    this.theme = def.theme;
    this.outside = def.indoor ? Ter.Void : Ter.Forest;
    const n = this.cols * this.rows;
    this.terrain = new Uint8Array(n);
    this.solid = new Uint8Array(n);
    this.occ = new Uint8Array(n);
    const ch = (x: number, y: number) => rows[y]?.[x] ?? (def.indoor ? 'v' : 'F');
    const houses = def.houses ?? {};
    const npcs = def.npcs ?? {};

    // 1) Terrain : un objet prend le terrain majoritaire de ses voisins
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const c = ch(x, y);
        let t = TERRAIN[c] ?? FIXED_GROUND[c];
        if (t === undefined) {
          const votes = new Map<number, number>();
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const v = TERRAIN[ch(x + dx, y + dy)];
            if (v !== undefined && v !== Ter.Wall && v !== Ter.Void) votes.set(v, (votes.get(v) ?? 0) + 1);
          }
          t = def.indoor ? Ter.Wood : Ter.Grass;
          let best = 0;
          for (const [k, cnt] of votes) if (cnt > best || (cnt === best && k === Ter.Stone)) [t, best] = [k, cnt];
          if (t === Ter.Water) t = Ter.Sand;
        }
        this.terrain[y * this.cols + x] = t;
        if (t === Ter.Water) this.hasWater = true;
        if (t === Ter.Water || t === Ter.Wall || t === Ter.Void) this.solid[y * this.cols + x] = 1;
      }

    // 2) Objets
    const cx = (x: number) => x * TILE + TILE / 2;
    const foot = (y: number) => y * TILE + TILE - 4;
    for (let y = 0; y < this.rows; y++)
      for (let x = 0; x < this.cols; x++) {
        const c = ch(x, y);
        const block = (bx = x, by = y) => {
          this.solid[by * this.cols + bx] = 1;
          this.occ[by * this.cols + bx] = 1;
        };
        const v = Math.floor(hash2(x, y, this.seed) * 8);
        const hs = houses[c];
        if (hs) {
          this.addHouse(c, hs, x, y, block);
          continue;
        }
        const foe = def.foes?.[c];
        if (foe) {
          this.foes.push({ def: foe, x: cx(x), y: foot(y) });
          continue;
        }
        const npc = npcs[c];
        if (npc) {
          this.npcs.push({ def: npc, x: cx(x), y: foot(y) });
          continue;
        }
        const bl = def.blockers?.[c];
        if (bl) {
          const o = this.add(blocker(bl.kind), cx(x), foot(y), bl.kind === 'brume');
          o.dyn = { kind: 'blocker', key: `${x},${y}`, tx: x, ty: y, flag: bl.flag, blocker: bl };
          this.dyns.push(o);
          continue;
        }
        switch (c) {
          case 'T':
            this.add(oak(v % 4), cx(x), foot(y), true, { rx: 24, ry: 8 });
            block();
            break;
          case 'P':
            this.add(pine(v % 3), cx(x), foot(y), true, { rx: 16, ry: 6 });
            block();
            break;
          case 'F': {
            // forêt : arbres serrés, en quinconce, moins denses au bord des chemins
            const nearPath = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => ch(x + dx, y + dy) === ':');
            this.solid[y * this.cols + x] = 1;
            if (nearPath && hash2(x, y, 5) < 0.6) break;
            if ((x + y) % 2 === 0 || hash2(x, y, 9) < 0.35) {
              const jx = (hash2(x, y, 11) - 0.5) * 12;
              const jy = (hash2(x, y, 12) - 0.5) * 8;
              const spr = hash2(x, y, 13) < 0.45 ? pine(v % 3) : oak(v % 4);
              this.add(spr, cx(x) + jx, foot(y) + jy, true, { rx: 20, ry: 7 });
              this.occ[y * this.cols + x] = 1;
            }
            break;
          }
          case 'b':
            this.add(bush(v % 3), cx(x), foot(y), false, { rx: 13, ry: 4 });
            block();
            break;
          case 'r':
            this.add(rock(false, v % 3), cx(x), foot(y), false, { rx: 11, ry: 3 });
            block();
            break;
          case 'R':
            this.add(rock(true, v % 3), cx(x) + TILE / 2, foot(y), false, { rx: 22, ry: 5 });
            block();
            block(x + 1, y);
            break;
          case 'L': {
            const key = `${x},${y}`;
            const ld: LanternDef = def.lanterns?.[key] ?? { name: def.name, spawn: 'lantern' };
            const o = this.add(greatLantern(false), cx(x), foot(y), true, { rx: 13, ry: 4 });
            o.dyn = { kind: 'lantern', key, tx: x, ty: y, flag: ld.flag, lantern: ld };
            o.light = { x: cx(x), y: foot(y) - 55, r: 36, color: '#ff8a3c', glow: 0.5, flicker: 0.5, seed: x * 7 + y };
            this.lights.push(o.light);
            this.spawnAt(ld.spawn, x, y + 1, 'up');
            this.dyns.push(o);
            block();
            break;
          }
          case '$': {
            const key = `${x},${y}`;
            const o = this.add(chest(false), cx(x), foot(y), false, { rx: 12, ry: 3 });
            o.dyn = { kind: 'chest', key, tx: x, ty: y, flag: `coffre:${def.id}:${key}`, chest: def.chests?.[key] ?? { gold: 20 } };
            this.dyns.push(o);
            block();
            break;
          }
          case 'Q': {
            const key = `${x},${y}`;
            const o = this.add(lever(false), cx(x), foot(y), false, { rx: 8, ry: 3 });
            o.dyn = { kind: 'lever', key, tx: x, ty: y, flag: def.levers?.[key]?.flag ?? `levier:${def.id}:${key}` };
            this.dyns.push(o);
            block();
            break;
          }
          case 'I':
            this.add(pillar(def.stoneColor ?? '#a8a4b4'), cx(x), foot(y) + 2, true, { rx: 12, ry: 4 });
            block();
            break;
          case 'y':
            this.add(crystal(def.crystalColor ?? '#8fd0ff', v % 2), cx(x), foot(y), false, { rx: 10, ry: 3 });
            this.lights.push({ x: cx(x), y: foot(y) - 14, r: 34, color: def.crystalColor ?? '#8fd0ff', glow: 0.45, flicker: 0.05, seed: x + y });
            block();
            break;
          case '%': {
            const o = this.add(brazier(), cx(x), foot(y), false, { rx: 9, ry: 3 });
            o.fire = { dx: -8, dy: -36 };
            this.lights.push({ x: cx(x), y: foot(y) - 28, r: 70, color: '#ff8a3c', glow: 0.6, flicker: 0.3, seed: x * 5 + y });
            block();
            break;
          }
          case 'z':
            this.add(reeds(v % 3), cx(x) + (hash2(x, y, 3) - 0.5) * 10, foot(y), false);
            break;
          case 'O':
            this.add(boat(), cx(x) + TILE / 2, foot(y), false);
            block();
            block(x + 1, y);
            break;
          case 'W': {
            const o = this.add(well(), cx(x), foot(y), true, { rx: 20, ry: 6 });
            o.interact = DIALOGUES.puits;
            block();
            break;
          }
          case 'n': {
            const o = this.add(sign(), cx(x), foot(y), false, { rx: 8, ry: 3 });
            const key = `${x},${y}`;
            const txt = def.signs?.[key];
            o.interact = txt && DIALOGUES[txt] ? DIALOGUES[txt] : narration(txt ?? '(Le panneau est illisible.)');
            block();
            break;
          }
          case '=':
            this.add(fence(ch(x - 1, y) === '=', ch(x + 1, y) === '='), cx(x), foot(y) + 1, false);
            block();
            break;
          case 'x':
            this.add(crate(), cx(x), foot(y), false, { rx: 11, ry: 3 });
            block();
            break;
          case 'o':
            this.add(barrel(), cx(x), foot(y), false, { rx: 9, ry: 3 });
            block();
            break;
          case 'S':
            this.add(bookshelf(v % 3), cx(x), y * TILE + TILE - 2, true);
            block();
            break;
          case 'h': {
            const o = this.add(hearth(), cx(x), y * TILE + TILE - 2, true);
            o.fire = { dx: -8, dy: -22 };
            this.lights.push({ x: cx(x), y: y * TILE + 10, r: 110, color: '#ff8a3c', glow: 0.7, flicker: 0.35, seed: x + y });
            block();
            break;
          }
          case 'B':
            this.add(bed(v % 3), cx(x), (y + 2) * TILE - 2, true);
            block();
            block(x, y + 1);
            break;
          case 't':
            this.add(table(), cx(x), foot(y) + 2, false, { rx: 20, ry: 4 });
            this.lights.push({ x: cx(x) - 10, y: foot(y) - 28, r: 34, color: '#ffc46a', glow: 0.5, flicker: 0.3, seed: x * 3 });
            block();
            break;
          case 'c':
            this.add(stool(), cx(x), foot(y), false, { rx: 7, ry: 2 });
            block();
            break;
          case 'p':
            this.add(plant(), cx(x), foot(y), false, { rx: 8, ry: 3 });
            block();
            break;
          case '_': {
            this.add(doorway(), cx(x), (y + 1) * TILE, false);
            if (def.doorExit) this.exits.push({ x: x * TILE, y: y * TILE + 8, w: TILE, h: TILE - 8, dir: 'down', ...def.doorExit });
            this.spawnAt('entry', x, y - 1, 'up');
            this.lights.push({ x: cx(x), y: y * TILE + 16, r: 40, color: '#8fb8ff', glow: 0.25 });
            break;
          }
          case '@':
            this.spawnAt(def.indoor ? 'entry' : 'start', x, y, def.indoor ? 'up' : 'up');
            break;
        }
      }

    for (const e of def.exits ?? []) this.exits.push({ ...e, x: e.x * TILE, y: e.y * TILE, w: e.w * TILE, h: e.h * TILE });
    this.refresh();
    for (const [k, s] of Object.entries(def.spawns ?? {})) this.spawnAt(k, s.x, s.y, s.facing);
  }

  /** Met à jour coffres, leviers, obstacles et Lanternes selon les drapeaux. */
  refresh(): void {
    for (const o of this.dyns) {
      const d = o.dyn!;
      const idx = d.ty * this.cols + d.tx;
      switch (d.kind) {
        case 'chest':
          o.sprite = chest(check(d.flag));
          break;
        case 'lever':
          o.sprite = lever(check(d.flag));
          break;
        case 'blocker': {
          const open = check(d.flag);
          o.hidden = open;
          this.solid[idx] = open ? 0 : 1;
          break;
        }
        case 'lantern': {
          const lit = d.flag ? check(d.flag) : !!d.lantern?.glow && check(d.lantern.glow);
          o.sprite = greatLantern(lit);
          if (o.light) {
            o.light.r = lit ? 90 : 36;
            o.light.glow = lit ? 0.9 : 0.5;
            o.light.color = lit ? '#ffc46a' : '#ff8a3c';
          }
          break;
        }
      }
    }
  }

  private spawnAt(name: string, tx: number, ty: number, facing: Dir): void {
    this.spawns.set(name, { x: tx, y: ty, facing, px: tx * TILE + TILE / 2, py: ty * TILE + TILE - 4 });
  }

  private addHouse(c: string, hs: HouseDef, x: number, y: number, block: (bx: number, by: number) => void): void {
    const spr = house(hs);
    const fx = x * TILE;
    const fy = (y + hs.h) * TILE;
    const o = this.add(spr, fx + spr.ax, fy, true, { rx: (hs.w * TILE) / 2 + 2, ry: 6 }, fx + (hs.w * TILE) / 2);
    for (let yy = y; yy < y + hs.h; yy++) for (let xx = x; xx < x + hs.w; xx++) block(xx, yy);
    for (const [wx, wy] of spr.windows) this.lights.push({ x: fx + wx, y: fy - spr.ay + wy + 6, r: 30, color: '#ffb347', glow: 0.4, flicker: 0.08, seed: wx });
    // porte : point d'arrivée devant, et sortie vers l'intérieur si elle existe
    const doorX = fx + spr.door[0] - spr.ax;
    const doorTx = Math.floor(doorX / TILE);
    if (hs.interior) this.spawns.set(`door:${c}`, { x: doorTx, y: y + hs.h, facing: 'down', px: doorX, py: fy + TILE - 6 });
    if (hs.interior) this.exits.push({ x: doorX - 10, y: fy, w: 20, h: 14, to: hs.interior, spawn: 'entry', dir: 'up' });
    else {
      o.interact = DIALOGUES.porte_fermee;
      o.ix = doorX;
      o.iy = fy + 2;
    }
  }

  private add(sprite: Sprite, x: number, y: number, tall: boolean, shadow?: { rx: number; ry: number }, shadowX?: number): WorldObject {
    const o: WorldObject = { sprite, x: Math.round(x - sprite.ax) + sprite.ax, y: Math.round(y), tall };
    this.objects.push(o);
    if (shadow) this.shadows.push({ x: shadowX ?? o.x, y: o.y - 1, rx: shadow.rx, ry: shadow.ry });
    return o;
  }

  get width(): number {
    return this.cols * TILE;
  }
  get height(): number {
    return this.rows * TILE;
  }

  terrainAt(tx: number, ty: number): number {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return this.outside;
    return this.terrain[ty * this.cols + tx];
  }

  occupied(tx: number, ty: number): boolean {
    return this.occ[ty * this.cols + tx] === 1;
  }

  shadowsIn(x0: number, y0: number, x1: number, y1: number): Shadow[] {
    return this.shadows.filter((s) => s.x + s.rx > x0 && s.x - s.rx < x1 && s.y + s.ry > y0 && s.y - s.ry < y1);
  }

  isSolid(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
    return this.solid[ty * this.cols + tx] === 1;
  }

  /** Boîte (pixels monde) contre les tuiles solides. */
  boxBlocked(x: number, y: number, w: number, h: number): boolean {
    const x0 = Math.floor(x / TILE);
    const y0 = Math.floor(y / TILE);
    const x1 = Math.floor((x + w - 0.01) / TILE);
    const y1 = Math.floor((y + h - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.isSolid(tx, ty)) return true;
    return false;
  }

  // ------------------------------------------------------------ Sol en morceaux

  /** Morceau en cours de génération (préchargement étalé sur plusieurs images). */
  private job: { key: string; it: Generator<void, HTMLCanvasElement, void> } | null = null;

  private store(key: string, c: HTMLCanvasElement): void {
    this.chunks.set(key, c);
    if (this.chunks.size > 128) this.chunks.delete(this.chunks.keys().next().value!);
  }

  /** Termine le travail en cours ; renvoie le morceau s'il est fini. */
  private advance(budgetMs: number): void {
    if (!this.job) return;
    const t0 = performance.now();
    for (;;) {
      const r = this.job.it.next();
      if (r.done) {
        this.store(this.job.key, r.value);
        this.job = null;
        return;
      }
      if (performance.now() - t0 > budgetMs) return;
    }
  }

  private chunk(cx: number, cy: number): HTMLCanvasElement {
    const key = `${cx},${cy}`;
    let c = this.chunks.get(key);
    if (c) {
      this.chunks.delete(key);
      this.chunks.set(key, c);
      return c;
    }
    // visible mais pas prêt : on le finit tout de suite (c'est le seul cas bloquant)
    if (this.job?.key !== key) this.job = { key, it: groundChunkSteps(this, cx, cy) };
    this.advance(Infinity);
    return this.chunks.get(key)!;
  }

  /**
   * Précharge le sol de toute la carte, le plus proche du point visé d'abord (devant le
   * héros quand il marche), par tranches de quelques millisecondes par image.
   */
  prefetch(camX: number, camY: number, w: number, h: number, dirX = 0, dirY = 0, budgetMs = 4): void {
    if (!this.job) {
      // toute la carte, la plus proche d'abord : une fois prête, plus aucun calcul de sol
      const c0 = 0;
      const r0 = 0;
      const c1 = Math.ceil(this.width / CHUNK) - 1;
      const r1 = Math.ceil(this.height / CHUNK) - 1;
      const fx = camX + w / 2 + dirX * w * 0.6;
      const fy = camY + h / 2 + dirY * h * 0.6;
      let best: [number, number] | null = null;
      let bestD = Infinity;
      for (let cy = r0; cy <= r1; cy++)
        for (let cx = c0; cx <= c1; cx++) {
          if (this.chunks.has(`${cx},${cy}`)) continue;
          const d = Math.hypot((cx + 0.5) * CHUNK - fx, (cy + 0.5) * CHUNK - fy);
          if (d < bestD) [bestD, best] = [d, [cx, cy]];
        }
      if (!best) return;
      this.job = { key: `${best[0]},${best[1]}`, it: groundChunkSteps(this, best[0], best[1]) };
    }
    this.advance(budgetMs);
  }

  drawGround(ctx: CanvasRenderingContext2D, camX: number, camY: number, w: number, h: number): void {
    const c0 = Math.max(0, Math.floor(camX / CHUNK));
    const r0 = Math.max(0, Math.floor(camY / CHUNK));
    const c1 = Math.min(Math.ceil(this.width / CHUNK) - 1, Math.floor((camX + w) / CHUNK));
    const r1 = Math.min(Math.ceil(this.height / CHUNK) - 1, Math.floor((camY + h) / CHUNK));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) ctx.drawImage(this.chunk(cx, cy), cx * CHUNK - camX, cy * CHUNK - camY);
  }
}
