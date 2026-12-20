// Atelier (garage) : une pièce fermée, construite à l'écart de la ville, où la
// voiture tourne sur un plateau. Béton ciré, rideau métallique, servantes
// d'atelier, piles de pneus, néons et enseigne fictive. Textures peintes en canvas.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Position de l'atelier (sous la ville, hors de vue). */
export const GARAGE_ORIGIN = new THREE.Vector3(0, -300, 0);

const W = 22, D = 20, H = 7;

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function noise(g: CanvasRenderingContext2D, w: number, h: number, n: number, alpha: number, light = false): void {
  // Grain déterministe (pas de Math.random : même rendu à chaque visite).
  let s = 1234567;
  const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let i = 0; i < n; i++) {
    const v = light ? 255 : 0;
    g.fillStyle = `rgba(${v},${v},${v},${r() * alpha})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
}

function floorTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 1024, (g) => {
    g.fillStyle = '#3a3c44';
    g.fillRect(0, 0, 1024, 1024);
    noise(g, 1024, 1024, 9000, 0.18);
    noise(g, 1024, 1024, 4000, 0.06, true);
    // Joints de dalles.
    g.strokeStyle = 'rgba(0,0,0,0.45)';
    g.lineWidth = 3;
    for (let k = 0; k <= 1024; k += 256) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke();
      g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke();
    }
    // Taches d'huile.
    for (const [x, y, r] of [[300, 700, 50], [760, 260, 36], [820, 820, 28]]) {
      const grd = g.createRadialGradient(x, y, 2, x, y, r);
      grd.addColorStop(0, 'rgba(10,10,14,0.55)');
      grd.addColorStop(1, 'rgba(10,10,14,0)');
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Bande de sécurité jaune et noire autour du plateau.
    g.save();
    g.translate(512, 512);
    g.lineWidth = 26;
    for (let a = 0; a < 48; a++) {
      g.strokeStyle = a % 2 ? '#d9b21c' : '#141414';
      g.beginPath();
      g.arc(0, 0, 230, (a / 48) * Math.PI * 2, ((a + 1) / 48) * Math.PI * 2);
      g.stroke();
    }
    g.restore();
  });
}

function wallTexture(): THREE.CanvasTexture {
  const t = canvasTex(512, 256, (g) => {
    // Bardage métallique ondulé, soubassement en béton.
    for (let x = 0; x < 512; x += 16) {
      const grd = g.createLinearGradient(x, 0, x + 16, 0);
      grd.addColorStop(0, '#3b4150');
      grd.addColorStop(0.5, '#575e70');
      grd.addColorStop(1, '#353a47');
      g.fillStyle = grd;
      g.fillRect(x, 0, 16, 190);
    }
    g.fillStyle = '#2b2c31';
    g.fillRect(0, 190, 512, 66);
    g.fillStyle = '#d9b21c';
    g.fillRect(0, 186, 512, 6);
    noise(g, 512, 256, 2500, 0.15);
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function doorTexture(): THREE.CanvasTexture {
  return canvasTex(256, 256, (g) => {
    for (let y = 0; y < 256; y += 10) {
      g.fillStyle = y % 20 ? '#6c707a' : '#5a5e68';
      g.fillRect(0, y, 256, 10);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(0, y + 8, 256, 2);
    }
    noise(g, 256, 256, 1500, 0.2);
  });
}

function signTexture(): THREE.CanvasTexture {
  return canvasTex(1024, 256, (g) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, 1024, 256);
    g.font = 'italic 900 120px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#ff3d7f';
    g.shadowBlur = 24;
    g.fillStyle = '#ff7aa8';
    g.fillText('CORE', 360, 120);
    g.shadowColor = '#38e8ff';
    g.fillStyle = '#9ff2ff';
    g.fillText('GROUND', 690, 120);
    g.shadowBlur = 0;
    g.font = '800 34px system-ui, sans-serif';
    g.fillStyle = '#ffcc33';
    g.fillText('ATELIER · PRÉPARATION · PEINTURE', 512, 214);
  });
}

function chestTexture(): THREE.CanvasTexture {
  return canvasTex(128, 128, (g) => {
    g.fillStyle = '#b3121f';
    g.fillRect(0, 0, 128, 128);
    for (let y = 8; y < 128; y += 24) {
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(4, y + 18, 120, 3);
      g.fillStyle = '#d8d8dc';
      g.fillRect(44, y + 8, 40, 4);
    }
  });
}

export class GarageRoom {
  readonly group = new THREE.Group();
  /** Plateau tournant : la voiture y est posée. */
  readonly turntable = new THREE.Group();
  private readonly ring: THREE.MeshBasicMaterial;

  constructor() {
    const g = this.group;
    g.position.copy(GARAGE_ORIGIN);
    g.visible = false;

    // Sol en béton ciré (reflets doux de l'environnement).
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.32, metalness: 0.05, envMapIntensity: 0.8 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    g.add(floor);

    // Murs.
    const wt = wallTexture();
    const wallMat = (rep: number) => {
      const t = wt.clone();
      t.repeat.set(rep, 1);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0.35 });
    };
    const walls: [number, number, number, number, number][] = [
      // x, z, rotation, largeur, répétition
      [0, -D / 2, 0, W, 5],
      [0, D / 2, Math.PI, W, 5],
      [-W / 2, 0, Math.PI / 2, D, 4],
      [W / 2, 0, -Math.PI / 2, D, 4],
    ];
    for (const [x, z, r, w, rep] of walls) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, H), wallMat(rep));
      m.position.set(x, H / 2, z);
      m.rotation.y = r;
      m.receiveShadow = true;
      g.add(m);
    }
    // Plafond sombre avec dalles lumineuses.
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: '#15161c', roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = H;
    g.add(ceil);
    const panelMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.2, 2.4) });
    for (const x of [-4.5, 0, 4.5]) {
      for (const z of [-3.5, 3.5]) {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), panelMat);
        p.rotation.x = Math.PI / 2;
        p.position.set(x, H - 0.02, z);
        g.add(p);
      }
    }

    // Rideau métallique (mur avant, du côté de la ville).
    const door = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.6), new THREE.MeshStandardMaterial({ map: doorTexture(), roughness: 0.5, metalness: 0.6 }));
    door.position.set(0, 2.3, D / 2 - 0.02);
    door.rotation.y = Math.PI;
    g.add(door);

    // Enseigne au néon (mur du fond).
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 2),
      new THREE.MeshBasicMaterial({ map: signTexture(), color: new THREE.Color(1.6, 1.6, 1.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    sign.position.set(0, 4.6, -D / 2 + 0.05);
    g.add(sign);

    // Néons le long des murs.
    const neon = (color: THREE.Color, len: number, x: number, z: number, rot: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.06, 0.06), new THREE.MeshBasicMaterial({ color }));
      m.position.set(x, H - 0.5, z);
      m.rotation.y = rot;
      g.add(m);
    };
    const pink = new THREE.Color(4, 0.6, 1.6), cyan = new THREE.Color(0.5, 3, 4);
    neon(pink, W - 1, 0, -D / 2 + 0.1, 0);
    neon(cyan, D - 1, -W / 2 + 0.1, 0, Math.PI / 2);
    neon(cyan, D - 1, W / 2 - 0.1, 0, Math.PI / 2);

    // Plateau tournant.
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.4, 0.14, 64),
      new THREE.MeshStandardMaterial({ color: '#202229', roughness: 0.35, metalness: 0.8 }),
    );
    base.position.y = 0.07;
    base.receiveShadow = true;
    this.turntable.add(base);
    // Stries du plateau.
    const groove = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.25, 64),
      new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.6 }),
    );
    groove.rotation.x = -Math.PI / 2;
    groove.position.y = 0.142;
    this.turntable.add(groove);
    this.turntable.position.y = 0;
    g.add(this.turntable);
    this.ring = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 2.6, 3.4) });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.36, 0.02, 8, 96), this.ring);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.1;
    g.add(ring);

    // Servantes d'atelier.
    const chestMat = new THREE.MeshStandardMaterial({ map: chestTexture(), roughness: 0.4, metalness: 0.5 });
    for (const [x, z, r] of [[-8.5, -8.2, 0], [-6.6, -8.2, 0], [9.6, -4, -Math.PI / 2]] as const) {
      const c = new THREE.Mesh(new RoundedBoxGeometry(1.7, 1.1, 0.7, 2, 0.04), chestMat);
      c.position.set(x, 0.55, z);
      c.rotation.y = r;
      c.castShadow = true;
      g.add(c);
    }
    // Établi.
    const bench = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.12, 0.9, 2, 0.03), new THREE.MeshStandardMaterial({ color: '#6b4a2a', roughness: 0.7 }));
    bench.position.set(6, 0.95, -9.4);
    g.add(bench);
    const legMat = new THREE.MeshStandardMaterial({ color: '#2a2c33', metalness: 0.7, roughness: 0.4 });
    for (const x of [4.4, 7.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.8), legMat);
      leg.position.set(x, 0.47, -9.4);
      g.add(leg);
    }
    // Piles de pneus.
    const tireGeo = new THREE.TorusGeometry(0.34, 0.14, 10, 24);
    tireGeo.rotateX(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.9 });
    for (const [x, z, n] of [[-9.6, 2, 4], [-9.6, 3.2, 3], [-8.4, 2.6, 2], [9.4, 5.5, 4]] as const) {
      for (let k = 0; k < n; k++) {
        const t = new THREE.Mesh(tireGeo, tireMat);
        t.position.set(x, 0.14 + k * 0.28, z);
        t.castShadow = true;
        g.add(t);
      }
    }
    // Pont élévateur (deux colonnes jaunes) dans un coin.
    const liftMat = new THREE.MeshStandardMaterial({ color: '#d9b21c', roughness: 0.5, metalness: 0.4 });
    for (const x of [-7.8, -4.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4, 0.3), liftMat);
      col.position.set(x, 2, 6.8);
      col.castShadow = true;
      g.add(col);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.25, 0.3), liftMat);
    beam.position.set(-6.2, 4, 6.8);
    g.add(beam);
  }

  /** Point visé par la caméra (centre de la voiture), en coordonnées monde. */
  focus(target: THREE.Vector3): THREE.Vector3 {
    return target.copy(GARAGE_ORIGIN).add(new THREE.Vector3(0, 0.75, 0));
  }

  update(time: number): void {
    const p = 0.85 + Math.sin(time * 3) * 0.15;
    this.ring.color.setRGB(0.25 * p, 1.0 * p, 1.3 * p);
  }
}
