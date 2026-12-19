// Décor du parking d'essai, de nuit, construit à partir de la disposition de la
// simulation (sim/arena.ts) : les murs, piliers et plots visibles sont ceux sur
// lesquels on se cogne.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARENA_HALF_X, ARENA_HALF_Z, type ArenaLayout } from '../sim/arena';
import { createRng } from '../sim/dmath';
import {
  asphaltTextures, barrierTexture, glowTexture, neonSignTexture, windowsTexture,
} from './textures';

const SODIUM = new THREE.Color('#ffb15c');

export function buildArena(layout: ArenaLayout): THREE.Group {
  const root = new THREE.Group();
  root.name = 'arena';
  const hx = ARENA_HALF_X, hz = ARENA_HALF_Z;

  // ---- Sol ----
  const asphalt = asphaltTextures();
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphalt.map,
    roughnessMap: asphalt.roughness,
    roughness: 0.85,
    metalness: 0.05,
    envMapIntensity: 0.9,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // ---- Marquages au sol (une seule InstancedMesh) ----
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd9d6c8, roughness: 0.7 });
  // Chaque trait : centre (x, z) et dimensions (sx, sz) en mètres.
  const lines: { x: number; z: number; sx: number; sz: number }[] = [];
  for (const side of [-1, 1]) {
    // Places de stationnement perpendiculaires aux murs latéraux.
    for (let z = -120; z <= 120; z += 3.2) lines.push({ x: side * 77, z, sx: 9, sz: 0.14 });
    lines.push({ x: side * 72.5, z: 0, sx: 0.14, sz: 241 });
  }
  // Pointillés de l'allée centrale (interrompus aux îlots).
  for (let z = -124; z < 124; z += 8) {
    if ((z > 14 && z < 66) || (z > -70 && z < -50)) continue;
    lines.push({ x: 0, z, sx: 0.16, sz: 3.6 });
  }
  // Ligne de départ en damier devant le point d'apparition.
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 2; j++) {
      if ((i + j) % 2 === 0) lines.push({ x: 21.9 + i * 1.8, z: -96 + j * 0.9, sx: 1.8, sz: 0.9 });
    }
  }
  const lineGeo = new THREE.PlaneGeometry(1, 1);
  lineGeo.rotateX(-Math.PI / 2);
  const lineMesh = new THREE.InstancedMesh(lineGeo, lineMat, lines.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  lines.forEach((ln, i) => {
    m.compose(new THREE.Vector3(ln.x, 0.012, ln.z), q, new THREE.Vector3(ln.sx, 1, ln.sz));
    lineMesh.setMatrixAt(i, m);
  });
  lineMesh.receiveShadow = true;
  root.add(lineMesh);

  // ---- Murets d'enceinte ----
  const barrierTex = barrierTexture();
  const barrierMat = new THREE.MeshStandardMaterial({ map: barrierTex, roughness: 0.9 });
  const wallH = 1.1, wallT = 0.7;
  const walls: [number, number, number, number][] = [
    [0, -hz - wallT / 2, 2 * hx + 2 * wallT, wallT],
    [0, hz + wallT / 2, 2 * hx + 2 * wallT, wallT],
    [-hx - wallT / 2, 0, wallT, 2 * hz],
    [hx + wallT / 2, 0, wallT, 2 * hz],
  ];
  for (const [x, z, sx, sz] of walls) {
    const tex = barrierTex.clone();
    tex.repeat.set(Math.max(sx, sz) / 4, 1);
    tex.needsUpdate = true;
    const mat = barrierMat.clone();
    mat.map = tex;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, wallH, sz), mat);
    mesh.position.set(x, wallH / 2, z);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  // ---- Îlots : bordure de béton et liseré néon ----
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x77767a, roughness: 0.85 });
  const topMat = new THREE.MeshStandardMaterial({ color: 0x1b2a22, roughness: 1 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: new THREE.Color('#38e8ff'), emissiveIntensity: 2.2,
  });
  for (const isl of layout.islands) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(isl.hx * 2, 0.3, isl.hz * 2), curbMat);
    curb.position.set(isl.x, 0.15, isl.z);
    curb.receiveShadow = curb.castShadow = true;
    root.add(curb);
    const top = new THREE.Mesh(new THREE.BoxGeometry(isl.hx * 2 - 0.8, 0.05, isl.hz * 2 - 0.8), topMat);
    top.position.set(isl.x, 0.32, isl.z);
    root.add(top);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(isl.hx * 2 + 0.06, 0.06, isl.hz * 2 + 0.06), stripMat);
    strip.position.set(isl.x, 0.27, isl.z);
    root.add(strip);
  }

  // ---- Lampadaires + flaques de lumière ----
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.5, metalness: 0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: SODIUM, emissiveIntensity: 4 });
  const poleGeo = new THREE.CylinderGeometry(0.16, 0.22, 7.5, 8);
  poleGeo.translate(0, 3.75, 0);
  const armGeo = new THREE.BoxGeometry(2.2, 0.14, 0.18);
  const headGeo = new THREE.BoxGeometry(0.9, 0.16, 0.42);
  const poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, layout.pillars.length);
  const armMesh = new THREE.InstancedMesh(armGeo, poleMat, layout.pillars.length);
  const headMesh = new THREE.InstancedMesh(headGeo, headMat, layout.pillars.length);
  const glowTex = glowTexture();
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex, color: SODIUM.clone().multiplyScalar(0.5), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, layout.pillars.length);
  layout.pillars.forEach((p, i) => {
    const dir = p.x > 0 ? -1 : 1; // le bras pointe vers l'intérieur
    m.makeTranslation(p.x, 0, p.z);
    poleMesh.setMatrixAt(i, m);
    m.makeTranslation(p.x + dir * 1.0, 7.4, p.z);
    armMesh.setMatrixAt(i, m);
    m.makeTranslation(p.x + dir * 1.9, 7.3, p.z);
    headMesh.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(p.x + dir * 2.5, 0.03, p.z), q, new THREE.Vector3(17, 1, 17));
    poolMesh.setMatrixAt(i, m);
  });
  poleMesh.castShadow = true;
  poolMesh.renderOrder = 1;
  root.add(poleMesh, armMesh, headMesh, poolMesh);

  // ---- Plots ----
  const coneGeo = new THREE.ConeGeometry(0.32, 0.75, 12);
  coneGeo.translate(0, 0.375, 0);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.6 });
  const coneMesh = new THREE.InstancedMesh(coneGeo, coneMat, layout.cones.length);
  layout.cones.forEach((c, i) => {
    m.makeTranslation(c.x, 0, c.z);
    coneMesh.setMatrixAt(i, m);
  });
  coneMesh.castShadow = true;
  root.add(coneMesh);

  // ---- Immeubles autour (décor lointain) ----
  root.add(buildSkyline());

  // ---- Enseignes au néon (noms fictifs) ----
  const signs: [string, string, number, number, number, number][] = [
    ['GARAGE 24', '#ff3d7f', 0, 12, hz + 18, Math.PI],
    ['LAVERIE', '#38e8ff', -hx - 18, 9, -40, Math.PI / 2],
    ['NUIT BLEUE', '#9d6bff', hx + 18, 11, 50, -Math.PI / 2],
    ['RAMEN 88', '#ffcc33', 40, 10, -hz - 18, 0],
    ['CORE', '#38e8ff', -50, 15, hz + 22, Math.PI],
  ];
  for (const [text, color, x, y, z, ry] of signs) {
    const mat = new THREE.MeshBasicMaterial({
      map: neonSignTexture(text, color), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), mat);
    sign.position.set(x, y, z);
    sign.rotation.y = ry;
    root.add(sign);
  }

  return root;
}

