// Le Vestiaire côté Iris : builds, talents, apparence, attitudes et ton. Le HTML va dans
// le même volet que pour Gaspard ; `wardrobe.ts` garde l'écran, l'aperçu et la navigation.

import {
  IRIS_ATTITUDES, IRIS_CATEGORY_LABEL, IRIS_COSMETIC_BY_ID, IRIS_HAIR_COLORS, IRIS_PANOPLIES, applyIrisPanoplie, composeIrisLook,
  irisCosmeticsOf, irisUnlocked as pieceOpen, type IrisCosmetic,
} from '../content/cosmetics-iris';
import { colorOf, conditionText, unlocked, type Category, type LookChoice, type Progress } from '../content/cosmetics';
import { IRIS_TONES, IRIS_TONE_IDS, type IrisTone } from '../content/lines-iris';
import type { SaveData } from '../core/save';
import { BARS, BUILD_NAME_MAX, progressOf } from '../game/profile';
import { IRIS_CONDITIONS, irisStats, type IrisRule } from '../game/iris';
import { irisPoints, irisResolve, irisSnapshot } from '../game/iris-shop';
import { SAUCES, sauceLevel } from '../game/sauces';
import { MASTERY_POINTS, TALENT_BY_ID, TALENT_TREES, effectText, removeTalent, talentState } from '../game/talents';
import type { IrisTalentId } from '../game/talents-iris';
import { TARGET_ROLES } from '../game/rules';
import { computeStats } from '../game/stats';
import { capItem, SLOTS, type Item } from '../game/gear';
import { fmt } from '../game/economy';
import { BAR_SKINS } from './healthbar';
import { irisIcon } from './wardrobe-iris-art';
import { LOCK } from './wardrobe-icons';

export type IrisCat = Category | 'barre';
export const IRIS_LOOK_CATS: IrisCat[] = ['panoplie', 'tenue', 'coiffe', 'arme', 'coiffure', 'accessoire', 'barre'];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Couleurs proposées sous chaque catégorie. */
const COLOR_FIELDS: Partial<Record<Category, [keyof LookChoice, string][]>> = {
  tenue: [['tenueColor', 'Couleur du manteau'], ['tablierColor', 'Couleur de la doublure']],
  coiffe: [['coiffeColor', 'Couleur de la monture']],
  accessoire: [['accColor', 'Couleur du foulard']],
  arme: [['metal', 'Métal des pistolets']],
  coiffure: [['hairColor', 'Couleur des cheveux']],
};

/** Statistiques de Gaspard, équipement porté compris. */
function gaspardStats(s: SaveData) {
  const worn = SLOTS.map((sl) => s.items.find((i) => i.id === s.equipped[sl]))
    .filter((i): i is Item => !!i)
    .map((i) => (s.grands ? capItem(i, s.runBest) : i));
  return computeStats({ levels: s.levels, worn, tree: s.tree, cap: s.runBest, grands: s.grands }).stats;
}

/** La note sur l'équipement, dite partout où il compte. */
export function gearNote(s: SaveData): string {
  const g = gaspardStats(s);
  const st = irisStats(g);
  return (
    '<p class="w-small ir-gear">Pas d’équipement propre à Iris pour l’instant : ses statistiques suivent celles de Gaspard, équipement compris ' +
    `(Attaque <b>${fmt(st.atk)}</b>, soit 75 % ; PV <b>${fmt(st.maxHp)}</b>, soit 70 %). Améliorations et Carte du chef servent aux deux.</p>`
  );
}

export class IrisWardrobe {
  cat: IrisCat = 'panoplie';
  private branch = 0;
  private compare: number | null = null;

  constructor(
    private save: () => SaveData,
    private toast: (t: string) => void,
  ) {}

  private get me() {
    return this.save().heroes.iris;
  }

  reset(): void {
    this.compare = null;
  }

  look() {
    return composeIrisLook(this.me.look);
  }

