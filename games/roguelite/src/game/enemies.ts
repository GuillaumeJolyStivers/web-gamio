import * as THREE from 'three';
import type { BossDef, BossPattern } from '../data/bosses';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import { CELL, Cell, cellAt, worldToCell, type EnemyKind, type Level } from '../world/levelgen';
import { collideCircle, lineOfSight } from '../world/physics';

const ELITE_GLOW = new THREE.Color(0xffd400);
const WHITE = new THREE.Color(1, 1, 1);
/** Intensité des néons ennemis hors attaque (1 = plein éclat, qui « bave » avec le bloom). */
const GLOW_IDLE = 0.4;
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
  kamikaze: { hp: 30, speed: 7.6, dmg: 24, range: 2.6, cd: 1, radius: 0.42, bodyY: 0.65, bodyR: 0.55, headY: 0.75, headR: 0.26, headF: 0.35, hover: 0, prefer: 0, cores: 1 },
  sniper: { hp: 55, speed: 2.8, dmg: 26, range: 48, cd: 3.6, radius: 0.45, bodyY: 1.2, bodyR: 0.5, headY: 1.85, headR: 0.24, headF: 0, hover: 0, prefer: 22, cores: 3 },
  shielder: { hp: 130, speed: 2.7, dmg: 15, range: 2.3, cd: 1.2, radius: 0.6, bodyY: 1.15, bodyR: 0.6, headY: 1.8, headR: 0.25, headF: 0, hover: 0, prefer: 0, cores: 3 },
  summoner: { hp: 95, speed: 2.2, dmg: 6, range: 30, cd: 6, radius: 0.7, bodyY: 1.1, bodyR: 0.8, headY: 1.5, headR: 0.3, headF: 0.6, hover: 0, prefer: 17, cores: 4 },
  // chargeur : s'arrête, puis fonce en ligne droite
  charger: { hp: 150, speed: 3.2, dmg: 15, range: 2.2, cd: 3.4, radius: 0.7, bodyY: 1.1, bodyR: 0.75, headY: 1.75, headR: 0.28, headF: 0.25, hover: 0, prefer: 0, cores: 4 },
  // sauteur : bondit sur sa cible depuis plusieurs mètres
  leaper: { hp: 50, speed: 5, dmg: 14, range: 1.9, cd: 2.6, radius: 0.45, bodyY: 0.9, bodyR: 0.5, headY: 1.35, headR: 0.22, headF: 0.35, hover: 0, prefer: 0, cores: 2 },
  // mortier : bombarde la position du joueur (impacts annoncés au sol)
  mortar: { hp: 80, speed: 2.4, dmg: 13, range: 32, cd: 4.2, radius: 0.55, bodyY: 1.15, bodyR: 0.55, headY: 1.8, headR: 0.24, headF: 0, hover: 0, prefer: 18, cores: 3 },
  // soigneur : répare ses alliés à distance
  healer: { hp: 70, speed: 3.0, dmg: 5, range: 16, cd: 3.2, radius: 0.5, bodyY: 1.1, bodyR: 0.5, headY: 1.75, headR: 0.24, headF: 0, hover: 0, prefer: 14, cores: 3 },
  // essaim : petit, rapide, fragile, en groupe
  swarm: { hp: 14, speed: 6.4, dmg: 5, range: 1.4, cd: 0.7, radius: 0.3, bodyY: 0.3, bodyR: 0.38, headY: 0.35, headR: 0.16, headF: 0.3, hover: 0, prefer: 0, cores: 1 },
  // rôdeur : presque invisible tant qu'il est loin et intact
  cloaker: { hp: 65, speed: 4.8, dmg: 20, range: 2.0, cd: 1.3, radius: 0.45, bodyY: 1.15, bodyR: 0.5, headY: 1.78, headR: 0.24, headF: 0, hover: 0, prefer: 0, cores: 3 },
  // scissipare : se divise en essaim à sa mort
  splitter: { hp: 160, speed: 2.0, dmg: 9, range: 18, cd: 2.6, radius: 0.8, bodyY: 0.9, bodyR: 0.9, headY: 1.45, headR: 0.35, headF: 0.4, hover: 0, prefer: 9, cores: 4 },
  boss: { hp: 1800, speed: 2.4, dmg: 12, range: 40, cd: 2.2, radius: 1.6, bodyY: 3, bodyR: 2.0, headY: 3, headR: 0.75, headF: 1.0, hover: 0, prefer: 12, cores: 60 },
};

