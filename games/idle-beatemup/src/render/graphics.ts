// Réglages graphiques et leur application. Étend la qualité automatique (quality.ts) :
// préréglages, réglages fins (« Personnalisé »), confort (secousses, limite d'images,
// compteur). Un préréglage est rendu comme avant, sans passe supplémentaire, dès que
// l'anticrénelage du canevas suffit.

import type { Engine } from '@babylonjs/core/Engines/engine';
import type { Scene } from '@babylonjs/core/scene';
import { Quality } from './quality';
import {
  CONFORT_DEFAUT, ECHELLE_MAX, detailBas, lire, type Confort, type Lissage, type QualityMode, type Reglages,
} from './graphics-reglages';
import { Chaine, type Passes } from './graphics-chaine';
import { OmbresPortees } from './graphics-ombres';
import { OMBRES } from './shadow';
import type { Stage } from './stage';
import { PanneauGraphismes } from '../ui/graphics-panel';
import { CompteurImages } from '../ui/fps';

/** Au-delà de la résolution de l'écran, on ne dépasse pas l'équivalent d'un écran 4K. */
const PIXELS_MAX = 3840 * 2160;

export interface Branchements {
  engine: Engine;
  scene: Scene;
  stage: Stage;
  combat: { setLowDetail: (low: boolean) => void };
  blip: (pitch?: number) => void;
}

export class Graphics extends Quality {
  /** Réglages fins de « Personnalisé » (conservés seulement dans ce mode). */
  private fins: Reglages | null;
  confort: Confort;
  private b!: Branchements;
  private chaine!: Chaine;
  private ombres: OmbresPortees | null = null;
  private panneau: PanneauGraphismes | null = null;
  private compteur!: CompteurImages;
  /** Échantillons fournis par le canevas lui-même (choisi à la création du moteur). */
  private natif = 0;
  private bas = false;
  private derniere = performance.now();
  private echeance = 0;
  private apres: () => void = () => {};

  constructor() {
    super();
    const d = lire();
    this.fins = d.reglages;
    this.confort = d.confort;
    this.cible = d.confort.limite || 60;
  }

  protected override extra(): object {
    return { ...(this.mode === 'perso' ? { reglages: this.fins } : {}), confort: this.confort };
  }

  /** Option `antialias` du moteur : comme avant, sauf si la chaîne s'en charge. */
  get antialiasCanevas(): boolean {
    if (this.mode === 'ultra') return false;
    if (this.mode === 'perso') {
      const r = this.fins!;
      return r.aa === 'msaa4' && !r.halo && !r.nettete && !r.etalonnage;
    }
    return !this.low;
  }

  override get low(): boolean {
    return detailBas({ mode: this.mode, step: this.step, reglages: this.fins, confort: this.confort });
  }

  private get dpr(): number {
    return window.devicePixelRatio || 1;
  }

  override get ratio(): number {
    const dpr = this.dpr;
    let r: number;
    if (this.mode === 'perso') r = dpr * this.fins!.echelle;
    // Ultra : au moins la résolution de l'écran, suréchantillonnée s'il est peu dense.
    else if (this.mode === 'ultra') r = Math.min(Math.max(dpr, 1) * 1.5, Math.max(2, dpr));
    else r = super.ratio;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    if (r > dpr) r = Math.min(r, Math.max(dpr, Math.sqrt(PIXELS_MAX / (w * h))));
    const max = this.b?.engine.getCaps().maxTextureSize ?? 4096;
    return Math.min(r, max / Math.max(w, h));
  }

  /** Plus grand nombre d'échantillons accepté par la carte graphique. */
  get msaaMax(): number {
    return this.b.engine.getCaps().maxMSAASamples || 1;
  }

  get anisoMax(): number {
    return this.b.engine.getCaps().maxAnisotropy || 1;
  }

  /** Les réglages fins tels qu'ils sont réellement appliqués, quel que soit le mode. */
  get effectifs(): Reglages {
    if (this.mode === 'perso') return { ...this.fins! };
    const low = this.low;
    const natif: Lissage = this.natif >= 8 ? 'msaa8' : this.natif >= 4 ? 'msaa4' : this.natif >= 2 ? 'msaa2' : 'aucun';
    const r: Reglages = {
      aa: natif,
      echelle: this.ratio / this.dpr,
      ombres: 'douces',
      halo: false,
      nettete: false,
      etalonnage: false,
      vignette: !low,
      vapeur: true,
      detail: low ? 'bas' : 'haut',
      aniso: low ? 1 : 8,
    };
    if (this.mode === 'ultra') {
      const n = Math.min(8, this.msaaMax);
      Object.assign(r, { aa: n >= 8 ? 'msaa8' : n >= 4 ? 'msaa4' : n >= 2 ? 'msaa2' : 'fxaa', ombres: 'portees', halo: true });
    } else if ((this.mode === 'haute' || this.mode === 'moyenne') && this.natif < 4) r.aa = 'msaa4';
    return r;
  }

