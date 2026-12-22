import { Mesh, type Material, type MeshStandardMaterial, type Vector3 } from 'three';
import type { CiteKit } from '../enemyModels';

// Le Puits (v3.0) — trois des hôtes, bâtis avec le kit des boss de la Cité (la Première, R-0001,
// est une Réplique : elle est montée sur le modèle d'opérateur, dans enemyModels.ts).
// Échelle : centre de masse ≈ 3 m, point faible = tête, avancé vers +z. Le jeu lave ensuite les
// couleurs vers l'os et le violet (ce sont des souvenirs lus).

export const PUITS_BOSSES = new Set<string>(['ilunga', 'chantre', 'auditeur', 'sand', 'cable']);

export function buildPuitsBoss(model: string, k: CiteKit) {
  if (model === 'ilunga') ilunga(k);
  else if (model === 'chantre') chantre(k);
  else if (model === 'sand') sand(k);
  else if (model === 'cable') cable(k);
  else auditeur(k);
}

function extraMat(k: CiteKit, color: number, opts: { rough?: number; emissive?: number; opacity?: number; keep?: boolean; metal?: number; ei?: number } = {}) {
  const m = new k.THREE.MeshStandardMaterial({
    color,
    roughness: opts.rough ?? 0.8,
    metalness: opts.metal ?? 0.05,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissive ? (opts.ei ?? 0.6) : 0,
    transparent: opts.opacity !== undefined,
    opacity: opts.opacity ?? 1,
  });
  // keep : couleurs propres, non lavées vers l'os et le violet (enemyModels.ts, hôtes stylisés)
  if (opts.keep) m.userData.keep = true;
  k.extra.push(m);
  return m;
}

// --- outils des hôtes stylisés (v3.2.2 : l'Auditeur et Sand) ---------------------------------------
// Direction artistique : palette limitée (corps presque noirs, une couleur signature lumineuse, blanc d'os
// pour ce qui reste humain), grandes formes simples à facettes larges, contour lumineux (coque inversée)
// pour détacher la silhouette du noir du puits, lueurs qui respirent (kit.drive).

/** Lueur : matériau standard noir à forte émission (clignote à l'impact, respire avec `breathe`). */
function glowM(k: CiteKit, color: number, intensity: number) {
  const m = extraMat(k, 0x000000, { rough: 0.4, emissive: color, ei: intensity, keep: true });
  m.userData.glow = intensity;
  return m;
}
/** Contour : coque inversée légèrement agrandie, couleur pleine (style « encré »). */
function rimMat(k: CiteKit, color: number) {
  const m = new k.THREE.MeshBasicMaterial({ color, side: k.THREE.BackSide });
  k.extra.push(m);
  return m;
}
function addRim(o: Mesh, m: Material, thick = 0.05) {
  const r = new Mesh(o.geometry, m);
  r.scale.setScalar(1 + thick);
  o.add(r);
  return r;
}
/** Segment tronconique entre deux points (carapaces, tentacules, colonne). */
function seg(k: CiteKit, a: Vector3, b: Vector3, r0: number, r1: number, m: Material, sides = 6) {
  const { THREE } = k;
  const d = new THREE.Vector3().subVectors(b, a);
  const o = new THREE.Mesh(k.cyl(+r1.toFixed(2), +r0.toFixed(2), +d.length().toFixed(2), sides), m);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return o;
}
/** Respiration des lueurs : intensité de base × (1 ± amp), plus vive quand l'hôte vise. */
function breathe(k: CiteKit, mats: { m: MeshStandardMaterial; speed: number; amp: number; phase?: number }[]) {
  let t = 0;
  k.drive = (dt, _speed, aim) => {
    t += dt;
    for (const x of mats) {
      const base = (x.m.userData.glow as number | undefined) ?? (x.m.userData.ei0 ??= x.m.emissiveIntensity);
      x.m.emissiveIntensity = base * (1 + x.amp * Math.sin(t * x.speed + (x.phase ?? 0))) * (1 + 0.35 * aim);
    }
  };
}

