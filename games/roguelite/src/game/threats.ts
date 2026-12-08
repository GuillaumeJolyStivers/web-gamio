import * as THREE from 'three';
import type { Enemy } from './enemies';

// Lisibilité des menaces : flèches vers les ennemis hors écran, lasers de visée pendant
// la charge d'un tir, zone d'impact de la charge du boss.

const MAX_LASERS = 16;
const MAX_ARROWS = 8;

export class Threats {
  private lasers: THREE.LineSegments;
  private laserPos = new Float32Array(MAX_LASERS * 6);
  private laserCol = new Float32Array(MAX_LASERS * 6);
  private arrows: HTMLDivElement[] = [];
  private ring: THREE.Mesh;
  private v = new THREE.Vector3();
  private m = new THREE.Vector3();
  enabled = true;

  constructor(scene: THREE.Scene, root: HTMLElement) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.laserPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.laserCol, 3).setUsage(THREE.DynamicDrawUsage));
    this.lasers = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.lasers.frustumCulled = false;
    scene.add(this.lasers);
    const box = document.createElement('div');
    box.id = 'threats';
    root.appendChild(box);
    for (let k = 0; k < MAX_ARROWS; k++) {
      const a = document.createElement('div');
      a.className = 'threat';
      box.appendChild(a);
      this.arrows.push(a);
    }
    const rg = new THREE.RingGeometry(4.6, 5, 40);
    rg.rotateX(-Math.PI / 2);
    this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xff2244, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.ring.visible = false;
    scene.add(this.ring);
  }

  update(enemies: Enemy[], camera: THREE.Camera, eye: THREE.Vector3, time: number) {
    let nl = 0;
    let na = 0;
    this.ring.visible = false;
    for (const e of enemies) {
      if (e.dead || !e.active) continue;
      const dist = e.pos.distanceTo(eye);
      // laser de visée : l'ennemi charge son tir et voit le joueur
      const ranged = e.kind !== 'rusher';
      const ranged2 = ranged && e.kind !== 'kamikaze' && e.kind !== 'shielder' && e.kind !== 'summoner';
      const charging = ranged2 && e.hasLos && e.attackT < e.aimWindow && dist < e.def.range && e.burst === 0;
      if (this.enabled && charging && nl < MAX_LASERS) {
        e.model.muzzle.getWorldPosition(this.m);
        const k = nl * 6;
        this.laserPos[k] = this.m.x;
        this.laserPos[k + 1] = this.m.y;
        this.laserPos[k + 2] = this.m.z;
        this.laserPos[k + 3] = eye.x;
        this.laserPos[k + 4] = eye.y - 0.35;
        this.laserPos[k + 5] = eye.z;
        const f = 1 - Math.max(0, e.attackT) / e.aimWindow;
        const flick = 0.5 + 0.5 * Math.sin(time * 40);
        const c = e.shotColor;
        for (let j = 0; j < 2; j++) {
          const it = (0.6 + f * flick) * 1.6;
          this.laserCol[k + j * 3] = Math.min(1, c.r * it + 0.2);
          this.laserCol[k + j * 3 + 1] = c.g * it * 0.5;
          this.laserCol[k + j * 3 + 2] = c.b * it * 0.5;
        }
        nl++;
      }
      // zone d'impact de la charge du boss
      if (e.kind === 'boss' && e.chargeT > 0) {
        this.ring.visible = true;
        this.ring.position.set(e.pos.x, 0.06, e.pos.z);
        (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.3 * Math.sin(time * 25);
      }
      // flèches hors écran
      if (na < MAX_ARROWS && dist < 24 && (e.hasLos || dist < 8)) {
        e.bodyCenter(this.v);
        this.v.project(camera);
        const behind = this.v.z > 1;
        const off = behind || Math.abs(this.v.x) > 0.92 || Math.abs(this.v.y) > 0.92;
        if (off) {
          let x = this.v.x;
          let y = this.v.y;
          if (behind) {
            x = -x;
            y = -y;
          }
          const ang = Math.atan2(x, y);
          const a = this.arrows[na++];
          a.style.display = 'block';
          a.style.transform = `translate(-50%, -50%) rotate(${ang}rad) translateY(-${110 + Math.min(40, dist * 2)}px)`;
          a.style.opacity = String(Math.min(1, 0.35 + (24 - dist) / 20) * (charging ? 1 : 0.7));
          a.classList.toggle('hot', charging || e.kind === 'boss');
        }
      }
    }
    for (let k = nl; k < MAX_LASERS; k++) this.laserPos.fill(0, k * 6, k * 6 + 6);
    this.lasers.geometry.attributes.position.needsUpdate = true;
    this.lasers.geometry.attributes.color.needsUpdate = true;
    this.lasers.geometry.setDrawRange(0, nl * 2);
    for (let k = na; k < MAX_ARROWS; k++) this.arrows[k].style.display = 'none';
  }

  clear() {
    this.lasers.geometry.setDrawRange(0, 0);
    this.ring.visible = false;
    for (const a of this.arrows) a.style.display = 'none';
  }
}
