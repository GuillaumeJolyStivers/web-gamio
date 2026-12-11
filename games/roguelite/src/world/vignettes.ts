import * as THREE from 'three';

// Vignettes (v2.0) : petites compositions figées qui racontent ce qui s'est passé dans une salle
// (dernier carré barricadé, poste abandonné, message au mur…). Elles sont décrites en données
// avec un kit d'éléments simple, posées contre un mur, sans collision (décor de narration).
// Le catalogue complet par zone arrive à l'étape 5.

export type VItem =
  | { k: 'caisse'; x: number; z: number; ry?: number; s?: [number, number, number]; c?: string }
  | { k: 'fut'; x: number; z: number; c?: string; couche?: boolean; ry?: number }
  | { k: 'corps'; x: number; z: number; ry?: number; c?: string }
  | { k: 'sang'; x: number; z: number; r?: number }
  /** Inscription murale (sur le mur derrière la vignette, z = 0). */
  | { k: 'texte'; x: number; y: number; text: string; c?: string; taille?: number; ry?: number }
  /** Petite lumière d'appoint (lampe de mineur, bougie chimique) : émissive, sans lumière réelle. */
  | { k: 'lueur'; x: number; y: number; z: number; c?: string };

export interface VignetteDef {
  id: string;
  /** Zones où elle peut apparaître. */
  zones: ('station' | 'colonie' | 'ruche' | 'cite')[];
  /** Thèmes de salle préférés (identifiants de data/themes), vide = partout. */
  themes?: string[];
  items: VItem[];
}

/** Repère local : x le long du mur, z vers l'intérieur de la salle (le mur est en z = 0). */
export function buildVignette(def: VignetteDef, track: <T extends { dispose(): void }>(o: T) => T): THREE.Group {
  const g = new THREE.Group();
  const mats = new Map<string, THREE.Material>();
  const mat = (c: string, rough = 0.8, metal = 0.2) => {
    const key = `${c}:${rough}:${metal}`;
    let m = mats.get(key);
    if (!m) mats.set(key, (m = track(new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal, flatShading: true }))));
    return m;
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(track(geo), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    g.add(mesh);
    return mesh;
  };
  for (const it of def.items) {
    switch (it.k) {
      case 'caisse': {
        const [w, h, d] = it.s ?? [0.9, 0.7, 0.7];
        add(new THREE.BoxGeometry(w, h, d), mat(it.c ?? '#5a4a3a'), it.x, h / 2, it.z, 0, it.ry ?? 0, 0);
        break;
      }
      case 'fut':
        if (it.couche) add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), mat(it.c ?? '#7a3a1c', 0.7, 0.4), it.x, 0.3, it.z, 0, it.ry ?? 0, Math.PI / 2);
        else add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10), mat(it.c ?? '#7a3a1c', 0.7, 0.4), it.x, 0.45, it.z);
        break;
      case 'corps': {
        // silhouette affalée : torse, tête, jambes, en tenue sombre
        const suit = mat(it.c ?? '#2a3040', 0.9, 0.05);
        const body = new THREE.Group();
        body.position.set(it.x, 0, it.z);
        body.rotation.y = it.ry ?? 0;
        g.add(body);
        const part = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0) => {
          const mesh = new THREE.Mesh(track(geo), m);
          mesh.position.set(x, y, z);
          mesh.rotation.x = rx;
          body.add(mesh);
        };
        part(new THREE.BoxGeometry(0.42, 0.5, 0.24), suit, 0, 0.32, 0.12, -0.5);
        part(new THREE.BoxGeometry(0.22, 0.24, 0.22), mat('#6a5446', 0.9, 0), 0, 0.62, 0.0, -0.3);
        for (const s of [-0.11, 0.11]) part(new THREE.BoxGeometry(0.15, 0.14, 0.7), suit, s, 0.08, 0.55);
        break;
      }
      case 'sang': {
        const r = it.r ?? 0.8;
        const geo = new THREE.CircleGeometry(r, 12);
        const m = add(geo, track(new THREE.MeshBasicMaterial({ color: 0x6a0a0a, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), it.x, 0.015, it.z, -Math.PI / 2);
        m.scale.set(1, 0.7 + ((it.x * 13) % 0.3), 1);
        break;
      }
      case 'texte': {
        const size = it.taille ?? 0.5;
        const c = document.createElement('canvas');
        c.width = 512;
        c.height = 128;
        const x2 = c.getContext('2d')!;
        x2.font = 'bold 64px sans-serif';
        x2.textAlign = 'center';
        x2.textBaseline = 'middle';
        x2.fillStyle = it.c ?? '#a01818';
        x2.globalAlpha = 0.9;
        x2.fillText(it.text, 256, 64);
        const tex = track(new THREE.CanvasTexture(c));
        tex.colorSpace = THREE.SRGBColorSpace;
        const w = size * 4;
        add(new THREE.PlaneGeometry(w, size), track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), it.x, it.y, 0.02, 0, it.ry ?? 0, 0);
        break;
      }
      case 'lueur':
        add(new THREE.SphereGeometry(0.07, 8, 6), track(new THREE.MeshBasicMaterial({ color: it.c ?? '#ffd27a' })), it.x, it.y, it.z);
        break;
    }
  }
  return g;
}

/** Catalogue (développement). Le catalogue complet par zone arrive à l'étape 5. */
export const VIGNETTES: VignetteDef[] = [
  {
    id: 'dev:dernier-carre',
    zones: ['station', 'colonie'],
    items: [
      { k: 'caisse', x: -1.2, z: 1.4, ry: 0.2 },
      { k: 'caisse', x: 0, z: 1.6, s: [1.1, 0.9, 0.7] },
      { k: 'fut', x: 1.2, z: 1.3, couche: true, ry: 0.4 },
      { k: 'corps', x: -0.4, z: 0.5, ry: Math.PI },
      { k: 'sang', x: -0.2, z: 0.7, r: 0.9 },
      { k: 'lueur', x: 0.6, y: 0.05, z: 0.6, c: '#ff5a3a' },
      { k: 'texte', x: 0, y: 1.6, text: 'ILS ÉCOUTENT LES CÂBLES', taille: 0.42 },
    ],
  },
];
