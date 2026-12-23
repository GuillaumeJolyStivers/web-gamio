// Chaîne de rendu : le jeu (et l'aperçu du Vestiaire) est dessiné dans un tampon,
// multi-échantillonné au besoin, puis recopié à l'écran à travers les seules passes
// demandées. Sans réglage qui l'exige, rien de tout cela n'existe (rendu direct).

import type { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import { RenderTargetTexture } from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import { EffectRenderer, EffectWrapper } from '@babylonjs/core/Materials/effectRenderer';
import type { RenderTargetWrapper } from '@babylonjs/core/Engines/renderTargetWrapper';
import type { InternalTexture } from '@babylonjs/core/Materials/Textures/internalTexture';
import { COPIE, FINITION, FXAA, HALO_EXTRAIT, HALO_FLOU, SOMMET } from './graphics-shaders';

export interface Passes {
  samples: number;
  fxaa: boolean;
  halo: boolean;
  nettete: boolean;
  etalonnage: boolean;
}

interface Passe {
  effet: EffectWrapper;
  /** Valeurs de l'image en cours. */
  image: InternalTexture | null;
  lueur: InternalTexture | null;
  tx: number;
  ty: number;
}

export class Chaine {
  private dessin: EffectRenderer;
  private passes = new Map<string, Passe>();
  private scene3d: RenderTargetTexture | null = null;
  private lisse: RenderTargetWrapper | null = null;
  private haloA: RenderTargetWrapper | null = null;
  private haloB: RenderTargetWrapper | null = null;
  private taille = '';

  constructor(
    private engine: Engine,
    private scene: Scene,
  ) {
    this.dessin = new EffectRenderer(engine);
  }

  private passe(nom: string, source: string, defines: string[] = []): Passe {
    const cle = `${nom}:${defines.join()}`;
    let p = this.passes.get(cle);
    if (p) return p;
    const effet = new EffectWrapper({
      engine: this.engine,
      name: `gfx-${cle}`,
      vertexShader: SOMMET,
      fragmentShader: source,
      attributeNames: ['position'],
      uniformNames: ['texel'],
      samplerNames: ['image', 'lueur'],
      defines: defines.map((d) => `#define ${d}`).join('\n'),
    });
    const neuve: Passe = { effet, image: null, lueur: null, tx: 0, ty: 0 };
    effet.onApplyObservable.add(() => {
      const e = effet.effect;
      e._bindTexture('image', neuve.image);
      if (neuve.lueur) e._bindTexture('lueur', neuve.lueur);
      e.setFloat2('texel', neuve.tx, neuve.ty);
    });
    this.passes.set(cle, neuve);
    return neuve;
  }

  private cible(w: number, h: number): RenderTargetWrapper {
    return this.engine.createRenderTargetTexture({ width: w, height: h }, { generateMipMaps: false, generateDepthBuffer: false, samplingMode: 2 });
  }

  private liberer(): void {
    this.scene3d?.dispose();
    this.lisse?.dispose();
    this.haloA?.dispose();
    this.haloB?.dispose();
    this.scene3d = this.lisse = this.haloA = this.haloB = null;
    this.taille = '';
  }

  /** (Re)crée les tampons quand la taille ou les passes changent. */
  private preparer(p: Passes): void {
    const w = this.engine.getRenderWidth(true);
    const h = this.engine.getRenderHeight(true);
    const cle = `${w}x${h}:${p.samples}:${p.fxaa && (p.halo || p.nettete || p.etalonnage)}:${p.halo}`;
    if (cle === this.taille) return;
    this.liberer();
    this.taille = cle;
    this.scene3d = new RenderTargetTexture('gfx-scene', { width: w, height: h }, this.scene, { generateMipMaps: false, samplingMode: 2 });
    this.scene3d.wrapU = this.scene3d.wrapV = 0;
    if (p.samples > 1) this.scene3d.samples = p.samples;
    if (p.fxaa && (p.halo || p.nettete || p.etalonnage)) this.lisse = this.cible(w, h);
    if (p.halo) {
      this.haloA = this.cible(Math.max(1, w >> 2), Math.max(1, h >> 2));
      this.haloB = this.cible(Math.max(1, w >> 2), Math.max(1, h >> 2));
    }
  }

  /** Passes nécessaires, compilées : tant que non, on reste en rendu direct. */
  private liste(p: Passes): { fxaa: Passe | null; fin: Passe; extrait: Passe | null; flou: Passe[] } | null {
    const fin: string[] = [];
    if (p.halo) fin.push('HALO');
    if (p.nettete) fin.push('NETTETE');
    if (p.etalonnage) fin.push('ETALONNAGE');
    const fxaa = p.fxaa ? this.passe('fxaa', FXAA) : null;
    const l = {
      fxaa,
      fin: fin.length || !fxaa ? this.passe(fin.length ? 'fin' : 'copie', fin.length ? FINITION : COPIE, fin) : fxaa,
      extrait: p.halo ? this.passe('extrait', HALO_EXTRAIT) : null,
      flou: p.halo ? [this.passe('flouH', HALO_FLOU, ['HORIZONTAL']), this.passe('flouV', HALO_FLOU)] : [],
    };
    const prets = [l.fxaa, l.fin, l.extrait, ...l.flou].every((x) => !x || x.effet.isReady());
    return prets ? l : null;
  }

  /** `tracer` dessine les scènes ; leurs caméras visent le tampon le temps de l'appel. */
  dessiner(p: Passes, tracer: () => void): void {
    const l = this.liste(p);
    if (!l) {
      tracer();
      return;
    }
    this.preparer(p);
    const engine = this.engine;
    const scene3d = this.scene3d!;
    const rt = scene3d.renderTarget!;
    const cameras = engine.scenes.map((s) => s.activeCamera).filter((c) => !!c);
    for (const c of cameras) c.outputRenderTarget = scene3d;
    // L'aperçu du Vestiaire efface l'écran avant de rendre sa scène : déjà dans le tampon.
    engine.bindFramebuffer(rt);
    try {
      tracer();
    } finally {
      for (const c of cameras) c.outputRenderTarget = null;
    }
    engine.restoreDefaultFramebuffer();

    const w = rt.width;
    const h = rt.height;
    let image = scene3d.getInternalTexture()!;
    const passer = (x: Passe, source: InternalTexture, vers: RenderTargetWrapper | null, tw: number, th: number, lueur: InternalTexture | null = null) => {
      x.image = source;
      x.lueur = lueur;
      x.tx = 1 / tw;
      x.ty = 1 / th;
      this.dessin.render(x.effet, vers);
    };
    let lueur: InternalTexture | null = null;
    if (l.extrait) {
      const a = this.haloA!;
      const b = this.haloB!;
      passer(l.extrait, image, a, w, h);
      passer(l.flou[0], a.texture!, b, a.width, a.height);
      passer(l.flou[1], b.texture!, a, a.width, a.height);
      lueur = a.texture;
    }
    if (l.fxaa && l.fxaa !== l.fin) {
      passer(l.fxaa, image, this.lisse!, w, h);
      image = this.lisse!.texture!;
    }
    engine.restoreDefaultFramebuffer();
    passer(l.fin, image, null, w, h, lueur);
    engine.wipeCaches(true);
  }

  /** Libère les tampons (retour au rendu direct, contexte perdu). */
  vider(): void {
    this.liberer();
  }
}
