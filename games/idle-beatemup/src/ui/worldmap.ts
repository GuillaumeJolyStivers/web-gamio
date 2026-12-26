// Carte du monde : une nappe, un plat par région, reliés par un trajet de sauce. Chaque plat
// propose ses versions (V1, V2, V3…) : les rejouer ne remet rien à zéro.
// Écran de la Grande Tournée (grand prestige) et scène de passage d'une région à
// l'autre (et de version finie). Tout le texte vient de constantes ; la sauvegarde ne fournit que des
// nombres et des identifiants connus.

import { progressOf } from '../game/profile';
import './worldmap.css';
import { GASPARD_PORTRAIT, BAR_SKINS } from './healthbar';
import { CLOCHE, DISHES, LOCK, MACARON, TRAIL, caidPortrait } from './worldmap-art';
import { CAID_NAMES } from '../content/cosmetics';
import { REGIONS, REGION_LENGTH, WAVES_PER_STAGE, isRegionFree, stageLabel, waveRoles } from '../game/waves';
import { PERKS, effects, regionBoss, regionCaids, renownOf, toquesOf, canTour, worldFreed, type PerkId } from '../game/prestige';
import { ING_COLOR, ING_NAME, ING_TYPES, emptyLarder, rollIngredients, type IngType, type Larder } from '../game/ingredients';
import {
  MAX_VERSION, clearedIn, entryStage, isVersionDone, levelOf, openVersion, placeOf, stageAt, versionLoot,
} from '../game/versions';
import { COIN_GROWTH, fmt } from '../game/economy';
import type { SaveData } from '../core/save';

/** « le bistrot », « l’izakaya ». */
const the = (region: number): string => `${['le ', 'l’', 'la '][region]}${REGIONS[region].short.toLowerCase()}`;
const times = (n: number): string => `×${n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`;
/** Combien de fois plus de pièces rapportent `levels` niveaux de plus. */
const coinTimes = (levels: number): string => `×${fmt(COIN_GROWTH ** levels)}`;

const PER_POST = 4;
/** Assez grand pour que l'arrondi au hasard du butin donne sa moyenne. */
const SAMPLE = 1e6;

/**
 * Ingrédients moyens d'un tour de farm (vagues 1 à 9, sans caïd) à une étape, tirés des vraies vagues et du vrai
 * butin des ennemis. À la Passe, chaque ennemi (sauf le boss) vient d'une des 12 familles.
 */
function harvest(region: number, step: number, mul: number): Larder {
  const { families } = REGIONS[region];
  const family = families[step - 1];
  const out = emptyLarder();
  for (let wave = 1; wave < WAVES_PER_STAGE; wave++) {
    for (const role of waveRoles(wave)) {
      const from = family.mixed && role !== 'caid' ? families.slice(0, REGION_LENGTH - 1) : [family];
      for (const f of from) {
        for (const [type, n] of rollIngredients(f.roster[role].id, role, SAMPLE)) out[type] += (n / SAMPLE / from.length) * mul;
      }
    }
  }
  return out;
}

const about = (n: number): string => (n < 0.5 ? '<1' : fmt(Math.round(n)));
const dot = (type: IngType): string => `<i class="wm-ing" style="--c:${ING_COLOR[type]}"></i>`;

/** Sélecteur d'un bouton de la carte, pour lui rendre le focus après un nouveau rendu. */
function keyOf(el: HTMLElement | null): string | undefined {
  const d = el?.dataset;
  if (!d?.wm) return undefined;
  return `[data-wm="${d.wm}"]` + (['region', 'version', 'step', 'ing'] as const)
    .filter((k) => d[k] !== undefined && (k !== 'version' || d.wm === 'ver' || d.wm === 'go'))
    .map((k) => `[data-${k}="${d[k]}"]`).join('');
}

