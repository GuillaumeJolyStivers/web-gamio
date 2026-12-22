// Hôtes redessinés (v3.2.3) : refonte des chara-designs illisibles relevés par l'analyse des 25 boss.
// Principes : une silhouette lisible de loin, un point focal (souvent ce qui reste d'humain, en blanc d'os),
// une couleur signature (la lueur de la zone, glowMat), de grandes formes. Le socle commun (contour encré,
// lueur qui respire, relève des corps sombres) est appliqué ensuite par enemyModels.stylizeBoss.
// Échelle : mètres, avant l'échelle du boss (×1,3) ; l'avant est +z. Zones de touche : BOSS_FIT (enemies.ts).
import * as THREE from 'three';
import type { CiteKit } from './enemyModels';

export const HOSTS_V2 = new Set<string>(['surgeon', 'choir', 'governor', 'twins', 'matrone', 'firsthost', 'macon', 'ecoute', 'ilunga']);

export function buildHost(model: string, k: CiteKit): boolean {
  if (!HOSTS_V2.has(model)) return false;
  ({ surgeon, choir, governor, twins, matrone, firsthost, macon, ecoute, ilunga } as Record<string, (k: CiteKit) => void>)[model](k);
  return true;
}

// --- outils ------------------------------------------------------------------------------------------

