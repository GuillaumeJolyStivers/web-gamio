import * as THREE from 'three';
import type { Rng } from '../core/rng';
import type { ZoneDef } from '../data/zones';
import { CELL, Cell, cellAt, type Level } from './levelgen';
import { glowSprite } from './textures';

// Puits (v3.0) : le vide central et ce qui l'habite. Les parois plongent de 60 m dans une
// lueur violette qui bat au rythme du signal (le brouillard avale le reste) ; des câbles de Cortex
// descendent de la Cité et convergent vers le fond ; des fragments de mémoire flottent.
// Des anneaux de veines lumineuses cerclent la paroi : ils donnent la profondeur.

const DEPTH = 30;

export interface PuitsShaft {
  /** `beat` : enveloppe de l'impulsion courante (0–1) ; `wave` : onde du signal en cours (0–1). */
  update(t: number, beat: number, wave: number): void;
  openSecret(k: number): void;
}

/** Sol percé : bandes de cases (hors vide) fusionnées par rangée, UV en cases (texture répétée 1×1). */
export function holedFloorGeometry(level: Level): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  let n = 0;
  for (let j = 0; j < level.h; j++) {
    let i = 0;
    while (i < level.w) {
      if (level.cells[j * level.w + i] === Cell.Void) {
        i++;
        continue;
      }
      let e = i;
      while (e < level.w && level.cells[j * level.w + e] !== Cell.Void) e++;
      const x0 = i * CELL;
      const x1 = e * CELL;
      const z0 = j * CELL;
      const z1 = (j + 1) * CELL;
      pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1);
      uv.push(i, level.h - j, e, level.h - j, e, level.h - j - 1, i, level.h - j - 1);
      for (let k = 0; k < 4; k++) nor.push(0, 1, 0);
      idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
      n += 4;
      i = e;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export function buildPuitsShaft(
  level: Level,
  zone: ZoneDef,
  group: THREE.Group,
  rng: Rng,
  track: <T extends { dispose(): void }>(o: T) => T,
  wallTex: THREE.Texture,
): PuitsShaft | null {
  const v = level.void;
  if (!v) return null;
  const cx = v.ci * CELL;
  const cz = v.cj * CELL;
  const R = v.r * CELL;

  // --- Parois du conduit : une face verticale par arête vide / sol, tournée vers le vide
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const edges: { x: number; z: number; nx: number; nz: number }[] = [];
  let n = 0;
  const rows = 6;
  for (let j = 0; j < level.h; j++)
    for (let i = 0; i < level.w; i++) {
      if (cellAt(level, i, j) !== Cell.Void) continue;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (cellAt(level, i + di, j + dj) === Cell.Void) continue;
        // arête partagée avec la case voisine ; normale vers l'intérieur du vide
        const ex = (i + 0.5 + di * 0.5) * CELL;
        const ez = (j + 0.5 + dj * 0.5) * CELL;
        const tx = dj !== 0 ? CELL / 2 : 0;
        const tz = di !== 0 ? CELL / 2 : 0;
        edges.push({ x: ex, z: ez, nx: -di, nz: -dj });
        for (let r = 0; r <= rows; r++) {
          const y = -(r / rows) * DEPTH;
          pos.push(ex - tx, y, ez - tz, ex + tx, y, ez + tz);
          uv.push(0, -y / CELL, 1, -y / CELL);
          const shade = Math.pow(1 - r / rows, 1.6) * 0.85 + 0.15;
          col.push(shade, shade, shade, shade, shade, shade);
        }
        for (let r = 0; r < rows; r++) {
          const a = n + r * 2;
          // ordre des sommets : faces vues depuis le vide (côté de la normale)
          if (di + dj > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
          else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
        n += (rows + 1) * 2;
      }
    }
  const shaftGeo = track(new THREE.BufferGeometry());
  shaftGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shaftGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  shaftGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  shaftGeo.setIndex(idx);
  shaftGeo.computeVertexNormals();
  const shaftTex = track(wallTex.clone());
  shaftTex.wrapS = shaftTex.wrapT = THREE.RepeatWrapping;
  shaftTex.repeat.set(1, 1);
  shaftTex.needsUpdate = true;
  const shaftMat = track(new THREE.MeshStandardMaterial({
    map: shaftTex, vertexColors: true, roughness: 0.85, metalness: 0.1,
    emissive: new THREE.Color(zone.neon), emissiveIntensity: 0.08, side: THREE.DoubleSide,
  }));
  group.add(new THREE.Mesh(shaftGeo, shaftMat));
  // peau lumineuse : la lueur du fond remonte le long des parois (hors brouillard : c'est la lumière)
  const glowCol: number[] = [];
  const neonC = new THREE.Color(zone.neon);
  for (let k = 0; k < pos.length / 3; k++) {
    const f = Math.pow(Math.min(1, -pos[k * 3 + 1] / DEPTH), 1.8);
    glowCol.push(neonC.r * f, neonC.g * f, neonC.b * f);
  }
  const skinGeo = track(shaftGeo.clone());
  skinGeo.setAttribute('color', new THREE.Float32BufferAttribute(glowCol, 3));
  const skinMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  const skin = new THREE.Mesh(skinGeo, skinMat);
  skin.renderOrder = 1;
  group.add(skin);

  // --- Margelle : un bourrelet d'os le long du bord (repère visuel du vide, ne bloque rien de plus)
  const lipGeo = track(new THREE.BoxGeometry(CELL, 0.32, 0.4));
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0x8a8094, roughness: 0.9, flatShading: true }));
  const lips = new THREE.InstancedMesh(lipGeo, lipMat, edges.length);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  edges.forEach((e, k) => {
    p.set(e.x - e.nx * 0.2, 0.16, e.z - e.nz * 0.2);
    q.setFromAxisAngle(up, e.nx !== 0 ? Math.PI / 2 : 0);
    lips.setMatrixAt(k, m4.compose(p, q, s.set(1, 0.7 + rng.next() * 0.6, 1)));
  });
  group.add(lips);
  // filet lumineux sous la margelle
  const lineGeo = track(new THREE.BoxGeometry(CELL, 0.05, 0.05));
  const bandGeo = track(new THREE.BoxGeometry(CELL, 0.3, 0.05));
  const lineMat = track(new THREE.MeshBasicMaterial({ color: zone.neon }));
  const lines = new THREE.InstancedMesh(lineGeo, lineMat, edges.length);
  edges.forEach((e, k) => {
    p.set(e.x + e.nx * 0.02, -0.25, e.z + e.nz * 0.02);
    q.setFromAxisAngle(up, e.nx !== 0 ? Math.PI / 2 : 0);
    lines.setMatrixAt(k, m4.compose(p, q, s.set(1, 1, 1)));
  });
  group.add(lines);
  // anneaux de veines sur la paroi, de plus en plus vifs vers le fond
  const bandMats: THREE.MeshBasicMaterial[] = [];
  const bandDepths = [4.5, 10, 16, 22];
  bandDepths.forEach((d, b) => {
    const bm = track(new THREE.MeshBasicMaterial({ color: b % 2 ? zone.neon2 : zone.neon, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    bandMats.push(bm);
    const band = new THREE.InstancedMesh(bandGeo, bm, edges.length);
    edges.forEach((e, k) => {
      p.set(e.x + e.nx * 0.05, -d + Math.sin(k * 1.7 + b) * 0.4, e.z + e.nz * 0.05);
      q.setFromAxisAngle(up, e.nx !== 0 ? Math.PI / 2 : 0);
      band.setMatrixAt(k, m4.compose(p, q, s.set(1, 1 + b * 0.4, 1)));
    });
    group.add(band);
  });

  // --- Le fond : disque qui luit et bat, colonne de lumière, voile à mi-hauteur
  const glowTex = track(glowSprite('#ffffff'));
  const bottomMat = track(new THREE.MeshBasicMaterial({ map: glowTex, color: zone.neon, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const bottom = new THREE.Mesh(track(new THREE.PlaneGeometry(R * 1.9, R * 1.9)), bottomMat);
  bottom.rotation.x = -Math.PI / 2;
  bottom.position.set(cx, -DEPTH + 5, cz);
  group.add(bottom);
  // la membrane du fond : opaque, sombre, veinée (sans elle on verrait le vide du ciel)
  const memTex = track(wallTex.clone());
  memTex.wrapS = memTex.wrapT = THREE.RepeatWrapping;
  memTex.repeat.set(4, 4);
  memTex.needsUpdate = true;
  const memMat = track(new THREE.MeshBasicMaterial({ map: memTex, color: new THREE.Color(zone.neon).multiplyScalar(0.55), fog: false }));
  const membrane = new THREE.Mesh(track(new THREE.CircleGeometry(R * 1.6, 24)), memMat);
  membrane.rotation.x = -Math.PI / 2;
  membrane.position.set(cx, -DEPTH, cz);
  group.add(membrane);
  const veilMat = track(new THREE.MeshBasicMaterial({ map: glowTex, color: zone.neon2, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  const veil = new THREE.Mesh(track(new THREE.PlaneGeometry(R * 2.2, R * 2.2)), veilMat);
  veil.rotation.x = -Math.PI / 2;
  veil.position.set(cx, -DEPTH * 0.4, cz);
  veil.visible = false; // lisait comme un sol : gardé pour l'onde seulement
  group.add(veil);
  const colC = document.createElement('canvas');
  colC.width = 4;
  colC.height = 64;
  const cg = colC.getContext('2d')!;
  const lg = cg.createLinearGradient(0, 0, 0, 64);
  lg.addColorStop(0, 'rgb(0,0,0)');
  lg.addColorStop(0.75, 'rgb(90,90,90)');
  lg.addColorStop(1, 'rgb(255,255,255)');
  cg.fillStyle = lg;
  cg.fillRect(0, 0, 4, 64);
  const colTex = track(new THREE.CanvasTexture(colC));
  const columnMat = track(new THREE.MeshBasicMaterial({ color: zone.neon, alphaMap: colTex, transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  const columnGeo = track(new THREE.CylinderGeometry(R * 0.45, R * 0.75, DEPTH - 3, 18, 1, true));
  const column = new THREE.Mesh(columnGeo, columnMat);
  column.position.set(cx, -DEPTH / 2 - 1.5, cz);
  column.renderOrder = 2;
  group.add(column);
  const light = new THREE.PointLight(zone.neon, 0, R * 3.2, 1.4);
  light.position.set(cx, -3, cz);
  group.add(light);

  // --- Câbles de Cortex : ils tombent de la Cité, longent le conduit et plongent vers le fond
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0x2a1c30, roughness: 0.7, metalness: 0.05, emissive: new THREE.Color(zone.neon2), emissiveIntensity: 0.05, flatShading: true }));
  const veinMat = track(new THREE.MeshBasicMaterial({ color: zone.neon2 }));
  const nCables = 4 + rng.int(0, 2);
  for (let k = 0; k < nCables; k++) {
    const a = (k / nCables) * Math.PI * 2 + rng.range(-0.3, 0.3);
    const r0 = R * rng.range(0.55, 0.9);
    const pts: THREE.Vector3[] = [];
    const top = rng.range(30, 46);
    for (let s2 = 0; s2 <= 8; s2++) {
      const t = s2 / 8;
      const y = top - t * (top + DEPTH - 4);
      // descend en spirale lente vers le centre du fond
      const rr = level.isBoss ? R * 0.72 : r0 * (1 - t * 0.7);
      const aa = a + t * rng.range(0.4, 1.1);
      pts.push(new THREE.Vector3(cx + Math.cos(aa) * rr, y, cz + Math.sin(aa) * rr));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const thick = level.isBoss ? rng.range(0.3, 0.5) : rng.range(0.45, 0.9);
    const cable = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 48, thick, 7, false)), cableMat);
    group.add(cable);
    // une veine luisante le long du câble
    const vein = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 48, thick * 0.18, 4, false)), veinMat);
    vein.position.set(Math.cos(a) * thick * 0.85, 0, Math.sin(a) * thick * 0.85);
    group.add(vein);
  }
  // deux câbles tendus au-dessus du vide (on tire dessous, on ne marche pas dessus) ; pas au-dessus de l'hôte
  for (let k = 0; k < (level.isBoss ? 0 : 2); k++) {
    const a = rng.range(0, Math.PI * 2);
    const A = new THREE.Vector3(cx + Math.cos(a) * (R + 6), rng.range(6, 9), cz + Math.sin(a) * (R + 6));
    const B = new THREE.Vector3(cx - Math.cos(a + 0.3) * (R + 6), rng.range(6, 9), cz - Math.sin(a + 0.3) * (R + 6));
    const M = A.clone().add(B).multiplyScalar(0.5);
    M.y -= rng.range(3, 6);
    const curve = new THREE.QuadraticBezierCurve3(A, M, B);
    group.add(new THREE.Mesh(track(new THREE.TubeGeometry(curve, 32, rng.range(0.35, 0.6), 6, false)), cableMat));
  }

  // --- Fragments de mémoire en suspension : éclats de cristal et d'os qui tournent lentement
  const fragGeo = track(new THREE.IcosahedronGeometry(1, 0));
  const fragMat = track(new THREE.MeshStandardMaterial({ color: 0x14101c, roughness: 0.25, metalness: 0.3, emissive: new THREE.Color(zone.neon), emissiveIntensity: 0.12, flatShading: true }));
  const nFrag = 14;
  const frags = new THREE.InstancedMesh(fragGeo, fragMat, nFrag);
  const fragData = Array.from({ length: nFrag }, () => ({
    a: rng.range(0, Math.PI * 2), r: rng.range(0.15, 0.8) * R, y: rng.range(-DEPTH * 0.8, 4), s: rng.range(0.3, 1.4), w: rng.range(0.05, 0.2), spin: rng.range(0.2, 0.8),
  }));
  group.add(frags);
  const e3 = new THREE.Euler();
  const placeFrags = (t: number) => {
    fragData.forEach((f, k) => {
      const a = f.a + t * f.w;
      p.set(cx + Math.cos(a) * f.r, f.y + Math.sin(t * 0.5 + k) * 0.6, cz + Math.sin(a) * f.r);
      e3.set(t * f.spin, t * f.spin * 0.7, k);
      q.setFromEuler(e3);
      frags.setMatrixAt(k, m4.compose(p, q, s.set(f.s, f.s * 1.8, f.s)));
    });
    frags.instanceMatrix.needsUpdate = true;
  };
  placeFrags(0);

  // --- Spores qui montent du fond
  const nSp = 260;
  const sp = new Float32Array(nSp * 3);
  const spSpeed = new Float32Array(nSp);
  for (let k = 0; k < nSp; k++) {
    const a = rng.range(0, Math.PI * 2);
    const r = Math.sqrt(rng.next()) * R * 0.95;
    sp[k * 3] = cx + Math.cos(a) * r;
    sp[k * 3 + 1] = rng.range(-DEPTH, 10);
    sp[k * 3 + 2] = cz + Math.sin(a) * r;
    spSpeed[k] = rng.range(0.6, 2.2);
  }
  const spGeo = track(new THREE.BufferGeometry());
  spGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const spSprite = track(glowSprite(zone.neon2));
  const spMat = track(new THREE.PointsMaterial({ size: 0.35, map: spSprite, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  const spores = new THREE.Points(spGeo, spMat);
  spores.frustumCulled = false;
  group.add(spores);

  // --- Membranes des niches : un sphincter de tissu veiné, plus clair que la paroi, qui palpite
  const memb: { mesh: THREE.Mesh; open: number }[] = [];
  const membGeo = track(new THREE.BoxGeometry(CELL, 1, CELL * 0.6));
  membGeo.translate(0, 0.5, 0);
  const membTex = track(wallTex.clone());
  membTex.needsUpdate = true;
  const membMat = track(new THREE.MeshStandardMaterial({ map: membTex, color: 0xb890c8, roughness: 0.6, emissive: new THREE.Color(zone.neon2), emissiveIntensity: 0.12, flatShading: true }));
  const hgt = zone.wallHeight * 1.6;
  for (const sc of level.secrets ?? []) {
    const mesh = new THREE.Mesh(membGeo, membMat);
    mesh.position.set((sc.i + 0.5) * CELL, 0, (sc.j + 0.5) * CELL);
    mesh.rotation.y = sc.di !== 0 ? Math.PI / 2 : 0;
    mesh.scale.y = hgt;
    group.add(mesh);
    memb.push({ mesh, open: 0 });
  }

  let last = 0;
  return {
    openSecret(k) {
      if (memb[k] && memb[k].open === 0) memb[k].open = 0.001;
    },
    update(t, beat, wave) {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      const pulse = 0.35 + beat * 0.65 + wave * 0.8;
      bottomMat.opacity = Math.min(1, 0.25 + pulse * 0.35);
      memMat.color.set(zone.neon).multiplyScalar(0.35 + beat * 0.25 + wave * 0.5);
      veil.visible = wave > 0.05;
      bottom.scale.setScalar(1 + beat * 0.08 + wave * 0.25);
      veilMat.opacity = 0.12 + beat * 0.18 + wave * 0.3;
      columnMat.opacity = 0.04 + beat * 0.04 + wave * 0.2;
      bandMats.forEach((m, k) => (m.opacity = 0.25 + 0.25 * k / bandMats.length + beat * 0.3 + wave * 0.5));
      light.intensity = 20 + pulse * 50;
      skinMat.opacity = 0.35 + beat * 0.25 + wave * 0.4;
      shaftMat.emissiveIntensity = 0.05 + beat * 0.1 + wave * 0.35;
      cableMat.emissiveIntensity = 0.04 + beat * 0.12 + wave * 0.3;
      lineMat.color.set(zone.neon).multiplyScalar(0.5 + beat * 0.6 + wave);
      placeFrags(t);
      membMat.emissiveIntensity = 0.08 + beat * 0.25 + wave * 0.8;
      for (const mb of memb) {
        if (mb.open <= 0 || mb.open >= 1) continue;
        // la membrane se rétracte dans le sol en se tordant
        mb.open = Math.min(1, mb.open + dt * 0.8);
        mb.mesh.scale.set(1 - mb.open * 0.6, hgt * (1 - mb.open), 1 - mb.open * 0.3);
        mb.mesh.rotation.z = Math.sin(mb.open * 20) * 0.05 * (1 - mb.open);
        if (mb.open >= 1) mb.mesh.visible = false;
      }
      for (let k = 0; k < nSp; k++) {
        let y = sp[k * 3 + 1] + spSpeed[k] * dt * (1 + wave * 3);
        if (y > 12) y = -DEPTH;
        sp[k * 3 + 1] = y;
      }
      (spGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    },
  };
}
