import * as THREE from 'three';
import type { Game } from './game';
import { Enemy } from './enemies';
import { audio } from '../core/audio';
import { ZONES } from '../data/zones';
import { saveMeta } from '../core/save';
import { raycastWorld, raySphere } from '../world/physics';

// Combat : tir du joueur, dégâts infligés et reçus, éliminations, explosions.
export class Combat {
  constructor(private g: Game) {}

  aimDir(spread: number): THREE.Vector3 {
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.g.camera.quaternion);
    // visée assistée tactile
    if (this.g.input.touchMode) {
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
    const p = this.g.p;
    const s = this.g.stats;
    const w = this.g.cls.weapon;
    const run = this.g.run!;
    p.fireT = 60 / (w.rpm * s.fireRate);
    p.ammo--;
    run.stats.shots++;
    const moving = Math.hypot(p.vel.x, p.vel.z) > 1 ? 1.6 : 1;
    const spread = w.spread * moving + p.spreadBloom;
    p.spreadBloom = Math.min(0.05, p.spreadBloom + w.spread * 0.35);
    const dir = this.aimDir(spread);
    const origin = this.g.camera.position.clone();
    const muzzle = new THREE.Vector3();
    this.g.viewModel!.muzzle.getWorldPosition(muzzle);
    this.g.camera.updateMatrixWorld();
    this.g.camera.localToWorld(muzzle);
    this.g.viewModel!.fire(w.kind === 'rail' ? 1.2 : 0.35);
    this.g.muzzleLight.intensity = (w.kind === 'rail' ? 60 : 25) * (this.g.meta.settings.reduceFlashes ? 0.3 : 1);
    p.kick += w.recoil * (0.6 + Math.random() * 0.4);
    p.pitch += w.recoil * 0.15;
    p.yaw += (Math.random() - 0.5) * w.recoil * 0.5;
    this.g.trauma = Math.min(1, this.g.trauma + (w.kind === 'rail' ? 0.25 : 0.06));
    audio.play(w.kind);
    this.alertNearby(origin, 18);

    const bonus = p.bonusShotT > 0 ? 2 : 1;
    p.bonusShotT = 0;
    const range = w.range;
    const wall = raycastWorld(this.g.level!, origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, range, this.g.zone.ceiling ? this.g.zone.wallHeight : 0);
    // ennemis touchés le long du rayon
    const hits: { e: Enemy; t: number; head: boolean }[] = [];
    const tmp = new THREE.Vector3();
    for (const e of this.g.enemies) {
      if (e.dead) continue;
      e.headCenter(tmp);
      let t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.headR * 1.15);
      let head = t >= 0;
      if (!head) {
        e.bodyCenter(tmp);
        t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y, tmp.z, e.bodyR);
        // le corps couvre aussi le bas : deuxième sphère
        if (t < 0 && e.def.hover === 0) {
          t = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, tmp.x, tmp.y * 0.45, tmp.z, e.bodyR * 0.8);
        }
      }
      if (t >= 0 && t < wall.dist) hits.push({ e, t, head });
    }
    hits.sort((a, b) => a.t - b.t);
    const maxHits = 1 + s.pierce;
    let endT = wall.dist;
    let n = 0;
    for (const h of hits) {
      if (n >= maxHits) {
        endT = h.t;
        break;
      }
      n++;
      const point = origin.clone().addScaledVector(dir, h.t);
      this.hitEnemy(h.e, w.damage * s.damage * bonus, h.head, point, dir);
      if (n === maxHits && w.kind !== 'rail') endT = h.t;
    }
    if (n > 0) run.stats.hits++;
    const end = origin.clone().addScaledVector(dir, endT);
    // visuels
    const col = new THREE.Color(this.g.cls.color);
    if (w.kind === 'rail') {
      this.g.beams.line(muzzle, end, this.g.cls.color, 0.05, 0.35);
      this.g.beams.line(muzzle, end, 0xffffff, 0.015, 0.2);
    } else if (w.kind === 'arc') {
      this.g.beams.bolt(muzzle, end, this.g.cls.color, 6);
    } else {
      if (Math.random() < 0.7) this.g.beams.line(muzzle, end, 0xffd9a0, 0.012, 0.06);
    }
    if (n === 0 || endT === wall.dist) {
      if (wall.dist < range) {
        const nrm = new THREE.Vector3(wall.nx, wall.ny, wall.nz);
        this.g.particles.emit(end.x, end.y, end.z, w.kind === 'rail' ? 14 : 5, col, 4, 0.3, 0.1, 8, 0.6, nrm);
        this.g.decals.add(end, nrm, w.kind === 'rail' ? 1.8 : w.kind === 'arc' ? 1.2 : 1);
      }
    }
    // l'arc électrique rebondit vers les ennemis proches
    if (w.kind === 'arc' && n > 0) {
      this.chainFrom(hits[0].e, w.damage * s.damage * 0.7, w.chain + (Math.random() < s.chainChance ? 1 : 0));
    } else if (n > 0 && s.chainChance > 0 && Math.random() < s.chainChance) {
      this.chainFrom(hits[0].e, w.damage * s.damage * 0.6, 1);
    }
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

  applyDamage(e: Enemy, dmg: number, crit: boolean, head: boolean, point: THREE.Vector3, dir: THREE.Vector3 | null) {
    if (e.dead) return;
    const s = this.g.stats;
    if (e.elite || e.kind === 'boss') dmg *= s.eliteDamage;
    const run = this.g.run!;
    const dealt = Math.min(dmg, e.hp);
    run.stats.damageDealt += dealt;
    if (s.lifesteal > 0) this.heal(dealt * s.lifesteal, false);
    const killed = e.takeHit(dmg, dir ? dir.clone().setY(0).normalize() : undefined);
    this.g.dmgNums.spawn(point, dmg, head ? 'head' : crit ? 'crit' : 'normal');
    const col = new THREE.Color(this.g.zone.style === 'ruche' ? '#9dff3a' : this.g.zone.style === 'colonie' ? '#ff9a3a' : '#ffd27a');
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
    this.g.ev.onEnemyKilled(e);
    const ck = `${this.g.zone.id}:${e.kind}`;
    this.g.meta.codex[ck] = (this.g.meta.codex[ck] ?? 0) + 1;
    if (e.elite && e.kind !== 'boss') run.stats.elites++;
    this.g.hud.hit('kill');
    const c = e.bodyCenter(new THREE.Vector3());
    audio.play('kill', 1, c);
    this.g.particles.emit(c.x, c.y, c.z, e.kind === 'boss' ? 120 : 26, new THREE.Color(this.g.zone.neon2), e.kind === 'boss' ? 12 : 6, 0.8, 0.25, 6);
    this.g.particles.emit(c.x, c.y, c.z, 12, new THREE.Color('#ffffff'), 3, 0.4, 0.15, 2);
    // le corps se brise en débris aux couleurs du modèle
    const cols = [e.model.materials[0].color.clone(), e.model.materials[1].color.clone(), e.model.glowMat.color.clone()];
    const big = e.kind === 'boss' ? 40 : e.kind === 'heavy' ? 14 : e.elite ? 12 : 8;
    this.g.debris.spawn(c, cols, big, e.kind === 'boss' ? 11 : 6, e.kind === 'boss' ? 0.4 : 0.14 * e.scale);
    // butin
    const cores = Math.round(e.cores * s.coreGain * (1 + run.floor * 0.08) * (0.8 + Math.random() * 0.4));
    this.g.loot.dropCores(e.pos.x, e.pos.z, cores);
    if (Math.random() < (e.elite ? 0.5 : 0.07)) this.g.loot.spawnPickup('health', e.pos.x, e.pos.z, 0);
    if (s.killHeal > 0) this.heal(s.killHeal, true);
    if (s.killResetCd > 0) p.abilityT = Math.max(0, p.abilityT - p.abilityMax * s.killResetCd);
    if (s.killExplode > 0 && e.kind !== 'boss') this.explosion(c, 3.5, e.maxHp * s.killExplode, new THREE.Color('#ff8a3d'), true);
    if (e.elite) this.g.hitstop = 0.08;
    if (e.kind === 'boss') this.onBossKilled(e);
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
    this.g.hud.setObjective('Rejoindre l\'ascenseur');
    this.g.hud.banner('MENACE NEUTRALISÉE', `${e.name} est tombé — extraction possible à l'ascenseur`, 3.5);
    // déblocage de zone
    if (run.floor === 5) {
      const idx = ZONES.findIndex(z => z.id === run.zone);
      const next = ZONES[idx + 1];
      if (next && !this.g.meta.unlocked.includes(next.id)) {
        this.g.meta.unlocked.push(next.id);
        saveMeta(this.g.meta);
        setTimeout(() => this.g.hud.notify(`<b>Nouvelle zone débloquée :</b><br>${next.name}`, next.neon, 6), 1500);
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

  damagePlayer(amount: number, from: THREE.Vector3 | null, source = 'Inconnu') {
    if (this.g.state !== 'playing') return;
    const p = this.g.p;
    const s = this.g.stats;
    if (p.invulnT > 0 || p.dashT > 0) return;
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
    if (p.hp <= 0) {
      p.hp = 0;
      this.g.state = 'dead';
      this.g.deadT = 1.8;
      this.g.hud.banner('SIGNAL PERDU', 'Réimpression de l\'opérateur…', 2);
      this.g.input.releaseLock();
      this.g.fadeEl.classList.add('on');
    }
  }
}
