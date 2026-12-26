// Panneau Équipement : ce que le héros affiché (Gaspard ou Iris, ui/gear-hooks.ts) porte, l'inventaire, la comparaison avec
// l'objet porté (puissance globale), équiper, vendre.

import {
  AFFIX_LABEL, CAP_MARGIN, RARITY, SLOT_LABEL, STAT_KEYS, STAT_LABEL, affixText, armorReduction, itemStats, profileOf,
  type GearSlot, type Item, type StatKey,
} from '../game/gear';
import { fmt } from '../game/economy';
import { LOCK } from './wardrobe-icons';
import { STAT_ICON } from './gear-icons';
import { estTel } from './tel';

export interface GearHooks {
  hero: () => 'gaspard' | 'iris' | 'noe';
  slots: () => GearSlot[];
  /** Sac commun : objets rangés, capacité, partagé avec les compagnons. */
  bag: () => { used: number; size: number; shared: boolean };
  items: () => Item[];
  equipped: () => Partial<Record<GearSlot, number>>;
  /** Variation de puissance si on équipe cet objet (0.12 = +12 %). */
  delta: (it: Item) => number;
  price: (it: Item) => number;
  equip: (id: number) => void;
  sell: (id: number) => void;
  sellCommons: () => void;
  /** Objets du sac moins performants que celui porté, hors objets retenus par un build. */
  worse: () => Item[];
  sellMany: (ids: number[]) => void;
  equipBest: () => void;
  /** Objets retenus par un build (id → noms) : protégés des ventes groupées. */
  locked: () => Map<number, string[]>;
  /** Niveau atteint dans le service en cours (bride les statistiques). */
  cap: () => number;
}

