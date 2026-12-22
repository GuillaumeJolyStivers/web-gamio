// Démonstration de combat (étape 2) : Gaspard avance, des groupes de Racines
// arrivent, chacun joue son rôle, Gaspard enchaîne ses coups et découpe.
// Le vrai système (dégâts, PV, combos construits, vagues de stage) arrive à l'étape 3 ;
// cette démo sert à valider modèles, animations et lisibilité.

import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Hero, CUT_OF, type HeroAction } from '../render/hero';
import { EnemyView } from '../render/enemy';
import { Pieces } from '../render/pieces';
import { Shape, vertexColorMaterial } from '../render/lowpoly';
import type { Stage } from '../render/stage';
import { FLOOR_Z_MAX, FLOOR_Z_MIN } from '../render/stage';
import type { EnemyDef } from '../content/types';
import { RACINES } from '../content/racines';

interface Enemy {
  view: EnemyView;
  def: EnemyDef;
  x: number;
  z: number;
  hp: number;
  cd: number;
  slot: number;
  kb: number;
}

interface Shot {
  mesh: Mesh;
  pos: Vector3;
  vel: Vector3;
  life: number;
}

const { CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA } = RACINES;

/** Composition des groupes de la démo (cycle). */
const GROUPS: EnemyDef[][] = [
  [CAROTTE, CAROTTE, CAROTTE],
  [CAROTTE, RADIS, RADIS],
  [CAROTTE, PANAIS, CAROTTE],
  [BETTERAVE, CAROTTE, CAROTTE],
  [CELERI, CAROTTE, RADIS, PANAIS],
  [BIG_RUTA, CAROTTE, CAROTTE],
];

const COMBO: HeroAction[] = ['taille', 'eclair', 'pied', 'taille', 'epaule'];
const HERO_Z = -0.4;

export class Encounter {
  heroX = 0;
  heroZ = HERO_Z;
  /** Gel de l'image à l'impact (s). */
  private hitStop = 0;
  private enemies: Enemy[] = [];
  private shots: Shot[] = [];
  private pieces: Pieces;
  private group = 0;
  private sinceClear = 0;
  private comboI = 0;
  private bossIntro = false;
  private shotTpl = new Map<string, Mesh>();
  private shotMat;
  onWave: ((n: number, boss: boolean) => void) | null = null;

  constructor(
    private scene: Scene,
    private hero: Hero,
    private stage: Stage,
  ) {
    this.pieces = new Pieces(scene, vertexColorMaterial(scene, 'pieces'));
    this.shotMat = vertexColorMaterial(scene, 'shots');
  }

  get timeScale(): number {
    return this.hitStop > 0 ? 0.05 : 1;
  }

  /** Debug : commence la démo au groupe n (1 = premier). */
  startAt(n: number): void {
    this.group = Math.max(0, n - 1);
  }

  /** Remet la démo à zéro (retour au titre). */
  reset(): void {
    for (const e of this.enemies) e.view.dispose();
    this.enemies = [];
    for (const s of this.shots) s.mesh.dispose();
    this.shots = [];
    this.group = 0;
    this.sinceClear = 0;
  }

  /** Galerie : tout le bestiaire aligné, immobile, pour les captures. */
  gallery(): void {
    const list = [CAROTTE, RADIS, PANAIS, BETTERAVE, CELERI, BIG_RUTA];
    let x = this.heroX + 1.6;
    for (const def of list) {
      const view = new EnemyView(this.scene, def);
      x += def.radius + 0.35;
      view.root.position.set(x, 0, 0.2);
      view.root.rotation.y = Math.PI - 0.7;
      x += def.radius + 0.35;
      this.enemies.push({ view, def, x, z: 0.2, hp: 999, cd: 999, slot: 0, kb: 0 });
    }
  }

  private spawnGroup(): void {
    const list = GROUPS[this.group % GROUPS.length];
    const boss = list.includes(BIG_RUTA);
    this.group++;
    this.onWave?.(this.group, boss);
    list.forEach((def, i) => {
      const view = new EnemyView(this.scene, def);
      const z = Math.max(FLOOR_Z_MIN + 0.3, Math.min(FLOOR_Z_MAX - 0.3, HERO_Z + (Math.random() - 0.5) * 3));
      const e: Enemy = { view, def, x: this.heroX + 11 + i * 1.3 + (def.role === 'caid' ? 1.5 : 0), z, hp: def.hp, cd: 1 + Math.random(), slot: i, kb: 0 };
      view.root.position.set(e.x, 0, e.z);
      this.enemies.push(e);
    });
    if (boss) this.bossIntro = true;
  }