  attitude(cat: 'victoire' | 'provocation' | 'repos') {
    return IRIS_COSMETIC_BY_ID[this.me.attitudes[cat]]?.action;
  }

  fresh(progress: Progress): IrisCosmetic[] {
    const seen = new Set(this.save().seen);
    return Object.values(IRIS_COSMETIC_BY_ID).filter((c) => c.unlock.type !== 'base' && !seen.has(c.id) && pieceOpen(c, progress));
  }

  canLearn(): boolean {
    const free = irisPoints(this.save()).free;
    return free > 0 && TALENT_TREES.iris.some((b) => b.talents.some((t) => talentState(t.id, this.me.talents, free, 'iris') === 'libre'));
  }

  // --- Builds -----------------------------------------------------------------

  private ruleText(r: IrisRule): string {
    const cond = IRIS_CONDITIONS.find((c) => c.id === r.cond)?.label ?? '?';
    const a = r.act;
    const act = a.kind === 'sauce' ? `tirer la sauce ${SAUCES[a.sauce].name.toLowerCase()}` : a.kind === 'target' ? `viser ${TARGET_ROLES.find((t) => t.role === a.role)?.label ?? '?'}` : 'suivre la cible de Gaspard';
    return `Si ${cond} : ${act}`;
  }

  private text(b: { chain: readonly (keyof typeof SAUCES)[]; rules: (IrisRule | null)[]; talents: readonly IrisTalentId[] }) {
    return {
      chain: b.chain.map((id) => SAUCES[id].name).join(' → '),
      rules: b.rules.filter((r): r is IrisRule => !!r).map((r) => `<span>${this.ruleText(r)}</span>`).join('') || '<i>aucune</i>',
      talents: b.talents.map((id) => TALENT_BY_ID[id].name).join(', ') || '<i>aucun</i>',
    };
  }

  buildsHtml(armed: string): string {
    const out = ['<p class="w-hint">Un build d’Iris retient sa chaîne de sauces, ses règles et ses talents.</p>', gearNote(this.save())];
    this.me.builds.forEach((b, i) => {
      const arm = (k: string) => armed === `${k}${i}`;
      if (!b) {
        out.push(`<article class="w-build empty"><b>Emplacement ${i + 1}</b><span>Vide</span><div class="w-actions"><button type="button" class="ibtn primary" data-bsave="${i}" data-key="bsave${i}">Enregistrer</button></div></article>`);
        return;
      }
      const t = this.text(b);
      let compare = '';
      if (this.compare === i) {
        const now = this.text(irisSnapshot(this.save(), ''));
        const then = this.text(irisResolve(this.save(), b));
        const rows: [string, string, string][] = [['Chaîne', now.chain, then.chain], ['Règles', now.rules, then.rules], ['Talents', now.talents, then.talents]];
        compare = '<div class="w-compare"><table><thead><tr><th></th><th>En cours</th><th>Ce build</th></tr></thead><tbody>' +
          rows.map(([label, x, y]) => `<tr${x !== y ? ' class="diff"' : ''}><th>${label}</th><td>${x}</td><td>${y}</td></tr>`).join('') + '</tbody></table></div>';
      }
      out.push(
        `<article class="w-build"><label class="w-name"><span class="sr">Nom du build ${i + 1}</span><input type="text" maxlength="${BUILD_NAME_MAX}" value="${esc(b.name)}" data-bname="${i}" data-key="bname${i}" autocomplete="off" spellcheck="false"></label>` +
          `<p class="w-line">${t.chain}</p><p class="w-small">Talents : ${t.talents}</p>` +
          `<div class="w-actions"><button type="button" class="ibtn primary" data-bload="${i}" data-key="bload${i}">Charger</button>` +
          `<button type="button" class="ibtn" data-bcomp="${i}" data-key="bcomp${i}" aria-expanded="${this.compare === i}">Comparer</button>` +
          `<button type="button" class="ibtn${arm('save') ? ' primary' : ''}" data-bsave="${i}" data-key="bsave${i}">${arm('save') ? 'Sûr ? Écraser' : 'Enregistrer'}</button>` +
          `<button type="button" class="ibtn${arm('del') ? ' primary' : ''}" data-bdel="${i}" data-key="bdel${i}">${arm('del') ? 'Sûr ? Effacer' : 'Effacer'}</button></div>` +
          compare + '</article>',
      );
    });
    return out.join('');
  }

