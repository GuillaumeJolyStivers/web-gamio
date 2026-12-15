import * as THREE from 'three';
import { glowSprite } from '../world/textures';
import { Cell, isSolid, worldToCell, type Level } from '../world/levelgen';

// Projectiles ennemis (pool de sprites lumineux).

export interface Projectile {
  sprite: THREE.Sprite;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  dmg: number;
  radius: number;
  life: number;
  homing: number;
  active: boolean;
  color: THREE.Color;
  owner: string;
}

export class Projectiles {
  list: Projectile[] = [];
  private tex: THREE.Texture;
  private idx = 0;

  constructor(scene: THREE.Scene) {
    this.tex = glowSprite('#ffffff');
    for (let k = 0; k < 160; k++) {
      const mat = new THREE.SpriteMaterial({ map: this.tex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      scene.add(sprite);
      this.list.push({ sprite, pos: sprite.position, vel: new THREE.Vector3(), dmg: 0, radius: 0.2, life: 0, homing: 0, active: false, color: new THREE.Color(), owner: '' });
    }
  }

  spawn(from: THREE.Vector3, dir: THREE.Vector3, speed: number, dmg: number, color: THREE.ColorRepresentation, size = 0.5, homing = 0, owner = '') {
    // cherche un emplacement libre
    let p: Projectile | null = null;
    for (let n = 0; n < this.list.length; n++) {
      const c = this.list[(this.idx + n) % this.list.length];
      if (!c.active) {
        p = c;
        this.idx = (this.idx + n + 1) % this.list.length;
        break;
      }
    }
    if (!p) return;
    p.active = true;
    p.pos.copy(from);
    p.vel.copy(dir).normalize().multiplyScalar(speed);
    p.dmg = dmg;
    p.radius = size * 0.4;
    p.life = 4;
    p.homing = homing;
    p.owner = owner;
    p.color.set(color);
    (p.sprite.material as THREE.SpriteMaterial).color.copy(p.color).multiplyScalar(1.6);
    p.sprite.scale.setScalar(size);
    p.sprite.visible = true;
  }

  update(dt: number, level: Level, target: THREE.Vector3, targetRadius: number, onHit: (p: Projectile) => void, onWall: (p: Projectile) => void) {
    const tmp = new THREE.Vector3();
    for (const p of this.list) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.homing > 0) {
        tmp.subVectors(target, p.pos).normalize().multiplyScalar(p.vel.length());
        p.vel.lerp(tmp, Math.min(1, p.homing * dt));
      }
      p.pos.addScaledVector(p.vel, dt);
      const { i, j } = worldToCell(p.pos.x, p.pos.z);
      // Puits : au-dessus du vide central, rien n'arrête le projectile (il tombe dans le puits)
      const overVoid = level.cells[j * level.w + i] === Cell.Void && i >= 0 && j >= 0 && i < level.w && j < level.h;
      const hitWall = overVoid ? p.pos.y < -40 || p.pos.y > 12 : p.pos.y < 0 || p.pos.y > 12 || (isSolid(level, i, j) && (p.pos.y < 1.15 || level.cells[j * level.w + i] !== 3));
      if (p.life <= 0 || hitWall) {
        if (hitWall) onWall(p);
        this.kill(p);
        continue;
      }
      // collision avec le joueur (capsule simplifiée)
      const dy = Math.max(0, Math.abs(p.pos.y - (target.y - 0.7)) - 0.7);
      const dx = p.pos.x - target.x;
      const dz = p.pos.z - target.z;
      if (dx * dx + dz * dz + dy * dy < (targetRadius + p.radius) ** 2) {
        onHit(p);
        this.kill(p);
      }
    }
  }

  kill(p: Projectile) {
    p.active = false;
    p.sprite.visible = false;
  }

  clear() {
    for (const p of this.list) this.kill(p);
  }
}
