import * as THREE from 'three';

// Vue sur l'espace depuis Kessler-9 : Thessa-IV en orbite basse (planète de rouille,
// tempêtes, lumières de la colonie et veines bioluminescentes de la Dérive côté nuit),
// étoiles, nébuleuse et soleil. Tout est calculé à partir de la direction de vue en
// espace monde : chaque vitre montre la même planète, avec la bonne parallaxe « à l'infini ».

const SPACE_GLSL = /* glsl */ `
uniform float uTime;
uniform vec3 uSun;
uniform float uLift;

float h31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float vnoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm(vec3 p) {
  float a = 0.5, s = 0.0;
  for (int k = 0; k < 4; k++) { s += a * vnoise(p); p = p * 2.03 + 1.7; a *= 0.5; }
  return s;
}
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }

vec3 spaceColor(vec3 dir) {
  // l'horizon est légèrement relevé pour que la planète occupe le bas de chaque vitre
  vec3 d = normalize(dir + vec3(0.0, -uLift, 0.0));
  vec3 sun = normalize(uSun);
  // --- fond : étoiles et nébuleuse
  vec3 col = vec3(0.004, 0.006, 0.018);
  float neb = fbm(d * 2.2 + 4.0);
  float neb2 = fbm(d * 3.7 - 2.0);
  col += vec3(0.30, 0.03, 0.18) * pow(smoothstep(0.35, 0.85, neb), 2.5) * 0.6 + vec3(0.02, 0.18, 0.26) * pow(smoothstep(0.4, 0.9, neb2), 2.5) * 0.5;
  vec3 sp = d * 180.0;
  vec3 cell = floor(sp);
  float hs = h31(cell);
  if (hs > 0.965) {
    vec3 c = cell + 0.5 + (vec3(h31(cell + 7.0), h31(cell + 13.0), h31(cell + 19.0)) - 0.5) * 0.6;
    float st = smoothstep(0.42, 0.0, length(sp - c));
    float tw = 0.75 + 0.25 * sin(uTime * (2.0 + hs * 9.0) + hs * 40.0);
    col += mix(vec3(1.0), vec3(0.6, 0.85, 1.0), step(0.985, hs)) * st * tw * (hs - 0.965) * 40.0;
  }
  // soleil
  float sd = max(dot(d, sun), 0.0);
  col += vec3(1.0, 0.85, 0.6) * (pow(sd, 900.0) * 8.0 + pow(sd, 40.0) * 0.25);

  // --- planète : rayon 1, orbite à 1.06
  vec3 C = vec3(0.0, -1.06, 0.0);
  float b = dot(d, C);
  float cc = dot(C, C) - 1.0;
  float disc = b * b - cc;
  float closest = sqrt(max(dot(C, C) - b * b, 0.0)); // distance du rayon au centre
  if (disc > 0.0 && b > 0.0) {
    float t = b - sqrt(disc);
    vec3 n = normalize(d * t - C);
    // la station défile au-dessus du sol : rotation lente de la surface
    vec3 q = rotX(uTime * 0.006) * rotY(0.4) * n;
    float land = fbm(q * 13.0);
    float ridge = 1.0 - abs(fbm(q * 38.0 + 3.0) * 2.0 - 1.0);
    vec3 ground = mix(vec3(0.2, 0.07, 0.035), vec3(0.6, 0.28, 0.1), smoothstep(0.45, 0.62, land));
    ground = mix(ground, vec3(0.7, 0.5, 0.34), pow(ridge, 5.0) * 0.5);
    float sea = 1.0 - smoothstep(0.35, 0.39, land);
    vec3 ocean = mix(vec3(0.012, 0.03, 0.05), vec3(0.04, 0.09, 0.11), fbm(q * 30.0));
    ground = mix(ground, ocean, sea); // mers d'oxydes sombres
    // tempêtes de rouille
    vec3 qc = rotY(uTime * 0.004) * q;
    float cloud = smoothstep(0.52, 0.78, fbm(qc * 22.0 + vec3(0.0, uTime * 0.02, 0.0)));
    float storm = smoothstep(0.62, 0.8, fbm(qc * 6.0 + 9.0));
    vec3 cloudCol = mix(vec3(0.85, 0.72, 0.6), vec3(0.75, 0.38, 0.18), storm);
    float lit = dot(n, sun);
    float day = smoothstep(-0.12, 0.25, lit);
    vec3 surf = mix(ground, cloudCol, max(cloud * 0.85, storm * 0.6));
    vec3 pc = surf * (0.015 + day * 0.9 * max(lit, 0.0) + day * 0.06);
    pc += vec3(1.0, 0.8, 0.6) * pow(max(dot(reflect(d, n), sun), 0.0), 40.0) * sea * (1.0 - cloud) * 0.6;
    // côté nuit : lumières de la colonie et veines de la Dérive
    float night = 1.0 - smoothstep(-0.2, 0.05, lit);
    float cityN = vnoise(q * 260.0);
    float city = step(0.86, cityN) * smoothstep(0.42, 0.6, land) * (1.0 - cloud);
    float vein = smoothstep(0.03, 0.0, abs(fbm(q * 18.0 + 20.0) - 0.5)) * (0.6 + 0.4 * sin(uTime * 0.8 + q.x * 30.0));
    pc += night * (vec3(1.0, 0.6, 0.25) * city * 0.9 + vec3(0.2, 1.0, 0.45) * vein * 0.35);
    // atmosphère au limbe
    float rim = pow(1.0 - max(dot(n, -d), 0.0), 7.0);
    pc = mix(pc, vec3(1.0, 0.5, 0.25) * (0.04 + day * 0.6), rim * 0.55);
    col = pc;
  } else {
    // halo atmosphérique au-dessus de l'horizon
    float a = smoothstep(1.025, 1.0, closest) * step(0.0, b);
    float facing = 0.25 + 0.75 * smoothstep(-0.6, 0.6, dot(normalize(d - C * 0.0), sun));
    col += vec3(1.0, 0.45, 0.2) * a * a * facing * 0.8;
  }
  return col;
}
`;

const VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  vec4 w = modelMatrix * p;
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

const FRAG = /* glsl */ `
varying vec3 vWorld;
uniform float uGlass;
uniform mat3 uOrient;
${SPACE_GLSL}
void main() {
  vec3 dir = normalize(vWorld - cameraPosition);
  vec3 col = spaceColor(uOrient * dir);
  // reflet léger de la vitre
  col += vec3(0.03, 0.045, 0.06) * uGlass;
  gl_FragColor = vec4(col, 1.0);
  #ifdef PORTAL
  // vitre-portail : la profondeur est repoussée à l'infini pour que l'extérieur
  // de la station (dessiné ensuite, limité au masque des vitres) apparaisse derrière
  gl_FragDepth = 1.0;
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

const shared = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(0.6, 0.45, -0.5) },
};

/** Matériau « vue sur l'espace » : à poser sur des plans (vitres) ou une sphère (extérieur). */
export function spaceMaterial(glass = 1, side: THREE.Side = THREE.FrontSide, orient = new THREE.Matrix3(), portal = false) {
  const m = new THREE.ShaderMaterial({
    // baies vitrées : l'horizon est relevé pour que la station se découpe devant Thessa-IV
    uniforms: { ...shared, uGlass: { value: glass }, uOrient: { value: orient }, uLift: { value: portal ? 0.5 : 0.3 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    side,
    fog: false,
    defines: portal ? { PORTAL: '' } : {},
  });
  if (portal) {
    // second passage d'une vitre : seulement là où le masque est posé, quelle que soit la profondeur
    m.stencilWrite = true;
    m.stencilRef = PORTAL_REF;
    m.stencilFunc = THREE.EqualStencilFunc;
    m.stencilWriteMask = 0;
    m.depthFunc = THREE.AlwaysDepth;
  }
  return m;
}

/** Valeur du stencil posée par les vitres de la station. */
export const PORTAL_REF = 1;
/** Ordres de rendu : masque des vitres, fond spatial, puis extérieur de la station. */
export const PORTAL_ORDER = { mask: 900, fill: 901, exterior: 902, seal: 903 };

/** Premier passage d'une vitre : marque ses pixels visibles dans le stencil, sans couleur. */
export function portalMaskMaterial() {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    stencilWrite: true,
    stencilRef: PORTAL_REF,
    stencilFunc: THREE.AlwaysStencilFunc,
    stencilZPass: THREE.ReplaceStencilOp,
  });
}

/**
 * Dernier passage d'une vitre : réécrit la profondeur du plan de la vitre là où elle est visible. Le fond
 * spatial est posé « à l'infini » (gl_FragDepth = 1) pour laisser passer l'extérieur de la station ; sans ce
 * sceau, les objets transparents situés derrière la vitre (vitres des cuves, ombres de contact, givre…)
 * se dessinaient par-dessus l'espace, comme des murs fantômes.
 */
export function portalSealMaterial() {
  return new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    depthFunc: THREE.AlwaysDepth,
    stencilWrite: true,
    stencilRef: PORTAL_REF,
    stencilFunc: THREE.EqualStencilFunc,
    stencilWriteMask: 0,
  });
}

export function updateSpace(t: number) {
  shared.uTime.value = t;
}

/** Dôme d'espace autour de la caméra, pour les passages à l'extérieur de la station. */
export function spaceDome() {
  const geo = new THREE.SphereGeometry(40, 24, 16);
  // sur la coque, la station est entre le joueur et le sol : on la fait rouler pour que
  // Thessa-IV surplombe le ciel extérieur au lieu d'être cachée sous la coque
  const orient = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationX(1.2).multiply(new THREE.Matrix4().makeRotationY(0.6)));
  const m = new THREE.Mesh(geo, spaceMaterial(0, THREE.BackSide, orient));
  m.material.depthWrite = false;
  m.renderOrder = -1000;
  m.frustumCulled = false;
  return m;
}
