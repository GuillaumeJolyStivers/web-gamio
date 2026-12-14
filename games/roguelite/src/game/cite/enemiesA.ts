import type { EnemyKind } from '../../world/levelgen';
import type { CiteKit } from '../enemyModels';

// Cité Close — bestiaire, lot A : coureur, sentinelle, lanterne, colosse, pèlerin,
// guetteur, gardien d'archive, cortex rampant.

export const CITE_A = new Set<EnemyKind>(['rusher', 'gunner', 'flyer', 'heavy', 'kamikaze', 'sniper', 'shielder', 'summoner']);

export function buildCiteEnemyA(kind: EnemyKind, k: CiteKit) {
  switch (kind) {
    case 'rusher': return rusher(k);
    case 'gunner': return gunner(k);
    case 'flyer': return flyer(k);
    case 'heavy': return heavy(k);
    case 'kamikaze': return kamikaze(k);
    case 'sniper': return sniper(k);
    case 'shielder': return shielder(k);
    case 'summoner': return summoner(k);
    default: return;
  }
}

/** Tissu blanc-os (bandelettes, linceul des Simulacres). */
function clothMat(k: CiteKit, color = 0xece6d6) {
  const m = new k.THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, flatShading: true });
  k.extra.push(m);
  return m;
}

/** Cristal de Dérive : blanc-bleu, translucide, un peu émissif. */
function crystalMat(k: CiteKit, opacity = 0.88) {
  const m = new k.THREE.MeshStandardMaterial({
    color: 0xdcecff, emissive: 0x4d86bd, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.1,
    transparent: true, opacity, flatShading: true,
  });
  k.extra.push(m);
  return m;
}

// ------------------------------------------------------------------ 1. Simulacre coureur
function rusher(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, blob, body, arms, muzzle, mat, dark, trim, glowMat } = k;
  const cloth = clothMat(k);
  // tronc bas et allongé, penché la tête en avant
  const torso = mesh(box(0.42, 0.34, 0.9), mat, 0, 0.58, -0.05, 0.12);
  body.add(torso);
  body.add(mesh(box(0.34, 0.3, 0.46), dark, 0, 0.6, -0.5, 0.2));
  // côtes apparentes et bandes de tissu qui flottent
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) body.add(mesh(box(0.05, 0.05, 0.28), cloth, s * 0.22, 0.58 + (i % 2) * 0.03, 0.22 - i * 0.2, 0, 0, s * 0.5));
    body.add(mesh(box(0.46, 0.06, 0.14), cloth, 0, 0.77 - i * 0.015, 0.25 - i * 0.22, 0.12));
  }
  for (let i = 0; i < 3; i++) body.add(mesh(box(0.07, 0.03, 0.55 + i * 0.1), cloth, (i - 1) * 0.1, 0.52 - i * 0.04, -0.75 - i * 0.12, -0.3));
  // épine dorsale en pointes d'os
  for (let i = 0; i < 5; i++) body.add(mesh(cone(0.04, 0.14, 4), trim, 0, 0.78 + i * 0.01, 0.3 - i * 0.2, 0.15));
  // cou long et tête étirée en avant
  body.add(mesh(box(0.14, 0.14, 0.4), mat, 0, 0.68, 0.45, -0.1));
  const head = new k.THREE.Group();
  head.position.set(0, 0.62, 0.66);
  head.add(mesh(blob(0.22, 5), mat, 0, 0, 0));
  head.children[0].scale.set(0.9, 0.8, 1.5);
  head.add(mesh(box(0.2, 0.07, 0.3), dark, 0, -0.1, 0.17, 0.2));
  for (const s of [-1, 1]) {
    head.add(mesh(box(0.08, 0.04, 0.05), glowMat, s * 0.1, 0.04, 0.2));
    head.add(mesh(cone(0.025, 0.1, 4), trim, s * 0.07, -0.14, 0.3, Math.PI));
  }
  body.add(head);
  // bras-pattes avant TROP longs (pivot à l'épaule)
  for (const s of [-1, 1]) {
    const a = new k.THREE.Group();
    a.position.set(s * 0.3, 0.72, 0.3);
    a.rotation.z = s * 0.22;
    a.add(mesh(box(0.09, 0.8, 0.09), mat, 0, -0.4, 0.0, 0.0));
    a.rotation.x = 0.35;
    const fore = new k.THREE.Group();
    fore.position.set(0, -0.8, 0);
    fore.rotation.x = -1.05;
    fore.add(mesh(box(0.07, 0.85, 0.07), dark, 0, -0.42, 0));
    for (let f = -1; f <= 1; f++) fore.add(mesh(cone(0.018, 0.3, 4), trim, f * 0.05, -0.97, 0.03, 0.5));
    a.add(fore);
    a.add(mesh(box(0.13, 0.12, 0.13), cloth, 0, -0.04, 0));
    body.add(a);
    arms.push(a);
  }
  // pattes arrière repliées (genou haut)
  for (const s of [-1, 1]) {
    const l = k.leg(s * 0.22, -0.5, 0.4, 0.06, mat);
    l.rotation.z = s * 0.18;
    const cuisse = mesh(box(0.1, 0.4, 0.12), dark, s * 0.02, 0.1, -0.12, -0.6);
    l.add(cuisse);
  }
  void cyl; void sph;
  muzzle.position.set(0, 0.62, 0.9);
}

