// Voiture d'essai modélisée en code : profil latéral extrudé, passages de roues
// découpés, habitacle vitré, phares et feux émissifs. Les vrais modèles des
// 4 voitures fictives arriveront à l'étape 4.

import * as THREE from 'three';

const WHEEL_R = 0.34;
const FRONT_AXLE = 1.35;
const REAR_AXLE = -1.3;
const TRACK = 0.8; // demi-voie

export interface CarVisual {
  root: THREE.Group;
  /** Caisse (roulis et tangage appliqués ici). */
  body: THREE.Group;
  frontWheels: THREE.Group[];
  wheelSpins: THREE.Group[];
  brakeLights: THREE.MeshStandardMaterial;
  headlight: THREE.SpotLight;
}

function sideProfile(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-2.25, 0.32);
  s.lineTo(REAR_AXLE - 0.42, 0.32);
  s.absarc(REAR_AXLE, WHEEL_R, 0.42, Math.PI, 0, true);
  s.lineTo(FRONT_AXLE - 0.42, 0.32);
  s.absarc(FRONT_AXLE, WHEEL_R, 0.42, Math.PI, 0, true);
  s.lineTo(2.2, 0.32);
  s.lineTo(2.3, 0.5);
  s.lineTo(2.2, 0.72);
  s.lineTo(0.75, 0.9);
  s.lineTo(-1.55, 0.94);
  s.lineTo(-2.2, 0.9);
  s.lineTo(-2.3, 0.6);
  s.closePath();
  return s;
}

function cabinProfile(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.8, 0.86);
  s.lineTo(-0.1, 1.33);
  s.lineTo(-1.0, 1.34);
  s.lineTo(-1.8, 0.92);
  s.closePath();
  return s;
}

/** Extrude un profil (x = longueur, y = hauteur) sur une largeur, centré, avant vers +z. */
function extrudeProfile(shape: THREE.Shape, width: number, bevel: number): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -(width - bevel * 2) / 2);
  g.rotateY(-Math.PI / 2); // x du profil -> +z monde
  g.computeVertexNormals();
  return g;
}

export function createCarVisual(paint: THREE.ColorRepresentation): CarVisual {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paint, metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0d16, metalness: 0.2, roughness: 0.05, clearcoat: 1,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 0.6 });

  const shell = new THREE.Mesh(extrudeProfile(sideProfile(), 1.78, 0.07), paintMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  body.add(shell);

  const cabin = new THREE.Mesh(extrudeProfile(cabinProfile(), 1.46, 0.04), glassMat);
  cabin.castShadow = true;
  body.add(cabin);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.82), paintMat);
  roof.position.set(0, 1.35, 0.55);
  roof.castShadow = true;
  body.add(roof);

  // Bas de caisse et pare-chocs sombres, petit aileron.
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.1, 2.0), trimMat);
  skirt.position.set(0, 0.36, 0.02);
  body.add(skirt);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.3), trimMat);
  lip.position.set(0, 0.34, 2.2);
  body.add(lip);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.32), paintMat);
  wing.position.set(0, 1.08, -2.05);
  wing.rotation.x = -0.08;
  body.add(wing);
  for (const sx of [-0.6, 0.6]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.14), trimMat);
    strut.position.set(sx, 0.99, -2.02);
    body.add(strut);
  }

  // Phares et feux.
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x222222, emissive: 0xf4f7ff, emissiveIntensity: 3.5,
  });
  const brakeLights = new THREE.MeshStandardMaterial({
    color: 0x220000, emissive: 0xff1030, emissiveIntensity: 1.6,
  });
  for (const sx of [-0.6, 0.6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.06), headMat);
    h.position.set(sx, 0.64, 2.24);
    h.rotation.x = -0.6;
    body.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.05), brakeLights);
    t.position.set(sx, 0.75, -2.27);
    body.add(t);
  }

  const headlight = new THREE.SpotLight(0xf2f5ff, 260, 70, 0.55, 0.55, 1.6);
  headlight.position.set(0, 0.7, 2.0);
  headlight.target.position.set(0, -0.6, 14);
  body.add(headlight, headlight.target);

  // Roues.
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111113, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc9ccd4, metalness: 1, roughness: 0.25 });
  const tireGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.27, 18);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.29, 0.4, 0.07);

  const frontWheels: THREE.Group[] = [];
  const wheelSpins: THREE.Group[] = [];
  for (const [z, front] of [[FRONT_AXLE, true], [REAR_AXLE, false]] as const) {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * TRACK, WHEEL_R, z);
      const spin = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      spin.add(tire, new THREE.Mesh(rimGeo, rimMat));
      const s1 = new THREE.Mesh(spokeGeo, rimMat);
      const s2 = s1.clone();
      s2.rotation.x = Math.PI / 2;
      spin.add(s1, s2);
      pivot.add(spin);
      root.add(pivot);
      wheelSpins.push(spin);
      if (front) frontWheels.push(pivot);
    }
  }

  // Ombre de contact sous la voiture (assombrit le sol même hors ombres portées).
  const blobCanvas = document.createElement('canvas');
  blobCanvas.width = blobCanvas.height = 64;
  const bg = blobCanvas.getContext('2d')!;
  const grd = bg.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.75)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  bg.fillStyle = grd;
  bg.fillRect(0, 0, 64, 64);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 5.4),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCanvas), transparent: true, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.02;
  root.add(blob);

  return { root, body, frontWheels, wheelSpins, brakeLights, headlight };
}
