// Les sauces d'Iris à l'écran : tirs, éclaboussures, flaques, sauce qui nappe
// l'ennemi et coule, états (brûlure, corrosion, glissant, collant, desséché,
// gonflé), les cinq réactions et l'ultime « Réaction en chaîne ! ».
// VISUEL SEULEMENT : dégâts, durées réelles et moment des effets restent au jeu.
//
// MODE D'EMPLOI (branchement)
//   const sauces = new SauceFx(scene);
//   // Une cible par ennemi, à garder tant qu'il vit (la même référence à chaque appel) :
//   const cible = { root: e.view.root, center: new Vector3(e.x, e.view.centerY(), e.z),
//                   radius: e.def.radius * (e.def.scale ?? 1), height: 2 * e.view.centerY() };
//   sauces.shoot('piquante', bouche, cible, () => sauces.apply(cible, 'piquante', 6));
//   sauces.react('huilePimentee', cible, [voisin1, voisin2], { inverse: false });
//   sauces.shatter(cible);              // caramélisé frappé par un coup lourd
//   sauces.remove(cible, 'grasse');     // sauce consommée (sans 2e argument : toutes)
//   sauces.release(cible);              // AVANT sabre.impact() ou la mort : retire la
//                                       // nappe (sinon la découpe la photographierait)
//   sauces.ultimate([{ cible, reaction: 'effervescence' }, …]);
//   sauces.spread(cibleA, cibleB, 'feu');   // 'corrosion' et 'glisse' aussi
// Événements de `SauceEngine` (game/reactions.ts) : pose → shoot puis apply(durée) ;
// reaction → remove(des deux sauces) puis react(id, cible, spread, { inverse: !full }) ;
// spread → spread ; shatter → shatter ; rinse → remove ; flambage →
// react('huilePimentee', première, les autres) ; fall : son seul (core/sauce-sfx.ts).
//   sauces.update(dt);                  // APRÈS la mise à jour des ennemis (gonflement)
//   sauces.clear();                     // changement de stage, KO
//   sauces.setLowDetail(low); sauces.dispose();
//
// `center` et `height` ne sont lus qu'au premier contact : ensuite l'effet suit
// `root`. La nappe est un double du maillage du corps (géométrie partagée, un appel
// de dessin) dont le nuanceur ne garde que le dessus et les coulures ; la face
// tournée vers la caméra reste découverte. Tout le reste tient en 5 lots de
// copies (gouttes, voiles, flammes, coques, flaques), soit au plus 5 appels de
// dessin : 10 pour cinq ennemis nappés.

import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { CreateIcoSphereVertexData } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector';
import { gesteDe, type ReactionId, type SauceId } from '../game/sauces';
import type { FormeFx, ZoneGenre } from '../game/formes';
import { FormesFx } from './sauce-formes-fx';

export interface SauceTarget {
  /** Racine de la vue de l'ennemi (`e.view.root`). */
  root: TransformNode;
  /** Centre du corps (monde). */
  center: Vector3;
  /** Rayon au sol. */
  radius: number;
  /** Hauteur totale. */
  height: number;
}

export interface UltimateStep {
  cible: SauceTarget;
  reaction: ReactionId;
  voisins?: SauceTarget[];
}

type RGB = [number, number, number];

const hex = (h: string): RGB => {
  const c = Color3.FromHexString(h);
  return [c.r, c.g, c.b];
};

/** Couleurs de chaque sauce : corps, reflet, ombre. L'interface reprend les mêmes. */
export const SAUCE_TEINTES: Record<SauceId, { corps: string; clair: string; fonce: string }> = {
  piquante: { corps: '#e0231a', clair: '#ff8a3c', fonce: '#8e0c0a' },
  acide: { corps: '#c3e41c', clair: '#f4ff9a', fonce: '#6c8c06' },
  grasse: { corps: '#f4b41c', clair: '#fff0a8', fonce: '#b06c04' },
  sucree: { corps: '#c2620f', clair: '#ffb347', fonce: '#6e2c04' },
  salee: { corps: '#5e2c12', clair: '#b4713c', fonce: '#2a1005' },
  mousse: { corps: '#f4f1ea', clair: '#ffffff', fonce: '#c4cfe0' },
  // La Cambuse.
  chien: { corps: '#4fa02a', clair: '#e8432a', fonce: '#245a12' },
  cocoGivree: { corps: '#e8f8fa', clair: '#ffffff', fonce: '#8fd0e0' },
  boucanee: { corps: '#a8652a', clair: '#e8a455', fonce: '#4a2608' },
};

const T: Record<SauceId, { c: RGB; l: RGB; d: RGB }> = Object.fromEntries(
  (Object.keys(SAUCE_TEINTES) as SauceId[]).map((k) => [k, { c: hex(SAUCE_TEINTES[k].corps), l: hex(SAUCE_TEINTES[k].clair), d: hex(SAUCE_TEINTES[k].fonce) }]),
) as Record<SauceId, { c: RGB; l: RGB; d: RGB }>;

const WHITE: RGB = [1, 1, 1];
const GLINT: RGB = [1.6, 1.5, 1.1];
const FLAME_HOT: RGB = [1, 0.82, 0.25];
const FLAME: RGB = [1, 0.42, 0.04];
const FLAME_RED: RGB = [0.85, 0.12, 0.02];
const AMBER: RGB = hex('#e88408');
const AMBER_DARK: RGB = hex('#7a3605');
const LEAF: RGB = hex('#4e7a26');
const BRINE: RGB = hex('#8a2f72');
const GLASS: RGB = hex('#e9d3ee');
const VINAIGRE: RGB = hex('#b9dd22');
const HUILE: RGB = hex('#f6bc22');
const SMOKE: RGB = [0.78, 0.86, 0.72];

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const pick = (s: SauceId): RGB => (Math.random() < 0.7 ? T[s].c : Math.random() < 0.6 ? T[s].l : T[s].d);

const UP = new Vector3(0, 1, 0);
const qTmp = new Quaternion();
const mTmp = new Matrix();
const sTmp = new Vector3();
const pTmp = new Vector3();
const dTmp = new Vector3();

// --- Lot de copies d'un même maillage (un appel de dessin) ----------------------

class Lot {
  private matrices: Float32Array;
  private colors: Float32Array;
  private n = 0;
  cap: number;

  constructor(readonly mesh: Mesh, readonly max: number) {
    this.cap = max;
    this.matrices = new Float32Array(max * 16);
    this.colors = new Float32Array(max * 4);
    mesh.thinInstanceSetBuffer('matrix', this.matrices, 16, false);
    mesh.thinInstanceSetBuffer('color', this.colors, 4, false);
    // Jamais zéro copie : sinon le matériau se compile sans la couleur par copie.
    mesh.thinInstanceCount = 1;
    mesh.alwaysSelectAsActiveMesh = true;
    mesh.doNotSyncBoundingInfo = true;
    mesh.isPickable = false;
    mesh.setEnabled(false);
  }

  begin(): void {
    this.n = 0;
  }

  /** `dir` (facultatif) : l'axe Y de la copie suit ce vecteur (filets, flammes). */
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number, c: RGB, a: number, dir?: Vector3): void {
    if (this.n >= this.cap || a <= 0.01) return;
    if (dir) {
      dTmp.copyFrom(dir).normalize();
      if (dTmp.y < -0.999) qTmp.set(1, 0, 0, 0);
      else Quaternion.FromUnitVectorsToRef(UP, dTmp, qTmp);
    } else qTmp.set(0, 0, 0, 1);
    sTmp.set(sx, sy, sz);
    pTmp.set(x, y, z);
    Matrix.ComposeToRef(sTmp, qTmp, pTmp, mTmp);
    mTmp.copyToArray(this.matrices, this.n * 16);
    const k = this.n * 4;
    this.colors[k] = c[0];
    this.colors[k + 1] = c[1];
    this.colors[k + 2] = c[2];
    this.colors[k + 3] = a;
    this.n++;
  }

  end(): void {
    const on = this.n > 0;
    this.mesh.setEnabled(on);
    if (!on) return;
    this.mesh.thinInstanceCount = this.n;
    this.mesh.thinInstanceBufferUpdated('matrix');
    this.mesh.thinInstanceBufferUpdated('color');
  }
}

/** Téléphone : moins de gouttes, plus petites. */
const ecranEtroit = (): boolean => typeof window !== 'undefined' && (window.innerWidth < 600 || window.innerHeight < 500);

const VAPEUR: RGB = [0.86, 0.93, 0.72];

/** Disque face à la salle (plan XY), dense au cœur et fondu au bord, au contour irrégulier. */
function puffMesh(scene: Scene): Mesh {
  const seg = 16;
  const positions = [0, 0, 0];
  const colors = [1, 1, 1, 1];
  const indices: number[] = [];
  const normals = [0, 0, -1];
  for (const [r, a] of [[0.55, 0.65], [1, 0]]) {
    for (let i = 0; i < seg; i++) {
      const t = (i / seg) * Math.PI * 2;
      const k = r * (1 + 0.18 * Math.sin(t * 3 + 1) + 0.08 * Math.sin(t * 5));
      positions.push(Math.cos(t) * k, Math.sin(t) * k, 0);
      colors.push(1, 1, 1, a);
      normals.push(0, 0, -1);
    }
  }
  for (let i = 0; i < seg; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % seg);
    indices.push(0, b, a, a, b, b + seg, a, b + seg, a + seg);
  }
  return makeMesh(scene, 'sauce-volutes', positions, indices, colors, normals);
}

function makeMesh(scene: Scene, name: string, positions: number[], indices: number[], colors: number[] | null, normals?: number[]): Mesh {
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  const n = normals ?? [];
  if (!normals) VertexData.ComputeNormals(positions, indices, n);
  vd.normals = n;
  vd.colors = colors ?? new Array((positions.length / 3) * 4).fill(1);
  const m = new Mesh(name, scene);
  vd.applyToMesh(m);
  return m;
}

/** Boule de diamètre 1 (lisse ou à facettes). */
function sphere(scene: Scene, name: string, sub: number, flat: boolean): Mesh {
  const vd = CreateIcoSphereVertexData({ radius: 0.5, subdivisions: sub, flat });
  return makeMesh(scene, name, Array.from(vd.positions!), Array.from(vd.indices!), null, Array.from(vd.normals!));
}

/** Langue de flamme : base large en y = 0, pointe en y = 1 ; claire en bas, rouge en haut. */
function flameMesh(scene: Scene): Mesh {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const rows: [number, number, number][] = [[0, 0.05, 0.9], [0.12, 0.34, 1], [0.3, 0.42, 0.95], [0.55, 0.24, 0.8], [0.78, 0.11, 0.6], [1, 0, 0.2]];
  const n = 8;
  rows.forEach(([y, r, a], j) => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      pos.push(Math.cos(t) * r + 0.08 * Math.sin(y * 7) * y, y, Math.sin(t) * r);
      col.push(1, 1 - y * 0.62, 1 - y * 0.85, a);
      if (j) {
        const p = (j - 1) * n + i;
        const q = (j - 1) * n + ((i + 1) % n);
        idx.push(p, q, p + n, q, q + n, p + n);
      }
    }
  });
  return makeMesh(scene, 'sauce-flamme', pos, idx, col);
}

