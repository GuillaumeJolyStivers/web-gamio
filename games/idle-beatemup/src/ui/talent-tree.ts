// L'arbre de talents des deux héros : un grand plan qu'on parcourt (glisser, pincer,
// molette, flèches, manette), les trois branches côte à côte, leurs passerelles, et la
// fiche du talent choisi. Il prend la place qu'on lui donne (requêtes de conteneur).

import './talent-tree.css';
import {
  TALENT_TREES, activeTalents, blockedBy, effectText, ranksOf, removeTalent, spentIn, suggestTalents, talentState,
  type AnyTalentId, type Branch, type Points, type Talent, type TalentHero,
} from '../game/talents';
import { effectLine, type Effect } from '../game/talent-effects';
import { backdrop, frame, frameOf, talentIcon } from './talent-icons';

export interface TreeView {
  hero: TalentHero;
  taken: readonly AnyTalentId[];
  points: Points;
  /** Récupération (PV/s), pour les soins chiffrés. */
  regen: number;
}

export interface TreeHooks {
  get(): TreeView;
  set(taken: AnyTalentId[]): void;
  toast(text: string): void;
  blip(): void;
}

/** Une case du plan : largeur et hauteur d'une colonne et d'une rangée (px à l'échelle 1). */
const CW = 78;
const RH = 90;
/** La case touchable : le cadre, puis le nom. */
const NW = 74;
const NH = 84;
/** Centre du cadre, mesuré depuis le haut de la case (les liens y arrivent). */
const CY = 29;
const GAP = 26;
const HEAD = 40;
const BW = CW * 5;
const ROWS = 11;
const WIDTH = BW * 3 + GAP * 2;
const HEIGHT = HEAD + RH * ROWS + 6;
const MAX_ZOOM = 1.6;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const pl = (n: number, one: string) => `${n} ${one}${n > 1 ? 's' : ''}`;

type Panel = 'card' | 'points' | 'totals' | 'advice' | null;

export class TalentTree {
  readonly root = document.createElement('div');
  private view!: HTMLElement;
  private canvas!: HTMLElement;
  private sheet!: HTMLElement;
  private nodes = new Map<AnyTalentId, HTMLButtonElement>();
  private edges: { from: AnyTalentId; to: AnyTalentId; line: SVGLineElement }[] = [];
  private at = new Map<AnyTalentId, { x: number; y: number; b: number; t: Talent }>();
  private hero: TalentHero | null = null;
  private data!: TreeView;
  private selected: AnyTalentId | null = null;
  private panel: Panel = null;
  private query = '';
  private x = 0;
  private y = 0;
  private k = 1;
  private placed = false;
  private pointers = new Map<number, { x: number; y: number }>();
  private dragged = 0;

  constructor(private hooks: TreeHooks) {
    this.root.className = 'tt';
    this.root.addEventListener('click', (e) => this.onClick(e));
    this.root.addEventListener('keydown', (e) => this.onKey(e));
    new ResizeObserver(() => this.layout()).observe(this.root);
  }

  /** Prend place dans `parent` (qu'il remplit) et se met à jour. */
  mount(parent: HTMLElement): void {
    if (this.root.parentElement !== parent) {
      parent.replaceChildren(this.root);
      this.placed = false;
    }
    this.refresh();
  }

  refresh(): void {
    this.data = this.hooks.get();
    if (this.hero !== this.data.hero) this.build();
    this.paint();
    this.layout();
  }

  private get trees(): Branch[] {
    return TALENT_TREES[this.data.hero];
  }

  // --- Construction ----------------------------------------------------------

