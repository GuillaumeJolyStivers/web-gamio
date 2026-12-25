// Le Vestiaire côté Noé : ses capacités, ses statistiques, sa garde-robe
// (content/cosmetics-noe.ts) et ses attitudes. L'éditeur de gestes attend le choix de
// l'utilisateur. `wardrobe.ts` garde l'écran, l'aperçu, l'équipement et les talents.

import {
  NOE_ATTITUDES, NOE_CATEGORY_LABEL, NOE_COSMETIC_BY_ID, NOE_COSMETICS, NOE_PANOPLIES, applyNoePanoplie, noeCosmeticsOf, noeUnlocked,
  type NoeCosmetic,
} from '../content/cosmetics-noe';
import { conditionText, unlocked, type Category, type LookChoice, type Progress } from '../content/cosmetics';
import type { SaveData } from '../core/save';
import { BARS, progressOf } from '../game/profile';
import { computeStats } from '../game/stats';
import { capItem, SLOTS } from '../game/gear';
import { noeGearMods, noeLook } from '../game/noe-gear';
import { applyNoeTalents } from '../game/talents-noe-acts';
import { APPUIS, NOE, PARE } from '../game/noe-contrat';
import { NOE_CAPS, type NoeCap } from '../game/noe';
import { GESTE_NOE } from '../game/gestes';
import { TALENT_BY_ID, effectText, ranksOf, type AnyTalentId } from '../game/talents';
import { masteryOf } from '../game/mastery';
import { fmt } from '../game/economy';
import type { NoeScene } from '../render/noe-scenes';
import { NOE_TONES, NOE_TONE_IDS, noeTone } from '../content/lines-noe';
import { BAR_SKINS } from './healthbar';
import { LOCK } from './wardrobe-icons';

export type NoeCat = Category | 'barre';
export const NOE_LOOK_CATS: NoeCat[] = ['panoplie', 'tenue', 'coiffe', 'tablier', 'accessoire', 'coiffure', 'arme', 'metal', 'barre'];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const COLOR_FIELD: Partial<Record<NoeCat, [keyof LookChoice, string]>> = { tenue: ['tenueColor', 'Couleur de la veste'], accessoire: ['accColor', 'Couleur du harnais'] };
const COLORS = ['#2f5fc4', '#1f7a5a', '#a8261a', '#6b3f9a', '#33323a', '#e6dcc0', '#c97a2b', '#4f8a4a'];

const CAP_TEXT: Record<NoeCap, string> = {
  derriere: 'Saute sur la cible de sa consigne ; le geste suivant est critique, 1 appui rendu.',
  coupeFile: 'Traverse toute la ligne : un coup et 3 crans de Paré à chacun.',
  chaud: 'Pendant 6 s, le Paré se pose deux fois plus vite.',
  plats: '3 appuis rendus, puis 4 s où chaque esquive riposte.',
  ultime: 'Les neuf lames : 40 petits coups répartis, chaque cible monte au Paré maximal.',
};

const dec = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

// --- Vignettes ----------------------------------------------------------------
const INK = '#1d1410';
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
function art(category: string, color: string): string {
  const body: Record<string, string> = {
    coiffure: shape('M32 8a9 9 0 0 1 8 13q10 4 10 20v6H14v-6q0-16 10-20a9 9 0 0 1 8-13z', '#241b26') + shape('M24 19h16v5H24z', '#fbf5ea'),
    coiffe: shape('M14 40q0-22 18-22t18 22l-2 6H16z', color) + shape('M14 40h36v7H14z', color),
    tenue: shape('M8 58q0-28 14-38l6-4 4 4 4-4 6 4q14 10 14 38z', color) + shape('M22 17l10 9 10-9-4 17h-12z', '#e6dcc0'),
    tablier: shape('M24 8h16l2 14 8 8-4 4-3-2v26H21V32l-3 2-4-4 8-8z', color),
    accessoire: shape('M14 8l8-2 24 46-8 6z', color) + shape('M50 8l-8-2-24 46 8 6z', color) + shape('M22 28h20v12H22z', color),
    arme: shape('M8 44l26-26 8 8-26 26z', color) + shape('M36 16l18-10q2 12-8 20z', '#dfe6ec'),
    metal: shape('M8 50L44 8q12 14 2 30L16 54z', color) + `<path d="M22 44q6-12 10-6t10-14" fill="none" stroke="#fff" stroke-width="2"/>`,
    victoire: shape('M32 6l8 16 18 3-13 13 3 18-16-9-16 9 3-18L6 25l18-3z', '#f0c648'),
    repos: shape('M14 14h36q4 0 4 4v20q0 4-4 4H30l-12 12v-12h-4q-4 0-4-4V18q0-4 4-4z', '#fbf5ea'),
  };
  return `<svg viewBox="0 0 64 64" aria-hidden="true">${body[category] ?? body.tenue}</svg>`;
}