/** Flaque : disque au contour irrégulier, bord plus sombre, couché à y = 0. */
function puddleMesh(scene: Scene): Mesh {
  const n = 36;
  const pos: number[] = [0, 0, 0];
  const col: number[] = [1, 1, 1, 1];
  const idx: number[] = [];
  const rings: [number, number, number][] = [[0.3, 1.15, 1], [0.43, 1, 1], [0.5, 0.62, 0.9]];
  rings.forEach(([r, k, a]) => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      const w = 1 + (r > 0.35 ? 0.1 * Math.sin(t * 5 + 1) + 0.1 * Math.sin(t * 3 + 2) : 0);
      pos.push(Math.cos(t) * r * w, 0, Math.sin(t) * r * w);
      col.push(k, k, k, a);
    }
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(0, 1 + j, 1 + i);
    for (let r = 0; r < 2; r++) {
      const a = 1 + r * n;
      idx.push(a + i, a + j, a + n + i, a + j, a + n + j, a + n + i);
    }
  }
  return makeMesh(scene, 'sauce-flaque', pos, idx, col, new Array(pos.length / 3).fill(0).flatMap(() => [0, 1, 0]));
}

// --- Nappe : nuanceur posé sur le maillage du corps ------------------------------

const COAT_VS = `
precision highp float;
attribute vec3 position;
attribute vec3 normal;
uniform mat4 world;
uniform mat4 viewProjection;
uniform vec4 uBox;
varying vec3 vL;
varying vec3 vN;
varying vec3 vP;
void main() {
  vec3 n = normalize(normal);
  vec4 wp = world * vec4(position + n * 0.016, 1.0);
  vL = position;
  vP = wp.xyz;
  vN = normalize(mat3(world) * n);
  gl_Position = viewProjection * wp;
}`;

// uA, uB : couleur et quantité de chaque sauce. uS : brûlure, corrosion, glissant,
// collant. uT : desséché, marinade, âge, temps. uBox : bas, haut, centre x, centre z.
const COAT_FS = `
precision highp float;
varying vec3 vL;
varying vec3 vN;
varying vec3 vP;
uniform vec3 cameraPosition;
uniform vec4 uBox;
uniform vec4 uA;
uniform vec4 uB;
uniform vec4 uS;
uniform vec4 uT;

float hash(vec3 p) { return fract(sin(dot(p, vec3(17.1, 113.5, 61.7))) * 43758.5453); }

// Distance à la cellule la plus proche (x) et à la frontière (y).
vec2 cells(vec3 p) {
  vec3 i = floor(p); vec3 f = fract(p);
  float a = 8.0, b = 8.0;
  for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec3 g = vec3(float(x), float(y), float(z));
    vec3 o = vec3(hash(i + g), hash(i + g + 7.3), hash(i + g + 19.1));
    float d = length(g + o - f);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return vec2(a, b - a);
}

void main() {
  vec3 N = normalize(vN);
  vec3 V = normalize(cameraPosition - vP);
  float h = (vL.y - uBox.x) / max(0.05, uBox.y - uBox.x);
  float ang = atan(vL.z - uBox.w, vL.x - uBox.z);
  float age = uT.z, time = uT.w;
  // Le visage : ce qui regarde la caméra, sous le sommet.
  float face = smoothstep(0.3, 0.62, dot(N, V)) * (1.0 - smoothstep(0.8, 0.86, h));

  // Coulures : des langues de longueurs différentes tout autour.
  float run = clamp(age / 1.1, 0.0, 1.0);
  float s1 = pow(0.5 + 0.5 * sin(ang * 7.0 + 1.3), 5.0);
  float s2 = pow(0.5 + 0.5 * sin(ang * 11.0 + 4.1), 8.0);
  float s3 = pow(0.5 + 0.5 * sin(ang * 3.0 + 2.2), 3.0);
  float drip = (s1 * 0.36 + s2 * 0.24 + s3 * 0.1) * (0.25 + 0.75 * run) * (1.0 + 0.7 * uS.w);
  float wave = 0.035 * sin(ang * 5.0) + 0.025 * sin(ang * 9.0 + 2.0);
  float edge = mix(0.63, 0.83, face) + wave - drip * (1.0 - face * 0.9);
  float amount = max(uA.a, uB.a);
  edge = mix(1.15, edge, clamp(amount * 1.4, 0.0, 1.0));
  float m = h - edge;
  float coat = step(0.0, m) * step(0.01, amount);
  // Sur le dessus, la nappe laisse passer les couleurs par endroits : plaques nettes.
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  if (coat > 0.0) {
    float sect = step(0.0, sin(ang * 2.0 + 0.8 + 1.3 * sin(h * 9.0)));
    vec3 base = uB.a > 0.01 ? (uA.a > 0.01 ? mix(uA.rgb, uB.rgb, sect) : uB.rgb) : uA.rgb;
    float rim = 1.0 - smoothstep(0.0, 0.035, m);
    vec3 L = normalize(vec3(-0.4, 0.85, -0.45));
    float dif = 0.66 + 0.42 * max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, normalize(V + L)), 0.0), 28.0);
    float gloss = smoothstep(0.55, 0.9, sin(ang * 4.0 + h * 7.0) * sin(h * 23.0 + ang * 2.0));
    col = base * dif * (1.0 - 0.34 * rim) + vec3(spec * 0.75 + gloss * 0.16);
    // Mousse : des bulles.
    float white = step(2.55, base.r + base.g + base.b);
    if (white > 0.5) {
      vec2 c = cells(vL * 9.0 + vec3(0.0, -time * 0.4, 0.0));
      col = mix(vec3(1.0, 0.99, 0.95), vec3(0.76, 0.8, 0.9), smoothstep(0.25, 0.8, c.x)) * (0.66 + 0.36 * dif);
      col += vec3(0.3) * (1.0 - smoothstep(0.08, 0.2, c.x));
      col *= 1.0 - 0.16 * rim;
    }
    alpha = 0.97;
  }

  float skin = 1.0 - face * 0.82;
  // Brûlure : peau noircie, fissures de braise qui battent.
  if (uS.x > 0.0) {
    vec2 c = cells(vL * 6.5);
    float crack = (1.0 - smoothstep(0.02, 0.11, c.y)) * step(0.42, hash(floor(vL * 3.0)) + 0.35 * sin(time * 2.0 + h * 6.0));
    float glow = 0.7 + 0.3 * sin(time * 9.0 + ang * 3.0 + h * 11.0);
    vec3 ember = mix(vec3(0.9, 0.16, 0.0), vec3(1.0, 0.78, 0.2), glow * (1.0 - smoothstep(0.0, 0.05, c.y)));
    float a = crack * uS.x * skin;
    col = mix(col, ember, a); alpha = max(alpha, a);
    float char_ = (1.0 - coat) * uS.x * skin * smoothstep(0.55, 0.0, h) * 0.55;
    if (alpha < char_) { col = vec3(0.12, 0.04, 0.02); alpha = char_; }
  }
  // Corrosion : la surface se pique, trous sombres au bord vert vif.
  if (uS.y > 0.0) {
    vec2 c = cells(vL * 8.5);
    float grow = clamp(age / 0.8, 0.0, 1.0);
    float pick_ = step(0.45, hash(floor(vL * 8.5 + 3.0)));
    float r = 0.42 * grow * pick_ * (0.85 + 0.15 * sin(time * 3.0 + c.x * 9.0));
    if (c.x < r * uS.y * skin) {
      float lip = smoothstep(r * 0.55, r * 0.95, c.x);
      col = mix(vec3(0.09, 0.13, 0.01), vec3(0.82, 1.0, 0.12), lip);
      alpha = 0.95;
    }
  }
  // Glissant : film d'huile et traînées de lumière qui descendent.
  if (uS.z > 0.0) {
    float band = smoothstep(0.82, 0.98, sin(h * 9.0 + time * 4.5 + ang * 1.4));
    float rimv = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.0);
    float a = uS.z * max(band * 0.85 * skin, rimv * 0.8);
    col = mix(col, vec3(1.0, 0.93, 0.55), a);
    alpha = max(alpha, a * 0.9);
  }
  // Desséché : croûte de sel pâle, craquelée.
  if (uT.x > 0.0) {
    vec2 c = cells(vL * 5.0);
    float crack = 1.0 - smoothstep(0.03, 0.09, c.y);
    float grain = step(0.955, hash(floor(vL * 22.0)));
    float a = uT.x * skin;
    vec3 salt = mix(vec3(0.82, 0.76, 0.66), vec3(1.0), grain);
    salt = mix(salt, vec3(0.16, 0.09, 0.05), crack);
    float cover = max(max(crack * 0.95, grain), 0.5);
    float k = a * cover * (coat > 0.0 ? 0.75 : 1.0);
    col = alpha > 0.0 ? mix(col, salt, k) : salt;
    alpha = max(alpha, k);
  }
  // Marinade : trempé de saumure jusqu'à mi-corps, ligne de niveau claire.
  if (uT.y > 0.0) {
    float lvl = 0.52 + 0.025 * sin(ang * 3.0 + time * 4.0);
    if (h < lvl && coat < 0.5) {
      float line = 1.0 - smoothstep(0.0, 0.035, lvl - h);
      col = mix(vec3(0.34, 0.12, 0.3), vec3(1.0, 0.82, 0.95), line);
      alpha = max(alpha, uT.y * mix(0.55 * (1.0 - face * 0.6), 0.95, line));
    }
  }
  if (alpha < 0.02) discard;
  gl_FragColor = vec4(col, alpha);
}`;

interface CoatData {
  box: Vector4;
  a: Vector4;
  b: Vector4;
  s: Vector4;
  t: Vector4;
}

interface Active {
  sauce: SauceId;
  left: number;
}

interface Stat {
  target: SauceTarget;
  offset: Vector3;
  overlays: Mesh[];
  data: CoatData;
  sauces: Active[];
  age: number;
  /** Temps restants des états de réaction. */
  burn: number;
  marinade: number;
  shell: number;
  shellAge: number;
  /** Gonflement : intensité courante (0..1) et valeurs d'origine du nœud. */
  swell: number;
  baseScale: number;
  lastScale: number;
  baseY: number;
  lastY: number;
  emit: number;
}

type LotName = 'drop' | 'veil' | 'glow' | 'puff';

interface Bit {
  lot: LotName;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  g: number;
  age: number;
  life: number;
  size: number;
  /** Croissance relative sur la durée de vie. */
  grow: number;
  /** Étirement selon la vitesse. */
  stretch: number;
  c: RGB;
  a: number;
  floor: number;
  /** Collé au sol après impact. */
  stick: boolean;
}

interface Timer {
  t: number;
  dur: number;
  /** Appelée à chaque image tant que t < dur (k : 0..1). */
  run: (k: number, t: number, dt: number) => void;
  end?: () => void;
}

interface Puddle {
  x: number; z: number;
  r: number;
  age: number;
  life: number;
  c: RGB;
  rot: number;
}

export class SauceFx implements FormeFx {
  private drop: Lot;
  private veil: Lot;
  private glow: Lot;
  /** Volutes : disques à bord fondu, face à la salle (fumée d'acide). */
  private puff!: Lot;
  private shell: Lot;
  private pool: Lot;
  private meshes: Mesh[] = [];
  private mats: (StandardMaterial | ShaderMaterial)[] = [];
  private coatMat: ShaderMaterial;
  private coatData = new WeakMap<AbstractMesh, CoatData>();
  private stats = new Map<SauceTarget, Stat>();
  private bits: Bit[] = [];
  private glint: { x: number; y: number; z: number; sx: number; sy: number; age: number }[] = [];
  private timers: Timer[] = [];
  private puddles: Puddle[] = [];
  private bounds = new Map<number, [number, number, number, number]>();
  private time = 0;
  private low = false;

