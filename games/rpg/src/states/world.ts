import { DEBUG, TILE } from '../config';
import { audio } from '../core/audio';
import { State, type Ctx } from '../core/state';
import { type Dialogue, type DNode, DIALOGUES, narration } from '../data/dialogues';
import { LANTERN_NET } from '../data/lanterns';
import { SPEAKERS } from '../data/speakers';
import { check, resetFlags, setFlags } from '../game/flags';
import { nameOf, newParty, party } from '../game/party';
import { flipped } from '../gfx/monsters';
import { Foe } from '../world/foe';
import { BattleState, type Surprise } from './battle';
import { PartyMenuState } from './partymenu';
import { ShopState } from './shop';
import { SaveMenuState } from './savemenu';
import { apply, latest, type Position, type SaveData, snapshot, updateBest, write } from '../game/save';
import { session } from '../game/session';
import { music } from '../audio/music';
import { charSheet, type Dir, drawChar } from '../gfx/characters';
import { drawWindow, PAL } from '../gfx/draw';
import { drawText, fitScale, wrap } from '../gfx/font';
import { type Ambient, drawCloudShadows, drawFog, type Light, Lighting } from '../gfx/light';
import { fireFrames } from '../gfx/objects';
import { Painter } from '../gfx/pixel';
import { getWaterFrames, WATER_FRAMES, WATER_TILE } from '../gfx/terrain';
import { Camera } from '../world/camera';
import { type WorldObject, WorldMap } from '../world/map';
import { MAPS, START_MAP } from '../world/maps';
import { Npc } from '../world/npc';
import type { NpcSpawn } from '../world/map';
import { EndingState } from './ending';
import { DialogueState } from './dialogue';
import { GameOverState } from './gameover';
import { PauseState } from './pause';
import { TitleState } from './title';

const SPEED = 104; // px/s
const HIT_W = 14;
const HIT_H = 8;
const REACH = 26;

/** Ambiances de démonstration (touche T en mode ?debug), en plus de celle de la zone. */
const EXTRA_AMBIENTS: Array<{ name: string; a: Ambient }> = [
  { name: 'nuit', a: { color: '#0b0f3a', dark: 0.62 } },
  { name: 'jour', a: { color: '#1a1f5c', dark: 0 } },
];

type Focus = { kind: 'npc'; npc: Npc } | { kind: 'obj'; obj: WorldObject } | { kind: 'foe'; foe: Foe };

/** Nouvelle partie : drapeaux et groupe remis à zéro. */
export function newGame(c: Ctx): WorldState {
  resetFlags();
  newParty();
  session.playtime = 0;
  return new WorldState(c);
}

/** Reprend une partie sauvegardée. */
export function loadGame(c: Ctx, d: SaveData): WorldState {
  const pos = apply(d);
  const w = new WorldState(c, pos.map, 'start');
  w.placeAt(pos);
  return w;
}

/** Après un game over : dernière sauvegarde, sinon nouvelle partie. */
export function resumeLatest(c: Ctx): WorldState {
  const l = latest();
  return l ? loadGame(c, l.data) : newGame(c);
}

/**
 * Exploration : zones reliées (extérieurs, intérieurs), PNJ, sorties, interactions
 * et dialogues, sur le moteur graphique de l'étape 2.
 */
export class WorldState extends State {
  readonly id = 'world';
  readonly pausable = true;
  private maps = new Map<string, WorldMap>();
  map!: WorldMap;
  private npcs: Npc[] = [];
  private foes: Foe[] = [];
  /** Invulnérabilité après un combat ou une fuite (secondes). */
  private safe = 0;
  private cam = new Camera();
  private light = new Lighting();
  private heroSheet = charSheet(SPEAKERS.hero.spec);
  x = 0;
  y = 0;
  private prevX = 0;
  private prevY = 0;
  facing: Dir = 'up';
  private walkT = 0;
  private moving = false;
  private t = 0;
  private banner = 0;
  private toast: { text: string; t: number } | null = null;
  private stepAcc = 0;
  private ambientIdx = 0;
  private focus: Focus | null = null;
  private warping = false;
  private onKey = (e: KeyboardEvent) => {
    if (e.code === 'KeyT') {
      this.ambientIdx = (this.ambientIdx + 1) % (EXTRA_AMBIENTS.length + 1);
      this.showToast(`Ambiance : ${this.ambientIdx === 0 ? 'de la zone' : EXTRA_AMBIENTS[this.ambientIdx - 1].name}`);
    }
  };

  constructor(c: Ctx, mapId = START_MAP, spawn = 'start') {
    super(c);
    this.loadMap(mapId, spawn);
  }

