// Mécaniques de la Cambuse (CARAIBES.md, section 3) : Butin et Mutinerie, abordage,
// canonnier, perroquet et les phases des caïds qui les reprennent. Ici les réglages, les
// états et leur déroulement ; `combat.ts` ne fait qu'appeler les accroches. Tout est en
// secondes de jeu. Règles communes : annoncé par un texte et une image, ne tue jamais à
// lui seul, ne bloque jamais la partie, et ne recule personne.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Scene } from '@babylonjs/core/scene';
import type { Combat, Enemy } from './combat';
import type { Ally } from './team';
import type { MoveDef } from './moves';
import type { Role } from '../content/types';
import { ButinFx } from '../render/butin-fx';
import { ROLE_DMG } from './waves';
import { FLOOR_Z_MAX, FLOOR_Z_MIN } from '../render/stage';

export const BUTIN = {
  chance: 0.25,
  life: 6,
  max: 2,
  /** La phase « butin » en renverse trois d'un coup. */
  bossMax: 3,
  bossEvery: 10,
  /** Temps avant qu'un matelot ne la lorgne (Gaspard a sa chance). */
  wait: 0.6,
  /** Il la lorgne, « ! » et pointillé, avant de quitter son poste. */
  eye: 0.7,
  dmgPerPart: 0.2,
  maxParts: 3,
  /** Demi-largeur du ramassage « en passant ». */
  grabX: 0.75,
  grabZ: 0.95,
};

export const MUTINERIE = {
  cases: 5,
  casesDuo: 6,
  time: 6,
  /** Un coup du mutin : part des PV max de sa victime (« à +50 % » d'un coup de base de 12 %). */
  hit: 0.18,
  every: 1,
  /** Part des coups ennemis qu'il attire. */
  draw: 0.5,
  /** Caïd démoralisé. */
  taken: 0.15,
};

export const ABORDAGE = {
  time: 1.2,
  /** Fenêtre pendant laquelle il reste sur le flanc (s). */
  flank: 3,
  sprawl: 1.5,
  bossEvery: 9,
};

export const CANON = { fuse: 2, bossFuse: 3, mul: 3, rest: 2.2, bossEvery: 8 };

export const PERROQUET = { share: 0.5, delay: 0.35, away: 6 };

/**
 * Quels comportements une famille montre (index du stage dans la région, 0 à 12) : on les
 * découvre un par un, et la Passe les montre tous. La Passe mélange les familles : chaque
 * ennemi garde les siens.
 */
const ABORDEURS = [1, 5, 7, 8, 10, 12];
const CANONNIERS = [2, 6, 8, 9, 12];
const PERCHOIRS = [4, 6, 9, 11, 12];

export type CambuseMet = { butin: boolean; mutinerie: boolean; abordage: boolean; canon: boolean; perroquet: boolean };

/** État propre à un ennemi (posé à la demande). */
export interface CambuseEnemy {
  parts: number;
  claim?: Purse;
  eyeing?: number;
  mutin?: boolean;
  demor?: number;
  boarder?: boolean;
  board?: { t: number; x0: number; x: number; z: number; ally: Ally | null };
  flank?: number;
  canon?: boolean;
  fuse?: { t: number; dur: number };
  perch?: boolean;
  swing?: number;
}

export interface Purse {
  x: number;
  z: number;
  t: number;
  by?: Enemy;
}

/** Ce que le combat prête aux mécaniques. */
export interface CambuseHost {
  combat: Combat;
  scene: Scene;
  enemies(): Enemy[];
  heroDamage(dmg: number, shake?: number): void;
  spawn(role: Role, x: number, z: number): Enemy;
  fire(e: Enemy, mul: number, coco: boolean): void;
  kill(e: Enemy): void;
  familyStep(e: Enemy): number;
  portrait(): boolean;
  /** Petit écran : debout (cadre étroit) ou couché (boutons en bas à gauche). */
  compact(): boolean;
}

export class Cambuse {
  purses: Purse[] = [];
  grogne = 0;
  /** Mutinerie en cours : secondes restantes. */
  mutiny = 0;
  private view: ButinFx | null = null;
  private gauge: HTMLElement | null = null;
  private drawn = '';
  private t = 0;
  private bird: { on: boolean; boss: boolean; carrier: Enemy | null; away: number; pos: Vector3 } = { on: false, boss: false, carrier: null, away: 0, pos: new Vector3() };
  private on = false;
  readonly met: CambuseMet = { butin: false, mutinerie: false, abordage: false, canon: false, perroquet: false };

