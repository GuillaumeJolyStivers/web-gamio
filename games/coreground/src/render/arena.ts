// Décor du parking d'essai, de nuit, construit à partir de la disposition de la
// simulation (sim/arena.ts) : les murs, piliers et plots visibles sont ceux sur
// lesquels on se cogne. Style « PS2 remasterisé » : formes travaillées, détail
// dans les textures, arbres en plans croisés, néons et cônes de lumière.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARENA_HALF_X, ARENA_HALF_Z, type ArenaLayout } from '../sim/arena';
import { createRng } from '../sim/dmath';
import {
  asphaltTextures, beamTexture, coneTexture, facadeTextures, foliageTexture, glowTexture,
  jerseyTexture, neonSignTexture, type FacadeStyle,
} from './textures';

const SODIUM = new THREE.Color('#ffb15c');

/** Convertit en géométrie non indexée seulement si nécessaire (avant fusion). */
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

export interface ArenaVisual {
  group: THREE.Group;
  /** Rugosité du bitume (réutilisée par les reflets de la chaussée mouillée). */
  asphaltRoughness: THREE.Texture;
}

export function buildArena(layout: ArenaLayout): ArenaVisual {
  const root = new THREE.Group();
  root.name = 'arena';
  const hx = ARENA_HALF_X, hz = ARENA_HALF_Z;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();

  // ---- Sol ----
  const asphalt = asphaltTextures();
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: asphalt.map,
    roughnessMap: asphalt.roughness,
    roughness: 0.9,
    metalness: 0.0,
    envMapIntensity: 0.6,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // ---- Marquages au sol ----
  const lineMat = new THREE.MeshStandardMaterial({ color: 0xa8a598, roughness: 0.6 });
  const lines: { x: number; z: number; sx: number; sz: number }[] = [];
  for (const side of [-1, 1]) {
    for (let z = -120; z <= 120; z += 3.2) lines.push({ x: side * 77, z, sx: 9, sz: 0.14 });
    lines.push({ x: side * 72.5, z: 0, sx: 0.14, sz: 241 });
  }
  for (let z = -124; z < 124; z += 8) {
    if ((z > 14 && z < 66) || (z > -70 && z < -50)) continue;
    lines.push({ x: 0, z, sx: 0.16, sz: 3.6 });
  }
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 2; j++) {
      if ((i + j) % 2 === 0) lines.push({ x: 21.9 + i * 1.8, z: -96 + j * 0.9, sx: 1.8, sz: 0.9 });
    }
  }
  const lineGeo = new THREE.PlaneGeometry(1, 1);
  lineGeo.rotateX(-Math.PI / 2);
  const lineMesh = new THREE.InstancedMesh(lineGeo, lineMat, lines.length);
  lines.forEach((ln, i) => {
    m.compose(new THREE.Vector3(ln.x, 0.012, ln.z), q, new THREE.Vector3(ln.sx, 1, ln.sz));
    lineMesh.setMatrixAt(i, m);
  });
  lineMesh.receiveShadow = true;
  root.add(lineMesh);

  // ---- Murets profilés en béton (type « New Jersey ») ----
  const jersey = new THREE.Shape();
  const prof: [number, number][] = [[-0.34, 0], [0.34, 0], [0.34, 0.08], [0.15, 0.3], [0.1, 0.88], [-0.1, 0.88], [-0.15, 0.3], [-0.34, 0.08]];
  jersey.moveTo(prof[0][0], prof[0][1]);
  for (const [x, y] of prof.slice(1)) jersey.lineTo(x, y);
  jersey.closePath();
  const jerseyMat = new THREE.MeshStandardMaterial({ map: jerseyTexture(), roughness: 0.88 });
  const wallT = 0.34;
  const walls: { x: number; z: number; len: number; alongX: boolean }[] = [
    { x: 0, z: -hz - wallT, len: 2 * hx + 1.4, alongX: true },
    { x: 0, z: hz + wallT, len: 2 * hx + 1.4, alongX: true },
    { x: -hx - wallT, z: 0, len: 2 * hz, alongX: false },
    { x: hx + wallT, z: 0, len: 2 * hz, alongX: false },
  ];
  for (const w of walls) {
    const g = new THREE.ExtrudeGeometry(jersey, { depth: w.len, bevelEnabled: false });
    g.translate(0, 0, -w.len / 2);
    if (w.alongX) g.rotateY(Math.PI / 2);
    g.translate(w.x, 0, w.z);
    const mesh = new THREE.Mesh(g, jerseyMat);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  // ---- Îlots : bordure biseautée, liseré néon, haies et arbres ----
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x8a8984, roughness: 0.8 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x1d1a16, roughness: 1 });
  const stripMat = new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: new THREE.Color('#38e8ff'), emissiveIntensity: 3,
  });
  const hedgeTex = foliageTexture(3, true);
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x6c8c5a, map: hedgeTex, roughness: 0.95 });
  hedgeTex.wrapS = hedgeTex.wrapT = THREE.RepeatWrapping;
  const treeMat = new THREE.MeshStandardMaterial({
    map: foliageTexture(17), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  const treeGeos: THREE.BufferGeometry[] = [];
  for (const isl of layout.islands) {
    const curb = new THREE.Mesh(new RoundedBoxGeometry(isl.hx * 2, 0.32, isl.hz * 2, 2, 0.08), curbMat);
    curb.position.set(isl.x, 0.16, isl.z);
    curb.receiveShadow = curb.castShadow = true;
    root.add(curb);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(isl.hx * 2 - 0.7, 0.04, isl.hz * 2 - 0.7), soilMat);
    soil.position.set(isl.x, 0.33, isl.z);
    root.add(soil);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(isl.hx * 2 + 0.05, 0.05, isl.hz * 2 + 0.05), stripMat);
    strip.position.set(isl.x, 0.24, isl.z);
    root.add(strip);
    const hedge = new THREE.Mesh(new RoundedBoxGeometry(isl.hx * 2 - 1.6, 0.9, isl.hz * 2 - 1.6, 3, 0.35), hedgeMat);
    hedge.position.set(isl.x, 0.75, isl.z);
    hedge.castShadow = hedge.receiveShadow = true;
    root.add(hedge);
    // Arbres : deux plans croisés, alignés au centre de l'îlot.
    const n = Math.max(1, Math.round(Math.max(isl.hx, isl.hz) / 8));
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const along = isl.hz > isl.hx;
      const tx = along ? isl.x : isl.x - isl.hx + 3 + t * (isl.hx * 2 - 6);
      const tz = along ? isl.z - isl.hz + 3 + t * (isl.hz * 2 - 6) : isl.z;
      for (const rot of [0, Math.PI / 2]) {
        const p = new THREE.PlaneGeometry(5, 6.5);
        p.translate(0, 3.25 + 0.35, 0);
        p.rotateY(rot + 0.4);
        p.translate(tx, 0, tz);
        treeGeos.push(p);
      }
    }
  }
  const trees = new THREE.Mesh(mergeGeometries(treeGeos), treeMat);
  trees.castShadow = true;
  root.add(trees);

  // ---- Lampadaires : mât, bras courbe, tête, cône de lumière, flaque au sol ----
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x41454d, roughness: 0.45, metalness: 0.75 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: SODIUM, emissiveIntensity: 7 });
  const poleParts: THREE.BufferGeometry[] = [];
  const pole = new THREE.CylinderGeometry(0.1, 0.16, 7.6, 12);
  pole.translate(0, 3.8 + 0.45, 0);
  const plinth = new THREE.CylinderGeometry(0.3, 0.34, 0.45, 12);
  plinth.translate(0, 0.225, 0);
  const collar = new THREE.CylinderGeometry(0.19, 0.19, 0.12, 12);
  collar.translate(0, 0.9, 0);
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 7.9, 0), new THREE.Vector3(0, 8.6, 0),
    new THREE.Vector3(0.9, 8.65, 0), new THREE.Vector3(2.1, 8.45, 0),
  );
  const arm = new THREE.TubeGeometry(curve, 16, 0.065, 8, false);
  const head = new RoundedBoxGeometry(1.1, 0.2, 0.46, 2, 0.07);
  head.translate(2.35, 8.38, 0);
  poleParts.push(pole, plinth, collar, arm, head);
  const lampGeo = mergeGeometries(poleParts.map(flat));
  const lens = new THREE.PlaneGeometry(0.86, 0.3);
  lens.rotateX(Math.PI / 2);
  lens.translate(2.35, 8.27, 0);
  const beam = new THREE.CylinderGeometry(0.4, 4.4, 8.2, 24, 1, true);
  beam.translate(2.35, 8.27 - 4.1, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTexture(), color: SODIUM.clone().multiplyScalar(0.06), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true,
  });
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTexture(), color: SODIUM.clone().multiplyScalar(0.55), transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const poolGeo = new THREE.PlaneGeometry(1, 1);
  poolGeo.rotateX(-Math.PI / 2);
  const n = layout.pillars.length;
  const lampMesh = new THREE.InstancedMesh(lampGeo, poleMat, n);
  const lensMesh = new THREE.InstancedMesh(lens, lensMat, n);
  const beamMesh = new THREE.InstancedMesh(beam, beamMat, n);
  const poolMesh = new THREE.InstancedMesh(poolGeo, poolMat, n);
  const rotY = new THREE.Quaternion();
  layout.pillars.forEach((p, i) => {
    // Le bras pointe vers l'intérieur du parking.
    rotY.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.x > 0 ? Math.PI : 0);
    m.compose(new THREE.Vector3(p.x, 0, p.z), rotY, new THREE.Vector3(1, 1, 1));
    lampMesh.setMatrixAt(i, m);
    lensMesh.setMatrixAt(i, m);
    beamMesh.setMatrixAt(i, m);
    const dir = p.x > 0 ? -1 : 1;
    m.compose(new THREE.Vector3(p.x + dir * 2.6, 0.03, p.z), q, new THREE.Vector3(18, 1, 18));
    poolMesh.setMatrixAt(i, m);
  });
  lampMesh.castShadow = true;
  poolMesh.renderOrder = 1;
  beamMesh.renderOrder = 3;
  root.add(lampMesh, lensMesh, beamMesh, poolMesh);

  // ---- Cônes de signalisation ----
  const coneGeo = new THREE.CylinderGeometry(0.035, 0.24, 0.72, 16, 1, true);
  coneGeo.translate(0, 0.42, 0);
  const coneBase = new RoundedBoxGeometry(0.52, 0.06, 0.52, 1, 0.02);
  coneBase.translate(0, 0.03, 0);
  const coneMesh = new THREE.InstancedMesh(coneGeo, new THREE.MeshStandardMaterial({ map: coneTexture(), roughness: 0.55 }), layout.cones.length);
  const baseMesh = new THREE.InstancedMesh(coneBase, new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.8 }), layout.cones.length);
  layout.cones.forEach((c, i) => {
    m.makeTranslation(c.x, 0, c.z);
    coneMesh.setMatrixAt(i, m);
    baseMesh.setMatrixAt(i, m);
  });
  coneMesh.castShadow = true;
  root.add(coneMesh, baseMesh);

  // ---- Ville autour ----
  root.add(buildSkyline());
  root.add(buildSky());

  // ---- Enseignes au néon sur panneaux (noms fictifs) ----
  const boardMat = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.6, metalness: 0.4 });
  const signs: [string, string, number, number, number, number][] = [
    ['GARAGE 24', '#ff3d7f', 0, 13, hz + 17, Math.PI],
    ['LAVERIE', '#38e8ff', -hx - 17, 9, -40, Math.PI / 2],
    ['NUIT BLEUE', '#9d6bff', hx + 17, 11, 50, -Math.PI / 2],
    ['RAMEN 88', '#ffcc33', 40, 10, -hz - 17, 0],
    ['CORE', '#38e8ff', -50, 16, hz + 17, Math.PI],
  ];
  for (const [text, color, x, y, z, ry] of signs) {
    const group = new THREE.Group();
    const board = new THREE.Mesh(new RoundedBoxGeometry(16.6, 4.4, 0.35, 2, 0.1), boardMat);
    board.position.z = -0.2;
    const mat = new THREE.MeshBasicMaterial({
      map: neonSignTexture(text, color), transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, color: new THREE.Color(1.5, 1.5, 1.5),
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(16, 4), mat);
    sign.position.z = 0.02;
    group.add(board, sign);
    // Deux poteaux jusqu'au sol.
    for (const px of [-5, 5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, y - 2.2, 10), boardMat);
      post.position.set(px, -(y - 2.2) / 2 - 2.2, -0.3);
      post.castShadow = true;
      group.add(post);
    }
    group.position.set(x, y, z);
    group.rotation.y = ry;
    root.add(group);
  }

  return { group: root, asphaltRoughness: asphalt.roughness };
}

