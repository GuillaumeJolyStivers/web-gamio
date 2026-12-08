import * as THREE from 'three';
import type { WeaponKind } from '../data/classes';
import { glowSprite } from '../world/textures';

// Arme en vue subjective : modèle procédural, recul, balancement, flash de bouche.

export class ViewModel {
  root = new THREE.Group();
  private gun = new THREE.Group();
  muzzle = new THREE.Object3D();
  private flash: THREE.Sprite;
  private flashT = 0;
  private recoil = 0;
  private reloadT = 0;
  private reloadMax = 1;
  private sprintK = 0;
  private castT = 0;
  private bobT = 0;
  private sway = new THREE.Vector2();
  private glow: THREE.MeshBasicMaterial;
  private coil: THREE.Object3D[] = [];
  private disposables: { dispose(): void }[] = [];

  constructor(kind: WeaponKind, color: string) {
    const body = new THREE.MeshStandardMaterial({ color: 0x5a6274, roughness: 0.45, metalness: 0.3, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x262b36, roughness: 0.6, metalness: 0.25, flatShading: true });
    this.glow = new THREE.MeshBasicMaterial({ color });
    this.disposables.push(body, dark, this.glow);
    const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
      this.disposables.push(g);
      const o = new THREE.Mesh(g, m);
      o.position.set(x, y, z);
      o.rotation.x = rx;
      this.gun.add(o);
      return o;
    };
    if (kind === 'rifle') {
      add(new THREE.BoxGeometry(0.09, 0.12, 0.55), body, 0, 0, -0.2);
      add(new THREE.BoxGeometry(0.06, 0.06, 0.35), dark, 0, 0.02, -0.6);
      add(new THREE.BoxGeometry(0.07, 0.16, 0.08), dark, 0, -0.12, -0.1);
      add(new THREE.BoxGeometry(0.06, 0.18, 0.07), dark, 0, -0.13, 0.08, -0.3);
      add(new THREE.BoxGeometry(0.02, 0.015, 0.36), this.glow, 0.046, 0.03, -0.25);
      add(new THREE.BoxGeometry(0.02, 0.015, 0.36), this.glow, -0.046, 0.03, -0.25);
      add(new THREE.BoxGeometry(0.04, 0.05, 0.12), dark, 0, 0.1, -0.05);
      this.muzzle.position.set(0, 0.02, -0.8);
    } else if (kind === 'rail') {
      add(new THREE.BoxGeometry(0.08, 0.1, 0.7), body, 0, 0, -0.3);
      add(new THREE.BoxGeometry(0.05, 0.05, 0.4), dark, 0, 0.06, -0.8);
      add(new THREE.BoxGeometry(0.05, 0.05, 0.4), dark, 0, -0.03, -0.8);
      add(new THREE.BoxGeometry(0.07, 0.17, 0.07), dark, 0, -0.13, 0.02, -0.3);
      for (let k = 0; k < 4; k++) {
        const r = add(new THREE.TorusGeometry(0.07, 0.015, 4, 10), this.glow, 0, 0.02, -0.45 - k * 0.1);
        this.coil.push(r);
      }
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), dark, 0, 0.12, -0.2, Math.PI / 2);
      this.muzzle.position.set(0, 0.02, -1.0);
    } else {
      add(new THREE.BoxGeometry(0.14, 0.14, 0.4), body, 0, 0, -0.15);
      add(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 8), dark, 0, 0, -0.45, Math.PI / 2);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        add(new THREE.BoxGeometry(0.018, 0.018, 0.28), this.glow, Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.64);
      }
      add(new THREE.SphereGeometry(0.035, 8, 6), this.glow, 0, 0.09, -0.1);
      add(new THREE.BoxGeometry(0.07, 0.17, 0.07), dark, 0, -0.14, 0.0, -0.3);
      this.muzzle.position.set(0, 0, -0.8);
    }
    this.gun.add(this.muzzle);
    const ft = glowSprite('#ffffff');
    const fm = new THREE.SpriteMaterial({ map: ft, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.disposables.push(ft, fm);
    this.flash = new THREE.Sprite(fm);
    this.flash.scale.setScalar(0.35);
    this.flash.visible = false;
    this.muzzle.add(this.flash);
    this.root.add(this.gun);
    this.root.position.set(0.2, -0.19, -0.34);
    this.root.scale.setScalar(0.62);
    this.root.traverse(o => {
      o.frustumCulled = false;
    });
  }

  fire(strength: number) {
    this.recoil = Math.min(1.5, this.recoil + strength);
    this.flashT = 0.05;
    this.flash.visible = true;
    this.flash.material.rotation = Math.random() * Math.PI;
    this.flash.scale.setScalar(0.18 + Math.random() * 0.12);
  }

  startReload(t: number) {
    this.reloadT = this.reloadMax = t;
  }

  cancelReload() {
    this.reloadT = 0;
  }

  /** Petit geste de lancement de capacité (l'arme plonge puis revient). */
  cast() {
    this.castT = 0.45;
  }

  update(dt: number, moveSpeed: number, look: { x: number; y: number }, ready: number, sprint = false) {
    this.sprintK += ((sprint ? 1 : 0) - this.sprintK) * Math.min(1, dt * 8);
    this.castT = Math.max(0, this.castT - dt);
    const cast = Math.sin((this.castT / 0.45) * Math.PI);
    this.recoil = Math.max(0, this.recoil - dt * 6 * (this.recoil + 0.3));
    if (this.flashT > 0) {
      this.flashT -= dt;
      if (this.flashT <= 0) this.flash.visible = false;
    }
    this.bobT += dt * (moveSpeed > 0.5 ? 9 : 2);
    const bobA = moveSpeed > 0.5 ? 0.012 * Math.min(1.5, moveSpeed / 6) : 0.003;
    this.sway.x += (-look.x * 0.0004 - this.sway.x) * Math.min(1, dt * 10);
    this.sway.y += (look.y * 0.0004 - this.sway.y) * Math.min(1, dt * 10);
    let reloadDip = 0;
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      const p = 1 - this.reloadT / this.reloadMax;
      reloadDip = Math.sin(p * Math.PI);
    }
    this.gun.position.set(
      Math.sin(this.bobT) * bobA * (1 + this.sprintK) + this.sway.x - this.sprintK * 0.06,
      Math.abs(Math.cos(this.bobT)) * bobA - reloadDip * 0.18 + this.sway.y - this.sprintK * 0.08 - cast * 0.22,
      this.recoil * 0.09 + this.sprintK * 0.04,
    );
    this.gun.rotation.set(this.recoil * 0.25 + reloadDip * 0.6 - this.sprintK * 0.35 + cast * 0.5, this.sprintK * 0.7, reloadDip * 0.4 + this.sprintK * 0.25);
    for (const c of this.coil) c.scale.setScalar(0.6 + 0.4 * ready);
  }

  setGlow(color: THREE.ColorRepresentation) {
    this.glow.color.set(color);
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
  }
}
