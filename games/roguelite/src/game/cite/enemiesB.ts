import type { EnemyKind } from '../../world/levelgen';
import type { CiteKit } from '../enemyModels';

// Cité Close — bestiaire, lot B : palanquin, gargouille, encensoir, cantor, glyphes
// vivants, mime, mosaïque. Silhouettes bâtisseuses : pierre ivoire, or pâle, cristal blanc.

export function buildCiteEnemyB(kind: EnemyKind, k: CiteKit) {
  const { THREE, mesh, box, sph, cyl, cone, ico, oct, tor, body, legs, arms, spinners, muzzle, mat, dark, trim, glowMat, extra } = k;
  const PI = Math.PI;
  const sc = <T extends { scale: { set(x: number, y: number, z: number): unknown } }>(m: T, x: number, y: number, z: number) => {
    m.scale.set(x, y, z);
    return m;
  };

  /** Tissu blanc (rideaux, robes). */
  const cloth = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.95, flatShading: true, side: THREE.DoubleSide });
    extra.push(m);
    return m;
  };
  /** Cristal translucide blanc-bleu. */
  const crystal = () => {
    const m = new THREE.MeshStandardMaterial({ color: 0xcfe6ff, emissive: 0x5d8fcf, emissiveIntensity: 0.6, roughness: 0.15, transparent: true, opacity: 0.75, flatShading: true });
    extra.push(m);
    return m;
  };

  switch (kind) {
    case 'charger': {
      // Palanquin : litière portée par six pattes de pierre, dais doré, proue en éperon.
      const cl = cloth();
      body.add(mesh(box(1.3, 0.16, 1.9), mat, 0, 1.05, 0));
      body.add(mesh(box(1.4, 0.07, 2.0), trim, 0, 1.15, 0));
      // six pattes articulées (pivot à la hanche, y = longueur)
      for (const z of [0.7, 0, -0.7]) {
        for (const s of [-1, 1]) {
          const g = k.leg(s * 0.66, z, 1.0, 0.14, dark);
          g.add(mesh(box(0.26, 0.1, 0.26), trim, 0, -0.5, 0));
          g.add(mesh(cone(0.09, 0.2, 5), mat, s * 0.1, -1.05, 0.05, PI));
          g.add(mesh(box(0.16, 0.2, 0.22), trim, 0, -0.1, 0));
        }
      }
      // proue / éperon
      body.add(sc(mesh(cone(0.62, 1.0, 4), mat, 0, 1.2, 1.4, PI / 2, PI / 4, 0), 1, 1, 0.7));
      body.add(mesh(box(1.3, 0.5, 0.5), mat, 0, 1.35, 0.95));
      body.add(mesh(cone(0.18, 0.7, 4), trim, 0, 1.2, 2.2, PI / 2, PI / 4, 0));
      for (const s of [-1, 1]) body.add(mesh(cone(0.1, 0.5, 4), trim, s * 0.5, 1.4, 1.35, PI / 2, PI / 4, 0));
      body.add(mesh(box(1.0, 0.08, 0.1), glowMat, 0, 1.52, 1.22));
      body.add(mesh(box(1.34, 0.06, 0.55), trim, 0, 1.62, 0.95));
      // dais : quatre montants, toit pyramidal doré
      for (const x of [-0.6, 0.6])
        for (const z of [-0.8, 0.8]) body.add(mesh(cyl(0.05, 0.06, 1.15, 5), trim, x, 1.8, z));
      body.add(sc(mesh(cone(1.25, 0.5, 4), trim, 0, 2.62, 0, 0, PI / 4, 0), 1, 1, 1.25));
      body.add(mesh(box(1.5, 0.08, 2.1), trim, 0, 2.38, 0));
      body.add(mesh(sph(0.1, 6, 4), glowMat, 0, 2.95, 0));
      // rideaux de tissu blanc (côtés et arrière, devant ouvert)
      for (const s of [-1, 1]) body.add(mesh(box(0.04, 0.95, 1.55), cl, s * 0.62, 1.8, 0));
      body.add(mesh(box(1.2, 0.95, 0.04), cl, 0, 1.8, -0.8));
      for (const s of [-1, 1]) body.add(mesh(box(0.25, 0.9, 0.04), cl, s * 0.5, 1.8, 0.82, 0, s * 0.5, 0));
      // cœur-cristal du passager (point faible)
      body.add(mesh(oct(0.26), glowMat, 0, 1.75, 0.25));
      body.add(mesh(box(0.6, 0.18, 0.5), cloth(), 0, 1.3, 0.2));
      muzzle.position.set(0, 1.5, 1.9);
      break;
    }

    case 'leaper': {
      // Gargouille : accroupie, ailes repliées, crocs, longue queue.
      const torso = mesh(k.blob(0.5, 4), mat, 0, 0.85, -0.05, 0.5);
      torso.scale.set(1, 0.9, 1.25);
      body.add(torso);
      // hanches accroupies (pattes arrière)
      for (const s of [-1, 1]) {
        const g = new THREE.Group();
        g.position.set(s * 0.4, 0.55, -0.35);
        g.add(mesh(sph(0.3, 6, 5), mat, 0, 0, 0));
        g.add(mesh(box(0.16, 0.4, 0.16), dark, 0, -0.22, 0.18, -0.6));
        g.add(mesh(box(0.2, 0.08, 0.4), dark, 0, -0.42, 0.34));
        for (const c of [-1, 0, 1]) g.add(mesh(cone(0.03, 0.14, 4), trim, c * 0.07, -0.42, 0.58, PI / 2));
        body.add(g);
        legs.push(g);
      }
      // bras-appuis devant
      for (const s of [-1, 1]) {
        const a = k.arm(s * 0.45, 1.05, 0.8, 0.09, 0.9);
        a.rotation.x = 0.35;
        a.add(mesh(cone(0.04, 0.16, 4), trim, 0, -0.8, 0.22, PI / 2));
      }
      // ailes de pierre repliées
      for (const s of [-1, 1]) {
        body.add(mesh(box(0.08, 0.95, 0.5), dark, s * 0.38, 1.25, -0.4, 0.3, 0, s * 0.35));
        body.add(mesh(cone(0.2, 0.7, 4), mat, s * 0.5, 1.7, -0.55, -0.5, 0, s * 0.25));
        body.add(mesh(box(0.06, 0.06, 0.9), trim, s * 0.42, 1.45, -0.5, 0.2));
      }
      // tête : mâchoire, cornes, crocs, yeux
      body.add(mesh(box(0.42, 0.28, 0.38), mat, 0, 1.38, 0.38));
      body.add(mesh(box(0.38, 0.12, 0.34), dark, 0, 1.2, 0.46, 0.15));
      for (const s of [-1, 1]) {
        body.add(mesh(cone(0.035, 0.14, 4), trim, s * 0.13, 1.1, 0.6, PI));
        body.add(mesh(cone(0.07, 0.4, 5), trim, s * 0.17, 1.68, 0.26, -0.6, 0, s * -0.3));
        body.add(mesh(sph(0.05, 6, 4), glowMat, s * 0.12, 1.43, 0.58));
        body.add(mesh(box(0.1, 0.1, 0.14), dark, s * 0.18, 1.45, 0.5));
      }
      // queue
      for (let i = 0; i < 6; i++) {
        const r = 0.15 - i * 0.02;
        body.add(mesh(box(r * 2, r * 2, 0.4), i % 2 ? mat : dark, 0, 0.55 + i * i * 0.025, -0.65 - i * 0.36, -0.12 * i));
      }
      body.add(mesh(cone(0.1, 0.3, 4), trim, 0, 1.15, -2.7, -PI / 2 - 0.5));
      muzzle.position.set(0, 1.25, 0.7);
      break;
    }

    case 'mortar': {
      // Encensoir : trépied marchant portant une grande cassolette qui projette un globe de Dérive.
      const cr = crystal();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2 + PI / 4;
        const g = k.leg(Math.sin(a) * 0.5, Math.cos(a) * 0.5, 0.85, 0.07, dark);
        g.rotation.z = 0;
        g.add(mesh(box(0.18, 0.1, 0.3), mat, 0, -0.84, 0.05));
      }
      body.add(mesh(cyl(0.45, 0.6, 0.18, 8), mat, 0, 0.9, 0));
      body.add(mesh(cyl(0.35, 0.3, 0.4, 8), dark, 0, 1.15, 0));
      body.add(mesh(cyl(0.5, 0.18, 0.4, 8), trim, 0, 1.5, 0));
      body.add(mesh(cyl(0.58, 0.5, 0.08, 8), mat, 0, 1.74, 0));
      // globe de cristal dans la cassolette
      body.add(mesh(ico(0.4, 0), cr, 0, 2.0, 0));
      body.add(mesh(oct(0.2), glowMat, 0, 2.0, 0.0));
      // anneau doré qui tourne autour de la cassolette
      const ring = new THREE.Group();
      ring.position.set(0, 1.5, 0);
      ring.add(mesh(tor(0.62, 0.03, PI * 2), trim, 0, 0, 0, PI / 2));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI * 2;
        ring.add(mesh(box(0.1, 0.14, 0.1), mat, Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62));
      }
      k.yspin(ring);
      // portique : deux montants et poutre porteuse
      for (const s of [-1, 1]) {
        body.add(mesh(cyl(0.05, 0.06, 1.9, 5), mat, s * 0.72, 1.0, -0.3));
        body.add(mesh(cone(0.09, 0.18, 5), trim, s * 0.72, 2.0, -0.3));
      }
      body.add(mesh(box(1.55, 0.08, 0.1), trim, 0, 1.92, -0.3));
      // petits encensoirs suspendus à des chaînes qui se balancent
      for (const s of [-1, 1]) {
        const a = new THREE.Group();
        a.position.set(s * 0.72, 1.9, -0.3);
        a.add(mesh(cyl(0.02, 0.02, 0.8, 4), dark, 0, -0.4, 0));
        a.add(mesh(cyl(0.2, 0.1, 0.22, 6), trim, 0, -0.92, 0));
        a.add(mesh(sph(0.1, 5, 4), glowMat, 0, -0.84, 0));
        body.add(a);
        arms.push(a);
      }
      muzzle.position.set(0, 2.1, 0.15);
      break;
    }

    case 'healer': {
      // Cantor : haute robe de tissu blanc, gorge ouverte sur un résonateur de cristal, anneaux d'onde.
      const cl = cloth();
      const cr = crystal();
      body.add(mesh(cyl(0.2, 0.5, 1.35, 7), cl, 0, 0.78, 0));
      body.add(mesh(cyl(0.3, 0.2, 0.28, 7), cl, 0, 1.55, 0));
      body.add(mesh(cyl(0.52, 0.52, 0.08, 7), trim, 0, 0.1, 0));
      // ceinture et plastron d'or
      body.add(mesh(cyl(0.3, 0.28, 0.08, 7), trim, 0, 1.0, 0));
      body.add(mesh(box(0.3, 0.14, 0.08), trim, 0, 1.4, 0.2));
      // pieds
      for (const s of [-1, 1]) {
        const g = k.leg(s * 0.14, 0.15, 0.3, 0.05, mat);
        g.position.y = 0.3;
      }
      // cou ouvert sur le résonateur
      body.add(sc(mesh(oct(0.17), cr, 0, 1.68, 0.08), 0.9, 1.6, 0.9));
      body.add(sc(mesh(oct(0.09), glowMat, 0, 1.68, 0.14), 0.8, 1.7, 0.8));
      // tête : masque ivoire, bouche ouverte
      body.add(mesh(sph(0.2, 7, 5), mat, 0, 1.95, 0));
      body.add(mesh(box(0.1, 0.12, 0.06), dark, 0, 1.87, 0.19));
      for (const s of [-1, 1]) body.add(mesh(box(0.06, 0.02, 0.04), dark, s * 0.07, 1.98, 0.19));
      body.add(mesh(box(0.4, 0.55, 0.06), cl, 0, 1.7, -0.22, -0.1));
      body.add(mesh(cyl(0.22, 0.24, 0.1, 7), cl, 0, 2.06, 0));
      // manches amples
      for (const s of [-1, 1]) {
        const a = new THREE.Group();
        a.position.set(s * 0.3, 1.5, 0);
        a.add(sc(mesh(cone(0.2, 0.9, 6), cl, 0, -0.4, 0.05, 0, 0, s * -0.1), 1, 1, 1));
        a.add(mesh(box(0.1, 0.08, 0.1), trim, 0, -0.85, 0.05));
        a.rotation.z = s * -0.15;
        body.add(a);
        arms.push(a);
      }
      // anneaux d'onde dorés autour de la tête
      for (let r = 0; r < 2; r++) {
        const g = new THREE.Group();
        g.position.set(0, 2.0, 0.05);
        g.add(mesh(tor(0.36 + r * 0.12, 0.016, PI * 2), trim, 0, 0, 0));
        g.add(mesh(oct(0.05), glowMat, 0.36 + r * 0.12, 0, 0));
        g.add(mesh(oct(0.05), glowMat, -(0.36 + r * 0.12), 0, 0));
        g.scale.set(1, r ? 0.9 : 1, 1);
        body.add(g);
        spinners.push(g);
      }
      muzzle.position.set(0, 1.65, 0.3);
      break;
    }

    case 'swarm': {
      // Glyphes vivants : nuée de signes plats autour d'un noyau.
      body.add(mesh(oct(0.14), glowMat, 0, 0.35, 0));
      body.add(sc(mesh(oct(0.2), trim, 0, 0.35, 0), 1, 1.3, 1));
      const glyph = (g: CiteKit["body"], i: number, r: number, y: number, a: number) => {
        const m = i % 2 ? trim : glowMat;
        const gl = new THREE.Group();
        gl.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
        gl.rotation.y = a;
        gl.scale.setScalar(0.8);
        const t = i % 3;
        gl.add(mesh(box(0.2, 0.05, 0.02), m, 0, 0.1, 0));
        gl.add(mesh(box(0.05, 0.24, 0.02), m, 0, 0, 0));
        if (t === 0) gl.add(mesh(box(0.14, 0.05, 0.02), m, 0.04, -0.08, 0));
        else if (t === 1) gl.add(mesh(box(0.05, 0.05, 0.02), m, 0.1, -0.02, 0));
        else gl.add(mesh(box(0.05, 0.12, 0.02), m, -0.08, 0.04, 0, 0, 0, 0.6));
        g.add(gl);
      };
      const rings: [number, number, number][] = [[0.3, 0.2, 3], [0.42, 0.42, 4], [0.34, 0.6, 3]];
      let n = 0;
      rings.forEach(([r, y, c], ri) => {
        const g = new THREE.Group();
        g.position.set(0, y, 0);
        for (let i = 0; i < c; i++) glyph(g, n++, r, 0, (i / c) * PI * 2 + ri);
        k.yspin(g);
      });
      muzzle.position.set(0, 0.4, 0.3);
      break;
    }

    case 'cloaker': {
      // Mime : Simulacre translucide, silhouette d'opérateur lisse, blanche, sans visage.
      for (const s of [-1, 1]) {
        const g = k.leg(s * 0.14, 0, 0.8, 0.09, mat);
        g.add(mesh(box(0.18, 0.1, 0.34), dark, 0, -0.76, 0.06));
        g.add(mesh(sph(0.1, 6, 4), trim, 0, -0.42, 0.06));
      }
      body.add(mesh(box(0.5, 0.18, 0.3), dark, 0, 0.85, 0));
      const torso = mesh(cyl(0.3, 0.2, 0.55, 6), mat, 0, 1.2, 0);
      torso.scale.set(1.1, 1, 0.75);
      body.add(torso);
      // plastron lisse + sac
      body.add(mesh(box(0.42, 0.34, 0.06), trim, 0, 1.3, 0.2));
      body.add(mesh(box(0.34, 0.4, 0.18), dark, 0, 1.25, -0.24));
      // épaules
      for (const s of [-1, 1]) body.add(mesh(sph(0.13, 6, 4), mat, s * 0.34, 1.48, 0));
      body.add(mesh(cyl(0.07, 0.09, 0.1, 6), mat, 0, 1.58, 0));
      // casque lisse, sans visage
      const helm = mesh(sph(0.23, 8, 6), mat, 0, 1.78, 0);
      helm.scale.set(1, 1.1, 1.05);
      body.add(helm);
      body.add(mesh(cyl(0.25, 0.25, 0.05, 8), trim, 0, 1.72, 0));
      body.add(mesh(box(0.04, 0.24, 0.2), dark, 0, 1.98, -0.02));
      // fusil tenu à deux mains
      body.add(mesh(box(0.08, 0.1, 0.8), dark, 0.08, 1.2, 0.5));
      body.add(mesh(box(0.06, 0.2, 0.08), mat, 0.08, 1.08, 0.5));
      body.add(mesh(box(0.1, 0.12, 0.2), mat, 0.08, 1.2, 0.05));
      body.add(mesh(box(0.14, 0.03, 0.03), glowMat, 0, 1.32, 0.24));
      const ar = k.arm(0.36, 1.5, 0.7, 0.07, 0.9);
      ar.rotation.x = -1.05;
      ar.rotation.z = 0.35;
      const al = k.arm(-0.36, 1.5, 0.6, 0.07, 1.0);
      al.rotation.x = -1.25;
      al.rotation.z = -0.6;
      muzzle.position.set(0.08, 1.2, 0.95);
      break;
    }

    case 'splitter': {
      // Mosaïque : golem de tesselles ivoire, or et bleu glacier, fissuré, qui se brise en glyphes.
      const tile = new THREE.MeshStandardMaterial({ color: 0x8fc6ff, roughness: 0.5, flatShading: true });
      extra.push(tile);
      const tm = [mat, trim, tile, mat, dark];
      // jambes de dalles empilées
      for (const s of [-1, 1]) {
        const g = k.leg(s * 0.42, 0, 0.7, 0.2, dark);
        g.add(mesh(box(0.4, 0.28, 0.4), mat, 0, -0.18, 0, 0, 0.2 * s, 0));
        g.add(mesh(box(0.34, 0.22, 0.34), tile, 0, -0.45, 0.02, 0, -0.3 * s, 0));
        g.add(mesh(box(0.5, 0.1, 0.55), trim, 0, -0.68, 0.06));
      }
      // corps massif : couches de dalles décalées
      const layers: [number, number, number, number, number][] = [
        [0, 0.9, 0, 1.2, 0.45],
        [0.06, 1.28, 0, 1.4, 0.4],
        [-0.04, 1.6, 0, 1.15, 0.35],
      ];
      layers.forEach(([x, y, z, w, h], i) => {
        body.add(mesh(box(w, h, 0.85), tm[i * 2 % 5], x, y, z, 0, 0.05 * (i - 1), 0.03 * (i - 1)));
      });
      // mosaïque en grille sur la poitrine
      const cols = [trim, tile, mat, tile, trim, mat];
      for (let i = 0; i < 6; i++) {
        body.add(mesh(box(0.28, 0.24, 0.06), cols[i], ((i % 3) - 1) * 0.34, 1.12 + Math.floor(i / 3) * 0.3, 0.45, 0, 0, (i % 3) * 0.06 - 0.06));
      }
      // fissure lumineuse en zigzag
      body.add(mesh(box(0.05, 0.5, 0.04), glowMat, 0.08, 1.42, 0.49, 0, 0, 0.25));
      body.add(mesh(box(0.05, 0.4, 0.04), glowMat, -0.06, 1.0, 0.49, 0, 0, -0.3));
      // épaules et bras de dalles
      for (const s of [-1, 1]) {
        body.add(mesh(box(0.5, 0.4, 0.55), mat, s * 0.82, 1.65, 0, 0, 0, s * 0.2));
        const a = new THREE.Group();
        a.position.set(s * 0.95, 1.5, 0);
        a.add(mesh(box(0.34, 0.6, 0.34), tile, 0, -0.35, 0, 0, 0.3, 0));
        a.add(mesh(box(0.42, 0.4, 0.42), dark, 0, -0.85, 0.05, 0, -0.3, 0));
        a.add(mesh(box(0.1, 0.1, 0.1), trim, s * 0.06, -1.1, 0.2));
        body.add(a);
        arms.push(a);
      }
      // tête de dalle posée en avant, œil-fissure
      body.add(mesh(box(0.55, 0.4, 0.45), mat, 0, 1.78, 0.28, 0.1, 0.1, 0));
      body.add(mesh(box(0.42, 0.07, 0.04), glowMat, 0, 1.76, 0.52, 0.1));
      body.add(mesh(box(0.1, 0.3, 0.05), trim, 0, 1.98, 0.3, 0.1));
      // tesselles en orbite
      const orb = new THREE.Group();
      orb.position.set(0, 1.5, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * PI * 2;
        orb.add(mesh(box(0.28, 0.06 + (i % 2) * 0.1, 0.28), tm[(i + 1) % 5], Math.sin(a) * 1.3, Math.sin(i * 2) * 0.3 - 0.2, Math.cos(a) * 1.3, i, i * 0.7, 0));
      }
      k.yspin(orb);
      muzzle.position.set(0, 1.5, 0.6);
      break;
    }

    default: {
      body.add(mesh(box(0.5, 1.2, 0.4), dark, 0, 0.6, 0));
      body.add(mesh(sph(0.15), glowMat, 0, 1.35, 0.1));
      muzzle.position.set(0, 1.0, 0.4);
    }
  }
}
