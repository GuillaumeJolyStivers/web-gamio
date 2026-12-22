// Point d'entrée du prototype : relie simulation, entrées, rendu et interface.
// Boucle à pas fixe : la simulation avance par ticks de 1/60 s, le rendu
// interpole entre les deux derniers ticks.

import { GameAudio } from '../audio/audio';
import { STATION } from '../audio/music';
import { InputManager } from '../input/input';
import { LocalTransport } from '../net/transport';
import { FIXED_HOURS, clockText, hourRate, type TimeMode } from '../render/dayCycle';
import { GameView, QUALITY_KEY, defaultQuality } from '../render/view';
import { chainMultiplier, forwardSpeed } from '../sim/car';
import { CAR_CATALOG, carById, carRatings } from '../sim/cars';
import { MAX_LEVEL, UPGRADES, tunedSpec, type UpgradeKey } from '../sim/upgrades';
import {
  CAR_PRICES, COSMETIC_PRICES, NEONS, PAINTS, RIMS, chainPayout, earn, eventPayout, fmtMoney, loadProfile,
  resetProfile, saveProfile, spend, upgradePrice, type EventRecord,
} from '../game/profile';
import type { CarLook } from '../render/carMesh';
import { designById } from '../render/car/catalog';
import { CITY_SEED, Simulation } from '../sim/simulation';
import { COUNTDOWN, EVENTS, eventById, raceTicks, standings, type EventDef } from '../sim/events';
import { KIND_COLORS } from '../render/eventMarkers';
import { aiInput } from '../sim/ai';
import { BTN_HANDBRAKE, BTN_RESET, DT, NEUTRAL_INPUT, TICK_RATE, type InputFrame } from '../sim/types';
import { Minimap } from '../ui/minimap';
import { releaseTouch, setupTouchControls } from '../ui/touch';

type Mode = 'title' | 'play' | 'pause' | 'events' | 'results' | 'garage' | 'settings';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
// Profil du joueur (crédits, voitures, records), sauvegardé sur l'appareil.
let profile = loadProfile();
const sim = new Simulation(CITY_SEED, profile.current, profile.cars[profile.current].tune);
const input = new InputManager();
const transport = new LocalTransport();
const audio = new GameAudio();

let view: GameView;
try {
  view = new GameView(canvas, sim, defaultQuality());
  view.setCarLook(0, profile.current, profile.cars[profile.current].look);
} catch (err) {
  console.warn(err);
  document.getElementById('loading')?.remove();
  $('title').querySelector('.sub')!.textContent =
    'WebGL est indisponible sur cet appareil : impossible d\u2019afficher le jeu.';
  $('startBtn').hidden = true;
  throw err;
}

const ui = {
  title: $('title'),
  pause: $('pause'),
  hud: $('hud'),
  touch: $('touch'),
  pauseBtn: $('pauseBtn'),
  speed: $('speed'),
  gear: $('gear'),
  rpm: $('rpmBar'),
  nitro: $('nitroBar'),
  chain: $('chain'),
  chainMult: $('chainMult'),
  chainPts: $('chainPts'),
  chainPop: $('chainPop'),
  driftTotal: $('driftTotal'),
  bestChain: $('bestChain'),
  mute: $('muteBtn'),
};
ui.bestChain.textContent = profile.bestChain.toLocaleString('fr-FR');
const hudMoney = $('hudMoney');
/** Rafraîchit l'affichage des crédits et de la voiture au volant. */
function showMoney(): void {
  hudMoney.textContent = fmtMoney(profile.money);
  $('gMoney').textContent = fmtMoney(profile.money);
  $('titleMoney').textContent = fmtMoney(profile.money);
  $('titleCar').textContent = `Au volant : ${carById(profile.current).name}`;
}
showMoney();
const minimap = new Minimap($<HTMLCanvasElement>('minimap'), sim.city);

let mode: Mode = 'title';
let touchUsed = matchMedia('(pointer: coarse)').matches;
let lastInput: InputFrame = { ...NEUTRAL_INPUT };

function showTouch(): void {
  document.body.classList.toggle('coarse', touchUsed);
  ui.touch.hidden = !(touchUsed && mode === 'play');
}

/** Écran d'où l'on a ouvert le menu des épreuves (pour y revenir). */
let eventsFrom: Mode = 'title';

function setMode(next: Mode): void {
  if (next === 'events' && mode !== 'events') eventsFrom = mode;
  if (next === 'garage' && mode !== 'garage') garageFrom = mode;
  if (next === 'settings' && mode !== 'settings') settingsFrom = mode;
  mode = next;
  const fromTitle = mode === 'title' || (mode === 'events' && eventsFrom === 'title') || (mode === 'settings' && settingsFrom === 'title');
  $('settings').hidden = mode !== 'settings';
  $('garage').hidden = mode !== 'garage';
  view.setGarage(mode === 'garage');
  ui.title.hidden = mode !== 'title';
  ui.pause.hidden = mode !== 'pause';
  $('events').hidden = mode !== 'events';
  $('results').hidden = mode !== 'results';
  ui.hud.hidden = fromTitle || mode === 'garage';
  ui.pauseBtn.hidden = mode !== 'play';
  view.showcase = fromTitle;
  const inEvent = !!sim.event;
  $('retryBtn').hidden = !inEvent;
  $('abandonBtn').hidden = !inEvent;
  $('pauseEventsBtn').hidden = inEvent;
  $('garageBtn').hidden = inEvent;
  audio.setPaused(mode !== 'play');
  if (mode !== 'play') releaseTouch(input.touch);
  showTouch();
  if (mode !== 'title') minimap.resize();
  if (mode === 'pause') $('resumeBtn').focus();
  if (mode === 'events') {
    renderEventList();
    ($('eventList').querySelector('button') as HTMLButtonElement | null)?.focus();
  }
  if (mode === 'results') $('resRetry').focus();
  if (mode === 'garage') openGarage();
  if (mode === 'settings') openSettings();
  if (mode === 'title') $('startBtn').focus();
}

