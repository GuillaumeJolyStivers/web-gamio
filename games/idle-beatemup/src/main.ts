// Point d'entrée : moteur Babylon, boucle à pas de temps plafonné, états
// titre → jeu → pause, sauvegarde auto, son coupé par défaut.

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Stage } from './render/stage';
import { HeroBlockout } from './render/heroBlockout';
import { Audio } from './core/audio';
import { Input, moveFocus, type Action } from './core/input';
import { loadSave, writeSave } from './core/save';

type State = 'title' | 'play' | 'pause';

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
};

// Pas d'anticipation d'anticrénelage ni de ratio de pixels : on veut un rendu
// basse résolution agrandi (esthétique low-poly début 2000).
const engine = new Engine(canvas, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' }, false);
const scene = new Scene(engine);
const stage = new Stage(scene);
const hero = new HeroBlockout(scene);
hero.root.position.set(0, 0, -0.4);

const save = loadSave();
const audio = new Audio(save.muted);
const input = new Input();

let state: State = 'title';
let heroX = 0;
let walk = 0; // 0 → 1, mélange repos / marche
let saveTimer = 0;

/** Hauteur interne visée : ~420 lignes, agrandies au plus proche. */
const TARGET_LINES = 420;
function resize(): void {
  const h = canvas.clientHeight || window.innerHeight;
  engine.setHardwareScalingLevel(Math.max(1, h / TARGET_LINES));
  engine.resize();
}
window.addEventListener('resize', resize);
resize();

function setState(next: State): void {
  state = next;
  ui.title.hidden = next !== 'title';
  ui.pause.hidden = next !== 'pause';
  ui.hud.hidden = next === 'title';
  ui.pauseBtn.hidden = next !== 'play';
  if (next === 'title') {
    refreshRecord();
    ui.play.focus({ preventScroll: true });
  } else if (next === 'pause') {
    ui.resume.focus({ preventScroll: true });
    persist();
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

// --- Interactions ---
// Le contexte audio ne peut naître qu'après un geste de l'utilisateur.
for (const ev of ['pointerdown', 'keydown'] as const) {
  window.addEventListener(ev, () => audio.unlock(), { capture: true });
}

ui.play.addEventListener('click', () => {
  audio.blip();
  setState('play');
});
ui.resume.addEventListener('click', () => {
  audio.blip();
  setState('play');
});
ui.quit.addEventListener('click', () => {
  audio.blip(0.8);
  setState('title');
});
ui.pauseBtn.addEventListener('click', () => {
  audio.blip(0.8);
  setState('pause');
});
ui.muteBtn.addEventListener('click', () => {
  save.muted = !save.muted;
  audio.unlock();
  audio.setMuted(save.muted);
  audio.blip();
  syncMute();
  persist();
});

input.on((a: Action) => {
  if (a === 'pause') {
    if (state === 'play') setState('pause');
    else if (state === 'pause') setState('play');
    return;
  }
  const menu = state === 'title' ? ui.title : state === 'pause' ? ui.pause : null;
  if (!menu) return;
  if (a === 'up' || a === 'left') moveFocus(menu, -1);
  else if (a === 'down' || a === 'right') moveFocus(menu, 1);
  else if (a === 'confirm') {
    const el = document.activeElement;
    if (el instanceof HTMLElement && menu.contains(el)) el.click();
    else moveFocus(menu, 1);
  } else if (a === 'back' && state === 'pause') setState('play');
});

// Onglet caché : pause automatique, audio suspendu, sauvegarde.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state === 'play') setState('pause');
    audio.suspend();
    persist();
  } else {
    audio.resume();
  }
});
window.addEventListener('pagehide', persist);

// --- Boucle ---
function update(dt: number): void {
  input.pollGamepads(dt);
  const playing = state === 'play';
  const targetWalk = playing ? 1 : 0;
  walk += (targetWalk - walk) * Math.min(1, dt * 6);
  if (playing) {
    heroX += 2.3 * walk * dt;
    saveTimer += dt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      persist();
    }
  }
  hero.root.position.x = heroX;
  hero.update(state === 'pause' ? 0 : dt, walk);
  // Écran titre en paysage : le héros se décale à droite, à côté du titre.
  const titleShift = state === 'title' && window.innerWidth > 600 ? -4.6 : 0;
  stage.update(dt, heroX + titleShift);
}

syncMute();
setState('title');
stage.update(0, heroX + (window.innerWidth > 600 ? -4.6 : 0), true);

engine.runRenderLoop(() => {
  // Pas de temps plafonné : pas de saut énorme après un ralentissement.
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  update(dt);
  scene.render();
});
