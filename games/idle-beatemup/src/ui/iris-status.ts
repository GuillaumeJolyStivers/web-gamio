// Pastilles d'effets au-dessus des ennemis : une par sauce posée ou réaction en
// cours, avec son dessin et un anneau qui se vide. On n'écrit dans le DOM que si
// quelque chose change (position ou anneau).
//
// MODE D'EMPLOI (branchement), comme `fx.bar` puis `fx.endBars` :
//   const pills = new StatusPills($('fx'));
//   chaque image, par ennemi portant un effet :
//     const p = fx.project(sommetDeLaTete);   // { x, y } en pixels CSS
//     pills.set(e, p, [{ id: 'grasse', left: 4.2, dur: 6 }, …]);
//   pills.end();                               // retire celles qui n'ont pas été mises à jour
//   pills.clear();                             // changement de stage

import './iris.css';
import { REACTIONS, SAUCES, type ReactionId, type SauceId } from '../game/sauces';
import { reactionIcon, sauceIcon } from './iris-icons';

export interface Pill {
  id: SauceId | ReactionId;
  /** Temps restant et durée totale (s). */
  left: number;
  dur: number;
}

interface Row {
  el: HTMLElement;
  sig: string;
  used: boolean;
}

const isSauce = (id: string): id is SauceId => id in SAUCES;

export class StatusPills {
  private rows = new Map<object, Row>();

  constructor(private layer: HTMLElement) {}

  set(key: object, at: { x: number; y: number } | null, pills: Pill[]): void {
    if (!at || !pills.length) return;
    let row = this.rows.get(key);
    if (!row) {
      const el = document.createElement('div');
      el.className = 'ir-pills';
      this.layer.appendChild(el);
      this.rows.set(key, (row = { el, sig: '', used: true }));
    }
    row.used = true;
    const sig = pills.map((p) => p.id).join();
    if (sig !== row.sig) {
      row.sig = sig;
      row.el.innerHTML = pills
        .map((p) => {
          const d = isSauce(p.id) ? SAUCES[p.id] : REACTIONS[p.id];
          const label = isSauce(p.id) ? SAUCES[p.id].effectName : d.name;
          return `<i class="ir-pill${isSauce(p.id) ? '' : ' big'}" style="--sc:${d.color}" role="img" aria-label="${label}">${isSauce(p.id) ? sauceIcon(p.id) : reactionIcon(p.id)}</i>`;
        })
        .join('');
    }
    pills.forEach((p, i) => {
      const el = row.el.children[i] as HTMLElement;
      const k = Math.round(Math.max(0, Math.min(1, p.left / (p.dur || 1))) * 24) / 24;
      el.style.setProperty('--k', `${k}turn`);
      el.classList.toggle('ending', p.left < 1);
    });
    row.el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
  }

  end(): void {
    for (const [key, row] of this.rows) {
      if (!row.used) {
        row.el.remove();
        this.rows.delete(key);
      } else row.used = false;
    }
  }

  clear(): void {
    for (const row of this.rows.values()) row.el.remove();
    this.rows.clear();
  }
}