// ---------------------------------------------------------------------------------------------
// Mara Ilunga — l'agronome d'Aube-Grise, portée par des racines ; une forêt de mémoire pousse
// autour d'elle : troncs d'os, feuillages de cristal, fruits lumineux (des souvenirs de la colonie).
function ilunga(k: CiteKit) {
  const { THREE, mesh, box, sph, cyl, cone, oct, blob, tor, body, glowMat } = k;
  const suit = extraMat(k, 0xc8a070, { rough: 0.95 }); // combinaison agricole
  const skin = extraMat(k, 0x8a5a40, { rough: 0.9 });
  const bone = extraMat(k, 0xe8e0d0, { rough: 0.85 });
  const root = extraMat(k, 0x4a3040, { rough: 1 });
  const leaf = extraMat(k, 0xffb0d8, { rough: 0.3, emissive: 0xb85090, opacity: 0.85 });
  const leaf2 = extraMat(k, 0xc8b0ff, { rough: 0.3, emissive: 0x7050c0, opacity: 0.85 });

  // socle de racines qui la soulève
  body.add(mesh(cone(1.6, 1.4, 7), root, 0, 0.7, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const r = mesh(cyl(0.12, 0.28, 2.2, 5), root, Math.cos(a) * 1.3, 0.5, Math.sin(a) * 1.3, Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
    body.add(r);
  }
  // jambes prises dans les racines, buste droit
  for (const s of [-1, 1]) body.add(mesh(cyl(0.2, 0.17, 1.2, 6), suit, s * 0.25, 1.9, 0));
  const torso = mesh(cyl(0.5, 0.42, 1.2, 7), suit, 0, 3.0, 0);
  torso.scale.set(1, 1, 0.72);
  body.add(torso);
  body.add(mesh(box(0.9, 0.5, 0.15), suit, 0, 3.0, -0.32)); // sac à graines
  body.add(mesh(tor(0.46, 0.06), root, 0, 2.5, 0, Math.PI / 2)); // ceinture
  for (const s of [-1, 1]) body.add(mesh(box(0.22, 0.14, 0.05), glowMat, s * 0.2, 3.3, 0.34)); // badges de colonie
  // tête : capuche rabattue, visage tourné vers le haut, des racines lui sortent des tempes
  body.add(mesh(cyl(0.14, 0.16, 0.3, 6), skin, 0, 3.75, 0.02));
  const head = mesh(blob(0.32, 61), skin, 0, 4.1, 0.08);
  head.scale.set(0.85, 1.05, 0.9);
  body.add(head);
  body.add(mesh(cyl(0.42, 0.5, 0.25, 7), suit, 0, 3.85, -0.12, -0.5));
  body.add(mesh(box(0.34, 0.05, 0.05), glowMat, 0, 4.15, 0.36));
  for (const s of [-1, 1]) body.add(mesh(cone(0.05, 0.9, 4), root, s * 0.32, 4.55, 0, 0, 0, -s * 0.6));
  // bras ouverts, paumes vers le sol : elle fait pousser
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.6, 3.45, 0);
    a.add(mesh(cyl(0.11, 0.09, 1.3, 5), suit, s * 0.35, -0.45, 0.15, -0.3, 0, s * 0.9));
    a.add(mesh(sph(0.13, 5, 4), skin, s * 0.85, -0.85, 0.35));
    for (let i = 0; i < 3; i++) a.add(mesh(cyl(0.02, 0.05, 1.5, 4), root, s * (0.85 + i * 0.05), -1.6, 0.35 + (i - 1) * 0.08));
    body.add(a);
    k.arms.push(a);
  }
  // la forêt de mémoire : 7 arbres en couronne, troncs d'os, feuillages de cristal, fruits-souvenirs
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    const r = 3.0 + (i % 3) * 0.5;
    const h = 2.2 + (i % 4) * 0.6;
    const t = new THREE.Group();
    t.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    t.rotation.z = Math.sin(i * 2.1) * 0.12;
    t.add(mesh(cyl(0.12, 0.26, h, 5), bone, 0, h / 2, 0));
    for (let b = 0; b < 3; b++) {
      const ba = b * 2.1 + i;
      t.add(mesh(cyl(0.05, 0.09, 1.1, 4), bone, Math.cos(ba) * 0.35, h * 0.7 + b * 0.25, Math.sin(ba) * 0.35, Math.sin(ba) * 0.8, 0, -Math.cos(ba) * 0.8));
    }
    const crown = mesh(ico(k, 0.55 + (i % 3) * 0.15), i % 2 ? leaf : leaf2, 0, h + 0.3, 0);
    crown.scale.set(1, 0.75, 1);
    t.add(crown);
    t.add(mesh(oct(0.16), glowMat, 0.4, h + 0.1, 0.3));
    body.add(t);
    if (i % 2 === 0) k.legs.push(t); // les arbres frémissent
  }
  // pollen de mémoire en orbite lente
  const ring = new THREE.Group();
  ring.position.y = 3.2;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    ring.add(mesh(sph(0.08, 4, 3), glowMat, Math.cos(a) * 1.6, Math.sin(i * 1.3) * 0.5, Math.sin(a) * 1.6));
  }
  k.yspin(ring);
  k.muzzle.position.set(0, 3.2, 1.2);
}