  /** Charge une zone (mise en cache : le sol déjà généré est conservé). */
  loadMap(id: string, spawnName: string): void {
    let m = this.maps.get(id);
    if (!m) {
      const def = MAPS[id];
      if (!def) throw new Error(`Zone inconnue : ${id}`);
      m = new WorldMap(def);
      this.maps.set(id, m);
    }
    this.map = m;
    m.refresh();
    this.npcBySpawn.clear();
    this.npcs = [];
    this.syncNpcs();
    this.foes = m.foes.filter((f) => !(f.def.flag && check(f.def.flag)) && check(f.def.if)).map((f) => new Foe(f.def, f.x, f.y));
    this.safe = 1;
    const sp = m.spawns.get(spawnName) ?? m.spawns.get('start') ?? m.spawns.get('entry') ?? [...m.spawns.values()][0];
    this.x = this.prevX = sp?.px ?? m.width / 2;
    this.y = this.prevY = sp?.py ?? m.height / 2;
    this.facing = sp?.facing ?? 'down';
    this.cam.setBounds(m.width, m.height);
    this.cam.setView(this.c.display.w, this.c.display.h);
    this.cam.snap(this.x, this.y - 16);
    this.banner = 0;
    this.walkT = 0;
    this.focus = null;
    music.play(m.def.music ?? 'village');
  }

  private npcBySpawn = new Map<NpcSpawn, Npc>();

  /** PNJ présents selon les drapeaux (un compagnon recruté quitte la place, etc.). */
  private syncNpcs(): void {
    for (const sp of this.map.npcs) {
      const on = check(sp.def.if);
      const cur = this.npcBySpawn.get(sp);
      if (on && !cur) this.npcBySpawn.set(sp, new Npc(sp));
      else if (!on && cur) this.npcBySpawn.delete(sp);
    }
    this.npcs = [...this.npcBySpawn.values()];
  }

  /** Après un changement de drapeaux : décor et PNJ à jour. */
  private refreshWorld(): void {
    this.map.refresh();
    this.syncNpcs();
    this.foes = this.foes.filter((f) => check(f.def.if));
  }

  enter(): void {
    getWaterFrames();
    if (DEBUG) addEventListener('keydown', this.onKey);
  }

  exit(): void {
    removeEventListener('keydown', this.onKey);
  }

  openPause(): void {
    const { game } = this.c;
    if (game.top !== this || game.transitioning) return;
    game.push(
      new PauseState(this.c, () => game.fadeTo(() => game.set(new TitleState(this.c))), [
        { label: 'Sauvegarder', onSelect: () => game.push(new SaveMenuState(this.c, 'save', () => this.position())) },
      ]),
    );
  }

  /** Position actuelle du héros (pour les sauvegardes). */
  position(): Position {
    return { map: this.map.def.id, x: this.x, y: this.y, facing: this.facing };
  }

  /** Place le héros à une position chargée. */
  placeAt(p: Position): void {
    const solid = this.map.boxBlocked(p.x - HIT_W / 2, p.y - HIT_H, HIT_W, HIT_H);
    if (!solid && p.x > 0 && p.y > 0) {
      this.x = this.prevX = p.x;
      this.y = this.prevY = p.y;
    }
    this.facing = p.facing;
    this.cam.snap(this.x, this.y - 16);
    this.safe = 1.5;
  }

  /** Sauvegarde automatique (changement de zone, Lanterne, victoire importante). */
  autosave(quiet = false): void {
    updateBest();
    if (write('auto', snapshot(this.position())) && !quiet) this.saveFx = 1.8;
  }

  private saveFx = 0;

  gameOver(): void {
    const { game } = this.c;
    game.fadeTo(() => {
      game.set(
        new GameOverState(
          this.c,
          () => game.fadeTo(() => game.set(resumeLatest(this.c))),
          () => game.fadeTo(() => game.set(new TitleState(this.c))),
        ),
      );
    }, 1.2);
  }

  private showToast(text: string): void {
    this.toast = { text, t: 4 };
  }

  /** Fait avancer le décor seul (eau, brume, PNJ immobiles) pendant un dialogue. */
  private tickAmbient = (dt: number): void => {
    this.t += dt;
    this.banner += dt;
    this.map.prefetch(this.cam.x, this.cam.y, this.c.display.w, this.c.display.h, 0, 0, 6);
  };

  /** Effets de jeu déclenchés par les dialogues. */
  private afterDialogue: (() => void) | null = null;

  private onAction = (all: string): void => {
    for (const name of all.split(';').map((x) => x.trim()).filter(Boolean)) this.runAction(name);
  };

  private queueAfter(fn: () => void): void {
    const prev = this.afterDialogue;
    this.afterDialogue = () => {
      prev?.();
      fn();
    };
  }

