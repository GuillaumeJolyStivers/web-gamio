import * as THREE from 'three';
import type { Game } from './game';
import { Enemy } from './enemies';
import { audio } from '../core/audio';
import { clamp } from '../core/rng';
import { collideCircle, groundHeight, lineOfSight } from '../world/physics';
import { EYE, GRAVITY, PLAYER_R } from './constants';
import { CELL, CRATE_HEIGHT, Cell, cellAt } from '../world/levelgen';
import { GRENADE, grenadeDamage } from '../data/weapons';
import { tr } from '../core/i18n';
import { springKick, springStep, type RecoilFeel } from '../data/recoil';

// Joueur : déplacements, caméra, arme, capacité, tourelles.

// Réglages du mouvement (la vitesse de base, elle, vient de stats.moveSpeed et ne change pas).
/** Au sol : facteurs de stats.accel pour démarrer, s'arrêter, faire demi-tour (plus grand = plus sec). */
const GROUND_ACCEL = 0.62;
const GROUND_DECEL = 0.62;
const GROUND_TURN = 0.9;
/** Planchers (1/s) pour que les classes lourdes à faible accel ne deviennent pas plus lentes qu'avant. */
const GROUND_ACCEL_MIN = 5.5;
const GROUND_DECEL_MIN = 6;
/** En l'air : accélération de braquage (m/s²) et frein sans commande (1/s). */
const AIR_ACCEL = 40;
const AIR_DRAG = 0.15;
/** Glissade : départ (× vitesse de base), plafond, frottement (m/s²), braquage (rad/s). */
const SLIDE_BOOST = 1.9;
const SLIDE_MAX = 2.1;
const SLIDE_FRICTION = 4.2;
const SLIDE_STEER = 1.5;
/** Tolérances de saut (s) : après avoir quitté un rebord / avant l'atterrissage. */
const COYOTE = 0.1;
const JUMP_BUFFER = 0.12;
/** Caméra : roulis maximal en marche latérale / en glissade (rad). */
const LEAN_MAX = 0.03;
const LEAN_SLIDE = 0.055;
/** Durée d'un franchissement de rebord (s). */
const MANTLE_TIME = 0.3;
export class PlayerCtl {
  sprinting = false;
  slideT = 0;
  slideCd = 0;
  crouchK = 0;
  slideDir = new THREE.Vector3();
  /** Visée à la mire : 0 = hanche, 1 = mire. */
  /** Recul encaissé par l'épaule : déplacement de la vue vers l'arrière (m), ressort amorti. */
  private body = { x: 0, v: 0 };
  private bodySnap = 20;

  /** Bourrade du tir (data/recoil.ts), un peu mieux tenue arme épaulée. */
  shove(feel: RecoilFeel, mul: number) {
    if (feel.body <= 0) return;
    this.bodySnap = feel.bodySnap;
    this.body.v += springKick(feel.body * mul * (1 - 0.25 * this.aimK), feel.bodySnap, 0.9) * Math.max(0.3, 1 - Math.max(0, this.body.x) / (feel.body * 2 + 0.01));
  }

  aimK = 0;
  aiming = false;
  /** Akimbo (Commando) : clic droit = tir croisé (les deux armes ensemble, plus groupé, déplacement ralenti). */
  crossfire = false;
  fireCarry = 0;
  private aimLatch = false;
  /** Vitesse de glissade courante (m/s) : décroît par frottement. */
  private slideV = 0;
  /** Glissade demandée en l'air : se déclenche à l'atterrissage si elle est encore « fraîche ». */
  private crouchBuf = 0;
  /** Saut demandé juste avant l'atterrissage / tolérance après avoir quitté un rebord. */
  private jumpBuf = 0;
  private coyote = 0;
  /** Franchissement de rebord en cours (durée restante) et son trajet. */
  private mantleT = 0;
  private mantleFrom = new THREE.Vector3();
  private mantleTo = new THREE.Vector3();
  private mantleDir = new THREE.Vector3();
  private mantleSpeed = 0;
  /** Caméra : inclinaison latérale lissée (rad) et amplitude de la marche. */
  private lean = 0;
  private swayK = 0;

  constructor(private g: Game) {}

  /** Projection horizontale (charge) avec un léger décollage. */
  knock(vx: number, vz: number) {
    const p = this.g.p;
    if (this.g.coop.downed) return;
    if (this.g.stats.knockImmune > 0) {
      // Inarrêtable : l'armure encaisse sans bouger
      this.g.trauma = Math.min(1, this.g.trauma + 0.25);
      return;
    }
    p.knockV.set(vx, 0, vz);
    p.knockT = 0.45;
    p.vy = Math.max(p.vy, 4.5);
    p.onGround = false;
    this.slideT = 0;
    this.mantleT = 0;
    p.dashT = 0;
    this.g.trauma = Math.min(1, this.g.trauma + 0.45);
    this.g.input.pad.rumble(0.8, 250);
  }

