import type { CiteKit } from '../enemyModels';

// Cité Close — les cinq hôtes (boss). Échelle : centre de masse ≈ 3 m, point faible ≈ 3 m, avancé vers +z.

export const CITE_BOSSES = new Set<string>(['breach', 'veilleuse', 'archiviste', 'macon', 'ecoute']);

export function buildCiteBoss(model: string, k: CiteKit) {
  switch (model) {
    case 'breach': return breach(k);
    case 'veilleuse': return veilleuse(k);
    case 'archiviste': return archiviste(k);
    case 'macon': return macon(k);
    case 'ecoute': return ecoute(k);
    default: {
      k.body.add(k.mesh(k.box(2, 4, 1.5), k.mat, 0, 2, 0));
      k.body.add(k.mesh(k.sph(0.6), k.glowMat, 0, 3, 0.8));
      k.muzzle.position.set(0, 3, 1.4);
    }
  }
}

/** Matériau supplémentaire à facettes (passé en ps1 et libéré par le jeu). */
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

/** Groupe tournant autour de l'axe avant (z) : un spinner « foret ». */
function fwdSpinner(k: CiteKit, x: number, y: number, z: number) {
  const g = new k.THREE.Group();
  g.position.set(x, y, z);
  k.body.add(g);
  k.spinners.push(g);
  return g;
}