function start(): void {
  if (mode !== 'title') return;
  view.chase.snap();
  audio.start();
  accumulator = 0;
  setMode('play');
  canvas.focus();
}

input.onPause = () => {
  if (mode === 'play') setMode('pause');
  else if (mode === 'pause') setMode('play');
  else if (mode === 'events') setMode(eventsFrom);
  else if (mode === 'garage') closeGarage();
  else if (mode === 'settings') setMode(settingsFrom);
};

$('startBtn').addEventListener('click', start);
$('resumeBtn').addEventListener('click', () => setMode('play'));
$('resetBtn').addEventListener('click', () => {
  input.queueReset();
  setMode('play');
});
ui.pauseBtn.addEventListener('click', () => setMode('pause'));
function toggleMute(): void {
  audio.setMuted(!audio.muted);
  ui.mute.setAttribute('aria-pressed', String(audio.muted));
  ui.mute.setAttribute('aria-label', audio.muted ? 'Remettre le son' : 'Couper le son');
}
ui.mute.setAttribute('aria-pressed', String(audio.muted));
ui.mute.addEventListener('click', () => {
  audio.start();
  if (mode !== 'play') audio.setPaused(true);
  toggleMute();
});
addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat) toggleMute();
});
addEventListener('keydown', (e) => {
  // Écran titre : Entrée ou Espace lancent la balade si aucun bouton n'a le focus.
  const onButton = document.activeElement instanceof HTMLButtonElement || document.activeElement instanceof HTMLAnchorElement;
  if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space') && !onButton) {
    e.preventDefault();
    start();
  }
  if (e.code === 'KeyN' && !e.repeat) audio.music?.nextTrack();
  // Menus : flèches haut / bas pour passer d'un bouton à l'autre.
  if (mode !== 'play' && (e.code === 'ArrowUp' || e.code === 'ArrowDown') && !(e.target instanceof HTMLInputElement)) {
    e.preventDefault();
    moveFocus(e.code === 'ArrowUp' ? -1 : 1);
  }
  if (mode === 'garage' && !e.repeat && gTab === 'cars') {
    if (e.code === 'ArrowLeft') browseCar(gIndex - 1);
    if (e.code === 'ArrowRight') browseCar(gIndex + 1);
  }
});

// ---- Garage : voitures, améliorations, apparence ----
let garageFrom: Mode = 'title';
/** Voiture présentée sur le plateau (indice du catalogue). */
let gIndex = 0;
let gTab: 'cars' | 'perf' | 'look' = 'cars';
/** La voiture au volant a changé (modèle, réglages ou apparence) pendant la visite. */
let garageDirty = false;
const gNote = $('gNote');

const gCarId = () => CAR_CATALOG[gIndex].id;
const owned = (id: string) => !!profile.cars[id];

function note(text: string): void {
  gNote.textContent = text;
}

/** Mesure la place prise par le panneau pour recentrer la voiture à l'écran. */
function measureGaragePanel(): void {
  const r = document.querySelector('.gpanel')!.getBoundingClientRect();
  const bottomSheet = r.left < innerWidth * 0.2;
  view.garageInset = bottomSheet ? { right: 0, bottom: innerHeight - r.top } : { right: innerWidth - r.left, bottom: 0 };
}

function openGarage(): void {
  requestAnimationFrame(measureGaragePanel);
  gIndex = Math.max(0, CAR_CATALOG.findIndex((c) => c.id === profile.current));
  garageDirty = false;
  note('');
  showMoney();
  setTab('cars');
  view.showGarageCar(gCarId(), profile.cars[gCarId()]?.look ?? {});
  (document.querySelector('.tabs button') as HTMLButtonElement).focus();
}

function closeGarage(): void {
  if (garageDirty) {
    const c = profile.cars[profile.current];
    sim.setCar(0, profile.current, c.tune);
    view.setCarLook(0, profile.current, c.look);
  }
  showMoney();
  setMode(garageFrom === 'garage' ? 'title' : garageFrom);
}

