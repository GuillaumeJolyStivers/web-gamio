// Capacités activables de Gaspard : définitions, recharges, déblocage, effets et
// lancement automatique. Le combat expose quelques points d'accroche (`Combat`) ;
// la barre de boutons est dans `ui/abilities.ts`.

import { Color3 } from '@babylonjs/core/Maths/math.color';
import type { Scene } from '@babylonjs/core/scene';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { CreateCylinder } from '@babylonjs/core/Meshes/Builders/cylinderBuilder';
import { CreateDisc } from '@babylonjs/core/Meshes/Builders/discBuilder';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Combat } from './combat';
import { fmt } from './economy';
import { LINES, pick } from './lines';
import type { Audio } from '../core/audio';
import { savesFrozen } from '../core/save';

export type AbilityId = 'feu' | 'cafe' | 'flambe' | 'service';

export interface AbilityDef {
  id: AbilityId;
  name: string;
  /** Recharge (s de combat). */
  cooldown: number;
  /** Durée de l'effet (s), 0 si immédiat. */
  duration: number;
  /** Niveau à atteindre pour débloquer (le record compte : le prestige ne reverrouille pas). */
  unlockStage: number;
  lockLabel: string;
  desc: string;
  lines: string[];
}

/** Réglages chiffrés. */
export const TUNING = {
  rageDmg: 1.25,
  rageRate: 1.15,
  /** Café : secondes de Récupération rendues d'un coup, puis à chaque seconde de l'effet. */
  cafeHealS: 30,
  cafeRegenS: 3,
  /** Zone de feu : de x0 à x1 devant Gaspard, demi-largeur en profondeur. */
  fireX0: 0.4,
  fireX1: 4.4,
  fireHalfW: 1.5,
  fireTick: 0.5,
  /** Multiplicateur d'attaque par brûlure (10 brûlures). */
  fireDmg: 0.2,
  /** Multiplicateurs d'attaque des 4 impacts de « Service ! ». */
  serviceDmg: [0.7, 0.7, 0.7, 2.2],
};

export const ABILITIES: AbilityDef[] = [
  {
    id: 'feu', name: 'Coup de feu', cooldown: 35, duration: 8, unlockStage: 1, lockLabel: '',
    desc: `8 s : dégâts ×${TUNING.rageDmg}, vitesse ×${TUNING.rageRate}. Comme un samedi soir à 80 couverts.`,
    lines: ['Table douze attend. Depuis 2019.', 'Chaud devant. Surtout devant.', "Je ne m'énerve pas. Je cuisine fort."],
  },
  {
    id: 'cafe', name: 'Pause café', cooldown: 40, duration: 5, unlockStage: 1, lockLabel: '',
    desc: 'Rend des PV d’un coup, puis pendant 5 s, selon ta Récupération. Syndicalement obligatoire.',
    lines: ['Cinq minutes. Non négociable.', 'Serré. Comme mon budget.', 'Froid depuis ce matin. Parfait.'],
  },
  {
    id: 'flambe', name: 'Flambé', cooldown: 28, duration: 5, unlockStage: 3, lockLabel: 'Stage 1-3',
    desc: "5 s de flammes devant Gaspard. L'assurance ne couvre pas.",
    lines: ['Une louche de rhum. Ou la bouteille.', "Ça, c'est saisi à cœur.", "L'extincteur ? Il est décoratif."],
  },
  {
    id: 'service', name: 'Service !', cooldown: 60, duration: 0, unlockStage: 2, lockLabel: '1er caïd',
    desc: 'Tourbillon de lame sur tout le monde, couteau planté en prime.',
    lines: ['Personne ne renvoie ce plat.', "C'est chaud. Vous étiez prévenus.", 'Addition incluse.'],
  },
];

const KEY = 'web-gamio:idle-beatemup:abilities';

interface Stored {
  auto: boolean;
  /** Recharge restante par capacité (s). */
  cd: Partial<Record<AbilityId, number>>;
  /** Capacités déjà annoncées. */
  known: AbilityId[];
}

