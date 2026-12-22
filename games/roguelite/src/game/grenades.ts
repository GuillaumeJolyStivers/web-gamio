import * as THREE from 'three';
import type { Game } from './game';
import { CELL, CRATE_HEIGHT, Cell, cellAt, ceilingAt } from '../world/levelgen';
import { hasResearch } from '../data/labo';

// Projectiles du joueur : grenades à main (rebondissent, minuterie) et obus du
// lance-grenades (explosent à l'impact).

interface Shell {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  dmg: number;
  radius: number;
  contact: boolean; // explose au premier contact
  color: THREE.Color;
}

export class Grenades {
  list: Shell[] = [];
  private geo = new THREE.IcosahedronGeometry(0.13, 0);

  constructor(private g: Game) {}

  throw(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, radius: number, fuse: number, contact: boolean, color: THREE.ColorRepresentation) {
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(this.geo, mat);
    mesh.position.copy(from);
    this.g.scene.add(mesh);
    const vel = dir.clone().multiplyScalar(speed);
    if (!contact) vel.y += 3.5; // lancer en cloche
    this.list.push({ mesh, pos: mesh.position, vel, fuse, dmg, radius, contact, color: new THREE.Color(color) });
  }

  update(dt: number) {
    const lvl = this.g.level!;
    for (let k = this.list.length - 1; k >= 0; k--) {
      const s = this.list[k];
      s.fuse -= dt;
      s.vel.y -= (s.contact ? 6 : 20) * this.g.gravityMul * dt;
      let hit = false;
      // déplacement axe par axe pour rebondir proprement sur la grille
      for (const ax of ['x', 'z'] as const) {
        const before = s.pos[ax];
        s.pos[ax] += s.vel[ax] * dt;
        const c = cellAt(lvl, Math.floor(s.pos.x / CELL), Math.floor(s.pos.z / CELL));
        if (c !== Cell.Floor && c !== Cell.Void && !(c === Cell.Crate && s.pos.y > CRATE_HEIGHT)) {
          s.pos[ax] = before;
          s.vel[ax] *= -0.45;
          hit = true;
        }
      }
      s.pos.y += s.vel.y * dt;
      const overVoid = cellAt(lvl, Math.floor(s.pos.x / CELL), Math.floor(s.pos.z / CELL)) === Cell.Void;
      if (s.pos.y < 0.13 && !overVoid) {
        s.pos.y = 0.13;
        s.vel.y *= -0.4;
        s.vel.x *= 0.7;
        s.vel.z *= 0.7;
        hit = true;
      } else if (s.pos.y > (this.g.zone.ceiling ? ceilingAt(lvl, this.g.zone.wallHeight, s.pos.x, s.pos.z) : 99) - 0.1) {
        const ceiling = this.g.zone.ceiling ? ceilingAt(lvl, this.g.zone.wallHeight, s.pos.x, s.pos.z) : 99;
        s.pos.y = ceiling - 0.1;
        s.vel.y *= -0.3;
        hit = true;
      }
      s.mesh.rotation.x += dt * 8;
      s.mesh.rotation.z += dt * 6;
      // traînée lumineuse
      if (Math.random() < 0.6) this.g.particles.emit(s.pos.x, s.pos.y, s.pos.z, 1, s.color, 0.3, 0.25, 0.12, 0);
      // contact avec un ennemi
      let touch = false;
      for (const e of this.g.enemies) {
        if (e.dead) continue;
        const c = e.bodyCenter(new THREE.Vector3());
        if (c.distanceTo(s.pos) < e.bodyR + 0.25) {
          touch = true;
          break;
        }
      }
      if (touch || s.fuse <= 0 || (s.contact && hit)) {
        this.g.combat.explosion(s.pos.clone(), s.radius, s.dmg, s.color, true);
        // Puits : grenade de contre-signal (laboratoire) : étourdit les Lus et les soustrait à l'onde
        if (this.g.signal.active && hasResearch(this.g.meta, 'contre')) {
          for (const e of this.g.enemies) {
            if (e.dead || e.kind === 'boss' || e.pos.distanceTo(s.pos) > s.radius * 1.4 + e.bodyR) continue;
            e.stagger = Math.max(e.stagger, 2.5);
            e.counterT = 12;
          }
          this.g.particles.emit(s.pos.x, s.pos.y + 0.5, s.pos.z, 50, new THREE.Color('#e8dcff'), 12, 0.6, 0.25, 0);
        }
        this.g.decals.add(new THREE.Vector3(s.pos.x, 0.02, s.pos.z), new THREE.Vector3(0, 1, 0), 4);
        this.g.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.list.splice(k, 1);
      }
    }
  }

  clear() {
    for (const s of this.list) {
      this.g.scene.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    }
    this.list = [];
  }
}