  /** Récupération commune (PV/s), pour les soins chiffrés des talents. */
  private regen(): number {
    return gaspardStats(this.save()).regen;
  }

  statsHtml(): string {
    const s = this.save();
    const out = [gearNote(s), '<p class="cp-title">Sauces</p><ul class="w-effects">'];
    for (const id of this.me.sauces) out.push(`<li><b>${SAUCES[id].name}</b> maîtrise ${sauceLevel(this.me.mastery, id)} · ${SAUCES[id].effect}</li>`);
    out.push('</ul>');
    if (this.me.talents.length) out.push(`<p class="cp-title">Talents</p><ul class="w-effects">${this.me.talents.map((id) => `<li><b>${TALENT_BY_ID[id].name}</b> ${effectText(TALENT_BY_ID[id], this.regen())}</li>`).join('')}</ul>`);
    return out.join('');
  }

  // --- Talents ------------------------------------------------------------------

  talentsHtml(): string {
    const p = irisPoints(this.save());
    const taken = this.me.talents;
    const branches = TALENT_TREES.iris;
    const b = branches[this.branch];
    const next = p.next ? `Maîtrise des sauces : ${p.levels} niveaux gagnés, prochain point à ${p.next}.` : `Maîtrise : les ${MASTERY_POINTS.length} points sont acquis.`;
    const out = [
      `<div class="w-points"><p><b>${p.free}</b> point${p.free > 1 ? 's' : ''} libre${p.free > 1 ? 's' : ''} <small>sur ${p.total} · ${p.fromCaids} des caïds, ${p.fromMastery} de maîtrise</small></p>` +
        `<button type="button" class="ibtn" data-reset="1" data-key="reset" aria-disabled="${!taken.length}">Tout redistribuer</button></div>`,
      `<p class="w-hint">Iris a ses propres points : un par caïd vaincu, plus ceux de ses sauces. ${next}</p>`,
      '<div class="w-branches">',
      ...branches.map((x, i) => {
        const n = x.talents.filter((t) => (taken as string[]).includes(t.id)).length;
        return `<button type="button" class="w-branch" style="--bc:${x.color}" data-branch="${i}" data-key="br${i}" aria-pressed="${this.branch === i}"><b>${x.name}</b><small>${n} / ${x.talents.length}</small></button>`;
      }),
      '</div>',
      `<p class="w-pitch" style="--bc:${b.color}">${b.pitch}</p><ol class="w-tree" style="--bc:${b.color}">`,
    ];
    for (const t of b.talents) {
      const state = talentState(t.id, taken, p.free, 'iris');
      const action =
        state === 'pris' ? '<span class="w-act">Retirer</span>' :
        state === 'libre' ? `<span class="w-act go">Apprendre (${t.cost} pt${t.cost > 1 ? 's' : ''})</span>` :
        `<span class="w-act">${state === 'cher' ? `Il faut ${t.cost} pt${t.cost > 1 ? 's' : ''}` : 'Après le précédent'}</span>`;
      out.push(
        `<li><button type="button" class="w-talent ${state}${t.major ? ' major' : ''}" data-talent="${t.id}" data-key="t-${t.id}" aria-pressed="${state === 'pris'}" aria-disabled="${state === 'cher' || state === 'bloque'}">` +
          `<span class="w-thead"><b>${t.name}</b>${t.major ? '<em>majeur</em>' : ''}</span><span class="w-effect">${effectText(t, this.regen())}</span><span class="w-quip">« ${t.quip} »</span>${action}</button></li>`,
      );
    }
    out.push('</ol>');
    return out.join('');
  }

