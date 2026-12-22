// Carte du chef : trois branches de bonus permanents achetés en étoiles.

import { BRANCHES, NODES, canBuy, lvl, type NodeId, type Tree } from '../game/prestige';

export class StarTree {
  constructor(
    private root: HTMLElement,
    private get: () => { tree: Tree; stars: number },
    private buy: (id: NodeId) => void,
  ) {
    root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-node]');
      if (!b) return;
      const id = b.dataset.node as NodeId;
      const { tree, stars } = this.get();
      if (canBuy(tree, id, stars)) this.buy(id);
      this.render();
      this.root.querySelector<HTMLElement>(`[data-node="${id}"]`)?.focus({ preventScroll: true });
    });
  }

  render(): void {
    const { tree, stars } = this.get();
    this.root.innerHTML = BRANCHES.map((name, bi) => {
      const nodes = NODES.filter((n) => n.branch === bi)
        .map((n) => {
          const l = lvl(tree, n.id);
          const maxed = l >= n.max;
          const locked = !!n.req && lvl(tree, n.req) < 1;
          const can = canBuy(tree, n.id, stars);
          const cls = ['node', maxed ? 'maxed' : '', locked ? 'locked' : '', can ? 'can' : ''].join(' ');
          const price = maxed ? 'MAX' : locked ? 'verrouillé' : `${n.cost(l)} ★`;
          return (
            `<button type="button" class="${cls}" data-node="${n.id}" aria-disabled="${!can}" title="${n.desc}">` +
            `<span class="nhead"><b>${n.name}</b><span>${l} / ${n.max}</span></span>` +
            `<span class="neff">${n.show(l)}${maxed ? '' : ` → ${n.show(l + 1).replace(/^[^0-9]*/, '')}`}</span>` +
            `<span class="ndesc">« ${n.desc} »</span>` +
            `<span class="nprice">${price}</span></button>`
          );
        })
        .join('<span class="nlink" aria-hidden="true">│</span>');
      return `<div class="branch"><p class="cp-title">${name}</p>${nodes}</div>`;
    }).join('');
  }
}
