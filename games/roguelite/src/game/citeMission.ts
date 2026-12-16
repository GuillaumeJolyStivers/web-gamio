import * as THREE from 'three';
import { feature } from '../core/features';
import type { Game } from './game';
import type { Enemy } from './enemies';
import { audio } from '../core/audio';
import { saveMeta } from '../core/save';
import { buildEnemyModel, disposeEnemyModel, type EnemyModel } from './enemyModels';
import { CELL, Cell, cellAt, type EnemyKind } from '../world/levelgen';
import { tr } from '../core/i18n';

// Missions de la Cité Close (ordres de la Corporation, analysés par Pell au Berceau) :
// 1. étages 1 à 4 : prélever un Cortex rampant (il lâche un noyau d'échantillon à sa mort) ;
// 2. étage 15 : neutraliser le Cortex-Archiviste puis l'extraire vivant jusqu'à la porte de sortie,
//    sous le feu des Simulacres qui tentent de le reprendre.
// Les drapeaux d'histoire `cite:cortex` et `cite:archiviste` sont lus par le Berceau (labo).

export const FLAG_SAMPLE = 'cite:cortex';
export const FLAG_ARCHIVISTE = 'cite:archiviste';

type Mode = 'sample' | 'archiviste' | null;

interface Carry {
  x: number;
  z: number;
  group: THREE.Group;
  model?: EnemyModel;
}

const WAVE_KINDS: EnemyKind[] = ['rusher', 'rusher', 'gunner', 'leaper', 'cloaker', 'kamikaze', 'swarm', 'swarm'];

export class CiteMission {
  mode: Mode = null;
  /** Échantillon au sol, ou Archiviste neutralisé en attente d'être pris. */
  item: Carry | null = null;
  carrying = false;
  /** Mission de l'étage accomplie (échantillon pris, ou Archiviste passé par la porte). */
  secured = false;
  private waveT = 0;
  private waves = 0;
  private tmp = new THREE.Vector3();

  constructor(private g: Game) {}

  clear() {
    if (this.item) {
      this.g.scene.remove(this.item.group);
      if (this.item.model) disposeEnemyModel(this.item.model);
    }
    this.item = null;
    this.carrying = false;
    this.secured = false;
    this.mode = null;
    this.waves = 0;
  }

  /** Appelé après la mise en place de l'étage (ennemis compris). */
  setup() {
    const g = this.g;
    const run = g.run!;
    if (run.hub || run.zone !== 'cite') return;
    const flags = g.meta.story.flags;
    if (run.floor <= 4 && !flags[FLAG_SAMPLE] && !run.citeSample) {
      this.mode = 'sample';
      // il faut au moins un Cortex rampant à prélever
      if (!g.enemies.some(e => e.kind === 'summoner') && !(g.coop.active && g.coop.isGuest)) {
        const spot = this.farSpot();
        if (spot) g.spawnEnemy('summoner', spot.x, spot.z, false);
      }
    } else if (run.floor === 15 && g.boss?.bossDef?.id === 'archiviste') this.mode = 'archiviste';
    this.refresh();
  }

  objectiveText(): string | null {
    if (this.mode === 'sample') return this.secured ? tr('Ordre : échantillon de Cortex prélevé ✓') : this.item ? tr('Ordre : ramasser l\'échantillon de Cortex') : tr('Ordre : prélever un Cortex rampant (éliminez-en un)');
    if (this.mode === 'archiviste' && !this.g.bossAlive)
      return this.carrying ? tr('Ordre : escorter l\'Archiviste jusqu\'à la porte') : this.item ? tr('Ordre : prélever l\'Archiviste neutralisé') : null;
    if (this.mode === 'archiviste') return tr('Ordre : neutraliser l\'Archiviste sans le détruire');
    return null;
  }

  private refresh() {
    this.g.ev.refreshObjective();
  }

  onEnemyKilled(e: Enemy) {
    if (this.mode !== 'sample' || this.item || this.secured || e.kind !== 'summoner') return;
    this.item = this.buildSample(e.pos.x, e.pos.z);
    this.g.hud.notify(tr('<b>Noyau de Cortex</b> à terre : prélevez-le'), '#8fc6ff', 3);
    this.refresh();
  }

