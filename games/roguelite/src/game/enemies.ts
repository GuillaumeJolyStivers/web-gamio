import * as THREE from 'three';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import { CELL, Cell, cellAt, worldToCell, type EnemyKind, type Level } from '../world/levelgen';
import { collideCircle, lineOfSight } from '../world/physics';
import type { ZoneDef } from '../data/zones';

interface KindDef {
  hp: number;
  speed: number;
  dmg: number;
  range: number;
  cd: number;
  radius: number;
  bodyY: number;
  bodyR: number;
  headY: number;
  headR: number;
  headF: number;
  hover: number;
  prefer: number; // distance préférée
  cores: number;
}

const KINDS: Record<EnemyKind, KindDef> = {
  rusher: { hp: 40, speed: 5.4, dmg: 11, range: 1.9, cd: 0.9, radius: 0.45, bodyY: 0.6, bodyR: 0.6, headY: 0.7, headR: 0.24, headF: 0.6, hover: 0, prefer: 0, cores: 1 },
  gunner: { hp: 60, speed: 3.3, dmg: 7, range: 24, cd: 2.0, radius: 0.45, bodyY: 1.15, bodyR: 0.5, headY: 1.78, headR: 0.24, headF: 0, hover: 0, prefer: 11, cores: 2 },
  flyer: { hp: 34, speed: 4.2, dmg: 9, range: 20, cd: 2.1, radius: 0.5, bodyY: 0, bodyR: 0.6, headY: 0, headR: 0.22, headF: 0.35, hover: 2.6, prefer: 8, cores: 2 },
  heavy: { hp: 230, speed: 2.3, dmg: 6, range: 15, cd: 2.5, radius: 0.8, bodyY: 1.6, bodyR: 1.0, headY: 2.45, headR: 0.32, headF: 0.05, hover: 0, prefer: 7, cores: 5 },
  boss: { hp: 1800, speed: 2.4, dmg: 12, range: 40, cd: 2.2, radius: 1.6, bodyY: 3, bodyR: 2.0, headY: 3, headR: 0.75, headF: 1.0, hover: 0, prefer: 12, cores: 60 },
};

export interface EnemyCtx {
  level: Level;
  zone: ZoneDef;
  player: THREE.Vector3; // position des yeux
  playerFeet: number;
  flow: Int16Array | null;
  dt: number;
  time: number;
  shoot(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, color: THREE.ColorRepresentation, size?: number, homing?: number): void;
  melee(e: Enemy, dmg: number): void;
  summon(kind: EnemyKind, x: number, z: number): void;
  slam(e: Enemy, radius: number, dmg: number): void;
  onBossPhase(e: Enemy, phase: number): void;
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
let nextId = 1;

export class Enemy {
  static flashStrength = 0.55;
  marked = false;
  id = nextId++;
  def: KindDef;
  model: EnemyModel;
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = 0;
  hp: number;
  maxHp: number;
  dmg: number;
  speed: number;
  scale: number;
  active = false;
  dead = false;
  deadT = 0;
  attackT: number;
  windup = 0;
  burst = 0;
  burstT = 0;
  flashT = 0;
  spawnT = 0;
  twitch = 0;
  stagger = 0;
  strafe = 1;
  strafeT = 0;
  losT = 0;
  hasLos = false;
  animT = Math.random() * 10;
  name: string;
  // boss
  phase = 0;
  pattern = 0;
  patternT = 3;
  chargeT = 0;
  chargeDir = new THREE.Vector3();
  shotColor: THREE.Color;

