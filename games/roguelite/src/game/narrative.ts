import * as THREE from 'three';
import type { Game } from './game';
import { feature } from '../core/features';
import { Rng, hashSeed } from '../core/rng';
import { saveMeta } from '../core/save';
import { audio } from '../core/audio';
import { echoesOf } from '../data/echoes';
import { GLYPH_SENTENCES, INSCRIPTIONS, type InscriptionDef } from '../data/inscriptions';
import { wallFaces } from '../world/decor';
import { CELL, Cell, cellAt, type Level } from '../world/levelgen';
import { buildVignette, VIGNETTES } from '../world/vignettes';
import { tr } from '../core/i18n';

// Narration environnementale (v2.0, drapeau « story ») : à chaque étage, un écho de la Dérive,
// une ou deux vignettes et quelques inscriptions murales, posés selon le thème des salles, à
// l'écart des sorties, des salles spéciales et des accessoires. Tout est tiré de la graine de
// l'étage (même décor pour tous en coopération) ; seul le choix de l'écho dépend de ce que le
// joueur a déjà recueilli.

interface Spot {
  x: number;
  z: number;
  rotY: number;
  room: number;
}

interface Glyph {
  x: number;
  z: number;
  sentence: number;
  seen: boolean;
  /** v3.1 : fragment de la fréquence du Conseil (quête de l'antenne), relevé en le regardant. */
  fragment?: number;
}

const tmp = new THREE.Vector3();

export class Narrative {
  private group: THREE.Group | null = null;
  private trash: { dispose(): void }[] = [];
  private glyphs: Glyph[] = [];
  /** Nombre d'éléments posés à l'étage (contrôle « au moins 2 par étage »). */
  count = 0;

  constructor(private g: Game) {}

  clear() {
    if (this.group) this.group.parent?.remove(this.group);
    for (const d of this.trash) d.dispose();
    this.trash = [];
    this.group = null;
    this.glyphs = [];
    this.count = 0;
  }

  private track = <T extends { dispose(): void }>(o: T) => {
    this.trash.push(o);
    return o;
  };

  setup() {
    const g = this.g;
    const run = g.run;
    const level = g.level;
    if (!run || run.hub || !level || !g.visuals || !feature('story')) return;
    const rng = new Rng(hashSeed(run.seed, run.floor, run.zone, 'narration'));
    this.group = new THREE.Group();
    this.group.name = 'narration';
    g.visuals.group.add(this.group);
    const spots = this.wallSpots(level);
    rng.shuffle(spots);
    const used: { x: number; z: number }[] = [];
    const free = (s: { x: number; z: number }, d: number) => used.every(u => Math.hypot(u.x - s.x, u.z - s.z) > d);
    const zone = run.zone;
    const themeOf = (room: number) => (room >= 0 ? level.rooms[room]?.theme : undefined);

    // 1) vignettes (1 ou 2), de préférence là où le thème de la salle leur correspond
    // Puits (v3.0) : les vignettes sont des fragments de mémoire, tirés de toutes les autres zones
    const lu = zone === 'puits';
    const pool = lu ? VIGNETTES.filter(v => !v.zones.includes('puits')) : VIGNETTES.filter(v => v.zones.includes(zone));
    const want = 1 + (rng.chance(0.55) ? 1 : 0);
    const usedDefs = new Set<string>();
    for (const s of spots) {
      if (this.count >= want || !pool.length) break;
      if (!free(s, 9)) continue;
      const th = lu ? undefined : themeOf(s.room);
      const fits = pool.filter(v => !usedDefs.has(v.id) && (!v.themes?.length || (th && v.themes.includes(th))));
      const themed = fits.filter(v => v.themes?.length);
      const list = themed.length && rng.chance(0.75) ? themed : fits;
      if (!list.length) continue;
      const def = list[rng.int(0, list.length - 1)];
      const v = buildVignette(def, this.track);
      v.position.set(s.x, 0, s.z);
      v.rotation.y = s.rotY;
      this.group.add(v);
      usedDefs.add(def.id);
      used.push(s);
      this.count++;
    }

    // 2) inscriptions murales (2 à 4)
    const flagsM = g.meta.story.flags;
    const ins = (INSCRIPTIONS[zone] ?? []).filter(d => (!d.floors || (run.floor >= d.floors[0] && run.floor <= d.floors[1]))
      && (!d.quete || (feature('v3') && !!flagsM['antenne:quete']))
      && (!d.fragment || !flagsM[`freq:${d.fragment}`]));
    const nIns = 2 + rng.int(0, 2);
    let placed = 0;
    for (const s of spots) {
      if (placed >= nIns || !ins.length) break;
      if (!free(s, 6)) continue;
      const def = ins[rng.int(0, ins.length - 1)];
      this.group.add(this.inscription(def, s, rng));
      if (def.kind === 'glyphe' && def.sentence !== undefined) this.glyphs.push({ x: s.x, z: s.z, sentence: def.sentence, seen: false });
      else if (def.fragment) this.glyphs.push({ x: s.x, z: s.z, sentence: -1, seen: false, fragment: def.fragment });
      used.push(s);
      placed++;
      this.count++;
    }

    // 3) écho de la Dérive : d'abord ceux que le joueur n'a pas encore recueillis
    if (!level.isBoss) {
      const all = echoesOf(zone).filter(e => (!e.floors || (run.floor >= e.floors[0] && run.floor <= e.floors[1]))
        && (!e.quete || (feature('v3') && !!flagsM['antenne:quete'])));
      const got = g.meta.story.echoes;
      const fresh = all.filter(e => !got.includes(e.id));
      const def = fresh.length ? fresh[rng.int(0, fresh.length - 1)] : rng.chance(0.3) && all.length ? all[rng.int(0, all.length - 1)] : null;
      const at = def ? this.echoSpot(level, rng, used) : null;
      if (def && at && g.echoes.spawn(def.id, at.x, at.z, rng.range(0, Math.PI * 2))) this.count++;
    }
  }