  onBossKilled(e: Enemy) {
    if (this.mode !== 'archiviste' || e.bossDef?.id !== 'archiviste') return;
    const g = this.g;
    // en coopération, l'Archiviste est remonté par la plateforme de l'hôte : pas d'escorte
    if (g.coop.active) {
      this.secured = true;
      this.deliver();
      return;
    }
    this.item = this.buildCargo(e.pos.x, e.pos.z);
    setTimeout(() => g.hud.transmit('Varn', tr('Il est neutralisé, pas mort. Prélevez-le et sortez-le par la porte. Les Simulacres vont essayer de le reprendre.'), '#f0d9a0', 7), 3200);
    this.refresh();
  }

  /** Invite d'interaction quand le joueur est à portée. */
  near(): { label: string; use(): void } | null {
    const it = this.item;
    if (!it || this.carrying || this.g.state !== 'playing') return null;
    const p = this.g.p.pos;
    if (Math.hypot(p.x - it.x, p.z - it.z) > 2.4) return null;
    if (this.mode === 'sample') return { label: tr('Prélever le noyau de Cortex'), use: () => this.takeSample() };
    return { label: tr('Prélever l\'Archiviste (traîneau gravitationnel)'), use: () => this.takeCargo() };
  }

  /** Raison de verrouillage de la sortie, sinon null. */
  exitLock(): string | null {
    if (this.mode === 'archiviste' && this.item && !this.carrying) return tr('Porte verrouillée par la Corporation : prélevez l\'Archiviste');
    return null;
  }

  /** L'étage est terminé : livraison de ce qui a été pris. */
  onFloorComplete() {
    if (this.mode === 'archiviste' && this.carrying) {
      this.secured = true;
      this.deliver();
    }
  }

  update(dt: number) {
    const it = this.item;
    if (!it) return;
    const g = this.g;
    const t = g.time;
    if (this.mode === 'sample') {
      const core = it.group.getObjectByName('core');
      if (core) {
        core.position.y = 0.8 + Math.sin(t * 2.4) * 0.12;
        core.rotation.y += dt * 1.6;
      }
      return;
    }
    // Archiviste : flotte sur son traîneau ; suit le joueur une fois prélevé
    if (this.carrying) {
      const p = g.p;
      const back = this.tmp.set(Math.sin(p.yaw) * 2.4, 0, Math.cos(p.yaw) * 2.4);
      const k = Math.min(1, dt * 4);
      it.x += (p.pos.x + back.x - it.x) * k;
      it.z += (p.pos.z + back.z - it.z) * k;
      it.group.rotation.y += (p.yaw - it.group.rotation.y) * k;
      // vagues de Simulacres venues reprendre l'Archiviste
      this.waveT -= dt;
      if (this.waveT <= 0 && this.waves < 6) {
        this.waveT = 7;
        this.waves++;
        const n = 2 + Math.min(3, this.waves);
        const spot = this.farSpot(10, 22);
        if (spot)
          for (let k2 = 0; k2 < n; k2++) {
            const kind = WAVE_KINDS[(this.waves * 3 + k2) % WAVE_KINDS.length];
            g.spawnEnemy(kind, spot.x + Math.cos(k2 * 2.4) * 1.5, spot.z + Math.sin(k2 * 2.4) * 1.5, k2 === 0 && this.waves >= 4);
          }
        if (this.waves === 1) g.hud.notify(tr('Des Simulacres convergent vers l\'Archiviste'), '#ff3355', 3);
      }
    }
    it.group.position.set(it.x, 0.35 + Math.sin(t * 1.7) * 0.08, it.z);
  }

  // ---------- actions

  private takeSample() {
    const g = this.g;
    const run = g.run!;
    if (!this.item) return;
    g.scene.remove(this.item.group);
    this.item = null;
    this.secured = true;
    run.citeSample = true;
    audio.play('artifact');
    g.hud.notify(tr('<b>Échantillon de Cortex prélevé</b><br>Pell l\'analysera au Berceau'), '#8fc6ff', 4);
    run.stats.bonusXp = (run.stats.bonusXp ?? 0) + 40 * run.floor;
    run.stats.cores += 15 * run.floor;
    // l'échantillon est consigné dès le prélèvement : la Corporation le récupère même sur une copie morte
    g.meta.story.flags[FLAG_SAMPLE] = g.meta.story.flags[FLAG_SAMPLE] ?? Date.now();
    saveMeta(g.meta);
    setTimeout(() => g.hud.transmit('Pell', tr('Je reçois la télémétrie de l\'échantillon. Ça calcule, là-dedans. Ramenez-moi la suite, Réplique.'), '#7df9ff', 6), 1500);
    this.refresh();
  }