  /**
   * Effets de jeu des dialogues : `shop:id` · `repos` · `join:héros` · `give:objet:n` ·
   * `take:objet:n` · `gold:n` (négatif = payer) · `xp:n` · `warp:zone:arrivée` ·
   * `voyage:lanterne` · `auberge` · `fin`.
   */
  runAction(name: string): void {
    const [cmd, a, b] = name.split(':');
    switch (cmd) {
      case 'shop':
        this.queueAfter(() => this.c.game.push(new ShopState(this.c, a)));
        break;
      case 'repos':
      case 'auberge':
        party.restore();
        audio.sfx('heal');
        this.showToast(cmd === 'auberge' ? 'Une nuit au chaud : le groupe est en pleine forme.' : 'Le groupe est revigoré : PV et Lueur au maximum.');
        this.queueAfter(() => this.autosave());
        break;
      case 'join': {
        const h = party.recruit(a);
        if (h) {
          audio.sfx('join');
          this.showToast(`${h.name} rejoint le groupe !`);
        }
        break;
      }
      case 'give': {
        const n = Number(b) || 1;
        party.addItem(a, n);
        audio.sfx('chest');
        this.showToast(`Reçu : ${nameOf(a)}${n > 1 ? ` ×${n}` : ''}.`);
        break;
      }
      case 'take':
        party.take(a, Number(b) || 1);
        break;
      case 'gold': {
        const n = Number(a) || 0;
        party.gold = Math.max(0, party.gold + n);
        if (n > 0) {
          audio.sfx('chest');
          this.showToast(`Reçu : ${n} pièces.`);
        }
        break;
      }
      case 'xp': {
        const n = Number(a) || 0;
        let up = false;
        for (const h of party.heroes) up = h.gainXp(n).levels > 0 || up;
        audio.sfx(up ? 'levelup' : 'confirm');
        this.showToast(`Le groupe gagne ${n} points d'expérience${up ? ' et monte de niveau !' : '.'}`);
        break;
      }
      case 'warp':
        this.queueAfter(() => this.warp(a, b ?? 'start'));
        break;
      case 'voyage': {
        const n = LANTERN_NET.find((l) => l.id === a);
        if (n) this.queueAfter(() => this.warp(n.map, n.spawn, true));
        break;
      }
      case 'fin':
        this.queueAfter(() => this.c.game.fadeTo(() => this.c.game.set(new EndingState(this.c)), 2));
        break;
    }
  }

  startDialogue(dlg: Dialogue, npc?: Npc, onEnd?: () => void): void {
    if (npc) {
      npc.talking = true;
      npc.faceToward(this.x, this.y);
    }
    this.moving = false;
    this.walkT = 0;
    this.c.game.push(
      new DialogueState(
        this.c,
        dlg,
        () => {
          if (npc) npc.talking = false;
          this.refreshWorld();
          onEnd?.();
          const after = this.afterDialogue;
          this.afterDialogue = null;
          after?.();
        },
        this.tickAmbient,
        this.onAction,
      ),
    );
  }

  /** Lance un combat contre un groupe de la carte ; la surprise dépend des regards. */
  startBattle(foe: Foe, forced?: Surprise): void {
    let surprise: Surprise = forced ?? 'none';
    if (!forced) {
      const fdx = foe.facing === 'left' ? -1 : 1;
      const behindFoe = (this.x - foe.x) * fdx < -4;
      const hv = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[this.facing];
      const heroTurned = hv[0] * (foe.x - this.x) + hv[1] * (foe.y - this.y) < 0;
      if (!foe.noticed && behindFoe) surprise = 'heroes';
      else if (foe.noticed && heroTurned) surprise = 'ambush';
    }
    const disp = this.c.display;
    const snap = document.createElement('canvas');
    snap.width = disp.canvas.width;
    snap.height = disp.canvas.height;
    snap.getContext('2d')!.drawImage(disp.canvas, 0, 0);
    this.moving = false;
    this.walkT = 0;
    const bg = foe.def.bg ?? this.map.def.battleBg ?? 'plaine';
    this.c.game.push(
      new BattleState(this.c, foe.def.troop, surprise, bg, (r) => {
        if (r !== 'lose') music.play(this.map.def.music ?? 'village', 1.2);
        if (r === 'lose') {
          this.gameOver();
          return;
        }
        if (r === 'win') {
          this.foes = this.foes.filter((f) => f !== foe);
          if (foe.def.flag) setFlags({ [foe.def.flag]: true });
          this.refreshWorld();
          this.safe = 1.2;
          updateBest();
          if (foe.def.boss) this.autosave();
        } else {
          foe.stun(3);
          this.safe = 2.5;
        }
      }, snap),
    );
  }

