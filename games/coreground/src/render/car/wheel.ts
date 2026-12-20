// Roue détaillée : pneu au flanc galbé avec sculptures, jante à branches
// extrudées, fût, écrou central, disque de frein et étrier. Les géométries sont
// partagées entre les quatre roues (et entre les voitures).

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export interface WheelParts {
  /** Tourne avec la roue (axe x). */
  spinning: THREE.Group;
  /** Reste fixe (étrier). */
  fixed: THREE.Group;
}

let shared: {
  tire: THREE.BufferGeometry; rim: THREE.BufferGeometry; barrel: THREE.BufferGeometry;
  hub: THREE.BufferGeometry; disc: THREE.BufferGeometry; caliper: THREE.BufferGeometry;
  tireMat: THREE.Material; rimMat: THREE.Material; barrelMat: THREE.Material;
  discMat: THREE.Material; caliperMat: THREE.Material; hubMat: THREE.Material;
} | null = null;

function tireTexture(): THREE.CanvasTexture {
  // u = tour de roue, v = profil (flanc intérieur -> bande de roulement -> flanc extérieur).
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1b1b1e';
  g.fillRect(0, 0, 512, 128);
  // Bande de roulement au milieu du profil : rainures et pavés.
  g.fillStyle = '#121214';
  g.fillRect(0, 34, 512, 60);
  g.fillStyle = '#0a0a0b';
  for (const y of [48, 63, 78]) g.fillRect(0, y, 512, 3);
  for (let x = 0; x < 512; x += 16) {
    g.fillRect(x, 36, 3, 12);
    g.fillRect(x + 8, 81, 3, 12);
  }
  // Flancs : léger dégradé et liseré.
  for (const [y0, y1] of [[0, 34], [94, 128]]) {
    const grd = g.createLinearGradient(0, y0, 0, y1);
    grd.addColorStop(0, '#242428');
    grd.addColorStop(1, '#18181b');
    g.fillStyle = grd;
    g.fillRect(0, y0, 512, y1 - y0);
  }
  g.fillStyle = 'rgba(255,255,255,0.05)';
  g.fillRect(0, 12, 512, 2);
  g.fillRect(0, 114, 512, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function buildShared(radius: number) {
  const rimR = radius * 0.66;
  // Pneu : profil tourné autour de l'axe (lathe), puis couché sur l'axe x.
  const w = 0.13;
  const prof: THREE.Vector2[] = [
    [rimR, -w * 0.95], [rimR + 0.02, -w * 1.02], [radius - 0.05, -w * 1.06], [radius - 0.015, -w * 0.95],
    [radius, -w * 0.7], [radius, 0], [radius, w * 0.7], [radius - 0.015, w * 0.95],
    [radius - 0.05, w * 1.06], [rimR + 0.02, w * 1.02], [rimR, w * 0.95],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tire = new THREE.LatheGeometry(prof, 40);
  tire.rotateZ(Math.PI / 2);

  // Face de jante : disque avec 5 évidements entre les branches.
  const face = new THREE.Shape();
  face.absarc(0, 0, rimR, 0, Math.PI * 2, false);
  const spokes = 5;
  for (let i = 0; i < spokes; i++) {
    const a0 = (i / spokes) * Math.PI * 2 + 0.2;
    const a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.2;
    const hole = new THREE.Path();
    const rIn = rimR * 0.36, rOut = rimR * 0.86;
    hole.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    hole.lineTo(Math.cos(a0 - 0.08) * rOut, Math.sin(a0 - 0.08) * rOut);
    hole.absarc(0, 0, rOut, a0 - 0.08, a1 + 0.08, false);
    hole.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
    hole.absarc(0, 0, rIn, a1, a0, true);
    face.holes.push(hole);
  }
  const rim = new THREE.ExtrudeGeometry(face, {
    depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2, curveSegments: 24,
  });
  rim.rotateY(Math.PI / 2); // face tournée vers +x
  rim.translate(w * 0.62, 0, 0);

  const barrel = new THREE.CylinderGeometry(rimR, rimR * 0.97, w * 1.9, 28, 1, true);
  barrel.rotateZ(Math.PI / 2);

  const hub = new THREE.CylinderGeometry(rimR * 0.2, rimR * 0.24, 0.05, 12);
  hub.rotateZ(Math.PI / 2);
  hub.translate(w * 0.72, 0, 0);

  const disc = new THREE.CylinderGeometry(rimR * 0.82, rimR * 0.82, 0.024, 28);
  disc.rotateZ(Math.PI / 2);
  disc.translate(-0.01, 0, 0);

  const caliper = new RoundedBoxGeometry(0.06, rimR * 0.62, rimR * 0.34, 2, 0.015);
  caliper.translate(0.03, rimR * 0.52, -rimR * 0.3);

  const tireTex = tireTexture();
  shared = {
    tire, rim, barrel, hub, disc, caliper,
    tireMat: new THREE.MeshStandardMaterial({ map: tireTex, roughness: 0.92, metalness: 0 }),
    rimMat: new THREE.MeshStandardMaterial({ color: 0xe8ebf2, metalness: 0.85, roughness: 0.28, envMapIntensity: 2.2 }),
    barrelMat: new THREE.MeshStandardMaterial({ color: 0x55585f, metalness: 0.9, roughness: 0.4, side: THREE.DoubleSide }),
    discMat: new THREE.MeshStandardMaterial({ color: 0x6d6f75, metalness: 0.85, roughness: 0.35 }),
    caliperMat: new THREE.MeshStandardMaterial({ color: 0xd8222a, metalness: 0.2, roughness: 0.45 }),
    hubMat: new THREE.MeshStandardMaterial({ color: 0x24262b, metalness: 0.8, roughness: 0.3 }),
  };
  return shared;
}

/**
 * Crée une roue. side = +1 ou -1 : la face de la jante regarde vers l'extérieur.
 */
const rimMats = new Map<string, THREE.Material>();

/** Matériau de jante pour une couleur donnée (partagé entre les voitures). */
function rimMaterial(color: string): THREE.Material {
  let m = rimMats.get(color);
  if (!m) {
    const c = new THREE.Color(color);
    const dark = c.r + c.g + c.b < 0.5;
    m = new THREE.MeshStandardMaterial({ color: c, metalness: dark ? 0.5 : 0.85, roughness: dark ? 0.35 : 0.25, envMapIntensity: 2 });
    rimMats.set(color, m);
  }
  return m;
}

export function createWheel(radius: number, side: number, rimColor?: string): WheelParts {
  const s = shared ?? buildShared(radius);
  const spinning = new THREE.Group();
  const mount = new THREE.Group();
  if (side < 0) mount.rotation.y = Math.PI;
  const tire = new THREE.Mesh(s.tire, s.tireMat);
  tire.castShadow = true;
  mount.add(
    tire,
    new THREE.Mesh(s.rim, rimColor ? rimMaterial(rimColor) : s.rimMat),
    new THREE.Mesh(s.barrel, s.barrelMat),
    new THREE.Mesh(s.hub, s.hubMat),
    new THREE.Mesh(s.disc, s.discMat),
  );
  spinning.add(mount);

  const fixed = new THREE.Group();
  const caliper = new THREE.Mesh(s.caliper, s.caliperMat);
  if (side < 0) fixed.rotation.y = Math.PI;
  fixed.add(caliper);
  return { spinning, fixed };
}
