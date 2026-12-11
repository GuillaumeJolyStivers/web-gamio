import * as THREE from 'three';
import { buildAvatar, replicaSerial, type AvatarModel } from '../game/avatar';
import type { Outfit } from '../data/outfits';
import type { ClassId } from '../data/classes';

// Aperçu 3D du vestiaire : l'opérateur tourne lentement sur un socle ; on peut le faire
// pivoter en glissant. Un rendu WebGL dédié, détruit en quittant l'écran.

export class WardrobePreview {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  private avatar: AvatarModel | null = null;
  yaw = 0.5;
  spin = 0.35;
  private raf = 0;
  private drag: number | null = null;
  private t = 0;
  private last = performance.now();

  constructor(private canvas: HTMLCanvasElement) {
    // accès de test (captures avant/après) : figer l'angle de l'aperçu
    Object.assign(window as object, { __wardPreview: this });
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.add(new THREE.HemisphereLight(0xbcd4ff, 0x10141c, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2, 4, 3);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x25d8ff, 2);
    rim.position.set(-3, 2, -3);
    this.scene.add(rim);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.08, 24), new THREE.MeshStandardMaterial({ color: 0x1a2130, metalness: 0.6, roughness: 0.4 }));
    base.position.y = -0.04;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.015, 4, 40), new THREE.MeshBasicMaterial({ color: 0x25d8ff }));
    ring.rotation.x = Math.PI / 2;
    this.scene.add(base, ring);
    this.camera.position.set(0, 1.25, 4.3);
    this.camera.lookAt(0, 0.98, 0);
    canvas.addEventListener('pointerdown', this.onDown);
    window.addEventListener('pointermove', this.onMove);
    window.addEventListener('pointerup', this.onUp);
    this.loop();
  }

  private onDown = (e: PointerEvent) => {
    this.drag = e.clientX;
    this.spin = 0;
  };
  private onMove = (e: PointerEvent) => {
    if (this.drag === null) return;
    this.yaw += (e.clientX - this.drag) * 0.012;
    this.drag = e.clientX;
  };
  private onUp = () => {
    if (this.drag !== null) this.spin = 0.35;
    this.drag = null;
  };

  set(outfit: Outfit, classColor: string, cls?: ClassId, serial = replicaSerial(((window as unknown as { __game?: { meta: { runs: number } } }).__game?.meta.runs ?? 0) + 1)) {
    if (this.avatar) {
      this.scene.remove(this.avatar.root);
      this.avatar.dispose();
    }
    this.avatar = buildAvatar(outfit, classColor, cls, { serial });
    this.scene.add(this.avatar.root);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;
    this.yaw += this.spin * dt;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w && h && (this.canvas.width !== Math.round(w * this.renderer.getPixelRatio()) || this.canvas.height !== Math.round(h * this.renderer.getPixelRatio()))) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    if (this.avatar) {
      this.avatar.root.rotation.y = this.yaw;
      // au repos : respiration, regard qui balaie, arme basse
      this.avatar.animate(dt);
    }
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.avatar?.dispose();
    this.scene.traverse(o => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose?.();
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
