import * as THREE from 'three';
import { glowSprite } from '../world/textures';

// Effets visuels : particules (pool), traceurs, éclairs, flashs lumineux, nombres de dégâts.

const MAX_P = 2000;

export class Particles {
  points: THREE.Points;
  private pos = new Float32Array(MAX_P * 3);
  private vel = new Float32Array(MAX_P * 3);
  private col = new Float32Array(MAX_P * 3);
  private baseCol = new Float32Array(MAX_P * 3);
  private size = new Float32Array(MAX_P);
  private baseSize = new Float32Array(MAX_P);
  private life = new Float32Array(MAX_P);
  private maxLife = new Float32Array(MAX_P);
  private grav = new Float32Array(MAX_P);
  private cursor = 0;
  private geo: THREE.BufferGeometry;

  constructor(scene: THREE.Scene) {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: glowSprite('#ffffff') }, scale: { value: 400 } },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float scale;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * scale / max(0.1, -mv.z);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map;
        varying vec3 vColor;
        void main() {
          vec4 t = texture2D(map, gl_PointCoord);
          gl_FragColor = vec4(vColor * t.a * 1.6, t.a);
        }`,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  setScale(h: number) {
    (this.points.material as THREE.ShaderMaterial).uniforms.scale.value = h * 0.16;
  }

  emit(x: number, y: number, z: number, count: number, color: THREE.Color, speed: number, life: number, size: number, gravity = 6, spread = 1, dir?: THREE.Vector3) {
    for (let n = 0; n < count; n++) {
      const k = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_P;
      this.pos[k * 3] = x;
      this.pos[k * 3 + 1] = y;
      this.pos[k * 3 + 2] = z;
      let vx = (Math.random() - 0.5) * 2;
      let vy = (Math.random() - 0.5) * 2;
      let vz = (Math.random() - 0.5) * 2;
      const l = Math.hypot(vx, vy, vz) || 1;
      vx /= l; vy /= l; vz /= l;
      if (dir) {
        vx = dir.x + vx * spread;
        vy = dir.y + vy * spread;
        vz = dir.z + vz * spread;
      }
      const s = speed * (0.4 + Math.random() * 0.8);
      this.vel[k * 3] = vx * s;
      this.vel[k * 3 + 1] = vy * s;
      this.vel[k * 3 + 2] = vz * s;
      this.baseCol[k * 3] = color.r;
      this.baseCol[k * 3 + 1] = color.g;
      this.baseCol[k * 3 + 2] = color.b;
      this.baseSize[k] = size * (0.6 + Math.random() * 0.8);
      this.life[k] = this.maxLife[k] = life * (0.6 + Math.random() * 0.6);
      this.grav[k] = gravity;
    }
  }

  update(dt: number) {
    for (let k = 0; k < MAX_P; k++) {
      if (this.life[k] <= 0) {
        if (this.size[k] !== 0) this.size[k] = 0;
        continue;
      }
      this.life[k] -= dt;
      const t = Math.max(0, this.life[k] / this.maxLife[k]);
      this.vel[k * 3 + 1] -= this.grav[k] * dt;
      const drag = 1 - 2.5 * dt;
      this.vel[k * 3] *= drag;
      this.vel[k * 3 + 1] *= drag;
      this.vel[k * 3 + 2] *= drag;
      this.pos[k * 3] += this.vel[k * 3] * dt;
      this.pos[k * 3 + 1] += this.vel[k * 3 + 1] * dt;
      this.pos[k * 3 + 2] += this.vel[k * 3 + 2] * dt;
      if (this.pos[k * 3 + 1] < 0.02) {
        this.pos[k * 3 + 1] = 0.02;
        this.vel[k * 3 + 1] *= -0.4;
      }
      this.col[k * 3] = this.baseCol[k * 3] * t;
      this.col[k * 3 + 1] = this.baseCol[k * 3 + 1] * t;
      this.col[k * 3 + 2] = this.baseCol[k * 3 + 2] * t;
      this.size[k] = this.baseSize[k] * (0.4 + 0.6 * t);
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
    this.geo.attributes.size.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
  }
}

interface Beam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  width: number;
}

const UP = new THREE.Vector3(0, 1, 0);

export class Beams {
  private pool: Beam[] = [];
  private geo: THREE.CylinderGeometry;
  private idx = 0;

  constructor(private scene: THREE.Scene) {
    this.geo = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true);
    this.geo.translate(0, 0.5, 0);
    for (let k = 0; k < 90; k++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.pool.push({ mesh, mat, life: 0, maxLife: 1, width: 0.02 });
    }
  }

  line(a: THREE.Vector3, b: THREE.Vector3, color: THREE.ColorRepresentation, width: number, life: number) {
    const beam = this.pool[this.idx];
    this.idx = (this.idx + 1) % this.pool.length;
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 0.01) return;
    dir.divideScalar(len);
    beam.mesh.position.copy(a);
    beam.mesh.quaternion.setFromUnitVectors(UP, dir);
    beam.mesh.scale.set(width, len, width);
    beam.mat.color.set(color);
    beam.mat.opacity = 1;
    beam.mesh.visible = true;
    beam.life = beam.maxLife = life;
    beam.width = width;
  }

  /** Éclair en zigzag entre deux points */
  bolt(a: THREE.Vector3, b: THREE.Vector3, color: THREE.ColorRepresentation, segments = 5) {
    let prev = a.clone();
    const d = b.clone().sub(a);
    const len = d.length();
    for (let s = 1; s <= segments; s++) {
      const t = s / segments;
      const p = a.clone().addScaledVector(d, t);
      if (s < segments) {
        const j = len * 0.08;
        p.x += (Math.random() - 0.5) * j;
        p.y += (Math.random() - 0.5) * j;
        p.z += (Math.random() - 0.5) * j;
      }
      this.line(prev, p, color, 0.025, 0.09);
      prev = p;
    }
  }

  update(dt: number) {
    for (const b of this.pool) {
      if (!b.mesh.visible) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.visible = false;
        continue;
      }
      const t = b.life / b.maxLife;
      b.mat.opacity = t;
      b.mesh.scale.x = b.mesh.scale.z = b.width * (0.4 + 0.6 * t);
    }
  }

  clear() {
    for (const b of this.pool) b.mesh.visible = false;
  }

  dispose() {
    for (const b of this.pool) {
      this.scene.remove(b.mesh);
      b.mat.dispose();
    }
    this.geo.dispose();
  }
}

/** Lumières ponctuelles temporaires (explosions, impacts). */
export class FlashLights {
  private lights: { l: THREE.PointLight; life: number; max: number; peak: number }[] = [];
  private idx = 0;
  constructor(scene: THREE.Scene, n = 3) {
    for (let k = 0; k < n; k++) {
      const l = new THREE.PointLight(0xffffff, 0, 12, 2);
      scene.add(l);
      this.lights.push({ l, life: 0, max: 1, peak: 0 });
    }
  }
  scale = 1;
  flash(pos: THREE.Vector3, color: THREE.ColorRepresentation, intensity: number, range: number, life: number) {
    intensity *= this.scale;
    const f = this.lights[this.idx];
    this.idx = (this.idx + 1) % this.lights.length;
    f.l.position.copy(pos);
    f.l.color.set(color);
    f.l.distance = range;
    f.peak = intensity;
    f.life = f.max = life;
  }
  update(dt: number) {
    for (const f of this.lights) {
      if (f.life <= 0) {
        f.l.intensity = 0;
        continue;
      }
      f.life -= dt;
      f.l.intensity = f.peak * Math.max(0, f.life / f.max);
    }
  }
  clear() {
    for (const f of this.lights) {
      f.life = 0;
      f.l.intensity = 0;
    }
  }
}

/** Nombres de dégâts en DOM projetés depuis la 3D. */
export class DamageNumbers {
  private pool: { el: HTMLDivElement; pos: THREE.Vector3; life: number; vx: number }[] = [];
  private idx = 0;
  private v = new THREE.Vector3();
  constructor(root: HTMLElement) {
    for (let k = 0; k < 40; k++) {
      const el = document.createElement('div');
      el.className = 'dmgnum';
      root.appendChild(el);
      this.pool.push({ el, pos: new THREE.Vector3(), life: 0, vx: 0 });
    }
  }
  spawn(pos: THREE.Vector3, value: number, kind: 'normal' | 'crit' | 'head' | 'heal' | 'player') {
    const d = this.pool[this.idx];
    this.idx = (this.idx + 1) % this.pool.length;
    d.pos.copy(pos);
    d.life = 0.8;
    d.vx = (Math.random() - 0.5) * 1.2;
    d.el.textContent = kind === 'heal' ? `+${Math.round(value)}` : String(Math.round(value));
    d.el.className = `dmgnum ${kind}`;
  }
  update(dt: number, camera: THREE.Camera, w: number, h: number) {
    for (const d of this.pool) {
      if (d.life <= 0) {
        if (d.el.style.display !== 'none') d.el.style.display = 'none';
        continue;
      }
      d.life -= dt;
      d.pos.y += dt * 1.2;
      d.pos.x += d.vx * dt;
      this.v.copy(d.pos).project(camera);
      if (this.v.z > 1) {
        d.el.style.display = 'none';
        continue;
      }
      d.el.style.display = 'block';
      const x = (this.v.x * 0.5 + 0.5) * w;
      const y = (-this.v.y * 0.5 + 0.5) * h;
      const s = 0.8 + Math.min(0.4, d.life);
      d.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
      d.el.style.opacity = String(Math.min(1, d.life * 3));
    }
  }
  clear() {
    for (const d of this.pool) d.life = 0;
  }
}
