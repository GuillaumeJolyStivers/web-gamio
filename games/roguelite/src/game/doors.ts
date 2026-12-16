import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CELL, Cell, type Room } from '../world/levelgen';
import { collideCircle } from '../world/physics';
import { doorTexture } from '../world/textures';
import { audio } from '../core/audio';
import { PLAYER_R } from './constants';
import type { Game } from './game';
import { tr } from '../core/i18n';

// Sas : portes blindées aux entrées des salles verrouillables. Elles se ferment pendant
// une embuscade, un défi ou le combat contre le boss, et empêchent de fuir pour se
// régénérer. Une case de sas fermée est solide (Cell.Door) ; ouverte, c'est du sol.

type State = 'idle' | 'locked' | 'done';

interface RoomLock {
  room: Room;
  cells: { i: number; j: number }[];
  state: State;
  closeK: number; // 0 ouvert → 1 fermé
  lockT: number;
  group: THREE.Group;
  panel: THREE.Mesh;
  stripMat: THREE.MeshBasicMaterial;
}

const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const AMBUSH_FAILSAFE = 90;
const CHALLENGE_FAILSAFE = 180;

export class Doors {
  locks: RoomLock[] = [];
  private disposables: { dispose(): void }[] = [];
  private col = new THREE.Color();
  private told = false;

  constructor(private g: Game) {}