/** Matériau propre au modèle (standard : il clignote à l'impact et reçoit le socle commun). */
function xm(k: CiteKit, color: number, o: { rough?: number; emissive?: number; ei?: number; metal?: number; opacity?: number; side?: THREE.Side } = {}) {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.7,
    metalness: o.metal ?? 0.1,
    flatShading: true,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissive ? (o.ei ?? 0.8) : 0,
    transparent: o.opacity !== undefined,
    opacity: o.opacity ?? 1,
    depthWrite: o.opacity === undefined,
    side: o.side ?? THREE.FrontSide,
  });
  k.extra.push(m);
  return m;
}
/** Peau, os : ce qui reste d'humain, clair et légèrement lumineux (le point focal). */
const skinOf = (k: CiteKit) => xm(k, 0xe8dccd, { rough: 0.8, emissive: 0x3a3028, ei: 1 });
/** Segment tronconique entre deux points. */
function seg(k: CiteKit, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, m: THREE.Material, sides = 6) {
  const d = new THREE.Vector3().subVectors(b, a);
  const o = new THREE.Mesh(k.cyl(+r1.toFixed(2), +r0.toFixed(2), +d.length().toFixed(2), sides), m);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * Silhouette humaine simple (blanc d'os) : bassin, torse, épaules, cou, tête. Renvoie le groupe et la
 * hauteur de la tête (pour les zones de touche). `s` : échelle (1 = 1,8 m).
 */
function figure(k: CiteKit, skin: THREE.Material, s = 1, o: { arms?: 'down' | 'up' | 'open' | 'none'; legs?: boolean } = {}) {
  const { mesh, cyl, box, blob } = k;
  const g = new THREE.Group();
  if (o.legs !== false) for (const x of [-0.13, 0.13]) g.add(mesh(cyl(0.09, 0.07, 0.85, 5), skin, x, 0.45, 0));
  g.add(mesh(cyl(0.2, 0.17, 0.3, 6), skin, 0, 0.95, 0));
  const t = mesh(cyl(0.26, 0.18, 0.6, 6), skin, 0, 1.3, 0);
  t.scale.set(1, 1, 0.65);
  g.add(t);
  g.add(mesh(box(0.56, 0.1, 0.22), skin, 0, 1.6, 0));
  g.add(mesh(cyl(0.06, 0.07, 0.12, 5), skin, 0, 1.68, 0));
  const h = mesh(blob(0.13, 201), skin, 0, 1.82, 0.01);
  h.scale.set(0.85, 1.1, 0.95);
  g.add(h);
  const arms = o.arms ?? 'down';
  if (arms !== 'none') {
    for (const sd of [-1, 1]) {
      const a = new THREE.Group();
      a.position.set(sd * 0.29, 1.58, 0);
      const rz = arms === 'down' ? sd * 0.18 : arms === 'up' ? sd * (Math.PI - 0.35) : sd * 1.25;
      a.rotation.z = rz;
      a.add(mesh(cyl(0.055, 0.045, 0.62, 5), skin, 0, -0.31, 0));
      g.add(a);
    }
  }
  g.scale.setScalar(s);
  return { g, headY: 1.82 * s };
}

// --- Station ------------------------------------------------------------------------------------------

// Dr Hélène Varga — la médecin dans sa propre cuve de soins : on la voit enfin, pâle, en suspension dans
// une colonne de liquide lumineux ; au-dessus, l'auréole d'un scialytique (lampe opératoire) ; six bras
// chirurgicaux articulés aux lames lumineuses rayonnent depuis la couronne de la cuve.
function surgeon(k: CiteKit) {
  const { mesh, cyl, cone, tor, sph, box, body, glowMat, mat, dark, trim, legs } = k;
  const skin = skinOf(k);
  const fluid = xm(k, 0x9fe8ff, { rough: 0.1, emissive: 0x2aa8d8, ei: 0.9, opacity: 0.35 });
  const lampGlass = xm(k, 0xfff6e0, { rough: 0.2, emissive: 0xfff0c8, ei: 1.6 });
  // socle médical et pieds lumineux
  body.add(mesh(cyl(1.5, 1.8, 0.5, 10), dark, 0, 0.25, 0));
  body.add(mesh(cyl(1.25, 1.35, 0.35, 10), mat, 0, 0.68, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    body.add(mesh(box(0.3, 0.12, 0.6), glowMat, Math.cos(a) * 1.55, 0.52, Math.sin(a) * 1.55, 0, -a, 0));
  }
  // la cuve : colonne de liquide, anneaux de maintien, couronne
  body.add(mesh(cyl(1.0, 1.0, 3.2, 12), fluid, 0, 2.45, 0));
  for (const y of [0.9, 4.05]) body.add(mesh(cyl(1.15, 1.15, 0.3, 12), mat, 0, y, 0));
  for (const y of [1.6, 2.5, 3.4]) body.add(mesh(tor(1.03, 0.04), trim, 0, y, 0, Math.PI / 2));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    body.add(mesh(box(0.12, 3.2, 0.12), dark, Math.cos(a) * 1.08, 2.45, Math.sin(a) * 1.08));
  }
  // elle : en suspension, bras le long du corps, cheveux qui flottent vers le haut
  const f = figure(k, skin, 1.25, { arms: 'open' });
  f.g.position.set(0, 1.05, 0.05);
  body.add(f.g);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    body.add(mesh(cone(0.05, 0.6, 3), skin, Math.cos(a) * 0.12, 3.55, Math.sin(a) * 0.1, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3));
  }
  body.add(mesh(box(0.22, 0.04, 0.03), glowMat, 0, 3.32, 0.19));
  // le scialytique : bras porteur, disque, couronne de lampes
  body.add(mesh(cyl(0.12, 0.16, 1.4, 6), dark, 0, 4.9, -0.4, -0.35));
  const lamp = new THREE.Group();
  lamp.position.set(0, 5.75, 0.15);
  lamp.rotation.x = 0.25;
  lamp.add(mesh(cyl(1.5, 1.1, 0.35, 14), mat, 0, 0, 0));
  lamp.add(mesh(cyl(1.15, 1.15, 0.06, 14), lampGlass, 0, -0.2, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    lamp.add(mesh(sph(0.16, 6, 4), lampGlass, Math.cos(a) * 0.75, -0.24, Math.sin(a) * 0.75));
  }
  lamp.add(mesh(tor(1.5, 0.08), glowMat, 0, 0, 0, Math.PI / 2));
  body.add(lamp);
  // six bras chirurgicaux : épaule, avant-bras, lame lumineuse (animés)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.52;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 1.15, 4.0, Math.sin(a) * 1.15);
    g.rotation.y = -a + Math.PI / 2;
    g.add(mesh(sph(0.2, 6, 4), dark, 0, 0, 0));
    g.add(seg(k, V(0, 0, 0), V(0, 0.5, 1.3), 0.11, 0.09, mat, 5));
    g.add(mesh(sph(0.14, 6, 4), trim, 0, 0.5, 1.3));
    g.add(seg(k, V(0, 0.5, 1.3), V(0, -0.9, 2.1), 0.08, 0.06, mat, 5));
    g.add(seg(k, V(0, -0.9, 2.1), V(0, -1.6, 2.3), 0.07, 0.01, glowMat, 4));
    body.add(g);
    legs.push(g);
  }
  k.muzzle.position.set(0, 3.0, 1.2);
}

// Le Quart de nuit — six membres d'équipage soudés autour d'une colonne de câbles : six bustes pâles bien
// visibles, tournés vers l'extérieur, sur deux étages ; une bande de lumière sur chaque visage (ils parlent
// ensemble) ; au sommet, l'anneau de la pensée commune qui tourne.
function choir(k: CiteKit) {
  const { mesh, cyl, tor, box, body, glowMat, mat, dark, trim, spinners } = k;
  const skin = skinOf(k);
  const uniform = xm(k, 0x2a3a5a, { rough: 0.6 });
  body.add(mesh(cyl(1.7, 2.0, 0.45, 8), dark, 0, 0.22, 0));
  body.add(mesh(cyl(1.3, 1.5, 0.3, 8), mat, 0, 0.6, 0));
  // colonne de câbles torsadés
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const pts = [];
    for (let y = 0; y <= 6; y++) pts.push(V(Math.cos(a + y * 0.5) * 0.35, 0.6 + y * 0.85, Math.sin(a + y * 0.5) * 0.35));
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.14, 5, false), i % 2 ? dark : mat));
  }
  for (const y of [1.6, 3.2, 4.8]) body.add(mesh(tor(0.6, 0.07), trim, 0, y, 0, Math.PI / 2));
  // six bustes : trois en bas, trois en haut, décalés ; celui du milieu, en bas, regarde le joueur
  for (let i = 0; i < 6; i++) {
    const tier = i < 3 ? 0 : 1;
    const a = (tier ? Math.PI / 3 : 0) + ((i % 3) / 3) * Math.PI * 2;
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * 0.7, tier ? 3.35 : 1.75, Math.cos(a) * 0.7);
    g.rotation.y = a;
    const f = figure(k, skin, 1.3, { arms: tier ? 'open' : 'down', legs: false });
    f.g.position.y = -1.12;
    // vestes d'uniforme
    const coat = mesh(cyl(0.38, 0.28, 0.7, 6), uniform, 0, 0.55, 0.02);
    coat.scale.set(1, 1, 0.7);
    g.add(coat);
    g.add(f.g);
    g.add(mesh(box(0.24, 0.045, 0.03), glowMat, 0, 1.25, 0.19));
    body.add(g);
  }
  // l'anneau de la pensée commune (tourne) et six fils de lumière qui le relient aux têtes
  const ring = new THREE.Group();
  ring.position.y = 5.6;
  ring.add(mesh(tor(1.7, 0.08), glowMat, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ring.add(mesh(box(0.08, 0.5, 0.08), trim, Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7));
  }
  body.add(ring);
  k.yspin(ring);
  void spinners;
  body.add(mesh(cyl(0.25, 0.5, 0.6, 8), mat, 0, 5.35, 0));
  k.muzzle.position.set(0, 2.9, 1.0);
}

// --- Colonie ------------------------------------------------------------------------------------------