/** Ce que la Grande Tournée remet à zéro, et ce qu'elle laisse. */
function losses(save: SaveData, perk: PerkId | null): { lost: string[]; kept: string[] } {
  const has = (p: PerkId) => perk === p || save.perks.includes(p);
  const iris = save.heroes.iris.met;
  const noe = save.heroes.noe.met;
  const lost = [noe ? 'Les pièces et les améliorations des trois héros' : iris ? 'Les pièces et les améliorations des deux héros' : 'Les pièces et toutes les améliorations', 'Les stages : retour au stage 1-1, trois restaurants à libérer', 'Les versions des restaurants (V2, V3…) : tout repart en V1', 'Les étoiles et la Carte du chef', 'Les ingrédients du garde-manger'];
  const kept = ['Les apparences et les barres de vie', 'Les fiches-recettes et la maîtrise des coups', 'Le Vestiaire : talents, builds, attitudes', 'Le record, les KO et les fermetures'];
  (has('memoire') ? kept : lost).push('Les coups cuisinés, la chaîne et ses emplacements');
  if (has('casier')) {
    kept.push(noe ? 'Le couteau de Gaspard, les pistolets d’Iris et la paire de Noé, bridés au stage atteint' : iris ? 'Le couteau de Gaspard et les pistolets d’Iris, bridés au stage atteint' : 'Le couteau porté, bridé au stage atteint');
    lost.push('Tout le reste de l’équipement (les looks restent)');
  } else lost.push(noe ? 'Tout l’équipement, celui d’Iris et de Noé compris (les looks restent)' : iris ? 'Tout l’équipement, celui d’Iris compris (les looks restent)' : 'Tout l’équipement (les looks restent)');
  if (save.heroes.iris.met) {
    kept.push('Iris : ses apparences, ses sauces apprises et leur maîtrise, son carnet');
    lost.push('Iris elle-même, jusqu’au prochain Pot-au-feu Suprême');
    if (!has('memoire')) lost.push('Les emplacements de sauce d’Iris');
  }
  if (noe) {
    kept.push('Noé : ses apparences, sa maîtrise, ses talents et ses fiches');
    lost.push('Noé lui-même, jusqu’au Jardin de la Cambuse');
    if (!has('memoire')) lost.push('Les gestes cuisinés de Noé et ses emplacements');
  }
  return { lost, kept };
}

const perkName = (id: PerkId) => PERKS.find((p) => p.id === id)!.name;