  private warp(to: string, spawn: string, magic = false): void {
    if (this.warping) return;
    this.warping = true;
    audio.sfx(magic ? 'magic' : 'door');
    this.c.game.fadeTo(() => {
      this.loadMap(to, spawn);
      this.warping = false;
      this.autosave();
    }, 0.5);
  }

  update(dt: number): void {
    const inp = this.c.input;
    this.t += dt;
    this.banner += dt;
    if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;
    this.saveFx = Math.max(0, this.saveFx - dt);
    if (this.warping) return;

    if (inp.pressed('pause')) {
      inp.consume('pause');
      inp.consume('cancel');
      this.openPause();
      return;
    }
    if (inp.pressed('menu')) {
      inp.consume('menu');
      this.c.game.push(new PartyMenuState(this.c));
      return;
    }
    if (DEBUG && inp.pressed('confirm') && inp.isDown('cancel')) {
      this.gameOver();
      return;
    }

    // Déplacement du héros
    this.prevX = this.x;
    this.prevY = this.y;
    const ax = inp.axisX;
    const ay = inp.axisY;
    const mag = Math.hypot(ax, ay);
    this.moving = mag > 0.15;
    if (this.moving) {
      const sp = SPEED * Math.min(1, mag * 1.2);
      const ox = this.x;
      const oy = this.y;
      this.moveAxis((ax / Math.max(1, mag)) * sp * dt, 0);
      this.moveAxis(0, (ay / Math.max(1, mag)) * sp * dt);
      if (Math.abs(ax) > Math.abs(ay) * 1.1) this.facing = ax < 0 ? 'left' : 'right';
      else this.facing = ay < 0 ? 'up' : 'down';
      const real = Math.hypot(this.x - ox, this.y - oy) / dt;
      this.walkT += dt * Math.max(0.45, real / SPEED);
      this.stepAcc += dt * Math.max(0.45, real / SPEED);
      if (this.stepAcc > 0.25) {
        this.stepAcc = 0;
        audio.sfx('step');
      }
    } else {
      this.walkT = 0;
      this.stepAcc = 0.2;
    }

    for (const n of this.npcs) n.update(dt, this.map, this.x, this.y);
    this.safe = Math.max(0, this.safe - dt);
    for (const f of this.foes) {
      f.update(dt, this.map, this.x, this.y, this.safe > 0);
      if (!f.def.boss && this.safe <= 0 && f.touches(this.x, this.y)) {
        this.startBattle(f);
        return;
      }
    }

    // Sorties : le héros est dans la zone et marche dans la bonne direction
    if (this.moving)
      for (const e of this.map.exits) {
        const inside = this.x >= e.x && this.x < e.x + e.w && this.y - 4 >= e.y && this.y - 4 < e.y + e.h;
        if (inside && (!e.dir || e.dir === this.facing)) {
          if (!check(e.if)) {
            // passage fermé : on recule et on explique pourquoi
            this.x = this.prevX;
            this.y = this.prevY;
            const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[this.facing];
            if (!this.blocked(this.x + back[0] * 6, this.y + back[1] * 6)) {
              this.x += back[0] * 6;
              this.y += back[1] * 6;
            }
            if (e.deny) this.startDialogue(DIALOGUES[e.deny] ?? narration(e.deny));
            return;
          }
          this.warp(e.to, e.spawn);
          return;
        }
      }

    this.focus = this.findFocus();
    if (inp.pressed('confirm') && this.focus) {
      inp.consume('confirm');
      audio.sfx('open');
      const f = this.focus;
      if (f.kind === 'npc') this.startDialogue(DIALOGUES[f.npc.def.dialogue], f.npc);
      else if (f.kind === 'foe') {
        const go = () => this.startBattle(f.foe, 'none');
        if (f.foe.def.intro) this.startDialogue(DIALOGUES[f.foe.def.intro], undefined, go);
        else go();
      } else if (f.obj.dyn) this.useDyn(f.obj);
      else if (f.obj.interact) this.startDialogue(f.obj.interact);
    }

    this.cam.setView(this.c.display.w, this.c.display.h);
    this.cam.update(dt, this.x, this.y - 16, this.moving ? ax : 0, this.moving ? ay : 0);
    // part du temps laissée au préchargement : ce qui reste d'une image à 60 i/s après le rendu
    const budget = Math.max(0.5, Math.min(this.moving ? 4 : 8, 12 - this.renderMs));
    this.map.prefetch(this.cam.x, this.cam.y, this.c.display.w, this.c.display.h, this.moving ? ax : 0, this.moving ? ay : 0, budget);
  }