  updatePlayer(dt: number) {
    const p = this.g.p;
    const s = this.g.stats;
    const level = this.g.level!;
    const input = this.g.input;
    const set = this.g.meta.settings;

    // visée (sensibilité réduite à la mire, proportionnellement au zoom)
    const look = input.consumeLook();
    const sens = 0.0022 * set.sensitivity * (this.g.camera.fov / this.g.baseFov);
    p.yaw -= look.x * sens;
    p.pitch -= look.y * sens * (set.invertY ? -1 : 1);
    p.pitch = clamp(p.pitch, -1.45, 1.45);

    // déplacement
    let mx = 0;
    let mz = 0;
    const K = set.keys;
    if (input.down(K.forward, 'ArrowUp')) mz += 1;
    if (input.down(K.back, 'ArrowDown')) mz -= 1;
    if (input.down(K.left, 'ArrowLeft')) mx -= 1;
    if (input.down(K.right, 'ArrowRight')) mx += 1;
    mx += input.moveX + input.pad.moveX;
    mz += input.moveY + input.pad.moveY;
    const ml = Math.hypot(mx, mz);
    if (ml > 1) {
      mx /= ml;
      mz /= ml;
    }
    const fx = -Math.sin(p.yaw);
    const fz = -Math.cos(p.yaw);
    const rx = Math.cos(p.yaw);
    const rz = -Math.sin(p.yaw);
    // tir automatique (tactile) : tire dès qu'un ennemi est sous le réticule
    const autoOnly = input.touchMode && set.autoFire && !input.touchFire && !input.mouseDown && this.g.combat.enemyInSights();
    document.getElementById('crosshair')?.classList.toggle('target', autoOnly);
    const firing = input.mouseDown || input.touchFire || input.pad.fire || autoOnly;
    // visée à la mire : clic droit (maintenir ou basculer) ou bouton tactile
    if (set.aimToggle && input.wasPressed('Mouse2')) this.aimLatch = !this.aimLatch;
    const wantAim = (set.aimToggle ? this.aimLatch : input.mouseRight) || input.touchAim || input.pad.aim;
    const sprintKey = input.down(K.sprint, 'ShiftRight');
    if (sprintKey && this.aimLatch && mz > 0.3) this.aimLatch = false;
    const sprint = (sprintKey || (input.touchMode && ml > 0.95 && !wantAim)) && mz > 0.3 && !firing;
    const curWk = this.g.arsenal.weapon;
    this.aiming = wantAim && curWk.kind !== 'melee' && !curWk.akimbo && !sprint && p.reloadT <= 0 && this.slideT <= 0 && p.dashT <= 0;
    this.crossfire = wantAim && !!curWk.akimbo && !sprint && p.reloadT <= 0;
    const prevAim = this.aimK;
    // armurerie : la vitesse de mise en visée dépend des pièces montées
    this.aimK += ((this.aiming ? 1 : 0) - this.aimK) * Math.min(1, dt * 14 * (curWk.adsSpeed ?? 1));
    if (prevAim < 0.5 && this.aimK >= 0.5) audio.play('aim', 0.6);
    document.body.classList.toggle('ads', this.aimK > 0.6);
    // lunette : en fin de visée, on regarde « dans » l'optique (calque plein écran, arme masquée) et le
    // grossissement monte à ~×3,5 ; les viseurs holographiques gardent la vue de l'arme
    const scoped = curWk.scope ?? !!this.g.viewModel?.hasScope;
    const inScope = scoped && this.aimK > 0.82;
    document.body.classList.toggle('scoped', inScope);
    if (this.g.viewModel) this.g.viewModel.root.visible = !inScope;
    const zoom0 = scoped ? 0.72 : curWk.kind === 'rail' ? 0.45 : curWk.kind === 'minigun' ? 0.12 : curWk.kind === 'shotgun' ? 0.15 : 0.28;
    const zoom = Math.min(0.8, zoom0 * (curWk.adsZoom ?? 1));
    const fov = this.g.baseFov * (1 - zoom * this.aimK);
    if (Math.abs(fov - this.g.camera.fov) > 0.01) {
      this.g.camera.fov = fov;
      this.g.camera.updateProjectionMatrix();
    }
    this.sprinting = sprint && p.onGround;
    const curW = this.g.arsenal.weapon;
    const slowFire = firing && curW.kind === 'minigun' ? 1 - (curW.moveSlow ?? 0) : 1;
    // Surrégime (Commando) : +25 % de vitesse ; tir croisé : -20 %
    const frenzyMove = p.abilityActiveT > 0 && this.g.cls.ability.id === 'frenzy' ? 1.25 : 1;
    const speed = s.moveSpeed * (sprint ? 1.45 : 1) * slowFire * frenzyMove * (this.crossfire && firing ? 0.8 : 1) * (1 - Math.min(0.8, 0.35 * (2 - (curW.adsMove ?? 1))) * this.aimK);
    // glissade : en sprint, touche accroupi → élan bas qui conserve la vitesse acquise.
    // Demandée en l'air juste avant de toucher le sol (0,3 s), elle part à l'atterrissage.
    this.slideCd = Math.max(0, this.slideCd - dt);
    this.crouchBuf = Math.max(0, this.crouchBuf - dt);
    const baseSpeed = s.moveSpeed;
    const hs0 = Math.hypot(p.vel.x, p.vel.z);
    if (input.wasPressed(K.crouch, 'act:crouch')) this.crouchBuf = 0.3;
    if (
      this.crouchBuf > 0 && p.onGround && this.slideT <= 0 && this.slideCd <= 0 && p.knockT <= 0 && p.dashT <= 0 && this.mantleT <= 0 &&
      (this.sprinting || (hs0 > baseSpeed * 1.3 && ml > 0.3))
    ) {
      this.slideT = 1.1;
      this.slideCd = 0.9;
      this.crouchBuf = 0;
      this.slideV = Math.min(baseSpeed * SLIDE_MAX * s.slideSpeed, Math.max(hs0 * 1.12, baseSpeed * SLIDE_BOOST * s.slideSpeed));
      this.slideDir.set(p.vel.x, 0, p.vel.z).normalize();
      audio.play('slide');
    }
    const wantX = (fx * mz + rx * mx) * speed;
    const wantZ = (fz * mz + rz * mx) * speed;
    // en l'air, la glissade s'interrompt mais l'élan reste (vitesse conservée)
    if (this.slideT > 0 && !p.onGround) this.slideT = 0;
    const hasInput = ml > 0.05;
    const airborne = !p.onGround;
    if (this.mantleT > 0 && (p.knockT > 0 || p.dashT > 0)) this.mantleT = 0;
    if (this.mantleT > 0) {
      // franchissement de rebord : la vitesse est pilotée par updateMantle
    } else if (p.knockT > 0) {
      // projeté : la vitesse imposée l'emporte sur les commandes
      p.knockT = Math.max(0, p.knockT - dt);
      const k = p.knockT / 0.45;
      p.vel.x = p.knockV.x * k;
      p.vel.z = p.knockV.z * k;
    } else if (this.slideT > 0) {
      this.slideT -= dt;
      // frottement faible : on glisse loin ; en deçà de la marche, la glissade s'achève
      this.slideV = Math.max(0, this.slideV - SLIDE_FRICTION * dt);
      if (this.slideV < baseSpeed * 0.9 && this.slideT < 0.8) this.slideT = 0;
      // on infléchit légèrement la direction avec gauche/droite
      this.slideDir.x += rx * mx * SLIDE_STEER * dt;
      this.slideDir.z += rz * mx * SLIDE_STEER * dt;
      this.slideDir.normalize();
      p.vel.x = this.slideDir.x * this.slideV;
      p.vel.z = this.slideDir.z * this.slideV;
    } else if (!airborne) {
      // au sol : démarrage et arrêt progressifs (sans devenir glissant)
      const reversing = hasInput && p.vel.x * wantX + p.vel.z * wantZ < 0;
      const k = hasInput ? Math.max(GROUND_ACCEL_MIN, s.accel * (reversing ? GROUND_TURN : GROUND_ACCEL)) : Math.max(GROUND_DECEL_MIN, s.accel * GROUND_DECEL);
      const a = Math.min(1, k * dt);
      p.vel.x += (wantX - p.vel.x) * a;
      p.vel.z += (wantZ - p.vel.z) * a;
    } else {
      // en l'air : on infléchit sa trajectoire sans perdre l'élan (la vitesse acquise n'est jamais freinée)
      const w = Math.hypot(wantX, wantZ);
      if (hasInput && w > 0.01) {
        const ux = wantX / w;
        const uz = wantZ / w;
        const cur = p.vel.x * ux + p.vel.z * uz;
        const add = Math.min(Math.max(0, w - cur), AIR_ACCEL * Math.min(1, ml) * dt);
        const before = Math.hypot(p.vel.x, p.vel.z);
        p.vel.x += ux * add;
        p.vel.z += uz * add;
        const lim = Math.max(before, w);
        const now = Math.hypot(p.vel.x, p.vel.z);
        if (now > lim) {
          p.vel.x *= lim / now;
          p.vel.z *= lim / now;
        }
      } else {
        const d = Math.max(0, 1 - AIR_DRAG * dt);
        p.vel.x *= d;
        p.vel.z *= d;
      }
    }
    this.crouchK += ((this.slideT > 0 ? 1 : 0) - this.crouchK) * Math.min(1, dt * 12);

    if (p.dashT > 0) {
      p.dashT -= dt;
      this.slideT = 0;
      this.mantleT = 0;
      p.vel.copy(p.dashDir).multiplyScalar(50);
      // dégâts de traversée
      if (s.dashDamage > 0)
        for (const e of this.g.enemies) {
          if (e.dead || p.dashHit.has(e.id)) continue;
          if (Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < e.radius + 1.4) {
            p.dashHit.add(e.id);
            this.g.combat.applyDamage(e, s.dashDamage * s.damage, false, false, e.bodyCenter(new THREE.Vector3()), null);
          }
        }
      if (p.dashT <= 0) p.vel.multiplyScalar(0.25);
    }

    // déplacement en sous-pas (le saut phasique va très vite) + garde-fou anti-mur
    const prevX = p.pos.x;
    const prevZ = p.pos.z;
    if (this.mantleT > 0) {
      this.updateMantle(dt);
    } else {
      const travel = Math.hypot(p.vel.x, p.vel.z) * dt;
      const steps = Math.max(1, Math.ceil(travel / 0.2));
      const c = { x: p.pos.x, z: p.pos.z };
      for (let k = 0; k < steps; k++) {
        c.x += (p.vel.x * dt) / steps;
        c.z += (p.vel.z * dt) / steps;
        collideCircle(level, c, PLAYER_R, p.pos.y);
      }
      const ci = Math.floor(c.x / CELL);
      const cj = Math.floor(c.z / CELL);
      const cellHere = cellAt(level, ci, cj);
      if (cellHere !== Cell.Floor && !(cellHere === Cell.Crate && p.pos.y >= CRATE_HEIGHT - 0.05)) {
        c.x = prevX;
        c.z = prevZ;
        p.dashT = 0;
      }
      p.pos.x = c.x;
      p.pos.z = c.z;
      // contre un mur : la vitesse suit le mouvement réel (on glisse le long, sans « pousser » dans le vide)
      if (p.dashT <= 0 && p.knockT <= 0 && travel > 0.005) {
        const mvx = (p.pos.x - prevX) / dt;
        const mvz = (p.pos.z - prevZ) / dt;
        const moved = Math.hypot(mvx, mvz);
        const want = travel / dt;
        if (moved < want * 0.6) {
          p.vel.x = mvx;
          p.vel.z = mvz;
          if (this.slideT > 0 && moved < want * 0.3) this.slideT = 0;
        }
      }
    }

    // saut et gravité (les caisses servent de plateformes)
    const gh = this.mantleT > 0 ? p.pos.y : groundHeight(level, p.pos.x, p.pos.z, PLAYER_R);
    this.coyote = p.onGround ? COYOTE : Math.max(0, this.coyote - dt);
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    if (input.wasPressed(K.jump, 'act:jump')) this.jumpBuf = JUMP_BUFFER;
    if (this.jumpBuf > 0 && (p.onGround || (this.coyote > 0 && p.vy <= 0)) && this.mantleT <= 0) {
      p.vy = 7 * s.jumpMul;
      p.onGround = false;
      this.coyote = 0;
      this.jumpBuf = 0;
      // saut en glissade : on garde toute la vitesse (la glissade s'arrête, l'élan continue)
      if (this.slideT > 0) {
        this.slideT = 0;
        this.slideCd = Math.min(this.slideCd, 0.5);
        this.g.trauma = Math.min(1, this.g.trauma + 0.05);
      }
    }
    if (this.mantleT <= 0) {
      p.vy -= GRAVITY * this.g.gravityMul * dt;
      p.pos.y += p.vy * dt;
      // franchissement : en l'air face à une caisse (dans le sens où l'on pousse), on se hisse dessus
      if (!p.onGround && p.pos.y > 0.25 && p.pos.y < CRATE_HEIGHT && hasInput && p.knockT <= 0 && p.dashT <= 0) {
        const wl = Math.hypot(wantX, wantZ);
        const dx = wl > 0.01 ? wantX / wl : fx;
        const dz = wl > 0.01 ? wantZ / wl : fz;
        const reach = PLAYER_R + 0.35 + Math.min(0.35, Math.hypot(p.vel.x, p.vel.z) * 0.03);
        const ax = p.pos.x + dx * reach;
        const az = p.pos.z + dz * reach;
        if (cellAt(level, Math.floor(ax / CELL), Math.floor(az / CELL)) === Cell.Crate) this.startMantle(dx, dz, reach);
      }
    }
    if (this.mantleT <= 0 && p.pos.y <= gh) {
      if (!p.onGround && p.vy < -6) {
        p.landDip = Math.min(0.25, -p.vy * 0.02);
        audio.play('land', 0.7);
      } else if (!p.onGround && p.vy < -3) {
        // petit tassement à la réception d'un saut ordinaire
        p.landDip = Math.max(p.landDip, Math.min(0.1, -p.vy * 0.012) * Math.min(1, this.g.meta.settings.shake * 2));
        audio.play('land', 0.35);
      }
      p.pos.y = gh;
      p.vy = 0;
      p.onGround = true;
    } else if (this.mantleT <= 0 && p.pos.y > gh + 0.05) p.onGround = false;

    // pas
    const hs = Math.hypot(p.vel.x, p.vel.z);
    if (p.onGround && hs > 1) {
      const before = p.stepT;
      p.stepT += dt * hs * 0.32;
      if (before < 0.5 && p.stepT >= 0.5) audio.play('step', 0.8);
      if (p.stepT > 1) {
        p.stepT -= 1;
        audio.play('step', 0.8);
      }
    }
    p.landDip = Math.max(0, p.landDip - dt * 1.2);

    // caméra
    this.g.trauma = Math.max(0, this.g.trauma - dt * 1.6);
    const shake = this.g.trauma * this.g.trauma * this.g.meta.settings.shake;
    const tt = this.g.time * 30;
    const bob = p.onGround ? Math.sin(p.stepT * Math.PI * 2) * 0.045 * Math.min(1, hs / 6) : 0;
    // accompagnement discret (désactivé avec « Secousses d'écran » à 0) : roulis en courbe et en glissade,
    // balancement de marche. Réduit à la mire pour ne pas gêner le tir.
    const fxK = Math.min(1, this.g.meta.settings.shake) * (1 - this.aimK * 0.8);
    const latV = p.vel.x * rx + p.vel.z * rz; // vitesse vers la droite
    let leanT = (-latV / 8) * LEAN_MAX;
    if (this.slideT > 0) leanT += -(mx * 0.5 + 0.35 * Math.sign(mx)) * LEAN_SLIDE;
    leanT = clamp(leanT, -LEAN_SLIDE * 1.4, LEAN_SLIDE * 1.4);
    this.lean += (leanT - this.lean) * Math.min(1, dt * 7);
    this.swayK += ((p.onGround && hs > 1 && this.slideT <= 0 ? Math.min(1, hs / 7) : 0) - this.swayK) * Math.min(1, dt * 8);
    const sway = Math.sin(p.stepT * Math.PI * 2 + Math.PI / 2) * this.swayK * fxK;
    const rollFx = fxK * this.lean + sway * 0.006;
    this.g.camera.position.set(
      p.pos.x + Math.sin(tt * 1.1) * shake * 0.08 + rx * sway * 0.012,
      p.pos.y + EYE + bob - p.landDip - this.crouchK * 0.6 + Math.sin(tt * 1.7 + 3) * shake * 0.08,
      p.pos.z + rz * sway * 0.012,
    );
    p.kick = Math.max(0, p.kick - dt * (2 + p.kick * 12));
    // l'épaule encaisse : la vue recule dans l'axe du regard puis revient (suit le réglage de secousse)
    springStep(this.body, this.bodySnap, 0.9, dt);
    const back = clamp(this.body.x, -0.02, 0.1) * Math.min(1, this.g.meta.settings.shake);
    if (back) {
      const cp = Math.cos(p.pitch);
      this.g.camera.position.x += Math.sin(p.yaw) * cp * back;
      this.g.camera.position.z += Math.cos(p.yaw) * cp * back;
      this.g.camera.position.y -= Math.sin(p.pitch) * back;
    }
    this.g.camera.rotation.set(clamp(p.pitch + p.kick, -1.5, 1.5) + Math.sin(tt * 1.3 + 1) * shake * 0.04, p.yaw + Math.sin(tt * 0.9 + 2) * shake * 0.04, Math.sin(tt * 0.7) * shake * 0.05 + rollFx);

    // timers
    p.invulnT = Math.max(0, p.invulnT - dt);
    p.bonusShotT = Math.max(0, p.bonusShotT - dt);
    if (p.abilityT > 0) p.abilityT = Math.max(0, p.abilityT - dt);
    if (p.abilityActiveT > 0) p.abilityActiveT = Math.max(0, p.abilityActiveT - dt);
    p.spreadBloom = Math.max(0, p.spreadBloom - dt * 0.12);

    // régénération
    if (s.regen > 0 && p.hp < s.maxHp) this.g.combat.heal(s.regen * dt, false);
    if (p.shieldDelay > 0) p.shieldDelay -= dt;
    else if (p.shield < s.shieldMax) p.shield = Math.min(s.shieldMax, p.shield + s.shieldRegen * dt);

    // arme
    const ars = this.g.arsenal;
    if (input.wasPressed(K.swap, 'Wheel', 'act:swap')) ars.swap();
    if (input.wasPressed('Digit1')) ars.swap(0);
    if (input.wasPressed('Digit2')) ars.swap(1);
    ars.updateRotor(dt);
    const w = ars.weapon;
    // reliquat de l'intervalle écoulé (tir akimbo à cadence très élevée : on ne perd pas le dépassement)
    this.fireCarry = Math.max(-0.034, Math.min(0, p.fireT - dt));
    p.fireT = Math.max(0, p.fireT - dt);
    if (p.reloadT > 0) {
      p.reloadT -= dt;
      if (p.reloadT <= 0) ars.finishReload();
    }
    if (input.wasPressed(K.reload, 'act:reload') && w.kind !== 'melee' && ars.rotorT <= 0 && p.ammo < p.mag && p.reloadT <= 0 && ars.canReload()) this.reload();
    // mitrailleuse rotative : montée en régime
    if (w.kind === 'minigun') ars.spin = firing && p.reloadT <= 0 ? Math.min(1, ars.spin + dt / (w.spinUp ?? 0.7)) : Math.max(0, ars.spin - dt * 1.5);
    if (this.g.viewModel) this.g.viewModel.spinSpeed = w.kind === 'minigun' ? ars.spin : 0;
    if (firing && p.reloadT <= 0 && p.fireT <= 0) {
      if (p.ammo > 0) {
        if (w.kind !== 'minigun' || ars.spin > 0.15) if (w.auto || !p.triggerHeld) this.g.combat.fire();
      } else {
        if (!p.triggerHeld) audio.play('empty');
        if (ars.canReload()) this.reload();
        else if (!p.triggerHeld) {
          this.g.hud.notify(tr('Plus de munitions : retour à l\'arme principale'), '#ff8a3d', 2);
          ars.swap(0);
        }
      }
    }
    // en tir automatique, la gâchette est « relâchée » entre deux coups (armes semi-automatiques)
    p.triggerHeld = firing && !autoOnly;
    // grenade
    if (input.wasPressed(K.grenade, 'act:grenade') && ars.grenades > 0) this.throwGrenade();

    // capacité
    if (input.wasPressed(K.ability, 'act:ability') && p.abilityT <= 0) this.useAbility(mx, mz);

    const ready = 1 - p.fireT / (60 / (w.rpm * s.fireRate));
    this.g.viewModel?.update(dt, hs, look, ready, this.sprinting, this.aimK);
  }

