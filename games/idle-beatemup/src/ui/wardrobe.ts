// Le Vestiaire : écran plein de personnalisation, ouvert depuis le HUD ou la Pause.
// Aperçu 3D à gauche (en haut en portrait), réglages à droite (en bas). Le combat
// continue d'être simulé ; seul son dessin est suspendu, l'aperçu prend le canvas.

import './wardrobe.css';
import type { Engine } from '@babylonjs/core/Engines/engine';
import { HeroPreview, APERCU_ANGLE, type ApercuZone } from '../render/wardrobe-apercu';
import {
  CATEGORY_LABEL, COSMETIC_BY_ID, COSMETICS, HAIR_COLORS, PANOPLIES, applyPanoplie, colorOf, composeLook, conditionText, cosmeticsOf,
  unlocked, type Category, type Cosmetic, type LookChoice, type Progress,
} from '../content/cosmetics';
import { SLOTS, SLOT_LABEL, type Item, capItem } from '../game/gear';
import { MOVES } from '../game/moves';
import { CONDITIONS, TARGET_ROLES, type Rule } from '../game/rules';
import { ABILITIES, type Abilities } from '../game/abilities';
import { IRIS_ABILITIES } from '../game/iris';
import { stageLabel } from '../game/waves';
import { levelOf } from '../game/versions';
import { computeStats, statLines } from '../game/stats';
import { fmt } from '../game/economy';
import { BARS, BUILD_NAME_MAX, pointsOf, progressOf, resolveBuild, snapshot, type Build } from '../game/profile';
import { chainDps } from '../game/recommend';
import { BAR_SKINS, GASPARD_PORTRAIT, HealthBar } from './healthbar';
import { Color4 } from '@babylonjs/core/Maths/math.color';
import { BACKDROP } from './wardrobe-decor';
import { TALENT_BY_ID, TALENT_TREES, effectText, ranksOf, talentState, tkOf, type AnyTalentId, type TalentId } from '../game/talents';
import { withTalentStats } from '../game/talent-stats';
import { TalentTree } from './talent-tree';
import { NOE_LOOK_CATS, NoeWardrobe, type NoeCat } from './wardrobe-noe';
import { NoePanel, noeBuildClick, noeBuildsHtml } from './noe-chain';
import { NOE_BAR_HERO, NOE_PORTRAIT } from '../render/noe-portrait';
import { noePoints } from '../game/talents-noe-acts';
import { caidsBeaten } from '../game/profile';
import { irisPoints } from '../game/iris-shop';
import type { IrisTalentId } from '../game/talents-iris';
import { TONES, TONE_IDS, type Tone } from '../game/lines';
import type { SaveData } from '../core/save';
import { ComboEditor, type ComboHooks } from './combos';
import { GearPanel, type GearHooks } from './gear';
import { icon, outfitIcon, LOCK } from './wardrobe-icons';
import { IRIS_LOOK_CATS, IrisWardrobe } from './wardrobe-iris';
import { IRIS_BACKDROP } from './wardrobe-iris-art';
import { IrisPanel, type IrisPanelHooks } from './iris-panel';
import { IRIS_BAR_HERO } from '../render/iris-portrait';
import { irisUnlocked } from '../game/profile';

export interface WardrobeHooks {
  engine: Engine;
  save: () => SaveData;
  combos: ComboHooks;
  /** Équipement du héros choisi au Vestiaire (ui/gear-hooks.ts). */
  gearFor: (hero: () => 'gaspard' | 'iris' | 'noe') => GearHooks;
  iris: IrisPanelHooks;
  abilities: Abilities;
  /** Applique la configuration (chaîne, équipement, talents, apparence…) et sauvegarde. */
  changed: () => void;
  close: () => void;
  blip: (pitch?: number) => void;
}

type Tab = 'build' | 'talents' | 'look' | 'attitude';
const TABS: Tab[] = ['build', 'talents', 'look', 'attitude'];
/** Catégories du volet Apparence : les pièces, puis la barre de vie. */
type LookCat = Category | 'barre';
type Section = 'combo' | 'gear' | 'abilities' | 'stats' | 'builds';
type HeroPick = 'gaspard' | 'iris' | 'noe';
/** Noé n'a son Vestiaire que derrière `?noe`, et une fois arrivé. */
const NOE_PARAM = new URLSearchParams(location.search).has('noe');
const SECTIONS: [Section, string][] = [['builds', 'Mes builds'], ['combo', 'Chaîne'], ['gear', 'Équipement'], ['abilities', 'Capacités'], ['stats', 'Stats']];

