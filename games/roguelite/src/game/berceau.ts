import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from './game';
import { CELL, type Obstacle } from '../world/levelgen';
import { HUB_CAPSULE, HUB_WAKE, hubRect, type HubSpace } from './hub';
import { raySphere } from '../world/physics';
import { holoMaterial } from './echoes';
import { buildAvatar, type AvatarModel } from './avatar';
import { DEFAULT_OUTFIT } from '../data/outfits';
import { CLASSES, classById } from '../data/classes';
import { ARTIFACTS } from '../data/artifacts';
import { ZONES } from '../data/zones';
import { audio } from '../core/audio';

// Le Berceau (v2.0, étape 3) : décor, personnages (provisoires, refondus à l'étape 3 bis), postes
// interactifs et stand de tir. Le décor statique est fusionné par matériau pour tenir le budget
// d'appels de dessin ; seules les pièces animées restent des objets séparés.

export interface HubStation {
  id: HubSpace;
  label: string;
  x: number;
  z: number;
  r: number;
}

/** Façon dont l'opérateur arrive au Berceau. */
export type HubArrival = 'menu' | 'mort' | 'abandon' | 'extraction' | 'switch';

type Track = <T extends { dispose(): void }>(o: T) => T;

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpV = new THREE.Vector3();
const tmpS = new THREE.Vector3();

/** Fusion du décor statique : une géométrie par matériau. */
class Kit {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(mat: THREE.Material, geo: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) {
    tmpE.set(rx, ry, rz);
    tmpQ.setFromEuler(tmpE);
    tmpM.compose(tmpV.set(x, y, z), tmpQ, tmpS.set(1, 1, 1));
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    geo.dispose();
    g.applyMatrix4(tmpM);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    let list = this.buckets.get(mat);
    if (!list) this.buckets.set(mat, (list = []));
    list.push(g);
  }

  /** Boîte posée : `y` est la base. */
  box(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
    this.add(mat, new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, ry);
  }

  /** Cylindre posé : `y` est la base. */
  cyl(mat: THREE.Material, rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 16) {
    this.add(mat, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z);
  }

  build(group: THREE.Group, track: Track) {
    for (const [mat, list] of this.buckets) {
      const geo = track(mergeGeometries(list)!);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    this.buckets.clear();
  }
}

/** Panneau de texte (écrans, enseignes, mur des pertes). */
function textCanvas(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, cv, c };
}

function panelBg(c: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  c.fillStyle = '#05090e';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = accent;
  c.lineWidth = 6;
  c.strokeRect(8, 8, w - 16, h - 16);
  c.globalAlpha = 0.08;
  c.fillStyle = accent;
  for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
  c.globalAlpha = 1;
}

interface Target {
  root: THREE.Group;
  plate: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  x: number;
  z: number;
  swing: number;
  vel: number;
  flash: number;
}

export class Berceau {
  stations: HubStation[] = [];
  near: HubStation | null = null;
  /** La capsule ne part qu'une fois qu'on en est sorti (arrivée par extraction). */
  armed = true;
  private group = new THREE.Group();
  private disposables: { dispose(): void }[] = [];
  private holos: THREE.ShaderMaterial[] = [];
  private spin: { o: THREE.Object3D; speed: number }[] = [];
  private glass: THREE.Mesh | null = null;
  private glassT = -1;
  private targets: Target[] = [];
  private pell: THREE.Group | null = null;
  private drone: THREE.Group | null = null;
  private varn: THREE.Group | null = null;
  private mannequin: AvatarModel | null = null;
  private scoreSign: { tex: THREE.CanvasTexture; c: CanvasRenderingContext2D; cv: HTMLCanvasElement } | null = null;
  private dmgTotal = 0;
  private dmgWindow: { t: number; v: number }[] = [];
  private signT = 0;
  private t = 0;

  constructor(private g: Game, private arrival: HubArrival) {}

  private track: Track = o => {
    this.disposables.push(o);
    return o;
  };