  /** Début d'un franchissement de rebord : on se hisse sur la caisse en ~0,3 s en gardant son élan. */
  private startMantle(dx: number, dz: number, reach: number) {
    const p = this.g.p;
    const level = this.g.level!;
    // trouve le bord de la caisse le long de la direction, puis vise un point franchement dessus
    let edge = reach;
    for (let d = 0.05; d <= reach; d += 0.05) {
      if (cellAt(level, Math.floor((p.pos.x + dx * d) / CELL), Math.floor((p.pos.z + dz * d) / CELL)) === Cell.Crate) {
        edge = d;
        break;
      }
    }
    let inward = edge + PLAYER_R + 0.12;
    // reste sur la caisse même si elle est étroite à cet endroit
    while (inward > edge + 0.2 && cellAt(level, Math.floor((p.pos.x + dx * inward) / CELL), Math.floor((p.pos.z + dz * inward) / CELL)) !== Cell.Crate) inward -= 0.1;
    this.mantleFrom.copy(p.pos);
    this.mantleTo.set(p.pos.x + dx * inward, CRATE_HEIGHT + 0.02, p.pos.z + dz * inward);
    this.mantleDir.set(dx, 0, dz);
    this.mantleSpeed = Math.max(Math.hypot(p.vel.x, p.vel.z), 4);
    this.mantleT = MANTLE_TIME;
    this.jumpBuf = 0;
    this.slideT = 0;
    p.vy = 0;
    p.onGround = false;
  }

