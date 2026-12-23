// Carte du monde : une nappe, un plat par région, reliés par un trajet de sauce.
// Écran de la Grande Tournée (grand prestige) et scène de passage d'une région à
// l'autre. Tout le texte vient de constantes ; la sauvegarde ne fournit que des
// nombres et des identifiants connus.

import { progressOf } from '../game/profile';
import './worldmap.css';
import { GASPARD_PORTRAIT, BAR_SKINS } from './healthbar';
import { CLOCHE, DISHES, TRAIL, caidPortrait } from './worldmap-art';
import { CAID_NAMES } from '../content/cosmetics';
import { REGIONS, REGION_LENGTH, isRegionFree, regionOf, stageLabel } from '../game/waves';
import {
  PERKS, regionBoss, regionCaids, regionStatus, renownOf, toquesOf, travelStage, worldFreed, type PerkId, type RegionStatus,
} from '../game/prestige';
import type { SaveData } from '../core/save';

const STATUS: Record<RegionStatus, string> = { libre: 'Libérée', cours: 'En cours', verrou: 'Verrouillée' };

/** Ce que la Grande Tournée remet à zéro, et ce qu'elle laisse. */
function losses(save: SaveData, perk: PerkId | null): { lost: string[]; kept: string[] } {
  const has = (p: PerkId) => perk === p || save.perks.includes(p);
  const lost = ['Les pièces et toutes les améliorations', 'Les stages : retour au stage 1-1, deux cuisines à libérer', 'Les étoiles et la Carte du chef', 'Les ingrédients du garde-manger'];
  const kept = ['Les apparences et les barres de vie', 'Les fiches-recettes et la maîtrise des coups', 'Le Vestiaire : talents, builds, attitudes', 'Le record, les KO et les fermetures'];
  (has('memoire') ? kept : lost).push('Les coups cuisinés, la chaîne et ses emplacements');
  if (has('casier')) {
    kept.push('Le couteau porté, bridé au stage atteint');
    lost.push('Tout le reste de l’équipement (les looks restent)');
  } else lost.push('Tout l’équipement (les looks restent)');
  if (save.heroes.iris.met) {
    kept.push('Iris : ses apparences, ses sauces apprises et leur maîtrise, son carnet');
    lost.push('Iris elle-même, jusqu’au prochain Pot-au-feu Suprême');
    if (!has('memoire')) lost.push('Les emplacements de sauce d’Iris');
  }
  return { lost, kept };
}

const perkName = (id: PerkId) => PERKS.find((p) => p.id === id)!.name;

export interface WorldMapHooks {
  save: () => SaveData;
  travel: (region: number) => void;
  grandTour: (perk: PerkId | null) => void;
  close: () => void;
  blip: (pitch?: number) => void;
}

/** La carte ouverte toute seule après une scène se referme d'elle-même (s). */
const AUTO_CLOSE = 9;

export class WorldMap {
  readonly root: HTMLElement;
  private auto = 0;
  private perk: PerkId | null = null;
  /** 0 : écran fermé, 1 : ouvert, 2 : première confirmation, 3 : dernière. */
  private tourStep = 0;