  private build(): void {
    this.hero = this.data.hero;
    this.selected = null;
    this.panel = null;
    this.query = '';
    this.placed = false;
    this.nodes.clear();
    this.at.clear();
    this.edges = [];
    this.root.dataset.hero = this.hero;
    this.root.innerHTML =
      '<div class="tt-head">' +
      '<button type="button" class="tt-points" data-tt="points" data-key="tt-points"></button>' +
      '<input type="text" class="tt-search" placeholder="Chercher" aria-label="Chercher un talent" data-key="tt-search">' +
      '<button type="button" class="tt-btn" data-tt="advice" data-key="tt-advice">Conseil</button>' +
      '<button type="button" class="tt-btn" data-tt="totals" data-key="tt-totals">Bilan</button>' +
      '<button type="button" class="tt-btn" data-tt="reset" data-key="tt-reset">Tout redistribuer</button>' +
      '</div>' +
      '<div class="tt-tabs">' +
      this.trees.map((b, i) => `<button type="button" class="tt-tab" style="--bc:${b.color}" data-tt-branch="${i}" data-key="tt-b${i}"><b>${b.name}</b><small></small></button>`).join('') +
      '</div>' +
      '<div class="tt-main"><div class="tt-view"><div class="tt-canvas"></div>' +
      '<div class="tt-zoom"><button type="button" data-tt="in" aria-label="Zoomer">+</button><button type="button" data-tt="out" aria-label="Dézoomer">−</button><button type="button" data-tt="all" aria-label="Tout voir">⤢</button></div>' +
      '</div><div class="tt-sheet" hidden></div></div>';
    this.view = this.root.querySelector('.tt-view')!;
    this.canvas = this.root.querySelector('.tt-canvas')!;
    this.sheet = this.root.querySelector('.tt-sheet')!;
    this.canvas.style.width = `${WIDTH}px`;
    this.canvas.style.height = `${HEIGHT}px`;

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', String(WIDTH));
    svg.setAttribute('height', String(HEIGHT));
    svg.innerHTML = this.trees
      .map((b, i) => `<g transform="translate(${i * (BW + GAP)} 0)" style="--bc:${b.color}"><svg class="tt-bg" width="${BW}" height="${HEIGHT}"><rect class="tt-board" width="${BW}" height="${HEIGHT}" rx="16"/><g>${backdrop(b.id, BW, HEIGHT)}</g></svg></g>`)
      .join('');
    this.canvas.append(svg);
    this.trees.forEach((b, bi) => {
      const left = bi * (BW + GAP);
      const title = document.createElement('div');
      title.className = 'tt-title';
      title.style.cssText = `left:${left + 6}px;width:${BW - 12}px;--bc:${b.color}`;
      title.innerHTML = `<b>${b.name}</b><span>${esc(b.pitch)}</span>`;
      this.canvas.append(title);
      for (const t of b.talents) {
        const x = left + t.col * CW + CW / 2;
        const y = HEAD + t.row * RH + CY + 3;
        this.at.set(t.id, { x, y, b: bi, t });
        const n = document.createElement('button');
        n.type = 'button';
        n.dataset.ttId = t.id;
        n.dataset.key = `tt-${t.id}`;
        n.style.cssText = `left:${x - NW / 2}px;top:${y - CY}px;--bc:${b.color}`;
        n.innerHTML = `<span class="tt-shape ${frameOf(t)}">${frame(t)}${talentIcon(t)}<i></i></span><span class="tt-label">${t.name}</span>`;
        n.addEventListener('focus', () => n.matches(':focus-visible') && this.select(t.id, true));
        this.canvas.append(n);
        this.nodes.set(t.id, n);
      }
    });
    for (const [to, { t }] of this.at) {
      for (const from of t.req) {
        const a = this.at.get(from)!;
        const b = this.at.get(to)!;
        const line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', String(a.x));
        line.setAttribute('y1', String(a.y));
        line.setAttribute('x2', String(b.x));
        line.setAttribute('y2', String(b.y));
        line.style.setProperty('--bc', this.trees[b.b].color);
        if (a.b !== b.b) line.classList.add('cross');
        const under = line.cloneNode() as SVGLineElement;
        under.setAttribute('class', `under${a.b !== b.b ? ' cross' : ''}`);
        svg.append(under, line);
        this.edges.push({ from, to, line });
      }
    }

    const search = this.root.querySelector<HTMLInputElement>('.tt-search')!;
    search.addEventListener('input', () => {
      this.query = plain(search.value.trim());
      this.paint();
      const hit = this.query && [...this.at.keys()].find((id) => this.matches(id));
      if (hit) this.reveal(hit, true);
    });
    this.bindPointers();
  }

  private matches(id: AnyTalentId): boolean {
    const t = this.at.get(id)!.t;
    return plain(`${t.name} ${t.effect} ${t.quip}`).includes(this.query);
  }

  // --- Affichage --------------------------------------------------------------

