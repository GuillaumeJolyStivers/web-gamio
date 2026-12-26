// Point d'entrée : moteur Babylon, boucle à pas de temps plafonné, états
// titre → jeu → pause, sauvegarde auto, son coupé par défaut.

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage } from './render/stage';
import { Graphics } from './render/graphics';
import { Hero, type HeroAction } from './render/hero';
import { COSMETICS, COSMETIC_BY_ID, composeLook, unlocked } from './content/cosmetics';
import { computeStats } from './game/stats';
import { BARS, caidsBeaten, grantSauceSheets, irisUnlocked, pointsOf, progressOf, rememberLooks } from './game/profile';
import { duoSetup } from './game/duo';
import { NoeAlly } from './game/noe';
import { NOE_CAPS, NOE_REGLAGES, type NoeCap } from './game/noe';
import { Trio, type TrioHero, type TrioId } from './ui/trio';
import { NoePanel } from './ui/noe-chain';
import { gesteReady } from './game/noe-shop';
import { noeGearMods, noePower, noeLook } from './game/noe-gear';
import { applyNoeTalents } from './game/talents-noe-acts';
import { NOE_PORTRAIT } from './render/noe-portrait';
import { NOE_STAGE, NOE_WAVE, grantNoeSheet, meetNoe, noeArrival, partirNoe, tourNoe } from './game/noe-carriere';
import { GESTE_NOE, GESTE_IDS } from './game/gestes';
import { ARRIVAL } from './content/lines-iris';
import { SAUCES, gainSauceXp } from './game/sauces';
import { FORMES, grantFormeSheet, tourFormes } from './game/formes';
import { IrisIntro } from './ui/iris-intro';
import { IrisCodex } from './ui/iris-codex';
import { IrisPanel, type IrisPanelHooks } from './ui/iris-panel';
import { IRIS_KEYS, IrisAbilityBar } from './ui/iris-abilities';
import { buySauceSlot, cookSauce, formeReady, irisPoints, lessonSauce, sauceReady } from './game/iris-shop';
import { IRIS_ABILITIES, IRIS_CONDITIONS, decodeIrisAct, type IrisAbilityId, type IrisCondId } from './game/iris';
import { STARTING_SAUCES, uniqueSauceChain } from './game/sauces';
import { PORTRAIT_GASPARD, PORTRAIT_IRIS } from './ui/iris-icons';
import { IRIS_BAR_HERO } from './render/iris-portrait';
import { mergeHonors, validTalents, type AnyTalentId } from './game/talents';
import { noePoints } from './game/talents-noe-acts';
import type { IrisTalentId } from './game/talents-iris';
import { Wardrobe } from './ui/wardrobe';
import { Audio } from './core/audio';
import { Input, moveFocus, type Action } from './core/input';
import { loadSave, writeSave } from './core/save';
import { Guide, STEP_IDS, type GuideContext } from './game/guide';
import { GuideCard } from './ui/guide';
import { BossBar, GASPARD_PORTRAIT, HealthBar } from './ui/healthbar';
import { PauseMenu } from './ui/pause';
import { RECIPES, SLOT_COSTS } from './game/moves';
import { canAfford } from './game/collection';
import { Combat } from './game/combat';
import { Blagues } from './game/blagues-cambuse';
import { ABILITIES, Abilities, type AbilityId } from './game/abilities';
import { AbilityBar } from './ui/abilities';
import { REGIONS, regionOf, stageLabel, WAVES_PER_STAGE, type Family } from './game/waves';
import { FxLisible } from './render/degats';
import { Coque, Raccourcis, estTel, libre, mesurer, mesurerBureau, suivreFormat, type Ecran } from './ui/tel';
import './ui/tel.css';
import './ui/tel-panneaux.css';
import './ui/tel-ecrans.css';
import { Shop, type ShopDef } from './ui/shop';
import { ComboEditor, type ComboHooks } from './ui/combos';
import { GearPanel, type GearHooks } from './ui/gear';
import { StarTree } from './ui/stars';
import { LINES, pick } from './game/lines';
import {
  NODE_BY_ID, PRESTIGE_MIN_STAGE, effects, regionBoss, regionCaids, regionStatus, restartStage, ruleSlotsOf, starsFor, hasteOf,
  worldFreed, canTour, type PerkId,
} from './game/prestige';
import {
  MAX_VERSION, STEPS, clearStage, clearedIn, entryStage, isVersionDone, levelOf, nextStage, openVersion, placeOf, stageAt, versionLoot,
} from './game/versions';
import { RegionScene, WorldMap, type SceneKind } from './ui/worldmap';
import type { Rule } from './game/rules';
import { RARITY, SLOTS, makeItem, rollDrop, sellValue, cappedLevel, type Item } from './game/gear';
import { computeIris, gearDelta, heroOf, equippedOf, irisKit, irisPower, overflowItem, wornIds, wornOf, type HeroPick } from './game/iris-gear';
import { gearHooks as makeGearHooks } from './ui/gear-hooks';
import './ui/iris-gear.css';
import { ALL_MOVES, DEFAULT_CHAIN, MOVES, STARTING_MOVES, type AttackMove } from './game/moves';
import { ING_COLOR, ING_NAME, ING_TYPES, emptyLarder, rollIngredients } from './game/ingredients';
import { masteryOf, perkLabels, PERK_LEVELS } from './game/mastery';
import { cook, freeLesson, gainXp, lesson, sheetsOnKill, spareMove, type LevelUp } from './game/collection';
import {
  COIN_GROWTH, OFFLINE_CAP_S, OFFLINE_EFFICIENCY, IRIS_UPGRADES, NOE_UPGRADES, UPGRADES, affordable, coinMul, coinsFor, emptyIrisLevels, emptyLevels, emptyNoeLevels, fmt, type AnyUpgradeId, type IrisUpgradeId, type NoeUpgradeId, type UpgradeId,
} from './game/economy';

type State = 'title' | 'play' | 'pause' | 'offline' | 'stars' | 'wardrobe' | 'map' | 'scene';

/** Le héros pivote légèrement vers la caméra (lecture de trois quarts). */
const HERO_YAW = -0.35;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
const ui = {
  title: $('title'),
  pause: $('pause'),
  hud: $('hud'),
  play: $<HTMLButtonElement>('playBtn'),
  resume: $<HTMLButtonElement>('resumeBtn'),
  quit: $<HTMLButtonElement>('quitBtn'),
  pauseBtn: $<HTMLButtonElement>('pauseBtn'),
  muteBtn: $<HTMLButtonElement>('muteBtn'),
  record: $('titleRecord'),
  offline: $('offline'),
  offlineNote: $('offlineNote'),
  offlineCoins: $('offlineCoins'),
  offlineTime: $('offlineTime'),
  offlineBtn: $<HTMLButtonElement>('offlineBtn'),
  stars: $('stars'),
  starsHave: $('starsHave'),
  starsTotal: $('starsTotal'),
  prestigeInfo: $('prestigeInfo'),
  prestigeBtn: $<HTMLButtonElement>('prestigeBtn'),
  starsClose: $<HTMLButtonElement>('starsClose'),
};