function setTab(tab: 'cars' | 'perf' | 'look'): void {
  gTab = tab;
  document.querySelectorAll<HTMLButtonElement>('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  for (const t of ['cars', 'perf', 'look']) $(`tab-${t}`).hidden = t !== tab;
  renderGarage();
}

function browseCar(i: number): void {
  gIndex = (i + CAR_CATALOG.length) % CAR_CATALOG.length;
  note('');
  view.showGarageCar(gCarId(), profile.cars[gCarId()]?.look ?? {});
  renderGarage();
}

function renderGarage(): void {
  const id = gCarId();
  const entry = CAR_CATALOG[gIndex];
  const mine = profile.cars[id];
  if (gTab === 'cars') {
    $('carName').textContent = entry.name;
    $('carEra').textContent = entry.era;
    $('carBlurb').textContent = entry.blurb;
    $('carCount').textContent = `${gIndex + 1} / ${CAR_CATALOG.length}${mine ? ' · au garage' : ''}`;
    const r = carRatings(mine ? tunedSpec(entry.spec, mine.tune) : entry.spec);
    $('stSpeed').style.width = `${Math.round(r.speed * 100)}%`;
    $('stAccel').style.width = `${Math.round(r.accel * 100)}%`;
    $('stGrip').style.width = `${Math.round(r.grip * 100)}%`;
    $('stDrift').style.width = `${Math.round(r.drift * 100)}%`;
    const btn = $<HTMLButtonElement>('carAction');
    if (profile.current === id) {
      btn.textContent = 'Au volant';
      btn.disabled = true;
    } else if (mine) {
      btn.textContent = 'Prendre le volant';
      btn.disabled = false;
    } else {
      const price = CAR_PRICES[id] ?? 0;
      btn.innerHTML = `Acheter · <span class="price">${fmtMoney(price)}</span>`;
      btn.disabled = price > profile.money;
    }
    return;
  }
  const list = $(gTab === 'perf' ? 'perfList' : 'lookList');
  list.textContent = '';
  if (!mine) {
    list.innerHTML = `<p class="locked">Achète la ${entry.name} pour la préparer.</p>`;
    return;
  }
  if (gTab === 'perf') {
    for (const u of UPGRADES) {
      const lvl = mine.tune[u.key];
      const price = upgradePrice(lvl);
      const row = document.createElement('div');
      row.className = 'upg';
      const pips = Array.from({ length: MAX_LEVEL }, (_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('');
      row.innerHTML = `<b>${u.name}<span class="pips">${pips}</span></b>`
        + (price === null
          ? '<button class="btn" type="button" disabled>Max</button>'
          : `<button class="btn" type="button" data-up="${u.key}" ${price > profile.money ? 'disabled' : ''}>Niv. ${lvl + 1} · <span class="price">${fmtMoney(price)}</span></button>`)
        + `<small>${u.blurb}</small>`;
      list.appendChild(row);
    }
    return;
  }
  // Apparence.
  const design = designById(id);
  const look = mine.look;
  const paints = PAINTS.includes(design.style.paint) ? PAINTS : [design.style.paint, ...PAINTS];
  const cur = {
    paint: look.paint ?? design.style.paint,
    rim: look.rim ?? RIMS[0],
    wing: look.wing ?? design.style.wing,
    scoop: look.scoop ?? design.style.hoodScoop,
    neon: look.neon ?? null,
  };
  const group = (title: string, price: number, body: string) => {
    const g = document.createElement('div');
    g.className = 'lookgrp';
    g.innerHTML = `<h3><span>${title}</span><span class="price">${fmtMoney(price)}</span></h3><div class="swatches">${body}</div>`;
    list.appendChild(g);
  };
  const sw = (field: string, value: string, active: boolean, label: string) =>
    `<button class="sw${value === 'none' ? ' none' : ''}" type="button" data-look="${field}" data-v="${value}" aria-pressed="${active}" aria-label="${label}" style="${value === 'none' ? '' : `background:${value}`}"></button>`;
  const opt = (field: string, value: string, active: boolean, label: string) =>
    `<button class="opt" type="button" data-look="${field}" data-v="${value}" aria-pressed="${active}">${label}</button>`;
  group('Peinture', COSMETIC_PRICES.paint, paints.map((c) => sw('paint', c, c === cur.paint, `Peinture ${c}`)).join(''));
  group('Jantes', COSMETIC_PRICES.rim, RIMS.map((c) => sw('rim', c, c === cur.rim, `Jantes ${c}`)).join(''));
  group('Aileron', COSMETIC_PRICES.wing, (['none', 'duck', 'big'] as const).map((w) =>
    opt('wing', w, w === cur.wing, w === 'none' ? 'Aucun' : w === 'duck' ? 'Becquet' : 'Grand aileron')).join(''));
  group('Écope de capot', COSMETIC_PRICES.scoop, opt('scoop', '0', !cur.scoop, 'Sans') + opt('scoop', '1', cur.scoop, 'Avec'));
  group('Néons', COSMETIC_PRICES.neon, sw('neon', 'none', cur.neon === null, 'Sans néons') + NEONS.map((c) => sw('neon', c, c === cur.neon, `Néons ${c}`)).join(''));
}

function buyCar(): void {
  const id = gCarId();
  if (owned(id)) {
    profile.current = id;
    garageDirty = true;
    saveProfile(profile);
    note(`${carById(id).name} : au volant.`);
  } else {
    const price = CAR_PRICES[id] ?? 0;
    if (!spend(profile, price)) return;
    profile.cars[id] = { tune: { engine: 0, gearbox: 0, tires: 0, nitro: 0 }, look: {} };
    profile.current = id;
    garageDirty = true;
    saveProfile(profile);
    note(`${carById(id).name} achetée !`);
    audio.beep('finish');
  }
  showMoney();
  renderGarage();
}

function buyUpgrade(key: UpgradeKey): void {
  const mine = profile.cars[gCarId()];
  const price = upgradePrice(mine.tune[key]);
  if (price === null || !spend(profile, price)) return;
  mine.tune[key]++;
  if (gCarId() === profile.current) garageDirty = true;
  saveProfile(profile);
  note(`${UPGRADES.find((u) => u.key === key)!.name} : niveau ${mine.tune[key]}.`);
  audio.beep('high');
  showMoney();
  renderGarage();
}

function setLook(field: string, v: string): void {
  const mine = profile.cars[gCarId()];
  const design = designById(gCarId());
  const look: CarLook = { ...mine.look };
  if (field === 'paint') look.paint = v;
  else if (field === 'rim') look.rim = v;
  else if (field === 'wing') look.wing = v as CarLook['wing'];
  else if (field === 'scoop') look.scoop = v === '1';
  else if (field === 'neon') look.neon = v === 'none' ? null : v;
  const before = JSON.stringify({ ...mine.look, paint: mine.look.paint ?? design.style.paint });
  const after = JSON.stringify({ ...look, paint: look.paint ?? design.style.paint });
  if (before === after) return;
  const price = COSMETIC_PRICES[field as keyof typeof COSMETIC_PRICES];
  if (!spend(profile, price)) {
    note('Crédits insuffisants.');
    return;
  }
  mine.look = look;
  if (gCarId() === profile.current) garageDirty = true;
  saveProfile(profile);
  note('');
  view.showGarageCar(gCarId(), look);
  showMoney();
  renderGarage();
}

document.querySelectorAll<HTMLButtonElement>('.tabs button').forEach((b) =>
  b.addEventListener('click', () => setTab(b.dataset.tab as 'cars' | 'perf' | 'look')));
$('carPrev').addEventListener('click', () => browseCar(gIndex - 1));
$('carNext').addEventListener('click', () => browseCar(gIndex + 1));
$('carAction').addEventListener('click', buyCar);
$('perfList').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-up]');
  if (b && !b.disabled) buyUpgrade(b.dataset.up as UpgradeKey);
});
$('lookList').addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-look]');
  if (b) setLook(b.dataset.look!, b.dataset.v!);
});
$('gBack').addEventListener('click', closeGarage);
$('garageBtn').addEventListener('click', () => setMode('garage'));
$('titleGarageBtn').addEventListener('click', () => setMode('garage'));
$('wipeBtn').addEventListener('click', () => {
  if (!confirm('Effacer la sauvegarde (crédits, voitures, records) ?')) return;
  profile = resetProfile();
  saveProfile(profile);
  location.reload();
});
// Glisser sur l'image pour tourner autour de la voiture.
let dragX: number | null = null;
canvas.addEventListener('pointerdown', (e) => {
  if (mode === 'garage') dragX = e.clientX;
});
addEventListener('pointermove', (e) => {
  if (dragX === null || mode !== 'garage') return;
  view.garageAngle -= (e.clientX - dragX) * 0.008;
  dragX = e.clientX;
});
addEventListener('pointerup', () => (dragX = null));

