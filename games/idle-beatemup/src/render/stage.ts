// Décor : couloir de cuisine infini (segments recyclés), caméra de beat them all,
// lumières et brouillard. La brigade avance vers +X ; la profondeur du couloir est Z.

import type { Scene } from '@babylonjs/core/scene';
import { Scene as SceneClass } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { texturedMat, tileTexture } from './materials';
import { Shape, vertexColorMaterial } from './lowpoly';
import { AMBIANCE, eclairer, empreintes, Voile, type Ambiance } from './decor-lumiere';
import { reglerDetail, teinte } from './decor-outils';
import { carrelage } from './decor-textures';
import { Vapeur } from './decor-vapeur';
import { DECOR_QUALITE } from './quality';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import '@babylonjs/core/Meshes/instancedMesh';
import { SEG_LEN, THEMES, type Deco, type Motion } from './themes';

export { SEG_LEN };
const SEG_COUNT = 6;
export const FLOOR_Z_MIN = -2.6; // bord avant du sol jouable
export const FLOOR_Z_MAX = 1.6; // bord arrière (devant le plan de travail)

const BG = '#1d1410';

interface Mats {
  /** Décor : lumière cuite dans les couleurs par sommet, aucun calcul par pixel. */
  baked: StandardMaterial;
}

/** Élément animé d'un segment. */
interface Mover {
  mesh: AbstractMesh;
  kind: Motion | 'steam';
  phase: number;
  /** Position de départ et amplitude (vapeur, bulles, poissons). */
  x: number;
  y: number;
  size: number;
}

interface Segment {
  floor: Mesh;
  wall: Mesh;
  deco: Mesh | null;
  /** Ombres de contact, halos et profondeur. */
  voile: Mesh | null;
  movers: Mover[];
}

export class Stage {
  readonly camera: FreeCamera;
  private segments: TransformNode[] = [];
  /** Par segment : sol, mur, décor du thème et ses éléments animés. */
  private parts: Segment[] = [];
  private theme = -1;
  private time = 0;
  private vapeur: Vapeur | null = null;
  private themeMats = new Map<number, { floor: StandardMaterial; wall: StandardMaterial }>();
  private mats: Mats;
  private hemi: HemisphericLight;
  private sun: DirectionalLight;
  private rim: DirectionalLight;
  private low = false;
  private vignette: HTMLDivElement | null = null;
  /** Réglages graphiques (render/graphics.ts), appliqués par `appliquerReglages`. */
  readonly reglages = { vignette: true, vapeur: true, aniso: 8, secousses: 1 };
  /** Point suivi par la caméra (lissé). */
  private camX = 0;
  private shakeAmt = 0;
  /** Hauteur visée et avance (lissées) : elles suivent l'ouverture du panneau. */
  private lookY = -1.6;
  private lead = 2.8;