/** Immeubles en anneau autour du parking : 3 styles de façades, géométries fusionnées. */
function buildSkyline(): THREE.Group {
  const group = new THREE.Group();
  const rnd = createRng(42);
  const styles: FacadeStyle[] = ['office', 'brick', 'concrete'];
  const buckets: THREE.BufferGeometry[][] = [[], [], []];
  const roofGeos: THREE.BufferGeometry[] = [];
  const beacons: THREE.Vector3[] = [];
  const place = (x: number, z: number, w: number, d: number, h: number) => {
    // Hauteur arrondie à l'étage (3,6 m) pour que les fenêtres tombent juste.
    h = Math.max(4, Math.round(h / 3.6)) * 3.6;
    const g = new THREE.BoxGeometry(w, h, d);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const normal = g.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(normal.getX(i)), ny = Math.abs(normal.getY(i));
      const across = nx > 0.5 ? d : w;
      if (ny > 0.5) uv.setXY(i, 0.02, 0.98);
      else uv.setXY(i, uv.getX(i) * Math.round(across / 3) / 3, uv.getY(i) * (h / 36));
    }
    g.translate(x, h / 2, z);
    buckets[(rnd() * 3) | 0].push(g);
    // Toit : acrotère, locaux techniques, réservoirs.
    const parapet = new THREE.BoxGeometry(w + 0.3, 0.8, d + 0.3);
    parapet.translate(x, h + 0.4, z);
    roofGeos.push(parapet);
    const k = 1 + ((rnd() * 3) | 0);
    for (let i = 0; i < k; i++) {
      const bw = 2 + rnd() * 4, bd = 2 + rnd() * 4, bh = 1.5 + rnd() * 3;
      const b = new THREE.BoxGeometry(bw, bh, bd);
      b.translate(x + (rnd() - 0.5) * (w - bw), h + bh / 2, z + (rnd() - 0.5) * (d - bd));
      roofGeos.push(b);
    }
    if (rnd() < 0.35) {
      const tank = new THREE.CylinderGeometry(1.4, 1.4, 2.6, 12);
      tank.translate(x + (rnd() - 0.5) * (w - 4), h + 3.4, z + (rnd() - 0.5) * (d - 4));
      roofGeos.push(tank);
    }
    if (h > 45) {
      const mast = new THREE.CylinderGeometry(0.08, 0.12, 8, 6);
      mast.translate(x, h + 4, z);
      roofGeos.push(mast);
      beacons.push(new THREE.Vector3(x, h + 8.1, z));
    }
  };
  const hx = ARENA_HALF_X, hz = ARENA_HALF_Z;
  for (const side of [-1, 1]) {
    for (let z = -hz - 40; z < hz + 40; z += 22 + rnd() * 10) {
      place(side * (hx + 30 + rnd() * 20), z, 15 + rnd() * 9, 16 + rnd() * 6, 18 + rnd() * 55);
    }
    for (let x = -hx - 40; x < hx + 40; x += 22 + rnd() * 10) {
      place(x, side * (hz + 32 + rnd() * 20), 16 + rnd() * 6, 15 + rnd() * 9, 18 + rnd() * 60);
    }
  }
  buckets.forEach((geos, i) => {
    if (!geos.length) return;
    const tex = facadeTextures(styles[i], 100 + i);
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map,
      roughness: 0.85,
      emissive: 0xffffff,
      emissiveMap: tex.emissive,
      emissiveIntensity: 1.25,
    });
    group.add(new THREE.Mesh(mergeGeometries(geos), mat));
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b2d33, roughness: 0.9 });
  group.add(new THREE.Mesh(mergeGeometries(roofGeos.map(flat)), roofMat));
  // Feux de balisage rouges en haut des tours.
  const beaconMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.35, 8, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.3) }),
    Math.max(1, beacons.length),
  );
  beacons.forEach((p, i) => beaconMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
  beaconMesh.count = beacons.length;
  group.add(beaconMesh);
  return group;
}

