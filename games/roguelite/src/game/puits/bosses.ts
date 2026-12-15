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

function extraMat(k: CiteKit, color: number, opts: { rough?: number; emissive?: number; opacity?: number } = {}) {
  const m = new k.THREE.MeshStandardMaterial({
    color,
    roughness: opts.rough ?? 0.8,
    metalness: 0.05,
    flatShading: true,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissive ? 0.6 : 0,
    transparent: opts.opacity !== undefined,
    opacity: opts.opacity ?? 1,
  });
  k.extra.push(m);
  return m;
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
  const { THREE, mesh, box, sph, cyl, cone, oct, blob, tor, body, glowMat } = k;
  const nerve = extraMat(k, 0xd8a0b8, { rough: 0.6, emissive: 0x803060 });
  const flesh = extraMat(k, 0x5a3050, { rough: 0.9 });
  const crystal = extraMat(k, 0x1a1028, { rough: 0.2, emissive: 0x5040a0, opacity: 0.92 });
  const cable = extraMat(k, 0x2a1c30, { rough: 0.7 });
  // masse centrale palpitante
  const core = mesh(blob(1.9, 91), flesh, 0, 3.2, 0);
  core.scale.set(1.15, 0.95, 1.0);
  body.add(core);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    const b = mesh(blob(0.7 + (i % 3) * 0.2, 92 + i), i % 2 ? flesh : nerve, Math.cos(a) * 1.6, 2.4 + Math.sin(i * 1.9) * 1.2, Math.sin(a) * 1.4);
    body.add(b);
  }
  // le pavillon : une spirale d'écoute ouverte vers l'avant, le point faible au fond
  const ear = new THREE.Group();
  ear.position.set(0, 3.6, 1.5);
  for (let i = 0; i < 6; i++) ear.add(mesh(tor(0.25 + i * 0.22, 0.09, Math.PI * 1.6), i % 2 ? nerve : flesh, 0, 0, -i * 0.12, 0, 0, i * 0.5));
  ear.add(mesh(sph(0.45, 8, 6), glowMat, 0, 0, -0.5));
  body.add(ear);
  // aiguilles de cristal noir hérissées sur le dos
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const tilt = 0.5 + (i % 3) * 0.25;
    body.add(mesh(cone(0.22, 1.6 + (i % 4) * 0.5, 4), crystal, Math.cos(a) * 1.4, 4.2 + Math.sin(i) * 0.4, Math.sin(a) * 1.2 - 0.4, Math.sin(a) * tilt, 0, -Math.cos(a) * tilt));
  }
  body.add(mesh(oct(0.7), crystal, 0, 5.6, -0.3));
  // faisceaux de nerfs : six « membres » qui fouettent (animés)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 1.5, 2.2, Math.sin(a) * 1.5);
    g.rotation.y = -a + Math.PI / 2;
    let y = 0;
    let z = 0;
    for (let s = 0; s < 4; s++) {
      g.add(mesh(cyl(0.16 - s * 0.03, 0.2 - s * 0.03, 1.1, 5), s % 2 ? nerve : flesh, 0, y - 0.3, z + 0.5, 0.9 + s * 0.15));
      y -= 0.45;
      z += 0.9;
    }
    g.add(mesh(sph(0.1, 4, 3), glowMat, 0, y, z + 0.3));
    body.add(g);
    k.legs.push(g);
  }
  // les chaînes : câbles de Cortex qui la tiennent depuis le fond du puits
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.2;
    const pts = [
      new THREE.Vector3(Math.cos(a) * 1.2, 2.6, Math.sin(a) * 1.2),
      new THREE.Vector3(Math.cos(a) * 5, 0.6, Math.sin(a) * 5),
      new THREE.Vector3(Math.cos(a) * 12, -6, Math.sin(a) * 12),
      new THREE.Vector3(Math.cos(a) * 16, -26, Math.sin(a) * 16),
    ];
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.28, 5, false);
    body.add(new THREE.Mesh(tube, cable));
    // colliers de cristal là où le câble mord la chair
    body.add(mesh(tor(0.45, 0.12), crystal, Math.cos(a) * 1.6, 2.5, Math.sin(a) * 1.6, Math.PI / 2));
  }
  void box;
  void sph;
  k.muzzle.position.set(0, 3.6, 2.0);
}

