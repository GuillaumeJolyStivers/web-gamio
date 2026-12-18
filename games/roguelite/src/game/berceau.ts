import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Game } from './game';
import { CELL, type Obstacle } from '../world/levelgen';
import { HUB_CAPSULE, HUB_WAKE, hubRect, type HubSpace } from './hub';
import { raySphere } from '../world/physics';
import { holoMaterial } from './echoes';
import { buildAvatar, replicaSerial, type AvatarModel } from './avatar';
import { DEFAULT_OUTFIT } from '../data/outfits';
import { ANTENNE_X, antennaMounted, freqFound, hasPiece, questOn, type PieceId } from './antenne';
import { CLASSES, classById, classWithLoadout } from '../data/classes';
import { ViewModel } from './viewmodel';
import { ARTIFACTS } from '../data/artifacts';
import { ZONES, visibleZones } from '../data/zones';
import { feature } from '../core/features';
import { contaminationStage } from './contamination';
import { audio } from '../core/audio';
import type { NpcModel } from './npc/types';
import { buildDrone } from './npc/drone';
import { buildVatReplica, type ReplicaStage } from './npc/replica';
import { buildPell, pellOutfit } from './npc/pell';
import { buildVarn } from './npc/varn';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import { zoneById } from '../data/zones';
import { laboOpen } from '../data/labo';
import { consoleProps, dataStack, examTable, implantRack, lockerBank, wallSign, type Prop } from '../world/berceauProps';
import { tr } from '../core/i18n';

// Le Berceau (v2.0, étape 3) : décor, personnages (provisoires, refondus à l'étape 3 bis), postes
// interactifs et stand de tir. Le décor statique est fusionné par matériau pour tenir le budget
// d'appels de dessin ; seules les pièces animées restent des objets séparés.

/** Postes du Berceau : les salles, plus la console de l'antenne pirate (v3.1, étape 6). */
export type HubStationId = HubSpace | 'antenne';