  /** `dt` est déjà ralenti par le gel d'impact ; `realDt` sert à décompter ce gel. */
  update(dt: number, playing: boolean, realDt: number): void {
    if (this.hitStop > 0) this.hitStop -= realDt;
    this.pieces.update(dt);
    this.updateShots(dt);
    const hero = this.hero;

    if (!playing) {
      for (const e of this.enemies) {
        e.view.moving = 0;
        e.view.update(dt);
      }
      return;
    }

    // --- Gaspard ---
    const alive = this.enemies;
    let target: Enemy | null = null;
    let best = Infinity;
    for (const e of alive) {
      const dx = e.x - this.heroX;
      if (dx < -0.8) continue;
      const d = dx + Math.abs(e.z - this.heroZ) * 0.5;
      if (d < best) {
        best = d;
        target = e;
      }
    }
    const engaged = target !== null && target.x - target.def.radius - this.heroX < 1.6;
    const near = target !== null && target.x - this.heroX < 7;

    if (this.bossIntro && near && !hero.busy) {
      // Avant le caïd : il resserre son bandana. Seul moment sérieux.
      this.bossIntro = false;
      hero.play('bandana');
    }

    hero.combat += ((near ? 1 : 0) - hero.combat) * Math.min(1, dt * 5);
    const wantWalk = !engaged && !(hero.busy && hero.currentAction !== 'shrug') && !this.bossIntroPlaying();
    hero.walk += ((wantWalk ? 1 : 0) - hero.walk) * Math.min(1, dt * 7);
    if (wantWalk) this.heroX += (near ? 1.8 : 2.4) * hero.walk * dt;

    if (target && engaged) {
      this.heroZ += Math.sign(target.z - this.heroZ) * Math.min(Math.abs(target.z - this.heroZ), 1.4 * dt);
      if (!hero.busy) {
        const a = COMBO[this.comboI++ % COMBO.length];
        hero.play(a, () => this.heroStrike(a));
      }
    }

    // Groupe nettoyé : haussement d'épaules, puis on repart.
    if (alive.length === 0) {
      this.sinceClear += dt;
      if (this.sinceClear > 2.2) {
        this.sinceClear = 0;
        this.spawnGroup();
      }
    }

    // --- Ennemis ---
    for (const e of alive) this.updateEnemy(e, dt);
    this.separate();
  }

  private bossIntroPlaying(): boolean {
    return this.hero.currentAction === 'bandana';
  }

  private updateEnemy(e: Enemy, dt: number): void {
    const d = e.def;
    const v = e.view;
    e.cd -= dt;
    let wantX = this.heroX + d.reach + d.radius;
    let wantZ = this.heroZ + (e.slot % 2 === 0 ? 1 : -1) * Math.ceil(e.slot / 2) * 0.55;
    if (d.role === 'tireur') wantZ = e.z;
    if (d.role === 'soutien') {
      // Se cale derrière l'allié le plus proche de Gaspard, bouclier levé.
      const front = this.enemies.filter((o) => o !== e && o.def.role !== 'soutien').sort((a, b) => a.x - b.x)[0];
      if (front) {
        wantX = front.x + front.def.radius + 0.9;
        wantZ = front.z;
      }
    }
    if (d.role === 'rapide' && e.cd > d.cooldown * 0.5) wantX += 1.4; // harcèle : entre, sort
    wantZ = Math.max(FLOOR_Z_MIN + d.radius * 0.5, Math.min(FLOOR_Z_MAX - d.radius * 0.5, wantZ));

    // Recul après un coup reçu.
    if (e.kb > 0) {
      const k = Math.min(e.kb, dt * 7);
      e.x += k;
      e.kb -= k;
    }
    const dx = wantX - e.x;
    const dz = wantZ - e.z;
    const dist = Math.hypot(dx, dz);
    const canMove = !v.attacking && e.kb <= 0;
    if (canMove && dist > 0.12) {
      const sp = d.speed * Math.min(1, dist);
      e.x += (dx / dist) * sp * dt;
      e.z += (dz / dist) * sp * dt;
      v.moving = Math.min(1, sp / Math.max(0.5, d.speed));
    } else {
      v.moving = 0;
    }

    const inPlace = Math.abs(e.x - wantX) < 0.5;
    if (e.cd <= 0 && inPlace && !v.busy) {
      e.cd = d.cooldown * (0.8 + Math.random() * 0.4);
      v.attack(() => this.enemyStrike(e));
    }
    v.root.position.set(e.x, 0, e.z);
    v.update(dt);
  }