/** Ajustements de hitbox par zone, pour les modèles dont la silhouette diffère. */
const HITBOX_FIT: Record<string, Partial<KindDef>> = {
  'colonie:heavy': { bodyY: 1.1, bodyR: 1.0, headY: 1.5, headR: 0.4, headF: -0.25 },
  'colonie:charger': { bodyY: 0.8, bodyR: 0.75, headY: 1.2, headR: 0.32, headF: -0.3 },
  'station:mortar': { bodyY: 0.75, bodyR: 0.6, headY: 1.25, headR: 0.22, headF: 0.2 },
  'station:kamikaze': { bodyY: 0.55, bodyR: 0.6, headY: 0.95, headR: 0.18, headF: 0.35 },
  'ruche:shielder': { bodyY: 0.9, bodyR: 0.95, headY: 0.9, headR: 0.22, headF: 0.9 },
  'ruche:sniper': { bodyY: 0.9, bodyR: 0.4, headY: 1.6, headR: 0.3, headF: 0.25 },
  'station:splitter': { bodyY: 1.0, bodyR: 0.9, headY: 1.0, headR: 0.3, headF: 0 },
  'colonie:splitter': { bodyY: 1.25, bodyR: 0.8, headY: 2.0, headR: 0.32, headF: 0.1 },
  'station:healer': { bodyY: 1.0, bodyR: 0.45, headY: 1.7, headR: 0.22, headF: 0 },
  'cite:gunner': { headY: 2.0 },
  'cite:flyer': { headR: 0.3 },
  'cite:heavy': { bodyY: 1.7, headY: 2.7, headR: 0.38, headF: 0.1 },
  'cite:kamikaze': { bodyY: 0.75, headF: 0.45 },
  'cite:sniper': { headY: 2.3, headF: 0.2 },
  'cite:shielder': { headY: 1.75, headF: 0.1 },
  'cite:summoner': { bodyY: 1.2, headY: 1.7, headF: 0.3 },
  'cite:mortar': { headY: 2.0, headR: 0.3, headF: 0 },
  'cite:healer': { headY: 1.95 },
  'cite:splitter': { headY: 1.8, headF: 0.3 },
};

/** Zones de touche des boss dont la silhouette s'écarte du gabarit (point faible = tête). */
const BOSS_FIT: Record<string, Partial<KindDef>> = {
  breach: { headY: 3.6, headF: 0.9, radius: 2.0 },
  veilleuse: { bodyY: 2.8, bodyR: 1.1, headY: 5.1, headF: 0.4, headR: 0.6, radius: 1.5 },
  archiviste: { radius: 2.6 },
  macon: { headY: 4.2, headF: 1.0 },
  ecoute: { bodyY: 3.2, bodyR: 2.4, headY: 3.4, headF: 0.2, headR: 1.0, radius: 2.6 },
};

export type Affix = 'blinde' | 'rapide' | 'volatile' | 'regen' | 'miroir';

export const AFFIXES: Record<Affix, { name: string; color: number; desc: string }> = {
  blinde: { name: 'Blindé', color: 0x8d99ae, desc: '-40 % de dégâts reçus, sauf à la tête' },
  rapide: { name: 'Rapide', color: 0x7df9ff, desc: '+40 % de vitesse et de cadence' },
  volatile: { name: 'Volatile', color: 0xff5a1f, desc: 'Explose à sa mort : éloignez-vous' },
  regen: { name: 'Régénérant', color: 0x3dff8b, desc: 'Se soigne s\'il n\'est pas touché pendant 2 s' },
  miroir: { name: 'Miroir', color: 0xc77dff, desc: 'Bouclier d\'invulnérabilité périodique' },
};


