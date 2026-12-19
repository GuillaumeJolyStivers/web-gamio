// Point d'entrée du prototype : relie simulation, entrées, rendu et interface.
// Boucle à pas fixe : la simulation avance par ticks de 1/60 s, le rendu
// interpole entre les deux derniers ticks.

import { GameAudio } from '../audio/audio';
import { InputManager } from '../input/input';
import { LocalTransport } from '../net/transport';
import { GameView, QUALITY_KEY, defaultQuality } from '../render/view';
import { chainMultiplier, forwardSpeed } from '../sim/car';
import { CAR_CATALOG, carRatings } from '../sim/cars';
import { CITY_SEED, Simulation } from '../sim/simulation';
import { COUNTDOWN, EVENTS, eventById, raceTicks, standings, type EventDef } from '../sim/events';
import { KIND_COLORS } from '../render/eventMarkers';
import { aiInput } from '../sim/ai';
import { BTN_HANDBRAKE, BTN_RESET, DT, NEUTRAL_INPUT, TICK_RATE, type InputFrame } from '../sim/types';
import { Minimap } from '../ui/minimap';
import { releaseTouch, setupTouchControls } from '../ui/touch';

type Mode = 'title' | 'play' | 'pause' | 'events' | 'results';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
// Voiture choisie (mémorisée sur l'appareil).
const CAR_KEY = 'web-gamio:coreground:car';
let carIndex = 0;
try {
  const saved = localStorage.getItem(CAR_KEY);
  const i = CAR_CATALOG.findIndex((c) => c.id === saved);
  if (i >= 0) carIndex = i;
} catch {
  /* stockage indisponible */
}
const sim = new Simulation(CITY_SEED, CAR_CATALOG[carIndex].id);
const input = new InputManager();
const transport = new LocalTransport();
const audio = new GameAudio();
const BEST_KEY = 'web-gamio:coreground:best-chain';
let bestChain = 0;
try {
  bestChain = Number(localStorage.getItem(BEST_KEY)) || 0;
} catch {
  /* stockage indisponible */
}

let view: GameView;
try {
  view = new GameView(canvas, sim, defaultQuality());
} catch (err) {
  console.warn(err);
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
ui.bestChain.textContent = bestChain.toLocaleString('fr-FR');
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
  mode = next;
  const fromTitle = mode === 'title' || (mode === 'events' && eventsFrom === 'title');
  ui.title.hidden = mode !== 'title';
  ui.pause.hidden = mode !== 'pause';
  $('events').hidden = mode !== 'events';
  $('results').hidden = mode !== 'results';
  ui.hud.hidden = fromTitle;
  ui.pauseBtn.hidden = mode !== 'play';
  view.showcase = fromTitle;
  const inEvent = !!sim.event;
  $('retryBtn').hidden = !inEvent;
  $('abandonBtn').hidden = !inEvent;
  $('pauseEventsBtn').hidden = inEvent;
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
  if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    start();
  }
  if (mode === 'title' && !e.repeat) {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyQ') selectCar(carIndex - 1);
    if (e.code === 'ArrowRight' || e.code === 'KeyD') selectCar(carIndex + 1);
  }
});

// ---- Garage : choix de la voiture ----
function showCar(): void {
  const entry = CAR_CATALOG[carIndex];
  $('carName').textContent = entry.name;
  $('carEra').textContent = entry.era;
  $('carBlurb').textContent = entry.blurb;
  $('carCount').textContent = `${carIndex + 1} / ${CAR_CATALOG.length}`;
  const r = carRatings(entry.spec);
  $('stSpeed').style.width = `${Math.round(r.speed * 100)}%`;
  $('stAccel').style.width = `${Math.round(r.accel * 100)}%`;
  $('stGrip').style.width = `${Math.round(r.grip * 100)}%`;
  $('stDrift').style.width = `${Math.round(r.drift * 100)}%`;
}
function selectCar(i: number): void {
  carIndex = (i + CAR_CATALOG.length) % CAR_CATALOG.length;
  const id = CAR_CATALOG[carIndex].id;
  sim.setCar(0, id);
  view.setCarLook(0, id);
  try {
    localStorage.setItem(CAR_KEY, id);
  } catch {
    /* stockage indisponible */
  }
  showCar();
}
$('carPrev').addEventListener('click', () => selectCar(carIndex - 1));
$('carNext').addEventListener('click', () => selectCar(carIndex + 1));
$('garageBtn').addEventListener('click', () => setMode('title'));
showCar();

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
  minimap.resize();
});