// ---------------------------------------------------------------------------------------------
// 1. Le Contremaître de la Brèche — chef d'équipe fondu à sa foreuse, dans un pan de mur bâtisseur
function breach(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, oct, blob, tor, body, mat, dark, trim, glowMat } = k;
  const suit = extraMat(k, 0xc9742e, { rough: 0.95 }); // combinaison orange délavée
  const crystal = extraMat(k, 0xe8f2ff, { rough: 0.3, emissive: 0x6fa8e0, opacity: 0.88 });

  // pan de mur bâtisseur, éventré
  body.add(mesh(box(6.2, 6.4, 1.3), mat, 0, 3.2, -2.0));
  body.add(mesh(box(2.0, 6.9, 1.0), dark, -2.9, 3.4, -1.4));
  body.add(mesh(box(1.6, 5.2, 1.0), dark, 3.0, 2.6, -1.5));
  for (let i = 0; i < 6; i++) {
    const x = -2.6 + (i % 3) * 2.6, y = 1.2 + Math.floor(i / 3) * 3.2 + (i % 2) * 0.6;
    body.add(mesh(box(1.3, 0.8, 0.5), i % 2 ? mat : trim, x, y, -1.2, 0, 0.06 * (i - 2), 0.05 * (i % 3 - 1)));
  }
  // lèvres de la brèche : blocs arrachés tout autour du trou
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    body.add(mesh(box(0.8, 0.6, 0.7), mat, Math.cos(a) * 2.0, 3.0 + Math.sin(a) * 1.9, -1.2, 0.3 * i, 0.4 * i, 0.2 * i));
  }

  // bâti de l'engin : chenilles et châssis
  for (const s of [-1, 1]) {
    body.add(mesh(box(0.9, 1.1, 3.8), dark, s * 1.65, 0.55, -0.2));
    body.add(mesh(cyl(0.6, 0.6, 1.0, 6), trim, s * 1.65, 0.6, 1.75, 0, 0, Math.PI / 2));
    body.add(mesh(cyl(0.6, 0.6, 1.0, 6), trim, s * 1.65, 0.6, -2.0, 0, 0, Math.PI / 2));
  }
  body.add(mesh(box(2.5, 1.2, 3.4), mat, 0, 1.5, -0.2));
  body.add(mesh(box(2.1, 0.5, 1.6), dark, 0, 2.3, -1.1));
  // arceau de cabine tordu
  for (const s of [-1, 1]) body.add(mesh(cyl(0.1, 0.14, 2.6, 5), trim, s * 1.2, 3.1, -0.9, 0.1, 0, -s * 0.12));
  body.add(mesh(box(2.8, 0.14, 0.14), trim, 0, 4.35, -1.0, 0, 0, 0.05));

  // le contremaître : torse pris dans la machine
  const torso = mesh(cyl(0.8, 0.62, 1.6, 6), suit, 0, 3.0, -0.1, 0.25);
  torso.scale.set(1.1, 1, 0.7);
  body.add(torso);
  body.add(mesh(box(1.1, 0.12, 0.08), trim, 0, 3.1, 0.38, 0.25)); // bande réfléchissante
  body.add(mesh(box(1.0, 0.1, 0.08), trim, 0, 2.7, 0.3, 0.25));
  body.add(mesh(blob(0.55, 31), suit, 0, 3.75, 0.1)); // épaules voûtées
  body.add(mesh(blob(0.42, 33), mat, 0, 3.55, 0.75)); // visage (cire d'os)
  body.add(mesh(sph(0.5, 8, 5), trim, 0, 3.8, 0.7, 0, 0, 0)); // casque
  body.add(mesh(box(1.1, 0.07, 0.5), trim, 0, 3.62, 0.9)); // visière
  body.add(mesh(sph(0.2, 7, 5), glowMat, 0, 3.95, 1.1)); // lampe frontale
  body.add(mesh(box(0.4, 0.1, 0.1), glowMat, 0, 3.45, 1.12)); // bouche ouverte, cri
  // bras fondus dans la machine
  for (const s of [-1, 1]) {
    const a = new k.THREE.Group();
    a.position.set(s * 1.0, 3.5, 0.0);
    a.add(mesh(cyl(0.3, 0.26, 1.7, 5), suit, 0, -0.8, 0.35, -0.4));
    a.add(mesh(blob(0.38, 35 + s), mat, 0, -1.55, 0.75));
    body.add(a);
    k.arms.push(a);
  }

  // foret : collier + cône strié qui tourne
  body.add(mesh(cyl(0.95, 1.05, 0.8, 8), dark, 0, 1.9, 1.7, Math.PI / 2));
  body.add(mesh(cyl(0.45, 0.45, 1.2, 6), trim, 0, 1.9, 1.5, Math.PI / 2));
  const drill = fwdSpinner(k, 0, 1.9, 3.3);
  drill.add(mesh(cone(1.0, 2.8, 8), trim, 0, 0, 0, Math.PI / 2));
  for (let i = 0; i < 3; i++) drill.add(mesh(tor(0.78 - i * 0.2, 0.07), dark, 0, 0, -0.9 + i * 0.7));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    drill.add(mesh(box(0.14, 0.4, 1.8), glowMat, Math.cos(a) * 0.55, Math.sin(a) * 0.55, -0.2, 0, 0, a + Math.PI / 2));
  }

  // cristal blanc qui envahit tout
  const spike = (x: number, y: number, z: number, s: number, rx: number, rz: number) => {
    const m = mesh(oct(0.5), crystal, x, y, z, rx, 0, rz);
    m.scale.set(0.55 * s, 1.9 * s, 0.55 * s);
    body.add(m);
  };
  spike(-1.0, 3.9, -0.8, 1.4, 0.2, 0.5); spike(1.1, 4.1, -0.7, 1.7, 0.1, -0.4); spike(0, 4.5, -1.1, 1.3, -0.2, 0);
  spike(-1.6, 2.2, 0.4, 1.0, 0.3, 0.9); spike(1.7, 2.4, 0.6, 1.1, 0.2, -0.9); spike(1.1, 3.0, 0.6, 0.7, 0.2, -0.5);
  spike(2.3, 5.4, -1.7, 1.6, 0, -0.3); spike(-2.4, 5.6, -1.5, 1.8, 0, 0.3);
  body.add(mesh(blob(0.7, 37), crystal, -1.3, 1.1, 1.0));
  body.add(mesh(blob(0.6, 38), crystal, 1.5, 3.6, -0.9));

  k.muzzle.position.set(0, 3.5, 1.5);
}