  constructor(private h: CambuseHost) {}

  private st(e: Enemy): CambuseEnemy {
    return (e.cb ??= { parts: 0 });
  }

  /** Entrée ou sortie de la région : on repart propre (changement de stage ou KO). */
  reset(active: boolean): void {
    this.on = active;
    this.purses = [];
    this.grogne = 0;
    this.mutiny = 0;
    this.bird.on = false;
    this.bird.carrier = null;
    if (active) this.view ??= new ButinFx(this.h.scene);
    this.view?.begin();
    this.view?.end();
    this.hud();
  }

  get active(): boolean {
    return this.on;
  }

  get hasPurse(): boolean {
    return this.purses.length > 0;
  }

  get cases(): number {
    return this.h.combat.team.size ? MUTINERIE.casesDuo : MUTINERIE.cases;
  }

  isMutin(e: Enemy): boolean {
    return e.cb?.mutin === true;
  }

  /** Occupé à autre chose qu'à tenir son rang dans la mêlée. */
  private loose(e: Enemy): boolean {
    const c = e.cb;
    return !!c && (!!c.claim || !!c.mutin || !!c.flank);
  }

  busy(e: Enemy): boolean {
    return this.loose(e);
  }

  /** Dégâts reçus en plus (caïd démoralisé). */
  taken(e: Enemy): number {
    return (e.cb?.demor ?? 0) > 0 ? 1 + MUTINERIE.taken : 1;
  }

  // --- Vagues -------------------------------------------------------------------

  onSpawn(list: Enemy[], wave: number): void {
    if (!this.on) return;
    let boarders = 0;
    let gunners = 0;
    let perch = false;
    for (const e of list) {
      const step = this.h.familyStep(e);
      const role = e.def.role;
      // La deuxième vague les montre à coup sûr ; ensuite, une fois sur deux.
      const roll = wave === 2 || wave === 3 || Math.random() < 0.5;
      if (role === 'rapide' && !boarders && roll && ABORDEURS.includes(step)) {
        boarders++;
        const c = this.st(e);
        c.boarder = true;
        // Il attend un peu dans la mâture avant de se jeter à la corde.
        c.board = { t: -(1.6 + Math.random() * 1.5), x0: 0, x: 0, z: 0, ally: null };
        e.burrow = 'air';
        e.view.root.setEnabled(false);
      }
      if (role === 'tireur' && !gunners && roll && CANONNIERS.includes(step)) {
        gunners++;
        this.st(e).canon = true;
      }
      if (role === 'soutien' && !perch && PERCHOIRS.includes(step) && Math.random() < 0.7) {
        perch = true;
        this.st(e).perch = true;
      }
    }
    if (perch && !this.bird.on) this.perchOn(false);
  }

  private perchOn(boss: boolean): void {
    this.bird.on = true;
    this.bird.boss = boss;
    this.bird.carrier = null;
    this.bird.away = 0;
    this.bird.pos.set(this.h.combat.heroX + 9, 5, 0);
    this.met.perroquet = true;
    this.h.combat.blague('perroquet');
  }

  // --- Chaque image -------------------------------------------------------------

  update(dt: number): void {
    if (!this.on) return;
    this.t += dt;
    const es = this.h.enemies();
    for (const e of es) {
      const c = e.cb;
      if (!c) continue;
      if (c.demor) c.demor = Math.max(0, c.demor - dt);
      // Tout étourdissement éteint la mèche.
      if (c.fuse && e.stun > 0) this.snuff(e);
      if (c.flank) {
        c.flank = Math.max(0, c.flank - dt);
        if (!c.flank) e.view.root.rotation.y = Math.PI - 0.85;
      }
      if (c.claim && !this.purses.includes(c.claim)) c.claim = undefined;
    }
    this.updatePurses(dt);
    this.updateMutiny(dt);
    this.updateBird(dt);
  }