const BOSS_PATTERNS: Record<'station' | 'colonie' | 'ruche' | 'cite', BossPattern[]> = {
  station: ['ring', 'laser', 'burst', 'drones', 'homing', 'laser', 'fan'],
  colonie: ['charge', 'mortar', 'fan', 'blades', 'charge', 'mortar', 'burst'],
  ruche: ['acid', 'larvae', 'burrow', 'ring', 'acid', 'burst', 'burrow'],
  cite: ['rain', 'fan', 'ring', 'clones', 'laser', 'burst', 'rain'],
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
  blast(x: number, z: number, radius: number, delay: number, dmg: number, color: THREE.ColorRepresentation, source: string, hurtsEnemies?: boolean): void;
  pool(x: number, z: number, radius: number, duration: number, dps: number, color: THREE.ColorRepresentation, source: string): void;
  vanish(e: Enemy): void;
  beam(a: THREE.Vector3, b: THREE.Vector3, color: THREE.ColorRepresentation, width: number, life: number): void;
  wallDist(x: number, y: number, z: number, dx: number, dz: number, max: number): number;
  slam(e: Enemy, radius: number, dmg: number): void;
  onBossPhase(e: Enemy, phase: number): void;
  /** Projette le joueur visé loin de l'ennemi (charge). */
  knock(e: Enemy, force: number): void;
  /** Soigne les alliés dans un rayon (soigneur), d'une fraction de leurs PV max ; renvoie le nombre d'alliés soignés. */
  healAllies(e: Enemy, radius: number, amount: number): number;
}

const tmpV = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();
let nextId = 1;