  constructor(scene: Scene) {
    const lit = (name: string, emissive: number, spec: number): StandardMaterial => {
      const m = new StandardMaterial(name, scene);
      m.diffuseColor = new Color3(0.82, 0.82, 0.82);
      m.emissiveColor = new Color3(emissive, emissive, emissive);
      m.specularColor = new Color3(spec, spec, spec);
      m.specularPower = 40;
      // L'émissif s'ajoute à la couleur de la copie au lieu de la blanchir.
      m.useEmissiveAsIllumination = false;
      m.linkEmissiveWithDiffuse = true;
      this.mats.push(m);
      return m;
    };
    const drop = sphere(scene, 'sauce-gouttes', 2, false);
    drop.material = lit('sauce-goutte', 0.3, 0.85);
    this.drop = new Lot(drop, 620);

    const veil = sphere(scene, 'sauce-voiles', 2, false);
    const vm = lit('sauce-voile', 0.45, 0.9);
    vm.disableDepthWrite = true;
    veil.material = vm;
    veil.hasVertexAlpha = true;
    this.veil = new Lot(veil, 260);

    const flame = flameMesh(scene);
    const fm = new StandardMaterial('sauce-lueur', scene);
    fm.disableLighting = true;
    fm.emissiveColor = Color3.White();
    // Fondu ordinaire : en additif, les flammes viraient au blanc sur le carrelage clair.
    fm.alpha = 0.999;
    fm.disableDepthWrite = true;
    fm.backFaceCulling = false;
    fm.fogEnabled = false;
    this.mats.push(fm);
    flame.material = fm;
    flame.hasVertexAlpha = true;
    this.glow = new Lot(flame, 260);

    const shell = sphere(scene, 'sauce-coques', 2, true);
    const sm = lit('sauce-coque', 0.28, 1);
    sm.specularPower = 18;
    sm.disableDepthWrite = true;
    shell.material = sm;
    shell.hasVertexAlpha = true;
    this.shell = new Lot(shell, 24);

    const pool = puddleMesh(scene);
    const pm = lit('sauce-flaque', 0.25, 0.5);
    pm.disableDepthWrite = true;
    pm.zOffset = -2;
    pm.backFaceCulling = false;
    pool.material = pm;
    pool.hasVertexAlpha = true;
    this.pool = new Lot(pool, 40);
    const puff = puffMesh(scene);
    const um = new StandardMaterial('sauce-volute', scene);
    um.disableLighting = true;
    um.emissiveColor = Color3.White();
    um.alpha = 0.999;
    um.disableDepthWrite = true;
    um.backFaceCulling = false;
    this.mats.push(um);
    puff.material = um;
    puff.hasVertexAlpha = true;
    this.puff = new Lot(puff, 160);
    puff.alphaIndex = 23;
    this.meshes.push(drop, veil, flame, shell, pool, puff);
    // Les flaques d'abord, les voiles et lueurs en dernier.
    pool.alphaIndex = 0;
    shell.alphaIndex = 20;
    veil.alphaIndex = 21;
    flame.alphaIndex = 22;

    this.coatMat = new ShaderMaterial(
      'sauce-nappe',
      scene,
      { vertexSource: COAT_VS, fragmentSource: COAT_FS },
      { attributes: ['position', 'normal'], uniforms: ['world', 'viewProjection', 'cameraPosition', 'uBox', 'uA', 'uB', 'uS', 'uT'], needAlphaBlending: true },
    );
    this.coatMat.disableDepthWrite = true;
    this.coatMat.zOffset = -1;
    this.coatMat.onBindObservable.add((mesh) => {
      const d = this.coatData.get(mesh);
      const e = this.coatMat.getEffect();
      if (!d || !e) return;
      e.setVector4('uBox', d.box);
      e.setVector4('uA', d.a);
      e.setVector4('uB', d.b);
      e.setVector4('uS', d.s);
      e.setVector4('uT', d.t);
    });
    this.mats.push(this.coatMat);
  }

  setLowDetail(low: boolean): void {
    this.low = low;
    this.drop.cap = low ? 300 : this.drop.max;
    this.veil.cap = low ? 80 : this.veil.max;
    this.puff.cap = low ? 50 : this.puff.max;
    this.glow.cap = low ? 120 : this.glow.max;
  }

  /** Nombre de particules à produire selon le niveau de détail. */
  private q(n: number): number {
    return this.low ? Math.max(1, Math.round(n * 0.45)) : n;
  }

  // --- Cibles ------------------------------------------------------------------

  private stat(target: SauceTarget): Stat {
    let s = this.stats.get(target);
    if (s) return s;
    const root = target.root;
    s = {
      target,
      offset: target.center.subtract(root.position),
      overlays: [],
      data: { box: new Vector4(0, 1, 0, 0), a: new Vector4(), b: new Vector4(), s: new Vector4(), t: new Vector4() },
      sauces: [],
      age: 0,
      burn: 0,
      marinade: 0,
      shell: 0,
      shellAge: 0,
      swell: 0,
      baseScale: root.scaling.x,
      lastScale: root.scaling.x,
      baseY: root.position.y,
      lastY: root.position.y,
      emit: 0,
    };
    this.stats.set(target, s);
    return s;
  }

  /** Centre du corps, là où l'ennemi se trouve maintenant. */
  private center(t: SauceTarget, out = new Vector3()): Vector3 {
    const s = this.stats.get(t);
    if (!s) return out.copyFrom(t.center);
    return t.root.position.addToRef(s.offset, out);
  }

  /** Pose la nappe : un double du corps (et du couvercle), enfant du maillage copié. */
  private dress(s: Stat): void {
    if (s.overlays.length && !s.overlays[0].isDisposed()) return;
    s.overlays = [];
    const meshes = s.target.root.getChildMeshes(false).filter((m) => m instanceof Mesh && m.getTotalVertices() > 0 && m.material !== this.coatMat) as Mesh[];
    let picked = meshes.filter((m) => /-(body|lid)-m$/.test(m.name));
    if (!picked.length && meshes.length) {
      // Modèle inconnu : le plus volumineux est le corps.
      const volume = (m: Mesh) => {
        const e = m.getBoundingInfo().boundingBox.extendSize;
        return e.x * e.y * e.z;
      };
      picked = [meshes.reduce((a, b) => (volume(b) > volume(a) ? b : a))];
    }
    for (const src of picked) {
      const copy = src.clone(`${src.name}-nappe`, src, true);
      copy.position.setAll(0);
      copy.rotation.setAll(0);
      copy.rotationQuaternion = null;
      copy.scaling.setAll(1);
      copy.material = this.coatMat;
      copy.isPickable = false;
      copy.alphaIndex = 10;
      const data = s.data;
      this.coatData.set(copy, data);
      s.overlays.push(copy);
    }
    if (picked[0]) {
      const [y0, y1, cx, cz] = this.shape(picked[0]);
      s.data.box.set(y0, y1, cx, cz);
    }
  }

  /** Bas et haut « utiles » d'un corps : les fanes et antennes ne comptent pas. */
  private shape(mesh: Mesh): [number, number, number, number] {
    const key = mesh.geometry?.uniqueId ?? mesh.uniqueId;
    let b = this.bounds.get(key);
    if (b) return b;
    const box = mesh.getBoundingInfo().boundingBox;
    const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!;
    const cx = box.center.x;
    const cz = box.center.z;
    const y0 = box.minimum.y;
    const h = box.maximum.y - y0 || 1;
    const N = 20;
    const r = new Array<number>(N).fill(0);
    for (let i = 0; i < pos.length; i += 3) {
      const k = Math.min(N - 1, Math.floor(((pos[i + 1] - y0) / h) * N));
      r[k] = Math.max(r[k], Math.hypot(pos[i] - cx, pos[i + 2] - cz));
    }
    const max = Math.max(...r);
    let top = N - 1;
    while (top > 0 && r[top] < max * 0.5) top--;
    b = [y0, y0 + ((top + 1) / N) * h, cx, cz];
    this.bounds.set(key, b);
    return b;
  }

  private undress(s: Stat): void {
    for (const m of s.overlays) if (!m.isDisposed()) m.dispose(true, false);
    s.overlays = [];
  }

  private restore(s: Stat): void {
    const root = s.target.root;
    if (root.isDisposed()) return;
    if (root.scaling.x === s.lastScale) root.scaling.setAll(s.baseScale);
    if (root.position.y === s.lastY) root.position.y = s.baseY;
  }

  /** La sauce nappe l'ennemi pendant `duration` secondes (deux sauces au plus). */
  apply(target: SauceTarget, sauce: SauceId, duration = 6): void {
    const s = this.stat(target);
    this.dress(s);
    const had = s.sauces.find((a) => a.sauce === sauce);
    if (had) had.left = duration;
    else {
      s.sauces.push({ sauce, left: duration });
      if (s.sauces.length > 2) s.sauces.shift();
      s.age = 0;
    }
  }

  /** Sauce consommée (par une réaction) ou effet terminé. */
  remove(target: SauceTarget, sauce?: SauceId): void {
    const s = this.stats.get(target);
    if (s) s.sauces = sauce ? s.sauces.filter((a) => a.sauce !== sauce) : [];
  }

  /** L'ennemi disparaît : nappe, gonflement et coque retirés tout de suite. */
  release(target: SauceTarget): void {
    const s = this.stats.get(target);
    if (!s) return;
    this.restore(s);
    this.undress(s);
    this.stats.delete(target);
  }

  // --- Particules --------------------------------------------------------------

  private bit(lot: LotName, x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, c: RGB, o: Partial<Bit> = {}): void {
    if (this.bits.length > (this.low ? 320 : 760)) return;
    this.bits.push({ lot, x, y, z, vx, vy, vz, g: 0, age: 0, life, size, grow: 0, stretch: 0, c, a: 1, floor: 0.03, stick: false, ...o });
  }

  private timer(dur: number, run: Timer['run'], end?: () => void, delay = 0): void {
    this.timers.push({ t: -delay, dur, run, end });
  }

  private after(delay: number, fn: () => void): void {
    this.timers.push({ t: -delay, dur: 0, run: () => {}, end: fn });
  }

  /** Flaque au sol, à la couleur de la sauce. */
  puddle(sauce: SauceId, at: Vector3, radius = 0.6, life = 4.5): void {
    this.pond(T[sauce].c, at.x, at.z, radius, life);
  }

  private pond(c: RGB, x: number, z: number, r: number, life = 4.5): void {
    if (this.puddles.length >= 36) this.puddles.shift();
    this.puddles.push({ x, z, r, age: 0, life, c, rot: Math.random() * 6.3 });
  }

