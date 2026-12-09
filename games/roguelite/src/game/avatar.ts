import * as THREE from 'three';
import { pieceById, DEFAULT_OUTFIT, type Outfit, type Slot } from '../data/outfits';
import type { ClassId } from '../data/classes';

// Modèle d'opérateur assemblé depuis une tenue : chaque emplacement (tête, visage, corps,
// pantalon, chaussures, équipement) ajoute ses pièces low-poly. Sert au vestiaire (aperçu)
// et aux alliés en coopération. Orientation : regarde vers +z, pieds à y = 0.

export interface AvatarModel {
  root: THREE.Group;
  body: THREE.Group;
  legs: THREE.Object3D[];
  arms: THREE.Object3D[];
  dispose(): void;
}

export function buildAvatar(outfit: Outfit | undefined, classColor: string, cls?: ClassId): AvatarModel {
  const o = outfit ?? DEFAULT_OUTFIT(cls);
  const shape = (s: Slot) => pieceById(o.pieces[s])?.shape ?? 'none';
  const mats: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const mat = (color: string | number, rough = 0.65, metal = 0.2) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: true });
    mats.push(m);
    return m;
  };
  const glowCol = new THREE.Color(classColor);
  const glow = new THREE.MeshBasicMaterial({ color: glowCol.clone().multiplyScalar(0.8) });
  mats.push(glow);
  const skin = mat('#b08868', 0.8, 0);
  const cHead = mat(o.colors.head, 0.5, 0.35);
  const cFace = mat(o.colors.face, 0.4, 0.4);
  const cBody = mat(o.colors.body);
  const cLegs = mat(o.colors.legs);
  const cFeet = mat(o.colors.feet, 0.6, 0.3);
  const cArmor = mat(o.colors.armor, 0.45, 0.55);
  const dark = mat('#15181e', 0.7, 0.3);
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const add = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    geos.push(g);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    parent.add(mesh);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const cyl = (a: number, b: number, h: number, s = 8) => new THREE.CylinderGeometry(a, b, h, s);

  // --- jambes (pantalon + chaussures)
  const legs: THREE.Object3D[] = [];
  const lg = shape('legs');
  const ft = shape('feet');
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.13, 0.92, 0);
    body.add(hip);
    legs.push(hip);
    const w = lg === 'cargo' ? 0.2 : 0.17;
    add(hip, box(w, 0.46, w + 0.03), cLegs, 0, -0.22, 0);
    add(hip, box(w * 0.92, 0.42, w), cLegs, 0, -0.64, 0);
    if (lg === 'cargo') for (const side of [-1, 1]) add(hip, box(0.05, 0.14, 0.12), cLegs, side * 0.12, -0.3, 0.02);
    if (lg === 'armored') {
      add(hip, box(w + 0.05, 0.22, 0.06), cArmor, 0, -0.22, 0.12);
      add(hip, box(w + 0.04, 0.3, 0.06), cArmor, 0, -0.65, 0.11);
    }
    if (lg === 'pads' || lg === 'armored') add(hip, box(0.16, 0.12, 0.08), lg === 'pads' ? dark : cArmor, 0, -0.45, 0.12);
    // chaussures
    const fh = ft === 'sneakers' ? 0.09 : ft === 'mag' ? 0.16 : 0.13;
    add(hip, box(0.19, fh, 0.3), cFeet, 0, -0.86 + fh / 2 - 0.02, 0.05);
    if (ft === 'rangers' || ft === 'mag') add(hip, box(0.19, 0.16, 0.2), cFeet, 0, -0.75, 0);
    if (ft === 'mag') add(hip, box(0.2, 0.04, 0.32), glow, 0, -0.9, 0.05);
    if (ft === 'sneakers') add(hip, box(0.2, 0.03, 0.31), mat('#e8e8e8'), 0, -0.9, 0.05);
  }

  // --- torse (corps)
  const bd = shape('body');
  const sleeve = bd === 'lab' ? mat('#e4e6ea') : cBody;
  const torso = new THREE.Group();
  torso.position.y = 0.92;
  body.add(torso);
  add(torso, box(0.46, 0.22, 0.28), cBody, 0, 0.08, 0);
  add(torso, box(0.52, 0.5, 0.3), cBody, 0, 0.42, 0);
  if (bd === 'jacket') {
    add(torso, box(0.56, 0.1, 0.34), cBody, 0, 0.68, 0);
    add(torso, box(0.04, 0.42, 0.02), dark, 0, 0.42, 0.16);
  } else if (bd === 'vest') {
    add(torso, box(0.56, 0.44, 0.36), dark, 0, 0.42, 0);
    for (let k = 0; k < 3; k++) add(torso, box(0.12, 0.12, 0.05), cBody, -0.16 + k * 0.16, 0.32, 0.2);
  } else if (bd === 'coat' || bd === 'lab') {
    const c = sleeve;
    add(torso, box(0.56, 0.52, 0.34), c, 0, 0.42, 0);
    add(torso, box(0.58, 0.5, 0.36), c, 0, -0.12, 0);
  } else {
    // combinaison : liseré lumineux de classe
    add(torso, box(0.34, 0.05, 0.02), glow, 0, 0.55, 0.16);
  }
  add(torso, cyl(0.07, 0.08, 0.1), skin, 0, 0.72, 0);

  // --- bras
  const arms: THREE.Object3D[] = [];
  const fores: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group();
    sh.position.set(s * 0.32, 0.62, 0);
    torso.add(sh);
    arms.push(sh);
    add(sh, box(0.13, 0.34, 0.14), sleeve, 0, -0.16, 0);
    const fore = new THREE.Group();
    fore.position.set(0, -0.32, 0);
    fore.rotation.x = -0.5;
    sh.add(fore);
    fores.push(fore);
    add(fore, box(0.12, 0.3, 0.13), sleeve, 0, -0.14, 0);
    add(fore, box(0.12, 0.1, 0.12), dark, 0, -0.32, 0);
  }
  // arme tenue (repère de visée)
  const gun = add(arms[1], box(0.08, 0.12, 0.55), dark, 0, -0.5, 0.25);
  add(gun, box(0.03, 0.03, 0.4), glow, 0, 0.06, 0.02);

  // --- tête et visage
  const head = new THREE.Group();
  head.position.y = 0.92 + 0.9;
  body.add(head);
  add(head, box(0.26, 0.3, 0.28), skin, 0, 0, 0);
  const hd = shape('head');
  // casque étanche commun à toutes les têtes (sauf le heaume Titan, déjà scellé) :
  // calotte, nuque, flancs, collerette et visière transparente
  if (hd !== 'jughelm' && hd !== 'phase') {
    add(head, box(0.38, 0.1, 0.38), cHead, 0, 0.21, -0.01);
    add(head, box(0.38, 0.36, 0.06), cHead, 0, 0.03, -0.18);
    for (const s of [-1, 1]) add(head, box(0.05, 0.36, 0.36), cHead, s * 0.19, 0.03, -0.01);
    add(head, cyl(0.2, 0.22, 0.08, 10), dark, 0, -0.19, 0);
    if (hd !== 'sentry') {
      const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.3 });
      mats.push(glass);
      add(head, box(0.32, 0.3, 0.012), glass, 0, 0.02, 0.2);
    }
  }
  if (hd === 'sentry') {
    // casque de garde : face fermée, mâchoire saillante, fente de visée lumineuse, oreillettes
    add(head, box(0.34, 0.3, 0.05), cHead, 0, 0.02, 0.19);
    add(head, box(0.36, 0.05, 0.03), glow, 0, 0.08, 0.22);
    add(head, box(0.3, 0.1, 0.1), dark, 0, -0.12, 0.21, -0.25);
    for (const s of [-1, 1]) add(head, box(0.06, 0.14, 0.14), dark, s * 0.23, 0.02, 0);
    add(head, box(0.38, 0.04, 0.4), dark, 0, 0.27, 0);
  } else if (hd === 'phase') {
    // masque de phase : coque lisse arrondie, œil unique, ailerons dorsaux
    add(head, new THREE.IcosahedronGeometry(0.275, 1), cHead, 0, 0.02, 0);
    add(head, box(0.22, 0.04, 0.03), glow, 0, 0.05, 0.25);
    add(head, new THREE.SphereGeometry(0.04, 8, 6), glow, 0.05, 0.05, 0.26);
    for (const s of [-1, 1]) add(head, box(0.02, 0.16, 0.16), cHead, s * 0.08, 0.16, -0.14, -0.5);
    add(head, cyl(0.13, 0.16, 0.1, 10), dark, 0, -0.2, 0);
  } else if (hd === 'tech') {
    // casque de maintenance : visière de soudeur relevée, lampe latérale, antenne radio
    add(head, box(0.34, 0.2, 0.04), dark, 0, 0.28, 0.12, -1.1);
    add(head, cyl(0.05, 0.05, 0.1, 8), dark, 0.23, 0.08, 0.06, Math.PI / 2);
    add(head, cyl(0.04, 0.04, 0.01, 8), glow, 0.23, 0.08, 0.115, Math.PI / 2);
    add(head, cyl(0.01, 0.01, 0.32, 4), dark, -0.17, 0.36, -0.12);
    add(head, new THREE.SphereGeometry(0.025, 5, 4), glow, -0.17, 0.53, -0.12);
  }
  if (hd === 'cap') {
    // calot de quart par-dessus le casque
    add(head, box(0.34, 0.08, 0.34), cBody, 0, 0.29, 0);
    add(head, box(0.32, 0.03, 0.14), cBody, 0, 0.26, 0.24);
  } else if (hd === 'safety') {
    add(head, box(0.39, 0.05, 0.39), mat('#d8b04a', 0.5, 0.2), 0, 0.14, -0.01);
    add(head, cyl(0.04, 0.04, 0.05, 8), dark, 0, 0.2, 0.21, Math.PI / 2);
    add(head, cyl(0.03, 0.03, 0.01, 8), glow, 0, 0.2, 0.24, Math.PI / 2);
  } else if (hd === 'helmet' || hd === 'crest' || hd === 'antenna') {
    if (hd === 'crest') add(head, box(0.05, 0.12, 0.36), glow, 0, 0.3, 0);
    if (hd === 'antenna') {
      add(head, cyl(0.012, 0.012, 0.4, 4), dark, 0.14, 0.38, -0.1);
      add(head, new THREE.SphereGeometry(0.03, 5, 4), glow, 0.14, 0.58, -0.1);
    }
  } else if (hd === 'jughelm') {
    // heaume blindé : cloche épaisse, fente de visée, mentonnière
    add(head, box(0.4, 0.36, 0.4), cHead, 0, 0.04, -0.01);
    add(head, box(0.3, 0.05, 0.04), glow, 0, 0.04, 0.2);
    add(head, box(0.34, 0.12, 0.1), dark, 0, -0.12, 0.17);
    for (const s of [-1, 1]) add(head, box(0.05, 0.2, 0.2), cHead, s * 0.22, 0.0, 0.0);
    add(head, box(0.08, 0.06, 0.38), cHead, 0, 0.24, 0);
  } else if (hd === 'hood') {
    // capuche anti-rouille posée sur le casque (le visage reste derrière la visière)
    add(head, box(0.44, 0.16, 0.42), cBody, 0, 0.24, -0.04);
    add(head, box(0.44, 0.4, 0.08), cBody, 0, 0.02, -0.22);
    add(head, box(0.46, 0.12, 0.44), cBody, 0, -0.2, -0.05);
  }
  const fc = shape('face');
  if (fc === 'visor') add(head, box(0.28, 0.08, 0.04), glow, 0, 0.02, 0.15);
  else if (fc === 'goggles') {
    for (const s of [-1, 1]) add(head, cyl(0.055, 0.055, 0.06, 8), cFace, s * 0.07, 0.03, 0.15, Math.PI / 2);
    add(head, box(0.3, 0.03, 0.02), dark, 0, 0.03, 0.14);
  } else if (fc === 'mask' || fc === 'respirator') {
    add(head, box(0.26, 0.2, 0.06), cFace, 0, -0.03, 0.15);
    add(head, cyl(0.06, 0.07, 0.12, 8), dark, 0, -0.08, 0.22, Math.PI / 2);
    if (fc === 'mask') for (const s of [-1, 1]) add(head, cyl(0.045, 0.045, 0.02, 8), glow, s * 0.07, 0.04, 0.18, Math.PI / 2);
    else for (const s of [-1, 1]) add(head, cyl(0.04, 0.04, 0.1, 6), cFace, s * 0.12, -0.1, 0.18, Math.PI / 2, 0, s * 0.6);
  } else if (fc === 'skull') {
    add(head, box(0.28, 0.3, 0.06), mat('#d8d4c4', 0.8, 0), 0, 0, 0.15);
    for (const s of [-1, 1]) add(head, box(0.07, 0.06, 0.02), glow, s * 0.07, 0.04, 0.19);
    add(head, box(0.14, 0.03, 0.02), dark, 0, -0.09, 0.19);
  }

  // --- équipement
  const ar = shape('armor');
  if (ar === 'flak' || ar === 'plate' || ar === 'bastion') {
    add(torso, box(0.58, 0.44, 0.36), cArmor, 0, 0.42, 0);
    if (ar !== 'flak') add(torso, box(0.3, 0.12, 0.04), glow, 0, 0.5, 0.19);
  }
  if (ar === 'hull') for (let k = 0; k < 3; k++) add(torso, box(0.5, 0.12, 0.05), cArmor, 0, 0.26 + k * 0.15, 0.17, 0.1);
  if (ar === 'pauldrons' || ar === 'bastion')
    for (const s of [-1, 1]) add(torso, box(0.24, 0.14, 0.32), cArmor, s * 0.38, 0.68, 0, 0, 0, s * -0.3);
  if (ar === 'bastion') {
    add(torso, box(0.46, 0.5, 0.2), cArmor, 0, 0.45, -0.24);
    for (const s of [-1, 1]) add(torso, cyl(0.06, 0.06, 0.4, 6), dark, s * 0.15, 0.5, -0.36);
  }
  if (ar === 'cape' || ar === 'wraith') {
    const cape = add(torso, box(0.56, ar === 'wraith' ? 1.25 : 0.9, 0.04), cArmor, 0, ar === 'wraith' ? 0.1 : 0.25, -0.2, 0.12);
    if (ar === 'wraith') add(cape, box(0.5, 0.03, 0.05), glow, 0, -0.55, 0);
  }
  if (ar === 'harness' || ar === 'wraith')
    for (const s of [-1, 1]) add(torso, box(0.06, 0.52, 0.32), dark, s * 0.14, 0.42, 0, 0, 0, s * 0.35);
  if (ar === 'toolpack' || ar === 'backarm' || ar === 'frame') {
    add(torso, box(0.42, 0.44, 0.22), cArmor, 0, 0.42, -0.26);
    add(torso, box(0.08, 0.08, 0.02), glow, 0.12, 0.55, -0.375);
  }
  if (ar === 'backarm' || ar === 'frame') {
    const b1 = add(torso, box(0.08, 0.5, 0.08), dark, 0.22, 0.85, -0.3, 0.5, 0, -0.4);
    add(b1, box(0.14, 0.1, 0.14), cArmor, 0, 0.28, 0);
    add(b1, box(0.04, 0.12, 0.04), glow, 0, 0.36, 0.06);
  }
  // armure de puissance (Juggernaut) : carcasse massive, réacteur dorsal, gantelets
  if (ar.startsWith('power')) {
    const siege = ar === 'power-siege' || ar === 'power-colossus';
    const ram = ar === 'power-ram' || ar === 'power-colossus';
    gun.visible = false;
    add(torso, box(0.8, 0.58, 0.52), cArmor, 0, 0.44, 0.01);
    add(torso, box(0.62, 0.24, 0.46), dark, 0, 0.06, 0);
    for (let k = 0; k < 3; k++) add(torso, box(0.5 - k * 0.06, 0.07, 0.06), cArmor, 0, 0.05 - k * 0.08 + 0.12, 0.24);
    add(torso, box(0.54, 0.12, 0.5), cArmor, 0, 0.78, -0.02); // gorgerin
    add(torso, cyl(0.07, 0.07, 0.03, 8), glow, 0, 0.5, 0.27, Math.PI / 2);
    // réacteur dorsal
    add(torso, box(0.56, 0.6, 0.28), dark, 0, 0.46, -0.36);
    for (let k = 0; k < 3; k++) add(torso, box(0.4, 0.04, 0.02), glow, 0, 0.3 + k * 0.12, -0.505);
    for (const s of [-1, 1]) {
      add(torso, box(0.36, 0.26, 0.46), cArmor, s * 0.5, 0.74, 0, 0, 0, s * -0.22); // épaulières
      add(torso, box(0.3, 0.06, 0.4), dark, s * 0.5, 0.6, 0, 0, 0, s * -0.22);
      if (siege) {
        add(torso, cyl(0.06, 0.07, 0.42, 6), dark, s * 0.2, 0.98, -0.42);
        add(torso, cyl(0.045, 0.045, 0.03, 6), glow, s * 0.2, 1.2, -0.42);
      }
      if (ar === 'power-colossus') add(torso, box(0.06, 0.24, 0.08), glow, s * 0.6, 0.94, 0.05, 0, 0, s * -0.4);
    }
    if (ram) {
      add(torso, box(0.7, 0.36, 0.1), cArmor, 0, 0.36, 0.33, -0.15);
      add(torso, box(0.6, 0.04, 0.02), mat('#d8b04a', 0.5, 0.4), 0, 0.5, 0.385, -0.15);
    }
    if (ar === 'power-colossus') add(torso, new THREE.SphereGeometry(0.11, 8, 6), glow, 0, 0.44, 0.27);
    for (const [k, a] of arms.entries()) {
      add(a, box(0.24, 0.36, 0.26), cArmor, 0, -0.16, 0);
      const f = fores[k];
      add(f, box(0.26, 0.36, 0.28), cArmor, 0, -0.16, 0);
      add(f, box(0.24, 0.18, 0.24), dark, 0, -0.38, 0.02); // poing
      add(f, box(0.25, 0.04, 0.05), glow, 0, -0.32, 0.13);
    }
    for (const l of legs) {
      add(l, box(0.26, 0.36, 0.3), cArmor, 0, -0.22, 0);
      add(l, box(0.27, 0.42, 0.32), cArmor, 0, -0.62, 0.01);
      add(l, box(0.2, 0.14, 0.1), dark, 0, -0.44, 0.16); // genouillère
      add(l, box(0.28, 0.18, 0.42), dark, 0, -0.8, 0.06);
    }
  }
  // équipements d'origine des classes
  if (ar === 'guardrig') {
    add(torso, box(0.58, 0.42, 0.38), cArmor, 0, 0.44, 0);
    add(torso, box(0.3, 0.06, 0.03), glow, 0, 0.52, 0.2);
    // grosse épaulière gauche (bras qui tient le bouclier), plus discrète à droite
    add(torso, box(0.3, 0.16, 0.36), cArmor, -0.38, 0.7, 0, 0, 0, 0.3);
    add(torso, box(0.2, 0.1, 0.26), cArmor, 0.36, 0.68, 0, 0, 0, -0.25);
    add(torso, box(0.6, 0.08, 0.34), dark, 0, 0.12, 0);
    for (const s of [-1, 1]) add(torso, box(0.1, 0.12, 0.08), dark, s * 0.18, 0.1, 0.19);
  }
  if (ar === 'coils') {
    // sangles croisées, ceinture fine et deux bobines de phase lumineuses dans le dos
    for (const s of [-1, 1]) add(torso, box(0.06, 0.62, 0.34), dark, 0, 0.4, 0, 0, 0, s * 0.62);
    add(torso, box(0.48, 0.05, 0.32), dark, 0, 0.12, 0);
    for (const s of [-1, 1]) {
      add(torso, cyl(0.07, 0.07, 0.34, 8), cArmor, s * 0.12, 0.46, -0.2);
      for (let k = 0; k < 3; k++) add(torso, new THREE.TorusGeometry(0.075, 0.012, 4, 10), glow, s * 0.12, 0.34 + k * 0.12, -0.2, Math.PI / 2);
    }
    add(torso, box(0.16, 0.5, 0.02), cArmor, 0.14, 0.0, 0.17, 0, 0, 0.05);
  }
  if (ar === 'toolbelt') {
    // ceinture d'outils, sacoches, clé, sac à dos radio avec antenne
    add(torso, box(0.6, 0.09, 0.36), cArmor, 0, 0.12, 0);
    for (const [x, z] of [[-0.24, 0.12], [0.24, 0.12], [-0.3, -0.04]] as const) add(torso, box(0.12, 0.14, 0.1), mat('#7a4a2a'), x, 0.06, z);
    add(torso, box(0.04, 0.26, 0.02), mat('#9aa4b4', 0.4, 0.7), 0.31, 0.0, 0.06, 0, 0, 0.2);
    add(torso, box(0.42, 0.42, 0.2), cArmor, 0, 0.44, -0.26);
    add(torso, box(0.3, 0.08, 0.02), glow, 0, 0.56, -0.365);
    add(torso, cyl(0.012, 0.012, 0.5, 4), dark, 0.16, 0.9, -0.28);
    // bandes réfléchissantes de la combinaison
    for (const y of [0.3, 0.56]) add(torso, box(0.535, 0.04, 0.31), mat('#e8e8d0', 0.3, 0.2), 0, y, 0);
  }
  if (ar === 'frame') {
    for (const s of [-1, 1]) {
      add(torso, box(0.04, 0.9, 0.04), cArmor, s * 0.3, 0.1, -0.2);
      add(legs[s < 0 ? 0 : 1], box(0.04, 0.8, 0.04), cArmor, s * 0.12, -0.45, -0.12);
    }
  }

  // carrures : la Sentinelle est large, le Spectre fin et élancé, l'Ingénieur trapu
  const build: Partial<Record<ClassId, [number, number]>> = { sentinelle: [1.12, 1.02], spectre: [0.88, 1.05], ingenieur: [1.04, 0.94] };
  const [bw, bh] = (cls && build[cls]) ?? [1, 1];
  body.scale.set(bw, bh, bw);

  return {
    root,
    body,
    legs,
    arms,
    dispose() {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}
