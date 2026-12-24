// HÉROS FACTICE, pour les essais seulement (`?factice`) : il prouve qu'un troisième héros
// tient en combat, et montre comment écrire un `Ally` (team.ts). Ce n'est PAS Noé : modèle
// en bâtons, aucun réglage d'équilibre, jamais dans le jeu normal ni dans la sauvegarde.
//
// Ce qu'il exerce : placement près de Gaspard, saut derrière la ligne (intouchable en
// l'air), tireur collé (`claim` avec `slap`), part des attaques du caïd (`share`), petits
// coups, appuis d'esquive, « Paré » (`foeTaken`, `guardKeep`), K.O. et relevé, soins.

import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Shape, vertexColorMaterial } from '../render/lowpoly';
import type { Ally, AllyWorld, HitInfo, TeamFoe } from './team';
import type { HeroStats } from './combat';
import { APPUIS, NOE, PARE } from './noe-contrat';
import { fmt } from './economy';

export class Factice implements Ally {
  readonly id = 'factice';
  readonly active = true;
  readonly talking = false;
  readonly blocking = 0;
  readonly aimShare = 0.15;
  farm = false;
  hp = 1;
  maxHp = 1;
  private atk = 1;
  private down = 0;
  private x = 0;
  private z = 0;
  private placed = false;
  private body: Mesh;
  private ring: Mesh;
  private appuis: number = APPUIS.max;
  private recharge = 0;
  private jump: { t: number; from: Vector3; to: Vector3 } | null = null;
  private target = 0;
  private claimed = 0;
  private jumpCd = 1.5;
  private hitCd = 0;
  private crans = new Map<number, { hits: number; idle: number; n: number }>();
  /** Compteurs lus par les essais. */
  readonly stats = { jumps: 0, hits: 0, taken: 0, dodged: 0, downs: 0, revives: 0, heals: 0, claims: 0, slapped: 0 };

  constructor(private world: AllyWorld) {
    const mat = vertexColorMaterial(world.scene, 'factice');
    const s = new Shape();
    s.cyl(0.8, 0.34, 0.26, 8, { color: '#2f5fc4', pos: [0, 0.75, 0] });
    s.ball(0.34, { color: '#d9a074', pos: [0, 1.34, 0] });
    for (const z of [-0.1, 0.1]) s.box(0.1, 0.4, 0.1, { color: '#20242c', pos: [0, 0.18, z] });
    for (const z of [-0.3, 0.3]) s.box(0.46, 0.06, 0.03, { color: '#c3ccd4', pos: [0.28, 0.85, z] });
    this.body = s.mesh('factice', world.scene, mat);
    const glow = new StandardMaterial('factice-anneau', world.scene);
    glow.disableLighting = true;
    glow.emissiveColor = Color3.FromHexString('#4a90ff');
    this.ring = CreateTorus('factice-anneau', { diameter: 0.9, thickness: 0.07, tessellation: 20 }, world.scene);
    this.ring.material = glow;
  }

  get standing(): boolean {
    return this.down <= 0 && !this.jump;
  }

  get position(): Vector3 {
    return new Vector3(this.x, 0, this.z);
  }

  get head(): Vector3 {
    return new Vector3(this.x, 1.6, this.z);
  }

  setStats(st: HeroStats): void {
    const ratio = this.hp / this.maxHp;
    this.maxHp = Math.max(1, Math.round(st.maxHp * NOE.hpMul));
    this.hp = Math.round(this.maxHp * ratio);
    this.atk = st.atk * NOE.atkMul;
  }

  setLowDetail(): void {}
  wash(): void {}
  interrupt(seconds: number): void {
    this.hitCd = Math.max(this.hitCd, seconds);
  }

  reset(): void {
    this.hp = this.maxHp;
    this.down = 0;
    this.appuis = APPUIS.max;
    this.jump = null;
    this.target = this.claimed = 0;
    this.crans.clear();
  }

  heal(hp: number): void {
    if (this.down > 0 || hp <= 0) return;
    this.stats.heals++;
    this.hp = Math.min(this.maxHp, this.hp + hp);
  }

  hurt(dmg: number, _kind?: 'ink' | 'link', info?: HitInfo): void {
    if (!this.standing) return;
    if (info?.from === 'gifle') this.stats.slapped++;
    const at = new Vector3(this.x, 1.9, this.z);
    if (this.appuis > 0) {
      this.appuis--;
      this.stats.dodged++;
      this.world.fx.number(at, 'Raté !', 'miss', '#8fc0ff');
      return;
    }
    this.stats.taken++;
    this.hp -= dmg;
    this.world.fx.number(at, `-${fmt(Math.max(1, Math.round(dmg)))}`, 'hurt');
    if (this.hp > 0) return;
    this.hp = 0;
    this.down = APPUIS.downS;
    this.stats.downs++;
    this.letGo();
  }

