import * as THREE from 'three';

// Vignettes (v2.0) : petites compositions figées qui racontent ce qui s'est passé dans une salle
// (dernier carré barricadé, poste abandonné, message au mur…). Elles sont décrites en données
// avec un kit d'éléments simple, posées contre un mur, sans collision (décor de narration).
// Repère local : x le long du mur, z vers l'intérieur de la salle (mur en z = 0), y vers le haut.

export type VItem =
  | { k: 'caisse'; x: number; z: number; ry?: number; s?: [number, number, number]; c?: string; y?: number }
  | { k: 'fut'; x: number; z: number; c?: string; couche?: boolean; ry?: number }
  | { k: 'corps'; x: number; z: number; ry?: number; c?: string }
  | { k: 'sang'; x: number; z: number; r?: number }
  /** Inscription murale (sur le mur derrière la vignette, z = 0). `\n` sépare les lignes ; le texte est mesuré et tient toujours. */
  | { k: 'texte'; x: number; y: number; text: string; c?: string; taille?: number; ry?: number }
  /** Petite lumière d'appoint (lampe de mineur, bougie chimique) : émissive, sans lumière réelle. */
  | { k: 'lueur'; x: number; y: number; z: number; c?: string }
  /** Table (haute : échelle de Bâtisseur). Longueur le long de x. */
  | { k: 'table'; x: number; z: number; ry?: number; c?: string; haute?: boolean }
  /** Chaise tournée vers +z ; `couche` : renversée. */
  | { k: 'chaise'; x: number; z: number; ry?: number; c?: string; couche?: boolean }
  /** Couchette : tête côté z−, longueur le long de z ; `c` = couleur du drap. */
  | { k: 'couchette'; x: number; z: number; ry?: number; c?: string }
  /** Console à écran lumineux (`c` = couleur de l'écran, `eteinte`). */
  | { k: 'console'; x: number; z: number; ry?: number; c?: string; eteinte?: boolean }
  /** Barricade de planches ou de plaques, de largeur `l`. */
  | { k: 'barricade'; x: number; z: number; ry?: number; l?: number; c?: string }
  | { k: 'sac'; x: number; z: number; y?: number; c?: string; ry?: number }
  /** Outil posé : pioche, clé ou foreuse portative. */
  | { k: 'outil'; x: number; z: number; type: 'pioche' | 'cle' | 'foreuse'; ry?: number; y?: number; c?: string }
  | { k: 'canette'; x: number; z: number; y?: number; c?: string; couche?: boolean }
  | { k: 'bouteille'; x: number; z: number; y?: number; c?: string; couche?: boolean }
  /** Cristal de Dérive (verte dans la Ruche par défaut, blanche dans la Cité : `c`). */
  | { k: 'cristal'; x: number; z: number; y?: number; h?: number; n?: number; c?: string }
  /** Cocon de la Ruche ; `occupe` : une silhouette s'y devine. */
  | { k: 'cocon'; x: number; z: number; h?: number; c?: string; occupe?: boolean }
  /** Combinaison vide, affaissée contre le mur (ou `pendue` à un crochet). */
  | { k: 'combinaison'; x: number; z: number; ry?: number; c?: string; pendue?: boolean }
  | { k: 'casque'; x: number; z: number; y?: number; c?: string }
  /** Lampe de mineur posée, avec sa lueur. */
  | { k: 'lampe'; x: number; z: number; y?: number; c?: string }
  /** Étagère ; `vide`, `couche` (renversée sur le côté). */
  | { k: 'etagere'; x: number; z: number; ry?: number; l?: number; c?: string; vide?: boolean; couche?: boolean }
  /** Câble au sol de (x,z) à (x2,z2) ; `y2` : il remonte le long du mur ; `r` : épaisseur. */
  | { k: 'cable'; x: number; z: number; x2: number; z2: number; y2?: number; c?: string; r?: number }
  /** Inscription bâtisseuse NON traduite (signes gravés au mur). `n` signes par rangée, `rangs` rangées. */
  | { k: 'glyphe'; x: number; y: number; n?: number; rangs?: number; taille?: number; c?: string; seed?: number }
  /** Marquage de la Corporation au pochoir : losange + bande. */
  | { k: 'logo'; x: number; y: number; taille?: number; c?: string }
  /** Tache au sol (sang séché, résine…) ; avec `y` : éclaboussure sur le mur. */
  | { k: 'tache'; x: number; z?: number; y?: number; r?: number; c?: string }
  | { k: 'oeuf'; x: number; z: number; s?: number; c?: string }
  /** Os long ou, avec `crane`, un crâne. */
  | { k: 'os'; x: number; z: number; y?: number; ry?: number; crane?: boolean; c?: string }
  /** Silhouette humaine (ou Simulacre blanc), debout ou assise ; face à +z par défaut. */
  | { k: 'humain'; x: number; z: number; ry?: number; c?: string; assis?: boolean; penche?: boolean; simulacre?: boolean; echelle?: number }
  /** Armure Titan vide. */
  | { k: 'armure'; x: number; z: number; ry?: number; c?: string }
  | { k: 'reverbere'; x: number; z: number; eteint?: boolean; c?: string }
  /** Plante en bac ; `bas` : elle pousse vers le sol. */
  | { k: 'plante'; x: number; z: number; c?: string; bas?: boolean }
  /** Ouverture sombre dans le sol (puits), cerclée d'une lueur. */
  | { k: 'trou'; x: number; z: number; r?: number; c?: string }
  /** Marches hautes de Bâtisseurs, la plus haute contre le mur. */
  | { k: 'marches'; x: number; z: number; n?: number; l?: number; c?: string }
  /** Cuve de verre (Cortex), au liquide lumineux. */
  | { k: 'cuve'; x: number; z: number; h?: number; c?: string };

export interface VignetteDef {
  id: string;
  /** Zones où elle peut apparaître. */
  zones: ('station' | 'colonie' | 'ruche' | 'cite' | 'puits')[];
  /** Thèmes de salle préférés (identifiants de data/themes), vide = partout. */
  themes?: string[];
  items: VItem[];
}