// ------------------------------------------------------------------ 2. Sentinelle bâtisseuse
function gunner(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, body, arms, muzzle, mat, dark, trim, glowMat } = k;
  // jambes de pierre articulées
  k.leg2(0.2, 0.9, 0.1);
  k.leg2(-0.2, 0.9, 0.1);
  // bassin et tronc étroit
  body.add(mesh(box(0.55, 0.2, 0.34), dark, 0, 0.98, 0));
  body.add(mesh(box(0.46, 0.7, 0.32), mat, 0, 1.38, 0));
  body.add(mesh(box(0.38, 0.08, 0.34), trim, 0, 1.12, 0));
  body.add(mesh(box(0.2, 0.34, 0.04), dark, 0, 1.4, 0.18));
  body.add(mesh(box(0.1, 0.2, 0.045), glowMat, 0, 1.4, 0.19));
  // épaules larges + cou
  body.add(mesh(box(0.86, 0.14, 0.3), dark, 0, 1.68, 0));
  body.add(mesh(cyl(0.07, 0.09, 0.14, 6), dark, 0, 1.76, 0));
  // dos : bloc de pierre / tablette
  body.add(mesh(box(0.34, 0.5, 0.12), dark, 0, 1.4, -0.22));
  // tête-lanterne : socle, cage dorée, lueur
  body.add(mesh(cyl(0.2, 0.15, 0.06, 6), trim, 0, 1.82, 0));
  body.add(mesh(sph(0.13, 6, 5), glowMat, 0, 1.96, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    body.add(mesh(box(0.025, 0.28, 0.025), trim, Math.cos(a) * 0.19, 1.97, Math.sin(a) * 0.19));
  }
  body.add(mesh(cyl(0.2, 0.2, 0.025, 6), trim, 0, 2.11, 0));
  body.add(mesh(cone(0.22, 0.16, 6), trim, 0, 2.2, 0));
  body.add(mesh(sph(0.04, 5, 4), trim, 0, 2.3, 0));
  // bras gauche pendant
  k.arm(-0.5, 1.66, 0.9, 0.07, 0.25);
  // bras-lanceur droit : tube de pierre braqué en avant
  const a = new k.THREE.Group();
  a.position.set(0.5, 1.66, 0);
  a.add(mesh(box(0.14, 0.55, 0.14), mat, 0, -0.27, 0));
  const fore = new k.THREE.Group();
  fore.position.set(0, -0.55, 0);
  fore.rotation.x = -1.45;
  fore.add(mesh(box(0.2, 0.45, 0.2), dark, 0, -0.22, 0));
  fore.add(mesh(cyl(0.11, 0.14, 0.5, 6), mat, 0, -0.65, 0));
  fore.add(mesh(cyl(0.15, 0.15, 0.06, 6), trim, 0, -0.93, 0));
  fore.add(mesh(cyl(0.07, 0.07, 0.04, 6), glowMat, 0, -0.96, 0));
  a.add(fore);
  body.add(a);
  arms.push(a);
  muzzle.position.set(0.5, 1.1, 0.95);
}

