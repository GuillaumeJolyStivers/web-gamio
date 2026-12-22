// Repères des épreuves : colonnes lumineuses en ville (une par épreuve), portique
// de départ et d'arrivée, bornes de passage le long du tracé.

import * as THREE from 'three';
import { EVENTS, LINE_OFFSET, raceLength, type EventDef } from '../sim/events';
import type { Route } from '../sim/route';
import type { Simulation } from '../sim/simulation';

export const KIND_COLORS: Record<string, string> = { circuit: '#ff3d7f', sprint: '#ffaa33', drift: '#38e8ff' };

function columnTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d')!;
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  grd.addColorStop(0.92, 'rgba(255,255,255,0.4)');
  grd.addColorStop(1, 'rgba(255,255,255,0.75)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 128);
  return new THREE.CanvasTexture(c);
}

function bannerTexture(text: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const g = c.getContext('2d')!;
  // Damier aux deux bouts, texte au centre.
  g.fillStyle = '#0c0c14';
  g.fillRect(0, 0, 512, 96);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if ((x + y) % 2) continue;
      g.fillStyle = '#f4f4f8';
      g.fillRect(x * 24, y * 24, 24, 24);
      g.fillRect(512 - 96 + x * 24, y * 24, 24, 24);
    }
  }
  g.fillStyle = color;
  let size = 58;
  g.font = `900 ${size}px system-ui, sans-serif`;
  while (g.measureText(text).width > 300 && size > 20) {
    size -= 2;
    g.font = `900 ${size}px system-ui, sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class EventMarkers {
  readonly group = new THREE.Group();
  private readonly beacons = new THREE.Group();
  private readonly course = new THREE.Group();
  private readonly beaconMats: THREE.MeshBasicMaterial[] = [];
  /** Position et couleur de chaque balise (même ordre que EVENTS). */
  readonly starts: { def: EventDef; x: number; z: number; y: number; heading: number }[] = [];

  constructor(private readonly sim: Simulation) {
    this.group.add(this.beacons, this.course);
    const tex = columnTexture();
    const colGeo = new THREE.CylinderGeometry(2.6, 2.6, 60, 20, 1, true);
    colGeo.translate(0, 30, 0);
    const ringGeo = new THREE.RingGeometry(3.4, 4.2, 32);
    ringGeo.rotateX(-Math.PI / 2);
    for (const def of EVENTS) {
      const st = sim.eventStart(def);
      this.starts.push({ def, ...st });
      const color = new THREE.Color(KIND_COLORS[def.kind]);
      const mat = new THREE.MeshBasicMaterial({
        color: color.clone().multiplyScalar(0.55), map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      });
      this.beaconMats.push(mat);
      const col = new THREE.Mesh(colGeo, mat);
      col.position.set(st.x, st.y, st.z);
      col.rotation.y = Math.PI; // texture verticale : le bas est le plus lumineux
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: color.clone().multiplyScalar(2), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      ring.position.set(st.x, st.y + 0.06, st.z);
      this.beacons.add(col, ring);
    }
  }

  private sideY(route: Route, i: number, lat: number): number {
    return this.sim.sideY(route, i, lat);
  }

  /** Balises visibles en balade libre seulement. */
  setRoam(visible: boolean): void {
    this.beacons.visible = visible;
  }

  /** Construit (ou retire) le portique et les bornes d'une épreuve. */
  setCourse(def: EventDef | null, route: Route | null): void {
    this.course.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        const m = o.material as THREE.MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
      }
    });
    this.course.clear();
    if (!def || !route) return;
    const color = KIND_COLORS[def.kind];
    const at = (s: number) => {
      const L = route.length;
      const ss = route.loop ? ((s % L) + L) % L : Math.max(0, Math.min(route.s[route.s.length - 1], s));
      let i = 0;
      while (i < route.s.length - 1 && route.s[i + 1] < ss) i++;
      return i;
    };
    const arch = (s: number, text: string) => {
      const i = at(s);
      const tx = route.tx[i], tz = route.tz[i], hw = route.hw[i] + 1.2;
      const x = route.x[i], z = route.z[i], y = route.y[i];
      const pillarMat = new THREE.MeshStandardMaterial({ color: '#1a1a24', roughness: 0.5, metalness: 0.5, emissive: color, emissiveIntensity: 0.6 });
      for (const side of [-1, 1]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 7.4, 0.7), pillarMat);
        p.position.set(x - tz * hw * side, this.sideY(route, i, hw * side) + 3.7, z + tx * hw * side);
        this.course.add(p);
      }
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(hw * 2 + 0.7, 1.8),
        new THREE.MeshStandardMaterial({ map: bannerTexture(text, color), emissive: '#ffffff', emissiveMap: null, emissiveIntensity: 0.0, side: THREE.DoubleSide, roughness: 0.6 }),
      );
      const bm = banner.material as THREE.MeshStandardMaterial;
      bm.emissiveMap = bm.map;
      bm.emissiveIntensity = 1.4;
      banner.position.set(x, y + 6.6, z);
      banner.rotation.y = Math.atan2(tx, tz) + Math.PI;
      this.course.add(banner);
    };
    const total = raceLength(def, route);
    if (route.loop) arch(LINE_OFFSET, 'DÉPART · ARRIVÉE');
    else {
      arch(LINE_OFFSET, 'DÉPART');
      arch(LINE_OFFSET + total, 'ARRIVÉE');
    }
    // Bornes de passage tous les 150 m.
    const geo = new THREE.CylinderGeometry(0.22, 0.22, 2.6, 8);
    geo.translate(0, 1.3, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: 2.4 });
    const span = route.loop ? route.length : total;
    const count = Math.floor(span / 150);
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, count * 2));
    const m = new THREE.Matrix4();
    let k = 0;
    for (let c = 1; c <= count; c++) {
      const i = at(LINE_OFFSET + c * 150);
      const hw = route.hw[i] + 0.9;
      for (const side of [-1, 1]) {
        m.makeTranslation(route.x[i] - route.tz[i] * hw * side, this.sideY(route, i, hw * side), route.z[i] + route.tx[i] * hw * side);
        mesh.setMatrixAt(k++, m);
      }
    }
    mesh.count = k;
    this.course.add(mesh);
  }

  private day = 0;
  /** De jour, les balises sont renforcées pour rester visibles. */
  setDay(day: number): void {
    this.day = day;
  }

  /** Pulsation des balises. */
  update(time: number): void {
    const p = 0.7 + Math.sin(time * 2.4) * 0.2;
    for (const m of this.beaconMats) m.opacity = p * (1 + this.day * 0.9);
  }
}
