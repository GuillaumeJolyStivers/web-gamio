// Effets visuels liés à la conduite, calculés côté rendu à partir de l'état de
// la simulation (ils n'influencent jamais la simulation) :
// fumée de pneus, étincelles, traces de gomme au sol, flammes de nitro.

import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Particules : un seul nuage de points par effet, avec taille et opacité par
// particule (shader). Réserve fixe, aucune allocation pendant le jeu.

interface Particle {
  life: number;
  maxLife: number;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  size: number;
  grow: number;
  /** Sol sur lequel la particule rebondit. */
  floor: number;
}

const particleVertex = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  uniform float uScale;
  void main() {
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uScale / -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;

const particleFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uSoft;
  varying float vAlpha;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float d = length(p) * 2.0;
    float a = smoothstep(1.0, uSoft, d) * vAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColor, a);
  }`;

export class ParticleSystem {
  readonly points: THREE.Points;
  private readonly pool: Particle[] = [];
  private readonly pos: Float32Array;
  private readonly size: Float32Array;
  private readonly alpha: Float32Array;
  private cursor = 0;
  private readonly material: THREE.ShaderMaterial;

  constructor(count: number, color: THREE.Color, additive: boolean, soft: number, private readonly drag: number, private readonly gravity: number) {
    this.pos = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.alpha = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.pool.push({ life: 0, maxLife: 1, x: 0, y: -100, z: 0, vx: 0, vy: 0, vz: 0, size: 1, grow: 0, floor: 0 });
      this.pos[i * 3 + 1] = -100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color }, uScale: { value: 400 }, uSoft: { value: soft } },
      vertexShader: particleVertex,
      fragmentShader: particleFragment,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 4;
  }

  /** Échelle des points en fonction de la hauteur de l'écran (pixels). */
  setViewportHeight(h: number): void {
    this.material.uniforms.uScale.value = h * 0.9;
  }

  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, grow: number, life: number, floor = 0): void {
    const p = this.pool[this.cursor];
    p.floor = floor;
    this.cursor = (this.cursor + 1) % this.pool.length;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.size = size; p.grow = grow;
    p.life = life; p.maxLife = life;
  }

  update(dt: number, maxAlpha: number): void {
    const k = Math.exp(-this.drag * dt);
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (p.life <= 0) {
        this.alpha[i] = 0;
        continue;
      }
      p.life -= dt;
      p.vx *= k; p.vy = p.vy * k - this.gravity * dt; p.vz *= k;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.floor + 0.02 && this.gravity > 0) { p.y = p.floor + 0.02; p.vy *= -0.3; }
      p.size += p.grow * dt;
      const t = Math.max(0, p.life / p.maxLife);
      this.pos[i * 3] = p.x;
      this.pos[i * 3 + 1] = p.y;
      this.pos[i * 3 + 2] = p.z;
      this.size[i] = p.size;
      // Apparition rapide puis fondu.
      this.alpha[i] = maxAlpha * Math.min(1, (1 - t) * 8) * t;
    }
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aSize.needsUpdate = true;
    g.attributes.aAlpha.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Traces de gomme : segments plats posés au sol, en anneau (les plus anciens
// sont réutilisés). Une InstancedMesh pour toutes les roues.

export class SkidMarks {
  readonly mesh: THREE.InstancedMesh;
  private cursor = 0;
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3();
  private readonly p = new THREE.Vector3();
  private readonly yAxis = new THREE.Vector3(0, 1, 0);

  constructor(private readonly count = 1600) {
    const g = new THREE.PlaneGeometry(1, 1);
    g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x050505, transparent: true, opacity: 0.55, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.mesh = new THREE.InstancedMesh(g, mat, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.m.makeScale(0, 0, 0);
    for (let i = 0; i < count; i++) this.mesh.setMatrixAt(i, this.m);
  }

  /** Ajoute un segment de trace entre deux points au sol. */
  add(ax: number, az: number, bx: number, bz: number, width: number, y = 0): void {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.02 || len > 4) return;
    this.q.setFromAxisAngle(this.yAxis, Math.atan2(dx, dz));
    this.p.set((ax + bx) / 2, y + 0.03, (az + bz) / 2);
    this.s.set(width, 1, len + 0.02);
    this.m.compose(this.p, this.q, this.s);
    this.mesh.setMatrixAt(this.cursor, this.m);
    this.cursor = (this.cursor + 1) % this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Flammes de nitro : deux cônes additifs à la sortie des échappements.

export function createNitroFlames(positions: THREE.Vector3[]): { group: THREE.Group; set: (power: number, time: number) => void } {
  const group = new THREE.Group();
  const outer = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.2, 0.55, 2.2), transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const inner = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.5, 1.3, 1.6), transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const cone = new THREE.ConeGeometry(0.07, 0.7, 12, 1, true);
  cone.rotateX(-Math.PI / 2); // pointe vers l'arrière (-z)
  cone.translate(0, 0, -0.35);
  const flames: THREE.Mesh[] = [];
  for (const p of positions) {
    const o = new THREE.Mesh(cone, outer);
    o.position.copy(p);
    const i = new THREE.Mesh(cone, inner);
    i.position.copy(p);
    i.scale.set(0.5, 0.5, 0.55);
    group.add(o, i);
    flames.push(o, i);
  }
  group.visible = false;
  return {
    group,
    set(power: number, time: number) {
      group.visible = power > 0.02;
      if (!group.visible) return;
      flames.forEach((f, k) => {
        const flick = 0.75 + 0.25 * Math.sin(time * 61 + k * 1.7) * Math.sin(time * 37 + k);
        const base = k % 2 === 0 ? 1 : 0.55;
        f.scale.set(base * (0.8 + power * 0.4), base * (0.8 + power * 0.4), base * power * flick * 1.4);
      });
    },
  };
}