// ---- Qualité graphique (la page se recharge pour reconstruire le rendu) ----
const currentQuality = defaultQuality().level;
document.querySelectorAll<HTMLButtonElement>('[data-quality] button').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.dataset.q === currentQuality));
  b.addEventListener('click', () => {
    if (b.dataset.q === currentQuality) return;
    try {
      localStorage.setItem(QUALITY_KEY, b.dataset.q!);
    } catch {
      /* stockage indisponible */
    }
    location.reload();
  });
});

setupTouchControls(input.touch, () => {
  if (!touchUsed) {
    touchUsed = true;
    showTouch();
  }
});
addEventListener('touchstart', () => {
  if (!touchUsed) {
    touchUsed = true;
    showTouch();
  }
}, { passive: true });

// Pause automatique quand l'onglet est caché.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'play') setMode('pause');
});
addEventListener('resize', () => {
  view.resize();
  if (mode === 'garage') measureGaragePanel();
  minimap.resize();
});

// ---- Menus à la manette (et aux flèches) ----
/** Conteneur du menu affiché. */
function activeMenu(): HTMLElement | null {
  const id = { title: 'title', pause: 'pause', events: 'events', results: 'results', settings: 'settings', garage: 'garage' }[mode as string];
  return id ? $(id) : null;
}
function focusables(): HTMLElement[] {
  const root = activeMenu();
  if (!root) return [];
  return Array.from(root.querySelectorAll<HTMLElement>('button, a[href], input')).filter(
    (el) => el.offsetParent !== null && !(el as HTMLButtonElement).disabled,
  );
}
function moveFocus(dir: number): void {
  const items = focusables();
  if (!items.length) return;
  const k = items.indexOf(document.activeElement as HTMLElement);
  const next = k < 0 ? (dir > 0 ? 0 : items.length - 1) : (k + dir + items.length) % items.length;
  items[next].focus();
}
/** Retour (bouton B) selon l'écran. */
function menuBack(): void {
  if (mode === 'pause') setMode('play');
  else if (mode === 'events') setMode(eventsFrom);
  else if (mode === 'settings') setMode(settingsFrom);
  else if (mode === 'garage') closeGarage();
  else if (mode === 'results') leaveEvent();
}
const padWas = { a: false, b: false };
let padMoveAt = 0;
function pollMenuGamepad(now: number): void {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let a = false, b = false, dir = 0, side = 0;
  for (const p of pads) {
    if (!p) continue;
    if (p.buttons[0]?.pressed) a = true;
    if (p.buttons[1]?.pressed) b = true;
    const ay = p.axes[1] ?? 0, ax = p.axes[0] ?? 0;
    if (p.buttons[12]?.pressed || ay < -0.6) dir = -1;
    if (p.buttons[13]?.pressed || ay > 0.6) dir = 1;
    if (p.buttons[14]?.pressed || ax < -0.6) side = -1;
    if (p.buttons[15]?.pressed || ax > 0.6) side = 1;
  }
  if ((dir || side) && now > padMoveAt) {
    padMoveAt = now + 180;
    const el = document.activeElement;
    if (side && el instanceof HTMLInputElement && el.type === 'range') {
      el.value = String(Number(el.value) + side * Number(el.step || 1));
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (side && mode === 'garage' && gTab === 'cars' && !(el instanceof HTMLButtonElement && el.closest('.tabs'))) {
      browseCar(gIndex + side);
    } else moveFocus(dir || side);
  } else if (!dir && !side) padMoveAt = 0;
  if (a && !padWas.a) {
    const el = document.activeElement as HTMLElement | null;
    if (el && el !== document.body && activeMenu()?.contains(el)) el.click();
    else moveFocus(1);
  }
  if (b && !padWas.b) menuBack();
  padWas.a = a;
  padWas.b = b;
}

// ---- Épreuves ----
const KIND_LABEL: Record<string, string> = { circuit: 'Circuit', sprint: 'Sprint', drift: 'Glisse' };
const MEDAL_NAME = ['Aucune médaille', 'Bronze', 'Argent', 'Or'];

function fmtTime(ticks: number): string {
  const t = Math.max(0, ticks) / TICK_RATE;
  const m = Math.floor(t / 60);
  const sec = t - m * 60;
  return `${m}:${sec < 10 ? '0' : ''}${sec.toFixed(1)}`;
}
function medalDots(m: number): string {
  return [1, 2, 3].map((k) => `<span class="m${m >= k ? m : 0}">●</span>`).join('');
}
function recordText(def: EventDef): string {
  const r = profile.events[def.id];
  if (!r) return 'Pas encore courue';
  const best = def.kind === 'drift' ? `${r.score.toLocaleString('fr-FR')} pts` : r.time > 0 ? fmtTime(r.time) : '—';
  return `Record : ${best}`;
}

function renderEventList(): void {
  const list = $('eventList');
  list.textContent = '';
  for (const def of EVENTS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ev';
    const goal = def.kind === 'drift'
      ? `Or ${def.medals[0].toLocaleString('fr-FR')} pts${def.route ? ` · ${def.timeLimit} s` : ''}`
      : `${def.opponents} adversaires${def.kind === 'circuit' ? ` · ${def.laps} tours` : ''}`;
    b.innerHTML = `<span class="tag ${def.kind}">${KIND_LABEL[def.kind]} · ${goal}</span><b></b><small></small>`
      + `<span class="rec"><span class="medal-dots">${medalDots(profile.events[def.id]?.medal ?? 0)}</span> ${recordText(def)}</span>`;
    b.querySelector('b')!.textContent = def.name;
    b.querySelector('small')!.textContent = def.blurb;
    b.addEventListener('click', () => launchEvent(def.id));
    list.appendChild(b);
  }
}

let shownCount = -1;
let resultsShown = false;

function launchEvent(id: string): void {
  sim.startEvent(id);
  view.capturePrevious();
  view.chase.snap();
  audio.start();
  accumulator = 0;
  shownCount = -1;
  resultsShown = false;
  const def = eventById(id)!;
  $('raceName').textContent = def.name;
  $('racePosBox').hidden = def.kind === 'drift';
  $('raceLapBox').hidden = def.kind !== 'circuit';
  $('raceScoreBox').hidden = def.kind !== 'drift';
  $('raceClockLabel').textContent = def.kind === 'drift' ? 'Reste' : 'Temps';
  (document.querySelector('.race') as HTMLElement).style.borderColor = KIND_COLORS[def.kind];
  setMode('play');
  canvas.focus();
}

function leaveEvent(): void {
  sim.endEvent();
  $('race').hidden = true;
  $('countdown').className = 'countdown';
  $('wrongWay').hidden = true;
  setMode('play');
}

function showResults(): void {
  const ev = sim.event!, def = sim.eventDef!, res = ev.result!;
  resultsShown = true;
  audio.beep('finish');
  const prev = profile.events[def.id];
  const rec: EventRecord = prev ? { ...prev } : { medal: 0, time: -1, score: 0 };
  let newRecord = false;
  rec.medal = Math.max(rec.medal, res.medal);
  if (def.kind === 'drift') {
    if (!res.failed && res.score > rec.score) { rec.score = res.score; newRecord = true; }
  } else if (res.time > 0 && (rec.time < 0 || res.time < rec.time)) {
    rec.time = res.time;
    newRecord = true;
  }
  profile.events[def.id] = rec;
  // Gains : selon la médaille (participation si aucune).
  const gain = eventPayout(def.id, res.medal);
  earn(profile, gain);
  profile.stats.races++;
  if (def.kind !== 'drift' && res.position === 1) profile.stats.wins++;
  saveProfile(profile);
  showMoney();
  $('resGain').textContent = `+${fmtMoney(gain)}`;
  $('resKind').textContent = KIND_LABEL[def.kind];
  $('resName').textContent = def.name;
  $('resMedal').innerHTML = `<span class="m${res.medal}">${res.medal ? '●' : '○'}</span>`;
  const count = ev.racers.length;
  $('resLine').textContent = res.failed
    ? `${res.failed} · ${res.score.toLocaleString('fr-FR')} pts`
    : def.kind === 'drift'
      ? `${res.score.toLocaleString('fr-FR')} points · ${MEDAL_NAME[res.medal]}`
      : `${res.position}${res.position === 1 ? 're' : 'e'} sur ${count} · ${fmtTime(res.time)} · ${MEDAL_NAME[res.medal]}`;
  $('resBest').textContent = newRecord && prev ? 'Nouveau record !' : recordText(def);
  setMode('results');
}

$('eventsBtn').addEventListener('click', () => setMode('events'));
$('pauseEventsBtn').addEventListener('click', () => setMode('events'));
$('eventsClose').addEventListener('click', () => setMode(eventsFrom));
$('abandonBtn').addEventListener('click', leaveEvent);
$('retryBtn').addEventListener('click', () => launchEvent(sim.event!.id));
$('resRetry').addEventListener('click', () => launchEvent(sim.event!.id));
$('resRoam').addEventListener('click', leaveEvent);
$('resEvents').addEventListener('click', () => {
  sim.endEvent();
  $('race').hidden = true;
  setMode('events');
  eventsFrom = 'play';
});

/** Balise d'épreuve sous la voiture (balade libre), sinon null. */
function beaconHere(): EventDef | null {
  if (sim.event) return null;
  const c = sim.cars[0].state;
  if (Math.hypot(c.vx, c.vz) > 9) return null;
  for (const st of view.markers.starts) {
    if ((st.x - c.x) ** 2 + (st.z - c.z) ** 2 < 8 * 8 && Math.abs(st.y - c.y) < 4) return st.def;
  }
  return null;
}
let promptDef: EventDef | null = null;
$('prompt').addEventListener('click', () => { if (promptDef) launchEvent(promptDef.id); });
addEventListener('keydown', (e) => {
  if (mode === 'play' && e.code === 'Enter' && !e.repeat && promptDef) {
    e.preventDefault();
    launchEvent(promptDef.id);
  }
});

function updateEventHud(): void {
  const ev = sim.event;
  // Invite près d'une balise.
  const here = mode === 'play' ? beaconHere() : null;
  if (here !== promptDef) {
    promptDef = here;
    $('prompt').hidden = !here;
    if (here) $('prompt').innerHTML = `${touchUsed ? 'Toucher ici' : '<kbd>Entrée</kbd>'} : lancer « ${here.name} »`;
  }
  $('race').hidden = !ev;
  if (!ev) return;
  const def = sim.eventDef!, route = sim.eventRoute;
  // Compte à rebours.
  const cd = $('countdown');
  if (ev.phase === 0) {
    const n = 3 - Math.floor(ev.t / TICK_RATE);
    if (n !== shownCount) {
      shownCount = n;
      cd.textContent = String(n);
      cd.className = 'countdown show';
      audio.beep('low');
    }
  } else if (ev.t < COUNTDOWN + TICK_RATE) {
    if (shownCount !== 0) {
      shownCount = 0;
      cd.textContent = 'Partez !';
      audio.beep('high');
    }
  } else cd.className = 'countdown';

  const me = ev.racers.find((r) => r.car === 0)!;
  const time = raceTicks(ev);
  if (def.kind === 'drift') {
    $('raceScore').textContent = sim.eventScore().toLocaleString('fr-FR');
    $('raceClock').textContent = fmtTime((def.timeLimit ?? 0) * TICK_RATE - time);
  } else {
    $('racePos').textContent = `${standings(ev).indexOf(me) + 1}/${ev.racers.length}`;
    if (route && def.kind === 'circuit') {
      const lap = Math.min(def.laps, Math.max(1, Math.floor(me.progress / route.length) + 1));
      $('raceLap').textContent = `${lap}/${def.laps}`;
    }
    $('raceClock').textContent = fmtTime(me.finish >= 0 ? me.finish : time);
  }
  $('wrongWay').hidden = !(route && ev.phase === 1 && me.wrong > 45);
  if (ev.phase === 2 && !resultsShown && mode === 'play') showResults();
}

/** Calques de la mini-carte : tracé, concurrents, trafic, balises. */
function minimapOverlay() {
  const ev = sim.event, route = sim.eventRoute;
  const dots: { x: number; z: number; color: string; r: number }[] = [];
  for (const t of sim.traffic) dots.push({ x: t.x, z: t.z, color: '#9aa0c0', r: 2 });
  if (ev) for (let i = 1; i < sim.cars.length; i++) dots.push({ x: sim.cars[i].state.x, z: sim.cars[i].state.z, color: '#ffcc33', r: 3.5 });
  else for (const st of view.markers.starts) dots.push({ x: st.x, z: st.z, color: KIND_COLORS[st.def.kind], r: 4.5 });
  return { route: route ? { x: route.x, z: route.z, loop: route.loop, color: sim.eventDef ? KIND_COLORS[sim.eventDef.kind] : '#fff' } : null, dots };
}

// ---- Heure de la journée ----
const TIME_KEY = 'web-gamio:coreground:time';
let timeMode: TimeMode = 'cycle';
/** Première partie : en fin de journée, pour voir la ville s'allumer. */
let hour = 18.2;
try {
  const raw = JSON.parse(localStorage.getItem(TIME_KEY) ?? '{}');
  if (raw.mode === 'cycle' || raw.mode in FIXED_HOURS) timeMode = raw.mode;
  if (Number.isFinite(raw.hour)) hour = ((raw.hour % 24) + 24) % 24;
} catch {
  /* réglage par défaut */
}
function saveTime(): void {
  try {
    localStorage.setItem(TIME_KEY, JSON.stringify({ mode: timeMode, hour: Math.round(hour * 100) / 100 }));
  } catch {
    /* ignoré */
  }
}
const timeButtons = document.querySelectorAll<HTMLButtonElement>('[data-time] button');
function applyTime(): void {
  if (timeMode !== 'cycle') hour = FIXED_HOURS[timeMode];
  view.setHour(hour);
  $('hudClock').textContent = clockText(hour);
  timeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === timeMode)));
}
timeButtons.forEach((b) => b.addEventListener('click', () => {
  timeMode = b.dataset.t as TimeMode;
  applyTime();
  saveTime();
}));
applyTime();
let shownClock = '';
let savedHour = Math.floor(hour);
/** L'heure avance en roulant et sur l'écran titre, pas dans les menus ni en pause. */
function advanceTime(dt: number): void {
  if (timeMode !== 'cycle' || (mode !== 'play' && mode !== 'title')) return;
  hour = (hour + hourRate(hour) * dt) % 24;
  view.setHour(hour);
  const text = clockText(hour);
  if (text !== shownClock) $('hudClock').textContent = shownClock = text;
  if (Math.floor(hour) !== savedHour) {
    savedHour = Math.floor(hour);
    saveTime();
  }
}
addEventListener('pagehide', saveTime);

