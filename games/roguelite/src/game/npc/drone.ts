import * as THREE from 'three';
import { block, prism, charMaterial, decalTexture, PartKit } from '../lowpoly';
import { ps1 } from '../../core/retro';
import type { NpcModel } from './types';

// Drone d'Intendance (INT-07) : « un drone d'intendance au vestiaire et au hangar, qui parle en
// procédures ». Corps flottant à coque blanche clinique et marquages ambre de la Corporation,
// écran-visage à pictogrammes (canvas 64×32 redessiné à ~8 Hz), anneau stabilisateur à tuyères
// cyan, antenne et deux bras manipulateurs à trois segments et pince à deux doigts, repliables.
// Racine au sol (y = 0) ; le corps flotte vers y ≈ 1,6 ; regard (écran) vers +z.

export type DroneIcon = 'veille' | 'ok' | 'alerte' | 'parle';

const FLOAT_Y = 1.6;
const HULL_Y = 0.05; // centre de la coque, par rapport au groupe flottant
const LOOK_RANGE = 6;
const REDRAW = 1 / 8;

const AMBER = '#ffb347';
const CYAN = '#7df9ff';
const VOICE = '#7dffc4';

// poses des bras : [épaule avant/arrière, écart latéral, coude, poignet, pince (0 fermée … 1 ouverte)]
type Pose = [number, number, number, number, number];
const POSES: Record<string, Pose> = {
  replie: [0.1, 0.1, -2.35, -0.3, 0.05],
  repos: [-0.2, 0.2, -0.9, 0.2, 0.5],
  pret: [-0.9, 0.25, -1.1, 0, 0.85],
  ajuste: [-1.2, 0.1, -1.45, 0, 0.5],
  pointe: [-1.5, 0.2, -0.2, 0, 0.1],
  accueil: [-0.7, 0.9, -0.7, 0, 1],
};
const SEQ_IDLE: string[][] = [
  ['replie', 'repos', 'pret', 'ajuste', 'ajuste', 'repos', 'replie', 'replie'],
  ['repos', 'replie', 'replie', 'pret', 'ajuste', 'pointe', 'repos', 'replie'],
];
const SEQ_TALK: string[][] = [
  ['pret', 'pointe', 'accueil', 'repos', 'pret', 'ajuste'],
  ['repos', 'pret', 'pointe', 'pret', 'accueil', 'ajuste'],
];

interface ArmRig {
  side: number;
  shoulder: THREE.Group;
  elbow: THREE.Group;
  wrist: THREE.Group;
  fingers: [THREE.Group, THREE.Group];
  cur: Pose;
  off: number;
}