  /** Construit les sas de l'étage courant. */
  setup() {
    const g = this.g;
    const lvl = g.level!;
    const zone = g.zone;
    const H = Math.min(zone.wallHeight, 4.2);
    const tex = doorTexture(zone.style, zone.wall);
    const panelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.5, flatShading: true });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1b1f28, roughness: 0.6, metalness: 0.5, flatShading: true });
    this.disposables.push(tex, panelMat, frameMat);
    const byRoom = new Map<number, { i: number; j: number }[]>();
    for (const d of lvl.doors) {
      if (!byRoom.has(d.room)) byRoom.set(d.room, []);
      byRoom.get(d.room)!.push({ i: d.i, j: d.j });
    }
    for (const [rid, cells] of byRoom) {
      const room = lvl.rooms[rid];
      const isDoor = (i: number, j: number) => cells.some(c => c.i === i && c.j === j);
      const frames: THREE.BufferGeometry[] = [];
      const strips: THREE.BufferGeometry[] = [];
      const panels: THREE.BufferGeometry[] = [];
      for (const c of cells) {
        const cx = (c.i + 0.5) * CELL;
        const cz = (c.j + 0.5) * CELL;
        for (const [di, dj] of DIRS) {
          const ni = c.i + di;
          const nj = c.j + dj;
          if (lvl.cells[nj * lvl.w + ni] !== Cell.Floor || isDoor(ni, nj)) continue;
          // face de la case vers un sol libre : un battant + son cadre
          const fx = cx + (di * CELL) / 2 - di * 0.12;
          const fz = cz + (dj * CELL) / 2 - dj * 0.12;
          const rot = di !== 0 ? Math.PI / 2 : 0;
          const put = (geo: THREE.BufferGeometry, lx: number, y: number, list: THREE.BufferGeometry[]) => {
            geo.rotateY(rot);
            // lx : décalage latéral le long du battant
            geo.translate(fx + (di !== 0 ? 0 : lx), y, fz + (di !== 0 ? lx : 0));
            list.push(geo);
          };
          put(new THREE.BoxGeometry(0.34, H, 0.5), -CELL / 2 + 0.17, H / 2, frames);
          put(new THREE.BoxGeometry(0.34, H, 0.5), CELL / 2 - 0.17, H / 2, frames);
          put(new THREE.BoxGeometry(CELL, 0.42, 0.55), 0, H - 0.21, frames);
          put(new THREE.BoxGeometry(CELL * 0.7, 0.08, 0.6), 0, H - 0.46, strips);
          put(new THREE.BoxGeometry(0.06, H - 0.6, 0.56), -CELL / 2 + 0.36, (H - 0.6) / 2, strips);
          put(new THREE.BoxGeometry(0.06, H - 0.6, 0.56), CELL / 2 - 0.36, (H - 0.6) / 2, strips);
          // battant : origine en haut pour se rétracter dans le linteau
          const pg = new THREE.BoxGeometry(CELL - 0.6, H - 0.42, 0.16);
          pg.translate(0, -(H - 0.42) / 2, 0);
          put(pg, 0, 0, panels);
        }
      }
      if (!panels.length) continue;
      const group = new THREE.Group();
      const frameGeo = mergeGeometries(frames)!;
      const stripGeo = mergeGeometries(strips)!;
      const panelGeo = mergeGeometries(panels)!;
      for (const geo of [...frames, ...strips, ...panels]) geo.dispose();
      const stripMat = new THREE.MeshBasicMaterial({ color: zone.neon });
      this.disposables.push(frameGeo, stripGeo, panelGeo, stripMat);
      group.add(new THREE.Mesh(frameGeo, frameMat));
      group.add(new THREE.Mesh(stripGeo, stripMat));
      const panel = new THREE.Mesh(panelGeo, panelMat);
      panel.position.y = H - 0.42;
      panel.scale.y = 0.02;
      group.add(panel);
      g.scene.add(group);
      this.locks.push({ room, cells, state: 'idle', closeK: 0, lockT: 0, group, panel, stripMat });
    }
  }

  clear() {
    for (const l of this.locks) this.g.scene.remove(l.group);
    for (const d of this.disposables) d.dispose();
    this.locks = [];
    this.disposables = [];
  }

  get anyLocked() {
    return this.locks.some(l => l.state === 'locked');
  }

  isLocked(roomId: number) {
    return this.locks.some(l => l.room.id === roomId && l.state === 'locked');
  }

  private inRoom(r: Room, x: number, z: number) {
    const i = Math.floor(x / CELL);
    const j = Math.floor(z / CELL);
    return i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.h;
  }

  private enemiesInside(r: Room) {
    let n = 0;
    for (const e of this.g.enemies) if (!e.dead && this.inRoom(r, e.pos.x, e.pos.z)) n++;
    return n;
  }

  /** Verrouille les sas d'une salle (appelé aussi par le défi). */
  lockRoom(roomId: number, reason: 'ambush' | 'challenge' | 'boss') {
    const l = this.locks.find(x => x.room.id === roomId);
    if (!l || l.state !== 'idle') return;
    const g = this.g;
    const lvl = g.level!;
    l.state = 'locked';
    l.lockT = 0;
    const r = l.room;
    for (const c of l.cells) {
      lvl.cells[c.j * lvl.w + c.i] = Cell.Door;
      // un ennemi pris dans l'encadrement est poussé dans la salle
      for (const e of g.enemies) {
        if (e.dead || Math.floor(e.pos.x / CELL) !== c.i || Math.floor(e.pos.z / CELL) !== c.j) continue;
        const ti = Math.min(r.x + r.w - 1, Math.max(r.x, c.i));
        const tj = Math.min(r.y + r.h - 1, Math.max(r.y, c.j));
        e.pos.x = (ti + 0.5) * CELL;
        e.pos.z = (tj + 0.5) * CELL;
      }
    }
    // le joueur ne doit jamais se retrouver dans la porte
    const p = g.p.pos;
    const pc = { x: p.x, z: p.z };
    collideCircle(lvl, pc, PLAYER_R, p.y);
    p.x = pc.x;
    p.z = pc.z;
    g.flowCell = -1;
    // les ennemis de la salle passent à l'attaque
    for (const e of g.enemies) if (!e.dead && this.inRoom(r, e.pos.x, e.pos.z)) e.alert();
    const center = new THREE.Vector3((r.x + r.w / 2) * CELL, 1.5, (r.y + r.h / 2) * CELL);
    audio.play('doorLock', 1, center);
    if (reason === 'ambush') g.hud.banner(tr('EMBUSCADE'), tr('Sas verrouillés — éliminez les hostiles'), 2.2);
    else if (reason === 'boss') g.hud.notify(tr('<b>Arène scellée</b>'), '#ff3355', 2.5);
    if (!this.told) {
      this.told = true;
      g.hud.notify(tr('Les <b>sas</b> restent fermés tant que la salle n\'est pas nettoyée.'), '#ff3355', 4);
    }
  }

  private unlock(l: RoomLock, reward: boolean) {
    const g = this.g;
    const lvl = g.level!;
    l.state = 'done';
    for (const c of l.cells) lvl.cells[c.j * lvl.w + c.i] = Cell.Floor;
    g.flowCell = -1;
    const r = l.room;
    audio.play('doorOpen', 1, new THREE.Vector3((r.x + r.w / 2) * CELL, 1.5, (r.y + r.h / 2) * CELL));
    if (reward && g.run) {
      const f = g.run.floor;
      const cores = 4 * f;
      g.run.stats.cores += cores;
      g.run.stats.bonusXp = (g.run.stats.bonusXp ?? 0) + 8 * f;
      g.hud.notify(tr('<b>Salle nettoyée</b> · sas ouverts<br>+{cores} noyaux', { cores }), '#3dff8b', 3);
    }
  }

  update(dt: number, time: number) {
    if (!this.locks.length) return;
    const g = this.g;
    const p = g.p.pos;
    for (const l of this.locks) {
      const r = l.room;
      if (l.state === 'idle' && g.state === 'playing') {
        // en coopération, l'hôte ferme aussi les sas quand un allié entre
        const inside = this.inRoom(r, p.x, p.z) || (g.coop.isHost && [...g.coop.players.values()].some(o => !o.downed && o.floor === g.run?.floor && this.inRoom(r, o.pos.x, o.pos.z)));
        if (inside && r.lock === 'ambush' && this.enemiesInside(r) >= 2) this.lockRoom(r.id, 'ambush');
        else if (inside && r.lock === 'boss' && g.bossAlive && g.boss?.active) this.lockRoom(r.id, 'boss');
      } else if (l.state === 'locked') {
        l.lockT += dt;
        if (r.lock === 'ambush') {
          if (this.enemiesInside(r) === 0) this.unlock(l, true);
          else if (l.lockT > AMBUSH_FAILSAFE) this.unlock(l, false);
        } else if (r.lock === 'challenge') {
          const c = g.ev.challenge;
          if (!c || c.done || l.lockT > CHALLENGE_FAILSAFE) this.unlock(l, false);
        } else if (r.lock === 'boss' && !g.bossAlive) this.unlock(l, false);
      }
      // animation des battants
      const target = l.state === 'locked' ? 1 : 0;
      l.closeK += Math.sign(target - l.closeK) * Math.min(Math.abs(target - l.closeK), dt * (target ? 3.2 : 1.4));
      l.panel.scale.y = Math.max(0.02, l.closeK);
      l.panel.visible = l.closeK > 0.03;
      // couleur des bandeaux : veille (néon de zone), verrouillé (rouge clignotant), ouvert (vert)
      if (l.state === 'locked') {
        const k = 0.55 + 0.45 * Math.sin(time * 9);
        this.col.setRGB(1 * k + 0.1, 0.12 * k, 0.2 * k);
      } else if (l.state === 'done') this.col.set(0x3dff8b).multiplyScalar(0.7);
      else this.col.set(r.lock === 'challenge' ? 0xff3355 : g.zone.neon).multiplyScalar(r.lock === 'challenge' ? 0.5 : 0.8);
      l.stripMat.color.copy(this.col);
    }
  }
}
