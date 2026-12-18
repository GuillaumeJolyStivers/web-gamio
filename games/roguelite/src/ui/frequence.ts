import type { Game } from '../game/game';
import { FRAGMENTS, FREQ, PIECES, antennaMounted, fragmentCount, fragmentFound, freqFound, hasPiece } from '../game/antenne';
import { saveMeta } from '../core/save';
import { audio } from '../core/audio';
import { tr } from '../core/i18n';

// Console de l'antenne pirate (v3.1, étape 6), dans la coursive du Berceau : carnet des pièces et des
// fragments de fréquence, et cinq cadrans à régler. Clavier (← → ↑ ↓, chiffres, Entrée), tactile (boutons
// ▲ ▼ larges) et manette (navigation au focus des boutons, A pour valider) : ce sont de vrais boutons.

export interface PanelHost {
  show(html: string): void;
  bind(sel: string, fn: (el: HTMLElement) => void): void;
  setKey(fn: ((e: KeyboardEvent) => void) | null): void;
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const CSS = `<style>
.freq-dials{display:flex;gap:8px;justify-content:center;align-items:center;margin:14px 0 8px}
.freq-dials .dial{display:flex;flex-direction:column;align-items:center;gap:6px}
.freq-dials .dial b{font:700 40px/1 monospace;min-width:54px;text-align:center;padding:8px 6px;border:1px solid #2c6a5a;color:#7dffd0;background:#07140f;border-radius:6px}
.freq-dials .dial.cur b{border-color:#7dffd0;box-shadow:0 0 14px rgba(125,255,208,.55)}
.freq-dials .dial button{min-width:54px;min-height:44px;font-size:18px}
.freq-dials .dot{font:700 34px monospace;color:#7dffd0;align-self:center;padding-top:6px}
.freq-dials.bad .dial b{border-color:#ff3355;color:#ff6b80}
.freq-msg{min-height:1.4em;text-align:center;color:#b8c8d4}
.freq-msg.ok{color:#7dffd0}.freq-msg.bad{color:#ff6b80}
.freq-list{margin:6px 0;padding:0;list-style:none;font-size:14px}
.freq-list li{margin:4px 0;padding-left:20px;position:relative}
.freq-list li::before{content:'○';position:absolute;left:0;color:#8aa0ad}
.freq-list li.ok::before{content:'●';color:#7dffd0}
.freq-list li.ko{color:#9aa8b4}
</style>`;

function notebook(g: Game): string {
  const m = g.meta;
  const pieces = PIECES.map(p => hasPiece(m, p.id)
    ? `<li class="ok"><b>${esc(p.name)}</b> : ${tr('montée.')}</li>`
    : `<li class="ko"><b>${esc(p.name)}</b> : ${tr('manquante.')} <em>${esc(p.hint)}</em></li>`).join('');
  const frags = FRAGMENTS.map(f => fragmentFound(m, f)
    ? `<li class="ok">${esc(f.text)}</li>`
    : `<li class="ko">${esc(tr('Fragment {n} : introuvable pour l\'instant. Cherchez {où}.', { n: f.n, où: f.where }))}</li>`).join('');
  return `<h3>${tr('Pièces')}</h3><ul class="freq-list">${pieces}</ul>
    <h3>${tr('Fragments de fréquence ({n}/{max})', { n: fragmentCount(m), max: FRAGMENTS.length })}</h3><ul class="freq-list">${frags}</ul>`;
}

export function antennaPanel(host: PanelHost, g: Game, done: () => void) {
  const m = g.meta;
  const mounted = antennaMounted(m);
  const header = `${CSS}<p class="sub">${tr('ANTENNE PIRATE // console de Pell · coursive d\'observation')}</p>`;

  const close = () => {
    host.setKey(null);
    done();
  };

  // fréquence déjà réglée
  if (freqFound(m)) {
    host.show(`<div class="panel wide">${header}<h1>${tr('Canal ouvert')}</h1>
      <p class="log">${tr('Fréquence verrouillée : <b>{f}</b>. L\'antenne écoute le Conseil de la Charte.', { f: `${FREQ.slice(0, 3).join('')} · ${FREQ.slice(3).join('')}` })}<br>
      ${tr('« Elle est prête. Quand tu seras au fond, devant Sand, tu auras une troisième porte. Ne l\'ouvre que si tu es sûre. » — Pell')}</p>
      ${notebook(g)}
      <div class="row end"><button class="btn primary" id="b-close">${tr('Fermer')}</button></div></div>`);
    host.bind('#b-close', close);
    host.setKey(e => {
      if (e.code === 'Escape' || e.code === 'Enter') close();
    });
    return;
  }

  // pièces manquantes : carnet seul
  if (!mounted) {
    host.show(`<div class="panel wide">${header}<h1>${tr('Antenne incomplète')}</h1>
      <p class="log">${tr('Le mât est dressé, les cadrans sont débranchés : il manque des pièces.')}<br>${tr('« Pas de parabole, pas de bobine, pas de cristal : pas de voix. Reviens avec ce qu\'il manque. » — Pell')}</p>
      ${notebook(g)}
      <div class="row end"><button class="btn primary" id="b-close">${tr('Fermer')}</button></div></div>`);
    host.bind('#b-close', close);
    host.setKey(e => {
      if (e.code === 'Escape' || e.code === 'Enter') close();
    });
    return;
  }

  // l'antenne est montée : cadrans
  const vals = [0, 0, 0, 0, 0];
  let cur = 0;
  host.show(`<div class="panel wide">${header}<h1>${tr('Canal d\'alerte du Conseil de la Charte')}</h1>
    <p class="log">${tr('Cinq chiffres, dans l\'ordre. Pas de retour partiel : le Conseil répond ou il ne répond pas.')}<br>
    <em>${tr('Clavier : ← → choisir, ↑ ↓ ou chiffres pour régler, Entrée pour émettre. Tactile et manette : boutons ▲ ▼.')}</em></p>
    <div class="freq-dials" id="fd">${vals.map((_, i) => `${i === 3 ? '<span class="dot">·</span>' : ''}<div class="dial" data-c="${i}">
      <button class="btn small" data-d="${i}" data-s="1" aria-label="${tr('Chiffre {n} : augmenter', { n: i + 1 })}">▲</button>
      <b data-v="${i}">0</b>
      <button class="btn small" data-d="${i}" data-s="-1" aria-label="${tr('Chiffre {n} : diminuer', { n: i + 1 })}">▼</button></div>`).join('')}</div>
    <p class="freq-msg" id="fm">${tr('Antenne alignée. En attente d\'une fréquence.')}</p>
    ${notebook(g)}
    <div class="row end"><button class="btn primary" id="b-tx">${tr('Émettre')}</button><button class="btn" id="b-close">${tr('Fermer')}</button></div></div>`);

  const $ = (sel: string) => document.querySelector<HTMLElement>(sel);
  const msg = (t: string, cls = '') => {
    const el = $('#fm');
    if (!el) return;
    el.textContent = t;
    el.className = `freq-msg ${cls}`;
  };
  const refresh = () => {
    vals.forEach((v, i) => {
      const b = $(`[data-v="${i}"]`);
      if (b) b.textContent = String(v);
      $(`[data-c="${i}"]`)?.classList.toggle('cur', i === cur);
    });
    $('#fd')?.classList.remove('bad');
  };
  const change = (i: number, d: number) => {
    cur = i;
    vals[i] = (vals[i] + d + 10) % 10;
    audio.play('ui', 0.4);
    refresh();
    msg(tr('Antenne alignée. En attente d\'une fréquence.'));
  };
  const transmit = () => {
    if (vals.every((v, i) => v === FREQ[i])) {
      m.story.flags['antenne:freq'] = Date.now();
      saveMeta(m);
      audio.play('levelup', 0.7);
      host.setKey(null);
      host.show(`<div class="panel wide">${header}<h1>${tr('Le Conseil répond')}</h1>
        <p class="log">${tr('Un grésillement, puis une voix que le siège ne brouille pas : « Canal d\'alerte reçu. Qui parle ? »')}<br>
        ${tr('Pell, penché sur le micro, ne répond pas encore. Il coupe l\'émission avant la trace de Varn.')}<br><br>
        ${tr('« On a le canal, Réplique. Garde-le au chaud. Au fond du puits, quand Sand sera à terre, l\'antenne pourra porter ta voix. Ça te coûtera quelque chose. Pas ce que tu crois. » — Pell')}</p>
        <div class="row end"><button class="btn primary" id="b-close">${tr('Fermer')}</button></div></div>`);
      host.bind('#b-close', close);
      host.setKey(e => {
        if (e.code === 'Escape' || e.code === 'Enter') close();
      });
      return;
    }
    audio.play('shieldBreak', 0.3);
    $('#fd')?.classList.add('bad');
    msg(tr('Bruit blanc. Rien ne répond sur cette fréquence.'), 'bad');
  };

  host.bind('[data-d]', el => change(Number(el.dataset.d), Number(el.dataset.s)));
  host.bind('#b-tx', transmit);
  host.bind('#b-close', close);
  refresh();
  host.setKey(e => {
    if (e.code === 'Escape') return close();
    if (e.code === 'Enter') {
      // Entrée émet, sauf sur « Fermer » / « Émettre » (le bouton agit seul) ; sur un ▲ ▼ elle n'a pas à le réactiver
      const id = (document.activeElement as HTMLElement | null)?.id;
      if (id === 'b-close' || id === 'b-tx') return;
      e.preventDefault();
      return transmit();
    }
    if (e.code === 'ArrowLeft') cur = (cur + 4) % 5;
    else if (e.code === 'ArrowRight') cur = (cur + 1) % 5;
    else if (e.code === 'ArrowUp') { e.preventDefault(); return change(cur, 1); }
    else if (e.code === 'ArrowDown') { e.preventDefault(); return change(cur, -1); }
    else if (/^(Digit|Numpad)\d$/.test(e.code)) {
      vals[cur] = Number(e.code.slice(-1));
      cur = Math.min(4, cur + 1);
      audio.play('ui', 0.4);
    } else if (e.code === 'Backspace') cur = Math.max(0, cur - 1);
    else return;
    e.preventDefault();
    refresh();
  });
}
