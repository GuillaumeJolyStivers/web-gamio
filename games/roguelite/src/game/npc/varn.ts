import * as THREE from 'three';
import { block, boxUV, prism, charMaterial, PartKit, type CharMat } from '../lowpoly';
import { holoFaceMaterial, holoMaterial } from '../echoes';
import { ps1 } from '../../core/retro';
import type { NpcModel } from './types';

// Superviseure Odile Varn (v2.0, étape 3 bis) : la voix de la Corporation. Uniforme sombre,
// posture rigide, mains jointes dans le dos, visage retenu (pommettes, lèvres fines, regard froid).
// Squelette : bassin, buste, cou, tête, mâchoire, paupières, sourcils, épaules, coudes, poignets.
// Animation : respiration minime, clignements irréguliers, regard qui suit l'opérateur (< 9 m,
// ±60°), consultation de son poignet (écran ambre aux rapports caviardés) et élocution sèche.
// Trois variantes de visage ; en projection holographique (Berceau) tous les maillages partagent
// le matériau d'hologramme. Orientation : regarde vers +z, pieds à y = 0 (~1,77 m).

export interface VarnOpts {
  /** 0 : quinquagénaire au chignon strict · 1 : plus âgée, mèche grise, lunettes · 2 : plus jeune, tempes rasées. */
  variant?: 0 | 1 | 2;
  /** Projection holographique (Berceau) au lieu de matériaux pleins. */
  hologram?: boolean;
  /** Délai (s) avant la première consultation du poignet (par défaut 5 à 9 s). */
  firstConsult?: number;
}

export interface VarnModel extends NpcModel {
  /** Déclenche une consultation du poignet (ignorée si déjà en cours). */
  consult(): void;
}

const COAT = '#1e2632';
const AMBER = '#ffb347';
const CYAN = '#7df9ff';
const HOLO = '#a9c4ff';

// réglages par variante
const FACE = [
  { skin: '#b98f7b', hair: '#2b2a32', brow: '#23222a', iris: '#6f93b3', lip: '#865459', lid: 0.45, cheek: 1.0 },
  { skin: '#b9a091', hair: '#6a6d79', brow: '#5a5d68', iris: '#8fa3ae', lip: '#8f6769', lid: 0.52, cheek: 0.85 },
  { skin: '#c29a85', hair: '#18181f', brow: '#15151b', iris: '#5d84a3', lip: '#7d4a52', lid: 0.4, cheek: 1.25 },
] as const;

// longueurs (m)
const UPPER = 0.29;
const LIPY = -0.0285; // lèvre supérieure : touche la lèvre inférieure (bouche fermée)
const BROW = 0.2; // inclinaison des sourcils (coins internes bas)
const FORE = 0.26;

const DOWN = new THREE.Vector3(0, -1, 0);
const aim = (d: THREE.Vector3) => new THREE.Quaternion().setFromUnitVectors(DOWN, d.clone().normalize());
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (x: number) => x * x * (3 - 2 * x);

/** Petit volume sans chanfrein (12 triangles) pour les détails. */
function tiny(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  boxUV(g, 0.5);
  return g;
}

