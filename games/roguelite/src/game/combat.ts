import { CELL, ceilingAt } from '../world/levelgen';
import { recoilOf, type RecoilFeel } from '../data/recoil';
import * as THREE from 'three';
import { feature, testCheats } from '../core/features';
import type { Game } from './game';
import { Enemy } from './enemies';
import { audio } from '../core/audio';
import { ZONES, zoneVisible } from '../data/zones';
import { saveMeta } from '../core/save';
import { laboOpen } from '../data/labo';
import { lineOfSight, raycastWorld, raySphere } from '../world/physics';
import type { WeaponDef } from '../data/classes';
import { tr } from '../core/i18n';

/** Part du recul qui relève encore la vue (le reste part vers l'arrière). */
const KICK_UP = 0.35;

// Combat : tir du joueur, dégâts infligés et reçus, éliminations, explosions.
export class Combat {
  constructor(private g: Game) {}

  aimDir(spread: number): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.g.camera.quaternion);
    // visée assistée tactile
    if (this.g.input.touchMode || this.g.input.pad.active) {
      let best: Enemy | null = null;
      let bestDot = Math.cos(0.12);
      const tmp = new THREE.Vector3();
      for (const e of this.g.enemies) {
        if (e.dead) continue;
        e.bodyCenter(tmp).sub(this.g.camera.position);
        const d = tmp.length();
        if (d > 40) continue;
        const dot = tmp.normalize().dot(dir);
        if (dot > bestDot) {
          bestDot = dot;
          best = e;
        }
      }
      if (best) {
        const t = best.bodyCenter(new THREE.Vector3()).sub(this.g.camera.position).normalize();
        dir.lerp(t, this.g.meta.settings.aimAssist).normalize();
      }
    }
    if (spread > 0) {
      dir.x += (Math.random() - 0.5) * spread * 2;
      dir.y += (Math.random() - 0.5) * spread * 2;
      dir.z += (Math.random() - 0.5) * spread * 2;
      dir.normalize();
    }
    return dir;
  }

  fire() {
    const g = this.g;
    const p = g.p;
    const s = g.stats;
    const w = g.arsenal.weapon;
    const run = g.run!;
    const rateMult = w.kind === 'minigun' ? Math.max(0.2, g.arsenal.spin) : 1;
    // Surrégime (Commando) : cadence +40 %
    const frenzy = p.abilityActiveT > 0 && g.cls.ability.id === 'frenzy' ? 1.4 : 1;
    p.fireT = 60 / (w.rpm * s.fireRate * rateMult * frenzy);
    if (w.kind === 'melee') {
      this.melee(w);
      return;
    }
    if (w.akimbo) {
      this.fireAkimbo(w, frenzy > 1);
      return;
    }
    p.ammo--;
    run.stats.shots++;
    const moving = Math.hypot(p.vel.x, p.vel.z) > 1 ? 1 + 0.6 * (1 - s.runGun) : 1;
    // à la mire : dispersion et recul de visée nettement réduits
    const ads = 1 - 0.65 * g.player.aimK;
    const spread = (w.spread * moving + p.spreadBloom) * ads;
    p.spreadBloom = Math.min(0.05, p.spreadBloom + w.spread * 0.35 * ads);
    const origin = g.camera.position.clone();
    const muzzle = new THREE.Vector3();
    g.viewModel!.muzzle.getWorldPosition(muzzle);
    g.camera.updateMatrixWorld();
    g.camera.localToWorld(muzzle);
    const heavy = w.kind === 'rail' || w.kind === 'shotgun' || w.kind === 'launcher';
    const feel = recoilOf(w);
    const mul = w.recoilMul ?? 1;
    g.viewModel!.fire(feel, mul);
    g.player.shove(feel, mul);
    if (w.kind !== 'plasma') g.muzzleLight.intensity = (heavy ? 60 : 25) * (g.meta.settings.reduceFlashes ? 0.3 : 1);
    // recul vers l'arrière (v3.3) : la vue ne se relève presque plus d'un coup ; il reste la dérive de visée
    p.kick += w.recoil * KICK_UP * (0.9 + Math.random() * 0.5) * (1 - 0.4 * g.player.aimK);
    p.pitch += w.recoil * 0.24 * (1 - 0.35 * g.player.aimK);
    p.yaw += (Math.random() - 0.5) * w.recoil * 0.8;
    g.trauma = Math.min(1, g.trauma + feel.shake);
    g.input.pad.rumble(feel.rumble[0], feel.rumble[1]);
    audio.play(w.kind);
    this.alertNearby(origin, 18);

    const bonus = p.bonusShotT > 0 ? 2 : 1;
    p.bonusShotT = 0;
    const dmg = w.damage * s.damage * bonus * g.arsenal.dmgMult;
    const color = g.weaponGlow(w);

    if (w.kind === 'launcher') {
      const dir = this.aimDir(spread);
      g.grenades.throw(muzzle, dir, w.projectileSpeed ?? 26, dmg, w.radius ?? 3.8, 3, true, color);
      return;
    }
    if (w.kind === 'plasma') {
      this.plasma(origin, muzzle, w, dmg, color);
      return;
    }
    let anyHit = false;
    const pellets = w.pellets ?? 1;
    let firstHit: Enemy | null = null;
    for (let k = 0; k < pellets; k++) {
      const dir = this.aimDir(pellets > 1 ? w.spread * (1 - 0.3 * g.player.aimK) : spread);
      const r = this.hitscan(origin, dir, w.range, pellets > 1 ? 1 : 1 + s.pierce, dmg, w.kind === 'rail');
      if (r.first) {
        anyHit = true;
        firstHit = firstHit ?? r.first;
      }
      // visuels
      if (k === 0) g.coop.onLocalShot(muzzle, r.end, typeof color === 'string' ? color : new THREE.Color(color).getStyle());
      if (w.kind === 'rail') {
        g.beams.line(muzzle, r.end, color, 0.05, 0.35);
        g.beams.line(muzzle, r.end, 0xffffff, 0.015, 0.2);
      } else if (w.kind === 'arc') {
        g.beams.bolt(muzzle, r.end, color, 6);
      } else if (pellets === 1 || k % 2 === 0) {
        if (Math.random() < 0.7) g.beams.line(muzzle, r.end, w.kind === 'shotgun' ? 0xffb070 : 0xffd9a0, 0.012, 0.06);
      }
      if (r.wall) {
        const col = new THREE.Color(color);
        g.particles.emit(r.end.x, r.end.y, r.end.z, w.kind === 'rail' ? 14 : pellets > 1 ? 2 : 5, col, 4, 0.3, 0.1, 8, 0.6, r.normal);
        if (pellets === 1 || k % 3 === 0) g.decals.add(r.end, r.normal, w.kind === 'rail' ? 1.8 : w.kind === 'arc' ? 1.2 : 1);
      }
    }
    if (anyHit) run.stats.hits++;
    // l'arc électrique rebondit vers les ennemis proches
    if (firstHit && w.kind === 'arc') {
      this.chainFrom(firstHit, dmg * 0.7, w.chain + (Math.random() < s.chainChance ? 1 : 0));
    } else if (firstHit && s.chainChance > 0 && Math.random() < s.chainChance / pellets) {
      this.chainFrom(firstHit, dmg * 0.6, 1);
    }
  }

  /** Côté du prochain tir en akimbo : 0 = main droite, 1 = main gauche (alternés). */
  private akSide: 0 | 1 = 0;

  /**
   * Tir akimbo (Commando) : une balle par main, alternées. Tir croisé (clic droit) : les deux mains tirent
   * ensemble, plus groupé, pour deux balles et deux fois l'intervalle (même cadence cumulée).
   */
  private fireAkimbo(w: WeaponDef, frenzy: boolean) {
    const g = this.g;
    const p = g.p;
    const s = g.stats;
    const run = g.run!;
    const cross = g.player.crossfire;
    const bullets = Math.min(cross ? 2 : 1, p.ammo);
    if (cross) p.fireT *= bullets;
    p.fireT = Math.max(0.004, p.fireT + g.player.fireCarry);
    // munitions : le Surrégime et « Fusillade » rendent des tirs gratuits
    if (!frenzy) for (let k = 0; k < bullets; k++) if (!(s.freeShot > 0 && Math.random() < s.freeShot)) p.ammo--;
    run.stats.shots += bullets;
    const airborne = !p.onGround || g.player.slideT > 0;
    const moving = Math.hypot(p.vel.x, p.vel.z) > 1 ? 1 + 0.6 * (1 - s.runGun) : 1;
    const tight = cross ? 0.55 : 1;
    // la dispersion monte en tir prolongé (plafond proportionnel à celle de l'arme) puis retombe vite
    const cap = w.spread * 2.2;
    const spread = (w.spread * moving + p.spreadBloom) * tight;
    p.spreadBloom = Math.min(cap, p.spreadBloom + w.spread * 0.05 * s.bloom * bullets * (cross ? 0.6 : 1));
    const origin = g.camera.position.clone();
    g.camera.updateMatrixWorld();
    const vm = g.viewModel as unknown as { muzzle: THREE.Object3D; muzzleLeft?: THREE.Object3D | null; fire(feel: RecoilFeel, mul?: number, side?: number): void };
    const bonus = p.bonusShotT > 0 ? 2 : 1;
    p.bonusShotT = 0;
    const dmg = w.damage * s.damage * bonus * g.arsenal.dmgMult * (1 + (airborne ? s.moveDamage : 0));
    const color = g.weaponGlow(w);
    const muzzle = new THREE.Vector3();
    let anyHit = false;
    let firstHit: Enemy | null = null;
    const feel = recoilOf(w);
    const mul = w.recoilMul ?? 1;
    for (let k = 0; k < bullets; k++) {
      const side = cross ? (k as 0 | 1) : this.akSide;
      if (!cross) this.akSide = side === 0 ? 1 : 0;
      // bouche de la main concernée (à défaut de bouche gauche propre, symétrique de la droite)
      const node = side === 1 && vm.muzzleLeft ? vm.muzzleLeft : vm.muzzle;
      node.getWorldPosition(muzzle);
      g.camera.localToWorld(muzzle);
      if (side === 1 && !vm.muzzleLeft) {
        const loc = g.camera.worldToLocal(muzzle.clone());
        loc.x = -loc.x;
        muzzle.copy(g.camera.localToWorld(loc));
      }
      vm.fire(feel, mul, side);
      g.player.shove(feel, mul);
      const dir = this.aimDir(spread);
      const r = this.hitscan(origin, dir, w.range, 1 + s.pierce, dmg, false);
      if (r.first) {
        anyHit = true;
        firstHit = firstHit ?? r.first;
      }
      if (k === 0) g.coop.onLocalShot(muzzle, r.end, typeof color === 'string' ? color : new THREE.Color(color).getStyle());
      if (Math.random() < 0.75) g.beams.line(muzzle, r.end, 0xffd9a0, 0.01, 0.05);
      if (r.wall) {
        g.particles.emit(r.end.x, r.end.y, r.end.z, 3, new THREE.Color(color), 4, 0.25, 0.1, 8, 0.6, r.normal);
        if (Math.random() < 0.5) g.decals.add(r.end, r.normal, 0.8);
      }
      audio.play('smg', cross ? 0.9 : 1);
    }
    g.muzzleLight.intensity = 22 * (g.meta.settings.reduceFlashes ? 0.3 : 1);
    // recul léger mais continu
    p.kick += w.recoil * KICK_UP * bullets * (0.9 + Math.random() * 0.5);
    p.pitch += w.recoil * 0.24 * bullets;
    p.yaw += (Math.random() - 0.5) * w.recoil * 0.8 * bullets;
    g.trauma = Math.min(1, g.trauma + feel.shake * bullets);
    g.input.pad.rumble(feel.rumble[0], feel.rumble[1]);
    this.alertNearby(origin, 18);
    if (anyHit) run.stats.hits++;
    if (firstHit && s.chainChance > 0 && Math.random() < s.chainChance / 2) this.chainFrom(firstHit, dmg * 0.6, 1);
  }

  /**
   * Coup de mêlée (Juggernaut) : frappe tous les ennemis dans un cône devant soi,
   * repousse, vole de la vie ; le marteau ébranle le sol autour de l'impact.
   */
  melee(w: WeaponDef) {
    const g = this.g;
    const p = g.p;
    const s = g.stats;
    const run = g.run!;
    run.stats.shots++;
    const bonus = p.bonusShotT > 0 ? 2 : 1;
    p.bonusShotT = 0;
    const dmg = w.damage * s.damage * s.meleeDamage * bonus * g.arsenal.dmgMult;
    const origin = g.camera.position.clone();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion);
    const flat = fwd.clone().setY(0);
    if (flat.lengthSq() < 1e-4) flat.set(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    flat.normalize();
    const range = w.range * s.meleeRange;
    const cone = Math.cos(w.cone ?? 0.8);
    const color = new THREE.Color(g.weaponGlow(w));
    const guest = g.coop.isGuest && g.coop.active;
    g.viewModel!.swing();
    audio.play('melee');
    this.alertNearby(origin, 12);
    const before = run.stats.damageDealt;
    const tmp = new THREE.Vector3();
    const struck = new Set<Enemy>();
    let impact: THREE.Vector3 | null = null;
    g.berceau?.area(origin, range, dmg, flat, cone);
    for (const e of g.enemies) {
      if (e.dead || e.hidden || e.spawnT > 0) continue;
      e.bodyCenter(tmp);
      const to = tmp.clone().sub(origin);
      const d = to.length();
      if (d - e.bodyR > range) continue;
      // au contact, l'angle compte peu : on touche ce qui est collé à l'armure ;
      // sinon cône de visée, ou cône horizontal si la cible est à portée de bras en hauteur
      if (d > e.bodyR + 0.7) {
        const dy = tmp.y - origin.y;
        const flatOk = Math.abs(dy) < 2.2 && Math.abs(p.pitch) < 0.6 && new THREE.Vector3(to.x, 0, to.z).normalize().dot(flat) >= cone;
        if (to.normalize().dot(fwd) < cone && !flatOk) continue;
      }
      if (!lineOfSight(g.level!, origin.x, origin.y, origin.z, tmp.x, tmp.y, tmp.z)) continue;
      struck.add(e);
      const point = tmp.clone().addScaledVector(fwd, -e.bodyR * 0.6);
      impact = impact ?? point;
      this.hitEnemy(e, dmg, false, point, flat);
      // projection : les petits volent, les lourds encaissent
      if (!guest && !e.dead && e.kind !== 'boss' && e.kind !== 'heavy') {
        e.vel.addScaledVector(flat, w.radius ? 7 : 5);
        e.stagger = Math.max(e.stagger, w.radius ? 0.5 : 0.3);
      }
      g.particles.emit(point.x, point.y, point.z, 10, color, 5, 0.35, 0.15, 6, 0.8, flat);
    }
    // onde sismique du marteau, centrée devant soi au sol
    if (w.radius) {
      const at = impact ? impact.clone() : origin.clone().addScaledVector(flat, range * 0.75);
      at.y = 0.1;
      g.particles.emit(at.x, 0.2, at.z, 34, color, 8, 0.5, 0.25, 9);
      g.particles.emit(at.x, 0.2, at.z, 14, new THREE.Color(0xc8b8a0), 4, 0.7, 0.3, 14);
      g.flashes.flash(at, color, 18, w.radius * 3, 0.2);
      for (const e of g.enemies) {
        if (e.dead || e.hidden || e.spawnT > 0 || struck.has(e)) continue;
        if (e.def.hover > 0.8) continue; // l'onde court au sol
        const dx = e.pos.x - at.x;
        const dz = e.pos.z - at.z;
        if (dx * dx + dz * dz > (w.radius + e.bodyR) ** 2) continue;
        const away = new THREE.Vector3(dx, 0, dz).normalize();
        this.hitEnemy(e, dmg * 0.5, false, e.bodyCenter(tmp).clone(), away, true);
        if (!guest && !e.dead && e.kind !== 'boss') e.stagger = Math.max(e.stagger, 0.6);
        struck.add(e);
      }
      g.trauma = Math.min(1, g.trauma + 0.35);
    }
    if (struck.size) {
      run.stats.hits++;
      const dealt = run.stats.damageDealt - before;
      if (s.meleeLifesteal > 0 && dealt > 0) this.heal(dealt * s.meleeLifesteal, false);
      audio.play('meleeHit', w.radius ? 1.1 : 0.9);
      g.hitstop = Math.max(g.hitstop, w.radius ? 0.07 : 0.04);
      // tremblement d'écran à chaque coup porté : plus fort au marteau et sur plusieurs cibles
      const base = w.radius ? 0.62 : 0.48;
      g.trauma = Math.min(1, Math.max(g.trauma, base) + 0.06 * (struck.size - 1));
      p.kick += w.radius ? 0.035 : 0.02; // à-coup de caméra vers le haut
      g.input.pad.rumble(0.6, 90);
    } else {
      // coup dans un mur : étincelles
      const wall = raycastWorld(g.level!, origin.x, origin.y, origin.z, fwd.x, fwd.y, fwd.z, range, g.zone.ceiling ? ceilingAt(g.level, g.zone.wallHeight, origin.x, origin.z) : 0);
      if (wall.dist < range) {
        const at = origin.clone().addScaledVector(fwd, wall.dist);
        g.particles.emit(at.x, at.y, at.z, 8, new THREE.Color(0xffd9a0), 4, 0.3, 0.1, 8, 0.6, new THREE.Vector3(wall.nx, wall.ny, wall.nz));
        audio.play('meleeHit', 0.45);
        g.trauma = Math.min(1, g.trauma + 0.08);
      }
    }
  }

  /** Un ennemi visible est-il sous le réticule (tir automatique) ? */
  enemyInSights(): boolean {
    const g = this.g;
    const cam = g.camera;
    const o = cam.position;
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const range = Math.min(80, g.arsenal.weapon.range ?? 60);
    const tmp = new THREE.Vector3();
    let best = Infinity;
    for (const e of g.enemies) {
      if (e.dead || e.hidden || e.spawnT > 0) continue;
      e.bodyCenter(tmp);
      if (tmp.distanceToSquared(o) > range * range) continue;
      let t = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, tmp.x, tmp.y, tmp.z, e.bodyR * 1.15);
      if (t < 0) {
        e.headCenter(tmp);
        t = raySphere(o.x, o.y, o.z, d.x, d.y, d.z, tmp.x, tmp.y, tmp.z, e.headR * 1.4);
      }
      if (t >= 0 && t < best) best = t;
    }
    if (best === Infinity) return false;
    const wall = raycastWorld(g.level!, o.x, o.y, o.z, d.x, d.y, d.z, best + 0.5, g.zone.ceiling ? ceilingAt(g.level, g.zone.wallHeight, o.x, o.z) : 0);
    return wall.dist >= best;
  }

  /** Tir instantané le long d'un rayon (perforation possible). */
  hitscan(origin: THREE.Vector3, dir: THREE.Vector3, range: number, maxHits: number, dmg: number, throughAll: boolean) {
    const g = this.g;
    const wall = raycastWorld(g.level!, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, range, g.zone.ceiling ? ceilingAt(g.level, g.zone.wallHeight, origin.x, origin.z) : 0);
    const hits: { e: Enemy; t: number; head: boolean }[] = [];
    const tmp = new THREE.Vector3();
    for (const e of g.enemies) {
      if (e.dead || e.hidden) continue;
      e.headCenter(tmp);
      let t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.headR * 1.15);
      const head = t >= 0;
      if (!head) {
        e.bodyCenter(tmp);
        t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.bodyR);
        // le corps couvre aussi le bas : deuxième sphère
        if (t < 0 && e.def.hover === 0) t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y * 0.45, tmp.z, e.bodyR * 0.8);
      }
      if (t >= 0 && t < wall.dist) hits.push({ e, t, head });
    }
    hits.sort((a, b) => a.t - b.t);
    let endT = wall.dist;
    // Berceau : cibles du stand de tir
    if (g.berceau) {
      const tt = g.berceau.ray(origin, dir, Math.min(wall.dist, hits[0]?.t ?? Infinity), dmg);
      if (tt >= 0) endT = tt;
    }
    let n = 0;
    let first: Enemy | null = null;
    for (const h of hits) {
      if (n >= maxHits) {
        endT = h.t;
        break;
      }
      n++;
      first = first ?? h.e;
      const point = origin.clone().addScaledVector(dir, h.t);
      // bouclier frontal : bloque les tirs venant de face
      if (h.e.blocks(origin)) {
        g.particles.emit(point.x, point.y, point.z, 4, new THREE.Color(0x9be7ff), 3, 0.25, 0.1, 6);
        audio.play('hit', 0.4);
        if (h.e.hitShield(dmg)) {
          g.hud.notify(tr('Bouclier brisé !'), '#9be7ff', 1.2);
          g.particles.emit(point.x, point.y, point.z, 30, new THREE.Color(0x9be7ff), 7, 0.5, 0.2, 6);
          audio.play('shieldBreak');
        }
        endT = h.t;
        break;
      }
      this.hitEnemy(h.e, dmg, h.head, point, dir);
      if (n === maxHits && !throughAll) endT = h.t;
    }
    return {
      end: origin.clone().addScaledVector(dir, endT),
      wall: endT === wall.dist && wall.dist < range,
      normal: new THREE.Vector3(wall.nx, wall.ny, wall.nz),
      first,
    };
  }

  /** Lance-plasma : cône à courte portée qui touche tous les ennemis visibles dedans. */
  plasma(origin: THREE.Vector3, muzzle: THREE.Vector3, w: WeaponDef, dmg: number, color: string) {
    const g = this.g;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(g.camera.quaternion);
    const cone = Math.cos(w.cone ?? 0.22);
    const c = new THREE.Color(color);
    // flammes
    const dir = fwd.clone();
    g.particles.emit(muzzle.x, muzzle.y, muzzle.z, 3, c, 14, 0.4, 0.35, -2, 0.12, dir);
    g.particles.emit(muzzle.x, muzzle.y, muzzle.z, 1, new THREE.Color(0xffffff), 12, 0.25, 0.2, -2, 0.08, dir);
    let hit = false;
    const tmp = new THREE.Vector3();
    g.berceau?.area(origin, w.range, dmg, fwd, cone);
    for (const e of g.enemies) {
      if (e.dead) continue;
      e.bodyCenter(tmp);
      const to = tmp.clone().sub(origin);
      const d = to.length();
      if (d > w.range + e.bodyR) continue;
      if (to.normalize().dot(fwd) < cone) continue;
      if (!lineOfSight(g.level!, origin.x, origin.y, origin.z, tmp.x, tmp.y, tmp.z)) continue;
      hit = true;
      e.burnT = 2;
      e.burnDps = Math.max(e.burnDps, dmg * 2.5);
      this.hitEnemy(e, dmg, false, tmp.clone(), fwd, true);
    }
    if (hit) g.run!.stats.hits++;
  }


  chainFrom(from: Enemy, dmg: number, count: number) {
    const done = new Set<number>([from.id]);
    let cur = from;
    for (let c = 0; c < count; c++) {
      let best: Enemy | null = null;
      let bd = 8;
      for (const e of this.g.enemies) {
        if (e.dead || done.has(e.id)) continue;
        const d = e.pos.distanceTo(cur.pos);
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (!best) return;
      done.add(best.id);
      const a = cur.bodyCenter(new THREE.Vector3());
      const b = best.bodyCenter(new THREE.Vector3());
      this.g.beams.bolt(a, b, '#7df9ff', 5);
      this.hitEnemy(best, dmg, false, b, null, true);
      cur = best;
    }
  }

  hitEnemy(e: Enemy, base: number, head: boolean, point: THREE.Vector3, dir: THREE.Vector3 | null, secondary = false) {
    const s = this.g.stats;
    let dmg = base;
    const crit = Math.random() < s.critChance;
    if (crit) dmg *= s.critMult;
    if (head) dmg *= s.headshotMult;
    if (!secondary && this.g.p.shield > 0 && s.shieldDamage > 0) dmg *= 1 + s.shieldDamage;
    if (head) this.g.run!.stats.headshots++;
    this.applyDamage(e, dmg, crit, head, point, dir);
    // explosion
    if (!secondary && s.explosiveChance > 0 && Math.random() < s.explosiveChance) {
      this.explosion(point, 3, dmg * s.explosiveDamage, new THREE.Color('#ff8a3d'), true);
    }
  }

  /** `from` : joueur distant à l'origine du coup (coopération, côté hôte), -1 = moi. */
  applyDamage(e: Enemy, dmg: number, crit: boolean, head: boolean, point: THREE.Vector3, dir: THREE.Vector3 | null, from = -1) {
    if (e.dead || e.hidden) return;
    if (from < 0) dmg *= testCheats.dmg;
    const s = this.g.stats;
    // variantes d'élite
    if (e.affix === 'miroir' && e.mirrorT > 0) {
      if (from < 0) this.g.particles.emit(point.x, point.y, point.z, 4, new THREE.Color(0xc77dff), 3, 0.25, 0.1, 6);
      return;
    }
    if (from >= 0) {
      // coup d'un invité : ses multiplicateurs sont déjà appliqués
      const killed = e.takeHit(dmg, undefined);
      if (killed) this.onKill(e);
      return;
    }
    if (e.elite || e.kind === 'boss') dmg *= s.eliteDamage;
    if (e.affix === 'blinde' && !head) dmg *= 0.6;
    const run = this.g.run!;
    if (this.g.coop.isGuest && this.g.coop.active) {
      // invité : l'hôte applique les dégâts et annonce l'élimination
      this.g.coop.sendHit(e, dmg, crit, head, point);
      run.stats.damageDealt += Math.min(dmg, e.hp);
      if (s.lifesteal > 0) this.heal(Math.min(dmg, e.hp) * s.lifesteal, false);
      e.flashT = 0.07;
      e.twitch = 0.12;
      this.g.dmgNums.spawn(point, dmg, head ? 'head' : crit ? 'crit' : 'normal');
      this.g.particles.emit(point.x, point.y, point.z, head || crit ? 10 : 5, new THREE.Color('#ffd27a'), 4, 0.35, 0.12, 8, 0.8, dir ? dir.clone().negate() : undefined);
      audio.play(head || crit ? 'crit' : 'hit');
      this.g.hud.hit(head || crit ? 'crit' : 'hit');
      return;
    }
    const dealt = Math.min(dmg, e.hp);
    run.stats.damageDealt += dealt;
    if (s.lifesteal > 0) this.heal(dealt * s.lifesteal, false);
    const killed = e.takeHit(dmg, dir ? dir.clone().setY(0).normalize() : undefined);
    this.g.dmgNums.spawn(point, dmg, head ? 'head' : crit ? 'crit' : 'normal');
    const col = new THREE.Color(this.g.zone.style === 'ruche' ? '#9dff3a' : this.g.zone.style === 'colonie' ? '#ff9a3a' : this.g.zone.style === 'cite' ? '#cfe6ff' : '#ffd27a');
    this.g.particles.emit(point.x, point.y, point.z, head || crit ? 10 : 5, col, 4, 0.35, 0.12, 8, 0.8, dir ? dir.clone().negate() : undefined);
    if (killed) this.onKill(e);
    else {
      audio.play(head || crit ? 'crit' : 'hit');
      this.g.hud.hit(head || crit ? 'crit' : 'hit');
    }
  }

  onKill(e: Enemy) {
    const s = this.g.stats;
    const run = this.g.run!;
    const p = this.g.p;
    run.stats.kills++;
    this.g.coop.onKill(e);
    this.g.ev.onEnemyKilled(e);
    this.g.mission.onEnemyKilled(e);
    const ck = e.bossDef ? `boss:${e.bossDef.id}` : `${this.g.zone.id}:${e.kind}`;
    this.g.meta.codex[ck] = (this.g.meta.codex[ck] ?? 0) + 1;
    if (e.elite && e.kind !== 'boss') run.stats.elites++;
    this.dropSamples(e);
    this.g.hud.hit('kill');
    const c = e.bodyCenter(new THREE.Vector3());
    audio.play('kill', 1, c);
    this.g.particles.emit(c.x, c.y, c.z, e.kind === 'boss' ? 120 : 26, new THREE.Color(this.g.zone.neon2), e.kind === 'boss' ? 12 : 6, 0.8, 0.25, 6);
    this.g.particles.emit(c.x, c.y, c.z, 12, new THREE.Color('#ffffff'), 3, 0.4, 0.15, 2);
    // le corps se brise en débris aux couleurs du modèle
    const cols = [e.model.materials[0].color.clone(), e.model.materials[1].color.clone(), e.model.glowMat.color.clone()];
    const big = e.kind === 'boss' ? 40 : e.kind === 'heavy' ? 14 : e.elite ? 12 : 8;
    this.g.debris.spawn(c, cols, big, e.kind === 'boss' ? 11 : 6, e.kind === 'boss' ? 0.4 : 0.14 * e.scale);
    // butin (marqué « lâché » : ramassage automatique une fois la salle nettoyée)
    const before = this.g.pickups.length;
    const cores = Math.round(e.cores * s.coreGain * (1 + run.floor * 0.08) * (0.8 + Math.random() * 0.4));
    this.g.loot.dropCores(e.pos.x, e.pos.z, cores);
    // taux de butin réduits de 40 % (soins et munitions trop abondants)
    if (Math.random() < (e.elite ? 0.3 : 0.042)) this.g.loot.spawnPickup('health', e.pos.x, e.pos.z, 0);
    if (this.g.arsenal.secondary && Math.random() < (e.elite ? 0.3 : 0.072)) this.g.loot.spawnPickup('ammo', e.pos.x + 0.5, e.pos.z, 0);
    if (Math.random() < (e.elite ? 0.25 : 0.04)) this.g.loot.spawnPickup('grenade', e.pos.x - 0.5, e.pos.z, 0);
    // scissipare : se divise en essaim (l'hôte seul crée les ennemis en coopération)
    if (e.kind === 'splitter' && !(this.g.coop.isGuest && this.g.coop.active))
      for (let k = 0; k < 3; k++) this.g.spawnEnemy('swarm', e.pos.x + Math.cos(k * 2.1) * 1.2, e.pos.z + Math.sin(k * 2.1) * 1.2, false);
    if (e.affix === 'volatile') this.g.hazards.blast(e.pos.x, e.pos.z, 3.8, 0.9, e.dmg * 2.2, 0xff5a1f, e.name, false);
    // un kamikaze abattu explose quand même (et blesse ses alliés)
    if (e.kind === 'kamikaze' && e.windup <= 0) this.g.hazards.blast(e.pos.x, e.pos.z, 3.0, 0.2, e.dmg * 0.6, e.shotColor, e.name, true);
    if (s.killHeal > 0) this.heal(s.killHeal, true);
    // Surrégime : chaque élimination prolonge la fièvre (plafonnée à 12 s)
    if (p.abilityActiveT > 0 && this.g.cls.ability.id === 'frenzy') p.abilityActiveT = Math.min(12, p.abilityActiveT + s.frenzyKill);
    if (s.killResetCd > 0) p.abilityT = Math.max(0, p.abilityT - p.abilityMax * s.killResetCd);
    if (s.killExplode > 0 && e.kind !== 'boss') this.explosion(c, 3.5, e.maxHp * s.killExplode, new THREE.Color('#ff8a3d'), true);
    if (e.elite) this.g.hitstop = 0.08;
    if (e.kind === 'boss') {
      this.onBossKilled(e);
      this.g.mission.onBossKilled(e);
      this.g.finale.onSandDown(e);
      this.g.onHostDown(e);
    }
    this.markDrops(e, before);
  }

  /**
   * v3.0 : échantillons de Dérive pour le laboratoire (une fois l'Archiviste ramené), sur les élites
   * (1 sur 4) et les hôtes (6, 10 pour un gardien) de la Cité et du Puits.
   */
  private dropSamples(e: Enemy) {
    const g = this.g;
    const run = g.run!;
    if (!feature('v3') || run.hub || (run.zone !== 'cite' && (run.zone as string) !== 'puits') || !laboOpen(g.meta)) return;
    const n = e.kind === 'boss' ? (run.floor % 10 === 0 ? 10 : 6) : e.elite && Math.random() < 0.25 ? 1 : 0;
    if (!n) return;
    run.stats.samples = (run.stats.samples ?? 0) + n;
    g.hud.notify((n > 1 ? tr('+{n} échantillons de Dérive <small>({total} cette run)</small>', { n, total: run.stats.samples }) : tr('+{n} échantillon de Dérive <small>({total} cette run)</small>', { n, total: run.stats.samples })), '#b8a0ff', 2);
  }

  /** Marque les objets apparus depuis `from` comme butin de l'ennemi (salle de sa mort). */
  private markDrops(e: Enemy, from: number) {
    const lvl = this.g.level!;
    const i = Math.floor(e.pos.x / CELL);
    const j = Math.floor(e.pos.z / CELL);
    const room = i >= 0 && j >= 0 && i < lvl.w && j < lvl.h ? lvl.roomOf[j * lvl.w + i] : -1;
    for (let k = from; k < this.g.pickups.length; k++) if (this.g.pickups[k].drop === undefined) this.g.pickups[k].drop = room;
  }

  onBossKilled(e: Enemy) {
    const run = this.g.run!;
    run.stats.bosses++;
    this.g.bossAlive = false;
    this.g.hitstop = 0.35;
    this.g.trauma = 1;
    audio.play('explode');
    this.explosion(e.bodyCenter(new THREE.Vector3()), 6, 0, new THREE.Color(this.g.zone.neon2), false);
    // tous les sbires restants meurent
    for (const o of this.g.enemies) if (!o.dead && o !== e) o.takeHit(o.hp + 1);
    // artefact garanti (une seule fois par étage)
    if (!run.looted?.includes(run.floor)) this.g.loot.spawnPickup('artifact', e.pos.x, e.pos.z, 0);
    this.g.hud.setObjective(this.g.exitPick(tr('Rejoindre la porte'), tr('Rejoindre l\'ascenseur')));
    this.g.hud.banner(tr('MENACE NEUTRALISÉE'), this.g.exitPick(tr('{name} est tombé — extraction possible à la porte', { name: e.name }), tr('{name} est tombé — extraction possible à l\'ascenseur', { name: e.name })), 3.5);
    // archive d'hôte : un fragment du récit de la Dérive, conservé au codex
    const bd = e.bossDef;
    if (bd) {
      const meta = this.g.meta;
      meta.logs = meta.logs ?? [];
      const key = `boss:${bd.id}`;
      const isNew = !meta.logs.includes(key);
      if (isNew) {
        meta.logs.push(key);
        saveMeta(meta);
        setTimeout(() => {
          const g = this.g;
          // Sand : pas de terminal par-dessus la scène du choix ; l'archive va au codex
          if (g.state !== 'playing' || bd.id === 'sand') {
            g.hud.notify(tr('<b>Archive récupérée :</b> {title} (codex)', { title: bd.archive.title }), g.zone.neon2, 5);
            return;
          }
          g.openOverlay();
          g.events.onTerminal(bd.archive.title, bd.archive.text, true, () => g.closeOverlay(), tr('ARCHIVE D\'HÔTE // {name} — {title} · ajoutée au codex', { name: bd.name, title: bd.title }));
        }, 2600);
      } else this.g.hud.notify(tr('Archive de {name} déjà au codex', { name: bd.name }), this.g.zone.neon2, 3);
    }
    // déblocage de zone
    if (run.floor === 5 && !feature('monde')) {
      const idx = ZONES.findIndex(z => z.id === run.zone);
      const next = ZONES[idx + 1];
      if (next && zoneVisible(next.id) && !this.g.meta.unlocked.includes(next.id)) {
        this.g.meta.unlocked.push(next.id);
        saveMeta(this.g.meta);
        setTimeout(() => this.g.hud.notify(tr('<b>Nouvelle zone débloquée :</b><br>{name}', { name: next.name }), next.neon, 6), 1500);
      }
    }
  }

  explosion(at: THREE.Vector3, radius: number, dmg: number, color: THREE.Color, hurtsEnemies: boolean) {
    this.g.particles.emit(at.x, at.y, at.z, 40, color, 9, 0.6, 0.35, 3);
    this.g.particles.emit(at.x, at.y, at.z, 15, new THREE.Color('#ffffff'), 5, 0.3, 0.3, 0);
    this.g.flashes.flash(at, color, 40, radius * 4, 0.35);
    audio.play('explode', 0.8, at);
    const d = at.distanceTo(this.g.camera.position);
    this.g.trauma = Math.min(1, this.g.trauma + Math.max(0, 0.5 - d * 0.03));
    if (!hurtsEnemies || dmg <= 0) return;
    this.g.berceau?.area(at, radius, dmg);
    for (const e of this.g.enemies) {
      if (e.dead) continue;
      const c = e.bodyCenter(new THREE.Vector3());
      if (c.distanceTo(at) < radius + e.bodyR) this.applyDamage(e, dmg, false, false, c, c.clone().sub(at).normalize());
    }
  }

  alertNearby(pos: THREE.Vector3, r: number) {
    for (const e of this.g.enemies) if (!e.active && e.pos.distanceTo(pos) < r) e.alert();
  }

  heal(amount: number, show: boolean) {
    const p = this.g.p;
    const s = this.g.stats;
    const before = p.hp;
    p.hp = Math.min(s.maxHp, p.hp + amount * s.healGain);
    if (show && p.hp - before >= 1) {
      const pos = this.g.camera.position.clone().add(new THREE.Vector3(0, -0.3, 0).add(new THREE.Vector3(0, 0, -1.5).applyQuaternion(this.g.camera.quaternion)));
      this.g.dmgNums.spawn(pos, p.hp - before, 'heal');
    }
  }

  damagePlayer(amount: number, from: THREE.Vector3 | null, source = tr('Inconnu')) {
    const coop = this.g.coop;
    if (this.g.state !== 'playing' && !(this.g.state === 'paused' && coop.active)) return;
    if (coop.downed) return;
    const p = this.g.p;
    const s = this.g.stats;
    if (p.invulnT > 0 || p.dashT > 0 || testCheats.god) return;
    if (Math.random() < s.dodge) {
      this.g.dmgNums.spawn(this.g.camera.position.clone().add(new THREE.Vector3(0, 0, -1.5).applyQuaternion(this.g.camera.quaternion)), 0, 'player');
      return;
    }
    let dmg = amount * (1 - s.armor);
    if (p.abilityActiveT > 0 && this.g.cls.ability.id === 'shield') dmg *= 0.4;
    p.shieldDelay = 3;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, dmg);
      p.shield -= absorbed;
      dmg -= absorbed;
      if (p.shield <= 0) audio.play('shieldBreak');
    }
    p.hp -= dmg;
    this.g.input.pad.rumble(0.25 + Math.min(0.6, dmg / Math.max(1, s.maxHp) * 3), 160);
    const rs = this.g.run!.stats;
    rs.damageTaken += dmg;
    rs.dmgBy = rs.dmgBy ?? {};
    rs.dmgBy[source] = (rs.dmgBy[source] ?? 0) + dmg;
    rs.killedBy = source;
    let angle: number | null = null;
    if (from) {
      const a = Math.atan2(from.x - p.pos.x, from.z - p.pos.z);
      // angle relatif à la direction regardée (0 = devant)
      angle = -(a - Math.atan2(-Math.sin(p.yaw), -Math.cos(p.yaw)));
    }
    this.g.hud.hurt(dmg + amount * 0.3, angle);
    this.g.trauma = Math.min(1, this.g.trauma + 0.18 + amount * 0.01);
    audio.play('hurt');
    if (p.hp <= 0 && this.g.secondWindLeft > 0) {
      this.g.secondWindLeft--;
      p.hp = this.g.stats.maxHp * 0.3;
      p.invulnT = 1.5;
      this.g.hud.banner(tr('SECONDE VIE'), tr('Les nanites vous ont relevé'), 1.8);
      audio.play('levelup');
    }
    if (p.hp <= 0 && coop.active) {
      coop.goDown();
      return;
    }
    if (p.hp <= 0) {
      p.hp = 0;
      this.g.state = 'dead';
      this.g.deadT = 1.8;
      this.g.hud.banner(tr('SIGNAL PERDU'), tr('Réimpression de l\'opérateur…'), 2);
      this.g.input.releaseLock();
      this.g.fadeEl.classList.add('on');
    }
  }
}