  constructor(private hooks: WorldMapHooks) {
    this.root = document.createElement('section');
    this.root.id = 'worldmap';
    this.root.className = 'wm';
    this.root.setAttribute('aria-labelledby', 'wmTitle');
    this.root.hidden = true;
    document.body.appendChild(this.root);
    this.root.addEventListener('click', (e) => this.click(e));
    // Le moindre geste : la carte reste ouverte.
    for (const ev of ['pointerdown', 'wheel', 'touchstart'] as const) this.root.addEventListener(ev, () => this.stay(), { passive: true });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(auto = false): void {
    this.auto = auto ? AUTO_CLOSE : 0;
    this.tourStep = 0;
    this.perk = null;
    this.root.hidden = false;
    this.render();
    this.root.scrollTop = 0;
    this.root.querySelector<HTMLElement>('.wm-go:not([disabled])')?.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
    this.auto = 0;
  }

  /** Une action du joueur annule la fermeture automatique. */
  stay(): void {
    if (!this.auto) return;
    this.auto = 0;
    this.root.querySelector('.wm-auto')?.remove();
  }

  tick(dt: number): void {
    if (!this.auto || this.root.hidden) return;
    this.auto -= dt;
    const out = this.root.querySelector('.wm-auto b');
    if (out) out.textContent = String(Math.max(1, Math.ceil(this.auto)));
    if (this.auto <= 0) {
      this.auto = 0;
      this.hooks.close();
    }
  }

  /** Retour (Échap, B) : referme d'abord l'écran de la Grande Tournée. */
  back(): boolean {
    this.stay();
    if (!this.tourStep) return false;
    this.tourStep = 0;
    this.render();
    this.root.querySelector<HTMLElement>('[data-wm="tour"]')?.focus({ preventScroll: true });
    return true;
  }

  /** Zone où la manette et les flèches promènent le focus. */
  get focusRoot(): HTMLElement {
    return this.root.querySelector<HTMLElement>('.wm-tour') ?? this.root;
  }

  private click(e: Event): void {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-wm]');
    this.stay();
    if (!b || b.disabled) return;
    const act = b.dataset.wm;
    const save = this.hooks.save();
    if (act === 'close') this.hooks.close();
    else if (act === 'go') this.hooks.travel(Number(b.dataset.region));
    else if (act === 'tour' && worldFreed(save.won)) this.step(1, '[data-perk], [data-wm="ask"]');
    else if (act === 'perk') {
      const id = b.dataset.perk as PerkId;
      this.perk = this.perk === id ? null : id;
      this.tourStep = 1;
      this.hooks.blip(1.3);
      this.render();
      this.root.querySelector<HTMLElement>(`[data-perk="${id}"]`)?.focus({ preventScroll: true });
    } else if (act === 'ask') this.step(2, '[data-wm="cancel"]');
    else if (act === 'sure') this.step(3, '[data-wm="cancel"]');
    else if (act === 'cancel') this.back();
    else if (act === 'leave' && this.tourStep === 3 && worldFreed(save.won)) this.hooks.grandTour(this.perk);
  }

  private step(n: number, focus: string): void {
    this.tourStep = n;
    this.hooks.blip(n === 1 ? 1 : 0.7);
    this.render();
    const el = this.root.querySelector<HTMLElement>(focus);
    el?.focus({ preventScroll: true });
    if (n > 1) el?.scrollIntoView({ block: 'nearest' });
  }

  private render(): void {
    const save = this.hooks.save();
    const dishes = REGIONS.map((r) => this.region(save, r.index)).join(`<div class="wm-trail">${TRAIL}</div>`);
    const soon = `<div class="wm-soon">${[0, 1].map(() => `<div class="wm-cloche" role="img" aria-label="Région à venir">${CLOCHE}<span>Bientôt</span></div>`).join('')}</div>`;
    this.root.innerHTML =
      `<div class="wm-scroll"${this.tourStep ? ' inert' : ''}>` +
      `<header class="wm-head"><h2 id="wmTitle">La carte</h2><p>Les cuisines à reprendre, plat par plat.</p>` +
      `<button type="button" class="wm-close" data-wm="close" aria-label="Fermer la carte" title="Fermer (Échap ou P)">✕</button></header>` +
      (this.auto ? `<p class="wm-auto" role="status">Retour au service dans <b>${Math.ceil(this.auto)}</b> s</p>` : '') +
      `<div class="wm-table">${dishes}<div class="wm-trail soon">${TRAIL}</div>${soon}</div>` +
      this.tourBand(save) +
      `</div>` +
      (this.tourStep ? this.tourScreen(save) : '');
  }