const LOOK_CATS: LookCat[] = ['panoplie', 'coiffe', 'tenue', 'tablier', 'arme', 'coiffure', 'barbe', 'accessoire', 'barre'];
const ZONES: Partial<Record<LookCat, ApercuZone>> = { barre: 'corps', coiffe: 'tete', coiffure: 'tete', barbe: 'tete', arme: 'lame', tablier: 'corps', tenue: 'corps', accessoire: 'buste', panoplie: 'corps' };
/** Champ de couleur proposé sous chaque catégorie. */
const COLOR_FIELD: Partial<Record<Category, keyof LookChoice>> = {
  coiffe: 'coiffeColor', tenue: 'tenueColor', tablier: 'tablierColor', accessoire: 'accColor', arme: 'metal', coiffure: 'hairColor', barbe: 'hairColor',
};
const COLOR_LABEL: Partial<Record<keyof LookChoice, string>> = {
  coiffeColor: 'Couleur de la coiffe', tenueColor: 'Couleur de la veste', tablierColor: 'Couleur du tablier',
  accColor: 'Couleur de l’accessoire', metal: 'Métal de la lame', hairColor: 'Couleur des cheveux et de la barbe',
};

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
/** Noms de builds et d'objets viennent de la sauvegarde : jamais bruts dans le HTML. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class Wardrobe {
  private root = $('wardrobe');
  private view = $('wView');
  private body = $('wBody');
  private sub = $('wSub');
  private toastEl = $('wToast');
  private preview: HeroPreview | null = null;
  private tab: Tab = 'build';
  private section: Section = 'builds';
  private cat: LookCat = 'panoplie';
  /** Barres de vie réelles montrées en aperçu, et leur petite comédie. */
  private bars: HealthBar[] = [];
  private barT = 0;
  private backdrop = document.createElement('div');
  private tree: TalentTree | null = null;
  private compare: number | null = null;
  /** Bouton en attente d'une seconde pression (écraser, effacer). */
  private armed = '';
  private sig = '';
  private look = '';
  private idleT = 0;
  private poseT = 0;
  private toastT = 0;
  private refreshT = 0;
  /** Nouveautés affichées : marquées vues en quittant la liste. */
  private shownNew = new Set<string>();
  private combos: ComboEditor;
  private gearPanel: GearPanel;
  private hero: HeroPick = 'gaspard';
  private iris: IrisWardrobe;
  private irisPanel: IrisPanel;
  private noe: NoeWardrobe;
  private noePanel: NoePanel;
  private noeBox = document.createElement('div');

  constructor(private hooks: WardrobeHooks) {
    this.combos = new ComboEditor($('wCombo'), hooks.combos);
    this.gearPanel = new GearPanel($('wGear'), hooks.gearFor(() => this.hero));
    this.irisPanel = new IrisPanel($('wIris'), hooks.iris);
    this.iris = new IrisWardrobe(hooks.save, (t) => this.toast(t));
    this.noe = new NoeWardrobe(hooks.save, (t) => this.toast(t));
    // L'éditeur de gestes a son volet, à côté de ceux de Gaspard et d'Iris.
    this.noeBox.id = 'wNoe';
    this.noeBox.className = 'combo-panel';
    this.noeBox.hidden = true;
    $('wIris').after(this.noeBox);
    this.noePanel = new NoePanel(this.noeBox, { save: hooks.save, persist: () => hooks.changed(), blip: (p) => hooks.blip(p ?? 1), toast: (t) => this.toast(t) });
    $('wardrobeClose').addEventListener('click', () => hooks.close());
    this.root.querySelector('.w-face')!.innerHTML = GASPARD_PORTRAIT;
    // Le décor passe sous le canvas, qui est effacé en transparent autour de Gaspard.
    this.backdrop.className = 'w-backdrop';
    this.backdrop.innerHTML = BACKDROP;
    this.backdrop.hidden = true;
    document.body.prepend(this.backdrop);
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.body.addEventListener('change', (e) => this.onChange(e));
    this.body.addEventListener('keydown', (e) => {
      // Entrée valide le nom d'un build.
      if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.target.blur();
    });
  }

  get isOpen(): boolean {
    return this.preview !== null;
  }

  open(): void {
    if (this.preview) return;
    this.root.hidden = false;
    if (!irisUnlocked(this.hooks.save()) && this.hero === 'iris') this.hero = 'gaspard';
    if (this.hero === 'noe' && !this.hooks.save().heroes.noe.met) this.hero = 'gaspard';
    this.backdrop.hidden = false;
    this.armed = '';
    this.compare = null;
    this.iris.reset();
    this.toast('');
    this.mountPreview();
    this.syncHeroes();
    this.show(this.tab);
    // Au téléphone la croix est celle du tiroir : le focus va sur l'onglet ouvert.
    queueMicrotask(() => {
      if (document.body.classList.contains('tel')) this.root.querySelector<HTMLElement>('[data-wtab][aria-selected="true"]')?.focus({ preventScroll: true });
    });
  }

  private mountPreview(): void {
    this.preview?.dispose();
    this.preview = new HeroPreview(this.hooks.engine, { element: this.view, fond: '#2a1d17', pleinEcran: true, heros: this.hero });
    // Contournement : HeroPreview n'accepte qu'un fond opaque, or le décor est dessous.
    (this.preview as unknown as { bg: Color4 }).bg = new Color4(0, 0, 0, 0);
    this.preview.attach();
    this.backdrop.innerHTML = this.hero === 'iris' ? IRIS_BACKDROP : BACKDROP;
    this.view.setAttribute('aria-label', `Aperçu ${this.hero === 'iris' ? 'd’Iris' : this.hero === 'noe' ? 'de Noé' : 'de Gaspard'} : glisser ou flèches pour le faire tourner`);
    this.look = '';
    this.idleT = 0;
    this.poseT = 0;
    this.syncLook();
  }

  /** Les deux emplacements de héros ; avant son arrivée, le second ne dit rien. */
  private syncHeroes(): void {
    const slot = this.root.querySelectorAll<HTMLElement>('.w-hero')[1];
    const open = irisUnlocked(this.hooks.save());
    if (open && slot.dataset.hero !== 'iris') {
      slot.dataset.hero = 'iris';
      slot.classList.remove('locked');
      slot.removeAttribute('aria-disabled');
      slot.removeAttribute('aria-label');
      slot.innerHTML = `<span class="w-face">${IRIS_BAR_HERO.portrait}</span><span>Iris</span>`;
    } else if (!open && slot.dataset.hero !== '?') {
      slot.dataset.hero = '?';
      slot.classList.add('locked');
      slot.setAttribute('aria-disabled', 'true');
      slot.setAttribute('aria-label', 'Emplacement de héros verrouillé');
      slot.textContent = '?';
    }
    if (NOE_PARAM) this.syncNoeSlot();
    for (const b of this.root.querySelectorAll<HTMLElement>('.w-hero')) b.setAttribute('aria-pressed', String(b.dataset.hero === this.hero));
    this.root.classList.toggle('hero-noe', this.hero === 'noe');
    this.root.classList.toggle('hero-iris', this.hero === 'iris');
    this.backdrop.classList.toggle('iris', this.hero === 'iris');
    const gear = this.root.querySelector<HTMLElement>('[data-cam="lame"]')!;
    gear.textContent = this.hero === 'iris' ? 'Pistolets' : this.hero === 'noe' ? 'Couteaux' : 'Lame';
  }

  /** Le troisième emplacement de héros, ajouté quand Noé est là. */
  private syncNoeSlot(): void {
    const group = this.root.querySelector<HTMLElement>('.w-heroes')!;
    let slot = group.querySelector<HTMLElement>('[data-hero="noe"]');
    if (!this.hooks.save().heroes.noe.met) return void slot?.remove();
    if (slot) return;
    slot = document.createElement('button');
    slot.setAttribute('type', 'button');
    slot.className = 'w-hero';
    slot.dataset.hero = 'noe';
    slot.innerHTML = `<span class="w-face">${NOE_PORTRAIT}</span><span>Noé</span>`;
    group.append(slot);
  }

  private switchHero(hero: HeroPick): void {
    if (hero === this.hero) return;
    this.markSeen();
    this.hero = hero;
    this.armed = '';
    this.compare = null;
    this.iris.reset();
    this.sub.dataset.sig = '';
    this.mountPreview();
    this.syncHeroes();
    this.show(this.tab);
  }

  close(): void {
    if (!this.preview) return;
    this.markSeen();
    this.preview.dispose();
    this.preview = null;
    this.backdrop.hidden = true;
    this.dropBars();
    this.root.hidden = true;
  }

  /** À chaque image, à la place du rendu du jeu. `stick` : stick droit de la manette. */
  frame(dt: number, stick: { x: number; y: number }): void {
    const pv = this.preview;
    if (!pv) return;
    if (stick.x) pv.rotate(-stick.x * dt * 3);
    if (stick.y) pv.zoomBy(Math.exp(-stick.y * dt * 1.5));
    // La pose jouée (victoire figée) est relâchée, puis le repos choisi revient de temps en temps.
    if (this.poseT > 0) {
      this.poseT -= dt;
      if (this.poseT <= 0) pv.hero.stop();
    } else {
      this.idleT += dt;
      if (this.idleT > 7 && !pv.hero.busy) {
        const a = this.hero === 'iris' ? this.iris.attitude('repos') : this.hero === 'noe' ? this.noe.attitude('repos') : COSMETIC_BY_ID[this.profile.attitudes.repos]?.action;
        if (a) pv.play(a);
        this.idleT = 0;
      }
    }
    if (this.toastT > 0) {
      this.toastT -= dt;
      if (this.toastT <= 0) this.toastEl.textContent = '';
    }
    this.animateBars(dt);
    this.placeBackdrop();
    this.refreshT -= dt;
    if (this.refreshT <= 0) {
      this.refreshT = 0.25;
      this.refresh();
    }
    pv.render(dt);
  }

  private placeBackdrop(): void {
    const r = this.view.parentElement!.getBoundingClientRect();
    const css = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    if (this.backdrop.dataset.at === css) return;
    this.backdrop.dataset.at = css;
    this.backdrop.style.cssText = css;
  }

  private dropBars(): void {
    for (const b of this.bars) b.dispose();
    this.bars = [];
  }

  /** Après chaque reconstruction du volet : une vraie barre par emplacement prévu. */
  private mountBars(): void {
    this.dropBars();
    for (const el of this.body.querySelectorAll<HTMLElement>('[data-bar]')) {
      const bar = new HealthBar(el);
      if (el.dataset.barhero === 'iris') bar.setHero(IRIS_BAR_HERO);
      if (el.dataset.barhero === 'noe') bar.setHero(NOE_BAR_HERO);
      bar.setSkin(el.dataset.bar!);
      bar.update(100, 100, 0);
      this.bars.push(bar);
    }
  }

  /** La vie descend par à-coups, puis un soin la remonte : on voit la barre vivre. */
  private animateBars(dt: number): void {
    if (!this.bars.length) return;
    this.barT = (this.barT + dt) % 7;
    const steps = [100, 100, 74, 58, 33, 17, 100];
    const hp = steps[Math.floor(this.barT)];
    for (const b of this.bars) b.update(hp, 100, dt);
  }

  toast(text: string): void {
    this.toastEl.textContent = text;
    this.toastT = text ? 3.5 : 0;
  }

  private get profile() {
    return this.hooks.save().heroes.gaspard;
  }

  private worn(equipped = this.hooks.save().equipped): Item[] {
    const s = this.hooks.save();
    return SLOTS.map((sl) => s.items.find((i) => i.id === equipped[sl])).filter((i): i is Item => !!i).map((i) => (s.grands ? capItem(i, s.runBest) : i));
  }

  private syncLook(): void {
    const look = this.hero === 'iris' ? this.iris.look() : this.hero === 'noe' ? this.noe.look() : composeLook(this.worn(), this.profile.look);
    const sig = JSON.stringify(look);
    if (sig === this.look) return;
    this.look = sig;
    this.preview?.setLook(look);
  }

  private fresh(progress: Progress): Cosmetic[] {
    const seen = new Set(this.hooks.save().seen);
    return [...COSMETICS, ...BARS].filter((c) => c.unlock.type !== 'base' && !seen.has(c.id) && unlocked(c, progress));
  }

  private markSeen(): void {
    if (!this.shownNew.size) return;
    const s = this.hooks.save();
    for (const id of this.shownNew) if (!s.seen.includes(id)) s.seen.push(id);
    this.shownNew.clear();
    this.hooks.changed();
  }

  show(tab: Tab): void {
    if (tab !== this.tab) this.markSeen();
    this.tab = tab;
    this.armed = '';
    for (const b of this.root.querySelectorAll<HTMLElement>('[data-wtab]')) b.setAttribute('aria-selected', String(b.dataset.wtab === tab));
    this.frameZone(tab === 'look' ? ZONES[this.lookCat]! : 'corps');
    this.body.scrollTop = 0;
    // Au téléphone c'est tout le volet qui défile.
    this.body.parentElement!.scrollTop = 0;
    this.sig = '';
    this.refresh();
  }

  /** LB / RB : onglet précédent ou suivant. */
  cycle(dir: 1 | -1): void {
    this.show(TABS[(TABS.indexOf(this.tab) + dir + TABS.length) % TABS.length]);
    this.root.querySelector<HTMLElement>(`[data-wtab="${this.tab}"]`)?.focus({ preventScroll: true });
  }

  /** Gauche / droite quand l'aperçu a le focus. */
  turn(dir: 1 | -1): boolean {
    if (this.tab === 'talents' && this.tree?.turn(dir === 1 ? -1 : 1)) return true;
    if (document.activeElement !== this.view) return false;
    this.preview?.rotate(dir * 0.4);
    return true;
  }

  refresh(): void {
    if (!this.preview) return;
    const s = this.hooks.save();
    this.syncLook();
    const progress = progressOf(s);
    const isIris = this.hero === 'iris';
    this.syncHeroes();
    this.noeBox.hidden = true;
    if (this.hero === 'noe') return this.refreshNoe(progress);
    const fresh = isIris ? [] : this.fresh(progress);
    const hers = isIris ? this.iris.fresh(progress) : [];
    const news: { category: string }[] = isIris ? hers : fresh;
    const points = pointsOf(s);
    this.dot('look', news.some((c) => (isIris ? IRIS_LOOK_CATS : LOOK_CATS).includes(c.category as LookCat)));
    this.dot('attitude', news.some((c) => ['victoire', 'provocation', 'repos'].includes(c.category)));
    this.dot('talents', isIris ? this.iris.canLearn() : points.free > 0 && this.canLearn(points.free));

    const editor = this.tab === 'build' && (this.section === 'combo' || this.section === 'gear');
    this.sub.hidden = this.tab !== 'build';
    this.showSections(SECTIONS.map(([id]) => id));
    $('wCombo').hidden = !(editor && this.section === 'combo' && !isIris);
    $('wGear').hidden = !(editor && this.section === 'gear');
    $('wIris').hidden = !(editor && this.section === 'combo' && isIris);
    this.body.hidden = editor;
    if (editor) {
      this.dropBars();
      this.sig = '';
    }
    if (this.tab === 'build') this.renderSub();
    if (editor) {
      if (this.section === 'gear') this.gearPanel.refresh();
      else if (isIris) this.irisPanel.refresh();
      else this.combos.refresh();
      return;
    }
    // On ne reconstruit pas pendant la saisie d'un nom.
    if (document.activeElement instanceof HTMLInputElement && this.body.contains(document.activeElement)) return;
    this.body.classList.toggle('tt-host', this.tab === 'talents');
    if (this.tab === 'talents') {
      this.dropBars();
      this.sig = '';
      this.talentTree().mount(this.body);
      return;
    }
    const html = isIris
      ? this.tab === 'look' ? this.iris.lookHtml(progress, hers, this.shownNew) :
        this.tab === 'attitude' ? this.iris.attitudeHtml(progress, hers, this.shownNew) :
        this.section === 'abilities' ? this.irisAbilitiesHtml() :
        this.section === 'stats' ? this.iris.statsHtml() : this.iris.buildsHtml(this.armed)
      : this.tab === 'look' ? this.lookHtml(progress, fresh) :
        this.tab === 'attitude' ? this.attitudeHtml(progress, fresh) :
        this.section === 'abilities' ? this.abilitiesHtml() :
        this.section === 'stats' ? this.statsHtml() : this.buildsHtml();
    this.paint(html);
  }

  /** Le volet de Noé : ses builds, sa chaîne de gestes, son équipement, ses capacités et ses statistiques. */
  private refreshNoe(progress: Progress): void {
    const s = this.hooks.save();
    const news = this.noe.fresh(progress);
    this.dot('look', news.some((c) => (NOE_LOOK_CATS as string[]).includes(c.category)));
    this.dot('attitude', news.some((c) => ['victoire', 'repos'].includes(c.category)));
    const free = noePoints(s, caidsBeaten(s)).free;
    this.dot('talents', free > 0 && TALENT_TREES.noe.some((b) => b.talents.some((t) => talentState(t.id, s.heroes.noe.talents as AnyTalentId[], free, 'noe') === 'libre')));
    const editor = this.tab === 'build' && (this.section === 'gear' || this.section === 'combo');
    this.sub.hidden = this.tab !== 'build';
    $('wCombo').hidden = true;
    $('wIris').hidden = true;
    $('wGear').hidden = !(editor && this.section === 'gear');
    this.noeBox.hidden = !(editor && this.section === 'combo');
    this.body.hidden = editor;
    if (this.tab === 'build') {
      this.renderSub();
      this.showSections(SECTIONS.map(([id]) => id));
    }
    if (editor) {
      this.dropBars();
      this.sig = '';
      if (this.section === 'gear') this.gearPanel.refresh();
      else this.noePanel.refresh();
      return;
    }
    // On ne reconstruit pas pendant la saisie d'un nom.
    if (document.activeElement instanceof HTMLInputElement && this.body.contains(document.activeElement)) return;
    this.body.classList.toggle('tt-host', this.tab === 'talents');
    if (this.tab === 'talents') {
      this.dropBars();
      this.sig = '';
      this.talentTree().mount(this.body);
      return;
    }
    this.paint(
      this.tab === 'look' ? this.noe.lookHtml(progress, news, this.shownNew) :
        this.tab === 'attitude' ? this.noe.attitudeHtml(progress, news, this.shownNew) :
        this.section === 'abilities' ? this.noe.abilitiesHtml(this.hooks.abilities.auto) :
        this.section === 'stats' ? this.noe.statsHtml() : noeBuildsHtml(this.hooks.save(), this.armed, this.compare),
    );
  }

  private showSections(open: Section[]): void {
    for (const b of this.sub.querySelectorAll<HTMLElement>('[data-section]')) b.hidden = !open.includes(b.dataset.section as Section);
  }

  private paint(html: string): void {
    if (html === this.sig) return;
    this.sig = html;
    const active = document.activeElement as HTMLElement | null;
    const key = active && this.body.contains(active) ? active.dataset.key : undefined;
    const top = this.body.scrollTop;
    const chips = this.body.querySelector('.w-chips')?.scrollLeft ?? 0;
    this.body.innerHTML = html;
    this.mountBars();
    this.body.scrollTop = top;
    const row = this.body.querySelector('.w-chips');
    if (row) row.scrollLeft = chips;
    if (key) this.body.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }

  private dot(tab: Tab, on: boolean): void {
    this.root.querySelector<HTMLElement>(`[data-wtab="${tab}"] .w-dot`)!.hidden = !on;
  }

  private irisAbilitiesHtml(): string {
    const reached = Math.max(this.hooks.save().bestStage + 1, levelOf(this.hooks.save().stage));
    const ab = this.hooks.abilities;
    return [
      `<button type="button" class="w-toggle" data-auto="1" data-key="auto" aria-pressed="${ab.auto}">Lancement automatique (les deux héros) : <b>${ab.auto ? 'oui' : 'non'}</b></button>`,
      ...IRIS_ABILITIES.map((a) => {
        const open = reached >= a.unlockStage;
        return `<article class="w-row${open ? '' : ' locked'}"><b>${open ? '' : LOCK}${a.name}</b><span class="w-small">${open ? `Recharge ${a.cooldown} s` : `Stage ${stageLabel(a.unlockStage)}`}</span><p>${a.desc}</p></article>`;
      }),
    ].join('');
  }

  private renderSub(): void {
    const html = SECTIONS.map(([id, label]) => `<button type="button" class="w-chip" data-section="${id}" data-key="s-${id}" aria-pressed="${this.section === id}">${label}</button>`).join('');
    if (this.sub.dataset.sig === html) return;
    this.sub.dataset.sig = html;
    const key = (document.activeElement as HTMLElement | null)?.dataset?.key;
    const left = this.sub.scrollLeft;
    this.sub.innerHTML = html;
    this.sub.scrollLeft = left;
    if (key?.startsWith('s-')) this.sub.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus({ preventScroll: true });
  }

  // --- Build ------------------------------------------------------------------

  private ruleText(r: Rule): string {
    const cond = CONDITIONS.find((c) => c.id === r.cond)?.label ?? '?';
    const act = r.act.kind === 'move' ? `jouer ${MOVES[r.act.move].name}` : `cibler ${TARGET_ROLES.find((t) => r.act.kind === 'target' && t.role === r.act.role)?.label ?? '?'}`;
    return `Si ${cond} : ${act}`;
  }

  private buildText(b: Build): { chain: string; gear: string; rules: string; talents: string } {
    const s = this.hooks.save();
    const gear = SLOTS.map((sl) => {
      const ref = b.equipped[sl];
      if (!ref) return `<span>${SLOT_LABEL[sl]} : <i>non retenu</i></span>`;
      const there = s.items.some((i) => i.id === ref.id);
      return there ? `<span>${esc(ref.name)}</span>` : `<span class="w-sold">${esc(ref.name)} (vendu)</span>`;
    }).join('');
    return {
      chain: b.chain.map((m) => MOVES[m].name).join(' → '),
      gear,
      rules: b.rules.filter((r): r is Rule => !!r).map((r) => `<span>${this.ruleText(r)}</span>`).join('') || '<i>aucune</i>',
      talents: this.talentNames(b.talents),
    };
  }

  private talentNames(ids: readonly TalentId[]): string {
    return [...ranksOf(ids)].map(([id, n]) => `${TALENT_BY_ID[id].name}${n > 1 ? ` ${n}` : ''}`).join(', ') || '<i>aucun</i>';
  }

  private buildsHtml(): string {
    const out = ['<p class="w-hint">Un build retient la chaîne, l’équipement, les règles et les talents. Ses objets ne sont jamais vendus en lot.</p>'];
    this.profile.builds.forEach((b, i) => {
      const arm = (k: string) => this.armed === `${k}${i}`;
      if (!b) {
        out.push(
          `<article class="w-build empty"><b>Emplacement ${i + 1}</b><span>Vide</span>` +
            `<div class="w-actions"><button type="button" class="ibtn primary" data-bsave="${i}" data-key="bsave${i}">Enregistrer</button></div></article>`,
        );
        return;
      }
      const t = this.buildText(b);
      out.push(
        `<article class="w-build"><label class="w-name"><span class="sr">Nom du build ${i + 1}</span><input type="text" maxlength="${BUILD_NAME_MAX}" value="${esc(b.name)}" data-bname="${i}" data-key="bname${i}" autocomplete="off" spellcheck="false"></label>` +
          `<p class="w-line">${t.chain}</p><p class="w-tags">${t.gear}</p>` +
          `<p class="w-small">Talents : ${t.talents}</p>` +
          `<div class="w-actions"><button type="button" class="ibtn primary" data-bload="${i}" data-key="bload${i}">Charger</button>` +
          `<button type="button" class="ibtn" data-bcomp="${i}" data-key="bcomp${i}" aria-expanded="${this.compare === i}">Comparer</button>` +
          `<button type="button" class="ibtn${arm('save') ? ' primary' : ''}" data-bsave="${i}" data-key="bsave${i}">${arm('save') ? 'Sûr ? Écraser' : 'Enregistrer'}</button>` +
          `<button type="button" class="ibtn${arm('del') ? ' primary' : ''}" data-bdel="${i}" data-key="bdel${i}">${arm('del') ? 'Sûr ? Effacer' : 'Effacer'}</button></div>` +
          (this.compare === i ? this.compareHtml(b) : '') +
          '</article>',
      );
    });
    return out.join('');
  }

  private compareHtml(b: Build): string {
    const s = this.hooks.save();
    const now = snapshot(s, 'Actuel');
    const res = resolveBuild(s, b);
    const then = { ...b, chain: res.chain, talents: res.talents };
    const a = this.buildText(now);
    const c = this.buildText(then);
    const rows: [string, string, string][] = [['Chaîne', a.chain, c.chain], ['Équipement', a.gear, c.gear], ['Règles', a.rules, c.rules], ['Talents', a.talents, c.talents]];
    const cur = computeStats({ levels: s.levels, worn: this.worn(), tree: s.tree, cap: s.runBest, grands: s.grands });
    const other = computeStats({ levels: s.levels, worn: this.worn(res.equipped), tree: s.tree, cap: s.runBest, grands: s.grands });
    const lines = statLines({ levels: s.levels, worn: this.worn(), tree: s.tree, cap: s.runBest, grands: s.grands });
    const after = statLines({ levels: s.levels, worn: this.worn(res.equipped), tree: s.tree, cap: s.runBest, grands: s.grands });
    const delta = (d: number) =>
      Math.abs(d) < 0.005 ? '<span class="eq-d">égale</span>' : `<span class="${d > 0 ? 'up-d' : 'down-d'}">${d > 0 ? '▲ +' : '▼ '}${Math.round(d * 100)} %</span>`;
    const dps = (chain: typeof s.chain, st: typeof cur.stats, ids: readonly TalentId[]) => chainDps(chain, s.mastery, { ...withTalentStats(st, tkOf(ids)), talents: ranksOf(ids) });
    const hits = dps(then.chain, other.stats, then.talents) / dps(now.chain, cur.stats, now.talents) - 1;
    return (
      '<div class="w-compare"><table><thead><tr><th></th><th>En cours</th><th>Ce build</th></tr></thead><tbody>' +
      rows.map(([label, x, y]) => `<tr${x !== y ? ' class="diff"' : ''}><th>${label}</th><td>${x}</td><td>${y}</td></tr>`).join('') +
      lines.map((l, i) => (l.value === after[i].value ? '' : `<tr class="diff"><th>${l.label}</th><td>${l.value}</td><td>${after[i].value}</td></tr>`)).join('') +
      `</tbody></table><p class="w-small">Dégâts estimés de la chaîne, talents compris : ${delta(hits)}<br>Puissance de l’équipement : ${delta(other.power / cur.power - 1)}</p></div>`
    );
  }

  private abilitiesHtml(): string {
    const ab = this.hooks.abilities;
    const out = [
      `<button type="button" class="w-toggle" data-auto="1" data-key="auto" aria-pressed="${ab.auto}">Lancement automatique : <b>${ab.auto ? 'oui' : 'non'}</b></button>`,
    ];
    for (const a of ABILITIES) {
      const open = ab.unlocked(a);
      out.push(
        `<article class="w-row${open ? '' : ' locked'}"><b>${open ? '' : LOCK}${a.name}</b><span class="w-small">${open ? `Recharge ${a.cooldown} s` : a.lockLabel}</span><p>${ab.describe(a)}</p></article>`,
      );
    }
    return out.join('');
  }

  private statsHtml(): string {
    const s = this.hooks.save();
    const input = { levels: s.levels, worn: this.worn(), tree: s.tree, cap: s.runBest, grands: s.grands };
    const out = ['<dl class="w-stats">'];
    for (const l of statLines(input)) out.push(`<div><dt>${l.label}</dt><dd>${l.value}</dd><dd class="w-origin">${l.origin.map(esc).join(' · ')}</dd></div>`);
    out.push('</dl>');
    out.push(`<p class="w-small">Puissance globale : <b>${fmt(Math.round(computeStats(input).power))}</b></p>`);
    out.push('<p class="cp-title">En combat, en plus</p><ul class="w-effects">');
    const taken = this.profile.talents;
    const regen = computeStats(input).stats.regen;
    for (const [id, rank] of ranksOf(taken)) out.push(`<li><b>${TALENT_BY_ID[id].name}</b> ${effectText(TALENT_BY_ID[id], regen, rank)}</li>`);
    out.push(`<li><b>Maîtrise</b> chaque coup gagne des dégâts avec son niveau (détail dans « Chaîne »).</li>`);
    out.push('</ul>');
    return out.join('');
  }

  // --- Talents ------------------------------------------------------------------

  private canLearn(free: number): boolean {
    const taken = this.profile.talents;
    return TALENT_TREES.gaspard.some((b) => b.talents.some((t) => talentState(t.id, taken, free) === 'libre'));
  }

  /** L'arbre (ui/talent-tree.ts) lit et écrit la fiche du héros choisi. */
  private talentTree(): TalentTree {
    return (this.tree ??= new TalentTree({
      get: () => {
        const s = this.hooks.save();
        const iris = this.hero === 'iris';
        const noe = this.hero === 'noe';
        return {
          hero: this.hero,
          taken: noe ? (s.heroes.noe.talents as AnyTalentId[]) : iris ? s.heroes.iris.talents : this.profile.talents,
          points: noe ? noePoints(s, caidsBeaten(s)) : iris ? irisPoints(s) : pointsOf(s),
          regen: computeStats({ levels: s.levels, worn: this.worn(), tree: s.tree, cap: s.runBest, grands: s.grands }).stats.regen,
        };
      },
      set: (ids) => {
        if (this.hero === 'noe') this.hooks.save().heroes.noe.talents = ids;
        else if (this.hero === 'iris') this.hooks.save().heroes.iris.talents = ids as IrisTalentId[];
        else this.profile.talents = ids as TalentId[];
        this.apply();
      },
      toast: (t) => this.toast(t),
      blip: () => this.hooks.blip(1.1),
    }));
  }

  // --- Apparence ------------------------------------------------------------------

  private card(c: Cosmetic, open: boolean, on: boolean, isNew: boolean, art: string, tint?: string): string {
    if (isNew) this.shownNew.add(c.id);
    const cond = open ? '' : conditionText(c.unlock);
    return (
      `<button type="button" class="w-card${open ? '' : ' locked'}" data-pick="${c.id}" data-key="c-${c.id}" aria-pressed="${on}" aria-disabled="${!open}" ` +
      `title="${esc(c.desc)}"${tint ? ` style="--tint:${tint}"` : ''}>${isNew ? '<i class="w-new">nouveau</i>' : ''}<span class="w-art">${art}${open ? '' : LOCK}</span>` +
      `<b>${esc(c.name)}</b>${cond ? `<small>${esc(cond)}</small>` : ''}</button>`
    );
  }

  private lookHtml(progress: Progress, fresh: Cosmetic[]): string {
    const choice = this.profile.look;
    const look = composeLook(this.worn(), choice);
    const isNew = new Set(fresh.map((c) => c.id));
    const chips = LOOK_CATS.map((c) => {
      const label = c === 'barre' ? 'Barre de vie' : CATEGORY_LABEL[c];
      const dot = c !== this.cat && fresh.some((x) => x.category === c) ? '<i class="w-dot"></i>' : '';
      return `<button type="button" class="w-chip" data-cat="${c}" data-key="cat-${c}" aria-pressed="${this.cat === c}">${label}${dot}</button>`;
    }).join('');
    const out = [`<div class="w-chips">${chips}</div>`];
    const cat = this.cat;
    if (cat === 'barre') return out.join('') + this.barsHtml(progress, isNew);
    const all = cosmeticsOf(cat);
    const open = all.filter((c) => unlocked(c, progress)).length;
    out.push(`<p class="w-small">${open} / ${all.length} débloqués${Object.keys(choice).length ? ' <button type="button" class="ibtn w-inline" data-follow="1" data-key="follow">Tout suivre l’équipement</button>' : ''}</p>`);
    out.push('<div class="w-grid">');
    if (cat === 'panoplie') {
      for (const c of PANOPLIES) {
        const pieces = c.pieces!;
        const on = Object.entries(pieces).every(([k, v]) => choice[k as keyof LookChoice] === v);
        const tint = colorOf(COSMETIC_BY_ID[`tenue:${pieces.tenue}`]?.color);
        out.push(this.card(c, unlocked(c, progress), on, isNew.has(c.id), outfitIcon(pieces.tenue!, pieces.coiffe ?? 'aucune'), tint));
      }
    } else {
      const field = cat as keyof LookChoice;
      const follows = cat === 'coiffe' || cat === 'tablier' || cat === 'arme';
      const armes = ['chef', 'hachoir', 'santoku'];
      const fallback =
        cat === 'coiffe' ? 'coiffe:bandana' : cat === 'tablier' ? 'tablier:toile' : cat === 'arme' ? `arme:${armes[look.shape] ?? 'chef'}` :
        cat === 'tenue' ? 'tenue:croisee' : cat === 'coiffure' ? 'coiffure:courte' : cat === 'barbe' ? 'barbe:troisjours' : 'accessoire:torchon';
      const gearTint = cat === 'coiffe' ? this.wornColor('bandana', '#c8321f') : cat === 'tablier' ? this.wornColor('tablier', '#1d1c1f') : cat === 'arme' ? this.wornColor('couteau', '#c9d1d7') : COSMETIC_BY_ID[fallback]?.color;
      out.push(
        `<button type="button" class="w-card follow" data-pick="${cat}:" data-key="c-${cat}" aria-pressed="${choice[field] === undefined}"${gearTint ? ` style="--tint:${gearTint}"` : ''}>` +
          `<span class="w-art">${icon(fallback)}</span><b>${follows ? 'Suivre l’équipement' : 'D’origine'}</b></button>`,
      );
      for (const c of all) {
        const k = c.id.slice(cat.length + 1);
        const tint =
          cat === 'arme' ? look.blade :
          cat === 'coiffe' ? (c.color ?? look.bandana) :
          cat === 'tablier' ? look.apron : c.color;
        out.push(this.card(c, unlocked(c, progress), choice[field] === k, isNew.has(c.id), icon(c.id), tint));
      }
    }
    out.push('</div>');
    const field = COLOR_FIELD[cat];
    if (field) out.push(this.colorsHtml(field, choice, progress));
    const picked = cat === 'panoplie' ? undefined : COSMETIC_BY_ID[`${cat}:${choice[cat as keyof LookChoice]}`];
    if (picked) out.push(`<p class="w-desc">« ${esc(picked.desc)} »</p>`);
    return out.join('');
  }

  private barsHtml(progress: Progress, isNew: Set<string>): string {
    const chosen = this.profile.bar;
    const open = BARS.filter((b) => unlocked(b, progress)).length;
    const out = [`<p class="w-small">${open} / ${BARS.length} débloquées · une barre par monde, gagnée sur son boss.</p>`];
    BARS.forEach((c, i) => {
      const id = BAR_SKINS[i].id;
      const can = unlocked(c, progress);
      if (isNew.has(c.id)) this.shownNew.add(c.id);
      out.push(
        `<article class="w-bar${can ? '' : ' locked'}${chosen === id ? ' on' : ''}">` +
          `<div class="w-barhead"><b>${esc(c.name)}${isNew.has(c.id) ? ' <i class="w-newtag">nouveau</i>' : ''}</b>` +
          `<button type="button" class="ibtn${chosen === id ? ' primary' : ''}" data-barpick="${id}" data-key="bar-${id}" aria-pressed="${chosen === id}" aria-disabled="${!can}">` +
          `${can ? (chosen === id ? 'Portée' : 'Choisir') : `${LOCK}Verrouillée`}</button></div>` +
          `<div class="w-barlive" data-bar="${id}" aria-hidden="true"></div>` +
          `<p class="w-small">${can ? esc(c.desc) : esc(conditionText(c.unlock))}</p></article>`,
      );
    });
    return out.join('');
  }

  private wornColor(slot: 'bandana' | 'tablier' | 'couteau', def: string): string {
    return this.worn().find((i) => i.slot === slot)?.color ?? def;
  }

  private colorsHtml(field: keyof LookChoice, choice: LookChoice, progress: Progress): string {
    const list: { value: string; name: string; color: string; open: boolean; cond: string }[] =
      field === 'hairColor'
        ? HAIR_COLORS.map((h) => ({ value: h.color, name: h.name, color: h.color, open: true, cond: '' }))
        : cosmeticsOf(field === 'metal' ? 'metal' : 'teinte').map((c) => ({ value: c.id, name: c.name, color: c.color!, open: unlocked(c, progress), cond: conditionText(c.unlock) }));
    const locked = list.filter((c) => !c.open);
    return (
      `<p class="cp-title">${COLOR_LABEL[field]}</p><div class="w-colors">` +
      `<button type="button" class="w-color auto" data-color="${field}:" data-key="col-auto" aria-pressed="${choice[field] === undefined}" title="Par défaut">Auto</button>` +
      list.map((c, i) => {
        const label = c.open ? c.name : `${c.name}, verrouillé : ${c.cond}`;
        return `<button type="button" class="w-color${c.open ? '' : ' locked'}" style="--sw:${c.color}" data-color="${field}:${c.open ? c.value : ''}" data-key="col${i}" data-lockmsg="${c.open ? '' : esc(c.cond)}" aria-pressed="${choice[field] === c.value}" aria-label="${esc(label)}" title="${esc(label)}">${c.open ? '' : LOCK}</button>`;
      }).join('') +
      '</div>' +
      (locked.length ? `<p class="w-small">Verrouillé : ${locked.map((c) => `${esc(c.name)} (${esc(c.cond.toLowerCase())})`).join(' · ')}</p>` : '')
    );
  }

  // --- Attitude ---------------------------------------------------------------------

  private attitudeHtml(progress: Progress, fresh: Cosmetic[]): string {
    const chosen = this.profile.attitudes;
    const isNew = new Set(fresh.map((c) => c.id));
    const out: string[] = [];
    const groups: [keyof typeof chosen, string][] = [['victoire', 'Pose de victoire, après un caïd'], ['provocation', 'Provocation, avant un caïd'], ['repos', 'Animation de repos']];
    for (const [cat, title] of groups) {
      out.push(`<p class="cp-title">${title}</p><div class="w-grid">`);
      for (const c of cosmeticsOf(cat)) out.push(this.card(c, unlocked(c, progress), chosen[cat] === c.id, isNew.has(c.id), icon(c.id)));
      out.push('</div>');
    }
    out.push('<p class="cp-title">Ton des bulles</p><div class="w-tones">');
    for (const id of TONE_IDS) {
      const t = TONES[id];
      out.push(
        `<button type="button" class="w-tone" data-tone="${id}" data-key="tone-${id}" aria-pressed="${this.profile.tone === id}"><span class="w-art">${icon(`ton:${id}`)}</span>` +
          `<span><b>${t.name}</b><small>${t.desc}</small><small>« ${t.sample} »</small></span></button>`,
      );
    }
    out.push('</div>');
    return out.join('');
  }

  // --- Actions ----------------------------------------------------------------------

  private apply(): void {
    this.hooks.changed();
    this.sig = '';
    this.refresh();
  }

  private get lookCat(): LookCat {
    if (this.hero === 'noe') return this.noe.cat === 'metal' ? 'arme' : (this.noe.cat as LookCat);
    return this.hero === 'iris' ? this.iris.cat : this.cat;
  }

  /** Cadre une zone ; pour la tête, on tourne Gaspard afin que la lame ne la cache pas. */
  private frameZone(zone: ApercuZone): void {
    this.preview?.focus(zone);
    this.preview?.setAngle(zone === 'tete' ? 2.1 : APERCU_ANGLE);
    // En gros plan, l'aperçu descend jusqu'au bas : sinon le buste est coupé net.
    this.view.classList.toggle('close', zone !== 'corps');
    if (zone === 'buste') this.preview?.zoomBy(0.8);
  }

  private onClick(e: MouseEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t) || t.closest('#wCombo, #wGear, #wIris, #wNoe')) {
      // Les éditeurs de chaîne et d'équipement se gèrent eux-mêmes.
      if (t) queueMicrotask(() => this.syncLook());
      return;
    }
    const d = t.dataset;
    const s = this.hooks.save();
    const profile = this.profile;
    const armed = this.armed;
    this.armed = '';
    if (d.wtab) {
      this.hooks.blip();
      this.show(d.wtab as Tab);
      return;
    }
    if (d.cam) {
      const pv = this.preview!;
      if (d.cam === 'gauche') pv.rotate(0.5);
      else if (d.cam === 'droite') pv.rotate(-0.5);
      else this.frameZone(d.cam as ApercuZone);
      return;
    }
    if (d.hero !== undefined) {
      if (d.hero === '?') this.toast('Cet emplacement est fermé à clé. Pour l’instant.');
      else {
        this.hooks.blip();
        this.switchHero(d.hero as HeroPick);
      }
      return;
    }
    // Ses builds : enregistrer, charger, comparer, effacer.
    if (this.hero === 'noe') {
      const state = { armed: '', compare: this.compare };
      if (noeBuildClick(s, d, state, armed, (text) => this.toast(text))) {
        this.armed = state.armed;
        this.compare = state.compare;
        this.hooks.blip(1.1);
        this.apply();
        return;
      }
    }
    if (this.hero === 'noe' && !d.section && !d.auto && !d.cat) {
      const res = this.noe.click(d);
      if (!res) return;
      if (res.play) {
        this.frameZone('corps');
        this.preview!.play(res.play);
        this.poseT = 2.8;
        this.idleT = 0;
      }
      this.hooks.blip(1.1);
      this.apply();
      return;
    }
    if (this.hero === 'iris' && !d.section && !d.auto && !d.cat) {
      const res = this.iris.click(d, armed);
      if (!res) return;
      this.armed = res.armed;
      if (res.play) {
        this.frameZone('corps');
        this.preview!.play(res.play);
        this.poseT = 2.8;
        this.idleT = 0;
      }
      this.hooks.blip(1.1);
      this.apply();
      return;
    }
    if (d.section) {
      this.section = d.section as Section;
      this.body.scrollTop = 0;
      this.combos.refresh(true);
      this.gearPanel.refresh(true);
      if (this.hero === 'iris') this.irisPanel.refresh(true);
      if (this.hero === 'noe') this.noePanel.refresh(true);
    } else if (d.auto) {
      this.hooks.abilities.toggleAuto();
    } else if (d.bsave !== undefined) {
      const i = Number(d.bsave);
      const old = profile.builds[i];
      if (old && armed !== `save${i}`) this.armed = `save${i}`;
      else {
        profile.builds[i] = snapshot(s, old?.name ?? `Build ${i + 1}`);
        this.toast(`« ${profile.builds[i]!.name} » enregistré`);
      }
    } else if (d.bload !== undefined) {
      this.load(Number(d.bload));
    } else if (d.bdel !== undefined) {
      const i = Number(d.bdel);
      if (armed !== `del${i}`) this.armed = `del${i}`;
      else {
        profile.builds[i] = null;
        this.compare = null;
      }
    } else if (d.bcomp !== undefined) {
      const i = Number(d.bcomp);
      this.compare = this.compare === i ? null : i;
    } else if (d.cat) {
      this.markSeen();
      if (this.hero === 'noe') this.noe.cat = d.cat as NoeCat;
      else if (this.hero === 'iris') this.iris.cat = d.cat as LookCat;
      else this.cat = d.cat as LookCat;
      this.frameZone(ZONES[this.lookCat]!);
    } else if (d.follow) {
      profile.look = {};
    } else if (d.barpick) {
      const c = BARS.find((b) => b.id === `barre:${d.barpick}`)!;
      if (unlocked(c, progressOf(s))) profile.bar = d.barpick;
      else this.toast(conditionText(c.unlock));
    } else if (d.pick) {
      this.pick(d.pick);
    } else if (d.color !== undefined) {
      const [field, ...rest] = d.color.split(':');
      const value = rest.join(':');
      if (d.lockmsg) this.toast(d.lockmsg);
      else {
        const next = { ...profile.look } as Record<string, string | undefined>;
        next[field] = value || undefined;
        profile.look = next as LookChoice;
      }
    } else if (d.tone) {
      profile.tone = d.tone as Tone;
    } else {
      return;
    }
    this.hooks.blip(1.1);
    this.apply();
  }

  private pick(id: string): void {
    const profile = this.profile;
    const [category, key] = id.split(':') as [Category, string];
    const c = COSMETIC_BY_ID[id];
    if (c && !unlocked(c, progressOf(this.hooks.save()))) {
      this.toast(conditionText(c.unlock));
      return;
    }
    if (category === 'victoire' || category === 'provocation' || category === 'repos') {
      profile.attitudes = { ...profile.attitudes, [category]: id };
      if (c.action) {
        this.frameZone('corps');
        this.preview!.play(c.action);
        this.poseT = 2.8;
        this.idleT = 0;
      }
    } else if (category === 'panoplie') {
      profile.look = applyPanoplie(id, profile.look);
    } else {
      const next = { ...profile.look } as Record<string, string | undefined>;
      next[category] = key || undefined;
      // Revenir à l'équipement rend aussi sa couleur.
      if (!key && COLOR_FIELD[category] && category !== 'arme') next[COLOR_FIELD[category]!] = undefined;
      profile.look = next as LookChoice;
    }
  }

  private load(i: number): void {
    const b = this.profile.builds[i];
    if (!b) return;
    const s = this.hooks.save();
    const res = resolveBuild(s, b);
    s.chain = res.chain;
    s.equipped = res.equipped;
    s.rules = res.rules;
    this.profile.talents = res.talents;
    this.toast(
      res.missing.length
        ? `« ${b.name} » chargé. Vendu depuis : ${res.missing.map((m) => m.name).join(', ')}. L’objet porté est gardé.`
        : `« ${b.name} » chargé`,
    );
  }

  private onChange(e: Event): void {
    const input = e.target as HTMLInputElement;
    if (input.dataset.bname === undefined) return;
    const i = Number(input.dataset.bname);
    const heroes = this.hooks.save().heroes;
    const b = (this.hero === 'iris' ? heroes.iris : this.hero === 'noe' ? heroes.noe : this.profile).builds[i];
    if (!b) return;
    // eslint-disable-next-line no-control-regex
    b.name = input.value.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, BUILD_NAME_MAX) || `Build ${i + 1}`;
    input.value = b.name;
    this.hooks.changed();
  }
}
