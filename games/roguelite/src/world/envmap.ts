import * as THREE from 'three';
import type { ZoneDef } from '../data/zones';

// Carte d'environnement procédurale par zone : une pièce sombre aux couleurs de la zone,
// avec des panneaux lumineux (plafonniers) et des bandeaux de néon. Filtrée une fois en
// PMREM, elle donne aux métaux et aux surfaces lisses des reflets cohérents avec le décor,
// sans coût par image.

const cache = new Map<string, THREE.Texture>();

export function zoneEnvironment(renderer: THREE.WebGLRenderer, zone: ZoneDef): THREE.Texture {
  const hit = cache.get(zone.id);
  if (hit) return hit;
  const scene = new THREE.Scene();
  const disposables: { dispose(): void }[] = [];
  const add = (geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, k: number, x: number, y: number, z: number, side: THREE.Side = THREE.FrontSide) => {
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side });
    disposables.push(geo, mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  // pièce : murs à la teinte de la zone, sol plus sombre, plafond (ou ciel) selon la zone
  add(new THREE.BoxGeometry(20, 8, 20), new THREE.Color(zone.wall).lerp(new THREE.Color(zone.ambient), 0.5), 0.9, 0, 2, 0, THREE.BackSide);
  const floor = add(new THREE.PlaneGeometry(20, 20), zone.floor, 0.6, 0, -1.9, 0);
  floor.rotation.x = -Math.PI / 2;
  if (!zone.ceiling) {
    const sky = add(new THREE.PlaneGeometry(20, 20), zone.sky, 2.2, 0, 5.9, 0);
    sky.rotation.x = Math.PI / 2;
  }
  // plafonniers (ou lampadaires) : les reflets nets des surfaces lisses
  for (const [x, z] of [[-4, -4], [4, -4], [-4, 4], [4, 4], [0, 0]]) {
    const p = add(new THREE.PlaneGeometry(2.4, 0.8), zone.lamp, 5, x, 5.8, z);
    p.rotation.x = Math.PI / 2;
  }
  // bandeaux de néon à hauteur de genou et à mi-hauteur, alternés entre les deux néons
  const walls: [number, number, number][] = [[0, -9.9, 0], [0, 9.9, Math.PI], [-9.9, 0, Math.PI / 2], [9.9, 0, -Math.PI / 2]];
  walls.forEach(([x, z, ry], k) => {
    for (const [y, col, h] of [[-1.4, k % 2 ? zone.neon2 : zone.neon, 0.15], [2.6, zone.neon, 0.08]] as const) {
      const s = add(new THREE.PlaneGeometry(18, h), col, 4, x, y, z);
      s.rotation.y = ry;
    }
  });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  for (const d of disposables) d.dispose();
  cache.set(zone.id, rt.texture);
  return rt.texture;
}

/** Intensité des reflets par zone (la station est la plus métallique). */
export const ENV_INTENSITY: Record<ZoneDef['style'], number> = { station: 0.55, colonie: 0.35, ruche: 0.3, cite: 0.4, puits: 0.45 };