// Manette sur l'écran titre : A pour rouler, croix gauche / droite pour la voiture.
let padAWas = false, padLWas = false, padRWas = false;
function pollTitleGamepad(): void {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let a = false, l = false, r = false;
  for (const p of pads) {
    if (!p) continue;
    if (p.buttons[0]?.pressed) a = true;
    if (p.buttons[14]?.pressed || (p.axes[0] ?? 0) < -0.6) l = true;
    if (p.buttons[15]?.pressed || (p.axes[0] ?? 0) > 0.6) r = true;
  }
  if (mode === 'title') {
    if (a && !padAWas) start();
    if (l && !padLWas) selectCar(carIndex - 1);
    if (r && !padRWas) selectCar(carIndex + 1);
  }
  padAWas = a; padLWas = l; padRWas = r;
}

// ---- Épreuves ----
const EVENTS_KEY = 'web-gamio:coreground:events';
interface EventRecord { medal: number; time: number; score: number }
let records: Record<string, EventRecord> = {};
try {
  records = JSON.parse(localStorage.getItem(EVENTS_KEY) ?? '{}') || {};
} catch {
  records = {};
}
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
  const r = records[def.id];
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
      + `<span class="rec"><span class="medal-dots">${medalDots(records[def.id]?.medal ?? 0)}</span> ${recordText(def)}</span>`;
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
  const prev = records[def.id];
  const rec: EventRecord = prev ? { ...prev } : { medal: 0, time: -1, score: 0 };
  let newRecord = false;
  rec.medal = Math.max(rec.medal, res.medal);
  if (def.kind === 'drift') {
    if (!res.failed && res.score > rec.score) { rec.score = res.score; newRecord = true; }
  } else if (res.time > 0 && (rec.time < 0 || res.time < rec.time)) {
    rec.time = res.time;
    newRecord = true;
  }
  records[def.id] = rec;
  try {
    localStorage.setItem(EVENTS_KEY, JSON.stringify(records));
  } catch {
    /* stockage indisponible */
  }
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

// ---- Boucle ----
let accumulator = 0;
let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;

  if (mode === 'title') pollTitleGamepad();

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
    if (car.lastChain !== 0) {
      const good = car.lastChain > 0;
      ui.chainPop.textContent = good
        ? `+${car.lastChain.toLocaleString('fr-FR')}`
        : `Chaîne perdue (${(-car.lastChain).toLocaleString('fr-FR')})`;
      ui.chainPop.className = `chain-pop show ${good ? 'good' : 'bad'}`;
      clearTimeout(popTimer);
      popTimer = window.setTimeout(() => (ui.chainPop.className = 'chain-pop'), 1600);
      if (good && car.lastChain > bestChain) {
        bestChain = car.lastChain;
        ui.bestChain.textContent = bestChain.toLocaleString('fr-FR');
        ui.chainPop.textContent += ' · record !';
        try {
          localStorage.setItem(BEST_KEY, String(bestChain));
        } catch {
          /* stockage indisponible */
        }
      }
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

// Accès de test (Playwright) : lecture seule de l'état.
(window as unknown as { __cg: unknown }).__cg = {
  get mode() { return mode; },
  get tick() { return sim.tick; },
  car: () => ({ ...sim.cars[0].state }),
  snapshot: () => sim.snapshot(),
  view,
  /** Points de route (tests automatisés) : nom, point et tangente à une fraction de la longueur. */
  roadAt: (name: string, f: number) => {
    const r = sim.city.roads.find((k) => k.name === name)!;
    const i = Math.min(r.points.length - 1, Math.floor(r.points.length * f));
    return { ...r.points[i], y: r.heights[i], tx: r.tangents[i].x, tz: r.tangents[i].z, width: r.width };
  },
  roadNames: () => sim.city.roads.map((r) => r.name),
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