  /** Empêche les ennemis de s'empiler. */
  private separate(): void {
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) {
      for (let j = i + 1; j < es.length; j++) {
        const a = es[i];
        const b = es[j];
        const min = (a.def.radius + b.def.radius) * 0.9;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz);
        if (d < min && d > 1e-4) {
          const push = (min - d) / 2;
          a.x -= (dx / d) * push;
          a.z -= (dz / d) * push;
          b.x += (dx / d) * push;
          b.z += (dz / d) * push;
        } else if (d <= 1e-4) {
          b.z += 0.05;
        }
      }
    }
  }

  private heroStrike(a: HeroAction): void {
    const hx = this.heroX;
    const hz = this.heroZ;
    let hits: Enemy[] = [];
    const inFront = (e: Enemy, reach: number, wz: number) => {
      const dx = e.x - e.def.radius - hx;
      return dx > -0.6 && dx < reach && Math.abs(e.z - hz) < wz + e.def.radius * 0.5;
    };
    switch (a) {
      case 'taille':
        hits = this.enemies.filter((e) => inFront(e, 2.3, 1.1));
        break;
      case 'eclair':
        hits = this.enemies.filter((e) => inFront(e, 2.5, 0.9)).sort((p, q) => p.x - q.x).slice(0, 2);
        break;
      default:
        hits = this.enemies.filter((e) => inFront(e, 1.7, 0.8)).sort((p, q) => p.x - q.x).slice(0, 1);
    }
    if (!hits.length) return;
    let killed = false;
    for (const e of hits) {
      e.hp -= a === 'eclair' ? 1.5 : 1;
      const boss = e.def.role === 'caid';
      const kb = a === 'epaule' ? 1.6 : a === 'pied' ? 1.0 : 0.35;
      e.kb += boss ? kb * 0.2 : kb;
      const s = e.def.scale ?? 1;
      if (e.hp <= 0) {
        killed = true;
        this.kill(e, CUT_OF[a]);
      } else {
        e.view.hurt();
        this.pieces.splash(e.def.juice, new Vector3(e.x - e.def.radius * 0.6, e.view.centerY() * s, e.z), 1, boss ? 2 : 1);
      }
    }
    this.hitStop = killed ? 0.09 : a === 'taille' ? 0.06 : 0.04;
    this.stage.shake(killed ? 0.16 : 0.07);
  }

  private kill(e: Enemy, cut: 'tranches' | 'julienne' | 'des'): void {
    const boss = e.def.role === 'caid';
    const center = new Vector3(e.x, e.view.centerY(), e.z);
    this.pieces.burst(e.def, cut, center, 1, boss ? 2.2 : e.def.role === 'costaud' ? 1.4 : 1);
    e.view.dispose();
    this.enemies.splice(this.enemies.indexOf(e), 1);
    if (boss) {
      this.stage.shake(0.5);
      this.hitStop = 0.25;
    }
    if (this.enemies.length === 0) {
      // Dernier KO du groupe : haussement d'épaules blasé.
      setTimeout(() => {
        if (!this.hero.busy && this.enemies.length === 0) this.hero.play('shrug');
      }, 450);
    }
  }

  private enemyStrike(e: Enemy): void {
    const d = e.def;
    if (d.role === 'tireur') {
      this.fire(e);
      return;
    }
    if (d.role === 'soutien') return; // soin / protection : effet réel à l'étape 3
    const dx = e.x - d.radius - this.heroX;
    if (dx < d.reach + 0.6 && Math.abs(e.z - this.heroZ) < 1 + d.radius * 0.5) {
      this.heroHurt(d.role === 'caid' ? 0.35 : d.role === 'costaud' ? 0.2 : 0.06);
    }
  }

  private heroHurt(shake: number): void {
    this.hero.hurtFlash();
    if (!this.hero.busy) this.hero.play('hit');
    this.stage.shake(shake);
  }

  private fire(e: Enemy): void {
    const d = e.def;
    if (!d.projectile) return;
    let tpl = this.shotTpl.get(d.id);
    if (!tpl) {
      const s = new Shape();
      d.projectile(s);
      tpl = s.mesh(`shot-${d.id}`, this.scene, this.shotMat);
      tpl.setEnabled(false);
      this.shotTpl.set(d.id, tpl);
    }
    const mesh = tpl.clone('shot', null, true) as Mesh;
    mesh.setEnabled(true);
    const from = new Vector3(e.x - 0.3, d.legLen + d.shoulder[1] + 0.2, e.z);
    const to = new Vector3(this.heroX + 0.1, 1.3, this.heroZ);
    const T = 0.7;
    const vel = new Vector3((to.x - from.x) / T, (to.y - from.y) / T + 0.5 * 9 * T, (to.z - from.z) / T);
    mesh.position.copyFrom(from);
    this.shots.push({ mesh, pos: from, vel, life: T });
  }

  private updateShots(dt: number): void {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.vel.y -= 9 * dt;
      s.pos.addInPlace(s.vel.scale(dt));
      s.mesh.position.copyFrom(s.pos);
      s.mesh.rotation.z += dt * 18;
      s.mesh.rotation.x += dt * 7;
      if (s.life <= 0) {
        s.mesh.dispose();
        this.shots.splice(i, 1);
        this.heroHurt(0.04);
      }
    }
  }
}
