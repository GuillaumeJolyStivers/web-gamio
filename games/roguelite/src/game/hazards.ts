import * as THREE from 'three';
import type { Game } from './game';

// Dangers au sol télégraphiés : cercle d'alerte qui se remplit puis explose (mortiers,
// kamikazes, frappes de boss) et flaques persistantes (acide).

interface Hazard {
  kind: 'blast' | 'pool';
  x: number;
  z: number;
  radius: number;
  t: number; // temps écoulé
  delay: number; // blast : délai avant explosion ; pool : durée de vie
  dmg: number; // blast : dégâts ; pool : dégâts par seconde
  source: string;
  color: THREE.Color;
  ring: THREE.Mesh;
  fill: THREE.Mesh;
  hurtsEnemies: boolean;
  tick: number;
}

const ringGeo = new THREE.RingGeometry(0.92, 1, 40);
ringGeo.rotateX(-Math.PI / 2);
const discGeo = new THREE.CircleGeometry(1, 40);
discGeo.rotateX(-Math.PI / 2);

export class Hazards {
  list: Hazard[] = [];

  constructor(private g: Game) {}

  private make(kind: Hazard['kind'], x: number, z: number, radius: number, delay: number, dmg: number, color: THREE.ColorRepresentation, source: string, hurtsEnemies: boolean) {
    const c = new THREE.Color(color);
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    const fill = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: kind === 'pool' ? 0.35 : 0.15, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.set(x, 0.05, z);
    fill.position.set(x, 0.04, z);
    ring.scale.setScalar(radius);
    fill.scale.setScalar(kind === 'pool' ? radius : 0.01);
    this.g.scene.add(ring, fill);
    this.list.push({ kind, x, z, radius, t: 0, delay, dmg, source, color: c, ring, fill, hurtsEnemies, tick: 0 });
  }

  /** Cercle d'alerte : explose après `delay` secondes. */
  blast(x: number, z: number, radius: number, delay: number, dmg: number, color: THREE.ColorRepresentation, source: string, hurtsEnemies = false) {
    this.make('blast', x, z, radius, delay, dmg, color, source, hurtsEnemies);
  }

  /** Flaque persistante : `dps` dégâts par seconde pendant `duration` secondes. */
  pool(x: number, z: number, radius: number, duration: number, dps: number, color: THREE.ColorRepresentation, source: string) {
    this.make('pool', x, z, radius, duration, dps, color, source, false);
  }

  update(dt: number) {
    const g = this.g;
    const p = g.p.pos;
    for (let k = this.list.length - 1; k >= 0; k--) {
      const h = this.list[k];
      h.t += dt;
      const inside = Math.hypot(p.x - h.x, p.z - h.z) < h.radius && p.y < 1.5;
      if (h.kind === 'blast') {
        const f = Math.min(1, h.t / h.delay);
        h.fill.scale.setScalar(Math.max(0.01, h.radius * f));
        (h.ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.5 * Math.sin(h.t * (10 + f * 30));
        if (h.t >= h.delay) {
          const at = new THREE.Vector3(h.x, 0.6, h.z);
          g.combat.explosion(at, h.radius, h.hurtsEnemies ? h.dmg : 0, h.color, h.hurtsEnemies);
          if (inside) g.combat.damagePlayer(h.dmg, at, h.source);
          g.decals.add(new THREE.Vector3(h.x, 0.02, h.z), new THREE.Vector3(0, 1, 0), h.radius * 2);
          this.remove(k);
        }
      } else {
        const life = h.delay - h.t;
        (h.fill.material as THREE.MeshBasicMaterial).opacity = 0.3 * Math.min(1, life) + 0.05 * Math.sin(h.t * 4);
        if (inside) {
          h.tick += dt;
          if (h.tick >= 0.4) {
            h.tick = 0;
            g.combat.damagePlayer(h.dmg * 0.4, null, h.source);
          }
        }
        if (Math.random() < 0.2) g.particles.emit(h.x + (Math.random() - 0.5) * h.radius, 0.1, h.z + (Math.random() - 0.5) * h.radius, 1, h.color, 1, 0.6, 0.15, -2);
        if (life <= 0) this.remove(k);
      }
    }
  }

  private remove(k: number) {
    const h = this.list[k];
    this.g.scene.remove(h.ring, h.fill);
    (h.ring.material as THREE.Material).dispose();
    (h.fill.material as THREE.Material).dispose();
    this.list.splice(k, 1);
  }

  clear() {
    for (let k = this.list.length - 1; k >= 0; k--) this.remove(k);
  }
}
