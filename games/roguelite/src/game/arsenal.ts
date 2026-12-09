import type { Game } from './game';
import { ROTOR_GUN, type WeaponDef } from '../data/classes';
import { GRENADE, weaponById, weaponLevelMult } from '../data/weapons';
import { audio } from '../core/audio';
import { ViewModel } from './viewmodel';

// Arsenal : arme de classe (munitions infinies) + arme secondaire trouvée en run
// (réserve limitée), changement d'arme animé, grenades.

interface Secondary {
  def: WeaponDef;
  level: number;
  ammo: number; // dans le chargeur quand l'arme est rangée
  reserve: number; // balles de réserve
}

export class Arsenal {
  secondary: Secondary | null = null;
  active: 0 | 1 = 0;
  private primaryAmmo = 0;
  spin = 0;
  /** Rotor de siège (Juggernaut) : l'arme principale devient une mitrailleuse. */
  rotorT = 0;
  grenades = GRENADE.startCharges;

  constructor(private g: Game) {}

  get maxGrenades(): number {
    return this.g.stats.grenadeMax;
  }

  get weapon(): WeaponDef {
    if (this.active === 1 && this.secondary) return this.secondary.def;
    return this.rotorT > 0 ? ROTOR_GUN : this.g.cls.weapon;
  }

  get level(): number {
    return this.active === 1 && this.secondary ? this.secondary.level : 1;
  }

  get dmgMult(): number {
    return weaponLevelMult(this.level) * (this.active === 1 ? this.g.stats.secondaryDamage : 1);
  }

  /** Munitions de réserve de l'arme active (null = infinies). */
  get reserve(): number | null {
    return this.active === 1 && this.secondary ? this.secondary.reserve : null;
  }

  magOf(def: WeaponDef) {
    return Math.max(1, Math.round(def.mag * this.g.stats.magSize));
  }

  /** Début d'étage : restaure l'état sauvegardé de la run. */
  init() {
    const run = this.g.run!;
    this.active = 0;
    this.spin = 0;
    this.rotorT = 0;
    this.grenades = Math.min(this.maxGrenades, Math.max(run.grenades ?? GRENADE.startCharges, GRENADE.startCharges));
    const s = run.secondary;
    const def = s ? weaponById(s.id) : undefined;
    this.secondary = def && s ? { def, level: s.level, ammo: Math.min(s.ammo, this.magOf(def)), reserve: s.reserve } : null;
    const p = this.g.p;
    p.mag = this.magOf(this.g.cls.weapon);
    p.ammo = p.mag;
  }

  /** Écrit l'état de l'arsenal dans la sauvegarde de run. */
  save() {
    const run = this.g.run!;
    const sec = this.secondary;
    if (sec) {
      const ammo = this.active === 1 ? this.g.p.ammo : sec.ammo;
      run.secondary = { id: sec.def.id!, level: sec.level, ammo, reserve: sec.reserve };
    } else run.secondary = null;
    run.grenades = this.grenades;
  }

  refreshMag() {
    const p = this.g.p;
    p.mag = this.magOf(this.weapon);
    p.ammo = Math.min(p.ammo, p.mag);
  }

  swap(to?: 0 | 1) {
    const target = to ?? (this.active === 0 ? 1 : 0);
    if (target === this.active || (target === 1 && !this.secondary) || this.rotorT > 0) return;
    const p = this.g.p;
    if (this.active === 0) this.primaryAmmo = p.ammo;
    else if (this.secondary) this.secondary.ammo = p.ammo;
    this.active = target;
    p.reloadT = 0;
    p.fireT = 0.25;
    this.spin = 0;
    p.mag = this.magOf(this.weapon);
    p.ammo = this.active === 0 ? (this.primaryAmmo || p.mag) : this.secondary!.ammo;
    audio.play('swap');
    this.rebuildViewModel();
  }

  rebuildViewModel() {
    const g = this.g;
    if (g.viewModel) {
      g.vmCamera.remove(g.viewModel.root);
      g.viewModel.dispose();
    }
    const w = this.weapon;
    g.viewModel = new ViewModel(w, g.weaponGlow(w));
    g.viewModel.raise();
    g.vmCamera.add(g.viewModel.root);
  }

  /** Ramasse une arme secondaire ; renvoie l'ancienne (à déposer au sol) le cas échéant. */
  equip(def: WeaponDef, level: number): { def: WeaponDef; level: number } | null {
    const old = this.secondary ? { def: this.secondary.def, level: this.secondary.level } : null;
    const mag = this.magOf(def);
    this.secondary = { def, level, ammo: mag, reserve: Math.round(mag * (def.reserve ?? 3) * this.g.stats.ammoGain) };
    if (this.active === 1) {
      this.g.p.mag = mag;
      this.g.p.ammo = mag;
      this.rebuildViewModel();
    } else this.swap(1);
    return old;
  }

  canReload(): boolean {
    const r = this.reserve;
    return r === null || r > 0;
  }

  finishReload() {
    const p = this.g.p;
    if (this.active === 1 && this.secondary) {
      const take = Math.min(p.mag - p.ammo, this.secondary.reserve);
      p.ammo += take;
      this.secondary.reserve -= take;
    } else p.ammo = p.mag;
  }

  /** Déploie le rotor : l'arme principale devient une mitrailleuse pendant `t` secondes. */
  startRotor(t: number) {
    const p = this.g.p;
    if (this.active === 1) this.swap(0);
    this.rotorT = t;
    this.spin = 0.55;
    p.reloadT = 0;
    p.fireT = 0.08;
    p.mag = p.ammo = ROTOR_GUN.mag;
    audio.play('servo');
    this.rebuildViewModel();
  }

  /** Fin du rotor : retour au gantelet. */
  updateRotor(dt: number) {
    if (this.rotorT <= 0) return;
    this.rotorT -= dt;
    if (this.rotorT > 0) return;
    this.rotorT = 0;
    const p = this.g.p;
    this.spin = 0;
    p.mag = this.magOf(this.g.cls.weapon);
    p.ammo = p.mag;
    p.fireT = 0.2;
    audio.play('servo', 0.7);
    this.rebuildViewModel();
  }

  /** Munitions trouvées : un chargeur de réserve pour l'arme secondaire. */
  addAmmo(mags: number) {
    if (!this.secondary) return false;
    this.secondary.reserve += Math.round(this.magOf(this.secondary.def) * mags * this.g.stats.ammoGain);
    return true;
  }
}