// ---------------------------------------------------------------------------------------------
// 2. La Veilleuse — Bâtisseuse préservée, très grande, robe de tissu blanc, bâton-allumeur
function veilleuse(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, oct, blob, tor, body, mat, dark, trim, glowMat } = k;
  const cloth = extraMat(k, 0xefece4, { rough: 1 });
  const veil = extraMat(k, 0xdfe8f5, { rough: 1, opacity: 0.8 });

  // longue robe : base évasée en couches, tombant jusqu'au sol
  body.add(mesh(cyl(0.7, 1.7, 1.6, 8), cloth, 0, 0.8, 0));
  body.add(mesh(cyl(0.55, 0.7, 1.5, 8), mat, 0, 2.2, 0));
  body.add(mesh(cyl(0.7, 1.45, 0.5, 8), veil, 0, 0.35, 0.1));
  body.add(mesh(tor(1.45, 0.07, Math.PI * 2), trim, 0, 0.12, 0, Math.PI / 2));
  // buste mince, ceinture, plastron d'or
  const chest = mesh(cyl(0.65, 0.5, 1.4, 7), cloth, 0, 3.4, 0.0);
  chest.scale.set(1.0, 1, 0.7);
  body.add(chest);
  body.add(mesh(box(0.14, 1.2, 0.08), trim, 0, 3.5, 0.45));
  body.add(mesh(tor(0.5, 0.06), trim, 0, 2.75, 0, Math.PI / 2));
  // épaules et long cou
  body.add(mesh(box(1.9, 0.3, 0.6), cloth, 0, 4.15, 0));
  body.add(mesh(cyl(0.16, 0.2, 0.9, 6), mat, 0, 4.65, 0.1));
  // crâne allongé, sculpté, sans yeux : fente lumineuse verticale
  const skull = mesh(blob(0.42, 51), mat, 0, 5.15, 0.28);
  skull.scale.set(0.8, 1.55, 1.0);
  body.add(skull);
  body.add(mesh(box(0.05, 0.75, 0.05), glowMat, 0, 5.2, 0.76));
  body.add(mesh(box(0.38, 0.05, 0.05), trim, 0, 4.95, 0.7));
  for (let i = 0; i < 3; i++) body.add(mesh(cone(0.07, 0.8 + i * 0.12, 4), trim, (i - 1) * 0.2, 6.0 + (i === 1 ? 0.2 : 0), 0.0, -0.25, 0, (1 - i) * 0.3));
  // halo vertical derrière la tête
  body.add(mesh(tor(0.95, 0.05), trim, 0, 5.2, -0.35));
  body.add(mesh(tor(0.7, 0.03), glowMat, 0, 5.2, -0.36));
  // voile dorsal et rubans de tissu qui pendent
  body.add(mesh(box(1.4, 4.2, 0.06), veil, 0, 3.2, -0.65, -0.08));
  for (const s of [-1, 1]) {
    body.add(mesh(box(0.35, 3.0, 0.05), cloth, s * 0.95, 2.8, 0.15, 0, 0, s * 0.1));
    body.add(mesh(box(0.3, 2.6, 0.05), cloth, s * 0.55, 1.8, -0.55, 0.12, 0, s * -0.05));
  }

  // bâton-allumeur tenu à droite, lanterne au sommet
  body.add(mesh(cyl(0.07, 0.09, 6.2, 5), dark, 1.35, 3.1, 0.8));
  body.add(mesh(sph(0.17, 5, 4), trim, 1.35, 3.0, 0.8));
  body.add(mesh(cyl(0.3, 0.22, 0.2, 6), trim, 1.35, 6.05, 0.8));
  body.add(mesh(oct(0.38), glowMat, 1.35, 6.5, 0.8));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    body.add(mesh(box(0.04, 0.9, 0.04), trim, 1.35 + Math.cos(a) * 0.34, 6.45, 0.8 + Math.sin(a) * 0.34));
  }
  body.add(mesh(cone(0.25, 0.4, 6), trim, 1.35, 7.05, 0.8));
  // bras droit (statique, tient le bâton) ; bras gauche (animé) : paume ouverte
  const ar = new k.THREE.Group();
  ar.position.set(1.0, 4.0, 0.1);
  ar.add(mesh(cyl(0.12, 0.1, 1.4, 5), cloth, 0.12, -0.55, 0.35, -0.5, 0, -0.25));
  ar.add(mesh(sph(0.15, 5, 4), mat, 0.35, -1.0, 0.7));
  body.add(ar);
  const al = new k.THREE.Group();
  al.position.set(-1.0, 4.0, 0.1);
  al.add(mesh(cyl(0.12, 0.1, 1.6, 5), cloth, -0.1, -0.7, 0.2, -0.3, 0, 0.12));
  al.add(mesh(box(0.35, 0.05, 0.4), mat, -0.15, -1.45, 0.45));
  for (let i = 0; i < 3; i++) al.add(mesh(cone(0.03, 0.4, 4), mat, -0.28 + i * 0.13, -1.45, 0.78, Math.PI / 2));
  body.add(al);
  k.arms.push(al);

  // lanternes flottantes en orbite
  for (const [r, y, n, ph] of [[2.6, 3.0, 7, 0], [3.4, 4.6, 5, 0.6]] as const) {
    const g = new k.THREE.Group();
    g.position.y = y;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ph;
      const lx = Math.cos(a) * r, lz = Math.sin(a) * r, ly = Math.sin(i * 2.3) * 0.5;
      g.add(mesh(oct(0.2), glowMat, lx, ly, lz));
    }
    k.yspin(g);
  }
  k.muzzle.position.set(0.8, 4.0, 1.4);
}