// Ratio de pixels et anticrénelage réglés par la qualité graphique (auto par défaut).
const quality = new Graphics();
const engine = new Engine(canvas, quality.antialiasCanevas, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' }, false);
const scene = new Scene(engine);
// Aucun objet 3D n'est cliquable : inutile de chercher celui sous le pointeur.
scene.skipPointerMovePicking = true;
const stage = new Stage(scene);
const hero = new Hero(scene);
hero.root.rotation.y = HERO_YAW;

// Debug : ?anim=taille rejoue une action en boucle (captures de contrôle).
const debugAnim = new URLSearchParams(location.search).get('anim') as HeroAction | null;

const params = new URLSearchParams(location.search);
const gallery = params.has('galerie');
const fx = new FxLisible($('fx'), scene, stage.camera, canvas);
const enc = new Combat(scene, hero, stage, fx);
fx.visages = () => enc.faces();
const hud = {
  zone: $('hudZone'),
  stage: $('hudStage'),
  wave: $('hudWave'),
  advance: $<HTMLButtonElement>('advanceBtn'),
  bossBar: $('bossBar'),
  bossName: $('bossName'),
  toast: $('toast'),
  coins: $('hudCoins'),
  purse: $('purse'),
  shop: $('shop'),
  starsBtn: $<HTMLButtonElement>('starsBtn'),
  speed: $<HTMLButtonElement>('speedBtn'),
  abilities: $('abilities'),
};

const save = loadSave();
// Debug : ?stage=3 démarre au stage 3 ; ?stage=1001 au bistrot V2 (game/versions.ts).
if (params.has('stage')) {
  save.stage = Math.max(1, Math.floor(Number(params.get('stage')) || 1));
  // Les versions qui précèdent sont notées libérées, pour que la carte reste cohérente.
  const p = placeOf(save.stage);
  if (p.region < REGIONS.length && p.version <= MAX_VERSION) {
    if (p.region > 0 || p.version > 1) {
      save.cleared[0] = [13, ...(save.cleared[0] ?? []).slice(1)];
      if (!save.won.includes(regionBoss(0))) save.won.push(regionBoss(0));
    }
    const row = (save.cleared[p.region] ??= []);
    for (let v = 0; v < p.version - 1; v++) row[v] = 13;
    if (p.version > 1 && !save.won.includes(regionBoss(p.region))) save.won.push(regionBoss(p.region));
    save.runBest = Math.max(save.runBest, levelOf(save.stage));
  }
}
// Debug : ?pieces=5000 crédite des pièces ; ?absence=3600 simule une absence (s).
if (params.has('pieces')) save.coins += Number(params.get('pieces')) || 0;
if (params.has('absence')) {
  save.lastSeen = Date.now() - (Number(params.get('absence')) || 0) * 1000;
  if (save.coinRate <= 0) save.coinRate = 3;
  if (save.killRate <= 0) save.killRate = 0.5;
}
// --- Équipement : stats finales et apparence ---
/** Ce que Gaspard porte, tel que ça compte. */
const wornItems = (): Item[] => wornOf(save, 'gaspard');

// Créée avant le premier calcul des stats : son habillage vient de la sauvegarde.
const heroBar = new HealthBar(document.querySelector<HTMLElement>('.heropanel')!);
let gearCoinMul = 1;
function refreshStats(): void {
  // Même calcul que le détail affiché au Vestiaire (game/stats.ts).
  const built = computeStats({ levels: save.levels, worn: wornItems(), tree: save.tree, cap: save.runBest, grands: save.grands });
  gearCoinMul = built.coins / coinMul(save.levels);
  const st = built.stats;
  // Debug : ?force=50 multiplie l'attaque et les PV de Gaspard.
  const force = Number(params.get('force')) || 1;
  st.atk *= force;
  st.maxHp = Math.round(st.maxHp * force);
  enc.setStats(st);
  enc.setRules(save.rules.slice(0, ruleSlotsOf(save.tree, save.perks)).filter((r): r is Rule => !!r));
  const profile = save.heroes.gaspard;
  enc.setTalents(profile.talents);
  const action = (id: string) => COSMETIC_BY_ID[id].action!;
  enc.style = {
    victory: action(profile.attitudes.victoire),
    taunt: action(profile.attitudes.provocation),
    idle: action(profile.attitudes.repos),
    tone: profile.tone,
  };
  hero.setLook(composeLook(wornItems(), profile.look));
  // [C] Iris : en scène dès que le Pot-au-feu Suprême est vaincu (game/duo.ts).
  enc.best = save.bestStage;
  enc.setDuo(irisUnlocked(save) ? duoSetup(save.heroes.iris, ruleSlotsOf(save.tree, save.perks), irisKit(save)) : null);
  // Debug : ?barre=<id> impose un habillage.
  heroBar.setSkin(params.get('barre') ?? profile.bar);
}

// Après une Tournée, un vieil objet ne se revend pas plus cher que le niveau atteint.
const itemPrice = (it: Item) => sellValue(save.grands ? { ...it, ilvl: cappedLevel(it.ilvl, save.runBest) } : it, (st) => coinsFor('sbire', st, save.levels));

function sellItem(id: number): void {
  const it = save.items.find((i) => i.id === id);
  if (!it || wornIds(save).has(id)) return;
  rememberLooks(save, it);
  save.coins += itemPrice(it);
  save.items = save.items.filter((i) => i.id !== id);
  updateCoins();
}

// Debug : ?etoiles=30 crédite des étoiles ; ?runbest=20 simule le niveau atteint.
if (params.has('etoiles')) save.stars += Number(params.get('etoiles')) || 0;
if (params.has('runbest')) save.runBest = Number(params.get('runbest')) || 1;
// Debug : ?butin donne des objets de chaque rareté.
if (params.has('butin')) {
  for (let i = 0; i < 9; i++) {
    const it = makeItem(SLOTS[i % 3], Math.min(4, Math.floor(i / 2)), 3, save.nextItemId++);
    rememberLooks(save, it);
    save.items.push(it);
  }
}
refreshStats();
enc.setChain(save.chain);
// Debug : ?garde-manger remplit le garde-manger (test des recettes).
if (params.has('garde-manger')) for (const t of ING_TYPES) save.ingredients[t] = 999;
// Debug : ?fiches donne toutes les fiches-recettes.
if (params.has('fiches')) save.sheets = [...ALL_MOVES];
enc.masteryLevel = (m) => masteryOf(save.mastery[m] ?? 0).level;

/** Niveau de maîtrise gagné : on le dit, avec l'effet de palier s'il y en a un. */
function announceLevel(up: LevelUp): void {
  const perk = PERK_LEVELS.indexOf(up.level);
  toast(`${MOVES[up.move].name} : maîtrise ${up.level}${perk >= 0 ? ` · ${perkLabels(up.move)[perk]}` : ''}`);
  audio.loot(2);
}

function announceSheet(m: AttackMove): void {
  // Un coup déjà cuisiné à l'arrivée de sa fiche est un cadeau du caïd.
  toast(save.moves.includes(m) ? `Coup offert : ${MOVES[m].name}` : `Fiche-recette : ${MOVES[m].name}`);
  audio.loot(3);
  if (tab !== 'combo') comboBadge.hidden = false;
}

// --- Économie ---
let rateCoins = 0;
let rateKills = 0;
let rateTime = 0;
let shopTimer = 0;
/** Panneau (Améliorer, Combos, Équipement) : de quel héros on parle. */
let comboHero: HeroPick = 'gaspard';
const shop = new Shop(
  hud.shop,
  () => save.coins,
  () => (comboHero === 'iris' ? save.heroes.iris.levels : comboHero === 'noe' ? save.heroes.noe.levels : save.levels),
  (id: AnyUpgradeId, n: number, price: number) => {
    save.coins -= price;
    addLevels(id, n);
    refreshStats();
    audio.buy();
    updateCoins();
    persist();
  },
);
/** Niveaux achetés, par le joueur ou le commis ; elle commente de temps en temps. */
function addLevels(id: AnyUpgradeId, n: number): void {
  if (NOE_UPGRADES.some((u) => u.id === id)) {
    save.heroes.noe.levels[id as NoeUpgradeId] += n;
    return;
  }
  const hers = IRIS_UPGRADES.find((u) => u.id === id);
  if (!hers) {
    save.levels[id as UpgradeId] += n;
    return;
  }
  save.heroes.iris.levels[id as IrisUpgradeId] += n;
  if (enc.duo.head && !enc.duo.talking && Math.random() < 0.12) fx.say(pick(hers.lines), () => enc.duo.head ?? enc.duo.position, 2);
}

// --- Éditeur de combos et onglets du panneau ---
const comboPanel = $('comboPanel');
const comboBadge = $('comboBadge');
const comboHooks: ComboHooks = {
  get: () => ({
    chain: save.chain, slots: save.slots, moves: save.moves, ingredients: save.ingredients, coins: save.coins,
    rules: save.rules, ruleSlots: ruleSlotsOf(save.tree, save.perks), sheets: save.sheets, mastery: save.mastery, crit: { crit: enc.stats.crit, critMul: enc.stats.critMul, talents: enc.talents, heavy: enc.stats.heavy, quick: enc.stats.quick },
  }),
  setRule: (i, r) => {
    while (save.rules.length <= i) save.rules.push(null);
    save.rules[i] = r;
    refreshStats();
    audio.blip(1.1);
    persist();
  },
  setChain: (chain) => {
    save.chain = chain;
    enc.setChain(chain);
    audio.blip(1.1);
    persist();
  },
  cook: (m) => {
    if (!cook(save, m)) return;
    toast(`Nouveau coup : ${MOVES[m].name}`);
    audio.buy();
    persist();
  },
  lesson: (m) => {
    const up = lesson(save, m);
    if (up === false) return;
    if (up) announceLevel(up);
    else audio.blip(1.4);
    persist();
  },
  buySlot: (price) => {
    save.coins -= price;
    save.slots++;
    // Le nouvel emplacement prend un coup encore inutilisé, s'il y en a un.
    const spare = spareMove(save.chain, save.moves);
    if (spare) save.chain.push(spare);
    enc.setChain(save.chain);
    updateCoins();
    toast(`Emplacement ${save.slots} débloqué`);
    audio.buy();
    persist();
  },
};
const editor = new ComboEditor(comboPanel, comboHooks);

const gearBadge = $('gearBadge');
const gearDeps = {
  save: () => save,
  price: itemPrice,
  sell: sellItem,
  changed: () => refreshStats(),
  persist: () => persist(),
  blip: (p: number) => audio.blip(p),
};
const gearHooks: GearHooks = makeGearHooks(gearDeps, () => comboHero);
const gearPanel = new GearPanel($('gearPanel'), gearHooks);

/** Ajoute un objet tombé ; inventaire plein : on revend le moins utile. */
function gainItem(it: Item): void {
  rememberLooks(save, it); // le look reste acquis même si l'objet repart aussitôt
  save.items.push(it);
  // « L'habilleur » (Grande Tournée) : ce qui est meilleur s'enfile tout seul.
  if (save.perks.includes('habilleur') && gearDelta(save, it) > 0.001) {
    equippedOf(save, heroOf(it))[it.slot] = it.id;
    refreshStats();
  }
  const worst = overflowItem(save);
  if (worst) sellItem(worst.id);
  if (save.items.includes(it)) {
    audio.loot(it.rarity);
    fx.number(enc.lastKillPos.add(new Vector3(0, 1.2, 0)), it.name, 'loot', RARITY[it.rarity].color);
    if (tab !== 'gear') gearBadge.hidden = false;
    if (it.rarity >= 3) toast(`${RARITY[it.rarity].name} : ${it.name}`);
    // Téléphone : un objet meilleur se prend d'une touche (l'objet doit être dans le sac pour être comparé).
    const mieux = gearDelta(save, it);
    if (mieux > 0.005 && !save.perks.includes('habilleur') && guide.unlocked('equipement'))
      raccourcis.proposer(it.id, it.name, `▲ +${Math.max(1, Math.round(mieux * 100))} %`);
  }
}

let tab: 'up' | 'combo' | 'gear' = 'up';
function setTab(t: 'up' | 'combo' | 'gear'): void {
  if (tab === 'gear' && t !== 'gear') for (const it of save.items) it.isNew = false;
  tab = t;
  for (const b of hud.shop.querySelectorAll<HTMLElement>('.tab')) {
    const on = b.dataset.tab === t;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  }
  for (const p of hud.shop.querySelectorAll<HTMLElement>('[data-panel]')) p.hidden = p.dataset.panel !== t;
  hud.shop.classList.toggle('tab-combo', t === 'combo');
  hud.shop.classList.toggle('tab-gear', t === 'gear');
  syncHeroPick();
  if (t === 'combo') {
    if (comboHero === 'noe') noePanel.refresh(true);
    if (comboHero === 'iris') irisPanel.refresh(true);
    editor.refresh(true);
    comboBadge.hidden = true;
  }
  if (t === 'gear') {
    gearPanel.refresh(true);
    gearBadge.hidden = true;
  }
}
for (const b of hud.shop.querySelectorAll<HTMLElement>('.tab')) {
  b.addEventListener('click', () => {
    setTab(b.dataset.tab as 'up' | 'combo' | 'gear');
    hud.shop.classList.add('open');
  });
}

/** Une recette devient réalisable : pastille sur l'onglet Combos. */
function checkRecipesReady(): void {
  if (tab === 'combo') return;
  const ready = document.querySelector('#comboPanel .cook.can') !== null;
  if (ready) comboBadge.hidden = false;
}

function updateCoins(): void {
  hud.coins.textContent = fmt(save.coins);
}

function bumpPurse(): void {
  hud.purse.classList.remove('bump');
  void hud.purse.offsetWidth;
  hud.purse.classList.add('bump');
}

/**
 * Mesure du rythme réel (moyenne glissante sur des fenêtres de 10 s de jeu). `dt` compte
 * le temps à vitesse ×1 : en ×2 il défile double, les gains hors ligne ne doublent pas.
 */
function trackRates(dt: number): void {
  rateTime += dt;
  if (rateTime < 10) return;
  const c = rateCoins / rateTime;
  const k = rateKills / rateTime;
  save.coinRate = save.coinRate > 0 && !freshRates ? save.coinRate * 0.7 + c * 0.3 : c;
  save.killRate = save.killRate > 0 && !freshRates ? save.killRate * 0.7 + k * 0.3 : k;
  freshRates = false;
  rateCoins = 0;
  rateKills = 0;
  rateTime = 0;
}

/** Le joueur a changé d'étape par la carte : la prochaine mesure remplace l'ancienne. */
let freshRates = false;
/**
 * Voyage par la carte : les gains hors ligne suivent l'étape choisie. En descendant, le
 * rythme est ramené tout de suite au niveau visé (les pièces suivent `COIN_GROWTH`), sans
 * attendre la première mesure.
 */
function rebaseRates(from: number, to: number): void {
  if (to < from) save.coinRate *= COIN_GROWTH ** (to - from);
  rateCoins = rateKills = rateTime = 0;
  freshRates = true;
}

let toastTimer = 0;
function toast(text: string, kind: 'good' | 'bad' = 'good'): void {
  hud.toast.textContent = text;
  hud.toast.className = `toast ${kind}`;
  hud.toast.hidden = false;
  toastTimer = 2.6;
}

function syncAdvance(): void {
  hud.advance.textContent = enc.autoAdvance ? '▶ Avancer' : '⟳ Farmer';
  hud.advance.setAttribute('aria-pressed', String(enc.autoAdvance));
  hud.advance.title = enc.autoAdvance
    ? 'Avance de stage en stage et affronte les caïds. Cliquer pour farmer le stage actuel.'
    : enc.retrying
      ? 'Gaspard se refait, puis retentera sa chance tout seul. Cliquer pour y retourner tout de suite.'
      : 'Boucle sur le stage actuel sans affronter le caïd. Cliquer pour avancer.';
}

/** « Les Pelures » → « des Pelures », « La Bergerie » → « de la Bergerie »… */
function ofGang(g: string): string {
  return g.replace(/^Les /, 'des ').replace(/^Le /, 'du ').replace(/^La /, 'de la ').replace(/^Tout /, 'de tout ');
}

/** Décor d'une famille : le poste, décalé selon la région. */
function themeOf(f: Family): number {
  return REGIONS[f.region].themeBase + f.poste;
}

/** [C] Scène d'arrivée d'Iris : une seule fois, aussi pour les parties qui ont déjà battu la Passe. */
let irisIntro: IrisIntro | null = null;
let arrivalT = 0;
function checkArrival(dt: number): void {
  if (!irisUnlocked(save) || save.heroes.iris.met) return;
  if (irisIntro?.playing) return;
  // Quelques secondes de jeu après la scène du bistrot et la carte (ou le chargement).
  if (pendingScene) arrivalT = 0;
  if (pendingScene || (arrivalT += dt) < 3) return;
  arrivalT = 0;
  irisIntro ??= new IrisIntro(document.body);
  // Notée comme vue une fois finie ou passée : interrompue (Pause, rechargement), elle revient.
  irisIntro.play(ARRIVAL, () => {
    save.heroes.iris.met = true;
    persist();
  });
  enc.duo.enter();
  enc.duo.quiet(ARRIVAL.length * 2.6);
}

const blagues = new Blagues();
enc.events = {
  onBlague: (cle) => {
    blagues.say(cle, {
      step: placeOf(enc.stage).step - 1,
      iris: enc.duo.standing && save.heroes.iris.met && !irisIntro?.playing,
      speak: (text) => enc.speak(text),
      converse: (talk) => {
        if (!enc.duo.talking && !noe?.talking) enc.duo.converse(talk);
      },
      // La voix vient du passe-plat, au fond.
      cook: (text) => {
        if (!enc.duo.talking) fx.say(text, () => new Vector3(enc.heroX + 2.5, 3.1, 3.3), 3.4);
      },
    }, performance.now() / 1000);
  },
  // Le mutin qui se rend : butin doublé.
  onButinDouble: (def, st) => {
    const gain = coinsFor(def.role, levelOf(st), save.levels) * gearCoinMul;
    save.coins += gain;
    save.totalCoins += gain;
    rateCoins += gain;
    fx.coins(enc.lastKillPos, 3, hud.purse, () => {
      updateCoins();
      bumpPurse();
      audio.coin();
    });
  },
  onSauceHit: (id) => {
    const level = gainSauceXp(save.heroes.iris.mastery, id);
    if (level) toast(`${SAUCES[id].name} : maîtrise ${level}`);
  },
  onReaction: (id) => {
    const seen = save.heroes.iris.reactions;
    if (!seen.includes(id)) seen.push(id);
  },
  onWave: (st, wave, family, boss) => {
    noeWave(st, wave);
    hud.zone.textContent = REGIONS[family.region].postes[family.poste];
    stage.setTheme(themeOf(family));
    audio.setRegion(family.region);
    hud.stage.textContent = `Stage ${stageLabel(st)} · ${family.name}`;
    hud.wave.textContent = boss ? `Caïd : ${boss.name}` : `Vague ${wave} / ${WAVES_PER_STAGE}${enc.autoAdvance ? '' : enc.retrying ? ' · farm, puis revanche' : ' · farm'}`;
    hud.bossName.textContent = boss ? `${boss.name} — caïd ${ofGang(family.gang)}` : '';
    const ticket = hud.wave.parentElement!;
    ticket.style.setProperty('--vague', String(wave));
    ticket.classList.toggle('caid', !!boss);
  },
  onStageClear: (st) => {
    toast(`Stage ${stageLabel(st)} libéré !`);
    audio.stageClear();
    const level = levelOf(st);
    save.bestStage = Math.max(save.bestStage, level);
    // Un niveau à la fois : après une Fermeture, sauter en V3 et battre un seul stage ne
    // rend pas d'un coup toutes les étoiles de la partie précédente.
    if (level >= save.runBest) save.runBest++;
    const { region, version } = placeOf(st);
    if (clearStage(save.cleared, st)) {
      // Une version finie en ouvre une nouvelle : pastille sur la carte.
      if (version < MAX_VERSION) newVersion = true;
      // La V1 a ses propres scènes (bistrot, izakaya, puis les trois restaurants).
      if (version >= 2) pendingScene = { kind: 'version', arg: { region, version }, wait: 3.5 };
    }
    save.stage = nextStage(st, save.cleared, REGIONS.length);
    refreshStats();
    syncStarsChip();
    persist();
  },
  onImpact: (move, xp) => {
    if (!save.moves.includes(move)) return;
    const up = gainXp(save, move, xp);
    if (up) announceLevel(up);
  },
  onFailure: (from, back) => {
    audio.failure();
    toast(back < from ? `Repli au stage ${stageLabel(back)} · farm, puis revanche` : 'On farme un peu, puis revanche', 'bad');
    save.stage = back;
    persist();
  },
  onKill: (def, st) => {
    const level = levelOf(st);
    const loot = versionLoot(placeOf(st).version);
    if (def.role === 'caid' && !save.caids.includes(def.id)) save.caids.push(def.id);
    if (def.role === 'caid') {
      winCaid(def.id);
      noeKill(def.id, st);
      // [C] Fiches de sauce des caïds de l'izakaya.
      for (const id of grantSauceSheets(save)) if (irisUnlocked(save)) enc.after(3.4, () => toast(`Fiche de sauce : ${SAUCES[id].name}`));
      // Secondes formes : seulement d'un caïd battu avec elle, à la version voulue.
      const forme = irisUnlocked(save) ? grantFormeSheet(save.heroes.iris, def.id, placeOf(st).version) : null;
      if (forme) enc.after(4.8, () => toast(`Fiche de tir : ${FORMES[forme].name}`));
    }
    const gain = coinsFor(def.role, level, save.levels) * gearCoinMul * enc.talentMul('coins');
    const drop = rollDrop(def.role, level, save.nextItemId, effects(save.tree).itemChance * loot.itemChance * enc.talentMul('item'), irisUnlocked(save), regionOf(st).id === 'cambuse', noeHere());
    if (drop) {
      save.nextItemId++;
      gainItem(drop);
    }
    save.coins += gain;
    save.totalCoins += gain;
    save.totalKills++;
    rateCoins += gain;
    rateKills++;
    // Ingrédients lâchés, par type (recettes-coups), et fiches-recettes.
    const ings = rollIngredients(def.id, def.role, effects(save.tree).ingredientMul * loot.ingredients * enc.talentMul('ing'));
    ings.forEach(([t, got], i) => {
      save.ingredients[t] += got;
      fx.number(enc.lastKillPos.add(new Vector3(0, 0.8 + i * 0.35, 0)), `+${got} ${ING_NAME[t]}`, 'loot', ING_COLOR[t]);
    });
    // « Poches cousues » : ce qui tombe file dans les poches de Noé (le butin est déjà compté).
    const pocket = drop || ings.length ? noe?.rafle() : null;
    if (pocket) fx.rafle(enc.lastKillPos, pocket, ings.length ? ING_COLOR[ings[0][0]] : '#ffe68a');
    // La fiche d'un caïd s'annonce après le « Stage libéré ».
    for (const m of sheetsOnKill(save, def.role, def.family, save.totalKills)) {
      if (def.role === 'caid') enc.after(2.7, () => announceSheet(m));
      else announceSheet(m);
    }
    // Les caïds de l'izakaya sans fiche laissent une leçon de maîtrise gratuite.
    const given = def.role === 'caid' ? freeLesson(save, def.family) : null;
    if (given) {
      enc.after(2.7, () => {
        if (given.up) announceLevel(given.up);
        else toast(`Leçon gratuite : ${MOVES[given.move].name}`);
      });
    }
    const n = def.role === 'caid' ? 6 : def.role === 'costaud' ? 3 : 1;
    fx.coins(enc.lastKillPos, n, hud.purse, () => {
      updateCoins();
      bumpPurse();
      audio.coin();
    });
  },
  // Pourboire d'un talent : les pièces de quelques sbires.
  onTalentLoot: (mobs) => {
    const gain = coinsFor('sbire', levelOf(enc.stage), save.levels) * gearCoinMul * enc.talentMul('coins') * mobs;
    save.coins += gain;
    save.totalCoins += gain;
    rateCoins += gain;
    fx.coins(enc.lastKillPos, 2, hud.purse, () => {
      updateCoins();
      bumpPurse();
    });
  },
  onAutoAdvance: (on) => {
    save.autoAdvance = on || enc.retrying; // un farm imposé n'est pas un choix : on repart en avant au chargement
    syncAdvance();
  },
};
hud.advance.addEventListener('click', () => {
  audio.blip();
  enc.setAutoAdvance(!enc.autoAdvance);
  persist();
});

// Même règle quand le combat enchaîne et quand la sauvegarde avance.
enc.nextStage = (done) => nextStage(done, save.cleared, REGIONS.length);

/** Lance (ou relance) le stage en cours. Ne fait jamais monter `runBest` : seul un stage battu compte. */
function startRun(): void {
  syncStarsChip();
  audio.setRegion(regionOf(save.stage).index);
  enc.startStage(save.stage);
  enc.setAutoAdvance(save.autoAdvance);
  // Debug : ?vague=10 démarre directement à la vague du caïd.
  if (params.has('vague')) enc.wave = Math.min(WAVES_PER_STAGE, Math.max(1, Number(params.get('vague')) || 1));
  hud.stage.textContent = `Stage ${stageLabel(save.stage)}`;
  hud.wave.textContent = 'En route…';
}

const bossBar = new BossBar(hud.bossBar);

function updateHud(dt: number): void {
  const status = enc.hudState;
  heroBar.update(enc.heroHp, enc.stats.maxHp, dt);
  heroBar.setEffects(status);
  bossBar.update(enc.boss ? enc.bossRatio : null, status.bossMarks, dt, enc.boss?.shell, enc.boss?.shellMax);
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) hud.toast.hidden = true;
  }
}