function loadStored(): Stored {
  const base: Stored = { auto: false, cd: {}, known: ['feu', 'cafe'] };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return base;
    const d = JSON.parse(raw) as Partial<Stored>;
    return { auto: !!d.auto, cd: { ...d.cd }, known: Array.isArray(d.known) ? d.known : base.known };
  } catch {
    return base;
  }
}

interface Flame {
  mesh: Mesh;
  t: number;
  life: number;
  size: number;
}

/** Flammes de la zone « Flambé » et de la rage : petits cônes qui montent en rétrécissant. */
class Flames {
  private tpl: Mesh[];
  private flames: Flame[] = [];
  private ground: Mesh;

  constructor(scene: Scene) {
    const mat = (name: string, hex: string, alpha: number) => {
      const m = new StandardMaterial(name, scene);
      m.disableLighting = true;
      m.emissiveColor = Color3.FromHexString(hex);
      m.alpha = alpha;
      return m;
    };
    this.tpl = ['#ff4a1c', '#ff8a1f', '#ffd34d'].map((hex, i) => {
      const m = CreateCylinder(`flame${i}`, { height: 1, diameterTop: 0, diameterBottom: 0.55, tessellation: 5 }, scene);
      m.material = mat(`flameMat${i}`, hex, 0.85);
      m.isPickable = false;
      m.setEnabled(false);
      return m;
    });
    this.ground = CreateDisc('flameGround', { radius: 1, tessellation: 24 }, scene);
    this.ground.material = mat('flameGroundMat', '#e8561a', 0.4);
    this.ground.rotation.x = Math.PI / 2;
    this.ground.isPickable = false;
    this.ground.setEnabled(false);
  }

  spawn(x: number, y: number, z: number, size: number): void {
    if (this.flames.length > 90) return;
    const mesh = this.tpl[Math.floor(Math.random() * 3)].clone('flameBit');
    mesh.setEnabled(true);
    mesh.position.set(x, y, z);
    this.flames.push({ mesh, t: 0, life: 0.3 + Math.random() * 0.3, size });
  }

  /** Lueur au sol (null pour l'éteindre). */
  glow(at: { x: number; z: number; rx: number; rz: number } | null): void {
    this.ground.setEnabled(!!at);
    if (!at) return;
    this.ground.position.set(at.x, 0.03, at.z);
    const k = 0.95 + Math.random() * 0.1;
    this.ground.scaling.set(at.rx * k, at.rz * k, 1);
  }

  update(dt: number): void {
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const f = this.flames[i];
      f.t += dt;
      const k = f.t / f.life;
      if (k >= 1) {
        f.mesh.dispose();
        this.flames.splice(i, 1);
        continue;
      }
      const s = f.size * (1 - k) * Math.min(1, 0.35 + k * 4);
      f.mesh.position.y += dt * 1.6;
      f.mesh.scaling.set(s, s * 1.5, s);
    }
  }

  clear(): void {
    for (const f of this.flames) f.mesh.dispose();
    this.flames = [];
    this.glow(null);
  }
}

export interface AbilityHost {
  enc: Combat;
  audio: Audio;
  scene: Scene;
  /** Niveau le plus loin atteint (record ou niveau en cours). */
  reached: () => number;
  /** Nom de la capacité en grand. */
  banner: (text: string) => void;
  /** Annonce de déblocage. */
  notify: (text: string) => void;
}

export class Abilities {
  /** Vitesse de recharge (« Les consignes de la maison »). */
  haste = 1;
  private store = loadStored();
  private cd: Record<AbilityId, number> = { feu: 0, cafe: 0, flambe: 0, service: 0 };
  private left: Record<AbilityId, number> = { feu: 0, cafe: 0, flambe: 0, service: 0 };
  private fire: { x: number; z: number; tick: number; crack: number } | null = null;
  private flames: Flames;
  private sparkT = 0;
  private autoT = 0;
  private saveT = 0;
  private quipT = 0;

