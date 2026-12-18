import * as THREE from 'three';
import type { Game } from './game';
import type { Level, Zipline } from '../world/levelgen';
import { CELL, Cell } from '../world/levelgen';
import type { ZoneDef } from '../data/zones';
import { Rng, clamp } from '../core/rng';
import { audio } from '../core/audio';
import { spaceDome } from '../world/space';
import { buildExterior, type Exterior } from '../world/exterior';
import { disposeEnemyModel } from './enemyModels';
import { EYE } from './constants';
import { tr } from '../core/i18n';

// Tyroliennes extérieures (station) : certains couloirs sont remplacés par un câble tendu
// au-dessus de la coque. On s'accroche au pad, on monte par une trappe, on traverse en
// apesanteur face à Thessa-IV, puis on redescend dans la salle d'arrivée.

const CABLE_Y = 3.2; // hauteur du câble au-dessus du toit de la coque
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const tmpFr = new THREE.Frustum();
const tmpSph = new THREE.Sphere(new THREE.Vector3(), 2.6);

interface Ride {
  pts: THREE.Vector3[];
  lens: number[];
  total: number;
  s: number;
  v: number;
  t: number;
  hatch: boolean;
  out: boolean;
}

export class Ziplines {
  lines: Zipline[] = [];
  /** Groupe de l'extérieur (coque, câbles) et des pads. */
  group = new THREE.Group();
  ride: Ride | null = null;
  /** Densité de brouillard appliquée pendant la traversée (l'espace est dégagé). */
  fogMul = 1;
  private dome: THREE.Mesh | null = null;
  private sun: THREE.DirectionalLight | null = null;
  private disposables: { dispose(): void }[] = [];
  private roofY = 0;
  private padGlow: THREE.MeshBasicMaterial | null = null;
  private lamps: THREE.MeshBasicMaterial | null = null;
  exterior: Exterior | null = null;

  constructor(private g: Game) {}

  clear() {
    this.g.scene.remove(this.group);
    for (const em of this.exterior?.enemies ?? []) disposeEnemyModel(em);
    this.exterior = null;
    for (const d of this.disposables) d.dispose();
    this.disposables = [];
    this.group = new THREE.Group();
    this.lines = [];
    this.ride = null;
    this.fogMul = 1;
    if (this.dome) {
      this.g.scene.remove(this.dome);
      this.dome.geometry.dispose();
      (this.dome.material as THREE.Material).dispose();
      this.dome = null;
    }
    if (this.sun) {
      this.g.scene.remove(this.sun, this.sun.target);
      this.sun = null;
    }
  }

  private track<T extends { dispose(): void }>(o: T) {
    this.disposables.push(o);
    return o;
  }

  build(level: Level, zone: ZoneDef, seed: number) {
    this.clear();
    this.lines = level.ziplines ?? [];
    if (zone.style !== 'station' || level.noExterior) return;
    const wallH = zone.wallHeight;
    this.roofY = wallH + 0.04;
    const rng = new Rng(seed ^ 0x77e1);
    const W = level.w * CELL;
    const H = level.h * CELL;
    const grp = this.group;
    // --- Superstructure de Kessler-9 : à chaque étage de la station, vue par les baies vitrées
    // (et en entier pendant une traversée en tyrolienne)
    const extTex = this.track(hullTexture(seed));
    const extHull = this.track(new THREE.MeshStandardMaterial({ map: extTex }));
    const ext = buildExterior(W, H, this.roofY, rng, t => this.track(t), this.lines, zone, extHull, (i, j) => i >= 0 && j >= 0 && i < level.w && j < level.h && level.cells[j * level.w + i] !== Cell.Wall, CELL, this.g.visuals?.decor.windowFaces ?? []);
    this.exterior = ext;
    ext.setPortal(true);
    ext.group.visible = false; // seulement quand une vitre est en vue
    grp.add(ext.group);
    this.g.scene.add(grp);
    if (!this.lines.length) return;
    const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
      const m = new THREE.InstancedMesh(this.track(geo), mat, Math.max(1, n));
      m.count = n;
      grp.add(m);
      return m;
    };
    const place = (m: THREE.InstancedMesh, k: number, x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1) => {
      tmpP.set(x, y, z);
      tmpQ.setFromAxisAngle(UP, ry);
      tmpS.set(sx, sy, sz);
      m.setMatrixAt(k, tmpM.compose(tmpP, tmpQ, tmpS));
    };

