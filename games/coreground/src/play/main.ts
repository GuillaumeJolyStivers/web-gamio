// Point d'entrée du prototype : relie simulation, entrées, rendu et interface.
// Boucle à pas fixe : la simulation avance par ticks de 1/60 s, le rendu
// interpole entre les deux derniers ticks.

import { GameAudio } from '../audio/audio';
import { InputManager } from '../input/input';
import { LocalTransport } from '../net/transport';
import { GameView, defaultQuality } from '../render/view';
import { chainMultiplier, forwardSpeed } from '../sim/car';
import { Simulation } from '../sim/simulation';
import { BTN_HANDBRAKE, BTN_RESET, DT, NEUTRAL_INPUT, type InputFrame } from '../sim/types';
import { Minimap } from '../ui/minimap';
import { releaseTouch, setupTouchControls } from '../ui/touch';

type Mode = 'title' | 'play' | 'pause';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
const sim = new Simulation();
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

function setMode(next: Mode): void {
  mode = next;
  ui.title.hidden = mode !== 'title';
  ui.pause.hidden = mode !== 'pause';
  ui.hud.hidden = mode === 'title';
  ui.pauseBtn.hidden = mode !== 'play';
  view.showcase = mode === 'title';
  audio.setPaused(mode !== 'play');
  if (mode !== 'play') releaseTouch(input.touch);
  showTouch();
  if (mode !== 'title') minimap.resize();
  if (mode === 'pause') $('resumeBtn').focus();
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

// Bouton A de la manette sur l'écran titre.
let padAWas = false;
function pollTitleGamepad(): void {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let a = false;
  for (const p of pads) if (p && p.buttons[0]?.pressed) a = true;
  if (a && !padAWas && mode === 'title') start();
  padAWas = a;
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
    minimap.draw(car.x, car.z, car.heading);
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
