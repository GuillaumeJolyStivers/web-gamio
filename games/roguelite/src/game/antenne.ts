import * as THREE from 'three';
import { feature } from '../core/features';
import type { MetaSave } from '../core/save';
import type { ZoneId } from '../data/zones';
import { hubRect } from './hub';
import { tr } from '../core/i18n';

/** Mât de l'antenne, dans la coursive d'observation (extrémité est, contre les baies). */
export const ANTENNE_X = 84;
export const antenneZ = () => hubRect('coursive').z0 + 1.8;

// v3.1, étape 6 : la fin secrète « sauver Pell ». État de la quête de l'antenne pirate (pièces,
// fréquence, montage au Berceau) et modèles des pièces trouvées en run. Tout est dans les
// drapeaux de meta.story.flags (`antenne:*`, `freq:*`) : une ancienne sauvegarde n'en a aucun,
// donc aucune migration. Voir DESIGN.md, « La fin secrète ».

export type PieceId = 1 | 2 | 3;

export interface PieceDef {
  id: PieceId;
  name: string;
  zone: ZoneId;
  /** Indice de Pell (chronique, scène de la puce). */
  hint: string;
  /** Ce que Pell dit quand elle est montée. */
  mounted: string;
}

export const PIECES: PieceDef[] = [
  {
    id: 1, name: 'Parabole de relais', zone: 'colonie',
    hint: 'Les colons avaient des paraboles de relais sur tous les toits d\'Aube-Grise. Une a survécu, loin de tout, dans une salle isolée.',
    mounted: 'Une parabole de relais. Elle a la rouille d\'Aube-Grise, mais pas la Dérive : elle ne pointait pas vers le sol, celle-là. Je la monte dans la coursive.',
  },
  {
    id: 2, name: 'Bobine d\'émission', zone: 'ruche',
    hint: 'Une bobine d\'émission de la station-relais, avalée par la Ruche. Elle est prise dans un cocon, au fond d\'une salle écartée. On ne la prend pas sans réveiller ce qui la garde.',
    mounted: 'La bobine. Elle était dans un cocon ? Ça sent la Ruche. Dix minutes de javel et je l\'enroule autour du mât.',
  },
  {
    id: 3, name: 'Amplificateur à cristal', zone: 'cite',
    hint: 'Les Bâtisseurs taillaient des cristaux pour porter leur voix à travers la roche. Un amplificateur dort sur un socle, dans une salle de la Cité que personne ne traverse. Il ne brille que de près.',
    mounted: 'Un cristal de la Cité, taillé pour porter une voix à travers onze kilomètres de roche. Ces gens faisaient des radios avec des cailloux. On a presque une antenne.',
  },
];

/** Fréquence du canal d'alerte du Conseil de la Charte, cinq chiffres. */
export const FREQ = [3, 1, 7, 6, 4];

export interface FragmentDef {
  n: 1 | 2 | 3 | 4;
  kind: 'inscription' | 'echo';
  /** Drapeau (inscription) ou identifiant d'écho. */
  key: string;
  where: string;
  /** Ce que le fragment dit, une fois trouvé. */
  text: string;
}

export const FRAGMENTS: FragmentDef[] = [
  { n: 1, kind: 'inscription', key: 'freq:1', where: 'un pochoir de la Station Kessler-9, sur un mur de salle', text: '« CHARTE — CANAL D\'ALERTE : 3 · 1 · · · » : les deux premiers chiffres.' },
  { n: 2, kind: 'echo', key: 'colonie:appel', where: 'un écho de la Colonie Aube-Grise : l\'appel de détresse qu\'on a fait taire', text: '« Canal trente et un, fenêtre sept » : le troisième chiffre est 7.' },
  { n: 3, kind: 'inscription', key: 'freq:3', where: 'un graffiti de la Cité Close, au mur', text: '« POUR APPELER DEHORS : LE SIX D\'ABORD » : le quatrième chiffre est 6.' },
  { n: 4, kind: 'echo', key: 'puits:r0001', where: 'un écho du Puits : R-0001, la Première, qui a tout essayé', text: '« … puis le quatre » : le cinquième chiffre est 4.' },
];

export const antFlag = (k: string) => `antenne:${k}`;
const flags = (m: MetaSave) => m.story.flags;

/** La quête est lancée par la puce de Pell (scène « antenne:puce », après la séance 3 du labo). */
export const questOn = (m: MetaSave) => feature('v3') && !!flags(m)[antFlag('quete')];
export const hasPiece = (m: MetaSave, n: PieceId) => !!flags(m)[antFlag(`p${n}`)];
export const pieceCount = (m: MetaSave) => PIECES.filter(p => hasPiece(m, p.id)).length;
export const antennaMounted = (m: MetaSave) => questOn(m) && pieceCount(m) === PIECES.length;
export const freqFound = (m: MetaSave) => !!flags(m)[antFlag('freq')];
/** L'antenne est montée et la fréquence trouvée : la troisième option de la finale existe. */
export const antennaReady = (m: MetaSave) => antennaMounted(m) && freqFound(m);

export function fragmentFound(m: MetaSave, f: FragmentDef): boolean {
  return f.kind === 'echo' ? m.story.echoes.includes(f.key) : !!flags(m)[f.key];
}
export const fragmentCount = (m: MetaSave) => FRAGMENTS.filter(f => fragmentFound(m, f)).length;