  /** Le plus court chemin (en talents à prendre) d'une racine jusqu'à `id`. */
  private path(id: AnyTalentId): AnyTalentId[] {
    const ranks = ranksOf(this.data.taken);
    const memo = new Map<AnyTalentId, AnyTalentId[]>();
    const go = (x: AnyTalentId, seen: Set<AnyTalentId>): AnyTalentId[] | null => {
      const known = memo.get(x);
      if (known) return known;
      const t = this.at.get(x)!.t;
      if (!t.req.length) return [x];
      let best: AnyTalentId[] | null = null;
      seen.add(x);
      for (const r of t.req) {
        if (seen.has(r)) continue;
        const p = go(r, seen);
        const cost = (l: AnyTalentId[]) => l.filter((y) => !ranks.get(y)).length;
        if (p && (!best || cost(p) < cost(best))) best = p;
      }
      seen.delete(x);
      if (!best) return null;
      const out = [...best, x];
      memo.set(x, out);
      return out;
    };
    return go(id, new Set()) ?? [id];
  }

  private paint(): void {
    const { taken, points, hero } = this.data;
    const ranks = ranksOf(taken);
    const way = this.selected ? this.path(this.selected) : [];
    for (const [id, n] of this.nodes) {
      const t = this.at.get(id)!.t;
      const rank = ranks.get(id) ?? 0;
      let state = talentState(id, taken, points.free, hero);
      if (rank) state = 'pris';
      const more = rank > 0 && talentState(id, taken, points.free, hero) === 'libre';
      n.className = `tt-node ${state}${more ? ' more' : ''}${t.major ? ' major' : ''}${t.summit ? ' summit' : ''}${rank === t.ranks ? ' full' : ''}` +
        `${id === this.selected ? ' sel' : ''}${way.includes(id) ? ' way' : ''}${this.query ? (this.matches(id) ? ' hit' : ' dim') : ''}`;
      // Rangs en points ; un talent d'un seul rang pris porte une coche.
      const pips = t.ranks > 1 ? Array.from({ length: t.ranks }, (_, i) => `<b${i < rank ? ' class="on"' : ''}></b>`).join('') : rank ? '<em>✓</em>' : '';
      const i = n.querySelector('i')!;
      if (i.innerHTML !== pips) i.innerHTML = pips;
      const word = { pris: 'pris', libre: 'disponible', cher: 'trop cher', bloque: 'bloqué', exclu: 'exclu' }[state];
      n.setAttribute('aria-label', `${t.name}, ${word}${t.ranks > 1 ? `, rang ${rank} sur ${t.ranks}` : ''}`);
      n.setAttribute('aria-pressed', String(rank > 0));
    }
    for (const e of this.edges) {
      const on = !!ranks.get(e.from) && !!ranks.get(e.to);
      const open = !!ranks.get(e.from) && !ranks.get(e.to);
      const onWay = way.indexOf(e.to) > 0 && way[way.indexOf(e.to) - 1] === e.from;
      const cls = `${e.line.classList.contains('cross') ? 'cross ' : ''}${on ? 'on' : open ? 'open' : ''}${onWay ? ' way' : ''}`;
      e.line.setAttribute('class', cls);
      (e.line.previousElementSibling as SVGElement).setAttribute('class', `under ${cls}`);
    }
    const q = this.root.querySelector<HTMLElement>('.tt-points')!;
    q.innerHTML = `<b>${points.free}</b> ${points.free > 1 ? 'points' : 'point'}<span> libre${points.free > 1 ? 's' : ''}</span> <small>sur ${points.total} · ${esc(this.nextPoint())}</small>`;
    this.trees.forEach((b, i) => {
      const small = this.root.querySelector(`[data-tt-branch="${i}"] small`)!;
      small.textContent = pl(spentIn(b, ranks), 'pt');
    });
    this.root.querySelector('[data-tt="reset"]')!.setAttribute('aria-disabled', String(!taken.length));
    this.paintSheet();
  }

  private nextPoint(): string {
    const p = this.data.points;
    if (p.next) return `prochain point : maîtrise ${p.levels}/${p.next}`;
    if (p.todo.length) return `prochain point : ${p.todo[0].label.toLowerCase()}`;
    return 'prochain point : un caïd d’une nouvelle version';
  }