  /** Ce que le héros a devant lui (PNJ d'abord, puis objets). */
  private findFocus(): Focus | null {
    const fx = this.x + (this.facing === 'left' ? -REACH : this.facing === 'right' ? REACH : 0);
    const fy = this.y - 4 + (this.facing === 'up' ? -REACH : this.facing === 'down' ? REACH * 0.7 : 0);
    let best: { d: number; f: Focus } | null = null;
    // par-dessus un comptoir : si la tuile devant est bloquée, on porte la voix plus loin
    const dx = this.facing === 'left' ? -1 : this.facing === 'right' ? 1 : 0;
    const dy = this.facing === 'up' ? -1 : this.facing === 'down' ? 1 : 0;
    const overCounter = this.map.isSolid(Math.floor((this.x + dx * 28) / TILE), Math.floor((this.y - 4 + dy * 28) / TILE));
    for (const n of this.npcs) {
      const d = Math.hypot(fx - n.x, fy - (n.y - 4));
      const d2 = overCounter ? Math.hypot(fx + dx * TILE - n.x, fy + dy * TILE - (n.y - 4)) : Infinity;
      const dd = Math.min(d, d2);
      if (dd < 22 && (!best || dd < best.d)) best = { d: dd, f: { kind: 'npc', npc: n } };
    }
    for (const f of this.foes) {
      if (!f.def.boss) continue;
      const d = Math.hypot(fx - f.x, fy - (f.y - 8));
      if (d < 34 && (!best || d < best.d)) best = { d, f: { kind: 'foe', foe: f } };
    }
    if (best) return best.f;
    for (const o of this.map.objects) {
      if (o.hidden || !this.canUse(o)) continue;
      const d = Math.hypot(fx - (o.ix ?? o.x), fy - (o.iy ?? o.y - 6));
      if (d < 24 && (!best || d < best.d)) best = { d, f: { kind: 'obj', obj: o } };
    }
    return best?.f ?? null;
  }

  /** L'objet réagit-il quand on le regarde ? */
  private canUse(o: WorldObject): boolean {
    const d = o.dyn;
    if (!d) return !!o.interact;
    if (d.kind === 'chest' || d.kind === 'lever') return !check(d.flag);
    return true;
  }

  /** Coffres, leviers, obstacles, Lanternes. */
  private useDyn(o: WorldObject): void {
    const d = o.dyn!;
    switch (d.kind) {
      case 'chest': {
        const c = d.chest ?? {};
        setFlags({ [d.flag!]: true });
        const got: string[] = [];
        if (c.item) {
          party.addItem(c.item, c.n ?? 1);
          got.push(`${nameOf(c.item)}${(c.n ?? 1) > 1 ? ` ×${c.n}` : ''}`);
        }
        if (c.gold) {
          party.gold += c.gold;
          got.push(`${c.gold} pièces`);
        }
        audio.sfx('chest');
        this.showToast(`Coffre ouvert : ${got.join(' et ') || 'il est vide'}.`);
        this.map.refresh();
        break;
      }
      case 'lever':
        setFlags({ [d.flag!]: true });
        audio.sfx('lever');
        this.showToast('Le levier bascule. Quelque part, un mécanisme grince.');
        this.map.refresh();
        break;
      case 'blocker':
        this.startDialogue(DIALOGUES[d.blocker!.text] ?? narration(d.blocker!.text));
        break;
      case 'lantern':
        this.useLantern(o);
        break;
    }
  }

  private useLantern(o: WorldObject): void {
    const ld = o.dyn!.lantern!;
    const lit = !ld.flag || check(ld.flag);
    if (!lit) {
      if (!check(ld.requires)) {
        this.startDialogue(
          narration('@ Une grande Lanterne, éteinte. La brume colle à son verre ; quelque chose, tout près, étouffe sa braise.'),
        );
        return;
      }
      setFlags({ [ld.flag!]: true });
      this.map.refresh();
      audio.sfx('lantern');
      this.showToast(`La Lanterne de ${ld.name} brûle à nouveau !`);
      const story = ld.story ? DIALOGUES[ld.story] : null;
      if (story) this.startDialogue(story, undefined, () => this.autosave());
      else this.autosave();
      return;
    }
    this.startDialogue(lanternMenu(ld.name, this.map.def.id, !ld.flag));
  }

  private blocked(x: number, y: number): boolean {
    const bx = x - HIT_W / 2;
    const by = y - HIT_H;
    if (this.map.boxBlocked(bx, by, HIT_W, HIT_H)) return true;
    if (this.npcs.some((n) => n.blocks(bx, by, HIT_W, HIT_H))) return true;
    // un boss barre le passage
    return this.foes.some((f) => f.def.boss && bx < f.x + 18 && bx + HIT_W > f.x - 18 && by < f.y && by + HIT_H > f.y - 14);
  }