export class NoeWardrobe {
  cat: NoeCat = 'panoplie';

  constructor(
    private save: () => SaveData,
    private toast: (t: string) => void,
  ) {}

  private get me() {
    return this.save().heroes.noe;
  }

  look() {
    return noeLook(this.save());
  }

  attitude(cat: 'victoire' | 'repos'): NoeScene | undefined {
    const id = this.me.attitudes[cat] ?? NOE_ATTITUDES.find((c) => c.category === cat)!.id;
    return NOE_COSMETIC_BY_ID[id]?.action;
  }

  fresh(progress: Progress): NoeCosmetic[] {
    const seen = new Set(this.save().seen);
    return NOE_COSMETICS.filter((c) => c.unlock.type !== 'base' && !seen.has(c.id) && noeUnlocked(c, progress));
  }

  /** Ses réglages de combat : équipement, améliorations et talents. */
  private mods() {
    return applyNoeTalents(noeGearMods(this.save()), this.me.talents);
  }

  private gaspard() {
    const s = this.save();
    const worn = SLOTS.map((sl) => s.items.find((i) => i.id === s.equipped[sl])).filter((i) => !!i).map((i) => (s.grands ? capItem(i!, s.runBest) : i!));
    return computeStats({ levels: s.levels, worn, tree: s.tree, cap: s.runBest, grands: s.grands }).stats;
  }

  abilitiesHtml(auto: boolean): string {
    const known = this.me.gestes.length;
    const m = this.mods();
    return [
      `<button type="button" class="w-toggle" data-auto="1" data-key="auto" aria-pressed="${auto}">Lancement automatique (toute la brigade) : <b>${auto ? 'oui' : 'non'}</b></button>`,
      ...(Object.keys(NOE_CAPS) as NoeCap[]).map((id) => {
        const c = NOE_CAPS[id];
        const open = known >= c.gestes;
        return `<article class="w-row${open ? '' : ' locked'}"><b>${open ? '' : LOCK}${c.name}</b><span class="w-small">${open ? `Recharge ${Math.round(c.cd * m.capCd)} s` : `${c.gestes} gestes connus`}</span><p>${CAP_TEXT[id]}</p></article>`;
      }),
    ].join('');
  }

  statsHtml(): string {
    const g = this.gaspard();
    const m = this.mods();
    const hp = (g.maxHp * NOE.hpMul + m.hpAdd) * m.hpMul;
    const rows: [string, string, string][] = [
      ['PV', fmt(Math.round(hp)), `la moitié de Gaspard, puis harnais et talents`],
      ['Attaque, au moins', fmt(Math.round((g.atk * NOE.atkMul + m.atkAdd) * m.atkMul)), 'en combat, sa frappe suit aussi les dégâts de Gaspard et d’Iris'],
      ['Critique', `${Math.round(Math.min(0.75, g.crit + m.crit) * 100)} %`, `dégâts ×${dec(g.critMul + m.critMul)}`],
      ['Appuis', String(Math.min(APPUIS.ceil, m.appuis)), `un de retour toutes les ${dec(Math.max(APPUIS.floor, m.recharge * m.appui))} s`],
      ['Riposte', `${m.riposteHits} coups`, `dégâts ×${dec(m.riposte)}`],
      ['Paré', `${m.pareMax} crans au plus`, `un cran tous les ${m.pareEvery} coups ; plafonds +${Math.round(PARE.cap * 100)} % (caïd +${Math.round(PARE.capBoss * 100)} %)`],
      ['Cadence', `${m.cadenceMax} crans au plus`, `+${dec(m.cadenceBonus * 100)} % de dégâts par cran`],
    ];
    const out = ['<dl class="w-stats">', ...rows.map(([a, v, o]) => `<div><dt>${a}</dt><dd>${v}</dd><dd class="w-origin">${o}</dd></div>`), '</dl>', '<p class="cp-title">Gestes connus</p><ul class="w-effects">'];
    for (const id of this.me.gestes) out.push(`<li><b>${GESTE_NOE[id]?.name ?? id}</b> maîtrise ${masteryOf(this.me.mastery[id] ?? 0).level}</li>`);
    out.push('</ul>');
    if (this.me.talents.length) {
      const regen = g.regen;
      out.push(`<p class="cp-title">Talents</p><ul class="w-effects">${[...ranksOf(this.me.talents as AnyTalentId[])].map(([id, n]) => `<li><b>${TALENT_BY_ID[id].name}</b> ${effectText(TALENT_BY_ID[id], regen, n)}</li>`).join('')}</ul>`);
    }
    return out.join('');
  }