export interface HubStation {
  id: HubStationId;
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
    };
    const obstacles: Obstacle[] = [];
    const block = (x0: number, z0: number, x1: number, z1: number, h: number) => obstacles.push({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), h });
    const station = (id: HubStationId, label: string, x: number, z: number, r = 2.2) => this.stations.push({ id, label, x, z, r });
    /** Pose un accessoire (centre x, z ; rotation ry) et reporte son emprise au sol en collision. */
    const place = (pr: Prop, x: number, z: number, ry = 0, y = 0) => {
      pr.group.position.set(x, y, z);
      pr.group.rotation.y = ry;
      this.group.add(pr.group);
      this.props.push(pr);
      const o = pr.obstacle;
      if (!o) return pr;
      const c = Math.round(Math.cos(ry));
      const sn = Math.round(Math.sin(ry));
      const xs: number[] = [];
      const zs: number[] = [];
      for (const [lx, lz] of [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1]]) {
        xs.push(x + lx * c + lz * sn);
        zs.push(z - lx * sn + lz * c);
      }
      block(Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), o.h);
      return pr;
    };
    /** Contre un mur : dos plaqué, face vers la salle ('o' : mur ouest, face +x ; 'e', 'n', 's'). */
    const onWall = (pr: Prop, side: 'o' | 'e' | 'n' | 's', wall: number, along: number, y = 0) => {
      const box = new THREE.Box3().setFromObject(pr.group);
      const back = box.min.z;
      if (side === 'o') return place(pr, wall - back + 0.02, along, Math.PI / 2, y);
      if (side === 'e') return place(pr, wall + back - 0.02, along, -Math.PI / 2, y);
      if (side === 'n') return place(pr, along, wall - back + 0.02, 0, y);
      return place(pr, along, wall + back - 0.02, Math.PI, y);
    };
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
          // les copies suivantes s'impriment déjà : le stade avance d'une Réplique à l'autre
          const stages: ReplicaStage[] = ['ossature', 'chair', 'achevee'];
          const stage = stages[(meta.runs + (cz < HUB_WAKE.z ? 0 : 1)) % 3];
          const rep = buildVatReplica(stage);
          rep.root.position.set(cx, 0, cz);
          rep.root.rotation.y = Math.PI / 2;
          this.group.add(rep.root);
          this.vats.push(rep);
          block(cx - 1.6, cz - 1.6, cx + 1.6, cz + 1.6, 3.5);
        }
      }
      // console de Pell, contre le mur sud
      const dx = R.x0 + 10;
      const dz = R.z1 - 2.2;
      // pupitre face au sud : Pell y travaille, dos au mur, face à la salle
      place(consoleProps('cuve'), dx, dz, 0);
      // v3.1 : armure Titan selon la contamination et les contre-mesures du laboratoire (voir pellOutfit)
      const pell = buildPell(pellOutfit(meta));
      pell.root.position.set(dx, 0, dz + 0.88);
      pell.root.rotation.y = Math.PI;
      this.group.add(pell.root);
      this.npcs.pell = pell;
      block(dx - 0.35, dz + 0.55, dx + 0.35, dz + 1.25, 1.2);
      station('cuve', tr('Console de la cuve'), dx, dz - 1.2);
      // écran mural : numéro de la Réplique en service
      const n = meta.runs + 348; // les copies du joueur suivent la lignée du programme (R-0001 à R-0347)
      const scr = textCanvas(1024, 256, c => {
        panelBg(c, 1024, 256, '#7df9ff');
        c.fillStyle = '#7df9ff';
        c.font = 'bold 54px monospace';
        c.fillText(tr('RÉPLIQUE N° {n}', { n: String(n).padStart(4, '0') }), 48, 110);
        c.font = '34px monospace';
        c.fillStyle = '#9fb4c8';
        c.fillText(tr('{cls} · CONSTANTES NOMINALES', { cls: classById(run.classId).name.toUpperCase() }), 48, 180);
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
      station('coursive', tr('Longue-vue'), tx, tz + 1.2);
      // v3.1, étape 6 : l'antenne pirate de Pell, montée pièce par pièce contre les baies (extrémité est)
      if (questOn(meta)) {
        const ax = ANTENNE_X;
        const az = R.z0 + 1.8;
        kit.box(M.dark, 3.6, 0.16, 2.6, ax, 0, az);
        for (const s of [-1, 1]) {
          kit.box(M.white, 0.2, 4.7, 0.2, ax + s * 1.15, 0.16, az - 0.2);
          kit.box(M.amber, 0.05, 4.6, 0.05, ax + s * 1.15, 0.2, az - 0.04);
        }
        for (const y of [0.9, 2.2, 3.5]) kit.box(M.white, 2.3, 0.1, 0.1, ax, y, az - 0.2);
        kit.box(M.white, 0.1, 4.4, 0.1, ax, 0.16, az - 0.2);
        // diodes de veille sur le châssis (vertes une fois la fréquence réglée)
        for (const y of [1.2, 2.5, 3.8]) kit.box(freqFound(meta) ? M.green : M.red, 0.1, 0.1, 0.05, ax + 1.15, y, az - 0.04);
        const hasP = (n: PieceId) => hasPiece(meta, n);
        if (hasP(1)) {
          // parabole, tournée vers les baies et le ciel
          kit.add(M.white, new THREE.SphereGeometry(1.25, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2.3), ax, 4.15, az - 0.1, 0, Math.PI / 2 + 0.5);
          kit.cyl(M.metal, 0.04, 0.04, 1.0, ax, 4.1, az - 0.7, 6);
          kit.box(M.amber, 0.16, 0.16, 0.16, ax, 4.55, az - 1.15);
        }
        if (hasP(2)) {
          // bobine d'émission enroulée sur le mât
          for (let k = 0; k < 7; k++) kit.add(M.amber, new THREE.TorusGeometry(0.46, 0.045, 5, 18), ax, 1.05 + k * 0.17, az - 0.2, 0, Math.PI / 2);
        }
        if (hasP(3)) {
          // amplificateur à cristal, au pied du mât, relié par un câble au pupitre
          kit.box(M.metal, 1.1, 0.9, 0.7, ax + 2.35, 0, az + 0.4);
          kit.box(M.dark, 0.9, 0.5, 0.05, ax + 2.35, 0.2, az + 0.78);
          kit.add(M.cyan, new THREE.OctahedronGeometry(0.3), ax + 2.35, 1.3, az + 0.4);
          kit.box(M.green, 0.1, 0.06, 0.04, ax + 2.0, 0.72, az + 0.78);
          kit.box(M.dark, 2.4, 0.04, 0.05, ax + 1.2, 0.03, az + 0.2);
          block(ax + 1.8, az, ax + 2.9, az + 0.8, 0.9);
        } else {
          // emplacement vide : le caisson de l'amplificateur attend son cristal
          kit.box(M.dark, 1.1, 0.9, 0.7, ax + 2.35, 0, az + 0.4);
          block(ax + 1.8, az, ax + 2.9, az + 0.8, 0.9);
        }
        // fréquence réglée : halo d'émission autour de la parabole
        if (freqFound(meta) && hasP(1)) kit.add(M.cyan, new THREE.TorusGeometry(1.5, 0.03, 4, 32), ax, 4.4, az - 0.9, 0, Math.PI + 0.5);
        block(ax - 1.8, az - 1.2, ax + 1.8, az + 1.2, 4.5);
        onWall(consoleProps('labo'), 'n', R.z0, ax - 4);
        station('antenne', antennaMounted(meta) ? tr('Console de l\'antenne pirate') : tr('Console de l\'antenne (pièces manquantes)'), ax - 4, R.z0 + 3.2, 2.6);
      }
    }

    // ---------- Vestiaire : casiers, miroir, mannequin dans la tenue de l'opérateur
    {
      const R = hubRect('vestiaire');
      // casiers des Répliques : deux rangées à l'ouest, une à l'est
      onWall(lockerBank(6), 'o', R.x0, R.z0 + 3.1);
      onWall(lockerBank(6), 'o', R.x0, R.z1 - 3.1);
      onWall(lockerBank(4), 'e', R.x1, R.z0 + 2.4, );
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
      station('vestiaire', tr('Vestiaire'), px, pz + 1.4);
      const drone = buildDrone();
      this.npcs.intendance = drone;
      this.drone = drone.root;
      this.drone.position.set(px + 2.5, 0, pz - 2);
      this.group.add(this.drone);
    }

    // ---------- Hangar d'implants : râtelier, établi, vitrine des artefacts
    {
      const R = hubRect('hangar');
      // râteliers d'implants contre le mur ouest
      onWall(implantRack(), 'o', R.x0, R.cz - 3);
      onWall(implantRack(), 'o', R.x0, R.cz + 3);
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
      station('hangar', tr('Hangar d\'implants'), bx, bz + 1.5);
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
      const zones = visibleZones();
      zones.forEach((z, k) => {
        const a = (k / zones.length) * Math.PI * 2 + 0.6;
        const ok = meta.unlocked.includes(z.id);
        const mk = new THREE.Mesh(T(new THREE.OctahedronGeometry(0.11)), ok ? M.amber : M.red);
        mk.position.set(Math.cos(a) * 1.08, Math.sin(k * 1.7) * 0.5, Math.sin(a) * 1.08);
        planet.add(mk);
      });
      this.group.add(planet);
      this.spin.push({ o: planet, speed: 0.25 });
      station('tactique', tr('Table tactique — déploiement'), tx, tz + 2.9);
      // pupitre d'orbite contre le mur ouest
      onWall(consoleProps('tactique'), 'o', R.x0, R.cz + 3.5);
      // Superviseure Varn : transmission holographique derrière la table
      const vz = tz - 4.4;
      kit.cyl(M.metal, 0.6, 0.7, 0.12, tx, 0, vz, 18);
      kit.add(M.amber, new THREE.TorusGeometry(0.55, 0.03, 4, 24), tx, 0.13, vz, 0, Math.PI / 2);
      // visage retenu : variante 1 (mèche grise, lunettes) ; ?varn=0|2 pour revoir les autres
      const vq = Number(new URLSearchParams(location.search).get('varn'));
      const varn = buildVarn({ variant: vq === 0 || vq === 2 ? vq : 1, hologram: true });
      this.npcs.varn = varn;
      this.varn = varn.root;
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
        c.fillText(tr('CAPSULE DE LARGAGE'), 256, 80);
      });
      T(sign.tex);
      const signMat = basic(0xffffff, { map: sign.tex, side: THREE.DoubleSide });
      kit.add(signMat, new THREE.PlaneGeometry(3.2, 0.8), cx, 3.25, cz + 0.32);
      kit.add(signMat, new THREE.PlaneGeometry(3.2, 0.8), cx, 3.25, cz - 0.32, Math.PI);
    }

    // ---------- Archives : baies de données, piédestal d'échos
    {
      const R = hubRect('archives');
      // baies d'archives : rangée ouest et rangée sud
      for (const z of [R.z0 + 3, R.z0 + 8]) onWall(dataStack(), 'o', R.x0, z);
      for (const x of [R.x0 + 6, R.x0 + 10, R.x0 + 14]) onWall(dataStack(), 's', R.z1, x);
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
      station('archives', tr('Archives — codex et journaux'), ax, az - 1.5);
    }

    // ---------- Mur des pertes : chaque Réplique perdue y laisse une ligne
    {
      const R = hubRect('pertes');
      const lost = (meta.board ?? []).filter(b => !b.extracted).length;
      const board = (meta.board ?? []).slice(0, 7);
      const wall = textCanvas(2048, 512, c => {
        panelBg(c, 2048, 512, '#ffb347');
        c.fillStyle = '#ffb347';
        c.font = 'bold 72px monospace';
        c.fillText(tr('MUR DES PERTES'), 70, 110);
        c.font = '40px monospace';
        c.fillStyle = '#cfd8e3';
        c.fillText(tr('Répliques perdues : {lost} · Meilleur score : {best}', { lost, best: meta.bestScore }), 70, 175);
        c.font = '34px monospace';
        c.fillStyle = '#8fa0b4';
        board.forEach((b, k) => {
          const cl = CLASSES.find(x => x.id === b.classId);
          const z = ZONES.find(x => x.id === b.zone);
          c.fillText(`${String(k + 1).padStart(2, ' ')}. ${(cl?.name ?? '').padEnd(12, ' ')} ${(z?.name ?? '').padEnd(24, ' ')} ${tr('étage')} ${String(b.floor).padStart(3, ' ')}${b.extracted ? '  ⇪' : '  †'}`, 70, 240 + k * 38);
        });
        if (!board.length) c.fillText(tr('Aucune perte enregistrée. Pour l\'instant.'), 70, 250);
      });
      T(wall.tex);
      kit.add(basic(0xffffff, { map: wall.tex }), new THREE.PlaneGeometry(13, 3.25), R.cx, 2.0, R.z1 - 0.06, Math.PI);
      kit.box(M.dark, 14, 0.35, 0.6, R.cx, 0, R.z1 - 0.3);
      for (let x = R.x0 + 2; x < R.x1 - 1.5; x += 0.9) kit.box(M.amber, 0.08, 0.14, 0.08, x, 0.35, R.z1 - 0.3);
      block(R.x0 + 1, R.z1 - 0.6, R.x1 - 1, R.z1, 0.4);
      station('pertes', tr('Mur des pertes — classement et succès'), R.cx, R.z1 - 2.2);
    }

    // ---------- Stand de tir : comptoir, cibles articulées, tableau des dégâts
    {
      const R = hubRect('stand');
      const cx = R.x0 + 4.4;
      kit.box(M.white, 0.6, 1.05, 8.6, cx, 0, R.cz);
      kit.box(M.amber, 0.62, 0.04, 8.6, cx, 1.05, R.cz);
      block(cx - 0.3, R.cz - 4.3, cx + 0.3, R.cz + 4.3, 1.1);
      for (const x of [R.x0 + 10, R.x0 + 16, R.x0 + 22]) kit.box(M.amber, 0.1, 0.02, R.z1 - R.z0 - 0.4, x, 0.01, R.cz);
      station('stand', tr('Stand de tir — changer d\'opérateur'), cx - 1.0, R.cz);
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

    // ---------- Armurerie (v3.1) : établi des pièces d'armes, râtelier avec l'arme de chaque classe
    // telle qu'elle est montée (les pièces achetées se voient sur les armes)
    {
      const R = hubRect('armurerie');
      place(examTable(), R.cx - 3.2, R.cz + 0.4, Math.PI / 2);
      station('armurerie', tr('Armurerie — pièces d\'armes'), R.cx - 3.2, R.cz - 1.6);
      onWall(wallSign(tr('ARMURERIE')), 'n', R.z0, R.x0 + 3.2);
      // râtelier contre le mur sud
      const rackZ = R.z1 - 0.3;
      const span = R.x1 - R.x0 - 3;
      kit.box(M.dark, span, 2.7, 0.24, R.cx, 0.2, rackZ);
      kit.box(M.amber, span, 0.05, 0.3, R.cx, 2.9, rackZ);
      kit.box(M.white, span, 0.2, 0.5, R.cx, 0, rackZ - 0.1);
      block(R.cx - span / 2, rackZ - 0.4, R.cx + span / 2, R.z1, 2.9);
      CLASSES.forEach((c, k) => {
        const x = R.x0 + 1.5 + (span / CLASSES.length) * (k + 0.5);
        const st = meta.classes[c.id];
        const def = classWithLoadout(c.id, st?.level ?? 1, st?.loadout, meta.armory);
        const vm = new ViewModel(def.weapon, c.color);
        this.disposables.push(vm);
        const gun = vm.asPickup(2.6);
        gun.position.set(x, 1.5, rackZ - 0.32);
        // panneau rétroéclairé derrière chaque arme
        kit.box(basic(0x2a4f6e), 1.25, 0.95, 0.02, x, 1.05, rackZ - 0.13);
        gun.rotation.y = Math.PI / 2;
        this.group.add(gun);
        // crochets et plaque à la couleur de la classe
        kit.box(M.amber, 0.06, 0.18, 0.25, x - 0.35, 1.25, rackZ - 0.2);
        kit.box(M.amber, 0.06, 0.18, 0.25, x + 0.35, 1.25, rackZ - 0.2);
        kit.box(basic(new THREE.Color(c.color).getHex()), 0.6, 0.08, 0.03, x, 0.7, rackZ - 0.14);
      });
      // casiers de pièces détachées côté est
      onWall(lockerBank(3, '#8a96a6'), 'e', R.x1, R.cz);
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
      onWall(examTable(), 'o', R.x0, R.z0 + 4);
      onWall(consoleProps('labo'), 'e', R.x1, R.z0 + 4.2);
      station('labo', tr('Laboratoire de rétro-ingénierie'), lx, lz - 2.6);
      // v3.0 : l'Archiviste ramené de la Cité flotte dans la cuve et pulse au rythme du signal
      if (feature('v3') && laboOpen(meta)) this.buildSpecimen(lx, lz);
    }

    // signalétique de la Corporation à côté de chaque porte
    const sign = (text: string) => {
      const pr = wallSign(text);
      pr.group.scale.setScalar(1.7);
      return pr;
    };
    for (const [text, x] of [[tr('CUVE'), 17.6], [tr('VESTIAIRE'), 41.6], [tr('HANGAR'), 61.6], [tr('SALLE TACTIQUE'), 85.6]] as const) onWall(sign(text), 's', 3 * CELL, x, 1.3);
    for (const [text, x] of [[tr('ARCHIVES'), 17.6], [tr('MUR DES PERTES'), 41.6], [tr('STAND DE TIR'), 61.6], [tr('LABO'), 82.4]] as const) onWall(sign(text), 's', 9 * CELL, x, 1.3);

    // ---------- Contamination (v2.0) : la Dérive est montée à bord
    this.stage = feature('story') ? contaminationStage(meta) : 0;
    if (this.stage >= 2) this.buildContamination(kit, M, wallH);

    kit.build(this.group, T);
    // masquage par distance : les salles sont closes, ce qui est loin est derrière un mur
    for (const o of this.group.children) if (!(o as THREE.Mesh).isMesh) this.cull.push(o);
    g.visuals!.group.add(this.group);
    g.level!.obstacles = [...(g.level!.obstacles ?? []), ...obstacles];
    if (this.arrival === 'extraction') this.armed = false;
  }

  /** Stade de contamination (0 à 3) et alerte de la scène finale. */
  stage = 0;
  alarm = false;
  setAlarm(on: boolean) {
    this.alarm = on;
    if (on) audio.play('boss', 0.3);
  }

  /** Givre organique dans les grilles et cuve 1 condamnée (stade 2 et plus). */
  private buildContamination(kit: Kit, M: Record<string, THREE.Material>, wallH: number) {
    const T = this.track;
    // texture : taches de résine blanc-vert, filaments, nodules
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g2 = c.getContext('2d')!;
    for (let k = 0; k < 18; k++) {
      const x = 20 + Math.random() * 88;
      const y = 20 + Math.random() * 88;
      const r = 6 + Math.random() * 22;
      const gr = g2.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(225,245,235,0.95)');
      gr.addColorStop(0.6, 'rgba(160,220,190,0.55)');
      gr.addColorStop(1, 'rgba(160,220,190,0)');
      g2.fillStyle = gr;
      g2.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g2.strokeStyle = 'rgba(220,255,235,0.7)';
    g2.lineWidth = 1.5;
    for (let k = 0; k < 14; k++) {
      g2.beginPath();
      let x = 64;
      let y = 64;
      g2.moveTo(x, y);
      for (let q = 0; q < 6; q++) {
        x += (Math.random() - 0.5) * 30;
        y += (Math.random() - 0.5) * 30;
        g2.lineTo(x, y);
      }
      g2.stroke();
    }
    const tex = T(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    const frost = T(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 0.4, emissive: 0x16302a, polygonOffset: true, polygonOffsetFactor: -2 }));
    this.frostMat = frost;
    const patch = (x: number, z: number, s: number, wall?: 'n' | 's') => {
      const m = new THREE.Mesh(T(new THREE.PlaneGeometry(s, s)), frost);
      if (wall) {
        m.position.set(x, 0.9 + Math.random() * 1.4, z + (wall === 'n' ? 0.03 : -0.03));
        if (wall === 's') m.rotation.y = Math.PI;
      } else {
        m.rotation.x = -Math.PI / 2;
        m.rotation.z = Math.random() * 6;
        m.position.set(x, 0.02, z);
      }
      this.group.add(m);
    };
    // autour des cuves, le long de l'allée centrale, au pied des grilles de la coursive
    for (const [x, z, s] of [[7.5, 17.5, 3], [5.5, 21.5, 2.2], [9, 28.5, 2.6], [18, 34.5, 3.2], [30, 33.5, 2.4], [47, 34.8, 2.8], [64, 33.2, 2.2], [26, 9.5, 2.6], [58, 6.5, 2.2]] as const) patch(x, z, s);
    for (const [x, z] of [[22, 12.05], [52, 12.05], [70, 12.05]] as const) patch(x, z, 1.6, 's');
    // cuve 1 condamnée : liquide trouble, bandes de danger, anneau rouge, panneau
    const R = hubRect('cuve');
    const cx = R.x0 + 2;
    const cz = HUB_WAKE.z - 4.5;
    kit.add(T(new THREE.MeshBasicMaterial({ color: 0x0c1a14, transparent: true, opacity: 0.85 })), new THREE.CylinderGeometry(1.25, 1.25, 2.4, 20), cx, 1.5, cz);
    kit.add(M.red, new THREE.TorusGeometry(1.58, 0.05, 4, 28), cx, 1.6, cz, 0, Math.PI / 2);
    const tape = T(new THREE.MeshBasicMaterial({ color: 0xffc400 }));
    for (const ry of [0.6, -0.6]) kit.add(tape, new THREE.BoxGeometry(3.2, 0.14, 0.02), cx, 1.5, cz + 1.4, 0, 0, ry);
    const sc = document.createElement('canvas');
    sc.width = 512;
    sc.height = 128;
    const s2 = sc.getContext('2d')!;
    s2.fillStyle = '#1a0606';
    s2.fillRect(0, 0, 512, 128);
    s2.fillStyle = '#ff3355';
    s2.font = 'bold 46px monospace';
    s2.textAlign = 'center';
    s2.fillText(tr('CUVE 1 — CONDAMNÉE'), 256, 64);
    s2.font = '26px monospace';
    s2.fillText(tr('ne pas ouvrir · Pell'), 256, 104);
    const st = T(new THREE.CanvasTexture(sc));
    st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(T(new THREE.PlaneGeometry(1.9, 0.48)), T(new THREE.MeshBasicMaterial({ map: st })));
    sign.position.set(cx + 1.75, Math.min(2.4, wallH - 1), cz);
    sign.rotation.y = Math.PI / 2;
    this.group.add(sign);
  }

  private frostMat: THREE.MeshStandardMaterial | null = null;

  private mannequinAt = { x: 0, z: 0 };

  /** Le mannequin du vestiaire porte la tenue de l'opérateur en service. */
  refreshMannequin() {
    const g = this.g;
    if (this.mannequin) {
      this.cull = this.cull.filter(o => o !== this.mannequin!.root);
      this.group.remove(this.mannequin.root);
      this.mannequin.dispose();
    }
    const cls = g.run!.classId;
    const m = buildAvatar(g.meta.outfits?.[cls] ?? DEFAULT_OUTFIT(cls), classById(cls).color, cls, { serial: replicaSerial(g.meta.runs + 1) });
    m.root.position.set(this.mannequinAt.x, 0.25, this.mannequinAt.z);
    m.root.rotation.y = 0;
    m.pose('attention');
    this.group.add(m.root);
    if (this.cull.length) this.cull.push(m.root);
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
    c.fillText(tr('DÉGÂTS/S  {n}', { n: Math.round(dps) }), 36, 70);
    c.fillStyle = '#cfd8e3';
    c.font = '26px monospace';
    c.fillText(tr('TOTAL     {n}', { n: Math.round(this.dmgTotal) }), 36, 118);
    s.tex.needsUpdate = true;
  }

  // ---------- Boucle
  /** v3.0 : spécimen du laboratoire (Cortex-Archiviste réduit, en suspension dans la cuve). */
  private specimen: { model: EnemyModel; y: number } | null = null;

  private buildSpecimen(x: number, z: number) {
    const model = buildEnemyModel('boss', zoneById('cite'), true, 'archiviste');
    const box = new THREE.Box3().setFromObject(model.root);
    const size = box.getSize(new THREE.Vector3());
    const k = Math.min(2.2 / Math.max(0.1, size.x, size.z), 2.3 / Math.max(0.1, size.y));
    model.root.scale.setScalar(k);
    const y = 0.45 - box.min.y * k;
    model.root.position.set(x, y, z);
    this.group.add(model.root);
    this.specimen = { model, y };
  }

  update(dt: number) {
    const g = this.g;
    this.t += dt;
    const t = this.t;
    if (this.specimen) {
      // 64 impulsions (une toutes les 1,1 s), puis un silence : le spécimen bat avec le signal
      const ph = t % 90;
      const beat = ph < 70.4 ? Math.max(0, 1 - ((ph % 1.1) / 1.1) * 3) : 0;
      const m = this.specimen.model;
      m.root.rotation.y += dt * 0.15;
      m.root.position.y = this.specimen.y + Math.sin(t * 0.7) * 0.06;
      m.glowMat.color.setRGB(0.45 + 0.55 * beat, 0.35 + 0.45 * beat, 0.9);
      for (const s of m.spinners) s.rotation.z += dt * 0.4;
    }
    for (const m of this.holos) m.uniforms.uTime.value = t;
    // le givre respire au rythme du signal (64 impulsions, puis un silence)
    if (this.frostMat) {
      const ph = t % 90;
      const beat = ph < 70.4 ? Math.max(0, 1 - ((ph % 1.1) / 1.1) * 3) : 0;
      this.frostMat.emissive.setRGB(0.05 + 0.12 * beat, 0.12 + 0.25 * beat, 0.1 + 0.2 * beat);
    }
    for (const s of this.spin) s.o.rotation.y += dt * s.speed;
    // vitre de la cuve
    if (this.glass && this.glassT >= 0) {
      this.glassT += dt;
      const k = Math.min(1, this.glassT / 2.2);
      this.glass.position.y = 1.6 - k * k * 3.0;
      if (k >= 1) this.glassT = -1;
    }
    // drone d'Intendance : ronde lente dans le vestiaire, se tourne vers l'opérateur proche
    if (this.drone) {
      const R = hubRect('vestiaire');
      const a = t * 0.25;
      this.drone.position.set(R.cx + 2.5 + Math.cos(a) * 2.8, 0, R.cz - 0.5 + Math.sin(a) * 2.2);
      const p = g.p.pos;
      const dx = p.x - this.drone.position.x;
      const dz = p.z - this.drone.position.z;
      // le drone (écran vers +z) fait face à l'opérateur proche, sinon au sens de sa ronde
      const target = Math.hypot(dx, dz) < 6 ? Math.atan2(dx, dz) : Math.atan2(-Math.sin(a) * 2.8, Math.cos(a) * 2.2);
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
    const eye = g.camera.position;
    for (const o of this.cull) o.visible = (o.position.x - eye.x) ** 2 + (o.position.z - eye.z) ** 2 < 26 * 26;
    // personnages modélisés : routines, regard vers l'opérateur, parole
    tmpV.set(g.p.pos.x, 1.6, g.p.pos.z);
    for (const n of Object.values(this.npcs)) n?.update(this.t, dt, tmpV);
    for (const v of this.vats) v.update(this.t, dt, null);
    for (const pr of this.props) pr.update?.(this.t, dt);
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

  /** Personnages du Berceau, par locuteur des scènes (pell, varn, intendance). */
  private npcs: Partial<Record<'pell' | 'varn' | 'intendance', NpcModel>> = {};
  /** Objets détaillés masqués au-delà de CULL m de la caméra (personnages, accessoires). */
  private cull: THREE.Object3D[] = [];
  /** Accessoires animés (écrans, diodes) du décor. */
  private props: Prop[] = [];
  /** Répliques en cours d'impression dans les cuves latérales. */
  private vats: NpcModel[] = [];

  /** Le personnage qui parle anime sa bouche (ou son écran) ; les autres se taisent. */
  speak(who: string | null) {
    for (const [id, n] of Object.entries(this.npcs)) n?.talk?.(id === who);
  }

  dispose() {
    if (this.specimen) disposeEnemyModel(this.specimen.model);
    this.specimen = null;
    for (const n of Object.values(this.npcs)) n?.dispose();
    this.npcs = {};
    for (const v of this.vats) v.dispose();
    this.vats = [];
    for (const pr of this.props) pr.dispose();
    this.props = [];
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
