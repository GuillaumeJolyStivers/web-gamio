import * as THREE from 'three';
import { ViewModel } from '../game/viewmodel';
import type { WeaponDef } from '../data/classes';

// Aperçu 3D de l'armurerie (v3.1) : l'arme de classe montée avec ses pièces tourne lentement sur
// elle-même, de profil ; on la fait pivoter en glissant. Rendu WebGL dédié, détruit en quittant l'écran.

export class ArmoryPreview {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
  private vm: ViewModel | null = null;
  private holder = new THREE.Group();
  yaw = -Math.PI / 2 + 0.35;
  spin = 0.3;
  private raf = 0;
  private drag: number | null = null;
  private last = performance.now();

  constructor(private canvas: HTMLCanvasElement) {
    Object.assign(window as object, { __armPreview: this });
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.add(new THREE.HemisphereLight(0xbcd4ff, 0x10141c, 1.8));
    const key = new THREE.DirectionalLight(0xffffff, 2.6);
    key.position.set(2, 3, 3);
    const rim = new THREE.DirectionalLight(0x25d8ff, 1.8);
    rim.position.set(-3, 1.5, -2);
    this.scene.add(key, rim, this.holder);
    this.camera.position.set(0, 0.1, 1.2);
    this.camera.lookAt(0, 0, 0);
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
    if (this.drag !== null) this.spin = 0.3;
    this.drag = null;
  };

  /** Affiche l'arme montée (recentrée et mise à l'échelle du cadre). */
  set(w: WeaponDef, color: string) {
    if (this.vm) {
      this.holder.remove(this.vm.root);
      this.vm.dispose();
    }
    this.vm = new ViewModel(w, color);
    const root = this.vm.asPickup(1);
    // recentrage : la boîte englobante au centre, la longueur ramenée à ~1 unité
    // seules les pièces visibles comptent (lueur de bouche, pièces d'origine masquées… exclues)
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    root.traverseVisible(o => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      m.geometry.computeBoundingBox();
      box.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld));
    });
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const k = 1 / Math.max(0.001, Math.max(size.x, size.y, size.z));
    root.scale.multiplyScalar(k);
    root.position.sub(c.multiplyScalar(k));
    this.holder.add(root);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.yaw += this.spin * dt;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w && h && (this.canvas.width !== Math.round(w * this.renderer.getPixelRatio()) || this.canvas.height !== Math.round(h * this.renderer.getPixelRatio()))) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    }
    this.holder.rotation.y = this.yaw;
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerup', this.onUp);
    this.vm?.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