  constructor(
    public kind: EnemyKind,
    public elite: boolean,
    zone: ZoneDef,
    x: number,
    z: number,
    hpMult: number,
    dmgMult: number,
    public room: number,
  ) {
    this.def = KINDS[kind];
    this.scale = elite && kind !== 'boss' ? 1.2 : 1;
    this.maxHp = this.hp = this.def.hp * hpMult * (elite && kind !== 'boss' ? 2.6 : 1);
    this.dmg = this.def.dmg * dmgMult * (elite && kind !== 'boss' ? 1.3 : 1);
    this.speed = this.def.speed * (elite ? 1.08 : 1) * (0.92 + Math.random() * 0.16);
    this.model = buildEnemyModel(kind, zone, elite);
    this.model.root.scale.setScalar(this.scale);
    this.pos.set(x, this.def.hover, z);
    this.model.root.position.copy(this.pos);
    this.yaw = Math.random() * Math.PI * 2;
    this.attackT = 0.5 + Math.random() * this.def.cd;
    this.name = kind === 'boss' ? zone.boss : zone.enemies[kind];
    if (elite && kind !== 'boss') this.name += ' (élite)';
    this.shotColor = new THREE.Color(kind === 'boss' ? zone.neon2 : zone.style === 'ruche' ? '#9dff3a' : zone.style === 'colonie' ? '#ff7b2e' : '#ff2e6a');
  }

  get radius() {
    return this.def.radius * this.scale;
  }

  bodyCenter(out: THREE.Vector3) {
    return out.set(this.pos.x, this.pos.y + this.def.bodyY * this.scale, this.pos.z);
  }

  headCenter(out: THREE.Vector3) {
    const f = this.def.headF * this.scale;
    return out.set(this.pos.x + Math.sin(this.yaw) * f, this.pos.y + this.def.headY * this.scale, this.pos.z + Math.cos(this.yaw) * f);
  }

  get bodyR() {
    return this.def.bodyR * this.scale;
  }

  get headR() {
    return this.def.headR * this.scale;
  }

  get cores() {
    return Math.round(this.def.cores * (this.elite ? 4 : 1));
  }

  alert() {
    this.active = true;
  }

  update(ctx: EnemyCtx) {
    const dt = ctx.dt;
    const m = this.model;
    this.animT += dt;
    if (this.dead) {
      this.deadT += dt;
      // chute et dissolution
      m.root.rotation.z = Math.min(Math.PI / 2, this.deadT * 5) * (this.id % 2 ? 1 : -1);
      m.root.scale.setScalar(this.scale * Math.max(0.001, 1 - this.deadT * 3));
      m.root.position.y = this.pos.y - this.deadT * (this.def.hover > 0 ? 6 : 0.8);
      if (this.def.hover > 0) m.root.position.y = Math.max(0.2, m.root.position.y);
      return;
    }
    if (this.spawnT > 0) {
      this.spawnT = Math.max(0, this.spawnT - dt);
      const k = 1 - this.spawnT / 0.5;
      m.root.scale.setScalar(this.scale * (k < 1 ? 0.2 + 0.8 * (1 - Math.pow(1 - k, 3)) * 1.08 : 1));
    }
    if (this.twitch > 0) this.twitch = Math.max(0, this.twitch - dt);
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      const f = on ? Enemy.flashStrength : 0;
      for (const mat of m.materials) mat.emissive.setRGB(f, f, f);
    }
    this.stagger = Math.max(0, this.stagger - dt);

    const toP = tmpV.set(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z);
    const dist = toP.length();
    // ligne de vue (cadencée)
    this.losT -= dt;
    if (this.losT <= 0) {
      this.losT = 0.2 + Math.random() * 0.1;
      const eyeY = this.pos.y + this.def.headY * this.scale;
      this.hasLos = dist < 45 && lineOfSight(ctx.level, this.pos.x, eyeY, this.pos.z, ctx.player.x, ctx.player.y - 0.1, ctx.player.z);
      if (!this.active && this.hasLos && dist < 20) this.alert();
    }
    if (!this.active) {
      this.idleAnim(dt);
      return;
    }

    if (this.kind === 'boss') {
      this.updateBoss(ctx, dist);
    } else {
      this.updateMove(ctx, dist);
      this.updateAttack(ctx, dist);
    }