// Gouverneur Sato — « la voix de la colonie » : un blindé de parade à pattes, avec une tribune ; lui, debout,
// grand et pâle, un micro devant la bouche ; deux pavillons de haut-parleurs géants (lumière dedans) et un
// étendard qui flotte.
function governor(k: CiteKit) {
  const { mesh, cyl, cone, box, sph, body, glowMat, mat, dark, trim, leg } = k;
  const skin = skinOf(k);
  const suit = xm(k, 0x2b2420, { rough: 0.6 });
  const banner = xm(k, 0xd8c8a8, { rough: 0.9, side: THREE.DoubleSide });
  // châssis de parade : caisse blindée, jupes, phares
  body.add(mesh(box(3.2, 1.2, 2.6), mat, 0, 2.2, 0));
  body.add(mesh(box(3.3, 0.2, 2.7), trim, 0, 1.6, 0));
  body.add(mesh(box(2.8, 0.5, 0.2), dark, 0, 2.2, 1.36));
  for (const s of [-1, 1]) body.add(mesh(cyl(0.2, 0.2, 0.12, 8), glowMat, s * 1.15, 2.25, 1.38, Math.PI / 2));
  for (const [x, z] of [[-1.2, 0.95], [1.2, 0.95], [-1.2, -0.95], [1.2, -0.95]]) {
    const l = leg(x, z, 1.6, 0.26);
    l.add(mesh(box(0.6, 0.22, 0.8), dark, 0, -1.55, 0));
  }
  // tribune : plancher, balustrade, pupitre
  body.add(mesh(box(2.4, 0.18, 1.8), trim, 0, 2.9, -0.1));
  for (let i = 0; i < 7; i++) body.add(mesh(box(0.06, 0.6, 0.06), trim, -1.05 + i * 0.35, 3.25, 0.75));
  body.add(mesh(box(2.2, 0.08, 0.08), trim, 0, 3.55, 0.75));
  body.add(mesh(box(0.6, 0.9, 0.35), dark, 0, 3.4, 0.45));
  // lui : debout, costume sombre, visage et mains pâles, micro
  const f = figure(k, skin, 1.6, { arms: 'open' });
  f.g.position.set(0, 2.98, 0.2);
  body.add(f.g);
  const jacket = mesh(cyl(0.45, 0.33, 1.1, 6), suit, 0, 5.1, 0.2);
  jacket.scale.set(1, 1, 0.7);
  body.add(jacket);
  body.add(mesh(cyl(0.025, 0.025, 0.7, 4), dark, 0, 5.6, 0.55, 0.6));
  body.add(mesh(sph(0.08, 5, 4), glowMat, 0, 5.85, 0.7));
  // haut-parleurs : deux pavillons géants, lumière au fond
  for (const s of [-1, 1]) {
    const hp = new THREE.Group();
    hp.position.set(s * 1.95, 4.9, -0.8);
    hp.rotation.set(-0.15, s * 0.35, 0);
    hp.add(mesh(cone(0.75, 1.3, 10), dark, 0, 0, 0.3, -Math.PI / 2));
    hp.add(mesh(cyl(0.6, 0.6, 0.05, 10), glowMat, 0, 0, 0.92, Math.PI / 2));
    hp.add(mesh(cyl(0.08, 0.1, 2.0, 5), mat, 0, -1.1, -0.2));
    body.add(hp);
  }
  // étendard : mât et drapeau à l'emblème de la colonie
  body.add(mesh(cyl(0.05, 0.06, 4.2, 5), trim, -0.95, 4.9, -0.85));
  const flag = mesh(box(1.5, 0.95, 0.03), banner, -0.2, 6.35, -0.85);
  body.add(flag);
  body.add(mesh(cyl(0.24, 0.24, 0.04, 8), glowMat, -0.2, 6.35, -0.82, Math.PI / 2));
  k.muzzle.position.set(0, 4.3, 1.0);
}

// Les Jumeaux Reyes — « un seul corps, deux mémoires » : un seul grand torse, épais (lisible de profil),
// fendu au milieu par la couture lumineuse de l'infection ; deux têtes soudées, l'une droite, l'autre
// penchée ; deux bras puissants et deux bras grêles ; jambes massives.
function twins(k: CiteKit) {
  const { mesh, cyl, box, blob, sph, body, glowMat, mat, dark, trim, leg2, arm } = k;
  const skin = skinOf(k);
  const overall = xm(k, 0x6a4a2e, { rough: 0.8 });
  // bassin et jambes
  body.add(mesh(box(1.8, 0.8, 1.2), overall, 0, 2.0, 0));
  for (const x of [-0.55, 0.55]) leg2(x, 1.7, 0.4);
  // le torse unique : deux moitiés écartées, la couture lumineuse entre elles
  for (const s of [-1, 1]) {
    const half = mesh(cyl(0.95, 0.7, 1.9, 5), s < 0 ? overall : mat, s * 0.5, 3.25, 0, 0, Math.PI / 5, s * -0.14);
    half.scale.set(1, 1, 0.85);
    body.add(half);
    body.add(mesh(box(0.7, 0.18, 0.1), trim, s * 0.55, 3.0, 0.72));
  }
  const seam = mesh(blob(0.32, 251), glowMat, 0, 3.3, 0.45);
  seam.scale.set(0.45, 3.2, 0.5);
  body.add(seam);
  for (let i = 0; i < 5; i++) body.add(mesh(box(0.5, 0.05, 0.05), glowMat, 0, 2.6 + i * 0.35, 0.62, 0, 0, (i % 2 ? 1 : -1) * 0.35));
  // deux têtes soudées : la droite et la penchée
  body.add(mesh(cyl(0.25, 0.3, 0.35, 6), skin, -0.35, 4.35, 0));
  body.add(mesh(cyl(0.25, 0.3, 0.35, 6), skin, 0.45, 4.3, 0, 0, 0, -0.45));
  const h1 = mesh(blob(0.4, 252), skin, -0.38, 4.85, 0.05);
  h1.scale.set(0.85, 1.1, 0.95);
  body.add(h1);
  const h2 = mesh(blob(0.4, 253), skin, 0.72, 4.65, 0.05, 0, 0, -0.5);
  h2.scale.set(0.85, 1.1, 0.95);
  body.add(h2);
  body.add(mesh(box(0.34, 0.06, 0.05), glowMat, -0.38, 4.9, 0.4));
  body.add(mesh(box(0.34, 0.06, 0.05), glowMat, 0.76, 4.7, 0.4, 0, 0, -0.5));
  body.add(mesh(sph(0.2, 6, 4), dark, 0.15, 4.45, -0.15));
  // bras : deux puissants (haut), deux grêles (bas)
  for (const [x, y, len, r] of [[-1.45, 3.95, 1.9, 0.26], [1.45, 3.95, 1.9, 0.26], [-1.2, 3.0, 1.5, 0.12], [1.2, 3.0, 1.5, 0.12]] as const) arm(x, y, len, r, 0.4);
  k.muzzle.position.set(0, 3.4, 1.0);
}