  private paintSheet(): void {
    const s = this.sheet;
    s.hidden = !this.panel;
    if (!this.panel) return;
    const key = s.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.key : undefined;
    const html = this.panel === 'card' ? this.cardHtml() : this.panel === 'points' ? this.pointsHtml() : this.panel === 'totals' ? this.totalsHtml() : this.adviceHtml();
    const next = `<button type="button" class="tt-close" data-tt="close" data-key="tt-close" aria-label="Fermer la fiche">×</button>${html}`;
    if (s.dataset.sig !== next) {
      const top = s.scrollTop;
      s.dataset.sig = next;
      s.innerHTML = next;
      s.scrollTop = top;
      if (key) (s.querySelector<HTMLElement>(`[data-key="${key}"]:not([aria-disabled="true"])`) ?? this.nodes.get(this.selected!))?.focus({ preventScroll: true });
    }
  }

  private cardHtml(): string {
    const { taken, points, hero, regen } = this.data;
    const t = this.at.get(this.selected!)!.t;
    const ranks = ranksOf(taken);
    const rank = ranks.get(t.id) ?? 0;
    const name = (id: AnyTalentId) => this.at.get(id)!.t.name;
    const state = talentState(t.id, taken, points.free, hero);
    const branch = this.trees[this.at.get(t.id)!.b];
    const kind = t.summit ? 'sommet' : t.major ? 'majeur' : t.ranks > 1 ? `${t.ranks} rangs` : 'talent';
    const out = [`<p class="tt-name" style="--bc:${branch.color}"><b>${t.name}</b> <em>${kind} · ${pl(t.cost, 'point')}${t.ranks > 1 ? ' par rang' : ''}</em></p>`];
    if (t.ranks === 1) out.push(`<p>${effectText(t, regen)}</p>`);
    else {
      if (rank) out.push(`<p><small>Actuel (${rank}/${t.ranks})</small> ${effectText(t, regen, rank)}</p>`);
      if (rank < t.ranks) out.push(`<p><small>Rang ${rank + 1}</small> ${effectText(t, regen, rank + 1)}</p>`);
    }
    const need: string[] = [];
    if (t.req.length) need.push(`Demande : ${t.req.map((id) => `<span class="${ranks.get(id) ? 'ok' : ''}">${name(id)}</span>`).join(' ou ')}`);
    if (t.gate) need.push(`<span class="${spentIn(branch, ranks, t.id) >= t.gate ? 'ok' : ''}">${t.gate} points dans la branche (${spentIn(branch, ranks, t.id)})</span>`);
    if (t.excl) need.push(`Choix exclusif avec ${branch.talents.filter((o) => o.excl === t.excl && o.id !== t.id).map((o) => o.name).join(', ')}`);
    if (need.length) out.push(`<p class="tt-need">${need.join('<br>')}</p>`);
    const why = rank >= t.ranks ? 'Rang maximal' : state === 'exclu' ? 'L’autre choix est pris' : !rank && blockedBy(t, ranks, hero) ? 'Prérequis manquant' : points.free < t.cost ? `Il faut ${pl(t.cost, 'point')}` : '';
    out.push(
      '<p class="tt-acts">' +
        `<button type="button" class="tt-learn" data-tt="learn" data-key="tt-learn" aria-disabled="${!!why}">${why || `Apprendre (${pl(t.cost, 'pt')})`}</button>` +
        (rank ? '<button type="button" class="tt-btn" data-tt="forget" data-key="tt-forget">Retirer</button>' : '') +
        '</p>',
      `<p class="tt-quip">« ${t.quip} »</p>`,
    );
    return out.join('');
  }

  private pointsHtml(): string {
    const p = this.data.points;
    const iris = this.data.hero === 'iris';
    const mastery = iris ? 'Maîtrise des sauces' : this.data.hero === 'noe' ? 'Maîtrise des gestes' : 'Maîtrise des coups';
    const rows: [string, number, string][] = [
      ['Caïds différents battus', p.fromCaids, 'un point à la première victoire sur chacun'],
      ['Caïds des versions V2, V3…', p.fromVersions, 'un point par caïd en V2 et V3, un pour deux en V4 et V5, un pour quatre ensuite'],
      [mastery, p.fromMastery, p.next ? `${p.levels} niveaux gagnés, prochain point à ${p.next}` : `les ${p.masterySteps} paliers sont acquis`],
      ['Objectifs', p.fromFeats, p.todo.length ? `à venir : ${p.todo.slice(0, 4).map((x) => `${x.label.toLowerCase()} (+${x.points})`).join(', ')}` : 'tous atteints'],
    ];
    return `<p class="tt-name"><b>D’où viennent les ${p.total} points</b></p><dl>${rows.map(([a, n, note]) => `<dt>${a} <b>${n}</b></dt><dd>${note}</dd>`).join('')}</dl><p class="tt-need">Redistribuer est gratuit.</p>`;
  }