  foeTaken(id: number): number {
    return 1 + PARE.per * (this.crans.get(id)?.n ?? 0);
  }

  guardKeep(id: number): number {
    return 1 - PARE.guard * (this.crans.get(id)?.n ?? 0);
  }

  foeDies(id: number): void {
    this.crans.delete(id);
    if (id === this.claimed) this.claimed = 0;
    if (id === this.target) this.target = 0;
  }

  private letGo(): void {
    if (this.claimed) this.world.release(this.claimed);
    this.claimed = 0;
  }

  update(dt: number, playing: boolean, ko: boolean): void {
    const h = this.world.hero();
    const home = new Vector3(h.x - 0.55, 0, h.z - 0.75);
    if (!this.placed || Math.abs(home.x - this.x) > 8) {
      this.x = home.x;
      this.z = home.z;
      this.placed = true;
    }
    if (playing && this.down > 0) {
      this.down -= dt;
      if (this.down <= 0) {
        this.hp = Math.round(this.maxHp * APPUIS.revive);
        this.appuis = APPUIS.reviveAppuis;
        this.stats.revives++;
        this.world.fx.number(this.head, 'À mi-temps.', 'heal');
      }
    } else if (playing && !ko) this.fight(dt, home);
    let y = 0;
    if (this.jump) {
      const u = Math.min(1, this.jump.t / NOE.jumpS);
      this.x = this.jump.from.x + (this.jump.to.x - this.jump.from.x) * u;
      this.z = this.jump.from.z + (this.jump.to.z - this.jump.from.z) * u;
      y = Math.sin(u * Math.PI) * 1.8;
      if (u >= 1) this.jump = null;
    }
    this.body.position.set(this.x, this.down > 0 ? 0.18 : y, this.z);
    this.body.rotation.z = this.down > 0 ? Math.PI / 2 : 0;
    this.ring.position.set(this.x, 0.06, this.z);
    if (playing && this.hp < this.maxHp && this.down <= 0) this.world.fx.bar(this, new Vector3(this.x, 1.75, this.z), this.hp / this.maxHp);
  }

  private fight(dt: number, home: Vector3): void {
    if (this.jump) {
      this.jump.t += dt;
      return;
    }
    if (this.appuis < APPUIS.max && (this.recharge += dt) >= APPUIS.recharge) {
      this.recharge = 0;
      this.appuis++;
    }
    for (const c of this.crans.values()) if ((c.idle += dt) > PARE.idle) c.n = Math.max(0, c.n - PARE.decay * dt);
    const foes = this.world.foes().filter((f) => f.burrow === 'none');
    const t = foes.find((f) => f.id === this.target) ?? this.choose(foes);
    this.jumpCd -= dt;
    if (!t) {
      this.letGo();
      this.walk(home, dt);
      return;
    }
    const behind = new Vector3(t.x + t.def.radius + 0.55, 0, t.z - 0.35);
    if (t.id !== this.target) {
      if (this.jumpCd > 0) return this.walk(home, dt);
      this.letGo();
      this.target = t.id;
      this.jumpCd = 3;
      this.stats.jumps++;
      this.jump = { t: 0, from: this.position, to: behind };
      // Un tireur collé gifle au lieu de tirer ; le caïd lui réserve une attaque sur quatre.
      this.claimed = t.id;
      this.stats.claims++;
      this.world.claim(t.id, this, t.def.role === 'tireur' ? { slap: NOE.slap } : { share: t.def.role === 'caid' ? 0.25 : 1 });
      return;
    }
    this.walk(behind, dt);
    this.hitCd -= dt;
    if (this.hitCd > 0 || Math.hypot(t.x - this.x, t.z - this.z) > t.def.radius + 1.4) return;
    this.hitCd = 0.18;
    this.stats.hits++;
    const c = this.crans.get(t.id) ?? { hits: 0, idle: 0, n: 0 };
    this.crans.set(t.id, c);
    c.idle = 0;
    if (++c.hits % PARE.every === 0) c.n = Math.min(PARE.max, c.n + 1);
    this.world.hurtFoe(t.id, this.atk * 0.15, '#8fc0ff', false, false);
  }

  /** Les tireurs d'abord, puis les soutiens, puis le plus loin. */
  private choose(foes: TeamFoe[]): TeamFoe | undefined {
    const rank = (f: TeamFoe) => (this.world.intel(f.id).fuse ? 0 : f.def.role === 'tireur' ? 1 : f.def.role === 'soutien' ? 2 : 3);
    return [...foes].filter((f) => f.x - this.world.hero().x < 12).sort((a, b) => rank(a) - rank(b) || b.x - a.x)[0];
  }

  private walk(to: Vector3, dt: number): void {
    const k = Math.min(1, dt * 6);
    this.x += (to.x - this.x) * k;
    this.z += (to.z - this.z) * k;
  }
}