    // --- Coque : toit de la station (visible seulement de l'extérieur)
    const hullTex = this.track(hullTexture(seed));
    hullTex.repeat.set(level.w / 2, level.h / 2);
    const hullMat = this.track(new THREE.MeshStandardMaterial({ map: hullTex, color: 0xaab4c4, metalness: 0.25, roughness: 0.6 }));
    const roofGeo = this.track(new THREE.PlaneGeometry(W + 24, H + 24));
    roofGeo.rotateX(-Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, hullMat);
    roof.position.set(W / 2, this.roofY, H / 2);
    grp.add(roof);
    // greebles : modules, radiateurs, panneaux solaires, antennes, feux de position
    const metal = this.track(new THREE.MeshStandardMaterial({ color: 0x6a7588, metalness: 0.3, roughness: 0.5 }));
    const solar = this.track(new THREE.MeshStandardMaterial({ color: 0x1a2a6a, emissive: 0x0a1440, metalness: 0.9, roughness: 0.2 }));
    this.lamps = this.track(new THREE.MeshBasicMaterial({ color: 0xff2030 }));
    const nBox = Math.floor((W * H) / 90);
    const boxes = inst(new THREE.BoxGeometry(1, 1, 1), metal, nBox);
    for (let k = 0; k < nBox; k++) {
      const sx = rng.range(1, 5);
      const sy = rng.range(0.3, 1.6);
      const sz = rng.range(1, 5);
      place(boxes, k, rng.range(-8, W + 8), this.roofY + sy / 2, rng.range(-8, H + 8), rng.chance(0.5) ? 0 : Math.PI / 2, sx, sy, sz);
    }
    const nSol = 6 + Math.floor((W * H) / 900);
    const panels = inst(new THREE.BoxGeometry(1, 0.06, 1), solar, nSol);
    const masts = inst(new THREE.CylinderGeometry(0.08, 0.12, 1, 6), metal, nSol + 8);
    const lamps = inst(new THREE.SphereGeometry(0.14, 6, 4), this.lamps, nSol + 8);
    for (let k = 0; k < nSol; k++) {
      const x = rng.range(-6, W + 6);
      const z = rng.range(-6, H + 6);
      const y = this.roofY + rng.range(1.2, 2.4);
      place(panels, k, x, y, z, rng.range(0, Math.PI), rng.range(6, 11), 1, rng.range(2.5, 4));
      place(masts, k, x, (this.roofY + y) / 2, z, 0, 1, y - this.roofY, 1);
      place(lamps, k, x, y + 0.2, z);
    }
    for (let k = 0; k < 8; k++) {
      const x = rng.range(0, W);
      const z = rng.range(0, H);
      const hgt = rng.range(3, 8);
      place(masts, nSol + k, x, this.roofY + hgt / 2, z, 0, 0.6, hgt, 0.6);
      place(lamps, nSol + k, x, this.roofY + hgt + 0.1, z);
    }