  private totalsHtml(): string {
    const { taken, hero, regen } = this.data;
    const ranks = ranksOf(taken);
    const out = ['<p class="tt-name"><b>Bilan par branche</b></p>'];
    for (const b of TALENT_TREES[hero]) {
      const mine = b.talents.filter((t) => ranks.get(t.id));
      out.push(`<p class="tt-name" style="--bc:${b.color}"><b>${b.name}</b> <em>${pl(spentIn(b, ranks), 'point')}</em></p>`);
      if (!mine.length) {
        out.push('<p class="tt-need">Rien pour l’instant.</p>');
        continue;
      }
      // Les bonus chiffrés s'additionnent ; les autres talents sont cités.
      const sums = new Map<string, Effect>();
      for (const a of activeTalents(mine.flatMap((t) => Array<AnyTalentId>(ranks.get(t.id)!).fill(t.id)))) {
        for (const e of a.fx) {
          if (e.k === 'on') continue;
          const key = e.k === 'stat' ? `s${e.s}` : `d${e.c}`;
          const old = sums.get(key) as typeof e | undefined;
          sums.set(key, { ...e, v: (old?.v ?? 0) + e.v * a.rank });
        }
      }
      const moves = mine.filter((t) => !t.fx.length || t.fx.some((e) => e.k === 'on'));
      out.push('<ul>');
      for (const e of sums.values()) out.push(`<li>${effectLine(e, 1)}</li>`);
      for (const t of moves) {
        const text = t.fx.length ? t.fx.filter((e) => e.k === 'on').map((e) => effectLine(e, ranks.get(t.id)!)).join(' ; ') : effectText(t, regen);
        out.push(`<li><b>${t.name}</b> ${text.replace(/\{(\d+)\}/g, (_, n) => String(Math.round(regen * Number(n))))}</li>`);
      }
      out.push('</ul>');
    }
    return out.join('');
  }

  private adviceHtml(): string {
    return (
      '<p class="tt-name"><b>Répartition conseillée</b></p><p class="tt-need">Redistribue tous tes points : la branche choisie d’abord, puis ses voisines.</p>' +
      this.trees
        .map((b, i) => `<button type="button" class="tt-learn" style="--bc:${b.color}" data-tt-advise="${i}" data-key="tt-a${i}">${b.name}<small>${b.pitch}</small></button>`)
        .join('')
    );
  }

  // --- Actions ------------------------------------------------------------------

  private select(id: AnyTalentId, reveal = false): void {
    this.selected = id;
    this.panel = 'card';
    this.paint();
    if (reveal) this.reveal(id);
  }

  private learn(): void {
    const { taken, points, hero } = this.data;
    const id = this.selected!;
    const state = talentState(id, taken, points.free, hero);
    if (state !== 'libre') {
      this.hooks.toast(state === 'cher' ? 'Pas assez de points.' : state === 'exclu' ? 'L’autre choix est déjà pris.' : state === 'pris' ? 'Rang maximal ou points manquants.' : 'Il manque un prérequis.');
      return;
    }
    this.commit([...taken, id]);
  }

  private commit(taken: AnyTalentId[]): void {
    this.hooks.blip();
    this.hooks.set(taken);
    this.refresh();
  }

