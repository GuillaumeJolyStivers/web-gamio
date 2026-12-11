import * as THREE from 'three';
import { block, prism, charMaterial, decalTexture, PartKit } from '../lowpoly';
import type { NpcModel } from './types';

// Pell, technicien de cuve du Berceau (v2.0, étape 3 bis) : vieux mécanicien voûté qui imprime les
// Répliques et s'y attache. Assis sur un tabouret (assise à 0,55 m), face à son pupitre (non inclus :
// plan de travail à y ≈ 0,95, bord avant à z ≈ +0,45). Racine au sol, regard vers +z.
// Routine : il tape (mains alternées, doigts qui tapotent), se recule de temps en temps pour se
// frotter la nuque ou se gratter la barbe, respire ; tourne la tête vers l'opérateur s'il est à
// moins de 5 m (±70°). `talk(on)` : mâchoire qui bouge et geste ample de la main droite.

const UPPER = 0.29;
const FORE = 0.26;
const THIGH = 0.44;
const SHIN = 0.43;
// pivot de la tête (base du crâne) par rapport au menton : les pièces du visage sont dessinées
// en « coordonnées visage » (origine au menton, y vers le haut, z vers l'avant)
const HY = 0.07;
const HZ = 0.045;

const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const smooth = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** Enveloppe douce : monte autour de `a`, redescend avant `b` (secondes). */
const env = (c: number, a: number, b: number) => smooth((c - a) / 0.8) * (1 - smooth((c - (b - 0.8)) / 0.8));

