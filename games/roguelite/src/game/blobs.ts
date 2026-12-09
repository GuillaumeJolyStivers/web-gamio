import * as THREE from 'three';
import type { Enemy } from './enemies';
import type { Level } from '../world/levelgen';
import { groundHeight } from '../world/physics';

// Ombres de contact : une tache sombre et douce sous chaque ennemi vivant. Elle ancre les
// silhouettes au sol (sans ombres dynamiques coûteuses) et rétrécit avec l'altitude des volants.

const MAX = 128;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
const tmpP = new THREE.Vector3();
const tmpS = new THREE.Vector3();

function blobTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export class ContactShadows {
  mesh: THREE.InstancedMesh;

  constructor(scene: THREE.Scene) {
    const tex = blobTexture();
    const mat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: tex, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, MAX);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }

  update(enemies: Enemy[], level: Level | null) {
    if (!level) {
      this.mesh.count = 0;
      return;
    }
    let n = 0;
    for (const e of enemies) {
      if (n >= MAX) break;
      if (e.dead || e.hidden || !e.model.root.visible) continue;
      const gh = groundHeight(level, e.pos.x, e.pos.z, 0.1);
      const h = Math.max(0, e.model.root.position.y - gh);
      // plus l'ennemi est haut, plus l'ombre est petite (elle disparaît vers 7 m)
      const k = Math.max(0, 1 - h / 7);
      if (k <= 0.05) continue;
      const r = e.bodyR * 2.6 * (0.55 + 0.45 * k);
      tmpP.set(e.pos.x, gh + 0.025, e.pos.z);
      this.mesh.setMatrixAt(n++, tmpM.compose(tmpP, tmpQ, tmpS.set(r, r, r)));
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