const audio = new Audio(save.muted);
audio.setVolumes(save.volSfx, save.volMusic);
enc.sfx = audio;
// NOÉ, le troisième héros : il arrive au début du Jardin. Son modèle n'est construit qu'à ce
// moment. Mise au point : `?noe=ici` (tout de suite) ou `?noe=tout` (tous ses gestes).
let noe: NoeAlly | null = null;
/** Noé est là et arrivé : ses butins, ses améliorations et son bouton existent. */
function noeHere(): boolean {
  return noe !== null && save.heroes.noe.met;
}
{
  const p = () => save.heroes.noe;
  if (params.get('noe') === 'ici') meetNoe(p());
  if (params.get('noe') === 'tout') {
    meetNoe(p());
    p().gestes = [...GESTE_IDS];
    p().slots = 10;
    p().chain = ['sifflets', 'quadriller', 'goujonnettes', 'croute', 'araser', 'denerver', 'chiffonnade', 'monder', 'julienne', 'mirepoix'];
  }
  noe = new NoeAlly(enc.allyWorld(), {
    profile: p,
    mods: () => applyNoeTalents(noeGearMods(save), save.heroes.noe.talents),
    look: () => noeLook(save),
    foeHp: () => (enc.stage === NOE_STAGE ? NOE_REGLAGES.foeHpFirst : NOE_REGLAGES.foeHp) * (save.grands ? NOE_REGLAGES.foeHpTour : 1),
    mastered: (id, level) => toast(`${GESTE_NOE[id].name} : maîtrise ${level}`),
    busyTalk: () => enc.duo.talking || !!irisIntro?.playing,
    withIris: () => enc.duo.standing && save.heroes.iris.met && !irisIntro?.playing,
    place: () => ({ region: regionOf(enc.stage).id, stage: enc.stage }),
    arrived: () => {
      meetNoe(p());
      refreshStats();
      persist();
    },
  });
  enc.addAlly(noe);
  (window as unknown as { __noe?: NoeAlly }).__noe = noe;
}

/** Il arrive au début du Jardin (ou tout de suite, pour qui est déjà plus loin). */
function noeWave(st: number, wave: number): void {
  if (!noe || save.heroes.noe.met) return;
  const how = noeArrival(save, st);
  if (how === 'now') {
    meetNoe(save.heroes.noe);
    toast(save.heroes.noe.parti ? 'Noé est de retour' : 'Noé « Sifflet » rejoint la brigade');
    persist();
  } else if (how === 'scene' && wave === NOE_WAVE) noe.arrive();
}

/** Les fiches de Noé tombent des caïds battus avec lui. */
function noeKill(caid: string, st: number): void {
  if (!noe) return;
  const g = grantNoeSheet(save.heroes.noe, caid, placeOf(st).version);
  if (g) enc.after(4.1, () => toast(g.needs ? `Fiche de Noé : ${g.name}` : `Noé apprend : ${g.name}`));
}

// --- Capacités activables ---
const abilities = new Abilities({
  enc,
  audio,
  scene,
  reached: () => Math.max(save.bestStage + 1, levelOf(enc.stage)),
  banner: (text) => fx.combo(`${text} !`),
  notify: (text) => toast(text),
});
enc.abilities = abilities;
abilities.haste = hasteOf(save.perks);
/** Le combat est à l'écran et jouable (sur téléphone, la carte à mi-hauteur le laisse visible). */
const enCombat = (): boolean => state === 'play' || (estTel() && state === 'map');
/** Déclenchement par le joueur (bouton, clavier ou manette). */
function useAbility(id: AbilityId): void {
  if (!enCombat() || gallery || !guide.unlocked('capacites')) return;
  if (!abilities.use(id)) audio.blip(0.5);
  abilityBar.refresh();
}
const abilityBar = new AbilityBar($('abilities'), abilities, useAbility);
const input = new Input();

// --- Prise en main progressive ---
// Debug : ?guide=off affiche tout sans présentations.
if (params.get('guide') === 'off') Object.assign(save.guide, { off: true, seen: [...STEP_IDS] });
const guide = new Guide(() => save.guide, syncGuide);
const guideCard = new GuideCard($('guide'), guide, () => audio.blip(1.2));

/** N'affiche que ce que Gaspard a déjà présenté. */
function syncGuide(): void {
  const u = (id: Parameters<Guide['unlocked']>[0]) => guide.unlocked(id);
  hud.shop.hidden = !u('boutique');
  hud.shop.querySelector<HTMLElement>('[data-tab="combo"]')!.hidden = !u('chaine');
  hud.shop.querySelector<HTMLElement>('[data-tab="gear"]')!.hidden = !u('equipement');
  hud.abilities.hidden = !u('capacites');
  hud.advance.hidden = !u('avancer');
  hud.speed.hidden = !u('vitesse');
  hud.starsBtn.hidden = !u('etoiles');
  $('mapBtn').hidden = !u('avancer');
  $('wardrobeBtn').hidden = !u('vestiaire');
  comboPanel.classList.toggle('no-kitchen', !u('cuisine'));
  comboPanel.classList.toggle('no-mastery', !u('maitrise'));
  comboPanel.classList.toggle('no-rules', !save.guide.off);
  guideCard.sync();
}