  build() {
    const g = this.g;
    const T = this.track;
    const kit = new Kit();
    const std = (color: number, rough = 0.55, metal = 0.5, extra: THREE.MeshStandardMaterialParameters = {}) =>
      T(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra }));
    const basic = (color: number | string, extra: THREE.MeshBasicMaterialParameters = {}) => T(new THREE.MeshBasicMaterial({ color, ...extra }));
    const M = {
      metal: std(0x2a323d, 0.4, 0.75),
      dark: std(0x10141a, 0.6, 0.5),
      white: std(0xc3ccd6, 0.6, 0.15),
      orange: std(0xb5652a, 0.8, 0.05),
      cyan: basic(0x7df9ff),
      amber: basic(0xffb347),
      magenta: basic(0xff4fd8),
      red: basic(0xff3355),
      green: basic(0x3dff8b),
      glass: std(0x9fe8ff, 0.05, 0.2, { transparent: true, opacity: 0.16, depthWrite: false }),
      liquid: basic(0x147f78, { transparent: true, opacity: 0.38, depthWrite: false }),
      replica: std(0x0c3634, 0.7, 0.1, { emissive: 0x0a2a28 }),
    };
    const obstacles: Obstacle[] = [];
    const block = (x0: number, z0: number, x1: number, z1: number, h: number) => obstacles.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h });
    const station = (id: HubSpace, label: string, x: number, z: number, r = 2.2) => this.stations.push({ id, label, x, z, r });
    const wallH = g.zone.wallHeight;
    const meta = g.meta;
    const run = g.run!;

    // ---------- Cuve de réimpression : trois cuves, la centrale est celle du joueur
    {
      const R = hubRect('cuve');
      const cx = R.x0 + 2;
      for (const cz of [HUB_WAKE.z - 4.5, HUB_WAKE.z, HUB_WAKE.z + 4.5]) {
        const mine = cz === HUB_WAKE.z;
        kit.cyl(M.metal, 1.55, 1.65, 0.28, cx, 0, cz, 20);
        kit.cyl(M.metal, 1.55, 1.55, 0.55, cx, 2.95, cz, 20);
        kit.cyl(M.dark, 1.2, 1.4, 0.2, cx, 3.5, cz, 16);
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          kit.cyl(M.dark, 0.09, 0.09, wallH - 3.5, cx + Math.cos(a) * 0.8, 3.5, cz + Math.sin(a) * 0.8, 6);
        }
        kit.add(M.cyan, new THREE.TorusGeometry(1.5, 0.04, 4, 28), cx, 0.3, cz, 0, Math.PI / 2);
        kit.add(M.cyan, new THREE.TorusGeometry(1.5, 0.04, 4, 28), cx, 2.93, cz, 0, Math.PI / 2);
        if (mine) {
          // vitre animée : elle descend dans le socle au réveil
          const geo = T(new THREE.CylinderGeometry(1.32, 1.32, 2.62, 24, 1, true));
          this.glass = new THREE.Mesh(geo, M.glass);
          this.glass.position.set(cx, 1.6, cz);
          this.glass.renderOrder = 5;
          this.group.add(this.glass);
          if (this.arrival === 'switch' || this.arrival === 'extraction') this.glass.position.y = -1.4;
        } else {
          kit.add(M.glass, new THREE.CylinderGeometry(1.32, 1.32, 2.62, 24, 1, true), cx, 1.6, cz);
          kit.add(M.liquid, new THREE.CylinderGeometry(1.22, 1.22, 2.2, 20), cx, 1.4, cz);
          // une Réplique en attente, recroquevillée dans le liquide
          kit.box(M.replica, 0.5, 0.75, 0.32, cx, 1.05, cz);
          kit.box(M.replica, 0.3, 0.3, 0.3, cx, 1.85, cz);
          kit.box(M.replica, 0.18, 0.7, 0.2, cx - 0.12, 0.4, cz + 0.08);
          kit.box(M.replica, 0.18, 0.7, 0.2, cx + 0.12, 0.4, cz - 0.08);
          block(cx - 1.6, cz - 1.6, cx + 1.6, cz + 1.6, 3.5);
        }
      }
      // console de Pell, contre le mur sud
      const dx = R.x0 + 10;
      const dz = R.z1 - 2.2;
      kit.box(M.white, 3.2, 0.95, 1.1, dx, 0, dz);
      kit.box(M.dark, 3.0, 0.5, 0.25, dx, 0.95, dz - 0.3);
      for (let k = -1; k <= 1; k++) kit.add(M.cyan, new THREE.PlaneGeometry(0.8, 0.42), dx + k * 0.95, 1.32, dz - 0.16, Math.PI);
      kit.cyl(M.dark, 0.25, 0.3, 0.55, dx, 0, dz + 1.05, 10);
      block(dx - 1.6, dz - 0.55, dx + 1.6, dz + 0.55, 1.2);
      this.pell = this.buildPell(M);
      this.pell.position.set(dx, 0, dz + 1.05);
      this.group.add(this.pell);
      station('cuve', 'Console de la cuve', dx, dz - 1.2);
      // écran mural : numéro de la Réplique en service
      const n = meta.runs + 1;
      const scr = textCanvas(1024, 256, c => {
        panelBg(c, 1024, 256, '#7df9ff');
        c.fillStyle = '#7df9ff';
        c.font = 'bold 54px monospace';
        c.fillText(`RÉPLIQUE N° ${String(n).padStart(4, '0')}`, 48, 110);
        c.font = '34px monospace';
        c.fillStyle = '#9fb4c8';
        c.fillText(`${classById(run.classId).name.toUpperCase()} · CONSTANTES NOMINALES`, 48, 180);
      });
      T(scr.tex);
      kit.add(basic(0xffffff, { map: scr.tex }), new THREE.PlaneGeometry(5, 1.25), R.x0 + 12, 2.6, R.z0 + 0.06);
    }

    // ---------- Coursive d'observation : bancs, longue-vue face aux baies
    {
      const R = hubRect('coursive');
      for (const x of [24, 46, 68]) {
        kit.box(M.metal, 3, 0.12, 0.8, x, 0.42, R.z1 - 0.7);
        kit.box(M.dark, 0.12, 0.42, 0.7, x - 1.3, 0, R.z1 - 0.7);
        kit.box(M.dark, 0.12, 0.42, 0.7, x + 1.3, 0, R.z1 - 0.7);
        block(x - 1.5, R.z1 - 1.1, x + 1.5, R.z1, 0.55);
      }
      for (let x = R.x0 + 2; x < R.x1 - 1; x += 4) kit.box(M.cyan, 1.6, 0.02, 0.08, x, 0.01, R.z1 - 0.15);
      const tx = 48;
      const tz = R.z0 + 1.8;
      kit.cyl(M.dark, 0.06, 0.25, 1.2, tx, 0, tz, 8);
      kit.add(M.metal, new THREE.CylinderGeometry(0.12, 0.2, 1.3, 10), tx, 1.45, tz - 0.25, 0, -1.1);
      kit.add(M.cyan, new THREE.CircleGeometry(0.11, 10), tx, 1.73, tz - 0.83, 0, -1.1 - Math.PI / 2);
      block(tx - 0.4, tz - 0.6, tx + 0.4, tz + 0.4, 1.6);
      station('coursive', 'Longue-vue', tx, tz + 1.2);
    }

    // ---------- Vestiaire : casiers, miroir, mannequin dans la tenue de l'opérateur
    {
      const R = hubRect('vestiaire');
      for (let z = R.z0 + 1.2; z < R.z1 - 0.8; z += 0.95) {
        kit.box(M.metal, 0.62, 2.2, 0.88, R.x0 + 0.32, 0, z);
        kit.box(M.amber, 0.02, 0.06, 0.3, R.x0 + 0.64, 1.6, z);
      }
      block(R.x0, R.z0 + 0.7, R.x0 + 0.66, R.z1 - 0.7, 2.2);
      for (let z = R.z0 + 1.2; z < R.z0 + 5; z += 0.95) kit.box(M.metal, 0.62, 2.2, 0.88, R.x1 - 0.32, 0, z);
      block(R.x1 - 0.66, R.z0 + 0.7, R.x1, R.z0 + 5.2, 2.2);
      kit.box(M.dark, 0.1, 2.7, 3.6, R.x1 - 0.05, 0.3, R.z0 + 8);
      const mirror = std(0xcfe2ff, 0.02, 1.0, { envMapIntensity: 1.6 });
      kit.add(mirror, new THREE.PlaneGeometry(3.3, 2.4), R.x1 - 0.11, 1.65, R.z0 + 8, -Math.PI / 2);
      const px = R.x0 + 5.5;
      const pz = R.z0 + 6.5;
      kit.cyl(M.metal, 0.75, 0.85, 0.25, px, 0, pz, 18);
      kit.add(M.cyan, new THREE.TorusGeometry(0.8, 0.03, 4, 24), px, 0.26, pz, 0, Math.PI / 2);
      block(px - 0.85, pz - 0.85, px + 0.85, pz + 0.85, 0.3);
      this.mannequinAt = { x: px, z: pz };
      this.refreshMannequin();
      station('vestiaire', 'Vestiaire', px, pz + 1.4);
      this.drone = this.buildDrone(M);
      this.drone.position.set(px + 2.5, 1.7, pz - 2);
      this.group.add(this.drone);
    }

    // ---------- Hangar d'implants : râtelier, établi, vitrine des artefacts
    {
      const R = hubRect('hangar');
      kit.box(M.dark, 1.0, 0.2, 11.6, R.x0 + 0.6, 0.5, R.cz);
      kit.box(M.dark, 1.0, 0.2, 11.6, R.x0 + 0.6, 2.4, R.cz);
      for (let k = 0; k < 5; k++) {
        const z = R.z0 + 3 + k * 2.5;
        kit.add(M.glass, new THREE.CylinderGeometry(0.34, 0.34, 1.7, 14, 1, true), R.x0 + 0.6, 1.55, z);
        kit.cyl(M.magenta, 0.12, 0.12, 1.2, R.x0 + 0.6, 0.95, z, 8);
      }
      block(R.x0, R.z0 + 2, R.x0 + 1.2, R.z1 - 2, 2.6);
      const bx = R.cx;
      const bz = R.cz;
      kit.box(M.metal, 3.2, 0.95, 1.4, bx, 0, bz);
      kit.box(M.dark, 3.0, 0.05, 1.2, bx, 0.95, bz);
      // schéma d'implant projeté au-dessus de l'établi
      const scheme = holoMaterial('#ff4fd8', 0.35);
      this.holos.push(T(scheme));
      const panel = new THREE.Mesh(T(new THREE.PlaneGeometry(2.0, 0.8)), scheme);
      panel.position.set(bx, 1.7, bz - 0.3);
      panel.rotation.x = -0.3;
      this.group.add(panel);
      block(bx - 1.6, bz - 0.7, bx + 1.6, bz + 0.7, 1.0);
      station('hangar', 'Hangar d\'implants', bx, bz + 1.5);
      // vitrine : un piédestal par artefact (allumé s'il a été trouvé)
      const owned = meta.artifacts ?? {};
      ARTIFACTS.slice(0, 8).forEach((a, k) => {
        const z = R.z0 + 2.2 + k * 1.55;
        const x = R.x1 - 0.6;
        kit.cyl(M.metal, 0.3, 0.38, 1.0, x, 0, z, 10);
        const has = (owned[a.id] ?? 0) > 0;
        const gem = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.2)), has ? basic(a.color) : M.dark);
        gem.position.set(x, 1.35, z);
        this.group.add(gem);
        if (has) this.spin.push({ o: gem, speed: 1.2 + k * 0.1 });
      });
      block(R.x1 - 1.0, R.z0 + 1.7, R.x1, R.z0 + 2.2 + 7 * 1.55 + 0.5, 1.4);
    }

    // ---------- Salle tactique : table holographique, Superviseure en projection, capsule
    {
      const R = hubRect('tactique');
      const tx = R.cx;
      const tz = R.cz - 1;
      kit.cyl(M.metal, 2.1, 1.6, 0.95, tx, 0, tz, 24);
      kit.cyl(M.dark, 2.2, 2.2, 0.08, tx, 0.95, tz, 24);
      kit.add(M.cyan, new THREE.TorusGeometry(2.15, 0.035, 4, 40), tx, 1.04, tz, 0, Math.PI / 2);
      block(tx - 2.2, tz - 2.2, tx + 2.2, tz + 2.2, 1.05);
      const holo = holoMaterial('#7df9ff', 0.5);
      this.holos.push(T(holo));
      const planet = new THREE.Group();
      planet.position.set(tx, 2.45, tz);
      planet.add(new THREE.Mesh(T(new THREE.IcosahedronGeometry(1.05, 2)), holo));
      const orbit = new THREE.Mesh(T(new THREE.TorusGeometry(1.5, 0.015, 4, 48)), holo);
      orbit.rotation.x = Math.PI / 2 - 0.25;
      planet.add(orbit);
      // marqueurs des zones débloquées (ambre) ou verrouillées (rouge)
      ZONES.forEach((z, k) => {
        const a = (k / ZONES.length) * Math.PI * 2 + 0.6;
        const ok = meta.unlocked.includes(z.id);
        const mk = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.11)), ok ? M.amber : M.red);
        mk.position.set(Math.cos(a) * 1.08, Math.sin(k * 1.7) * 0.5, Math.sin(a) * 1.08);
        planet.add(mk);
      });
      this.group.add(planet);
      this.spin.push({ o: planet, speed: 0.25 });
      station('tactique', 'Table tactique — déploiement', tx, tz + 2.9);
      // Superviseure Varn : transmission holographique derrière la table
      const vz = tz - 4.4;
      kit.cyl(M.metal, 0.6, 0.7, 0.12, tx, 0, vz, 18);
      kit.add(M.amber, new THREE.TorusGeometry(0.55, 0.03, 4, 24), tx, 0.13, vz, 0, Math.PI / 2);
      this.varn = this.buildVarn();
      this.varn.position.set(tx, 0.12, vz);
      this.group.add(this.varn);
      // capsule de largage : arche, liseré ambre, enseigne
      const cx = HUB_CAPSULE.x;
      const cz = HUB_CAPSULE.z;
      kit.box(M.metal, 0.4, 3.4, 0.6, cx - 2.1, 0, cz);
      kit.box(M.metal, 0.4, 3.4, 0.6, cx + 2.1, 0, cz);
      kit.box(M.metal, 4.6, 0.4, 0.6, cx, 3.4, cz);
      kit.box(M.amber, 0.06, 3.2, 0.08, cx - 1.88, 0.1, cz);
      kit.box(M.amber, 0.06, 3.2, 0.08, cx + 1.88, 0.1, cz);
      kit.add(M.amber, new THREE.TorusGeometry(2.05, 0.05, 4, 40), cx, 0.02, cz, 0, Math.PI / 2);
      block(cx - 2.3, cz - 0.3, cx - 1.9, cz + 0.3, 3.8);
      block(cx + 1.9, cz - 0.3, cx + 2.3, cz + 0.3, 3.8);
      const sign = textCanvas(512, 128, c => {
        panelBg(c, 512, 128, '#ffb347');
        c.fillStyle = '#ffb347';
        c.font = 'bold 40px monospace';
        c.textAlign = 'center';
        c.fillText('CAPSULE DE LARGAGE', 256, 80);
      });
      T(sign.tex);
      const signMat = basic(0xffffff, { map: sign.tex, side: THREE.DoubleSide });
      kit.add(signMat, new THREE.PlaneGeometry(3.2, 0.8), cx, 3.25, cz + 0.32);
      kit.add(signMat, new THREE.PlaneGeometry(3.2, 0.8), cx, 3.25, cz - 0.32, Math.PI);
    }

    // ---------- Archives : baies de données, piédestal d'échos
    {
      const R = hubRect('archives');
      for (let z = R.z0 + 1.6; z < R.z1 - 1; z += 3.1) {
        kit.box(M.dark, 1.0, 2.8, 2.8, R.x0 + 0.55, 0, z);
        for (let y = 0.4; y < 2.7; y += 0.32) kit.box(M.cyan, 0.02, 0.04, 2.2, R.x0 + 1.06, y, z);
      }
      block(R.x0, R.z0 + 0.2, R.x0 + 1.1, R.z1 - 0.2, 2.8);
      for (let x = R.x0 + 3.5; x < R.x1 - 1; x += 3.1) {
        kit.box(M.dark, 2.8, 2.8, 1.0, x, 0, R.z1 - 0.55);
        for (let y = 0.4; y < 2.7; y += 0.32) kit.box(M.cyan, 2.2, 0.04, 0.02, x, y, R.z1 - 1.06);
      }
      block(R.x0 + 2, R.z1 - 1.1, R.x1 - 0.5, R.z1, 2.8);
      const ax = R.cx;
      const az = R.cz;
      kit.cyl(M.metal, 0.6, 0.75, 0.9, ax, 0, az, 16);
      const holo = holoMaterial('#b44dff', 0.55);
      this.holos.push(T(holo));
      const orb = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.4, 1)), holo);
      orb.position.set(ax, 1.55, az);
      this.group.add(orb);
      this.spin.push({ o: orb, speed: 0.7 });
      block(ax - 0.75, az - 0.75, ax + 0.75, az + 0.75, 1.0);
      station('archives', 'Archives — codex et journaux', ax, az - 1.5);
    }

    // ---------- Mur des pertes : chaque Réplique perdue y laisse une ligne
    {
      const R = hubRect('pertes');
      const lost = meta.runs;
      const board = (meta.board ?? []).slice(0, 7);
      const wall = textCanvas(2048, 512, c => {
        panelBg(c, 2048, 512, '#ffb347');
        c.fillStyle = '#ffb347';
        c.font = 'bold 72px monospace';
        c.fillText('MUR DES PERTES', 70, 110);
        c.font = '40px monospace';
        c.fillStyle = '#cfd8e3';
        c.fillText(`Répliques déployées : ${lost} · Meilleur score : ${meta.bestScore}`, 70, 175);
        c.font = '34px monospace';
        c.fillStyle = '#8fa0b4';
        board.forEach((b, k) => {
          const cl = CLASSES.find(x => x.id === b.classId);
          const z = ZONES.find(x => x.id === b.zone);
          c.fillText(`${String(k + 1).padStart(2, ' ')}. ${(cl?.name ?? '').padEnd(12, ' ')} ${(z?.name ?? '').padEnd(24, ' ')} étage ${String(b.floor).padStart(3, ' ')}${b.extracted ? '  ⇪' : '  †'}`, 70, 240 + k * 38);
        });
        if (!board.length) c.fillText('Aucune perte enregistrée. Pour l\'instant.', 70, 250);
      });
      T(wall.tex);
      kit.add(basic(0xffffff, { map: wall.tex }), new THREE.PlaneGeometry(13, 3.25), R.cx, 2.0, R.z1 - 0.06, Math.PI);
      kit.box(M.dark, 14, 0.35, 0.6, R.cx, 0, R.z1 - 0.3);
      for (let x = R.x0 + 2; x < R.x1 - 1.5; x += 0.9) kit.box(M.amber, 0.08, 0.14, 0.08, x, 0.35, R.z1 - 0.3);
      block(R.x0 + 1, R.z1 - 0.6, R.x1 - 1, R.z1, 0.4);
      station('pertes', 'Mur des pertes — classement et succès', R.cx, R.z1 - 2.2);
    }

    // ---------- Stand de tir : comptoir, cibles articulées, tableau des dégâts
    {
      const R = hubRect('stand');
      const cx = R.x0 + 4.4;
      kit.box(M.white, 0.6, 1.05, 8.6, cx, 0, R.cz);
      kit.box(M.amber, 0.62, 0.04, 8.6, cx, 1.05, R.cz);
      block(cx - 0.3, R.cz - 4.3, cx + 0.3, R.cz + 4.3, 1.1);
      for (const x of [R.x0 + 10, R.x0 + 16, R.x0 + 22]) kit.box(M.amber, 0.1, 0.02, R.z1 - R.z0 - 0.4, x, 0.01, R.cz);
      station('stand', 'Stand de tir — changer d\'opérateur', cx - 1.0, R.cz);
      const sign = textCanvas(512, 160, () => {});
      this.scoreSign = sign;
      T(sign.tex);
      this.drawScore();
      const signMesh = new THREE.Mesh(T(new THREE.PlaneGeometry(2.0, 0.62)), basic(0xffffff, { map: sign.tex, side: THREE.DoubleSide }));
      signMesh.position.set(cx, 3.25, R.cz);
      signMesh.rotation.y = -Math.PI / 2;
      this.group.add(signMesh);
      for (let k = 0; k < 4; k++) {
        const z = R.z0 + 2.4 + k * 2.4;
        const x = R.x1 - 2.5;
        kit.cyl(M.dark, 0.08, 0.08, 1.0, x, 0, z, 8);
        kit.cyl(M.metal, 0.35, 0.4, 0.08, x, 0, z, 12);
        const mat = std(0xd9dde3, 0.6, 0.1, { emissive: 0x000000 });
        const root = new THREE.Group();
        root.position.set(x, 1.0, z);
        const plate = new THREE.Group();
        const pk = new Kit();
        pk.add(mat, new THREE.BoxGeometry(0.08, 0.95, 0.62), 0, 0.55, 0);
        pk.add(mat, new THREE.BoxGeometry(0.08, 0.32, 0.3), 0, 1.25, 0);
        pk.add(M.red, new THREE.RingGeometry(0.1, 0.16, 16), -0.045, 0.6, 0, -Math.PI / 2);
        pk.build(plate, T);
        root.add(plate);
        this.group.add(root);
        this.targets.push({ root, plate, mat, x, z, swing: 0, vel: 0, flash: 0 });
      }
    }

    // ---------- Laboratoire : cuve de confinement vide, table d'examen
    {
      const R = hubRect('labo');
      const lx = R.cx;
      const lz = R.z1 - 4;
      kit.cyl(M.metal, 1.5, 1.6, 0.3, lx, 0, lz, 20);
      kit.cyl(M.metal, 1.5, 1.5, 0.5, lx, 3.0, lz, 20);
      kit.add(M.glass, new THREE.CylinderGeometry(1.35, 1.35, 2.7, 24, 1, true), lx, 1.65, lz);
      kit.add(M.red, new THREE.TorusGeometry(1.52, 0.04, 4, 28), lx, 0.32, lz, 0, Math.PI / 2);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + 0.4;
        kit.box(M.dark, 0.12, 2.7, 0.12, lx + Math.cos(a) * 1.4, 0.3, lz + Math.sin(a) * 1.4);
      }
      block(lx - 1.6, lz - 1.6, lx + 1.6, lz + 1.6, 3.5);
      kit.box(M.white, 1.0, 0.9, 2.2, R.x0 + 1.4, 0, R.z0 + 4);
      kit.box(M.dark, 0.7, 0.04, 1.6, R.x0 + 1.4, 0.92, R.z0 + 4);
      block(R.x0 + 0.9, R.z0 + 2.9, R.x0 + 1.9, R.z0 + 5.1, 1.0);
      station('labo', 'Laboratoire de rétro-ingénierie', lx, lz - 2.6);
    }

    kit.build(this.group, T);
    g.visuals!.group.add(this.group);
    g.level!.obstacles = [...(g.level!.obstacles ?? []), ...obstacles];
    if (this.arrival === 'extraction') this.armed = false;
  }

  // ---------- Personnages provisoires (refonte prévue à l'étape 3 bis)
  private buildPell(M: Record<string, THREE.Material>) {
    const T = this.track;
    const skin = T(new THREE.MeshStandardMaterial({ color: 0xa88066, roughness: 0.85, flatShading: true }));
    const hair = T(new THREE.MeshStandardMaterial({ color: 0x9a9a98, roughness: 0.9, flatShading: true }));
    const g = new THREE.Group();
    const body = new Kit();
    const bx = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => body.add(m, new THREE.BoxGeometry(w, h, d), x, y, z, 0, rx);
    // assis, penché vers sa console (face au nord)
    bx(M.orange, 0.5, 0.62, 0.3, 0, 1.0, -0.05, -0.25);
    bx(M.orange, 0.14, 0.5, 0.14, -0.3, 1.05, -0.3, -1.1);
    bx(M.orange, 0.14, 0.5, 0.14, 0.3, 1.05, -0.3, -1.1);
    bx(skin, 0.12, 0.1, 0.14, -0.3, 0.95, -0.55);
    bx(skin, 0.12, 0.1, 0.14, 0.3, 0.95, -0.55);
    bx(M.orange, 0.18, 0.16, 0.5, -0.13, 0.62, -0.25);
    bx(M.orange, 0.18, 0.16, 0.5, 0.13, 0.62, -0.25);
    bx(M.orange, 0.16, 0.55, 0.16, -0.13, 0.28, -0.48);
    bx(M.orange, 0.16, 0.55, 0.16, 0.13, 0.28, -0.48);
    bx(M.dark, 0.5, 0.1, 0.12, 0, 0.72, 0.02);
    body.build(g, T);
    const head = new THREE.Group();
    head.position.set(0, 1.45, -0.2);
    g.add(head);
    const hk = new Kit();
    const hb = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => hk.add(m, new THREE.BoxGeometry(w, h, d), x, y, z);
    hb(skin, 0.28, 0.3, 0.28, 0, 0, 0);
    hb(hair, 0.3, 0.08, 0.3, 0, 0.15, 0.02);
    hb(M.dark, 0.3, 0.06, 0.04, 0, 0.04, -0.15);
    hb(M.amber, 0.08, 0.05, 0.02, -0.07, 0.04, -0.17);
    hb(M.amber, 0.08, 0.05, 0.02, 0.07, 0.04, -0.17);
    hb(hair, 0.2, 0.08, 0.06, 0, -0.1, -0.15);
    hk.build(head, T);
    for (const o of head.children) o.matrixAutoUpdate = true;
    g.userData.head = head;
    return g;
  }

  private buildDrone(M: Record<string, THREE.Material>) {
    const T = this.track;
    const g = new THREE.Group();
    const body = new THREE.Mesh(T(new THREE.SphereGeometry(0.3, 12, 8)), M.white);
    const face = new THREE.Mesh(T(new THREE.PlaneGeometry(0.28, 0.16)), M.green);
    face.position.set(0, 0.02, -0.295);
    face.rotation.y = Math.PI;
    const ring = new THREE.Mesh(T(new THREE.TorusGeometry(0.42, 0.03, 4, 24)), M.metal);
    ring.rotation.x = Math.PI / 2;
    const armL = new THREE.Mesh(T(new THREE.BoxGeometry(0.05, 0.3, 0.05)), M.metal);
    armL.position.set(-0.22, -0.32, -0.05);
    const armR = armL.clone();
    armR.position.x = 0.22;
    g.add(body, face, ring, armL, armR);
    return g;
  }

  private buildVarn() {
    const T = this.track;
    const holo = holoMaterial('#a9c4ff', 0.55);
    this.holos.push(T(holo));
    const g = new THREE.Group();
    const kit = new Kit();
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => kit.add(holo, new THREE.BoxGeometry(w, h, d), x, y, z);
    // silhouette droite, manteau long, mains dans le dos
    box(0.56, 1.15, 0.34, 0, 0.95, 0);
    box(0.62, 0.16, 0.36, 0, 1.55, 0);
    box(0.5, 0.55, 0.3, 0, 1.25, 0);
    box(0.24, 0.3, 0.26, 0, 1.82, 0);
    box(0.26, 0.1, 0.28, 0, 1.98, 0.02);
    box(0.13, 0.6, 0.14, -0.33, 1.2, -0.04);
    box(0.13, 0.6, 0.14, 0.33, 1.2, -0.04);
    box(0.17, 0.45, 0.18, -0.12, 0.22, 0);
    box(0.17, 0.45, 0.18, 0.12, 0.22, 0);
    kit.build(g, T);
    return g;
  }

  private mannequinAt = { x: 0, z: 0 };

  /** Le mannequin du vestiaire porte la tenue de l'opérateur en service. */
  refreshMannequin() {
    const g = this.g;
    if (this.mannequin) {
      this.group.remove(this.mannequin.root);
      this.mannequin.dispose();
    }
    const cls = g.run!.classId;
    const m = buildAvatar(g.meta.outfits?.[cls] ?? DEFAULT_OUTFIT(cls), classById(cls).color, cls);
    m.root.position.set(this.mannequinAt.x, 0.25, this.mannequinAt.z);
    m.root.rotation.y = 0;
    this.group.add(m.root);
    this.mannequin = m;
  }

  // ---------- Réveil
  /** Ouvre la cuve (la vitre descend dans le socle). */
  openCuve() {
    if (!this.glass || this.glass.position.y < 0) return;
    this.glassT = 0;
    audio.play('servo', 0.6);
  }

  // ---------- Stand de tir
  /** Tir instantané : distance de la première cible touchée avant `maxT`, ou -1. */
  ray(origin: THREE.Vector3, dir: THREE.Vector3, maxT: number, dmg: number): number {
    let best = -1;
    let hit: Target | null = null;
    for (const t of this.targets) {
      const d = raySphere(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, t.x, 1.6, t.z, 0.6);
      if (d >= 0 && d < maxT && (best < 0 || d < best)) {
        best = d;
        hit = t;
      }
    }
    if (hit) this.hit(hit, dmg, origin.clone().addScaledVector(dir, best));
    return best;
  }

  /** Dégâts de zone (explosions) ou de cône (corps à corps, plasma). */
  area(at: THREE.Vector3, radius: number, dmg: number, fwd?: THREE.Vector3, cosCone = -1) {
    for (const t of this.targets) {
      tmpV.set(t.x, 1.6, t.z).sub(at);
      const d = tmpV.length();
      if (d > radius + 0.5) continue;
      if (fwd && d > 0.01 && tmpV.normalize().dot(fwd) < cosCone) continue;
      this.hit(t, dmg, new THREE.Vector3(t.x, 1.6, t.z));
    }
  }

  private hit(t: Target, dmg: number, point: THREE.Vector3) {
    const g = this.g;
    t.vel += Math.min(6, 1.2 + dmg * 0.04);
    t.flash = 0.12;
    g.dmgNums.spawn(point, dmg, 'normal');
    g.hud.hit('hit');
    audio.play('hit', 0.5);
    this.dmgTotal += dmg;
    this.dmgWindow.push({ t: this.t, v: dmg });
  }

  private drawScore() {
    const s = this.scoreSign;
    if (!s) return;
    while (this.dmgWindow.length && this.t - this.dmgWindow[0].t > 3) this.dmgWindow.shift();
    const dps = this.dmgWindow.reduce((a, b) => a + b.v, 0) / 3;
    const c = s.c;
    panelBg(c, 512, 160, '#ffb347');
    c.fillStyle = '#ffb347';
    c.font = 'bold 30px monospace';
    c.fillText(`DÉGÂTS/S  ${Math.round(dps)}`, 36, 70);
    c.fillStyle = '#cfd8e3';
    c.font = '26px monospace';
    c.fillText(`TOTAL     ${Math.round(this.dmgTotal)}`, 36, 118);
    s.tex.needsUpdate = true;
  }

  // ---------- Boucle
  update(dt: number) {
    const g = this.g;
    this.t += dt;
    const t = this.t;
    for (const m of this.holos) m.uniforms.uTime.value = t;
    for (const s of this.spin) s.o.rotation.y += dt * s.speed;
    // vitre de la cuve
    if (this.glass && this.glassT >= 0) {
      this.glassT += dt;
      const k = Math.min(1, this.glassT / 2.2);
      this.glass.position.y = 1.6 - k * k * 3.0;
      if (k >= 1) this.glassT = -1;
    }
    // Pell : hoche la tête au-dessus de ses écrans
    const head = this.pell?.userData.head as THREE.Object3D | undefined;
    if (head) {
      head.rotation.x = Math.sin(t * 0.7) * 0.08 + 0.15;
      head.rotation.y = Math.sin(t * 0.31) * 0.25;
    }
    // drone d'Intendance : ronde lente dans le vestiaire, se tourne vers l'opérateur proche
    if (this.drone) {
      const R = hubRect('vestiaire');
      const a = t * 0.25;
      this.drone.position.set(R.cx + 2.5 + Math.cos(a) * 2.8, 1.7 + Math.sin(t * 2.1) * 0.08, R.cz - 0.5 + Math.sin(a) * 2.2);
      const p = g.p.pos;
      const dx = p.x - this.drone.position.x;
      const dz = p.z - this.drone.position.z;
      const target = Math.hypot(dx, dz) < 6 ? Math.atan2(-dx, -dz) : a + Math.PI;
      this.drone.rotation.y += Math.atan2(Math.sin(target - this.drone.rotation.y), Math.cos(target - this.drone.rotation.y)) * Math.min(1, dt * 3);
    }
    // Varn : la projection grésille et suit l'opérateur du regard quand il approche de la table
    if (this.varn) {
      const p = g.p.pos;
      const dx = p.x - this.varn.position.x;
      const dz = p.z - this.varn.position.z;
      const target = Math.hypot(dx, dz) < 9 ? Math.atan2(dx, dz) : 0;
      this.varn.rotation.y += (target - this.varn.rotation.y) * Math.min(1, dt * 1.5);
      this.varn.position.x = hubRect('tactique').cx + (Math.random() < 0.02 ? (Math.random() - 0.5) * 0.06 : 0);
    }
    // cibles : balancier amorti
    for (const tg of this.targets) {
      tg.vel += -tg.swing * 40 * dt - tg.vel * 4 * dt;
      tg.swing += tg.vel * dt;
      tg.plate.rotation.z = -Math.min(1.3, tg.swing);
      tg.flash = Math.max(0, tg.flash - dt);
      tg.mat.emissive.setHex(tg.flash > 0 ? 0xff6640 : 0x000000);
    }
    this.signT -= dt;
    if (this.signT <= 0) {
      this.signT = 0.25;
      this.drawScore();
    }
    // postes à portée
    const p = g.p.pos;
    this.near = null;
    let best = Infinity;
    for (const s of this.stations) {
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < s.r && d < best) {
        best = d;
        this.near = s;
      }
    }
    if (!this.armed && Math.hypot(p.x - HUB_CAPSULE.x, p.z - HUB_CAPSULE.z) > 2.6) this.armed = true;
  }

  dispose() {
    this.group.parent?.remove(this.group);
    this.mannequin?.dispose();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
  }
}

/** Position de caméra dans la cuve centrale (réveil). */
export function cuveEye(): { pos: [number, number, number]; look: [number, number, number] } {
  return { pos: [HUB_WAKE.x, 1.62, HUB_WAKE.z], look: [HUB_WAKE.x + 6, 1.45, HUB_WAKE.z] };
}

export const HUB_CELL = CELL;