// ---- Réglages ----
let settingsFrom: Mode = 'title';
const musicToggle = $<HTMLButtonElement>('musicToggle');
const musicVol = $<HTMLInputElement>('musicVol');
const sfxVol = $<HTMLInputElement>('sfxVol');
function openSettings(): void {
  const st = audio.settings;
  musicToggle.setAttribute('aria-pressed', String(st.music));
  musicToggle.textContent = st.music ? 'Activée' : 'Coupée';
  musicVol.value = String(Math.round(st.musicVolume * 100));
  sfxVol.value = String(Math.round(st.sfxVolume * 100));
  $('radioTitle').textContent = audio.music ? audio.music.track.title : 'démarre au premier clic';
  musicToggle.focus();
  $('settings').scrollTop = 0;
}
musicToggle.addEventListener('click', () => {
  audio.start();
  audio.setMusicEnabled(!audio.settings.music);
  openSettings();
});
musicVol.addEventListener('input', () => audio.setMusicVolume(Number(musicVol.value) / 100));
sfxVol.addEventListener('input', () => audio.setSfxVolume(Number(sfxVol.value) / 100));
$('nextTrack').addEventListener('click', () => {
  audio.start();
  audio.music?.nextTrack();
  openSettings();
});
$('titleSettingsBtn').addEventListener('click', () => setMode('settings'));
$('pauseSettingsBtn').addEventListener('click', () => setMode('settings'));
$('settingsClose').addEventListener('click', () => setMode(settingsFrom));

