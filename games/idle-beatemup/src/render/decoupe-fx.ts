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
import { NOE_ACTIONS, type Noe, type NoeAction } from './noe';
import type { Aliment, Ancre, Forme, FxGeste, Gerbe } from './noe-poses';


/** Taille (x, y, z) de chaque forme, et masse (les rubans planent). */
const FORMES: Record<Forme, [number, number, number, number]> = {
  de: [0.085, 0.085, 0.085, 1], des: [0.055, 0.055, 0.055, 1], copeau: [0.15, 0.014, 0.075, 0.45], ruban: [0.12, 0.012, 0.055, 0.25],
  batonnet: [0.19, 0.034, 0.034, 1], tranche: [0.14, 0.02, 0.11, 0.7], ecaille: [0.045, 0.008, 0.045, 0.35], etincelle: [0.11, 0.012, 0.012, 1.4],
  laniere: [0.3, 0.022, 0.035, 0.8], rondelle: [0.13, 0.03, 0.13, 0.8], miette: [0.035, 0.03, 0.035, 1], noix: [0.16, 0.11, 0.14, 0.9],
  crouton: [0.09, 0.08, 0.09, 1], ficelle: [0.09, 0.012, 0.012, 0.3], zeste: [0.08, 0.008, 0.02, 0.2],
  petale: [0.19, 0.012, 0.19, 0.35],
};

const LEGUMES = ['#f2862b', '#f6c945', '#7cb83c', '#b98ac0', '#f3ead2'];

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
  /** Pétale : losange allongé ; `decal` écarte le revers du dessus. */
  petale?: boolean;
  decal?: number;
}

interface Echantillon {
  base: Vector3;
  pointe: Vector3;
  t: number;
  lame: Lame;
}

const couleurDe = (l: Lame): Color3 =>
  Color3.FromHexString(l === 'eminceur' ? '#ffdfa6' : l === 'filet' ? MANCHES.filet : l === 'pain' ? MANCHES.pain : l === 'desosseur' || l === 'huitres' ? MANCHES.desosseur : l === 'fusil' || l === 'ciseaux' ? '#c8d4e0' : MANCHES.petit);

/**
 * La noix détachée (diamètre 1) : un palet bombé, ivoire, à dessus doré et croissant
 * de corail. Ombrage peint dans les sommets.
 */
function noixBombee(scene: Scene, materiau: StandardMaterial): Mesh {
  const cotes = 12;
  const rangs: [number, number, string][] = [[0, -0.42, '#d9c6a4'], [0.44, -0.4, '#d9c6a4'], [0.52, -0.1, '#fff1da'], [0.47, 0.22, '#fff8ea'], [0.3, 0.4, '#f4c77a'], [0, 0.48, '#e8a54c']];
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  rangs.forEach(([r, y, teinte], j) => {
    for (let i = 0; i < cotes; i++) {
      const a = (i / cotes) * Math.PI * 2;
      pos.push(Math.cos(a) * r, y, Math.sin(a) * r);
      // Le corail : un croissant orangé sur le flanc côté caméra.
      const corail = j === 2 && i >= 8 && i <= 10;
      const c = Color3.FromHexString(corail ? '#ff9a2e' : teinte).scale(0.86 - 0.14 * Math.cos(a));
      col.push(c.r, c.g, c.b, 1);
      if (j) {
        const b = (j - 1) * cotes, h = j * cotes, k = (i + 1) % cotes;
        idx.push(b + i, b + k, h + k, b + i, h + k, h + i);
      }
    }
  });
  const mesh = new Mesh('decoupeNoix', scene);
  const vd = new VertexData();
  const normales: number[] = [];
  VertexData.ComputeNormals(pos, idx, normales);
  Object.assign(vd, { positions: pos, indices: idx, colors: col, normals: normales });
  vd.applyToMesh(mesh);
  mesh.material = materiau;
  mesh.isPickable = false;
  mesh.alwaysSelectAsActiveMesh = true;
  mesh.setEnabled(false);
  return mesh;
}