  /** Éclaboussure à l'impact, avec sa flaque. */
  splash(sauce: SauceId, at: Vector3, radius = 0.5): void {
    const t = T[sauce];
    // Éclaboussures contenues : on doit toujours voir le visage de l'ennemi.
    const net = ecranEtroit() ? 0.6 : 1;
    for (let i = 0; i < this.q(Math.round(9 * net)); i++) {
      const a = rnd(0, 6.3);
      const v = rnd(1, 3.4);
      this.bit('drop', at.x, at.y + rnd(-0.1, 0.15), at.z - radius * 0.6, Math.cos(a) * v, rnd(0.6, 4), Math.sin(a) * v * 0.6, rnd(0.4, 0.65), rnd(0.05, 0.11) * net, pick(sauce), { g: 13, stretch: 0.14, stick: true });
    }
    // Gerbe d'impact : une grosse tache qui s'écrase, des doigts inégaux autour.
    this.bit('drop', at.x, at.y, at.z - radius * 0.8, 0, 0, 0, 0.09, 0.17 * net, t.c, { grow: 0.6 });
    const turn = rnd(0, 6.3);
    for (let i = 0; i < this.q(Math.round(6 * net)); i++) {
      const a = turn + (i / 6) * 6.283 + rnd(-0.25, 0.25);
      const v = rnd(1.6, 4.6);
      this.bit('drop', at.x + Math.cos(a) * 0.1, at.y + Math.sin(a) * 0.1, at.z - radius, Math.cos(a) * v, Math.sin(a) * v, -0.2, rnd(0.12, 0.24), rnd(0.06, 0.12), i % 3 ? t.c : t.l, { g: 6, stretch: 0.32 });
    }
    if (sauce === 'piquante') this.sparks(at, 10);
    if (sauce === 'chien') for (let i = 0; i < this.q(12); i++) this.herbe(at.x, at.y, at.z - radius * 0.8);
    if (sauce === 'cocoGivree') {
      for (let i = 0; i < this.q(14); i++) this.flocon(at.x + rnd(-radius, radius), at.y + rnd(-0.4, 0.6), at.z - radius * rnd(0.7, 1.1));
      this.star(at.x, at.y + 0.3, at.z - radius, 0.55);
    }
    if (sauce === 'boucanee') for (let i = 0; i < this.q(9); i++) this.smoke(at.x + rnd(-0.4, 0.4), at.y + rnd(-0.3, 0.3), at.z - radius * rnd(0.6, 1), rnd(0.28, 0.5), T.boucanee.d, 0.55);
    if (sauce === 'mousse') for (let i = 0; i < this.q(Math.round(5 * net)); i++) this.bubble(at.x + rnd(-0.4, 0.4), at.y + rnd(-0.3, 0.4), at.z - radius * rnd(0.6, 1), rnd(0.1, 0.24), rnd(0.5, 1.1));
    if (sauce === 'acide') for (let i = 0; i < this.q(Math.round(3 * net)); i++) this.fizz(at.x + rnd(-0.4, 0.4), at.y + rnd(-0.3, 0.3), at.z - radius * rnd(0.7, 1.1));
    this.pond(t.c, at.x + rnd(-0.2, 0.2), at.z - 0.15, radius * rnd(1.5, 2.1));
  }

  private sparks(at: Vector3, n: number): void {
    for (let i = 0; i < this.q(n); i++) {
      this.bit('glow', at.x + rnd(-0.1, 0.1), at.y, at.z - 0.2, rnd(-3, 3), rnd(0, 4), rnd(-1.5, 0.5), rnd(0.25, 0.5), rnd(0.05, 0.1), Math.random() < 0.5 ? FLAME_HOT : FLAME, { g: 9, stretch: 0.6 });
    }
  }

  private bubble(x: number, y: number, z: number, size: number, life: number): void {
    this.bit('veil', x, y, z, rnd(-0.25, 0.25), rnd(0.1, 0.7), rnd(-0.1, 0.1), life, size, T.mousse.c, { a: 0.72, grow: 0.5 });
  }

  /** Acide : une volute qui monte en serpentant (jamais de gouttes). */
  private fizz(x: number, y: number, z: number): void {
    this.bit('puff', x, y, z, rnd(-0.15, 0.15), rnd(0.45, 1), 0, rnd(0.6, 0.95), rnd(0.11, 0.19) * (ecranEtroit() ? 0.75 : 1), Math.random() < 0.5 ? T.acide.l : VAPEUR, { a: 0.42, grow: 1.1 });
  }

  private flame(x: number, y: number, z: number, size: number): void {
    const hot = Math.random();
    this.bit('glow', x, y, z, rnd(-0.15, 0.15), rnd(0.6, 1.5), 0, rnd(0.25, 0.5), size, hot < 0.3 ? FLAME_HOT : hot < 0.8 ? FLAME : FLAME_RED, { a: 0.85, grow: -0.6 });
  }

  private smoke(x: number, y: number, z: number, size: number, c: RGB = SMOKE, a = 0.3): void {
    // Volutes sans reflet : avec les bulles, la fumée aurait l'air savonneuse.
    this.bit('glow', x, y, z, rnd(-0.2, 0.2), rnd(0.5, 0.9), 0, rnd(0.8, 1.3), size * 0.9, c, { a, grow: 1.1 });
  }

  // --- Tirs --------------------------------------------------------------------

  /**
   * Jet de sauce du pistolet (`from`) à la cible. `onHit` est appelé à l'arrivée ;
   * l'éclaboussure est automatique. Renvoie la durée du vol (s).
   */
  shoot(sauce: SauceId, from: Vector3, target: SauceTarget, onHit?: () => void): number {
    const start = from.clone();
    // La forme du jet suit le geste ; les couleurs et ce qu'il sème, la sauce.
    const forme = gesteDe(sauce);
    const flight = forme === 'salee' ? 0.16 : forme === 'grasse' || forme === 'mousse' ? 0.3 : 0.23;
    const t = T[sauce];
    const to = new Vector3();
    const aim = () => {
      this.center(target, to);
      to.x -= target.radius * 0.55;
      to.y += target.height * 0.12;
      to.z -= target.radius * 0.3;
    };
    // L'acide part en cloche (par-dessus l'épaule de Gaspard), la grasse file au ras du sol.
    const arc = { piquante: 0.12, acide: 1.35, grasse: -0.4, sucree: 0.45, salee: 0.1, mousse: 0.4 }[forme];
    const at = (u: number, out: Vector3): Vector3 => {
      Vector3.LerpToRef(start, to, u, out);
      out.y += Math.sin(Math.PI * u) * arc;
      // La sucrée s'enroule en spirale autour de sa trajectoire.
      if (sauce === 'sucree') {
        const r = 0.24 * Math.sin(Math.PI * u);
        out.y += Math.cos(u * 17) * r;
        out.z += Math.sin(u * 17) * r;
      }
      if (out.y < 0.06) out.y = 0.06;
      return out;
    };
    // Le jet est un chapelet : la tête avance, la queue la suit.
    const tail = forme === 'sucree' ? 0.95 : 0.55;
    const head = new Vector3();
    const prev = new Vector3();
    let hit = false;
    let emit = 0;
    this.timer(flight * (1 + tail), (_k, time, dt) => {
      aim();
      const u = time / flight;
      const n = forme === 'sucree' ? 14 : forme === 'mousse' ? 6 : 9;
      const fin = ecranEtroit() ? 0.65 : 0.82;
      const base = fin * { piquante: 0.14, acide: 0.135, grasse: 0.2, sucree: 0.11, salee: 0.085, mousse: 0.2 }[forme];
      for (let i = 0; i < n; i++) {
        const v = u - (i / n) * tail;
        if (v < 0 || v > 1) continue;
        at(v, head);
        at(Math.max(0, v - 0.06), prev);
        head.subtractToRef(prev, dTmp);
        const dir = dTmp.clone();
        const wob = forme === 'sucree' || forme === 'salee' ? 0 : 0.035 * Math.sin(i * 2.3 + time * 40);
        const sz = base * (i === 0 ? 1.45 : 1 - (i / n) * 0.55) * (1 + 0.25 * Math.sin(i * 3.1 + time * 30));
        const len = forme === 'sucree' ? 3.2 : forme === 'salee' ? 2.6 : forme === 'mousse' ? 1 : 1.7;
        const c = i % 4 === 1 ? t.l : i % 5 === 3 ? t.d : t.c;
        // Ajout direct : ces gouttes sont redessinées à chaque image.
        this.frame.push([sauce === 'mousse' && i % 2 ? 'veil' : 'drop', head.x, head.y + wob, head.z, sz, sz * len, sz, c, sauce === 'mousse' && i % 2 ? 0.75 : 1, dir]);
        if (i === 0 && sauce === 'grasse') this.frame.push(['drop', head.x - 0.02, head.y + sz * 0.3, head.z - sz * 0.42, sz * 0.26, sz * 0.26, sz * 0.26, WHITE, 1, null]);
      }
      emit += dt;
      const step = ecranEtroit() ? 0.06 : 0.035;
      while (emit > step && u <= 1) {
        emit -= step;
        at(clamp01(u - rnd(0, 0.3)), head);
        if (sauce === 'chien') this.herbe(head.x, head.y, head.z);
        else if (sauce === 'cocoGivree') this.flocon(head.x + rnd(-0.15, 0.15), head.y + rnd(-0.15, 0.15), head.z);
        else if (sauce === 'boucanee') this.smoke(head.x, head.y, head.z, rnd(0.14, 0.26), T.boucanee.d, 0.5);
        else if (sauce === 'piquante') {
          this.bit('glow', head.x, head.y, head.z, rnd(-1.2, 1.2), rnd(-0.3, 1.8), rnd(-0.5, 0.5), rnd(0.15, 0.35), rnd(0.06, 0.12), Math.random() < 0.5 ? FLAME_HOT : FLAME, { g: 6, stretch: 0.5 });
        } else if (sauce === 'acide') this.fizz(head.x + rnd(-0.1, 0.1), head.y + rnd(-0.1, 0.1), head.z);
        else if (sauce === 'mousse') this.bubble(head.x + rnd(-0.12, 0.12), head.y + rnd(-0.1, 0.12), head.z, rnd(0.06, 0.16), rnd(0.3, 0.6));
        else if (sauce === 'salee') {
          if (Math.random() < 0.6) this.bit('drop', head.x, head.y, head.z, rnd(-0.6, 0.6), rnd(-0.4, 1), rnd(-0.4, 0.4), 0.3, 0.04, WHITE, { g: 8 });
        } else if (Math.random() < 0.45) {
          this.bit('drop', head.x, head.y - 0.04, head.z, rnd(-0.2, 0.2), rnd(-0.6, 0.1), 0, 0.5, rnd(0.04, 0.09), t.c, { g: 9, stretch: 0.25, stick: true });
        }
      }
      if (!hit && u >= 1) {
        hit = true;
        this.center(target, head);
        head.x -= target.radius * 0.55;
        head.y += target.height * 0.12;
        this.splash(sauce, head, target.radius);
        onHit?.();
      }
    });
    // Petit nuage à la bouche du pistolet.
    for (let i = 0; i < this.q(5); i++) this.bit('drop', start.x, start.y, start.z, rnd(0.6, 2.2), rnd(-0.8, 1.2), rnd(-0.4, 0.4), 0.18, rnd(0.05, 0.1), pick(sauce), { stretch: 0.3 });
    return flight;
  }

  // --- Secondes formes (render/sauce-formes-fx.ts) ------------------------------

  private formes_: FormesFx | null = null;

  private get formes(): FormesFx {
    return (this.formes_ ??= new FormesFx({
      frame: (lot, x, y, z, sx, sy, sz, c, a, dir) => void this.frame.push([lot, x, y, z, sx, sy, sz, c, a, dir ? dir.clone() : null]),
      bit: (lot, x, y, z, vx, vy, vz, life, size, c, o) => this.bit(lot, x, y, z, vx, vy, vz, life, size, c, o),
      timer: (dur, run, end, delay) => this.timer(dur, run, end, delay),
      pond: (c, x, z, r, life) => this.pond(c, x, z, r, life),
      star: (x, y, z, size) => this.star(x, y, z, size),
      center: (t, out) => this.center(t, out),
      suivre: (t) => void this.stat(t),
      q: (n) => this.q(n),
      etroit: ecranEtroit,
    }));
  }

  /**
   * Seconde forme : lance l'effet, renvoie l'instant (s) de chaque impact. `bec` (facultatif)
   * suit le pistolet pendant le geste (le jet continu reste accroché quand elle glisse).
   */
  tirForme(sauce: SauceId, depart: Vector3, cibles: SauceTarget[], bec?: () => Vector3): number[] {
    const fixe = depart.clone();
    return this.formes.tir(sauce, bec ?? (() => fixe), cibles);
  }

