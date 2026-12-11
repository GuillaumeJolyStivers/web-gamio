import * as THREE from 'three';
import type { Game } from './game';
import { buildAvatar, type AvatarModel } from './avatar';
import { DEFAULT_OUTFIT } from '../data/outfits';
import { ECHOES, type EchoDef } from '../data/echoes';
import { audio } from '../core/audio';
import { saveMeta } from '../core/save';

// Échos de la Dérive (v2.0) : la Dérive rejoue en hologrammes électriques les derniers instants
// qu'elle a lus dans ses hôtes. Au repos, un écho grésille à peine ; quand on s'approche, les
// silhouettes s'allument et le souvenir se rejoue (sous-titres non bloquants), puis l'écho
// s'éteint et rejoint le codex.

const HOLO_VERT = /* glsl */ `
varying vec3 vPos;
varying vec3 vN;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vPos = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const HOLO_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAlpha;
uniform vec3 uColor;
varying vec3 vPos;
varying vec3 vN;
void main() {
  // lignes de balayage, scintillement et liseré : un souvenir transmis par signaux électriques
  float scan = 0.55 + 0.45 * sin(vPos.y * 60.0 - uTime * 9.0);
  float flick = 0.75 + 0.25 * sin(uTime * 37.0 + vPos.y * 3.0) * sin(uTime * 11.0);
  vec3 v = normalize(cameraPosition - vPos);
  float rim = pow(1.0 - abs(dot(normalize(vN), v)), 2.0);
  float a = uAlpha * flick * (0.25 + 0.55 * scan + 0.8 * rim);
  gl_FragColor = vec4(uColor * (0.6 + rim), a);
}`;

/** Matériau d'hologramme (balayage, scintillement, liseré) ; animer `uniforms.uTime`. */
export function holoMaterial(color: string, alpha = 0.6) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: alpha }, uColor: { value: new THREE.Color(color) } },
    vertexShader: HOLO_VERT,
    fragmentShader: HOLO_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