export interface WorldMapHooks {
  save: () => SaveData;
  /** `step` (1 à 13) : étape choisie ; libérée, on y reste pour récolter. */
  travel: (region: number, version: number, step?: number) => void;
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
  /** Version affichée sur chaque plat : un choix de lecture, c'est le bouton qui part. */
  private picked: number[] = [];
  /** Téléphone : restaurant montré (un seul à la fois dans le tiroir). */
  private resto = 0;
  /** Étape choisie sur chaque plat (aucune : « Aller jouer » comme d'habitude). */
  private spot: (number | undefined)[] = [];
  /** Ingrédient cherché, et filtre déplié ou non. */
  private want: IngType | null = null;
  private seeking = false;
  /** Annonce de l'étape choisie (lecteurs d'écran). */
  private live = Object.assign(document.createElement('p'), { className: 'wm-live' });
  /** Stage au dernier rendu : le combat continue sous la carte. */
  private shown = 0;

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
    this.picked = [];
    this.spot = [];
    this.want = null;
    this.seeking = false;
    this.live.setAttribute('aria-live', 'polite');
    this.live.textContent = '';
    this.resto = Math.max(0, Math.min(REGIONS.length - 1, placeOf(this.hooks.save().stage).region));
    this.root.hidden = false;
    this.render();
    const scroll = this.root.querySelector<HTMLElement>('.wm-scroll')!;
    scroll.scrollTop = 0;
    const here = placeOf(this.hooks.save().stage).region;
    const go = this.root.querySelector<HTMLElement>(`.wm-go[data-region="${here}"]`)
      ?? this.root.querySelector<HTMLElement>('.wm-go:not([disabled])');
    go?.focus({ preventScroll: true });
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
    if (this.root.hidden) return;
    // Stage passé sous la carte : les plats suivent, sans perdre le focus ni le défilement.
    if (this.hooks.save().stage !== this.shown && !this.tourStep) this.refresh();
    if (!this.auto) return;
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
    else if (act === 'go') {
      const region = Number(b.dataset.region);
      if (b.dataset.step) this.hooks.travel(region, Number(b.dataset.version), Number(b.dataset.step));
      else this.hooks.travel(region, Number(b.dataset.version));
    } else if (act === 'step' || act === 'unstep') this.choose(Number(b.dataset.region), Number(b.dataset.step));
    else if (act === 'resto') this.show(Number(b.dataset.region));
    else if (act === 'seek' || act === 'ing') this.search(act, b.dataset.ing as IngType | undefined);
    else if (act === 'ver' || act === 'prev' || act === 'next') this.pick(act, Number(b.dataset.region), Number(b.dataset.version));
    else if (act === 'tour' && canTour(save)) this.step(1, '[data-perk], [data-wm="ask"]');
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
    else if (act === 'leave' && this.tourStep === 3 && canTour(save)) this.hooks.grandTour(this.perk);
  }

  /** Téléphone : un autre restaurant ; les plats sont déjà là, on change seulement celui qu'on voit. */
  private show(region: number): void {
    this.resto = region;
    this.hooks.blip(1.1);
    for (const a of this.root.querySelectorAll<HTMLElement>('.wm-region')) a.classList.toggle('vu', Number(a.dataset.dish) === region);
    for (const t of this.root.querySelectorAll<HTMLElement>('[data-wm="resto"]')) t.setAttribute('aria-pressed', String(Number(t.dataset.region) === region));
    this.root.querySelector('.wm-scroll')!.scrollTop = 0;
  }

  /** Autre version affichée : seul le plat concerné est redessiné, le focus reste en place. */
  private pick(act: string, region: number, version: number): void {
    this.picked[region] = version;
    this.spot[region] = undefined;
    this.hooks.blip(1.1);
    this.redraw(region, `[data-wm="${act}"]${act === 'ver' ? `[data-version="${version}"]` : ''}`);
  }

  /** Choisit une étape ; la retoucher (ou ✕) annule le choix. */
  private choose(region: number, step: number): void {
    const on = this.spot[region] !== step;
    this.spot[region] = on ? step : undefined;
    this.hooks.blip(on ? 1.25 : 0.85);
    this.redraw(region, `[data-wm="step"][data-step="${step}"]`);
    const dish = this.root.querySelector(`.wm-region[data-dish="${region}"]`)!;
    // La fiche grandit au-dessus du bouton collé : l'étape touchée ne doit pas passer dessous.
    const face = dish.querySelector(`.wm-face[data-step="${step}"]`);
    const under = face ? face.getBoundingClientRect().bottom + 6 - dish.querySelector('.wm-foot')!.getBoundingClientRect().top : 0;
    if (on && under > 0) this.root.querySelector('.wm-scroll')!.scrollTop += under;
    const el = dish.querySelector('.wm-spot');
    this.live.textContent = on && el ? el.getAttribute('data-say') : 'Choix d’étape annulé.';
  }

  /** Déplie le filtre, ou met un ingrédient en valeur (le retoucher l'enlève). */
  private search(act: string, type?: IngType): void {
    const focus = act === 'seek' ? '[data-wm="seek"]' : `[data-wm="ing"][data-ing="${type}"]`;
    if (act === 'seek') {
      this.seeking = !this.seeking;
      if (!this.seeking) this.want = null;
    } else this.want = this.want === type ? null : type!;
    this.hooks.blip(1.1);
    const top = this.root.querySelector<HTMLElement>('.wm-scroll')!.scrollTop;
    const side = this.root.querySelector<HTMLElement>('.wm-filter')!.scrollLeft;
    this.render();
    this.root.querySelector<HTMLElement>('.wm-scroll')!.scrollTop = top;
    this.root.querySelector<HTMLElement>('.wm-filter')!.scrollLeft = side;
    this.root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  }

  private redraw(region: number, focus?: string): void {
    const old = this.root.querySelector<HTMLElement>(`.wm-region[data-dish="${region}"]`);
    if (!old) return;
    const had = old.contains(document.activeElement);
    const box = document.createElement('div');
    box.innerHTML = this.region(this.hooks.save(), region);
    const fresh = box.firstElementChild as HTMLElement;
    old.replaceWith(fresh);
    if (!had || !focus) return;
    // Flèche arrivée au bout : le focus va sur la version choisie.
    const el = fresh.querySelector<HTMLElement>(`${focus}:not([disabled])`) ?? fresh.querySelector<HTMLElement>('[data-wm="ver"][aria-pressed="true"]');
    el?.focus({ preventScroll: true });
  }

  private refresh(): void {
    this.shown = this.hooks.save().stage;
    for (const r of REGIONS) this.redraw(r.index, keyOf(document.activeElement as HTMLElement | null));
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
    this.shown = save.stage;
    const dishes = REGIONS.map((r) => this.region(save, r.index)).join(`<div class="wm-trail">${TRAIL}</div>`);
    const soon = `<div class="wm-soon">${[0].map(() => `<div class="wm-cloche" role="img" aria-label="Région à venir">${CLOCHE}<span>Bientôt</span></div>`).join('')}</div>`;
    this.root.innerHTML =
      `<div class="wm-scroll"${this.tourStep ? ' inert' : ''}>` +
      `<header class="wm-head${this.seeking ? ' seeking' : ''}"><h2 id="wmTitle">La carte</h2><p>Les cuisines à reprendre, plat par plat.</p>` +
      `<button type="button" class="wm-seek" data-wm="seek" aria-expanded="${this.seeking}">Ingrédients <span aria-hidden="true">${this.seeking ? '▴' : '▾'}</span></button>` +
      `<div class="wm-restos wm-tel" role="group" aria-label="Restaurant">` +
      REGIONS.map((r) => `<button type="button" data-wm="resto" data-region="${r.index}" aria-pressed="${r.index === this.resto}">${r.short}</button>`).join('') +
      `</div>` +
      `<button type="button" class="wm-close" data-wm="close" aria-label="Fermer la carte" title="Fermer (Échap ou P)">✕</button></header>` +
      (this.auto ? `<p class="wm-auto" role="status">Retour au service dans <b>${Math.ceil(this.auto)}</b> s</p>` : '') +
      `<p class="wm-rule">${REGIONS.some((r) => openVersion(save.cleared, r.index) > 1)
        ? 'Rejouer en V2, V3… ne remet rien à zéro : ennemis plus forts, butin plus gros.'
        : 'Finis un restaurant pour le rejouer en V2 : rien n’est remis à zéro.'}</p>` +
      // Au téléphone le filtre est toujours là ; ailleurs, derrière « Ingrédients ».
      `<div class="wm-filter${this.seeking ? '' : ' wm-tel'}" role="group" aria-label="Chercher un ingrédient">` +
      ING_TYPES.map((t) => `<button type="button" data-wm="ing" data-ing="${t}" aria-pressed="${this.want === t}">${dot(t)}${ING_NAME[t]}</button>`).join('') +
      `</div>` +
      `<div class="wm-table">${dishes}<div class="wm-trail soon">${TRAIL}</div>${soon}</div>` +
      this.tourBand(save) +
      `</div>` +
      (this.tourStep ? this.tourScreen(save) : '');
    this.root.appendChild(this.live);
  }

  private region(save: SaveData, index: number): string {
    const r = REGIONS[index];
    const c = save.cleared;
    const open = openVersion(c, index);
    const here = placeOf(save.stage);
    const current = here.region === index && open > 0;
    const version = Math.max(1, Math.min(open || 1, this.picked[index] ?? (current ? here.version : open)));
    const done = isVersionDone(c, index, version) || (version === 1 && isRegionFree(index, save.won));
    const steps = done ? REGION_LENGTH : clearedIn(c, index, version);
    const ids = regionCaids(index);
    const beaten = (id: string, i: number) => i < steps || (version === 1 && save.won.includes(id));
    const count = ids.filter(beaten).length;
    const boss = regionBoss(index);
    const bar = BAR_SKINS.find((s) => s.world === r.id);
    const barWon = !!bar && progressOf(save).caids.has(boss);
    // Étapes atteintes : les libérées et la première qui reste.
    const reached = (i: number) => open > 0 && i <= steps;
    const asked = this.spot[index];
    const spot = asked !== undefined && reached(asked - 1) ? asked : undefined;
    const mul = effects(save.tree).ingredientMul * versionLoot(version).ingredients;
    const gives = ids.map((_, i) => (reached(i) ? harvest(index, i + 1, mul) : null));
    const best = this.want ? Math.max(0, ...gives.map((g) => g?.[this.want!] ?? 0)) : 0;
    const face = (i: number) => {
      const id = ids[i];
      const big = id === boss;
      const won = beaten(id, i);
      const name = won ? (CAID_NAMES[id] ?? REGIONS.flatMap((x) => x.families).find((f) => f.roster.caid.id === id)!.roster.caid.name).replace(/^(le |la |l’)/, (m) => m.toUpperCase().slice(0, 1) + m.slice(1)) : big ? 'Boss inconnu' : 'Caïd inconnu';
      const cls = `wm-face${big ? ' boss' : ''}${won ? ' won' : ''}`;
      const lbl = `<span class="wm-lbl wm-tel" aria-hidden="true">${i === REGION_LENGTH - 1 ? 'Passe' : `${Math.floor(i / PER_POST) + 1}-${(i % PER_POST) + 1}`}</span>`;
      const g = gives[i];
      if (!g) return `<span class="${cls}" role="img" aria-label="${name}, étape pas encore atteinte" title="${name}">${caidPortrait(id)}${lbl}</span>`;
      const n = this.want ? g[this.want] : 0;
      const mark = !this.want ? '' : n <= 0 ? ' none' : n >= best * 0.999 ? ' best' : '';
      const say = `${r.families[i].name}, stage ${stageLabel(stageAt(index, version, i + 1))}, ${name}${won ? ' vaincu' : ''}, ${i < steps ? 'libérée' : 'à libérer'}` +
        (n > 0 ? `, ${ING_NAME[this.want!]} : environ ${about(n)}` : '');
      return `<button type="button" class="${cls}${i < steps ? '' : ' next'}${mark}" data-wm="step" data-region="${index}" data-step="${i + 1}" ` +
        `aria-pressed="${spot === i + 1}" aria-label="${say}" title="${r.families[i].name}">${caidPortrait(id)}` +
        (n > 0 ? `<b class="wm-qty" style="--c:${ING_COLOR[this.want!]}" aria-hidden="true">${about(n)}</b>` : '') +
        `${lbl}</button>`;
    };
    // Une rangée par poste (4 familles), puis la Passe.
    const posts = r.postes.map((post, p) => {
      const first = p * PER_POST;
      const count = Math.min(PER_POST, REGION_LENGTH - first);
      return `<div class="wm-post" role="group" aria-label="${post}"><span>${post}</span><div>` +
        Array.from({ length: count }, (_, k) => face(first + k)).join('') + `</div></div>`;
    }).join('');
    const pips = ids.map((id, i) => `<i${beaten(id, i) ? ' class="on"' : ''}></i>`).join('');

    // Prestige du plat : une version finie, un macaron.
    let trophies = 0;
    for (let v = 1; v <= open; v++) if (isVersionDone(c, index, v) || (v === 1 && isRegionFree(index, save.won))) trophies++;
    const medals = !trophies ? '' :
      `<span class="wm-medals" role="img" aria-label="${trophies} version${trophies > 1 ? 's' : ''} finie${trophies > 1 ? 's' : ''}">` +
      (trophies <= 4 ? MACARON.repeat(trophies) : `${MACARON}<b>×${trophies}</b>`) + `</span>`;

    const status = !open ? 'verrou' : done ? 'libre' : 'cours';
    const stamp = !open ? 'Verrouillée' : done ? 'Libérée' : steps || version === 1 || (current && here.version === version) ? 'En cours' : 'Ouverte';

    const playing = current && here.version === version;
    const target = spot ? stageAt(index, version, spot) : playing ? save.stage : entryStage(c, index, version);
    const farm = !!spot && spot <= steps;
    const button = !open
      ? `<button type="button" class="wm-go" data-region="${index}" disabled>Libère d’abord ${index === 1 ? 'le bistrot' : 'la cuisine d’avant'}</button>`
      : `<button type="button" class="wm-go" data-wm="go" data-region="${index}" data-version="${version}"${spot ? ` data-step="${spot}"` : ''}>` +
        `${farm ? 'Farmer ici' : spot ? 'Aller jouer' : playing ? 'Reprendre' : done ? 'Rejouer' : 'Aller jouer'} <small>Stage ${stageLabel(target)}</small></button>`;

    // Téléphone, sans étape choisie : ce que rapporte celle où le bouton envoie.
    let now = '';
    if (open && !spot) {
      const step = placeOf(target).step;
      const got = harvest(index, step, mul);
      const list = ING_TYPES.filter((t) => got[t] > 0).sort((a, b) => got[b] - got[a]);
      now = `<p class="wm-now wm-tel"><b>${r.families[step - 1].name}</b><span>` +
        list.map((t) => `${ING_NAME[t]} ≈${about(got[t])}`).join(' · ') + ` par tour</span></p>`;
    }

    return (
      `<article class="wm-region ${status} gild${Math.min(3, trophies)}${spot ? ' picking' : ''}${index === this.resto ? ' vu' : ''}" data-dish="${index}" aria-label="${r.name}">` +
      `<div class="wm-dish">${open ? DISHES[index] ?? CLOCHE : CLOCHE}<span class="wm-stamp">${stamp}</span>${medals}</div>` +
      `<h3>${r.name}</h3>` +
      (open ? this.versions(save, index, open, version) : '') +
      `<div class="wm-progress" role="img" aria-label="${open ? `Version ${version} : ` : ''}${count} stages sur ${REGION_LENGTH}"><span class="wm-pips">${pips}</span><b>${count}/${REGION_LENGTH}</b></div>` +
      `<div class="wm-faces"><div class="wm-posts">${posts}</div></div>` +
      (open ? this.changes(index, version) : '') +
      (bar
        ? `<p class="wm-reward${barWon ? ' won' : ''}"><span class="wm-bar" style="--a:${bar.vars['--plate']};--b:${bar.vars['--edge']};--c:${bar.vars['--ok']}"><i></i></span>` +
          `<span><b>${bar.name}</b><small>${barWon ? 'Barre de vie gagnée (Vestiaire)' : 'Barre de vie : à gagner sur le boss'}</small></span></p>`
        : '') +
      `<div class="wm-foot">${spot ? this.spotCard(save, index, version, spot, gives[spot - 1]!) : now}${button}</div>` +
      `</article>`
    );
  }

  /** L'étape choisie : famille, stage, butin moyen d'un tour et stock du garde-manger. */
  private spotCard(save: SaveData, index: number, version: number, step: number, gives: Larder): string {
    const r = REGIONS[index];
    const family = r.families[step - 1];
    const post = r.postes[family.poste];
    const label = stageLabel(stageAt(index, version, step));
    const types = ING_TYPES.filter((t) => gives[t] > 0).sort((a, b) => gives[b] - gives[a]);
    const say = `${family.name}, ${post}, stage ${label}. Par tour : ` +
      types.map((t) => `${ING_NAME[t]} environ ${about(gives[t])}, en stock ${fmt(save.ingredients[t])}`).join(' ; ') + '.';
    return (
      `<div class="wm-spot" data-say="${say}">` +
      `<p><b>${family.name}</b><small>${family.mixed ? 'Toutes les familles' : post}</small></p>` +
      `<button type="button" class="wm-unstep" data-wm="unstep" data-region="${index}" data-step="${step}" aria-label="Annuler le choix de l’étape" title="Annuler le choix">✕</button>` +
      `<ul aria-label="Butin moyen d’un tour, et stock">` +
      types.map((t) => `<li${this.want === t ? ' class="want"' : ''}>${dot(t)}<span>${ING_NAME[t]}</span><b>≈${about(gives[t])}</b><small>stock ${fmt(save.ingredients[t])}</small></li>`).join('') +
      `</ul></div>`
    );
  }

  /** V1, V2… : les finies cochées, l'ouverte avec son compte, la suivante sous cadenas. */
  private versions(save: SaveData, index: number, open: number, version: number): string {
    // Au-delà de quatre pastilles : trois versions autour du choix, le cadenas, et des flèches.
    const many = open + 1 > 4;
    const first = many ? Math.max(1, Math.min(version - 1, open - 2)) : 1;
    const last = many ? first + 2 : open;
    const chips: string[] = [];
    for (let v = first; v <= last; v++) {
      const done = isVersionDone(save.cleared, index, v) || (v === 1 && isRegionFree(index, save.won));
      const n = clearedIn(save.cleared, index, v);
      chips.push(
        `<button type="button" class="wm-ver${done ? ' done' : ''}" data-wm="ver" data-region="${index}" data-version="${v}" aria-pressed="${v === version}" ` +
        `aria-label="Version ${v}, ${done ? 'finie' : `ouverte, ${n} stages sur ${REGION_LENGTH}`}">` +
        `<b>V${v}</b><small aria-hidden="true">${done ? '✓' : `${n}/${REGION_LENGTH}`}</small></button>`,
      );
    }
    const locked = open < MAX_VERSION;
    if (locked) {
      chips.push(`<span class="wm-ver locked" role="img" aria-label="Version ${open + 1} fermée : finis la V${open}" title="Finis la V${open}"><b>V${open + 1}</b>${LOCK}</span>`);
    }
    const arrow = (act: 'prev' | 'next', to: number, sign: string, label: string) =>
      `<button type="button" class="wm-arrow" data-wm="${act}" data-region="${index}" data-version="${to}" aria-label="${label}"${to < 1 || to > open ? ' disabled' : ''}>${sign}</button>`;
    return (
      `<div class="wm-versions" role="group" aria-label="Version affichée : ${REGIONS[index].short}">` +
      (many ? arrow('prev', version - 1, '‹', 'Version précédente') : '') +
      chips.join('') +
      (many ? arrow('next', version + 1, '›', 'Version suivante') : '') +
      `</div>` +
      (locked ? `<p class="wm-next">Finis la V${open} pour ouvrir la V${open + 1}</p>` : '')
    );
  }

  /** Ce que la version change par rapport à la V1 du même restaurant. */
  private changes(index: number, version: number): string {
    const from = levelOf(stageAt(index, version, 1));
    const to = levelOf(stageAt(index, version, REGION_LENGTH));
    const gap = from - levelOf(stageAt(index, 1, 1));
    const loot = versionLoot(version);
    const row = (name: string, value: string) => `<div><dt>${name}</dt><dd>${value}</dd></div>`;
    if (version === 1) return `<div class="wm-diff"><p>La V1, la référence</p><span>Ennemis niv. ${from}–${to} · butin de base</span></div>`;
    return (
      `<div class="wm-diff more"><p>La V${version} face à la V1</p><dl>` +
      row('Ennemis', `niv. ${from}–${to}`) +
      row('Pièces', coinTimes(gap)) +
      row('Objets', `+${gap} niv.`) +
      row('Ingrédients', times(loot.ingredients)) +
      row('Chance d’objet', times(loot.itemChance)) +
      `</dl></div>`
    );
  }

  /** Bandeau du bas : la Grande Tournée et les secrets déjà pris. */
  private tourBand(save: SaveData): string {
    const ready = canTour(save);
    const owned = save.perks.map(perkName).join(' · ');
    const left = REGIONS.filter((r) => !isRegionFree(r, save.won)).map((r) => r.short.toLowerCase());
    const reste = left.length > 1 ? `${left.slice(0, -1).join(', ')} et ${left[left.length - 1]}` : left.join('');
    const hint = ready
      ? worldFreed(save.won)
        ? 'Tout est libéré. Repars de zéro contre une toque d’or et un secret de maison.'
        : 'Ton droit d’avant la Cambuse tient toujours : une Tournée, quand tu veux. Ou libère-la d’abord.'
      : `Libère les trois restaurants pour partir en Grande Tournée (reste : ${reste}).`;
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
          `<button type="button" class="wm-btn" data-wm="cancel">Annuler</button><button type="button" class="wm-btn primary" data-wm="leave">Tout remettre à zéro</button></div></div>`;
    return (
      `<div class="wm-veil"><div class="wm-tour" role="dialog" aria-modal="true" aria-labelledby="wmTourTitle">` +
      `<h3 id="wmTourTitle">La Grande Tournée</h3>` +
      `<p class="wm-gain">Tu gagnes <b>1 toque d’or</b> (à dépenser : ${toques}) et la Renommée : attaque et pièces <b>+${Math.round((renownOf(save.grands + 1) - 1) * 100)} %</b>.</p>` +
      (save.heroes.iris.met ? `<p class="wm-note">${save.heroes.noe.met ? 'Iris et Noé repartent de leur côté. Ils te retrouveront en route : elle après le Pot-au-feu Suprême, lui au Jardin de la Cambuse.' : 'Iris repart de son côté. Elle te retrouvera après le Pot-au-feu Suprême.'}</p>` : '') +
      `<div class="wm-cols"><div class="lost"><h4>Tu perds</h4><ul>${list(lost)}</ul></div><div class="kept"><h4>Tu gardes</h4><ul>${list(kept)}</ul></div></div>` +
      (free ? `<h4 class="wm-pick">Un secret de maison, pour toujours</h4>` : '') +
      `<div class="wm-perks">${cards}</div>${confirm}</div></div>`
    );
  }
}