  /** Déplacement par axe, avec glissement le long des murs et contournement des coins. */
  private moveAxis(dx: number, dy: number): void {
    const nx = this.x + dx;
    const ny = this.y + dy;
    if (!this.blocked(nx, ny)) {
      this.x = nx;
      this.y = ny;
      return;
    }
    for (const nudge of [4, -4, 8, -8]) {
      const ox = dy !== 0 ? nudge : 0;
      const oy = dx !== 0 ? nudge : 0;
      if (!this.blocked(this.x + ox, this.y + oy) && !this.blocked(nx + ox, ny + oy)) {
        const step = Math.abs(dx || dy);
        this.x += Math.sign(ox) * Math.min(Math.abs(ox), step);
        this.y += Math.sign(oy) * Math.min(Math.abs(oy), step);
        return;
      }
    }
  }

  private ambient(): Ambient {
    return this.ambientIdx === 0 ? this.map.def.ambient : EXTRA_AMBIENTS[this.ambientIdx - 1].a;
  }

  /** Durée du dernier rendu (ms, moyenne glissante). */
  private renderMs = 8;

  render(ctx: CanvasRenderingContext2D, alpha: number): void {
    const t0 = performance.now();
    this.draw(ctx, alpha);
    this.renderMs = this.renderMs * 0.9 + (performance.now() - t0) * 0.1;
  }