const NAVET: Aliment = { teinte: '#ffffff', t0: 0.08, t1: 0.96, quarts: true, saut: 0.82 };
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
  /** Deux jeux de couleurs : à pans (les quarts se voient) ou uni (une tomate reste une tomate). */
  private pans: number[] = [];
  private uni: number[] = [];
  private coquille: number[] = [];
  private jeu: number[] | null = null;
  private noix: Mesh;
  private quart = 0;
  private fixes = 0;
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
    // Après les morceaux : les maillons des liens et les blocs (mêmes instances).
    this.fixes = o.bas ? 36 : 64;
    this.matrices = new Float32Array((this.max + this.fixes) * 16);
    this.couleurs = new Float32Array((this.max + this.fixes) * 4).fill(1);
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
    const teinte = this.pans;
    const p = boule.positions!;
    for (let i = 0; i < p.length; i += 3) {
      const violet = p[i] > 0.02 ? 1 : 0;
      const vert = p[i + 1] > 0.12 ? 1 : 0;
      teinte.push(...(vert ? [0.45, 0.72, 0.25, 1] : violet ? [0.66, 0.34, 0.66, 1] : [0.96, 0.93, 0.82, 1]));
      this.uni.push(...(vert ? [0.45, 0.8, 0.3, 1] : [0.97, 0.97, 0.97, 1]));
      // Coquille : des côtes sombres en éventail, sans tige.
      const cote = Math.floor((Math.atan2(p[i], p[i + 1]) / Math.PI) * 6 + 12) % 2;
      this.coquille.push(...(cote ? [0.62, 0.55, 0.62, 1] : [1, 0.96, 0.92, 1]));
    }
    boule.colors = teinte;
    boule.applyToMesh(this.aliment, true);
    this.aliment.material = this.matAliment;
    this.aliment.isPickable = false;
    this.aliment.setEnabled(false);
    this.noix = noixBombee(scene, this.matMorceaux);

    this.abonne = (a, i, total) => this.impact(a, i, total);
    noe.impacts.push(this.abonne);
  }

  /** Nombre de morceaux en vol (pour les contrôles). */
  get actifs(): number {
    return this.morceaux.reduce((n, m) => n + (m ? 1 : 0), 0);
  }

  private semer(forme: Forme, p: Vector3, v: Vector3, couleur: string, duree: number): Morceau {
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
    return this.morceaux[i]!;
  }

  /** Un pétale de peau : le dessus, et son revers clair collé dessous. */
  private petale(p: Vector3, v: Vector3, dessus: string, envers: string, duree: number): void {
    const a = this.semer('petale', p, v, dessus, duree);
    a.petale = true;
    a.w.scaleInPlace(0.45);
    const b = this.semer('petale', p, v.clone(), envers, duree);
    b.petale = true;
    b.decal = 0.014;
    b.s = [a.s[0] * 0.74, a.s[1], a.s[2] * 0.74];
    b.r.copyFrom(a.r);
    b.w.copyFrom(a.w);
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
    const g: Gerbe | undefined = NOE_ACTIONS[action]?.fx?.gerbe ?? GERBES[action];
    if (!g) return;
    const fin = i === total - 1;
    const main = i % 2 ? 'L' : 'R';
    const t = this.noe.trait(main) ?? this.noe.trait('R');
    let p = this.cible ? this.cible.add(new Vector3(hasard(0.3), hasard(0.4), -0.25 + hasard(0.2))) : t ? t.pointe : null;
    if (g.forme === 'etincelle' && !fin) {
      // Au croisement des deux lames.
      p = this.ancre('pointeR').add(this.ancre('mainR')).add(this.ancre('pointeL')).add(this.ancre('mainL')).scale(0.25);
    }
    if (!p) return;
    this.gerbe(g, p, i, fin);
  }

  /** « Devant » pour Noé, en monde (il peut s'être retourné). */
  private get sens(): number {
    return this.noe.sens * (this.noe.root.rotation.y > 1.6 ? -1 : 1);
  }

  private gerbe(g: Gerbe, p: Vector3, i: number, fin: boolean): void {
    const hasard = (a: number) => (Math.random() - 0.5) * a;
    const sens = this.sens;
    const c = (k: number) => g.couleurs[(i + k) % g.couleurs.length];
    const n = g.n * (fin ? 3 : 1);
    const vie = (d: number) => g.duree ?? d;
    if (g.elan) {
      const [x, y, z] = g.elan;
      for (let k = 0; k < n; k++) this.semer(g.forme, p, new Vector3(sens * x + hasard(0.8), y + hasard(0.8), z + hasard(0.8)), c(k), vie(0.55 + Math.random() * 0.35));
      return;
    }
    switch (g.motif ?? 'gerbe') {
      case 'ruban': {
        // Un long ruban : une chaîne de maillons qui part loin derrière la lame.
        const dir = new Vector3(-sens * (1.6 + Math.random()), 1.6 + Math.random(), hasard(0.6));
        for (let k = 0; k < (fin ? 14 : 7); k++) {
          this.semer(g.forme, p.add(dir.scale(k * 0.035)), dir.scale(0.45 + k * 0.09).addInPlaceFromFloats(0, Math.sin(k * 1.3) * 0.35, 0), c(0), vie(0.75));
        }
        return;
      }
      case 'spirale':
        for (let k = 0; k < (fin ? 22 : 9); k++) {
          const a = k * 0.9;
          const q = p.add(new Vector3(-sens * k * 0.025, k * 0.03 + Math.sin(a) * 0.09, Math.cos(a) * 0.09));
          this.semer(g.forme, q, new Vector3(-sens * 0.5, 0.8 + k * 0.06, Math.cos(a) * 0.5), c(0), vie(0.7));
        }
        return;
      case 'fontaine':
        for (let k = 0; k < n; k++) this.semer(g.forme, p, new Vector3(hasard(0.9) - sens * 0.2, 2.4 + Math.random() * 1.6, hasard(0.9)), c(k), vie(0.7));
        return;
      case 'file': {
        // Rangés derrière lui, dans l'ordre de la coupe.
        const corps = this.noe.anchor('torso');
        for (let k = 0; k < g.n; k++) {
          const x = corps.x - sens * (0.35 + (i * g.n + k) * 0.13);
          this.semer(g.forme, new Vector3(x, 0.3, corps.z - 0.25 + hasard(0.08)), new Vector3(0, 0.6, 0), c(k), vie(1.3));
        }
        return;
      }
      case 'petales':
        // La croix (quatre premiers coups) reste claire et discrète ; ensuite la peau
        // part en grands pétales, de plus en plus haut.
        if (i < 4) {
          for (let k = -2; k <= 2; k++) this.semer('miette', p.add(new Vector3(i < 2 ? 0 : k * 0.07, i < 2 ? k * 0.07 : 0, -0.1)), new Vector3(0, 0.4, 0), g.envers!, vie(0.3) * 0.4);
          return;
        }
        // La peau se détache de la tomate tenue, pas de l'ennemi.
        for (let k = 0; k < (fin ? 6 : n); k++) {
          this.petale(this.ancre('mainL').addInPlaceFromFloats(sens * 0.08, 0.2, -0.1), new Vector3(-sens * (0.2 + Math.random() * 1.1) + hasard(0.8), 0.7 + Math.random() * 1.2, -0.5 + hasard(0.9)), c(k), g.envers!, vie(0.9));
        }
        return;
      case 'etoile':
        for (let k = 0; k < Math.max(5, n); k++) {
          const a = (k / Math.max(5, n)) * Math.PI * 2;
          this.semer(g.forme, p, new Vector3(Math.cos(a) * 1.3, Math.sin(a) * 1.3 + 0.5, -0.3), c(0), vie(0.45));
        }
        return;
      case 'croix':
        for (let k = -3; k <= 3; k++) {
          this.semer(g.forme, p.add(new Vector3(k * 0.07, 0, -0.1)), new Vector3(0, 0.55, 0), c(0), vie(0.35));
          this.semer(g.forme, p.add(new Vector3(0, k * 0.07, -0.1)), new Vector3(0, 0.55, 0), c(1), vie(0.35));
        }
        return;
      case 'quadrillage':
        for (let k = 0; k < n; k++) {
          const x = ((k % 3) - 1) * 0.13, y = ((Math.floor(k / 3) % 3) - 1) * 0.13;
          this.semer(g.forme, p.add(new Vector3(x, y, -0.1)), new Vector3(x * 2.4, 0.9 + y * 2, -0.2), c(k), vie(0.55));
        }
        return;
      case 'zigzag':
        for (let k = 0; k < n + 2; k++) this.semer(g.forme, p.add(new Vector3(sens * (k - 2) * 0.09, k % 2 ? 0.12 : -0.12, -0.1)), new Vector3(0, 0.8, 0), c(k), vie(0.4));
        return;
      case 'saut':
        this.semer(g.forme, p, new Vector3(-sens * 0.6, 3 + (fin ? 1 : 0), -0.4), c(0), vie(0.8));
        for (let k = 0; k < 3; k++) this.semer('miette', p, new Vector3(hasard(2), 1 + Math.random(), hasard(1)), c(1), 0.4);
        return;
      default:
        for (let k = 0; k < n; k++) {
          this.semer(g.forme, p, new Vector3(sens * (0.4 + Math.random() * 1.6), 0.8 + Math.random() * 2.2, hasard(1.8) - 0.4), c(k), vie(0.55 + Math.random() * 0.45));
        }
    }
  }

  /** Une accroche, en monde. */
  private ancre(a: Ancre): Vector3 {
    const noe = this.noe;
    if (a === 'cible') return this.cible?.clone() ?? new Vector3(noe.root.position.x + this.sens * 0.9, 0.9, noe.root.position.z);
    const main = a.endsWith('R') ? 'R' : 'L';
    if (a.startsWith('main')) return noe.main(main);
    if (a.startsWith('pied')) return noe.pied(main);
    return noe.trait(main)?.pointe ?? noe.main(main);
  }

  /** Liens et blocs : des instances placées à la main, après les morceaux. */
  private majFixes(): boolean {
    const action = this.noe.currentAction;
    const fx: FxGeste | undefined = action ? NOE_ACTIONS[action]?.fx : undefined;
    const t = this.noe.progres;
    const s = new Vector3(), m = new Matrix(), q = new Quaternion();
    let n = 0;
    const poser = (milieu: Vector3, couleur: string) => {
      const i = this.max + n++;
      Matrix.ComposeToRef(s, q, milieu, m);
      m.copyToArray(this.matrices, i * 16);
      const col = Color3.FromHexString(couleur);
      this.couleurs.set([col.r, col.g, col.b, 1], i * 4);
    };
    for (const l of fx?.liens ?? []) {
      if (t < l.de || t > l.a) continue;
      const a = this.ancre(l.p0), b = this.ancre(l.p1);
      const segments = l.segments ?? 8;
      const point = (u: number) => Vector3.Lerp(a, b, u).addInPlaceFromFloats(0, -(l.fleche ?? 0) * 4 * u * (1 - u), 0);
      for (let k = 0; k < segments && n < this.fixes; k++) {
        const x = point(k / segments), y = point((k + 1) / segments);
        const d = y.subtract(x);
        const long = d.length() || 1e-3;
        Quaternion.FromUnitVectorsToRef(new Vector3(1, 0, 0), d.scale(1 / long), q);
        s.set(long * 1.08, l.epaisseur, l.epaisseur);
        poser(Vector3.Lerp(x, y, 0.5), l.couleurs[k % l.couleurs.length]);
      }
    }
    let noix = false;
    for (const b of fx?.blocs ?? []) {
      const c = b.cles;
      if (n >= this.fixes || t < c[0][0] || t > c[c.length - 1][0]) continue;
      let k = 0;
      while (k < c.length - 2 && t > c[k + 1][0]) k++;
      const u = Math.min(1, Math.max(0, (t - c[k][0]) / (c[k + 1][0] - c[k][0] || 1)));
      const v = (j: number) => c[k][j] + (c[k + 1][j] - c[k][j]) * u;
      const lieu = this.ancre(b.ancre).addInPlaceFromFloats(v(1) * this.sens, v(2), v(3));
      if (b.forme === 'noix') {
        noix = true;
        this.noix.position.copyFrom(lieu);
        this.noix.rotation.set(-0.45, 0, v(4) * this.sens);
        this.noix.scaling.set(...b.taille);
        continue;
      }
      Quaternion.FromEulerAnglesToRef(0.12, 0, v(4) * this.sens, q);
      s.set(...b.taille);
      poser(lieu, b.couleur);
    }
    this.noix.setEnabled(noix);
    this.traine.setEnabled(!noix);
    this.matrices.fill(0, (this.max + n) * 16, (this.max + this.fixes) * 16);
    return n > 0;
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
    const action = noe.currentAction;
    const def = action ? NOE_ACTIONS[action] : undefined;
    const al = def?.fx?.aliment ?? (action === 'tourner' ? NAVET : undefined);
    const t = noe.progres;
    const tient = !!al && t > al.t0 && t < al.t1;
    this.aliment.setEnabled(tient);
    if (!al || !tient) {
      this.quart = 0;
      return;
    }
    // Un quart de tour par impact passé, puis il saute à la fin.
    const coups = al.quarts ? (def!.hits ?? []).filter((h) => h <= t).length : 0;
    this.quart += (coups * (Math.PI / 2) - this.quart) * Math.min(1, dt * 30);
    const p = noe.main('L');
    const saut = al.saut === undefined ? 0 : Math.max(0, (t - al.saut) / (al.t1 - al.saut));
    const k = al.k ?? 1;
    const jeu = al.quarts ? this.pans : al.coquille ? this.coquille : this.uni;
    if (jeu !== this.jeu) this.aliment.updateVerticesData('color', (this.jeu = jeu));
    this.aliment.scaling.set(k, al.coquille ? k * 0.55 : k, k);
    this.matAliment.diffuseColor.copyFrom(Color3.FromHexString(al.teinte));
    this.aliment.position.set(p.x + 0.02, p.y + 0.17 * k + saut * 1.1, p.z);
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
        if (y.petale) {
          // Un carré tourné d'un huitième puis aplati : un losange en amande.
          Matrix.RotationYToRef(Math.PI / 4, m);
          const forme = Matrix.Scaling(s.x, s.y, s.z).multiply(m).multiply(Matrix.Scaling(1.25, 1, 0.68));
          Matrix.ComposeToRef(new Vector3(1, 1, 1), q, y.p, m);
          forme.multiplyToRef(m, m);
          if (y.decal) {
            const d = new Vector3(0, y.decal, 0).applyRotationQuaternion(q);
            m.setTranslation(y.p.add(d));
          }
        } else Matrix.ComposeToRef(s, q, y.p, m);
        m.copyToArray(this.matrices, i * 16);
      } else this.matrices.fill(0, i * 16, i * 16 + 16);
    }
    const fixes = this.majFixes();
    this.cube.isVisible = n > 0 || fixes;
    if (n > 0 || fixes) {
      this.cube.thinInstanceBufferUpdated('matrix');
      this.cube.thinInstanceBufferUpdated('color');
    }
  }

  dispose(): void {
    const i = this.noe.impacts.indexOf(this.abonne);
    if (i >= 0) this.noe.impacts.splice(i, 1);
    for (const m of [this.cube, this.traine, this.aliment, this.noix]) m.dispose();
    for (const m of [this.matMorceaux, this.matTraine, this.matAliment]) m.dispose();
  }
}