export function buildDrone(): NpcModel & { setIcon(icon: DroneIcon): void } {
  const root = new THREE.Group();
  const kit = new PartKit();
  const mats: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const extraGeos: THREE.BufferGeometry[] = [];
  const reg = <T extends THREE.Material>(m: T) => (mats.push(m), m);

  const white = reg(charMaterial('plate', '#f1f4f8'));
  const amber = reg(charMaterial('plate', AMBER));
  const dark = reg(charMaterial('rubber', '#3b414b'));
  const cyan = reg(charMaterial('glow', CYAN));
  const tipMat = reg(charMaterial('glow', AMBER)) as THREE.MeshBasicMaterial;
  const plumeMat = reg(
    ps1(new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false })),
  ) as THREE.MeshBasicMaterial;

  // ---------------------------------------------------------------- squelette
  const float = new THREE.Group();
  float.position.y = FLOAT_Y;
  root.add(float);
  const hull = new THREE.Group(); // « tête » : coque + écran, s'oriente vers l'opérateur
  hull.position.y = HULL_Y;
  hull.rotation.order = 'YXZ';
  float.add(hull);
  const antenna = new THREE.Group();
  antenna.position.set(-0.1, 0.2, -0.06);
  hull.add(antenna);
  const ring = new THREE.Group();
  ring.position.y = -0.2;
  float.add(ring);

  // ---------------------------------------------------------------- coque
  kit.add(hull, white, block(0.5, 0.4, 0.44, { wt: 0.4, dt: 0.36, c: 0.05 }), 0, 0, 0, 0, 0, 0, 0.1);
  // coiffe ambre, bandeau avant, bloc de ventilation arrière
  kit.add(hull, amber, block(0.34, 0.03, 0.3, { wt: 0.3, dt: 0.26, c: 0.01 }), 0, 0.2, 0, 0, 0, 0, 0.12);
  kit.add(hull, amber, block(0.3, 0.03, 0.05, { c: 0.008 }), 0, -0.175, 0.215, 0.1, 0, 0, 0.12);
  kit.add(hull, dark, block(0.3, 0.2, 0.05, { c: 0.01 }), 0, 0.0, -0.2, 0, 0, 0, 0.1);
  // cadre de l'écran-visage
  kit.add(hull, dark, block(0.4, 0.22, 0.06, { c: 0.018 }), 0, -0.01, 0.2, 0, 0, 0, 0.05);
  // disque cyan sous la coque
  kit.add(hull, dark, prism(0.13, 0.13, 0.02, 8), 0, -0.205, 0, 0, 0, 0, 0);
  kit.add(hull, cyan, prism(0.1, 0.1, 0.012, 8), 0, -0.218, 0, 0, 0, 0, 0);
  // antenne
  kit.add(antenna, dark, prism(0.008, 0.012, 0.2, 5), 0, 0.1, 0, 0, 0, 0, 0);
  kit.add(antenna, dark, prism(0.03, 0.035, 0.02, 6), 0, 0.005, 0, 0, 0, 0, 0);
  kit.add(antenna, tipMat, prism(0.02, 0.02, 0.03, 6), 0, 0.215, 0, 0, 0, 0, 0);

  // ---------------------------------------------------------------- anneau stabilisateur
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    kit.add(ring, i % 2 ? amber : white, block(0.27, 0.07, 0.07, { c: 0.016 }), Math.sin(a) * 0.36, 0, Math.cos(a) * 0.36, 0, a, 0, 0.12);
  }
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const x = Math.sin(a) * 0.36;
    const z = Math.cos(a) * 0.36;
    kit.add(ring, dark, prism(0.032, 0.05, 0.08, 8), x, -0.075, z, 0, 0, 0, 0.05);
    kit.add(ring, cyan, prism(0.034, 0.034, 0.01, 8), x, -0.118, z, 0, 0, 0, 0);
    kit.add(ring, plumeMat, prism(0.03, 0.058, 0.2, 8), x, -0.22, z, 0, 0, 0, 0);
  }

  // ---------------------------------------------------------------- bras manipulateurs
  const arms: ArmRig[] = [];
  for (const side of [1, -1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.265, 0.02 + HULL_Y, 0);
    float.add(shoulder);
    const elbow = new THREE.Group();
    elbow.position.y = -0.19;
    shoulder.add(elbow);
    const wrist = new THREE.Group();
    wrist.position.y = -0.17;
    elbow.add(wrist);
    // épaule : rotule + bras
    kit.add(shoulder, dark, prism(0.042, 0.042, 0.08, 8), 0, 0, 0, 0, 0, Math.PI / 2, 0.05);
    kit.add(shoulder, white, prism(0.024, 0.028, 0.17, 6), 0, -0.1, 0, 0, 0, 0, 0.1);
    // coude : articulation + avant-bras bagué d'ambre
    kit.add(elbow, dark, prism(0.032, 0.032, 0.07, 8), 0, 0, 0, 0, 0, Math.PI / 2, 0.05);
    kit.add(elbow, white, prism(0.02, 0.025, 0.15, 6), 0, -0.09, 0, 0, 0, 0, 0.1);
    kit.add(elbow, amber, prism(0.028, 0.028, 0.025, 6), 0, -0.06, 0, 0, 0, 0, 0.1);
    // poignet + paume
    kit.add(wrist, dark, prism(0.024, 0.024, 0.05, 6), 0, 0, 0, 0, 0, Math.PI / 2, 0.05);
    kit.add(wrist, white, block(0.05, 0.045, 0.036, { c: 0.01 }), 0, -0.035, 0, 0, 0, 0, 0.1);
    // pince à deux doigts
    const fingers: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
    fingers.forEach((f, i) => {
      f.position.set((i ? -1 : 1) * 0.017, -0.058, 0);
      wrist.add(f);
      kit.add(f, dark, block(0.014, 0.075, 0.016, { wt: 0.008, c: 0.004 }), 0, -0.035, 0, 0, 0, 0, 0.05);
    });
    arms.push({ side, shoulder, elbow, wrist, fingers, cur: [...POSES.replie] as Pose, off: side > 0 ? 0 : 1.7 });
  }

  kit.build();

  // ---------------------------------------------------------------- matricule et marquages (décalques)
  const decal = decalTexture((g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = AMBER;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(i * 7, 0);
      g.lineTo(i * 7 + 4, 0);
      g.lineTo(i * 7 + 11, h * 0.45);
      g.lineTo(i * 7 + 7, h * 0.45);
      g.fill();
    }
    g.fillStyle = '#2a2f38';
    g.font = 'bold 12px monospace';
    g.textBaseline = 'top';
    g.fillText('INT-07', 6, 17);
    g.fillStyle = AMBER;
    g.fillRect(40, 6, 22, 3);
    g.fillRect(40, 11, 14, 2);
  });
  textures.push(decal);
  const decalMat = reg(ps1(new THREE.MeshBasicMaterial({ map: decal, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })));
  const decalGeo = new THREE.PlaneGeometry(0.3, 0.15);
  extraGeos.push(decalGeo);
  for (const s of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(s * 0.226, 0.02, -0.02);
    g.rotation.z = s * 0.125;
    const m = new THREE.Mesh(decalGeo, decalMat);
    m.rotation.y = s * Math.PI / 2;
    g.add(m);
    hull.add(g);
  }

  // ---------------------------------------------------------------- écran-visage
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const gx = canvas.getContext('2d')!;
  const screenTex = new THREE.CanvasTexture(canvas);
  screenTex.magFilter = THREE.NearestFilter;
  screenTex.minFilter = THREE.NearestFilter;
  screenTex.generateMipmaps = false;
  screenTex.colorSpace = THREE.SRGBColorSpace;
  textures.push(screenTex);
  const screenMat = reg(ps1(new THREE.MeshBasicMaterial({ map: screenTex })));
  const screenGeo = new THREE.PlaneGeometry(0.34, 0.17);
  extraGeos.push(screenGeo);
  const screen = new THREE.Mesh(screenGeo, screenMat);
  screen.position.set(0, -0.01, 0.233);
  hull.add(screen);

  // plume au sol : lueur cyan sous le drone
  const glowTex = decalTexture((g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 1, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(125,249,255,0.9)');
    r.addColorStop(0.5, 'rgba(125,249,255,0.3)');
    r.addColorStop(1, 'rgba(125,249,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  }, 32, 32);
  textures.push(glowTex);
  const floorMat = reg(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  const floorGeo = new THREE.PlaneGeometry(1.2, 1.2).rotateX(-Math.PI / 2);
  extraGeos.push(floorGeo);
  const floorGlow = new THREE.Mesh(floorGeo, floorMat);
  floorGlow.position.y = 0.02;
  root.add(floorGlow);

  // ---------------------------------------------------------------- état et dessin de l'écran
  let icon: DroneIcon = 'veille';
  let talking = false;
  let dirty = true;
  let lastDraw = -1;

  const px = (x: number, y: number, w: number, h: number) => gx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));

  function draw(t: number) {
    gx.imageSmoothingEnabled = false;
    const alertOn = Math.floor(t * 3) % 2 === 0;
    gx.fillStyle = icon === 'alerte' ? (alertOn ? '#2a0808' : '#150404') : '#03150f';
    gx.fillRect(0, 0, 64, 32);
    // cadre peint
    gx.fillStyle = icon === 'alerte' ? 'rgba(255,60,60,0.35)' : 'rgba(125,255,196,0.25)';
    px(0, 0, 64, 1); px(0, 31, 64, 1); px(0, 0, 1, 32); px(63, 0, 1, 32);
    if (icon === 'veille') {
      const blink = t % 3.7 < 0.25;
      const dx = Math.round(Math.sin(t * 0.7) * 2);
      gx.fillStyle = VOICE;
      const hh = blink ? 1 : 8;
      px(17 + dx, 16 - hh / 2, 8, hh);
      px(39 + dx, 16 - hh / 2, 8, hh);
    } else if (icon === 'ok') {
      gx.fillStyle = VOICE;
      const pts: [number, number][] = [[16, 15], [27, 25], [49, 6]];
      for (let s = 0; s < 2; s++) {
        const [x0, y0] = pts[s];
        const [x1, y1] = pts[s + 1];
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
        for (let i = 0; i <= n; i++) px(x0 + ((x1 - x0) * i) / n - 2, y0 + ((y1 - y0) * i) / n - 2, 5, 5);
      }
    } else if (icon === 'alerte') {
      if (alertOn) {
        gx.fillStyle = '#ff3b3b';
        px(28, 4, 8, 16);
        px(28, 23, 8, 5);
        px(10, 14, 6, 3); px(48, 14, 6, 3);
      }
    } else {
      gx.fillStyle = VOICE;
      for (let i = 0; i < 9; i++) {
        const a = Math.abs(Math.sin(t * 9 + i * 1.7) * Math.cos(t * 3.1 + i * 0.9));
        const h = 3 + a * 22;
        px(7 + i * 6, 16 - h / 2, 4, h);
      }
    }
    // balayage de lignes (écran à tube)
    gx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let y = 1; y < 32; y += 2) px(0, y, 64, 1);
    screenTex.needsUpdate = true;
  }

  function setIcon(next: DroneIcon) {
    if (next === icon) return;
    icon = next;
    dirty = true;
  }

  // ---------------------------------------------------------------- animation
  const tmp = new THREE.Vector3();
  let yaw = 0;
  let pitch = 0;
  const target: Pose = [0, 0, 0, 0, 0];
  let clock = 0;

  function update(t: number, dt: number, look?: THREE.Vector3 | null) {
    clock = t;
    const ease = (rate: number) => 1 - Math.exp(-rate * Math.max(0, dt));

    // flottement et légère inclinaison
    float.position.y = FLOAT_Y + Math.sin(t * 1.6) * 0.04 + Math.sin(t * 0.7) * 0.015;
    float.rotation.x = Math.sin(t * 1.1) * 0.03;
    float.rotation.z = Math.sin(t * 0.9 + 1) * 0.04;
    ring.rotation.y = Math.sin(t * 0.5) * 0.05;

    // regard : l'écran se tourne vers l'opérateur proche
    let ty = Math.sin(t * 0.4) * 0.18;
    let tp = Math.sin(t * 0.55 + 2) * 0.04;
    if (look) {
      tmp.copy(look);
      root.worldToLocal(tmp);
      tmp.y -= float.position.y + HULL_Y;
      const horiz = Math.hypot(tmp.x, tmp.z);
      if (Math.hypot(horiz, tmp.y) < LOOK_RANGE) {
        ty = THREE.MathUtils.clamp(Math.atan2(tmp.x, tmp.z), -1.1, 1.1);
        tp = THREE.MathUtils.clamp(Math.atan2(-tmp.y, Math.max(0.2, horiz)), -0.3, 0.45);
      }
    }
    const k = ease(4);
    yaw += (ty - yaw) * k;
    pitch += (tp - pitch) * k;
    hull.rotation.set(pitch, yaw, 0);

    // antenne et voyant
    antenna.rotation.set(Math.sin(t * 2.1) * 0.06, 0, Math.sin(t * 1.7 + 1) * 0.08);
    tipMat.color.set(Math.floor(t * 1.6) % 2 === 0 ? AMBER : '#7a4b12');

    // tuyères
    const fl = 0.8 + Math.sin(t * 23) * 0.1 + Math.sin(t * 9.7) * 0.1;
    plumeMat.opacity = 0.2 * fl;
    floorMat.opacity = 0.3 * fl;

    // bras : séquence de gestes, adoucie
    const seqs = talking ? SEQ_TALK : SEQ_IDLE;
    const step = talking ? 1.5 : 2.6;
    const ka = ease(5);
    arms.forEach((a, i) => {
      const seq = seqs[i];
      const name = seq[Math.floor(t / step + a.off) % seq.length];
      const p = POSES[name];
      for (let j = 0; j < 5; j++) target[j] = p[j];
      if (name === 'ajuste') {
        target[0] += Math.sin(t * 5 + i) * 0.05;
        target[3] += Math.sin(t * 7 + i * 2) * 0.28;
        target[4] += Math.sin(t * 9) * 0.25;
      } else if (talking) {
        target[2] += Math.sin(t * 6 + i * 2) * 0.12;
        target[0] += Math.sin(t * 4.3 + i) * 0.08;
      } else {
        target[2] += Math.sin(t * 1.3 + i) * 0.03;
      }
      for (let j = 0; j < 5; j++) a.cur[j] += (target[j] - a.cur[j]) * ka;
      a.shoulder.rotation.set(a.cur[0], 0, a.side * a.cur[1]);
      a.elbow.rotation.x = a.cur[2];
      a.wrist.rotation.x = a.cur[3];
      const open = 0.04 + Math.max(0, a.cur[4]) * 0.55;
      a.fingers[0].rotation.z = open;
      a.fingers[1].rotation.z = -open;
    });

    // écran : redessiné à ~8 Hz au plus
    if (dirty || t - lastDraw >= REDRAW || t < lastDraw) {
      draw(t);
      lastDraw = t;
      dirty = false;
    }
  }

  function talk(on: boolean) {
    talking = on;
    if (on) setIcon('parle');
    else if (icon === 'parle') setIcon('veille');
  }

  draw(clock);
  update(0, 0, null);

  return {
    root,
    head: hull,
    update,
    talk,
    setIcon,
    dispose() {
      for (const g of kit.geos) g.dispose();
      for (const g of extraGeos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