function guideContext(): GuideContext {
  return {
    coins: save.coins,
    wave: enc.wave,
    hpRatio: enc.hpRatio,
    farming: !enc.autoAdvance,
    runBest: save.runBest,
    bestStage: save.bestStage,
    recipeReady: RECIPES.some((r) => save.sheets.includes(r.move) && !save.moves.includes(r.move) && canAfford(save.ingredients, r.needs)),
    slotAffordable: save.slots - 3 < SLOT_COSTS.length && save.coins >= SLOT_COSTS[save.slots - 3],
    masteryUp: save.moves.some((m) => masteryOf(save.mastery[m] ?? 0).level >= 2),
    items: save.items.length,
    stars: save.stars,
    prestiges: save.prestiges,
    ruleSlots: ruleSlotsOf(save.tree, save.perks),
    freshVersion: isVersionDone(save.cleared, 0, 1) && clearedIn(save.cleared, 0, 2) === 0,
    worldFreed: canTour(save),
    met: { ...enc.met, ...enc.metCambuse },
    iris: irisUnlocked(save) && save.heroes.iris.met && !irisIntro?.playing,
    irisReaction: save.heroes.iris.reactions.length > 0,
  };
}

// --- Vitesse ×2 (le combat seulement) ---
function syncSpeed(): void {
  hud.speed.textContent = `×${save.speed}`;
  hud.speed.setAttribute('aria-pressed', String(save.speed === 2));
  hud.speed.setAttribute('aria-label', save.speed === 2 ? 'Vitesse ×2 (revenir à ×1)' : 'Vitesse ×1 (passer à ×2)');
  hud.speed.title = 'Vitesse du combat (touche V, B à la manette)';
}
function toggleSpeed(): void {
  if (state !== 'play' || !guide.unlocked('vitesse')) return;
  save.speed = save.speed === 2 ? 1 : 2;
  audio.blip(save.speed === 2 ? 1.4 : 0.9);
  syncSpeed();
  persist();
}
hud.speed.addEventListener('click', () => {
  toggleSpeed();
});

let state: State = 'title';
let saveTimer = 0;

// --- Qualité graphique (menu Pause, volet Graphismes) ---
quality.brancher({ engine, scene, stage, combat: enc, blip: () => audio.blip() });

function setState(next: State): void {
  state = next;
  ui.title.hidden = next !== 'title';
  ui.pause.hidden = next !== 'pause';
  ui.offline.hidden = next !== 'offline';
  ui.stars.hidden = next !== 'stars';
  syncHudVisible();
  // La Pause et la carte du chef prennent tout le tiroir ; en sortant, il reprend sa mi-hauteur.
  if (estTel() && (next === 'pause' || next === 'stars')) coque.agrandir(true);
  else if (estTel() && next === 'play') coque.agrandir(false);
  if (next !== 'map') worldMap.close();
  if (next !== 'scene') regionScene.close();
  if (next !== 'play') irisIntro?.cancel();
  document.body.classList.toggle('in-wardrobe', next === 'wardrobe');
  if (next !== 'wardrobe' && wardrobe.isOpen) {
    wardrobe.close();
    // Le décor reprend directement là où Gaspard en est.
    stage.update(0, enc.heroX, true);
  }
  if (next === 'title') {
    refreshRecord();
    ui.play.focus({ preventScroll: true });
  } else if (next === 'wardrobe') {
    wardrobe.open();
    $('wardrobeClose').focus({ preventScroll: true });
    persist();
  } else if (next === 'pause') {
    pauseMenu.open();
    ui.resume.focus({ preventScroll: true });
    persist();
  } else if (next === 'stars') {
    renderStars();
    ui.starsClose.focus({ preventScroll: true });
  } else if (next === 'map' || next === 'scene') {
    persist(); // la carte et la scène se focalisent elles-mêmes à l'ouverture
  } else if (next === 'offline') {
    ui.offlineBtn.focus({ preventScroll: true });
  } else {
    (document.activeElement as HTMLElement | null)?.blur();
  }
}

/** Sur téléphone, la carte et le vestiaire s'ouvrent dans le tiroir : le HUD reste. */
function syncHudVisible(): void {
  ui.hud.hidden = state === 'title' || state === 'offline' || state === 'stars' || state === 'scene' || (state === 'map' && mapFrom === 'title') || (!estTel() && (state === 'wardrobe' || state === 'map'));
  // Sur téléphone, la Pause reste à portée depuis la carte et le vestiaire.
  ui.pauseBtn.hidden = state !== 'play' && !(estTel() && (state === 'map' || state === 'wardrobe'));
}

function refreshRecord(): void {
  ui.record.textContent =
    save.bestStage > 0
      ? `Record : niveau ${save.bestStage}${save.prestiges ? ` · ${save.prestiges} réouverture(s)` : ''}${save.grands ? ` · ${save.grands} Tournée(s)` : ''} · En salle : stage ${stageLabel(save.stage)}`
      : '';
  $('mapTitleBtn').hidden = save.bestStage <= 0;
}

function persist(): void {
  writeSave(save);
}

function syncMute(): void {
  ui.muteBtn.setAttribute('aria-pressed', String(save.muted));
  ui.muteBtn.setAttribute('aria-label', save.muted ? 'Activer le son' : 'Couper le son');
}

// --- Prestige : carte du chef ---
const starTree = new StarTree($('tree'), () => ({ tree: save.tree, stars: save.stars }), (id) => {
  const l = save.tree[id] ?? 0;
  save.stars -= NODE_BY_ID[id].cost(l);
  save.tree[id] = l + 1;
  refreshStats();
  audio.buy();
  persist();
  renderStars();
  syncStarsChip();
});
let prestigeArmed = false;

function syncStarsChip(): void {
  const gain = starsFor(save.runBest);
  hud.starsBtn.textContent = gain > 0 ? `★ Fermer : +${gain}` : `★ ${save.stars}`;
  hud.starsBtn.classList.toggle('ready', gain > 0);
}

function renderStars(): void {
  starTree.render();
  ui.starsHave.textContent = String(save.stars);
  ui.starsTotal.textContent = save.prestiges ? `· ${save.starsTotal} gagnées en ${save.prestiges} fermeture${save.prestiges > 1 ? 's' : ''}` : '';
  const gain = starsFor(save.runBest);
  const restart = restartStage(save.tree, save.won);
  prestigeArmed = false;
  ui.prestigeBtn.textContent = gain > 0 ? `Fermer le restaurant (+${gain} ★)` : 'Fermer le restaurant';
  ui.prestigeBtn.setAttribute('aria-disabled', String(gain <= 0));
  ui.prestigeBtn.classList.toggle('off', gain <= 0);
  ui.prestigeInfo.innerHTML =
    gain > 0
      ? `Meilleur niveau de cette partie : <b>niveau ${save.runBest}</b>. Tu repars du stage ${stageLabel(restart)} sans pièces ni améliorations. Tu gardes les coups, la chaîne, l'équipement, les ingrédients, les versions des restaurants et la carte du chef.`
      : `Atteins le niveau ${PRESTIGE_MIN_STAGE} pour gagner tes premières étoiles (actuel : niveau ${save.runBest}). Plus tu vas loin, plus tu en gagnes.`;
}

function doPrestige(): void {
  const gain = starsFor(save.runBest);
  if (gain <= 0) return;
  save.stars += gain;
  save.starsTotal += gain;
  save.prestiges++;
  save.coins = 0;
  save.levels = { affutage: 0, endurance: 0, cadence: 0, oeil: 0, recup: 0, pourboire: 0 };
  save.heroes.iris.levels = emptyIrisLevels();
  save.heroes.noe.levels = emptyNoeLevels();
  save.stage = restartStage(save.tree, save.won);
  save.runBest = levelOf(save.stage);
  save.autoAdvance = true;
  refreshStats();
  enc.startStage(save.stage);
  enc.setAutoAdvance(true);
  fx.clear();
  updateCoins();
  syncStarsChip();
  persist();
  setState('play');
  audio.prestige();
  toast(`Réouverture · +${gain} ★`);
  enc.after(0.9, () => fx.say(pick(LINES[save.heroes.gaspard.tone].prestige), () => new Vector3(enc.heroX + 0.1, 2.45, enc.heroZ), 3.5));
}

hud.starsBtn.addEventListener('click', () => {
  audio.blip();
  setState('stars');
});
ui.starsClose.addEventListener('click', () => {
  audio.blip(0.8);
  setState('play');
});
ui.prestigeBtn.addEventListener('click', () => {
  if (starsFor(save.runBest) <= 0) return;
  if (!prestigeArmed) {
    // Deux temps : on demande confirmation sur le bouton lui-même.
    prestigeArmed = true;
    ui.prestigeBtn.textContent = 'Sûr ? Toucher encore pour fermer';
    audio.blip(0.7);
    return;
  }
  doPrestige();
});

// --- Gains hors ligne ---
let offlineGain = 0;
let afterOffline: State = 'title';
const OFFLINE_NOTES = [
  "Pendant ton absence, j'ai découpé {k} légumes. Personne n'a dit merci.",
  "{k} ennemis en julienne. Toi, tu faisais quoi ? Non, ne dis rien.",
  "J'ai tenu la cuisine tout seul. {k} KO. Je ne demande pas de médaille. Enfin si, un peu.",
];

/** Affiche le récap si l'absence dépasse une minute. */
function offerOffline(seconds: number, back: State): boolean {
  if (seconds < 60 || save.coinRate <= 0) return false;
  const tf = effects(save.tree);
  const cap = OFFLINE_CAP_S * (tf.offlineCapH / 12);
  const eff = OFFLINE_EFFICIENCY * (tf.offlineEff / 0.6);
  const s = Math.min(seconds, cap);
  offlineGain = save.coinRate * s * eff;
  const kills = Math.max(1, Math.round(save.killRate * s * eff));
  const note = OFFLINE_NOTES[Math.floor(Math.random() * OFFLINE_NOTES.length)].replace('{k}', fmt(kills));
  ui.offlineNote.textContent = `« ${note} »`;
  ui.offlineCoins.textContent = fmt(offlineGain);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  ui.offlineTime.textContent = `Absence : ${h ? `${h} h ` : ''}${m} min${seconds > cap ? ` (plafond ${tf.offlineCapH} h)` : ''} · rendement ${Math.round(eff * 100)} %`;
  // La carte et la scène ne se rouvrent pas derrière le récap : retour au service.
  afterOffline = back === 'map' || back === 'scene' ? 'play' : back;
  save.totalKills += kills;
  setState('offline');
  return true;
}

ui.offlineBtn.addEventListener('click', () => {
  audio.blip(1.2);
  save.coins += offlineGain;
  save.totalCoins += offlineGain;
  offlineGain = 0;
  updateCoins();
  persist();
  setState(afterOffline);
});

// --- Interactions ---
// Le contexte audio ne peut naître qu'après un geste de l'utilisateur.
for (const ev of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(ev, () => audio.unlock(), { capture: true });
}

ui.play.addEventListener('click', () => {
  audio.blip();
  audio.startMusic();
  if (!gallery) startRun();
  setState('play');
});
ui.resume.addEventListener('click', () => {
  audio.blip();
  setState('play');
});
ui.quit.addEventListener('click', () => {
  audio.blip(0.8);
  audio.stopMusic();
  if (!gallery) enc.startStage(save.stage);
  fx.clear();
setState('title');
});
ui.pauseBtn.addEventListener('click', () => {
  audio.blip(0.8);
  setState('pause');
});
function toggleMute(): void {
  save.muted = !save.muted;
  audio.unlock();
  audio.setMuted(save.muted);
  audio.blip();
  syncMute();
  persist();
}
ui.muteBtn.addEventListener('click', () => {
  toggleMute();
  pauseMenu.sync();
});

const pauseMenu = new PauseMenu({
  save: () => save,
  persist: () => {
    persist();
    abilities.persist();
  },
  halt: () => engine.stopRenderLoop(),
  setVolumes: (sfx, music) => {
    save.volSfx = sfx;
    save.volMusic = music;
    audio.setVolumes(sfx, music);
    persist();
  },
  toggleMute,
  skipGuide: () => {
    guide.skipAll();
    persist();
  },
  blip: (p) => audio.blip(p),
  // Téléphone : la Pause reprend les boutons rangés du HUD.
  vitesse: () => {
    save.speed = save.speed === 2 ? 1 : 2;
    syncSpeed();
    persist();
  },
  carteDuChef: () => setState('stars'),
});