  constructor(private scene: Scene) {
    scene.clearColor = Color4.FromHexString(BG + 'ff');
    scene.ambientColor = new Color3(0.25, 0.2, 0.18);
    scene.fogMode = SceneClass.FOGMODE_LINEAR;
    scene.fogColor = Color3.FromHexString(BG);
    scene.fogStart = 19;
    scene.fogEnd = 48;

    this.camera = new FreeCamera('cam', new Vector3(0, 4.2, -10), scene);
    this.camera.fov = 0.62;
    this.camera.minZ = 0.3;
    this.camera.maxZ = 70;
    this.camera.inputs.clear(); // caméra pilotée par le jeu uniquement

    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.3), scene);
    hemi.diffuse = new Color3(1, 0.93, 0.82);
    hemi.groundColor = new Color3(0.32, 0.24, 0.22);
    hemi.intensity = 0.72;
    const sun = new DirectionalLight('key', new Vector3(0.4, -1, 0.55), scene);
    sun.diffuse = new Color3(1, 0.86, 0.68);
    sun.intensity = 0.62;
    // Contre-jour froid venu du fond : il accroche le bord des silhouettes
    // (presque sans effet sur le sol, nul sur le mur).
    const rim = new DirectionalLight('rim', new Vector3(-0.75, -0.12, -0.65), scene);
    rim.diffuse = new Color3(0.55, 0.7, 1);
    rim.specular = new Color3(0.3, 0.35, 0.5);
    rim.intensity = 0.55;
    this.hemi = hemi;
    this.sun = sun;
    this.rim = rim;

    this.mats = {
      baked: vertexColorMaterial(scene, 'decor'),
    };
    this.mats.baked.disableLighting = true;
    this.mats.baked.emissiveColor = Color3.White();

    this.addVignette();
    for (let i = 0; i < SEG_COUNT; i++) this.segments.push(this.buildSegment(i));
    this.setTheme(0);
  }

  /** Vignette légère : une couche CSS au-dessus du canevas, coût nul pour le rendu. */
  private addVignette(): void {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;
    const v = document.createElement('div');
    v.style.cssText =
      'position:fixed;inset:0;pointer-events:none;background:radial-gradient(130% 105% at 50% 55%,transparent 62%,rgba(20,8,6,.34) 100%)';
    canvas.insertAdjacentElement('afterend', v);
    this.vignette = v;
  }

  private buildSegment(i: number): TransformNode {
    const s = this.scene;
    const root = new TransformNode(`seg${i}`, s);
    // Deux segments derrière le départ (l'écran titre regarde loin à gauche), dans le
    // même ordre : la variante au départ du héros ne change pas.
    root.position.x = (((i + 1) % SEG_COUNT) - 2) * SEG_LEN;

    const floor = CreateGround(`floor${i}`, { width: SEG_LEN, height: 22 }, s);
    floor.position.set(SEG_LEN / 2, 0, -8.5);
    floor.parent = root;

    const wall = CreateBox(`wall${i}`, { width: SEG_LEN, height: 6, depth: 0.4 }, s);
    wall.position.set(SEG_LEN / 2, 3, 3.6);
    wall.parent = root;
    this.parts.push({ floor: floor as unknown as Mesh, wall: wall as unknown as Mesh, deco: null, voile: null, movers: [] });

    return root;
  }

  /** Le décor ne bouge que lorsqu'un segment est recyclé : matrices figées. */
  private freeze(seg: TransformNode): void {
    seg.computeWorldMatrix(true);
    const moving = this.parts[this.segments.indexOf(seg)]?.movers ?? [];
    for (const mesh of seg.getChildMeshes()) {
      mesh.isPickable = false;
      if (moving.some((m) => m.mesh === mesh)) continue;
      mesh.unfreezeWorldMatrix();
      mesh.freezeWorldMatrix();
    }
  }

  /** Lumière reçue par une surface mate immobile (ciel + lumière principale). */
  private lightAt = (nx: number, ny: number, nz: number): [number, number, number] => {
    const n = new Vector3(nx, ny, nz);
    const up = 0.5 + 0.5 * Vector3.Dot(n, this.hemi.direction.normalizeToNew());
    const key = Math.max(0, -Vector3.Dot(n, this.sun.direction.normalizeToNew()));
    const c = Color3.Lerp(this.hemi.groundColor, this.hemi.diffuse, up)
      .scale(this.hemi.intensity)
      .add(this.sun.diffuse.scale(key * this.sun.intensity));
    return [c.r, c.g, c.b];
  };

  /**
   * Sol et mur sont plans et mats : leur éclairage est constant. On le calcule une
   * fois au lieu de le refaire à chaque pixel (la moitié de l'écran au moins).
   */
  private bakeLight(mat: StandardMaterial, normal: Vector3): StandardMaterial {
    mat.emissiveColor = new Color3(...this.lightAt(normal.x, normal.y, normal.z));
    mat.disableLighting = true;
    return mat;
  }

  /** Qualité basse : sans contre-jour, brouillard ni filtrage anisotrope. */
  setLowDetail(low: boolean): void {
    if (low === this.low) return;
    this.low = low;
    this.rim.setEnabled(!low);
    this.scene.fogEnabled = !low;
    for (const mats of this.themeMats.values()) this.filtering(mats);
    // Décor reconstruit : volumes allégés, sans voile, vapeur réduite.
    const t = this.theme;
    this.theme = -1;
    this.setTheme(t);
  }

  private filtering(mats: { floor: StandardMaterial; wall: StandardMaterial }): void {
    for (const m of [mats.floor, mats.wall]) m.diffuseTexture!.anisotropicFilteringLevel = this.reglages.aniso;
  }

  appliquerReglages(): void {
    if (this.vignette) this.vignette.hidden = !this.reglages.vignette;
    for (const mats of this.themeMats.values()) this.filtering(mats);
    for (const p of this.parts) {
      for (const m of p.movers) if (m.kind === 'steam' || m.kind === 'bubble') m.mesh.setEnabled(this.reglages.vapeur);
    }
  }

  /** Décor du poste : index dans THEMES (voir themes.ts). */
  setTheme(t: number): void {
    if (t === this.theme) return;
    this.theme = t;
    const th = THEMES[t] ?? THEMES[0];
    let mats = this.themeMats.get(t);
    if (!mats) {
      const sc = this.scene;
      const floorTex = th.floorMap?.(sc) ?? carrelage(sc, { a: th.floor[0], b: th.floor[1], joint: th.floor[2] });
      const size = th.floorMap ? (th.floorSize ?? 2) : 4;
      const wallTex = th.wallMap?.(sc) ?? tileTexture(sc, 32, th.wallTile, th.wall[0], th.wall[1], th.wall[2], 0.06);
      const a = this.ambiance(t);
      const floor = this.bakeLight(texturedMat(sc, `floor${t}`, floorTex, SEG_LEN / size, 22 / size), new Vector3(0, 1, 0));
      floor.emissiveColor.scaleInPlace(a.sol);
      const wall = this.bakeLight(texturedMat(sc, `wall${t}`, wallTex, SEG_LEN / 2, th.wallTile === 8 ? 6 : 3), new Vector3(0, 0, -1));
      wall.emissiveColor.multiplyInPlace(new Color3(...teinte(a.ton, 0.94)));
      mats = { floor, wall };
      this.filtering(mats);
      this.themeMats.set(t, mats);
    }
    this.scene.clearColor = Color4.FromHexString(th.bg + 'ff');
    this.scene.fogColor = Color3.FromHexString(th.bg);
    this.parts.forEach((p, i) => {
      p.floor.material = mats.floor;
      p.wall.material = mats.wall;
      p.wall.setEnabled(th.flatWall !== false);
      this.decorate(p, i, t);
      this.freeze(this.segments[i]);
    });
  }

  private ambiance(t: number): Ambiance {
    const th = THEMES[t] ?? THEMES[0];
    // Brume par défaut : la couleur du mur, assombrie.
    const brume = Color3.FromHexString(th.wall[1]).scale(0.55).toHexString();
    return { ...AMBIANCE, brume, ...th.ambiance };
  }

  /** Habille un segment : un maillage fixe (éclairage cuit + lumineux) et les mobiles. */
  private decorate(p: Segment, i: number, t: number): void {
    const scene = this.scene;
    const root = this.segments[i];
    p.deco?.dispose();
    for (const m of p.movers) m.mesh.dispose();
    p.voile?.dispose();
    p.movers = [];
    const s = new Shape(false);
    const g = new Shape(false);
    const add = (mesh: AbstractMesh, kind: Mover['kind'], x: number, y: number, size = 1) => {
      mesh.parent = root;
      p.movers.push({ mesh, kind, x, y, size, phase: i * 1.7 + p.movers.length * 2.3 });
    };
    const th = THEMES[t] ?? THEMES[0];
    const amb = this.ambiance(t);
    const voile = new Voile();
    voile.communs(SEG_LEN, th.floor[0], amb);
    reglerDetail(DECOR_QUALITE[this.low ? 'bas' : 'haut'].detail);
    const deco: Deco = {
      s,
      g,
      bas: this.low,
      ombre: (x, z, rx, rz, force = 0.5) => voile.disque(x, z, rx, rz, [0.05, 0.02, 0.02], force),
      lueur: (x, z, rx, rz, color = '#ffd28a', force = 0.2) => voile.disque(x, z, rx, rz, teinte(color), force),
      move: (kind, at, build, size = 1) => {
        const ms = new Shape(false);
        const mg = new Shape(false);
        build(ms, mg);
        const mesh = eclairer(ms, this.lightAt, amb, at).append(mg).mesh(`anim${t}-${i}`, scene, this.mats.baked);
        mesh.position.set(...at);
        add(mesh, kind, at[0], at[1], size);
      },
      steam: (x, y, z, size = 1) => {
        this.vapeur ??= new Vapeur(scene);
        // Deux volutes croisées (une seule en qualité basse).
        for (let k = 0; k < (this.low ? 1 : 2); k++) {
          const mesh = this.vapeur.ruban.createInstance(`vapeur${i}`);
          const taille = size * (k ? 0.72 : 1);
          const px = x + (k ? 0.09 * size : 0);
          mesh.position.set(px, y - 0.06, z - k * 0.03);
          mesh.scaling.set((k ? -1.1 : 1.1) * taille, 1.25 * taille, 1);
          add(mesh, 'steam', px, y, taille);
        }
      },
    };
    THEMES[t in THEMES ? t : 0].build(deco, i);
    empreintes(s, voile);
    p.deco = eclairer(s, this.lightAt, amb).append(g).mesh(`deco${t}-${i}`, scene, this.mats.baked);
    p.deco.parent = root;
    p.voile = voile.mesh(`voile${t}-${i}`, scene);
    p.voile.parent = root;
    p.voile.setEnabled(!this.low);
    for (const m of p.movers) if (m.kind === 'steam' || m.kind === 'bubble') m.mesh.setEnabled(this.reglages.vapeur);
    this.animate();
  }

  /** Lampes qui oscillent, broches, flammes et vapeur. */
  private animate(): void {
    const t = this.time;
    for (const p of this.parts) {
      for (const m of p.movers) {
        const mesh = m.mesh;
        switch (m.kind) {
          case 'sway':
            mesh.rotation.z = Math.sin(t * 1.5 + m.phase) * 0.055;
            break;
          case 'spin':
            mesh.rotation.x = t * 1.4 + m.phase;
            break;
          case 'flicker':
            mesh.scaling.y = 1 + 0.2 * Math.sin(t * 11 + m.phase) + 0.12 * Math.sin(t * 23 + m.phase * 2);
            break;
          case 'flap':
            mesh.rotation.x = Math.sin(t * 1.7 + m.phase) * 0.09 + Math.sin(t * 2.9 + m.phase * 3) * 0.035;
            break;
          case 'bubble': {
            const u = (t * 0.45 + m.phase * 0.37) % 1;
            mesh.position.y = m.y + u * m.size;
            mesh.scaling.setAll(Math.min(1, Math.sin(Math.PI * u) * 2.5));
            break;
          }
          case 'swim': {
            const a = t * 0.55 + m.phase;
            mesh.position.x = m.x + Math.sin(a) * m.size;
            mesh.rotation.y = Math.cos(a) >= 0 ? 0 : Math.PI;
            break;
          }
          case 'pulse':
            mesh.visibility = 0.55 + 0.3 * Math.sin(t * 2.6 + m.phase) + 0.15 * Math.sin(t * 7.3 + m.phase * 2);
            break;
          case 'rattle': {
            const k = Math.max(0, Math.sin(t * 1.9 + m.phase)) ** 6;
            mesh.position.y = m.y + k * Math.abs(Math.sin(t * 26)) * 0.09;
            mesh.rotation.z = k * Math.sin(t * 19) * 0.06;
            break;
          }
          case 'flutter':
            mesh.rotation.x = -Math.abs(Math.sin(t * 2.3 + m.phase) * Math.sin(t * 0.9 + m.phase)) * 0.45;
            break;
          case 'steam':
            mesh.rotation.z = Math.sin(t * 0.8 + m.phase) * 0.09;
            mesh.scaling.y = (1.25 + 0.12 * Math.sin(t * 1.3 + m.phase * 2)) * m.size;
            break;
        }
      }
    }
  }

  /** Tremblement de caméra (s'additionne, plafonné). */
  shake(amount: number): void {
    this.shakeAmt = Math.min(0.9, this.shakeAmt + amount);
  }

  /** Deux héros : en portrait, on recule un peu et on cadre plus à gauche (Iris est derrière). */
  duo = false;
  /** Très grand boss : recul en plus en portrait (demi-largeur visible, m), adouci. */
  wide = 0;
  private widen = 0;

  /** Téléphone : les places libres de l'écran (ui/tel.ts, pixels CSS) ; null : cadrage habituel. */
  places: { x0: number; y0: number; x1: number; y1: number }[] | null = null;
  /** La place retenue (null : cadrage habituel). */
  place: { x0: number; y0: number; x1: number; y1: number } | null = null;
  /**
   * À trois, sur téléphone : les héros à garder entiers à l'écran (position au sol, demi-largeur),
   * arrivée d'un saut comprise. null : cadrage habituel.
   */
  equipe: { x: number; z: number; r: number; h?: number }[] | null = null;
  /** À trois sur ordinateur : la place laissée libre par le panneau et le bloc ; null sinon. */
  bureau: { x0: number; y0: number; x1: number; y1: number }[] | null = null;
  /** Écart lissé entre la caméra et Gaspard (à trois : pas de retard quand il marche). */
  private ecart: number | null = null;

  /**
   * Le recul le plus court (au moins `dist`) pour que tous les héros tiennent, des pieds à la
   * tête, dans la place `p`, et le point visé le plus proche du cadrage habituel. Calcul exact de
   * la perspective : ceux du devant sont plus larges et plus bas à l'écran.
   */
  private tenir(p: { x0: number; y0: number; x1: number; y1: number }, W: number, H: number, dist: number, camX: number, lookY: number, pente = 0.3, base = 0.4) {
    const t = Math.tan(this.camera.fov / 2);
    const K = t * this.scene.getEngine().getAspectRatio(this.camera);
    const nx0 = (2 * (p.x0 + 4)) / W - 1;
    const nx1 = (2 * (p.x1 - 4)) / W - 1;
    const ny1 = 1 - (2 * (p.y0 + 2)) / H;
    const ny0 = 1 - (2 * (p.y1 - 2)) / H;
    const essai = (d: number) => {
      const c = base + pente * d;
      const a = Math.atan(c / d);
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      let yMin = -Infinity;
      let yMax = Infinity;
      for (const h of this.equipe!) {
        for (const y of [0, h.h ?? 2.05]) {
          const A = (y - c) * cos + (h.z + d) * sin;
          const B = (h.z + d) * cos - (y - c) * sin;
          yMin = Math.max(yMin, (A - ny1 * t * B) / (cos + ny1 * t * sin));
          yMax = Math.min(yMax, (A - ny0 * t * B) / (cos + ny0 * t * sin));
        }
      }
      const vise = yMin <= yMax ? Math.min(yMax, Math.max(yMin, lookY)) : (yMin + yMax) / 2;
      let xMin = -Infinity;
      let xMax = Infinity;
      for (const h of this.equipe!) {
        const prof = (h.z + d) * cos + c * sin + vise * sin - 1.2 * sin;
        xMin = Math.max(xMin, h.x + h.r - nx1 * K * prof);
        xMax = Math.min(xMax, h.x - h.r - nx0 * K * prof);
      }
      return {
        ok: yMin <= yMax && xMin <= xMax,
        dist: d,
        camX: xMin <= xMax ? Math.min(xMax, Math.max(xMin, camX)) : (xMin + xMax) / 2,
        lookY: vise,
      };
    };
    let lo = dist;
    let r = essai(lo);
    if (r.ok) return r;
    let hi = 34;
    if (!essai(hi).ok) return essai(hi);
    for (let i = 0; i < 10; i++) {
      const m = (lo + hi) / 2;
      r = essai(m);
      if (r.ok) hi = m;
      else lo = m;
    }
    return essai(hi);
  }

  /** Un caïd est là (bord droit par rapport au héros, sommet) : la vue s'ouvre pour le montrer en entier. */
  boss: { droite: number; sommet: number } | null = null;
  /** Recul de la caméra (lissé sur téléphone). */
  private dist = 12;

  /**
   * Téléphone : l'action (les héros et ce qu'ils frappent) au centre de la place libre, aussi
   * grande que possible. Décalage de la caméra sans la tourner : la perspective ne change pas.
   */
  private cadrer(k: number, targetX: number, dt: number): { dist: number; camX: number; lookY: number } | null {
    const avant = this.place;
    this.place = null;
    if (!this.places) return null;
    const canvas = this.scene.getEngine().getRenderingCanvas()!;
    const W = canvas.clientWidth;
    const H = canvas.clientHeight;
    const t = Math.tan(this.camera.fov / 2);
    const aspect = this.scene.getEngine().getAspectRatio(this.camera);
    // L'action, en unités du monde autour du héros : gauche, droite, sol, sommet.
    const g = this.duo ? (this.equipe ? -2.5 : -2.8) : -1.2;
    const d = this.boss?.droite ?? 3.2;
    const bas = -0.35;
    const sommet = this.boss?.sommet ?? 2.6;
    let dist = Infinity;
    for (const p of this.places) {
      const besoin = Math.max((d - g) / 2 / (t * aspect * ((p.x1 - p.x0) / W)), (sommet - bas) / 2 / (t * ((p.y1 - p.y0) / H)));
      if (besoin < dist) {
        dist = besoin;
        this.place = p;
      }
    }
    let p: { x0: number; y0: number; x1: number; y1: number } = this.place!;
    dist = Math.min(30, Math.max(7.5, dist));
    let u = (p.x0 + p.x1) / W - 1;
    let v = 1 - (p.y0 + p.y1) / H;
    if (this.equipe) {
      // À trois : la place qui demande le moins de recul (celle d'avant garde l'avantage).
      let choix: ReturnType<Stage['tenir']> | null = null;
      let note = Infinity;
      for (const q of this.places) {
        const qu = (q.x0 + q.x1) / W - 1;
        const qv = 1 - (q.y0 + q.y1) / H;
        const r = this.tenir(q, W, H, dist, targetX + (g + d) / 2 - qu * t * aspect * dist, (bas + sommet) / 2 - qv * t * dist * 1.04);
        const n = (r.ok ? r.dist : 100 + r.dist) * (avant && avant.x0 === q.x0 && avant.y1 === q.y1 ? 0.92 : 1);
        if (n < note) {
          note = n;
          choix = r;
          p = q;
        }
      }
      this.place = p;
      // Recul vite pris, rendu lentement : pas de pompage quand Noé va et vient.
      const vite = 1 - Math.exp(-dt * (choix!.dist > this.dist ? 10 : 1.2));
      this.dist += (choix!.dist - this.dist) * (k === 1 ? 1 : vite);
      const ecart = choix!.camX - targetX;
      if (this.ecart === null || k === 1) this.ecart = ecart;
      else this.ecart += (ecart - this.ecart) * (1 - Math.exp(-dt * 7));
      return { dist: this.dist, camX: targetX + this.ecart, lookY: choix!.lookY };
    }
    this.ecart = null;
    u = (p.x0 + p.x1) / W - 1;
    v = 1 - (p.y0 + p.y1) / H;
    this.dist += (dist - this.dist) * k;
    return {
      dist: this.dist,
      camX: targetX + (g + d) / 2 - u * t * aspect * this.dist,
      lookY: (bas + sommet) / 2 - v * t * this.dist * 1.04,
    };
  }

  /**
   * Ordinateur, à trois : le cadrage habituel tant que les héros (et le caïd) tiennent à côté du
   * panneau et du bloc ; sinon le plus petit décalage, puis recul, qui les y fait tenir. La caméra
   * garde sa pente (au repos, exactement la position habituelle).
   */
  private cadrerBureau(k: number, targetX: number, dt: number, dist: number, lead: number, lookY: number): { dist: number; camX: number; lookY: number } | null {
    if (!this.bureau || !this.equipe) return null;
    const canvas = this.scene.getEngine().getRenderingCanvas()!;
    let choix: ReturnType<Stage['tenir']> | null = null;
    let note = Infinity;
    for (const q of this.bureau) {
      const r = this.tenir(q, canvas.clientWidth, canvas.clientHeight, dist, targetX + lead, lookY, 0.29, 0);
      // À recul égal, la place qui déplace le moins la caméra.
      const n = (r.ok ? r.dist : 100 + r.dist) + Math.abs(r.camX - targetX - lead) * 0.3;
      if (n < note) {
        note = n;
        choix = r;
      }
    }
    if (this.ecart === null) {
      this.ecart = this.camX - targetX;
      this.dist = dist;
    }
    this.dist += (choix!.dist - this.dist) * (k === 1 ? 1 : 1 - Math.exp(-dt * (choix!.dist > this.dist ? 10 : 1.2)));
    this.ecart += (choix!.camX - targetX - this.ecart) * (k === 1 ? 1 : 1 - Math.exp(-dt * 7));
    return { dist: this.dist, camX: targetX + this.ecart, lookY: choix!.lookY };
  }

  /** Suit la cible et recycle les segments de couloir passés derrière la caméra. */
  update(dt: number, targetX: number, snap = false, hud: 'none' | 'closed' | 'open' = 'none'): void {
    // Cadrage adapté au format : en portrait, on recule pour garder une largeur
    // de couloir lisible. Titre et tiroir ouvert : l'action reste en haut de
    // l'écran (le bas est pris par l'interface). En jeu tiroir fermé : elle
    // descend sous le HUD, au milieu de l'écran.
    const aspect = this.scene.getEngine().getAspectRatio(this.camera);
    const portrait = aspect < 1;
    const halfW = Math.tan(this.camera.fov / 2) * aspect;
    const dist = Math.min(22, Math.max(10.5, (portrait ? (this.duo ? 3.75 : 3.3) + this.widen : 6.5) / halfW));
    // Téléphone en paysage, panneau ouvert à droite : l'action se décale à gauche.
    const short = !portrait && this.scene.getEngine().getRenderingCanvas()!.clientHeight <= 520;
    const k = snap ? 1 : 1 - Math.exp(-dt * 3);
    this.widen += (this.wide - this.widen) * k;
    const lead = portrait ? (hud === 'none' ? 1.5 : 1.9) - (this.duo ? 1.05 : 0) : short && hud === 'open' ? 4.4 : 2.8;
    // Paysage bas : un peu plus haut à l'écran, au-dessus des capacités.
    const lookY = portrait ? (hud === 'closed' ? 0.9 : -1.6) : short ? 0.7 : 1.2;
    const tel = this.cadrer(k, targetX, dt);
    const bureau = tel ? null : this.cadrerBureau(k, targetX, dt, dist, lead, lookY);
    this.lead += (lead - this.lead) * k;
    this.lookY += ((tel?.lookY ?? bureau?.lookY ?? lookY) - this.lookY) * k;
    // À trois, l'écart à Gaspard est déjà lissé : suivre sans retard.
    this.camX += ((tel?.camX ?? bureau?.camX ?? targetX + this.lead) - this.camX) * (this.ecart === null ? k : 1);
    const recul = tel?.dist ?? bureau?.dist ?? dist;
    if (!tel && !bureau) {
      this.dist = dist;
      this.ecart = null;
    }
    // Loin derrière (petite place), la brume recule d'autant : l'action ne s'assombrit pas.
    this.scene.fogStart = tel || (bureau && recul > dist + 0.5) ? Math.max(19, recul + 5) : 19;
    this.scene.fogEnd = this.scene.fogStart + 29;
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.8);
    const sh = this.shakeAmt * this.shakeAmt * this.reglages.secousses;
    const ox = (Math.random() - 0.5) * sh;
    const oy = (Math.random() - 0.5) * sh;
    this.camera.position.set(this.camX + ox, (tel ? this.lookY + 0.4 + recul * 0.3 : bureau ? this.lookY + recul * 0.29 : 1.2 + dist * 0.29) + oy, -recul);
    this.camera.setTarget(new Vector3(this.camX + ox, this.lookY + oy, 0));

    this.time += dt;
    // La vapeur monte même en qualité basse : ce n'est qu'un décalage de texture.
    this.vapeur?.animer(this.time);
    if (!this.low) this.animate();

    for (const seg of this.segments) {
      if (seg.position.x + SEG_LEN < this.camX - 14) {
        seg.position.x += SEG_COUNT * SEG_LEN;
        this.freeze(seg);
      }
    }
  }
}