  constructor(private host: AbilityHost) {
    this.flames = new Flames(host.scene);
    for (const a of ABILITIES) this.cd[a.id] = Math.min(a.cooldown, Math.max(0, Number(this.store.cd[a.id]) || 0));
    window.addEventListener('pagehide', () => this.persist());
    document.addEventListener('visibilitychange', () => document.hidden && this.persist());
  }

  get auto(): boolean {
    return this.store.auto;
  }

  toggleAuto(): void {
    this.store.auto = !this.store.auto;
    this.autoT = 0;
    this.host.audio.blip(this.store.auto ? 1.3 : 0.8);
    this.persist();
  }

  unlocked(a: AbilityDef): boolean {
    return this.host.reached() >= a.unlockStage;
  }

  /** Talent « Tour de main » : avance toutes les recharges. */
  hasten(s: number): void {
    for (const a of ABILITIES) this.cd[a.id] = Math.max(0, this.cd[a.id] - s);
  }

  /** Texte affiché : le café annonce les PV qu'il rend vraiment. */
  describe(a: AbilityDef): string {
    if (a.id !== 'cafe') return a.desc;
    const regen = this.host.enc.stats.regen;
    return `Rend ${fmt(Math.round(regen * TUNING.cafeHealS))} PV, puis ${fmt(Math.round(regen * TUNING.cafeRegenS))} PV par seconde pendant ${a.duration} s. Syndicalement obligatoire.`;
  }

  cooldownLeft(id: AbilityId): number {
    return this.cd[id];
  }

  activeLeft(id: AbilityId): number {
    return this.left[id];
  }

  /** Déclenche une capacité. Renvoie false si elle n'a pas pu partir (recharge intacte). */
  use(id: AbilityId): boolean {
    const a = ABILITIES.find((x) => x.id === id)!;
    const { enc, audio } = this.host;
    if (!this.unlocked(a) || this.cd[id] > 0 || enc.isKo) return false;
    const T = TUNING;
    if (id === 'feu') {
      enc.setRage(T.rageDmg, T.rageRate);
      audio.combo();
      audio.burn();
    } else if (id === 'cafe') {
      // Le café rince aussi l'encre.
      if (enc.hpRatio >= 0.999 && !enc.blinded) return false;
      enc.clearInk();
      enc.healHero(T.cafeHealS);
      audio.buy();
    } else if (id === 'flambe') {
      const x = enc.heroX + T.fireX0;
      if (!enc.countIn(x, enc.heroX + T.fireX1, enc.heroZ, T.fireHalfW).n) return false;
      this.fire = { x, z: enc.heroZ, tick: 0, crack: 0 };
      audio.burn();
      audio.shockwave();
    } else {
      if (!this.ultimateTargets().n || !enc.ultimate(T.serviceDmg)) return false;
      audio.bossPhase();
    }
    this.cd[id] = a.cooldown;
    this.left[id] = a.duration;
    enc.talentEvent('ability');
    this.host.banner(a.name);
    // Une réplique de temps en temps, pas à chaque fois.
    if (this.quipT <= 0 && id !== 'service' && Math.random() < 0.6) {
      const own = LINES[enc.style.tone].ability;
      enc.quip(pick(own.length ? own : a.lines), 2.2);
      this.quipT = 14;
    }
    this.persist();
    return true;
  }

  private ultimateTargets(): { n: number; caid: boolean } {
    const { enc } = this.host;
    return enc.countIn(enc.heroX - 0.7, enc.heroX + 5, enc.heroZ, 2.6);
  }

