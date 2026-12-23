// Effets de découpe de Noé : traînées de lame (couleur du manche), épluchures, rubans
// et dés selon le geste, étincelles du fusil, trace d'esquive, et l'aliment de
// « Tourner ». Aucun sang. TROIS appels de dessin au plus :
//   1. les morceaux : un seul cube en instances (mis à l'échelle en dé, copeau, ruban…) ;
//   2. les traînées et la trace d'esquive : un seul maillage transparent réécrit ;
//   3. l'aliment tenu pendant « Tourner » (visible seulement à ce moment).
//
//   const fx = new DecoupeFx(scene, noe, { bas });   // s'abonne aux impacts de Noé
//   fx.cible = centreDeLEnnemi;                      // ou null : au bout de la lame
//   fx.update(dt);                                   // après noe.update(dt)

import type { Scene } from '@babylonjs/core/scene';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder';
import { CreateIcoSphereVertexData } from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { MANCHES } from './noe-matiere';
import type { Lame } from './noe-lames';
import type { Noe, NoeAction } from './noe';

type Forme = 'de' | 'des' | 'copeau' | 'ruban' | 'batonnet' | 'tranche' | 'ecaille' | 'etincelle';

/** Taille (x, y, z) de chaque forme, et masse (les rubans planent). */
const FORMES: Record<Forme, [number, number, number, number]> = {
  de: [0.085, 0.085, 0.085, 1], des: [0.055, 0.055, 0.055, 1], copeau: [0.15, 0.014, 0.075, 0.45], ruban: [0.12, 0.012, 0.055, 0.25],
  batonnet: [0.19, 0.034, 0.034, 1], tranche: [0.14, 0.02, 0.11, 0.7], ecaille: [0.045, 0.008, 0.045, 0.35], etincelle: [0.11, 0.012, 0.012, 1.4],
};

const LEGUMES = ['#f2862b', '#f6c945', '#7cb83c', '#d8412f', '#f3ead2'];

/** Ce que chaque geste arrache : forme, nombre par impact, couleurs. */
const GERBES: Record<string, { forme: Forme; n: number; couleurs: string[] }> = {
  sifflets: { forme: 'tranche', n: 3, couleurs: ['#8fcf52', '#eef5d8'] },
  chiffonnade: { forme: 'ruban', n: 3, couleurs: ['#4e9e34', '#83c24a'] },
  mirepoix: { forme: 'de', n: 6, couleurs: ['#f2862b', '#f3ead2', '#7cb83c'] },
  paysanne: { forme: 'tranche', n: 3, couleurs: ['#f2862b', '#f6c945'] },
  batonnets: { forme: 'batonnet', n: 2, couleurs: ['#f2862b', '#f3ead2'] },
  jardiniere: { forme: 'des', n: 3, couleurs: LEGUMES },
  tourner: { forme: 'copeau', n: 4, couleurs: ['#efe2b8', '#b98ac0'] },
  canneler: { forme: 'copeau', n: 3, couleurs: ['#e8d24a', '#f7f0c8'] },
  habiller: { forme: 'ecaille', n: 8, couleurs: ['#cfe2ea', '#f4fbff'] },
  peler: { forme: 'ruban', n: 2, couleurs: ['#f2862b', '#f6a94a'] },
  saut: { forme: 'de', n: 3, couleurs: LEGUMES },
  riposte: { forme: 'tranche', n: 3, couleurs: LEGUMES },
  ultime: { forme: 'des', n: 3, couleurs: LEGUMES },
};

interface Morceau {
  p: Vector3;
  v: Vector3;
  r: Vector3;
  w: Vector3;
  s: [number, number, number];
  masse: number;
  vie: number;
  duree: number;
}

interface Echantillon {
  base: Vector3;
  pointe: Vector3;
  t: number;
  lame: Lame;
}

const couleurDe = (l: Lame): Color3 =>
  Color3.FromHexString(l === 'eminceur' ? MANCHES.eminceur : l === 'filet' ? MANCHES.filet : l === 'pain' ? MANCHES.pain : l === 'desosseur' || l === 'huitres' ? MANCHES.desosseur : l === 'fusil' || l === 'ciseaux' ? '#c8d4e0' : MANCHES.petit);

const TRACES = 6;

export class DecoupeFx {
  /** Point visé par les gestes (monde) ; null : le bout de la lame. */
  cible: Vector3 | null = null;
  private max: number;
  private pas: number;
  private morceaux: (Morceau | null)[];
  private libre = 0;
  private cube: Mesh;
  private matrices: Float32Array;
  private couleurs: Float32Array;
  private traine: Mesh;
  private pos: Float32Array;
  private col: Float32Array;
  private samples: Record<'R' | 'L', Echantillon[]> = { R: [], L: [] };
  private traces: { a: Vector3; b: Vector3; t: number }[] = [];
  private aliment: Mesh;
  private quart = 0;
  private quartVise = 0;
  private t = 0;
  private avantAction: NoeAction | null = null;
  private avant = new Vector3();
  private matMorceaux: StandardMaterial;
  private matTraine: StandardMaterial;
  private matAliment: StandardMaterial;
  private abonne: (a: NoeAction, i: number, n: number) => void;

