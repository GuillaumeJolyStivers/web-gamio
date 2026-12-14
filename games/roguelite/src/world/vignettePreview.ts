import * as THREE from 'three';
import { buildVignette, VIGNETTES } from './vignettes';

/**
 * Banc de capture des vignettes (outil de développement, non importé par le jeu) :
 * la vignette devant un pan de mur et un bout de sol, comme en jeu (mur en z = 0, salle en +z).
 */
export function previewVignette(id: string, wall = '#3a3f4a', floor = '#2a2d33') {
  const def = VIGNETTES.find(v => v.id === id);
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 0.4), new THREE.MeshStandardMaterial({ color: wall, roughness: 0.9 }));
  w.position.set(0, 2, -0.2);
  g.add(w);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshStandardMaterial({ color: floor, roughness: 1 }));
  f.rotation.x = -Math.PI / 2;
  f.position.set(0, 0.001, 1.5);
  g.add(f);
  if (def) g.add(buildVignette(def, o => o));
  return g;
}