// --- Vestiaire ---
// Le combat continue pendant qu'on s'habille : la simulation tourne, mais la scène du
// jeu n'est plus dessinée, tout le budget graphique va à l'aperçu (voir la boucle).
let wardrobeFrom: State = 'play';
// --- Iris : Combos, barre de vie, capacités, carnet ------------------------------
const irisChanged = () => {
  refreshStats();
  persist();
};
const codex = new IrisCodex(document.body, () => ({ sauces: save.heroes.iris.sauces, reactions: save.heroes.iris.reactions, forms2: save.heroes.iris.forms2, sheets2: save.heroes.iris.sheets2 }));
/** Découvertes pas encore lues (les sauces de départ ne comptent pas). */
const codexUnread = () => {
  const i = save.heroes.iris;
  return [...i.sauces.filter((s) => !STARTING_SAUCES.includes(s)), ...i.reactions].filter((id) => !i.read.includes(id)).length;
};
function openCodex(): void {
  const i = save.heroes.iris;
  i.read = [...new Set([...i.read, ...i.sauces, ...i.reactions])];
  audio.blip(1.2);
  codex.open();
  syncCodexBadge();
  persist();
}
$('codexPauseBtn').addEventListener('click', openCodex);
function syncCodexBadge(): void {
  const open = irisUnlocked(save);
  const n = open ? codexUnread() : 0;
  $('codexPauseBtn').hidden = !open;
  $('codexPauseBtn').textContent = `Carnet de chimie${n ? ` (${n} nouveau${n > 1 ? 'x' : ''})` : ''}`;
}

const IRIS_ABILITY_NAMES = Object.fromEntries(IRIS_ABILITIES.map((a) => [a.id, a.name.replace(/ !$/, '')])) as Record<IrisAbilityId, string>;
const irisHooks: IrisPanelHooks = {
  save: () => save,
  setChain: (c) => {
    save.heroes.iris.chain = uniqueSauceChain(c, save.heroes.iris.sauces, save.heroes.iris.slots);
    audio.blip(1.1);
    irisChanged();
  },
  cook: (id) => {
    if (!cookSauce(save, id)) return;
    toast(`Nouvelle sauce : ${SAUCES[id].name}`);
    audio.buy();
    irisChanged();
  },
  lesson: (id) => {
    const level = lessonSauce(save, id);
    if (level === false) return;
    if (level) toast(`${SAUCES[id].name} : maîtrise ${level}`);
    else audio.blip(1.4);
    irisChanged();
  },
  buySlot: () => {
    if (!buySauceSlot(save)) return;
    updateCoins();
    toast(`Iris : emplacement ${save.heroes.iris.slots} débloqué`);
    audio.buy();
    irisChanged();
  },
  setRule: (i, r) => {
    const rules = save.heroes.iris.rules;
    while (rules.length < i) rules.push(null);
    rules[i] = r && IRIS_CONDITIONS.some((c) => c.id === r.cond) ? { cond: r.cond as IrisCondId, act: decodeIrisAct(r.act) } : null;
    irisChanged();
  },
  ruleSlots: () => ruleSlotsOf(save.tree, save.perks),
  openCodex,
  unread: codexUnread,
};
const irisPanelEl = $('irisPanel');
const irisPanel = new IrisPanel(irisPanelEl, irisHooks);
// L'éditeur de gestes de Noé, rangé à côté de ceux de Gaspard et d'Iris.
const noePanelEl = document.createElement('div');
noePanelEl.id = 'noePanel';
noePanelEl.className = 'combo-panel';
noePanelEl.hidden = true;
irisPanelEl.after(noePanelEl);
const noePanel = new NoePanel(noePanelEl, {
  save: () => save,
  persist: () => {
    updateCoins();
    persist();
  },
  blip: (p) => audio.blip(p),
  toast: (t) => toast(t),
});

const heroPick = $('heroPick');
// Le même sélecteur sert aux trois onglets : il se range au-dessus d'eux.
hud.shop.querySelector('.shop-list')!.before(heroPick);
heroPick.setAttribute('aria-label', 'De quel héros');
heroPick.innerHTML =
  `<button type="button" data-pick="gaspard">${PORTRAIT_GASPARD}<span>Gaspard</span></button>` +
  `<button type="button" data-pick="iris">${PORTRAIT_IRIS}<span>Iris</span></button>` +
  `<button type="button" data-pick="noe">${NOE_PORTRAIT}<span>Noé</span></button>`;
/** Les améliorations de chaque héros. */
const upgradesOf = (h: HeroPick): ShopDef[] => (h === 'iris' ? IRIS_UPGRADES : h === 'noe' ? NOE_UPGRADES : UPGRADES);
function syncHeroPick(): void {
  const here: Record<HeroPick, boolean> = { gaspard: true, iris: irisUnlocked(save), noe: noeHere() };
  if (!here[comboHero]) comboHero = 'gaspard';
  const n = Object.values(here).filter(Boolean).length;
  heroPick.hidden = n < 2;
  heroPick.classList.toggle('trois', n > 2);
  shop.use(upgradesOf(comboHero));
  comboPanel.hidden = comboHero !== 'gaspard';
  irisPanelEl.hidden = comboHero !== 'iris';
  noePanelEl.hidden = comboHero !== 'noe';
  for (const b of heroPick.querySelectorAll<HTMLElement>('button')) {
    const who = b.dataset.pick as HeroPick;
    b.hidden = !here[who];
    b.setAttribute('aria-pressed', String(who === comboHero));
    b.setAttribute('aria-label', who === 'iris' ? 'Iris' : who === 'noe' ? 'Noé' : 'Gaspard');
  }
}
heroPick.addEventListener('click', (e) => {
  const who = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.pick as HeroPick | undefined;
  if (!who) return;
  comboHero = who;
  audio.blip();
  syncHeroPick();
  if (who === 'iris') irisPanel.refresh(true);
  else if (who === 'noe') noePanel.refresh(true);
  else if (who === 'gaspard') editor.refresh(true);
  shop.refresh();
  if (tab === 'gear') gearPanel.refresh(true);
});