  /** Relevé des glyphes : un glyphe vu de près compte pour le déchiffrement (codex). */
  update() {
    if (!this.glyphs.length) return;
    const g = this.g;
    const p = g.p.pos;
    for (const gl of this.glyphs) {
      if (gl.seen || Math.hypot(p.x - gl.x, p.z - gl.z) > 6) continue;
      // il faut regarder vers lui
      tmp.set(gl.x - p.x, 0, gl.z - p.z).normalize();
      const fx = -Math.sin(g.p.yaw);
      const fz = -Math.cos(g.p.yaw);
      if (tmp.x * fx + tmp.z * fz < 0.5) continue;
      gl.seen = true;
      const flags = g.meta.story.flags;
      if (gl.fragment) {
        // fragment de la fréquence du Conseil : noté dans le carnet de la console de l'antenne
        if (!flags[`freq:${gl.fragment}`]) {
          flags[`freq:${gl.fragment}`] = Date.now();
          saveMeta(g.meta);
          g.hud.notify(tr('<b>Fragment de fréquence relevé</b><br>Noté dans le carnet de la console de l\'antenne (coursive).'), '#7df9ff', 5);
          audio.play('ui', 0.6);
        }
        continue;
      }
      const before = flags.glyphes ?? 0;
      flags.glyphes = before + 1;
      const key = `glyphe:${gl.sentence}`;
      const first = !flags[key];
      if (first) flags[key] = Date.now();
      saveMeta(g.meta);
      const unlocked = GLYPH_SENTENCES.filter(s => before < s.reveal && flags.glyphes >= s.reveal && flags[`glyphe:${s.id}`]);
      if (unlocked.length) g.hud.notify(tr('<b>Glyphe déchiffré</b><br>{meaning}', { meaning: unlocked[0].meaning }), '#f0d9a0', 5);
      else if (first) g.hud.notify(tr('<b>Glyphe relevé</b> (codex)'), '#f0d9a0', 2.5);
    }
  }

  // ---------- placement

