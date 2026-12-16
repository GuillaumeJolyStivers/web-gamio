import * as THREE from 'three';
import type { Game, Pickup } from './game';
import { audio } from '../core/audio';
import { hashSeed, Rng } from '../core/rng';
import { markLooted, saveMeta } from '../core/save';
import { ARTIFACTS, ARTIFACT_MAX_LEVEL } from '../data/artifacts';
import { collideCircle } from '../world/physics';
import { SECONDARY_WEAPONS, weaponById } from '../data/weapons';
import { ViewModel } from './viewmodel';
import { tr } from '../core/i18n';

// Objets : soins, noyaux, artefacts.
export class Loot {
  constructor(private g: Game) {}

  spawnPickup(kind: Pickup['kind'], x: number, z: number, value: number, opts?: { wid?: string; level?: number }) {
    let mesh: THREE.Object3D;
    if (kind === 'health') {
      const g = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: 0x3dff8b });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.16), m));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), m));
      mesh = g;
    } else if (kind === 'weapon') {
      // caisse d'arme : boîtier + hologramme de l'arme
      const g = new THREE.Group();
      const def = weaponById(opts?.wid ?? '') ?? SECONDARY_WEAPONS[0];
      const glow = new THREE.MeshBasicMaterial({ color: def.color ?? '#ffffff' });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.5), new THREE.MeshStandardMaterial({ color: 0x20262f, metalness: 0.5, roughness: 0.6 }));
      box.position.y = -0.45;
      // le vrai modèle de l'arme, en rotation au-dessus de la caisse
      const holo = new ViewModel(def, def.color ?? '#ffffff').asPickup(1.1);
      holo.name = 'gem';
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.02, 4, 24), glow);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -0.25;
      g.add(box, holo, ring);
      mesh = g;
    } else if (kind === 'ammo' || kind === 'grenade') {
      const g = new THREE.Group();
      const c = kind === 'ammo' ? 0xffd400 : 0xff5a1f;
      const m = new THREE.MeshBasicMaterial({ color: c });
      if (kind === 'ammo') {
        for (let k = 0; k < 3; k++) {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), m);
          b.position.x = (k - 1) * 0.12;
          g.add(b);
        }
      } else g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), m));
      mesh = g;
    } else if (kind === 'data') {
      const g = new THREE.Group();
      const m = new THREE.MeshBasicMaterial({ color: 0x7df9ff });
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), m);
      cube.rotation.set(0.6, 0, 0.6);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.02, 4, 20), m);
      ring.rotation.x = Math.PI / 2;
      g.add(cube, ring);
      mesh = g;
    } else if (kind === 'artifact') {
      const g = new THREE.Group();
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0x222833, metalness: 0.7, roughness: 0.3 }));
      ped.position.y = -0.8;
      const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
      gem.name = 'gem';
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 6, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false }));
      beam.position.y = 2;
      g.add(ped, gem, beam);
      mesh = g;
    } else {
      const big = kind === 'cores';
      const m = new THREE.MeshBasicMaterial({ color: 0xffb703 });
      const g = new THREE.Group();
      const n = big ? 3 : 1;
      for (let k = 0; k < n; k++) {
        const o = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.18 : 0.11, 0), m);
        o.position.set((k - 1) * 0.2, k === 1 ? 0.1 : 0, 0);
        g.add(o);
      }
      mesh = g;
    }
    const y = kind === 'artifact' ? 1.3 : kind === 'core' ? 0.6 : 0.7;
    mesh.position.set(x, y, z);
    this.g.scene.add(mesh);
    this.g.pickups.push({ mesh, kind, x, z, y, value, t: Math.random() * 6, wid: opts?.wid, level: opts?.level });
    return this.g.pickups[this.g.pickups.length - 1];
  }

  /** Équipe l'arme au sol ; l'ancienne arme secondaire est déposée à sa place. */
  takeWeapon(pk: Pickup) {
    const def = weaponById(pk.wid ?? '');
    if (!def) return;
    const old = this.g.arsenal.equip(def, pk.level ?? 1);
    this.g.scene.remove(pk.mesh);
    this.g.pickups.splice(this.g.pickups.indexOf(pk), 1);
    if (old) this.spawnPickup('weapon', pk.x, pk.z, 0, { wid: old.def.id, level: old.level });
    this.g.hud.notify(tr('<b>{name}</b> niv. {lvl}<br>{desc}', { name: def.name, lvl: pk.level ?? 1, desc: def.desc ?? '' }), def.color ?? '#ffffff', 3.5);
  }

  /** Arme au sol à portée (pour l'invite d'échange). */
  nearWeapon(): Pickup | null {
    const p = this.g.p.pos;
    for (const pk of this.g.pickups) if (pk.kind === 'weapon' && Math.hypot(pk.x - p.x, pk.z - p.z) < 1.6) return pk;
    return null;
  }

  dropCores(x: number, z: number, n: number) {
    const count = Math.min(6, Math.max(1, Math.round(n / 2)));
    const per = n / count;
    for (let k = 0; k < count; k++) {
      const pk = this.spawnPickup('core', x, z, per);
      pk.vel = new THREE.Vector3((Math.random() - 0.5) * 5, 4 + Math.random() * 3, (Math.random() - 0.5) * 5);
      pk.y = 1;
    }
  }

  collectArtifact() {
    const run = this.g.run!;
    const owned = ARTIFACTS.filter(a => (this.g.meta.artifacts[a.id] ?? 0) > 0);
    const missing = ARTIFACTS.filter(a => !(this.g.meta.artifacts[a.id] > 0));
    const upgradable = owned.filter(a => this.g.meta.artifacts[a.id] < ARTIFACT_MAX_LEVEL);
    const rng = new Rng(hashSeed(run.seed, run.floor, 'art', run.stats.artifactsFound.length));
    let msg: string;
    let color = '#ff4fd8';
    if (missing.length) {
      const a = rng.pick(missing);
      this.g.meta.artifacts[a.id] = 1;
      run.stats.artifactsFound.push(a.id);
      msg = tr('<b>Artefact découvert : {name}</b><br>{desc}', { name: a.name, desc: a.desc.replace('{v}', String(a.value(1))) });
      color = a.color;
    } else if (upgradable.length) {
      const a = rng.pick(upgradable);
      this.g.meta.artifacts[a.id]++;
      run.stats.artifactsFound.push(a.id);
      msg = tr('<b>{name} renforcé → niv. {lvl}</b>', { name: a.name, lvl: this.g.meta.artifacts[a.id] });
      color = a.color;
    } else {
      run.stats.cores += 150;
      msg = tr('<b>Artefact recyclé : +150 noyaux</b>');
    }
    saveMeta(this.g.meta);
    run.looted = [...(run.looted ?? []), run.floor];
    markLooted(run.floor);
    // applique immédiatement le bonus
    this.g.recomputeStats();
    this.g.hud.notify(msg, color, 5);
    audio.play('artifact');
  }

  private clearT = 0;
  private busy = new Set<number>();
  private busyNear: { x: number; z: number }[] = [];

  /** Le butin d'une salle est ramassé automatiquement quand plus aucun ennemi ne l'occupe. */
  private wantsAuto(pk: Pickup) {
    const g = this.g;
    if (pk.drop === undefined || pk.kind === 'weapon') return false;
    if (pk.kind === 'artifact' && g.coop.active) return false; // en coopération : au premier qui le prend
    if (pk.kind === 'health') return g.p.hp < g.stats.maxHp;
    if (pk.kind === 'ammo') return !!g.arsenal.secondary;
    if (pk.kind === 'grenade') return g.arsenal.grenades < g.arsenal.maxGrenades;
    if (g.coop.downed) return false;
    return true;
  }

  private updateCleared(dt: number) {
    this.clearT -= dt;
    if (this.clearT > 0) return;
    this.clearT = 0.3;
    const lvl = this.g.level!;
    this.busy.clear();
    this.busyNear = [];
    for (const e of this.g.enemies) {
      if (e.dead) continue;
      const i = Math.floor(e.pos.x / 4);
      const j = Math.floor(e.pos.z / 4);
      const r = i >= 0 && j >= 0 && i < lvl.w && j < lvl.h ? lvl.roomOf[j * lvl.w + i] : -1;
      if (r >= 0) this.busy.add(r);
      this.busyNear.push({ x: e.pos.x, z: e.pos.z });
    }
  }

  private cleared(pk: Pickup) {
    if (pk.drop === undefined) return false;
    if (pk.drop >= 0) return !this.busy.has(pk.drop) && !this.busyNear.some(e => Math.hypot(e.x - pk.x, e.z - pk.z) < 6);
    return !this.busyNear.some(e => Math.hypot(e.x - pk.x, e.z - pk.z) < 14);
  }

  updatePickups(dt: number) {
    const p = this.g.p;
    const run = this.g.run!;
    this.updateCleared(dt);
    for (let k = this.g.pickups.length - 1; k >= 0; k--) {
      const pk = this.g.pickups[k];
      pk.t += dt;
      // salle nettoyée : le butin file vers le joueur (à travers le décor)
      if (!pk.magnet && pk.t > 0.8 && this.cleared(pk) && this.wantsAuto(pk)) {
        pk.magnet = true;
        pk.vel = undefined;
      }
      if (pk.magnet) {
        if (!this.wantsAuto(pk)) pk.magnet = false;
        else {
          const tx = p.pos.x - pk.x;
          const tz = p.pos.z - pk.z;
          const ty = p.pos.y + 0.9 - pk.y;
          const dd = Math.hypot(tx, tz, ty) || 1;
          const sp = Math.min(dd, (10 + pk.t * 6) * dt);
          pk.x += (tx / dd) * sp;
          pk.z += (tz / dd) * sp;
          pk.y += (ty / dd) * sp;
          pk.t += dt;
        }
      }
      if (pk.vel) {
        pk.vel.y -= 14 * dt;
        pk.x += pk.vel.x * dt;
        pk.z += pk.vel.z * dt;
        pk.y += pk.vel.y * dt;
        if (pk.y < 0.3) {
          pk.y = 0.3;
          pk.vel.multiplyScalar(0.4);
          pk.vel.y = Math.abs(pk.vel.y) * 0.3;
          if (pk.vel.lengthSq() < 0.05) pk.vel = undefined;
        }
        const c = { x: pk.x, z: pk.z };
        collideCircle(this.g.level!, c, 0.2);
        pk.x = c.x;
        pk.z = c.z;
      }
      const dx = p.pos.x - pk.x;
      const dz = p.pos.z - pk.z;
      const d = Math.hypot(dx, dz);
      // aimant à noyaux
      if ((pk.kind === 'core' || pk.kind === 'cores') && d < 5 && pk.t > 0.4) {
        const pull = (1 - d / 5) * 18 * dt + 4 * dt;
        pk.x += (dx / (d || 1)) * Math.min(d, pull);
        pk.z += (dz / (d || 1)) * Math.min(d, pull);
        pk.y += (1 - pk.y) * dt * 4;
      }
      pk.mesh.position.set(pk.x, pk.y + Math.sin(pk.t * 2.5) * 0.1, pk.z);
      pk.mesh.rotation.y += dt * 2;
      if (pk.kind === 'artifact') {
        const gem = pk.mesh.getObjectByName('gem');
        if (gem) gem.rotation.x += dt;
      }
      const reach = pk.kind === 'artifact' ? 1.4 : 1.1;
      if (d < reach && Math.abs(p.pos.y + 0.8 - pk.y) < 2) {
        if (pk.kind === 'health') {
          if (p.hp >= this.g.stats.maxHp) continue;
          this.g.combat.heal(this.g.stats.maxHp * 0.3, true);
          audio.play('pickup');
        } else if (pk.kind === 'artifact') {
          this.collectArtifact();
          this.g.coop.onArtifactTaken(pk.x, pk.z);
        } else if (pk.kind === 'data') {
          this.g.ev.onDataPicked();
        } else if (pk.kind === 'weapon') {
          // ramassage automatique seulement si l'emplacement est libre
          if (!this.g.arsenal.secondary) this.takeWeapon(pk);
          continue;
        } else if (pk.kind === 'ammo') {
          if (!this.g.arsenal.addAmmo(1)) continue;
          audio.play('reload');
          this.g.hud.notify(tr('+1 chargeur de réserve'), '#ffd400', 1.5);
        } else if (pk.kind === 'grenade') {
          if (this.g.arsenal.grenades >= this.g.arsenal.maxGrenades) continue;
          this.g.arsenal.grenades++;
          audio.play('pickup');
        } else {
          const v = Math.max(1, Math.round(pk.value * (pk.kind === 'cores' ? this.g.stats.coreGain : 1)));
          run.stats.cores += v;
          this.g.floorCores += v;
          audio.play('core');
        }
        this.g.scene.remove(pk.mesh);
        this.g.pickups.splice(k, 1);
      }
    }
  }
}