// --- Scène de passage ----------------------------------------------------------

export type SceneKind = 'bistrot' | 'izakaya' | 'monde' | 'version';

/** La version qui vient d'être finie. */
export interface VersionDone {
  region: number;
  version: number;
}

interface SceneText {
  kicker: string;
  title: string;
  lines: string[];
  /** Ce qui vient de s'ouvrir sur la carte. */
  open?: string;
}

const SCENES: Record<Exclude<SceneKind, 'version'>, SceneText> = {
  bistrot: {
    kicker: 'Région libérée',
    title: 'Le bistrot est à toi',
    lines: [
      'Le Pot-au-feu est retourné à feu doux. La cuisine est propre. Enfin, debout.',
      '« Je viens de la reprendre, et il faut déjà repartir. Quelqu’un arrosera le basilic ? »',
      'Arrivée à l’izakaya. Au comptoir, le poisson te regarde de travers.',
    ],
    open: 'Sur la carte : l’izakaya, et le bistrot en V2.',
  },
  izakaya: {
    kicker: 'Région libérée',
    title: 'L’izakaya est à toi',
    lines: [
      'Le Bol Sans Fond a un fond. Il suffisait de chercher.',
      '« On nous demande sur une plage. Un restaurant dans une épave. Tenu par des pirates. J’ai dit oui trop vite. »',
      'Arrivée à la Cambuse Échouée. L’équipage s’est réfugié dans le tonneau à farine.',
    ],
    open: 'Sur la carte : la Cambuse, et l’izakaya en V2.',
  },
  monde: {
    kicker: 'Les trois restaurants sont libres',
    title: 'Tournée générale !',
    lines: [
      'Le Commodore mijote à feu doux. L’équipage ressort du tonneau, blanc de farine.',
      '« Trois restaurants rendus à leurs casseroles. Personne n’a dit merci. Ça me va. »',
      'La Grande Tournée t’attend sur la carte. Quand tu veux. Ou jamais.',
    ],
    open: 'Sur la carte : la Cambuse se rejoue aussi en V2.',
  },
};