function ico(k: CiteKit, r: number) {
  return k.ico(r, 0);
}

// ---------------------------------------------------------------------------------------------
// Le Chantre — dernier Bâtisseur qui chantait la berceuse. Très grand, crâne allongé, bras levés,
// robe de cérémonie ; une couronne de 64 glyphes tourne au-dessus de lui ; sa gorge s'allume.
function chantre(k: CiteKit) {
  const { THREE, mesh, box, sph, cyl, cone, oct, blob, tor, body, mat, dark, trim, glowMat } = k;
  const robe = extraMat(k, 0xe6e0f0, { rough: 1 });
  const sash = extraMat(k, 0x6a50a0, { rough: 0.9 });
  // robe évasée en trois couches
  body.add(mesh(cyl(0.8, 1.9, 1.8, 9), robe, 0, 0.9, 0));
  body.add(mesh(cyl(0.6, 0.85, 1.8, 9), robe, 0, 2.6, 0));
  body.add(mesh(cyl(0.9, 1.95, 0.4, 9), sash, 0, 0.25, 0));
  body.add(mesh(tor(1.9, 0.06), trim, 0, 0.1, 0, Math.PI / 2));
  for (let i = 0; i < 5; i++) body.add(mesh(box(0.08, 3.2, 0.04), sash, Math.cos(i * 1.25) * 0.72, 1.8, Math.sin(i * 1.25) * 0.72 + 0.05, 0, -i * 1.25, 0));
  // buste étroit, épaules hautes, long cou
  const chest = mesh(cyl(0.7, 0.55, 1.5, 7), robe, 0, 4.2, 0);
  chest.scale.set(1, 1, 0.68);
  body.add(chest);
  body.add(mesh(box(2.0, 0.32, 0.6), mat, 0, 5.0, 0));
  body.add(mesh(cyl(0.17, 0.21, 1.1, 6), mat, 0, 5.6, 0.08));
  // la gorge qui chante (point lumineux pulsant)
  body.add(mesh(oct(0.16), glowMat, 0, 5.45, 0.26));
  // crâne allongé vers l'arrière, bouche ouverte
  const skull = mesh(blob(0.45, 71), mat, 0, 6.35, 0.1);
  skull.scale.set(0.75, 1.0, 1.55);
  skull.rotation.x = -0.5;
  body.add(skull);
  body.add(mesh(box(0.28, 0.14, 0.12), dark, 0, 6.1, 0.62));
  body.add(mesh(box(0.2, 0.06, 0.06), glowMat, 0, 6.12, 0.68));
  for (const s of [-1, 1]) body.add(mesh(box(0.05, 0.3, 0.05), glowMat, s * 0.18, 6.45, 0.55));
  // bras levés, très longs, doigts écartés (animés : ils battent la mesure)
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.95, 5.0, 0);
    a.add(mesh(cyl(0.13, 0.11, 1.8, 5), robe, s * 0.35, 0.85, 0.1, 0, 0, -s * 0.4));
    a.add(mesh(cyl(0.1, 0.08, 1.7, 5), mat, s * 0.85, 2.35, 0.25, 0.2, 0, -s * 0.15));
    const hand = new THREE.Group();
    hand.position.set(s * 0.98, 3.25, 0.35);
    for (let f = 0; f < 4; f++) hand.add(mesh(cone(0.04, 0.6, 4), mat, (f - 1.5) * 0.09 * s, 0.3, 0, 0, 0, (f - 1.5) * 0.25 * s));
    hand.add(mesh(sph(0.06, 4, 3), glowMat, 0, 0.62, 0.05));
    a.add(hand);
    body.add(a);
    k.arms.push(a);
  }
  // couronne de 64 glyphes en rotation (le compte de la berceuse)
  const crown = new THREE.Group();
  crown.position.y = 7.6;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const big = i % 8 === 0;
    crown.add(mesh(box(big ? 0.12 : 0.07, big ? 0.4 : 0.22, 0.04), i % 8 === 0 ? glowMat : trim, Math.cos(a) * 2.1, 0, Math.sin(a) * 2.1, 0, -a, 0));
  }
  k.yspin(crown);
  const halo = new THREE.Group();
  halo.position.y = 6.3;
  halo.add(mesh(tor(1.2, 0.04), glowMat, 0, 0, -0.5));
  halo.add(mesh(tor(1.45, 0.03), trim, 0, 0, -0.52));
  body.add(halo);
  // deux Bâtisseurs choristes agenouillés à ses pieds (souvenirs figés)
  for (const s of [-1, 1]) {
    const c = new THREE.Group();
    c.position.set(s * 2.3, 0, 0.6);
    c.rotation.y = -s * 0.5;
    c.add(mesh(cyl(0.35, 0.7, 1.2, 6), robe, 0, 0.6, 0));
    const h = mesh(blob(0.25, 80 + s), mat, 0, 1.45, 0.1);
    h.scale.set(0.8, 1, 1.5);
    h.rotation.x = 0.4;
    c.add(h);
    c.add(mesh(box(0.08, 0.04, 0.04), glowMat, 0, 1.4, 0.38));
    body.add(c);
  }
  void cone;
  k.muzzle.position.set(0, 5.5, 1.0);
}