// ---- Radio : titre du morceau ----
const radio = $('radio');
let radioTimer = 0;
audio.onTrack = (t) => {
  radio.innerHTML = `♪ ${STATION} · <b></b>`;
  radio.querySelector('b')!.textContent = t.title;
  radio.classList.add('show');
  clearTimeout(radioTimer);
  radioTimer = window.setTimeout(() => radio.classList.remove('show'), 4500);
  if (mode === 'settings') $('radioTitle').textContent = t.title;
};
// L'audio (et la radio) démarre à la première interaction, comme l'exigent les navigateurs.
const unlockAudio = () => {
  audio.start();
  audio.setPaused(mode !== 'play');
  removeEventListener('pointerdown', unlockAudio);
  removeEventListener('keydown', unlockAudio);
};
addEventListener('pointerdown', unlockAudio);
addEventListener('keydown', unlockAudio);

/** Intensité de la musique selon l'écran : nappes au menu, tout en épreuve. */
function musicIntensity(): number {
  if (mode === 'play') return sim.event ? (sim.event.phase === 0 ? 0.6 : 1) : 0.75;
  if (mode === 'results') return 0.6;
  if (mode === 'pause' || mode === 'settings') return 0.3;
  return 0.45;
}

// ---- Boucle ----
let accumulator = 0;
let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (mode !== 'play') pollMenuGamepad(now);

  if (mode === 'play') {
    accumulator += dt;
    let steps = 0;
    while (accumulator >= DT && steps < 8) {
      view.capturePrevious();
      lastInput = input.sample();
      if (lastInput.buttons & BTN_RESET) view.chase.snap();
      transport.sendInput(sim.tick, lastInput);
      sim.step([lastInput]);
      accumulator -= DT;
      steps++;
    }
    if (steps === 8) accumulator = 0; // l'appareil n'arrive pas à suivre : on lâche du lest
  } else {
    // Hors jeu, la manette doit quand même pouvoir mettre en pause / reprendre.
    input.sample();
  }

  advanceTime(dt);
  const car = sim.cars[0].state;
  const vf = forwardSpeed(car);
  const braking = mode === 'play' && ((lastInput.brake > 0 && vf > 0.5) || (lastInput.buttons & BTN_HANDBRAKE) !== 0) ? 1 : 0;
  view.render(mode === 'play' ? accumulator / DT : 1, dt, braking);

  if (mode !== 'title') {
    updateHud(vf);
    updateEventHud();
    minimap.draw(car.x, car.z, car.heading, minimapOverlay());
  }
  if (mode === 'play') audio.update(car, lastInput.throttle / 255);
  audio.music?.setIntensity(musicIntensity());
  requestAnimationFrame(frame);
}