  private updatePurses(dt: number): void {
    const { combat } = this.h;
    for (const p of [...this.purses]) {
      p.t += dt;
      if (p.t >= BUTIN.life) {
        this.drop(p);
        continue;
      }
      // Gaspard la prend en passant.
      if (p.t > 0.3 && !combat.isKo && Math.abs(p.x - combat.heroX) < BUTIN.grabX && Math.abs(p.z - combat.heroZ) < BUTIN.grabZ) {
        this.take(p);
        continue;
      }
      if (p.by && (!this.h.enemies().includes(p.by) || p.by.cb?.claim !== p || p.by.cb.mutin)) p.by = undefined;
      if (!p.by && p.t > BUTIN.wait) this.claim(p);
    }
  }

  private claim(p: Purse): void {
    let best: Enemy | null = null;
    let bd = 7;
    for (const e of this.h.enemies()) {
      const c = e.cb;
      if (e.def.role === 'caid' || e.burrow !== 'none' || e.stun > 0 || e.dash > 0) continue;
      if (c && (c.mutin || c.claim || c.fuse || c.flank || c.parts >= BUTIN.maxParts)) continue;
      // « Enfumé » (sauce Boucanée) : il ne voit plus la bourse.
      if (this.h.combat.sauced(e, 'boucanee')) continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    if (!best) return;
    const c = this.st(best);
    c.claim = p;
    c.eyeing = BUTIN.eye;
    p.by = best;
    this.h.combat.sfx?.blip(1.8);
  }

  private drop(p: Purse): void {
    const i = this.purses.indexOf(p);
    if (i >= 0) this.purses.splice(i, 1);
    if (p.by?.cb?.claim === p) p.by.cb.claim = undefined;
  }

  /** Gaspard empoche une part : une case de Grogne. */
  take(p: Purse): void {
    if (!this.purses.includes(p)) return;
    this.drop(p);
    const { combat } = this.h;
    this.grogne = Math.min(this.cases, this.grogne + 1);
    combat.sfx?.takePurse();
    combat.floating(new Vector3(p.x, 1.1, p.z), 'Butin !', '#ffe27a');
    this.hud();
    combat.blague('butin');
  }

  /** « La grande marmite » : des cases de Grogne d'un coup (à la Cambuse seulement). */
  fill(n: number): void {
    if (!this.on) return;
    this.grogne = Math.min(this.cases, this.grogne + n);
    this.hud();
  }

  private spill(x: number, z: number, max: number): void {
    if (this.purses.length >= max) return;
    const zz = Math.max(FLOOR_Z_MIN + 0.3, Math.min(FLOOR_Z_MAX - 0.3, z));
    this.purses.push({ x, z: zz, t: 0 });
    this.met.butin = true;
    this.h.combat.sfx?.purse();
  }

  private updateMutiny(dt: number): void {
    const es = this.h.enemies();
    if (this.mutiny > 0) {
      this.mutiny -= dt;
      const m = es.find((e) => e.cb?.mutin);
      // À la fin, le mutin se rend : KO compté, butin doublé.
      if (m && (this.mutiny <= 0 || es.length === 1)) this.surrender(m);
      return;
    }
    if (this.grogne < this.cases || this.h.combat.isKo) return;
    const boss = es.find((e) => e.def.role === 'caid');
    if (boss) {
      if (boss.burrow !== 'none') return;
      this.st(boss).demor = MUTINERIE.time;
      this.announce('Le caïd est démoralisé !');
      this.mutiny = MUTINERIE.time;
      return;
    }
    const crew = es.filter((e) => e.burrow === 'none');
    if (crew.length < 2) return; // sans candidat, la Grogne attend
    const hx = this.h.combat.heroX;
    const m = crew.sort((a, b) => (b.cb?.parts ?? 0) - (a.cb?.parts ?? 0) || Math.abs(b.x - hx) - Math.abs(a.x - hx))[0];
    const c = this.st(m);
    c.mutin = true;
    c.claim = undefined;
    c.fuse = undefined;
    c.flank = 0;
    c.swing = 0.6;
    m.stun = 0;
    m.burn = undefined;
    this.mutiny = MUTINERIE.time;
    this.announce('Un matelot en moins !');
  }

  private announce(sub: string): void {
    const { combat } = this.h;
    this.grogne = 0;
    this.met.mutinerie = true;
    this.hud();
    combat.banner('MUTINERIE !', sub);
    combat.sfx?.mutiny();
    combat.blague('mutinerie');
  }

  private surrender(m: Enemy): void {
    this.mutiny = 0;
    this.h.combat.floating(new Vector3(m.x, m.view.centerY() + 1.1, m.z), 'Je me rends !', '#bfe4ff');
    this.h.kill(m);
  }

  // --- Ennemis ------------------------------------------------------------------

  /** Comportement qui remplace le comportement normal. Vrai : le combat ne fait plus rien. */
  override(e: Enemy, dt: number): boolean {
    const c = e.cb;
    if (!c) return false;
    const d = e.def;
    if (c.mutin) {
      this.fightFor(e, c, dt);
      return true;
    }
    if (c.fuse) {
      e.view.moving = 0;
      c.fuse.t -= dt;
      if (c.fuse.t <= 0) {
        c.fuse = undefined;
        this.h.combat.sfx?.cannon();
        e.view.attack(() => {});
        this.h.fire(e, d.role === 'caid' ? (CANON.mul * ROLE_DMG.tireur) / ROLE_DMG.caid : CANON.mul, true);
        e.cd = d.cooldown * CANON.rest;
      }
      return true;
    }
    if (c.claim) {
      const p = c.claim;
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const dist = Math.hypot(dx, dz);
      if ((c.eyeing ?? 0) > 0) {
        c.eyeing! -= dt;
        e.view.moving = 0;
        return true;
      }
      const mods = this.h.combat.duo.mods(e.id);
      const pace = mods?.move ?? 1;
      if (dist < 0.4) {
        this.pocket(e, c, p);
        return false;
      }
      if (pace > 0) {
        if (mods?.slippery) this.h.combat.duo.step(e.id); // gras au sol : il tombe avant la bourse
        const sp = Math.max(1.5, d.speed * e.spdMul) * pace;
        const k = Math.min(dist, sp * dt);
        e.x += (dx / dist) * k;
        e.z += (dz / dist) * k;
        e.view.moving = 1;
      }
      return true;
    }
    if (c.flank) {
      // Sur le flanc : il colle sa cible par-derrière et frappe une fois.
      e.view.root.rotation.y = -0.5;
      e.view.moving = 0;
      // Il reste à côté de sa cible si elle avance.
      const who = c.board?.ally;
      if (who && e.stun <= 0) {
        const s = this.spot(e, who);
        const k = Math.min(1, dt * 8);
        e.x += (s.x - e.x) * k;
        e.z += (s.z - e.z) * k;
      }
      if (e.cd <= 0 && !e.view.busy) {
        e.cd = d.cooldown;
        const who = c.board?.ally ?? null;
        e.view.attack(() => {
          if (who) who.hurt(e.dmg * 0.7, undefined, { from: 'abordage', foe: e.id });
          else this.h.heroDamage(e.dmg, 0.1);
          c.flank = 0.25; // puis il repasse devant de lui-même
        });
      }
      return true;
    }
    return false;
  }

  private pocket(e: Enemy, c: CambuseEnemy, p: Purse): void {
    this.drop(p);
    c.claim = undefined;
    e.dmg *= (1 + BUTIN.dmgPerPart * (c.parts + 1)) / (1 + BUTIN.dmgPerPart * c.parts);
    c.parts++;
    this.h.combat.sfx?.stolen();
    this.h.combat.floating(new Vector3(e.x, e.view.centerY() + 1.2, e.z), 'Ma part !', '#ffb04a');
  }

  private fightFor(m: Enemy, c: CambuseEnemy, dt: number): void {
    const foes = this.h.enemies().filter((o) => o !== m && o.burrow === 'none' && !o.cb?.mutin);
    const t = foes.sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
    m.view.root.rotation.z = 0;
    if (!t) {
      m.view.moving = 0;
      return;
    }
    const side = m.x < t.x ? -1 : 1;
    m.view.root.rotation.y = side < 0 ? -0.85 : Math.PI - 0.85;
    const wantX = t.x + side * (t.def.radius + m.def.radius + 0.25);
    const dx = wantX - m.x;
    const dz = t.z - m.z;
    const dist = Math.hypot(dx, dz);
    c.swing = (c.swing ?? 0) - dt;
    if (dist > 0.4) {
      const sp = Math.max(3, m.def.speed * 1.5);
      const k = Math.min(dist, sp * dt);
      m.x += (dx / dist) * k;
      m.z += (dz / dist) * k;
      m.view.moving = 1;
    } else m.view.moving = 0;
    if (c.swing <= 0 && Math.abs(m.x - t.x) < t.def.radius + m.def.radius + 1.2) {
      c.swing = MUTINERIE.every;
      m.view.attack(() => this.h.combat.allyHit(t, t.maxHp * MUTINERIE.hit));
    }
  }

  /** Vol à la corde (l'ennemi est hors d'atteinte : `burrow = 'air'`). */
  flight(e: Enemy, dt: number): void {
    const c = this.st(e);
    const b = c.board!;
    const { combat } = this.h;
    e.view.moving = 0;
    const was = b.t;
    b.t += dt;
    if (b.t < 0) return;
    if (was < 0) {
      b.ally = combat.team.any();
      const spot = this.spot(e, b.ally);
      b.x = spot.x;
      b.z = spot.z;
      b.x0 = combat.heroX + (this.h.portrait() ? 3 : 5);
      e.view.root.setEnabled(true);
      e.view.root.rotation.y = -0.5;
      this.met.abordage = true;
      combat.sfx?.rope();
      combat.floating(new Vector3(b.x0 - 1, 3, b.z), 'À l’abordage !', '#ffe6a0');
    }
    // L'allié visé marche pendant le vol : la corde le suit.
    if (b.ally) ({ x: b.x, z: b.z } = this.spot(e, b.ally));
    const u = Math.min(1, b.t / ABORDAGE.time);
    e.x = b.x0 + (b.x - b.x0) * u;
    e.z = b.z;
    if (u >= 1) this.land(e, c);
  }

  /**
   * Où il se pose, derrière la ligne. Contre un allié, à CÔTÉ de lui, à sa profondeur : posé
   * devant, il le cachait. Le bord gauche tient dans le cadre du téléphone debout.
   */
  private spot(e: Enemy, ally: Ally | null): { x: number; z: number } {
    const { combat } = this.h;
    const r = e.def.radius;
    if (!ally) return { x: combat.heroX - 1 - r * 0.5, z: Math.max(FLOOR_Z_MIN + 0.3, combat.heroZ - 1.15) };
    const at = ally.position;
    // Petit écran : le cadre est étroit, ou les boutons couvrent le bas à gauche. Il se serre
    // un peu contre sa cible, un pas en retrait.
    if (this.h.compact()) return { x: Math.max(at.x - r - 0.35, combat.heroX - 2.25), z: Math.min(FLOOR_Z_MAX - r, at.z + 0.6) };
    return { x: at.x - r - 0.6, z: at.z - 0.1 };
  }

  /** Hauteur de l'abordeur en vol. */
  lift(e: Enemy): number {
    const b = e.cb?.board;
    if (e.burrow !== 'air' || !b) return 0;
    const u = Math.max(0, Math.min(1, b.t / ABORDAGE.time));
    return (1 - u) * (1 - u) * 3.6 + Math.sin(u * Math.PI) * 0.5;
  }

  private land(e: Enemy, c: CambuseEnemy): void {
    const { combat } = this.h;
    e.burrow = 'none';
    c.flank = ABORDAGE.flank;
    e.cd = 0.9;
    combat.sfx?.land();
    combat.dust(e);
    if (c.board!.ally) {
      // Une sauce Grasse sur le pont : il dérape à l'arrivée. Sinon sa chaîne saute 1 s.
      if (this.h.enemies().some((o) => o !== e && combat.sauced(o, 'grasse') && Math.abs(o.x - e.x) < 5)) {
        this.sprawl(e, 'Dérapage !');
      } else c.board!.ally.interrupt(1);
    }
  }

  /** Il s'étale : étourdi, hors du flanc. */
  private sprawl(e: Enemy, text: string): void {
    const c = this.st(e);
    c.flank = 0;
    e.stun = Math.max(e.stun, ABORDAGE.sprawl);
    this.h.combat.floating(new Vector3(e.x, e.view.centerY() + 0.9, e.z), text, '#8fe0ff');
  }

  /** Coup à `projection` ou `corps` : cueille aussi l'abordeur, même derrière. */
  catches(e: Enemy, move: MoveDef): boolean {
    return !!e.cb?.flank && (move.tags.includes('projection') || move.tags.includes('corps'));
  }

  /** Remplace (vrai) la frappe normale d'un ennemi. */
  strike(e: Enemy): boolean {
    if (!this.on) return false;
    const c = e.cb;
    if (c?.canon) {
      this.light(e, CANON.fuse);
      return true;
    }
    // La mutinerie attire la moitié des coups.
    const m = this.mutiny > 0 && this.h.enemies().find((o) => o.cb?.mutin);
    if (m && m !== e && e.def.role !== 'soutien' && Math.random() < MUTINERIE.draw) {
      this.h.combat.floating(new Vector3(m.x, m.view.centerY() + 0.6, m.z), 'Traître !', '#ffffff');
      return true;
    }
    return false;
  }

  private light(e: Enemy, dur: number): void {
    this.st(e).fuse = { t: dur, dur };
    this.met.canon = true;
    this.h.combat.sfx?.fuse(dur);
    this.h.combat.blague('canon');
    // « Givré » (sauce Coco) et la Mousse : la mèche est mouillée.
    if (this.h.combat.sauced(e, 'mousse') || this.h.combat.sauced(e, 'cocoGivree')) this.snuff(e);
  }

  /** Ce qu'un héros voit de lui (`AllyWorld.intel`). */
  intel(e: Enemy): { fuse: boolean; parrot: boolean; parts: number; boarding: boolean } {
    return { fuse: !!e.cb?.fuse, parrot: this.bird.on && this.bird.carrier === e, parts: e.cb?.parts ?? 0, boarding: e.burrow === 'air' || !!e.cb?.flank };
  }

  /** « Poche décousue » : une part retombe au sol, son bonus part avec. */
  unpocket(e: Enemy): void {
    const c = e.cb;
    if (!this.on || !c || c.parts <= 0) return;
    e.dmg *= (1 + BUTIN.dmgPerPart * (c.parts - 1)) / (1 + BUTIN.dmgPerPart * c.parts);
    c.parts--;
    this.spill(e.x, e.z, BUTIN.bossMax);
  }

  /** Le perroquet s'envole (dix petits coups de Noé, par exemple). */
  scareParrot(e: Enemy): void {
    const b = this.bird;
    if (!b.on || b.carrier !== e) return;
    b.away = PERROQUET.away;
    b.carrier = null;
    this.h.combat.floating(new Vector3(e.x, e.view.centerY() + 1.4, e.z), 'Envolé !', '#7fe05a');
    this.h.combat.sfx?.squawk();
  }

  snuff(e: Enemy): void {
    if (!e.cb?.fuse) return;
    e.cb.fuse = undefined;
    e.cd = e.def.cooldown * 1.5;
    this.h.combat.sfx?.snuff();
    this.h.combat.floating(new Vector3(e.x, e.view.centerY() + 1, e.z), 'Pschit.', '#cfe8ff');
  }

  /** Après une frappe du porteur : le perroquet la fait répéter. */
  echo(e: Enemy): void {
    const b = this.bird;
    if (!b.on || b.carrier !== e || b.away > 0 || e.def.role === 'soutien') return;
    const { combat } = this.h;
    if (combat.sauced(e, 'sucree')) return; // le bec collé
    combat.after(PERROQUET.delay, () => {
      if (!this.h.enemies().includes(e) || b.carrier !== e || e.stun > 0 || combat.isKo) return;
      combat.floating(new Vector3(e.x, e.view.centerY() + 1.4, e.z), 'Encore !', '#7fe05a');
      combat.sfx?.squawk();
      if (e.def.role === 'tireur') this.h.fire(e, PERROQUET.share, false);
      else if (e.x - e.def.radius - combat.heroX < e.def.reach + 0.8) this.h.heroDamage(e.dmg * PERROQUET.share, 0.05);
    });
  }

  private updateBird(dt: number): void {
    const b = this.bird;
    if (!b.on) return;
    const es = this.h.enemies();
    // Il disparaît avec le dernier soutien (celui du caïd : avec le caïd).
    const keeper = es.some((e) => (b.boss ? e.def.role === 'caid' : e.def.role === 'soutien' && !e.cb?.mutin));
    if (!keeper) {
      b.on = false;
      b.carrier = null;
      return;
    }
    if (b.away > 0) {
      b.away -= dt;
      b.carrier = null;
      return;
    }
    if (b.carrier && (!es.includes(b.carrier) || b.carrier.cb?.mutin)) b.carrier = null;
    if (!b.carrier) {
      const order: Role[] = ['costaud', 'tireur', 'sbire', 'rapide', 'caid'];
      const hx = this.h.combat.heroX;
      b.carrier = es
        .filter((e) => e.burrow === 'none' && !e.cb?.mutin && e.def.role !== 'soutien' && e.x - hx < 12 && (b.boss || e.def.role !== 'caid'))
        .sort((x, y) => order.indexOf(x.def.role) - order.indexOf(y.def.role))[0] ?? null;
    }
  }

  // --- Coups de Gaspard ---------------------------------------------------------

  /** Au premier impact : balayages et charges ramassent les bourses de leur zone. */
  onMove(move: MoveDef, x0: number, reach: number, z: number): void {
    if (!this.on) return;
    const charge = move.tags.includes('charge');
    const sweep = charge || move.tags.includes('balayage') || !!move.ultimate;
    if (!sweep) return;
    const x1 = x0 + reach + (move.dash ?? 0) + 0.4;
    for (const p of [...this.purses]) {
      if (p.x > x0 - 1 && p.x < x1 && Math.abs(p.z - z) < move.width + 0.7) this.take(p);
    }
    // Une charge souffle les mèches à sa portée.
    if (charge) for (const e of this.h.enemies()) if (e.cb?.fuse && e.x - e.def.radius < x1 + 1.5) this.snuff(e);
  }

  /** Un impact a porté sur `e` (encore debout). */
  onHit(e: Enemy, move: MoveDef): void {
    if (!this.on) return;
    if (e.cb?.flank && this.catches(e, move)) this.sprawl(e, 'Étalé !');
    const b = this.bird;
    if (b.on && b.carrier === e && move.tags.includes('lourd')) {
      b.away = PERROQUET.away;
      b.carrier = null;
      this.h.combat.floating(new Vector3(e.x, e.view.centerY() + 1.4, e.z), 'Envolé !', '#7fe05a');
      this.h.combat.sfx?.squawk();
    }
  }

  /** Un ennemi tombe (déjà retiré de la mêlée). */
  onKill(e: Enemy): void {
    if (!this.on) return;
    const c = e.cb;
    if (c?.claim) c.claim.by = undefined;
    if (c?.mutin) {
      this.mutiny = 0;
      this.h.combat.doubleButin(e);
      return;
    }
    if (e.def.role !== 'caid' && Math.random() < BUTIN.chance) this.spill(e.x, e.z, BUTIN.max);
  }

  /** La vague est finie : il ne reste que les bourses (elles s'éteignent d'elles-mêmes). */
  waveCleared(boss: boolean): void {
    if (boss) this.reset(this.on);
    else this.bird.on = false;
  }

  // --- Caïds --------------------------------------------------------------------

  /** Phases propres à la région. */
  special(e: Enemy): void {
    const { combat } = this.h;
    const n = this.h.enemies().length;
    switch (e.special) {
      case 'butin':
        if (e.specialCd <= 0) {
          e.specialCd = BUTIN.bossEvery;
          combat.floating(new Vector3(e.x, 3.3, e.z), 'La cale se renverse !', '#ffe27a');
          const hx = combat.heroX;
          for (let i = 0; i < BUTIN.bossMax; i++) {
            const x = Math.min(e.x - 0.8, hx + 1.2 + i * 0.9);
            combat.after(i * 0.15, () => this.spill(x, combat.heroZ + (i - 1) * 0.9, BUTIN.bossMax));
          }
          // Sans équipage, personne pour les disputer : il en appelle un.
          if (n < 2) this.h.spawn('sbire', e.x + 1.2, e.z + 0.8);
        }
        break;
      case 'abordage':
        if (e.specialCd <= 0 && n < 4) {
          e.specialCd = ABORDAGE.bossEvery;
          combat.floating(new Vector3(e.x, 3.3, e.z), 'Tout le monde à bord !', '#ffe6a0');
          for (let i = 0; i < Math.min(2, 5 - n); i++) {
            const add = this.h.spawn('rapide', e.x, e.z);
            const c = this.st(add);
            c.boarder = true;
            c.board = { t: -0.1 - i * 1.6, x0: 0, x: 0, z: 0, ally: null };
            add.burrow = 'air';
            add.view.root.setEnabled(false);
          }
        }
        break;
      case 'canon':
        if (e.specialCd <= 0 && !e.cb?.fuse && e.stun <= 0 && !e.view.busy) {
          e.specialCd = CANON.bossEvery;
          combat.floating(new Vector3(e.x, 3.3, e.z), 'En joue !', '#ff8a6a');
          this.light(e, CANON.bossFuse);
        }
        break;
      case 'perroquet':
        if (e.specialCd <= 0) {
          e.specialCd = 9;
          combat.floating(new Vector3(e.x, 3.3, e.z), 'Va lui répéter !', '#7fe05a');
          if (n < 2) this.h.spawn('sbire', e.x + 1.4, e.z - 0.8);
          if (!this.bird.on) this.perchOn(true);
        }
        break;
    }
  }

  // --- Affichage ----------------------------------------------------------------

  draw(dt: number): void {
    const v = this.view;
    if (!v) return;
    v.begin();
    if (this.on) {
      const t = this.t;
      for (const p of this.purses) v.purse(p.x, p.z, p.t, BUTIN.life - p.t);
      for (const e of this.h.enemies()) {
        const c = e.cb;
        if (!c) continue;
        const s = e.def.scale ?? 1;
        const head = (e.def.legLen + 0.85) * s + (e.def.role === 'costaud' ? 0.6 : e.def.role === 'caid' ? 1.3 : 0.1);
        if (e.burrow === 'air' && c.board) {
          if (c.board.t < 0) continue;
          v.landing(c.board.x, c.board.z, Math.min(1, c.board.t / ABORDAGE.time));
          const y = this.lift(e) + head;
          v.rope(new Vector3((c.board.x0 + c.board.x) / 2, 7.5, c.board.z), new Vector3(e.x, y, e.z));
          continue;
        }
        for (let i = 0; i < c.parts; i++) v.plume(e.x, head, e.z, i);
        if (c.claim) {
          v.alert(e.x - 0.15, head + 0.45, e.z, t);
          v.dashes(e.x, e.z, c.claim.x, c.claim.z, t, '#ffe23a');
        }
        if (c.mutin) v.mutin(e.x, e.z, e.def.radius, head, t);
        if (c.fuse) {
          v.fuse(e.x, head + 0.3, e.z, c.fuse.t / c.fuse.dur, t);
          v.dashes(e.x - e.def.radius, e.z, this.h.combat.heroX, this.h.combat.heroZ, t, '#ff3a28', true, 0.09 + Math.max(0, Math.sin(t * 16)) * 0.05);
        }
      }
      const b = this.bird;
      if (b.on) {
        const k = Math.min(1, dt * 7);
        const e = b.carrier;
        const goal = e
          ? new Vector3(e.x + e.def.radius * 0.45, (e.def.legLen + (e.def.role === 'caid' ? 1.9 : e.def.role === 'costaud' ? 1.2 : 0.8)) * (e.def.scale ?? 1), e.z - e.def.radius * 0.6)
          : new Vector3(this.h.combat.heroX + 6, 5.5, 0);
        Vector3.LerpToRef(b.pos, goal, k, b.pos);
        v.bird(b.pos, t, !e || Vector3.Distance(b.pos, goal) > 0.3);
      }
    }
    v.end();
  }

  /** Le pavillon de Grogne, sous le numéro de vague. */
  private hud(): void {
    if (typeof document === 'undefined') return;
    if (!this.gauge) {
      const ticket = document.getElementById('hudWave')?.parentElement;
      if (!ticket || !this.on) return;
      this.gauge = document.createElement('div');
      this.gauge.className = 'grogne';
      ticket.appendChild(this.gauge);
    }
    const want = this.on ? `${this.grogne}/${this.cases}` : '';
    if (want === this.drawn) return;
    this.drawn = want;
    this.gauge.hidden = !this.on;
    this.gauge.setAttribute('aria-label', `Grogne de l’équipage : ${this.grogne} sur ${this.cases}`);
    this.gauge.innerHTML = `<em>Grogne</em>${Array.from({ length: this.cases }, (_, i) => `<i${i < this.grogne ? ' class="on"' : ''}></i>`).join('')}`;
  }
}
