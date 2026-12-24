// Aperçu de Gaspard pour le Vestiaire : une SECONDE SCÈNE sur le même moteur (un
// seul contexte WebGL), avec son propre Gaspard, dessinée dans le rectangle d'un
// élément DOM du canvas du jeu. La scène du jeu n'est pas touchée (ni caméra, ni
// masques de calque), et le décor, le brouillard et les ennemis n'y entrent pas.

import type { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { Viewport } from '@babylonjs/core/Maths/math.viewport';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Hero, type HeroAction, type HeroLook } from './hero';
import { Iris } from './iris';
import type { IrisAction } from './iris-poses';
import type { IrisLook } from './iris-wardrobe';
import { Noe, type NoeLook } from './noe';
import type { NoeScene } from './noe-scenes';

/** Ce que l'aperçu demande à un héros ; `Hero` et `Iris` le remplissent tels quels. */
export interface HeroVisuel {
  readonly root: TransformNode;
  combat: number;
  readonly busy: boolean;
  setLook(look: HeroLook | IrisLook | NoeLook): void;
  play(a: HeroAction | IrisAction | NoeScene): void;
  stop(): void;
  update(dt: number): void;
  anchor(part: 'head' | 'torso' | 'knife'): Vector3;
}

export type ApercuZone = 'corps' | 'tete' | 'buste' | 'lame';

/** Hauteur et largeur à montrer (unités du monde) et hauteur de la caméra. */
const FRAMES: Record<ApercuZone, { h: number; w: number; lift: number }> = {
  corps: { h: 3.25, w: 2.5, lift: 0.45 },
  tete: { h: 1.2, w: 1.05, lift: 0.1 },
  buste: { h: 1.6, w: 1.45, lift: 0.15 },
  lame: { h: 2.2, w: 1.8, lift: 0.3 },
};

/** Angle par défaut : de trois quarts, face à la caméra. */
export const APERCU_ANGLE = 0.95;

export interface ApercuOptions {
  /** Élément DOM (transparent) qui réserve la place de l'aperçu au-dessus du canvas. */
  element: HTMLElement;
  /** Couleur du fond (#rrggbb). */
  fond?: string;
  /** Efface tout le canvas avec le fond (le jeu n'est alors pas dessiné derrière). */
  pleinEcran?: boolean;
  /** Héros montré (Gaspard par défaut). Pour en changer : recréer l'aperçu. */
  heros?: 'gaspard' | 'iris' | 'noe';
}

export class HeroPreview {
  readonly hero: HeroVisuel;
  private scene: Scene;
  private camera: FreeCamera;
  private zone: ApercuZone = 'corps';
  private angle = APERCU_ANGLE;
  private zoom = 1;
  private target = new Vector3(0, 1.35, 0);
  private dist = 0;
  private lift = 0.45;
  private bg: Color4;
  private off: (() => void)[] = [];

  constructor(
    private engine: Engine,
    private opts: ApercuOptions,
  ) {
    this.scene = new Scene(engine);
    this.scene.autoClear = false;
    this.scene.autoClearDepthAndStencil = false;
    this.scene.skipPointerMovePicking = true;
    this.scene.ambientColor = new Color3(0.25, 0.2, 0.18);
    this.bg = Color4.FromHexString((opts.fond ?? '#2a1d17') + 'ff');

    this.camera = new FreeCamera('apercuCam', new Vector3(0, 1.8, -8), this.scene);
    this.camera.fov = 0.5;
    this.camera.minZ = 0.2;
    this.camera.inputs.clear();

    // Mêmes lumières que le jeu (stage.ts) : les couleurs choisies sont fidèles.
    const hemi = new HemisphericLight('hemi', new Vector3(0.2, 1, -0.3), this.scene);
    hemi.diffuse = new Color3(1, 0.93, 0.82);
    hemi.groundColor = new Color3(0.32, 0.24, 0.22);
    hemi.intensity = 0.72;
    const sun = new DirectionalLight('key', new Vector3(0.4, -1, 0.55), this.scene);
    sun.diffuse = new Color3(1, 0.86, 0.68);
    sun.intensity = 0.62;
    const rim = new DirectionalLight('rim', new Vector3(-0.75, -0.12, -0.65), this.scene);
    rim.diffuse = new Color3(0.55, 0.7, 1);
    rim.specular = new Color3(0.3, 0.35, 0.5);
    rim.intensity = 0.55;

    if (opts.heros === 'noe') {
      const noe = new Noe(this.scene);
      noe.manies = false;
      this.hero = noe as unknown as HeroVisuel;
    } else this.hero = (opts.heros === 'iris' ? new Iris(this.scene) : new Hero(this.scene)) as unknown as HeroVisuel;
  }