// ------------------------------------------------------------------ 3. Lanterne errante
function flyer(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, oct, tor, body, legs, spinners, muzzle, mat, dark, trim, glowMat } = k;
  const beamMat = new k.THREE.MeshBasicMaterial({ color: 0xbcdcff, transparent: true, opacity: 0.22, depthWrite: false, side: k.THREE.DoubleSide });
  k.extra.push(beamMat);
  // tête de réverbère : base, cage de verre-lueur, toit orné
  body.add(mesh(cyl(0.2, 0.12, 0.14, 6), trim, 0, -0.12, 0));
  body.add(mesh(sph(0.2, 7, 5), glowMat, 0, 0.08, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    body.add(mesh(box(0.045, 0.42, 0.045), trim, Math.cos(a) * 0.27, 0.08, Math.sin(a) * 0.27, 0, 0, -Math.cos(a) * 0.12));
  }
  body.add(mesh(cyl(0.36, 0.3, 0.05, 6), trim, 0, 0.29, 0));
  body.add(mesh(cone(0.4, 0.3, 6), mat, 0, 0.46, 0));
  body.add(mesh(cyl(0.1, 0.1, 0.04, 6), trim, 0, 0.62, 0));
  body.add(mesh(oct(0.07), trim, 0, 0.72, 0));
  // volutes ornementales sur les flancs
  for (const s of [-1, 1]) {
    body.add(mesh(tor(0.14, 0.022, Math.PI * 1.5), trim, s * 0.32, -0.05, 0, 0, 0, s > 0 ? 0.3 : Math.PI - 0.3));
  }
  // anneau lumineux qui tourne autour de la flamme
  const halo = new k.THREE.Group();
  halo.position.set(0, 0.08, 0.02);
  halo.add(mesh(tor(0.34, 0.015, Math.PI * 2), glowMat, 0, 0, 0));
  body.add(halo);
  spinners.push(halo);
  // bout de mât arraché, qui pend et se termine en éclats
  const pole = new k.THREE.Group();
  pole.rotation.z = 0.12;
  pole.add(mesh(cyl(0.06, 0.075, 0.7, 6), dark, 0, -0.55, 0));
  pole.add(mesh(cyl(0.09, 0.09, 0.05, 6), trim, 0, -0.3, 0));
  pole.add(mesh(cone(0.07, 0.2, 4), dark, 0.02, -0.98, 0, 0, 0, 0.3 + Math.PI));
  pole.add(mesh(box(0.04, 0.2, 0.04), mat, 0.06, -0.92, 0.03, 0.4, 0, 0.5));
  pole.add(mesh(box(0.04, 0.16, 0.04), mat, -0.05, -0.93, -0.03, -0.3, 0, -0.5));
  body.add(pole);
  // chaînes à pendeloques (oscillent autour de PI en rotation.x)
  const spots: Array<[number, number, number]> = [[0.3, -0.1, 0.05], [-0.3, -0.1, 0.05], [0.12, -0.12, -0.28], [-0.12, -0.12, 0.3]];
  spots.forEach(([x, y, z], i) => {
    const c = new k.THREE.Group();
    c.position.set(x, y, z);
    c.rotation.x = Math.PI;
    const n = 4 + (i % 2);
    for (let j = 0; j < n; j++) c.add(mesh(j % 2 ? oct(0.045) : cyl(0.014, 0.014, 0.1, 4), trim, 0, 0.07 + j * 0.1, 0));
    c.add(mesh(oct(0.065), i % 2 ? glowMat : trim, 0, 0.1 + n * 0.1 + 0.04, 0));
    body.add(c);
    legs.push(c);
  });
  // rayon vers l'avant-bas
  const phi = 1.0, h = 1.4;
  const beam = mesh(cone(0.3, h, 8), beamMat, 0, 0.0 - Math.cos(phi) * (h / 2), Math.sin(phi) * (h / 2), -phi);
  body.add(beam);
  body.add(mesh(sph(0.1, 5, 4), glowMat, 0, -0.02, 0.2));
  muzzle.position.set(0, 0, 0.3);
}

