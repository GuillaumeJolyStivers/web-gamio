import * as THREE from 'three';

// Style rétro « net » (v3.3) : textures en gros pixels, tramage ordonné discret en fin d'image. Le calage des
// sommets sur une grille d'écran (tremblement PS1) est devenu une option, coupée par défaut : de loin, un
// ennemi n'occupait plus que quelques cases et sa silhouette changeait à chaque pas.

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

// --- Texels nets anticrénelés -----------------------------------------------------------------------
// Le filtrage « nearest » garde des pixels nets de près, mais leurs bords scintillent et changent de largeur
// selon l'angle. On échantillonne donc en linéaire, en ramenant la coordonnée vers le centre du texel, sauf
// sur une bande d'un pixel d'écran à la jonction : même dessin, bords lissés, stable en mouvement.
const CRISP_MAP = `#ifdef USE_MAP
  vec2 cSize = vec2(textureSize(map, 0));
  vec2 cP = vMapUv * cSize;
  vec2 cSeam = floor(cP + 0.5);
  vec2 cUv = (cSeam + clamp((cP - cSeam) / max(fwidth(cP), vec2(1e-5)), -0.5, 0.5)) / cSize;
  vec4 sampledDiffuseColor = textureGrad(map, cUv, dFdx(vMapUv), dFdy(vMapUv));
  diffuseColor *= sampledDiffuseColor;
#endif`;

/** Marque une texture en gros pixels : tout matériau qui l'utilise comme `map` lisse les bords des texels. */
export function crispTexture<T extends THREE.Texture>(t: T): T {
  t.userData.crisp = true;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8; // plafonné par le GPU ; sols et murs restent lisibles en vue rasante
  return t;
}
const isCrisp = (m: THREE.Material) => (m as THREE.MeshStandardMaterial).map?.userData.crisp === true;
// Crochet par défaut de tous les matériaux (ceux qui ont leur propre onBeforeCompile l'appellent, voir ps1).
THREE.Material.prototype.onBeforeCompile = function (this: THREE.Material, shader) {
  if (isCrisp(this)) shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', CRISP_MAP);
};
THREE.Material.prototype.customProgramCacheKey = function (this: THREE.Material) {
  return this.onBeforeCompile.toString() + (isCrisp(this) ? '|crisp' : '');
};

// --- Ennemis lisibles au loin ------------------------------------------------------------------------
/** Force de la relève (0 = désactivée) ; option « Ennemis plus lisibles au loin ». */
export const READABLE = { value: 1 };
/**
 * Relève des corps selon la distance : un peu de leur propre couleur est ajouté à l'éclairage (rien de près,
 * plein effet vers 25 m) et le brouillard les efface moins. Sans elle, un ennemi lointain se réduisait à ses lueurs.
 */
export function readable<T extends THREE.Material>(m: T): T {
  if (m.userData.readable || !(m as unknown as THREE.MeshStandardMaterial).isMeshStandardMaterial) return m;
  m.userData.readable = true;
  const prev = m.onBeforeCompile;
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer);
    shader.uniforms.uReadable = READABLE;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReadable;')
      .replace('#include <opaque_fragment>', `float farK = uReadable * smoothstep(5.0, 25.0, vViewPosition.z);
        outgoingLight += (diffuseColor.rgb * 0.22 + 0.006) * farK;
        #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `vec3 preFog = gl_FragColor.rgb;
        #include <fog_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, preFog, 0.35 * farK);`);
  };
  m.customProgramCacheKey = () => `${key()}|readable`;
  return m;
}

export type Painter = (g: CanvasRenderingContext2D, s: number, rnd: () => number) => void;

/** Texture en gros pixels nets (bords des texels lissés, voir crispTexture). */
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
  t.colorSpace = THREE.SRGBColorSpace;
  return crispTexture(t);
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

/** Réglages d'étalonnage d'une zone (appliqués après la sortie sRGB). */
export interface Grade {
  /** Teinte ajoutée aux ombres (relevé des noirs). */
  lift: [number, number, number];
  /** Gain des hautes lumières. */
  gain: [number, number, number];
  contrast: number;
  saturation: number;
  vignette: number;
}

export const GRADES: Record<'station' | 'colonie' | 'ruche' | 'cite' | 'puits', Grade> = {
  // station : ombres bleu acier, hautes lumières neutres, contraste franc
  station: { lift: [0.012, 0.02, 0.04], gain: [1.0, 1.02, 1.05], contrast: 1.12, saturation: 1.08, vignette: 0.42 },
  // colonie : ombres brun rouille, lumière chaude et poussiéreuse
  colonie: { lift: [0.035, 0.018, 0.005], gain: [1.06, 1.0, 0.9], contrast: 1.08, saturation: 0.94, vignette: 0.38 },
  // ruche : ombres vert profond, bioluminescence saturée
  ruche: { lift: [0.0, 0.028, 0.02], gain: [0.96, 1.04, 1.0], contrast: 1.14, saturation: 1.12, vignette: 0.48 },
  // cité : ombres bleu nuit, hautes lumières ivoire, couleurs retenues (pierre, or pâle)
  cite: { lift: [0.01, 0.016, 0.034], gain: [1.04, 1.02, 0.98], contrast: 1.1, saturation: 0.9, vignette: 0.46 },
  // puits : noirs violacés, hautes lumières blanc d'os, contraste dur, vignette lourde
  puits: { lift: [0.02, 0.008, 0.034], gain: [1.03, 0.98, 1.06], contrast: 1.16, saturation: 1.0, vignette: 0.52 },
};

/**
 * Passe finale : étalonnage (relevé des noirs, gain, contraste, saturation), vignette,
 * grain animé très léger et tramage ordonné rétro (désactivable). Une seule passe.
 */
export const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    levels: { value: 72.0 },
    /** Côté d'un point du tramage, en pixels de rendu. */
    block: { value: 1.0 },
    dither: { value: 1.0 },
    lift: { value: new THREE.Vector3(0, 0, 0) },
    gain: { value: new THREE.Vector3(1, 1, 1) },
    contrast: { value: 1.0 },
    saturation: { value: 1.0 },
    vignette: { value: 0.4 },
    grain: { value: 0.02 },
    time: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float levels;
    uniform float block;
    uniform float dither;
    uniform vec3 lift;
    uniform vec3 gain;
    uniform float contrast;
    uniform float saturation;
    uniform float vignette;
    uniform float grain;
    uniform float time;
    varying vec2 vUv;
    float bayer(vec2 p) {
      int x = int(mod(p.x, 4.0));
      int y = int(mod(p.y, 4.0));
      int i = x + y * 4;
      float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
      return m[i] / 16.0 - 0.5;
    }
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      // étalonnage : relevé des noirs teinté, gain, contraste autour du gris moyen, saturation
      c = c * gain + lift * (1.0 - c);
      c = (c - 0.45) * contrast + 0.45;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      // vignette douce (coins assombris, centre intact)
      vec2 d = vUv - 0.5;
      c *= 1.0 - vignette * smoothstep(0.25, 0.85, dot(d, d) * 2.2);
      // grain très léger, surtout dans les ombres
      c += (hash(gl_FragCoord.xy + fract(time) * 97.0) - 0.5) * grain * (1.0 - l);
      c = clamp(c, 0.0, 1.0);
      // tramage rétro : un point ≈ un pixel CSS (plus fin qu'avant la v3.3 : il brouillait les objets lointains)
      float b = bayer(floor(gl_FragCoord.xy / block)) * dither;
      vec3 q = floor(c * levels + 0.5 + b) / levels;
      gl_FragColor = vec4(mix(c, q, dither), 1.0);
    }`,
};