export class Enemy {
  static flashStrength = 0.55;
  marked = false;
  burnT = 0;
  burnDps = 0;
  burnAcc = 0;
  summoned = 0;
  hidden = false;
  shieldHp = 0;
  sweepT = 0;
  sweepA = 0;
  sweepDir = 1;
  sweepTick = 0;
  burrowT = 0;
  burrowTo: { x: number; z: number } | null = null;
  affix: Affix | null = null;
  mirrorT = 0;
  mirrorCd = 4;
  sinceHit = 99;
  private bubble: THREE.Mesh | null = null;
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
  /** Charge en cours (chargeur) ou saut (sauteur). */
  dashT = 0;
  jumpT = 0;
  dashDir = new THREE.Vector3();
  dashHit = false;
  jumpFrom = new THREE.Vector3();
  jumpTo = new THREE.Vector3();
  /** Distance au joueur visé (camouflage du rôdeur). */
  lastDist = 99;
  cloak = 1;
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
    public bossDef?: BossDef,
  ) {
    this.def = KINDS[kind];
    // colons de la colonie (contaminé, piégé) : humanoïdes voûtés, pas des rampants au ras du sol
    if (zone.style === 'colonie' && (kind === 'rusher' || kind === 'kamikaze'))
      this.def = { ...this.def, bodyY: 1.2, bodyR: 0.52, headY: kind === 'rusher' ? 1.7 : 1.74, headR: 0.24, headF: kind === 'rusher' ? 0.34 : 0.19 };
    // zones de touche des modèles propres à une zone (engins, créatures basses…)
    const fit = HITBOX_FIT[`${zone.style}:${kind}`];
    if (fit) this.def = { ...this.def, ...fit };
    const bfit = bossDef ? BOSS_FIT[bossDef.model] : undefined;
    if (bfit) this.def = { ...this.def, ...bfit };
    this.scale = elite && kind !== 'boss' ? 1.2 : 1;
    this.maxHp = this.hp = this.def.hp * hpMult * (elite && kind !== 'boss' ? 2.6 : 1);
    this.dmg = this.def.dmg * dmgMult * (elite && kind !== 'boss' ? 1.3 : 1);
    this.speed = this.def.speed * (elite ? 1.08 : 1) * (0.92 + Math.random() * 0.16);
    if (bossDef) {
      this.maxHp = this.hp = this.maxHp * bossDef.hp;
      this.speed *= bossDef.speed;
    }
    this.model = buildEnemyModel(kind, zone, elite, bossDef?.model);
    if (kind === 'shielder') this.shieldHp = this.maxHp * 0.9;
    if (kind === 'cloaker') {
      for (const mat of this.model.materials) mat.transparent = true;
      this.model.glowMat.transparent = true;
    }
    this.model.root.scale.setScalar(this.scale);
    this.pos.set(x, this.def.hover, z);
    this.model.root.position.copy(this.pos);
    this.yaw = Math.random() * Math.PI * 2;
    this.attackT = 0.5 + Math.random() * this.def.cd;
    this.name = kind === 'boss' ? bossDef?.name ?? zone.boss : zone.enemies[kind] ?? kind;
    if (elite && kind !== 'boss') this.name += ' (élite)';
    this.shotColor = new THREE.Color(kind === 'boss' ? bossDef?.color ?? zone.neon2 : zone.style === 'ruche' ? '#9dff3a' : zone.style === 'colonie' ? '#ff7b2e' : zone.style === 'cite' ? '#9fd4ff' : '#ff2e6a');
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
    this.sinceHit += dt;
    if (this.affix === 'regen' && this.sinceHit > 2 && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.04 * dt);
    if (this.affix === 'rapide') this.attackT -= dt * 0.4;
    if (this.affix === 'miroir' && this.active) {
      if (this.mirrorT > 0) this.mirrorT -= dt;
      else {
        this.mirrorCd -= dt;
        if (this.mirrorCd <= 0) {
          this.mirrorT = 1.8;
          this.mirrorCd = 5;
        }
      }
      if (this.bubble) {
        this.bubble.visible = this.mirrorT > 0;
        (this.bubble.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.1 * Math.sin(this.animT * 20);
      }
    }
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0;
      const f = on ? Enemy.flashStrength : 0;
      for (const mat of m.materials) mat.emissive.setRGB(f, f, f);
    }
    this.stagger = Math.max(0, this.stagger - dt);

    const toP = tmpV.set(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z);
    const dist = toP.length();
    this.lastDist = dist;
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
    this.animateModel(dt);
  }

  /** Coopération (invité) : l'hôte simule l'ennemi, on interpole et on anime. */
  remote = false;
  netPos = new THREE.Vector3();
  netYaw = 0;
  netCharge = 0;
  /** Joueur visé (coopération, côté hôte) : 0 = hôte. */
  netTarget = 0;

  netUpdate(dt: number) {
    const m = this.model;
    this.animT += dt;
    if (this.dead) {
      this.deadT += dt;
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
      const f = this.flashT > 0 ? Enemy.flashStrength : 0;
      for (const mat of m.materials) mat.emissive.setRGB(f, f, f);
    }
    const k = Math.min(1, dt * 12);
    const ox = this.pos.x;
    const oz = this.pos.z;
    // grand écart (téléportation, premier état) : on saute directement
    if (this.pos.distanceToSquared(this.netPos) > 64) this.pos.copy(this.netPos);
    else this.pos.lerp(this.netPos, k);
    if (dt > 0) this.vel.set((this.pos.x - ox) / dt, 0, (this.pos.z - oz) / dt);
    let dy = this.netYaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    this.yaw += dy * k;
    // télégraphie transmise par l'hôte
    this.attackT = this.netCharge > 0 ? 0.45 * (1 - this.netCharge) : 9;
    this.hasLos = this.netCharge > 0 || this.hasLos;
    this.animateModel(dt);
  }

  private animateModel(dt: number) {
    const m = this.model;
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
    // camouflage du rôdeur : visible de près, touché, ou en frappant
    if (this.kind === 'cloaker') {
      const want = this.remote ? 0.45 : this.lastDist < 6 || this.sinceHit < 1.5 || this.windup > 0 ? 1 : 0.1;
      this.cloak += (want - this.cloak) * Math.min(1, dt * 4);
      for (const mat of m.materials) mat.opacity = this.cloak;
      m.glowMat.opacity = this.cloak;
    }
    // télégraphie : l'œil s'illumine avant de tirer
    const charge = this.attackT < 0.45 && this.hasLos ? Math.min(1, Math.max(0, 1 - this.attackT / 0.45)) : 0;
    // néons tamisés au repos (sous le seuil du bloom) : seule la télégraphie brille
    m.glowMat.color.copy(this.elite && this.kind !== 'boss' ? ELITE_GLOW : this.shotColor)
      .multiplyScalar(GLOW_IDLE + (1 - GLOW_IDLE) * charge)
      .lerp(WHITE, charge * 0.6);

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
    // charge : ligne droite à grande vitesse, arrêtée par les murs
    if (this.dashT > 0) {
      this.dashT -= dt;
      const p = { x: this.pos.x + this.dashDir.x * this.speed * 3.4 * dt, z: this.pos.z + this.dashDir.z * this.speed * 3.4 * dt };
      collideCircle(ctx.level, p, this.radius, 0);
      const moved = Math.hypot(p.x - this.pos.x, p.z - this.pos.z);
      this.vel.set((p.x - this.pos.x) / dt, 0, (p.z - this.pos.z) / dt);
      this.pos.x = p.x;
      this.pos.z = p.z;
      if (!this.dashHit && dist < this.radius + 1.1) {
        this.dashHit = true;
        // percuté : dégâts de charge divisés par deux (≈ 0,78 × base, contre 1,3 × 18 avant)
        // et projection en arrière
        ctx.melee(this, this.dmg * 0.78);
        ctx.knock(this, 15);
      }
      if (moved < this.speed * dt * 0.5) this.dashT = 0; // a percuté un mur : sonné
      if (this.dashT <= 0) this.stagger = 0.9;
      return;
    }
    // saut : arc parabolique vers la position visée
    if (this.jumpT > 0) {
      this.jumpT -= dt;
      const k = 1 - Math.max(0, this.jumpT) / 0.7;
      const x = this.jumpFrom.x + (this.jumpTo.x - this.jumpFrom.x) * k;
      const z = this.jumpFrom.z + (this.jumpTo.z - this.jumpFrom.z) * k;
      const p = { x, z };
      collideCircle(ctx.level, p, this.radius, 0);
      this.vel.set((p.x - this.pos.x) / dt, 0, (p.z - this.pos.z) / dt);
      this.pos.set(p.x, Math.sin(k * Math.PI) * 2.4, p.z);
      if (this.jumpT <= 0) {
        this.pos.y = 0;
        this.stagger = 0.35;
        if (dist < 2.2) ctx.melee(this, this.dmg);
      }
      return;
    }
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
    if ((this.kind === 'rusher' || this.kind === 'shielder' || this.kind === 'swarm' || this.kind === 'cloaker' || this.kind === 'leaper' || this.kind === 'charger') && dist < this.def.range * 0.8) desired.set(0, 0, 0);
    if ((this.kind === 'charger' || this.kind === 'leaper') && this.windup > 0) desired.set(0, 0, 0);
    if (this.kind === 'kamikaze' && this.windup > 0) desired.set(0, 0, 0);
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
    if (this.kind === 'kamikaze') {
      // s'arrête, clignote puis explose (le cercle au sol l'annonce)
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) ctx.vanish(this);
        return;
      }
      if (dist < this.def.range) {
        this.windup = 0.75;
        ctx.blast(this.pos.x, this.pos.z, 3.6, 0.75, this.dmg, this.shotColor, this.name, true);
      }
      return;
    }
    if (this.kind === 'shielder') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = 0.4;
        this.attackT = this.def.cd;
      }
      return;
    }
    if (this.kind === 'summoner') {
      if (this.attackT <= 0 && this.hasLos && dist < this.def.range && this.summoned < 6) {
        this.attackT = this.def.cd * (0.8 + Math.random() * 0.4);
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * Math.PI * 2;
          ctx.summon('rusher', this.pos.x + Math.cos(a) * 1.6, this.pos.z + Math.sin(a) * 1.6);
          this.summoned++;
        }
      }
      return;
    }
    if (this.kind === 'charger') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          this.dashT = 0.9;
          this.dashHit = false;
          this.dashDir.set(ctx.player.x - this.pos.x, 0, ctx.player.z - this.pos.z).normalize();
        }
        return;
      }
      if (this.dashT > 0) return;
      if (this.hasLos && this.attackT <= 0 && dist > 3 && dist < 15) {
        this.windup = 0.75;
        this.attackT = this.def.cd;
      } else if (dist < this.def.range && this.attackT <= 0) {
        this.attackT = this.def.cd * 0.5;
        ctx.melee(this, this.dmg * 0.6);
      }
      return;
    }
    if (this.kind === 'leaper') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          this.jumpT = 0.7;
          this.jumpFrom.copy(this.pos);
          this.jumpTo.set(ctx.player.x, 0, ctx.player.z);
        }
        return;
      }
      if (this.jumpT > 0) return;
      if (this.hasLos && this.attackT <= 0 && dist > 2.5 && dist < 10) {
        this.windup = 0.4;
        this.attackT = this.def.cd;
      } else if (dist < this.def.range && this.attackT <= 0) {
        this.attackT = this.def.cd * 0.4;
        ctx.melee(this, this.dmg * 0.7);
      }
      return;
    }
    if (this.kind === 'healer') {
      if (this.attackT <= 0) {
        this.attackT = this.def.cd;
        const n = ctx.healAllies(this, this.def.range, 0.15);
        // personne à soigner : petit tir de harcèlement
        if (!n && this.hasLos && dist < 20) this.fireAt(ctx, 0.04, 12, 0.4);
      }
      return;
    }
    if (this.kind === 'swarm' || this.kind === 'cloaker') {
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0 && dist < this.def.range + 0.6) ctx.melee(this, this.dmg);
        return;
      }
      if (dist < this.def.range && this.attackT <= 0) {
        this.windup = this.kind === 'swarm' ? 0.15 : 0.3;
        this.attackT = this.def.cd;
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
    // pas de tir sans visée préalable : la ligne de vue réarme le télégraphe
    if (!this.hasLos) this.attackT = Math.max(this.attackT, this.aimWindow);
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
    } else if (this.kind === 'sniper') {
      // tir unique très rapide, précédé d'une longue visée (voir Threats)
      this.fireAt(ctx, 0.004, 70, 0.4);
    } else if (this.kind === 'mortar') {
      // salve de deux obus autour du joueur, impacts annoncés au sol
      for (let k = 0; k < 2; k++) {
        const a = Math.random() * Math.PI * 2;
        const r = k === 0 ? 0 : 1.5 + Math.random() * 2;
        ctx.blast(ctx.player.x + Math.cos(a) * r, ctx.player.z + Math.sin(a) * r, 2.4, 1.5 + k * 0.3, this.dmg, this.shotColor, this.name);
      }
    } else if (this.kind === 'splitter') {
      this.fireAt(ctx, 0.05, 9, 0.9, 0.3);
    }
  }

  /** Balayage laser d'IRIS : avertissement puis rayon tournant. */
  private updateSweep(ctx: EnemyCtx) {
    const dt = ctx.dt;
    const total = 3.4 + this.phase * 0.6;
    const warm = total - this.sweepT < 0.9;
    this.sweepT -= dt;
    if (!warm) this.sweepA += this.sweepDir * dt * (0.9 + this.phase * 0.2);
    const from = new THREE.Vector3(this.pos.x, 1.0, this.pos.z);
    const dx = Math.sin(this.sweepA);
    const dz = Math.cos(this.sweepA);
    const len = ctx.wallDist(from.x, 1.0, from.z, dx, dz, 40);
    const to = new THREE.Vector3(from.x + dx * len, 1.0, from.z + dz * len);
    ctx.beam(from, to, warm ? 0xff8899 : this.shotColor, warm ? 0.02 : 0.14, 0.05);
    if (warm) return;
    // dégâts si le joueur coupe le rayon (sauter au-dessus l'évite)
    const px = ctx.player.x - from.x;
    const pz = ctx.player.z - from.z;
    const along = px * dx + pz * dz;
    const perp = Math.abs(px * dz - pz * dx);
    const feet = ctx.playerFeet;
    this.sweepTick -= dt;
    if (along > 0 && along < len && perp < 0.7 && feet < 0.6 && this.sweepTick <= 0) {
      this.sweepTick = 0.25;
      ctx.melee(this, this.dmg * 0.7);
    }
  }

  /** Durée de visée annoncée par le laser (secondes avant le tir). */
  get aimWindow() {
    return this.kind === 'sniper' ? 1.4 : 0.6;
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
      const minion = this.bossDef?.minions[newPhase - 1] ?? (newPhase === 2 ? 'gunner' : 'rusher');
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        ctx.summon(minion, this.pos.x + Math.cos(a) * 4, this.pos.z + Math.sin(a) * 4);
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
    // balayage laser en cours (IRIS)
    if (this.sweepT > 0) {
      this.updateSweep(ctx);
      return;
    }
    // enfouissement (Matrone)
    if (this.burrowT > 0) {
      this.burrowT -= dt;
      this.model.root.visible = this.burrowT > 1.3 || this.burrowT < 0.3;
      this.hidden = this.burrowT <= 1.3 && this.burrowT >= 0.3;
      if (this.burrowT < 0.3 && this.burrowTo) {
        this.pos.x = this.burrowTo.x;
        this.pos.z = this.burrowTo.z;
        this.burrowTo = null;
      }
      if (this.burrowT <= 0) this.hidden = false;
      return;
    }
    if (this.patternT > 0 || this.chargeT > 0) return;
    const speedUp = 1 - this.phase * 0.18;
    const seq = this.bossDef?.patterns ?? BOSS_PATTERNS[style];
    this.pattern = (this.pattern + 1) % seq.length;
    let pat = seq[this.pattern];
    if (pat === 'burst' && this.bossDef?.model === 'matrone' && this.phase > 0) pat = 'charge';
    const from = new THREE.Vector3();
    this.model.muzzle.getWorldPosition(from);
    const UPV = new THREE.Vector3(0, 1, 0);
    switch (pat) {
      case 'ring': {
        const n = 16 + this.phase * 6;
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + ctx.time;
          ctx.shoot(from.clone().setY(1.4), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 10 + this.phase * 2, this.dmg * 0.8, this.shotColor, 0.7);
        }
        this.patternT = 2.4 * speedUp;
        break;
      }
      case 'burst':
        this.burst = 5 + this.phase * 2;
        this.burstT = 0;
        this.patternT = 2.6 * speedUp;
        break;
      case 'charge':
        this.chargeT = 1.1;
        this.chargeDir.copy(dirP);
        this.patternT = 2.2 * speedUp;
        break;
      case 'homing':
        for (let k = 0; k < 3 + this.phase; k++) {
          const a = (k - 1) * 0.5;
          ctx.shoot(from.clone(), dirP.clone().applyAxisAngle(UPV, a).setY(0.3), 7, this.dmg, this.shotColor, 1.0, 1.4);
        }
        this.patternT = 3 * speedUp;
        break;
      case 'fan':
        for (let k = -4; k <= 4; k++) {
          const d = dirP.clone().applyAxisAngle(UPV, k * 0.12);
          d.y = (ctx.player.y - 0.5 - from.y) / Math.max(1, dist);
          ctx.shoot(from.clone(), d, 16, this.dmg * 0.8, this.shotColor, 0.6);
        }
        this.patternT = 2.2 * speedUp;
        break;
      case 'laser':
        // balayage : 0,9 s d'avertissement puis rayon tournant à hauteur de hanche (on peut sauter par-dessus)
        this.sweepT = 3.4 + this.phase * 0.6;
        this.sweepA = Math.atan2(dirP.x, dirP.z) - 1.3;
        this.sweepDir = Math.random() < 0.5 ? 1 : -1;
        if (this.sweepDir < 0) this.sweepA += 2.6;
        this.sweepTick = 0;
        this.patternT = 1.2;
        break;
      case 'drones':
        for (let k = 0; k < 2 + this.phase; k++) ctx.summon('flyer', this.pos.x + Math.cos(k * 2) * 3, this.pos.z + Math.sin(k * 2) * 3);
        this.patternT = 2.5 * speedUp;
        break;
      case 'mortar': {
        // pilonnage : cercles d'impact autour du joueur
        const n = 4 + this.phase * 2;
        for (let k = 0; k < n; k++) {
          const r = k === 0 ? 0 : 2 + Math.random() * 5;
          const a = Math.random() * Math.PI * 2;
          ctx.blast(ctx.player.x + Math.cos(a) * r, ctx.player.z + Math.sin(a) * r, 2.4, 1.1 + k * 0.12, this.dmg, this.shotColor, this.name);
        }
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'blades':
        // lames tournoyantes : grande zone autour de la machine
        ctx.blast(this.pos.x, this.pos.z, 6.5, 0.9, this.dmg * 1.4, this.shotColor, this.name);
        this.patternT = 2 * speedUp;
        break;
      case 'acid':
        for (let k = 0; k < 3 + this.phase; k++) {
          const a = Math.random() * Math.PI * 2;
          const r = k === 0 ? 0.5 : 2.5 + Math.random() * 4;
          ctx.pool(ctx.player.x + Math.cos(a) * r, ctx.player.z + Math.sin(a) * r, 2.2, 6, this.dmg * 0.9, this.shotColor, this.name);
        }
        this.patternT = 2.6 * speedUp;
        break;
      case 'larvae':
        for (let k = 0; k < 3 + this.phase; k++) ctx.summon('rusher', this.pos.x + Math.cos(k * 1.7) * 3, this.pos.z + Math.sin(k * 1.7) * 3);
        this.patternT = 2.4 * speedUp;
        break;
      case 'nova': {
        // ondes concentriques : anneaux d'impacts qui se referment autour du boss
        const rings = this.phase >= 1 ? [4, 7.5, 11] : [4.5, 9];
        rings.forEach((r, ri) => {
          const n = Math.round(r * 1.7);
          const off = ri * 0.5;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2 + off;
            ctx.blast(this.pos.x + Math.cos(a) * r, this.pos.z + Math.sin(a) * r, 1.6, 0.9 + ri * 0.55, this.dmg * 0.9, this.shotColor, this.name);
          }
        });
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'rain': {
        // pluie de frappes dispersées dans toute l'arène
        const n = 9 + this.phase * 4;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 13;
          const x = k === 0 ? ctx.player.x : this.pos.x + Math.cos(a) * r;
          const z = k === 0 ? ctx.player.z : this.pos.z + Math.sin(a) * r;
          ctx.blast(x, z, 2.1, 1.1 + Math.random() * 0.9, this.dmg, this.shotColor, this.name);
        }
        this.patternT = 2.8 * speedUp;
        break;
      }
      case 'clones': {
        const kind = this.bossDef?.minions[0] ?? 'gunner';
        for (let k = 0; k < 2 + this.phase; k++) ctx.summon(kind, this.pos.x + Math.cos(k * 2.3) * 3.5, this.pos.z + Math.sin(k * 2.3) * 3.5);
        this.patternT = 2.6 * speedUp;
        break;
      }
      case 'burrow':
        this.burrowT = 2.0;
        this.burrowTo = { x: ctx.player.x, z: ctx.player.z };
        ctx.blast(ctx.player.x, ctx.player.z, 3.6, 1.6, this.dmg * 1.6, this.shotColor, this.name);
        this.patternT = 2.6 * speedUp;
        break;
    }
  }

  /** Donne une variante d'élite (affixe) : stats, nom et halo coloré. */
  setAffix(a: Affix) {
    this.affix = a;
    const def = AFFIXES[a];
    this.name = this.name.replace(' (élite)', '') + ` (élite · ${def.name})`;
    if (a === 'rapide') this.speed *= 1.4;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.04, 4, 24), new THREE.MeshBasicMaterial({ color: def.color }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    this.model.root.add(ring);
    this.model.spinners.push(ring);
    if (a === 'miroir') {
      this.bubble = new THREE.Mesh(new THREE.SphereGeometry(this.bodyR * 1.6 / this.scale, 16, 12), new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.bubble.position.y = this.def.bodyY + this.def.hover * 0;
      this.bubble.visible = false;
      this.model.root.add(this.bubble);
    }
  }

  /** Le bouclier absorbe un tir ; il se brise quand sa résistance tombe à zéro. */
  hitShield(dmg: number): boolean {
    this.shieldHp -= dmg;
    this.flashT = 0.04;
    if (this.shieldHp <= 0) {
      const sh = this.model.body.getObjectByName('shield');
      if (sh) sh.visible = false;
      this.stagger = 0.8;
      return true;
    }
    return false;
  }

  /** Le bouclier frontal (porteur de bouclier) bloque-t-il un tir venant de ce point ? */
  blocks(from: THREE.Vector3): boolean {
    if (this.kind !== 'shielder' || this.dead) return false;
    const a = Math.atan2(from.x - this.pos.x, from.z - this.pos.z);
    let d = a - this.yaw;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) < 1.0 && this.shieldHp > 0;
  }

  takeHit(amount: number, knock?: THREE.Vector3) {
    this.sinceHit = 0;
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