const rnd = (s: number) => {
  const v = Math.sin(s * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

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
  /** Matériau émissif (cristal, écran, réverbère). */
  const emi = (c: string, i = 0.7) => {
    const key = `e:${c}:${i}`;
    let m = mats.get(key);
    if (!m) mats.set(key, (m = track(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4, metalness: 0, flatShading: true }))));
    return m;
  };
  const basic = (c: string, o: number = 1) => {
    const key = `b:${c}:${o}`;
    let m = mats.get(key);
    if (!m) mats.set(key, (m = track(new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o >= 1 }))));
    return m;
  };
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(track(geo), m);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    g.add(mesh);
    return mesh;
  };
  /** Sous-groupe posé en (x,y,z) : renvoie une fonction d'ajout de pièces dans son repère local. */
  const sub = (x: number, y: number, z: number, ry = 0, rz = 0, sc = 1) => {
    const o = new THREE.Group();
    o.position.set(x, y, z);
    o.rotation.set(0, ry, rz);
    o.scale.setScalar(sc);
    g.add(o);
    return (geo: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number, rx = 0, ryy = 0, rzz = 0) => {
      const mesh = new THREE.Mesh(track(geo), m);
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ryy, rzz);
      o.add(mesh);
      return mesh;
    };
  };
  const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const Cy = (rt: number, rb: number, h: number, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
  const Sp = (r: number, ws = 7, hs = 5) => new THREE.SphereGeometry(r, ws, hs);
  for (const it of def.items) {
    switch (it.k) {
      case 'caisse': {
        const [w, h, d] = it.s ?? [0.9, 0.7, 0.7];
        add(new THREE.BoxGeometry(w, h, d), mat(it.c ?? '#5a4a3a'), it.x, h / 2 + (it.y ?? 0), it.z, 0, it.ry ?? 0, 0);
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
        const lines = it.text.split('\n');
        const LH = 128;
        const MAXW = 2048;
        const c = document.createElement('canvas');
        let ctx = c.getContext('2d')!;
        // mesure à 64 px ; si le texte dépasse le canvas maximal, on réduit la police
        ctx.font = 'bold 64px sans-serif';
        let maxW = 0;
        for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
        const fs = maxW + 48 > MAXW ? Math.floor((64 * (MAXW - 48)) / maxW) : 64;
        const cw = Math.min(MAXW, Math.max(256, Math.ceil(Math.min(maxW, MAXW - 48) * (fs / 64) + 48)));
        c.width = cw;
        c.height = LH * lines.length;
        ctx = c.getContext('2d')!;
        ctx.font = `bold ${fs}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = it.c ?? '#a01818';
        ctx.globalAlpha = 0.9;
        lines.forEach((l, i) => ctx.fillText(l, cw / 2, LH * i + LH / 2));
        const tex = track(new THREE.CanvasTexture(c));
        tex.colorSpace = THREE.SRGBColorSpace;
        let w = (size * cw) / LH;
        let h = size * lines.length;
        if (w > 3.4) {
          // jamais plus large que la vignette
          h *= 3.4 / w;
          w = 3.4;
        }
        add(new THREE.PlaneGeometry(w, h), track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), it.x, it.y, 0.02, 0, it.ry ?? 0, 0);
        break;
      }
      case 'lueur':
        add(new THREE.SphereGeometry(0.07, 8, 6), track(new THREE.MeshBasicMaterial({ color: it.c ?? '#ffd27a' })), it.x, it.y, it.z);
        break;
      case 'table': {
        const p = sub(it.x, 0, it.z, it.ry ?? 0, 0, it.haute ? 1.6 : 1);
        const m = mat(it.c ?? '#4a4f58', 0.8, 0.3);
        p(B(1.4, 0.06, 0.7), m, 0, 0.75, 0);
        for (const s of [-0.62, 0.62]) p(B(0.06, 0.72, 0.6), m, s, 0.36, 0);
        break;
      }
      case 'chaise': {
        const p = it.couche ? sub(it.x, 0.23, it.z, it.ry ?? 0, Math.PI / 2 - 0.1) : sub(it.x, 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#3a3f48', 0.8, 0.3);
        p(B(0.45, 0.06, 0.45), m, 0, 0.45, 0);
        p(B(0.45, 0.5, 0.05), m, 0, 0.72, -0.2);
        p(B(0.1, 0.44, 0.1), m, 0, 0.22, 0);
        break;
      }
      case 'couchette': {
        const p = sub(it.x, 0, it.z, it.ry ?? 0);
        p(B(0.9, 0.3, 1.7), mat('#3a3f48', 0.8, 0.3), 0, 0.3, 0);
        p(B(0.8, 0.12, 1.6), mat(it.c ?? '#6a7080', 0.95, 0), 0, 0.51, 0.02);
        p(B(0.55, 0.08, 0.28), mat('#b8b4a8', 0.95, 0), 0, 0.6, -0.6);
        break;
      }
      case 'console': {
        const p = sub(it.x, 0, it.z, it.ry ?? 0);
        p(B(1.0, 0.9, 0.5), mat('#2a2e36', 0.7, 0.4), 0, 0.45, 0);
        p(B(0.95, 0.7, 0.08), mat('#20242a', 0.7, 0.4), 0, 1.25, -0.2);
        p(B(0.8, 0.5, 0.05), it.eteinte ? basic('#0a0e12') : basic(it.c ?? '#6ff0ff'), 0, 1.28, -0.15, -0.1);
        break;
      }
      case 'barricade': {
        const l = it.l ?? 1.6;
        const p = sub(it.x, 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#6b5a45', 0.9, 0.1);
        for (const s of [-1, 1]) p(B(0.1, 1.1, 0.1), m, (s * l) / 2, 0.55, 0);
        p(B(l, 0.2, 0.06), m, 0, 0.25, 0.02, 0, 0, 0.03);
        p(B(l * 0.95, 0.22, 0.06), m, 0.02, 0.6, -0.02, 0, 0, -0.05);
        p(B(l * 0.9, 0.2, 0.06), m, -0.03, 0.95, 0.02, 0, 0, 0.04);
        break;
      }
      case 'sac': {
        const m = add(new THREE.SphereGeometry(0.25, 7, 5), mat(it.c ?? '#6a6a50', 0.95, 0), it.x, (it.y ?? 0) + 0.17, it.z, 0, it.ry ?? 0, 0);
        m.scale.set(1.2, 0.75, 0.9);
        break;
      }
      case 'outil': {
        const y0 = it.y ?? 0;
        const p = sub(it.x, y0, it.z, it.ry ?? 0);
        const metal = mat(it.c ?? '#7a7f88', 0.5, 0.7);
        const wood = mat('#6a4a2a', 0.9, 0);
        if (it.type === 'pioche') {
          p(Cy(0.025, 0.025, 1.0, 5), wood, 0, 0.03, 0, 0, 0, Math.PI / 2);
          p(B(0.08, 0.06, 0.5), metal, -0.45, 0.07, 0);
          p(B(0.1, 0.07, 0.1), metal, -0.45, 0.07, 0);
        } else if (it.type === 'cle') {
          p(B(0.8, 0.04, 0.07), metal, 0, 0.03, 0);
          p(Cy(0.09, 0.09, 0.05, 6), metal, -0.42, 0.03, 0);
          p(B(0.16, 0.04, 0.1), metal, 0.42, 0.03, 0);
        } else {
          p(B(0.5, 0.22, 0.2), mat('#c88a20', 0.6, 0.4), 0, 0.12, 0);
          p(Cy(0.03, 0.03, 0.5, 5), metal, -0.45, 0.12, 0, 0, 0, Math.PI / 2);
          p(B(0.1, 0.25, 0.08), mat('#2a2e36', 0.7, 0.4), 0.1, 0.1, 0.12);
        }
        break;
      }
      case 'canette':
        if (it.couche) add(Cy(0.05, 0.05, 0.12, 6), mat(it.c ?? '#a8402a', 0.4, 0.7), it.x, (it.y ?? 0) + 0.05, it.z, 0, 0.5, Math.PI / 2);
        else add(Cy(0.05, 0.05, 0.12, 6), mat(it.c ?? '#a8402a', 0.4, 0.7), it.x, (it.y ?? 0) + 0.06, it.z);
        break;
      case 'bouteille': {
        const p = it.couche ? sub(it.x, (it.y ?? 0) + 0.06, it.z, 0.6, Math.PI / 2) : sub(it.x, it.y ?? 0, it.z);
        const m = mat(it.c ?? '#6a9a7a', 0.3, 0.1);
        p(Cy(0.055, 0.055, 0.2, 6), m, 0, 0.1, 0);
        p(Cy(0.02, 0.03, 0.1, 6), m, 0, 0.25, 0);
        break;
      }
      case 'cristal': {
        const c = it.c ?? '#5dff8a';
        const h = it.h ?? 0.8;
        const n = it.n ?? 4;
        for (let i = 0; i < n; i++) {
          const a = i * 2.4 + it.x * 3;
          const hh = h * (i === 0 ? 1 : 0.4 + rnd(i + it.x * 7) * 0.45);
          const r = 0.12 * (0.7 + rnd(i * 3 + 1) * 0.5) * (0.5 + h * 0.5);
          const off = i === 0 ? 0 : 0.14 + 0.05 * h;
          add(new THREE.ConeGeometry(r, hh, 5), emi(c, 0.7), it.x + Math.cos(a) * off, (it.y ?? 0) + hh / 2, it.z + Math.sin(a) * off, Math.sin(a) * 0.25, a, -Math.cos(a) * 0.25);
        }
        break;
      }
      case 'cocon': {
        const h = it.h ?? 1.8;
        const c = it.c ?? '#6f9a5a';
        const sh = add(Sp(1, 8, 6), track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true, transparent: true, opacity: it.occupe ? 0.42 : 0.9, depthWrite: !it.occupe })), it.x, h / 2, it.z);
        sh.scale.set(0.45, h / 2, 0.4);
        if (it.occupe) {
          // silhouette sombre prise dans la membrane
          const dark = mat('#0a100c', 0.9, 0);
          add(B(0.3, h * 0.42, 0.18), dark, it.x, h * 0.45, it.z);
          add(Sp(0.11), dark, it.x, h * 0.75, it.z);
        }
        // fils tendus vers le mur
        const len = Math.max(0.2, it.z);
        for (const [fy, fx] of [[0.8, -0.12], [0.35, 0.14]]) add(Cy(0.025, 0.04, len, 5), mat(c, 0.9, 0), it.x + fx, h * fy, it.z / 2, Math.PI / 2);
        break;
      }
      case 'combinaison': {
        const p = sub(it.x, 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#c88a20', 0.9, 0.05);
        const visor = mat('#10151a', 0.2, 0.6);
        if (it.pendue) {
          p(Cy(0.02, 0.02, 0.3, 4), mat('#444', 0.5, 0.6), 0, 2.15, 0.02);
          p(B(0.46, 0.6, 0.26), m, 0, 1.75, 0.08);
          p(Sp(0.15), m, 0, 2.15, 0.08);
          p(B(0.2, 0.08, 0.05), visor, 0, 2.15, 0.22);
          for (const s of [-0.12, 0.12]) p(B(0.18, 0.75, 0.2), m, s, 1.05, 0.08);
          for (const s of [-0.29, 0.29]) p(B(0.12, 0.6, 0.14), m, s, 1.7, 0.08);
        } else {
          p(B(0.45, 0.6, 0.26), m, 0, 0.45, 0.14, -0.35);
          p(Sp(0.15), m, 0, 0.85, 0.2, 0.3);
          p(B(0.2, 0.08, 0.05), visor, 0, 0.82, 0.34);
          for (const s of [-0.12, 0.12]) p(B(0.18, 0.16, 0.7), m, s, 0.1, 0.6);
          for (const s of [-0.3, 0.3]) p(B(0.12, 0.14, 0.5), m, s, 0.1, 0.4);
        }
        break;
      }
      case 'casque': {
        const p = sub(it.x, it.y ?? 0, it.z, rnd(it.x * 5) * 6);
        const m = mat(it.c ?? '#c8a020', 0.5, 0.3);
        p(new THREE.SphereGeometry(0.14, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 0.0, 0);
        p(B(0.3, 0.02, 0.1), m, 0, 0.01, 0.14);
        break;
      }
      case 'lampe': {
        const y0 = it.y ?? 0;
        add(B(0.14, 0.1, 0.12), mat('#5a5a50', 0.6, 0.5), it.x, y0 + 0.05, it.z);
        add(Sp(0.05, 6, 4), basic(it.c ?? '#ffd27a'), it.x, y0 + 0.1, it.z + 0.07);
        break;
      }
      case 'etagere': {
        const l = it.l ?? 1.2;
        const hh = 1.9;
        const p = it.couche ? sub(it.x, l / 2, it.z, it.ry ?? 0, Math.PI / 2) : sub(it.x, 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#3a3f48', 0.7, 0.5);
        for (const s of [-1, 1]) p(B(0.06, hh, 0.36), m, (s * l) / 2, hh / 2, 0.18);
        const lv = [0.1, 0.7, 1.3, 1.9];
        for (const y of lv) p(B(l, 0.05, 0.36), m, 0, y, 0.18);
        if (!it.vide) {
          let sd = it.x * 11 + it.z * 7;
          for (let i = 0; i < 3; i++) {
            const cnt = 1 + Math.floor(rnd(sd++) * 2);
            for (let j = 0; j < cnt; j++) {
              const w = 0.15 + rnd(sd++) * 0.2;
              const h2 = 0.2 + rnd(sd++) * 0.25;
              p(B(w, h2, 0.25), mat(['#5a4a3a', '#4a5a6a', '#6a6a50'][Math.floor(rnd(sd++) * 3)], 0.9, 0.1), -l / 2 + 0.2 + j * (l / 3.2), lv[i] + 0.025 + h2 / 2, 0.18);
            }
          }
        }
        break;
      }
      case 'cable': {
        const pts: THREE.Vector3[] = [];
        const y2 = it.y2 ?? 0.04;
        const seed = it.x * 3 + it.z * 5;
        for (let i = 0; i <= 6; i++) {
          const t = i / 6;
          const w = Math.sin(Math.PI * t);
          pts.push(new THREE.Vector3(it.x + (it.x2 - it.x) * t + Math.sin(t * 7 + seed) * 0.1 * w, 0.04 + (y2 - 0.04) * t * t + 0.02 * Math.abs(Math.sin(t * 9 + seed)), it.z + (it.z2 - it.z) * t + Math.cos(t * 6 + seed) * 0.1 * w));
        }
        add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, it.r ?? 0.03, 5), mat(it.c ?? '#1c1c22', 0.7, 0.2), 0, 0, 0);
        break;
      }
      case 'glyphe': {
        const n = it.n ?? 5;
        const rows = it.rangs ?? 1;
        const cell = 96;
        const c = document.createElement('canvas');
        c.width = n * cell;
        c.height = rows * cell;
        const ctx = c.getContext('2d')!;
        ctx.strokeStyle = it.c ?? '#f0d9a0';
        ctx.fillStyle = it.c ?? '#f0d9a0';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = 0.85;
        for (let r = 0; r < rows; r++)
          for (let i = 0; i < n; i++) {
            const s = (it.seed ?? 1) * 100 + r * 31 + i * 7;
            const cx = i * cell + cell / 2;
            const cy = r * cell + cell / 2;
            const kind = Math.floor(rnd(s) * 6);
            ctx.beginPath();
            if (kind === 0) {
              ctx.arc(cx, cy, 24, 0, Math.PI * 2);
              ctx.moveTo(cx, cy - 24);
              ctx.lineTo(cx, cy - 38);
            } else if (kind === 1) {
              ctx.moveTo(cx - 14, cy - 34);
              ctx.lineTo(cx - 28, cy - 34);
              ctx.lineTo(cx - 28, cy + 34);
              ctx.lineTo(cx - 14, cy + 34);
              ctx.moveTo(cx - 28, cy);
              ctx.lineTo(cx + 24, cy);
            } else if (kind === 2) {
              ctx.moveTo(cx - 26, cy - 26);
              ctx.lineTo(cx + 26, cy + 26);
              ctx.moveTo(cx + 26, cy - 26);
              ctx.lineTo(cx - 26, cy + 26);
              ctx.moveTo(cx + 12, cy);
              ctx.arc(cx, cy, 12, 0, Math.PI * 2);
            } else if (kind === 3) {
              ctx.arc(cx, cy, 30, 0, Math.PI * 2);
              ctx.moveTo(cx + 14, cy);
              ctx.arc(cx, cy, 14, 0, Math.PI * 2);
            } else if (kind === 4) {
              ctx.moveTo(cx - 24, cy + 30);
              ctx.lineTo(cx, cy - 32);
              ctx.lineTo(cx + 24, cy + 30);
              ctx.moveTo(cx - 14, cy + 6);
              ctx.lineTo(cx + 14, cy + 6);
            } else {
              ctx.moveTo(cx + 22, cy - 34);
              ctx.lineTo(cx + 34, cy - 34);
              ctx.lineTo(cx + 34, cy + 34);
              ctx.lineTo(cx + 22, cy + 34);
              ctx.moveTo(cx - 30, cy - 10);
              ctx.lineTo(cx + 10, cy - 10);
              ctx.moveTo(cx - 30, cy + 14);
              ctx.lineTo(cx - 6, cy + 14);
            }
            ctx.stroke();
            if (rnd(s + 9) > 0.55) {
              ctx.beginPath();
              ctx.arc(cx + (rnd(s + 3) - 0.5) * 40, cy + 40, 4, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        const tex = track(new THREE.CanvasTexture(c));
        tex.colorSpace = THREE.SRGBColorSpace;
        const t = it.taille ?? 0.32;
        add(new THREE.PlaneGeometry(t * n, t * rows), track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), it.x, it.y, 0.02);
        break;
      }
      case 'logo': {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 128;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = it.c ?? '#d9d2b8';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.moveTo(64, 8);
        ctx.lineTo(116, 64);
        ctx.lineTo(64, 120);
        ctx.lineTo(12, 64);
        ctx.closePath();
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); // évidement du losange, façon pochoir
        ctx.moveTo(64, 32);
        ctx.lineTo(92, 64);
        ctx.lineTo(64, 96);
        ctx.lineTo(36, 64);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(60, 8, 8, 112);
        ctx.fillRect(160, 40, 6, 48);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillRect(126, 44, 120, 40);
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillRect(180, 40, 6, 48);
        const tex = track(new THREE.CanvasTexture(c));
        tex.colorSpace = THREE.SRGBColorSpace;
        const t = it.taille ?? 0.5;
        add(new THREE.PlaneGeometry(t * 2, t), track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), it.x, it.y, 0.02);
        break;
      }
      case 'tache': {
        const r = it.r ?? 0.6;
        const m = track(new THREE.MeshBasicMaterial({ color: it.c ?? '#4a0c0c', transparent: true, opacity: it.y !== undefined ? 0.5 : 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
        if (it.y !== undefined) add(new THREE.CircleGeometry(r, 12), m, it.x, it.y, 0.025).scale.set(1, 1.3, 1);
        else add(new THREE.CircleGeometry(r, 9), m, it.x, 0.016, it.z ?? 1, -Math.PI / 2).scale.set(1, 0.75, 1);
        break;
      }
      case 'oeuf': {
        const s = it.s ?? 1;
        const m = add(Sp(0.5, 7, 5), emi(it.c ?? '#a8c890', 0.3), it.x, 0.3 * s, it.z);
        m.scale.set(0.2 * s, 0.3 * s, 0.2 * s);
        break;
      }
      case 'os': {
        const p = sub(it.x, it.y ?? 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#d8d0b8', 0.9, 0);
        if (it.crane) {
          p(Sp(0.11, 7, 5), m, 0, 0.11, 0).scale.set(1, 0.9, 1.1);
          p(B(0.12, 0.05, 0.1), m, 0, 0.04, 0.11);
        } else {
          p(Cy(0.025, 0.025, 0.5, 5), m, 0, 0.03, 0, 0, 0, Math.PI / 2);
          for (const s of [-0.25, 0.25]) p(Sp(0.045, 5, 4), m, s, 0.04, 0);
        }
        break;
      }
      case 'humain': {
        const e = it.echelle ?? 1;
        const suit = mat(it.simulacre ? '#cfcabc' : (it.c ?? '#2a3040'), 0.9, 0.05);
        const skin = mat(it.simulacre ? '#dedacb' : '#8a6a56', 0.9, 0);
        const p = sub(it.x, 0, it.z, it.ry ?? 0, 0, e);
        const lean = it.penche ? 0.4 : 0;
        if (!it.assis) {
          p(B(0.3, 0.8, 0.22), suit, 0, 0.4, 0);
          p(B(0.42, 0.55, 0.24), suit, 0, 1.07, 0, lean);
          p(B(0.52, 0.5, 0.1), suit, 0, 1.05, -0.15);
          p(Sp(0.12), skin, 0, 1.5 - lean * 0.2, lean * 0.4);
        } else {
          p(B(0.3, 0.16, 0.55), suit, 0, 0.52, 0.28);
          p(B(0.28, 0.46, 0.16), suit, 0, 0.23, 0.55);
          p(B(0.42, 0.55, 0.24), suit, 0, 0.9, -0.02, lean);
          p(B(0.52, 0.45, 0.1), suit, 0, 0.85, -0.17);
          p(Sp(0.12), skin, 0, 1.32 - lean * 0.2, 0.0 + lean * 0.4);
        }
        break;
      }
      case 'armure': {
        const p = sub(it.x, 0, it.z, it.ry ?? 0);
        const m = mat(it.c ?? '#8a6e2a', 0.6, 0.5);
        p(B(0.6, 0.9, 0.3), m, 0, 0.45, 0);
        p(B(0.8, 0.8, 0.5), m, 0, 1.3, 0);
        p(B(0.4, 0.3, 0.4), m, 0, 1.85, 0);
        p(B(0.3, 0.07, 0.05), mat('#10151a', 0.2, 0.6), 0, 1.87, 0.21);
        p(B(1.1, 0.6, 0.2), m, 0, 1.3, -0.3);
        p(B(0.5, 0.6, 0.2), mat('#6a6a70', 0.6, 0.5), 0, 1.4, 0.3);
        break;
      }
      case 'reverbere': {
        const c = it.c ?? '#f0d9a0';
        add(Cy(0.12, 0.16, 0.2, 6), mat('#b5ad98', 0.8, 0.1), it.x, 0.1, it.z);
        add(Cy(0.04, 0.05, 2.4, 5), mat('#b5ad98', 0.8, 0.1), it.x, 1.3, it.z);
        add(B(0.3, 0.25, 0.3), it.eteint ? mat('#6a6a60', 0.8, 0.1) : emi(c, 1), it.x, 2.55, it.z);
        break;
      }
      case 'plante': {
        const c = it.c ?? '#4a8a3a';
        add(B(0.8, 0.3, 0.4), mat('#3a3f48', 0.8, 0.3), it.x, 0.15, it.z);
        for (let i = 0; i < 4; i++) {
          const dx = -0.28 + i * 0.19;
          if (it.bas) {
            const pts = [new THREE.Vector3(dx, 0.3, 0), new THREE.Vector3(dx, 0.65, 0.05), new THREE.Vector3(dx + 0.15, 0.7, 0.2), new THREE.Vector3(dx + 0.28, 0.4, 0.4), new THREE.Vector3(dx + 0.3, 0.03, 0.55)];
            add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.035, 5), mat(c, 0.9, 0), it.x, 0, it.z);
          } else {
            add(new THREE.ConeGeometry(0.1, 0.6 + rnd(i + it.x) * 0.3, 5), mat(c, 0.9, 0), it.x + dx, 0.6, it.z, (rnd(i) - 0.5) * 0.4, 0, (rnd(i + 5) - 0.5) * 0.5);
          }
        }
        break;
      }
      case 'trou': {
        const r = it.r ?? 0.8;
        add(new THREE.CircleGeometry(r, 14), basic('#020403'), it.x, 0.012, it.z, -Math.PI / 2);
        add(new THREE.RingGeometry(r, r + 0.1, 14), basic(it.c ?? '#5dff8a'), it.x, 0.014, it.z, -Math.PI / 2);
        break;
      }
      case 'marches': {
        const n = it.n ?? 4;
        const l = it.l ?? 1.6;
        for (let i = 0; i < n; i++) {
          const hh = (i + 1) * 0.45;
          add(B(l, hh, 0.5), mat(it.c ?? '#b5ad98', 0.9, 0.05), it.x, hh / 2, it.z + (n - 1 - i) * 0.5);
        }
        break;
      }
      case 'cuve': {
        const h = it.h ?? 2;
        const c = it.c ?? '#8fc6ff';
        add(Cy(0.5, 0.55, 0.15, 10), mat('#8a8470', 0.8, 0.2), it.x, 0.075, it.z);
        add(Cy(0.4, 0.4, h, 10), track(new THREE.MeshStandardMaterial({ color: '#cfe4ff', transparent: true, opacity: 0.2, roughness: 0.1, metalness: 0.1, depthWrite: false })), it.x, h / 2 + 0.15, it.z);
        add(Cy(0.34, 0.34, h - 0.2, 10), basic(c, 0.28), it.x, h / 2 + 0.15, it.z);
        add(Cy(0.5, 0.45, 0.15, 10), mat('#8a8470', 0.8, 0.2), it.x, h + 0.22, it.z);
        break;
      }
    }
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Catalogue : 10 vignettes par zone. `themes` absent = convient à toute salle de la zone.
// ---------------------------------------------------------------------------------------------

const CORPO = '#d9d2b8'; // pochoir de la Corporation
const OR = '#f0d9a0'; // inscriptions bâtisseuses
const IVOIRE = '#b5ad98'; // ivoire d'os des Bâtisseurs (assombri : le banc éclaire plus que le jeu)
const CRAIE = '#e0d4b8'; // graffitis secondaires, à la craie
const GLACE = '#8fc6ff';
const BLANC = '#e8f4ff';
const VERT = '#5dff8a';
const VINE = '#1f5a30';

const STATION: VignetteDef[] = [
  {
    id: 'station:dernier-carre',
    zones: ['station', 'colonie'],
    items: [
      { k: 'caisse', x: -1.5, z: 0.7, ry: 0.2 },
      { k: 'caisse', x: 1.45, z: 0.6, s: [1.0, 0.9, 0.7] },
      { k: 'barricade', x: 0.5, z: 1.2, l: 1.3 },
      { k: 'fut', x: -1.3, z: 1.7, couche: true, ry: 0.4 },
      { k: 'corps', x: -0.7, z: 0.4, ry: Math.PI },
      { k: 'sang', x: -0.6, z: 0.8, r: 0.8 },
      { k: 'casque', x: 0.5, z: 0.6 },
      { k: 'canette', x: 0.2, z: 0.7 },
      { k: 'canette', x: 0.4, z: 0.85, couche: true },
      { k: 'lueur', x: 0.9, y: 0.05, z: 0.5, c: '#ff5a3a' },
      { k: 'texte', x: 0, y: 1.9, text: 'ILS ÉCOUTENT LES CÂBLES', taille: 0.42 },
    ],
  },
  {
    id: 'station:consigne-quarantaine',
    zones: ['station'],
    items: [
      { k: 'logo', x: 0, y: 2.45, taille: 0.5 },
      { k: 'texte', x: 0, y: 1.95, text: 'ZONE CONDAMNÉE — PROCÉDURE 7', c: CORPO, taille: 0.3 },
      { k: 'texte', x: 0, y: 1.6, text: 'TOUT CONTACT EST SIGNALÉ', c: CORPO, taille: 0.2 },
      { k: 'barricade', x: 0, z: 1.0, l: 2.2, c: '#5a606a' },
      { k: 'caisse', x: -1.3, z: 0.5, s: [0.8, 0.6, 0.6] },
      { k: 'caisse', x: 1.2, z: 0.5, ry: 0.3, c: '#4a5a6a' },
      { k: 'sang', x: 0.4, z: 1.5, r: 0.7 },
      { k: 'cable', x: -1.6, z: 1.7, x2: -1.0, z2: 0.1, y2: 0.9 },
      { k: 'canette', x: 0.9, z: 1.3 },
    ],
  },
  {
    id: 'station:labo-evacue',
    zones: ['station'],
    themes: ['labo'],
    items: [
      { k: 'etagere', x: -1.2, z: 0.1, l: 1.2 },
      { k: 'table', x: 0.4, z: 0.6 },
      { k: 'bouteille', x: 0.0, z: 0.6, y: 0.78, c: '#8fe6c0' },
      { k: 'bouteille', x: 0.35, z: 0.55, y: 0.78, c: '#8fe6c0' },
      { k: 'chaise', x: 0.4, z: 1.3, ry: Math.PI },
      { k: 'chaise', x: -0.4, z: 1.2, couche: true, ry: 0.5 },
      { k: 'combinaison', x: 1.5, z: 0.1, pendue: true, c: '#a8a89c' },
      { k: 'sang', x: 0.0, z: 1.1, r: 0.5 },
      { k: 'texte', x: -0.2, y: 2.35, text: 'ÉVACUATION — BLOC MÉDICAL', c: CORPO, taille: 0.26 },
      { k: 'texte', x: 0.2, y: 2.05, text: 'VARGA H. : ANALYSE TH4-0', c: CORPO, taille: 0.18 },
    ],
  },
  {
    id: 'station:dortoir',
    zones: ['station'],
    themes: ['quartiers'],
    items: [
      { k: 'couchette', x: -1.2, z: 0.95, c: '#6a7080' },
      { k: 'couchette', x: 0, z: 0.95, c: '#7a4a4a' },
      { k: 'couchette', x: 1.2, z: 0.95, c: '#6a7080' },
      { k: 'casque', x: 0.6, z: 1.7 },
      { k: 'sac', x: -0.6, z: 1.7 },
      { k: 'lampe', x: 0.6, z: 0.3, c: '#9fe8ff' },
      { k: 'logo', x: 1.3, y: 2.3, taille: 0.3 },
      { k: 'texte', x: -0.2, y: 2.1, text: 'ILS NE DORMAIENT PLUS', taille: 0.3 },
    ],
  },
  {
    id: 'station:ecoutent-les-cables',
    zones: ['station'],
    themes: ['serveurs', 'controle'],
    items: [
      { k: 'etagere', x: -1.2, z: 0.1, l: 1.0 },
      { k: 'etagere', x: 1.2, z: 0.1, l: 1.0 },
      { k: 'corps', x: 0, z: 0.4, ry: Math.PI },
      { k: 'cable', x: -1.2, z: 0.6, x2: -0.1, z2: 0.5, c: '#20242a' },
      { k: 'cable', x: 1.2, z: 0.6, x2: 0.1, z2: 0.5, c: '#20242a' },
      { k: 'cable', x: -0.7, z: 1.7, x2: -0.15, z2: 0.45, c: '#20242a' },
      { k: 'cable', x: 0.8, z: 1.6, x2: 0.15, z2: 0.4, c: '#20242a' },
      { k: 'lueur', x: -1.2, y: 1.3, z: 0.4, c: '#6ff0ff' },
      { k: 'lueur', x: 1.2, y: 0.8, z: 0.4, c: '#6ff0ff' },
      { k: 'texte', x: 0, y: 2.3, text: 'ILS ÉCOUTENT LES CÂBLES', taille: 0.4 },
    ],
  },
  {
    id: 'station:reacteur-coupe',
    zones: ['station'],
    themes: ['reacteur'],
    items: [
      { k: 'console', x: -0.8, z: 0.4, c: '#ff3a2a' },
      { k: 'console', x: 0.8, z: 0.4, eteinte: true },
      { k: 'combinaison', x: 0, z: 0.2, c: '#c88a20' },
      { k: 'fut', x: -1.5, z: 1.4, c: '#b8a020' },
      { k: 'fut', x: 1.4, z: 1.3, c: '#b8a020', couche: true, ry: 0.5 },
      { k: 'outil', x: 0.1, z: 1.1, type: 'cle', ry: 0.6 },
      { k: 'casque', x: 0.5, z: 1.0 },
      { k: 'sang', x: -0.3, z: 0.9, r: 0.5 },
      { k: 'lueur', x: -1.1, y: 0.05, z: 1.0, c: '#ff3a2a' },
      { k: 'texte', x: 0, y: 2.35, text: 'REFROIDISSEMENT : ABANDON', c: '#ff6a4a', taille: 0.28 },
      { k: 'texte', x: 0, y: 2.0, text: 'RAYONNEMENT : MARGINAL', c: CORPO, taille: 0.18 },
    ],
  },
  {
    id: 'station:cantine-figee',
    zones: ['station'],
    themes: ['cantine'],
    items: [
      { k: 'table', x: 0, z: 1.0 },
      { k: 'chaise', x: -0.4, z: 0.4 },
      { k: 'humain', x: -0.4, z: 0.42, assis: true, penche: true, c: '#3a4a6a' },
      { k: 'chaise', x: 0.4, z: 0.4 },
      { k: 'chaise', x: -0.4, z: 1.7, couche: true, ry: 0.5 },
      { k: 'chaise', x: 0.5, z: 1.6, ry: Math.PI },
      { k: 'canette', x: -0.4, z: 1.0, y: 0.78 },
      { k: 'canette', x: 0.1, z: 0.95, y: 0.78, c: '#4a7a9a' },
      { k: 'canette', x: 0.5, z: 1.05, y: 0.78, couche: true },
      { k: 'bouteille', x: 0.3, z: 1.0, y: 0.78 },
      { k: 'texte', x: 0, y: 2.1, text: 'MENU DU JOUR : QUARANTAINE', c: CORPO, taille: 0.26 },
    ],
  },
  {
    id: 'station:soute-4',
    zones: ['station'],
    themes: ['baie'],
    items: [
      { k: 'caisse', x: -1.3, z: 0.45, s: [1.0, 0.8, 0.8], c: '#5a4a3a' },
      { k: 'caisse', x: -1.3, z: 0.45, s: [0.8, 0.6, 0.7], y: 0.8, c: '#6a5a40', ry: 0.3 },
      { k: 'caisse', x: 0.6, z: 0.6, s: [1.8, 1.5, 1.0], c: '#3a5a6a' },
      { k: 'corps', x: -0.2, z: 1.3, ry: Math.PI, c: '#c88a20' },
      { k: 'casque', x: -0.5, z: 1.5 },
      { k: 'outil', x: 0.5, z: 1.5, type: 'cle', ry: 1.2 },
      { k: 'canette', x: -0.1, z: 1.7 },
      { k: 'logo', x: 0.6, y: 2.7, taille: 0.4 },
      { k: 'texte', x: 0.6, y: 2.25, text: 'TH4-0 — SIGNÉ GOUV. SATO', c: CORPO, taille: 0.22 },
      { k: 'texte', x: -0.9, y: 1.75, text: 'NE PAS NETTOYER — OKAFOR', c: CRAIE, taille: 0.2 },
    ],
  },
  {
    id: 'station:quart-de-nuit',
    zones: ['station'],
    themes: ['controle', 'baie', 'serveurs'],
    items: [
      ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x): VItem => ({ k: 'humain', x, z: 0.9, ry: Math.PI, c: '#2f3d5a' })),
      { k: 'cable', x: -1.7, z: 1.7, x2: -0.4, z2: 0.9, c: '#20242a' },
      { k: 'cable', x: 1.7, z: 1.6, x2: 0.4, z2: 0.9, c: '#20242a' },
      { k: 'texte', x: 0, y: 2.55, text: 'QUART DE NUIT : 6/6', c: CORPO, taille: 0.3 },
      { k: 'texte', x: 0, y: 2.2, text: 'TOUS AU MÊME RYTHME', taille: 0.24 },
    ],
  },
  {
    id: 'station:serre-hydro',
    zones: ['station'],
    themes: ['hydro'],
    items: [
      { k: 'plante', x: -0.8, z: 0.5, c: '#6a5a2a' },
      { k: 'plante', x: 0.8, z: 0.5, c: '#5a4a24' },
      { k: 'caisse', x: 0, z: 0.4, s: [2.4, 0.08, 0.3], y: 2.0, c: '#2a2e36' },
      { k: 'lueur', x: -0.6, y: 1.9, z: 0.4, c: '#b070ff' },
      { k: 'lueur', x: 0.6, y: 1.9, z: 0.4, c: '#b070ff' },
      { k: 'sac', x: 1.3, z: 1.3, c: '#8a8a70' },
      { k: 'bouteille', x: -1.2, z: 1.2, c: '#6a9aff' },
      { k: 'bouteille', x: -1.0, z: 1.3, c: '#6a9aff', couche: true },
      { k: 'texte', x: 0, y: 2.55, text: 'RENDEMENT : 0 %', c: CORPO, taille: 0.3 },
      { k: 'texte', x: 0, y: 1.55, text: 'ARROSAGE ANNULÉ (IRIS)', c: CRAIE, taille: 0.2 },
    ],
  },
];

const COLONIE: VignetteDef[] = [
  {
    id: 'colonie:signal-annule',
    zones: ['colonie'],
    themes: ['radio'],
    items: [
      { k: 'console', x: -0.7, z: 0.4, c: '#ffb040' },
      { k: 'console', x: 0.7, z: 0.4, eteinte: true },
      { k: 'chaise', x: -0.7, z: 1.1, ry: Math.PI },
      { k: 'cable', x: 1.6, z: 1.6, x2: 0.8, z2: 0.4, y2: 0.5 },
      { k: 'canette', x: 0.2, z: 1.0 },
      { k: 'casque', x: 0.5, z: 1.3, c: '#7a7a70' },
      { k: 'texte', x: 0, y: 2.55, text: 'DÉTRESSE ANNULÉE — SATO', c: CORPO, taille: 0.26 },
      { k: 'texte', x: 0, y: 2.2, text: 'CANAL 3 : VERS LE SOL', taille: 0.22 },
    ],
  },
  {
    id: 'colonie:plants-vers-le-sol',
    zones: ['colonie'],
    themes: ['serre'],
    items: [
      { k: 'plante', x: -1.1, z: 0.5, bas: true, c: '#4a8a3a' },
      { k: 'plante', x: 0, z: 0.5, bas: true },
      { k: 'plante', x: 1.1, z: 0.5, bas: true },
      { k: 'lampe', x: -1.4, z: 1.4, c: '#d8ff9a' },
      { k: 'sac', x: 1.3, z: 1.4, c: '#8a8a70' },
      { k: 'outil', x: 0.2, z: 1.3, type: 'cle', ry: 0.4 },
      { k: 'texte', x: 0, y: 2.0, text: 'ILS POUSSENT VERS LE BAS', taille: 0.36 },
    ],
  },
  {
    id: 'colonie:battements',
    zones: ['colonie'],
    items: [
      { k: 'couchette', x: 1.0, z: 1.0, c: '#7a5a4a' },
      { k: 'chaise', x: -0.9, z: 0.8, ry: Math.PI },
      { k: 'lampe', x: -0.3, z: 0.6, c: '#ffb86a' },
      { k: 'bouteille', x: -0.2, z: 1.4, couche: true },
      { k: 'sac', x: -1.4, z: 1.5 },
      { k: 'lueur', x: 0.0, y: 0.05, z: 1.1, c: '#a02020' },
      { k: 'texte', x: -0.4, y: 2.1, text: '41 / MIN', taille: 0.55 },
      { k: 'texte', x: -0.4, y: 1.55, text: 'IIII IIII IIII IIII', c: CRAIE, taille: 0.3 },
    ],
  },
  {
    id: 'colonie:equipe-titan',
    zones: ['colonie'],
    themes: ['garage', 'depot'],
    items: [
      { k: 'armure', x: -1.35, z: 0.5, ry: 0.1 },
      { k: 'armure', x: -0.45, z: 0.5, ry: -0.05 },
      { k: 'armure', x: 0.45, z: 0.5, ry: 0.08 },
      { k: 'armure', x: 1.35, z: 0.5, ry: -0.1 },
      { k: 'outil', x: 0, z: 1.3, type: 'foreuse', ry: 0.7 },
      { k: 'sang', x: -0.6, z: 1.3, r: 0.4 },
      { k: 'texte', x: 0, y: 2.8, text: 'ÉQUIPE DÉMO : 6 DESCENDUS', c: CORPO, taille: 0.22 },
      { k: 'texte', x: 0, y: 2.5, text: 'RÉSERVE — 6 AU FORAGE 7', c: CRAIE, taille: 0.22 },
    ],
  },
  {
    id: 'colonie:forage-7',
    zones: ['colonie'],
    items: [
      { k: 'outil', x: -0.6, z: 1.1, type: 'foreuse', ry: 0.7 },
      { k: 'outil', x: 0.5, z: 1.2, type: 'pioche', ry: 2 },
      { k: 'caisse', x: -1.4, z: 0.5, c: '#5a5a40' },
      { k: 'caisse', x: 1.3, z: 0.5, s: [0.9, 0.9, 0.8], c: '#4a5a6a' },
      { k: 'fut', x: 0.4, z: 0.5, couche: true, ry: 0.2 },
      { k: 'cable', x: -1.2, z: 1.7, x2: -0.3, z2: 0.1, y2: 1.4 },
      { k: 'lampe', x: -0.3, z: 0.5 },
      { k: 'logo', x: 1.3, y: 2.4, taille: 0.4 },
      { k: 'texte', x: 0, y: 2.0, text: 'FORAGE 7 — 2 300 M', c: CORPO, taille: 0.34 },
    ],
  },
  {
    id: 'colonie:jumeaux-reyes',
    zones: ['colonie'],
    themes: ['habitat'],
    items: [
      { k: 'couchette', x: -0.85, z: 0.95, c: '#7a5a4a' },
      { k: 'couchette', x: 0.85, z: 0.95, c: '#4a5a7a' },
      { k: 'sac', x: 0, z: 0.5, c: '#a86a3a' },
      { k: 'sac', x: 0.2, z: 0.6, c: '#3a6a9a' },
      { k: 'lampe', x: 0, z: 1.3, c: '#ffb86a' },
      { k: 'canette', x: -0.3, z: 1.6 },
      { k: 'texte', x: 0, y: 2.2, text: 'JUMEAUX REYES — CH. 4', taille: 0.3, c: '#c8c0a8' },
      { k: 'texte', x: 0, y: 1.8, text: 'ILS ENTENDENT LA MÊME CHOSE', c: CRAIE, taille: 0.2 },
    ],
  },
  {
    id: 'colonie:mess-fige',
    zones: ['colonie'],
    themes: ['mess'],
    items: [
      { k: 'table', x: 0, z: 1.0 },
      { k: 'chaise', x: -0.6, z: 0.4 },
      { k: 'chaise', x: 0, z: 0.4 },
      { k: 'chaise', x: 0.6, z: 0.4 },
      { k: 'humain', x: -0.6, z: 0.42, assis: true, c: '#6a4a3a' },
      { k: 'humain', x: 0, z: 0.42, assis: true, c: '#4a5a4a' },
      { k: 'humain', x: 0.6, z: 0.42, assis: true, c: '#5a4a6a' },
      { k: 'canette', x: -0.4, z: 1.0, y: 0.78 },
      { k: 'canette', x: 0.2, z: 1.05, y: 0.78, c: '#4a7a9a' },
      { k: 'bouteille', x: 0.5, z: 1.0, y: 0.78 },
      { k: 'texte', x: 0, y: 2.3, text: 'REPAS DE 19H : EN COURS', taille: 0.3 },
    ],
  },
  {
    id: 'colonie:barricade-habitat',
    zones: ['colonie'],
    items: [
      { k: 'barricade', x: 0.5, z: 1.2, l: 1.7 },
      { k: 'couchette', x: 0.5, z: 0.6, ry: Math.PI / 2, c: '#7a5a4a' },
      { k: 'sac', x: -1.5, z: 1.4, c: '#8a7a58' },
      { k: 'sac', x: 1.5, z: 0.5, c: '#7a6a50' },
      { k: 'corps', x: -1.0, z: 0.4, ry: Math.PI },
      { k: 'sang', x: -0.9, z: 0.8, r: 0.7 },
      { k: 'lampe', x: -0.4, z: 0.9 },
      { k: 'texte', x: 0, y: 2.2, text: 'COUPEZ TOUS LES CÂBLES', taille: 0.36 },
    ],
  },
  {
    id: 'colonie:raffinerie-arret',
    zones: ['colonie'],
    themes: ['raffinerie'],
    items: [
      { k: 'fut', x: -1.4, z: 0.5, c: '#8a3a1a' },
      { k: 'fut', x: -0.8, z: 0.4, c: '#6a5a30' },
      { k: 'fut', x: 1.3, z: 0.5, c: '#8a3a1a' },
      { k: 'fut', x: 0.9, z: 1.2, c: '#8a3a1a', couche: true, ry: 0.6 },
      { k: 'console', x: 0, z: 0.4, eteinte: true },
      { k: 'outil', x: -0.2, z: 1.2, type: 'cle', ry: 0.5 },
      { k: 'cable', x: 1.6, z: 1.7, x2: 0.5, z2: 0.4, y2: 0.4 },
      { k: 'tache', x: 0, z: 1.1, r: 0.8, c: '#6a3a1a' },
      { k: 'texte', x: 0, y: 2.4, text: 'ALARME NON ÉMISE', taille: 0.34 },
      { k: 'texte', x: 0, y: 2.05, text: 'ARRÊT ORDONNÉ : GOUV. SATO', c: CORPO, taille: 0.18 },
    ],
  },
  {
    id: 'colonie:depot-vide',
    zones: ['colonie'],
    themes: ['depot'],
    items: [
      { k: 'etagere', x: -1.1, z: 0.1, l: 1.2, vide: true },
      { k: 'etagere', x: 1.1, z: 0.1, l: 1.2, couche: true },
      { k: 'caisse', x: 0, z: 0.5, s: [0.9, 0.3, 0.7], c: '#5a4a3a' },
      { k: 'caisse', x: -0.2, z: 1.3, s: [0.8, 0.3, 0.6], ry: 0.6, c: '#5a4a3a' },
      { k: 'sac', x: 0.6, z: 1.3, c: '#7a7a60' },
      { k: 'sang', x: -1.0, z: 1.0, r: 0.4 },
      { k: 'logo', x: 0, y: 2.55, taille: 0.4 },
      { k: 'texte', x: 0, y: 2.2, text: 'STOCK : 0 — PROCÉDURE 3', c: CORPO, taille: 0.26 },
    ],
  },
];

const RUCHE: VignetteDef[] = [
  {
    id: 'ruche:operateur-absorbe',
    zones: ['ruche'],
    items: [
      { k: 'cocon', x: 0, z: 0.5, h: 2.0, occupe: true },
      { k: 'cocon', x: -1.3, z: 0.4, h: 1.3 },
      { k: 'tache', x: 0, z: 1.0, r: 1.0, c: '#1f6a35' },
      { k: 'combinaison', x: 1.2, z: 0.4, c: '#2a3040' },
      { k: 'casque', x: 0.9, z: 1.3 },
      { k: 'cable', x: 1.6, z: 1.7, x2: 0.3, z2: 0.2, y2: 1.5, c: VINE, r: 0.05 },
      { k: 'cable', x: -0.7, z: 1.6, x2: -0.1, z2: 0.3, y2: 1.0, c: VINE, r: 0.05 },
    ],
  },
  {
    id: 'ruche:couvoir-oeufs',
    zones: ['ruche'],
    themes: ['couvoir'],
    items: [
      { k: 'tache', x: 0, z: 0.9, r: 1.2, c: '#1f6a35' },
      ...[
        [-0.5, 0.7], [-0.15, 0.55], [0.25, 0.6], [0.6, 0.8], [-0.7, 1.05], [-0.3, 1.0],
        [0.1, 0.95], [0.5, 1.15], [-0.1, 1.35], [0.3, 1.4],
      ].map(([x, z], i): VItem => ({ k: 'oeuf', x, z, s: 0.9 + (i % 3) * 0.2 })),
      { k: 'cocon', x: 1.4, z: 0.4, h: 1.6 },
      { k: 'cable', x: -1.6, z: 1.6, x2: -0.6, z2: 0.9, c: VINE, r: 0.05 },
      { k: 'lueur', x: -1.1, y: 0.1, z: 0.8, c: VERT },
      { k: 'lueur', x: 1.0, y: 0.1, z: 1.3, c: VERT },
    ],
  },
  {
    id: 'ruche:offrandes-glyphes',
    zones: ['ruche'],
    themes: ['temple'],
    items: [
      { k: 'glyphe', x: -0.9, y: 1.9, n: 4, taille: 0.4, seed: 1 },
      { k: 'glyphe', x: 0.9, y: 1.9, n: 4, taille: 0.4, seed: 2 },
      { k: 'glyphe', x: 0, y: 1.2, n: 3, taille: 0.3, seed: 3 },
      { k: 'casque', x: -0.5, z: 0.8 },
      { k: 'bouteille', x: 0.2, z: 0.9, c: '#c89a3a' },
      { k: 'canette', x: -0.1, z: 1.0 },
      { k: 'os', x: 0.6, z: 0.7, ry: 0.5 },
      { k: 'lampe', x: 0, z: 0.5, c: VERT },
      { k: 'cristal', x: -1.2, z: 0.5, h: 0.6, n: 3 },
      { k: 'cristal', x: 1.3, z: 0.6, h: 0.5, n: 3 },
      { k: 'sac', x: -1.0, z: 1.3 },
    ],
  },
  {
    id: 'ruche:moretti-mains-nues',
    zones: ['ruche'],
    items: [
      { k: 'caisse', x: 1.2, z: 0.4, s: [0.8, 0.6, 0.6], c: '#3a4a3a' },
      { k: 'tache', x: 1.1, y: 1.2, r: 0.35, c: '#1f6a35' },
      { k: 'tache', x: 0.3, z: 0.8, r: 0.4, c: '#1f6a35' },
      { k: 'tache', x: -0.2, z: 1.15, r: 0.35, c: '#1f6a35' },
      { k: 'tache', x: -0.7, z: 1.4, r: 0.3, c: '#1f6a35' },
      { k: 'corps', x: -0.9, z: 0.4, ry: Math.PI, c: '#c88a20' },
      { k: 'casque', x: -1.3, z: 1.0 },
      { k: 'cable', x: 1.7, z: 1.7, x2: 1.2, z2: 0.5, c: VINE, r: 0.05 },
      { k: 'texte', x: 0, y: 2.2, text: 'MORETTI : À MAINS NUES', c: '#5dff8a', taille: 0.3 },
    ],
  },
  {
    id: 'ruche:ossuaire',
    zones: ['ruche'],
    themes: ['ossuaire'],
    items: [
      { k: 'os', x: -1.3, z: 0.5, crane: true },
      { k: 'os', x: -0.9, z: 0.6, ry: 0.4 },
      { k: 'os', x: -0.5, z: 0.4, ry: 1.2 },
      { k: 'os', x: 0, z: 0.5, crane: true },
      { k: 'os', x: 1.3, z: 0.7, crane: true },
      { k: 'os', x: -0.3, z: 1.2, ry: 0.9 },
      { k: 'combinaison', x: 0, z: 0.15, c: '#2a3040' },
      { k: 'tache', x: 0, z: 1.0, r: 0.9, c: '#1f6a35' },
      { k: 'os', x: -1.4, z: 0.4, crane: true },
      { k: 'os', x: -1.15, z: 0.4, crane: true },
      { k: 'os', x: -1.28, z: 0.4, y: 0.2, crane: true },
      { k: 'cristal', x: 1.4, z: 0.5, h: 1.3, n: 4 },
      { k: 'glyphe', x: 0, y: 2.0, n: 5, taille: 0.3, seed: 15 },
    ],
  },
  {
    id: 'ruche:cristaux-vivants',
    zones: ['ruche'],
    themes: ['cristaux'],
    items: [
      { k: 'cristal', x: -1.3, z: 0.5, h: 1.6 },
      { k: 'cristal', x: -0.4, z: 0.4, h: 1.1 },
      { k: 'cristal', x: 0.6, z: 0.5, h: 1.9 },
      { k: 'cristal', x: 1.4, z: 0.7, h: 1.0, n: 3 },
      { k: 'cristal', x: 0, z: 1.2, h: 0.4, n: 3 },
      { k: 'outil', x: 0.9, z: 1.3, type: 'pioche', ry: 0.6 },
      { k: 'casque', x: -0.5, z: 1.1 },
      { k: 'tache', x: 0.4, z: 0.9, r: 0.8, c: '#1f6a35' },
      { k: 'lueur', x: -0.9, y: 0.1, z: 1.0, c: VERT },
    ],
  },
  {
    id: 'ruche:racines',
    zones: ['ruche'],
    themes: ['racines'],
    items: [
      { k: 'combinaison', x: 0, z: 0.25, pendue: true, c: '#2a3040' },
      { k: 'cable', x: -1.4, z: 1.6, x2: -0.5, z2: 0.15, y2: 2.6, c: VINE, r: 0.07 },
      { k: 'cable', x: -0.6, z: 1.7, x2: -0.2, z2: 0.15, y2: 2.2, c: VINE, r: 0.06 },
      { k: 'cable', x: 0.5, z: 1.5, x2: 0.4, z2: 0.15, y2: 2.7, c: VINE, r: 0.07 },
      { k: 'cable', x: 1.4, z: 1.7, x2: 0.9, z2: 0.15, y2: 2.3, c: VINE, r: 0.06 },
      { k: 'oeuf', x: -1.1, z: 0.6 },
      { k: 'oeuf', x: 1.2, z: 0.7, s: 1.2 },
      { k: 'tache', x: 0, z: 0.8, r: 0.8, c: '#1f6a35' },
      { k: 'texte', x: 0, y: 2.65, text: 'ÉCOUTE.', c: VERT, taille: 0.3 },
    ],
  },
  {
    id: 'ruche:puits',
    zones: ['ruche'],
    themes: ['fosse'],
    items: [
      { k: 'trou', x: 0, z: 1.0, r: 0.8 },
      { k: 'cable', x: -1.6, z: 0.3, x2: -0.7, z2: 0.9, c: VINE, r: 0.05 },
      { k: 'cable', x: 1.6, z: 0.4, x2: 0.7, z2: 1.0, c: VINE, r: 0.05 },
      { k: 'cable', x: -0.5, z: 1.8, x2: -0.1, z2: 1.2, c: VINE, r: 0.05 },
      { k: 'cable', x: 0.6, z: 1.8, x2: 0.2, z2: 1.2, c: VINE, r: 0.05 },
      { k: 'sac', x: -1.3, z: 1.5 },
      { k: 'casque', x: 1.2, z: 1.5 },
      { k: 'cristal', x: 1.4, z: 0.4, h: 0.9 },
      { k: 'os', x: -0.9, z: 1.2, ry: 1 },
      { k: 'texte', x: 0, y: 2.1, text: 'LE PUITS RÉPOND', c: VERT, taille: 0.34 },
    ],
  },
  {
    id: 'ruche:nid-repliques',
    zones: ['ruche'],
    themes: ['couvoir', 'racines'],
    items: [
      { k: 'cocon', x: -1.1, z: 0.45, h: 2.0, occupe: true },
      { k: 'cocon', x: 0, z: 0.45, h: 2.0, occupe: true },
      { k: 'cocon', x: 1.1, z: 0.45, h: 2.0, occupe: true },
      { k: 'cable', x: -1.7, z: 1.5, x2: -0.4, z2: 0.7, c: VINE, r: 0.05 },
      { k: 'cable', x: 1.7, z: 1.6, x2: 0.5, z2: 0.7, c: VINE, r: 0.05 },
      { k: 'casque', x: 0.2, z: 1.3 },
      { k: 'oeuf', x: -0.6, z: 1.3 },
      { k: 'oeuf', x: 0.8, z: 1.4, s: 0.8 },
      { k: 'texte', x: 0, y: 2.85, text: 'RÉPLIQUES : 3 / 6', c: VERT, taille: 0.26 },
    ],
  },
  {
    id: 'ruche:consigne-engloutie',
    zones: ['ruche'],
    items: [
      { k: 'logo', x: -0.6, y: 2.4, taille: 0.45 },
      { k: 'texte', x: 0, y: 1.95, text: 'ZONE CONDAMNÉE — PROCÉDURE 7', c: CORPO, taille: 0.28 },
      { k: 'tache', x: 1.0, y: 1.45, r: 0.4, c: '#1f6a35' },
      { k: 'barricade', x: 0, z: 1.2, l: 2.0, c: '#5a606a' },
      { k: 'cable', x: -1.4, z: 1.6, x2: -1.3, z2: 0.15, y2: 2.4, c: VINE, r: 0.06 },
      { k: 'cable', x: 1.3, z: 1.5, x2: 1.2, z2: 0.15, y2: 1.8, c: VINE, r: 0.06 },
      { k: 'cristal', x: 1.2, z: 0.6, h: 0.7, n: 3 },
      { k: 'oeuf', x: -0.8, z: 0.7 },
      { k: 'canette', x: 0.3, z: 0.8 },
    ],
  },
];

const CITE: VignetteDef[] = [
  {
    id: 'cite:breche-corpo',
    zones: ['cite'],
    themes: ['breche', 'chantier', 'rempart'],
    items: [
      { k: 'outil', x: -0.8, z: 1.2, type: 'foreuse', ry: 0.7 },
      { k: 'caisse', x: 1.3, z: 0.5, s: [0.9, 0.8, 0.8], c: '#4a5a6a' },
      { k: 'caisse', x: 0.2, z: 0.35, s: [0.3, 0.2, 0.3], c: '#8a8470', ry: 0.5 },
      { k: 'caisse', x: -0.3, z: 0.5, s: [0.35, 0.25, 0.3], c: '#8a8470', ry: 1.1 },
      { k: 'lampe', x: 0.5, z: 0.6, c: '#ffd27a' },
      { k: 'lampe', x: -1.5, z: 0.4, c: '#ffd27a' },
      { k: 'cable', x: -1.6, z: 1.7, x2: -0.6, z2: 0.1, y2: 1.8 },
      { k: 'casque', x: 0.9, z: 1.3 },
      { k: 'casque', x: 0.1, z: 1.6 },
      { k: 'glyphe', x: 0.9, y: 1.5, n: 3, taille: 0.3, seed: 4 },
      { k: 'logo', x: -1.2, y: 2.4, taille: 0.35 },
      { k: 'texte', x: 0, y: 2.0, text: 'FORAGE 7 — 2 300 M : PERCÉ', c: CORPO, taille: 0.22 },
    ],
  },
  {
    id: 'cite:atelier-macon',
    zones: ['cite'],
    themes: ['atelier', 'rempart'],
    items: [
      { k: 'table', x: -0.1, z: 0.5, haute: true },
      { k: 'outil', x: -0.4, z: 0.45, type: 'cle', y: 1.2, c: IVOIRE },
      { k: 'lampe', x: 0.4, z: 0.5, y: 1.2, c: OR },
      { k: 'caisse', x: 1.3, z: 0.5, s: [0.5, 0.25, 0.3], c: IVOIRE },
      { k: 'caisse', x: 1.3, z: 0.5, s: [0.5, 0.25, 0.3], y: 0.25, c: IVOIRE, ry: 0.1 },
      { k: 'caisse', x: 1.3, z: 0.5, s: [0.5, 0.25, 0.3], y: 0.5, c: IVOIRE, ry: -0.1 },
      { k: 'caisse', x: 1.5, z: 1.1, s: [0.5, 0.25, 0.3], c: IVOIRE, ry: 0.4 },
      { k: 'marches', x: -1.35, z: 0.5, n: 3, l: 0.8 },
      { k: 'glyphe', x: -0.1, y: 2.4, n: 4, taille: 0.3, seed: 5 },
    ],
  },
  {
    id: 'cite:simulacre-table',
    zones: ['cite'],
    items: [
      { k: 'chaise', x: 0, z: 0.45 },
      { k: 'humain', x: 0, z: 0.47, assis: true, simulacre: true },
      { k: 'table', x: 0, z: 1.15, haute: true },
      { k: 'cristal', x: 0.3, z: 1.15, y: 1.2, h: 0.3, n: 2, c: BLANC },
      { k: 'lampe', x: -0.4, z: 1.15, y: 1.2, c: GLACE },
      { k: 'glyphe', x: 0, y: 2.3, n: 5, taille: 0.3, seed: 6 },
      { k: 'glyphe', x: 1.3, y: 1.3, n: 1, rangs: 3, taille: 0.3, seed: 7 },
    ],
  },
  {
    id: 'cite:casiers-memoire',
    zones: ['cite'],
    themes: ['rayonnages', 'lecture'],
    items: [
      { k: 'etagere', x: -1.3, z: 0.1, l: 1.0, c: IVOIRE },
      { k: 'etagere', x: 1.3, z: 0.1, l: 1.0, c: IVOIRE, vide: true },
      { k: 'etagere', x: 0, z: 1.0, l: 1.0, c: IVOIRE, couche: true, ry: 0.4, vide: true },
      { k: 'cristal', x: -0.5, z: 1.4, h: 0.3, n: 2, c: GLACE },
      { k: 'cristal', x: 0.6, z: 0.6, h: 0.25, n: 2, c: BLANC },
      { k: 'cristal', x: 0.9, z: 1.5, h: 0.3, n: 2, c: GLACE },
      { k: 'cristal', x: -0.2, z: 0.5, h: 0.2, n: 1, c: BLANC },
      { k: 'lampe', x: -0.7, z: 1.0, c: GLACE },
      { k: 'glyphe', x: 0, y: 2.35, n: 4, taille: 0.3, seed: 8 },
    ],
  },
  {
    id: 'cite:cuves-cortex',
    zones: ['cite'],
    themes: ['cuves'],
    items: [
      { k: 'cuve', x: -1.1, z: 0.6, h: 2.0 },
      { k: 'cuve', x: 1.1, z: 0.6, h: 2.0 },
      { k: 'humain', x: 1.1, z: 0.6, simulacre: true },
      { k: 'humain', x: 0, z: 1.2, simulacre: true, ry: 0.3 },
      { k: 'console', x: 0, z: 0.35, c: GLACE },
      { k: 'cable', x: -1.1, z: 0.9, x2: -0.1, z2: 0.7, c: IVOIRE },
      { k: 'cable', x: 1.1, z: 0.9, x2: 0.1, z2: 0.7, c: IVOIRE },
      { k: 'glyphe', x: 0, y: 2.6, n: 3, taille: 0.28, seed: 9 },
    ],
  },
  {
    id: 'cite:mur-des-macons',
    zones: ['cite'],
    themes: ['rempart', 'margelle', 'nef'],
    items: [
      { k: 'caisse', x: -0.7, z: 1.2, s: [0.9, 0.4, 0.35], c: IVOIRE },
      { k: 'caisse', x: 0.2, z: 1.2, s: [0.9, 0.4, 0.35], c: IVOIRE },
      { k: 'caisse', x: 1.1, z: 1.2, s: [0.9, 0.4, 0.35], c: IVOIRE },
      { k: 'caisse', x: -0.25, z: 1.2, s: [0.9, 0.4, 0.35], y: 0.4, c: '#bdb6a0' },
      { k: 'caisse', x: 0.65, z: 1.2, s: [0.9, 0.4, 0.35], y: 0.4, c: '#bdb6a0' },
      { k: 'caisse', x: 0.2, z: 1.2, s: [0.9, 0.4, 0.35], y: 0.8, c: IVOIRE },
      { k: 'outil', x: -0.4, z: 1.7, type: 'cle', ry: 0.3, c: IVOIRE },
      { k: 'lampe', x: -1.4, z: 1.2, c: OR },
      { k: 'marches', x: 1.4, z: 0.1, n: 2, l: 0.8 },
      { k: 'glyphe', x: -0.4, y: 2.3, n: 5, taille: 0.3, seed: 10 },
    ],
  },
  {
    id: 'cite:reverberes',
    zones: ['cite'],
    themes: ['avenue', 'place'],
    items: [
      { k: 'reverbere', x: -1.4, z: 0.5 },
      { k: 'reverbere', x: 0, z: 0.4 },
      { k: 'reverbere', x: 1.4, z: 0.5 },
      { k: 'humain', x: -0.6, z: 1.3, simulacre: true, ry: Math.PI },
      { k: 'humain', x: 0.8, z: 1.5, simulacre: true, ry: Math.PI },
      { k: 'lueur', x: -1.4, y: 0.4, z: 0.9, c: OR },
    ],
  },
  {
    id: 'cite:forge-du-puits',
    zones: ['cite'],
    themes: ['forge', 'margelle'],
    items: [
      { k: 'trou', x: 0, z: 1.1, r: 0.7, c: OR },
      { k: 'fut', x: -1.3, z: 0.5, c: '#6a6a70' },
      { k: 'fut', x: 1.3, z: 0.6, c: '#6a6a70', couche: true, ry: 0.6 },
      { k: 'outil', x: -0.5, z: 1.7, type: 'pioche', ry: 0.4 },
      { k: 'caisse', x: 0.4, z: 0.4, s: [0.5, 0.25, 0.4], c: IVOIRE },
      { k: 'lueur', x: -0.8, y: 0.06, z: 0.9, c: '#ff8a3a' },
      { k: 'lueur', x: -0.6, y: 0.06, z: 0.7, c: '#ff8a3a' },
      { k: 'lueur', x: -0.95, y: 0.06, z: 0.65, c: '#ff8a3a' },
      { k: 'cristal', x: 1.4, z: 1.5, h: 0.7, n: 3, c: BLANC },
      { k: 'tache', x: -0.8, z: 0.8, r: 0.6, c: '#3a2a1a' },
      { k: 'glyphe', x: 0, y: 2.3, n: 4, taille: 0.3, seed: 11 },
    ],
  },
  {
    id: 'cite:reliquaire',
    zones: ['cite'],
    themes: ['reliquaire', 'nef'],
    items: [
      { k: 'marches', x: 0, z: 0.25, n: 3, l: 1.4 },
      { k: 'cristal', x: 0, z: 0.25, y: 1.35, h: 0.8, n: 4, c: BLANC },
      { k: 'glyphe', x: -1.2, y: 1.8, n: 2, rangs: 2, taille: 0.3, seed: 12 },
      { k: 'glyphe', x: 1.2, y: 1.8, n: 2, rangs: 2, taille: 0.3, seed: 13 },
      { k: 'casque', x: -0.5, z: 1.5 },
      { k: 'bouteille', x: 0.5, z: 1.6 },
      { k: 'canette', x: 0.1, z: 1.7 },
      { k: 'lampe', x: -0.1, z: 1.4, c: OR },
    ],
  },
  {
    id: 'cite:choeur-64',
    zones: ['cite'],
    themes: ['nef'],
    items: [
      { k: 'glyphe', x: 0, y: 1.55, n: 8, rangs: 8, taille: 0.22, seed: 14, c: GLACE },
      { k: 'humain', x: -0.9, z: 1.2, simulacre: true, ry: Math.PI },
      { k: 'humain', x: 0, z: 1.3, simulacre: true, ry: Math.PI },
      { k: 'humain', x: 0.9, z: 1.2, simulacre: true, ry: Math.PI },
      { k: 'lueur', x: -1.6, y: 0.05, z: 0.5, c: GLACE },
      { k: 'lueur', x: 1.6, y: 0.05, z: 0.5, c: GLACE },
    ],
  },
  {
    id: 'cite:campement-mineurs',
    zones: ['cite'],
    items: [
      { k: 'couchette', x: -1.0, z: 0.95, c: '#6a5a4a' },
      { k: 'caisse', x: 1.2, z: 0.5, c: '#4a5a6a' },
      { k: 'canette', x: 0.8, z: 0.9 },
      { k: 'canette', x: 1.0, z: 1.0, couche: true, c: '#4a7a9a' },
      { k: 'canette', x: 1.5, z: 1.1 },
      { k: 'lampe', x: 0.1, z: 0.4, c: '#ffd27a' },
      { k: 'casque', x: 0.2, z: 1.3 },
      { k: 'sac', x: 0.9, z: 1.5 },
      { k: 'fut', x: -1.6, z: 1.8, c: '#6a6a70' },
      { k: 'logo', x: 1.3, y: 2.35, taille: 0.35 },
      { k: 'texte', x: 0, y: 2.0, text: 'RELÈVE : 06H00 (ANNULÉE)', c: CORPO, taille: 0.26 },
    ],
  },
];

/** Catalogue complet, par zone. */
export const VIGNETTES: VignetteDef[] = [...STATION, ...COLONIE, ...RUCHE, ...CITE];