  /** Lancement automatique : chaque capacité attend son bon moment. */
  private autoCast(): void {
    const { enc } = this.host;
    const T = TUNING;
    if (enc.hpRatio < 0.4 || (enc.blinded && enc.hpRatio < 0.9)) this.use('cafe');
    // La marée arrive : « Coup de feu » permet de la surfer. Trois liens : au feu.
    if (enc.tideIncoming) this.use('feu');
    if (enc.linked >= 3) this.use('flambe');
    const near = enc.countIn(enc.heroX - 0.7, enc.heroX + 3.5, enc.heroZ, 2);
    if (near.caid || near.n >= 3) this.use('feu');
    const zone = enc.countIn(enc.heroX + T.fireX0, enc.heroX + T.fireX1, enc.heroZ, T.fireHalfW);
    if (zone.caid || zone.n >= 2) this.use('flambe');
    const all = this.ultimateTargets();
    if (all.caid || all.n >= 3) this.use('service');
  }

  /** Appelé par le combat à chaque image jouée. */
  update(dt: number): void {
    const { enc, audio } = this.host;
    const T = TUNING;
    for (const a of ABILITIES) {
      this.cd[a.id] = Math.max(0, this.cd[a.id] - dt * this.haste);
      if (this.left[a.id] > 0) {
        this.left[a.id] = Math.max(0, this.left[a.id] - dt);
        if (this.left[a.id] === 0 && a.id === 'feu') enc.setRage(1, 1);
      }
      if (this.unlocked(a) && !this.store.known.includes(a.id)) {
        this.store.known.push(a.id);
        this.host.notify(`Capacité : ${a.name}`);
        this.persist();
      }
    }
    this.quipT -= dt;
    if (this.left.cafe > 0) enc.regenHero(T.cafeRegenS * dt);

    this.sparkT -= dt;
    const spark = this.sparkT <= 0;
    if (spark) this.sparkT = 0.05;
    if (spark && this.left.feu > 0) {
      const ang = Math.random() * Math.PI * 2;
      this.flames.spawn(enc.heroX + Math.cos(ang) * 0.5, 0.1 + Math.random() * 0.8, enc.heroZ + Math.sin(ang) * 0.4, 0.3);
    }
    const f = this.fire;
    if (f) {
      const len = T.fireX1 - T.fireX0;
      if (this.left.flambe > 0) {
        if (spark) {
          for (let i = 0; i < 4; i++) {
            this.flames.spawn(f.x + Math.random() * len, 0.15, f.z + (Math.random() * 2 - 1) * T.fireHalfW, 0.4 + Math.random() * 0.45);
          }
        }
        this.flames.glow({ x: f.x + len / 2, z: f.z, rx: len / 2 + 0.3, rz: T.fireHalfW + 0.2 });
        f.tick -= dt;
        // Carapaces et nouilles : un cran par seconde, tous les liens.
        f.crack -= dt;
        if (f.crack <= 0) {
          f.crack += 1;
          enc.flambe(f.x, f.x + len, f.z, T.fireHalfW);
        }
        if (f.tick <= 0) {
          f.tick += T.fireTick;
          if (enc.damageZone(f.x, f.x + len, f.z, T.fireHalfW, enc.stats.atk * T.fireDmg)) audio.burn();
        }
      } else {
        this.fire = null;
        this.flames.glow(null);
      }
    }
    this.flames.update(dt);

    if (this.store.auto && !enc.isKo) {
      this.autoT -= dt;
      if (this.autoT <= 0) {
        this.autoT = 0.3;
        this.autoCast();
      }
    }
    this.saveT += dt;
    if (this.saveT >= 5) {
      this.saveT = 0;
      this.persist();
    }
  }

  /** Coupe les effets en cours (KO, changement de stage) ; les recharges restent. */
  clear(): void {
    this.fire = null;
    this.flames.clear();
    for (const a of ABILITIES) this.left[a.id] = 0;
    this.host.enc.setRage(1, 1);
  }

  persist(): void {
    if (savesFrozen()) return;
    for (const a of ABILITIES) this.store.cd[a.id] = Math.round(this.cd[a.id] * 10) / 10;
    try {
      window.localStorage.setItem(KEY, JSON.stringify(this.store));
    } catch {
      /* stockage bloqué ou plein : la partie continue */
    }
  }
}
