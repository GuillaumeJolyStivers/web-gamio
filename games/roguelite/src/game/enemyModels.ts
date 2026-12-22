import * as THREE from 'three';
import type { EnemyKind } from '../world/levelgen';
import { zoneById, type ZoneDef, type ZoneId } from '../data/zones';
import { BOSSES } from '../data/bosses';
import type { ClassId } from '../data/classes';
import { DEFAULT_OUTFIT } from '../data/outfits';
import { buildAvatar, type AvatarModel } from './avatar';
import { edgeWear, grain, pixelTexture, ps1, readable } from '../core/retro';
import { CITE_A, buildCiteEnemyA } from './cite/enemiesA';
import { buildCiteEnemyB } from './cite/enemiesB';
import { CITE_BOSSES, buildCiteBoss } from './cite/bosses';
import { PUITS_BOSSES, buildPuitsBoss } from './puits/bosses';
import { buildHost, touchUp } from './hosts';

// Modèles low-poly des ennemis, façon PS1 : textures en gros pixels par zone,
// silhouettes articulées (humanoïdes, araignées, drones, créatures), sommets calés.

export interface EnemyModel {
  root: THREE.Group;
  body: THREE.Group; // partie qui oscille / s'oriente
  legs: THREE.Object3D[];
  arms: THREE.Object3D[];
  spinners: THREE.Object3D[];
  muzzle: THREE.Object3D;
  materials: THREE.MeshStandardMaterial[];
  /** Autres matériaux propres au modèle (faisceaux, halos…), libérés avec lui. */
  others?: THREE.Material[];
  glowMat: THREE.MeshBasicMaterial;
  /** Puits (v3.0) : Lu (souvenir rejoué) : gestes saccadés, teinte violette au repos. */
  stutter?: boolean;
  /** Émission de base (rétablie après le flash d'impact). */
  emissiveBase?: THREE.Color;
  /** Modèle animé par son propre squelette (Répliques lues) : vitesse au sol, visée 0–1. */
  drive?(dt: number, speed: number, aim: number): void;
  /**
   * Couleurs de la phase du combat (0, 1, 2 ; Sand). Fondu progressif, ou immédiat si `dt` est infini ;
   * `flash` : flash d'impact en cours, l'émission affichée n'est alors pas touchée.
   */
  setPhase?(phase: number, dt: number, flash: boolean): void;
  /** Libération supplémentaire (squelette d'avatar). */
  dispose?(): void;
  /** Modèle d'opérateur sous-jacent (Répliques lues, R-0001). */
  avatar?: AvatarModel;
  /** Variante affichée (R-0001 : arme de la classe rejouée). */
  variant?(k: number): void;
}

/**
 * Boîte à outils passée aux constructeurs de modèles de la Cité (fichiers cite/*.ts).
 * Tout ce qui est ajouté à `body` (ou à `root`) est affiché ; les groupes poussés dans
 * `legs` et `arms` sont animés en rotation x, ceux de `spinners` tournent en z.
 */
export interface CiteKit {
  THREE: typeof THREE;
  mesh: typeof mesh;
  box: typeof box;
  sph: typeof sph;
  cyl: typeof cyl;
  cone: typeof cone;
  ico: typeof ico;
  oct: typeof oct;
  tor: typeof tor;
  blob: typeof blob;
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Object3D[];
  arms: THREE.Object3D[];
  spinners: THREE.Object3D[];
  muzzle: THREE.Object3D;
  /** Pierre ivoire (corps), basalte veiné (sombre), or pâle (garnitures), lueur bleu glacier. */
  mat: THREE.MeshStandardMaterial;
  dark: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  glowMat: THREE.MeshBasicMaterial;
  /** Matériaux supplémentaires créés par le modèle (passés en ps1 et libérés avec lui). */
  extra: THREE.Material[];
  leg(x: number, z: number, len: number, r: number, m?: THREE.Material): THREE.Group;
  leg2(x: number, len: number, r: number): THREE.Group;
  arm(x: number, y: number, len: number, r: number, forward?: number): THREE.Group;
  humanoid(o: { head: 'visor' | 'mask' | 'helmet' | 'hood' | 'infected'; hip?: number; width?: number; pads?: boolean; pack?: boolean; hunch?: number }): { torso: THREE.Group; torsoY: number; hip: number };
  yspin(g: THREE.Group): void;
  add(o: THREE.Object3D, parent?: THREE.Object3D): THREE.Object3D;
  elite: boolean;
  /** Animation propre au modèle (lueurs qui respirent…), appelée à chaque image : voir EnemyModel.drive. */
  drive?: EnemyModel['drive'];
  /** Couleurs par phase : voir EnemyModel.setPhase. */
  setPhase?: EnemyModel['setPhase'];
}

const geoCache = new Map<string, THREE.BufferGeometry>();
function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key);
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g as T;
}

const box = (w: number, h: number, d: number) => geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const sph = (r: number, ws = 8, hs = 6) => geo(`s${r},${ws},${hs}`, () => new THREE.SphereGeometry(r, ws, hs));
const cyl = (rt: number, rb: number, h: number, s = 6) => geo(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s));
const cone = (r: number, h: number, s = 6) => geo(`k${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s));
const ico = (r: number, d = 0) => geo(`i${r},${d}`, () => new THREE.IcosahedronGeometry(r, d));
const oct = (r: number) => geo(`o${r}`, () => new THREE.OctahedronGeometry(r, 0));
const tor = (r: number, t: number, arc = Math.PI * 2) => geo(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 4, 16, arc));
/** Sphère bosselée (organique). */
const blob = (r: number, seed: number) =>
  geo(`blob${r},${seed}`, () => {
    const g = new THREE.SphereGeometry(r, 9, 7);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k);
      const y = p.getY(k);
      const z = p.getZ(k);
      const n = 1 + 0.12 * Math.sin(x * 7 + seed) * Math.cos(z * 6 - seed) + 0.08 * Math.sin(y * 9 + seed * 2);
      p.setXYZ(k, x * n, y * n, z * n);
    }
    g.computeVertexNormals();
    return g;
  });

function mesh(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

// ---------------------------------------------------------------- textures par zone

type Style = 'station' | 'colonie' | 'ruche' | 'cite';
const texCache = new Map<string, THREE.Texture>();
function tex(style: Style, part: 'body' | 'dark' | 'trim'): THREE.Texture {
  const key = `${style}:${part}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  let t: THREE.Texture;
  if (style === 'station') {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // plaques d'androïde : joints, rivets, numéro
        g.fillStyle = '#d8dde4';
        g.fillRect(0, 0, s, s);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(0, 10, s, 1);
        g.fillRect(14, 0, 1, 10);
        g.fillRect(0, 24, s, 1);
        g.fillStyle = 'rgba(255,255,255,0.35)';
        g.fillRect(0, 11, s, 1);
        g.fillStyle = 'rgba(0,0,0,0.5)';
        for (const [x, y] of [[3, 3], [27, 3], [3, 15], [27, 15]]) g.fillRect(x, y, 2, 2);
        g.fillStyle = 'rgba(30,30,40,0.6)';
        for (let k = 0; k < 3; k++) g.fillRect(18 + k * 4, 16, 3, 5);
        edgeWear(g, s, r);
        grain(g, s, r, 0.08);
      }, 21);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#7a7f88';
        g.fillRect(0, 0, s, s);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = 2; y < s; y += 4) g.fillRect(0, y, s, 1);
        grain(g, s, r, 0.1);
      }, 22);
    else t = pixelTexture(16, g => {
      g.fillStyle = '#e2b21c';
      g.fillRect(0, 0, 16, 16);
      g.fillStyle = '#111';
      for (let k = -16; k < 32; k += 8) {
        g.beginPath();
        g.moveTo(k, 16);
        g.lineTo(k + 4, 16);
        g.lineTo(k + 20, 0);
        g.lineTo(k + 16, 0);
        g.fill();
      }
    }, 23);
  } else if (style === 'colonie') {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // toile de combinaison, coutures, taches de rouille
        g.fillStyle = '#d4c2a8';
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y++)
          for (let x = (y % 2); x < s; x += 2) {
            g.fillStyle = 'rgba(0,0,0,0.07)';
            g.fillRect(x, y, 1, 1);
          }
        g.fillStyle = 'rgba(60,40,20,0.5)';
        g.fillRect(0, 16, s, 1);
        for (let x = 1; x < s; x += 3) g.fillRect(x, 15, 1, 1);
        for (let k = 0; k < 5; k++) {
          g.fillStyle = `rgba(120,50,20,${0.2 + r() * 0.25})`;
          g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 2 + Math.floor(r() * 5), 2 + Math.floor(r() * 4));
        }
        grain(g, s, r, 0.12);
      }, 31);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#8a7a6a';
        g.fillRect(0, 0, s, s);
        for (let k = 0; k < 10; k++) {
          g.fillStyle = `rgba(90,40,15,${0.25 + r() * 0.3})`;
          g.fillRect(Math.floor(r() * s), Math.floor(r() * s), 1 + Math.floor(r() * 4), 1 + Math.floor(r() * 3));
        }
        edgeWear(g, s, r, 'rgba(255,230,200,0.2)');
        grain(g, s, r, 0.14);
      }, 32);
    else t = pixelTexture(16, (g, s, r) => {
      g.fillStyle = '#c8402a';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(0, 6, s, 2);
      grain(g, s, r, 0.15);
    }, 33);
  } else if (style === 'cite') {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // pierre ivoire taillée : assises, glyphes gravés, fines fêlures
        g.fillStyle = '#e6dcc6';
        g.fillRect(0, 0, s, s);
        g.fillStyle = 'rgba(70,55,35,0.28)';
        g.fillRect(0, 15, s, 1);
        g.fillRect(9, 0, 1, 15);
        g.fillRect(23, 16, 1, 16);
        g.fillStyle = 'rgba(255,255,255,0.3)';
        g.fillRect(0, 16, s, 1);
        g.fillStyle = 'rgba(60,50,40,0.45)';
        for (let k = 0; k < 4; k++) {
          const x = 13 + (k % 2) * 6;
          const y = 3 + Math.floor(k / 2) * 6;
          g.fillRect(x, y, 4, 1);
          g.fillRect(x + (k % 3), y, 1, 4);
        }
        for (let k = 0; k < 2; k++) {
          g.fillStyle = 'rgba(40,30,20,0.25)';
          let x = Math.floor(r() * s);
          for (let y = 18; y < s; y++) {
            x += Math.floor(r() * 3) - 1;
            g.fillRect(x, y, 1, 1);
          }
        }
        edgeWear(g, s, r, 'rgba(255,250,235,0.25)');
        grain(g, s, r, 0.07);
      }, 51);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        // basalte sombre veiné de cristal blanc (la Dérive, ici minérale)
        g.fillStyle = '#7c7a76';
        g.fillRect(0, 0, s, s);
        for (let k = 0; k < 3; k++) {
          let x = r() * s;
          let y = 0;
          g.fillStyle = 'rgba(225,240,255,0.55)';
          while (y < s) {
            g.fillRect(Math.floor(x), Math.floor(y), 1, 1);
            x += (r() - 0.5) * 2.2;
            y += 0.8;
          }
        }
        grain(g, s, r, 0.12);
      }, 52);
    else t = pixelTexture(16, (g, s, r) => {
      // or pâle ciselé
      g.fillStyle = '#e8d29a';
      g.fillRect(0, 0, s, s);
      g.fillStyle = 'rgba(90,60,20,0.45)';
      for (let x = 1; x < s; x += 4) g.fillRect(x, 3, 2, 1), g.fillRect(x + 1, 11, 2, 1);
      g.fillStyle = 'rgba(255,255,240,0.5)';
      g.fillRect(0, 7, s, 1);
      grain(g, s, r, 0.1);
    }, 53);
  } else {
    if (part === 'body')
      t = pixelTexture(32, (g, s, r) => {
        // écailles de chitine
        g.fillStyle = '#a8c8b0';
        g.fillRect(0, 0, s, s);
        for (let y = 0; y < s + 8; y += 8)
          for (let x = (y / 8) % 2 ? -4 : 0; x < s + 8; x += 8) {
            g.fillStyle = 'rgba(0,30,10,0.35)';
            g.beginPath();
            g.arc(x + 4, y, 5, 0, Math.PI);
            g.fill();
            g.fillStyle = 'rgba(255,255,255,0.12)';
            g.fillRect(x + 2, y + 1, 3, 1);
          }
        grain(g, s, r, 0.1);
      }, 41);
    else if (part === 'dark')
      t = pixelTexture(32, (g, s, r) => {
        g.fillStyle = '#6a8a74';
        g.fillRect(0, 0, s, s);
        g.strokeStyle = 'rgba(0,0,0,0.35)';
        for (let k = 0; k < 4; k++) {
          g.beginPath();
          let x = r() * s;
          g.moveTo(x, 0);
          for (let y = 0; y <= s; y += 4) {
            x += (r() - 0.5) * 6;
            g.lineTo(x, y);
          }
          g.stroke();
        }
        grain(g, s, r, 0.12);
      }, 42);
    else t = pixelTexture(16, (g, s, r) => {
      g.fillStyle = '#b48cc8';
      g.fillRect(0, 0, s, s);
      grain(g, s, r, 0.2, 120);
    }, 43);
  }
  texCache.set(key, t);
  return t;
}

// ---------------------------------------------------------------- Puits (v3.0) : les Lus