  private onClick(e: MouseEvent): void {
    // Le Vestiaire ne doit pas traiter les clics de l'arbre.
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    // Un glissé terminé sur une case ne la choisit pas.
    if (this.dragged > 8 && this.view.contains(b)) return;
    const d = b.dataset;
    if (d.ttId) {
      // Retoucher la case choisie l'apprend.
      const id = d.ttId as AnyTalentId;
      if (id === this.selected && this.panel === 'card') this.learn();
      else this.select(id, true);
    } else if (d.ttBranch !== undefined) this.showBranch(Number(d.ttBranch));
    else if (d.ttAdvise !== undefined) {
      const branch = Number(d.ttAdvise);
      this.panel = null;
      this.commit(suggestTalents(this.data.hero, branch, this.data.points.total));
      this.showBranch(branch);
      this.hooks.toast(`Répartition « ${this.trees[branch].name} » appliquée`);
    } else if (d.tt === 'learn') this.learn();
    else if (d.tt === 'forget') this.commit(removeTalent<AnyTalentId>(this.selected!, this.data.taken, this.data.hero));
    else if (d.tt === 'reset') {
      if (!this.data.taken.length) return;
      this.commit([]);
      this.hooks.toast('Tous les points sont rendus');
    } else if (d.tt === 'close') {
      const back = this.panel === 'card' ? this.nodes.get(this.selected!) : null;
      this.panel = null;
      this.paint();
      back?.focus({ preventScroll: true });
    } else if (d.tt === 'points' || d.tt === 'totals' || d.tt === 'advice') {
      this.panel = this.panel === d.tt ? null : d.tt;
      this.paint();
    } else if (d.tt === 'in') this.zoom(1.25);
    else if (d.tt === 'out') this.zoom(0.8);
    else if (d.tt === 'all') this.zoom(0);
  }