  private draw(ctx: CanvasRenderingContext2D, alpha: number): void {
    const { w, h, ui } = this.c.display;
    const { x: camX, y: camY } = this.cam.view(alpha);
    const def = this.map.def;
    const amb = this.ambient();

    // 1) Fond : eau animée dehors, vide dedans
    if (def.indoor && !this.map.hasWater) {
      ctx.fillStyle = '#07060d';
      ctx.fillRect(0, 0, w, h);
    } else {
      const wf = getWaterFrames()[Math.floor(this.t * 5) % WATER_FRAMES];
      const ox = -(((camX % WATER_TILE) + WATER_TILE) % WATER_TILE);
      const oy = -(((camY % WATER_TILE) + WATER_TILE) % WATER_TILE);
      for (let y = oy; y < h; y += WATER_TILE) for (let x = ox; x < w; x += WATER_TILE) ctx.drawImage(wf, x, y);
    }

    // 2) Sol (en intérieur avec de l'eau : le dehors de la carte reste noir)
    this.map.drawGround(ctx, camX, camY, w, h);
    if (def.indoor && this.map.hasWater) {
      ctx.fillStyle = '#07060d';
      const mw = this.map.width - camX;
      const mh = this.map.height - camY;
      if (camX < 0) ctx.fillRect(0, 0, -camX, h);
      if (camY < 0) ctx.fillRect(0, 0, w, -camY);
      if (mw < w) ctx.fillRect(mw, 0, w - mw, h);
      if (mh < h) ctx.fillRect(0, mh, w, h - mh);
    }

    // 3) Objets et personnages triés par profondeur
    const hx = Math.round(this.prevX + (this.x - this.prevX) * alpha);
    const hy = Math.round(this.prevY + (this.y - this.prevY) * alpha);
    const heroTop = hy - 40;
    const items: Array<{ y: number; draw: () => void }> = [];
    const fire = fireFrames();
    for (const o of this.map.objects) {
      if (o.hidden) continue;
      const s = o.sprite;
      const left = o.x - s.ax - camX;
      const top = o.y - s.ay - camY;
      if (left > w || top > h || left + s.c.width < 0 || top + s.c.height < 0) continue;
      items.push({
        y: o.y,
        draw: () => {
          let a = 1;
          if (o.tall && o.y > hy && hx > o.x - s.ax + 4 && hx < o.x - s.ax + s.c.width - 4 && heroTop < o.y - 8 && hy > o.y - s.ay) a = 0.55;
          if (a < 1) ctx.globalAlpha = a;
          ctx.drawImage(s.c, Math.round(left), Math.round(top));
          if (o.fire) ctx.drawImage(fire[Math.floor(this.t * 10) % 4], Math.round(o.x + o.fire.dx - camX), Math.round(o.y + o.fire.dy - camY));
          if (a < 1) ctx.globalAlpha = 1;
        },
      });
    }
    for (const n of this.npcs) {
      const nx = Math.round(n.prevX + (n.x - n.prevX) * alpha) - camX;
      const ny = Math.round(n.prevY + (n.y - n.prevY) * alpha) - camY;
      const fr = n.moving ? Math.floor(n.walkT * 7) % 4 : 0;
      const bob = !n.moving && Math.sin(this.t * 2 + n.x) > 0.6 ? 1 : 0;
      items.push({
        y: n.y,
        draw: () => {
          ctx.drawImage(shadow(), nx - 9, ny - 3);
          drawChar(ctx, n.sheet, n.facing, fr, nx, ny + bob);
        },
      });
    }
    for (const f of this.foes) {
      const fx = Math.round(f.prevX + (f.x - f.prevX) * alpha) - camX;
      const fy = Math.round(f.prevY + (f.y - f.prevY) * alpha) - camY;
      const fr = f.frames[Math.floor(f.t * 2.2 + f.x) % 2];
      items.push({
        y: f.y,
        draw: () => {
          ctx.drawImage(shadow(), fx - 9, fy - 3);
          const img = f.facing === 'left' ? flipped(fr.c) : fr.c;
          const ax = f.facing === 'left' ? fr.c.width - fr.ax : fr.ax;
          if (f.state === 'stunned') ctx.globalAlpha = 0.6;
          ctx.drawImage(img, fx - ax, fy - fr.ay);
          ctx.globalAlpha = 1;
          if (f.state === 'alert' || f.state === 'chase') {
            const bob = f.state === 'alert' ? -Math.round(Math.abs(Math.sin(this.t * 14)) * 3) : 0;
            drawText(ctx, '!', fx, fy - fr.ay - 12 + bob, { color: '#ff6b7a', align: 'center', scale: 2 });
          }
        },
      });
    }
    const frame = this.moving ? Math.floor(this.walkT * 7) % 4 : 0;
    const blink = this.safe > 0 && this.safe < 2.4 && Math.floor(this.t * 12) % 2 === 0;
    items.push({
      y: hy,
      draw: () => {
        if (blink) return;
        ctx.drawImage(shadow(), hx - camX - 9, hy - camY - 3);
        drawChar(ctx, this.heroSheet, this.facing, frame, hx - camX, hy - camY);
      },
    });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();

    // 4) Ombres de nuages, éclairage, brume
    if (!def.indoor) drawCloudShadows(ctx, camX, camY, w, h, this.t, def.clouds * (1 - amb.dark));
    const lights: Light[] = this.map.lights.map((l) => ({ ...l, x: l.x - camX, y: l.y - camY }));
    const hand = this.facing === 'left' ? -8 : this.facing === 'right' ? 8 : 10;
    lights.push({ x: hx - camX + hand, y: hy - camY - 18, r: def.indoor ? 44 : 60, color: '#ffb35a', glow: 0.35, flicker: 0.15, seed: 1 });
    this.light.render(ctx, w, h, amb, lights, this.t);
    if (!def.indoor) drawFog(ctx, camX, camY, w, h, this.t, def.fog);

    // 5) Bulle d'interaction au-dessus de ce que l'on regarde
    if (this.focus && this.c.game.top === this) {
      let bx: number;
      let by: number;
      if (this.focus.kind === 'npc') {
        bx = this.focus.npc.x;
        by = this.focus.npc.y - 50;
      } else if (this.focus.kind === 'foe') {
        bx = this.focus.foe.x;
        by = this.focus.foe.y - this.focus.foe.frames[0].ay - 14;
      } else {
        const o = this.focus.obj;
        bx = o.ix ?? o.x;
        by = (o.iy ?? o.y) - Math.min(o.sprite.ay, 60) - 10;
      }
      const b = bubble();
      const bob = Math.round(Math.sin(this.t * 5) * 1.5);
      ctx.drawImage(b, Math.round(bx - camX - b.width / 2), Math.round(by - camY - b.height + bob));
    }

    // 6) Interface
    if (this.banner < 3.6 && this.c.game.top === this) {
      const a = Math.min(1, this.banner / 0.4, (3.6 - this.banner) / 0.6);
      ctx.globalAlpha = a;
      const bw = Math.min(w - 16 * ui, 260 * ui);
      const bx = (w - bw) / 2;
      const by = (this.c.input.device === 'touch' ? 58 : 14) * ui;
      const s1 = fitScale(def.name, bw - 12, ui);
      const sub = def.subtitle ?? '';
      const s2 = sub ? fitScale(sub, bw - 12, ui) : 0;
      drawWindow(ctx, bx, by, bw, 9 * s1 + (sub ? 9 * s2 + 2 * ui : 0) + 12 * ui);
      drawText(ctx, def.name, w / 2, by + 6 * ui, { scale: s1, align: 'center', color: PAL.gold });
      if (sub) drawText(ctx, sub, w / 2, by + 6 * ui + 11 * s1, { scale: s2, align: 'center', color: PAL.dim });
      ctx.globalAlpha = 1;
    }
    if (this.toast) {
      const a = Math.min(1, this.toast.t / 0.3);
      ctx.globalAlpha = a;
      const tw = Math.min(w - 16 * ui, 340 * ui);
      const lines = wrap(this.toast.text, tw - 20 * ui, ui);
      const th = lines.length * 12 * ui + 14 * ui;
      const tx = (w - tw) / 2;
      const ty = this.c.input.device === 'touch' ? 56 * ui : h - th - 10 * ui;
      drawWindow(ctx, tx, ty, tw, th);
      lines.forEach((l, i) => drawText(ctx, l, tx + 10 * ui, ty + 8 * ui + i * 12 * ui, { scale: ui }));
      ctx.globalAlpha = 1;
    }
    if (this.saveFx > 0) {
      // petite flamme qui pulse : sauvegarde automatique
      ctx.globalAlpha = Math.min(1, this.saveFx * 2);
      const tx = w - 8 * ui;
      const ty = h - 14 * ui;
      drawText(ctx, 'Sauvegarde', tx - 10 * ui, ty, { scale: ui, align: 'right', color: PAL.gold });
      ctx.fillStyle = Math.floor(this.t * 6) % 2 ? '#ffb347' : '#ffe8a0';
      ctx.fillRect(tx - 6 * ui, ty, 4 * ui, 6 * ui);
      ctx.globalAlpha = 1;
    }
    if (DEBUG) {
      drawText(ctx, `${def.id} ${Math.floor(this.x / TILE)},${Math.floor(this.y / TILE)}  ${w}×${h} ×${this.c.display.scale} · T : ambiance`, 4, h - 10, { color: PAL.ok });
    }
  }
}