// ---------------------------------------------------------------------------------------------
// 3. Le Cortex-Archiviste — bio-ordinateur géant, branché sur sa machine, extractible de son socle
function archiviste(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, blob, tor, body, mat, dark, trim, glowMat } = k;
  const crystal = extraMat(k, 0xeaf3ff, { rough: 0.3, emissive: 0x7fb4e8, opacity: 0.9 });
  const tissue = extraMat(k, 0xe6d9d2, { rough: 0.9 });

  // socle séparé : dalle basse + piliers + couronne de brides, l'écart laisse voir les câbles
  body.add(mesh(cyl(2.7, 3.0, 0.7, 10), dark, 0, 0.35, 0));
  body.add(mesh(cyl(2.2, 2.4, 0.2, 10), trim, 0, 0.8, 0));
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    body.add(mesh(box(0.45, 0.8, 0.45), mat, Math.cos(a) * 1.9, 1.3, Math.sin(a) * 1.9));
  }
  body.add(mesh(cyl(1.7, 1.2, 0.5, 8), dark, 0, 1.95, 0));

  // masse cérébrale : cristal blanc + tissu, lobes
  const cx = 0, cy = 3.5;
  const hemi = (s: number, seed: number) => {
    const b = mesh(blob(1.25, seed), crystal, s * 0.85, cy, -0.1);
    b.scale.set(1, 0.95, 1.15);
    body.add(b);
  };
  hemi(-1, 61); hemi(1, 62);
  body.add(mesh(blob(0.95, 63), tissue, cx, cy + 0.85, -0.2));
  body.add(mesh(blob(0.7, 64), tissue, cx, cy - 0.5, -0.5));
  body.add(mesh(blob(0.5, 65), crystal, -0.5, cy + 1.2, 0.7));
  // machine : anneaux dorés concentriques, derrière le cerveau, qui tournent
  const rings: [number, number][] = [[3.0, 0.14], [2.4, 0.12], [1.85, 0.1]];
  rings.forEach(([r, t], i) => {
    const g = fwdSpinner(k, 0, cy, -1.4 - i * 0.15);
    g.add(mesh(tor(r, t), i === 1 ? mat : trim, 0, 0, 0));
    for (let q = 0; q < 2; q++) {
      const a = q * Math.PI + i * 0.4;
      g.add(mesh(box(0.35, 0.35, 0.3), dark, Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, a));
    }
  });
  body.add(mesh(cyl(0.4, 0.4, 1.4, 6), dark, 0, cy, -1.2, Math.PI / 2));
  // œil-lecteur central : objectif doré + lentille lumineuse
  body.add(mesh(tor(0.6, 0.1), trim, 0, 3.1, 1.15));
  body.add(mesh(sph(0.46, 8, 6), glowMat, 0, 3.1, 1.15));
  body.add(mesh(cyl(0.7, 0.7, 0.4, 8), dark, 0, 3.1, 0.85, Math.PI / 2));
  // casiers de mémoire : deux murs d'alvéoles de chaque côté
  for (const s of [-1, 1]) {
    body.add(mesh(box(1.5, 4.8, 0.5), dark, s * 4.1, 3.2, -0.4, 0, s * -0.35));
    for (let i = 0; i < 9; i++) {
      const cxl = (i % 3 - 1) * 0.42, cyl_ = Math.floor(i / 3) * 1.3 - 1.3;
      const px = s * 4.1 + cxl * Math.cos(0.35), pz = -0.4 + s * -cxl * Math.sin(0.35) + 0.28;
      body.add(mesh(box(0.3, 0.42, 0.1), (i * 7) % 5 === 0 ? trim : glowMat, px, 3.2 + cyl_, pz, 0, s * -0.35));
    }
  }
  // câbles / tentacules qui pendent (pivot en haut)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.2;
    const t = new k.THREE.Group();
    t.position.set(Math.cos(a) * 1.5, 2.3, Math.sin(a) * 1.5);
    t.add(mesh(cyl(0.12, 0.07, 2.0, 5), i % 2 ? tissue : dark, 0, -1.0, 0));
    t.add(mesh(sph(0.16, 5, 4), glowMat, 0, -2.0, 0));
    t.rotation.z = Math.cos(a) * 0.25;
    body.add(t);
    k.legs.push(t);
  }
  void cone; void sph;
  k.muzzle.position.set(0, 3.1, 1.6);
}

