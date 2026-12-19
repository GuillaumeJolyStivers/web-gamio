// Caméra de poursuite : se place derrière la voiture avec un léger retard,
// suit en partie la direction du mouvement pendant une glisse, s'éloigne et
// élargit son champ avec la vitesse, et tremble lors des chocs.

import * as THREE from 'three';
import type { CarState } from '../sim/types';

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function dampAngle(current: number, target: number, rate: number, dt: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return current + d * (1 - Math.exp(-rate * dt));
}

export class ChaseCamera {
  portrait = false;
  private yaw = 0;
  private dist = 6.5;
  private fov = 62;
  private initialized = false;
  private shakeTime = 0;
  private readonly pos = new THREE.Vector3();
  private readonly look = new THREE.Vector3();

  constructor(private readonly camera: THREE.PerspectiveCamera) {}

  /** Recale immédiatement derrière la voiture (après une remise en piste). */
  snap(): void {
    this.initialized = false;
  }

  update(target: THREE.Vector3, heading: number, s: CarState, dt: number): void {
    const speed = Math.hypot(s.vx, s.vz);
    const vf = s.vx * Math.sin(s.heading) + s.vz * Math.cos(s.heading);
    // Direction visée : le cap, mélangé à la direction du mouvement en glisse.
    let desiredYaw = heading;
    if (speed > 4 && vf > 0) {
      const moveYaw = Math.atan2(s.vx, s.vz);
      let d = moveYaw - heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      desiredYaw = heading + d * 0.45;
    }
    if (!this.initialized) {
      this.yaw = desiredYaw;
      this.initialized = true;
      this.dist = 6.5;
    }
    this.yaw = dampAngle(this.yaw, desiredYaw, 4.2, dt);
    const kmh = speed * 3.6;
    this.dist = damp(this.dist, (this.portrait ? 9.2 : 6.2) + Math.min(kmh, 220) * 0.012, 3, dt);
    const height = (this.portrait ? 3.3 : 2.05) + Math.min(kmh, 220) * 0.002;

    const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw);
    this.pos.set(target.x - dx * this.dist, target.y + height, target.z - dz * this.dist);
    this.look.set(target.x + dx * 4, target.y + 0.9, target.z + dz * 4);

    // Secousse lors d'un choc (décroît avec l'impact de la simulation).
    this.shakeTime += dt;
    if (s.impact > 0.01) {
      const a = s.impact * 0.22;
      this.pos.x += Math.sin(this.shakeTime * 71) * a;
      this.pos.y += Math.sin(this.shakeTime * 53 + 1.3) * a;
    }

    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);

    const baseFov = this.portrait ? 74 : 60;
    this.fov = damp(this.fov, baseFov + Math.min(kmh, 240) * 0.075 + s.boost * 9, s.boost ? 5 : 3, dt);
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();
  }
}