  private passes(r: Reglages): Passes | null {
    const voulu = r.aa.startsWith('msaa') ? Math.min(Number(r.aa.slice(4)), this.msaaMax) : 0;
    const fxaa = r.aa === 'fxaa';
    const effets = r.halo || r.nettete || r.etalonnage;
    // Auto et Basse ne paient jamais de passe : ils prennent ce que donne le canevas.
    if (this.mode === 'auto' || this.mode === 'basse') return null;
    if (!fxaa && !effets && voulu === this.natif) return null;
    return { samples: voulu, fxaa, halo: r.halo, nettete: r.nettete, etalonnage: r.etalonnage };
  }

  /** Branche les réglages sur le jeu et les applique. */
  brancher(b: Branchements): void {
    this.b = b;
    const gl = b.engine._gl;
    this.natif = gl.getParameter(gl.SAMPLES) as number;
    this.chaine = new Chaine(b.engine, b.scene);
    this.compteur = new CompteurImages(b.engine, b.scene);
    this.panneau = new PanneauGraphismes(this, b.blip);
    this.listen(() => this.appliquer());
    window.addEventListener('resize', () => {
      this.appliquer();
      this.reset();
    });
    document.addEventListener('fullscreenchange', () => this.panneau?.sync());
    b.engine.onContextRestoredObservable.add(() => {
      this.chaine.vider();
      this.ombres?.dispose();
      this.ombres = null;
      this.appliquer();
    });
    this.appliquer();
  }

  appliquer(): void {
    const { engine, scene, stage, combat } = this.b;
    engine.setHardwareScalingLevel(1 / this.ratio);
    engine.resize();
    const r = this.effectifs;
    const bas = r.detail === 'bas';
    if (bas !== this.bas) {
      this.bas = bas;
      stage.setLowDetail(bas);
      combat.setLowDetail(bas); // sabre et marée
    }
    Object.assign(stage.reglages, {
      vignette: r.vignette,
      vapeur: r.vapeur,
      aniso: Math.min(r.aniso, this.anisoMax),
      secousses: this.confort.secousses / 100,
    });
    stage.appliquerReglages();
    OMBRES.masquees = r.ombres === 'douces' ? null : scene;
    if (r.ombres === 'portees') this.ombres ??= new OmbresPortees(scene, stage.camera);
    else {
      this.ombres?.dispose();
      this.ombres = null;
    }
    if (!this.passes(r)) this.chaine.vider();
    this.compteur.mode(this.confort.compteur);
    this.panneau?.sync();
    this.apres();
  }

  /** Touche un réglage fin : on passe en « Personnalisé » sans changer le reste. */
  regler(patch: Partial<Reglages>): void {
    const r = { ...this.effectifs, ...patch };
    r.echelle = Math.min(ECHELLE_MAX, r.echelle);
    this.fins = r;
    this.setMode('perso');
  }

  override setMode(mode: QualityMode): void {
    if (mode !== 'perso') this.fins = null;
    else this.fins ??= this.effectifs;
    super.setMode(mode);
  }

  conforter(patch: Partial<Confort>): void {
    Object.assign(this.confort, patch);
    this.cible = this.confort.limite || 60;
    this.echeance = 0;
    if ('limite' in patch) this.reset();
    this.save();
    this.appliquer();
  }

  parDefaut(): void {
    Object.assign(this.confort, CONFORT_DEFAUT);
    this.cible = 60;
    this.setMode('auto');
  }

  /**
   * À appeler au début de chaque image du navigateur : durée écoulée depuis la
   * précédente image jouée, ou null si la limite d'images demande de passer son tour.
   */
  cadence(): number | null {
    const t = performance.now();
    const limite = this.confort.limite;
    if (limite) {
      const pas = 1000 / limite;
      // Tolérance : une image du navigateur arrivée un peu tôt compte à l'heure.
      if (t < this.echeance - 4) return null;
      this.echeance = t - this.echeance > pas ? t + pas : this.echeance + pas;
    }
    const dt = Math.max(0.001, (t - this.derniere) / 1000);
    this.derniere = t;
    return dt;
  }

  /** Dessine une image (scène du jeu ou aperçu du Vestiaire). */
  dessiner(tracer: () => void): void {
    this.compteur.debut();
    const p = this.passes(this.effectifs);
    if (p) this.chaine.dessiner(p, tracer);
    else tracer();
    this.compteur.fin();
  }
}