  /** Faces de mur libres : trois cases de sol le long du mur, loin des sorties et des salles spéciales. */
  private wallSpots(level: Level): Spot[] {
    const avoid: { x: number; z: number; r: number }[] = [
      { x: level.exit.x, z: level.exit.z, r: 6 },
      { x: level.start.x, z: level.start.z, r: 4 },
      ...level.specials.map(s => ({ x: s.x, z: s.z, r: 5 })),
      ...level.teleporters.map(t => ({ x: t.x, z: t.z, r: 3 })),
      ...(level.ziplines ?? []).flatMap(z => [z.a, z.b].map(e => ({ x: e.x, z: e.z, r: 4 }))),
      ...(level.wallClutter ?? []).map(c => ({ x: c.x, z: c.z, r: 2.6 })),
    ];
    if (level.exitDoor) avoid.push({ x: level.exitDoor.x, z: level.exitDoor.z, r: 6 });
    if (level.entryDoor) avoid.push({ x: level.entryDoor.x, z: level.entryDoor.z, r: 6 });
    const out: Spot[] = [];
    for (const f of wallFaces(level)) {
      if (f.room < 0) continue;
      const r = level.rooms[f.room];
      if (!r || r.type === 'boss') continue;
      if (avoid.some(a => Math.hypot(a.x - f.x, a.z - f.z) < a.r)) continue;
      // case de la face, ses deux voisines le long du mur, et le mur derrière elles
      const i = Math.floor((f.x + f.nx * 0.5) / CELL);
      const j = Math.floor((f.z + f.nz * 0.5) / CELL);
      const lx = f.nz !== 0 ? 1 : 0;
      const lz = f.nx !== 0 ? 1 : 0;
      let ok = true;
      for (const s of [-1, 0, 1]) {
        if (cellAt(level, i + lx * s, j + lz * s) !== Cell.Floor) ok = false;
        if (cellAt(level, i + lx * s - f.nx, j + lz * s - f.nz) !== Cell.Wall) ok = false;
        // devant la vignette, la case suivante doit rester libre (passage)
        if (cellAt(level, i + f.nx, j + f.nz) === Cell.Pillar) ok = false;
      }
      if (ok) out.push({ x: f.x, z: f.z, rotY: f.rotY, room: f.room });
    }
    return out;
  }

  /** Case de sol dégagée au milieu d'une salle (pas le départ, pas la salle de boss). */
  private echoSpot(level: Level, rng: Rng, used: { x: number; z: number }[]) {
    const rooms = level.rooms.filter(r => r.type !== 'start' && r.type !== 'boss' && r.w >= 3 && r.h >= 3);
    rng.shuffle(rooms);
    for (const r of rooms) {
      for (let n = 0; n < 12; n++) {
        const i = rng.int(r.x + 1, r.x + r.w - 2);
        const j = rng.int(r.y + 1, r.y + r.h - 2);
        let clear = true;
        for (let dj = -1; dj <= 1 && clear; dj++)
          for (let di = -1; di <= 1; di++) if (cellAt(level, i + di, j + dj) !== Cell.Floor) clear = false;
        if (!clear) continue;
        const x = (i + 0.5) * CELL;
        const z = (j + 0.5) * CELL;
        if (Math.hypot(x - level.exit.x, z - level.exit.z) < 8) continue;
        if (level.specials.some(s => Math.hypot(s.x - x, s.z - z) < 5)) continue;
        if (used.some(u => Math.hypot(u.x - x, u.z - z) < 5)) continue;
        return { x, z };
      }
    }
    return null;
  }

  // ---------- rendu des inscriptions

  private inscription(def: InscriptionDef, s: Spot, rng: Rng): THREE.Object3D {
    const c = document.createElement('canvas');
    const W = 1024;
    const H = 192;
    c.width = W;
    c.height = H;
    const x2 = c.getContext('2d')!;
    let wM = 3;
    if (def.kind === 'glyphe' && def.sentence !== undefined) {
      const sent = GLYPH_SENTENCES[def.sentence];
      drawGlyphs(x2, sent.glyphs, def.color, W, H);
      wM = 0.55 * sent.glyphs.length + 0.4;
    } else {
      const text = def.text ?? '';
      const stencil = def.kind === 'corpo';
      let size = 120;
      x2.font = `${stencil ? 'bold' : 'bold italic'} ${size}px sans-serif`;
      while (x2.measureText(text).width > W - 40 && size > 30) {
        size -= 6;
        x2.font = `${stencil ? 'bold' : 'bold italic'} ${size}px sans-serif`;
      }
      x2.textAlign = 'center';
      x2.textBaseline = 'middle';
      // liseré sombre : lisible sur les parois claires comme sur la rouille
      x2.globalAlpha = 0.55;
      x2.lineWidth = 10;
      x2.strokeStyle = '#000000';
      x2.strokeText(text, W / 2, H / 2);
      x2.fillStyle = def.color;
      x2.globalAlpha = stencil ? 0.85 : 0.95;
      x2.fillText(text, W / 2, H / 2);
      // pochoir : interruptions régulières ; graffiti : coulures
      if (stencil) {
        x2.globalCompositeOperation = 'destination-out';
        for (let x = 0; x < W; x += 46) x2.fillRect(x, 0, 5, H);
        x2.globalCompositeOperation = 'source-over';
      } else {
        x2.fillStyle = def.color;
        for (let k = 0; k < 7; k++) x2.fillRect(rng.range(60, W - 60), H / 2 + 30, 4, rng.range(15, 60));
      }
      wM = Math.min(3.8, Math.max(1.5, text.length * 0.16));
    }
    const tex = this.track(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = this.track(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, fog: true }));
    const geo = this.track(new THREE.PlaneGeometry(wM, (wM * H) / W));
    const m = new THREE.Mesh(geo, mat);
    const holder = new THREE.Group();
    holder.position.set(s.x, 0, s.z);
    holder.rotation.y = s.rotY;
    m.position.set(rng.range(-0.6, 0.6), def.kind === 'glyphe' ? rng.range(1.6, 2.6) : rng.range(1.3, 2.3), 0.03);
    m.rotation.z = def.kind === 'graffiti' ? rng.range(-0.06, 0.06) : 0;
    holder.add(m);
    return holder;
  }
}