/** Ce que Gaspard en dit, à tour de rôle selon la version. */
const VERSION_QUIPS: string[][] = [
  [
    '« Même recette, plus de monde en salle. Les carottes ont pris des cours. »',
    '« J’ai resalé. Eux aussi. »',
    '« La deuxième fournée est toujours meilleure. C’est bien ça le problème. »',
  ],
  [
    '« Le bouillon a réduit. Ma patience aussi. »',
    '« Refaire un dashi, passe encore. Refaire un poulpe… »',
    '« Cuisson parfaite. Personne n’a goûté, ils couraient. »',
  ],
  [
    '« L’équipage redemande des accras. La mutinerie attendra. »',
    '« Deuxième marée. J’ai gardé mes chaussettes sèches. Une des deux. »',
    '« Ils sont revenus avec plus de noix de coco. Évidemment. »',
  ],
];

function versionText({ region, version }: VersionDone): SceneText {
  const name = `${REGIONS[region].short} V${version}`;
  const quips = VERSION_QUIPS[region] ?? VERSION_QUIPS[0];
  const next = version < MAX_VERSION;
  return {
    kicker: 'Version finie',
    title: name,
    lines: [
      `La Passe est tombée : ${the(region)} en V${version}, c’est fait.`,
      quips[(version - 1) % quips.length],
      next
        ? `La V${version + 1} est ouverte : ennemis plus forts, pièces ${coinTimes(REGION_LENGTH)} par rapport à la V${version}. Rien n’est remis à zéro.`
        : 'Il n’y a plus de version au-dessus. Assieds-toi.',
    ],
  };
}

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

  show(kind: SceneKind, done: VersionDone = { region: 0, version: 1 }): void {
    const t = kind === 'version' ? versionText(done) : SCENES[kind];
    const party = kind === 'monde'
      ? `<div class="wm-confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--d:${((i * 13) % 30) / 10}s;--c:${['#d23a22', '#f0c648', '#5fd06a', '#f4ecdc'][i % 4]}"></i>`).join('')}</div>`
      : '';
    this.left = SCENE_SECONDS;
    this.root.className = `wm-scene ${kind}`;
    this.root.innerHTML =
      `${party}<div class="wm-card"><p class="wm-kicker">${t.kicker}</p><h2>${t.title}</h2>` +
      (kind === 'version'
        ? `<div class="wm-feat gild${Math.min(3, done.version)}" aria-hidden="true"><div class="wm-dish">${DISHES[done.region] ?? CLOCHE}` +
          `<span class="wm-medals">${done.version <= 4 ? MACARON.repeat(done.version) : `${MACARON}<b>×${done.version}</b>`}</span></div>` +
          `<span class="wm-ver done"><b>V${done.version}</b><small>✓</small></span>` +
          (done.version < MAX_VERSION ? `<span class="wm-to">→</span><span class="wm-ver new"><b>V${done.version + 1}</b><small>ouverte</small></span>` : '') +
          `</div>`
        : kind === 'monde'
        ? `<div class="wm-road">${[0, 1, 2].map((i) => `<div class="wm-end">${DISHES[i]}</div>`).join('')}</div>`
        : `<div class="wm-road"><div class="wm-end">${DISHES[kind === 'bistrot' ? 0 : 1]}</div><div class="wm-way">${TRAIL}${TRAIL}<span class="wm-hero">${GASPARD_PORTRAIT}</span></div><div class="wm-end">${DISHES[kind === 'bistrot' ? 1 : 2] ?? CLOCHE}</div></div>`) +
      t.lines.map((l, i) => `<p class="wm-line" style="--i:${i}">${l}</p>`).join('') +
      (t.open ? `<p class="wm-opened">${t.open}</p>` : '') +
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