  constructor(scene: Scene, private noe: Noe, o: { bas?: boolean } = {}) {
    this.max = o.bas ? 48 : 140;
    this.pas = o.bas ? 6 : 10;
    this.morceaux = Array.from({ length: this.max }, () => null);

    this.matMorceaux = new StandardMaterial('decoupeMorceaux', scene);
    this.matMorceaux.emissiveColor = new Color3(0.22, 0.2, 0.18);
    this.matMorceaux.specularColor = Color3.Black();
    this.cube = CreateBox('decoupeCube', { size: 1 }, scene);
    this.cube.material = this.matMorceaux;
    this.cube.isPickable = false;
    this.cube.alwaysSelectAsActiveMesh = true;
    this.matrices = new Float32Array(this.max * 16);
    this.couleurs = new Float32Array(this.max * 4).fill(1);
    this.cube.thinInstanceSetBuffer('matrix', this.matrices, 16, false);
    this.cube.thinInstanceSetBuffer('color', this.couleurs, 4, false);
    this.cube.isVisible = false;

    // Deux traînées (bande de `pas` échantillons) et les traits d'esquive, en un maillage.
    const bandes = 2 * this.pas * 2;
    const n = bandes + TRACES * 4;
    this.pos = new Float32Array(n * 3);
    this.col = new Float32Array(n * 4);
    const idx: number[] = [];
    for (let m = 0; m < 2; m++) {
      for (let i = 0; i < this.pas - 1; i++) {
        const a = (m * this.pas + i) * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    for (let k = 0; k < TRACES; k++) {
      const a = bandes + k * 4;
      idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
    }
    this.matTraine = new StandardMaterial('decoupeTraine', scene);
    this.matTraine.disableLighting = true;
    this.matTraine.emissiveColor = Color3.White();
    this.matTraine.backFaceCulling = false;
    this.traine = new Mesh('decoupeTraine', scene);
    const vd = new VertexData();
    vd.positions = this.pos;
    vd.indices = idx;
    vd.colors = this.col;
    vd.applyToMesh(this.traine, true);
    this.traine.material = this.matTraine;
    this.traine.hasVertexAlpha = true;
    this.traine.isPickable = false;
    this.traine.alwaysSelectAsActiveMesh = true;

    // L'aliment de « Tourner » : un navet à pans, violet d'un côté pour voir les quarts.
    this.matAliment = new StandardMaterial('decoupeAliment', scene);
    this.matAliment.emissiveColor = new Color3(0.18, 0.15, 0.14);
    this.matAliment.specularColor = Color3.Black();
    this.aliment = new Mesh('decoupeNavet', scene);
    const boule = CreateIcoSphereVertexData({ radius: 0.15, subdivisions: 2, flat: true });
    const teinte: number[] = [];
    const p = boule.positions!;
    for (let i = 0; i < p.length; i += 3) {
      const violet = p[i] > 0.02 ? 1 : 0;
      const vert = p[i + 1] > 0.12 ? 1 : 0;
      teinte.push(...(vert ? [0.45, 0.72, 0.25, 1] : violet ? [0.66, 0.34, 0.66, 1] : [0.96, 0.93, 0.82, 1]));
    }
    boule.colors = teinte;
    boule.applyToMesh(this.aliment);
    this.aliment.material = this.matAliment;
    this.aliment.isPickable = false;
    this.aliment.setEnabled(false);

    this.abonne = (a, i, total) => this.impact(a, i, total);
    noe.impacts.push(this.abonne);
  }

  /** Nombre de morceaux en vol (pour les contrôles). */
  get actifs(): number {
    return this.morceaux.reduce((n, m) => n + (m ? 1 : 0), 0);
  }

  private semer(forme: Forme, p: Vector3, v: Vector3, couleur: string, duree: number): void {
    // Plein : le plus ancien emplacement est repris.
    const i = this.libre;
    this.libre = (this.libre + 1) % this.max;
    const [sx, sy, sz, masse] = FORMES[forme];
    const k = 0.8 + Math.random() * 0.45;
    this.morceaux[i] = {
      p: p.clone(), v, masse, vie: 0, duree, s: [sx * k, sy * k, sz * k],
      r: new Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
      w: new Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14),
    };
    const c = Color3.FromHexString(couleur);
    this.couleurs.set([c.r, c.g, c.b, 1], i * 4);
  }

  /** Impact d'un geste : la gerbe correspondante au point visé. */
  impact(action: NoeAction, i: number, total: number): void {
    const hasard = (a: number) => (Math.random() - 0.5) * a;
    if (action === 'maniAiguise') {
      const t = this.noe.trait('R');
      if (!t) return;
      const q = Vector3.Lerp(t.base, t.pointe, 0.15);
      for (let k = 0; k < 7; k++) this.semer('etincelle', q, new Vector3(hasard(2.4), 0.4 + Math.random() * 1.8, -0.4 + hasard(1.4)), k % 2 ? '#fff3b0' : '#ffb238', 0.3);
      return;
    }
    const g = GERBES[action];
    if (!g) return;
    const main = i % 2 ? 'L' : 'R';
    const t = this.noe.trait(main) ?? this.noe.trait('R');
    const p = this.cible ? this.cible.add(new Vector3(hasard(0.3), hasard(0.4), -0.25 + hasard(0.2))) : t ? t.pointe : null;
    if (!p) return;
    const fin = i === total - 1;
    const sens = this.noe.sens * (this.noe.root.rotation.y > 1.6 ? -1 : 1);
    if (action === 'peler') {
      // Un long ruban : une chaîne de maillons qui part loin derrière la lame.
      const dir = new Vector3(-sens * (1.6 + Math.random()), 1.6 + Math.random(), hasard(0.6));
      const couleur = g.couleurs[i % 2];
      for (let k = 0; k < (fin ? 14 : 7); k++) {
        this.semer('ruban', p.add(dir.scale(k * 0.035)), dir.scale(0.45 + k * 0.09).addInPlaceFromFloats(0, Math.sin(k * 1.3) * 0.35, 0), couleur, 0.75);
      }
      return;
    }
    const n = g.n * (fin ? 3 : 1);
    for (let k = 0; k < n; k++) {
      const v = new Vector3(sens * (0.4 + Math.random() * 1.6), 0.8 + Math.random() * 2.2, hasard(1.8) - 0.4);
      this.semer(g.forme, p, v, g.couleurs[(i + k) % g.couleurs.length], 0.55 + Math.random() * 0.45);
    }
  }

  /** Trois traits clairs là où il se tenait, dans le sens du pas. */
  private trace(de: Vector3, vers: Vector3): void {
    const d = vers.subtract(de);
    if (d.lengthSquared() < 1e-4) return;
    d.normalize();
    for (let k = 0; k < 3; k++) {
      const a = de.add(new Vector3(-0.1 + k * 0.06, 0.55 + k * 0.45, 0));
      this.traces.push({ a, b: a.add(d.scale(0.75 - k * 0.1)), t: this.t });
    }
    while (this.traces.length > TRACES) this.traces.shift();
  }

  update(dt: number): void {
    this.t += dt;
    const noe = this.noe;
    const action = noe.currentAction;
    // Trace d'esquive : au départ du pas, de l'endroit quitté vers la direction prise.
    const corps = noe.anchor('torso');
    if (action !== this.avantAction && action?.startsWith('esquive')) {
      const sens = noe.sens;
      const d = action === 'esquive' ? new Vector3(0, 0, -sens) : action === 'esquiveFond' ? new Vector3(0, 0, sens) : new Vector3(-sens, action === 'esquiveBasse' ? -0.4 : 0.2, 0);
      const pied = noe.root.position.clone();
      this.trace(pied, pied.add(d));
    }
    this.avantAction = action;
    this.avant.copyFrom(corps);
    this.majAliment(dt);
    this.majTraines();
    this.majMorceaux(dt);
  }

  private majAliment(dt: number): void {
    const noe = this.noe;
    const tient = noe.currentAction === 'tourner' && noe.progres > 0.08 && noe.progres < 0.96;
    this.aliment.setEnabled(tient);
    if (!tient) {
      this.quart = this.quartVise = 0;
      return;
    }
    // Un quart de tour par impact, puis il saute à la fin.
    const coups = Math.min(7, Math.max(0, Math.floor((noe.progres - 0.14) / 0.09) + 1));
    this.quartVise = coups * (Math.PI / 2);
    this.quart += (this.quartVise - this.quart) * Math.min(1, dt * 30);
    const p = noe.main('L');
    const saut = Math.max(0, (noe.progres - 0.78) / 0.18);
    this.aliment.position.set(p.x + 0.02, p.y + 0.17 + saut * 1.1, p.z);
    this.aliment.rotation.set(0.25, this.quart, saut * 7);
  }

  private majTraines(): void {
    const actif = this.noe.currentAction !== null && !this.noe.currentAction.startsWith('mani');
    (['R', 'L'] as const).forEach((main, m) => {
      const liste = this.samples[main];
      const t = actif ? this.noe.trait(main) : null;
      if (t) liste.unshift({ base: t.base, pointe: t.pointe, t: this.t, lame: t.lame });
      while (liste.length > this.pas || (liste.length && this.t - liste[liste.length - 1].t > 0.085)) liste.pop();
      // La vitesse de la pointe dit s'il y a un coup : une lame tenue ne traîne rien.
      let vitesse = 0;
      if (liste.length > 2) vitesse = Vector3.Distance(liste[0].pointe, liste[2].pointe) / Math.max(1e-3, liste[0].t - liste[2].t);
      const force = Math.min(1, Math.max(0, (vitesse - 2.2) / 4));
      const couleur = liste.length ? couleurDe(liste[0].lame) : Color3.White();
      for (let i = 0; i < this.pas; i++) {
        const e = liste[Math.min(i, liste.length - 1)];
        const a = (m * this.pas + i) * 2;
        const age = e ? (this.t - e.t) / 0.085 : 1;
        const alpha = e && i < liste.length ? force * Math.max(0, 1 - age) : 0;
        for (const [j, q, k] of [[0, e?.base, 0.25], [1, e?.pointe, 1]] as const) {
          if (q) this.pos.set([q.x, q.y, q.z], (a + j) * 3);
          // Le fil de la traînée blanchit : elle se voit sur tous les fonds.
          this.col.set([couleur.r + (1 - couleur.r) * k * 0.35, couleur.g + (1 - couleur.g) * k * 0.35, couleur.b + (1 - couleur.b) * k * 0.35, alpha * (0.12 + 0.62 * k)], (a + j) * 4);
        }
      }
    });
    const debut = 2 * this.pas * 2;
    for (let k = 0; k < TRACES; k++) {
      const tr = this.traces[k];
      const vie = tr ? 1 - (this.t - tr.t) / 0.28 : 0;
      const a = debut + k * 4;
      if (tr) {
        const q = [tr.a.add(new Vector3(0, 0.035, 0)), tr.a.add(new Vector3(0, -0.035, 0)), tr.b.add(new Vector3(0, -0.006, 0)), tr.b.add(new Vector3(0, 0.006, 0))];
        q.forEach((v, j) => this.pos.set([v.x, v.y, v.z], (a + j) * 3));
      }
      for (let j = 0; j < 4; j++) this.col.set([1, 1, 1, Math.max(0, vie) * (j < 2 ? 0.1 : 0.75)], (a + j) * 4);
    }
    this.traine.updateVerticesData('position', this.pos);
    this.traine.updateVerticesData('color', this.col);
  }

  private majMorceaux(dt: number): void {
    const q = new Quaternion();
    const m = new Matrix();
    const s = new Vector3();
    let n = 0;
    for (let i = 0; i < this.max; i++) {
      const x = this.morceaux[i];
      if (x) {
        x.vie += dt;
        if (x.vie >= x.duree) this.morceaux[i] = null;
        else {
          x.v.y -= 9 * x.masse * dt;
          x.v.scaleInPlace(1 - Math.min(0.9, dt * (1.4 - Math.min(1, x.masse))* 2));
          x.p.addInPlaceFromFloats(x.v.x * dt, x.v.y * dt, x.v.z * dt);
          x.r.addInPlaceFromFloats(x.w.x * dt, x.w.y * dt, x.w.z * dt);
          if (x.p.y < 0.02) {
            // Au sol, il reste à plat et s'efface.
            x.p.y = 0.02;
            x.v.set(0, 0, 0);
            x.w.set(0, 0, 0);
            x.r.x = x.r.z = 0;
          }
          n++;
        }
      }
      const y = this.morceaux[i];
      if (y) {
        const k = Math.min(1, (y.duree - y.vie) / 0.15);
        s.set(y.s[0] * k, y.s[1] * k, y.s[2] * k);
        Quaternion.FromEulerAnglesToRef(y.r.x, y.r.y, y.r.z, q);
        Matrix.ComposeToRef(s, q, y.p, m);
        m.copyToArray(this.matrices, i * 16);
      } else this.matrices.fill(0, i * 16, i * 16 + 16);
    }
    this.cube.isVisible = n > 0;
    if (n > 0) {
      this.cube.thinInstanceBufferUpdated('matrix');
      this.cube.thinInstanceBufferUpdated('color');
    }
  }

  dispose(): void {
    const i = this.noe.impacts.indexOf(this.abonne);
    if (i >= 0) this.noe.impacts.splice(i, 1);
    for (const m of [this.cube, this.traine, this.aliment]) m.dispose();
    for (const m of [this.matMorceaux, this.matTraine, this.matAliment]) m.dispose();
  }
}