// ------------------------------------------------------------------ 4. Colosse de façade
function heavy(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, body, arms, legs, muzzle, mat, dark, trim, glowMat } = k;
  // jambes : piliers de pierre drapés
  for (const s of [-1, 1]) {
    const l = k.leg(s * 0.45, 0, 1.0, 0.3, mat);
    l.children[0].scale.set(1, 1, 1.1);
    l.add(mesh(box(0.7, 0.2, 0.9), dark, 0, -0.95, 0.12));
  }
  // jupe/pagne sculpté
  body.add(mesh(cyl(0.9, 1.05, 0.5, 6), mat, 0, 1.05, 0));
  body.add(mesh(box(0.5, 0.4, 0.06), trim, 0, 1.05, 0.9));
  // torse massif
  body.add(mesh(box(1.5, 1.2, 0.85), mat, 0, 1.75, 0));
  body.add(mesh(box(1.1, 0.14, 0.12), trim, 0, 2.06, 0.46));
  body.add(mesh(box(0.14, 0.7, 0.08), dark, 0, 1.6, 0.44));
  for (const s of [-1, 1]) body.add(mesh(box(0.1, 0.9, 0.06), mat, s * 0.4, 1.55, 0.45, 0, 0, s * 0.05));
  body.add(mesh(box(0.2, 0.2, 0.06), glowMat, 0, 1.78, 0.45));
  // dos encore plat : mur arraché, assises, barre d'armature
  body.add(mesh(box(1.7, 1.7, 0.3), dark, 0, 1.75, -0.55));
  body.add(mesh(box(0.7, 0.5, 0.35), mat, -0.5, 2.3, -0.7, 0, 0.1, 0.12));
  body.add(mesh(box(0.55, 0.45, 0.3), mat, 0.55, 1.2, -0.72, 0.1, -0.1));
  body.add(mesh(box(1.9, 0.14, 0.4), trim, 0, 2.62, -0.6, 0, 0, -0.05));
  for (let i = 0; i < 4; i++) body.add(mesh(box(0.8, 0.05, 0.04), dark, 0.2, 1.3 + i * 0.35, -0.72));
  body.add(mesh(cyl(0.03, 0.03, 0.9, 4), dark, -0.3, 2.9, -0.7, 0.3, 0, 0.2));
  body.add(mesh(cone(0.2, 0.4, 4), mat, 0.7, 2.8, -0.55, 0.2, 0.5));
  // épaules + cou
  for (const s of [-1, 1]) body.add(mesh(box(0.55, 0.35, 0.7), mat, s * 0.95, 2.28, 0));
  body.add(mesh(cyl(0.24, 0.32, 0.3, 6), dark, 0, 2.38, 0));
  // visage sculpté serein, capuchon de pierre
  body.add(mesh(box(0.7, 0.24, 0.56), mat, 0, 2.86, -0.04));
  const hd = mesh(sph(0.38, 7, 6), mat, 0, 2.66, 0.0);
  hd.scale.set(0.95, 1.12, 1);
  body.add(hd);
  body.add(mesh(box(0.11, 0.22, 0.12), mat, 0, 2.62, 0.36, 0.2));
  for (const s of [-1, 1]) body.add(mesh(box(0.18, 0.035, 0.05), dark, s * 0.14, 2.72, 0.35));
  body.add(mesh(box(0.2, 0.03, 0.05), dark, 0, 2.5, 0.35));
  body.add(mesh(box(0.12, 0.1, 0.04), glowMat, 0, 2.9, 0.4));
  body.add(mesh(cyl(0.4, 0.4, 0.06, 6), trim, 0, 3.0, 0));
  // énormes mains de pierre
  for (const s of [-1, 1]) {
    const a = new k.THREE.Group();
    a.position.set(s * 1.1, 2.22, 0);
    a.add(mesh(box(0.42, 0.9, 0.42), mat, 0, -0.45, 0));
    const fore = new k.THREE.Group();
    fore.position.set(0, -0.9, 0);
    fore.rotation.x = -0.35;
    fore.add(mesh(box(0.5, 0.7, 0.5), dark, 0, -0.35, 0));
    fore.add(mesh(box(0.62, 0.55, 0.62), mat, 0, -0.95, 0.04));
    for (let f = -1; f <= 1; f++) fore.add(mesh(box(0.15, 0.4, 0.18), mat, f * 0.2, -1.4, 0.08));
    fore.add(mesh(box(0.14, 0.3, 0.2), mat, s * -0.35, -1.12, 0.14, 0, 0, s * 0.5));
    a.add(fore);
    body.add(a);
    arms.push(a);
  }
  void legs; void sph;
  muzzle.position.set(0, 1.9, 0.8);
}