// ---------------------------------------------------------------------------------------------
// 4. Le Maître-Maçon — colosse trapu à moitié pris dans le mur qu'il a bâti
function macon(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, oct, blob, body, mat, dark, trim, glowMat } = k;
  const cloth = extraMat(k, 0xb99a52, { rough: 0.9 }); // tablier doré terni

  // le mur dans son dos : briques saillantes
  body.add(mesh(box(6.4, 6.0, 1.4), mat, 0, 3.0, -1.9));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
    const off = r % 2 ? 0.8 : 0;
    body.add(mesh(box(1.8, 1.1, 0.3), (r + c) % 3 === 0 ? dark : mat, -2.0 + c * 2.0 + off, 0.8 + r * 1.4, -1.1));
  }
  // pans de blocs sur le dos et les épaules (le mur le dévore)
  body.add(mesh(box(2.3, 1.5, 1.4), mat, 1.5, 4.7, -0.6, 0.1, 0.2, -0.15));
  body.add(mesh(box(1.7, 1.2, 1.2), dark, -1.7, 4.8, -0.5, 0.0, -0.25, 0.2));
  body.add(mesh(box(1.2, 1.0, 1.0), mat, 0.2, 5.3, -0.9, 0.2, 0.3, 0.1));
  body.add(mesh(box(1.3, 2.4, 1.2), dark, 0, 3.2, -0.9));

  // jambes courtes et massives
  for (const s of [-1, 1]) {
    const l = k.leg(s * 0.9, 0, 1.9, 0.6, dark);
    l.position.set(s * 0.9, 1.9, 0);
    body.add(l);
    k.legs.push(l);
    body.add(mesh(box(1.2, 0.35, 1.7), mat, s * 0.9, 0.18, 0.2));
  }
  // torse, ventre, tablier doré
  const torso = mesh(box(3.0, 2.3, 1.7), mat, 0, 3.0, 0);
  body.add(torso);
  body.add(mesh(box(2.4, 0.8, 1.5), dark, 0, 4.1, 0.1));
  body.add(mesh(box(1.8, 1.9, 0.12), cloth, 0, 2.5, 0.92));
  body.add(mesh(box(2.8, 0.2, 0.2), trim, 0, 3.4, 0.9));
  body.add(mesh(box(0.14, 1.9, 0.14), trim, 0, 2.5, 1.0));
  // épaules rondes de pierre
  for (const s of [-1, 1]) body.add(mesh(blob(0.95, 70 + s), mat, s * 1.85, 4.2, 0));
  // tête sculptée : crâne carré, arcade, mâchoire, barbe de ciseau
  body.add(mesh(box(1.0, 1.1, 1.0), mat, 0, 4.2, 0.95));
  body.add(mesh(box(1.2, 0.25, 0.4), dark, 0, 4.45, 1.5));
  body.add(mesh(box(0.85, 0.35, 0.5), mat, 0, 3.8, 1.5));
  for (let i = 0; i < 3; i++) body.add(mesh(cone(0.14, 0.7, 4), trim, (i - 1) * 0.28, 3.4, 1.4, Math.PI));
  for (const s of [-1, 1]) body.add(mesh(box(0.3, 0.07, 0.07), glowMat, s * 0.28, 4.3, 1.5));
  body.add(mesh(box(1.1, 0.2, 1.1), trim, 0, 4.85, 0.9)); // diadème de maître d'œuvre

  // bras droit : marteau géant ; bras gauche : truelle
  const ar = new k.THREE.Group();
  ar.position.set(1.95, 4.1, 0.2);
  ar.add(mesh(cyl(0.45, 0.5, 1.6, 6), mat, 0.1, -0.8, 0.1));
  ar.add(mesh(sph(0.4, 6, 5), dark, 0.1, -1.7, 0.4));
  ar.add(mesh(cyl(0.12, 0.12, 3.6, 5), dark, 0.1, -0.7, 0.9));
  ar.add(mesh(box(1.6, 1.0, 1.0), trim, 0.1, 1.3, 0.9));
  ar.add(mesh(box(1.8, 0.2, 1.2), dark, 0.1, 1.3, 0.9));
  body.add(ar);
  k.arms.push(ar);
  const al = new k.THREE.Group();
  al.position.set(-1.95, 4.1, 0.2);
  al.add(mesh(cyl(0.42, 0.46, 1.5, 6), mat, -0.1, -0.75, 0.2));
  al.add(mesh(sph(0.36, 6, 5), dark, -0.1, -1.6, 0.5));
  const blade = mesh(cone(0.7, 1.9, 4), trim, -0.1, -1.7, 1.5, Math.PI / 2 + 0.2);
  blade.scale.set(1, 1, 0.18);
  al.add(blade);
  al.add(mesh(cyl(0.08, 0.08, 0.8, 5), dark, -0.1, -1.65, 0.7, Math.PI / 2));
  body.add(al);
  k.arms.push(al);

  // blocs flottants en orbite
  for (const [r, y, n, ph, sz] of [[3.4, 3.2, 6, 0, 0.55], [2.7, 5.6, 4, 0.8, 0.45]] as const) {
    const g = new k.THREE.Group();
    g.position.y = y;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ph;
      g.add(mesh(box(sz * 1.5, sz, sz), i % 2 ? mat : dark, Math.cos(a) * r, Math.sin(i * 1.7) * 0.6, Math.sin(a) * r, 0.4 * i, 0.5 * i, 0.2 * i));
    }
    k.yspin(g);
  }
  void oct;
  k.muzzle.position.set(0, 3.0, 1.6);
}