/** UV planes du visage : face avant en (x, y), flancs sur une colonne de bord ; `kind` choisit la bande de la texture. */
function faceUV(geo: THREE.BufferGeometry, ox: number, oy: number, kind: 'head' | 'jaw') {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  const e = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.subVectors(b, a).cross(e.subVectors(c, a));
    const side = Math.abs(n.x) > Math.abs(n.z) && Math.abs(n.x) > Math.abs(n.y);
    [a, b, c].forEach((p, k) => {
      const x = p.x + ox;
      const y = p.y + oy;
      const u = side ? (n.x > 0 ? 0.97 : 0.03) : (x + 0.08) / 0.16;
      const v = kind === 'head' ? 0.3 + (0.7 * (y - 0.06)) / 0.18 : (0.3 * y) / 0.07;
      uv[(i + k) * 2] = Math.min(0.99, Math.max(0.01, u));
      uv[(i + k) * 2 + 1] = Math.min(0.99, Math.max(0.01, v));
    });
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function buildPell(): NpcModel {
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const M = <T extends THREE.Material>(m: T) => {
    mats.push(m);
    return m;
  };
  const T = <X extends THREE.Texture>(t: X) => {
    textures.push(t);
    return t;
  };

  // --- textures propres (64 px, filtre au plus proche)
  // combinaison orange : trame, coutures, taches de graisse, zones délavées
  const suitTex = T(
    decalTexture((g, w, h) => {
      const r = rng(5);
      g.fillStyle = '#b5652a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.07)';
      for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
      for (let i = 0; i < 90; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(235,150,80,0.16)' : 'rgba(90,40,10,0.14)';
        g.fillRect((r() * w) | 0, (r() * h) | 0, 2 + ((r() * 5) | 0), 1 + ((r() * 3) | 0));
      }
      // taches de graisse : amas de pixels bruns
      for (const [cx, cy, rad] of [[14, 18, 7], [46, 44, 9], [48, 12, 4], [10, 50, 5]] as const) {
        for (let i = 0; i < rad * rad * 1.4; i++) {
          const ang = r() * 6.28;
          const d = Math.sqrt(r()) * rad;
          g.fillStyle = r() < 0.7 ? 'rgba(38,24,14,0.6)' : 'rgba(20,14,10,0.75)';
          g.fillRect((cx + Math.cos(ang) * d) | 0, (cy + Math.sin(ang) * d * 0.8) | 0, 2, 2);
        }
      }
      // coulure d'huile et couture pointillée
      g.fillStyle = 'rgba(30,20,12,0.5)';
      g.fillRect(30, 20, 1, 14);
      g.fillStyle = 'rgba(60,28,8,0.4)';
      for (let y = 0; y < h; y += 4) g.fillRect(31, y, 1, 2);
    }, 64, 64),
  );
  suitTex.wrapS = suitTex.wrapT = THREE.RepeatWrapping;
  // visage : peau marquée en haut (rides, poches, sillons), barbe grise de plusieurs jours en bas
  const faceTex = T(
    decalTexture((g, w, h) => {
      const r = rng(11);
      g.fillStyle = '#d4a587';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 80; i++) {
        g.fillStyle = r() < 0.5 ? 'rgba(160,100,80,0.14)' : 'rgba(245,210,180,0.14)';
        g.fillRect((r() * w) | 0, (r() * 45) | 0, 2 + ((r() * 4) | 0), 2 + ((r() * 3) | 0));
      }
      g.fillStyle = 'rgba(185,95,85,0.24)';
      g.fillRect(8, 28, 11, 7);
      g.fillRect(45, 28, 11, 7);
      // rides du front, pli entre les sourcils
      g.fillStyle = 'rgba(120,72,52,0.6)';
      for (const y of [3, 6, 9]) {
        g.fillRect(9 + (y % 3), y, 19, 1);
        g.fillRect(33, y + (y > 5 ? 0 : 1), 20, 1);
      }
      g.fillRect(31, 10, 1, 5);
      g.fillRect(33, 11, 1, 4);
      // poches sous les yeux, pattes d'oie
      g.fillStyle = 'rgba(105,70,90,0.42)';
      g.fillRect(12, 24, 11, 1);
      g.fillRect(41, 24, 11, 1);
      g.fillRect(13, 25, 9, 1);
      g.fillRect(42, 25, 9, 1);
      g.fillStyle = 'rgba(120,72,52,0.55)';
      for (const [y, l] of [[17, 4], [19, 5], [21, 4]] as const) {
        g.fillRect(5, y, l, 1);
        g.fillRect(59 - l, y, l, 1);
      }
      // sillons naso-géniens
      g.fillStyle = 'rgba(110,70,50,0.55)';
      for (let i = 0; i < 10; i++) {
        const x = 25 - ((i * 0.4) | 0);
        g.fillRect(x, 35 + i, 1, 1);
        g.fillRect(63 - x, 35 + i, 1, 1);
      }
      // barbe de quelques jours : joues puis menton, de plus en plus dense
      for (let i = 0; i < 320; i++) {
        const y = 28 + 17 * Math.sqrt(r());
        g.fillStyle = r() < 0.6 ? '#8e8e8a' : '#b7b4ac';
        g.fillRect((r() * w) | 0, y | 0, 1, 1);
      }
      g.fillStyle = '#948a7f';
      g.fillRect(0, 45, w, 19);
      for (let i = 0; i < 520; i++) {
        const c = r();
        g.fillStyle = c < 0.4 ? '#5e5e63' : c < 0.75 ? '#85847f' : '#aaa8a1';
        g.fillRect((r() * w) | 0, 45 + ((r() * 19) | 0), 1, 1);
      }
    }, 64, 64),
  );

  // --- matériaux
  const suit = M(charMaterial('cloth', '#ffffff')) as THREE.MeshStandardMaterial;
  suit.map = suitTex;
  const faceMat = M(charMaterial('skin', '#c9a68c')) as THREE.MeshStandardMaterial;
  faceMat.map = faceTex;
  const skin = M(charMaterial('skin', '#b0805c'));
  const hair = M(charMaterial('cloth', '#74747a'));
  const leather = M(charMaterial('rubber', '#6a4528'));
  const metal = M(charMaterial('plate', '#9aa3b2'));
  const dark = M(charMaterial('rubber', '#262a31'));
  const boot = M(charMaterial('rubber', '#4a3628'));
  const seatMat = M(charMaterial('rubber', '#3a4048'));
  const glow = M(charMaterial('glow', '#ffb347'));
  const amber = M(charMaterial('flat', '#e09a2a'));
  const glass = M(charMaterial('glass', '#ffb347'));
  const white = M(charMaterial('flat', '#dcd6c6'));

  // --- squelette
  const root = new THREE.Group();
  const G = (parent: THREE.Object3D, x: number, y: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  const hips = G(root, 0, 0.65, -0.03);
  const spine = G(hips, 0, 0.07, 0);
  const chest = G(spine, 0, 0.18, 0);
  const neck = G(chest, 0, 0.36, 0.02);
  const head = G(neck, 0, 0.1, 0.0);
  const jaw = G(head, 0, 0.06 - HY, -0.04 + HZ);
  neck.rotation.order = 'YXZ';
  head.rotation.order = 'YXZ';
  const shoulders = [G(chest, -0.215, 0.28, 0.03), G(chest, 0.215, 0.28, 0.03)] as [THREE.Group, THREE.Group];
  const elbows = [G(shoulders[0], 0, -UPPER, 0), G(shoulders[1], 0, -UPPER, 0)] as [THREE.Group, THREE.Group];
  const wrists = [G(elbows[0], 0, -FORE, 0), G(elbows[1], 0, -FORE, 0)] as [THREE.Group, THREE.Group];
  // doigts : deux groupes par main (index + majeur, annulaire + auriculaire)
  const fingers = [0, 1].map((k) => {
    const s = k ? 1 : -1;
    return [G(wrists[k], -s * 0.02, -0.088, 0), G(wrists[k], s * 0.02, -0.088, 0)];
  });
  const thighs = [G(hips, -0.1, -0.03, 0.01), G(hips, 0.1, -0.03, 0.01)] as [THREE.Group, THREE.Group];
  const knees = [G(thighs[0], 0, -THIGH, 0), G(thighs[1], 0, -THIGH, 0)] as [THREE.Group, THREE.Group];
  const ankles = [G(knees[0], 0, -SHIN, 0), G(knees[1], 0, -SHIN, 0)] as [THREE.Group, THREE.Group];

  const kit = new PartKit();
  const P = (bone: THREE.Object3D, m: THREE.Material, g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, wear = 0.1) => kit.add(bone, m, g, x, y, z, rx, ry, rz, wear);
  const B = block;
  const Q = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const sides = [-1, 1] as const;
  // pièces de la tête (coordonnées visage) et de la mâchoire
  const HP = (m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, wear = 0.06) =>
    P(head, m, g, x, y - HY, z + HZ, rx, ry, rz, wear);
  const JP = (m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, wear = 0.06) =>
    P(jaw, m, g, x, y - 0.06, z + 0.04, rx, ry, rz, wear);

  // ================================================================ tabouret
  P(root, seatMat, B(0.36, 0.06, 0.34, { c: 0.02 }), 0, 0.52, -0.03, 0, 0, 0, 0.2);
  P(root, metal, prism(0.12, 0.12, 0.03, 8), 0, 0.48, -0.03);
  for (const sx of sides) {
    for (const sz of sides) P(root, metal, prism(0.014, 0.017, 0.5, 6), sx * 0.12, 0.25, -0.03 + sz * 0.12, -sz * 0.08, 0, sx * 0.08);
  }
  for (const sz of sides) P(root, metal, Q(0.25, 0.018, 0.018), 0, 0.2, -0.03 + sz * 0.125);
  for (const sx of sides) P(root, metal, Q(0.018, 0.018, 0.25), sx * 0.125, 0.2, -0.03);

  // ================================================================ bassin et ceinture d'outils
  P(hips, suit, B(0.33, 0.17, 0.21, { wt: 0.32, dt: 0.22, c: 0.04 }), 0, -0.03, 0);
  P(hips, suit, B(0.32, 0.12, 0.12, { c: 0.04 }), 0, -0.07, -0.1);
  P(hips, leather, B(0.345, 0.045, 0.225, { c: 0.012 }), 0, 0.045, 0, 0, 0, 0, 0.16);
  P(hips, metal, Q(0.04, 0.04, 0.012), 0, 0.045, 0.116);
  // sacoche à droite, rabat, tournevis dans la sacoche, petite pochette dans le dos
  P(hips, leather, B(0.075, 0.1, 0.11, { c: 0.015 }), 0.19, -0.005, 0.02, 0, 0, 0, 0.18);
  P(hips, leather, B(0.08, 0.03, 0.115, { c: 0.01 }), 0.19, 0.045, 0.02, 0, 0, 0, 0.18);
  P(hips, amber, Q(0.022, 0.07, 0.022), 0.2, 0.1, 0.045, 0, 0, 0.12, 0.1);
  P(hips, metal, prism(0.005, 0.005, 0.07, 4), 0.2, 0.06, 0.045, 0, 0, 0.12);
  P(hips, leather, B(0.1, 0.09, 0.06, { c: 0.012 }), -0.1, 0.01, -0.14, 0, 0, 0, 0.18);
  // clé à molette suspendue à gauche : manche, tête, mâchoire
  P(hips, metal, Q(0.022, 0.24, 0.012), -0.205, -0.1, 0.0);
  P(hips, metal, Q(0.055, 0.05, 0.014), -0.205, -0.245, 0.0);
  P(hips, dark, Q(0.022, 0.025, 0.016), -0.205, -0.262, 0.0);
  P(hips, leather, Q(0.03, 0.02, 0.03), -0.205, 0.03, 0.0);

  // ================================================================ buste voûté
  P(spine, suit, B(0.31, 0.2, 0.2, { wt: 0.34, dt: 0.215, c: 0.045 }), 0, 0.1, 0.005);
  P(chest, suit, B(0.36, 0.34, 0.215, { wt: 0.43, dt: 0.24, c: 0.05 }), 0, 0.17, 0);
  // dos rond (bosse de cervicales) et col
  P(chest, suit, B(0.3, 0.14, 0.14, { wt: 0.26, c: 0.04 }), 0, 0.27, -0.1);
  P(chest, suit, prism(0.075, 0.095, 0.06, 8), 0, 0.36, 0.0);
  // fermeture, poche poitrine, stylo-tournevis, voyant ambre du badge
  P(chest, dark, Q(0.01, 0.3, 0.008), 0.01, 0.17, 0.118);
  P(chest, suit, B(0.09, 0.08, 0.012, { c: 0.003 }), -0.1, 0.21, 0.117);
  P(chest, amber, Q(0.012, 0.07, 0.012), -0.09, 0.26, 0.12);
  P(chest, glow, Q(0.026, 0.012, 0.008), 0.11, 0.24, 0.124, 0, 0, 0, 0);

  // ================================================================ cou et tête
  P(neck, skin, prism(0.048, 0.056, 0.14, 8), 0, 0.05, 0);
  // crâne et visage
  const skull = B(0.155, 0.18, 0.19, { wt: 0.16, dt: 0.19, c: 0.04 });
  faceUV(skull, 0, 0.15, 'head');
  HP(faceMat, skull, 0, 0.15, 0);
  HP(skin, B(0.15, 0.14, 0.04, { c: 0.015 }), 0, 0.17, -0.098);
  // arcades, nez, pommettes, oreilles
  for (const s of sides) {
    HP(skin, B(0.07, 0.022, 0.036, { c: 0.008 }), s * 0.037, 0.178, 0.094, 0, 0, s * 0.12);
    HP(skin, Q(0.05, 0.03, 0.05), s * 0.062, 0.108, 0.072);
    HP(skin, Q(0.018, 0.055, 0.04), s * 0.088, 0.12, 0.0, 0, s * 0.2, s * 0.15);
  }
  HP(skin, B(0.032, 0.075, 0.05, { wt: 0.022, dt: 0.04, c: 0.009 }), 0, 0.118, 0.108, -0.25);
  HP(skin, Q(0.03, 0.025, 0.03), 0, 0.085, 0.133);
  // yeux cernés de paupières lourdes
  for (const s of sides) {
    HP(white, Q(0.03, 0.013, 0.01), s * 0.037, 0.158, 0.096, 0, 0, 0, 0);
    HP(dark, Q(0.012, 0.012, 0.006), s * 0.037, 0.158, 0.102, 0, 0, 0, 0);
    HP(skin, Q(0.036, 0.009, 0.015), s * 0.037, 0.169, 0.098, 0, 0, s * 0.08);
    // sourcils gris broussailleux, légèrement froncés
    HP(hair, Q(0.06, 0.018, 0.022), s * 0.038, 0.19, 0.099, 0, 0, s * 0.12);
  }
  // bouche : intérieur sombre (visible quand la mâchoire s'ouvre), trait des lèvres, moustache
  HP(dark, Q(0.07, 0.02, 0.06), 0, 0.055, 0.065, 0, 0, 0, 0);
  HP(dark, Q(0.04, 0.007, 0.01), 0, 0.06, 0.097, 0, 0, 0, 0);
  HP(hair, B(0.07, 0.022, 0.03, { c: 0.007 }), 0, 0.074, 0.104);
  for (const s of sides) HP(hair, B(0.014, 0.07, 0.07, { c: 0.004 }), s * 0.076, 0.095, 0.03);
  // cheveux gris clairsemés : touffes aux tempes, nuque, quelques mèches sur le crâne
  for (const s of sides) HP(hair, B(0.025, 0.07, 0.1, { c: 0.01 }), s * 0.08, 0.19, -0.02);
  HP(hair, B(0.14, 0.11, 0.035, { c: 0.01 }), 0, 0.15, -0.105);
  for (const x of [-0.045, -0.015, 0.02, 0.05]) HP(hair, Q(0.007, 0.004, 0.07), x, 0.243, -0.04 + x * 0.3);
  // lunettes de soudeur relevées sur le front : serre-tête, deux coques, verres ambrés
  HP(dark, B(0.17, 0.028, 0.2, { c: 0.008 }), 0, 0.208, -0.005, 0, 0, 0, 0.1);
  HP(dark, Q(0.024, 0.014, 0.02), 0, 0.226, 0.098);
  for (const s of sides) {
    const ax = Math.PI / 2 - 0.55;
    HP(dark, prism(0.036, 0.036, 0.036, 8), s * 0.04, 0.226, 0.092, ax, 0, 0, 0.1);
    HP(glass, prism(0.027, 0.027, 0.012, 8), s * 0.04, 0.226 + 0.0105 * 1.3, 0.092 + 0.017 * 1.3, ax, 0, 0, 0);
    HP(glow, prism(0.012, 0.012, 0.006, 6), s * 0.04, 0.226 + 0.0112 * 1.6, 0.092 + 0.0185 * 1.6, ax, 0, 0, 0);
  }

  // mâchoire : peau râpeuse de barbe, menton gris
  const jawGeo = B(0.125, 0.065, 0.145, { wt: 0.14, dt: 0.16, c: 0.018 });
  faceUV(jawGeo, 0, 0.03, 'jaw');
  JP(faceMat, jawGeo, 0, 0.03, 0.03);
  JP(hair, B(0.055, 0.05, 0.04, { wt: 0.06, c: 0.012 }), 0, 0.012, 0.098);
  for (const s of sides) JP(hair, B(0.012, 0.06, 0.1, { c: 0.004 }), s * 0.066, 0.035, 0.03);

  // ================================================================ bras : manches retroussées, avant-bras nus, mains
  for (const k of [0, 1]) {
    const s = sides[k];
    const sh = shoulders[k];
    P(sh, suit, B(0.14, 0.1, 0.14, { c: 0.035 }), s * 0.005, -0.015, 0);
    P(sh, suit, B(0.115, UPPER - 0.03, 0.12, { wt: 0.12, dt: 0.125, c: 0.03 }), 0, -UPPER / 2 + 0.005, 0);
    // manchette roulée au-dessus du coude
    P(sh, suit, B(0.135, 0.06, 0.14, { c: 0.02 }), 0, -UPPER + 0.015, 0);
    P(elbows[k], skin, B(0.08, FORE - 0.02, 0.082, { wt: 0.088, dt: 0.09, c: 0.02 }), 0, -0.14, 0);
    // main : paume, pouce, doigts (blocs)
    const w = wrists[k];
    P(w, skin, B(0.085, 0.09, 0.034, { c: 0.01 }), 0, -0.045, 0);
    P(w, skin, B(0.026, 0.06, 0.028, { c: 0.006 }), -s * 0.05, -0.04, 0.0, 0, 0, -s * 0.15);
    const lens: [number, number][][] = [[[-0.01, 0.07], [0.01, 0.078]], [[-0.01, 0.068], [0.01, 0.056]]];
    for (let j = 0; j < 2; j++) {
      for (const [dx, len] of lens[j]) P(fingers[k][j], skin, Q(0.0185, len, 0.021), dx, -len / 2, 0, 0, 0, 0, 0.04);
    }
  }
  // montre à écran ambre au poignet gauche
  P(wrists[0], dark, B(0.09, 0.03, 0.09, { c: 0.008 }), 0, 0.03, 0);
  P(wrists[0], glow, Q(0.034, 0.024, 0.01), 0, 0.03, 0.047, 0, 0, 0, 0);

  // ================================================================ jambes : combinaison, vieilles bottes
  for (const k of [0, 1]) {
    P(thighs[k], suit, B(0.15, THIGH - 0.02, 0.16, { wt: 0.17, dt: 0.175, c: 0.035 }), 0, -THIGH / 2, 0);
    P(knees[k], suit, B(0.12, SHIN - 0.03, 0.13, { wt: 0.135, dt: 0.145, c: 0.03 }), 0, -SHIN / 2, 0);
    P(knees[k], suit, B(0.13, 0.1, 0.03, { c: 0.01 }), 0, 0.0, 0.08);
    // tige de botte évasée et semelle usée
    P(knees[k], boot, B(0.125, 0.22, 0.14, { wt: 0.14, dt: 0.15, c: 0.03 }), 0, -SHIN + 0.1, 0, 0, 0, 0, 0.2);
    P(ankles[k], boot, B(0.115, 0.095, 0.28, { wt: 0.105, dt: 0.23, c: 0.03, shift: -0.02 }), 0, -0.0225, 0.05, 0, 0, 0, 0.22);
    P(ankles[k], boot, B(0.12, 0.03, 0.285, { c: 0.01 }), 0, -0.055, 0.05, 0, 0, 0, 0.3);
  }

  // ================================================================ assemblage
  kit.build();

  // --- postures de base (assis, buste voûté)
  thighs[0].rotation.set(-1.3, 0, -0.06);
  thighs[1].rotation.set(-1.3, 0, 0.06);
  knees[0].rotation.set(1.3, 0, 0.06);
  knees[1].rotation.set(1.3, 0, -0.06);

  // ================================================================ animation
  const st = { talk: 0, talking: false, yaw: 0, pitch: 0 };
  const DOWN = new THREE.Vector3(0, -1, 0);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const pole = new THREE.Vector3();
  const ikD = new THREE.Vector3();
  const ikU = new THREE.Vector3();
  const ikP = new THREE.Vector3();
  const ikF = new THREE.Vector3();
  const qA = new THREE.Quaternion();
  const qB = new THREE.Quaternion();
  const qRoot = new THREE.Quaternion();
  const qHead = new THREE.Quaternion();
  const look0 = new THREE.Vector3();

  // cinématique inverse à deux os : poignet visé (monde) ; `poleC` : direction du coude dans le repère du buste
  const reach = (k: number, targetWorld: THREE.Vector3, poleC: THREE.Vector3) => {
    const s = shoulders[k].position;
    ikD.copy(targetWorld);
    chest.worldToLocal(ikD).sub(s);
    const c = Math.min(UPPER + FORE - 0.003, Math.max(0.08, ikD.length()));
    ikD.normalize();
    const cosA = (UPPER * UPPER + c * c - FORE * FORE) / (2 * UPPER * c);
    const alpha = Math.acos(Math.max(-1, Math.min(1, cosA)));
    ikP.copy(poleC).addScaledVector(ikD, -poleC.dot(ikD)).normalize();
    ikU.copy(ikD).multiplyScalar(Math.cos(alpha)).addScaledVector(ikP, Math.sin(alpha)).normalize();
    shoulders[k].quaternion.setFromUnitVectors(DOWN, ikU);
    // avant-bras : de l'extrémité du bras vers la cible, dans le repère de l'épaule
    ikF.copy(targetWorld);
    chest.worldToLocal(ikF).sub(s).addScaledVector(ikU, -UPPER).normalize();
    qA.copy(shoulders[k].quaternion).invert();
    elbows[k].quaternion.setFromUnitVectors(DOWN, ikF.applyQuaternion(qA));
  };

  const update = (t: number, dt: number, lookAt?: THREE.Vector3 | null) => {
    const d = Math.min(Math.max(dt, 0), 0.1);
    st.talk += ((st.talking ? 1 : 0) - st.talk) * (1 - Math.exp(-d * 6));
    const tk = st.talk;

    // --- routine : travail, puis pauses (nuque, barbe) ; cycle de 26 s
    const cyc = t % 26;
    const napeW = env(cyc, 8.5, 12.7);
    const beardW = env(cyc, 18, 21.5);
    const pause = Math.max(napeW, beardW);

    // --- regard vers l'opérateur (≤ 5 m), limité à ±70°, adouci
    let ty = 0;
    let tp = 0;
    if (lookAt) {
      look0.copy(lookAt);
      root.worldToLocal(look0);
      const dx = look0.x;
      const dz = look0.z - 0.25;
      const dy = look0.y - 1.45;
      if (Math.hypot(dx, dy, dz) < 5) {
        ty = Math.max(-1.222, Math.min(1.222, Math.atan2(dx, dz)));
        tp = Math.max(-0.4, Math.min(0.4, Math.atan2(dy, Math.hypot(dx, dz)))) * -1;
      }
    }
    const kf = 1 - Math.exp(-d * 3.5);
    st.yaw += (ty - st.yaw) * kf;
    st.pitch += (tp - st.pitch) * kf;

    // --- tronc : respiration, voûte, recul pendant les pauses
    const br = Math.sin(t * 1.5);
    spine.rotation.set(0.2 + br * 0.012 - 0.13 * pause - 0.05 * tk, 0, Math.sin(t * 0.31) * 0.02);
    chest.rotation.set(0.36 - br * 0.015 - 0.1 * pause, st.yaw * 0.12 + Math.sin(t * 0.5) * 0.02, 0);
    for (const k of [0, 1]) shoulders[k].position.y = 0.28 + br * 0.005;
    neck.rotation.set(0.14, st.yaw * 0.35, 0);
    const scan = 1 - Math.min(1, st.yaw * st.yaw * 4) * 0;
    head.rotation.set(
      -0.5 + st.pitch + 0.09 * Math.sin(t * 0.6) * scan - 0.12 * pause + 0.04 * Math.sin(t * 5.5) * tk + 0.14 * napeW,
      st.yaw * 0.65 + 0.08 * Math.sin(t * 0.37) * (1 - Math.abs(st.yaw)),
      0.05 * napeW + 0.03 * Math.sin(t * 0.23),
    );
    // mâchoire : parole, mastication au repos
    const open = tk * (0.04 + 0.13 * Math.max(0, Math.sin(t * 14 + Math.sin(t * 3) * 2)) * (0.6 + 0.4 * Math.sin(t * 4.1)));
    jaw.rotation.x = 0.012 + open + Math.max(0, Math.sin(t * 0.9)) * 0.02 * (1 - tk);

    // --- bras : le matériel de IK a besoin des matrices à jour
    root.updateMatrixWorld(true);
    root.getWorldQuaternion(qRoot);
    head.getWorldQuaternion(qHead);
    const gw = tk * (1 - beardW);
    for (const k of [0, 1]) {
      const s = sides[k];
      // frappe : rafales par main, deux paires de doigts qui tapotent en alternance
      const burst = smooth(Math.sin(t * 0.7 + k * 2.1 + Math.sin(t * 0.23) * 2) * 2 + 0.6) * (1 - 0.65 * tk);
      const tapA = Math.max(0, Math.sin(t * (10.5 + k * 1.3) + k * 1.7)) * burst;
      const tapB = Math.max(0, Math.sin(t * (8.7 + k * 0.9) + 2.3 + k)) * burst;
      tgt.set(s * 0.17 + 0.025 * Math.sin(t * 1.3 + k), 0.985 - 0.006 * (tapA + tapB), 0.5 + 0.03 * Math.sin(t * 0.9 + k * 3) * burst);
      root.localToWorld(tgt);
      dir.set(0, -0.12, 1).applyQuaternion(qRoot);
      pole.set(s * 0.6, -1, -0.25);
      let curlA = 0.12 + 0.5 * tapA;
      let curlB = 0.12 + 0.5 * tapB;

      // pause : main gauche sur la nuque, main droite sur la barbe
      const wSpecial = k === 0 ? napeW : beardW;
      if (wSpecial > 0.001) {
        if (k === 0) {
          const rub = Math.sin(t * 6);
          vA.set(-0.085, -0.07 + 0.012 * rub, -0.04 + 0.01 * rub);
          vB.set(0.55, 0.35, -0.6);
          vC.set(-1, 0.3, -0.3);
        } else {
          const sc = Math.sin(t * 8);
          vA.set(0.085, -0.06 - HY + 0.008 * sc, 0.17 + HZ);
          vB.set(-0.35, 0.9, -0.2);
          vC.set(0.7, -0.4, -0.3);
        }
        head.localToWorld(vA);
        vB.normalize().applyQuaternion(qHead);
        tgt.lerp(vA, smooth(wSpecial));
        dir.lerp(vB, smooth(wSpecial)).normalize();
        pole.lerp(vC.normalize(), smooth(wSpecial));
        curlA += (0.5 + 0.3 * Math.sin(t * 9) - curlA) * wSpecial;
        curlB += (0.55 + 0.3 * Math.sin(t * 9 + 1) - curlB) * wSpecial;
      }
      // parole : geste ample de la main droite (paume ouverte, vers l'avant et le haut)
      if (k === 1 && gw > 0.001) {
        vA.set(0.27 + 0.09 * Math.sin(t * 2.3), 1.12 + 0.09 * Math.sin(t * 3.1 + 1), 0.52 + 0.08 * Math.sin(t * 1.9));
        root.localToWorld(vA);
        vB.set(0.1 * Math.sin(t * 2.3), 0.25 + 0.2 * Math.sin(t * 3.1), 1).normalize().applyQuaternion(qRoot);
        vC.set(0.6, -1, -0.3).normalize();
        tgt.lerp(vA, smooth(gw));
        dir.lerp(vB, smooth(gw)).normalize();
        pole.lerp(vC, smooth(gw));
        curlA += (-0.05 - curlA) * gw;
        curlB += (0.0 - curlB) * gw;
      }

      reach(k, tgt, pole.normalize());
      shoulders[k].updateMatrixWorld(true);
      elbows[k].getWorldQuaternion(qA);
      qB.setFromUnitVectors(DOWN, dir);
      wrists[k].quaternion.copy(qA.invert()).multiply(qB);
      fingers[k][0].rotation.x = curlA;
      fingers[k][1].rotation.x = curlB;
    }
  };

  update(0, 0, null);

  return {
    root,
    head,
    update,
    talk(on: boolean) {
      st.talking = on;
    },
    dispose() {
      for (const g of kit.geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const x of textures) x.dispose();
    },
  };
}