/** Zone d'origine de chaque Lu (souvenir recopié) ; les quatre « Répliques lues » prennent une classe. */
const LU_SOURCE: Record<Exclude<EnemyKind, 'boss'>, ZoneId | Exclude<ClassId, 'commando'>> = {
  rusher: 'colonie', flyer: 'station', shielder: 'station', charger: 'colonie', swarm: 'colonie',
  kamikaze: 'ruche', leaper: 'ruche', healer: 'ruche', mortar: 'cite', cloaker: 'cite', splitter: 'cite',
  gunner: 'sentinelle', sniper: 'spectre', summoner: 'ingenieur', heavy: 'juggernaut',
};
const LU_TINT = new THREE.Color('#b8a0ff');
const LU_BONE = new THREE.Color('#e8e0d0');
const LU_EMIT = new THREE.Color('#1c1030');

export function buildEnemyModel(kind: EnemyKind, zone: ZoneDef, elite: boolean, bossModel?: string): EnemyModel {
  const m = buildRawModel(kind, zone, elite, bossModel);
  if (kind === 'boss') stylizeBoss(m);
  // émission propre de chaque matériau, rétablie après le flash d'impact (enemies.ts)
  for (const mat of m.materials) mat.userData.emi = mat.emissive.clone();
  // silhouette et couleurs encore reconnaissables de loin (v3.3)
  for (const mat of m.materials) readable(mat);
  return m;
}

/**
 * Socle commun des hôtes (v3.2.3) : rendre chaque boss lisible dans son arène, quelle que soit la zone.
 * - contour encré : coque inversée (couleur signature assombrie) autour des grandes formes ;
 * - lueur signature qui respire, plus vive quand l'hôte attaque ;
 * - corps sombres légèrement relevés par la couleur signature (ils ne disparaissent plus dans le noir).
 * Les hôtes déjà stylisés à la main (matériaux `keep` : l'Auditeur, Sand) gardent leurs réglages.
 */
const RIM_MAX = 48;
function stylizeBoss(m: EnemyModel) {
  const handmade = m.materials.some(x => x.userData.keep);
  const sig = m.glowMat.color.clone();
  if (!handmade) {
    // relève des corps sombres ; métal plafonné (sans reflets à renvoyer, le métal sort noir)
    for (const mat of m.materials) {
      mat.metalness = Math.min(mat.metalness, 0.2);
      if (mat.emissiveIntensity === 0) {
        mat.emissive.copy(sig).multiplyScalar(0.035);
        mat.emissiveIntensity = 1;
      } else mat.emissive.add(sig.clone().multiplyScalar(0.035 / mat.emissiveIntensity));
    }
    // contour : les plus grandes formes d'abord, au plus RIM_MAX coques
    const rim = new THREE.MeshBasicMaterial({ color: sig.clone().multiplyScalar(0.5), side: THREE.BackSide });
    (m.others ??= []).push(rim);
    m.root.updateMatrixWorld(true);
    const cand: { o: THREE.Mesh; r: number }[] = [];
    m.root.traverse(o => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || (mesh as THREE.SkinnedMesh).isSkinnedMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) return;
      const mat = mesh.material as THREE.Material;
      if (Array.isArray(mesh.material) || mat === m.glowMat || mat.transparent || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) return;
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const ws = new THREE.Vector3();
      mesh.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), ws);
      const r = mesh.geometry.boundingSphere!.radius * Math.max(ws.x, ws.y, ws.z);
      if (r >= 0.3 && r < 12) cand.push({ o: mesh, r });
    });
    cand.sort((a, b) => b.r - a.r);
    for (const { o, r } of cand.slice(0, RIM_MAX)) {
      const shell = new THREE.Mesh(o.geometry, rim);
      shell.scale.setScalar(Math.min(1.12, Math.max(1.025, 1 + 0.07 / r)));
      shell.raycast = () => {};
      o.add(shell);
    }
  }
  // lueur signature qui respire
  const base = m.glowMat.color.clone();
  const prev = m.drive;
  let t = Math.random() * 6;
  m.drive = (dt, speed, aim) => {
    prev?.(dt, speed, aim);
    t += dt;
    if (!handmade) m.glowMat.color.copy(base).multiplyScalar((0.8 + 0.3 * Math.sin(t * 2.2)) * (1 + 0.35 * aim));
  };
}

function buildRawModel(kind: EnemyKind, zone: ZoneDef, elite: boolean, bossModel?: string): EnemyModel {
  if (zone.style !== 'puits') return buildBaseModel(kind, zone, elite, bossModel);
  // hôtes provisoires (avant leurs modèles propres) : modèle de leur zone d'origine, teinté
  const src = kind === 'boss'
    ? BOSSES.find(b => b.model === bossModel && b.zone !== 'puits')?.zone ?? 'cite'
    : LU_SOURCE[kind];
  const m = bossModel === 'premiere'
    ? buildPremiere()
    : src === 'sentinelle' || src === 'spectre' || src === 'ingenieur' || src === 'juggernaut'
      ? buildReplicaLue(kind, src, elite)
      : buildBaseModel(kind, zoneById(src), elite, bossModel);
  // souvenir mal recopié : couleurs lavées vers l'os et le violet, lueur violette, gestes saccadés
  for (const mat of m.materials) {
    // hôtes stylisés (v3.2.2) : leurs matériaux gardent couleurs et lueurs propres
    if (mat.userData.keep) continue;
    mat.color.lerp(LU_BONE, 0.25).lerp(LU_TINT, 0.28);
    mat.emissive.copy(LU_EMIT);
  }
  if (!(elite && kind !== 'boss')) m.glowMat.color.set(kind === 'boss' ? zone.neon2 : zone.neon);
  m.stutter = kind !== 'boss';
  m.emissiveBase = LU_EMIT.clone();
  return m;
}

/**
 * R-0001, la Première (hôte du Puits, étage 5) : une Réplique géante, lue en entier. Les quatre armes de
 * classe sont accrochées dans son dos ; celle qu'elle tient change avec la classe qu'elle rejoue
 * (`variant` : 0 Sentinelle, 1 Spectre, 2 Ingénieur, 3 Juggernaut).
 */
function buildPremiere(): EnemyModel {
  // v3.2.4 : plus grande (2,15 → 2,5), aura spectrale et matricule lumineux
  const m = buildReplicaLue('boss', 'sentinelle', false, 2.5, 'R-0001');
  {
    const aura = new THREE.MeshBasicMaterial({ color: 0xb8a0ff, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    (m.others ??= []).push(aura);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 5.2, 14, 1, true), aura);
    col.position.y = 2.6;
    m.root.add(col);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.05, 4, 32), m.glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    m.root.add(ring);
    m.spinners.push(ring);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.04), m.glowMat);
    plate.position.set(0, 3.55, 0.42);
    m.body.add(plate);
  }
  const av = m.avatar!;
  const gun = av.gun;
  const mk = (k: number) => {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2632, roughness: 0.5, metalness: 0.5, flatShading: true });
    const acc = new THREE.MeshStandardMaterial({ color: ['#7df9ff', '#ff2e88', '#ffae35', '#9dff3a'][k], emissive: ['#7df9ff', '#ff2e88', '#ffae35', '#9dff3a'][k], emissiveIntensity: 0.8, flatShading: true });
    (m.others ??= []).push(dark, acc);
    if (k === 0) {
      // fusil d'assaut
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.55), dark).translateZ(0.15));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), dark).translateY(-0.11));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.4), acc).translateX(0.04).translateZ(0.15));
    } else if (k === 1) {
      // fusil à rail, long, anneaux
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.85), dark).translateZ(0.3));
      for (let r = 0; r < 4; r++) g.add(new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 8), acc).translateZ(0.2 + r * 0.15));
    } else if (k === 2) {
      // lanceur d'ingénieur, tube et module de drones
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 7), dark).rotateX(Math.PI / 2).translateY(0.15));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.14), acc).translateY(0.08));
    } else {
      // canon rotatif du Juggernaut
      for (let b = 0; b < 4; b++) g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 5), dark).rotateX(Math.PI / 2).translateX(Math.cos(b * 1.57) * 0.05).translateZ(Math.sin(b * 1.57) * 0.05).translateY(0.2));
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.2), acc));
    }
    return g;
  };
  const inHand = [0, 1, 2, 3].map(mk);
  const onBack = [0, 1, 2, 3].map(mk);
  if (gun) {
    for (const c of [...gun.children]) c.visible = false;
    for (const g of inHand) gun.add(g);
  }
  // dans le dos, en éventail
  onBack.forEach((g, k) => {
    g.position.set(-0.12 + k * 0.08, 0.05 + k * 0.03, -0.2);
    g.rotation.set(Math.PI / 2 + 0.3, 0, -0.9 + k * 0.6);
    av.rig.chest.add(g);
  });
  m.variant = k => {
    inHand.forEach((g, i) => (g.visible = i === k));
    onBack.forEach((g, i) => (g.visible = i !== k));
  };
  m.variant(0);
  m.muzzle.position.set(0.5, 3.0, 1.6);
  return m;
}

/** Réplique lue : un opérateur mort, rejoué avec la tenue et l'arme de sa classe. */
function buildReplicaLue(kind: EnemyKind, cls: ClassId, elite: boolean, scale = kind === 'heavy' ? 1.25 : 1.04, serial?: string): EnemyModel {
  const av = buildAvatar(DEFAULT_OUTFIT(cls), elite ? '#ffd400' : '#b8a0ff', cls, { serial: serial ?? `R-${String(100 + Math.floor(Math.random() * 900)).padStart(4, '0')}` });
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.add(av.root);
  av.root.scale.setScalar(scale);
  const materials: THREE.MeshStandardMaterial[] = [];
  av.root.traverse(o => {
    const mm = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    for (const x of Array.isArray(mm) ? mm : mm ? [mm] : [])
      if ((x as THREE.MeshStandardMaterial).isMeshStandardMaterial && !materials.includes(x as THREE.MeshStandardMaterial)) materials.push(x as THREE.MeshStandardMaterial);
  });
  // marque de la lecture : un éclat violet planté dans la poitrine (sert de « néon » au repos)
  const glowMat = ps1(new THREE.MeshBasicMaterial({ color: elite ? 0xffd400 : 0xb8a0ff }));
  const shard = new THREE.Mesh(geo('lu-shard', () => new THREE.OctahedronGeometry(0.09, 0)), glowMat);
  shard.scale.set(0.8, 1.6, 0.8);
  shard.position.set(0, 1.32 * scale / 1.04, 0.16 * scale);
  shard.scale.multiplyScalar(scale / 1.04);
  body.add(shard);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.22, 1.35, 0.7);
  root.add(muzzle);
  if (elite) {
    const aura = new THREE.Mesh(geo('lu-aura', () => new THREE.TorusGeometry(0.7, 0.03, 4, 18)), glowMat);
    aura.rotation.x = Math.PI / 2;
    aura.position.y = 0.08;
    root.add(aura);
  }
  return {
    root, body, legs: [], arms: [], spinners: [], muzzle, materials, glowMat, avatar: av,
    drive(dt, speed, aim) {
      av.animate(dt, { speed, aim });
    },
    dispose() {
      av.dispose();
    },
  };
}

