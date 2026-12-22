// Point d'entrée : moteur Babylon, boucle à pas de temps plafonné, états
// titre → jeu → pause, sauvegarde auto, son coupé par défaut.

import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { Stage } from './render/stage';
import { Hero, type HeroAction } from './render/hero';
import { Audio } from './core/audio';
import { Input, moveFocus, type Action } from './core/input';
import { loadSave, writeSave } from './core/save';
import { Encounter } from './game/encounter';

type State = 'title' | 'play' | 'pause';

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
};

// Pas d'anticipation d'anticrénelage ni de ratio de pixels : on veut un rendu
// basse résolution agrandi (esthétique low-poly début 2000).
const engine = new Engine(canvas, false, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance' }, false);
const scene = new Scene(engine);
const stage = new Stage(scene);
const hero = new Hero(scene);
hero.root.rotation.y = HERO_YAW;

// Debug : ?anim=taille rejoue une action en boucle (captures de contrôle).
const debugAnim = new URLSearchParams(location.search).get('anim') as HeroAction | null;


// Démo de combat de l'étape 2 (Racines). ?galerie : bestiaire aligné.
const params = new URLSearchParams(location.search);
const gallery = params.has('galerie');
const enc = new Encounter(scene, hero, stage);
const hudWave = $('hudWave');
const hudStage = $('hudStage');
hudStage.textContent = 'Stage 1-1 · Racines';
enc.onWave = (n, boss) => {
  hudWave.textContent = boss ? 'Caïd : Big Ruta' : `Vague ${((n - 1) % 10) + 1} / 10`;
};
if (gallery) enc.gallery();
if (params.has('vague')) enc.startAt(Number(params.get('vague')));

const save = loadSave();
const audio = new Audio(save.muted);
const input = new Input();

let state: State = 'title';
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
  if (!gallery) enc.reset();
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
let titleIdle = 0;
function update(dt: number, realDt: number): void {
  input.pollGamepads(realDt);
  const playing = state === 'play';
  if (state !== 'pause') enc.update(dt, playing && !gallery, realDt);
  if (playing) {
    saveTimer += realDt;
    if (saveTimer >= 10) {
      saveTimer = 0;
      persist();
    }
  } else if (state === 'title') {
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
  // Écran titre en paysage : le héros se décale à droite, à côté du titre.
  const titleShift = state === 'title' && window.innerWidth > 600 ? -4.6 : 0;
  stage.update(realDt, gallery ? enc.heroX + 3.2 : enc.heroX + titleShift);
}

syncMute();
setState('title');
stage.update(0, enc.heroX + (window.innerWidth > 600 && !gallery ? -4.6 : gallery ? 3.2 : 0), true);

engine.runRenderLoop(() => {
  // Pas de temps plafonné : pas de saut énorme après un ralentissement.
  const realDt = Math.min(engine.getDeltaTime() / 1000, 0.1);
  update(realDt * enc.timeScale, realDt);
  scene.render();
});