// ---------------------------------------------------------------------------------------------
// Ce qui reste de l'Auditeur — une bête de nerfs et de cristal, enchaînée au fond par des câbles.
// Pas de visage : un « pavillon » d'écoute en spirale, des faisceaux de nerfs qui fouettent l'air.
function auditeur(k: CiteKit) {
  // v3.2.2 — « l'oreille-cathédrale » : tout l'hôte est un immense pavillon d'écoute en spirale, ouvert
  // vers le joueur ; le point faible luit au fond de la cloche. Carapace presque noire, côtes magenta qui
  // s'allument par vagues quand il écoute, lèvre et rotules d'os, longues tentacules lentes. Les chaînes de
  // câbles qui le retiennent au fond du puits restent (c'est Sand qui le tient).
  const { THREE, mesh, cone, oct, ico, tor, body } = k;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const shell = extraMat(k, 0x15101c, { rough: 0.55, keep: true });
  const shell2 = extraMat(k, 0x261b33, { rough: 0.6, keep: true });
  const inner = extraMat(k, 0x5a1c3c, { rough: 0.5, emissive: 0x7a1450, ei: 0.5, keep: true });
  const bone = extraMat(k, 0xe8dccb, { rough: 0.7, keep: true });
  const crystal = extraMat(k, 0x150c22, { rough: 0.15, emissive: 0x8a4cff, ei: 0.7, keep: true });
  const cableM = extraMat(k, 0x120c18, { rough: 0.7, keep: true });
  const rib = glowM(k, 0xff3d9a, 1.5);
  const ribB = glowM(k, 0xff3d9a, 1.5);
  const core = glowM(k, 0xffd6ee, 2.4);
  const rim = rimMat(k, 0xa02468);

  // --- la cloche : un pavillon tourné (axe +z), carapace dehors, chair rose dedans
  const bell = new THREE.Group();
  bell.position.set(0, 3.9, 2.0);
  const prof = [[2.55, 0], [2.3, 0.2], [1.8, 0.65], [1.3, 1.25], [0.9, 1.95], [0.62, 2.7]].map(([r, y]) => new THREE.Vector2(r, y));
  const lathe = new THREE.LatheGeometry(prof, 12);
  const outer = new THREE.Mesh(lathe, shell);
  outer.rotation.x = -Math.PI / 2;
  bell.add(outer);
  addRim(outer, rim, 0.04);
  const innerM = inner.clone();
  innerM.side = THREE.BackSide;
  k.extra.push(innerM);
  const inside = new THREE.Mesh(lathe, innerM);
  inside.rotation.x = -Math.PI / 2;
  inside.scale.set(0.95, 1, 0.95);
  bell.add(inside);
  // lèvre d'os et côtes lumineuses le long du pavillon
  bell.add(mesh(tor(2.55, 0.17), bone, 0, 0, 0.02));
  const ribs: [number, number][] = [[2.05, -0.45], [1.55, -0.95], [1.1, -1.6], [0.78, -2.3]];
  ribs.forEach(([r, z], i) => bell.add(mesh(tor(r, 0.06), i % 2 ? ribB : rib, 0, 0, z)));
  // le point faible : le tympan, entouré de pétales d'os tournés vers lui
  bell.add(mesh(ico(0.55, 1), core, 0, 0, -1.1));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bell.add(mesh(cone(0.16, 0.7, 4), bone, Math.cos(a) * 0.95, Math.sin(a) * 0.95, -1.0, 0, 0, a + Math.PI / 2));
  }
  body.add(bell);

  // --- la coquille : la gorge du pavillon s'enroule vers l'arrière et par-dessus (nautile segmenté)
  const path = [V(0, 3.9, -0.7), V(0, 3.95, -1.6), V(0, 4.35, -2.5), V(0, 5.2, -3.05), V(0, 6.2, -2.85), V(0, 6.9, -2.1), V(0, 7.05, -1.15), V(0, 6.7, -0.45), V(0, 6.15, -0.35), V(0, 5.85, -0.8)];
  for (let i = 0; i < path.length - 1; i++) {
    const r0 = 0.62 * Math.pow(0.84, i);
    const r1 = 0.62 * Math.pow(0.84, i + 1);
    const s0 = seg(k, path[i], path[i + 1], r0, r1, i % 2 ? shell2 : shell, 7);
    body.add(s0);
    if (i < 6) addRim(s0, rim, 0.05);
    // rotule d'os à chaque articulation, une sur deux lumineuse
    const ring = mesh(tor(r1 + 0.03, 0.05), i % 2 ? bone : rib, path[i + 1].x, path[i + 1].y, path[i + 1].z);
    ring.lookAt(path[i + 1].clone().add(new THREE.Vector3().subVectors(path[i + 1], path[i])));
    body.add(ring);
  }
  // couronne de lames de cristal qui s'ouvre derrière la coquille (silhouette)
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.42;
    body.add(mesh(cone(0.32, 3.4 - Math.abs(i - 2) * 0.5, 4), crystal, Math.sin(a) * 1.1, 6.6 + Math.cos(a) * 0.6, -3.0, -0.55, 0, -a * 1.1));
  }
  body.add(mesh(oct(0.55), crystal, 0, 8.6, -2.6));

  // --- l'assise : deux grandes masses lisses sous la cloche
  const base = mesh(ico(1.9, 1), shell, 0, 1.25, -1.3);
  base.scale.set(1.45, 0.75, 1.25);
  body.add(base);
  addRim(base, rim, 0.04);
  const base2 = mesh(ico(1.2, 1), shell2, 0, 0.7, 0.2);
  base2.scale.set(1.6, 0.5, 1.1);
  body.add(base2);

  // --- six longues tentacules segmentées, lentes, bout lumineux (animées)
  // aucune devant la cloche (on doit voir le tympan) : réparties sur les côtés et l'arrière
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + 0.75 + (i / 5) * (Math.PI * 2 - 1.5);
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 1.9, 1.7, Math.sin(a) * 1.6);
    g.rotation.y = -a + Math.PI / 2;
    const pts = [V(0, 0, 0), V(0, 0.75, 1.1), V(0, 0.6, 2.4), V(0, -0.2, 3.5), V(0, -1.5, 4.3), V(0, -1.75, 5.1)];
    for (let s = 0; s < pts.length - 1; s++) g.add(seg(k, pts[s], pts[s + 1], 0.3 - s * 0.05, 0.25 - s * 0.05, s % 2 ? shell2 : shell, 5));
    g.add(mesh(tor(0.27, 0.05), rib, pts[1].x, pts[1].y, pts[1].z, 0.9));
    g.add(mesh(oct(0.14), core, pts[5].x, pts[5].y, pts[5].z));
    body.add(g);
    k.legs.push(g);
  }

  // --- les chaînes : câbles de Cortex qui le tiennent depuis le fond du puits, colliers lumineux où ils mordent
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + 0.9 + (i / 4) * (Math.PI * 2 - 1.8);
    const pts = [V(Math.cos(a) * 1.3, 2.4, Math.sin(a) * 1.1), V(Math.cos(a) * 5, 0.6, Math.sin(a) * 5), V(Math.cos(a) * 12, -6, Math.sin(a) * 12), V(Math.cos(a) * 16, -26, Math.sin(a) * 16)];
    body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.26, 5, false), cableM));
    body.add(mesh(tor(0.42, 0.1), crystal, pts[0].x, pts[0].y, pts[0].z, Math.PI / 2));
  }
  breathe(k, [
    { m: rib, speed: 2.1, amp: 0.45 },
    { m: ribB, speed: 2.1, amp: 0.45, phase: 1.6 },
    { m: core, speed: 3.2, amp: 0.25 },
    { m: inner, speed: 1.1, amp: 0.5 },
  ]);
  k.muzzle.position.set(0, 3.9, 2.3);
}

