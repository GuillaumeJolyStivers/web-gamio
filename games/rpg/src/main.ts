import { DEBUG } from './config';
import { audio } from './core/audio';
import { Display } from './core/display';
import { Input } from './core/input';
import { Loop } from './core/loop';
import { Game, type Ctx } from './core/state';
import { settings } from './core/storage';
import { setupTouch } from './core/touch';
import { charSheet, CLASS_SPECS } from './gfx/characters';
import { drawText } from './gfx/font';
import { exportFlags, setFlags } from './game/flags';
import * as partyMod from './game/party';
import { TitleState } from './states/title';
import { session } from './game/session';
import { music } from './audio/music';
import { compile } from './audio/sequence';
import { SONGS } from './audio/songs';
import { Synth } from './audio/synth';

const canvas = document.getElementById('screen') as HTMLCanvasElement;
const display = new Display(canvas);
const input = new Input(display);
const game = new Game();
const ctx: Ctx = { display, input, game, time: 0 };
setupTouch(input);

// Bouton son (DOM) — l'audio ne démarre qu'après une interaction.
const muteBtn = document.getElementById('mute') as HTMLButtonElement;
const syncMute = () => {
  muteBtn.textContent = settings.muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-label', settings.muted ? 'Activer le son' : 'Couper le son');
};
muteBtn.addEventListener('click', () => {
  audio.toggleMute();
  muteBtn.blur();
});
audio.onChange(syncMute);
syncMute();

/** Met le monde en pause quand l'onglet est masqué. */
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  const top = game.top as unknown as { pausable?: boolean; openPause?: () => void; autosave?: (q: boolean) => void } | undefined;
  // on quitte peut-être la page (mobile) : sauvegarde automatique silencieuse
  if (top?.pausable) {
    top.autosave?.(true);
    top.openPause?.();
  }
});

game.set(new TitleState(ctx));

const loop = new Loop(
  (dt) => {
    ctx.time += dt;
    input.poll(dt);
    // temps de jeu : seulement en partie, hors pause
    if (game.stack.some((st) => st.id === 'world') && game.top?.id !== 'pause') session.playtime += dt;
    if (input.pressed('mute')) audio.toggleMute();
    game.update(dt);
    input.endStep();
  },
  (alpha) => {
    const g = display.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    game.render(g, alpha, display.w, display.h);
    if (DEBUG) drawText(g, `${Math.round(loop.fps)} i/s`, display.w - 4, 4, { align: 'right', color: '#8ef0b0' });
  },
);
loop.start();

// Accès de test (Playwright) : état courant et injection d'actions.
const hook = {
  game,
  input,
  display,
  music,
  setFlags,
  ...(DEBUG ? { gfx: { charSheet, CLASS_SPECS }, audioLab: { compile, SONGS, Synth } } : {}),
};
Object.defineProperty(hook, 'flags', { get: exportFlags });
Object.defineProperty(hook, 'party', { get: () => partyMod.party });
(window as unknown as Record<string, unknown>).__rpg = hook;
