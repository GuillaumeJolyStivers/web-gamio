import './styles.css';
import { Game } from './game/game';
import { Menus, applyHudColor } from './ui/menus';
import { loadMeta, saveMeta } from './core/save';
import { audio } from './core/audio';
import { music } from './core/music';
import { CLASSES } from './data/classes';
import { buyNode, refundOverspent } from './core/progression';
import { flowField } from './world/levelgen';
import { SECONDARY_WEAPONS } from './data/weapons';
import { buildAvatar } from './game/avatar';
import { DEFAULT_OUTFIT } from './data/outfits';

const meta = loadMeta();
// nouveaux prix de l'arbre : les classes trop dépensières sont remboursées (points rendus)
if (refundOverspent(meta).length) saveMeta(meta);
const canvas = document.getElementById('game') as HTMLCanvasElement;

let menus: Menus;
const game = new Game(canvas, meta, {
  onPause: () => menus.pause(),
  onChoice: (opts, floor, extract) => menus.choice(opts, floor, extract),
  onEnd: report => menus.end(report),
  onShop: (offers, cores, buy, close) => menus.shop(offers, cores, buy, close),
  onAltar: (pacts, pick) => menus.altar(pacts, pick),
  onTerminal: (title, text, isNew, close, header) => menus.terminal(title, text, isNew, close, header),
  onReward: (opts, pick) => menus.reward(opts, pick),
  onHub: (station, close) => menus.hubPanel(station, close),
  onHubReport: (report, close) => menus.hubReport(report, close),
  onHubQuit: () => menus.title(),
  onHubEnter: () => menus.hide(),
});
menus = new Menus(game);
applyHudColor(meta);
menus.title();

// Bouton son
const muteBtn = document.getElementById('mute')!;
const refreshMute = () => {
  muteBtn.textContent = meta.settings.muted ? '🔇' : '🔊';
};
refreshMute();
muteBtn.addEventListener('click', e => {
  e.stopPropagation();
  audio.unlock();
  meta.settings.muted = !meta.settings.muted;
  audio.setMuted(meta.settings.muted);
  saveMeta(meta);
  refreshMute();
});
document.addEventListener('mutechange', refreshMute);
window.addEventListener('keydown', e => {
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === 'TEXTAREA' || tag === 'INPUT') return;
  if (e.code === 'KeyM' && game.state !== 'playing') {
    meta.settings.muted = !meta.settings.muted;
    audio.setMuted(meta.settings.muted);
    saveMeta(meta);
    refreshMute();
  }
});

// L'audio ne démarre qu'après une interaction
const unlock = () => {
  audio.unlock();
  music.resumePending();
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

// Accès debug pour les tests automatisés (tests/bot.mjs)
Object.assign(window as object, { __game: game, __classes: CLASSES, __buyNode: buyNode, __flowField: flowField, __weapons: SECONDARY_WEAPONS, __music: music, __buildAvatar: buildAvatar, __outfit: DEFAULT_OUTFIT });