// ------------------------------------------------------------------ 5. Pèlerin
function kamikaze(k: CiteKit) {
  const { mesh, box, sph, oct, blob, body, muzzle, dark, glowMat } = k;
  const cloth = clothMat(k);
  const crystal = crystalMat(k);
  const spike = (m: ReturnType<typeof mesh>, sx: number, sy: number) => {
    m.scale.set(sx, sy, sx);
    return m;
  };
  // bassin et torse, courbés en avant
  body.add(mesh(box(0.44, 0.22, 0.3), cloth, 0, 0.62, -0.1));
  const torso = new k.THREE.Group();
  torso.position.set(0, 0.7, -0.1);
  torso.rotation.x = 0.85;
  body.add(torso);
  torso.add(mesh(box(0.5, 0.6, 0.34), cloth, 0, 0.3, 0));
  for (let i = 0; i < 5; i++) torso.add(mesh(box(0.56, 0.05, 0.4), cloth, 0, 0.06 + i * 0.12, 0, 0, 0, i % 2 ? 0.3 : -0.3));
  // épaules voûtées + bosse dorsale
  { const hump = mesh(blob(0.26, 4), cloth, 0, 0.56, -0.06); hump.scale.set(1.2, 0.8, 0.9); torso.add(hump); }
  // cristaux de lumière froide : poitrine (devant, vers le bas) et dos
  torso.add(spike(mesh(oct(0.15), glowMat, 0.0, 0.34, 0.24, 0.5), 0.7, 1.9));
  torso.add(spike(mesh(oct(0.12), crystal, 0.16, 0.18, 0.22, 0.6, 0, -0.4), 0.7, 1.6));
  torso.add(spike(mesh(oct(0.12), crystal, -0.15, 0.44, 0.22, 0.6, 0, 0.4), 0.7, 1.7));
  for (let i = 0; i < 4; i++) torso.add(spike(mesh(oct(0.17), i % 2 ? crystal : glowMat, (i - 1.5) * 0.14, 0.4 + (i % 2) * 0.2, -0.24, -0.5, 0, (i - 1.5) * 0.3), 0.65, 3.0 - (i % 2) * 0.8));
  // tête emmaillotée, pendante vers l'avant, bandelettes qui flottent
  const head = new k.THREE.Group();
  head.position.set(0, 0.68, 0.44);
  head.add(mesh(sph(0.2, 7, 6), cloth, 0, 0, 0));
  head.add(mesh(box(0.36, 0.06, 0.36), cloth, 0, 0.06, 0, 0.1, 0, 0.3));
  head.add(mesh(box(0.3, 0.05, 0.38), cloth, 0, -0.04, 0, -0.1, 0, -0.3));
  head.add(mesh(box(0.22, 0.045, 0.04), glowMat, 0, 0.0, 0.18));
  head.add(mesh(box(0.12, 0.07, 0.06), dark, 0, -0.1, 0.15));
  head.add(mesh(box(0.05, 0.03, 0.6), cloth, 0.06, 0.1, -0.45, 0.4));
  head.add(mesh(box(0.05, 0.03, 0.5), cloth, -0.08, 0.04, -0.42, 0.25));
  body.add(head);
  body.add(mesh(box(0.16, 0.26, 0.16), cloth, 0, 0.78, 0.18, 0.9));
  // bras tendus, tombants, mains-cristaux
  for (const s of [-1, 1]) {
    const a = k.arm(s * 0.38, 0.82, 0.85, 0.065, 0.9);
    a.position.z = 0.15;
    a.traverse(o => {
      if ((o as import('three').Mesh).isMesh) (o as import('three').Mesh).material = cloth;
    });
    a.add(mesh(box(0.05, 0.6, 0.02), cloth, s * 0.09, -0.6, 0.0, 0, 0, s * 0.25));
  }
  // jambes qui courent
  for (const s of [-1, 1]) {
    const l = k.leg(s * 0.16, -0.1, 0.62, 0.085, cloth);
    l.add(mesh(box(0.14, 0.06, 0.26), dark, 0, -0.6, 0.06));
  }
  body.add(mesh(box(0.08, 0.5, 0.03), cloth, 0.14, 0.4, -0.35, 0.5));
  muzzle.position.set(0, 0.7, 0.55);
}