let irisBar: HealthBar | null = null;
let irisSkin = '';
/** Sur petit écran : quelle rangée de capacités est montrée. */
let showIris = false;
const irisAbilityBox = $('irisAbilities');
function useIrisAbility(id: IrisAbilityId): void {
  if (!enCombat() || gallery || !irisUnlocked(save)) return;
  if (enc.duo.abilities.use(id)) fx.combo(`${IRIS_ABILITY_NAMES[id]} !`);
  else audio.blip(0.5);
}
const irisAbilityBar = new IrisAbilityBar(irisAbilityBox, () => enc.duo.abilities, useIrisAbility, () => {
  abilities.toggleAuto();
  abilityBar.refresh();
});
for (const [box, face] of [[hud.abilities, PORTRAIT_IRIS], [irisAbilityBox, PORTRAIT_GASPARD]] as const) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'ab-switch';
  b.innerHTML = face;
  b.setAttribute('aria-label', face === PORTRAIT_IRIS ? 'Voir les capacités d’Iris' : 'Voir les capacités de Gaspard');
  b.addEventListener('click', () => {
    showIris = !showIris;
    audio.blip();
    ui.hud.classList.toggle('show-iris', showIris);
    (showIris ? irisAbilityBox : hud.abilities).querySelector<HTMLElement>('.ab-switch')!.focus({ preventScroll: true });
  });
  box.prepend(b);
}
window.addEventListener('keydown', (e) => {
  const id = IRIS_KEYS[e.key.toLowerCase()];
  const t = e.target;
  if (!id || e.repeat || e.ctrlKey || e.metaKey || e.altKey || t instanceof HTMLSelectElement || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
  useIrisAbility(id);
});

// --- Combat à trois (ui/trio.ts) : un héros à la fois, dès que Noé est là -------
const svgDe = (sel: string): string => document.querySelector(`${sel} svg`)?.outerHTML ?? '';
const trait = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/></svg>`;
const GASPARD_CAPS: Record<AbilityId, [string, string]> = { feu: ['Feu', 'F'], cafe: ['Café', 'G'], flambe: ['Flambé', 'H'], service: ['Service', 'J'] };
const IRIS_CAPS: Record<IrisAbilityId, string> = { doubleDose: 'Double', nappage: 'Nappage', chaine: 'Chaîne', bouillon: 'Bouillon', paravent: 'Mousse' };
/** Noé : nom sur le bouton, touche (main gauche, libres), icône. */
const NOE_BOUTONS: Record<NoeCap, [string, string, string]> = {
  derriere: ['Derrière !', 'A', 'M4 19C5 7 16 4 19 14M19 14l-5-2M19 14l2-5'],
  coupeFile: ['Coupe-file', 'Z', 'M2 12h19M16 7l5 5-5 5M6 4v16M11 6v12'],
  chaud: ['Chaud devant', 'Q', 'M4 20L18 6M14 4l6 6M4 8c2-1 2-3 4-4M15 20c1-2 3-2 4-4'],
  plats: ['Entre 2 plats', 'S', 'M12 3l5 5-5 5-5-5zM5 14l4 4-4 4M19 14l-4 4 4 4'],
  ultime: ['Le harnais', 'D', 'M4 4l16 16M20 4L4 20M12 2v20M2 12h20'],
};
const irisKey = (id: IrisAbilityId): string => Object.keys(IRIS_KEYS).find((k) => IRIS_KEYS[k] === id)!.toUpperCase();
/** Iris est à ses côtés (sinon Noé est seul avec Gaspard). */
const irisHere = (): boolean => irisUnlocked(save) && enc.duo.active;
function trioHeroes(): TrioHero[] {
  if (!noe) return [];
  const her = enc.duo.brain;
  const hers = enc.duo.abilities;
  const lui = noe;
  const tous: TrioHero[] = [
    {
      id: 'gaspard', bar: { name: 'Gaspard', portrait: GASPARD_PORTRAIT }, skin: params.get('barre') ?? save.heroes.gaspard.bar, hp: enc.heroHp, maxHp: enc.stats.maxHp,
      caps: ABILITIES.map((d) => ({
        id: d.id, name: GASPARD_CAPS[d.id][0], key: GASPARD_CAPS[d.id][1], icon: svgDe(`#abilities [data-ability="${d.id}"]`),
        locked: !abilities.unlocked(d), lockLabel: d.lockLabel, cd: abilities.cooldownLeft(d.id), cdMax: d.cooldown,
        on: d.duration ? abilities.activeLeft(d.id) / d.duration : 0, ult: d.id === 'service',
      })),
    },
    {
      id: 'iris', bar: IRIS_BAR_HERO, skin: save.heroes.iris.bar, hp: her.isDown ? 0 : her.hp, maxHp: her.stats.maxHp,
      caps: IRIS_ABILITIES.map((d) => ({
        id: d.id, name: IRIS_CAPS[d.id], key: irisKey(d.id), icon: svgDe(`#irisAbilities [data-iris="${d.id}"]`),
        locked: !hers.unlocked(d), lockLabel: stageLabel(d.unlockStage), cd: hers.cd[d.id], cdMax: d.cooldown,
        on: d.duration ? hers.left[d.id] / d.duration : 0, ult: d.id === 'chaine',
      })),
    },
    {
      id: 'noe', bar: { name: 'Noé', portrait: NOE_PORTRAIT }, skin: save.heroes.noe.bar, hp: Math.max(0, lui.hp), maxHp: lui.maxHp,
      appuis: { n: lui.appuis.n, max: lui.appuis.max },
      caps: (Object.keys(NOE_CAPS) as NoeCap[]).map((c) => ({
        id: c, name: NOE_BOUTONS[c][0], key: NOE_BOUTONS[c][1], icon: trait(NOE_BOUTONS[c][2]),
        locked: !lui.abilities.unlocked(c), lockLabel: `${NOE_CAPS[c].gestes} gestes`, cd: lui.abilities.left(c), cdMax: NOE_CAPS[c].cd * lui.mods.capCd,
        on: 0, ult: c === 'ultime',
      })),
    },
  ];
  return irisHere() ? tous : tous.filter((h) => h.id !== 'iris');
}
function useNoeAbility(c: NoeCap): void {
  if (!enCombat() || gallery || !noe || !trio.actif) return;
  if (noe.abilities.use(c)) fx.combo(`${NOE_CAPS[c].name.replace(/ !$/, '')} !`);
  else audio.blip(0.5);
}
function useTrio(hero: TrioId, cap: string): void {
  if (hero === 'gaspard') useAbility(cap as AbilityId);
  else if (hero === 'iris') useIrisAbility(cap as IrisAbilityId);
  else useNoeAbility(cap as NoeCap);
}
const trio = new Trio(ui.hud, {
  heroes: trioHeroes,
  use: useTrio,
  auto: () => abilities.auto,
  toggleAuto: () => {
    abilities.toggleAuto();
    enc.team.setAuto(abilities.auto);
    abilityBar.refresh();
  },
  blip: () => audio.blip(),
});
function updateTrio(dt: number): void {
  // Dès que Noé est là, avec ou sans Iris : sa barre et ses capacités ne doivent jamais manquer.
  const on = noeHere();
  trio.activer(on, guide.unlocked('capacites'));
  // Avec une barre à l'écran, « Auto » coupé laisse la main au joueur.
  if (noe) noe.abilities.manual = on && guide.unlocked('capacites');
  trio.update(dt);
}
// Noé : A Z Q S D (libres) ; X passe au héros suivant, R à celui dont l'ultime est prêt.
window.addEventListener('keydown', (e) => {
  const t = e.target;
  if (!trio.actif || state !== 'play' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || t instanceof HTMLSelectElement || t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return;
  const k = e.key.toUpperCase();
  const cap = (Object.keys(NOE_BOUTONS) as NoeCap[]).find((c) => NOE_BOUTONS[c][1] === k);
  if (cap) useNoeAbility(cap);
  else if (k === 'X') trio.suivant();
  else if (k === 'R') trio.allerUltime();
});

/** Barre de vie, capacités et pastilles : tout ce qu'Iris ajoute au HUD. */
function updateIrisHud(dt: number): void {
  const open = irisUnlocked(save) && enc.duo.active;
  ui.hud.classList.toggle('duo', open);
  irisAbilityBox.hidden = !open || hud.abilities.hidden;
  for (const b of document.querySelectorAll<HTMLElement>('.ab-switch')) b.hidden = !open;
  if (!open) {
    irisBar?.dispose();
    irisBar = null;
    return;
  }
  if (!irisBar) {
    irisBar = new HealthBar(document.querySelector<HTMLElement>('.heropanel')!);
    irisBar.setHero(IRIS_BAR_HERO);
    irisSkin = '';
  }
  if (irisSkin !== save.heroes.iris.bar) irisBar.setSkin((irisSkin = save.heroes.iris.bar));
  const b = enc.duo.brain;
  irisBar.update(b.isDown ? 0 : b.hp, b.stats.maxHp, dt);
  enc.team.setAuto(abilities.auto);
  irisAbilityBar.refresh(abilities.auto);
}

const wardrobe = new Wardrobe({
  engine,
  iris: irisHooks,
  save: () => save,
  combos: comboHooks,
  gearFor: (hero) => makeGearHooks(gearDeps, hero),
  abilities,
  changed: () => {
    enc.setChain(save.chain);
    refreshStats();
    abilityBar.refresh();
    persist();
  },
  close: () => closeWardrobe(),
  blip: (p) => audio.blip(p),
});
function openWardrobe(): void {
  if (state !== 'play' && state !== 'pause') return;
  wardrobeFrom = state;
  audio.blip(1.2);
  setState('wardrobe');
}
function closeWardrobe(): void {
  if (state !== 'wardrobe') return;
  audio.blip(0.8);
  setState(wardrobeFrom);
  // La manette et le clavier retrouvent le bouton d'où l'on vient.
  if (wardrobeFrom === 'pause') $('wardrobePauseBtn').focus({ preventScroll: true });
}
$('wardrobeBtn').addEventListener('click', openWardrobe);

// --- Téléphone : barre de navigation et tiroir (ui/tel.ts) ---
/** Ce qu'affiche le tiroir : déduit de l'état du jeu, jamais tenu à part. */
function ecranTel(): Ecran | null {
  if (state === 'pause') return 'pause';
  if (state === 'stars') return 'pause';
  if (state === 'map') return 'map';
  if (state === 'wardrobe') return 'wardrobe';
  return state === 'play' && hud.shop.classList.contains('open') && !hud.shop.hidden ? tab : null;
}
function fermerTiroir(): void {
  hud.shop.classList.remove('open');
  coque.agrandir(false);
  // La carte regardée depuis le titre ramène au titre.
  if (state === 'map' && mapFrom === 'title') closeMap();
  else if (state !== 'play') setState('play');
  if (tab === 'gear') for (const it of save.items) it.isNew = false;
  syncCoque();
}
/** D'un écran à l'autre sans repasser par le combat ; toucher l'écran ouvert le referme. */
function allerTel(e: Exclude<Ecran, 'pause'>): void {
  if (ecranTel() === e) {
    audio.blip(0.8);
    fermerTiroir();
    return;
  }
  if (state !== 'play' && state !== 'pause' && state !== 'stars' && state !== 'map' && state !== 'wardrobe') return;
  if (ecranTel() === 'pause' || ecranTel() === null) coque.agrandir(false);
  audio.blip(1.1);
  if (e === 'map' || e === 'wardrobe') {
    hud.shop.classList.remove('open');
    if (e === 'map') {
      mapFrom = 'play';
      setState('map');
      worldMap.open(false);
      newVersion = false;
      syncMapBadge();
    } else {
      wardrobeFrom = 'play';
      setState('wardrobe');
    }
  } else {
    if (state !== 'play') setState('play');
    setTab(e);
    hud.shop.classList.add('open');
    shop.refresh();
  }
  syncCoque();
}
const coque = new Coque({ aller: allerTel, fermer: () => { audio.blip(0.8); fermerTiroir(); }, taille: () => recadrer() });

/** La place libre du combat, mesurée quelques fois par seconde et à chaque changement d'écran. */
let cadreT = 0;
function recadrer(): void {
  cadreT = 0;
}
/** Les trois héros pour le cadrage : où ils sont, et l'arrivée du saut de Noé (anticipée). */
function heros(lui: NoeAlly): { x: number; z: number; r: number }[] {
  const out = [{ x: enc.heroX, z: enc.heroZ, r: 0.75 }];
  if (irisHere()) {
    const elle = enc.duo.position;
    out.push({ x: elle.x, z: elle.z, r: 0.65 });
  }
  const ici = lui.position;
  out.push({ x: ici.x, z: ici.z, r: 0.7 });
  const saut = (lui as unknown as { move: { to: Vector3 } | null }).move;
  if (saut) out.push({ x: saut.to.x, z: saut.to.z, r: 0.7 });
  return out;
}

/** Ce que la place libre permet d'aller loin devant Gaspard (m), sans trop reculer la caméra. */
function porteeBureau(): number {
  const p = stage.bureau?.[0];
  if (!p) return Infinity;
  const demi = Math.tan(stage.camera.fov / 2) * (window.innerWidth / window.innerHeight);
  const visible = 2 * demi * Math.max(10.5, 6.5 / demi) * ((p.x1 - p.x0) / window.innerWidth);
  return Math.max(5, visible * 1.2 - 4);
}

function cadrage(dt: number): void {
  const b = enc.boss;
  stage.boss = b && {
    droite: Math.min(6.2, Math.max(3.4, b.x - enc.heroX + b.def.radius * (b.def.scale ?? 1) * 2.1 + 0.3)),
    sommet: Math.min(6.2, Math.max(2.8, b.view.centerY() * 2.9)),
  };
  // À trois : le cadre garde les héros entiers, y compris là où Noé va se poser.
  stage.equipe = trio.actif && noe ? heros(noe) : null;
  // Ordinateur : le caïd entre aussi dans le cadre (le téléphone a sa propre marge pour lui).
  if (stage.equipe && b && !estTel()) stage.equipe.push({ x: b.x, z: b.z, r: b.def.radius * (b.def.scale ?? 1) * 1.3, h: Math.min(6, b.view.centerY() * 2.1) });
  // Écran étroit : sa ligne arrière reste assez près pour tenir dans le cadre avec les deux autres.
  // Ordinateur : sa portée suit la largeur libre à gauche du panneau.
  if (noe) noe.porteeMax = !trio.actif ? Infinity : estTel() ? (window.innerWidth < window.innerHeight ? 5 : Infinity) : porteeBureau();
  if ((cadreT -= dt) <= 0) {
    cadreT = 0.25;
    const places = mesurer();
    stage.bureau = state === 'play' || state === 'pause' ? mesurerBureau() : null;
    if (places || !estTel()) stage.places = places;
    if (state === 'title' || state === 'offline' || state === 'scene') stage.places = null;
  }
  const p = stage.place;
  if (!p) Object.assign(libre, { x0: 0, y0: 0, x1: window.innerWidth, y1: window.innerHeight });
  else if (p.x0 !== libre.x0 || p.y0 !== libre.y0 || p.x1 !== libre.x1 || p.y1 !== libre.y1) {
    Object.assign(libre, p);
    const c = document.body.style;
    c.setProperty('--l-haut', `${Math.round(p.y0)}px`);
    c.setProperty('--l-bas', `${Math.round(p.y1)}px`);
    c.setProperty('--l-x', `${Math.round((p.x0 + p.x1) / 2)}px`);
  }
}

// Raccourcis : le ticket mène à la carte, les pièces aux améliorations, une barre de vie aux combos.
const touche = (e: Exclude<Ecran, 'pause'>, ouverte: boolean) => {
  if (estTel() && ouverte && ecranTel() !== e) allerTel(e);
};
document.querySelector('#hud .ticket')!.addEventListener('click', () => touche('map', guide.unlocked('avancer')));
hud.purse.addEventListener('click', () => touche('up', guide.unlocked('boutique')));
document.querySelector('#hud .heropanel')!.addEventListener('click', (e) => {
  const barre = (e.target as HTMLElement).closest('.hpbar');
  if (!estTel() || !barre || !guide.unlocked('boutique') || !guide.unlocked('chaine')) return;
  comboHero = barre.previousElementSibling ? 'iris' : 'gaspard';
  if (ecranTel() !== 'combo') allerTel('combo');
  syncHeroPick();
  if (comboHero === 'iris') irisPanel.refresh(true);
  else editor.refresh(true);
});

/** Achat éclair : le meilleur gain de puissance par pièce, à la quantité choisie (×1, ×10, max). */
let eclair: AnyUpgradeId | null = null;
const raccourcis = new Raccourcis(
  () => {
    if (eclair && state === 'play') shop.buyId(eclair, [UPGRADES, IRIS_UPGRADES, NOE_UPGRADES].find((l: ShopDef[]) => l.some((u) => u.id === eclair))!);
    syncRaccourcis();
  },
  (id) => gearHooks.equip(id),
);
function syncRaccourcis(): void {
  if (!estTel()) return;
  eclair = null;
  let choix: { nom: string; prix: string } | null = null;
  if (guide.unlocked('boutique')) {
    const calcul = { worn: wornItems(), tree: save.tree, cap: save.runBest, grands: save.grands };
    const avant = computeStats({ levels: save.levels, ...calcul }).power;
    let meilleur = -1;
    const peser = (u: ShopDef, lvl: number, gain: (n: number) => number): void => {
      const { n, price } = affordable(u.id, lvl, save.coins, shop.mode === 'max' ? Infinity : shop.mode);
      // Comme la boutique : ×10, c'est dix ou rien (sauf au plafond).
      if (n <= 0 || (shop.mode !== 'max' && n < Math.min(shop.mode, u.max === undefined ? Infinity : u.max - lvl))) return;
      const rendement = gain(n) / Math.max(1, price);
      if (rendement > meilleur) {
        meilleur = rendement;
        eclair = u.id;
        choix = { nom: `${u.name}${n > 1 ? ` ×${n}` : ''}`, prix: fmt(price) };
      }
    };
    for (const u of UPGRADES)
      peser(u, save.levels[u.id], (n) => computeStats({ levels: { ...save.levels, [u.id]: save.levels[u.id] + n }, ...calcul }).power / avant - 1);
    if (irisUnlocked(save)) {
      const iris = save.heroes.iris;
      const elle = irisPower(computeIris(save));
      // Elle pèse un peu moins que lui dans la balance : c'est lui qui tient la ligne.
      for (const u of IRIS_UPGRADES)
        peser(u, iris.levels[u.id], (n) => 0.6 * (irisPower(computeIris({ ...save, heroes: { ...save.heroes, iris: { ...iris, levels: { ...iris.levels, [u.id]: iris.levels[u.id] + n } } } })) / elle - 1));
    }
    if (noeHere()) {
      const noé = save.heroes.noe;
      const lui = noePower(save);
      for (const u of NOE_UPGRADES)
        peser(u, noé.levels[u.id], (n) => 0.6 * (noePower({ ...save, heroes: { ...save.heroes, noe: { ...noé, levels: { ...noé.levels, [u.id]: noé.levels[u.id] + n } } } }) / lui - 1));
    }
  }
  raccourcis.achat(choix);
  raccourcis.trier((id) => save.items.some((i) => i.id === id) && !wornIds(save).has(id));
}
const badgeOn = (id: string) => !$(id).hidden;
function syncCoque(): void {
  // Étoiles à prendre : une étoile sur le bouton Pause (la Fermeture est rangée dedans).
  ui.pauseBtn.classList.toggle('etoiles', guide.unlocked('etoiles') && starsFor(save.runBest) > 0);
  coque.sync({
    barre: state === 'play' || state === 'pause' || state === 'stars' || (state === 'map' && mapFrom !== 'title') || state === 'wardrobe',
    ecran: ecranTel(),
    ouvertes: {
      up: guide.unlocked('boutique'),
      combo: guide.unlocked('boutique') && guide.unlocked('chaine'),
      gear: guide.unlocked('boutique') && guide.unlocked('equipement'),
      map: guide.unlocked('avancer'),
      wardrobe: guide.unlocked('vestiaire'),
    },
    pastilles: { up: false, combo: badgeOn('comboBadge'), gear: badgeOn('gearBadge'), map: badgeOn('mapBadge'), wardrobe: badgeOn('wardrobeBadge') },
  });
}
/** Bascule téléphone / ordinateur / rotation, écran ouvert compris. */
function changerFormat(): void {
  syncHudVisible();
  syncCoque();
}
$('wardrobePauseBtn').addEventListener('click', openWardrobe);

// Nouveautés du Vestiaire : annoncées une fois, discrètement, puis signalées par une pastille.
const unlockedNow = () => {
  const progress = progressOf(save);
  return [...COSMETICS, ...BARS].filter((c) => c.unlock.type !== 'base' && unlocked(c, progress));
};
const announced = new Set<string>(unlockedNow().map((c) => c.id));
let knownPoints = pointsOf(save).total;
function checkWardrobe(): void {
  const open = unlockedNow();
  const points = pointsOf(save);
  const badge = open.some((c) => !save.seen.includes(c.id)) || points.free > 0;
  $('wardrobeBadge').hidden = !badge;
  const news = open.filter((c) => !announced.has(c.id));
  const gained = points.total > knownPoints;
  if (!news.length && !gained) return;
  if (!guide.unlocked('vestiaire')) return;
  // On attend que l'annonce en cours soit lue.
  if (state === 'play' && toastTimer > 0) return;
  const text = gained
    ? 'Vestiaire : point de talent'
    : news.length === 1 ? `Vestiaire : ${news[0].name}` : `Vestiaire : ${news.length} nouveautés`;
  for (const c of news) announced.add(c.id);
  knownPoints = points.total;
  if (state === 'wardrobe') wardrobe.toast(text);
  else toast(text);
}

/** Onglet précédent / suivant (LB / RB). */
function cycleTab(dir: 1 | -1): void {
  if (!guide.unlocked('boutique')) return;
  const order = (['up', 'combo', 'gear'] as const).filter((t) => t === 'up' || guide.unlocked(t === 'combo' ? 'chaine' : 'equipement'));
  setTab(order[(order.indexOf(tab) + dir + order.length) % order.length]);
  hud.shop.classList.add('open');
  // Sur téléphone les onglets sont masqués : le focus va à l'entrée de la barre.
  document.querySelector<HTMLElement>(estTel() ? `#telNav [data-nav="${tab}"]` : '#shop .tab.active')?.focus({ preventScroll: true });
}

function stepSelect(el: HTMLSelectElement, dir: 1 | -1): void {
  const n = el.options.length;
  el.selectedIndex = (el.selectedIndex + dir + n) % n;
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

input.on((a: Action) => {
  // Téléphone : Échap ou « retour » referment d'abord le tiroir ouvert en combat.
  if (estTel() && state === 'play' && !codex.isOpen && hud.shop.classList.contains('open') && (a === 'pause' || a === 'back')) {
    fermerTiroir();
    return;
  }
  if (a === 'mute') {
    toggleMute();
    pauseMenu.sync();
    return;
  }
  if (codex.isOpen) {
    const book = document.querySelector<HTMLElement>('.ir-codex')!;
    if (a === 'back' || a === 'pause') codex.close();
    else if (a === 'up' || a === 'left') moveFocus(book, -1);
    else if (a === 'down' || a === 'right') moveFocus(book, 1);
    else if (a === 'confirm' && document.activeElement instanceof HTMLButtonElement) document.activeElement.click();
    return;
  }
  if (state === 'offline') {
    if (a === 'confirm') ui.offlineBtn.click();
    return;
  }
  if (state === 'scene') {
    if (a === 'confirm' || a === 'back' || a === 'pause') endScene();
    return;
  }
  if (state === 'map') {
    worldMap.stay();
    const root = worldMap.focusRoot;
    const el = document.activeElement;
    if (a === 'pause' || a === 'back') {
      if (!worldMap.back()) closeMap();
    } else if (a === 'up' || a === 'left') moveFocus(root, -1);
    else if (a === 'down' || a === 'right') moveFocus(root, 1);
    else if (a === 'confirm') {
      if (el instanceof HTMLButtonElement && root.contains(el)) el.click();
      else moveFocus(root, 1);
    }
    return;
  }
  if (a === 'pause') {
    if (state === 'play') setState('pause');
    else if (state === 'pause' || state === 'stars') setState('play');
    else if (state === 'wardrobe') closeWardrobe();
    return;
  }
  if (state === 'wardrobe') {
    const el = document.activeElement;
    const root = $('wardrobe');
    if (a === 'back') closeWardrobe();
    else if (a === 'tabPrev' || a === 'tabNext') wardrobe.cycle(a === 'tabNext' ? 1 : -1);
    else if (el instanceof HTMLSelectElement && (a === 'left' || a === 'right')) stepSelect(el, a === 'right' ? 1 : -1);
    else if ((a === 'left' || a === 'right') && wardrobe.turn(a === 'right' ? -1 : 1)) return;
    else if (a === 'up' || a === 'left') moveFocus(root, -1);
    else if (a === 'down' || a === 'right') moveFocus(root, 1);
    else if (a === 'confirm') {
      if (el instanceof HTMLElement && root.contains(el)) el.click();
      else moveFocus(root, 1);
    }
    return;
  }
  // Manette, stick droit vers le haut : la 4e capacité du héros montré (Iris, Noé).
  if (a === 'ability5') {
    if (state === 'play' && trio.actif) trio.manette(4);
    return;
  }
  if (a === 'ability1' || a === 'ability2' || a === 'ability3' || a === 'ability4') {
    // À trois, à la manette : les gâchettes et R3 agissent sur le héros montré.
    if (input.manette && trio.actif) {
      trio.manette(Number(a.slice(-1)) - 1);
      return;
    }
    useAbility(ABILITIES[Number(a.slice(-1)) - 1].id);
    return;
  }
  if (a === 'speed') {
    toggleSpeed();
    return;
  }
  if (a === 'autoAbility') {
    if (state === 'play' && guide.unlocked('capacites')) abilities.toggleAuto();
    abilityBar.refresh();
    return;
  }
  if (a === 'tabPrev' || a === 'tabNext' || a === 'advance') {
    if (state === 'pause' && a !== 'advance') pauseMenu.cycle(a === 'tabNext' ? 1 : -1);
    if (state !== 'play') return;
    if (a === 'advance') {
      if (guide.unlocked('avancer')) hud.advance.click();
    }
    else cycleTab(a === 'tabNext' ? 1 : -1);
    return;
  }
  // En jeu, tout le HUD est navigable : Avancer/Farmer, étoiles, onglets, panneau.
  const menu = state === 'title' ? ui.title : state === 'pause' ? ui.pause : state === 'stars' ? ui.stars : state === 'play' ? ui.hud : null;
  if (!menu) return;
  const el = document.activeElement;
  // Liste déroulante (règles de cuisine) : gauche / droite change le choix.
  if (el instanceof HTMLSelectElement && menu.contains(el) && (a === 'left' || a === 'right')) {
    stepSelect(el, a === 'right' ? 1 : -1);
    return;
  }
  // Curseurs de volume : gauche / droite par pas de 10 %.
  if (el instanceof HTMLInputElement && el.type === 'range' && menu.contains(el) && (a === 'left' || a === 'right')) {
    if (a === 'right') el.stepUp(2);
    else el.stepDown(2);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  // Présentation de Gaspard : « retour » la ferme, « valider » aussi si rien n'est choisi.
  if (state === 'play' && guideCard.open && (a === 'back' || (a === 'confirm' && !(el instanceof HTMLButtonElement && menu.contains(el))))) {
    guide.dismiss();
    return;
  }
  if (a === 'up' || a === 'left') moveFocus(menu, -1);
  else if (a === 'down' || a === 'right') moveFocus(menu, 1);
  else if (a === 'confirm') {
    if (el instanceof HTMLElement && menu.contains(el)) el.click();
    else moveFocus(menu, 1);
  } else if (a === 'back') {
    if (state === 'play') toggleSpeed();
    else if (state === 'stars' || (state === 'pause' && !pauseMenu.back())) setState('play');
  }
});

// Raccourcis d'achat : 1 à 6, M pour la quantité.
window.addEventListener('keydown', (e) => {
  // B : ouvre et referme le Vestiaire (hors saisie d'un nom).
  const typing = e.target instanceof HTMLInputElement && e.target.type === 'text';
  if ((e.key === 'b' || e.key === 'B') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typing && !(e.target instanceof HTMLTextAreaElement)) {
    if (state === 'wardrobe') closeWardrobe();
    else if (state === 'play' && guide.unlocked('vestiaire')) openWardrobe();
    return;
  }
  if (state !== 'play' || e.repeat || !guide.unlocked('boutique')) return;
  if (e.key >= '1' && e.key <= '6') shop.buyIndex(Number(e.key) - 1);
  else if (e.key === 'm' || e.key === 'M') shop.cycleMode();
  else if ((e.key === 'c' || e.key === 'C') && guide.unlocked('chaine')) setTab(tab === 'combo' ? 'up' : 'combo');
  else if ((e.key === 'e' || e.key === 'E') && guide.unlocked('equipement')) setTab(tab === 'gear' ? 'up' : 'gear');
});

// Onglet caché : pause automatique, audio suspendu, sauvegarde.
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = Date.now();
    if (state === 'play') setState('pause');
    audio.suspend();
    persist();
  } else {
    audio.resume();
    if (hiddenAt && state !== 'offline') offerOffline((Date.now() - hiddenAt) / 1000, state);
    hiddenAt = 0;
  }
});
window.addEventListener('pagehide', persist);