  private region(save: SaveData, index: number): string {
    const r = REGIONS[index];
    const status = regionStatus(save.won, save.runBest, index);
    const freed = status === 'libre';
    const ids = regionCaids(index);
    const done = freed ? REGION_LENGTH : ids.filter((id) => save.won.includes(id)).length;
    const boss = regionBoss(index);
    const bar = BAR_SKINS.find((s) => s.world === r.id);
    const barWon = !!bar && progressOf(save).caids.has(boss);
    const face = (id: string, big = false) => {
      const won = freed || save.won.includes(id);
      const name = won ? CAID_NAMES[id].replace(/^(le |la |l’)/, (m) => m.toUpperCase().slice(0, 1) + m.slice(1)) : big ? 'Boss inconnu' : 'Caïd inconnu';
      return `<span class="wm-face${big ? ' boss' : ''}${won ? ' won' : ''}" role="img" aria-label="${name}${won ? ', vaincu' : ''}" title="${name}">${caidPortrait(id)}</span>`;
    };
    const current = regionOf(save.stage).index === index;
    const here = current ? save.stage : travelStage(save.won, save.runBest, index);
    const pips = Array.from({ length: REGION_LENGTH }, (_, i) => `<i${i < done ? ' class="on"' : ''}></i>`).join('');
    const button = status === 'verrou'
      ? `<button type="button" class="wm-go" disabled>Libère d’abord ${index === 1 ? 'le bistrot' : 'la cuisine d’avant'}</button>`
      : `<button type="button" class="wm-go" data-wm="go" data-region="${index}">${current ? 'Reprendre' : 'Aller jouer'} <small>Stage ${stageLabel(here)}</small></button>`;
    return (
      `<article class="wm-region ${status}" aria-label="${r.name}">` +
      `<div class="wm-dish">${status === 'verrou' ? CLOCHE : DISHES[index]}<span class="wm-stamp">${STATUS[status]}</span></div>` +
      `<h3>${r.name}</h3>` +
      `<div class="wm-progress" role="img" aria-label="${done} stages sur ${REGION_LENGTH}"><span class="wm-pips">${pips}</span><b>${done}/${REGION_LENGTH}</b></div>` +
      `<div class="wm-faces">${ids.slice(0, -1).map((id) => face(id)).join('')}${face(boss, true)}</div>` +
      (bar
        ? `<p class="wm-reward${barWon ? ' won' : ''}"><span class="wm-bar" style="--a:${bar.vars['--plate']};--b:${bar.vars['--edge']};--c:${bar.vars['--ok']}"><i></i></span>` +
          `<span><b>${bar.name}</b><small>${barWon ? 'Barre de vie gagnée (Vestiaire)' : 'Barre de vie : à gagner sur le boss'}</small></span></p>`
        : '') +
      button +
      `</article>`
    );
  }

  /** Bandeau du bas : la Grande Tournée et les secrets déjà pris. */
  private tourBand(save: SaveData): string {
    const ready = worldFreed(save.won);
    const owned = save.perks.map(perkName).join(' · ');
    const left = REGIONS.filter((r) => !isRegionFree(r, save.won)).map((r) => r.short.toLowerCase());
    const hint = ready
      ? 'Tout est libéré. Repars de zéro contre une toque d’or et un secret de maison.'
      : `Libère les deux cuisines pour partir en Grande Tournée (reste : ${left.join(' et ')}).`;
    return (
      `<footer class="wm-band${ready ? ' ready' : ''}"><div><b>La Grande Tournée</b><p>${hint}</p>` +
      (save.grands ? `<p class="wm-owned">${save.grands} Tournée${save.grands > 1 ? 's' : ''} · Renommée : attaque et pièces +${Math.round((renownOf(save.grands) - 1) * 100)} %${owned ? ` · ${owned}` : ''}</p>` : '') +
      `</div>` +
      (ready ? `<button type="button" class="wm-btn primary" data-wm="tour">Préparer la Tournée</button>` : '') +
      `</footer>`
    );
  }

  private tourScreen(save: SaveData): string {
    const toques = toquesOf(save.grands, save.perks) + 1;
    const { lost, kept } = losses(save, this.perk);
    const list = (items: string[]) => items.map((i) => `<li>${i}</li>`).join('');
    const cards = PERKS.map((p) => {
      const owned = save.perks.includes(p.id);
      const on = this.perk === p.id;
      return (
        `<button type="button" class="wm-perk${owned ? ' owned' : ''}${on ? ' on' : ''}" data-wm="perk" data-perk="${p.id}" aria-pressed="${on || owned}"${owned ? ' disabled' : ''}>` +
        `<b>${p.name}</b><span>${p.effect}</span><em>« ${p.desc} »</em><small>${owned ? 'Déjà à toi' : on ? 'Choisi · 1 toque d’or' : '1 toque d’or'}</small></button>`
      );
    }).join('');
    const free = PERKS.some((p) => !save.perks.includes(p.id));
    const confirm = this.tourStep === 1
      ? `<div class="wm-actions"><button type="button" class="wm-btn" data-wm="cancel">Pas maintenant</button>` +
        `<button type="button" class="wm-btn primary" data-wm="ask">Partir en Tournée</button></div>` +
        (free && !this.perk ? `<p class="wm-note">Sans secret choisi, ta toque d’or est gardée pour la prochaine fois.</p>` : '')
      : this.tourStep === 2
        ? `<div class="wm-confirm"><p><b>Tout recommencer depuis le stage 1-1 ?</b> Relis la colonne « Tu perds ».</p><div class="wm-actions">` +
          `<button type="button" class="wm-btn primary" data-wm="sure">Oui, j’ai lu</button><button type="button" class="wm-btn" data-wm="cancel">Annuler</button></div></div>`
        : `<div class="wm-confirm last"><p><b>Dernière confirmation.</b> Aucun retour en arrière.</p><div class="wm-actions">` +
          `<button type="button" class="wm-btn" data-wm="cancel">Annuler</button><button type="button" class="wm-btn primary" data-wm="leave">Fermer les deux cuisines</button></div></div>`;
    return (
      `<div class="wm-veil"><div class="wm-tour" role="dialog" aria-modal="true" aria-labelledby="wmTourTitle">` +
      `<h3 id="wmTourTitle">La Grande Tournée</h3>` +
      `<p class="wm-gain">Tu gagnes <b>1 toque d’or</b> (à dépenser : ${toques}) et la Renommée : attaque et pièces <b>+${Math.round((renownOf(save.grands + 1) - 1) * 100)} %</b>.</p>` +
      `<div class="wm-cols"><div class="lost"><h4>Tu perds</h4><ul>${list(lost)}</ul></div><div class="kept"><h4>Tu gardes</h4><ul>${list(kept)}</ul></div></div>` +
      (free ? `<h4 class="wm-pick">Un secret de maison, pour toujours</h4>` : '') +
      `<div class="wm-perks">${cards}</div>${confirm}</div></div>`
    );
  }
}