    // orientation vers le joueur (ou la direction de marche)
    const targetYaw = this.hasLos || dist < 4 ? Math.atan2(toP.x, toP.z) : Math.atan2(this.vel.x, this.vel.z) || this.yaw;
    let dy = targetYaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * Math.min(1, dt * (this.kind === 'boss' ? 2.5 : 8));

    // animation
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const walk = this.animT * (4 + speed * 2);
    m.legs.forEach((l, k) => {
      if (this.kind === 'flyer') l.rotation.x = Math.PI + Math.sin(this.animT * 4 + k) * 0.3;
      else l.rotation.x = Math.sin(walk + (k % 2) * Math.PI) * Math.min(0.7, speed * 0.15);
    });
    for (const s of m.spinners) s.rotation.z += dt * (this.kind === 'boss' ? 1.5 : 4);
    const wind = this.windup > 0 ? 1 : 0;
    m.arms.forEach(a => {
      a.rotation.x = -wind * 0.8 + Math.sin(this.animT * 2) * 0.05;
    });
    // télégraphie : l'œil s'illumine avant de tirer
    const charge = this.attackT < 0.45 && this.hasLos ? 1 - this.attackT / 0.45 : 0;
    const base = this.elite && this.kind !== 'boss' ? new THREE.Color(0xffd400) : null;
    if (base) m.glowMat.color.copy(base).lerp(new THREE.Color(1, 1, 1), charge * 0.7);
    else m.glowMat.color.copy(this.shotColor).lerp(new THREE.Color(1, 1, 1), charge * 0.7);

    const bob = this.def.hover > 0 ? Math.sin(this.animT * 2.2) * 0.25 : Math.abs(Math.sin(walk)) * 0.05 * Math.min(1, speed);
    m.root.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    m.root.rotation.y = this.yaw;
    // sursaut à l'impact
    m.body.rotation.z = this.twitch > 0 ? Math.sin(this.twitch * 80) * this.twitch * 1.6 : 0;
    m.body.rotation.x = this.twitch * 1.2;
  }

  private idleAnim(dt: number) {
    const m = this.model;
    for (const s of m.spinners) s.rotation.z += dt;
    const bob = this.def.hover > 0 ? Math.sin(this.animT * 2.2) * 0.25 : 0;
    m.root.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    m.root.rotation.y = this.yaw;
  }

