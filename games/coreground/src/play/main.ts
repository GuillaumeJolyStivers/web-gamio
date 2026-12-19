// Point d'entrée du prototype : relie simulation, entrées, rendu et interface.
// Boucle à pas fixe : la simulation avance par ticks de 1/60 s, le rendu
// interpole entre les deux derniers ticks.

import { InputManager } from '../input/input';
import { LocalTransport } from '../net/transport';
import { GameView, defaultQuality } from '../render/view';
import { forwardSpeed } from '../sim/car';
import { Simulation } from '../sim/simulation';
import { BTN_HANDBRAKE, BTN_RESET, DT, NEUTRAL_INPUT, type InputFrame } from '../sim/types';
import { releaseTouch, setupTouchControls } from '../ui/touch';

type Mode = 'title' | 'play' | 'pause';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

const canvas = $<HTMLCanvasElement>('game');
const sim = new Simulation();
const input = new InputManager();
const transport = new LocalTransport();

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
  drift: $('driftTag'),
};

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
  if (mode !== 'play') releaseTouch(input.touch);
  showTouch();
  if (mode === 'pause') $('resumeBtn').focus();
}

function start(): void {
  if (mode !== 'title') return;
  view.chase.snap();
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
addEventListener('resize', () => view.resize());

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

  if (mode !== 'title') updateHud(vf);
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
  ui.drift.hidden = !(car.drift && Math.abs(vf) > 6);
}

setMode('title');
requestAnimationFrame(frame);

// Accès de test (Playwright) : lecture seule de l'état.
(window as unknown as { __cg: unknown }).__cg = {
  get mode() { return mode; },
  get tick() { return sim.tick; },
  car: () => ({ ...sim.cars[0].state }),
  snapshot: () => sim.snapshot(),
  view,
};