// --- Ruche ---------------------------------------------------------------------------------------------

// La Matrone — une reine : thorax dressé, tête étroite aux yeux nombreux, haute couronne d'épines ; derrière,
// un énorme sac à œufs translucide où luisent les œufs (chacun porte un fragment d'esprit) ; six pattes.
function matrone(k: CiteKit) {
  const { mesh, cone, blob, sph, tor, body, glowMat, mat, dark, trim, legs } = k;
  const chitin = xm(k, 0x1e2c24, { rough: 0.4, metal: 0.1 });
  const sac = xm(k, 0x9cf0c8, { rough: 0.2, emissive: 0x2aa070, ei: 0.7, opacity: 0.42 });
  // le sac à œufs, derrière et bas
  const s = mesh(blob(2.0, 261), sac, 0, 2.2, -2.0);
  s.scale.set(1.15, 0.9, 1.35);
  body.add(s);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    body.add(mesh(sph(0.2 + (i % 3) * 0.06, 6, 4), glowMat, Math.cos(a) * (0.5 + (i % 4) * 0.3), 1.7 + (i % 5) * 0.25, -2.0 + Math.sin(a) * (0.6 + (i % 3) * 0.4)));
  }
  for (let i = 0; i < 4; i++) body.add(mesh(tor(1.4 - i * 0.2, 0.05), dark, 0, 2.2, -2.0 + (i - 1.5) * 0.7, 0, 0, 0));
  // le thorax dressé
  const th = mesh(blob(1.1, 262), chitin, 0, 3.2, 0.2);
  th.scale.set(1.0, 1.4, 0.85);
  body.add(th);
  for (let i = 0; i < 4; i++) body.add(mesh(tor(0.85 - i * 0.08, 0.06), trim, 0, 2.5 + i * 0.45, 0.2, Math.PI / 2));
  // la tête : étroite, allongée, yeux nombreux
  const head = mesh(blob(0.55, 263), mat, 0, 4.7, 0.65);
  head.scale.set(0.8, 1.0, 1.2);
  body.add(head);
  for (let i = 0; i < 6; i++) body.add(mesh(sph(0.1, 5, 4), glowMat, (i % 3 - 1) * 0.18, 4.75 + Math.floor(i / 3) * 0.16, 1.22 - Math.abs(i % 3 - 1) * 0.06));
  // la couronne d'épines, haute, en éventail
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.28;
    body.add(mesh(cone(0.13, 1.6 - Math.abs(i - 4) * 0.15, 4), trim, Math.sin(a) * 0.55, 5.6 + Math.cos(a) * 0.2, 0.3, -0.25, 0, -a * 1.2));
  }
  // six pattes articulées (animées)
  for (let i = 0; i < 6; i++) {
    const sd = i % 2 ? 1 : -1;
    const z = -0.6 + Math.floor(i / 2) * 0.8;
    const g = new THREE.Group();
    g.position.set(sd * 0.75, 2.6, z);
    const knee = V(sd * 1.6, 1.3, z * 0.4 + 0.2);
    g.add(seg(k, V(0, 0, 0), knee, 0.16, 0.12, chitin, 5));
    g.add(seg(k, knee, V(sd * 2.1, -2.55, z * 0.6 + 0.3), 0.12, 0.03, dark, 4));
    body.add(g);
    legs.push(g);
  }
  k.muzzle.position.set(0, 4.5, 1.3);
}

// Ilya Moretti — le patient zéro : un foreur pâle, en combinaison, enraciné jusqu'à la taille dans la masse
// de la Ruche ; sa lampe frontale brille encore et projette un vrai faisceau ; racines et nodules lumineux
// partent de lui (il en est la racine) ; une main tient encore la foreuse portative.
function firsthost(k: CiteKit) {
  const { mesh, cyl, cone, blob, sph, box, body, glowMat, mat, dark, trim, arms, legs } = k;
  const skin = skinOf(k);
  const suit = xm(k, 0xc8a050, { rough: 0.7 });
  const beam = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  k.extra.push(beam);
  const lampM = xm(k, 0xfff8e0, { emissive: 0xfff0c0, ei: 2.2 });
  // la masse de la Ruche
  const mass = mesh(blob(1.9, 271), dark, 0, 0.9, 0);
  mass.scale.set(1.25, 0.65, 1.2);
  body.add(mass);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const b = mesh(blob(0.7, 272 + i), mat, Math.cos(a) * 1.8, 0.5, Math.sin(a) * 1.7);
    b.scale.set(1.2, 0.6, 1);
    body.add(b);
  }
  // lui : du bassin à la tête, combinaison jaune de foreur, visage pâle, casque
  const t = mesh(cyl(0.62, 0.48, 1.3, 6), suit, 0, 2.45, 0.1);
  t.scale.set(1, 1, 0.7);
  body.add(t);
  body.add(mesh(box(1.5, 0.22, 0.6), suit, 0, 3.15, 0.1));
  for (const y of [2.1, 2.6]) body.add(mesh(box(1.0, 0.08, 0.06), trim, 0, y, 0.48));
  body.add(mesh(cyl(0.14, 0.17, 0.25, 6), skin, 0, 3.35, 0.12));
  const head = mesh(blob(0.36, 275), skin, 0, 3.72, 0.15);
  head.scale.set(0.85, 1.05, 0.95);
  body.add(head);
  const helmet = mesh(sph(0.42, 8, 4, ), suit, 0, 3.88, 0.12);
  helmet.scale.set(1, 0.6, 1.05);
  body.add(helmet);
  body.add(mesh(box(0.34, 0.05, 0.04), glowMat, 0, 3.7, 0.46));
  // la lampe frontale et son faisceau (vers l'avant, un peu vers le bas)
  const lamp = new THREE.Group();
  lamp.position.set(0, 3.98, 0.52);
  lamp.rotation.x = 0.25;
  lamp.add(mesh(cyl(0.1, 0.12, 0.16, 8), lampM, 0, 0, 0, Math.PI / 2));
  const cone1 = new THREE.Mesh(k.cone(1.1, 6, 14), beam);
  cone1.rotation.x = -Math.PI / 2;
  cone1.position.z = 3.05;
  lamp.add(cone1);
  body.add(lamp);
  // bras : l'un tient la foreuse portative, l'autre est pris dans les racines (animés)
  for (const sd of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(sd * 0.78, 3.05, 0.1);
    a.add(seg(k, V(0, 0, 0), V(sd * 0.35, -0.75, 0.35), 0.16, 0.13, suit, 5));
    a.add(seg(k, V(sd * 0.35, -0.75, 0.35), V(sd * 0.3, -1.2, 0.95), 0.12, 0.1, skin, 5));
    if (sd > 0) {
      a.add(mesh(box(0.25, 0.3, 0.7), mat, sd * 0.3, -1.25, 1.2));
      a.add(mesh(cone(0.12, 0.6, 6), trim, sd * 0.3, -1.25, 1.85, Math.PI / 2));
    } else a.add(mesh(cone(0.16, 1.4, 5), dark, sd * 0.4, -1.8, 0.8, 2.4));
    body.add(a);
    arms.push(a);
  }
  // racines qui partent de lui (nodules lumineux) : il est la racine de la Ruche (animées)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.5) continue;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 0.6, 1.7, Math.sin(a) * 0.6);
    g.rotation.y = -a + Math.PI / 2;
    const pts = [V(0, 0, 0), V(0, 0.2, 1.4), V(0, -0.6, 2.8), V(0, -1.5, 3.8)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.16, 5, false), dark));
    for (let q = 1; q < 4; q++) g.add(mesh(sph(0.13, 5, 4), glowMat, pts[q].x, pts[q].y + 0.12, pts[q].z));
    body.add(g);
    legs.push(g);
  }
  void cyl;
  k.muzzle.position.set(0, 3.2, 1.2);
}