// --- Scène de passage ----------------------------------------------------------

export type SceneKind = 'bistrot' | 'monde';

interface SceneText {
  kicker: string;
  title: string;
  lines: string[];
}

const SCENES: Record<SceneKind, SceneText> = {
  bistrot: {
    kicker: 'Région libérée',
    title: 'Le bistrot est à toi',
    lines: [
      'Le Pot-au-feu est retourné à feu doux. La cuisine est propre. Enfin, debout.',
      '« Je viens de la reprendre, et il faut déjà repartir. Quelqu’un arrosera le basilic ? »',
      'Arrivée à l’izakaya. Au comptoir, le poisson te regarde de travers.',
    ],
  },
  monde: {
    kicker: 'Les deux cuisines sont libres',
    title: 'Tournée générale !',
    lines: [
      'Le Bol Sans Fond a un fond. Il suffisait de chercher.',
      '« Deux cuisines rendues à leurs casseroles. Personne n’a dit merci. Ça me va. »',
      'La Grande Tournée t’attend sur la carte. Quand tu veux. Ou jamais.',
    ],
  },
};

/** La scène s'efface seule : le jeu continue dessous. */
const SCENE_SECONDS = 12;

export class RegionScene {
  private root: HTMLElement;
  private left = 0;

  constructor(onSkip: () => void) {
    this.root = document.createElement('section');
    this.root.id = 'regionScene';
    this.root.className = 'wm-scene';
    this.root.setAttribute('aria-live', 'polite');
    this.root.hidden = true;
    document.body.appendChild(this.root);
    this.root.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('.wm-skip')) onSkip();
    });
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  show(kind: SceneKind): void {
    const t = SCENES[kind];
    const party = kind === 'monde'
      ? `<div class="wm-confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${((i * 13) % 30) / 10}s;--c:${['#d23a22', '#f0c648', '#5fd06a', '#f4ecdc'][i % 4]}"></i>`).join('')}</div>`
      : '';
    this.left = SCENE_SECONDS;
    this.root.className = `wm-scene ${kind}`;
    this.root.innerHTML =
      `${party}<div class="wm-card"><p class="wm-kicker">${t.kicker}</p><h2>${t.title}</h2>` +
      `<div class="wm-road"><div class="wm-end">${DISHES[0]}</div><div class="wm-way">${TRAIL}${TRAIL}<span class="wm-hero">${GASPARD_PORTRAIT}</span></div><div class="wm-end">${DISHES[1]}</div></div>` +
      t.lines.map((l, i) => `<p class="wm-line" style="--i:${i}">${l}</p>`).join('') +
      `<button type="button" class="wm-btn wm-skip">Passer</button><i class="wm-time" style="animation-duration:${SCENE_SECONDS}s"></i></div>`;
    this.root.hidden = false;
    this.root.querySelector<HTMLElement>('.wm-skip')!.focus({ preventScroll: true });
  }

  close(): void {
    this.root.hidden = true;
    this.root.innerHTML = '';
    this.left = 0;
  }

  /** Vrai quand la scène arrive à son terme. */
  tick(dt: number): boolean {
    if (this.root.hidden) return false;
    this.left -= dt;
    return this.left <= 0;
  }
}
