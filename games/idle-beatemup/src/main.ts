// Point d'entrée : moteur Babylon, boucle à pas de temps plafonné, états
// titre → jeu → pause, sauvegarde auto, son coupé par défaut.

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Stage } from './render/stage';
import { Quality, QUALITY_MODES, type QualityMode } from './render/quality';
import { Hero, type HeroAction } from './render/hero';
import { Audio } from './core/audio';
import { Input, moveFocus, type Action } from './core/input';
import { loadSave, writeSave } from './core/save';
import { Guide, type GuideContext } from './game/guide';
import { GuideCard } from './ui/guide';
import { PauseMenu } from './ui/pause';
import { RECIPES, SLOT_COSTS } from './game/moves';
import { canAfford } from './game/collection';
import { Combat } from './game/combat';
import { ABILITIES, Abilities, type AbilityId } from './game/abilities';
import { AbilityBar } from './ui/abilities';
import { POSTES, stageLabel, WAVES_PER_STAGE } from './game/waves';
import { Fx } from './ui/fx';
import { Shop } from './ui/shop';
import { ComboEditor } from './ui/combos';
import { GearPanel } from './ui/gear';
import { StarTree } from './ui/stars';
import { NODE_BY_ID, PRESTIGE_LINES, PRESTIGE_MIN_STAGE, effects, starsFor } from './game/prestige';
import type { Rule } from './game/rules';
import { INVENTORY_SIZE, KNIVES, RARITY, SLOTS, applyGear, makeItem, power, rollDrop, sellValue, totals, type GearSlot, type Item } from './game/gear';
import { DEFAULT_LOOK, type HeroLook } from './render/hero';
import { ALL_MOVES, MOVES, type AttackMove } from './game/moves';
import { ING_COLOR, ING_NAME, ING_TYPES, rollIngredients } from './game/ingredients';
import { masteryOf, perkLabels, PERK_LEVELS } from './game/mastery';
import { cook, gainXp, lesson, sheetsOnKill, spareMove, type LevelUp } from './game/collection';
import { OFFLINE_CAP_S, OFFLINE_EFFICIENCY, coinMul, coinsFor, fmt, statsFrom, type UpgradeId } from './game/economy';