function buildBaseModel(kind: EnemyKind, zone: ZoneDef, elite: boolean, bossModel?: string): EnemyModel {
  const style = zone.style as Style;
  const palette = {
    station: { body: 0x9aa4b6, dark: 0x3a4250, trim: 0xffffff, glow: kind === 'flyer' ? 0xff3355 : 0xff2e88 },
    colonie: { body: 0xa8865e, dark: 0x4a3a2c, trim: 0xffffff, glow: 0xffae35 },
    ruche: { body: 0x4a6e56, dark: 0x1c2c22, trim: 0xffffff, glow: 0x39ff9f },
    cite: { body: 0xd8cdb4, dark: 0x4c4a46, trim: 0xf0d9a0, glow: 0x8fc6ff },
  }[style];
  const glowColor = elite && kind !== 'boss' ? 0xffd400 : kind === 'boss' ? new THREE.Color(zone.neon2).getHex() : palette.glow;
  const metal = style === 'ruche' ? 0.05 : style === 'cite' ? 0.12 : 0.5;
  const mat = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'body'), color: palette.body, roughness: 0.55, metalness: metal, flatShading: true }));
  const dark = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'dark'), color: palette.dark, roughness: 0.7, metalness: metal * 0.6, flatShading: true }));
  const trim = ps1(new THREE.MeshStandardMaterial({ map: tex(style, 'trim'), color: palette.trim, roughness: 0.6, metalness: 0.2, flatShading: true }));
  const glowMat = ps1(new THREE.MeshBasicMaterial({ color: glowColor }));
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const legs: THREE.Object3D[] = [];
  const arms: THREE.Object3D[] = [];
  const spinners: THREE.Object3D[] = [];
  const muzzle = new THREE.Object3D();
  const extra: THREE.Material[] = [];
  /** Fait tourner un groupe autour de l'axe vertical (les « spinners » tournent en z). */
  const yspin = (g: THREE.Group) => {
    const w = new THREE.Group();
    w.position.copy(g.position);
    w.rotation.x = -Math.PI / 2;
    g.position.set(0, 0, 0);
    g.rotation.x = Math.PI / 2;
    w.add(g);
    body.add(w);
    spinners.push(w);
  };
  const add = (o: THREE.Object3D, parent: THREE.Object3D = body) => {
    parent.add(o);
    return o;
  };

  /** Chenilles d'engin (deux trains latéraux). */
  const treads = (w: number, len: number, h: number) => {
    for (const s of [-1, 1]) {
      body.add(mesh(box(0.28, h, len), dark, s * w, h / 2, 0));
      for (let k = 0; k < 4; k++) body.add(mesh(cyl(h * 0.42, h * 0.42, 0.3, 8), mat, s * w, h / 2, -len / 2 + 0.2 + (k * (len - 0.4)) / 3, 0, 0, Math.PI / 2));
    }
  };

  /** Jambe simple (pivot à la hanche). */
  const leg = (x: number, z: number, len: number, r: number, m: THREE.Material = dark) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, len, z);
    pivot.add(mesh(cyl(r, r * 0.7, len, 5), m, 0, -len / 2, 0));
    body.add(pivot);
    legs.push(pivot);
    return pivot;
  };

  /** Jambe articulée : cuisse, genouillère, tibia, botte. */
  const leg2 = (x: number, len: number, r: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, len, 0);
    pivot.add(mesh(box(r * 2.1, len * 0.5, r * 2.2), mat, 0, -len * 0.24, 0));
    pivot.add(mesh(box(r * 1.6, r * 1.4, r * 0.8), trim, 0, -len * 0.5, r * 1.1));
    pivot.add(mesh(box(r * 1.7, len * 0.44, r * 1.8), dark, 0, -len * 0.72, 0));
    pivot.add(mesh(box(r * 2.2, 0.1, r * 3.4), dark, 0, -len + 0.05, r * 0.5));
    body.add(pivot);
    legs.push(pivot);
    return pivot;
  };

  /** Bras articulé (pivot à l'épaule). */
  const arm = (x: number, y: number, len: number, r: number, forward = 0.3) => {
    const a = new THREE.Group();
    a.position.set(x, y, 0);
    a.add(mesh(box(r * 2, len * 0.5, r * 2), mat, 0, -len * 0.25, 0));
    const fore = new THREE.Group();
    fore.position.set(0, -len * 0.5, 0);
    fore.rotation.x = -forward;
    fore.add(mesh(box(r * 1.8, len * 0.5, r * 1.8), dark, 0, -len * 0.25, 0));
    fore.add(mesh(box(r * 2.2, r * 2, r * 2.2), dark, 0, -len * 0.52, 0));
    a.add(fore);
    body.add(a);
    arms.push(a);
    return a;
  };

  type Head = 'visor' | 'mask' | 'helmet' | 'hood' | 'infected';
  /** Corps humanoïde : bassin, torse en V, plastron, épaulettes, cou, tête. */
  const humanoid = (o: { head: Head; hip?: number; width?: number; pads?: boolean; pack?: boolean; hunch?: number }) => {
    const hip = o.hip ?? 0.78;
    const w = o.width ?? 1;
    const torsoY = hip + 0.45;
    const torso = new THREE.Group();
    torso.position.y = hip;
    torso.rotation.x = o.hunch ?? 0;
    body.add(torso);
    torso.add(mesh(box(0.46 * w, 0.2, 0.3), dark, 0, 0.06, 0));
    torso.add(mesh(box(0.36 * w, 0.22, 0.26), mat, 0, 0.24, 0));
    const chest = mesh(cyl(0.42 * w, 0.28 * w, 0.42, 4), mat, 0, 0.55, 0, 0, Math.PI / 4);
    chest.scale.set(1, 1, 0.58);
    torso.add(chest);
    torso.add(mesh(box(0.34 * w, 0.18, 0.06), trim, 0, 0.58, 0.17));
    if (o.pads !== false)
      for (const s of [-1, 1]) torso.add(mesh(box(0.2, 0.12, 0.3), dark, s * 0.34 * w, 0.74, 0, 0, 0, s * -0.35));
    if (o.pack) {
      torso.add(mesh(box(0.38 * w, 0.42, 0.18), dark, 0, 0.55, -0.24));
      torso.add(mesh(cyl(0.07, 0.07, 0.36, 6), trim, 0.12, 0.55, -0.35));
    }
    torso.add(mesh(cyl(0.08, 0.1, 0.1, 6), dark, 0, 0.8, 0));
    const hy = 0.98;
    if (o.head === 'visor') {
      torso.add(mesh(box(0.28, 0.3, 0.32), mat, 0, hy, 0));
      torso.add(mesh(box(0.3, 0.07, 0.06), glowMat, 0, hy + 0.02, 0.16));
      torso.add(mesh(box(0.22, 0.08, 0.1), dark, 0, hy - 0.12, 0.12));
      torso.add(mesh(cyl(0.012, 0.012, 0.25, 4), dark, 0.12, hy + 0.25, -0.08));
    } else if (o.head === 'mask') {
      torso.add(mesh(sph(0.2, 7, 5), dark, 0, hy, 0));
      torso.add(mesh(cyl(0.08, 0.1, 0.16, 6), mat, 0, hy - 0.06, 0.2, Math.PI / 2));
      for (const s of [-1, 1]) {
        torso.add(mesh(cyl(0.05, 0.05, 0.1, 6), trim, s * 0.13, hy - 0.1, 0.16, Math.PI / 2, 0, s * 0.5));
        torso.add(mesh(sph(0.045, 6, 4), glowMat, s * 0.08, hy + 0.05, 0.17));
      }
    } else if (o.head === 'helmet') {
      torso.add(mesh(box(0.34, 0.32, 0.36), dark, 0, hy, 0));
      torso.add(mesh(box(0.3, 0.2, 0.04), mat, 0, hy - 0.02, 0.19));
      torso.add(mesh(box(0.26, 0.04, 0.05), glowMat, 0, hy + 0.03, 0.21));
      torso.add(mesh(box(0.06, 0.08, 0.34), trim, 0, hy + 0.19, 0));
    } else if (o.head === 'hood') {
      torso.add(mesh(cone(0.27, 0.5, 6), dark, 0, hy + 0.08, -0.03));
      torso.add(mesh(sph(0.15, 6, 5), mat, 0, hy - 0.04, 0.06));
      torso.add(mesh(sph(0.05, 6, 4), glowMat, 0.07, hy, 0.18));
    } else {
      const head = mesh(blob(0.22, 3), mat, 0.05, hy - 0.05, 0.08);
      head.scale.set(1, 1.15, 0.95);
      torso.add(head);
      for (let k = 0; k < 4; k++) torso.add(mesh(sph(0.06, 5, 4), glowMat, Math.cos(k * 1.7) * 0.18, hy + 0.1 - k * 0.12, Math.sin(k * 1.7) * 0.12 + 0.1));
      torso.add(mesh(sph(0.1, 6, 4), glowMat, -0.22, 0.6, 0.12));
    }
    return { torso, torsoY, hip };
  };

  const kit: CiteKit = {
    THREE, mesh, box, sph, cyl, cone, ico, oct, tor, blob,
    root, body, legs, arms, spinners, muzzle, mat, dark, trim, glowMat, extra,
    leg, leg2, arm, humanoid, yspin, add, elite,
  };
  if (style === 'cite' && kind !== 'boss') {
    if (CITE_A.has(kind)) buildCiteEnemyA(kind, kit);
    else buildCiteEnemyB(kind, kit);
  } else if (kind === 'rusher') {
    if (style === 'ruche') {
      // larve fouisseuse : segments chitineux, mandibules, épines dorsales
      for (let s = 0; s < 5; s++) {
        const r = 0.38 - s * 0.05;
        const seg = mesh(blob(r, s), s % 2 ? dark : mat, 0, 0.42 - s * 0.02, -s * 0.36 + 0.35);
        seg.scale.set(1, 0.85, 1.1);
        body.add(seg);
        if (s > 0) body.add(mesh(cone(0.06, 0.28, 4), dark, 0, 0.42 + r * 0.9, -s * 0.36 + 0.35, -0.3));
      }
      for (const s of [-1, 1]) {
        body.add(mesh(cone(0.07, 0.45, 4), dark, s * 0.15, 0.4, 0.78, Math.PI / 2 - 0.2, 0, s * 0.4));
        body.add(mesh(sph(0.06, 6, 4), glowMat, s * 0.13, 0.58, 0.62));
      }
      for (let s = 0; s < 3; s++) {
        leg(0.32, 0.25 - s * 0.38, 0.38, 0.045).rotation.z = -0.3;
        leg(-0.32, 0.25 - s * 0.38, 0.38, 0.045).rotation.z = 0.3;
      }
    } else if (style === 'colonie') {
      // colon contaminé : combinaison déchirée, tête bosselée, excroissances
      humanoid({ head: 'infected', hunch: 0.35, pads: false });
      leg2(0.15, 0.75, 0.085);
      leg2(-0.15, 0.75, 0.085);
      const a1 = arm(0.32, 1.42, 0.85, 0.06, 0.6);
      a1.rotation.z = 0.1;
      const a2 = arm(-0.32, 1.42, 0.85, 0.06, 0.6);
      a2.rotation.z = -0.1;
    } else {
      // araignée de maintenance : carapace hexagonale, capteur, pattes à deux segments
      const shell = mesh(cyl(0.5, 0.42, 0.3, 6), mat, 0, 0.62, 0);
      shell.scale.set(1, 1, 1.15);
      body.add(shell);
      body.add(mesh(cyl(0.3, 0.42, 0.08, 6), trim, 0, 0.8, 0));
      body.add(mesh(box(0.36, 0.2, 0.26), dark, 0, 0.6, 0.55));
      body.add(mesh(cyl(0.08, 0.08, 0.06, 8), glowMat, 0, 0.62, 0.7, Math.PI / 2));
      body.add(mesh(sph(0.05, 6, 4), glowMat, 0.13, 0.66, 0.68));
      body.add(mesh(sph(0.05, 6, 4), glowMat, -0.13, 0.66, 0.68));
      body.add(mesh(cyl(0.012, 0.012, 0.4, 4), dark, 0.15, 0.95, -0.1, 0.3));
      for (const z of [0.3, -0.05, -0.38]) {
        for (const s of [-1, 1]) {
          const p = new THREE.Group();
          p.position.set(s * 0.42, 0.62, z);
          p.add(mesh(box(0.42, 0.06, 0.06), dark, s * 0.2, 0.12, 0, 0, 0, s * 0.55));
          p.add(mesh(box(0.06, 0.72, 0.06), mat, s * 0.42, -0.2, 0, 0, 0, s * -0.15));
          p.add(mesh(cone(0.04, 0.1, 4), dark, s * 0.47, -0.58, 0, Math.PI));
          body.add(p);
          legs.push(p);
        }
      }
    }
    muzzle.position.set(0, 0.6, 0.6);
  } else if (kind === 'gunner') {
    if (style === 'ruche') {
      // cracheur : sac bulbeux translucide, trompe, pattes arquées
      body.add(mesh(blob(0.55, 7), mat, 0, 1.3, 0));
      body.add(mesh(sph(0.33, 8, 6), glowMat, 0, 1.42, 0.28));
      body.add(mesh(cone(0.2, 0.55, 6), dark, 0, 1.3, 0.62, Math.PI / 2));
      body.add(mesh(tor(0.16, 0.04), trim, 0, 1.3, 0.85));
      for (let k = 0; k < 5; k++) body.add(mesh(cone(0.07, 0.35, 4), dark, Math.cos(k * 1.3) * 0.3, 1.75, Math.sin(k * 1.3) * 0.3 - 0.15, -0.4));
      for (let a = 0; a < 4; a++) {
        const ang = (a / 4) * Math.PI * 2 + 0.4;
        const l = leg(Math.cos(ang) * 0.4, Math.sin(ang) * 0.4, 0.95, 0.06);
        l.rotation.z = Math.cos(ang) * 0.4;
        l.rotation.x = -Math.sin(ang) * 0.4;
        l.add(mesh(sph(0.08, 5, 4), dark, 0, -0.95, 0));
      }
      muzzle.position.set(0, 1.3, 0.9);
    } else if (style === 'station') {
      // garde synthétique : androïde mince, tête en dôme à œil unique, canon d'épaule
      leg2(0.13, 0.82, 0.075);
      leg2(-0.13, 0.82, 0.075);
      body.add(mesh(box(0.34, 0.18, 0.24), dark, 0, 0.9, 0));
      const chest = mesh(cyl(0.22, 0.16, 0.6, 6), mat, 0, 1.3, 0);
      chest.scale.set(1.2, 1, 0.8);
      body.add(chest);
      body.add(mesh(box(0.2, 0.04, 0.03), glowMat, 0, 1.45, 0.17));
      body.add(mesh(cyl(0.05, 0.05, 0.12, 6), dark, 0, 1.66, 0));
      body.add(mesh(sph(0.17, 8, 6), trim, 0, 1.82, 0));
      body.add(mesh(sph(0.07, 6, 4), glowMat, 0, 1.82, 0.13));
      body.add(mesh(cyl(0.01, 0.01, 0.3, 4), dark, -0.1, 2.0, -0.05));
      arm(-0.27, 1.55, 0.72, 0.045, 0.3);
      arm(0.27, 1.55, 0.72, 0.045, 0.3);
      const pod = new THREE.Group();
      pod.position.set(0.3, 1.62, 0);
      pod.add(mesh(box(0.16, 0.16, 0.3), dark, 0, 0, 0));
      pod.add(mesh(box(0.1, 0.1, 0.55), mat, 0, 0, 0.35));
      pod.add(mesh(box(0.04, 0.04, 0.1), glowMat, 0, 0, 0.66));
      body.add(pod);
      arms.push(pod);
      muzzle.position.set(0.3, 1.62, 0.7);
    } else {
      // pillard mercenaire : poncho, masque, sac à dos, fusil tenu à deux mains
      humanoid({ head: 'mask', pack: true, width: 1.1 });
      body.add(mesh(cyl(0.34, 0.52, 0.55, 7), dark, 0, 1.3, 0));
      leg2(0.15, 0.78, 0.09);
      leg2(-0.15, 0.78, 0.09);
      arm(-0.36, 1.52, 0.75, 0.065, 0.9);
      const gun = new THREE.Group();
      gun.position.set(0.36, 1.52, 0);
      gun.add(mesh(box(0.13, 0.32, 0.13), mat, 0, -0.16, 0));
      gun.add(mesh(box(0.12, 0.12, 0.22), dark, 0, -0.27, 0.12));
      gun.add(mesh(box(0.1, 0.13, 0.62), dark, 0, -0.22, 0.42));
      gun.add(mesh(cyl(0.03, 0.03, 0.25, 6), trim, 0, -0.18, 0.78, Math.PI / 2));
      gun.add(mesh(box(0.06, 0.16, 0.08), dark, 0, -0.35, 0.3));
      gun.add(mesh(box(0.04, 0.04, 0.1), glowMat, 0, -0.18, 0.92));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.36, 1.32, 0.95);
    }
  } else if (kind === 'flyer') {
    if (style === 'ruche') {
      // spore flottante : noyau bosselé, épines, filaments
      body.add(mesh(blob(0.45, 9), mat, 0, 0, 0));
      body.add(mesh(sph(0.2, 6, 4), glowMat, 0, 0, 0.36));
      for (let k = 0; k < 6; k++) {
        const s = mesh(cone(0.07, 0.4, 4), dark, Math.cos(k) * 0.4, Math.sin(k * 2) * 0.2 + 0.2, Math.sin(k) * 0.4);
        s.lookAt(Math.cos(k) * 3, 1, Math.sin(k) * 3);
        s.rotateX(Math.PI / 2);
        body.add(s);
      }
      for (let a = 0; a < 5; a++) {
        const t = mesh(cone(0.05, 0.9, 4), dark, Math.cos(a * 1.25) * 0.25, -0.6, Math.sin(a * 1.25) * 0.25, Math.PI);
        body.add(t);
        legs.push(t);
      }
    } else if (style === 'colonie') {
      // sonde de prospection : sphère, anneau gyroscopique, antenne, train
      body.add(mesh(sph(0.36, 8, 6), mat, 0, 0, 0));
      body.add(mesh(cyl(0.37, 0.37, 0.08, 8), trim, 0, 0, 0));
      body.add(mesh(cyl(0.02, 0.02, 0.8, 4), dark, 0, 0.55, 0));
      body.add(mesh(sph(0.05, 5, 4), glowMat, 0, 0.95, 0));
      body.add(mesh(cyl(0.12, 0.12, 0.1, 8), dark, 0, 0, 0.32, Math.PI / 2));
      body.add(mesh(sph(0.1, 6, 4), glowMat, 0, 0, 0.38));
      for (let k = 0; k < 3; k++) body.add(mesh(cyl(0.02, 0.01, 0.4, 4), dark, Math.cos(k * 2.1) * 0.25, -0.4, Math.sin(k * 2.1) * 0.25, Math.sin(k * 2.1) * 0.4, 0, -Math.cos(k * 2.1) * 0.4));
      const r = mesh(tor(0.6, 0.04), dark, 0, 0, 0, Math.PI / 2);
      body.add(r);
      spinners.push(r);
    } else {
      // drone de sécurité : cœur octaédrique, 4 bras à rotors, caméra
      body.add(mesh(oct(0.4), mat, 0, 0, 0));
      body.add(mesh(cyl(0.16, 0.16, 0.1, 8), dark, 0, 0, 0.3, Math.PI / 2));
      body.add(mesh(sph(0.12, 6, 4), glowMat, 0, 0, 0.36));
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        body.add(mesh(box(0.5, 0.05, 0.06), dark, Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4, 0, -a));
        const rot = new THREE.Group();
        rot.position.set(Math.cos(a) * 0.62, 0.15, Math.sin(a) * 0.62);
        rot.rotation.x = Math.PI / 2;
        rot.add(mesh(box(0.36, 0.04, 0.015), trim));
        rot.add(mesh(box(0.015, 0.36, 0.04), trim));
        body.add(rot);
        spinners.push(rot);
      }
      const ring = mesh(tor(0.66, 0.025), glowMat, 0, 0.1, 0, Math.PI / 2);
      body.add(ring);
    }
    muzzle.position.set(0, 0, 0.5);
  } else if (kind === 'heavy') {
    if (style === 'ruche') {
      // gardien chitineux : carapace à plaques, cornes, quatre pattes massives
      body.add(mesh(blob(0.85, 11), mat, 0, 1.5, 0));
      for (let k = 0; k < 4; k++) {
        const plate = mesh(sph(0.75 - k * 0.08, 8, 4, ), dark, 0, 1.75 + k * 0.05, -0.2 + k * 0.25);
        plate.scale.set(1.1, 0.45, 0.6);
        body.add(plate);
      }
      for (let s = 0; s < 6; s++) {
        const c = mesh(cone(0.16, 0.8, 5), trim, Math.cos(s) * 0.7, 1.7 + Math.sin(s * 2) * 0.3, Math.sin(s) * 0.7);
        c.lookAt(Math.cos(s) * 3, 2.5, Math.sin(s) * 3);
        c.rotateX(Math.PI / 2);
        body.add(c);
      }
      for (const s of [-1, 1]) body.add(mesh(cone(0.12, 0.7, 5), dark, s * 0.35, 1.9, 0.75, 1.0, 0, s * 0.4));
      body.add(mesh(sph(0.22, 6, 4), glowMat, 0, 1.55, 0.8));
      for (const [x, z] of [[0.5, 0.3], [-0.5, 0.3], [0.5, -0.3], [-0.5, -0.3]]) {
        const l = leg(x, z, 1, 0.15);
        l.add(mesh(cone(0.18, 0.3, 5), dark, 0, -0.95, 0, Math.PI));
      }
    } else if (style === 'colonie') {
      // exo-foreuse : engin à chenilles, cabine ouverte, bras de forage
      treads(0.7, 2.2, 0.6);
      body.add(mesh(box(1.3, 0.5, 1.8), mat, 0, 0.85, 0));
      body.add(mesh(box(0.9, 0.7, 0.8), dark, 0, 1.45, -0.3));
      body.add(mesh(box(0.7, 0.05, 0.6), trim, 0, 1.82, -0.3));
      for (const s of [-1, 1]) body.add(mesh(box(0.05, 0.7, 0.05), dark, s * 0.4, 1.45, 0.1));
      body.add(mesh(box(0.5, 0.08, 0.04), glowMat, 0, 1.55, 0.12));
      body.add(mesh(cyl(0.08, 0.08, 0.9, 6), dark, 0.45, 1.6, -0.7));
      const boom = new THREE.Group();
      boom.position.set(0.45, 1.2, 0.6);
      boom.add(mesh(box(0.25, 0.25, 1.0), dark, 0, 0, 0.4));
      const drill = mesh(cone(0.3, 1.2, 8), trim, 0, 0, 1.45, Math.PI / 2);
      boom.add(drill);
      spinners.push(drill);
      body.add(boom);
      arms.push(boom);
      const armL = new THREE.Group();
      armL.position.set(-0.55, 1.3, 0.4);
      armL.add(mesh(box(0.2, 0.2, 0.7), mat, 0, 0, 0.3));
      armL.add(mesh(box(0.12, 0.12, 0.08), glowMat, 0, 0, 0.68));
      body.add(armL);
      arms.push(armL);
      muzzle.position.set(-0.55, 1.3, 0.75);
    } else {
      // unité de confinement : méca bipède à cockpit
      body.add(mesh(box(1.2, 0.9, 0.8), mat, 0, 1.6, 0));
      body.add(mesh(box(1.25, 0.12, 0.84), trim, 0, 1.25, 0));
      body.add(mesh(box(1.6, 0.4, 0.9), dark, 0, 2.15, 0));
      body.add(mesh(box(0.6, 0.35, 0.06), glowMat, 0, 1.75, 0.42));
      body.add(mesh(box(0.7, 0.45, 0.1), dark, 0, 1.75, 0.38));
      body.add(mesh(box(0.5, 0.32, 0.5), mat, 0, 2.48, 0.05));
      body.add(mesh(box(0.4, 0.07, 0.05), glowMat, 0, 2.5, 0.31));
      for (const s of [-1, 1]) {
        body.add(mesh(cyl(0.07, 0.07, 0.6, 6), dark, s * 0.4, 2.35, -0.5));
        body.add(mesh(cyl(0.09, 0.09, 0.08, 6), trim, s * 0.4, 2.65, -0.5));
      }
      for (const x of [0.35, -0.35]) {
        const p = leg2(x, 1.05, 0.17);
        p.add(mesh(box(0.5, 0.12, 0.6), dark, 0, -1.0, 0.1));
      }
      const armR = new THREE.Group();
      armR.position.set(0.95, 1.9, 0);
      armR.add(mesh(box(0.42, 0.42, 0.42), dark, 0, 0, 0));
      armR.add(mesh(box(0.32, 0.32, 1.0), mat, 0, -0.2, 0.45));
      armR.add(mesh(cyl(0.1, 0.1, 0.3, 6), dark, 0, -0.2, 1.05, Math.PI / 2));
      const armL = new THREE.Group();
      armL.position.set(-0.95, 1.9, 0);
      armL.add(mesh(box(0.42, 0.42, 0.42), dark, 0, 0, 0));
      armL.add(mesh(box(0.34, 0.34, 1.0), mat, 0, -0.2, 0.42));
      for (const dy of [-0.1, -0.3]) armL.add(mesh(cyl(0.06, 0.06, 0.3, 6), dark, 0, dy, 1.0, Math.PI / 2));
      armL.add(mesh(box(0.15, 0.15, 0.1), glowMat, 0, -0.2, 1.16));
      body.add(armR, armL);
      arms.push(armR, armL);
      muzzle.position.set(-0.95, 1.7, 1.15);
    }
  } else if (kind === 'kamikaze') {
    if (style === 'colonie') {
      // colon piégé : gilet de charges et fils
      humanoid({ head: 'infected', hunch: 0.2, pads: false });
      for (let k = 0; k < 4; k++) body.add(mesh(cyl(0.065, 0.065, 0.3, 6), glowMat, -0.2 + k * 0.135, 1.32, 0.2));
      body.add(mesh(box(0.5, 0.06, 0.05), trim, 0, 1.48, 0.21));
      body.add(mesh(tor(0.2, 0.012, Math.PI), dark, 0, 1.2, 0.22, 0, 0, Math.PI));
      leg2(0.14, 0.75, 0.08);
      leg2(-0.14, 0.75, 0.08);
      arm(0.32, 1.45, 0.75, 0.055, 0.3);
      arm(-0.32, 1.45, 0.75, 0.055, 0.3);
      muzzle.position.set(0, 1.1, 0.3);
    } else if (style === 'station') {
      // chariot de fret surchargé : plateau à roues, batteries à nu, gyrophare
      body.add(mesh(box(0.8, 0.25, 1.1), mat, 0, 0.35, 0));
      body.add(mesh(box(0.85, 0.06, 1.15), trim, 0, 0.5, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const w = mesh(cyl(0.16, 0.16, 0.1, 10), dark, sx * 0.42, 0.18, sz * 0.38, 0, 0, Math.PI / 2);
        body.add(w);
        legs.push(w);
      }
      for (let k = 0; k < 3; k++) body.add(mesh(box(0.2, 0.35, 0.2), glowMat, -0.25 + k * 0.25, 0.72, -0.15));
      body.add(mesh(box(0.7, 0.04, 0.04), dark, 0, 0.92, -0.15));
      body.add(mesh(cyl(0.08, 0.1, 0.12, 8), glowMat, 0, 1.0, 0.35));
      muzzle.position.set(0, 0.7, 0.5);
    } else {
      // bulbe explosif : poche veinée qui pulse
      const bulb = mesh(blob(0.5, 5), mat, 0, 0.72, 0);
      body.add(bulb);
      body.add(mesh(sph(0.34, 8, 6), glowMat, 0, 0.78, 0.22));
      for (let k = 0; k < 6; k++) body.add(mesh(tor(0.5, 0.025, Math.PI), dark, 0, 0.72, 0, 0, (k / 6) * Math.PI, Math.PI / 2));
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2 + 0.4;
        const l = leg(Math.cos(ang) * 0.35, Math.sin(ang) * 0.35, 0.4, 0.05);
        l.rotation.z = Math.cos(ang) * 0.5;
      }
      spinners.push(bulb);
      muzzle.position.set(0, 0.7, 0.4);
    }
  } else if (kind === 'sniper') {
    if (style === 'station') {
      // œil de veille : tourelle sur trépied, long canon, lunette
      body.add(mesh(cyl(0.3, 0.34, 0.4, 6), mat, 0, 1.6, 0));
      body.add(mesh(cyl(0.34, 0.34, 0.06, 6), trim, 0, 1.42, 0));
      body.add(mesh(cyl(0.16, 0.16, 0.12, 8), dark, 0, 1.65, 0.3, Math.PI / 2));
      body.add(mesh(sph(0.12, 8, 6), glowMat, 0, 1.65, 0.36));
      body.add(mesh(box(0.08, 0.08, 1.3), dark, 0.18, 1.55, 0.6));
      body.add(mesh(cyl(0.05, 0.05, 0.3, 6), mat, 0.18, 1.65, 0.4, Math.PI / 2));
      body.add(mesh(box(0.12, 0.12, 0.14), trim, 0.18, 1.55, 1.25));
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const l = leg(Math.cos(ang) * 0.2, Math.sin(ang) * 0.2, 1.4, 0.05);
        l.rotation.z = Math.cos(ang) * 0.35;
        l.rotation.x = -Math.sin(ang) * 0.35;
      }
      muzzle.position.set(0.18, 1.55, 1.32);
    } else if (style === 'ruche') {
      // épine lointaine : tige enracinée, cosse oculaire, dard démesuré
      for (let k = 0; k < 5; k++) {
        const ang = (k / 5) * Math.PI * 2;
        const r = leg(Math.cos(ang) * 0.25, Math.sin(ang) * 0.25, 0.5, 0.06);
        r.rotation.z = Math.cos(ang) * 1.0;
        r.rotation.x = -Math.sin(ang) * 1.0;
      }
      body.add(mesh(cyl(0.12, 0.22, 1.4, 6), mat, 0, 0.75, 0, 0.1));
      const pod = mesh(blob(0.32, 81), dark, 0, 1.6, 0.1);
      pod.scale.set(1, 0.8, 1.3);
      body.add(pod);
      body.add(mesh(sph(0.13, 8, 6), glowMat, 0, 1.62, 0.42));
      body.add(mesh(cone(0.06, 1.4, 5), trim, 0.15, 1.5, 0.9, Math.PI / 2));
      for (let k = 0; k < 4; k++) body.add(mesh(cone(0.04, 0.3, 4), trim, Math.cos(k * 1.6) * 0.18, 0.5 + k * 0.25, Math.sin(k * 1.6) * 0.18, 0, 0, Math.cos(k * 1.6) * 1.2));
      muzzle.position.set(0.15, 1.55, 1.6);
    } else {
      // tireur des crêtes : capuche, cape, fusil long à lunette
      humanoid({ head: 'hood', pads: false, pack: true });
      body.add(mesh(cyl(0.3, 0.45, 0.8, 6), dark, 0, 1.15, -0.05));
      leg2(0.14, 0.8, 0.085);
      leg2(-0.14, 0.8, 0.085);
      arm(-0.32, 1.55, 0.7, 0.06, 1.0);
      const gun = new THREE.Group();
      gun.position.set(0.3, 1.45, 0.1);
      gun.add(mesh(box(0.07, 0.1, 1.35), dark, 0, 0, 0.45));
      gun.add(mesh(cyl(0.045, 0.045, 0.3, 6), mat, 0, 0.1, 0.25, Math.PI / 2));
      gun.add(mesh(sph(0.04, 6, 4), glowMat, 0, 0.1, 0.42));
      gun.add(mesh(box(0.08, 0.12, 0.3), mat, 0, -0.04, -0.15));
      body.add(gun);
      arms.push(gun);
      muzzle.position.set(0.3, 1.45, 1.15);
    }
  } else if (kind === 'shielder' && style === 'colonie') {
    // mineur à bouclier : casque à lampe, plaques de tôle rivetées, pioche
    humanoid({ head: 'mask', width: 1.2, hunch: 0.15 });
    body.add(mesh(cyl(0.2, 0.22, 0.12, 8), trim, 0, 1.98, 0.02));
    body.add(mesh(cyl(0.06, 0.06, 0.06, 8), glowMat, 0, 1.98, 0.22, Math.PI / 2));
    leg2(0.17, 0.78, 0.11);
    leg2(-0.17, 0.78, 0.11);
    const a = arm(0.4, 1.55, 0.75, 0.075, 0.6);
    a.add(mesh(box(0.06, 0.06, 0.9), dark, 0, -0.75, 0.3));
    a.add(mesh(cone(0.06, 0.4, 4), trim, 0, -0.75, 0.78, Math.PI / 2));
    const sh = new THREE.Group();
    sh.name = 'shield';
    sh.position.set(-0.25, 1.1, 0.55);
    sh.rotation.y = 0.25;
    sh.add(mesh(box(0.8, 1.0, 0.06), mat, 0, 0.1, 0, 0, 0, 0.08));
    sh.add(mesh(box(0.55, 0.6, 0.07), dark, 0.18, -0.35, 0.02, 0, 0, -0.15));
    for (let k = 0; k < 6; k++) sh.add(mesh(sph(0.03, 4, 3), trim, -0.3 + (k % 3) * 0.3, 0.45 - Math.floor(k / 3) * 0.6, 0.05));
    sh.add(mesh(box(0.3, 0.06, 0.08), glowMat, 0, 0.3, 0.04));
    body.add(sh);
    muzzle.position.set(0, 1.2, 0.7);
  } else if (kind === 'shielder' && style === 'ruche') {
    // carapace vivante : créature basse sous un dôme chitineux frontal
    const dome = mesh(sph(0.95, 10, 6, ), dark, 0, 0.9, 0.2);
    dome.scale.set(1.15, 0.9, 0.75);
    body.add(dome);
    for (let k = 0; k < 4; k++) {
      const ridge = mesh(tor(0.95 - k * 0.12, 0.05, Math.PI), trim, 0, 0.9, 0.25 + k * 0.08, 0, 0, 0);
      ridge.scale.set(1.15, 0.9, 1);
      body.add(ridge);
    }
    body.add(mesh(blob(0.55, 91), mat, 0, 0.75, -0.45));
    for (const s of [-1, 1]) body.add(mesh(sph(0.07, 6, 4), glowMat, s * 0.25, 0.9, 0.9));
    for (let k = 0; k < 3; k++) {
      leg(0.75, 0.4 - k * 0.45, 0.75, 0.07).rotation.z = -0.6;
      leg(-0.75, 0.4 - k * 0.45, 0.75, 0.07).rotation.z = 0.6;
    }
    muzzle.position.set(0, 0.9, 1.0);
  } else if (kind === 'shielder') {
    // garde anti-émeute : armure lourde, casque à visière, grand bouclier
    humanoid({ head: 'helmet', width: 1.15 });
    leg2(0.17, 0.8, 0.105);
    leg2(-0.17, 0.8, 0.105);
    arm(-0.4, 1.55, 0.75, 0.075, 0.5);
    const sh = new THREE.Group();
    sh.name = 'shield';
    sh.position.set(0, 1.15, 0.55);
    sh.add(mesh(box(1.25, 1.7, 0.08), dark, 0, 0, 0));
    sh.add(mesh(box(1.1, 0.5, 0.1), mat, 0, 0.35, 0.01));
    sh.add(mesh(box(0.5, 0.14, 0.11), glowMat, 0, 0.35, 0.02));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, 0.85, 0));
    sh.add(mesh(box(1.3, 0.06, 0.1), glowMat, 0, -0.85, 0));
    sh.add(mesh(box(1.1, 0.14, 0.1), trim, 0, -0.55, 0.01));
    for (const s of [-1, 1]) sh.add(mesh(box(0.06, 1.6, 0.12), mat, s * 0.6, 0, 0.01));
    body.add(sh);
    muzzle.position.set(0, 1.2, 0.7);
  } else if (kind === 'summoner' && style !== 'ruche') {
    if (style === 'station') {
      // fabricateur de la soute : imprimante sur chenilles, bras d'assemblage, buse lumineuse
      body.add(mesh(box(1.3, 1.0, 1.1), mat, 0, 0.95, 0));
      body.add(mesh(box(1.4, 0.3, 1.3), dark, 0, 0.3, 0));
      body.add(mesh(box(0.9, 0.5, 0.06), glowMat, 0, 1.1, 0.56));
      for (const s of [-1, 1]) {
        const a = arm(s * 0.55, 1.6, 0.9, 0.07, 1.1);
        a.add(mesh(cone(0.07, 0.2, 5), trim, 0, -0.95, 0.1, Math.PI));
      }
      body.add(mesh(cyl(0.08, 0.08, 0.6, 6), dark, 0, 1.7, -0.3));
    } else {
      // contremaître contaminé : casque de chantier, mégaphone, gilet
      humanoid({ head: 'infected', width: 1.15, pack: true });
      leg2(0.16, 0.78, 0.09);
      leg2(-0.16, 0.78, 0.09);
      arm(-0.34, 1.45, 0.82, 0.065, 0.4);
      const a = arm(0.34, 1.45, 0.82, 0.065, 1.3);
      a.add(mesh(cone(0.14, 0.35, 8), trim, 0, -0.9, 0.15, -Math.PI / 2));
      body.add(mesh(box(0.5, 0.06, 0.32), glowMat, 0, 1.35, 0));
    }
    muzzle.position.set(0, 1.3, 0.8);
  } else if (kind === 'summoner') {
    // pondeuse : abdomen gonflé, œufs dorsaux, tête à mandibules
    const abdomen = mesh(blob(0.7, 13), mat, 0, 1.0, -0.15);
    abdomen.scale.set(1, 0.9, 1.25);
    body.add(abdomen);
    for (let k = 0; k < 5; k++) {
      const band = mesh(tor(0.66 - Math.abs(k - 2) * 0.08, 0.04), dark, 0, 1.0, -0.6 + k * 0.22);
      body.add(band);
    }
    body.add(mesh(blob(0.35, 14), dark, 0, 1.15, 0.72));
    for (const s of [-1, 1]) {
      body.add(mesh(sph(0.1, 6, 4), glowMat, s * 0.13, 1.25, 1.0));
      body.add(mesh(cone(0.05, 0.3, 4), trim, s * 0.12, 1.02, 1.05, Math.PI / 2 + 0.3, 0, s * 0.3));
    }
    for (let k = 0; k < 6; k++) {
      const egg = mesh(sph(0.2, 7, 5), glowMat, Math.cos(k) * 0.35, 1.62 + Math.sin(k * 2) * 0.1, Math.sin(k) * 0.35 - 0.25);
      egg.scale.set(1, 1.3, 1);
      body.add(egg);
    }
    for (let k = 0; k < 3; k++) {
      leg(0.55, 0.4 - k * 0.4, 0.7, 0.07).rotation.z = -0.35;
      leg(-0.55, 0.4 - k * 0.4, 0.7, 0.07).rotation.z = 0.35;
    }
    muzzle.position.set(0, 1.1, 1.0);
  } else if (kind === 'charger') {
    if (style === 'ruche') {
      // scarabée bélier : carapace bombée, corne frontale, six pattes
      const shell = mesh(blob(0.85, 21), mat, 0, 1.0, -0.1);
      shell.scale.set(1, 0.75, 1.3);
      body.add(shell);
      body.add(mesh(blob(0.42, 22), dark, 0, 0.85, 0.95));
      body.add(mesh(cone(0.16, 1.0, 5), trim, 0, 1.15, 1.45, Math.PI / 2 - 0.5));
      for (const s of [-1, 1]) body.add(mesh(sph(0.07, 6, 4), glowMat, s * 0.2, 0.95, 1.25));
      for (let k = 0; k < 3; k++) {
        leg(0.7, 0.5 - k * 0.55, 0.85, 0.08).rotation.z = -0.5;
        leg(-0.7, 0.5 - k * 0.55, 0.85, 0.08).rotation.z = 0.5;
      }
    } else if (style === 'colonie') {
      // taureau de forage : petit engin à chenilles, tête de forage rotative, cornes d'acier
      treads(0.5, 1.6, 0.5);
      body.add(mesh(box(0.9, 0.55, 1.3), mat, 0, 0.75, 0));
      body.add(mesh(box(0.6, 0.35, 0.5), dark, 0, 1.2, -0.3));
      body.add(mesh(box(0.4, 0.06, 0.04), glowMat, 0, 1.25, -0.04));
      const head = mesh(cone(0.4, 0.9, 8), trim, 0, 0.8, 1.05, Math.PI / 2);
      body.add(head);
      spinners.push(head);
      for (const s of [-1, 1]) body.add(mesh(cone(0.08, 0.6, 5), trim, s * 0.45, 1.15, 0.55, -0.9, 0, s * -0.4));
      body.add(mesh(cyl(0.05, 0.05, 0.5, 6), dark, 0.3, 1.3, -0.55));
    } else {
      // exosquelette de chargement : bélier frontal, épaules massives
      humanoid({ head: 'helmet', width: 1.45, hunch: 0.45 });
      leg2(0.24, 0.8, 0.12);
      leg2(-0.24, 0.8, 0.12);
      body.add(mesh(box(1.15, 0.85, 0.18), trim, 0, 1.25, 0.62));
      body.add(mesh(box(1.25, 0.12, 0.22), dark, 0, 1.7, 0.62));
      for (const s of [-1, 1]) body.add(mesh(cyl(0.12, 0.12, 0.7, 6), dark, s * 0.45, 1.2, 0.3, Math.PI / 2));
      body.add(mesh(box(0.5, 0.06, 0.06), glowMat, 0, 1.45, 0.72));
    }
    muzzle.position.set(0, 1.2, 0.9);
  } else if (kind === 'leaper') {
    if (style === 'ruche') {
      // puce de galerie : corps compact, pattes arrière démesurées
      const b0 = mesh(blob(0.42, 31), mat, 0, 0.9, 0);
      b0.scale.set(0.9, 0.9, 1.2);
      body.add(b0);
      body.add(mesh(blob(0.22, 32), dark, 0, 1.0, 0.5));
      for (const s of [-1, 1]) {
        body.add(mesh(sph(0.05, 6, 4), glowMat, s * 0.1, 1.08, 0.66));
        const back = leg(s * 0.35, -0.25, 1.1, 0.07);
        back.rotation.z = s * -0.9;
        back.rotation.x = 0.6;
        leg(s * 0.3, 0.35, 0.8, 0.05).rotation.z = s * -0.4;
      }
    } else if (style === 'colonie') {
      // chien de garde augmenté : quadrupède, plaques, mâchoire mécanique
      const torso = mesh(box(0.5, 0.5, 1.2), mat, 0, 0.85, 0);
      body.add(torso);
      body.add(mesh(box(0.55, 0.12, 1.0), dark, 0, 1.14, -0.05));
      body.add(mesh(box(0.34, 0.32, 0.45), dark, 0, 1.0, 0.75));
      body.add(mesh(box(0.28, 0.1, 0.3), trim, 0, 0.86, 0.9));
      body.add(mesh(box(0.26, 0.05, 0.05), glowMat, 0, 1.08, 0.98));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * 0.2, sz * 0.45, 0.62, 0.07, mat);
    } else {
      // grappin de coque : robot maigre, jambes à ressort, griffes magnétiques
      humanoid({ head: 'visor', width: 0.8, hunch: 0.55, pads: false });
      leg2(0.14, 0.9, 0.07);
      leg2(-0.14, 0.9, 0.07);
      for (const s of [-1, 1]) {
        const a = arm(s * 0.3, 1.45, 0.9, 0.05, 0.9);
        a.add(mesh(cone(0.06, 0.3, 4), trim, 0, -0.95, 0.15, Math.PI / 2));
      }
    }
    muzzle.position.set(0, 1.0, 0.8);
  } else if (kind === 'mortar') {
    if (style === 'ruche') {
      // projeteur de spores : poche contractile, cheminée dorsale
      const sac = mesh(blob(0.7, 41), mat, 0, 0.9, 0);
      sac.scale.set(1, 1.1, 1);
      body.add(sac);
      body.add(mesh(cyl(0.18, 0.3, 0.8, 7), dark, 0, 1.75, -0.15, -0.3));
      body.add(mesh(sph(0.2, 7, 5), glowMat, 0, 2.15, -0.3));
      for (let k = 0; k < 4; k++) leg(Math.cos(k * 1.57) * 0.5, Math.sin(k * 1.57) * 0.5, 0.55, 0.07).rotation.z = Math.cos(k * 1.57) * -0.5;
      muzzle.position.set(0, 2.2, -0.3);
    } else if (style === 'station') {
      // artilleur de quarantaine : tourelle sur chenilles, tube de mortier, dôme capteur
      treads(0.45, 1.2, 0.4);
      body.add(mesh(box(0.8, 0.45, 1.0), mat, 0, 0.65, 0));
      body.add(mesh(cyl(0.35, 0.4, 0.3, 8), dark, 0, 1.02, 0));
      body.add(mesh(sph(0.18, 8, 5), trim, 0.22, 1.25, 0.2));
      body.add(mesh(sph(0.07, 6, 4), glowMat, 0.22, 1.27, 0.36));
      const tube = mesh(cyl(0.12, 0.14, 1.0, 8), dark, -0.05, 1.55, -0.1, -0.45);
      body.add(tube);
      body.add(mesh(tor(0.13, 0.03), glowMat, -0.05, 1.97, 0.12, 1.12));
      muzzle.position.set(-0.05, 2.0, 0.15);
    } else {
      // mortier de chantier : tube sur l'épaule, trépied replié
      humanoid({ head: 'mask', pack: true });
      leg2(0.15, 0.78, 0.085);
      leg2(-0.15, 0.78, 0.085);
      body.add(mesh(cyl(0.13, 0.15, 1.1, 8), dark, 0.32, 1.95, -0.1, -0.5));
      body.add(mesh(tor(0.15, 0.03), trim, 0.32, 2.45, 0.15, 1.07));
      body.add(mesh(box(0.06, 0.06, 0.2), glowMat, 0.32, 1.6, 0.25));
      arm(-0.3, 1.45, 0.8, 0.06, 0.4);
      muzzle.position.set(0.32, 2.45, 0.2);
    }
  } else if (kind === 'healer') {
    if (style === 'ruche') {
      // nourrice : corps en poire, sacs de sève lumineux, filaments
      const b0 = mesh(blob(0.55, 51), mat, 0, 1.0, 0);
      b0.scale.set(0.9, 1.3, 0.9);
      body.add(b0);
      for (let k = 0; k < 4; k++) {
        const sac = mesh(sph(0.16, 7, 5), glowMat, Math.cos(k * 1.6) * 0.42, 1.2 + (k % 2) * 0.25, Math.sin(k * 1.6) * 0.42);
        body.add(sac);
      }
      for (let k = 0; k < 6; k++) leg(Math.cos(k) * 0.3, Math.sin(k) * 0.3, 0.6, 0.035).rotation.z = Math.cos(k) * -0.3;
    } else if (style === 'station') {
      // infirmier automatique : colonne médicale sur roue, bras manipulateurs, croix lumineuse
      body.add(mesh(cyl(0.22, 0.22, 0.14, 10), dark, 0, 0.12, 0, 0, 0, Math.PI / 2));
      legs.push(body.children[body.children.length - 1]);
      body.add(mesh(cyl(0.3, 0.36, 0.9, 8), trim, 0, 0.75, 0));
      body.add(mesh(cyl(0.26, 0.3, 0.35, 8), mat, 0, 1.38, 0));
      body.add(mesh(sph(0.22, 8, 6), mat, 0, 1.7, 0));
      body.add(mesh(box(0.3, 0.06, 0.04), glowMat, 0, 1.72, 0.2));
      body.add(mesh(box(0.08, 0.26, 0.04), glowMat, 0, 1.05, 0.33));
      body.add(mesh(box(0.26, 0.08, 0.04), glowMat, 0, 1.05, 0.33));
      for (const s of [-1, 1]) {
        const a = arm(s * 0.36, 1.45, 0.7, 0.04, 0.9);
        a.add(mesh(cyl(0.02, 0.005, 0.25, 4), glowMat, 0, -0.72, 0.1, Math.PI / 2));
      }
      const halo = mesh(tor(0.3, 0.02), glowMat, 0, 2.0, 0, Math.PI / 2);
      body.add(halo);
      spinners.push(halo);
    } else {
      // médecin de la colonie : blouse, sacoche, halo vert de soin
      humanoid({ head: 'hood', width: 0.9 });
      leg2(0.14, 0.78, 0.08);
      leg2(-0.14, 0.78, 0.08);
      arm(0.3, 1.45, 0.8, 0.055, 0.5);
      arm(-0.3, 1.45, 0.8, 0.055, 0.5);
      body.add(mesh(box(0.34, 0.3, 0.2), trim, 0, 1.2, -0.26));
      body.add(mesh(box(0.08, 0.22, 0.04), glowMat, 0, 1.4, 0.2));
      body.add(mesh(box(0.22, 0.08, 0.04), glowMat, 0, 1.4, 0.2));
      const halo = mesh(tor(0.32, 0.025), glowMat, 0, 2.2, 0, Math.PI / 2);
      body.add(halo);
      spinners.push(halo);
    }
    muzzle.position.set(0.3, 1.3, 0.5);
  } else if (kind === 'swarm') {
    if (style === 'ruche') {
      // larve nouvelle-née
      for (let k = 0; k < 3; k++) body.add(mesh(blob(0.18 - k * 0.03, 60 + k), k % 2 ? dark : mat, 0, 0.18, 0.2 - k * 0.2));
      body.add(mesh(sph(0.04, 5, 4), glowMat, 0, 0.26, 0.34));
    } else if (style === 'colonie') {
      // rat de rouille contaminé
      const b0 = mesh(blob(0.2, 66), mat, 0, 0.2, 0);
      b0.scale.set(0.9, 0.8, 1.5);
      body.add(b0);
      body.add(mesh(cone(0.1, 0.22, 5), dark, 0, 0.22, 0.36, Math.PI / 2));
      body.add(mesh(cyl(0.02, 0.01, 0.5, 4), dark, 0, 0.16, -0.5, Math.PI / 2 + 0.3));
      for (const s of [-1, 1]) body.add(mesh(sph(0.03, 5, 4), glowMat, s * 0.06, 0.28, 0.4));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * 0.12, sz * 0.15, 0.14, 0.025);
    } else {
      // nettoyeur : petit dôme à quatre pattes
      body.add(mesh(cyl(0.2, 0.24, 0.14, 8), mat, 0, 0.24, 0));
      body.add(mesh(sph(0.14, 7, 4), dark, 0, 0.32, 0));
      body.add(mesh(box(0.12, 0.04, 0.04), glowMat, 0, 0.36, 0.13));
      for (let k = 0; k < 4; k++) leg(Math.cos(k * 1.57 + 0.78) * 0.2, Math.sin(k * 1.57 + 0.78) * 0.2, 0.2, 0.025).rotation.z = Math.cos(k * 1.57 + 0.78) * -0.6;
    }
    muzzle.position.set(0, 0.3, 0.3);
  } else if (kind === 'cloaker') {
    if (style === 'ruche') {
      // traqueur translucide : silhouette longue, bras-faux
      humanoid({ head: 'infected', width: 0.75, hunch: 0.3, pads: false });
      leg2(0.13, 0.85, 0.07);
      leg2(-0.13, 0.85, 0.07);
      for (const s of [-1, 1]) {
        const a = arm(s * 0.28, 1.5, 1.0, 0.045, 1.0);
        a.add(mesh(cone(0.05, 0.6, 4), trim, 0, -1.1, 0.2, Math.PI / 2 + 0.4));
      }
    } else if (style === 'station') {
      // ombre de la passerelle : silhouette lisse en camouflage optique, tête miroir sans visage
      leg2(0.12, 0.85, 0.065);
      leg2(-0.12, 0.85, 0.065);
      const torso = mesh(cyl(0.2, 0.14, 0.75, 6), mat, 0, 1.25, 0);
      torso.scale.set(1.3, 1, 0.8);
      body.add(torso);
      body.add(mesh(sph(0.16, 10, 8), trim, 0, 1.8, 0.02));
      body.add(mesh(box(0.02, 0.5, 0.02), glowMat, 0, 1.3, 0.17));
      for (const s of [-1, 1]) {
        const a = arm(s * 0.26, 1.55, 0.85, 0.04, 0.8);
        a.add(mesh(box(0.02, 0.05, 0.6), glowMat, 0, -0.85, 0.35));
      }
    } else {
      // rôdeur des tempêtes : accroupi, cape en lambeaux, grosses lunettes, couteau long
      humanoid({ head: 'hood', width: 0.95, hunch: 0.6, pads: false });
      body.add(mesh(cone(0.55, 1.1, 7), dark, 0, 1.05, -0.15, -0.2));
      for (const s of [-1, 1]) body.add(mesh(cyl(0.06, 0.06, 0.05, 8), glowMat, s * 0.07, 1.62, 0.4, Math.PI / 2));
      leg2(0.15, 0.7, 0.08);
      leg2(-0.15, 0.7, 0.08);
      const a = arm(0.32, 1.35, 0.8, 0.055, 1.1);
      a.add(mesh(box(0.03, 0.04, 0.55), trim, 0, -0.82, 0.3));
      arm(-0.32, 1.35, 0.8, 0.055, 0.4);
    }
    muzzle.position.set(0, 1.3, 0.6);
  } else if (kind === 'splitter' && style === 'station') {
    // amas de nanites : nuée de cubes métalliques autour d'un noyau lumineux
    body.add(mesh(sph(0.3, 8, 6), glowMat, 0, 1.0, 0));
    const cloud = new THREE.Group();
    cloud.position.y = 1.0;
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4;
      const r = 0.45 + (k % 4) * 0.14;
      const sz = 0.12 + (k % 3) * 0.06;
      cloud.add(mesh(box(sz, sz, sz), k % 3 ? mat : dark, Math.cos(a) * r, Math.sin(k * 1.3) * 0.55, Math.sin(a) * r, k, k * 0.5, 0));
    }
    body.add(cloud);
    spinners.push(cloud);
    cloud.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 1.0, 0.8);
  } else if (kind === 'splitter' && style === 'colonie') {
    // colosse de boue : golem trapu de boue séchée, ferraille et câbles fichés dedans
    body.add(mesh(blob(0.7, 101), mat, 0, 1.25, 0));
    body.add(mesh(blob(0.35, 102), mat, 0, 2.0, 0.1));
    body.add(mesh(sph(0.08, 6, 4), glowMat, 0.1, 2.05, 0.38));
    for (const s of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(s * 0.7, 1.55, 0);
      a.add(mesh(blob(0.3, 103), dark, 0, -0.35, 0.1));
      a.add(mesh(blob(0.26, 104), mat, 0, -0.85, 0.2));
      body.add(a);
      arms.push(a);
      leg(s * 0.3, 0, 0.6, 0.2, mat);
    }
    for (let k = 0; k < 5; k++) body.add(mesh(box(0.06, 0.5, 0.06), trim, Math.cos(k * 1.3) * 0.5, 1.3 + (k % 2) * 0.2, Math.sin(k * 1.3) * 0.5, k * 0.4, 0, k * 0.3));
    muzzle.position.set(0, 1.6, 0.8);
  } else if (kind === 'splitter') {
    // masse bourgeonnante de la Ruche
    const core = mesh(blob(0.9, 71), mat, 0, 0.95, 0);
    core.scale.set(1.1, 0.95, 1.1);
    body.add(core);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.25;
      const lump = mesh(blob(0.38, 72 + k), k % 2 ? dark : mat, Math.cos(a) * 0.75, 0.6 + (k % 3) * 0.35, Math.sin(a) * 0.75);
      body.add(lump);
    }
    for (let k = 0; k < 3; k++) body.add(mesh(sph(0.14, 6, 4), glowMat, Math.cos(k * 2.1) * 0.45, 1.35, Math.sin(k * 2.1) * 0.45 + 0.3));
    muzzle.position.set(0, 1.4, 0.9);
  } else {
    // BOSS : un modèle par hôte de la Dérive
    const model = bossModel ?? (style === 'station' ? 'iris' : style === 'colonie' ? 'harvester' : style === 'cite' ? 'breach' : 'matrone');
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.25, depthWrite: false });
    extra.push(glass);
    muzzle.position.set(0, 3, 1.4);
    if (buildHost(model, kit)) {
      // hôte redessiné (v3.2.3, hosts.ts)
    } else if (PUITS_BOSSES.has(model)) {
      buildPuitsBoss(model, kit);
    } else if (CITE_BOSSES.has(model)) {
      buildCiteBoss(model, kit);
    } else if (model === 'iris') {
      // Superviseure IRIS : noyau à facettes, œil, anneaux, panneaux orbitaux
      body.add(mesh(ico(1.3, 1), mat, 0, 3, 0));
      body.add(mesh(ico(1.36, 0), dark, 0, 3, 0)).scale.set(1, 1, 0.6);
      body.add(mesh(cyl(0.75, 0.75, 0.3, 12), dark, 0, 3, 0.95, Math.PI / 2));
      body.add(mesh(sph(0.62, 10, 8), glowMat, 0, 3, 1.05));
      body.add(mesh(tor(0.78, 0.06), trim, 0, 3, 1.1));
      for (let k = 0; k < 3; k++) {
        const r = mesh(tor(2 + k * 0.45, 0.08), k === 1 ? glowMat : dark, 0, 3, 0, k * 1.1, k * 0.7);
        body.add(r);
        spinners.push(r);
      }
      const orbit = new THREE.Group();
      orbit.position.y = 3;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        orbit.add(mesh(box(0.5, 0.8, 0.1), mat, Math.cos(a) * 2.6, 0, Math.sin(a) * 2.6, 0, -a + Math.PI / 2));
        orbit.add(mesh(box(0.3, 0.06, 0.12), glowMat, Math.cos(a) * 2.6, 0.2, Math.sin(a) * 2.6, 0, -a + Math.PI / 2));
      }
      body.add(orbit);
      spinners.push(orbit);
    } else if (model === 'surgeon') {
      // Dr Varga : capsule de soins suspendue, corps fusionné, six bras chirurgicaux
      body.add(mesh(cyl(0.35, 0.5, 2.6, 8), dark, 0, 5.4, 0));
      body.add(mesh(cyl(1.1, 1.1, 0.35, 10), mat, 0, 4.25, 0));
      body.add(mesh(cyl(1.1, 1.1, 0.35, 10), mat, 0, 1.75, 0));
      body.add(mesh(tor(1.12, 0.06), trim, 0, 4.05, 0, Math.PI / 2));
      body.add(mesh(cyl(1.0, 1.0, 2.2, 10, ), glass, 0, 3, 0));
      const fig = mesh(blob(0.6, 31), mat, 0, 3.1, 0.1);
      fig.scale.set(0.9, 1.5, 0.8);
      body.add(fig);
      body.add(mesh(sph(0.28, 7, 5), dark, 0, 3.95, 0.25));
      body.add(mesh(box(0.4, 0.06, 0.06), glowMat, 0, 3.98, 0.5));
      for (let k = 0; k < 4; k++) body.add(mesh(cyl(0.12, 0.12, 0.5, 6), glowMat, Math.cos(k * 1.6) * 1.2, 1.4, Math.sin(k * 1.6) * 1.2));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        const armp = new THREE.Group();
        armp.position.set(Math.cos(a) * 1.05, 3.9, Math.sin(a) * 1.05);
        armp.rotation.y = -a + Math.PI / 2;
        armp.add(mesh(box(0.14, 0.14, 1.1), mat, 0, 0.1, 0.5, -0.4));
        armp.add(mesh(box(0.1, 1.0, 0.1), dark, 0, -0.35, 1.0, 0.25));
        armp.add(mesh(cone(0.06, 0.4, 4), trim, 0, -0.95, 1.15, Math.PI));
        body.add(armp);
        legs.push(armp);
      }
    } else if (model === 'choir') {
      // Le Quart de nuit : six bustes soudés autour d'une colonne de câbles
      body.add(mesh(cyl(1.6, 1.8, 0.4, 8), dark, 0, 0.2, 0));
      body.add(mesh(cyl(0.5, 0.6, 5.2, 8), dark, 0, 2.8, 0));
      for (const y of [1.2, 2.6, 4.0]) body.add(mesh(tor(0.6, 0.06), trim, 0, y, 0, Math.PI / 2));
      for (let k = 0; k < 6; k++) {
        const a = -1.6 + (k / 5) * 3.2;
        const y = 2.2 + (k % 2) * 1.2;
        const bust = new THREE.Group();
        bust.position.set(Math.sin(a) * 0.9, y, Math.cos(a) * 0.9);
        bust.rotation.y = a;
        const ch = mesh(cyl(0.38, 0.26, 0.55, 4), mat, 0, 0, 0.1, 0, Math.PI / 4);
        ch.scale.set(1, 1, 0.6);
        bust.add(ch);
        bust.add(mesh(box(0.26, 0.28, 0.28), mat, 0, 0.45, 0.12));
        bust.add(mesh(box(0.28, 0.06, 0.05), glowMat, 0, 0.47, 0.27));
        bust.add(mesh(box(0.5, 0.08, 0.3), dark, 0, 0.26, 0.1));
        body.add(bust);
      }
      for (let k = 0; k < 8; k++) body.add(mesh(tor(0.7 + k * 0.05, 0.03, Math.PI), dark, 0, 1.2 + k * 0.5, 0, 0, k, Math.PI / 2));
      const halo = mesh(tor(1.6, 0.05), glowMat, 0, 5.3, 0, Math.PI / 2);
      body.add(halo);
      spinners.push(halo);
    } else if (model === 'loader') {
      // Contremaître Okafor : exosquelette de chargement, conteneur dorsal, fourches
      body.add(mesh(box(2.6, 1.6, 1.8), mat, 0, 2.9, 0));
      body.add(mesh(box(2.65, 0.25, 1.85), trim, 0, 2.15, 0));
      body.add(mesh(box(1.4, 0.9, 0.1), glass, 0, 3.1, 0.92));
      const pilot = mesh(blob(0.35, 41), dark, 0, 3.05, 0.5);
      body.add(pilot);
      body.add(mesh(box(0.5, 0.08, 0.05), glowMat, 0, 3.35, 0.97));
      body.add(mesh(box(2.4, 1.5, 1.6), dark, 0, 4.4, -0.6));
      body.add(mesh(box(2.45, 0.2, 1.65), trim, 0, 4.4, -0.6));
      body.add(mesh(sph(0.15, 6, 4), glowMat, 0.9, 5.25, -0.1));
      for (const x of [-0.7, 0.7]) {
        const l = leg2(x, 2.1, 0.32);
        l.add(mesh(box(0.9, 0.2, 1.2), dark, 0, -2.0, 0.2));
      }
      for (const s of [-1, 1]) {
        const a = new THREE.Group();
        a.position.set(s * 1.55, 3.2, 0.3);
        a.add(mesh(box(0.45, 0.45, 0.45), dark));
        a.add(mesh(box(0.3, 1.4, 0.3), mat, 0, -0.7, 0.3));
        a.add(mesh(box(0.5, 0.12, 1.3), trim, 0, -1.4, 0.9));
        a.add(mesh(box(0.1, 0.08, 1.3), dark, -0.15, -1.32, 0.9));
        a.add(mesh(box(0.1, 0.08, 1.3), dark, 0.15, -1.32, 0.9));
        body.add(a);
        arms.push(a);
      }
      muzzle.position.set(0, 3.2, 1.6);
    } else if (model === 'archive') {
      // ARCHIVE : monolithe de serveurs, anneaux de données, câbles
      for (let k = 0; k < 6; k++) {
        body.add(mesh(box(2.4 - k * 0.12, 0.75, 1.7 - k * 0.06), k % 2 ? dark : mat, 0, 0.4 + k * 0.8, 0));
        for (let l = 0; l < 4; l++) body.add(mesh(box(0.3, 0.05, 0.04), l === 1 ? glowMat : trim, -0.75 + l * 0.5, 0.4 + k * 0.8, 0.88 - k * 0.03));
      }
      body.add(mesh(cyl(0.7, 0.7, 0.3, 10), dark, 0, 3, 0.95, Math.PI / 2));
      body.add(mesh(sph(0.5, 10, 8), glowMat, 0, 3, 1.05));
      body.add(mesh(cyl(0.06, 0.06, 1.6, 4), dark, 0, 5.4, 0));
      body.add(mesh(sph(0.15, 6, 4), glowMat, 0, 6.25, 0));
      for (let k = 0; k < 2; k++) {
        const r = mesh(tor(2.0 + k * 0.4, 0.06), k ? glowMat : trim, 0, 2.4 + k * 1.4, 0, Math.PI / 2 + k * 0.2);
        body.add(r);
        spinners.push(r);
      }
      for (let k = 0; k < 6; k++) body.add(mesh(cyl(0.07, 0.07, 3.0, 4), dark, Math.cos(k) * 1.4, 1.2, Math.sin(k) * 0.9, Math.sin(k) * 0.3, 0, Math.cos(k) * 0.4));
    } else if (model === 'harvester') {
      // La Moissonneuse : méca agricole géant, rotor à lames, silos, cabine
      body.add(mesh(box(3, 1.8, 2.4), mat, 0, 2.6, 0));
      body.add(mesh(box(3.05, 0.2, 2.45), trim, 0, 1.8, 0));
      body.add(mesh(box(2, 1, 1.6), dark, 0, 3.9, -0.2));
      body.add(mesh(box(1.6, 0.6, 0.08), glowMat, 0, 3.95, 0.62));
      for (const s of [-1, 1]) {
        body.add(mesh(cyl(0.35, 0.35, 1.8, 8), dark, s * 1.2, 4.2, -0.9));
        body.add(mesh(cone(0.36, 0.4, 8), mat, s * 1.2, 5.3, -0.9));
        body.add(mesh(cyl(0.1, 0.1, 1.2, 6), dark, s * 0.6, 4.7, -1.0));
      }
      for (const x of [-1.1, 1.1])
        for (const z of [-0.8, 0.8]) {
          const l = leg(x, z, 1.8, 0.3);
          l.add(mesh(box(0.7, 0.2, 0.8), dark, 0, -1.75, 0));
          l.add(mesh(box(0.45, 0.3, 0.45), trim, 0, -0.9, 0.2));
        }
      const blade = new THREE.Group();
      blade.position.set(0, 2.2, 1.6);
      blade.add(mesh(cyl(0.35, 0.35, 0.4, 8), dark, 0, 0, 0, Math.PI / 2));
      for (let k = 0; k < 6; k++) {
        const b = mesh(box(0.18, 1.7, 0.1), glowMat, 0, 0, 0);
        b.rotation.z = (k / 6) * Math.PI;
        blade.add(b);
      }
      body.add(blade);
      spinners.push(blade);
      muzzle.position.set(0, 3.9, 1);
    } else if (model === 'governor') {
      // Gouverneur Sato : blindé de parade quadrupède, tribune, haut-parleurs, étendard
      body.add(mesh(box(2.6, 1.0, 2.2), mat, 0, 2.1, 0));
      body.add(mesh(box(2.65, 0.18, 2.25), trim, 0, 1.65, 0));
      for (const [x, z] of [[-1.0, 0.8], [1.0, 0.8], [-1.0, -0.8], [1.0, -0.8]]) {
        const l = leg(x, z, 1.6, 0.22);
        l.add(mesh(box(0.55, 0.2, 0.7), dark, 0, -1.55, 0));
      }
      body.add(mesh(box(1.6, 0.9, 1.2), dark, 0, 3.05, -0.2));
      const torso = mesh(cyl(0.45, 0.32, 0.7, 4), mat, 0, 3.85, 0.15, 0, Math.PI / 4);
      torso.scale.set(1, 1, 0.6);
      body.add(torso);
      body.add(mesh(sph(0.24, 7, 5), dark, 0, 4.45, 0.15));
      body.add(mesh(box(0.3, 0.05, 0.05), glowMat, 0, 4.48, 0.38));
      body.add(mesh(box(1.8, 0.12, 1.5), trim, 0, 4.95, -0.1));
      for (const s of [-1, 1]) {
        body.add(mesh(cone(0.35, 0.7, 8), dark, s * 1.15, 3.4, 0.4, Math.PI / 2 - 0.2, 0, s * -0.2));
        body.add(mesh(cyl(0.18, 0.18, 0.1, 8), glowMat, s * 1.0, 2.2, 1.12, Math.PI / 2));
      }
      body.add(mesh(cyl(0.04, 0.04, 2.4, 4), dark, -1.0, 4.3, -0.9));
      const flag = mesh(box(0.9, 0.55, 0.04), trim, -0.5, 5.2, -0.9);
      body.add(flag);
      muzzle.position.set(0, 3.4, 1.2);
    } else if (model === 'twins') {
      // Les Jumeaux Reyes : géant à deux torses, deux têtes, quatre bras
      body.add(mesh(box(1.9, 0.8, 1.2), dark, 0, 2.1, 0));
      for (const s of [-1, 1]) {
        const ch = mesh(cyl(1.15, 0.75, 1.6, 4), mat, s * 0.78, 3.0, 0, 0, Math.PI / 4, s * -0.12);
        ch.scale.set(1, 1, 0.7);
        body.add(ch);
        body.add(mesh(box(0.7, 0.3, 0.1), trim, s * 0.62, 3.1, 0.38));
        body.add(mesh(cyl(0.16, 0.2, 0.25, 6), dark, s * 0.68, 3.8, 0));
      }
      body.add(mesh(sph(0.36, 7, 5), dark, -0.72, 4.15, 0.05));
      body.add(mesh(box(0.44, 0.08, 0.06), glowMat, -0.72, 4.2, 0.34));
      const h2 = mesh(blob(0.36, 51), mat, 0.75, 4.15, 0.05);
      body.add(h2);
      body.add(mesh(sph(0.07, 5, 4), glowMat, 0.66, 4.22, 0.36));
      body.add(mesh(sph(0.07, 5, 4), glowMat, 0.86, 4.22, 0.36));
      body.add(mesh(blob(0.4, 52), glowMat, 0, 3.2, 0.3)).scale.set(0.6, 1.6, 0.4);
      for (const x of [-0.6, 0.6]) leg2(x, 1.75, 0.32);
      for (const [x, y] of [[-1.75, 3.7], [1.75, 3.7], [-1.45, 2.8], [1.45, 2.8]]) arm(x, y, 1.7, 0.18, 0.5);
      muzzle.position.set(0, 3.3, 1.0);
    } else if (model === 'driller') {
      // La Foreuse-Mère : engin à chenilles, foret géant, excroissances organiques
      for (const s of [-1, 1]) {
        body.add(mesh(box(0.7, 1.0, 3.6), dark, s * 1.4, 0.55, 0));
        for (let k = 0; k < 4; k++) body.add(mesh(cyl(0.38, 0.38, 0.75, 8), trim, s * 1.4, 0.55, -1.3 + k * 0.87, 0, 0, Math.PI / 2));
      }
      body.add(mesh(box(2.4, 1.6, 3.0), mat, 0, 1.9, -0.2));
      body.add(mesh(box(1.4, 1.0, 1.0), dark, 0, 3.1, -0.8));
      body.add(mesh(box(1.0, 0.4, 0.06), glowMat, 0, 3.2, -0.29));
      for (const s of [-1, 1]) body.add(mesh(cyl(0.16, 0.2, 1.6, 6), dark, s * 0.8, 3.6, -1.3));
      body.add(mesh(cyl(0.9, 1.0, 0.6, 10), dark, 0, 2.0, 1.5, Math.PI / 2));
      const drill = mesh(cone(0.9, 2.6, 10), trim, 0, 2.0, 3.0, Math.PI / 2);
      body.add(drill);
      spinners.push(drill);
      for (let k = 0; k < 7; k++) body.add(mesh(blob(0.35 + (k % 3) * 0.1, 60 + k), k % 2 ? glowMat : mat, Math.cos(k * 1.3) * 1.0, 2.7 + Math.sin(k) * 0.2, Math.sin(k * 1.3) * 1.2 - 0.3));
      muzzle.position.set(0, 2.0, 3.2);
    } else if (model === 'beacon') {
      // Le Relais Phare : pylône en treillis, parabole tournante, cœur émetteur
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        body.add(mesh(cyl(0.1, 0.16, 5.4, 5), dark, Math.cos(a) * 0.9, 2.6, Math.sin(a) * 0.9, Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17));
      }
      for (const y of [1.2, 2.4, 3.6]) body.add(mesh(tor(1.1 - y * 0.1, 0.05), trim, 0, y, 0, Math.PI / 2));
      body.add(mesh(ico(0.6, 0), glowMat, 0, 3, 0));
      body.add(mesh(box(1.6, 0.2, 1.6), mat, 0, 5.2, 0));
      const dish = new THREE.Group();
      dish.position.set(0, 5.9, 0);
      const d = mesh(sph(1.3, 10, 4, ), mat, 0, 0, 0);
      d.scale.set(1, 0.35, 1);
      d.rotation.x = Math.PI / 2.2;
      dish.add(d);
      dish.add(mesh(cyl(0.05, 0.05, 1.0, 4), dark, 0, 0, 0.6, Math.PI / 2.2));
      dish.add(mesh(sph(0.12, 6, 4), glowMat, 0, 0.3, 1.1));
      yspin(dish);
      for (let k = 0; k < 4; k++) body.add(mesh(sph(0.1, 5, 4), glowMat, Math.cos(k * 1.57) * 0.85, 5.35, Math.sin(k * 1.57) * 0.85));
      body.add(mesh(cyl(1.6, 1.8, 0.4, 8), dark, 0, 0.2, 0));
    } else if (model === 'matrone') {
      // La Matrone : masse organique, couronne d'épines, yeux, tentacules
      body.add(mesh(blob(1.6, 21), mat, 0, 2.6, 0));
      body.add(mesh(blob(1.0, 22), dark, 0, 3.8, 0.5));
      for (let k = 0; k < 7; k++) {
        const sp = mesh(cone(0.18, 1.1, 5), trim, Math.cos(k * 0.9) * 0.8, 4.5, Math.sin(k * 0.9) * 0.6 + 0.3);
        sp.rotation.set(Math.sin(k * 0.9) * 0.5 - 0.2, 0, -Math.cos(k * 0.9) * 0.5);
        body.add(sp);
      }
      for (let k = 0; k < 7; k++) body.add(mesh(sph(0.16 + (k % 3) * 0.05, 6, 4), glowMat, Math.cos(k) * 0.55, 3.9 + Math.sin(k * 2) * 0.35, 1.35));
      for (let k = 0; k < 4; k++) body.add(mesh(tor(1.4 - k * 0.15, 0.06), dark, 0, 2.0 + k * 0.4, 0, Math.PI / 2));
      for (let k = 0; k < 8; k++) {
        const ang = (k / 8) * Math.PI * 2;
        const t = new THREE.Group();
        t.position.set(Math.cos(ang) * 1.4, 1.8, Math.sin(ang) * 1.4);
        t.add(mesh(cone(0.25, 2.2, 5), dark, 0, -0.9, 0, Math.PI));
        for (let q = 0; q < 3; q++) t.add(mesh(sph(0.1, 5, 4), glowMat, 0.15, -0.4 - q * 0.5, 0));
        t.rotation.z = Math.cos(ang) * 0.5;
        t.rotation.x = -Math.sin(ang) * 0.5;
        body.add(t);
        legs.push(t);
      }
    } else if (model === 'firsthost') {
      // Ilya Moretti : torse de foreur émergeant d'une masse de racines
      const mass = mesh(blob(1.7, 71), dark, 0, 1.0, 0);
      mass.scale.set(1.1, 0.7, 1.1);
      body.add(mass);
      for (let k = 0; k < 6; k++) body.add(mesh(cone(0.3, 2.4, 5), mat, Math.cos(k) * 1.3, 1.2, Math.sin(k) * 1.3, Math.sin(k) * 0.9, 0, -Math.cos(k) * 0.9));
      const torso = mesh(cyl(0.75, 0.55, 1.3, 4), mat, 0, 2.7, 0.2, 0.15, Math.PI / 4);
      torso.scale.set(1, 1, 0.6);
      body.add(torso);
      body.add(mesh(box(1.0, 0.12, 0.1), trim, 0, 2.8, 0.62));
      body.add(mesh(box(1.0, 0.12, 0.1), trim, 0, 2.4, 0.6));
      body.add(mesh(sph(0.42, 8, 6), dark, 0, 3.7, 0.35));
      body.add(mesh(box(0.5, 0.18, 0.1), glass, 0, 3.68, 0.74));
      body.add(mesh(cyl(0.08, 0.13, 0.18, 8), glowMat, 0, 4.05, 0.62, Math.PI / 2 - 0.3));
      for (const s of [-1, 1]) {
        const a = new THREE.Group();
        a.position.set(s * 0.8, 3.2, 0.2);
        a.add(mesh(box(0.28, 0.9, 0.28), mat, 0, -0.4, 0.1));
        a.add(mesh(cone(0.2, 1.4, 5), dark, 0, -1.4, 0.3, Math.PI));
        body.add(a);
        arms.push(a);
      }
      for (let k = 0; k < 9; k++) body.add(mesh(sph(0.12, 5, 4), glowMat, Math.cos(k * 2.1) * 1.4, 0.9 + (k % 3) * 0.3, Math.sin(k * 2.1) * 1.4));
      for (let k = 0; k < 5; k++) {
        const t = new THREE.Group();
        const ang = (k / 5) * Math.PI * 2;
        t.position.set(Math.cos(ang) * 1.6, 0.9, Math.sin(ang) * 1.6);
        t.add(mesh(cone(0.18, 1.6, 5), dark, 0, -0.4, 0, Math.PI));
        t.rotation.z = Math.cos(ang) * 0.6;
        body.add(t);
        legs.push(t);
      }
    } else if (model === 'architect') {
      // L'Architecte : treillis de cristal flottant, éclats en orbite
      body.add(mesh(oct(1.0), glowMat, 0, 3, 0));
      const cage = new THREE.Group();
      cage.position.y = 3;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        cage.add(mesh(box(0.08, 2.6, 0.08), trim, Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4));
      }
      cage.add(mesh(tor(1.4, 0.06), mat, 0, 1.2, 0, Math.PI / 2));
      cage.add(mesh(tor(1.4, 0.06), mat, 0, -1.2, 0, Math.PI / 2));
      yspin(cage);
      const shards = new THREE.Group();
      shards.position.y = 3;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const sh = mesh(oct(0.45), mat, Math.cos(a) * 2.4, Math.sin(k * 2) * 0.6, Math.sin(a) * 2.4);
        sh.scale.set(0.5, 1.5, 0.5);
        shards.add(sh);
      }
      yspin(shards);
      for (let k = 0; k < 4; k++) body.add(mesh(cone(0.2, 1.2, 4), dark, Math.cos(k * 1.57) * 0.5, 1.2, Math.sin(k * 1.57) * 0.5, Math.PI));
    } else if (model === 'voice') {
      // La Voix : long cou aux gorges multiples, collerette, pattes grêles
      const bodyB = mesh(blob(1.0, 81), mat, 0, 2.0, -0.3);
      bodyB.scale.set(1, 0.8, 1.3);
      body.add(bodyB);
      for (let k = 0; k < 5; k++) {
        body.add(mesh(cyl(0.3 - k * 0.03, 0.34 - k * 0.03, 0.55, 6), k % 2 ? dark : mat, 0, 2.6 + k * 0.5, 0.2 + k * 0.12, -0.25));
        body.add(mesh(sph(0.2, 6, 4), glowMat, 0, 2.6 + k * 0.5, 0.45 + k * 0.12));
      }
      body.add(mesh(blob(0.55, 82), mat, 0, 5.2, 0.9));
      for (let k = 0; k < 5; k++) body.add(mesh(cone(0.08, 0.35, 4), glowMat, Math.cos(k * 1.2) * 0.35, 5.15 + Math.sin(k * 1.2) * 0.25, 1.4, Math.PI / 2));
      const frill = new THREE.Group();
      frill.position.set(0, 5.2, 0.7);
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        frill.add(mesh(cone(0.15, 1.0, 4), trim, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0, 0, 0, a - Math.PI / 2));
      }
      body.add(frill);
      spinners.push(frill);
      for (const [x, z] of [[0.8, 0.5], [-0.8, 0.5], [0.8, -0.9], [-0.8, -0.9]]) {
        const l = leg(x, z, 2.0, 0.08);
        l.rotation.z = x > 0 ? -0.35 : 0.35;
      }
      muzzle.position.set(0, 5.1, 1.5);
    } else {
      // L'Œil du Puits : œil géant dans un anneau de chair, pétales tentaculaires
      body.add(mesh(sph(1.5, 12, 10), trim, 0, 3, 0));
      body.add(mesh(cyl(0.8, 0.8, 0.12, 16), glowMat, 0, 3, 1.42, Math.PI / 2));
      body.add(mesh(cyl(0.35, 0.35, 0.14, 12), dark, 0, 3, 1.48, Math.PI / 2));
      const lid = mesh(tor(1.55, 0.35), mat, 0, 3, 0.2);
      body.add(lid);
      body.add(mesh(tor(1.9, 0.2), dark, 0, 3, -0.1));
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const t = new THREE.Group();
        t.position.set(Math.cos(a) * 1.9, 3 + Math.sin(a) * 1.9, -0.2);
        t.rotation.z = a - Math.PI / 2;
        t.add(mesh(cone(0.3, 1.8, 5), mat, 0, 0.9, -0.3, -0.4));
        t.add(mesh(sph(0.09, 5, 4), glowMat, 0, 1.4, -0.1));
        body.add(t);
        legs.push(t);
      }
      body.add(mesh(cyl(0.5, 1.4, 2.2, 8), dark, 0, 0.9, -0.3));
      muzzle.position.set(0, 3, 1.6);
    }
  }

  // retouches des hôtes (v3.2.4)
  if (kind === 'boss') touchUp(bossModel ?? '', kit);
  add(muzzle);
  if (elite && kind !== 'boss') {
    const aura = mesh(tor(0.7, 0.03), glowMat, 0, 0.08, 0, Math.PI / 2);
    root.add(aura);
    spinners.push(aura);
  }
  // matériaux supplémentaires : seuls les matériaux standard (canal émissif) clignotent à l'impact
  const std = extra.filter((m): m is THREE.MeshStandardMaterial => (m as THREE.MeshStandardMaterial).isMeshStandardMaterial === true);
  const others = extra.filter(m => !std.includes(m as THREE.MeshStandardMaterial));
  return { root, body, legs, arms, spinners, muzzle, materials: [mat, dark, trim, ...std.map(m => ps1(m) as THREE.MeshStandardMaterial)], others: others.map(m => ps1(m)), glowMat, drive: kit.drive, setPhase: kit.setPhase };
}

export function disposeEnemyModel(m: EnemyModel) {
  m.dispose?.();
  for (const mat of m.materials) mat.dispose();
  for (const mat of m.others ?? []) mat.dispose();
  m.glowMat.dispose();
}
