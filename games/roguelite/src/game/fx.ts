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

  /** Densité (option graphique) : multiplie le nombre de particules émises. */
  density = 1;

  emit(x: number, y: number, z: number, count: number, color: THREE.Color, speed: number, life: number, size: number, gravity = 6, spread = 1, dir?: THREE.Vector3) {
    if (this.density !== 1 && count > 0) count = Math.max(1, Math.round(count * this.density));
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

/** Débris physiques (morts d'ennemis) : un seul InstancedMesh, couleurs par instance. */
const MAX_D = 220;
export class Debris {
  mesh: THREE.InstancedMesh;
  private pos = new Float32Array(MAX_D * 3);
  private vel = new Float32Array(MAX_D * 3);
  private rot = new Float32Array(MAX_D * 3);
  private spin = new Float32Array(MAX_D * 3);
  private size = new Float32Array(MAX_D);
  private life = new Float32Array(MAX_D);
  private cursor = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    const geo = new THREE.TetrahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0.4, flatShading: true });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX_D);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < MAX_D; k++) {
      this.mesh.setMatrixAt(k, zero);
      this.mesh.setColorAt(k, new THREE.Color(0xffffff));
    }
    scene.add(this.mesh);
  }

  spawn(at: THREE.Vector3, colors: THREE.Color[], count: number, speed: number, size: number) {
    for (let n = 0; n < count; n++) {
      const k = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_D;
      this.pos[k * 3] = at.x + (Math.random() - 0.5) * size * 3;
      this.pos[k * 3 + 1] = at.y + (Math.random() - 0.5) * size * 3;
      this.pos[k * 3 + 2] = at.z + (Math.random() - 0.5) * size * 3;
      const a = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.8;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.vel[k * 3] = Math.cos(a) * sp;
      this.vel[k * 3 + 1] = up * sp;
      this.vel[k * 3 + 2] = Math.sin(a) * sp;
      for (let j = 0; j < 3; j++) {
        this.rot[k * 3 + j] = Math.random() * 6;
        this.spin[k * 3 + j] = (Math.random() - 0.5) * 18;
      }
      this.size[k] = size * (0.5 + Math.random() * 0.9);
      this.life[k] = 2.2 + Math.random() * 0.8;
      this.mesh.setColorAt(k, colors[n % colors.length]);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number) {
    let any = false;
    for (let k = 0; k < MAX_D; k++) {
      if (this.life[k] <= 0) continue;
      any = true;
      this.life[k] -= dt;
      const i = k * 3;
      this.vel[i + 1] -= 18 * dt;
      this.pos[i] += this.vel[i] * dt;
      this.pos[i + 1] += this.vel[i + 1] * dt;
      this.pos[i + 2] += this.vel[i + 2] * dt;
      const sz = this.size[k];
      if (this.pos[i + 1] < sz * 0.5) {
        this.pos[i + 1] = sz * 0.5;
        this.vel[i + 1] *= -0.35;
        this.vel[i] *= 0.6;
        this.vel[i + 2] *= 0.6;
        for (let j = 0; j < 3; j++) this.spin[i + j] *= 0.6;
      }
      for (let j = 0; j < 3; j++) this.rot[i + j] += this.spin[i + j] * dt;
      const fade = Math.min(1, this.life[k] / 0.5);
      this.e.set(this.rot[i], this.rot[i + 1], this.rot[i + 2]);
      this.q.setFromEuler(this.e);
      this.s.setScalar(this.life[k] > 0 ? sz * fade : 0);
      this.p.set(this.pos[i], this.pos[i + 1], this.pos[i + 2]);
      this.m.compose(this.p, this.q, this.s);
      this.mesh.setMatrixAt(k, this.m);
    }
    if (any) this.mesh.instanceMatrix.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < MAX_D; k++) this.mesh.setMatrixAt(k, zero);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

/** Impacts persistants sur les murs : brûlure sombre au cœur incandescent qui refroidit. */
const MAX_DECALS = 70;
export class Decals {
  mesh: THREE.InstancedMesh;
  private heat = new Float32Array(MAX_DECALS);
  private cursor = 0;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private c = new THREE.Color();
  private hot = new THREE.Color(1.6, 0.7, 0.25);
  private cold = new THREE.Color(0.05, 0.05, 0.06);

  constructor(scene: THREE.Scene) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.35, 'rgba(200,200,200,0.85)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(cv);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.3), mat, MAX_DECALS);
    this.mesh.frustumCulled = false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < MAX_DECALS; k++) {
      this.mesh.setMatrixAt(k, zero);
      this.mesh.setColorAt(k, this.cold);
    }
    scene.add(this.mesh);
  }

  add(at: THREE.Vector3, normal: THREE.Vector3, scale = 1) {
    const k = this.cursor;
    this.cursor = (this.cursor + 1) % MAX_DECALS;
    this.q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    const p = at.clone().addScaledVector(normal, 0.015);
    const s = scale * (0.7 + Math.random() * 0.6);
    this.m.compose(p, this.q, new THREE.Vector3(s, s, s));
    this.mesh.setMatrixAt(k, this.m);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.heat[k] = 1;
  }

  update(dt: number) {
    let any = false;
    for (let k = 0; k < MAX_DECALS; k++) {
      if (this.heat[k] <= 0) continue;
      this.heat[k] = Math.max(0, this.heat[k] - dt * 1.2);
      this.c.copy(this.cold).lerp(this.hot, this.heat[k] * this.heat[k]);
      this.mesh.setColorAt(k, this.c);
      any = true;
    }
    if (any && this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  clear() {
    this.heat.fill(0);
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let k = 0; k < MAX_DECALS; k++) this.mesh.setMatrixAt(k, zero);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