/**
 * Dessine une suite de glyphes bâtisseurs : traits, cercles, crochets, toujours les mêmes pour
 * un même indice (alphabet récurrent d'une zone à l'autre).
 */
export function drawGlyphs(g: CanvasRenderingContext2D, glyphs: number[], color: string, W: number, H: number) {
  const n = glyphs.length;
  const step = W / (n + 0.5);
  const s = Math.min(step * 0.42, H * 0.38);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(6, s * 0.16);
  g.lineCap = 'square';
  glyphs.forEach((k, idx) => {
    const cx = step * (idx + 0.75);
    const cy = H / 2;
    g.beginPath();
    switch (k) {
      case 0: g.moveTo(cx, cy - s); g.lineTo(cx + s, cy); g.lineTo(cx, cy + s); g.lineTo(cx - s, cy); g.closePath(); break; // losange
      case 1: g.moveTo(cx, cy - s); g.lineTo(cx + s, cy + s); g.lineTo(cx - s, cy + s); g.closePath(); break; // triangle
      case 2: g.arc(cx, cy, s * 0.85, 0, Math.PI * 2); break; // cercle
      case 3: g.rect(cx - s * 0.8, cy - s * 0.8, s * 1.6, s * 1.6); break; // carré
      case 4: g.moveTo(cx - s, cy + s); g.lineTo(cx - s, cy - s); g.lineTo(cx + s, cy - s); g.lineTo(cx + s, cy + s); break; // ⊓
      case 5: g.moveTo(cx - s, cy - s); g.lineTo(cx - s, cy + s); g.lineTo(cx + s, cy + s); g.lineTo(cx + s, cy - s); break; // ⊔
      case 6: g.moveTo(cx + s, cy - s); g.lineTo(cx - s, cy - s); g.lineTo(cx - s, cy + s); g.lineTo(cx + s, cy + s); break; // ⊏
      case 7: g.moveTo(cx - s, cy - s); g.lineTo(cx + s, cy - s); g.lineTo(cx + s, cy + s); g.lineTo(cx - s, cy + s); break; // ⊐
      case 8: g.moveTo(cx + s, cy + s * 0.2); g.lineTo(cx + s, cy - s * 0.6); g.lineTo(cx - s, cy - s * 0.6); g.moveTo(cx, cy + s); g.lineTo(cx, cy + s * 0.1); break; // ⌐ et trait
      case 9: g.moveTo(cx - s, cy + s); g.lineTo(cx, cy - s); g.lineTo(cx + s, cy + s); break; // ∧
      case 10: g.moveTo(cx - s, cy - s); g.lineTo(cx, cy + s); g.lineTo(cx + s, cy - s); g.moveTo(cx, cy - s); g.lineTo(cx, cy - s * 0.2); break; // ∨ et point
      default: g.moveTo(cx + s, cy - s); g.lineTo(cx - s, cy); g.lineTo(cx + s, cy + s); g.closePath(); break; // ◁
    }
    g.stroke();
    // point de lecture sous chaque signe
    g.fillRect(cx - s * 0.12, cy + s * 1.15, s * 0.24, s * 0.24);
  });
}