/** Ciel nocturne : dégradé avec halo orangé de la ville à l'horizon. */
function buildSky(): THREE.Mesh {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color('#03040b') },
      mid: { value: new THREE.Color('#15183a') },
      horizon: { value: new THREE.Color('#3b2440') },
    },
    vertexShader: /* glsl */ `varying vec3 vDir;
      void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h));
        c = mix(c, top, smoothstep(0.18, 0.7, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), mat);
  sky.renderOrder = -1;
  return sky;
}

/** Carte d'environnement nocturne pour les reflets (peinture, vitres). */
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
  // Ciel nocturne bleuté et halo de la ville.
  panel('#1c2440', 1.0, 0, 30, 0.01, 80, 80);
  panel('#2a3352', 0.9, 0, -6, 0.01, 40, 40);
  // Bandes lumineuses en hauteur : reflets allongés sur la peinture.
  panel('#dfe8ff', 3.2, 0, 10, 3, 18, 0.5);
  panel('#dfe8ff', 2.4, 0, 10, -5, 18, 0.4);
  // Néons et lampadaires à l'horizon.
  panel('#ff3d7f', 2.6, 12, 2.5, 5, 6, 1.6);
  panel('#38e8ff', 2.4, -11, 3, -6, 7, 1.6);
  panel('#9d6bff', 1.8, 5, 2, -12, 6, 2.5);
  panel('#ffb15c', 2.2, -6, 4, 10, 4, 2);
  panel('#ffb15c', 2.2, 9, 4, -9, 4, 2);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0.04).texture;
  pmrem.dispose();
  return tex;
}