  private card(c: NoeCosmetic, open: boolean, on: boolean, isNew: boolean, tint: string, shown: Set<string>): string {
    if (isNew) shown.add(c.id);
    const cond = open ? '' : conditionText(c.unlock);
    return (
      `<button type="button" class="w-card${open ? '' : ' locked'}" data-pick="${c.id}" data-key="c-${c.id}" aria-pressed="${on}" aria-disabled="${!open}" title="${esc(c.desc)}">` +
      `${isNew ? '<i class="w-new">nouveau</i>' : ''}<span class="w-art">${art(c.category, tint)}${open ? '' : LOCK}</span><b>${esc(c.name)}</b>${cond ? `<small>${esc(cond)}</small>` : ''}</button>`
    );
  }

  lookHtml(progress: Progress, fresh: NoeCosmetic[], shown: Set<string>): string {
    const choice = this.me.look as LookChoice;
    const isNew = new Set(fresh.map((c) => c.id));
    const chips = NOE_LOOK_CATS.map((c) => {
      const label = c === 'barre' ? 'Barre de vie' : NOE_CATEGORY_LABEL[c];
      const dot = c !== this.cat && fresh.some((x) => x.category === c) ? '<i class="w-dot"></i>' : '';
      return `<button type="button" class="w-chip" data-cat="${c}" data-key="cat-${c}" aria-pressed="${this.cat === c}">${label}${dot}</button>`;
    }).join('');
    const out = [`<div class="w-chips">${chips}</div>`];
    const cat = this.cat;
    if (cat === 'barre') return out.join('') + this.barsHtml(progress);
    const all = cat === 'panoplie' ? NOE_PANOPLIES : noeCosmeticsOf(cat);
    const open = all.filter((c) => noeUnlocked(c, progress)).length;
    out.push(`<p class="w-small">${open} / ${all.length} débloqués${Object.keys(choice).length ? ' <button type="button" class="ibtn w-inline" data-follow="1" data-key="follow">Suivre son équipement</button>' : ''}</p><div class="w-grid">`);
    for (const c of all) {
      // Le métal est rangé avec son préfixe ; les autres pièces sans.
      const k = cat === 'metal' ? c.id : c.id.slice(cat.length + 1);
      const on = cat === 'panoplie'
        ? Object.entries(c.pieces!).every(([f, v]) => choice[f as keyof LookChoice] === v)
        : choice[cat as keyof LookChoice] === k || (choice[cat as keyof LookChoice] === undefined && c === all[0]);
      const tint = c.color ?? NOE_COSMETIC_BY_ID[`tenue:${c.pieces?.tenue}`]?.color ?? '#2f5fc4';
      out.push(this.card(c, noeUnlocked(c, progress), on, isNew.has(c.id), tint, shown));
    }
    out.push('</div>');
    const field = COLOR_FIELD[cat];
    if (field) {
      out.push(`<p class="cp-title">${field[1]}</p><div class="w-colors"><button type="button" class="w-color auto" data-color="${field[0]}:" data-key="col-auto" aria-pressed="${choice[field[0]] === undefined}" title="Par défaut">Auto</button>` +
        COLORS.map((c, i) => `<button type="button" class="w-color" style="--sw:${c}" data-color="${field[0]}:${c}" data-key="col-${i}" aria-pressed="${choice[field[0]] === c}" aria-label="${c}"></button>`).join('') + '</div>');
    }
    return out.join('');
  }