  // --- Apparence ------------------------------------------------------------------

  private card(c: IrisCosmetic, open: boolean, on: boolean, isNew: boolean, art: string, shown: Set<string>, tint?: string): string {
    if (isNew) shown.add(c.id);
    const cond = open ? '' : conditionText(c.unlock);
    return (
      `<button type="button" class="w-card${open ? '' : ' locked'}" data-pick="${c.id}" data-key="c-${c.id}" aria-pressed="${on}" aria-disabled="${!open}" ` +
      `title="${esc(c.desc)}"${tint ? ` style="--tint:${tint}"` : ''}>${isNew ? '<i class="w-new">nouveau</i>' : ''}<span class="w-art">${art}${open ? '' : LOCK}</span>` +
      `<b>${esc(c.name)}</b>${cond ? `<small>${esc(cond)}</small>` : ''}</button>`
    );
  }

  private color(v: string | undefined): string | undefined {
    return v ? (IRIS_COSMETIC_BY_ID[v]?.color ?? colorOf(v)) : undefined;
  }

  lookHtml(progress: Progress, fresh: IrisCosmetic[], shown: Set<string>): string {
    const choice = this.me.look;
    const look = this.look();
    const isNew = new Set(fresh.map((c) => c.id));
    const chips = IRIS_LOOK_CATS.map((c) => {
      const label = c === 'barre' ? 'Barre de vie' : IRIS_CATEGORY_LABEL[c];
      const dot = c !== this.cat && fresh.some((x) => x.category === c) ? '<i class="w-dot"></i>' : '';
      return `<button type="button" class="w-chip" data-cat="${c}" data-key="cat-${c}" aria-pressed="${this.cat === c}">${label}${dot}</button>`;
    }).join('');
    const out = [`<div class="w-chips">${chips}</div>`];
    const cat = this.cat;
    if (cat === 'barre') return out.join('') + this.barsHtml(progress);
    const all = cat === 'panoplie' ? IRIS_PANOPLIES : irisCosmeticsOf(cat);
    const open = all.filter((c) => pieceOpen(c, progress)).length;
    out.push(`<p class="w-small">${open} / ${all.length} débloqués${Object.keys(choice).length ? ' <button type="button" class="ibtn w-inline" data-follow="1" data-key="follow">Tenue d’origine</button>' : ''}</p>`);
    out.push('<div class="w-grid">');
    for (const c of all) {
      if (cat === 'panoplie') {
        const pieces = c.pieces!;
        const on = Object.entries(pieces).every(([k, v]) => choice[k as keyof LookChoice] === v);
        const tint = this.color(pieces.tenueColor) ?? IRIS_COSMETIC_BY_ID[`tenue:${pieces.tenue}`]?.color;
        out.push(this.card(c, pieceOpen(c, progress), on, isNew.has(c.id), irisIcon(`tenue:${pieces.tenue}`), shown, tint));
      } else {
        const k = c.id.slice(cat.length + 1);
        const on = choice[cat as keyof LookChoice] === k || (choice[cat as keyof LookChoice] === undefined && c.unlock.type === 'base' && c === all[0]);
        const tint = cat === 'tenue' ? c.color : cat === 'accessoire' ? c.color : cat === 'arme' ? look.pistoletColor : cat === 'coiffe' ? look.monture : undefined;
        out.push(this.card(c, pieceOpen(c, progress), on, isNew.has(c.id), irisIcon(c.id), shown, tint));
      }
    }
    out.push('</div>');
    for (const [field, label] of (cat === 'panoplie' ? [] : COLOR_FIELDS[cat]) ?? []) out.push(this.colorsHtml(field, label, progress));
    const picked = cat === 'panoplie' ? undefined : IRIS_COSMETIC_BY_ID[`${cat}:${choice[cat as keyof LookChoice]}`];
    if (picked) out.push(`<p class="w-desc">« ${esc(picked.desc)} »</p>`);
    return out.join('');
  }

