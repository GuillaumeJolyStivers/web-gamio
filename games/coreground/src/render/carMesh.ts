// Voiture complète : carrosserie lisse générée (car/bodyGeometry.ts) avec
// texture de détail, phares à optiques, feux arrière, rétroviseurs, aileron,
// échappements, plaques et roues détaillées.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { buildBodyGeometry, sectionAt } from './car/bodyGeometry';
import { createBodyTextures } from './car/bodyTexture';
import { COUPE_DESIGN, type CarDesign } from './car/design';
import { createWheel } from './car/wheel';

export interface CarVisual {
  root: THREE.Group;
  /** Caisse (roulis et tangage appliqués ici). */
  body: THREE.Group;
  frontWheels: THREE.Group[];
  wheelSpins: THREE.Group[];
  brakeLights: THREE.MeshStandardMaterial;
  headlight: THREE.SpotLight;
  /** Sorties d'échappement (repère de la caisse), pour les flammes de nitro. */
  exhausts: THREE.Vector3[];
  /** Position des roues arrière (repère de la voiture) : traces et fumée. */
  rearWheels: THREE.Vector3[];
}

function plateTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9ecef';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#1d3b8f';
  g.fillRect(0, 0, 26, 64);
  g.strokeStyle = '#222';
  g.lineWidth = 4;
  g.strokeRect(2, 2, 252, 60);
  g.fillStyle = '#16181d';
  g.font = '700 40px ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 141, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createCarVisual(paint: THREE.ColorRepresentation, design: CarDesign = COUPE_DESIGN): CarVisual {
  const d = design;
  const zF = d.length / 2, zR = -d.length / 2;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // ---- Carrosserie ----
  const geo = buildBodyGeometry(d);
  const tex = createBodyTextures(d, geo, paint);
  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: tex.map,
    roughnessMap: tex.surface,
    metalnessMap: tex.surface,
    clearcoatMap: tex.surface,
    roughness: 1,
    metalness: 1,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.25,
  });
  const shell = new THREE.Mesh(geo.geometry, bodyMat);
  shell.castShadow = true;
  shell.receiveShadow = true;
  body.add(shell);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paint, metalness: 0.55, roughness: 0.33, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.25,
  });
  const blackGloss = new THREE.MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.2, metalness: 0.3, clearcoat: 1 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e8ee, metalness: 1, roughness: 0.12 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0xdfe8ff, roughness: 0.02, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false,
  });

  // ---- Phares : boîtier chromé, deux optiques lumineuses, glace transparente ----
  const hz = zF - 0.2;
  const hs = sectionAt(d, hz);
  const headY = hs.belt - 0.045;
  const lampMat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: 0xf2f6ff, emissiveIntensity: 6 });
  const drlMat = new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x9fe8ff, emissiveIntensity: 3.5 });
  const sphere = new THREE.SphereGeometry(1, 24, 16);
  for (const side of [-1, 1]) {
    const x = side * (hs.halfWidth * 0.66);
    const housing = new THREE.Mesh(sphere, chrome);
    housing.scale.set(0.24, 0.075, 0.2);
    housing.position.set(x, headY, hz);
    housing.rotation.x = -0.22;
    body.add(housing);
    const lens = new THREE.Mesh(sphere, lensMat);
    lens.scale.set(0.25, 0.08, 0.215);
    lens.position.copy(housing.position);
    lens.rotation.x = -0.22;
    lens.renderOrder = 2;
    body.add(lens);
    for (const off of [-0.08, 0.07]) {
      const bulb = new THREE.Mesh(sphere, lampMat);
      bulb.scale.set(0.045, 0.045, 0.03);
      bulb.position.set(x + side * off, headY + 0.005, hz + 0.17);
      body.add(bulb);
    }
    // Feu de jour : fin liseré sous l'optique.
    const drl = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.018, 0.03, 2, 0.008), drlMat);
    drl.position.set(x, headY - 0.06, hz + 0.155);
    drl.rotation.x = -0.2;
    body.add(drl);
  }

  // ---- Feux arrière : bandeau sur toute la largeur ----
  const tz = zR + 0.12;
  const ts = sectionAt(d, tz);
  const tailY = ts.belt - 0.12;
  const brakeLights = new THREE.MeshStandardMaterial({
    color: 0x330006, emissive: 0xff1838, emissiveIntensity: 2.2, roughness: 0.25,
  });
  const garnish = new THREE.Mesh(new RoundedBoxGeometry(ts.halfWidth * 1.2, 0.085, 0.08, 2, 0.03), blackGloss);
  garnish.position.set(0, tailY, zR + 0.06);
  body.add(garnish);
  for (const side of [-1, 1]) {
    const lamp = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.1, 0.09, 2, 0.035), brakeLights);
    lamp.position.set(side * ts.halfWidth * 0.68, tailY, zR + 0.085);
    body.add(lamp);
    const rev = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.07, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.1, emissive: 0x222222 }));
    rev.position.set(side * ts.halfWidth * 0.4, tailY, zR + 0.095);
    body.add(rev);
  }

  // ---- Rétroviseurs ----
  const mz = d.windshieldBase - 0.16;
  const ms = sectionAt(d, mz);
  for (const side of [-1, 1]) {
    const shellM = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.1, 0.12, 3, 0.04), paintMat);
    shellM.position.set(side * (ms.halfWidth * 0.93 + 0.1), ms.belt + 0.1, mz);
    shellM.castShadow = true;
    body.add(shellM);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.07), chrome);
    glass.position.set(shellM.position.x, shellM.position.y, mz - 0.061);
    glass.rotation.y = Math.PI;
    body.add(glass);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.05), blackGloss);
    stalk.position.set(side * (ms.halfWidth * 0.93 + 0.02), ms.belt + 0.06, mz);
    body.add(stalk);
  }

  // ---- Aileron (profil d'aile extrudé) ----
  const foil = new THREE.Shape();
  foil.moveTo(0, 0);
  foil.quadraticCurveTo(0.015, 0.045, 0.11, 0.042);
  foil.lineTo(0.34, 0.012);
  foil.lineTo(0.34, -0.004);
  foil.quadraticCurveTo(0.1, -0.012, 0, 0);
  const wingGeo = new THREE.ExtrudeGeometry(foil, { depth: 1.46, bevelEnabled: false, curveSegments: 8 });
  wingGeo.translate(-0.17, 0, -0.73);
  wingGeo.rotateY(Math.PI / 2); // corde le long de z, envergure le long de x
  const wing = new THREE.Mesh(wingGeo, paintMat);
  const wz = zR + 0.26;
  const wsec = sectionAt(d, wz);
  wing.position.set(0, wsec.belt + 0.17, wz);
  wing.rotation.x = 0.1;
  wing.castShadow = true;
  body.add(wing);
  for (const side of [-1, 1]) {
    const plate = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.13, 0.38, 2, 0.008), blackGloss);
    plate.position.set(side * 0.74, wsec.belt + 0.18, wz);
    body.add(plate);
    const strut = new THREE.Mesh(new RoundedBoxGeometry(0.03, 0.17, 0.1, 2, 0.01), blackGloss);
    strut.position.set(side * 0.45, wsec.belt + 0.08, wz + 0.02);
    strut.rotation.x = -0.25;
    body.add(strut);
  }

  // ---- Échappements ----
  const pipeGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.14, 18, 1, true);
  pipeGeo.rotateX(Math.PI / 2);
  const pipeInner = new THREE.CircleGeometry(0.04, 16);
  const exhausts: THREE.Vector3[] = [];
  for (const x of [-0.52, -0.4]) {
    exhausts.push(new THREE.Vector3(x, 0.36, zR - 0.04));
    const pipe = new THREE.Mesh(pipeGeo, chrome);
    pipe.position.set(x, 0.36, zR + 0.03);
    body.add(pipe);
    const soot = new THREE.Mesh(pipeInner, new THREE.MeshBasicMaterial({ color: 0x050505 }));
    soot.position.set(x, 0.36, zR - 0.02);
    soot.rotation.y = Math.PI;
    body.add(soot);
  }

  // ---- Plaques (texte fictif) ----
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTexture('CRG 042'), roughness: 0.4, metalness: 0.2 });
  const plateGeo = new THREE.PlaneGeometry(0.46, 0.115);
  const front = new THREE.Mesh(plateGeo, plateMat);
  front.position.set(0, 0.43, zF + 0.01);
  body.add(front);
  const rear = new THREE.Mesh(plateGeo, plateMat);
  rear.position.set(0, ts.belt - 0.27, zR - 0.012);
  rear.rotation.y = Math.PI;
  body.add(rear);

  // ---- Phare (lumière réelle) ----
  const headlight = new THREE.SpotLight(0xf2f5ff, 100, 60, 0.5, 0.65, 1.6);
  headlight.position.set(0, headY, zF - 0.1);
  headlight.target.position.set(0, -0.8, 16);
  body.add(headlight, headlight.target);

  // ---- Roues ----
  const frontWheels: THREE.Group[] = [];
  const wheelSpins: THREE.Group[] = [];
  for (const [z, isFront] of [[d.frontAxle, true], [d.rearAxle, false]] as const) {
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * d.track, d.wheelRadius, z);
      const parts = createWheel(d.wheelRadius, side);
      pivot.add(parts.spinning, parts.fixed);
      root.add(pivot);
      wheelSpins.push(parts.spinning);
      if (isFront) frontWheels.push(pivot);
    }
  }

  // ---- Ombre de contact ----
  const blobCanvas = document.createElement('canvas');
  blobCanvas.width = blobCanvas.height = 64;
  const bg = blobCanvas.getContext('2d')!;
  const grd = bg.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,0.8)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  bg.fillStyle = grd;
  bg.fillRect(0, 0, 64, 64);
  const blob = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 5.2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCanvas), transparent: true, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.025;
  root.add(blob);

  // Repère pour les tests : nombre de triangles du modèle.
  root.userData.bodyTriangles = geo.geometry.index!.count / 3;
  const rearWheels = [-1, 1].map((side) => new THREE.Vector3(side * d.track, 0, d.rearAxle));
  return { root, body, frontWheels, wheelSpins, brakeLights, headlight, exhausts, rearWheels };
}