// --- Cité ----------------------------------------------------------------------------------------------

// Le Maître-Maçon — « il a muré la ville avec son peuple » : un maçon de pierre, trapu, qui porte sur son dos
// la dernière dalle du mur (briques liées d'un mortier lumineux), sangles sur les épaules ; masque de pierre
// aux yeux de braise, truelle géante d'où coule le mortier, marteau ; quelques blocs en orbite.
function macon(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, blob, body, mat, dark, trim, glowMat, arms, legs, leg } = k;
  const cloth = xm(k, 0xb99a52, { rough: 0.9 });
  // jambes courtes et massives
  for (const s of [-1, 1]) {
    const l = leg(s * 0.9, 0, 1.9, 0.6, dark);
    l.position.set(s * 0.9, 1.9, 0);
    body.add(l);
    legs.push(l);
    body.add(mesh(box(1.2, 0.35, 1.7), mat, s * 0.9, 0.18, 0.2));
  }
  // torse, tablier doré, épaules
  body.add(mesh(box(3.0, 2.3, 1.7), mat, 0, 3.0, 0));
  body.add(mesh(box(1.8, 1.9, 0.12), cloth, 0, 2.5, 0.92));
  body.add(mesh(box(2.8, 0.2, 0.2), trim, 0, 3.4, 0.9));
  for (const s of [-1, 1]) body.add(mesh(blob(0.95, 70 + s), mat, s * 1.85, 4.2, 0));
  // la dalle portée dans le dos : quatre rangs de briques, joints de mortier lumineux
  const slab = new THREE.Group();
  slab.position.set(0, 4.0, -1.35);
  slab.rotation.x = -0.12;
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 3; c++) {
      const off = r % 2 ? 0.55 : 0;
      slab.add(mesh(box(1.0, 0.75, 0.55), (r + c) % 3 === 0 ? dark : mat, -1.1 + c * 1.1 + off - 0.27, -1.2 + r * 0.82, 0));
    }
  for (let r = 0; r < 5; r++) slab.add(mesh(box(3.5, 0.07, 0.6), glowMat, 0, -1.6 + r * 0.82, 0));
  for (let c = 0; c < 4; c++) slab.add(mesh(box(0.07, 3.3, 0.6), glowMat, -1.65 + c * 1.1, 0, 0.02));
  body.add(slab);
  for (const s of [-1, 1]) body.add(mesh(box(0.22, 2.6, 0.12), trim, s * 0.9, 4.0, 0.2, 0.15, 0, 0));
  // masque de pierre : crâne carré, arcade, yeux de braise, barbe de ciseau, diadème
  body.add(mesh(box(1.0, 1.1, 1.0), mat, 0, 4.2, 0.95));
  body.add(mesh(box(1.2, 0.25, 0.4), dark, 0, 4.45, 1.5));
  for (let i = 0; i < 3; i++) body.add(mesh(cone(0.14, 0.7, 4), trim, (i - 1) * 0.28, 3.5, 1.4, Math.PI));
  for (const s of [-1, 1]) body.add(mesh(box(0.34, 0.12, 0.08), glowMat, s * 0.28, 4.28, 1.48));
  body.add(mesh(box(1.1, 0.2, 1.1), trim, 0, 4.85, 0.9));
  // bras droit : marteau ; bras gauche : la truelle géante, d'où goutte le mortier (animés)
  const ar = new THREE.Group();
  ar.position.set(1.95, 4.1, 0.2);
  ar.add(mesh(cyl(0.45, 0.5, 1.6, 6), mat, 0.1, -0.8, 0.1));
  ar.add(mesh(cyl(0.12, 0.12, 3.0, 5), dark, 0.1, -0.9, 0.9));
  ar.add(mesh(box(1.4, 0.9, 0.9), trim, 0.1, 0.8, 0.9));
  body.add(ar);
  arms.push(ar);
  const al = new THREE.Group();
  al.position.set(-1.95, 4.1, 0.2);
  al.add(mesh(cyl(0.42, 0.46, 1.5, 6), mat, -0.1, -0.75, 0.2));
  const blade = mesh(cone(1.0, 2.6, 4), trim, -0.1, -1.7, 1.9, Math.PI / 2 + 0.2);
  blade.scale.set(1, 1, 0.16);
  al.add(blade);
  al.add(mesh(cyl(0.08, 0.08, 0.8, 5), dark, -0.1, -1.65, 0.7, Math.PI / 2));
  for (let i = 0; i < 3; i++) al.add(mesh(sph(0.14 - i * 0.03, 5, 4), glowMat, -0.1, -2.05 - i * 0.35, 2.6));
  body.add(al);
  arms.push(al);
  // quatre blocs en orbite (moins de bruit qu'avant)
  const g = new THREE.Group();
  g.position.y = 3.6;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    g.add(mesh(box(0.8, 0.55, 0.55), i % 2 ? mat : dark, Math.cos(a) * 3.4, Math.sin(i * 1.7) * 0.5, Math.sin(a) * 3.4, 0.4 * i, 0.5 * i, 0.2 * i));
  }
  k.yspin(g);
  k.muzzle.position.set(0, 3.0, 1.6);
}