  private takeCargo() {
    const g = this.g;
    this.carrying = true;
    this.waveT = 2.5;
    audio.play('servo', 0.6);
    g.recomputeStats();
    g.hud.notify(tr('<b>Archiviste prélevé</b><br>Vous êtes ralenti : rejoignez la porte'), '#f0d9a0', 4);
    g.exitSeen = true;
    this.refresh();
  }

  private deliver() {
    const g = this.g;
    const run = g.run!;
    const flags = g.meta.story.flags;
    const first = !flags[FLAG_ARCHIVISTE];
    flags[FLAG_ARCHIVISTE] = flags[FLAG_ARCHIVISTE] ?? Date.now();
    run.stats.bonusXp = (run.stats.bonusXp ?? 0) + 150 * run.floor;
    run.stats.cores += 40 * run.floor;
    // v3.0 : le spécimen lui-même fournit les premiers échantillons du laboratoire
    if (first && feature('v3')) run.stats.samples = (run.stats.samples ?? 0) + 20;
    saveMeta(g.meta);
    g.hud.notify(tr('<b>Archiviste extrait vivant</b><br>+{xp} XP bonus · +{cores} noyaux', { xp: 150 * run.floor, cores: 40 * run.floor }) + (first ? tr('<br>Le labo du Berceau l\'attend') : ''), '#ffd400', 5);
  }

  // ---------- modèles

  private buildSample(x: number, z: number): Carry {
    const group = new THREE.Group();
    const core = new THREE.Group();
    core.name = 'core';
    const crystal = new THREE.MeshStandardMaterial({ color: 0xdcecff, emissive: 0x4d86bd, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true });
    const gold = new THREE.MeshStandardMaterial({ color: 0xf0d9a0, roughness: 0.4, metalness: 0.6, flatShading: true });
    core.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystal));
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 4, 12), gold);
    ring.rotation.x = Math.PI / 2;
    core.add(ring);
    group.add(core);
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.8, 20), new THREE.MeshBasicMaterial({ color: 0x8fc6ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }));
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.03;
    group.add(halo);
    group.position.set(x, 0, z);
    this.g.scene.add(group);
    return { x, z, group };
  }

  private buildCargo(x: number, z: number): Carry {
    const g = this.g;
    const group = new THREE.Group();
    // l'Archiviste réduit à sa masse centrale, posé sur un traîneau gravitationnel de la Corporation
    const model = buildEnemyModel('boss', g.zone, false, 'archiviste');
    model.root.scale.setScalar(0.32);
    model.root.position.y = -0.2;
    group.add(model.root);
    const sled = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 0.18, 8), new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.5, metalness: 0.6 }));
    sled.position.y = -0.25;
    group.add(sled);
    const glow = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 16), new THREE.MeshBasicMaterial({ color: 0x25d8ff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = -0.34;
    group.add(glow);
    group.position.set(x, 0.35, z);
    g.scene.add(group);
    return { x, z, group, model };
  }

  /** Case libre éloignée du joueur (renforts, Cortex garanti). */
  private farSpot(min = 14, max = 60): { x: number; z: number } | null {
    const g = this.g;
    const lvl = g.level!;
    const p = g.p.pos;
    for (let n = 0; n < 200; n++) {
      const i = Math.floor(Math.random() * lvl.w);
      const j = Math.floor(Math.random() * lvl.h);
      if (cellAt(lvl, i, j) !== Cell.Floor) continue;
      const x = (i + 0.5) * CELL;
      const z = (j + 0.5) * CELL;
      const d = Math.hypot(x - p.x, z - p.z);
      if (d >= min && d <= max) return { x, z };
    }
    return null;
  }
}