// --- Boucle ---
let titleIdle = 0;
/** Un pas de simulation (combat et animation de Gaspard). */
function step(realDt: number): void {
  const dt = realDt * enc.timeScale;
  // Au Vestiaire, le service continue.
  const playing = state === 'play' || state === 'wardrobe' || state === 'map' || state === 'scene';
  if (state !== 'pause') enc.update(dt, playing && !gallery, realDt);
  if (state === 'title') {
    // Écran titre : Gaspard attend, couteau sur l'épaule, et s'essuie la lame de temps en temps.
    hero.walk += (0 - hero.walk) * Math.min(1, dt * 6);
    hero.combat += (0 - hero.combat) * Math.min(1, dt * 4);
    titleIdle += dt;
    if (titleIdle > 7 && !hero.busy && !debugAnim) {
      titleIdle = 0;
      hero.play(Math.random() < 0.7 ? 'wipe' : 'shrug');
    }
  }
  hero.root.position.set(enc.heroX, 0, enc.heroZ);
  if (debugAnim) {
    hero.combat = ['taille', 'eclair', 'pied', 'epaule', 'hit'].includes(debugAnim) ? 1 : 0;
    if (!hero.busy) hero.play(debugAnim);
  }
  hero.update(state === 'pause' ? 0 : dt);
  // Effets du sabre : après la pose de Gaspard, pour suivre sa lame.
  enc.sabre.update(state === 'pause' ? 0 : dt);
  enc.lele.update(state === 'pause' ? 0 : dt, hero.currentAction);
}

function update(realDt: number): void {
  input.pollGamepads(realDt);
  const playing = state === 'play' || state === 'wardrobe' || state === 'map' || state === 'scene';
  // ×2 : deux pas ordinaires plutôt qu'un pas doublé (impacts et collisions identiques).
  const speed = playing ? save.speed : 1;
  for (let i = 0; i < speed; i++) step(realDt);
  if (playing) {
    updateHud(realDt);
    updateIrisHud(realDt);
    updateTrio(realDt);
    abilityBar.refresh();
    trackRates(realDt * speed);
    if (state === 'play' && !gallery && !debugAnim) {
      // Pendant l'arrivée d'Iris, les cartes du guide attendent (et ne s'usent pas).
      if (!irisIntro?.playing) {
        guide.update(realDt, guideContext());
        guideCard.tick();
      }
      checkArrival(realDt);
    }
    shopTimer -= realDt;
    if (shopTimer <= 0) {
      shopTimer = 0.25;
      syncCommis();
      commis();
      syncMapBadge();
      shop.refresh();
      syncRaccourcis();
      syncHeroPick();
      if (comboHero === 'gaspard') editor.refresh();
      else if (tab === 'combo') (comboHero === 'noe' ? noePanel : irisPanel).refresh();
      if (irisUnlocked(save) && tab !== 'combo' && (sauceReady(save) || formeReady(save) || codexUnread())) comboBadge.hidden = false;
      if (noeHere() && tab !== 'combo' && gesteReady(save)) comboBadge.hidden = false;
      syncCodexBadge();
      if (tab === 'gear') gearPanel.refresh();
      checkRecipesReady();
      checkWardrobe();
    }
    saveTimer += realDt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      persist();
    }
  }
  worldUpdate(realDt);
  syncCoque();
  cadrage(realDt);
  fx.update(state === 'pause' ? 0 : realDt, speed);
  if (playing) audio.setMusicIntensity(enc.boss ? 1 : 0);
  // Écran titre en paysage : le héros se décale à droite, à côté du titre.
  const titleShift = state === 'title' && window.innerWidth > 600 ? -4.6 : 0;
  const panel = state === 'play' || state === 'pause' ? (hud.shop.classList.contains('open') ? 'open' : 'closed') : 'none';
  stage.wide = enc.boss?.def.rig ? 0.75 : 0;
  stage.update(realDt, gallery ? enc.heroX + 3.2 : enc.heroX + titleShift, false, panel);
}