  private colorsHtml(field: keyof LookChoice, label: string, progress: Progress): string {
    const choice = this.me.look;
    const list: { value: string; name: string; color: string; open: boolean; cond: string }[] =
      field === 'hairColor'
        ? IRIS_HAIR_COLORS.map((h) => ({ value: h.color, name: h.name, color: h.color, open: true, cond: '' }))
        : irisCosmeticsOf(field === 'metal' ? 'metal' : 'teinte').map((c) => ({ value: c.id, name: c.name, color: c.color!, open: pieceOpen(c, progress), cond: conditionText(c.unlock) }));
    const locked = list.filter((c) => !c.open);
    return (
      `<p class="cp-title">${label}</p><div class="w-colors">` +
      `<button type="button" class="w-color auto" data-color="${field}:" data-key="col-${field}-auto" aria-pressed="${choice[field] === undefined}" title="Par défaut">Auto</button>` +
      list.map((c, i) => {
        const name = c.open ? c.name : `${c.name}, verrouillé : ${c.cond}`;
        return `<button type="button" class="w-color${c.open ? '' : ' locked'}" style="--sw:${c.color}" data-color="${field}:${c.open ? c.value : ''}" data-key="col-${field}-${i}" data-lockmsg="${c.open ? '' : esc(c.cond)}" aria-pressed="${choice[field] === c.value}" aria-label="${esc(name)}" title="${esc(name)}">${c.open ? '' : LOCK}</button>`;
      }).join('') +
      '</div>' +
      (locked.length ? `<p class="w-small">Verrouillé : ${locked.map((c) => `${esc(c.name)} (${esc(c.cond.toLowerCase())})`).join(' · ')}</p>` : '')
    );
  }

  private barsHtml(progress: Progress): string {
    const chosen = this.me.bar;
    const open = BARS.filter((b) => unlocked(b, progress)).length;
    const out = [`<p class="w-small">${open} / ${BARS.length} débloquées · les mêmes que Gaspard, avec son portrait à elle.</p>`];
    BARS.forEach((c, i) => {
      const id = BAR_SKINS[i].id;
      const can = unlocked(c, progress);
      out.push(
        `<article class="w-bar${can ? '' : ' locked'}${chosen === id ? ' on' : ''}"><div class="w-barhead"><b>${esc(c.name)}</b>` +
          `<button type="button" class="ibtn${chosen === id ? ' primary' : ''}" data-barpick="${id}" data-key="bar-${id}" aria-pressed="${chosen === id}" aria-disabled="${!can}">` +
          `${can ? (chosen === id ? 'Portée' : 'Choisir') : `${LOCK}Verrouillée`}</button></div>` +
          `<div class="w-barlive" data-bar="${id}" data-barhero="iris" aria-hidden="true"></div>` +
          `<p class="w-small">${can ? esc(c.desc) : esc(conditionText(c.unlock))}</p></article>`,
      );
    });
    return out.join('');
  }

  // --- Attitude ---------------------------------------------------------------------

  attitudeHtml(progress: Progress, fresh: IrisCosmetic[], shown: Set<string>): string {
    const chosen = this.me.attitudes;
    const isNew = new Set(fresh.map((c) => c.id));
    const out: string[] = [];
    const groups: [keyof typeof chosen, string][] = [['victoire', 'Pose de victoire, après un caïd'], ['provocation', 'Provocation, avant un caïd'], ['repos', 'Animation de repos']];
    for (const [cat, title] of groups) {
      out.push(`<p class="cp-title">${title}</p><div class="w-grid">`);
      for (const c of IRIS_ATTITUDES.filter((x) => x.category === cat)) out.push(this.card(c, pieceOpen(c, progress), chosen[cat] === c.id, isNew.has(c.id), irisIcon(c.id), shown));
      out.push('</div>');
    }
    out.push('<p class="cp-title">Ton des bulles</p><div class="w-tones">');
    for (const id of IRIS_TONE_IDS) {
      const t = IRIS_TONES[id];
      out.push(
        `<button type="button" class="w-tone" data-tone="${id}" data-key="tone-${id}" aria-pressed="${this.me.tone === id}"><span class="w-art">${irisIcon(`ton:${id}`)}</span>` +
          `<span><b>${t.name}</b><small>${t.desc}</small><small>« ${t.sample} »</small></span></button>`,
      );
    }
    out.push('</div>');
    return out.join('');
  }