    // --- Câbles, pylônes, trappes et pads
    const cableMat = this.track(new THREE.MeshStandardMaterial({ color: 0x8a96a8, metalness: 0.5, roughness: 0.4, emissive: 0x0c2a30 }));
    this.padGlow = this.track(new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    const hatchMat = this.track(new THREE.MeshStandardMaterial({ color: 0x20242c, metalness: 0.6, roughness: 0.5 }));
    const stripeMat = this.track(new THREE.MeshBasicMaterial({ color: 0xffb400 }));
    const cableGeo = this.track(new THREE.CylinderGeometry(0.035, 0.035, 1, 5));
    cableGeo.rotateX(Math.PI / 2);
    for (const zl of this.lines) {
      const top = CABLE_Y + this.roofY;
      const a = new THREE.Vector3(zl.a.x, top, zl.a.z);
      const b = new THREE.Vector3(zl.b.x, top, zl.b.z);
      // câble légèrement en arche (rien ne le fait pendre en apesanteur)
      const mid = a.clone().lerp(b, 0.5);
      mid.y += 1.5;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const tube = new THREE.Mesh(this.track(new THREE.TubeGeometry(curve, 24, 0.035, 4, false)), cableMat);
      grp.add(tube);
      for (const e of [zl.a, zl.b]) {
        // pylône extérieur
        const py = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.12, 0.2, CABLE_Y + 0.6, 6)), metal);
        py.position.set(e.x + 0.7, this.roofY + (CABLE_Y + 0.6) / 2, e.z);
        grp.add(py);
        // trappe au plafond (intérieur) et sur la coque (extérieur)
        for (const [y, rot] of [[wallH - 0.02, Math.PI / 2], [this.roofY + 0.02, -Math.PI / 2]] as const) {
          const fr = new THREE.Mesh(this.track(new THREE.PlaneGeometry(2.1, 2.1)), stripeMat);
          fr.rotation.x = rot;
          fr.position.set(e.x, y, e.z);
          const hc = new THREE.Mesh(this.track(new THREE.PlaneGeometry(1.7, 1.7)), hatchMat);
          hc.rotation.x = rot;
          hc.position.set(e.x, y + (rot > 0 ? -0.01 : 0.01), e.z);
          grp.add(fr, hc);
        }
        // pad au sol + rail vertical lumineux vers la trappe
        const base = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.95, 1.05, 0.1, 16)), hatchMat);
        base.position.set(e.x, 0.05, e.z);
        const ring = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.85, 0.04, 4, 24)), this.padGlow);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(e.x, 0.12, e.z);
        const rail = new THREE.Mesh(this.track(new THREE.CylinderGeometry(0.05, 0.05, wallH, 5)), metal);
        rail.position.set(e.x + 0.7, wallH / 2, e.z);
        const handle = new THREE.Mesh(this.track(new THREE.TorusGeometry(0.22, 0.035, 4, 12)), this.padGlow);
        handle.position.set(e.x + 0.45, 2.1, e.z);
        handle.name = 'zipHandle';
        grp.add(base, ring, rail, handle);
      }
    }
    this.g.scene.add(grp);
    // traversées : dôme d'espace et soleil créés dès maintenant (soleil éteint)
    this.dome = spaceDome();
    this.dome.visible = false;
    this.sun = new THREE.DirectionalLight(0xffe2c0, 0);
    this.sun.position.set(60, 45, -50);
    this.g.scene.add(this.dome, this.sun, this.sun.target);
  }

  /**
   * Préchauffage, à appeler une fois l'étage entièrement construit : un rendu invisible (cible de
   * 4×4 px) de tout l'extérieur, du dôme et des superstructures, sans élimination hors champ.
   * Les shaders sont compilés et les géométries / textures envoyées au GPU pendant le
   * chargement, au lieu de figer l'image à la première tyrolienne ou à la première vitre.
   */
  prewarm() {
    const ext = this.exterior;
    if (!ext) return;
    const g = this.g;
    const saved: [THREE.Object3D, boolean, boolean][] = [];
    ext.setPortal(false);
    const show = (o: THREE.Object3D) => o.traverse(c => {
      saved.push([c, c.visible, c.frustumCulled]);
      c.visible = true;
      c.frustumCulled = false;
    });
    show(this.group);
    if (this.dome) show(this.dome);
    // le reste de l'étage aussi : en sortant, la caméra voit jusqu'à 520 m d'un coup
    g.scene.traverse(c => {
      if (c.frustumCulled && (c as THREE.Mesh).isMesh) {
        saved.push([c, c.visible, true]);
        c.frustumCulled = false;
      }
    });
    // même cible que le vrai rendu (tampon du post-traitement, ou l'écran en qualité basse) :
    // les pilotes compilent des variantes selon le format de l'image cible
    const rt = g.composer ? g.composer.readBuffer : null;
    const prev = g.renderer.getRenderTarget();
    g.renderer.setRenderTarget(rt);
    if (rt) g.renderer.clear();
    g.renderer.render(g.scene, g.camera);
    // second passage en mode « vitres » (états de stencil et ordre de rendu des portails)
    for (const [o] of saved) o.visible = true;
    ext.setPortal(true);
    g.renderer.render(g.scene, g.camera);
    g.renderer.setRenderTarget(prev);
    for (const [o, v, f] of saved) {
      o.visible = v;
      o.frustumCulled = f;
    }
    ext.setPortal(true);
    ext.group.visible = false;
  }

  /** Pad le plus proche (pour l'invite d'interaction). */
  padNear(x: number, z: number, r = 1.6) {
    for (const zl of this.lines) {
      if (Math.hypot(zl.a.x - x, zl.a.z - z) < r) return { from: zl.a, to: zl.b };
      if (Math.hypot(zl.b.x - x, zl.b.z - z) < r) return { from: zl.b, to: zl.a };
    }
    return null;
  }

  start(from: { x: number; z: number }, to: { x: number; z: number }) {
    if (this.ride) return;
    const top = this.roofY + CABLE_Y - 1.9; // les pieds pendent sous le câble
    const a = new THREE.Vector3(from.x, 0, from.z);
    const b = new THREE.Vector3(to.x, 0, to.z);
    const pts = [a, new THREE.Vector3(from.x, top, from.z)];
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      const p = new THREE.Vector3(from.x + (to.x - from.x) * t, top + 1.5 * 4 * t * (1 - t) * 0.5, from.z + (to.z - from.z) * t);
      pts.push(p);
    }
    pts.push(new THREE.Vector3(to.x, top, to.z), b);
    const lens = pts.slice(1).map((p, k) => p.distanceTo(pts[k]));
    this.ride = { pts, lens, total: lens.reduce((x, y) => x + y, 0), s: 0, v: 0, t: 0, hatch: false, out: false };
    const p = this.g.p;
    p.vel.set(0, 0, 0);
    p.vy = 0;
    p.dashT = 0;
    audio.play('doorOpen');
    // dôme et soleil existent depuis le chargement de l'étage (voir prewarm)
    if (this.dome) this.dome.visible = false;
    this.g.tutorial.hint('zip', tr('Tyrolienne : vous traversez l\'extérieur de la station en apesanteur. Regardez autour de vous, vous êtes intouchable pendant le trajet.'));
  }

  /** Déplace le joueur le long du câble (remplace la physique pendant la traversée). */
  update(dt: number) {
    const r = this.ride;
    const g = this.g;
    const p = g.p;
    if (!r) {
      this.fogMul = 1;
      return;
    }
    r.t += dt;
    // départ lent, élan sur le câble, freinage à l'arrivée
    const remain = r.total - r.s;
    const onCable = r.s > r.lens[0] && remain > r.lens[r.lens.length - 1];
    const target = onCable ? 17 : 5;
    r.v += (Math.min(target, remain * 2 + 1.5) - r.v) * Math.min(1, dt * (onCable ? 1.6 : 4));
    r.s = Math.min(r.total, r.s + r.v * dt);
    let s = r.s;
    let k = 0;
    while (k < r.lens.length - 1 && s > r.lens[k]) {
      s -= r.lens[k];
      k++;
    }
    const pos = r.pts[k].clone().lerp(r.pts[k + 1], clamp(s / r.lens[k], 0, 1));
    p.pos.copy(pos);
    p.invulnT = Math.max(p.invulnT, 0.5);
    const out = pos.y + EYE > this.roofY + 0.1;
    if (out !== r.out) {
      r.out = out;
      if (this.dome) this.dome.visible = out;
      // le soleil reste dans la scène (intensité nulle à l'intérieur) : l'allumer ne change
      // pas le nombre de lumières, donc aucun shader n'est recompilé en pleine traversée
      if (this.sun) this.sun.intensity = out ? 3.4 : 0;
      if (this.exterior) {
        this.exterior.setPortal(!out);
        this.exterior.group.visible = out;
      }
      // dehors, on voit loin : les étages voisins de la station
      g.camera.far = out ? 520 : g.cullDist + 15;
      g.camera.updateProjectionMatrix();
      audio.play(out ? 'doorOpen' : 'doorLock', 0.7);
      if (out) audio.play('dash', 0.5);
    }
    this.fogMul = out ? 0.15 : 1;
    if (this.dome) this.dome.position.copy(g.camera.position);
    // visée libre et apesanteur : roulis et flottement
    const look = g.input.consumeLook();
    const sens = 0.0022 * g.meta.settings.sensitivity;
    p.yaw -= look.x * sens;
    p.pitch = clamp(p.pitch - look.y * sens * (g.meta.settings.invertY ? -1 : 1), -1.45, 1.45);
    const sway = out ? 1 : 0.3;
    g.camera.position.set(pos.x + Math.sin(r.t * 1.1) * 0.08 * sway, pos.y + EYE + Math.sin(r.t * 1.7) * 0.12 * sway, pos.z);
    g.camera.rotation.set(p.pitch + Math.sin(r.t * 0.9) * 0.03 * sway, p.yaw, Math.sin(r.t * 0.7) * 0.07 * sway);
    if (r.s >= r.total - 0.01) {
      this.ride = null;
      this.fogMul = 1;
      g.camera.far = g.cullDist + 15;
      g.camera.updateProjectionMatrix();
      if (this.dome) this.dome.visible = false;
      if (this.sun) this.sun.intensity = 0;
      if (this.exterior) {
        this.exterior.setPortal(true);
        this.exterior.group.visible = false;
      }
      p.pos.y = 0;
      p.onGround = true;
      p.landDip = 0.18;
      p.invulnT = Math.max(p.invulnT, 1);
      audio.play('land', 0.7);
    }
  }

  animate(t: number) {
    const ext = this.exterior;
    if (ext && !this.ride?.out) {
      // vue par les vitres : l'extérieur n'est rendu que si une baie vitrée proche est en vue,
      // et la caméra voit alors assez loin pour les autres modules de la station
      const g = this.g;
      const cam = g.camera;
      const eye = cam.position;
      tmpFr.setFromProjectionMatrix(tmpM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      let seen = false;
      for (const w of g.visuals?.decor.windows ?? []) {
        if (w.distanceToSquared(eye) > 48 * 48) continue;
        tmpSph.center.copy(w);
        if (tmpFr.intersectsSphere(tmpSph)) {
          seen = true;
          break;
        }
      }
      ext.group.visible = seen;
      const far = seen ? 330 : g.cullDist + 15;
      if (cam.far !== far) {
        cam.far = far;
        cam.updateProjectionMatrix();
      }
    }
    // l'extérieur ne s'anime que s'il est visible
    if (ext?.group.visible) ext.update(t);
    if (this.lamps) this.lamps.color.setHex(Math.sin(t * 3) > 0.6 ? 0xff2030 : 0x300508);
    this.group.traverse(o => {
      if (o.name === 'zipHandle') o.rotation.y = t * 1.5;
    });
  }
}

/** Plaques de coque : panneaux rivetés, usure, marquages. */
function hullTexture(seed: number) {
  const rng = new Rng(seed ^ 0x4411);
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4a5260';
  g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 32)
    for (let x = 0; x < 128; x += 32) {
      const v = Math.floor(rng.range(60, 95));
      g.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
      g.fillRect(x + 1, y + 1, 30, 30);
      g.fillStyle = 'rgba(0,0,0,0.5)';
      for (const [rx, ry] of [[4, 4], [27, 4], [4, 27], [27, 27]]) g.fillRect(x + rx, y + ry, 1, 1);
      if (rng.chance(0.2)) {
        g.fillStyle = 'rgba(255,180,0,0.6)';
        g.fillRect(x + 6, y + 13, 20, 4);
      }
    }
  for (let k = 0; k < 60; k++) {
    g.fillStyle = `rgba(20,16,12,${rng.range(0.05, 0.25)})`;
    g.fillRect(rng.range(0, 128), rng.range(0, 128), rng.range(2, 10), rng.range(1, 4));
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