let shownSpeed = -1;
let shownGear = '';
function updateHud(vf: number): void {
  const car = sim.cars[0].state;
  const kmh = Math.round(Math.abs(vf) * 3.6);
  if (kmh !== shownSpeed) {
    ui.speed.textContent = String(kmh);
    shownSpeed = kmh;
  }
  const gear = car.gear < 0 ? 'R' : String(car.gear);
  if (gear !== shownGear) {
    ui.gear.textContent = gear;
    shownGear = gear;
  }
  ui.rpm.style.width = `${Math.round(car.rpm * 100)}%`;
  ui.nitro.style.width = `${Math.round(car.nitro * 100)}%`;
  ui.nitro.classList.toggle('on', car.boost === 1);

  // Chaîne de glisse en cours.
  const inChain = car.chainPoints > 0;
  ui.chain.hidden = !inChain;
  if (inChain) {
    ui.chainMult.textContent = `x${chainMultiplier(car)}`;
    ui.chainPts.textContent = Math.round(car.chainPoints).toLocaleString('fr-FR');
  }
  if (car.lastChainTick !== shownChainTick) {
    shownChainTick = car.lastChainTick;
    let dirty = false;
    if (car.lastChain !== 0) {
      const good = car.lastChain > 0;
      ui.chainPop.textContent = good
        ? `+${car.lastChain.toLocaleString('fr-FR')}`
        : `Chaîne perdue (${(-car.lastChain).toLocaleString('fr-FR')})`;
      ui.chainPop.className = `chain-pop show ${good ? 'good' : 'bad'}`;
      clearTimeout(popTimer);
      popTimer = window.setTimeout(() => (ui.chainPop.className = 'chain-pop'), 1600);
      if (good && !sim.event) {
        // En balade libre, la glisse rapporte des crédits.
        const gain = chainPayout(car.lastChain);
        if (gain > 0) {
          earn(profile, gain);
          ui.chainPop.textContent += ` · +${fmtMoney(gain)}`;
          showMoney();
          dirty = true;
        }
      }
      if (good && car.lastChain > profile.bestChain) {
        profile.bestChain = car.lastChain;
        ui.bestChain.textContent = profile.bestChain.toLocaleString('fr-FR');
        ui.chainPop.textContent += ' · record !';
        dirty = true;
      }
      if (dirty) saveProfile(profile);
    }
  }
  if (car.driftScore !== shownTotal) {
    shownTotal = car.driftScore;
    ui.driftTotal.textContent = shownTotal.toLocaleString('fr-FR');
  }
}
let shownChainTick = -9999;
let shownTotal = -1;
let popTimer = 0;