  private updateMantle(dt: number) {
    const p = this.g.p;
    this.mantleT = Math.max(0, this.mantleT - dt);
    const u = 1 - this.mantleT / MANTLE_TIME;
    // d'abord on monte, ensuite on avance : le mouvement d'un hissage
    const up = Math.min(1, u / 0.6);
    const fw = Math.max(0, (u - 0.35) / 0.65);
    const ease = (t: number) => t * t * (3 - 2 * t);
    p.pos.y = this.mantleFrom.y + (this.mantleTo.y - this.mantleFrom.y) * ease(up);
    p.pos.x = this.mantleFrom.x + (this.mantleTo.x - this.mantleFrom.x) * ease(fw);
    p.pos.z = this.mantleFrom.z + (this.mantleTo.z - this.mantleFrom.z) * ease(fw);
    p.vy = 0;
    p.vel.set(this.mantleDir.x * 3, 0, this.mantleDir.z * 3);
    if (this.mantleT <= 0) {
      // arrivée : on repart avec une bonne partie de l'élan
      const v = Math.min(this.mantleSpeed * 0.8, this.g.stats.moveSpeed * 1.2);
      p.vel.set(this.mantleDir.x * v, 0, this.mantleDir.z * v);
      p.pos.y = this.mantleTo.y;
      p.onGround = true;
      p.landDip = Math.max(p.landDip, 0.1 * Math.min(1, this.g.meta.settings.shake * 2));
      audio.play('land', 0.4);
    }
  }