// ------------------------------------------------------------------ 6. Guetteur du Rempart
function sniper(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, tor, body, muzzle, mat, dark, trim, glowMat } = k;
  // pattes digitigrades d'oiseau de pierre
  for (const s of [-1, 1]) {
    const l = k.leg(s * 0.2, 0, 0.9, 0.05, dark);
    l.add(mesh(box(0.11, 0.5, 0.11), mat, 0, -0.4, -0.08, 0.35));
    l.add(mesh(box(0.2, 0.06, 0.38), dark, 0, -0.88, 0.1));
    l.add(mesh(cone(0.04, 0.2, 4), trim, 0, -0.88, 0.38, Math.PI / 2));
  }
  // corps compact incliné, ailes repliées, contrepoids en queue
  body.add(mesh(box(0.5, 0.4, 0.7), mat, 0, 1.12, 0, 0.15));
  body.add(mesh(box(0.62, 0.12, 0.55), dark, 0, 1.36, -0.05, 0.15));
  for (const s of [-1, 1]) {
    body.add(mesh(box(0.09, 0.5, 0.75), dark, s * 0.34, 1.15, -0.1, 0.15, 0, s * 0.12));
    body.add(mesh(box(0.05, 0.3, 0.5), trim, s * 0.4, 1.1, -0.14, 0.15, 0, s * 0.12));
  }
  body.add(mesh(box(0.16, 0.16, 0.5), mat, 0, 1.0, -0.55, -0.35));
  body.add(mesh(cone(0.1, 0.4, 4), dark, 0, 0.85, -0.95, -Math.PI / 2 - 0.4));
  // long cou articulé : segments de pierre qui s'affinent, léger S
  for (let i = 0; i < 7; i++) {
    const w = 0.2 - i * 0.012;
    const y = 1.4 + i * 0.13;
    const z = 0.1 + Math.sin(i * 0.7) * 0.08;
    body.add(mesh(box(w, 0.14, w), i % 2 ? dark : mat, 0, y, z, Math.sin(i * 0.7) * 0.1));
    body.add(mesh(box(w + 0.07, 0.03, w + 0.07), trim, 0, y + 0.08, z));
  }
  // tête-lentille : cadre doré, verre lumineux
  const hy = 2.3;
  body.add(mesh(box(0.2, 0.2, 0.22), dark, 0, hy, 0.12));
  body.add(mesh(tor(0.13, 0.025, Math.PI * 2), trim, 0, hy, 0.26));
  body.add(mesh(cyl(0.11, 0.11, 0.1, 8), glowMat, 0, hy, 0.24, Math.PI / 2));
  body.add(mesh(cyl(0.14, 0.14, 0.12, 8), trim, 0, hy, 0.18, Math.PI / 2));
  body.add(mesh(cone(0.1, 0.18, 4), mat, 0, hy + 0.17, 0.08));
  void sph;
  muzzle.position.set(0, hy, 0.5);
}

