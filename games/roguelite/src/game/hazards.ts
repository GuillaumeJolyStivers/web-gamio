import * as THREE from 'three';
import type { Game } from './game';

// Dangers au sol télégraphiés : cercle d'alerte qui se remplit puis explose (mortiers,
// kamikazes, frappes de boss), flaques persistantes (acide) et ondes de choc des boss
// (anneau qui s'élargit au ras du sol : il faut sauter par-dessus).

interface Hazard {
  kind: 'blast' | 'pool' | 'wave';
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
const waveGeo = new THREE.CylinderGeometry(1, 1, 0.55, 56, 1, true);
waveGeo.translate(0, 0.275, 0);

export class Hazards {
  list: Hazard[] = [];

  constructor(private g: Game) {}

  private make(kind: Hazard['kind'], x: number, z: number, radius: number, delay: number, dmg: number, color: THREE.ColorRepresentation, source: string, hurtsEnemies: boolean) {
    const c = new THREE.Color(color);
    const ring = new THREE.Mesh(kind === 'wave' ? waveGeo : ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const fill = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: kind === 'pool' ? 0.35 : 0.15, blending: THREE.AdditiveBlending, depthWrite: false }));
    ring.position.set(x, 0.05, z);
    fill.position.set(x, 0.04, z);
    ring.scale.setScalar(radius);
    fill.scale.setScalar(kind === 'pool' ? radius : 0.01);
    if (kind === 'wave') {
      ring.scale.setScalar(0.6);
      fill.visible = false; // l'onde n'est qu'un muret lumineux : l'intérieur reste sûr
    }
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

  /** Onde de choc : anneau qui part de (x, z) à `speed` m/s jusqu'à `maxR` ; touche au sol, se saute. */
  wave(x: number, z: number, maxR: number, speed: number, dmg: number, color: THREE.ColorRepresentation, source: string) {
    this.make('wave', x, z, maxR, speed, dmg, color, source, false);
  }

  update(dt: number) {
    const g = this.g;
    const p = g.p.pos;
    for (let k = this.list.length - 1; k >= 0; k--) {
      const h = this.list[k];
      h.t += dt;
      const inside = Math.hypot(p.x - h.x, p.z - h.z) < h.radius && p.y < 1.5;
      if (h.kind === 'wave') {
        const r = 0.6 + h.t * h.delay;
        h.ring.scale.set(r, 1, r);
        h.fill.scale.setScalar(r);
        (h.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 * Math.min(1, (h.radius - r) / 4 + 0.2);
        const d = Math.hypot(p.x - h.x, p.z - h.z);
        if (!h.tick && Math.abs(d - r) < 0.85 && p.y < 0.55) {
          h.tick = 1;
          g.combat.damagePlayer(h.dmg, new THREE.Vector3(h.x, 0.5, h.z), h.source);
        }
        if (r >= h.radius) this.remove(k);
      } else if (h.kind === 'blast') {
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