  couperJet(): void {
    this.formes_?.couperJet();
  }

  zone(genre: ZoneGenre, centre: Vector3, rayon: number, duree: number): void {
    this.formes.zone(genre, centre, rayon, duree);
  }

  zoneFin(genre: ZoneGenre): void {
    this.formes.zoneFin(genre);
  }

  bombe(cible: SauceTarget, delai: number): void {
    this.formes.bombe(cible, delai);
  }

  eclate(cible: SauceTarget, voisins: SauceTarget[]): void {
    this.formes.eclate(cible, voisins);
  }

  /** Copies dessinées pour une seule image (jets, fils, feuilles en orbite). */
  private frame: [LotName | 'pool', number, number, number, number, number, number, RGB, number, Vector3 | null][] = [];

  /** Fil visqueux entre deux points, qui pend, avec des perles qui courent. */
  private strand(a: Vector3, b: Vector3, sag: number, width: number, c: RGB, c2: RGB, grow: number, phase: number): void {
    const n = this.low ? 7 : 14;
    const at = (u: number) => new Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(Math.PI * u) * sag, a.z + (b.z - a.z) * u);
    let prev = at(0);
    for (let i = 1; i <= n; i++) {
      const u = (i / n) * grow;
      const p = at(u);
      const d = p.subtract(prev);
      const len = d.length();
      if (len > 0.001) {
        const bead = Math.max(0, Math.sin(u * 16 - phase * 9)) ** 8;
        const w = width * (1 + bead * 2.2);
        this.frame.push(['drop', (p.x + prev.x) / 2, (p.y + prev.y) / 2, (p.z + prev.z) / 2, w, len * 1.5, w, bead > 0.4 ? c2 : c, 1, d]);
      }
      prev = p;
    }
  }

  // --- Réactions ---------------------------------------------------------------

  /**
   * Réaction sur `target` ; `voisins` : ceux qu'elle atteint. `inverse` (ordre
   * inversé) : même image, en plus petit.
   */
  react(id: ReactionId, target: SauceTarget, voisins: SauceTarget[] = [], o: { inverse?: boolean; duree?: number } = {}): void {
    const k = o.inverse ? 0.65 : 1;
    this.stat(target);
    for (const v of voisins) this.stat(v);
    this.flashRing(target, id);
    if (id === 'huilePimentee') this.huilePimentee(target, voisins, k, o.duree ?? 5);
    else if (id === 'caramelisation') this.caramelisation(target, voisins, k, o.duree ?? 3);
    else if (id === 'effervescence') this.effervescence(target, voisins, k);
    else if (id === 'emulsion') this.emulsion(target, voisins, k);
    else if (id === 'marinade') this.marinade(target, voisins, k, o.duree ?? 5);
    else if (id === 'chocThermique') this.chocThermique(target, voisins, k);
    else if (id === 'boucanage') this.boucanage(target, k, o.duree ?? 5);
    else this.bonneMorsure(target, voisins, k);
  }

  /** Éclair commun à toute réaction : onde au sol et gerbe. */
  private flashRing(target: SauceTarget, id: ReactionId): void {
    const c: RGB = {
      huilePimentee: FLAME, caramelisation: AMBER, effervescence: WHITE, emulsion: VINAIGRE, marinade: hex('#c86ab0'),
      chocThermique: T.cocoGivree.d, boucanage: T.boucanee.l, bonneMorsure: T.chien.c,
    }[id];
    const o = this.center(target).clone();
    const n = this.q(28);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      const r = target.radius * 0.7;
      this.bit('drop', o.x + Math.cos(a) * r, 0.08, o.z + Math.sin(a) * r, Math.cos(a) * 4.2, 0, Math.sin(a) * 4.2, 0.28, 0.11, c, { stretch: 0.35 });
    }
    this.star(o.x + target.radius * 0.7, target.height * 0.95, o.z - target.radius, 0.75);
    this.star(o.x - target.radius * 0.8, target.height * 0.35, o.z - target.radius, 0.45);
  }

  /** Éclat en croix. */
  private star(x: number, y: number, z: number, size: number): void {
    this.glint.push({ x, y, z, sx: size, sy: size * 0.09, age: 0 }, { x, y, z, sx: size * 0.09, sy: size, age: 0 });
  }

  private huilePimentee(target: SauceTarget, voisins: SauceTarget[], k: number, duree: number): void {
    const ignite = (t: SauceTarget, big: number) => {
      const s = this.stat(t);
      this.dress(s);
      s.burn = duree * k;
      const c = this.center(t);
      this.pond(FLAME_RED, c.x, c.z, t.radius * 3.2 * k, duree * k);
      // L'embrasement : une colonne de flammes qui retombe en quelques secondes.
      let emit = 0;
      this.timer(0.9 * big, (u, _time, dt) => {
        emit += dt * (this.low ? 45 : 110) * (1 - u * 0.7) * big;
        const p = this.center(t);
        while (emit >= 1) {
          emit--;
          const a = rnd(0, 6.3);
          const r = Math.sqrt(Math.random()) * t.radius * 1.25;
          // Plus haut derrière : le visage reste lisible.
          const back = Math.sin(a) > -0.1;
          this.bit('glow', p.x + Math.cos(a) * r, back ? rnd(0, t.height * 0.5) : rnd(0, t.height * 0.08), p.z + Math.sin(a) * r, rnd(-0.3, 0.3), rnd(1.2, 3) * (back ? big : 0.3), 0, rnd(0.22, 0.45), rnd(0.24, 0.48) * k * big * (back ? 1 : 0.65), Math.random() < 0.2 ? FLAME_HOT : Math.random() < 0.65 ? FLAME : FLAME_RED, { a: 0.85, grow: -0.5 });
        }
      });
      for (let i = 0; i < this.q(6); i++) this.after(rnd(0.2, 1.2), () => this.smoke(c.x + rnd(-0.3, 0.3), t.height * 1.15, c.z + 0.2, rnd(0.25, 0.45), [0.2, 0.14, 0.12], 0.4));
      this.sparks(c, 16);
    };
    ignite(target, 1.25 * k);
    // Le feu court au sol d'un ennemi à l'autre.
    let from = target;
    let delay = 0.3;
    for (const v of voisins) {
      const a = this.center(from).clone();
      const b = this.center(v).clone();
      const hop = 0.24;
      let emit = 0;
      this.pond(HUILE, (a.x + b.x) / 2, (a.z + b.z) / 2, Math.min(1.6, Vector3.Distance(a, b) * 0.6), 2.5);
      this.timer(hop, (u, _t, dt) => {
        emit += dt * (this.low ? 60 : 150);
        while (emit >= 1) {
          emit--;
          const w = clamp01(u - rnd(0, 0.2));
          const y = 0.04 + Math.sin(Math.PI * w) * 0.5;
          this.bit('glow', a.x + (b.x - a.x) * w + rnd(-0.1, 0.1), y, a.z + (b.z - a.z) * w + rnd(-0.1, 0.1), 0, rnd(0.4, 1.2), 0, rnd(0.3, 0.55), rnd(0.2, 0.42) * k, Math.random() < 0.3 ? FLAME_HOT : FLAME, { a: 0.9, grow: -0.6 });
        }
      }, () => ignite(v, 0.85 * k), delay);
      delay += hop;
      from = v;
    }
  }

  private caramelisation(target: SauceTarget, voisins: SauceTarget[], k: number, duree: number): void {
    const glaze = (t: SauceTarget, d: number) => {
      const s = this.stat(t);
      s.shell = d;
      s.shellAge = 0;
      const c = this.center(t);
      this.pond(AMBER, c.x, c.z, t.radius * 3, d + 1);
      // Le sucre monte en filets depuis le sol.
      for (let i = 0; i < this.q(18); i++) {
        const a = rnd(0, 6.3);
        const r = t.radius * 1.35;
        this.bit('drop', c.x + Math.cos(a) * r, 0.1, c.z + Math.sin(a) * r, -Math.cos(a) * r * 1.4, rnd(2, 4.5), -Math.sin(a) * r * 1.4, rnd(0.25, 0.4), rnd(0.07, 0.12), Math.random() < 0.5 ? AMBER : AMBER_DARK, { g: 8, stretch: 0.3 });
      }
    };
    glaze(target, duree * k);
    voisins.forEach((v, i) => this.after(0.2 * (i + 1), () => glaze(v, duree * k * 0.6)));
  }

  /** Un effet saute d'un ennemi à un voisin : une gerbe en cloche, puis une tache. */
  spread(from: SauceTarget, to: SauceTarget, what: 'feu' | 'corrosion' | 'glisse'): void {
    const sauce: SauceId = what === 'feu' ? 'piquante' : what === 'corrosion' ? 'acide' : 'grasse';
    this.stat(from);
    this.stat(to);
    const a = this.center(from).clone();
    const b = this.center(to).clone();
    for (let i = 0; i < this.q(9); i++) {
      this.after(i * 0.02, () => {
        const T2 = 0.28;
        if (what === 'feu') this.flame(a.x, a.y, a.z, 0.3);
        this.bit('drop', a.x, a.y, a.z - 0.2, (b.x - a.x) / T2, (b.y - a.y) / T2 + 5 * T2, (b.z - a.z) / T2, T2, 0.11, pick(sauce), { g: 10, stretch: 0.1 });
      });
    }
    this.after(0.45, () => this.splash(sauce, this.center(to), to.radius * 0.7));
  }

  /** La coque de caramel casse (coup lourd) ; sans effet s'il n'y en a pas. */
  shatter(target: SauceTarget): void {
    const s = this.stats.get(target);
    if (!s || s.shell <= 0) return;
    s.shell = 0;
    const c = this.center(target);
    const rx = target.radius * 1.3;
    const ry = target.height * 0.56;
    for (let i = 0; i < this.q(34); i++) {
      const a = rnd(0, 6.3);
      const b = rnd(-1.2, 1.4);
      const x = Math.cos(a) * Math.cos(b);
      const y = Math.sin(b);
      const z = Math.sin(a) * Math.cos(b);
      this.bit('drop', c.x + x * rx, Math.max(0.1, c.y + y * ry), c.z + z * rx, x * rnd(2.5, 5), y * 3 + rnd(1, 3), z * rnd(1.5, 3), rnd(0.6, 1), rnd(0.1, 0.24), Math.random() < 0.6 ? AMBER : Math.random() < 0.5 ? AMBER_DARK : T.sucree.l, { g: 14, stretch: 0.22, stick: true });
    }
    this.star(c.x, c.y, c.z - rx, rx * 3);
    this.star(c.x + rx * 0.7, c.y + ry * 0.6, c.z - rx, rx * 1.4);
  }

  private effervescence(target: SauceTarget, voisins: SauceTarget[], k: number): void {
    const c0 = this.center(target).clone();
    const R = target.radius;
    const top = target.height * 0.92;
    let emit = 0;
    this.pond(T.mousse.c, c0.x, c0.z, (R * 3 + 1.6) * k, 3.5);
    // Le volcan : un cône de bulles qui jaillit du sommet et retombe.
    this.timer(1.1, (u, _t, dt) => {
      emit += dt * (this.low ? 55 : 130) * (1 - u * 0.6) * k;
      const c = this.center(target);
      while (emit >= 1) {
        emit--;
        const a = rnd(0, 6.3);
        const v = rnd(0.3, 1.7);
        const size = rnd(0.1, 0.3) * k;
        const col = Math.random() < 0.78 ? T.mousse.c : T.mousse.d;
        if (Math.random() < 0.7) this.bit('drop', c.x + Math.cos(a) * R * 0.3, top, c.z + Math.sin(a) * R * 0.3, Math.cos(a) * v, rnd(2.4, 6) * k, Math.sin(a) * v * 0.6, rnd(0.6, 1), size, col, { g: 11, stick: true, grow: 0.25 });
        else this.bubble(c.x + rnd(-R, R), top + rnd(0, 0.9), c.z + rnd(-R, R), size * 1.2, rnd(0.4, 0.9));
      }
    });
    // Le bourrelet de mousse au pied, et la vague vers les voisins.
    const mound = (t: SauceTarget, delay: number, s: number) => {
      this.after(delay, () => {
        const c = this.center(t);
        for (let i = 0; i < this.q(26); i++) {
          const a = rnd(0, 6.3);
          const r = t.radius * rnd(0.9, 1.6);
          this.bit('drop', c.x + Math.cos(a) * r, 0.06, c.z + Math.sin(a) * r, Math.cos(a) * rnd(0.1, 0.6), rnd(0.1, 0.8), Math.sin(a) * rnd(0.1, 0.4), rnd(1.1, 1.8), rnd(0.14, 0.34) * s, Math.random() < 0.8 ? T.mousse.c : T.mousse.d, { g: 2, grow: -0.3 });
        }
      });
    };
    mound(target, 0.1, k);
    for (const v of voisins) {
      const b = this.center(v).clone();
      for (let i = 0; i < this.q(16); i++) {
        const u = i / 16;
        this.after(u * 0.3, () => this.bit('drop', c0.x + (b.x - c0.x) * u, 0.1, c0.z + (b.z - c0.z) * u, rnd(-0.2, 0.2), rnd(0.6, 1.6), rnd(-0.2, 0.2), 0.8, rnd(0.18, 0.36) * k, T.mousse.c, { g: 4 }));
      }
      mound(v, 0.32, k * 0.85);
    }
  }

  private emulsion(target: SauceTarget, voisins: SauceTarget[], k: number): void {
    const c = this.center(target);
    for (let i = 0; i < this.q(30); i++) {
      const a = rnd(0, 6.3);
      this.bit('drop', c.x + Math.cos(a) * 0.2, c.y + rnd(-0.3, 0.6), c.z - target.radius * 0.7, Math.cos(a) * rnd(1, 3), rnd(0, 3), Math.sin(a), rnd(0.4, 0.8), rnd(0.07, 0.16), i % 2 ? VINAIGRE : HUILE, { g: 7, stick: true });
    }
    // Un tourbillon bicolore autour de la cible.
    this.timer(1.6 * k, (u, time) => {
      const p = this.center(target);
      const n = this.low ? 8 : 18;
      for (let i = 0; i < n; i++) {
        const a = time * 9 + (i / n) * 6.283;
        const r = target.radius * (1.35 - 0.2 * Math.sin(u * 3.14));
        const y = 0.15 + ((i / n + time * 0.5) % 1) * target.height;
        const sz = 0.11 * (1 - u * u) * k;
        dTmp.set(-Math.sin(a), 0.3, Math.cos(a));
        this.frame.push(['drop', p.x + Math.cos(a) * r, y, p.z + Math.sin(a) * r, sz, sz * 2.6, sz, i % 2 ? VINAIGRE : HUILE, 1, dTmp.clone()]);
      }
    });
    // Les fils de vinaigrette vers les voisins (et de voisin à voisin).
    let from = target;
    voisins.forEach((v, i) => {
      const src = i < 2 ? target : from;
      from = v;
      this.timer(1.7 * k, (u, time) => {
        const a = this.center(src).clone();
        const b = this.center(v).clone();
        a.z -= src.radius * 0.6;
        b.z -= v.radius * 0.6;
        const grow = clamp01(u / 0.2);
        const thin = 1 - clamp01((u - 0.75) / 0.25);
        this.strand(a, b, 0.35 + 0.4 * u, 0.085 * thin * k, HUILE, VINAIGRE, grow, time);
        a.y += 0.3;
        b.y += 0.15;
        this.strand(a, b, -0.3 + 0.5 * u, 0.055 * thin * k, VINAIGRE, HUILE, grow, time + 0.3);
      }, undefined, 0.12 + i * 0.08);
      this.after(0.45 + i * 0.08, () => {
        const b = this.center(v);
        this.splash('grasse', b, v.radius * 0.7);
        this.splash('acide', b, v.radius * 0.7);
      });
    });
  }

  private marinade(target: SauceTarget, voisins: SauceTarget[], k: number, duree: number): void {
    const soak = (t: SauceTarget, d: number) => {
      const s = this.stat(t);
      this.dress(s);
      s.marinade = d;
      const c = this.center(t);
      this.pond(BRINE, c.x, c.z, t.radius * 3.4, d + 0.5);
      // La saumure monte : une vague violette tout autour, sel qui tombe du ciel.
      for (let i = 0; i < this.q(22); i++) {
        const a = rnd(0, 6.3);
        const r = t.radius * 1.3;
        this.bit('veil', c.x + Math.cos(a) * r, 0.1, c.z + Math.sin(a) * r, 0, rnd(1.2, 2.8), 0, rnd(0.35, 0.6), rnd(0.14, 0.3), BRINE, { a: 0.75, g: 5 });
      }
      for (let i = 0; i < this.q(24); i++) this.after(rnd(0, 0.5), () => this.bit('drop', c.x + rnd(-t.radius, t.radius), t.height + rnd(0.4, 1.1), c.z + rnd(-t.radius, t.radius), 0, -1, 0, 0.55, rnd(0.04, 0.09), WHITE, { g: 9 }));
      // Le saladier : liquide translucide à mi-corps, laurier et grains en orbite.
      this.timer(d, (u, time) => {
        if (!this.stats.has(t) || this.stat(t).marinade <= 0) return;
        const p = this.center(t);
        const rise = clamp01(time / 0.35) * (1 - clamp01((u - 0.85) / 0.15));
        const w = t.radius * 2.75;
        const hh = Math.max(0.35, t.height * 0.32) * rise;
        this.frame.push(['veil', p.x, hh * 0.3, p.z, w, hh * (1.2 + 0.08 * Math.sin(time * 5)), w, BRINE, 0.5 * rise, null]);
        // Le bord du saladier : un cercle de verre clair.
        const m = this.low ? 12 : 22;
        for (let i = 0; i < m; i++) {
          const a = (i / m) * 6.283;
          dTmp.set(-Math.sin(a), 0, Math.cos(a));
          this.frame.push(['drop', p.x + Math.cos(a) * w * 0.52, hh * 0.86, p.z + Math.sin(a) * w * 0.52, 0.05 * rise, ((w * 3.4) / m) * rise, 0.05 * rise, GLASS, 1, dTmp.clone()]);
        }
        const n = this.low ? 3 : 6;
        for (let i = 0; i < n; i++) {
          const a = time * 1.7 + (i / n) * 6.283;
          const x = p.x + Math.cos(a) * w * 0.5;
          const z = p.z + Math.sin(a) * w * 0.5;
          const y = hh * 0.8 + 0.1 + 0.07 * Math.sin(time * 4 + i * 2);
          dTmp.set(-Math.sin(a), 0.2, Math.cos(a));
          if (i % 3 === 2) this.frame.push(['drop', x, y, z, 0.09 * rise, 0.09 * rise, 0.09 * rise, WHITE, 1, null]);
          else this.frame.push(['drop', x, y, z, 0.12 * rise, 0.3 * rise, 0.04 * rise, LEAF, 1, dTmp.clone()]);
        }
        if (Math.random() < 0.12) this.bit('veil', p.x + rnd(-w, w) * 0.4, hh * 0.7, p.z - w * 0.4, 0, rnd(0.3, 0.7), 0, 0.6, rnd(0.07, 0.14), hex('#e0b0d4'), { a: 0.8 });
      });
    };
    soak(target, duree * k);
    voisins.forEach((v, i) => this.after(0.18 * (i + 1), () => soak(v, duree * k * 0.6)));
  }

  /**
   * Ultime « Réaction en chaîne ! » : les réactions partent l'une après l'autre,
   * reliées par un éclair violet et citron. `onStep` : au moment de chacune (dégâts,
   * son). Renvoie la durée de la cascade (s).
   */
  ultimate(steps: UltimateStep[], onStep?: (i: number, step: UltimateStep) => void): number {
    const gap = 0.2;
    const violet = hex('#9b4dff');
    const lime = hex('#c8f53a');
    steps.forEach((step, i) => {
      this.stat(step.cible);
      this.after(0.25 + i * gap, () => {
        if (i > 0) {
          const a = this.center(steps[i - 1].cible).clone();
          const b = this.center(step.cible).clone();
          a.y = steps[i - 1].cible.height * 1.15;
          b.y = step.cible.height * 1.15;
          this.timer(0.55, (u, time) => this.strand(a, b, -0.9, 0.17 * (1 - u * u), violet, lime, clamp01(u * 4), time * 3));
        }
        this.react(step.reaction, step.cible, step.voisins ?? []);
        const c = this.center(step.cible);
        for (let j = 0; j < this.q(20); j++) {
          const a = (j / 20) * 6.283;
          this.bit('drop', c.x + Math.cos(a) * 0.3, step.cible.height * 1.15 + Math.sin(a) * 0.3, c.z - step.cible.radius, Math.cos(a) * 4, Math.sin(a) * 4, 0, 0.3, 0.13, j % 2 ? violet : lime, { stretch: 0.3 });
        }
        onStep?.(i, step);
      });
    });
    // Bouquet final : toute la ligne saute en même temps.
    const end = 0.25 + steps.length * gap + 0.25;
    this.after(end, () => {
      for (const step of steps) {
        const c = this.center(step.cible);
        const r = step.cible.radius;
        this.star(c.x, step.cible.height * 1.2, c.z - r, 1.1);
        for (let j = 0; j < this.q(22); j++) {
          const a = (j / 22) * 6.283;
          this.bit('drop', c.x + Math.cos(a) * r, 0.1, c.z + Math.sin(a) * r, Math.cos(a) * 6, 0, Math.sin(a) * 6, 0.32, 0.15, j % 2 ? violet : lime, { stretch: 0.35 });
        }
        for (let j = 0; j < this.q(10); j++) this.bit('drop', c.x + rnd(-r, r), c.y + rnd(0, 0.6), c.z - r * 0.5, rnd(-2, 2), rnd(3, 7), rnd(-1, 1), rnd(0.6, 0.9), rnd(0.08, 0.16), j % 2 ? violet : lime, { g: 12, stretch: 0.2 });
      }
    });
    return end + 0.8;
  }

  // --- La Cambuse : chien, coco givrée, boucanée et leurs réactions -------------

  /** Un brin haché : oignon-pays vert ou piment rouge. */
  private herbe(x: number, y: number, z: number): void {
    const c = Math.random() < 0.65 ? (Math.random() < 0.5 ? T.chien.c : T.chien.d) : T.chien.l;
    this.bit('drop', x, y, z, rnd(-1.6, 1.6), rnd(0.2, 2.6), rnd(-0.8, 0.4), rnd(0.45, 0.85), rnd(0.055, 0.1), c, { g: 9, stretch: 0.3, stick: true });
  }

  /** Un cristal de givre qui tombe lentement. */
  private flocon(x: number, y: number, z: number): void {
    this.bit('drop', x, y, z, rnd(-0.3, 0.3), rnd(-0.6, 0.3), rnd(-0.2, 0.2), rnd(0.5, 1), rnd(0.04, 0.085), Math.random() < 0.5 ? WHITE : T.cocoGivree.d, { g: 0.6 });
  }

  private etatsCambuse(s: Stat, t: SauceTarget, c: Vector3, R: number): void {
    const has = (id: SauceId) => s.sauces.some((a) => a.sauce === id && a.left > 0.3);
    const front = c.z - R * 0.85;
    if (has('chien')) {
      // Mordant : trois petites dents vertes qui claquent au-dessus de lui.
      const y = t.height * 1.08 + 0.06 * Math.abs(Math.sin(this.time * 8));
      for (let i = -1; i <= 1; i++) this.bit('drop', c.x + i * 0.17, y, front, 0, -1.4, 0, 0.13, 0.085, i ? T.chien.c : T.chien.l, { stretch: 0.6 });
      if (Math.random() < 0.3) this.herbe(c.x + rnd(-R, R), c.y + rnd(0, 0.5), front);
    }
    if (has('cocoGivree')) {
      // Une buée blanche et des aiguilles de glace au pied.
      this.flocon(c.x + (Math.random() < 0.5 ? -1 : 1) * R * rnd(0.6, 1.3), t.height * rnd(0.5, 1.2), front);
      const a = rnd(0, 6.3);
      this.bit('drop', c.x + Math.cos(a) * R * 1.2, 0.14, c.z + Math.sin(a) * R, 0, 0, 0, 0.6, rnd(0.07, 0.13), T.cocoGivree.d);
      if (Math.random() < 0.3) this.smoke(c.x + rnd(-R, R), c.y, front, 0.22, T.cocoGivree.c, 0.3);
    }
    if (has('boucanee')) {
      // La fumée lui colle à la tête : il n'y voit plus.
      this.smoke(c.x + rnd(-R, R) * 0.9, t.height * rnd(0.72, 1.05), front, rnd(0.24, 0.42), Math.random() < 0.6 ? T.boucanee.d : T.boucanee.c, 0.5);
    }
  }

  /** Craquement : le givre éclate en échardes, des éclairs de fêlure courent aux voisins. */
  private chocThermique(target: SauceTarget, voisins: SauceTarget[], k: number): void {
    const burst = (t: SauceTarget, big: number) => {
      const c = this.center(t).clone();
      const z = c.z - t.radius;
      for (let i = 0; i < this.q(30); i++) {
        const a = (i / 30) * 6.283 + rnd(-0.1, 0.1);
        const v = rnd(2.5, 6) * big;
        this.bit('drop', c.x, c.y, z, Math.cos(a) * v, Math.sin(a) * v + 1, rnd(-1, 0.5), rnd(0.3, 0.6), rnd(0.07, 0.17) * big, i % 3 === 0 ? FLAME : i % 3 === 1 ? WHITE : T.cocoGivree.d, { g: 9, stretch: 0.22 });
      }
      this.star(c.x, c.y, z, t.height * 1.3 * big);
      // Fêlures en zigzag.
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257 + 0.3;
        let prev = new Vector3(c.x, c.y, z - 0.1);
        for (let i = 1; i <= 4; i++) {
          const r = (i / 4) * t.height * 0.85 * big;
          const p = new Vector3(c.x + Math.cos(a) * r + (i % 2 ? 0.1 : -0.1), c.y + Math.sin(a) * r, z - 0.1);
          const d = p.subtract(prev);
          const len = d.length();
          const at = p.add(prev).scale(0.5);
          this.timer(0.35, (u) => this.frame.push(['drop', at.x, at.y, at.z, 0.05 * (1 - u), len * 1.3, 0.05 * (1 - u), j % 2 ? WHITE : T.cocoGivree.d, 1, d]), undefined, i * 0.02);
          prev = p;
        }
      }
      this.pond(T.cocoGivree.d, c.x, c.z, t.radius * 3 * big, 2.5);
      for (let i = 0; i < this.q(6); i++) this.smoke(c.x + rnd(-0.4, 0.4), c.y, z, rnd(0.25, 0.45), T.cocoGivree.c, 0.5);
    };
    burst(target, 1.15 * k);
    voisins.forEach((v, i) => this.after(0.14 * (i + 1), () => burst(v, 0.8 * k)));
  }

  /** Boucanage : une colonne de fumée de bois, le sel qui crépite, une corde nouée autour. */
  private boucanage(target: SauceTarget, k: number, duree: number): void {
    const c0 = this.center(target).clone();
    this.pond(T.boucanee.d, c0.x, c0.z, target.radius * 3.4 * k, duree * k);
    let emit = 0;
    this.timer(1.2, (u, _t, dt) => {
      emit += dt * (this.low ? 14 : 30) * (1 - u * 0.5) * k;
      const c = this.center(target);
      while (emit >= 1) {
        emit--;
        this.bit('glow', c.x + rnd(-0.3, 0.3), rnd(0.1, 0.5), c.z + rnd(0, 0.4), rnd(-0.2, 0.2), rnd(1.6, 3.2), 0, rnd(0.6, 1.1), rnd(0.35, 0.6) * k, Math.random() < 0.5 ? T.boucanee.d : T.boucanee.c, { a: 0.55, grow: 0.9 });
        if (Math.random() < 0.6) this.bit('drop', c.x + rnd(-0.5, 0.5), target.height + rnd(0.3, 0.9), c.z - target.radius, 0, -1.5, 0, 0.5, rnd(0.05, 0.09), WHITE, { g: 9, stick: true });
      }
    });
    // Deux tours de ficelle qui se serrent : plus rien n'entre, pas même un soin.
    this.timer(duree * k, (u, time) => {
      if (!this.stats.has(target)) return;
      const c = this.center(target);
      const n = this.low ? 14 : 24;
      const tight = 1 + 0.7 * Math.max(0, 1 - time / 0.25);
      for (let r = 0; r < 2; r++) {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 6.283 + time * (r ? -1.5 : 1.5);
          dTmp.set(-Math.sin(a), 0, Math.cos(a));
          const w = 0.055 * (1 - u * u * u);
          this.frame.push(['drop', c.x + Math.cos(a) * target.radius * 1.2 * tight, target.height * (0.3 + r * 0.32), c.z + Math.sin(a) * target.radius * 1.2 * tight, w, target.radius * (8 / n), w, i % 2 ? T.boucanee.l : T.boucanee.d, 1, dTmp.clone()]);
        }
      }
    });
  }

  /** Une mâchoire d'herbes et de piment qui claque sur la cible puis bondit sur ses voisins. */
  private bonneMorsure(target: SauceTarget, voisins: SauceTarget[], k: number): void {
    const bite = (t: SauceTarget, big: number) => {
      const c0 = this.center(t);
      const z = c0.z - t.radius - 0.1;
      this.timer(0.55, (_u, time) => {
        const c = this.center(t);
        const open = Math.max(0, 1 - time / 0.16) * 0.9 + 0.08;
        const w = t.radius * 2.6 * big;
        const size = Math.max(0.6, t.height * 0.55) * big;
        const gone = 1 - clamp01((time - 0.38) / 0.17);
        for (const side of [1, -1]) {
          for (let i = 0; i < 5; i++) {
            const x = c.x + (i - 2) * w * 0.22;
            const y = c.y + side * (open * size + size * 0.3 - Math.abs(i - 2) * 0.03);
            dTmp.set(0, -side, 0);
            this.frame.push(['drop', x, y, z, 0.17 * big * gone, 0.42 * big * gone, 0.1, i % 2 ? T.chien.c : WHITE, 1, dTmp.clone()]);
            this.frame.push(['drop', x, y + side * 0.2 * big, z + 0.02, 0.24 * big * gone, 0.15 * big * gone, 0.1, i % 2 ? T.chien.d : T.chien.l, 1, null]);
          }
        }
      });
      // Les crocs restent un moment au-dessus de lui : le Mordant est passé par là.
      this.timer(4, (u, time) => {
        if (!this.stats.has(t)) return;
        const c = this.center(t);
        const y = t.height * 1.1 + 0.05 * Math.abs(Math.sin(time * 7));
        for (let i = -1; i <= 1; i++) this.frame.push(['drop', c.x + i * 0.15, y, c.z - t.radius, 0.08 * (1 - u * u * u), 0.17 * (1 - u * u * u), 0.06, i ? T.chien.c : T.chien.l, 1, null]);
      }, undefined, 0.55);
      this.after(0.16, () => {
        const c = this.center(t);
        for (let i = 0; i < this.q(16); i++) this.herbe(c.x, c.y, z);
        this.star(c.x, c.y, z - 0.1, w0 * big);
        this.pond(T.chien.c, c.x, c.z, t.radius * 2.6, 2.5);
      });
    };
    const w0 = 0.9;
    bite(target, 1.1 * k);
    const a = this.center(target).clone();
    voisins.forEach((v, i) => {
      const b = this.center(v).clone();
      const hop = 0.26;
      for (let j = 0; j < this.q(10); j++) {
        this.after(0.2 + i * 0.12 + j * 0.018, () => this.bit('drop', a.x, a.y, a.z - 0.3, (b.x - a.x) / hop, (b.y - a.y) / hop + 6 * hop, (b.z - a.z) / hop, hop, 0.12, j % 3 ? T.chien.c : T.chien.l, { g: 12, stretch: 0.1 }));
      }
      this.after(0.2 + i * 0.12 + hop, () => bite(v, 0.85 * k));
    });
  }

  // --- Mise à jour -------------------------------------------------------------

  update(dt: number): void {
    this.time += dt;
    for (const lot of [this.drop, this.veil, this.glow, this.shell, this.pool, this.puff]) lot.begin();

    for (let i = 0; i < this.timers.length; i++) {
      const t = this.timers[i];
      t.t += dt;
      if (t.t < 0) continue;
      if (t.t < t.dur) t.run(t.t / t.dur, t.t, dt);
      else {
        this.timers.splice(i--, 1);
        t.end?.();
      }
    }

    for (const s of this.stats.values()) this.updateStat(s, dt);

    // Flaques.
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.puddles.splice(i, 1);
        continue;
      }
      const grow = 1 - (1 - clamp01(p.age / 0.3)) ** 3;
      const a = clamp01((p.life - p.age) / (p.life * 0.3));
      const r = p.r * grow;
      // Toutes à plat, à des hauteurs un rien différentes pour ne pas scintiller.
      this.pool.add(p.x, 0.016 + i * 0.0002, p.z, r * (1 + 0.1 * Math.sin(p.rot)), 1, r * 0.72, p.c, 0.82 * a);
    }

    // Particules.
    let w = 0;
    for (const b of this.bits) {
      b.age += dt;
      if (b.age >= b.life) continue;
      this.bits[w++] = b;
      b.vy -= b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      let flat = false;
      if (b.stick && b.y < b.floor) {
        b.y = b.floor;
        b.vx = b.vy = b.vz = 0;
        b.g = 0;
        flat = true;
      } else if (b.stick && b.y <= b.floor) flat = true;
      const u = b.age / b.life;
      const size = b.size * (1 + b.grow * u) * Math.min(1, (1 - u) * 3.5);
      const speed = b.stretch ? Math.hypot(b.vx, b.vy, b.vz) : 0;
      const lot = b.lot === 'drop' ? this.drop : b.lot === 'veil' ? this.veil : this.glow;
      if (b.lot === 'puff') {
        // Serpente, s'étire en montant, apparaît puis se dissout.
        const curl = Math.sin(b.age * 5.5 + b.life * 37) * 0.09 * Math.min(1, b.age * 3);
        const fade = Math.min(1, u * 6) * (1 - u) * (1 - u * 0.3);
        this.puff.add(b.x + curl, b.y, b.z, size * (0.85 + 0.15 * Math.sin(b.age * 7)), size * 1.35, size, b.c, b.a * Math.min(1, fade * 1.4));
      } else if (b.lot === 'glow') {
        if (speed > 0.5) lot.add(b.x, b.y, b.z, size, size * (1.6 + speed * b.stretch), size, b.c, b.a * (1 - u * u), dTmp2.set(b.vx, b.vy, b.vz));
        else lot.add(b.x, b.y, b.z, size, size * 1.7, size, b.c, b.a * (1 - u * u));
      } else if (flat) lot.add(b.x, b.y, b.z, size * 1.7, size * 0.35, size * 1.4, b.c, b.a);
      else if (speed > 0.5) lot.add(b.x, b.y, b.z, size, size * (1 + speed * b.stretch), size, b.c, b.a, dTmp2.set(b.vx, b.vy, b.vz));
      else lot.add(b.x, b.y, b.z, size, size, size, b.c, b.a * (b.lot === 'veil' ? Math.min(1, (1 - u) * 2) : 1));
    }
    this.bits.length = w;

    for (let i = this.glint.length - 1; i >= 0; i--) {
      const g = this.glint[i];
      g.age += dt;
      if (g.age > 0.3) {
        this.glint.splice(i, 1);
        continue;
      }
      const k = Math.sin((g.age / 0.3) * Math.PI);
      this.drop.add(g.x, g.y, g.z, g.sx * k, g.sy * k, 0.03 * k, GLINT, 1);
    }
    for (const [lot, x, y, z, sx, sy, sz, c, a, dir] of this.frame) {
      (lot === 'drop' ? this.drop : lot === 'veil' ? this.veil : lot === 'puff' ? this.puff : lot === 'pool' ? this.pool : this.glow).add(x, y, z, sx, sy, sz, c, a, dir ?? undefined);
    }
    this.frame.length = 0;

    for (const lot of [this.drop, this.veil, this.glow, this.shell, this.pool, this.puff]) lot.end();
  }

  private updateStat(s: Stat, dt: number): void {
    const t = s.target;
    const root = t.root;
    if (root.isDisposed()) {
      this.undress(s);
      this.stats.delete(t);
      return;
    }
    s.age += dt;
    for (const a of s.sauces) a.left -= dt;
    s.sauces = s.sauces.filter((a) => a.left > 0);
    s.burn = Math.max(0, s.burn - dt);
    s.marinade = Math.max(0, s.marinade - dt);
    const has = (id: SauceId) => {
      const a = s.sauces.find((x) => x.sauce === id);
      return a ? clamp01(a.left / 0.4) : 0;
    };
    const d = s.data;
    const [first, second] = s.sauces;
    const set = (v: Vector4, a?: Active) => {
      if (a) v.set(T[a.sauce].c[0], T[a.sauce].c[1], T[a.sauce].c[2], clamp01(a.left / 0.6));
      else v.set(0, 0, 0, 0);
    };
    set(d.a, first);
    set(d.b, second);
    const burn = Math.max(has('piquante') * 0.8, clamp01(s.burn / 0.5));
    d.s.set(burn, has('acide'), has('grasse'), has('sucree'));
    d.t.set(has('salee'), clamp01(s.marinade / 0.4), s.age, this.time);

    // Gonflé : l'ennemi enfle et flotte sur place.
    const want = has('mousse') > 0 ? 1 : 0;
    s.swell += (want - s.swell) * Math.min(1, dt * 6);
    if (s.swell < 0.005 && !want) s.swell = 0;
    if (root.scaling.x !== s.lastScale) s.baseScale = root.scaling.x;
    if (root.position.y !== s.lastY) s.baseY = root.position.y;
    const puff = 1 + s.swell * (0.2 + 0.025 * Math.sin(this.time * 6));
    s.lastScale = s.baseScale * puff;
    s.lastY = s.baseY + s.swell * (0.26 + 0.07 * Math.sin(this.time * 2.4 + s.offset.y));
    root.scaling.setAll(s.lastScale);
    root.position.y = s.lastY;

    const busy = s.sauces.length > 0 || s.burn > 0 || s.marinade > 0;
    if (!busy && s.overlays.length) this.undress(s);
    else if (busy) this.dress(s);

    // Coque de caramel : se forme, se fendille, puis éclate.
    if (s.shell > 0) {
      s.shellAge += dt;
      s.shell -= dt;
      if (s.shell <= 0) {
        s.shell = 1e-6;
        this.shatter(t);
      } else this.drawShell(s);
    }

    // Ce que chaque état laisse échapper.
    s.emit += dt * (this.low ? 0.5 : 1);
    if (s.emit < 0.1) return;
    s.emit = 0;
    const c = this.center(t);
    const R = t.radius;
    // Ce qui s'échappe passe sur les côtés, pas devant le visage.
    const rx = () => c.x + (Math.random() < 0.5 ? -1 : 1) * R * rnd(0.65, 1.1);
    const front = c.z - R * 0.8;
    if (burn > 0) {
      const n = s.burn > 0 ? 4 : 1;
      for (let i = 0; i < n; i++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.flame(c.x + side * R * rnd(0.5, 1.05), rnd(0, t.height * 0.7), c.z + rnd(-0.2, 0.3), rnd(0.14, 0.3) * (s.burn > 0 ? 1.5 : 1));
      }
      this.flame(rx(), t.height * rnd(0.85, 1.05), c.z, rnd(0.14, 0.28));
      if (Math.random() < 0.25) this.smoke(rx(), t.height * 1.2, c.z + 0.1, 0.2, [0.22, 0.17, 0.15], 0.35);
    }
    if (has('acide')) {
      if (Math.random() < 0.6) this.fizz(rx(), c.y + rnd(-0.4, 0.3), front);
      if (Math.random() < 0.25) this.fizz(rx(), t.height * rnd(0.95, 1.15), front - 0.1);
    }
    if (has('grasse') && Math.random() < 0.35) {
      // Un reflet en croix qui claque : ça brille, ça glisse.
      const x = c.x + (Math.random() < 0.5 ? -1 : 1) * R * rnd(0.55, 1);
      const y = rnd(0.25, 0.95) * t.height;
      this.star(x, y, front - 0.15, 0.3);
    }
    if (has('grasse') && Math.random() < 0.3) this.bit('drop', rx(), c.y, front, 0, -0.4, 0, 0.7, 0.08, T.grasse.c, { g: 6, stretch: 0.3, stick: true });
    if (has('sucree')) {
      // Fils de caramel entre le corps et le sol.
      const hold = s.sauces.find((a) => a.sauce === 'sucree')!;
      if (hold.left > 0.4) {
        for (const side of [-1, 1]) this.bit('drop', c.x + side * R * 0.95, c.y * 0.5, c.z - 0.1, 0, 0, 0, 0.14, 0.03, T.sucree.c, { a: 1 });
        const sx = Math.random() < 0.5 ? -1 : 1;
        const x = c.x + sx * R * rnd(0.6, 1.1);
        this.bit('drop', x, c.y * rnd(0.5, 1), c.z - 0.2, 0, -0.55, 0, 0.9, 0.075, T.sucree.c, { stretch: 4, stick: true });
      }
    }
    this.etatsCambuse(s, t, c, R);
    if (has('salee') && Math.random() < 0.7) this.bit('drop', rx(), c.y + rnd(0, 0.6), front, rnd(-0.2, 0.2), 0, 0, 0.6, rnd(0.04, 0.07), WHITE, { g: 5, stick: true });
    if (has('mousse')) this.bubble(c.x + (Math.random() < 0.5 ? -1 : 1) * R * rnd(0.8, 1.2), rnd(0.05, t.height * 0.8), c.z - rnd(0, 0.3), rnd(0.09, 0.2), rnd(0.6, 1.2));
    if (s.marinade > 0 && Math.random() < 0.4) this.bit('drop', rx(), c.y + rnd(0, 0.4), front, 0, -0.3, 0, 0.6, 0.06, BRINE, { g: 7, stick: true });
  }

  private drawShell(s: Stat): void {
    const t = s.target;
    const c = this.center(t);
    const u = clamp01(s.shellAge / 0.28);
    const pop = u < 1 ? u * (2 - u) : 1;
    const tremble = s.shell < 0.45 ? 0.035 * Math.sin(this.time * 60) : 0;
    const rx = Math.max(t.radius * 2.8, t.height * 0.72) * (0.7 + 0.3 * pop);
    const ry = t.height * 1.18 * pop;
    const cx = c.x + tremble;
    const cy = ry * 0.47;
    this.shell.add(cx, cy, c.z, rx, ry, rx * 0.9, AMBER, 0.52);
    // Le pied de caramel figé, épais.
    const feet = this.low ? 7 : 12;
    for (let i = 0; i < feet; i++) {
      const a = (i / feet) * 6.283;
      this.drop.add(cx + Math.cos(a) * rx * 0.42, 0.07, c.z + Math.sin(a) * rx * 0.38, rx * 0.22, 0.14 * pop, rx * 0.22, i % 2 ? AMBER : AMBER_DARK, 1);
    }
    // Fêlures : des zigzags clairs qui s'allongent sur la face avant.
    const life = s.shellAge / (s.shellAge + s.shell);
    const cracks = Math.min(5, 1 + Math.floor(life * 6));
    for (let k = 0; k < cracks; k++) {
      let a = -1.57 + [-0.55, 0.62, -0.1, 0.95, -0.95][k];
      let b = [0.55, 0.15, -0.45, -0.25, -0.15][k];
      let prev: Vector3 | null = null;
      const n = 5;
      for (let i = 0; i <= n; i++) {
        const p = new Vector3(cx + Math.cos(a) * Math.cos(b) * rx * 0.5, cy + Math.sin(b) * ry * 0.5, c.z + Math.sin(a) * Math.cos(b) * rx * 0.46);
        if (prev) {
          const d = p.subtract(prev);
          this.drop.add((p.x + prev.x) / 2, (p.y + prev.y) / 2, (p.z + prev.z) / 2, 0.032, d.length() * 1.25, 0.032, i % 2 ? WHITE : T.sucree.l, 1, d);
        }
        prev = p;
        a += (i % 2 ? 0.26 : -0.1) * (k % 2 ? 1 : -1);
        b += (k < 2 ? -0.17 : 0.17) + (i % 2 ? 0.08 : -0.08);
      }
    }
    // Reflet franc sur le sucre.
    this.veil.add(cx - rx * 0.2, cy + ry * 0.24, c.z - rx * 0.4, rx * 0.1, ry * 0.2, rx * 0.05, WHITE, 0.55);
  }

  // --- Fin ---------------------------------------------------------------------

  /** Retire tout ce qui est à l'écran. */
  clear(): void {
    this.formes_?.clear();
    for (const s of this.stats.values()) {
      this.restore(s);
      this.undress(s);
    }
    this.stats.clear();
    this.bits.length = 0;
    this.glint.length = 0;
    this.timers.length = 0;
    this.puddles.length = 0;
    this.frame.length = 0;
    for (const lot of [this.drop, this.veil, this.glow, this.shell, this.pool, this.puff]) {
      lot.begin();
      lot.end();
    }
  }

  dispose(): void {
    this.clear();
    for (const m of this.meshes) m.dispose();
    for (const m of this.mats) m.dispose();
    this.bounds.clear();
  }
}

const dTmp2 = new Vector3();