// ---------------------------------------------------------------------------------------------
// Le Dr Aurèle Sand — le super-Cortex. Un torse encore humain au centre d'une masse de tissu et de
// cristal, l'interface NX-7 incrustée dans le front ; des dizaines de câbles organiques jaillissent
// du sol et plongent dans le puits : ce sont ses bras.
function sand(k: CiteKit) {
  // v3.2.2 — « le marionnettiste sur son trône » : l'homme est le sujet. Un torse humain, grand et pâle,
  // flotte au-dessus d'un dôme organique noir veiné de lumière, dans un halo de cristal qui tourne ; la
  // couronne NX-7 lui ceint la tête, ses bras ouverts se prolongent en câbles qui deviennent l'anneau de
  // ses bras ; une colonne de câbles le relie encore au dôme. Peau d'os, masse noire, lumière violet-blanc.
  const { THREE, mesh, box, sph, cyl, cone, oct, blob, tor, body } = k;
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const skin = extraMat(k, 0xeee2d4, { rough: 0.75, emissive: 0x5a5048, ei: 1.0, keep: true });
  const dome = extraMat(k, 0x0f0b15, { rough: 0.45, keep: true });
  const dome2 = extraMat(k, 0x1d1528, { rough: 0.55, keep: true });
  const metal = extraMat(k, 0xa8aec0, { rough: 0.3, metal: 0.6, keep: true });
  const cableM = extraMat(k, 0x2a1d3c, { rough: 0.6, keep: true });
  const crystal = extraMat(k, 0x120a20, { rough: 0.15, emissive: 0x9d86ff, ei: 0.8, keep: true });
  const vein = glowM(k, 0xb9a4ff, 1.6);
  const halo = glowM(k, 0xe0d6ff, 2.0);
  const eyes = glowM(k, 0xffffff, 2.6);
  const rim = rimMat(k, 0x4b3a8a);
  const rimSkin = rimMat(k, 0x8a7aff);

  // --- le dôme : socle lisse, une moitié de sphère à larges facettes, méridiens de lumière
  const d = new THREE.Group();
  d.position.set(0, 0.1, -0.2);
  d.scale.set(1, 0.85, 1);
  const hemi = new THREE.Mesh(new THREE.SphereGeometry(2.9, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), dome);
  d.add(hemi);
  addRim(hemi, rim, 0.03);
  for (let i = 0; i < 10; i++) d.add(mesh(tor(2.93, 0.035, Math.PI / 2), vein, 0, 0, 0, 0, (i / 10) * Math.PI * 2 + 0.31, 0));
  d.add(mesh(tor(2.55, 0.04), vein, 0, 1.35, 0, Math.PI / 2));
  d.add(mesh(tor(1.5, 0.05), vein, 0, 2.45, 0, Math.PI / 2));
  body.add(d);
  // bourrelets à la base, fondus dans l'îlot
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.2;
    const b = mesh(blob(0.85, 140 + i), dome2, Math.cos(a) * 2.7, 0.35, Math.sin(a) * 2.6 - 0.2);
    b.scale.set(1.3, 0.55, 1.1);
    body.add(b);
  }
  // le dossier du trône : six lames de cristal en éventail derrière lui
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.36;
    body.add(mesh(cone(0.38, 3.6 - Math.abs(i - 2.5) * 0.45, 4), crystal, Math.sin(a) * 2.0, 3.6 + Math.cos(a) * 0.7, -2.0, -0.4, 0, -a * 1.2));
  }

  // --- la colonne : faisceau de câbles et vertèbres d'os entre le dôme et le bassin
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    body.add(seg(k, V(Math.cos(a) * 0.55, 2.1, Math.sin(a) * 0.45 - 0.1), V(Math.cos(a + 0.8) * 0.2, 3.7, Math.sin(a + 0.8) * 0.18 + 0.1), 0.14, 0.09, i % 2 ? cableM : vein, 5));
  }
  for (let i = 0; i < 3; i++) body.add(mesh(box(0.5 - i * 0.08, 0.12, 0.3), skin, 0, 2.55 + i * 0.38, 0.05));

  // --- l'homme : torse grand et pâle, flottant (2,4× l'ancien), côtes de lumière
  body.add(mesh(cyl(0.5, 0.42, 0.55, 7), skin, 0, 3.95, 0.15));
  const torso = mesh(cyl(0.95, 0.58, 1.75, 7), skin, 0, 5.0, 0.15);
  torso.scale.set(1, 1, 0.62);
  body.add(torso);
  addRim(torso, rimSkin, 0.04);
  for (let i = 0; i < 4; i++) body.add(mesh(box(1.25 - i * 0.12, 0.05, 0.05), vein, 0, 4.55 + i * 0.26, 0.72 - i * 0.02, 0, 0, (i % 2 ? 1 : -1) * 0.12));
  body.add(mesh(box(2.3, 0.36, 0.7), skin, 0, 5.85, 0.15));
  body.add(mesh(cyl(0.24, 0.3, 0.45, 6), skin, 0, 6.2, 0.2));
  const head = mesh(blob(0.55, 151), skin, 0, 6.72, 0.3);
  head.scale.set(0.82, 1.08, 0.92);
  body.add(head);
  addRim(head, rimSkin, 0.05);
  // les yeux : un bandeau de lumière blanche (il ne regarde plus avec ses yeux)
  body.add(mesh(box(0.72, 0.1, 0.12), eyes, 0, 6.7, 0.78));
  // la couronne NX-7 : anneau de métal, électrodes en éventail aux pointes lumineuses
  body.add(mesh(tor(0.6, 0.07), metal, 0, 7.0, 0.3, Math.PI / 2));
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.42;
    const e = new THREE.Group();
    e.position.set(Math.sin(a) * 0.6, 7.0, 0.3 - Math.abs(Math.sin(a)) * 0.15);
    e.rotation.set(-0.25, 0, -a * 0.9);
    e.add(mesh(cyl(0.03, 0.05, 0.9, 4), metal, 0, 0.45, 0));
    e.add(mesh(sph(0.08, 5, 4), eyes, 0, 0.92, 0));
    body.add(e);
  }

  // --- le halo : anneau de cristal qui tourne derrière lui, éclats en orbite (spinners)
  const hg = new THREE.Group();
  hg.position.set(0, 5.7, -0.75);
  hg.add(mesh(tor(2.0, 0.07), halo, 0, 0, 0));
  hg.add(mesh(tor(2.35, 0.025), vein, 0, 0, 0));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    hg.add(mesh(oct(i % 3 ? 0.12 : 0.22), crystal, Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0, 0, 0, a));
  }
  body.add(hg);
  k.spinners.push(hg);

  // --- les bras : ouverts, la peau cède au câble au coude ; le câble plonge et rejoint l'anneau (animés)
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 1.15, 5.8, 0.15);
    a.add(seg(k, V(0, 0, 0), V(s * 1.1, -0.35, 0.2), 0.24, 0.19, skin, 6));
    a.add(mesh(sph(0.19, 6, 4), vein, s * 1.1, -0.35, 0.2));
    const pts = [V(s * 1.1, -0.35, 0.2), V(s * 2.3, -0.5, 0.55), V(s * 3.6, -1.4, 1.0), V(s * 4.6, -3.6, 1.2), V(s * 5.1, -6.2, 0.9)];
    a.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.2, 6, false), cableM));
    a.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().add(V(0, 0.16, 0.12)))), 18, 0.045, 4, false), vein));
    body.add(a);
    k.arms.push(a);
  }

  // --- l'anneau de câbles : faisceaux épais et bas qui jaillissent du dôme et plongent dans le vide ; aucun
  // devant l'homme (animés)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.7) continue;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 2.6, 0.6, Math.sin(a) * 2.4 - 0.2);
    g.rotation.y = -a + Math.PI / 2;
    // bas et rampants : l'anneau reste sous l'homme, il ne doit pas faire « pattes d'araignée »
    const up = 0.35 + (i % 3) * 0.2;
    const pts = [V(0, 0, 0), V(0, up, 1.2), V(0, up * 0.4, 3.0), V(0, -1.0, 6.2), V(0, -16, 10)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.26, 6, false), cableM));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().add(V(0, 0.24, 0)))), 22, 0.05, 4, false), vein));
    g.add(mesh(oct(0.16), eyes, 0, up * 0.9 + 0.3, 1.3));
    body.add(g);
    if (i % 2 === 0) k.legs.push(g);
  }
  breathe(k, [
    { m: vein, speed: 1.6, amp: 0.4 },
    { m: halo, speed: 0.9, amp: 0.3 },
    { m: eyes, speed: 2.6, amp: 0.15 },
  ]);
  k.muzzle.position.set(0, 5.1, 1.0);
}

// Câble de l'Auditeur (phase 3 de la finale) : un faisceau de nerfs qui sort du vide et tient la bête.
// Le couper affaiblit le lien entre Sand et ce qui reste de l'Auditeur.
function cable(k: CiteKit) {
  const { THREE, mesh, cyl, oct, blob, body, glowMat } = k;
  const nerve = extraMat(k, 0xd8a0b8, { rough: 0.6, emissive: 0x803060 });
  const cableM = extraMat(k, 0x2a1c30, { rough: 0.7 });
  const pts = [new THREE.Vector3(0, -12, -3), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, 2.5, 0.2), new THREE.Vector3(-0.2, 4.6, 0), new THREE.Vector3(0, 5.2, -1.5)];
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.55, 6, false), cableM));
  for (let i = 0; i < 4; i++) body.add(mesh(cyl(0.6, 0.6, 0.12, 6), nerve, 0, 0.8 + i * 1.0, 0.05));
  const knot = mesh(blob(0.75, 131), nerve, 0, 3.6, 0.1);
  body.add(knot);
  body.add(mesh(oct(0.35), glowMat, 0, 3.6, 0.6));
  k.muzzle.position.set(0, 3.6, 0.8);
}