  private flowDir(ctx: EnemyCtx, out: THREE.Vector3): boolean {
    const flow = ctx.flow;
    if (!flow) return false;
    const { i, j } = worldToCell(this.pos.x, this.pos.z);
    const w = ctx.level.w;
    const here = flow[j * w + i];
    let best = here < 0 ? 9999 : here;
    let bi = -1;
    let bj = -1;
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = i + di;
        const nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= w || nj >= ctx.level.h) continue;
        const d = flow[nj * w + ni];
        if (d < 0) continue;
        if (di && dj && (cellAt(ctx.level, ni, j) !== Cell.Floor || cellAt(ctx.level, i, nj) !== Cell.Floor)) continue;
        if (d < best) {
          best = d;
          bi = ni;
          bj = nj;
        }
      }
    if (bi < 0) return false;
    out.set((bi + 0.5) * CELL - this.pos.x, 0, (bj + 0.5) * CELL - this.pos.z).normalize();
    return true;
  }

  private updateMove(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    const desired = tmpV2.set(0, 0, 0);
    const toP = new THREE.Vector3(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z).normalize();
    const prefer = this.def.prefer;
    if (this.hasLos && (dist < 7 || this.kind === 'flyer' || prefer > 0)) {
      if (prefer > 0 && dist < prefer * 0.7) desired.copy(toP).multiplyScalar(-0.7);
      else if (prefer > 0 && dist < prefer * 1.3) desired.set(0, 0, 0);
      else desired.copy(toP);
      // déplacement latéral pour les tireurs
      if (prefer > 0) {
        this.strafeT -= dt;
        if (this.strafeT <= 0) {
          this.strafeT = 1 + Math.random() * 2;
          this.strafe = Math.random() < 0.5 ? -1 : 1;
        }
        desired.x += -toP.z * this.strafe * 0.6;
        desired.z += toP.x * this.strafe * 0.6;
      }
    } else if (!this.flowDir(ctx, desired)) {
      if (this.hasLos) desired.copy(toP);
    }
    if (this.kind === 'rusher' && dist < this.def.range * 0.8) desired.set(0, 0, 0);
    const spd = this.speed * (this.stagger > 0 ? 0.25 : 1) * (this.windup > 0 ? 0.2 : 1);
    if (desired.lengthSq() > 1) desired.normalize();
    const accel = 10;
    this.vel.x += (desired.x * spd - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (desired.z * spd - this.vel.z) * Math.min(1, accel * dt);
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const p = { x: this.pos.x, z: this.pos.z };
    collideCircle(ctx.level, p, this.radius, this.def.hover > 0 ? this.def.hover : 0);
    this.pos.x = p.x;
    this.pos.z = p.z;
    if (this.def.hover > 0) {
      const targetY = Math.min(ctx.zone.ceiling ? ctx.zone.wallHeight - 0.8 : 4, Math.max(1.6, ctx.player.y + 1));
      this.pos.y += (targetY - this.pos.y) * Math.min(1, dt * 1.5);
    }
  }

  private updateAttack(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    this.attackT -= dt;
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burst--;
        this.burstT = 0.13;
        this.fireAt(ctx, 0.05, 20);
      }
      return;
    }
    if (this.kind === 'rusher') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = 0.28;
        this.attackT = this.def.cd;
      }
      return;
    }
    if (!this.hasLos || dist > this.def.range || this.attackT > 0) return;
    this.attackT = this.def.cd * (0.8 + Math.random() * 0.4);
    if (this.kind === 'gunner') {
      if (ctx.zone.style === 'ruche') this.fireAt(ctx, 0.03, 15, 0.7);
      else {
        this.burst = 3;
        this.burstT = 0;
      }
    } else if (this.kind === 'flyer') {
      this.fireAt(ctx, 0.02, 11, 0.8, 0.8);
    } else if (this.kind === 'heavy') {
      for (let k = -2; k <= 2; k++) this.fireAt(ctx, 0.02, 17, 0.55, 0, k * 0.11);
    }
  }

  private fireAt(ctx: EnemyCtx, spread: number, speed: number, size = 0.45, homing = 0, yawOff = 0, dmgMult = 1) {
    const from = tmpV.copy(this.model.muzzle.position).multiplyScalar(1);
    this.model.muzzle.getWorldPosition(from);
    // vise le torse du joueur, avec anticipation légère
    const target = new THREE.Vector3(ctx.player.x, ctx.player.y - 0.4, ctx.player.z);
    const dir = target.sub(from).normalize();
    if (yawOff) dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOff);
    dir.x += (Math.random() - 0.5) * spread * 2;
    dir.y += (Math.random() - 0.5) * spread * 2;
    dir.z += (Math.random() - 0.5) * spread * 2;
    ctx.shoot(from.clone(), dir.normalize(), speed, this.dmg * dmgMult, this.shotColor, size, homing);
  }

  // --- Boss : schémas d'attaque en 3 phases
  private updateBoss(ctx: EnemyCtx, dist: number) {
    const dt = ctx.dt;
    const ratio = this.hp / this.maxHp;
    const newPhase = ratio < 0.33 ? 2 : ratio < 0.66 ? 1 : 0;
    if (newPhase > this.phase) {
      this.phase = newPhase;
      ctx.onBossPhase(this, newPhase);
      // invoque des sbires
      const n = 2 + newPhase;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        ctx.summon(newPhase === 2 ? 'gunner' : 'rusher', this.pos.x + Math.cos(a) * 4, this.pos.z + Math.sin(a) * 4);
      }
    }
    const toP = new THREE.Vector3(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z);
    const dirP = toP.clone().normalize();
    const style = ctx.zone.style;

    // déplacement
    if (this.chargeT > 0) {
      this.chargeT -= dt;
      this.vel.copy(this.chargeDir).multiplyScalar(14);
      if (this.chargeT <= 0) ctx.slam(this, 5, this.dmg * 1.6);
    } else {
      const want = dist > 14 ? dirP.clone() : dist < 8 ? dirP.clone().multiplyScalar(-0.6) : new THREE.Vector3(-dirP.z, 0, dirP.x).multiplyScalar(0.7);
      this.vel.lerp(want.multiplyScalar(this.speed * (1 + this.phase * 0.25)), Math.min(1, dt * 2));
    }
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    const p = { x: this.pos.x, z: this.pos.z };
    collideCircle(ctx.level, p, this.radius, style === 'station' ? 2 : 0);
    if (this.chargeT > 0 && (Math.abs(p.x - this.pos.x) > 0.01 || Math.abs(p.z - this.pos.z) > 0.01)) {
      this.chargeT = 0;
      ctx.slam(this, 5, this.dmg * 1.6);
    }
    this.pos.x = p.x;
    this.pos.z = p.z;

    // attaques
    this.patternT -= dt;
    if (this.burst > 0) {
      this.burstT -= dt;
      if (this.burstT <= 0) {
        this.burst--;
        this.burstT = 0.12;
        this.fireAt(ctx, 0.07, 22, 0.6, 0, 0, 0.45);
      }
    }
    if (this.patternT > 0 || this.chargeT > 0) return;
    const speedUp = 1 - this.phase * 0.18;
    this.pattern = (this.pattern + 1) % 4;
    const from = new THREE.Vector3();
    this.model.muzzle.getWorldPosition(from);
    switch (this.pattern) {
      case 0: {
        // anneau de projectiles
        const n = 16 + this.phase * 6;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + ctx.time;
          ctx.shoot(from.clone().setY(1.4), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 10 + this.phase * 2, this.dmg * 0.8, this.shotColor, 0.7);
        }
        this.patternT = 2.4 * speedUp;
        break;
      }
      case 1:
        this.burst = 5 + this.phase * 2;
        this.burstT = 0;
        this.patternT = 2.6 * speedUp;
        break;
      case 2:
        if (style === 'colonie' || (style === 'ruche' && this.phase > 0)) {
          this.chargeT = 1.1;
          this.chargeDir.copy(dirP);
          this.patternT = 2.2 * speedUp;
        } else {
          // orbes à tête chercheuse
          for (let k = 0; k < 3 + this.phase; k++) {
            const a = (k - 1) * 0.5;
            ctx.shoot(from.clone(), dirP.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a).setY(0.3), 7, this.dmg, this.shotColor, 1.0, 1.4);
          }
          this.patternT = 3 * speedUp;
        }
        break;
      case 3: {
        // éventail
        for (let k = -4; k <= 4; k++) {
          const d = dirP.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), k * 0.12);
          d.y = (ctx.player.y - 0.5 - from.y) / Math.max(1, dist);
          ctx.shoot(from.clone(), d, 16, this.dmg * 0.8, this.shotColor, 0.6);
        }
        this.patternT = 2.2 * speedUp;
        break;
      }
    }
  }

  takeHit(amount: number, knock?: THREE.Vector3) {
    this.hp -= amount;
    this.flashT = 0.07;
    this.twitch = 0.12;
    this.active = true;
    if (knock && this.kind !== 'boss' && this.kind !== 'heavy') {
      this.vel.addScaledVector(knock, 1.5);
      this.stagger = Math.max(this.stagger, 0.12);
    }
    if (this.hp <= 0 && !this.dead) {
      this.dead = true;
      this.hp = 0;
      for (const mat of this.model.materials) mat.emissive.setRGB(0.3, 0.3, 0.3);
      return true;
    }
    return false;
  }

  dispose(scene: THREE.Scene) {
    scene.remove(this.model.root);
    disposeEnemyModel(this.model);
  }
}