// ------------------------------------------------------------------ 7. Gardien d'archive
function shielder(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, body, arms, muzzle, mat, dark, trim, glowMat } = k;
  // jambes courtes et épaisses
  k.leg(0.28, 0, 0.7, 0.16, dark);
  k.leg(-0.28, 0, 0.7, 0.16, dark);
  // corps massif encapuchonné : robe de pierre
  body.add(mesh(cyl(0.45, 0.62, 0.9, 6), mat, 0, 0.9, -0.05));
  body.add(mesh(box(1.1, 0.5, 0.6), dark, 0, 1.4, -0.05));
  body.add(mesh(box(0.8, 0.9, 0.3), dark, 0, 1.1, -0.45));
  // capuchon et visage
  body.add(mesh(cone(0.42, 0.7, 6), dark, 0, 1.9, -0.08));
  body.add(mesh(sph(0.2, 6, 5), mat, 0, 1.74, 0.1));
  body.add(mesh(box(0.24, 0.06, 0.05), glowMat, 0, 1.78, 0.28));
  body.add(mesh(box(0.3, 0.06, 0.03), trim, 0, 1.58, 0.2));
  // la dalle gravée devant lui
  const slab = new k.THREE.Group();
  slab.position.set(0, 0.78, 0.6);
  slab.rotation.x = -0.08;
  slab.add(mesh(box(1.0, 1.3, 0.2), mat, 0, 0, 0));
  slab.add(mesh(box(1.1, 0.1, 0.26), trim, 0, 0.68, 0));
  slab.add(mesh(box(1.1, 0.1, 0.26), trim, 0, -0.68, 0));
  for (const s of [-1, 1]) slab.add(mesh(box(0.08, 1.3, 0.26), trim, s * 0.54, 0, 0));
  // glyphes incrustés : lignes dorées + une rune lumineuse
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      if ((r * 3 + c) % 5 === 4) continue;
      slab.add(mesh(box(0.2, 0.07, 0.04), trim, -0.3 + c * 0.3, 0.45 - r * 0.3, 0.11));
      slab.add(mesh(box(0.06, 0.18, 0.04), trim, -0.3 + c * 0.3 + 0.12, 0.45 - r * 0.3 - 0.03, 0.11));
    }
  }
  slab.add(mesh(box(0.2, 0.2, 0.05), glowMat, 0, 0.0, 0.12, 0, 0, Math.PI / 4));
  slab.add(mesh(box(0.08, 1.05, 0.06), dark, 0, -0.02, 0.1));
  body.add(slab);
  // bras qui maintiennent la dalle (pivot à l'épaule, tendus vers l'avant)
  for (const s of [-1, 1]) {
    const a = new k.THREE.Group();
    a.position.set(s * 0.6, 1.35, 0);
    a.add(mesh(box(0.2, 0.5, 0.2), mat, 0, -0.2, 0.1, -0.7));
    const fore = new k.THREE.Group();
    fore.position.set(0, -0.35, 0.28);
    fore.rotation.x = -1.2;
    a.position.x = s * 0.62;
    fore.add(mesh(box(0.18, 0.5, 0.18), dark, 0, -0.25, 0));
    fore.add(mesh(box(0.24, 0.14, 0.24), mat, 0, -0.55, 0));
    a.add(fore);
    body.add(a);
    arms.push(a);
  }
  void cyl;
  muzzle.position.set(0, 1.4, 0.8);
}

