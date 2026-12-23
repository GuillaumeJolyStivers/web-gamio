// Objets tenus le temps d'une attitude de la Cambuse : le lélé (à la place de la lame),
// la noix de coco, le pavillon-torchon sur sa louche, le perroquet. Un maillage chacun,
// créé à la première fois, caché le reste du temps. Appelé par hero.ts et iris.ts.

import type { Scene } from '@babylonjs/core/scene';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Shape } from './lowpoly';
import { materiauHeros, preparer } from './hero-matiere';
import { fois, nappe, rgb, tube } from './hero-forme';

export interface Supports {
  /** Main gauche ; main droite (Iris). */
  main?: TransformNode;
  droite?: TransformNode;
  torse?: TransformNode;
  lame?: () => Mesh | undefined;
}

const TAU = Math.PI * 2;

/** Le bois lélé : tige, poignée ficelée, couronne de cinq branches. */
function lele(s: Shape): void {
  const bois = rgb('#b07c48');
  tube(s, [[0, -0.62, 0], [0, 0.1, 0], [0, 0.72, 0]], () => [0.034, 0.034], 8, 8, (p) => fois(bois, 0.85 + p[1] * 0.25), { lustre: 0.3 });
  for (let i = 0; i < 4; i++) tube(s, [[0, 0.02 - i * 0.045, 0], [0, 0.055 - i * 0.045, 0]], () => [0.042, 0.042], 1, 8, rgb(i % 2 ? '#e6d8b8' : '#d8432f'));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const c = Math.cos(a), sn = Math.sin(a);
    tube(s, [[0, 0.68, 0], [c * 0.13, 0.72, sn * 0.13], [c * 0.17, 0.86, sn * 0.17]], (t) => [0.034 - t * 0.012, 0.034 - t * 0.012], 6, 6, rgb('#c8915a'), { lustre: 0.35 });
  }
  tube(s, [[0, 0.66, 0], [0, 0.76, 0]], () => [0.055, 0.055], 2, 8, rgb('#8a5a30'));
}

/** Noix de coco verte, calotte coupée, paille et petit parasol. */
function coco(s: Shape): void {
  const profil: [number, number][] = [[-0.11, 0], [-0.095, 0.07], [-0.03, 0.11], [0.04, 0.105], [0.085, 0.07], [0.09, 0]];
  nappe(s, 12, profil.length, (i, j) => {
    const a = (i / 12) * TAU;
    const [y, r] = profil[j];
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }, (p, i, j) => (j >= 4 ? rgb('#f4efdc') : fois(rgb('#5c9a30'), 0.85 + p[1] * 2 + (i % 3 ? 0.08 : 0))), { boucle: true, lustre: 0.45, dedans: (p) => [0, p[1] * 0.3, 0] });
  tube(s, [[0, 0.07, 0.01], [-0.02, 0.2, 0.01], [-0.11, 0.23, 0.02]], () => [0.011, 0.011], 6, 5, rgb('#e0483a'), { lustre: 0.6 });
  tube(s, [[0.01, 0.08, -0.04], [0.05, 0.2, -0.08]], () => [0.006, 0.006], 1, 4, rgb('#e8d8a8'));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    tube(s, [[0.05, 0.215, -0.08], [0.05 + Math.cos(a) * 0.075, 0.17, -0.08 + Math.sin(a) * 0.075]], (t) => [0.008 + t * 0.026, 0.006], 2, 4, rgb(i % 2 ? '#f0b429' : '#e0475a'), { plat: [0, 1, 0] });
  }
}

/** Louche dressée ; le torchon (autre maillage) coulisse dessus. */
function louche(s: Shape): void {
  const inox = rgb('#c3ccd4');
  tube(s, [[0, -0.14, 0], [0, 0.4, 0], [0, 0.86, 0]], () => [0.017, 0.017], 6, 7, inox, { lustre: 0.88 });
  tube(s, [[0, 0.86, 0], [0.03, 0.94, 0], [0.08, 0.93, 0]], () => [0.017, 0.017], 5, 7, inox, { lustre: 0.88 });
  nappe(s, 10, 4, (i, j) => {
    const a = (i / 10) * TAU;
    const [y, r] = [[0.83, 0.005], [0.845, 0.055], [0.875, 0.078], [0.915, 0.085]][j];
    return [0.135 + Math.cos(a) * r, y, Math.sin(a) * r];
  }, inox, { boucle: true, double: true, lustre: 0.88, dedans: () => [0.135, 0.96, 0] });
}

function torchon(s: Shape): void {
  nappe(s, 7, 4, (i, j) => [-i * 0.062, -j * 0.082 - 0.012 * i * (j / 3), Math.sin(i * 1.3) * 0.028 * (i / 6)],
    (_p, i, j) => (j === 1 || i === 4 ? rgb('#c8382c') : fois(rgb('#f0e4c4'), 0.92 + 0.1 * Math.sin(i * 1.3))), { double: true, dedans: (p) => [p[0], p[1], p[2] - 1] });
}