  private barsHtml(progress: Progress): string {
    const chosen = this.me.bar;
    return BARS.map((c, i) => {
      const id = BAR_SKINS[i].id;
      const can = unlocked(c, progress);
      return (
        `<article class="w-bar${can ? '' : ' locked'}${chosen === id ? ' on' : ''}"><div class="w-barhead"><b>${esc(c.name)}</b>` +
        `<button type="button" class="ibtn${chosen === id ? ' primary' : ''}" data-barpick="${id}" data-key="bar-${id}" aria-pressed="${chosen === id}" aria-disabled="${!can}">${can ? (chosen === id ? 'Portée' : 'Choisir') : `${LOCK}Verrouillée`}</button></div>` +
        `<div class="w-barlive" data-bar="${id}" data-barhero="noe" aria-hidden="true"></div><p class="w-small">${can ? esc(c.desc) : esc(conditionText(c.unlock))}</p></article>`
      );
    }).join('');
  }

  attitudeHtml(progress: Progress, fresh: NoeCosmetic[], shown: Set<string>): string {
    const isNew = new Set(fresh.map((c) => c.id));
    const out: string[] = [];
    for (const [cat, title] of [['victoire', 'Pose de victoire, après un caïd'], ['repos', 'Animation de repos']] as const) {
      const list = NOE_ATTITUDES.filter((x) => x.category === cat);
      const chosen = this.me.attitudes[cat] ?? list[0].id;
      out.push(`<p class="cp-title">${title}</p><div class="w-grid">${list.map((c) => this.card(c, noeUnlocked(c, progress), chosen === c.id, isNew.has(c.id), '', shown)).join('')}</div>`);
    }
    out.push('<p class="cp-title">Ton des bulles</p><div class="w-tones">');
    for (const id of NOE_TONE_IDS) {
      const t = NOE_TONES[id];
      out.push(
        `<button type="button" class="w-tone" data-tone="${id}" data-key="tone-${id}" aria-pressed="${noeTone(this.me.tone) === id}"><span class="w-art">${art('repos', '')}</span>` +
          `<span><b>${t.name}</b><small>${t.desc}</small><small>« ${t.sample} »</small></span></button>`,
      );
    }
    out.push('</div>');
    return out.join('');
  }

  /** Un bouton de son volet. `null` : rien à faire ; `play` : geste à montrer. */
  click(d: DOMStringMap): { play?: NoeScene } | null {
    const me = this.me;
    const progress = progressOf(this.save());
    if (d.tone) me.tone = d.tone;
    else if (d.follow) me.look = {};
    else if (d.barpick) {
      const c = BARS.find((b) => b.id === `barre:${d.barpick}`)!;
      if (unlocked(c, progress)) me.bar = d.barpick;
      else this.toast(conditionText(c.unlock));
    } else if (d.pick) {
      const c = NOE_COSMETIC_BY_ID[d.pick];
      if (!c) return null;
      if (!noeUnlocked(c, progress)) {
        this.toast(conditionText(c.unlock));
        return {};
      }
      if (c.category === 'victoire' || c.category === 'repos') {
        me.attitudes = { ...me.attitudes, [c.category]: c.id };
        return { play: c.action };
      }
      if (c.category === 'panoplie') me.look = applyNoePanoplie(c.id, me.look as LookChoice) as Record<string, string>;
      else me.look = { ...me.look, [c.category]: c.category === 'metal' ? c.id : c.id.slice(c.category.length + 1) };
    } else if (d.color !== undefined) {
      const [field, ...rest] = d.color.split(':');
      const next = { ...me.look };
      if (rest.join(':')) next[field] = rest.join(':');
      else delete next[field];
      me.look = next;
    } else return null;
    return {};
  }
}
