import * as THREE from 'three';
import type { DoorFace } from './levelgen';

// Portes murales des zones à ciel ouvert (colonie, cité) : on quitte l'étage en passant une
// porte au lieu de descendre en ascenseur, et on arrive par une autre, dos à elle.
// Repère local : la porte est dans le plan z = 0, la salle du côté +z.

export interface Gate {
  group: THREE.Group;
  /** Battants : ouverture de 0 (fermé) à 1 (ouvert). */
  setOpen(k: number): void;
  /** Voyant d'état (couleur pilotée par le jeu : vert ouvert, rouge verrouillé). */
  status: THREE.Mesh;
  /** Lueur du passage (opacité pilotée par le jeu). */
  glow: THREE.Mesh;
}

export function buildGate(style: string, face: DoorFace, track: <T extends { dispose(): void }>(o: T) => T, color: number): Gate {
  const group = new THREE.Group();
  group.position.set(face.x, 0, face.z);
  group.rotation.y = Math.atan2(-face.nx, -face.nz);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    const m = new THREE.Mesh(track(geo), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const statusMat = track(new THREE.MeshBasicMaterial({ color }));
  const glowMat = track(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  // fond du passage : un couloir sombre qui s'enfonce (dégradé vers une lueur lointaine)
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 64, 0, 0);
  grad.addColorStop(0, '#000000');
  grad.addColorStop(0.7, '#05070a');
  grad.addColorStop(1, '#141820');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 64);
  const backTex = track(new THREE.CanvasTexture(c));
  const backMat = track(new THREE.MeshBasicMaterial({ map: backTex, fog: false }));

  if (style === 'cite') {
    // porte monumentale bâtisseuse : piédroits, arc, deux vantaux de pierre gravés, clé de cristal
    const W = 3.4;
    const H = 4.8;
    const stone = track(new THREE.MeshStandardMaterial({ color: 0x8a8272, roughness: 0.9, flatShading: true }));
    const dark = track(new THREE.MeshStandardMaterial({ color: 0x4c4a46, roughness: 0.8, flatShading: true }));
    const gold = track(new THREE.MeshStandardMaterial({ color: 0xb8975a, roughness: 0.5, metalness: 0.5, flatShading: true }));
    add(new THREE.PlaneGeometry(W, H + 1.6), backMat, 0, (H + 1.6) / 2, 0.03);
    for (const s of [-1, 1]) {
      add(new THREE.BoxGeometry(0.9, H + 0.4, 0.9), stone, s * (W / 2 + 0.45), (H + 0.4) / 2, 0.3);
      add(new THREE.BoxGeometry(1.1, 0.4, 1.1), stone, s * (W / 2 + 0.45), 0.2, 0.3);
      add(new THREE.BoxGeometry(0.92, 0.08, 0.92), gold, s * (W / 2 + 0.45), H - 0.2, 0.3);
    }
    const arch = add(new THREE.TorusGeometry(W / 2 + 0.45, 0.45, 4, 12, Math.PI), stone, 0, H + 0.2, 0.3);
    arch.scale.set(1, 0.7, 1);
    add(new THREE.BoxGeometry(W + 2.7, 0.5, 1.0), stone, 0, H + 1.6, 0.3);
    const key = add(new THREE.OctahedronGeometry(0.32, 0), statusMat, 0, H + 1.25, 0.8);
    key.scale.set(0.8, 1.4, 0.8);
    add(new THREE.TorusGeometry(0.42, 0.05, 4, 12), gold, 0, H + 1.25, 0.78);
    // vantaux pivotant vers l'intérieur du mur, depuis les piédroits
    const leaves: THREE.Group[] = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * (W / 2), 0, 0.2);
      group.add(pivot);
      const lw = W / 2;
      add(new THREE.BoxGeometry(lw, H, 0.22), stone, -s * lw / 2, H / 2, 0, pivot);
      for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(lw * 0.7, 0.05, 0.05), gold, -s * lw / 2, 0.8 + k * 1.0, 0.13, pivot);
      add(new THREE.BoxGeometry(0.08, H * 0.8, 0.06), dark, -s * (lw - 0.1), H / 2, 0.13, pivot);
      leaves.push(pivot);
    }
    const glow = add(new THREE.PlaneGeometry(0.12, H), glowMat, 0, H / 2, 0.36);
    return {
      group,
      status: key,
      glow,
      setOpen(k: number) {
        leaves.forEach((p, i) => (p.rotation.y = (i ? 1 : -1) * k * 1.35));
        glow.visible = k < 0.05;
      },
    };
  }

  // colonie : sas blindé à vantaux coulissants, cadre à bandes de danger, voyant au-dessus
  const W = 3.0;
  const H = 3.6;
  const steel = track(new THREE.MeshStandardMaterial({ color: 0x3a3230, roughness: 0.6, metalness: 0.5, flatShading: true }));
  const rust = track(new THREE.MeshStandardMaterial({ color: 0xa8582e, roughness: 0.7, metalness: 0.35, flatShading: true }));
  const yellow = track(new THREE.MeshStandardMaterial({ color: 0xd8a414, roughness: 0.6, metalness: 0.2 }));
  add(new THREE.PlaneGeometry(W, H), backMat, 0, H / 2, 0.03);
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.5, H + 0.6, 0.7), steel, s * (W / 2 + 0.25), (H + 0.6) / 2, 0.25);
    for (let k = 0; k < 5; k++) add(new THREE.BoxGeometry(0.52, 0.16, 0.72), k % 2 ? steel : yellow, s * (W / 2 + 0.25), 0.3 + k * 0.32, 0.25);
  }
  add(new THREE.BoxGeometry(W + 1.0, 0.6, 0.8), steel, 0, H + 0.3, 0.25);
  add(new THREE.BoxGeometry(W * 0.6, 0.12, 0.82), yellow, 0, H + 0.12, 0.25);
  const status = add(new THREE.SphereGeometry(0.16, 8, 6), statusMat, 0, H + 0.36, 0.7);
  const leaves: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const slide = new THREE.Group();
    group.add(slide);
    const lw = W / 2;
    add(new THREE.BoxGeometry(lw, H, 0.2), rust, s * lw / 2, H / 2, 0.15, slide);
    for (let k = 0; k < 4; k++) add(new THREE.BoxGeometry(lw - 0.2, 0.1, 0.06), steel, s * lw / 2, 0.6 + k * 0.85, 0.27, slide);
    add(new THREE.BoxGeometry(0.06, H - 0.4, 0.08), yellow, s * 0.06, H / 2, 0.27, slide);
    leaves.push(slide);
  }
  const glow = add(new THREE.PlaneGeometry(0.1, H), glowMat, 0, H / 2, 0.32);
  return {
    group,
    status,
    glow,
    setOpen(k: number) {
      leaves.forEach((sl, i) => (sl.position.x = (i ? 1 : -1) * k * (W / 2 - 0.05)));
      glow.visible = k < 0.05;
    },
  };
}
