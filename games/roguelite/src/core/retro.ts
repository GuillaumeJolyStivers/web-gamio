import * as THREE from 'three';

// Style PS1 « léger » : sommets calés sur une grille d'écran (léger tremblement des
// modèles), textures en gros pixels nets, tramage ordonné discret en fin d'image.

/** Grille de calage des sommets, en cellules par demi-écran ; (0, 0) = désactivé. */
export const RETRO = {
  snap: { value: new THREE.Vector2(0, 0) },
  enabled: true,
};

/** Met à jour la grille de calage selon la taille de l'écran (≈ 1 cellule pour 3 px). */
export function setRetroResolution(w: number, h: number, on: boolean) {
  RETRO.enabled = on;
  if (on) RETRO.snap.value.set(Math.max(120, w / 6), Math.max(80, h / 6));
  else RETRO.snap.value.set(0, 0);
}

const SNAP_DECL = '#include <common>\nuniform vec2 uSnap;';
const SNAP_CODE = `#include <project_vertex>
if (uSnap.x > 0.0) {
  vec2 ndc = gl_Position.xy / gl_Position.w;
  gl_Position.xy = floor(ndc * uSnap + 0.5) / uSnap * gl_Position.w;
}`;

/** Ajoute le calage des sommets à un matériau (idempotent). */
export function ps1<T extends THREE.Material>(m: T): T {
  if (m.userData.ps1) return m;
  m.userData.ps1 = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    prev?.call(m, shader, renderer);
    shader.uniforms.uSnap = RETRO.snap;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', SNAP_DECL).replace('#include <project_vertex>', SNAP_CODE);
  };
  const key = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => `${key ? key() : ''}|ps1`;
  return m;
}

export type Painter = (g: CanvasRenderingContext2D, s: number, rnd: () => number) => void;

/** Texture en gros pixels nets (filtrage « nearest » au grossissement). */
export function pixelTexture(size: number, paint: Painter, seed = 1, repeat = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  let st = seed * 9301 + 49297;
  const rnd = () => {
    st = (st * 9301 + 49297) % 233280;
    return st / 233280;
  };
  paint(g, size, rnd);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

/** Grain : quelques pixels plus clairs / plus sombres. */
export function grain(g: CanvasRenderingContext2D, s: number, rnd: () => number, amount = 0.12, n = s * s * 0.25) {
  for (let k = 0; k < n; k++) {
    g.fillStyle = rnd() < 0.5 ? `rgba(255,255,255,${amount * rnd()})` : `rgba(0,0,0,${amount * 1.4 * rnd()})`;
    g.fillRect(Math.floor(rnd() * s), Math.floor(rnd() * s), 1, 1);
  }
}

/** Usure des arêtes : liseré clair (métal à nu) sur le bord de la tuile. */
export function edgeWear(g: CanvasRenderingContext2D, s: number, rnd: () => number, color = 'rgba(255,255,255,0.22)') {
  g.fillStyle = color;
  for (let k = 0; k < s; k++) {
    if (rnd() < 0.55) g.fillRect(k, 0, 1, 1 + Math.floor(rnd() * 2));
    if (rnd() < 0.55) g.fillRect(k, s - 1 - Math.floor(rnd() * 2), 1, 2);
    if (rnd() < 0.55) g.fillRect(0, k, 1 + Math.floor(rnd() * 2), 1);
    if (rnd() < 0.55) g.fillRect(s - 1 - Math.floor(rnd() * 2), k, 2, 1);
  }
}

/** Tramage ordonné 4×4 + légère réduction de palette, appliqué après la sortie sRGB. */
export const DitherShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    levels: { value: 40.0 },
    strength: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float levels;
    uniform float strength;
    varying vec2 vUv;
    float bayer(vec2 p) {
      int x = int(mod(p.x, 4.0));
      int y = int(mod(p.y, 4.0));
      int i = x + y * 4;
      float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
      return m[i] / 16.0 - 0.5;
    }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      // tramage calé sur des blocs de 2 px pour un grain visible mais discret
      float d = bayer(floor(gl_FragCoord.xy / 2.0)) * strength;
      vec3 q = floor(c.rgb * levels + 0.5 + d) / levels;
      gl_FragColor = vec4(mix(c.rgb, q, strength), c.a);
    }`,
};