  // --- Actions ----------------------------------------------------------------------

  /** Un bouton du volet ; `armed` : bouton en attente de confirmation. Renvoie le nouvel `armed`, ou `null` si rien. */
  click(d: DOMStringMap, armed: string): { armed: string; play?: IrisCosmetic['action'] } | null {
    const s = this.save();
    const me = this.me;
    const out: { armed: string; play?: IrisCosmetic['action'] } = { armed: '' };
    if (d.bsave !== undefined) {
      const i = Number(d.bsave);
      const old = me.builds[i];
      if (old && armed !== `save${i}`) out.armed = `save${i}`;
      else {
        me.builds[i] = irisSnapshot(s, old?.name ?? `Build ${i + 1}`);
        this.toast(`« ${me.builds[i]!.name} » enregistré`);
      }
    } else if (d.bload !== undefined) {
      const b = me.builds[Number(d.bload)];
      if (!b) return null;
      Object.assign(me, irisResolve(s, b));
      this.toast(`« ${b.name} » chargé`);
    } else if (d.bdel !== undefined) {
      const i = Number(d.bdel);
      if (armed !== `del${i}`) out.armed = `del${i}`;
      else {
        me.builds[i] = null;
        this.compare = null;
      }
    } else if (d.bcomp !== undefined) {
      const i = Number(d.bcomp);
      this.compare = this.compare === i ? null : i;
    } else if (d.branch !== undefined) {
      this.branch = Number(d.branch);
    } else if (d.talent) {
      const id = d.talent as IrisTalentId;
      const state = talentState(id, me.talents, irisPoints(s).free, 'iris');
      if (state === 'pris') me.talents = removeTalent<IrisTalentId>(id, me.talents, 'iris');
      else if (state === 'libre') me.talents = [...me.talents, id];
      else this.toast(state === 'cher' ? 'Pas assez de points.' : 'Il faut d’abord le talent précédent.');
    } else if (d.reset) {
      me.talents = [];
    } else if (d.follow) {
      me.look = {};
    } else if (d.barpick) {
      const c = BARS.find((b) => b.id === `barre:${d.barpick}`)!;
      if (unlocked(c, progressOf(s))) me.bar = d.barpick;
      else this.toast(conditionText(c.unlock));
    } else if (d.pick) {
      out.play = this.pick(d.pick);
    } else if (d.color !== undefined) {
      const [field, ...rest] = d.color.split(':');
      if (d.lockmsg) this.toast(d.lockmsg);
      else me.look = { ...me.look, [field]: rest.join(':') || undefined } as LookChoice;
    } else if (d.tone) {
      me.tone = d.tone as IrisTone;
    } else return null;
    return out;
  }

  private pick(id: string): IrisCosmetic['action'] {
    const me = this.me;
    const c = IRIS_COSMETIC_BY_ID[id];
    if (!c) return undefined;
    if (!pieceOpen(c, progressOf(this.save()))) {
      this.toast(conditionText(c.unlock));
      return undefined;
    }
    const category = c.category;
    if (category === 'victoire' || category === 'provocation' || category === 'repos') {
      me.attitudes = { ...me.attitudes, [category]: id };
      return c.action;
    }
    if (category === 'panoplie') me.look = applyIrisPanoplie(id, me.look);
    else me.look = { ...me.look, [category]: id.slice(category.length + 1) };
    return undefined;
  }
}