  private onKey(e: KeyboardEvent): void {
    const id = (e.target as HTMLElement).dataset?.ttId as AnyTalentId | undefined;
    const dir = ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as const)[e.key as 'ArrowUp'];
    if (id && dir) {
      e.preventDefault();
      e.stopPropagation();
      this.go(id, dir[0], dir[1]);
    } else if (id && (e.key === '+' || e.key === '-')) this.zoom(e.key === '+' ? 1.25 : 0.8);
  }

  /** La case la plus proche dans une direction ; faux au bord du plan. */
  private go(from: AnyTalentId, dx: number, dy: number): boolean {
    const a = this.at.get(from)!;
    let best: AnyTalentId | null = null;
    let score = Infinity;
    for (const [id, b] of this.at) {
      const along = (b.x - a.x) * dx + (b.y - a.y) * dy;
      const side = Math.abs((b.x - a.x) * dy) + Math.abs((b.y - a.y) * dx);
      if (along < 8) continue;
      const s = along + side * 2.2;
      if (s < score) {
        score = s;
        best = id;
      }
    }
    if (!best) return false;
    this.nodes.get(best)!.focus({ preventScroll: true });
    this.select(best, true);
    return true;
  }

  /** Gauche / droite à la manette quand une case a le focus. */
  turn(dir: 1 | -1): boolean {
    const id = (document.activeElement as HTMLElement | null)?.dataset?.ttId as AnyTalentId | undefined;
    return !!id && this.root.contains(document.activeElement) && this.go(id, dir, 0);
  }

  // --- Plan : déplacement et zoom -------------------------------------------

  private bindPointers(): void {
    const v = this.view;
    const span = () => {
      const [a, b] = [...this.pointers.values()];
      return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const local = (e: PointerEvent | WheelEvent) => {
      const r = v.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    v.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.tt-zoom')) return;
      if (!this.pointers.size) this.dragged = 0;
      this.pointers.set(e.pointerId, local(e));
    });
    v.addEventListener('pointermove', (e) => {
      const old = this.pointers.get(e.pointerId);
      if (!old) return;
      const p = local(e);
      if (this.pointers.size === 1) {
        this.dragged += Math.abs(p.x - old.x) + Math.abs(p.y - old.y);
        if (this.dragged > 8) {
          v.setPointerCapture(e.pointerId);
          this.x += p.x - old.x;
          this.y += p.y - old.y;
        }
        this.pointers.set(e.pointerId, p);
      } else if (this.pointers.size === 2) {
        const before = span();
        this.pointers.set(e.pointerId, p);
        const after = span();
        this.dragged = 99;
        this.x += after.x - before.x;
        this.y += after.y - before.y;
        this.scaleAt(before.d ? after.d / before.d : 1, after.x, after.y);
      }
      this.move();
    });
    const up = (e: PointerEvent) => this.pointers.delete(e.pointerId);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) v.addEventListener(type, up);
    v.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const p = local(e);
        this.scaleAt(Math.exp(-e.deltaY * 0.0015), p.x, p.y);
        this.move();
      },
      { passive: false },
    );
    // Le navigateur fait défiler un conteneur vers la case qui prend le focus : on l'annule.
    v.addEventListener('scroll', () => (v.scrollTop = v.scrollLeft = 0));
  }

  /** Zoom le plus petit : le plan entier tient dans la vue. */
  private get minZoom(): number {
    return Math.min(1, this.view.clientWidth / WIDTH, this.view.clientHeight / HEIGHT);
  }

  private scaleAt(f: number, px: number, py: number): void {
    const k = Math.max(this.minZoom, Math.min(MAX_ZOOM, this.k * f));
    this.x = px - ((px - this.x) * k) / this.k;
    this.y = py - ((py - this.y) * k) / this.k;
    this.k = k;
  }

  /** `0` : tout voir. */
  private zoom(f: number): void {
    this.scaleAt(f || 0.001, this.view.clientWidth / 2, this.view.clientHeight / 2);
    this.move();
  }

  private move(): void {
    const w = this.view.clientWidth;
    const h = this.view.clientHeight;
    const clamp = (v: number, size: number, room: number) => (size <= room ? (room - size) / 2 : Math.min(12, Math.max(room - size - 12, v)));
    this.x = clamp(this.x, WIDTH * this.k, w);
    this.y = clamp(this.y, HEIGHT * this.k, h);
    // De loin, les noms s'effacent : il reste les formes, les icônes et les liens.
    this.canvas.classList.toggle('far', this.k < 0.66);
    this.canvas.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.k})`;
  }

  /**
   * Cadre une branche à une échelle où les noms se lisent, centrée sur la zone utile : la
   * première case achetable, sinon le dernier talent pris, sinon le haut.
   */
  private showBranch(i: number): void {
    const w = this.view.clientWidth;
    const h = this.view.clientHeight;
    this.k = Math.max(0.92, Math.min(1.2, w / (BW + 10)));
    this.x = w / 2 - (i * (BW + GAP) + BW / 2) * this.k;
    const ranks = ranksOf(this.data.taken);
    const mine = this.trees[i].talents;
    const open = mine.filter((t) => !ranks.get(t.id) && talentState(t.id, this.data.taken, this.data.points.free, this.data.hero) === 'libre');
    const row = open.length ? Math.min(...open.map((t) => t.row)) : Math.max(0, ...mine.filter((t) => ranks.get(t.id)).map((t) => t.row));
    // Une rangée au-dessus reste visible ; tout en haut, le titre de la branche aussi.
    this.y = row <= 2 && h >= 240 ? 2 : h * 0.45 - (HEAD + row * RH + CY) * this.k;
    this.move();
  }

  /** Amène une case dans la partie du plan que la fiche ne cache pas. */
  private reveal(id: AnyTalentId, center = false): void {
    const a = this.at.get(id)!;
    const v = this.view.getBoundingClientRect();
    const s = this.sheet.hidden ? null : this.sheet.getBoundingClientRect();
    // La fiche couvre le bas (étroit) ; à côté du plan (large), elle n'en cache rien.
    const covered = s && s.top < v.bottom && s.left < v.right - 4 ? Math.max(0, v.bottom - s.top) : 0;
    const w = v.width;
    const h = Math.max(NH * this.k + 8, v.height - covered);
    const px = this.x + a.x * this.k;
    const py = this.y + a.y * this.k;
    const mx = (NW / 2) * this.k + 4;
    const my = (NH - CY) * this.k + 4;
    if (center || px < mx || px > w - mx) this.x += w / 2 - px;
    let dy = 0;
    if (center || py < my || py > h - my) dy = h / 2 - py;
    this.y += dy;
    const free = this.y;
    this.move();
    // La fiche peut demander à remonter plus loin que le bord du plan.
    if (covered && free < this.y) {
      this.y = free;
      this.canvas.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.k})`;
    }
  }

  private layout(): void {
    if (!this.view || !this.view.clientWidth) return;
    if (!this.placed) {
      this.placed = true;
      // La branche la plus fournie.
      const ranks = ranksOf(this.data.taken);
      const spent = this.trees.map((b) => spentIn(b, ranks));
      this.showBranch(spent.indexOf(Math.max(...spent)));
    } else this.move();
  }
}