/** Petit perroquet perché : rouge, ailes vertes, bec clair. */
function perroquet(s: Shape): void {
  s.ball(0.17, { color: '#d8432f', top: '#f0603a', pos: [0, 0.11, 0], scale: [0.85, 1.15, 0.85] });
  s.ball(0.13, { color: '#e8503a', top: '#f87048', pos: [0.02, 0.24, 0] });
  for (const c of [-1, 1]) {
    s.ball(0.12, { color: '#2f8a34', top: '#58b848', pos: [-0.015, 0.1, 0.065 * c], scale: [0.7, 1.25, 0.35] });
    s.ball(0.042, { color: '#f6efe2', pos: [0.065, 0.265, 0.04 * c] });
    s.ball(0.022, { color: '#141010', pos: [0.085, 0.265, 0.042 * c] });
  }
  tube(s, [[0.075, 0.25, 0], [0.13, 0.235, 0], [0.12, 0.185, 0]], (t) => [0.03 * (1 - t) + 0.004, 0.026 * (1 - t) + 0.004], 4, 6, rgb('#f4d060'), { lustre: 0.5 });
  tube(s, [[0, 0.31, 0], [-0.025, 0.37, 0], [-0.075, 0.37, 0]], (t) => [0.016 * (1 - t) + 0.003, 0.008], 3, 4, rgb('#eaa021'));
  for (const [z, c] of [[-0.02, '#2a6f8f'], [0.02, '#1f9e9a']] as const) tube(s, [[-0.05, 0.05, z], [-0.12, -0.05, z * 1.6], [-0.17, -0.14, z * 2]], (t) => [0.022 * (1 - t) + 0.005, 0.007], 4, 4, rgb(c), { plat: [0, 0, 1] });
  for (const c of [-1, 1]) tube(s, [[0.01, 0.03, 0.03 * c], [0.02, -0.005, 0.035 * c]], () => [0.012, 0.012], 1, 4, rgb('#8a7a68'));
}

const MODELES = { lele, coco, louche, torchon, perroquet };
type Nom = keyof typeof MODELES;

export class AttitudeProps {
  private meshes = new Map<Nom, Mesh>();
  private cachee: Mesh | null = null;

  constructor(private scene: Scene) {}

  private get(nom: Nom): Mesh {
    let m = this.meshes.get(nom);
    if (!m || m.isDisposed()) {
      const s = new Shape();
      MODELES[nom](s);
      m = preparer(s.mesh(`attitude-${nom}`, this.scene, materiauHeros(this.scene, 'attitude')));
      m.isPickable = false;
      this.meshes.set(nom, m);
    }
    return m;
  }

  private pose(nom: Nom, parent: TransformNode, x: number, y: number, z: number): Mesh {
    const m = this.get(nom);
    m.parent = parent;
    m.position.set(x, y, z);
    m.setEnabled(true);
    return m;
  }

  /** `t` : avancement de l'action (0 à 1). */
  update(action: string | null, t: number, o: Supports): void {
    for (const m of this.meshes.values()) m.setEnabled(false);
    if (this.cachee) {
      this.cachee.setEnabled(true);
      this.cachee = null;
    }
    if ((action === 'victoireMat' || action === 'provocLele') && t > 0.1 && t < (action === 'provocLele' ? 0.98 : 2)) {
      const lame = o.lame?.();
      const prise = lame?.parent as TransformNode | undefined;
      if (lame && prise) {
        lame.setEnabled(false);
        this.cachee = lame;
        const mat = action === 'victoireMat';
        const m = this.pose('lele', prise, 0, mat ? -0.08 : 0.02, 0);
        m.scaling.setAll(mat ? 1.3 : 1);
        // Il tourne entre les paumes, puis s'arrête.
        m.rotation.y = mat ? 0.3 : t < 0.55 ? t * 46 : 25.3;
      }
    } else if (action === 'reposCoco' && t > 0.1 && t < 0.93 && o.main) {
      this.pose('coco', o.main, 0.06, -0.03, -0.02);
    } else if (action === 'victoireDrapeau' && t > 0.2 && o.droite) {
      // La louche reste droite, quelle que soit l'orientation du poignet.
      const l = this.droit('louche', o.droite, 0);
      const k = Math.min(1, Math.max(0, (t - 0.42) / 0.42));
      this.droit('torchon', o.droite, 0.34 + k * 0.5);
      l.scaling.setAll(Math.min(1, (t - 0.2) * 8));
    } else if (action === 'reposPerroquet' && t > 0.1 && t < 0.95 && o.main) {
      const m = this.droit('perroquet', o.main, 0.055);
      m.rotationQuaternion = Quaternion.RotationAxis(new Vector3(0, 1, 0), 2.6 + Math.sin(t * 40) * 0.12).multiply(m.rotationQuaternion!);
      // Il bat des ailes en répétant.
      m.scaling.set(1.15, 1.15 + (t > 0.7 ? Math.abs(Math.sin(t * 60)) * 0.1 : 0), 1.15);
    }
  }

  /** Objet posé dans une main mais tenu d'aplomb, `h` mètres au-dessus de la paume. */
  private droit(nom: Nom, main: TransformNode, h: number): Mesh {
    const m = this.get(nom);
    m.setEnabled(true);
    m.parent = null;
    main.computeWorldMatrix(true);
    const p = main.getAbsolutePosition();
    m.position.set(p.x, p.y + h, p.z - 0.02);
    m.rotationQuaternion = Quaternion.Identity();
    return m;
  }
}