let shadowC: HTMLCanvasElement | null = null;
/** Ombre portée des personnages (ellipse pleine, sans anticrénelage). */
function shadow(): HTMLCanvasElement {
  if (shadowC) return shadowC;
  const p = new Painter(19, 6);
  for (let y = 0; y < 6; y++)
    for (let x = 0; x < 19; x++) {
      const nx = (x + 0.5 - 9.5) / 9.5;
      const ny = (y + 0.5 - 3) / 3;
      if (nx * nx + ny * ny <= 1) p.set(x, y, [16, 20, 52], 107);
    }
  shadowC = p.toCanvas();
  return shadowC;
}

let bubbleC: HTMLCanvasElement | null = null;
/** Petite bulle « … » signalant qu'on peut interagir. */
function bubble(): HTMLCanvasElement {
  if (bubbleC) return bubbleC;
  const p = new Painter(15, 12);
  const ink: [number, number, number] = [26, 28, 60];
  const paper: [number, number, number] = [246, 244, 255];
  p.rect(1, 0, 13, 9, ink);
  p.rect(0, 1, 15, 7, ink);
  p.rect(1, 1, 13, 7, paper);
  p.rect(6, 9, 3, 1, ink);
  p.set(7, 10, ink);
  p.set(7, 9, paper);
  for (const x of [4, 7, 10]) p.set(x, 4, ink);
  bubbleC = p.toCanvas();
  return bubbleC;
}

/** Menu d'une Lanterne allumée : repos, voyage vers les autres Lanternes, rien. */
function lanternMenu(name: string, mapId: string, village: boolean): Dialogue {
  const dests = LANTERN_NET.filter((l) => l.map !== mapId && (!l.flag || check(l.flag)));
  const nodes: Record<string, DNode> = {
    menu: {
      lines: [
        village
          ? '@ La Lanterne du hameau. Sa braise palpite, patiente, comme un cœur qui attend les autres.'
          : `@ La Lanterne de ${name} brûle haut et clair. La brume recule à distance respectueuse.`,
      ],
      choices: [
        { text: 'Se reposer', next: 'repos' },
        ...(dests.length ? [{ text: 'Voyager…', next: 'voyage' }] : []),
        { text: 'Rien', next: 'rien' },
      ],
    },
    repos: { lines: ['@ Sa chaleur te gagne. Le groupe reprend des forces.'], action: 'repos' },
    rien: { lines: [] },
    voyage: {
      lines: ['@ Les flammes des autres Lanternes dansent dans le verre. Laquelle rejoindre ?'],
      choices: [...dests.map((d) => ({ text: d.name, next: `go_${d.id}` })), { text: 'Rester ici', next: 'rien' }],
    },
  };
  for (const d of dests) nodes[`go_${d.id}`] = { lines: [], action: `voyage:${d.id}` };
  return { start: [[null, 'menu']], nodes };
}