function bone(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/** Orientations (épaule, coude) pour un bras dont le coude est en E et la main en H (repère du buste). */
function armPose(S: THREE.Vector3, E: THREE.Vector3, H: THREE.Vector3) {
  const qs = aim(E.clone().sub(S));
  const fore = H.clone().sub(E).applyQuaternion(qs.clone().invert());
  return { s: qs, e: aim(fore) };
}

/** Écran de poignet : rapports ambre, lignes caviardées (barres noires). 32 × 24 px. */
function screenTexture() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 24;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1204';
  g.fillRect(0, 0, 32, 24);
  g.fillStyle = '#ffb347';
  g.fillRect(2, 2, 12, 2);
  for (let i = 0; i < 5; i++) g.fillRect(2, 7 + i * 3, 10 + ((i * 7) % 18), 1);
  g.fillStyle = '#000';
  g.fillRect(8, 6, 14, 3);
  g.fillRect(4, 12, 20, 3);
  g.fillRect(14, 18, 12, 3);
  g.fillStyle = '#ff6a3a';
  g.fillRect(26, 2, 4, 2);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildVarn(opts: VarnOpts = {}): VarnModel {
  const variant = opts.variant ?? 0;
  const holo = !!opts.hologram;
  const F = FACE[variant];

  // ---------------------------------------------------------------- matériaux
  const owned: THREE.Material[] = [];
  const holoMat = holo ? holoMaterial(HOLO, 0.42) : null;
  if (holoMat) owned.push(holoMat);
  const faceFwd = new THREE.Vector3();
  const cache = new Map<string, THREE.Material>();
  // en projection, le visage a son propre hologramme : plein de face, traits plus sombres que la peau,
  // arrière de la tête presque transparent
  const FACE_COLORS = new Set([F.skin, F.hair, F.brow, F.lip, F.iris, '#d8dce2', '#14161a', '#8a6759', '#98796b', '#bfe6ff', '#cfd2da', '#3a3340', '#e9b0a6']);
  const faceMats: THREE.ShaderMaterial[] = [];
  const tmpHsl = { h: 0, s: 0, l: 0 };
  const mat = (kind: CharMat, color: string): THREE.Material => {
    if (holoMat && FACE_COLORS.has(color)) {
      const k = 'face' + color;
      let m = cache.get(k) as THREE.ShaderMaterial | undefined;
      if (!m) {
        new THREE.Color(color).getHSL(tmpHsl);
        const shade = Math.min(1.25, Math.max(0.24, 0.3 + tmpHsl.l * 1.35));
        m = holoFaceMaterial(HOLO, shade, color === F.hair ? 0.06 : 0.12, 0.96);
        cache.set(k, m);
        owned.push(m);
        faceMats.push(m);
      }
      return m;
    }
    if (holoMat) return holoMat;
    const k = kind + color;
    let m = cache.get(k);
    if (!m) {
      m = charMaterial(kind, color);
      cache.set(k, m);
      owned.push(m);
    }
    return m;
  };
  const cloth = mat('cloth', COAT);
  const trousers = mat('cloth', '#161c26');
  const rubber = mat('rubber', '#14181f');
  const plate = mat('plate', '#2c3746');
  const brass = mat('plate', '#e8a53c');
  const cyan = mat('glow', CYAN);
  const skin = mat('skin', F.skin);
  const hair = mat('cloth', F.hair);
  const brow = mat('flat', F.brow);
  const lips = mat('skin', F.lip);
  const white = mat('flat', '#d8dce2');
  const iris = mat('flat', F.iris);
  const dark = mat('flat', '#14161a');
  const socket = mat('flat', '#8a6759');
  const fine = mat('flat', '#98796b'); // rides, ombres
  const glass = mat('glass', '#bfe6ff');

  const kit = new PartKit();
  const root = new THREE.Group();
  root.name = 'varn';

  // ---------------------------------------------------------------- jambes (statiques, sous le manteau)
  const legs = bone(root);
  for (const s of [1, -1]) {
    kit.add(legs, trousers, block(0.12, 0.42, 0.14, { wt: 0.14, dt: 0.15, c: 0.015 }), 0.065 * s, 0.3, 0, 0, 0, 0, 0.06);
    kit.add(legs, rubber, block(0.125, 0.44, 0.15, { wt: 0.14, dt: 0.155, c: 0.02 }), 0.065 * s, 0.22, 0, 0, 0, 0, 0.12);
    kit.add(legs, rubber, block(0.115, 0.07, 0.27, { wt: 0.105, dt: 0.2, c: 0.02 }), 0.065 * s, 0.035, 0.06, 0, 0, 0, 0.12);
    kit.add(legs, brass, block(0.135, 0.018, 0.16, { c: 0.005 }), 0.065 * s, 0.37, 0, 0, 0, 0, 0.08);
  }

  // ---------------------------------------------------------------- bassin : jupe du manteau
  const hips = bone(root, 0, 0.96, 0);
  for (const s of [1, -1]) {
    kit.add(hips, cloth, block(0.19, 0.64, 0.25, { wt: 0.15, dt: 0.2, c: 0.02 }), 0.09 * s, -0.14, 0, 0, 0, 0.03 * s, 0.12);
    kit.add(hips, brass, tiny(0.19, 0.016, 0.255), 0.1 * s, -0.43, 0, 0, 0, 0.03 * s, 0.05); // liseré d'ourlet
  }

  // ---------------------------------------------------------------- buste
  const chest = bone(hips, 0, 0.16, 0); // 1,12 m
  kit.add(chest, cloth, block(0.3, 0.38, 0.2, { wt: 0.37, dt: 0.19, c: 0.03 }), 0, 0.19, 0, 0, 0, 0, 0.1);
  kit.add(chest, rubber, block(0.31, 0.04, 0.215, { c: 0.008 }), 0, 0.025, 0, 0, 0, 0, 0.08); // ceinture
  kit.add(chest, brass, tiny(0.04, 0.032, 0.01), 0, 0.025, 0.108, 0, 0, 0, 0.05); // boucle
  kit.add(chest, rubber, tiny(0.006, 0.33, 0.004), 0, 0.2, 0.099, 0, 0, 0, 0); // couture centrale
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++) kit.add(chest, brass, tiny(0.013, 0.013, 0.008), 0.032 * s, 0.075 + i * 0.075, 0.098, 0, 0, 0, 0.04);
    // épaulettes : plaque sombre + plaque ambre + deux galons
    const ex = 0.198 * s;
    kit.add(chest, plate, block(0.09, 0.016, 0.1, { c: 0.006 }), ex, 0.368, 0, 0, 0, -0.16 * s, 0.1);
    kit.add(chest, brass, tiny(0.096, 0.012, 0.1), ex + 0.002 * s, 0.382, 0, 0, 0, -0.16 * s, 0.06);
    kit.add(chest, rubber, tiny(0.088, 0.006, 0.012), ex + 0.002 * s, 0.39, 0.02, 0, 0, -0.16 * s, 0);
    kit.add(chest, rubber, tiny(0.088, 0.006, 0.012), ex + 0.002 * s, 0.39, -0.02, 0, 0, -0.16 * s, 0);
  }
  // insigne de la Corporation (sein gauche : losange ambre) et barrettes de grade cyan
  kit.add(chest, brass, tiny(0.045, 0.045, 0.006), 0.1, 0.27, 0.097, 0, 0, Math.PI / 4, 0.04);
  kit.add(chest, dark, tiny(0.014, 0.014, 0.004), 0.1, 0.27, 0.1, 0, 0, Math.PI / 4, 0);
  for (let i = 0; i < 3; i++) kit.add(chest, cyan, tiny(0.05, 0.007, 0.004), -0.1, 0.285 - i * 0.017, 0.097, 0, 0, 0, 0);
  // col haut
  const collar = prism(0.07, 0.084, 0.06, 8);
  collar.scale(1, 1, 0.86);
  kit.add(chest, cloth, collar, 0, 0.378, 0, 0, Math.PI / 8, 0, 0.08);
  for (const s of [1, -1]) {
    kit.add(chest, brass, tiny(0.022, 0.03, 0.006), 0.048 * s, 0.38, 0.066, 0, 0.5 * s, 0, 0.04);
  }

  // ---------------------------------------------------------------- cou, tête
  const neck = bone(chest, 0, 0.38, 0);
  kit.add(neck, skin, block(0.058, 0.09, 0.062, { c: 0.01 }), 0, 0.045, 0, 0, 0, 0, 0.05);
  const head = bone(neck, 0, 0.11, 0); // 1,61 m : origine de la tête (crâne vers +0,17)
  head.scale.setScalar(1.07);

  kit.add(head, skin, block(0.138, 0.13, 0.168, { wt: 0.114, dt: 0.142, c: 0.035 }), 0, 0.095, -0.003, 0, 0, 0, 0.05); // crâne
  kit.add(head, skin, block(0.108, 0.05, 0.15, { wt: 0.128, dt: 0.16, c: 0.015 }), 0, 0.012, 0, 0, 0, 0, 0.05); // milieu du visage
  kit.add(head, skin, tiny(0.1, 0.01, 0.02), 0, 0.059, 0.082, 0, 0, 0, 0.05); // arcade
  // nez : arête et pointe
  kit.add(head, skin, block(0.014, 0.046, 0.024, { wt: 0.01, dt: 0.014, c: 0.003 }), 0, 0.026, 0.082, 0.12, 0, 0, 0.04);
  kit.add(head, skin, tiny(0.018, 0.012, 0.02), 0, 0.003, 0.089, 0, 0, 0, 0.04);
  // pommettes marquées + oreilles
  for (const s of [1, -1]) {
    const k = F.cheek;
    kit.add(head, skin, block(0.028, 0.022 * k, 0.022, { wt: 0.022, c: 0.005 }), 0.053 * s, 0.03, 0.064, 0, 0.45 * s, 0, 0.04);
    kit.add(head, skin, tiny(0.012, 0.04, 0.026), 0.0705 * s, 0.045, -0.008, 0, 0, 0.1 * s, 0.04);
    // orbite, blanc, iris, pupille (regard froid, pupille petite)
    const ex = 0.032 * s;
    kit.add(head, socket, tiny(0.042, 0.02, 0.008), ex, 0.0455, 0.0845, 0, 0, 0, 0);
    kit.add(head, white, tiny(0.034, 0.012, 0.006), ex, 0.0455, 0.0875, 0, 0, 0, 0);
    kit.add(head, iris, tiny(0.015, 0.012, 0.006), ex - 0.0005 * s, 0.0455, 0.0905, 0, 0, 0, 0);
    kit.add(head, dark, tiny(0.005, 0.005, 0.005), ex - 0.0005 * s, 0.0455, 0.0935, 0, 0, 0, 0);
  }
  // bouche : fond sombre derrière les lèvres (visible quand la mâchoire s'ouvre)
  kit.add(head, dark, tiny(0.028, 0.012, 0.006), 0, -0.0345, 0.068, 0, 0, 0, 0);

  // paupières : pivot en haut de l'œil, bloc suspendu ; l'échelle verticale ferme l'œil
  const lids: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const lid = bone(head, 0.032 * s, 0.0535, 0.0885);
    kit.add(lid, skin, tiny(0.036, 0.022, 0.008), 0, -0.011, 0, 0, 0, 0, 0.02);
    lid.scale.y = F.lid;
    lids.push(lid);
  }
  // sourcils : coins internes plus bas (sévérité)
  const brows: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const b = bone(head, 0.033 * s, 0.066, 0.0875);
    b.rotation.z = BROW * s;
    kit.add(b, brow, block(0.042, variant === 1 ? 0.005 : 0.0055, 0.012, { c: 0.003 }), 0, 0, 0, 0, 0, 0, 0.02);
    brows.push(b);
  }
  // ligne de bouche : lèvres serrées
  kit.add(head, dark, tiny(0.03, 0.0012, 0.004), 0, -0.0292, 0.0762, 0, 0, 0, 0);
  // lèvre supérieure (os propre : elle remonte à peine en parlant)
  const lipU = bone(head, 0, LIPY, 0.0735);
  kit.add(lipU, lips, tiny(0.032, 0.0065, 0.009), 0, 0, 0, 0, 0, 0, 0.02);

  // mâchoire : charnière derrière la joue
  const JY = -0.005;
  const JZ = -0.015;
  const jaw = bone(head, 0, JY, JZ);
  const jb = (y: number, z: number): [number, number] => [y - JY, z - JZ]; // coordonnées tête -> mâchoire
  {
    const [jy, jz] = jb(-0.041, 0);
    kit.add(jaw, skin, block(0.05, 0.072, 0.115, { wt: 0.108, dt: 0.145, c: 0.015 }), 0, jy, jz, 0, 0, 0, 0.05);
    const [cy, cz] = jb(-0.066, 0.062);
    kit.add(jaw, skin, block(0.02, 0.02, 0.02, { c: 0.005 }), 0, cy, cz, 0, 0, 0, 0.04);
    const [ly, lz] = jb(-0.0335, 0.0725);
    kit.add(jaw, lips, tiny(0.03, 0.008, 0.009), 0, ly, lz, 0, 0, 0, 0.02);
  }

  // ---------------------------------------------------------------- cheveux et marques propres à la variante
  if (variant === 0) {
    // cheveux tirés, chignon strict
    kit.add(head, hair, block(0.15, 0.09, 0.19, { wt: 0.126, dt: 0.166, c: 0.035 }), 0, 0.135, -0.006, 0, 0, 0, 0.1);
    for (const s of [1, -1]) kit.add(head, hair, block(0.014, 0.085, 0.13, { c: 0.004 }), 0.0665 * s, 0.083, -0.012, 0, 0, 0.06 * s, 0.1); // tempes tirées
    kit.add(head, hair, block(0.14, 0.14, 0.045, { c: 0.015 }), 0, 0.065, -0.09, 0, 0, 0, 0.1);
    kit.add(head, hair, block(0.085, 0.07, 0.075, { c: 0.02 }), 0, 0.165, -0.108, 0.25, 0, 0, 0.1); // chignon haut
    kit.add(head, brass, tiny(0.09, 0.008, 0.01), 0, 0.165, -0.108, 0, 0, 0, 0.05); // épingle
    // rides du nasogénien, très discrètes
    for (const s of [1, -1]) kit.add(head, fine, tiny(0.003, 0.03, 0.003), 0.031 * s, -0.012, 0.0765, 0, 0, 0.35 * s, 0);
  } else if (variant === 1) {
    // plus âgée : cheveux gris tirés, petit chignon bas, mèche claire échappée
    kit.add(head, hair, block(0.146, 0.076, 0.18, { wt: 0.124, dt: 0.158, c: 0.035 }), 0, 0.131, -0.008, 0, 0, 0, 0.1);
    for (const s of [1, -1]) kit.add(head, hair, block(0.012, 0.075, 0.12, { c: 0.004 }), 0.0665 * s, 0.085, -0.012, 0, 0, 0.06 * s, 0.1);
    kit.add(head, hair, block(0.15, 0.105, 0.045, { c: 0.015 }), 0, 0.07, -0.092, 0, 0, 0, 0.1);
    kit.add(head, hair, block(0.062, 0.05, 0.05, { c: 0.015 }), 0, 0.03, -0.12, 0, 0, 0, 0.1);
    const lock = mat('cloth', '#cfd2da');
    kit.add(head, lock, block(0.018, 0.06, 0.01, { wt: 0.01, c: 0.003 }), 0.03, 0.098, 0.086, 0.1, 0.1, -0.3, 0.06);
    // rides : front, pattes d'oie, sillons
    for (const y of [0.082, 0.092]) kit.add(head, fine, tiny(0.07, 0.003, 0.003), 0, y, 0.0875, 0, 0, 0, 0);
    for (const s of [1, -1]) {
      kit.add(head, fine, tiny(0.03, 0.003, 0.003), 0.032 * s, 0.034, 0.0845, 0, 0, 0, 0);
      kit.add(head, fine, tiny(0.003, 0.034, 0.003), 0.032 * s, -0.012, 0.0765, 0, 0, 0.35 * s, 0);
      kit.add(head, fine, tiny(0.003, 0.03, 0.003), 0.026 * s, -0.052, 0.07, 0, 0, -0.2 * s, 0);
    }
    // fines lunettes rectangulaires
    const fr = dark;
    for (const s of [1, -1]) {
      const x = 0.032 * s;
      kit.add(head, glass, tiny(0.04, 0.026, 0.003), x, 0.0455, 0.0955, 0, 0, 0, 0);
      kit.add(head, fr, tiny(0.044, 0.003, 0.004), x, 0.0595, 0.0955, 0, 0, 0, 0);
      kit.add(head, fr, tiny(0.044, 0.003, 0.004), x, 0.0315, 0.0955, 0, 0, 0, 0);
      kit.add(head, fr, tiny(0.003, 0.03, 0.004), x + 0.021 * s, 0.0455, 0.0955, 0, 0, 0, 0);
      kit.add(head, fr, tiny(0.003, 0.03, 0.004), x - 0.021 * s, 0.0455, 0.0955, 0, 0, 0, 0);
      kit.add(head, fr, tiny(0.003, 0.003, 0.1), 0.0745 * s, 0.056, 0.047, 0, 0, 0, 0); // branche
    }
    kit.add(head, fr, tiny(0.012, 0.003, 0.004), 0, 0.054, 0.0955, 0, 0, 0, 0); // pont
  } else {
    // plus jeune : dessus tiré en queue haute, tempes rasées, cicatrice à la pommette gauche
    kit.add(head, hair, block(0.108, 0.07, 0.178, { wt: 0.088, dt: 0.158, c: 0.025 }), 0, 0.14, -0.004, 0, 0, 0, 0.1);
    kit.add(head, hair, block(0.08, 0.1, 0.04, { c: 0.012 }), 0, 0.1, -0.09, 0, 0, 0, 0.1);
    kit.add(head, hair, block(0.04, 0.12, 0.04, { wt: 0.052, dt: 0.052, c: 0.01 }), 0, 0.13, -0.135, -0.55, 0, 0, 0.1);
    const stubble = mat('flat', '#3a3340');
    for (const s of [1, -1]) kit.add(head, stubble, tiny(0.004, 0.045, 0.11), 0.0635 * s, 0.083, -0.012, 0, 0, 0.1 * s, 0);
    const scar = mat('flat', '#e9b0a6');
    kit.add(head, scar, tiny(0.005, 0.062, 0.004), 0.058, 0.026, 0.0795, 0, 0.35, -0.5, 0);
    kit.add(head, scar, tiny(0.014, 0.003, 0.003), 0.056, 0.028, 0.08, 0, 0.35, 0.1, 0);
  }

  // ---------------------------------------------------------------- bras
  const SH = 0.19;
  const shoulders: THREE.Group[] = [];
  const elbows: THREE.Group[] = [];
  const wrists: THREE.Group[] = [];
  for (const s of [1, -1]) {
    const sh = bone(chest, SH * s, 0.34, 0);
    const el = bone(sh, 0, -UPPER, 0);
    const wr = bone(el, 0, -FORE, 0);
    kit.add(sh, cloth, block(0.1, 0.07, 0.1, { c: 0.02 }), 0, 0.0, 0, 0, 0, 0, 0.1);
    kit.add(sh, cloth, block(0.082, 0.31, 0.088, { wt: 0.092, dt: 0.095, c: 0.015 }), 0, -0.14, 0, 0, 0, 0, 0.1);
    kit.add(el, cloth, block(0.085, 0.05, 0.09, { c: 0.015 }), 0, 0, 0, 0, 0, 0, 0.1);
    kit.add(el, cloth, block(0.062, 0.27, 0.07, { wt: 0.078, dt: 0.082, c: 0.014 }), 0, -0.125, 0, 0, 0, 0, 0.1);
    kit.add(el, brass, tiny(0.07, 0.018, 0.074), 0, -0.222, 0, 0, 0, 0, 0.06); // galon de manchette
    // gant
    kit.add(wr, rubber, block(0.056, 0.1, 0.046, { wt: 0.064, dt: 0.05, c: 0.012 }), 0, -0.04, 0, 0, 0, 0, 0.1);
    kit.add(wr, rubber, block(0.02, 0.05, 0.026, { c: 0.006 }), -0.03 * s, -0.025, 0.012, 0, 0, 0.2 * s, 0.1);
    shoulders.push(sh);
    elbows.push(el);
    wrists.push(wr);
  }
  // module de poignet gauche (côté +x) : boîtier + écran
  const screenTex = screenTexture();
  const screenGeo = new THREE.PlaneGeometry(0.042, 0.036);
  const screenMat: THREE.Material = holoMat
    ? holoMaterial(HOLO, 0.55)
    : ps1(new THREE.MeshBasicMaterial({ map: screenTex, color: new THREE.Color(0.1, 0.1, 0.1) }));
  owned.push(screenMat);
  kit.add(wrists[0], rubber, tiny(0.058, 0.056, 0.016), 0, 0.02, 0.0395, 0, 0, 0, 0.05);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, 0.02, 0.0485);
  wrists[0].add(screen);

  const meshCount = kit.build() + 1;

  // ---------------------------------------------------------------- poses des bras (repère du buste)
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const S0 = v(SH, 0.34, 0);
  const rest = [
    armPose(S0, v(0.205, 0.055, -0.06), v(-0.04, -0.01, -0.135)),
    armPose(v(-SH, 0.34, 0), v(-0.205, 0.055, -0.06), v(0.04, -0.01, -0.135)),
  ];
  // consultation : avant-bras levé devant le buste, écran face au visage
  const raiseS = aim(v(0.01, -0.26, 0.13));
  const raiseE = aim(v(-0.8, 0.5, 0.3).applyQuaternion(raiseS.clone().invert()));
  for (let i = 0; i < 2; i++) {
    shoulders[i].quaternion.copy(rest[i].s);
    elbows[i].quaternion.copy(rest[i].e);
  }

  // ---------------------------------------------------------------- animation
  const tmp = new THREE.Vector3();
  const base = new THREE.Vector3();
  const colorOff = new THREE.Color(HOLO);
  const colorOn = new THREE.Color(AMBER);
  let tm = 0;
  let yaw = 0;
  let pitch = 0;
  // clignements
  let blinkIn = 1.5 + Math.random() * 2;
  let blinking = false;
  let blinkP = 0;
  let blinkDur = 0.15;
  // consultation du poignet
  let nextConsult = opts.firstConsult ?? 5 + Math.random() * 4;
  let consultT = -1;
  let consultK = 0;
  let screenK = 0;
  const CONSULT_LEN = 5;
  // parole
  let talking = false;
  let open = 0;
  let sylT = 0;
  let sylTarget = 0;
  let stern = 0;

  function update(t: number, dt: number, look?: THREE.Vector3 | null) {
    tm += dt;
    const kk = (r: number) => 1 - Math.exp(-dt * r);

    // respiration minime
    const b = Math.sin(t * 1.35);
    chest.scale.set(1 + 0.005 * b, 1 + 0.003 * b, 1 + 0.012 * b);

    // regard : la tête suit l'opérateur (< 9 m), limitée à ±60°
    let ty = 0.035 * Math.sin(t * 0.37);
    let tp = 0.015 * Math.sin(t * 0.51);
    if (look) {
      root.updateWorldMatrix(true, false);
      base.setFromMatrixPosition(root.matrixWorld);
      if (base.distanceTo(look) < 9) {
        tmp.copy(look);
        root.worldToLocal(tmp);
        const h = Math.hypot(tmp.x, tmp.z);
        const raw = Math.atan2(tmp.x, tmp.z);
        if (h > 0.05 && Math.abs(raw) < 2.4) {
          ty = clamp(raw, -1.047, 1.047);
          tp = clamp(-Math.atan2(tmp.y - 1.66, h), -0.35, 0.35);
        }
      }
    }
    yaw += (ty - yaw) * kk(2.2);
    pitch += (tp - pitch) * kk(2.2);

    // consultation du poignet
    if (consultT < 0 && !talking && tm >= nextConsult) consultT = 0;
    if (consultT >= 0) {
      consultT += dt;
      if (consultT >= CONSULT_LEN) {
        consultT = -1;
        nextConsult = tm + 8 + Math.random() * 8;
      }
    }
    const want = consultT >= 0 && consultT < CONSULT_LEN - 0.9 ? 1 : 0;
    consultK += (want - consultK) * kk(3.2);
    const e = smooth(clamp(consultK, 0, 1));
    shoulders[0].quaternion.copy(rest[0].s).slerp(raiseS, e);
    elbows[0].quaternion.copy(rest[0].e).slerp(raiseE, e);
    screenK += ((consultK > 0.7 ? 1 : 0) - screenK) * kk(9);

    neck.rotation.set(pitch * 0.3 + 0.1 * e, yaw * 0.4, 0);
    head.rotation.set(pitch * 0.7 + 0.2 * e, yaw * 0.6, 0);

    // clignements irréguliers (parfois doubles) ; paupières mi-closes en regardant l'écran
    blinkIn -= dt;
    if (!blinking && blinkIn <= 0) {
      blinking = true;
      blinkP = 0;
      blinkDur = 0.13 + Math.random() * 0.06;
    }
    let closure = 0;
    if (blinking) {
      blinkP += dt / blinkDur;
      closure = Math.sin(Math.PI * clamp(blinkP, 0, 1));
      if (blinkP >= 1) {
        blinking = false;
        blinkIn = Math.random() < 0.15 ? 0.2 : 2 + Math.random() * 5.5;
      }
    }
    const lidScale = clamp(F.lid + 0.1 * e + (1 - F.lid) * closure, 0, 1);
    lids[0].scale.y = lidScale;
    lids[1].scale.y = lidScale;

    // élocution sèche : mâchoire et lèvres bougent peu
    if (talking) {
      sylT -= dt;
      if (sylT <= 0) {
        sylT = 0.09 + Math.random() * 0.15;
        sylTarget = Math.random() < 0.22 ? 0.05 : 0.3 + Math.random() * 0.6;
      }
    } else sylTarget = 0;
    open += (sylTarget - open) * kk(talking ? 20 : 10);
    jaw.rotation.x = open * 0.11;
    lipU.position.y = LIPY + open * 0.0012;
    lipU.scale.x = 1 - open * 0.09;
    stern += ((talking ? 1 : 0) - stern) * kk(4);
    for (let i = 0; i < 2; i++) {
      const s = i === 0 ? 1 : -1;
      brows[i].rotation.z = (BROW + 0.04 * stern) * s;
      brows[i].position.y = 0.066 - 0.001 * stern;
    }

    // écran du poignet
    if (holoMat) {
      const m = screenMat as THREE.ShaderMaterial;
      m.uniforms.uTime.value = t;
      m.uniforms.uAlpha.value = 0.1 + 0.7 * screenK;
      m.uniforms.uColor.value.copy(colorOff).lerp(colorOn, screenK);
      holoMat.uniforms.uTime.value = t;
      // le visage se lit de face : direction du regard en repère monde
      head.getWorldDirection(faceFwd);
      for (const fm of faceMats) {
        fm.uniforms.uTime.value = t;
        (fm.uniforms.uFwd.value as THREE.Vector3).copy(faceFwd);
      }
    } else {
      const flick = 0.92 + 0.08 * Math.sin(t * 31);
      (screenMat as THREE.MeshBasicMaterial).color.setScalar(0.1 + 0.9 * screenK * flick);
    }
  }

  return {
    root,
    head,
    update,
    talk(on: boolean) {
      talking = on;
    },
    consult() {
      if (consultT < 0) consultT = 0;
    },
    dispose() {
      for (const g of kit.geos) g.dispose();
      screenGeo.dispose();
      screenTex.dispose();
      for (const m of owned) m.dispose();
      void meshCount;
    },
  };
}