/** Pièce de la zone, si elle est encore à trouver. */
export function pieceForZone(m: MetaSave, zone: ZoneId): PieceDef | null {
  if (!questOn(m)) return null;
  const p = PIECES.find(x => x.zone === zone);
  return p && !hasPiece(m, p.id) ? p : null;
}

/**
 * Répliques de réveil : Pell commente chaque pièce nouvelle montée dans la coursive (drapeau
 * `antenne:vu:<n>`), puis l'Intendance remarque la structure. Marque comme annoncé ; à sauvegarder
 * par l'appelant.
 */
export function antennaLines(m: MetaSave): [string, string][] {
  if (!questOn(m)) return [];
  const out: [string, string][] = [];
  const f = flags(m);
  for (const p of PIECES) {
    if (!hasPiece(m, p.id) || f[antFlag(`vu:${p.id}`)]) continue;
    f[antFlag(`vu:${p.id}`)] = Date.now();
    out.push(['pell', p.mounted]);
  }
  if (out.length && antennaMounted(m) && !f[antFlag('vu:tout')]) {
    f[antFlag('vu:tout')] = Date.now();
    out.push(['intendance', tr('Structure non conforme détectée dans la coursive d\'observation.')]);
    out.push(['pell', freqFound(m) ? tr('Elle est déclarée comme une rampe de maintenance. Elle écoute le bon canal. Il ne reste qu\'à la faire parler.') : tr('Elle est déclarée comme une rampe de maintenance. Il lui manque la fréquence : va voir la console, et ouvre l\'œil, là-bas.')]);
  }
  return out;
}

// ---------------------------------------------------------------- pièces dans les étages

export interface PieceModel {
  group: THREE.Group;
  glow: THREE.MeshBasicMaterial;
  /** Matériau clair qui s'illumine quand on approche (signal faible → net). */
  dispose(): void;
}

/** Modèle d'une pièce trouvée en run (posée contre un mur, face vers la salle). */
export function buildPieceModel(piece: PieceId, color: number): PieceModel {
  const g = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const geo = <T extends THREE.BufferGeometry>(x: T) => (geos.push(x), x);
  const mat = <T extends THREE.Material>(x: T) => (mats.push(x), x);
  const glow = mat(new THREE.MeshBasicMaterial({ color }));
  const metal = mat(new THREE.MeshStandardMaterial({ color: 0x3a424c, roughness: 0.5, metalness: 0.7 }));
  const rust = mat(new THREE.MeshStandardMaterial({ color: 0x6a4a34, roughness: 0.9, metalness: 0.2 }));
  const mesh = (gm: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
    const o = new THREE.Mesh(gm, m);
    o.position.set(x, y, z);
    o.rotation.x = rx;
    g.add(o);
    return o;
  };
  if (piece === 1) {
    // parabole dans sa caisse de transport, bâchée à moitié
    mesh(geo(new THREE.BoxGeometry(1.5, 0.5, 1.0)), rust, 0, 0.25, 0);
    mesh(geo(new THREE.SphereGeometry(0.85, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.4)), mat(new THREE.MeshStandardMaterial({ color: 0xb8c0c8, roughness: 0.45, metalness: 0.5 })), 0, 0.85, 0.05, -Math.PI / 2 + 0.55);
    mesh(geo(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6)), metal, 0, 1.3, 0.38, 0.5);
    mesh(geo(new THREE.BoxGeometry(0.14, 0.06, 0.04)), glow, 0.5, 0.52, 0.52);
  } else if (piece === 2) {
    // bobine prise dans un cocon de tissu vivant
    const flesh = mat(new THREE.MeshStandardMaterial({ color: 0x3f5a3a, roughness: 1, flatShading: true }));
    const cocoon = mesh(geo(new THREE.SphereGeometry(0.7, 8, 6)), flesh, 0, 0.8, 0);
    cocoon.scale.set(1, 1.35, 0.9);
    for (let k = 0; k < 5; k++) mesh(geo(new THREE.TorusGeometry(0.34, 0.05, 5, 12)), glow, 0, 0.75 + (k - 2) * 0.17, 0.52, Math.PI / 2 - 0.4);
    for (let k = 0; k < 4; k++) mesh(geo(new THREE.DodecahedronGeometry(0.15 + (k % 2) * 0.05, 0)), flesh, Math.sin(k * 2.1) * 0.6, 0.15, Math.cos(k * 2.1) * 0.35);
  } else {
    // cristal bâtisseur sur son socle de pierre
    mesh(geo(new THREE.CylinderGeometry(0.4, 0.5, 0.7, 6)), mat(new THREE.MeshStandardMaterial({ color: 0x8a8274, roughness: 0.9 })), 0, 0.35, 0);
    const c = mesh(geo(new THREE.OctahedronGeometry(0.34)), glow, 0, 1.15, 0);
    c.scale.y = 1.9;
    c.name = 'spin';
    mesh(geo(new THREE.TorusGeometry(0.5, 0.025, 4, 20)), glow, 0, 0.78, 0, Math.PI / 2);
  }
  const halo = mesh(geo(new THREE.CircleGeometry(1.1, 18)), mat(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })), 0, 0.03, 0, -Math.PI / 2);
  halo.name = 'halo';
  return {
    group: g,
    glow,
    dispose() {
      for (const x of geos) x.dispose();
      for (const x of mats) x.dispose();
    },
  };
}