setMode('title');
requestAnimationFrame(frame);
// Fin du chargement : la ville est construite.
const loading = $('loading');
loading.classList.add('done');
setTimeout(() => loading.remove(), 500);

// Accès de test (Playwright) : lecture seule de l'état.
(window as unknown as { __cg: unknown }).__cg = {
  get mode() { return mode; },
  get tick() { return sim.tick; },
  car: () => ({ ...sim.cars[0].state }),
  snapshot: () => sim.snapshot(),
  view,
  /** Règle l'heure (tests, captures). */
  setHour: (h: number) => { hour = h; view.setHour(h); },
  get hour() { return hour; },
  /** Points de route (tests automatisés) : nom, point et tangente à une fraction de la longueur. */
  roadAt: (name: string, f: number) => {
    const r = sim.city.roads.find((k) => k.name === name)!;
    const i = Math.min(r.points.length - 1, Math.floor(r.points.length * f));
    return { ...r.points[i], y: r.heights[i], tx: r.tangents[i].x, tz: r.tangents[i].z, width: r.width };
  },
  roadNames: () => sim.city.roads.map((r) => r.name),
  /** Profil courant et crédits de test (tests automatisés). */
  profile: () => JSON.parse(JSON.stringify(profile)),
  give: (n: number) => { earn(profile, n); saveProfile(profile); showMoney(); },
  spec: () => ({ ...sim.cars[0].spec }),
  /** Fait rouler la voiture du joueur par l'IA pendant n ticks (tests automatisés). */
  autopilot: (n: number) => {
    const route = sim.eventRoute;
    const me = sim.event?.racers.find((r) => r.car === 0);
    const bot = { car: 0, skill: 1.05, lane: 0, idx: me?.idx ?? 0 };
    for (let k = 0; k < n && sim.event?.phase !== 2; k++) {
      view.capturePrevious();
      const inp = route && sim.event ? aiInput(route, bot, sim.cars, sim.traffic, 0, sim.event.phase === 0) : { steer: 50, throttle: 255, brake: 0, buttons: k % 90 < 40 ? BTN_HANDBRAKE : 0 };
      sim.step([inp]);
    }
    view.chase.snap();
  },
  /** Place la voiture (tests automatisés uniquement). */
  place: (x: number, z: number, heading: number, y = 0, speed = 0) => {
    Object.assign(sim.cars[0].state, {
      x, z, heading, y, vy: 0, air: 0, yawRate: 0, drift: 0,
      vx: Math.sin(heading) * speed, vz: Math.cos(heading) * speed,
    });
    view.capturePrevious();
    view.chase.snap();
  },
};