// L'Écoute — un serpent-Cortex enroulé autour du puits : un seul corps continu en hélice (lisible), des
// anneaux lumineux le long du corps (les 64 impulsions qui montent), une tête en haut tournée vers le joueur
// avec une collerette d'écoute ; au centre, le faisceau du signal et l'organe qui pulse (point faible).
function ecoute(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, ico, blob, tor, body, mat, dark, trim, glowMat } = k;
  const crystal = xm(k, 0xe9f3ff, { rough: 0.3, emissive: 0x7fb4e8, ei: 0.6 });
  // margelle et lueur qui monte du fond
  body.add(mesh(cyl(1.75, 1.95, 0.9, 12), mat, 0, 0.45, 0));
  body.add(mesh(tor(1.55, 0.2), trim, 0, 0.92, 0, Math.PI / 2));
  body.add(mesh(cyl(1.4, 1.4, 0.06, 12), glowMat, 0, 0.8, 0));
  body.add(mesh(cyl(0.12, 0.25, 4.6, 6), glowMat, 0, 3.1, 0));
  // le corps : hélice continue (2,4 tours), du sol à la tête
  const pts: THREE.Vector3[] = [];
  const N = 48;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = t * Math.PI * 2 * 2.4 + Math.PI;
    const r = 2.2 - t * 0.7;
    pts.push(V(Math.cos(a) * r, 0.9 + t * 5.2, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  body.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.42, 7, false), mat));
  // anneaux lumineux le long du corps
  for (let i = 1; i < 16; i++) {
    const t = i / 16;
    const p = curve.getPointAt(t);
    const tg = curve.getTangentAt(t);
    const ring = mesh(tor(0.46 - t * 0.08, 0.06), i % 4 === 0 ? trim : glowMat, p.x, p.y, p.z);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tg);
    body.add(ring);
  }
  // la tête, en haut, tournée vers l'avant : crâne de cristal, collerette d'écoute, yeux
  const end = pts[N];
  const head = new THREE.Group();
  head.position.set(end.x * 0.5, end.y + 0.4, end.z * 0.5 + 0.7);
  head.add(mesh(blob(0.75, 281), crystal, 0, 0, 0));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    head.add(mesh(cone(0.16, 1.1, 4), trim, Math.cos(a) * 0.9, Math.sin(a) * 0.9, -0.3, 0, 0, a - Math.PI / 2));
  }
  head.add(mesh(tor(0.95, 0.05), glowMat, 0, 0, -0.25));
  for (const s of [-1, 1]) head.add(mesh(sph(0.11, 5, 4), glowMat, s * 0.3, 0.1, 0.62));
  body.add(head);
  body.add(seg(k, end, V(end.x * 0.5, end.y + 0.4, end.z * 0.5 + 0.7), 0.36, 0.42, mat, 7));
  // l'organe central qui pulse (point faible) et ses deux anneaux
  body.add(mesh(ico(0.85, 1), glowMat, 0, 3.4, 0.2));
  body.add(mesh(tor(1.15, 0.07), trim, 0, 3.4, 0.2));
  body.add(mesh(tor(1.0, 0.05), trim, 0, 3.4, 0.2, Math.PI / 2));
  void box;
  void dark;
  k.muzzle.position.set(0, 3.3, 1.4);
}

// --- Puits ---------------------------------------------------------------------------------------------

