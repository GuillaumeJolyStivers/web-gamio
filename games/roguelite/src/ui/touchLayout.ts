import type { Settings } from '../core/save';
import { tr } from '../core/i18n';

// Disposition personnalisée des boutons tactiles : position (fraction de l'écran, centre
// du bouton) et taille. Éditeur plein écran : glisser pour déplacer, − / + pour la taille.

type Layout = Settings['touchLayout'];

const IDS = ['t-fire', 't-aim', 't-ability', 't-reload', 't-jump', 't-swap', 't-grenade', 't-slide', 't-use', 't-pause', 't-map', 't-light'];
const NAMES: Record<string, string> = {
  't-fire': tr('Tir'), 't-aim': tr('Visée'), 't-ability': tr('Capacité'), 't-reload': tr('Recharge'), 't-jump': tr('Saut'), 't-swap': tr('Arme'),
  't-grenade': tr('Grenade'), 't-slide': tr('Glissade'), 't-use': tr('Utiliser'), 't-pause': tr('Pause'), 't-map': tr('Carte'), 't-light': tr('Lampe'),
};

export function applyTouchLayout(layout: Layout) {
  for (const id of IDS) {
    const el = document.getElementById(id);
    if (!el) continue;
    const l = layout[id];
    if (!l) {
      el.style.left = el.style.top = el.style.right = el.style.bottom = el.style.transform = '';
      continue;
    }
    el.style.left = `${(l.x * 100).toFixed(2)}%`;
    el.style.top = `${(l.y * 100).toFixed(2)}%`;
    el.style.right = 'auto';
    el.style.bottom = 'auto';
    el.style.transform = `translate(-50%, -50%) scale(${l.s})`;
  }
}

export function editTouchLayout(settings: Settings, done: () => void) {
  const layer = document.getElementById('touch')!;
  const screen = document.getElementById('screen')!;
  const wasHidden = layer.classList.contains('hidden');
  layer.classList.remove('hidden');
  layer.classList.add('editing');
  screen.style.visibility = 'hidden';
  const useBtn = document.getElementById('t-use');
  const useHidden = useBtn?.classList.contains('hidden');
  useBtn?.classList.remove('hidden');
  const layout: Layout = JSON.parse(JSON.stringify(settings.touchLayout ?? {}));

  const bar = document.createElement('div');
  bar.id = 'touch-editor';
  bar.innerHTML = `<p>${tr('Glissez les boutons pour les placer.')} ${tr('Sélection :')} <b id="te-sel">—</b></p>
    <div class="row"><button class="btn small" id="te-minus">${tr('Taille −')}</button><button class="btn small" id="te-plus">${tr('Taille +')}</button>
    <button class="btn small" id="te-reset">${tr('Réinitialiser')}</button><button class="btn small primary" id="te-done">${tr('Terminer')}</button></div>`;
  document.body.appendChild(bar);

  let sel: HTMLElement | null = null;
  let drag: { id: number; dx: number; dy: number } | null = null;
  const entryOf = (el: HTMLElement) => {
    if (!layout[el.id]) {
      const r = el.getBoundingClientRect();
      layout[el.id] = { x: (r.left + r.width / 2) / window.innerWidth, y: (r.top + r.height / 2) / window.innerHeight, s: 1 };
    }
    return layout[el.id];
  };
  const select = (el: HTMLElement | null) => {
    sel?.classList.remove('sel');
    sel = el;
    sel?.classList.add('sel');
    bar.querySelector('#te-sel')!.textContent = sel ? NAMES[sel.id] ?? sel.id : '—';
  };
  const onDown = (e: PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.tbtn');
    if (!el || !IDS.includes(el.id)) return;
    e.preventDefault();
    e.stopPropagation();
    select(el);
    const r = el.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2) };
    el.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || !sel || e.pointerId !== drag.id) return;
    e.preventDefault();
    const l = entryOf(sel);
    l.x = Math.min(0.98, Math.max(0.02, (e.clientX - drag.dx) / window.innerWidth));
    l.y = Math.min(0.98, Math.max(0.02, (e.clientY - drag.dy) / window.innerHeight));
    applyTouchLayout(layout);
  };
  const onUp = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) drag = null;
  };
  // capture : passe avant les gestionnaires du jeu
  layer.addEventListener('pointerdown', onDown, true);
  window.addEventListener('pointermove', onMove, true);
  window.addEventListener('pointerup', onUp, true);
  const resize = (k: number) => {
    if (!sel) return;
    const l = entryOf(sel);
    l.s = Math.min(1.8, Math.max(0.6, +(l.s + k).toFixed(2)));
    applyTouchLayout(layout);
  };
  bar.querySelector('#te-minus')!.addEventListener('click', () => resize(-0.1));
  bar.querySelector('#te-plus')!.addEventListener('click', () => resize(0.1));
  bar.querySelector('#te-reset')!.addEventListener('click', () => {
    for (const k of Object.keys(layout)) delete layout[k];
    applyTouchLayout(layout);
  });
  bar.querySelector('#te-done')!.addEventListener('click', () => {
    layer.removeEventListener('pointerdown', onDown, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onUp, true);
    select(null);
    bar.remove();
    layer.classList.remove('editing');
    if (wasHidden) layer.classList.add('hidden');
    if (useHidden) useBtn?.classList.add('hidden');
    screen.style.visibility = '';
    settings.touchLayout = layout;
    applyTouchLayout(layout);
    done();
  });
}