const HOLO_FACE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uAlpha;
uniform vec3 uColor;
uniform vec3 uFwd;
uniform float uBack;
varying vec3 vPos;
varying vec3 vN;
void main() {
  // visage d'hologramme : plein de face (les traits restent lisibles), presque effacé à l'arrière
  vec3 n = normalize(vN);
  float front = smoothstep(-0.05, 0.6, dot(n, uFwd));
  float scan = 0.88 + 0.12 * sin(vPos.y * 60.0 - uTime * 9.0);
  float flick = 0.9 + 0.1 * sin(uTime * 37.0 + vPos.y * 3.0) * sin(uTime * 11.0);
  vec3 v = normalize(cameraPosition - vPos);
  float rim = pow(1.0 - abs(dot(n, v)), 2.0);
  float a = uAlpha * flick * scan * mix(uBack, 1.0, front);
  gl_FragColor = vec4(uColor * (0.8 + 0.5 * rim), a);
}`;

/**
 * Hologramme de visage : opacité qui dépend de l'orientation de la tête (`uniforms.uFwd`, direction
 * du regard en repère monde, à mettre à jour) ; `shade` assombrit les traits (sourcils, yeux, lèvres).
 */
export function holoFaceMaterial(color: string, shade = 1, back = 0.12, alpha = 0.92) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: alpha },
      uColor: { value: new THREE.Color(color).multiplyScalar(shade) },
      uFwd: { value: new THREE.Vector3(0, 0, 1) },
      uBack: { value: back },
    },
    vertexShader: HOLO_VERT,
    fragmentShader: HOLO_FACE_FRAG,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}

interface Placed {
  def: EchoDef;
  group: THREE.Group;
  figures: AvatarModel[];
  mat: THREE.ShaderMaterial;
  x: number;
  z: number;
  state: 'idle' | 'playing' | 'fading' | 'done';
  t: number;
  line: number;
}

export class Echoes {
  private list: Placed[] = [];
  private sub: HTMLDivElement;

  constructor(private g: Game) {
    this.sub = document.createElement('div');
    this.sub.id = 'echo-sub';
    document.body.appendChild(this.sub);
  }

  clear() {
    for (const e of this.list) this.dispose(e);
    this.list = [];
    this.sub.classList.remove('on');
  }

  private dispose(e: Placed) {
    this.g.scene.remove(e.group);
    for (const f of e.figures) f.dispose();
    e.mat.dispose();
  }

  /** Pose un écho dans le monde (position au sol, orientation des silhouettes). */
  spawn(id: string, x: number, z: number, ry = 0): boolean {
    const def = ECHOES.find(d => d.id === id);
    if (!def) return false;
    const mat = holoMaterial(def.color ?? '#7df9ff', 0.12);
    const group = new THREE.Group();
    const figures: AvatarModel[] = [];
    for (const f of def.figures) {
      const m = buildAvatar(DEFAULT_OUTFIT(), '#7df9ff');
      m.root.traverse(o => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) mesh.material = mat;
      });
      m.root.position.set(f.x, 0, f.z);
      m.root.rotation.y = f.ry ?? 0;
      m.root.scale.setScalar(f.scale ?? 1);
      // souvenir de l'équipage : sans arme, posture du moment rejoué
      m.pose(f.pose === 'kneel' ? 'kneel' : f.pose === 'fallen' ? 'fallen' : 'attention');
      group.add(m.root);
      figures.push(m);
    }
    group.position.set(x, 0, z);
    group.rotation.y = ry;
    this.g.scene.add(group);
    this.list.push({ def, group, figures, mat, x, z, state: 'idle', t: 0, line: -1 });
    return true;
  }

  update(dt: number) {
    const g = this.g;
    const p = g.p.pos;
    for (const e of this.list) {
      e.t += dt;
      e.mat.uniforms.uTime.value = g.time;
      const near = Math.hypot(p.x - e.x, p.z - e.z) < (e.def.radius ?? 3.5);
      if (e.state === 'idle') {
        e.mat.uniforms.uAlpha.value = 0.1 + 0.06 * Math.sin(g.time * 5 + e.x);
        if (near) {
          e.state = 'playing';
          e.t = 0;
          e.line = -1;
          audio.play('hint', 0.6);
        }
      } else if (e.state === 'playing') {
        e.mat.uniforms.uAlpha.value = Math.min(0.75, e.mat.uniforms.uAlpha.value + dt * 1.5);
        // gestes : balancement léger, bras qui se lèvent selon la réplique en cours
        e.figures.forEach((f, k) => {
          const a = Math.sin(g.time * 1.3 + k) * 0.05;
          f.body.rotation.y = a;
          for (const arm of f.arms) arm.rotation.x = -0.2 + Math.sin(g.time * 2 + k) * 0.15 * (e.line % 2 === k % 2 ? 2 : 1);
        });
        const lines = e.def.lines;
        const per = (l: { text: string }) => Math.min(6.5, 1.8 + l.text.length * 0.045);
        let acc = 0;
        let idx = lines.length;
        for (let k = 0; k < lines.length; k++) {
          acc += per(lines[k]);
          if (e.t < acc) {
            idx = k;
            break;
          }
        }
        if (idx !== e.line) {
          e.line = idx;
          if (idx < lines.length) {
            const l = lines[idx];
            this.sub.innerHTML = `<b>${l.who}</b><span>${l.text}</span>`;
            this.sub.classList.add('on');
          } else {
            this.sub.classList.remove('on');
            e.state = 'fading';
            e.t = 0;
            this.collect(e.def);
          }
        }
      } else if (e.state === 'fading') {
        e.mat.uniforms.uAlpha.value = Math.max(0, 0.75 - e.t * 0.6);
        if (e.t > 1.3) {
          e.state = 'done';
          e.group.visible = false;
        }
      }
    }
  }

  /** Écho recueilli : rejoint le codex (une fois). */
  private collect(def: EchoDef) {
    const st = this.g.meta.story;
    if (st.echoes.includes(def.id)) return;
    st.echoes.push(def.id);
    saveMeta(this.g.meta);
    this.g.hud.notify(`<b>Écho recueilli :</b> ${def.title}`, def.color ?? '#7df9ff', 3.5);
  }
}