const dec = (n: number, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
/** Valeur d'une statistique, signe compris. */
function statText(k: StatKey, v: number): string {
  const sign = v < 0 ? '−' : '+';
  const a = Math.abs(v);
  if (k === 'atk' || k === 'hp' || k === 'armor' || k === 'regen') {
    const n = a < 100 ? dec(a, a < 10 ? 1 : 0) : fmt(Math.round(a));
    return `${sign}${n}${k === 'regen' ? ' PV/s' : ''}`;
  }
  return `${sign}${dec(a * 100)}${k === 'crit' ? ' pts' : ' %'}`;
}

/** Noms et descriptions viennent de la sauvegarde (importable) : jamais bruts dans le HTML. */
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class GearPanel {
  private selected: number | null = null;
  private sig = '';
  /** Objet de build dont la vente attend confirmation. */
  private armed: number | null = null;
  /** Vente des moins bons : liste montrée, en attente de confirmation. */
  private bulk: Item[] | null = null;

  constructor(
    private root: HTMLElement,
    private hooks: GearHooks,
  ) {
    root.addEventListener('click', (e) => this.onClick(e));
  }

  private shown = '';

  refresh(force = false): void {
    // On a changé de héros : ni sélection ni vente en attente ne suivent.
    const hero = this.hooks.hero();
    if (hero !== this.shown) {
      this.shown = hero;
      this.selected = this.armed = this.bulk = null;
    }
    const items = this.hooks.items();
    const eq = this.hooks.equipped();
    const sig = JSON.stringify([hero, this.hooks.bag(), items.map((i) => [i.id, i.isNew]), eq, this.selected, this.armed, this.bulk?.map((i) => i.id), this.hooks.worse().map((i) => i.id), [...this.hooks.locked()], this.hooks.cap()]);
    if (!force && sig === this.sig) return;
    this.sig = sig;
    const focusKey = (document.activeElement as HTMLElement | null)?.dataset?.key;
    this.root.innerHTML = this.render(items, eq);
    if (focusKey) this.root.querySelector<HTMLElement>(`[data-key="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  /** Statistiques en grand, avec l'écart face à l'objet porté au même emplacement. */
  private statsBlock(it: Item, worn: Item | undefined): string {
    const cap = this.hooks.cap();
    const mine = itemStats(it, cap);
    const theirs = worn && worn.id !== it.id ? itemStats(worn, cap) : null;
    const rows = STAT_KEYS.filter((k) => mine[k] || theirs?.[k]).map((k) => {
      const v = mine[k] ?? 0;
      let diff = '';
      if (theirs) {
        const d = v - (theirs[k] ?? 0);
        const same = Math.abs(d) <= Math.abs(v) * 0.005;
        diff = same ? '<small class="eq-d">=</small>' : `<small class="${d > 0 ? 'up-d' : 'down-d'}">${d > 0 ? '▲' : '▼'} ${statText(k, d)}</small>`;
      }
      const extra = k === 'armor' && v ? `<i>−${dec(armorReduction(v, cap) * 100)} % au niveau ${cap}</i>` : '';
      return `<li>${STAT_ICON[k]}<span>${STAT_LABEL[k]}${extra}</span><b${v < 0 ? ' class="down-d"' : ''}>${v ? statText(k, v) : '—'}</b>${diff}</li>`;
    });
    const capped = it.ilvl > cap + CAP_MARGIN ? `<p class="icap">Bridé au niveau ${cap + CAP_MARGIN} depuis la réouverture : il retrouve sa force en avançant.</p>` : '';
    return `<p class="ihead">Statistiques${theirs ? ' <small>face à l’objet porté</small>' : ''}</p><ul class="istats">${rows.join('')}</ul>${capped}`;
  }

  private row(it: Item, equipped: boolean): string {
    const r = RARITY[it.rarity];
    const d = equipped ? 0 : this.hooks.delta(it);
    const delta = equipped
      ? '<span class="eq-tag">porté</span>'
      : d > 0.005
        ? `<span class="up-d">▲ +${(d * 100).toFixed(0)} %</span>`
        : d < -0.005
          ? `<span class="down-d">▼ ${(d * 100).toFixed(0)} %</span>`
          : '<span class="eq-d">=</span>';
    const sel = this.selected === it.id;
    const builds = this.hooks.locked().get(it.id);
    const lock = builds ? `<span class="ilock" title="Retenu par ${esc(builds.join(', '))}">${LOCK}<span class="sr">retenu par un build</span></span>` : '';
    let html =
      `<button type="button" class="item${sel ? ' selected' : ''}" data-item="${it.id}" data-key="item${it.id}" aria-expanded="${sel}" style="--rc:${r.color}">` +
      `<span class="swatch" style="background:${esc(it.color)}"></span>` +
      `<span class="iname">${it.isNew ? '<i class="new">nouveau</i> ' : ''}${lock}${esc(it.name)}</span>` +
      `<span class="imeta">${SLOT_LABEL[it.slot]} · <em>${r.name}</em> · niv. ${it.ilvl}${it.bridled ? ` (bridé au niv. ${it.bridled})` : ''}</span>` +
      `<span class="iquote">« ${profileOf(it).line} »</span>${delta}</button>`;
    if (sel) {
      html +=
        `<div class="idetail" style="--rc:${r.color}"><p class="iprofile">« ${profileOf(it).line} »</p>` +
        (builds ? `<p class="iwarn">${LOCK} Retenu par ${builds.map((n) => `« ${esc(n)} »`).join(', ')} : jamais vendu en lot.</p>` : '') +
        (it.bridled ? `<p class="iwarn">Bridé au niveau ${it.bridled} depuis la Grande Tournée : ses bonus remontent avec toi.</p>` : '') +
        this.statsBlock(it, this.hooks.items().find((x) => x.id === this.hooks.equipped()[it.slot])) +
        '<p class="ihead">Bonus</p><ul class="ibonus">' +
        it.affixes.map((a, i) => `<li${i === 0 ? ' class="main"' : ''}><span>${AFFIX_LABEL[a.k]}</span><b>${affixText(a).replace(/(\d)\.(\d)/, '$1,$2')}</b></li>`).join('') +
        `</ul><p class="idesc">${esc(it.desc)}</p><div class="iact">` +
        (equipped ? '' : `<button type="button" class="ibtn primary" data-equip="${it.id}" data-key="equip${it.id}">Équiper</button>`) +
        (equipped ? '' : `<button type="button" class="ibtn${this.armed === it.id ? ' primary' : ''}" data-sell="${it.id}" data-key="sell${it.id}">${this.armed === it.id ? 'Confirmer la vente' : 'Vendre'} <i class="coin"></i>${fmt(this.hooks.price(it))}</button>`) +
        '</div></div>';
    }
    return html;
  }

  private render(items: Item[], eq: Partial<Record<GearSlot, number>>): string {
    const out: string[] = ['<p class="cp-title">Porté</p><div class="worn">'];
    const wornIds = new Set(Object.values(eq));
    for (const slot of this.hooks.slots()) {
      const it = items.find((x) => x.id === eq[slot]);
      out.push(it ? this.row(it, true) : `<div class="item empty"><span class="iname">${SLOT_LABEL[slot]} de base</span><span class="imeta">${{ gaspard: 'Rien de spécial. Comme le menu enfant.', iris: 'Rien de spécial. Scientifiquement neutre.', noe: 'Rien. La moitié d’un équipement.' }[this.hooks.hero()]}</span></div>`);
    }
    out.push('</div>');
    const bag = items.filter((x) => !wornIds.has(x.id)).sort((a, b) => this.hooks.delta(b) - this.hooks.delta(a));
    const sac = this.hooks.bag();
    const count = sac.shared ? `${bag.length} ici · sac commun ${sac.used} / ${sac.size}` : `${bag.length} / ${sac.size}`;
    out.push(
      `<p class="cp-title">Inventaire <small>${count}</small></p>` +
        // Sur téléphone, ce bloc reste collé en bas du tiroir.
        '<div class="gfoot"><div class="iact top"><button type="button" class="ibtn" data-best="1" data-key="best">Équiper le meilleur</button>' +
        '<button type="button" class="ibtn" data-commons="1" data-key="commons">Vendre les communs</button>' +
        this.worseButton() + '</div>',
      this.worseConfirm() + '</div>',
    );
    out.push('<div class="bag">');
    out.push(bag.length ? bag.map((it) => this.row(it, false)).join('') : '<p class="cp-hint">Vide. Les caïds lâchent toujours quelque chose ; les autres, parfois.</p>');
    out.push('</div>');
    return out.join('');
  }

  private worseButton(): string {
    const n = this.hooks.worse().length;
    return `<button type="button" class="ibtn" data-worse="1" data-key="worse"${n ? '' : ' disabled'} title="Tout ce qui est moins performant que l’objet porté, sauf les objets de tes builds">Vendre les moins bons${n ? ` (${n})` : ''}</button>`;
  }

  /** Ce qui va partir, raretés comprises, avant d'accepter. */
  private worseConfirm(): string {
    const list = this.bulk;
    if (!list) return '';
    const gain = list.reduce((t, i) => t + this.hooks.price(i), 0);
    const kinds = RARITY.map((r, i) => ({ r, n: list.filter((x) => x.rarity === i).length })).filter((x) => x.n);
    const what = kinds.reverse().map(({ r, n }) => `<b style="color:${r.color}">${n} ${r.name.toLowerCase()}${n > 1 ? 's' : ''}</b>`).join(', ');
    return (
      `<div class="ibulk" role="alertdialog" aria-label="Vendre les moins bons"><p>Vendre ${list.length} objet${list.length > 1 ? 's' : ''} : ${what}.</p>` +
      `<div class="iact"><button type="button" class="ibtn primary" data-worseok="1" data-key="worseok">Vendre <i class="coin"></i>${fmt(gain)}</button>` +
      '<button type="button" class="ibtn" data-worseno="1" data-key="worseno">Garder</button></div></div>'
    );
  }

  private onClick(e: MouseEvent): void {
    const t = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!t || !this.root.contains(t)) return;
    if (t.dataset.item) {
      const id = Number(t.dataset.item);
      this.armed = null;
      this.selected = this.selected === id ? null : id;
    } else if (t.dataset.equip) {
      this.hooks.equip(Number(t.dataset.equip));
      this.selected = null;
    } else if (t.dataset.sell) {
      const id = Number(t.dataset.sell);
      // Un objet retenu par un build se vend en deux temps.
      if (this.hooks.locked().has(id) && this.armed !== id) this.armed = id;
      else {
        this.armed = null;
        this.hooks.sell(id);
        this.selected = null;
      }
    } else if (t.dataset.best) {
      this.hooks.equipBest();
    } else if (t.dataset.commons) {
      this.hooks.sellCommons();
      this.bulk = null;
    } else if (t.dataset.worse) {
      const list = this.hooks.worse();
      this.bulk = this.bulk || !list.length ? null : list;
    } else if (t.dataset.worseok) {
      if (this.bulk) this.hooks.sellMany(this.bulk.map((i) => i.id));
      this.bulk = null;
      this.selected = null;
    } else if (t.dataset.worseno) {
      this.bulk = null;
    }
    this.refresh(true);
    if (t.dataset.item && this.selected !== null) this.reveal(this.selected);
  }

  /** Téléphone : la fiche qui vient de s'ouvrir est ramenée dans le tiroir. */
  private reveal(id: number): void {
    if (!estTel()) return;
    const row = this.root.querySelector<HTMLElement>(`[data-item="${id}"]`);
    const card = row?.parentElement?.querySelector<HTMLElement>('.idetail');
    if (!row || !card) return;
    let box: HTMLElement | null = this.root;
    while (box && !/auto|scroll/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
    if (!box) return;
    const r = box.getBoundingClientRect();
    const foot = this.root.querySelector<HTMLElement>('.gfoot')?.offsetHeight ?? 0;
    const low = r.bottom - foot;
    // La fiche entière si possible, le nom de l'objet restant en vue ; à défaut, au moins ses boutons.
    const whole = Math.min(card.getBoundingClientRect().bottom - low, row.getBoundingClientRect().top - r.top - 4);
    const actions = (card.querySelector('.iact')?.getBoundingClientRect().bottom ?? 0) - low;
    const by = Math.max(whole, actions);
    if (by > 0) box.scrollTop += by;
  }
}