// ------------------------------------------------------------------ 8. Cortex rampant
function summoner(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, ico, oct, tor, blob, body, legs, spinners, muzzle, mat, dark, trim, glowMat } = k;
  const crystal = crystalMat(k, 0.9);
  const nerve = clothMat(k, 0xc8d2e0);
  // filaments : six pattes fines, hanches au niveau de l'amas
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1;
    const z = [0.45, 0.0, -0.45][Math.floor(i / 2)];
    const p = new k.THREE.Group();
    p.position.set(s * 0.35, 1.0, z);
    const out = new k.THREE.Group();
    out.rotation.z = s * -0.75;
    out.add(mesh(cyl(0.025, 0.018, 0.7, 4), i % 3 === 0 ? trim : nerve, 0, -0.35, 0));
    const low = new k.THREE.Group();
    low.position.set(0, -0.7, 0);
    low.rotation.z = s * 0.7;
    low.add(mesh(cyl(0.018, 0.008, 0.55, 4), nerve, 0, -0.27, 0));
    out.add(low);
    p.add(out);
    body.add(p);
    legs.push(p);
  }
  // fragment de machine bâtisseuse : socle sombre, anneaux dorés, câbles
  body.add(mesh(cyl(0.55, 0.7, 0.3, 6), dark, 0, 0.98, 0));
  body.add(mesh(cyl(0.6, 0.6, 0.07, 6), trim, 0, 1.15, 0));
  body.add(mesh(cyl(0.5, 0.5, 0.06, 6), trim, 0, 0.85, 0));
  body.add(mesh(box(0.7, 0.34, 0.4), mat, -0.1, 1.04, -0.3, 0, 0.3));
  body.add(mesh(cyl(0.18, 0.18, 0.4, 6), mat, -0.45, 1.2, -0.1, 0, 0, 0.2));
  body.add(mesh(tor(0.34, 0.03, Math.PI * 2), trim, 0, 1.28, 0, Math.PI / 2));
  // amas de tissu nerveux
  const mass = mesh(blob(0.45, 2), nerve, 0, 1.38, 0);
  mass.scale.set(1.1, 0.8, 1);
  body.add(mass);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    body.add(mesh(blob(0.14, i + 3), nerve, Math.cos(a) * 0.42, 1.3 + (i % 2) * 0.12, Math.sin(a) * 0.4));
  }
  // grappe de cristal blanc au sommet
  const crys: Array<[number, number, number, number, number, number]> = [
    [0, 1.7, 0, 0.2, 2.0, 0], [0.18, 1.62, 0.08, 0.14, 1.8, 0.45], [-0.2, 1.62, -0.04, 0.15, 1.7, -0.5],
    [0.05, 1.6, -0.2, 0.13, 1.6, 0.2], [-0.05, 1.62, 0.22, 0.12, 1.5, -0.2],
  ];
  crys.forEach(([x, y, z, r, h, rz], i) => {
    const c = mesh(oct(r), crystal, x, y, z, 0, i, rz);
    c.scale.set(0.7, h, 0.7);
    body.add(c);
  });
  body.add(mesh(ico(0.1, 0), glowMat, 0, 1.55, 0.05));
  // yeux/lueurs : petits nœuds lumineux sur l'amas
  for (const [x, y, z] of [[0.35, 1.45, 0.3], [-0.38, 1.4, 0.2], [0.3, 1.25, -0.35]]) body.add(mesh(sph(0.06, 5, 4), glowMat, x, y, z));
  // câbles : de la machine au filament de sol
  for (const s of [-1, 1]) {
    body.add(mesh(cyl(0.02, 0.02, 0.8, 4), dark, s * 0.5, 0.75, -0.35, 0.7, 0, s * 0.4));
    body.add(mesh(cyl(0.02, 0.02, 0.7, 4), dark, s * 0.25, 1.0, -0.58, 1.0, 0, s * 0.2));
  }
  // buse d'impression, vers l'avant-bas
  const nozzle = new k.THREE.Group();
  nozzle.position.set(0, 1.0, 0.5);
  nozzle.rotation.x = -(Math.PI / 2 - 0.35);
  nozzle.add(mesh(cyl(0.2, 0.28, 0.2, 6), trim, 0, -0.1, 0));
  nozzle.add(mesh(cyl(0.12, 0.2, 0.3, 6), mat, 0, -0.35, 0));
  nozzle.add(mesh(cyl(0.14, 0.12, 0.06, 6), trim, 0, -0.52, 0));
  nozzle.add(mesh(cyl(0.08, 0.08, 0.04, 6), glowMat, 0, -0.56, 0));
  body.add(nozzle);
  // anneau doré qui tourne face à la buse
  const ring = new k.THREE.Group();
  ring.position.set(0, 0.76, 1.05);
  ring.add(mesh(tor(0.2, 0.022, Math.PI * 2), trim, 0, 0, 0));
  ring.add(mesh(box(0.07, 0.05, 0.05), glowMat, 0.2, 0, 0));
  body.add(ring);
  spinners.push(ring);
  void cone;
  muzzle.position.set(0, 0.76, 1.05);
}