/** Immeubles en anneau autour du parking : 3 matériaux, géométries fusionnées. */
function buildSkyline(): THREE.Group {
  const group = new THREE.Group();
  const rnd = createRng(42);
  const buckets: THREE.BufferGeometry[][] = [[], [], []];
  const place = (x: number, z: number, w: number, d: number, h: number) => {
    const g = new THREE.BoxGeometry(w, h, d);
    // Mise à l'échelle des UV : une tuile de fenêtres tous les 9 m x 18 m.
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const normal = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
      const across = nx > 0.5 ? d : w;
      if (ny > 0.5) uv.setXY(i, 0, 0);
      else uv.setXY(i, uv.getX(i) * (across / 9), uv.getY(i) * (h / 18));
    }
    g.translate(x, h / 2, z);
    buckets[(rnd() * 3) | 0].push(g);
  };
  const hx = ARENA_HALF_X, hz = ARENA_HALF_Z;
  for (const side of [-1, 1]) {
    for (let z = -hz - 40; z < hz + 40; z += 22 + rnd() * 10) {
      place(side * (hx + 30 + rnd() * 20), z, 16 + rnd() * 10, 16 + rnd() * 6, 18 + rnd() * 55);
    }
    for (let x = -hx - 40; x < hx + 40; x += 22 + rnd() * 10) {
      place(x, side * (hz + 32 + rnd() * 20), 16 + rnd() * 6, 16 + rnd() * 10, 18 + rnd() * 60);
    }
  }
  buckets.forEach((geos, i) => {
    if (!geos.length) return;
    const merged = mergeGeometries(geos);
    const tex = windowsTexture(100 + i);
    const mat = new THREE.MeshStandardMaterial({
      color: [0x14161f, 0x1a1720, 0x12181c][i],
      roughness: 0.8,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 1.1,
    });
    group.add(new THREE.Mesh(merged, mat));
  });
  return group;
}

/** Carte d'environnement nocturne pour les reflets (peinture, bitume mouillé). */
export function buildNightEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const env = new THREE.Scene();
  env.background = new THREE.Color('#05060c');
  const panel = (color: string, intensity: number, x: number, y: number, z: number, w: number, h: number) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  panel('#ff3d7f', 2.2, 10, 3, 4, 6, 2);
  panel('#38e8ff', 2.0, -9, 4, -6, 7, 2);
  panel('#ffb15c', 3.0, 0, 12, 0, 8, 8);
  panel('#9d6bff', 1.6, 4, 2, -11, 6, 3);
  panel('#2a3352', 1.0, 0, -6, 0, 30, 30);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}