// ---------------------------------------------------------------------------------------------
// Le Dr Aurèle Sand — le super-Cortex. Un torse encore humain au centre d'une masse de tissu et de
// cristal, l'interface NX-7 incrustée dans le front ; des dizaines de câbles organiques jaillissent
// du sol et plongent dans le puits : ce sont ses bras.
function sand(k: CiteKit) {
  const { THREE, mesh, box, sph, cyl, cone, oct, blob, tor, body, glowMat } = k;
  const flesh = extraMat(k, 0x4a2a44, { rough: 0.9 });
  const tissue = extraMat(k, 0x7a4a6a, { rough: 0.7 });
  const skin = extraMat(k, 0xc8a898, { rough: 0.8 });
  const crystal = extraMat(k, 0x1a1028, { rough: 0.2, emissive: 0x6050c0, opacity: 0.92 });
  const metal = extraMat(k, 0x8a90a0, { rough: 0.35 });
  const cableM = extraMat(k, 0x2a1c30, { rough: 0.7 });
  const vein = extraMat(k, 0xffa8d0, { rough: 0.4, emissive: 0xc05090 });
  // la masse : socle de tissu et de cristal, fondu dans l'îlot
  const base = mesh(blob(2.4, 111), flesh, 0, 1.0, 0);
  base.scale.set(1.25, 0.6, 1.2);
  body.add(base);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    body.add(mesh(blob(0.9 + (i % 3) * 0.25, 112 + i), i % 2 ? tissue : flesh, Math.cos(a) * 2.2, 1.2 + (i % 2) * 0.5, Math.sin(a) * 2.0));
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    body.add(mesh(cone(0.3, 2.0 + (i % 3) * 0.8, 4), crystal, Math.cos(a) * 2.6, 2.0, Math.sin(a) * 2.4 - 0.3, Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5));
  }
  // le torse humain, émergeant de la masse, bras pris dans les câbles
  const torso = mesh(cyl(0.48, 0.42, 1.3, 7), skin, 0, 3.1, 0.4);
  torso.scale.set(1, 1, 0.7);
  body.add(torso);
  body.add(mesh(box(1.1, 0.25, 0.5), skin, 0, 3.75, 0.4));
  for (let i = 0; i < 4; i++) body.add(mesh(box(0.7, 0.04, 0.05), vein, 0, 2.7 + i * 0.18, 0.72, 0, 0, (i % 2 ? 1 : -1) * 0.2));
  body.add(mesh(cyl(0.14, 0.16, 0.3, 6), skin, 0, 4.0, 0.42));
  const head = mesh(blob(0.34, 121), skin, 0, 4.4, 0.48);
  head.scale.set(0.85, 1.05, 0.95);
  body.add(head);
  // l'interface NX-7 : couronne de métal et d'électrodes incrustée dans le front, qui luit
  body.add(mesh(tor(0.3, 0.05, Math.PI * 1.2), metal, 0, 4.62, 0.5, 0.2, 0, Math.PI * -0.1));
  body.add(mesh(box(0.34, 0.08, 0.08), glowMat, 0, 4.58, 0.8));
  for (let i = 0; i < 5; i++) body.add(mesh(cyl(0.015, 0.015, 0.6, 3), metal, (i - 2) * 0.1, 4.95, 0.4 - Math.abs(i - 2) * 0.04, -0.4, 0, (i - 2) * 0.2));
  // yeux fermés, une larme de lumière
  body.add(mesh(box(0.22, 0.03, 0.03), crystal, 0, 4.42, 0.8));
  // bras : avalés par des câbles à hauteur des coudes (animés : ils se tendent)
  for (const s of [-1, 1]) {
    const a = new THREE.Group();
    a.position.set(s * 0.6, 3.6, 0.4);
    a.add(mesh(cyl(0.11, 0.1, 0.9, 5), skin, s * 0.3, -0.25, 0.1, 0, 0, s * 1.0));
    a.add(mesh(cyl(0.16, 0.28, 2.6, 5), cableM, s * 1.6, -0.9, 0.4, 0.3, 0, s * 1.2));
    a.add(mesh(sph(0.12, 4, 3), vein, s * 0.75, -0.45, 0.2));
    body.add(a);
    k.arms.push(a);
  }
  // les câbles : quatorze faisceaux fins qui jaillissent de la masse, ras du sol, et plongent vers le
  // vide ; aucun devant le torse (on doit voir l'homme) (animés)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.31;
    if (Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2))) < 0.5) continue;
    const g = new THREE.Group();
    g.position.set(Math.cos(a) * 2.2, 0.9, Math.sin(a) * 2.0);
    g.rotation.y = -a + Math.PI / 2;
    const up = 0.9 + (i % 3) * 0.6;
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, up, 1.2),
      new THREE.Vector3(0, up * 0.5, 3.0),
      new THREE.Vector3(0, -1.2, 6.5),
      new THREE.Vector3(0, -16, 10),
    ];
    const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.1 + (i % 3) * 0.05, 5, false);
    g.add(new THREE.Mesh(tube, i % 4 === 0 ? vein : cableM));
    g.add(mesh(oct(0.1), glowMat, 0, up * 0.9, 1.4));
    body.add(g);
    if (i % 2 === 0) k.legs.push(g);
  }
  void tor;
  k.muzzle.position.set(0, 3.6, 1.5);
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