// ---------------------------------------------------------------------------------------------
// 5. L'Écoute — Cortex colossal enroulé autour d'un puits, relais du signal qui monte
function ecoute(k: CiteKit) {
  const { mesh, box, sph, cyl, cone, ico, blob, tor, body, mat, dark, trim, glowMat } = k;
  const crystal = extraMat(k, 0xe9f3ff, { rough: 0.3, emissive: 0x7fb4e8, opacity: 0.92 });

  // margelle du puits au centre + lueur qui monte du fond
  body.add(mesh(cyl(1.75, 1.95, 0.9, 12), mat, 0, 0.45, 0));
  body.add(mesh(tor(1.55, 0.2), trim, 0, 0.92, 0, Math.PI / 2));
  body.add(mesh(cyl(1.4, 1.4, 0.06, 12), glowMat, 0, 0.8, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    body.add(mesh(box(0.5, 0.3, 0.7), dark, Math.cos(a) * 1.9, 0.2, Math.sin(a) * 1.9, 0, -a, 0));
  }
  // faisceau du signal : colonne fine du puits à l'organe
  body.add(mesh(cyl(0.1, 0.22, 2.4, 6), glowMat, 0, 2.0, 0));

  // corps annelé en spirale autour du puits : arcs de tore qui se recouvrent
  const N = 14;
  for (let i = 0; i < N; i++) {
    const r = 2.1 - i * 0.04, y = 0.9 + i * 0.42;
    const g = new k.THREE.Group();
    g.position.set(0, y, 0);
    g.rotation.y = i * 0.9;
    g.add(mesh(tor(r, 0.36 - i * 0.008, 1.1), i % 2 ? crystal : mat, 0, 0, 0, -Math.PI / 2));
    if (i % 3 === 0) g.add(mesh(box(0.14, 0.9, 0.14), trim, r, 0, 0));
    body.add(g);
  }
  // tête du serpent : pavillon d'écoute le plus haut, tourné vers le bas
  body.add(mesh(blob(0.7, 91), crystal, 0.9, 6.5, 1.3));
  // pavillons dorés (cônes évasés vers le bas) accrochés à de fines hampes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, r = 2.1 - (i % 2) * 0.4, y = 5.0 + (i % 3) * 0.5;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    body.add(mesh(cyl(0.05, 0.05, 1.5, 4), dark, x, y + 0.9, z));
    body.add(mesh(cone(0.65, 1.0, 7), trim, x, y - 0.1, z));
    body.add(mesh(sph(0.12, 5, 4), glowMat, x, y - 0.5, z));
  }
  // organe central : œil/cœur qui pulse (la lueur de tir)
  body.add(mesh(ico(0.85, 1), glowMat, 0, 3.4, 0.2));
  body.add(mesh(tor(1.15, 0.07), trim, 0, 3.4, 0.2));
  body.add(mesh(tor(1.0, 0.05), trim, 0, 3.4, 0.2, Math.PI / 2));
  // lueurs en spirale qui montent le long du faisceau
  const g = new k.THREE.Group();
  g.position.y = 0;
  for (let i = 0; i < 9; i++) {
    const a = i * 1.3;
    g.add(mesh(sph(0.11, 5, 4), glowMat, Math.cos(a) * 1.25, 1.0 + i * 0.55, Math.sin(a) * 1.25));
  }
  k.yspin(g);
  // aiguilles de cristal sur le dos
  for (let i = 0; i < 3; i++) {
    const m = mesh(cone(0.18, 1.8 + i * 0.4, 5), crystal, -0.6 + i * 0.6, 6.9, -0.3, 0.1 * i - 0.1);
    body.add(m);
  }
  k.muzzle.position.set(0, 3.3, 1.4);
}