// --- Carte du monde, passages de région et Grande Tournée ---
/** Scène en attente (on laisse finir la mort du boss, ou fermer un menu). */
let pendingScene: { kind: SceneKind; arg?: { region: number; version: number }; wait: number } | null = null;
/** Une version vient de s'ouvrir et la carte n'a pas été ouverte depuis. */
let newVersion = false;
/** D'où la carte a été ouverte. */
let mapFrom: State = 'play';

/** Un caïd tombe : il compte pour la région, et peut la libérer. */
function winCaid(id: string): void {
  if (save.won.includes(id)) return;
  const region = REGIONS.findIndex((_, i) => regionCaids(i).includes(id));
  if (region < 0) return;
  save.won.push(id);
  if (id !== regionBoss(region)) return;
  if (worldFreed(save.won)) pendingScene = { kind: 'monde', wait: 3.5 };
  else if (region === 0) pendingScene = { kind: 'bistrot', wait: 3.5 };
  else if (region === 1) pendingScene = { kind: 'izakaya', wait: 3.5 };
  syncMapBadge();
  persist();
}

/** Pastille : une version qui vient de s'ouvrir, ou une région ouverte dont aucun caïd n'est encore tombé. */
function syncMapBadge(): void {
  const fresh = REGIONS.some(
    (r) => r.index > 0 && regionStatus(save.won, save.runBest, r.index) === 'cours' && !regionCaids(r.index).some((c) => save.won.includes(c)),
  );
  $('mapBadge').hidden = !newVersion && !(fresh && regionOf(save.stage).index === 0) && !canTour(save);
}

function openMap(auto = false): void {
  if (state !== 'play' && state !== 'pause' && state !== 'title' && state !== 'scene') return;
  mapFrom = state === 'scene' ? 'play' : state;
  if (estTel()) coque.agrandir(auto || mapFrom === 'title');
  setState('map');
  worldMap.open(auto);
  newVersion = false;
  syncMapBadge();
}

function closeMap(): void {
  if (state !== 'map') return;
  audio.blip(0.8);
  setState(mapFrom);
  if (mapFrom === 'pause') $('mapPauseBtn').focus({ preventScroll: true });
}

/**
 * « Aller jouer » : le restaurant et la version choisis, et au besoin une étape précise
 * (1 à la dernière libérée, plus une). Une étape déjà libérée se farme : l'avance est coupée
 * à la demande du joueur, « Avancer » la relance. Sans étape, on reprend où on en est, ou à la
 * première étape pas encore libérée. Voyager ne fait monter ni le record ni `runBest`.
 */
function travel(region: number, version = 1, step?: number): void {
  if (!Number.isInteger(version) || version < 1 || !REGIONS[region] || version > openVersion(save.cleared, region)) return;
  const done = clearedIn(save.cleared, region, version);
  if (step !== undefined && (!Number.isInteger(step) || step < 1 || step > Math.min(STEPS, done + 1))) return;
  const current = mapFrom === 'title' ? save.stage : enc.stage;
  const now = placeOf(current);
  // Déjà là et sans étape demandée : on reprend, sans recommencer le stage.
  const here = step === undefined && now.region === region && now.version === version;
  const target = here ? save.stage : step === undefined ? entryStage(save.cleared, region, version) : stageAt(region, version, step);
  pendingScene = null;
  audio.blip(1.2);
  audio.startMusic();
  setState('play');
  if (here && mapFrom !== 'title') return;
  if (!here) {
    rebaseRates(levelOf(current), levelOf(target));
    save.autoAdvance = step === undefined || step > done;
  }
  save.stage = target;
  fx.clear();
  if (!gallery) startRun();
  syncAdvance();
  syncMapBadge();
  persist();
  toast(`En route : stage ${stageLabel(target)}${save.autoAdvance ? '' : ' · farm'}`);
}

/** Grande Tournée : tout repart, sauf ce que DESIGN.md promet de garder. */
function doGrandTour(perk: PerkId | null): void {
  if (!canTour(save)) return;
  save.tourDue = false;
  save.grands++;
  if (perk && !save.perks.includes(perk)) save.perks.push(perk);
  const has = (p: PerkId) => save.perks.includes(p);
  // Les looks d'abord : ils survivent à l'inventaire.
  for (const it of save.items) {
    rememberLooks(save, it);
    it.isNew = false;
  }
  for (const m of save.moves) if (!save.sheets.includes(m) && !STARTING_MOVES.includes(m)) save.sheets.push(m);
  if (!has('memoire')) {
    save.moves = [...STARTING_MOVES];
    save.chain = [...DEFAULT_CHAIN];
    save.slots = 3;
    save.rules = save.rules.map((r) => (r && (r.act.kind !== 'move' || STARTING_MOVES.includes(r.act.move)) ? r : null));
  }
  // « Le casier » : le couteau porté, les pistolets d'Iris et la paire de Noé.
  const knife = has('casier') ? save.equipped.couteau : undefined;
  const guns = has('casier') ? save.heroes.iris.equipped.pistolets : undefined;
  const blades = has('casier') ? save.heroes.noe.equipped.paire : undefined;
  save.items = save.items.filter((i) => i.id === knife || i.id === guns || i.id === blades);
  save.heroes.noe.equipped = blades === undefined ? {} : { paire: blades };
  save.heroes.noe.levels = emptyNoeLevels();
  save.equipped = knife === undefined ? {} : { couteau: knife };
  save.heroes.iris.equipped = guns === undefined ? {} : { pistolets: guns };
  save.heroes.iris.levels = emptyIrisLevels();
  if (!has('memoire')) tourNoe(save.heroes.noe);
  // Il repart comme Iris et reviendra au Jardin (ses talents se relisent sur ce qu'il sait encore).
  const lui = save.heroes.noe;
  partirNoe(lui);
  lui.talents = validTalents<AnyTalentId>(lui.talents as AnyTalentId[], noePoints(save, caidsBeaten(save)).total, 'noe') as typeof lui.talents;
  if (!has('memoire')) tourFormes(save.heroes.iris);
  save.won = [];
  const iris = save.heroes.iris;
  iris.talents = validTalents<IrisTalentId>(iris.talents, irisPoints(save).total, 'iris');
  if (!has('memoire')) {
    iris.slots = 3;
    iris.chain = uniqueSauceChain(iris.chain, iris.sauces, 3);
  }
  save.honors = mergeHonors(save.honors, save.cleared);
  save.cleared = [];
  newVersion = false;
  save.coins = 0;
  save.levels = emptyLevels();
  save.ingredients = emptyLarder();
  save.stars = 0;
  save.tree = {};
  save.stage = 1;
  save.runBest = 1;
  save.autoAdvance = true;
  save.coinRate = save.killRate = 0;
  rateCoins = rateKills = rateTime = 0;
  offlineGain = 0;
  pendingScene = null;
  enc.setChain(save.chain);
  refreshStats();
  syncHeroPick();
  abilities.haste = hasteOf(save.perks);
  abilityBar.refresh();
  audio.setRegion(0);
  audio.startMusic();
  fx.clear();
  if (!gallery) startRun();
  syncAdvance();
  updateCoins();
  syncStarsChip();
  syncMapBadge();
  editor.refresh(true);
  gearPanel.refresh(true);
  persist();
  setState('play');
  audio.prestige();
  toast('Grande Tournée · +1 toque d’or');
  enc.after(0.9, () => fx.say(pick(LINES[save.heroes.gaspard.tone].prestige), () => new Vector3(enc.heroX + 0.1, 2.45, enc.heroZ), 3.5));
}

const worldMap = new WorldMap({ save: () => save, travel, grandTour: doGrandTour, close: closeMap, blip: (p) => audio.blip(p) });

function endScene(): void {
  if (state !== 'scene') return;
  audio.blip(1.1);
  openMap(true); // la carte se refermera d'elle-même
}
const regionScene = new RegionScene(endScene);

/** « Le commis » : achète l'amélioration la moins chère, sans vider la caisse (les emplacements se paient). */
function commis(): void {
  if (!save.perks.includes('commis') || !save.commisOn) return;
  let best: { id: AnyUpgradeId; price: number } | null = null;
  const all: [AnyUpgradeId, number][] = UPGRADES.map((u) => [u.id, save.levels[u.id]]);
  // Iris là : le commis fait aussi ses courses.
  if (irisUnlocked(save)) all.push(...IRIS_UPGRADES.map((u): [AnyUpgradeId, number] => [u.id, save.heroes.iris.levels[u.id]]));
  if (noeHere()) all.push(...NOE_UPGRADES.map((u): [AnyUpgradeId, number] => [u.id, save.heroes.noe.levels[u.id]]));
  for (const [id, lvl] of all) {
    const { n, price } = affordable(id, lvl, save.coins * 0.25, 1);
    if (n && (!best || price < best.price)) best = { id, price };
  }
  if (!best) return;
  save.coins -= best.price;
  addLevels(best.id, 1);
  refreshStats();
  updateCoins();
}

// Interrupteur du commis, en tête du panneau Améliorer.
const commisBtn = document.createElement('button');
commisBtn.type = 'button';
commisBtn.id = 'commisBtn';
commisBtn.className = 'ibtn commis-btn';
hud.shop.querySelector('.shop-list')!.prepend(commisBtn);
function syncCommis(): void {
  commisBtn.hidden = !save.perks.includes('commis');
  commisBtn.textContent = save.commisOn ? 'Le commis : il achète' : 'Le commis : au repos';
  commisBtn.setAttribute('aria-pressed', String(save.commisOn));
}
commisBtn.addEventListener('click', () => {
  save.commisOn = !save.commisOn;
  audio.blip(save.commisOn ? 1.3 : 0.8);
  syncCommis();
  persist();
});

function worldUpdate(dt: number): void {
  if (state === 'map') worldMap.tick(dt);
  if (state === 'scene' && regionScene.tick(dt)) endScene();
  // La scène attend qu'on soit en jeu : jamais par-dessus un menu ouvert par le joueur.
  if (!pendingScene || state !== 'play' || gallery) return;
  pendingScene.wait -= dt;
  if (pendingScene.wait > 0) return;
  const { kind, arg } = pendingScene;
  pendingScene = null;
  audio.stageClear();
  setState('scene');
  regionScene.show(kind, arg);
}

$('mapBtn').addEventListener('click', () => {
  audio.blip(1.2);
  openMap();
});
$('mapPauseBtn').addEventListener('click', () => {
  audio.blip(1.2);
  openMap();
});
$('mapTitleBtn').addEventListener('click', () => {
  audio.blip(1.2);
  openMap();
});
// T : ouvre et referme la carte (la « tournée »).
window.addEventListener('keydown', (e) => {
  if ((e.key !== 't' && e.key !== 'T') || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type === 'text')) return;
  if (state === 'map') closeMap();
  else if (state === 'play' && !ui.hud.querySelector<HTMLElement>('#mapBtn')!.hidden) openMap();
});
syncMapBadge();
// Debug : ?scene=bistrot|monde joue un passage (?carte ouvre la carte, plus bas).
if (params.has('scene')) pendingScene = { kind: params.get('scene') === 'monde' ? 'monde' : 'bistrot', wait: 1 };

syncMute();
syncAdvance();
syncSpeed();
syncGuide();
updateCoins();
syncStarsChip();
// Debug : ?galerie aligne le bestiaire (?galerie&stage=N pour la famille du stage N).
if (gallery) stage.setTheme(themeOf(enc.gallery(save.stage)));
suivreFormat(changerFormat);
setState('title');
offerOffline((Date.now() - save.lastSeen) / 1000, 'title');
if (params.has('carte')) openMap();
stage.update(0, enc.heroX + (window.innerWidth > 600 && !gallery ? -4.6 : gallery ? 3.2 : 0), true);

engine.runRenderLoop(() => {
  const dt = quality.cadence(); // null : la limite d'images fait sauter ce tour
  if (dt === null) return;
  // Pas de temps plafonné : pas de saut énorme après un ralentissement.
  const realDt = Math.min(dt, 0.1);
  update(realDt);
  if (state === 'wardrobe') {
    quality.dessiner(() => wardrobe.frame(realDt, input.stick));
    return;
  }
  // La carte et la scène couvrent l'écran : inutile de dessiner derrière.
  // Sur téléphone, la carte à mi-hauteur laisse voir le combat.
  if (state === 'scene' || (state === 'map' && (!estTel() || coque.plein))) return;
  quality.dessiner(() => scene.render());
  quality.sample(dt);
});
