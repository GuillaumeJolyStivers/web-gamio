import './styles.css';
import { Game } from './game/game';
import { Menus, applyHudColor } from './ui/menus';
import { loadMeta, saveMeta } from './core/save';
import { audio } from './core/audio';
import { music } from './core/music';
import { CLASSES } from './data/classes';
import { buyNode, enforceZoneRule, refundOverspent } from './core/progression';
import { feature } from './core/features';
import { zoneById } from './data/zones';
import { flowField } from './world/levelgen';
import { SECONDARY_WEAPONS } from './data/weapons';
import { buildAvatar } from './game/avatar';
import { DEFAULT_OUTFIT } from './data/outfits';
import { initTestLab } from './ui/testlab';
import { voice } from './core/voice';

voice.onDuck(on => music.voiceDuck(on));
import { tr } from './core/i18n';

const meta = loadMeta();
// nouveaux prix de l'arbre : les classes trop dépensières sont rachetées au mieux, le reste remboursé
const refunds = refundOverspent(meta);
// zones : chacune (sauf la première) exige les 25 étages de la précédente
const relocked = feature('monde') ? enforceZoneRule(meta) : [];
if (refunds.length || relocked.length) saveMeta(meta);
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
// atelier de test (« ?test ») : sauvegarde séparée et panneau F9
initTestLab(game, menus);
if (refunds.length || relocked.length) {
  // avis visible dès l'écran titre (le HUD de jeu y est masqué) ; un clic le ferme
  const lines = refunds.map(r => tr('{name} : {kept} rangs conservés, {refunded} remboursés', { name: CLASSES.find(c => c.id === r.id)?.name ?? r.id, kept: r.kept, refunded: r.refunded }));
  const el = document.createElement('div');
  el.className = 'boot-note';
  el.innerHTML = [
    refunds.length ? `<b>${tr('Arbre de compétences : nouveaux prix (2.0)')}</b><br>${lines.join('<br>')}<br>${tr('Les points remboursés sont à redépenser.')}` : '',
    relocked.length ? `<b>${tr('Zones : nouvelle règle')}</b><br>${tr("Chaque zone s'ouvre en terminant les 25 étages de la précédente.")} ${relocked.length > 1 ? tr('Refermées : {list}.', { list: relocked.map(z => zoneById(z).name).join(', ') }) : tr('Refermée : {list}.', { list: relocked.map(z => zoneById(z).name).join(', ') })}` : '',
  ].filter(Boolean).join('<br><br>');
  el.addEventListener('click', () => el.remove());
  document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 14000);
  setTimeout(() => el.remove(), 14700);
}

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
Object.assign(window as object, { __game: game, __menus: menus, __classes: CLASSES, __buyNode: buyNode, __flowField: flowField, __weapons: SECONDARY_WEAPONS, __music: music, __buildAvatar: buildAvatar, __outfit: DEFAULT_OUTFIT });