// Mara Ilunga — l'agronome, grande et centrale (on la voit enfin) : debout sur un tertre, sa combinaison se
// défait en une robe de racines qui s'évase jusqu'au sol ; bras ouverts, visage pâle levé ; derrière elle,
// une arche de trois grands arbres de mémoire (troncs d'os, frondaisons de cristal, fruits lumineux).
function ilunga(k: CiteKit) {
  const { mesh, cyl, cone, blob, sph, box, tor, body, glowMat, mat, dark, trim, arms } = k;
  const skin = skinOf(k);
  const suit = xm(k, 0xc8a070, { rough: 0.95 });
  const root = xm(k, 0x4a3040, { rough: 1 });
  const bone = xm(k, 0xe8e0d0, { rough: 0.85 });
  const leaf = xm(k, 0xffb0d8, { rough: 0.3, emissive: 0xb85090, ei: 0.7 });
  // tertre et robe de racines
  const mound = mesh(blob(1.6, 291), root, 0, 0.3, 0);
  mound.scale.set(1.3, 0.5, 1.3);
  body.add(mound);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    body.add(seg(k, V(Math.cos(a) * 0.3, 2.6, Math.sin(a) * 0.25), V(Math.cos(a) * 1.7, 0.1, Math.sin(a) * 1.6), 0.1, 0.18, root, 5));
  }
  // elle : grande, combinaison agricole, visage pâle
  const f = figure(k, skin, 1.9, { arms: 'none', legs: false });
  f.g.position.set(0, 0.95, 0);
  body.add(f.g);
  const t = mesh(cyl(0.52, 0.36, 1.2, 7), suit, 0, 3.4, 0);
  t.scale.set(1, 1, 0.7);
  body.add(t);
  body.add(mesh(tor(0.42, 0.06), root, 0, 2.85, 0, Math.PI / 2));
  for (const s of [-1, 1]) body.add(mesh(box(0.2, 0.13, 0.05), glowMat, s * 0.2, 3.7, 0.38));
  // capuche rabattue, racines aux tempes
  const hood = mesh(sph(0.36, 7, 4, ), suit, 0, 4.4, -0.12);
  hood.scale.set(1.05, 0.9, 1.1);
  body.add(hood);
  for (const s of [-1, 1]) body.add(seg(k, V(s * 0.18, 4.55, 0), V(s * 0.75, 5.4, -0.2), 0.05, 0.02, root, 4));
  // bras ouverts, mains pâles (animés)
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.55, 3.95, 0);
    a.add(seg(k, V(0, 0, 0), V(s * 0.85, -0.45, 0.35), 0.11, 0.09, suit, 5));
    a.add(seg(k, V(s * 0.85, -0.45, 0.35), V(s * 1.5, -0.25, 0.75), 0.08, 0.06, skin, 5));
    a.add(mesh(sph(0.12, 5, 4), glowMat, s * 1.55, -0.2, 0.8));
    body.add(a);
    arms.push(a);
  }
  // l'arche : trois grands arbres derrière elle
  for (const [x, z, h, lean] of [[-2.6, -1.4, 5.6, -0.25], [2.6, -1.4, 5.6, 0.25], [0, -2.6, 6.6, 0]] as const) {
    const top = V(x + lean * 3.2, h, z);
    body.add(seg(k, V(x, 0, z), V(x + lean * 1.2, h * 0.55, z), 0.32, 0.24, bone, 6));
    body.add(seg(k, V(x + lean * 1.2, h * 0.55, z), top, 0.24, 0.14, bone, 6));
    const crown = mesh(blob(1.25, 292 + Math.round(x)), leaf, top.x, top.y + 0.5, top.z);
    crown.scale.set(1.25, 0.8, 1.1);
    body.add(crown);
    for (let i = 0; i < 4; i++) body.add(mesh(sph(0.13, 5, 4), glowMat, top.x + Math.cos(i * 1.6) * 0.9, top.y - 0.1, top.z + Math.sin(i * 1.6) * 0.7));
  }
  void cone;
  void mat;
  void dark;
  void trim;
  k.muzzle.position.set(0, 3.6, 1.0);
}

// --- Retouches (v3.2.4) ---------------------------------------------------------------------------------
// Ajouts sur les modèles existants (bâtis avant, dans enemyModels.ts, cite/bosses.ts ou puits/bosses.ts) :
// un point focal, de la lumière ou une silhouette plus nette. R-0001 (modèle d'opérateur) : enemyModels.ts.

/** Lumière additive (faisceaux, auras). */
function beamMat(k: CiteKit, color: number, opacity: number) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  k.extra.push(m);
  return m;
}
/** Groupe tournant (yspin) posé à la hauteur `y` : son contenu, dans le repère du modèle. */
const spinnerAt = (k: CiteKit, y: number) => {
  const w = k.spinners.find(s => Math.abs(s.position.y - y) < 0.05);
  return (w?.children[0] as THREE.Object3D | undefined) ?? w;
};