type State = 'title' | 'play' | 'pause' | 'offline' | 'stars';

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
const quality = new Quality();
const engine = new Engine(canvas, !quality.low, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' }, false);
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
const fx = new Fx($('fx'), scene, stage.camera, canvas);
const enc = new Combat(scene, hero, stage, fx);
const hud = {
  zone: $('hudZone'),
  stage: $('hudStage'),
  wave: $('hudWave'),
  advance: $<HTMLButtonElement>('advanceBtn'),
  hpFill: $('heroHpFill'),
  hpText: $('heroHpText'),
  bossBar: $('bossBar'),
  bossName: $('bossName'),
  bossFill: $('bossFill'),
  toast: $('toast'),
  coins: $('hudCoins'),
  purse: $('purse'),
  shop: $('shop'),
  starsBtn: $<HTMLButtonElement>('starsBtn'),
  speed: $<HTMLButtonElement>('speedBtn'),
  abilities: $('abilities'),
};

const save = loadSave();
// Debug : ?stage=3 démarre au stage 3.
if (params.has('stage')) save.stage = Math.max(1, Number(params.get('stage')) || 1);
// Debug : ?pieces=5000 crédite des pièces ; ?absence=3600 simule une absence (s).
if (params.has('pieces')) save.coins += Number(params.get('pieces')) || 0;
if (params.has('absence')) {
  save.lastSeen = Date.now() - (Number(params.get('absence')) || 0) * 1000;
  if (save.coinRate <= 0) save.coinRate = 3;
  if (save.killRate <= 0) save.killRate = 0.5;
}
// --- Équipement : stats finales et apparence ---
function wornItems(eq: Partial<Record<GearSlot, number>> = save.equipped): Item[] {
  return SLOTS.map((sl) => save.items.find((i) => i.id === eq[sl])).filter((i): i is Item => !!i);
}

let gearCoinMul = 1;
function refreshStats(): void {
  const t = totals(wornItems());
  const fx3 = effects(save.tree);
  gearCoinMul = (1 + t.coins) * fx3.coins;
  const st = applyGear(statsFrom(save.levels), t);
  st.atk *= fx3.atk;
  st.maxHp = Math.round(st.maxHp * fx3.hp);
  st.rate *= fx3.rate;
  // Debug : ?force=50 multiplie l'attaque et les PV de Gaspard.
  const force = Number(params.get('force')) || 1;
  st.atk *= force;
  st.maxHp = Math.round(st.maxHp * force);
  enc.setStats(st);
  enc.setRules(save.rules.slice(0, fx3.ruleSlots).filter((r): r is Rule => !!r));
  const look: HeroLook = { ...DEFAULT_LOOK };
  for (const it of wornItems()) {
    if (it.slot === 'couteau') {
      look.blade = it.color;
      look.handle = KNIVES[it.base].handle;
      look.shape = KNIVES[it.base].shape;
    } else if (it.slot === 'bandana') look.bandana = it.color;
    else look.apron = it.color;
  }
  hero.setLook(look);
}

/** Puissance avec un équipement donné. */
function powerWith(eq: Partial<Record<GearSlot, number>>): number {
  const t = totals(wornItems(eq));
  return power(applyGear(statsFrom(save.levels), t), coinMul(save.levels) * (1 + t.coins));
}

function gearDelta(it: Item): number {
  return powerWith({ ...save.equipped, [it.slot]: it.id }) / powerWith(save.equipped) - 1;
}

const itemPrice = (it: Item) => sellValue(it, (st) => coinsFor('sbire', st, save.levels));

function sellItem(id: number): void {
  const it = save.items.find((i) => i.id === id);
  if (!it || Object.values(save.equipped).includes(id)) return;
  save.coins += itemPrice(it);
  save.items = save.items.filter((i) => i.id !== id);
  updateCoins();
}

// Debug : ?etoiles=30 crédite des étoiles ; ?runbest=20 simule le stage atteint.
if (params.has('etoiles')) save.stars += Number(params.get('etoiles')) || 0;
if (params.has('runbest')) save.runBest = Number(params.get('runbest')) || 1;
// Debug : ?butin donne des objets de chaque rareté.
if (params.has('butin')) {
  for (let i = 0; i < 9; i++) save.items.push(makeItem(SLOTS[i % 3], Math.min(4, Math.floor(i / 2)), 3, save.nextItemId++));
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
  toast(`Fiche-recette : ${MOVES[m].name}`);
  audio.loot(3);
  if (tab !== 'combo') comboBadge.hidden = false;
}

// --- Économie ---
let rateCoins = 0;
let rateKills = 0;
let rateTime = 0;
let shopTimer = 0;
const shop = new Shop(
  hud.shop,
  () => save.coins,
  () => save.levels,
  (id: UpgradeId, n: number, price: number) => {
    save.coins -= price;
    save.levels[id] += n;
    refreshStats();
    audio.buy();
    updateCoins();
    persist();
  },
);

// --- Éditeur de combos et onglets du panneau ---
const comboPanel = $('comboPanel');
const comboBadge = $('comboBadge');
const editor = new ComboEditor(comboPanel, {
  get: () => ({
    chain: save.chain, slots: save.slots, moves: save.moves, ingredients: save.ingredients, coins: save.coins,
    rules: save.rules, ruleSlots: effects(save.tree).ruleSlots, sheets: save.sheets, mastery: save.mastery, crit: enc.stats,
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
});

const gearBadge = $('gearBadge');
const gearPanel = new GearPanel($('gearPanel'), {
  items: () => save.items,
  equipped: () => save.equipped,
  delta: gearDelta,
  price: itemPrice,
  equip: (id) => {
    const it = save.items.find((i) => i.id === id);
    if (!it) return;
    save.equipped[it.slot] = id;
    refreshStats();
    audio.blip(1.3);
    persist();
  },
  sell: (id) => {
    sellItem(id);
    audio.blip(0.9);
    persist();
  },
  sellCommons: () => {
    for (const it of [...save.items]) if (it.rarity === 0) sellItem(it.id);
    audio.blip(0.9);
    persist();
  },
  equipBest: () => {
    // Glouton par emplacement : garde ce qui augmente la puissance globale.
    for (const sl of SLOTS) {
      let best = save.equipped[sl];
      let bestP = powerWith(save.equipped);
      for (const it of save.items.filter((i) => i.slot === sl)) {
        const p = powerWith({ ...save.equipped, [sl]: it.id });
        if (p > bestP * 1.0001) {
          bestP = p;
          best = it.id;
        }
      }
      if (best !== undefined) save.equipped[sl] = best;
    }
    refreshStats();
    audio.blip(1.3);
    persist();
  },
});

/** Ajoute un objet tombé ; inventaire plein : on revend le moins utile. */
function gainItem(it: Item): void {
  save.items.push(it);
  const worn = new Set(Object.values(save.equipped));
  const bag = save.items.filter((i) => !worn.has(i.id));
  if (bag.length > INVENTORY_SIZE) {
    const worst = bag.sort((a, b) => gearDelta(a) - gearDelta(b) || a.rarity - b.rarity)[0];
    sellItem(worst.id);
  }
  if (save.items.includes(it)) {
    audio.loot(it.rarity);
    fx.number(enc.lastKillPos.add(new Vector3(0, 1.2, 0)), it.name, 'loot', RARITY[it.rarity].color);
    if (tab !== 'gear') gearBadge.hidden = false;
    if (it.rarity >= 3) toast(`${RARITY[it.rarity].name} : ${it.name}`);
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
  if (t === 'combo') {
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
  save.coinRate = save.coinRate > 0 ? save.coinRate * 0.7 + c * 0.3 : c;
  save.killRate = save.killRate > 0 ? save.killRate * 0.7 + k * 0.3 : k;
  rateCoins = 0;
  rateKills = 0;
  rateTime = 0;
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

enc.events = {
  onWave: (st, wave, family, boss) => {
    hud.zone.textContent = POSTES[family.poste];
    stage.setTheme(family.poste);
    hud.stage.textContent = `Stage ${stageLabel(st)} · ${family.name}`;
    hud.wave.textContent = boss ? `Caïd : ${boss.name}` : `Vague ${wave} / ${WAVES_PER_STAGE}${enc.autoAdvance ? '' : enc.retrying ? ' · farm, puis revanche' : ' · farm'}`;
    hud.bossName.textContent = boss ? `${boss.name} — caïd ${ofGang(family.gang)}` : '';
  },
  onStageClear: (st) => {
    toast(`Stage ${stageLabel(st)} libéré !`);
    audio.stageClear();
    save.bestStage = Math.max(save.bestStage, st);
    save.stage = st + 1;
    save.runBest = Math.max(save.runBest, st + 1);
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
    const gain = coinsFor(def.role, st, save.levels) * gearCoinMul;
    const drop = rollDrop(def.role, st, save.nextItemId, effects(save.tree).itemChance);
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
    rollIngredients(def.id, def.role, effects(save.tree).ingredientMul).forEach(([t, got], i) => {
      save.ingredients[t] += got;
      fx.number(enc.lastKillPos.add(new Vector3(0, 0.8 + i * 0.35, 0)), `+${got} ${ING_NAME[t]}`, 'loot', ING_COLOR[t]);
    });
    // La fiche d'un caïd s'annonce après le « Stage libéré ».
    for (const m of sheetsOnKill(save, def.role, def.family, save.totalKills)) {
      if (def.role === 'caid') enc.after(2.7, () => announceSheet(m));
      else announceSheet(m);
    }
    const n = def.role === 'caid' ? 6 : def.role === 'costaud' ? 3 : 1;
    fx.coins(enc.lastKillPos, n, hud.purse, () => {
      updateCoins();
      bumpPurse();
      audio.coin();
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

function startRun(): void {
  save.runBest = Math.max(save.runBest, save.stage);
  syncStarsChip();
  enc.startStage(save.stage);
  enc.setAutoAdvance(save.autoAdvance);
  // Debug : ?vague=10 démarre directement à la vague du caïd.
  if (params.has('vague')) enc.wave = Math.min(WAVES_PER_STAGE, Math.max(1, Number(params.get('vague')) || 1));
  hud.stage.textContent = `Stage ${stageLabel(save.stage)}`;
  hud.wave.textContent = 'En route…';
}

function updateHud(dt: number): void {
  const ratio = enc.heroHp / enc.stats.maxHp;
  hud.hpFill.style.width = `${ratio * 100}%`;
  hud.hpFill.classList.toggle('low', ratio < 0.3);
  hud.hpText.textContent = `${fmt(Math.ceil(enc.heroHp))} / ${fmt(enc.stats.maxHp)}`;
  const boss = enc.boss;
  hud.bossBar.hidden = !boss;
  if (boss) hud.bossFill.style.width = `${enc.bossRatio * 100}%`;
  if (toastTimer > 0) {
    toastTimer -= dt;
    if (toastTimer <= 0) hud.toast.hidden = true;
  }
}

const audio = new Audio(save.muted);
audio.setVolumes(save.volSfx, save.volMusic);
enc.sfx = audio;

// --- Capacités activables ---
const abilities = new Abilities({
  enc,
  audio,
  scene,
  reached: () => Math.max(save.bestStage + 1, enc.stage),
  banner: (text) => fx.combo(`${text} !`),
  notify: (text) => toast(text),
});
enc.abilities = abilities;
/** Déclenchement par le joueur (bouton, clavier ou manette). */
function useAbility(id: AbilityId): void {
  if (state !== 'play' || gallery || !guide.unlocked('capacites')) return;
  if (!abilities.use(id)) audio.blip(0.5);
  abilityBar.refresh();
}
const abilityBar = new AbilityBar($('abilities'), abilities, useAbility);
const input = new Input();

// --- Prise en main progressive ---
// Debug : ?guide=off affiche tout sans présentations.
if (params.get('guide') === 'off') save.guide.off = true;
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
    ruleSlots: effects(save.tree).ruleSlots,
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

function resize(): void {
  engine.setHardwareScalingLevel(1 / quality.ratio);
  engine.resize();
}
window.addEventListener('resize', () => {
  resize();
  quality.reset();
});

// --- Qualité graphique (menu Pause) ---
const qualityBox = $('quality');
const qualityInfo = $('qualityInfo');
function syncQuality(): void {
  resize();
  stage.setLowDetail(quality.low);
  for (const b of qualityBox.querySelectorAll<HTMLElement>('button')) b.setAttribute('aria-pressed', String(b.dataset.q === quality.mode));
  const r = String(Math.round(quality.ratio * 100) / 100).replace('.', ',');
  qualityInfo.textContent = `Résolution ×${r}${quality.mode === 'auto' ? ', ajustée selon la fluidité' : ''}`;
}
for (const { id, label } of QUALITY_MODES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.q = id;
  b.textContent = label;
  qualityBox.appendChild(b);
}
qualityBox.addEventListener('click', (e) => {
  const q = (e.target as HTMLElement).closest('button')?.dataset.q as QualityMode | undefined;
  if (!q) return;
  audio.blip();
  quality.setMode(q);
});
quality.listen(syncQuality);
syncQuality();

function setState(next: State): void {
  state = next;
  ui.title.hidden = next !== 'title';
  ui.pause.hidden = next !== 'pause';
  ui.offline.hidden = next !== 'offline';
  ui.stars.hidden = next !== 'stars';
  ui.hud.hidden = next === 'title' || next === 'offline' || next === 'stars';
  ui.pauseBtn.hidden = next !== 'play';
  if (next === 'title') {
    refreshRecord();
    ui.play.focus({ preventScroll: true });
  } else if (next === 'pause') {
    pauseMenu.open();
    ui.resume.focus({ preventScroll: true });
    persist();
  } else if (next === 'stars') {
    renderStars();
    ui.starsClose.focus({ preventScroll: true });
  } else if (next === 'offline') {
    ui.offlineBtn.focus({ preventScroll: true });
  } else {
    (document.activeElement as HTMLElement | null)?.blur();
  }
}

function refreshRecord(): void {
  ui.record.textContent =
    save.bestStage > 0 ? `Record : stage ${save.bestStage}${save.prestiges ? ` · ${save.prestiges} réouverture(s)` : ''}` : '';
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
  const restart = effects(save.tree).startStage;
  prestigeArmed = false;
  ui.prestigeBtn.textContent = gain > 0 ? `Fermer le restaurant (+${gain} ★)` : 'Fermer le restaurant';
  ui.prestigeBtn.setAttribute('aria-disabled', String(gain <= 0));
  ui.prestigeBtn.classList.toggle('off', gain <= 0);
  ui.prestigeInfo.innerHTML =
    gain > 0
      ? `Meilleur stage de cette partie : <b>${stageLabel(save.runBest)}</b>. Tu repars du stage ${stageLabel(restart)} sans pièces ni améliorations. Tu gardes les coups, la chaîne, l'équipement, les ingrédients et la carte du chef.`
      : `Atteins le stage ${stageLabel(PRESTIGE_MIN_STAGE)} pour gagner tes premières étoiles (actuel : ${stageLabel(save.runBest)}). Plus tu vas loin, plus tu en gagnes.`;
}

function doPrestige(): void {
  const gain = starsFor(save.runBest);
  if (gain <= 0) return;
  save.stars += gain;
  save.starsTotal += gain;
  save.prestiges++;
  save.coins = 0;
  save.levels = { affutage: 0, endurance: 0, cadence: 0, oeil: 0, recup: 0, pourboire: 0 };
  save.stage = effects(save.tree).startStage;
  save.runBest = save.stage;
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
  enc.after(0.9, () => fx.say(PRESTIGE_LINES[Math.floor(Math.random() * PRESTIGE_LINES.length)], () => new Vector3(enc.heroX + 0.1, 2.45, enc.heroZ), 3.5));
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
  afterOffline = back;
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
});

/** Onglet précédent / suivant (LB / RB). */
function cycleTab(dir: 1 | -1): void {
  if (!guide.unlocked('boutique')) return;
  const order = (['up', 'combo', 'gear'] as const).filter((t) => t === 'up' || guide.unlocked(t === 'combo' ? 'chaine' : 'equipement'));
  setTab(order[(order.indexOf(tab) + dir + order.length) % order.length]);
  hud.shop.classList.add('open');
  hud.shop.querySelector<HTMLElement>('.tab.active')?.focus({ preventScroll: true });
}

input.on((a: Action) => {
  if (a === 'mute') {
    toggleMute();
    pauseMenu.sync();
    return;
  }
  if (state === 'offline') {
    if (a === 'confirm') ui.offlineBtn.click();
    return;
  }
  if (a === 'pause') {
    if (state === 'play') setState('pause');
    else if (state === 'pause' || state === 'stars') setState('play');
    return;
  }
  if (a === 'ability1' || a === 'ability2' || a === 'ability3' || a === 'ability4') {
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
    const n = el.options.length;
    el.selectedIndex = (el.selectedIndex + (a === 'right' ? 1 : -1) + n) % n;
    el.dispatchEvent(new Event('change', { bubbles: true }));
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
  const playing = state === 'play';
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
}

function update(realDt: number): void {
  input.pollGamepads(realDt);
  const playing = state === 'play';
  // ×2 : deux pas ordinaires plutôt qu'un pas doublé (impacts et collisions identiques).
  const speed = playing ? save.speed : 1;
  for (let i = 0; i < speed; i++) step(realDt);
  if (playing) {
    updateHud(realDt);
    abilityBar.refresh();
    trackRates(realDt * speed);
    if (!gallery && !debugAnim) {
      guide.update(realDt, guideContext());
      guideCard.tick();
    }
    shopTimer -= realDt;
    if (shopTimer <= 0) {
      shopTimer = 0.25;
      shop.refresh();
      editor.refresh();
      if (tab === 'gear') gearPanel.refresh();
      checkRecipesReady();
    }
    saveTimer += realDt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      persist();
    }
  }
  fx.update(state === 'pause' ? 0 : realDt, speed);
  if (playing) audio.setMusicIntensity(enc.boss ? 1 : 0);
  // Écran titre en paysage : le héros se décale à droite, à côté du titre.
  const titleShift = state === 'title' && window.innerWidth > 600 ? -4.6 : 0;
  const panel = state === 'play' || state === 'pause' ? (hud.shop.classList.contains('open') ? 'open' : 'closed') : 'none';
  stage.update(realDt, gallery ? enc.heroX + 3.2 : enc.heroX + titleShift, false, panel);
}

syncMute();
syncAdvance();
syncSpeed();
syncGuide();
updateCoins();
syncStarsChip();
// Debug : ?galerie aligne le bestiaire (?galerie&stage=N pour la famille du stage N).
if (gallery) stage.setTheme(enc.gallery(save.stage).poste);
setState('title');
offerOffline((Date.now() - save.lastSeen) / 1000, 'title');
stage.update(0, enc.heroX + (window.innerWidth > 600 && !gallery ? -4.6 : gallery ? 3.2 : 0), true);

engine.runRenderLoop(() => {
  // Pas de temps plafonné : pas de saut énorme après un ralentissement.
  const realDt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  update(realDt);
  scene.render();
  quality.sample(engine.getDeltaTime() / 1000);
});