  setLook(look: HeroLook | IrisLook | NoeLook): void {
    this.hero.setLook(look);
  }

  /** Joue une action (attitude ou coup) ; les victoires restent figées. */
  play(a: HeroAction | IrisAction | NoeScene): void {
    this.hero.stop();
    this.hero.combat = 0;
    this.hero.play(a);
  }

  focus(zone: ApercuZone): void {
    this.zone = zone;
    this.zoom = 1;
  }

  rotate(delta: number): void {
    this.angle += delta;
  }

  setAngle(angle: number): void {
    this.angle = angle;
  }

  /** `factor` > 1 rapproche. */
  zoomBy(factor: number): void {
    this.zoom = Math.min(2.2, Math.max(0.6, this.zoom * factor));
  }

  /** Glisser pour tourner, molette ou deux doigts pour zoomer. */
  attach(el: HTMLElement = this.opts.element): void {
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const listen = <K extends keyof HTMLElementEventMap>(type: K, fn: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(type, fn, o);
      this.off.push(() => el.removeEventListener(type, fn, o));
    };
    el.style.touchAction = 'none';
    listen('pointerdown', (e) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      pinch = 0;
    });
    listen('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (pts.size === 1) this.rotate(-(e.clientX - p.x) * 0.012);
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch > 0 && d > 0) this.zoomBy(d / pinch);
        pinch = d;
      }
    });
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      pinch = 0;
    };
    listen('pointerup', up);
    listen('pointercancel', up);
    listen('wheel', (e) => {
      e.preventDefault();
      this.zoomBy(Math.exp(-e.deltaY * 0.0012));
    }, { passive: false });
  }

  /** À appeler à chaque image, APRÈS `scene.render()` du jeu s'il est dessiné. */
  render(dt: number): void {
    const canvas = this.engine.getRenderingCanvas()!;
    const c = canvas.getBoundingClientRect();
    const r = this.opts.element.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || c.width < 2) return;
    // Rectangle en fractions du canvas, origine en bas à gauche (convention WebGL).
    const vp = new Viewport((r.left - c.left) / c.width, (c.bottom - r.bottom) / c.height, r.width / c.width, r.height / c.height);
    this.camera.viewport = vp;

    this.hero.root.rotation.y = this.angle;
    this.hero.update(dt);

    // Cadrage : la zone demandée tient en hauteur ET en largeur.
    const f = FRAMES[this.zone];
    // Iris est plus petite d'environ 0,2.
    const goal = new Vector3(0, this.opts.heros === 'iris' ? 1.3 : this.opts.heros === 'noe' ? 1.25 : 1.4, 0);
    if (this.zone === 'tete') goal.copyFrom(this.hero.anchor('head'));
    else if (this.zone === 'buste') goal.copyFrom(this.hero.anchor('torso'));
    else if (this.zone === 'lame') goal.copyFrom(this.hero.anchor('knife'));
    const half = Math.tan(this.camera.fov / 2);
    const dist = Math.max(f.h / 2 / half, f.w / 2 / (half * (r.width / r.height))) / this.zoom;
    const k = this.dist ? 1 - Math.exp(-dt * 9) : 1;
    Vector3.LerpToRef(this.target, goal, k, this.target);
    this.dist += (dist - this.dist) * k;
    this.lift += (f.lift - this.lift) * k;
    this.camera.position.set(this.target.x, this.target.y + this.lift, this.target.z - this.dist);
    this.camera.setTarget(this.target);

    const w = this.engine.getRenderWidth();
    const h = this.engine.getRenderHeight();
    if (this.opts.pleinEcran) this.engine.clear(this.bg, true, true, true);
    else {
      this.engine.enableScissor(Math.round(vp.x * w), Math.round(vp.y * h), Math.round(vp.width * w), Math.round(vp.height * h));
      this.engine.clear(this.bg, true, true, true);
      this.engine.disableScissor();
    }
    this.scene.render();
  }

  dispose(): void {
    for (const f of this.off) f();
    this.off = [];
    this.scene.dispose();
  }
}