export function touchUp(model: string, k: CiteKit) {
  const { mesh, box, sph, cyl, cone, tor, blob, body, glowMat, mat, dark, trim } = k;
  if (model === 'iris') {
    // IRIS : un œil plus grand (iris, pupille) et un « visage » de huit écrans en halo, qui tourne
    body.add(mesh(tor(0.95, 0.1), glowMat, 0, 3, 1.12));
    body.add(mesh(cyl(0.3, 0.3, 0.06, 12), dark, 0, 3, 1.16, Math.PI / 2));
    const halo = new THREE.Group();
    halo.position.set(0, 3, 0.4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      halo.add(mesh(box(0.8, 0.5, 0.08), dark, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0, 0, 0, a + Math.PI / 2));
      halo.add(mesh(box(0.66, 0.36, 0.04), glowMat, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0.06, 0, 0, a + Math.PI / 2));
    }
    body.add(halo);
    k.spinners.push(halo);
  } else if (model === 'loader') {
    // Okafor : on le voit enfin dans sa cabine vitrée ; plafonnier ; bandes de danger ; mâchoires lumineuses
    // cabine vitrée en saillie à l'avant de la caisse, le pilote dedans
    const skin = skinOf(k);
    const cab = xm(k, 0xbfe8ff, { rough: 0.1, emissive: 0x2a5a78, ei: 0.5, opacity: 0.28 });
    body.add(mesh(box(1.4, 1.2, 0.8), cab, 0, 3.15, 1.3));
    body.add(mesh(box(1.5, 0.1, 0.9), trim, 0, 3.78, 1.3));
    const f = figure(k, skin, 0.8, { arms: 'down', legs: false });
    f.g.position.set(0, 1.95, 1.3);
    body.add(f.g);
    body.add(mesh(box(1.3, 0.12, 0.1), glowMat, 0, 3.62, 0.96));
    const hazard = xm(k, 0xffc400, { rough: 0.6, emissive: 0x805a00, ei: 0.5 });
    for (let i = 0; i < 7; i++) body.add(mesh(box(0.3, 0.22, 0.04), i % 2 ? dark : hazard, -1.05 + i * 0.35, 2.15, 0.95, 0, 0, 0.6));
    for (const a of k.arms) {
      a.add(mesh(box(0.55, 0.1, 0.2), glowMat, 0, -1.4, 1.62));
      a.add(mesh(box(0.32, 0.5, 0.06), hazard, 0, -0.7, 0.47));
    }
  } else if (model === 'archive') {
    // ARCHIVE : les visages de l'équipage recopié, pâles, incrustés sur les flancs du monolithe
    const skin = skinOf(k);
    for (let i = 0; i < 10; i++) {
      const sd = i % 2 ? 1 : -1;
      const y = 0.7 + Math.floor(i / 2) * 0.85;
      const z = ((i * 37) % 7) / 7 - 0.5;
      const face = mesh(blob(0.24, 300 + i), skin, sd * (1.22 - Math.floor(i / 2) * 0.06), y, z);
      face.scale.set(0.45, 1.15, 0.9);
      body.add(face);
      body.add(mesh(box(0.04, 0.05, 0.22), glowMat, sd * (1.33 - Math.floor(i / 2) * 0.06), y + 0.05, z));
    }
  } else if (model === 'harvester') {
    // la Moissonneuse : rabatteur à dents qui tourne devant, au ras du sol ; diviseurs ; phares
    const reel = new THREE.Group();
    reel.position.set(0, 1.0, 2.1);
    reel.rotation.y = Math.PI / 2;
    reel.add(mesh(cyl(0.22, 0.22, 3.4, 8), dark, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      reel.add(mesh(box(0.08, 0.08, 3.2), trim, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0));
      for (let j = 0; j < 5; j++) reel.add(mesh(cone(0.06, 0.4, 4), glowMat, Math.cos(a) * 0.75, Math.sin(a) * 0.75, -1.3 + j * 0.65, 0, 0, a - Math.PI / 2));
    }
    body.add(reel);
    k.spinners.push(reel);
    for (const s of [-1, 1]) {
      body.add(mesh(cone(0.22, 1.2, 4), trim, s * 1.75, 0.8, 2.4, Math.PI / 2));
      body.add(mesh(box(0.12, 0.9, 1.4), dark, s * 1.65, 1.2, 1.6));
      body.add(mesh(cyl(0.18, 0.18, 0.1, 8), glowMat, s * 1.1, 2.9, 1.22, Math.PI / 2));
    }
  } else if (model === 'driller') {
    // la Foreuse-Mère : de face, le foret ne doit pas être un simple disque jaune. Goujures en spirale qui
    // tournent avec lui, couronne de dents à sa base, pointe chauffée à blanc (petite), fissures incandescentes
    // le long des goujures ; vérins et phares autour du collier ; coutures incandescentes sur le châssis.
    const heat = xm(k, 0xffe0a0, { emissive: 0xff8a20, ei: 2.0 });
    const drill = k.spinners.find(o => Math.abs(o.position.z - 3.0) < 0.05 && Math.abs(o.position.y - 2.0) < 0.05);
    if (drill) {
      // repère du foret : axe = y local, pointe en +1,3, base en −1,3, rayon 0,9 à la base
      const H = 2.6, R = 0.9;
      for (let f = 0; f < 4; f++) {
        for (let i = 0; i < 11; i++) {
          const y = -1.2 + i * 0.22;
          const r = (R * (H / 2 - y)) / H + 0.04;
          const a = f * (Math.PI / 2) + y * 2.6;
          const fl = mesh(box(0.1, 0.26, 0.16), i % 4 === 2 ? heat : dark, Math.cos(a) * r, y, Math.sin(a) * r);
          fl.rotation.set(0, -a, 0.45);
          drill.add(fl);
        }
      }
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        drill.add(mesh(cone(0.09, 0.45, 4), trim, Math.cos(a) * 0.95, -1.15, Math.sin(a) * 0.95, 0, -a, -Math.PI / 2 + 0.6));
      }
      drill.add(mesh(cone(0.18, 0.5, 8), heat, 0, 1.08, 0));
    }
    // vérins autour du collier, phares sur le collier
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      body.add(mesh(cyl(0.07, 0.07, 1.1, 5), trim, Math.cos(a) * 1.05, 2.0 + Math.sin(a) * 1.05, 2.1, Math.PI / 2));
      body.add(mesh(cyl(0.11, 0.11, 0.3, 5), dark, Math.cos(a) * 1.05, 2.0 + Math.sin(a) * 1.05, 1.6, Math.PI / 2));
    }
    for (const sd of [-1, 1]) body.add(mesh(cyl(0.14, 0.14, 0.08, 8), glowMat, sd * 0.85, 2.85, 1.85, Math.PI / 2));
    for (const sd of [-1, 1]) body.add(mesh(box(0.06, 1.2, 2.6), glowMat, sd * 1.22, 1.9, -0.2));
  } else if (model === 'beacon') {
    // le Relais Phare : un vrai faisceau qui balaie l'arène depuis la parabole, anneaux d'émission
    const dish = spinnerAt(k, 5.9);
    if (dish) {
      const b = new THREE.Mesh(cone(1.1, 12, 14), beamMat(k, 0xff7ad8, 0.045));
      b.rotation.x = -Math.PI / 2 + 0.12;
      b.position.set(0, 0.7, 6.0);
      dish.add(b);
    }
    for (let i = 0; i < 3; i++) body.add(mesh(tor(1.4 + i * 0.5, 0.04), glowMat, 0, 4.6 + i * 0.35, 0, Math.PI / 2));
    body.add(mesh(sph(0.35, 8, 6), glowMat, 0, 6.9, 0));
  } else if (model === 'voice') {
    // la Voix : tête agrandie, et une collerette de bouches lumineuses (ses gorges multiples)
    body.add(mesh(blob(0.8, 310), mat, 0, 5.2, 0.85));
    const ruff = new THREE.Group();
    ruff.position.set(0, 5.2, 0.75);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const m = new THREE.Group();
      m.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0);
      m.rotation.z = a - Math.PI / 2;
      m.add(mesh(sph(0.26, 6, 4), dark, 0, 0, 0));
      m.add(mesh(tor(0.24, 0.06, Math.PI), glowMat, 0, 0.02, 0.12));
      m.add(mesh(tor(0.24, 0.06, Math.PI), glowMat, 0, -0.02, 0.12, 0, 0, Math.PI));
      ruff.add(m);
    }
    body.add(ruff);
    k.spinners.push(ruff);
    for (let i = 0; i < 2; i++) body.add(mesh(sph(0.11, 5, 4), glowMat, (i ? 1 : -1) * 0.28, 5.38, 1.55));
  } else if (model === 'chantre') {
    // le Chantre : la couronne de 64 glyphes s'allume entière ; trois anneaux de résonance autour de lui
    const crown = spinnerAt(k, 7.6);
    crown?.traverse(o => {
      const me = o as THREE.Mesh;
      if (me.isMesh) me.material = glowMat;
    });
    for (let i = 0; i < 3; i++) body.add(mesh(tor(2.7 + i * 0.55, 0.035), glowMat, 0, 7.6 - i * 0.15, 0, Math.PI / 2));
    body.add(mesh(sph(0.3, 8, 6), glowMat, 0, 5.75, 0.35));
  }
}