  throwGrenade() {
    const g = this.g;
    g.arsenal.grenades--;
    const dir = new THREE.Vector3(0, 0.15, -1).applyQuaternion(g.camera.quaternion).normalize();
    const from = g.camera.position.clone().addScaledVector(dir, 0.6);
    g.grenades.throw(from, dir, GRENADE.speed, grenadeDamage(g.run!.floor) * g.stats.damage * g.stats.grenadeDamage, GRENADE.radius, GRENADE.fuse, false, '#ff5a1f');
    g.viewModel?.cast();
    audio.play('throw');
  }

  reload() {
    const p = this.g.p;
    if (p.reloadT > 0) return;
    const t = this.g.arsenal.weapon.reload * this.g.stats.reloadTime;
    p.reloadT = t;
    // l'animation joue ses propres sons (chargeur, cartouches, armement…)
    this.g.viewModel?.startReload(t, p.mag - p.ammo);
  }

  useAbility(mx: number, mz: number) {
    this.g.viewModel?.cast();
    const p = this.g.p;
    const s = this.g.stats;
    const ab = this.g.cls.ability;
    p.abilityT = p.abilityMax;
    if (ab.id === 'shield') {
      p.abilityActiveT = 6;
      p.shield = s.shieldMax;
      audio.play('ability');
      const c = this.g.p.pos.clone().setY(1);
      this.g.particles.emit(c.x, c.y, c.z, 60, new THREE.Color(this.g.cls.color), 10, 0.5, 0.3, 0);
      this.g.flashes.flash(c, this.g.cls.color, 30, 14, 0.4);
      for (const e of this.g.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z);
        if (d < 6) {
          const dir = new THREE.Vector3(e.pos.x - c.x, 0, e.pos.z - c.z).normalize();
          this.g.combat.applyDamage(e, 40 * s.abilityPower * s.damage, false, false, e.bodyCenter(new THREE.Vector3()), dir.multiplyScalar(3));
        }
      }
      this.g.trauma = Math.min(1, this.g.trauma + 0.4);
    } else if (ab.id === 'frenzy') {
      // Surrégime : chargeurs pleins, cadence et vitesse en hausse, aucune munition consommée
      p.abilityActiveT = 6 * s.abilityPower;
      p.reloadT = 0;
      p.ammo = p.mag;
      p.fireT = 0;
      audio.play('ability');
      this.g.trauma = Math.min(1, this.g.trauma + 0.2);
      const c = p.pos.clone().setY(1);
      this.g.particles.emit(c.x, c.y, c.z, 40, new THREE.Color(this.g.cls.color), 8, 0.5, 0.25, 2);
      this.g.flashes.flash(c, this.g.cls.color, 24, 10, 0.3);
    } else if (ab.id === 'rotor') {
      p.abilityActiveT = 3 * s.abilityPower;
      this.g.arsenal.startRotor(p.abilityActiveT);
      this.g.trauma = Math.min(1, this.g.trauma + 0.15);
    } else if (ab.id === 'dash') {
      const fx = -Math.sin(p.yaw);
      const fz = -Math.cos(p.yaw);
      const rx = Math.cos(p.yaw);
      const rz = -Math.sin(p.yaw);
      let dx = fx * mz + rx * mx;
      let dz = fz * mz + rz * mx;
      if (Math.hypot(dx, dz) < 0.1) {
        dx = fx;
        dz = fz;
      }
      p.dashDir.set(dx, 0, dz).normalize();
      p.dashT = 0.18 * Math.sqrt(s.abilityPower);
      p.invulnT = Math.max(p.invulnT, 0.35);
      p.bonusShotT = 2;
      p.dashHit.clear();
      audio.play('dash');
      this.g.particles.emit(p.pos.x, 1, p.pos.z, 30, new THREE.Color(this.g.cls.color), 4, 0.5, 0.2, 0);
    } else {
      audio.play('ability');
      for (let k = 0; k < s.turretCount; k++) {
        const a = p.yaw + (k - (s.turretCount - 1) / 2) * 0.8;
        const pos = { x: p.pos.x - Math.sin(a) * 1.5, z: p.pos.z - Math.cos(a) * 1.5 };
        collideCircle(this.g.level!, pos, 0.5);
        this.spawnTurret(pos.x, pos.z);
      }
    }
  }

  spawnTurret(x: number, z: number) {
    const g = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, metalness: 0.8, roughness: 0.4, flatShading: true });
    const glow = new THREE.MeshBasicMaterial({ color: this.g.cls.color });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.4, 0.8, 6), dark);
    base.position.y = 0.4;
    const head = new THREE.Group();
    head.position.y = 0.95;
    head.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.5), dark));
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), glow);
    eye.position.set(0, 0, -0.28);
    head.add(eye);
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.4), glow);
    barrel.position.set(0, -0.05, -0.4);
    head.add(barrel);
    g.add(base, head);
    g.position.set(x, 0, z);
    this.g.scene.add(g);
    this.g.particles.emit(x, 0.5, z, 20, new THREE.Color(this.g.cls.color), 4, 0.4, 0.2, 2);
    this.g.turrets.push({ group: g, head, pos: new THREE.Vector3(x, 0.95, z), life: 12 * Math.sqrt(this.g.stats.abilityPower), fireT: 0.3 });
  }

  updateTurrets(dt: number) {
    const s = this.g.stats;
    for (let k = this.g.turrets.length - 1; k >= 0; k--) {
      const t = this.g.turrets[k];
      t.life -= dt;
      if (t.life <= 0) {
        this.g.particles.emit(t.pos.x, t.pos.y, t.pos.z, 20, new THREE.Color(this.g.cls.color), 3, 0.4, 0.2, 4);
        this.g.scene.remove(t.group);
        this.g.turrets.splice(k, 1);
        continue;
      }
      t.fireT -= dt;
      let best: Enemy | null = null;
      let bd = 24;
      for (const e of this.g.enemies) {
        if (e.dead) continue;
        const d = e.pos.distanceTo(t.pos);
        if (d < bd) {
          const c = e.bodyCenter(new THREE.Vector3());
          if (!lineOfSight(this.g.level!, t.pos.x, t.pos.y, t.pos.z, c.x, c.y, c.z)) continue;
          bd = d;
          best = e;
        }
      }
      if (!best) {
        t.head.rotation.y += dt;
        continue;
      }
      const c = best.bodyCenter(new THREE.Vector3());
      t.head.rotation.y = Math.atan2(-(c.x - t.pos.x), -(c.z - t.pos.z));
      if (t.fireT <= 0) {
        t.fireT = 0.22;
        best.alert();
        this.g.beams.bolt(t.pos.clone().add(new THREE.Vector3(0, -0.05, 0)), c, this.g.cls.color, 4);
        audio.play('arc', 0.5, t.pos);
        this.g.combat.applyDamage(best, this.g.cls.weapon.damage * 1.1 * s.abilityPower * s.damage, false, false, c, null);
        if (s.chainChance > 0 && Math.random() < s.chainChance * 0.5 && !best.dead) this.g.combat.chainFrom(best, this.g.cls.weapon.damage * s.damage * 0.6, 1);
      }
    }
  }
}
