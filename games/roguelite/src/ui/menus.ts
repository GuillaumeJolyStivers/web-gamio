import type { Game, EndReport } from '../game/game';
import { CLASSES, classById, xpForLevel, SPEC_LEVEL, MAX_CLASS_LEVEL, POINTS_PER_LEVEL, type ClassId } from '../data/classes';
import { unlockText, visibleZones, zoneById, zoneVisible, type ZoneId } from '../data/zones';
import { ARTIFACTS, ARTIFACT_MAX_LEVEL, ARTIFACT_SETS, artifactUpgradeCost } from '../data/artifacts';
import { ARTIFACT_LORE, BESTIARY, PELL_NOTES } from '../data/codex';
import { BOSSES } from '../data/bosses';
import { ACHIEVEMENTS, COSMETICS, cosmeticUnlocked } from '../data/achievements';
import type { EnemyKind } from '../world/levelgen';
import { RARITY_COLORS, RARITY_NAMES, implantById, type ImplantDef } from '../data/implants';
import { LOGS, type PactDef, type ShopOffer } from '../data/run-events';
import { weaponById } from '../data/weapons';
import { availablePoints, buyNode, computeStats, extractionBonus, formatTime, nodeState, resetTree } from '../core/progression';
import { loadRun, resetAll, saveMeta, clearRun, exportSave, importSave, ACTION_LABELS, DEFAULT_KEYS, DEFAULT_GFX, DEFAULT_PAD, PAD_LABELS, type Action, type PadAction } from '../core/save';
import { padButtonName } from '../core/gamepad';
import { applyTouchLayout, editTouchLayout } from './touchLayout';
import { audio } from '../core/audio';
import { keyName } from './keys';
import { music, CALM_TRACKS, COMBAT_TRACKS, trackLabel } from '../core/music';
import { TITAN_LORE, titanKey } from '../data/titan';
import { OUTFIT_COLORS, OUTFIT_PIECES, SLOTS, DEFAULT_OUTFIT, pieceState, type Slot } from '../data/outfits';
import { WardrobePreview } from './wardrobe';
import type { Stats } from '../core/stats';
import { feature, GAME_VERSION } from '../core/features';
import { BRANCHES, RESEARCH, buyResearch, dueSeance, laboOpen, researchCount, researchState, type Research } from '../data/labo';
import { CHARACTERS, CHRONOLOGY, PLACES, entryOpen, type ChronicleEntry } from '../data/chronicle';
import { echoesOf } from '../data/echoes';
import { SCENES } from '../data/scenes';
import { GLYPH_CHARS, GLYPH_SENTENCES } from '../data/inscriptions';
import type { HubStationId } from '../game/berceau';
import { antennaPanel } from './frequence';
import { MOD_PARTS, SLOT_NAMES, STD, applyFit, emptyArmory, nativeScope, partById, partsFor, slotsFor, type ModFx, type ModSlot, type WeaponKey } from '../data/weaponMods';
import type { WeaponDef } from '../data/classes';
import { ArmoryPreview } from './armoryPreview';

const screen = document.getElementById('screen')!;

type HangarTab = 'arbre' | 'armurerie' | 'artefacts' | 'codex' | 'succes' | 'classement';

function esc(s: string) {
  return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

/** v3.0 : note de Pell dans une fiche du codex (indice de la fin « Le bien commun »). Pell ne les ajoute qu'après la séance 3 du labo. */
const pellNote = (meta: { story: { scenes: string[] } }, key: string) => (feature('v3') && meta.story.scenes.includes('labo:seance3') && PELL_NOTES[key] ? `<p class="pell-note">${esc(PELL_NOTES[key])}</p>` : '');
const codexTotal = () => visibleZones().reduce((n, z) => n + 4 + z.extra.length, 0) + BOSSES.filter(b => zoneVisible(b.zone)).length;
function codexCount(meta: { codex: Record<string, number> }) {
  const keys = new Set([...visibleZones().flatMap(z => ['rusher', 'gunner', 'flyer', 'heavy', ...z.extra].map(k => `${z.id}:${k}`)), ...BOSSES.filter(b => zoneVisible(b.zone)).map(b => `boss:${b.id}`)]);
  return Object.keys(meta.codex).filter(k => keys.has(k)).length;
}

export class Menus {
  private selClass: ClassId = 'sentinelle';
  private selZone: ZoneId = 'station';
  private hangarTab: HangarTab = 'arbre';
  /** Onglets proposés par l'écran du hangar (le Berceau répartit ces onglets entre ses postes). */
  private hangarTabs: HangarTab[] = ['arbre', 'armurerie', 'artefacts', 'succes', 'codex'];
  /** Armurerie (v3.1) : arme affichée, angle de l'aperçu conservé d'un écran à l'autre. */
  private armKey: WeaponKey | null = null;
  private armYaw: number | null = null;
  private boardZone: ZoneId | 'tous' = 'tous';
  /** Dernier rapport de run (console de la cuve). */
  private lastReport: EndReport | null = null;
  private report: EndReport | null = null;
  private selNode: string | null = null;
  private capturing: Action | null = null;
  private onKey: ((e: KeyboardEvent) => void) | null = null;

  constructor(private game: Game) {
    window.addEventListener('keydown', e => this.onKey?.(e));
  }

  /** Nettoyage de l'écran précédent (aperçu 3D du vestiaire). */
  private cleanup: (() => void) | null = null;

  private show(html: string, cls = '') {
    this.cleanup?.();
    this.cleanup = null;
    screen.className = `on ${cls}`;
    screen.innerHTML = html;
    screen.scrollTop = 0;
    screen.querySelectorAll('button').forEach(b => b.addEventListener('click', () => audio.play('ui')));
  }

  hide() {
    this.cleanup?.();
    this.cleanup = null;
    screen.className = '';
    screen.innerHTML = '';
    this.onKey = null;
  }

  private bind(sel: string, fn: (el: HTMLElement) => void) {
    screen.querySelectorAll<HTMLElement>(sel).forEach(el => el.addEventListener('click', () => fn(el)));
  }

  // ---------- Titre
  title() {
    this.game.showMenuScene(true);
    music.start('menu');
    if (feature('hub')) return this.hubTitle();
    const run = loadRun();
    const meta = this.game.meta;
    const cont = run
      ? `<button class="btn primary" id="b-continue">Reprendre la run<small>${esc(classById(run.classId).name)} — ${esc(zoneById(run.zone).name)}, étage ${run.floor}</small></button>`
      : '';
    this.show(`
      <div class="title-wrap">
        <div class="logo"><span>NÉANT</span><em>//</em><span>PROTOCOLE</span></div>
        <p class="tagline">FPS roguelite — chaque mort vous rend plus fort.</p>
        <div class="menu-col">
          ${cont}
          <button class="btn ${run ? '' : 'primary'}" id="b-new">Nouvelle run</button>
          <button class="btn" id="b-coop">Coopération<small>2 à 4 joueurs, hébergée par un joueur</small></button>
          <button class="btn" id="b-hangar">Hangar — compétences et artefacts</button>
          <button class="btn" id="b-wardrobe">Vestiaire<small>Tenues et équipements de l'opérateur</small></button>
          <button class="btn" id="b-board">Classement</button>
          <button class="btn" id="b-options">Options</button>
          <a class="btn ghost" href="../../">← Jeux</a>
        </div>
        <div class="title-stats">
          <span>Meilleur score <b>${meta.bestScore}</b></span>
          <span>Noyaux <b class="core">${meta.cores}</b></span>
          <span>Runs <b>${meta.runs}</b></span>
        </div>
        <p class="controls-hint">ZQSD/WASD · Souris · Clic : tir · Clic droit : visée · R : recharger · E : capacité · Maj : sprint · Espace : saut · Tab : carte · L : lampe · Échap : pause</p>
      </div>`, 'title');
    this.bind('#b-continue', () => {
      if (!run) return;
      audio.unlock();
      this.hide();
      this.game.showMenuScene(false);
      this.game.continueRun(run);
    });
    this.bind('#b-new', () => {
      if (run && !confirm('Une run est en cours. La remplacer ? (elle sera perdue sans XP)')) return;
      if (run) clearRun();
      this.prep();
    });
    this.bind('#b-hangar', () => this.hangar());
    this.bind('#b-wardrobe', () => this.wardrobe(() => this.title()));
    this.bind('#b-coop', () => (this.game.coop.role === 'host' ? this.coopHost() : this.game.coop.role === 'guest' ? this.coopJoin() : this.coopMenu()));
    this.bind('#b-options', () => this.options(() => this.title()));
    this.bind('#b-board', () => this.board());
    this.onKey = null;
  }

  // ---------- Préparation : classe + zone
  prep(hub: (() => void) | null = null) {
    const meta = this.game.meta;
    if (hub) this.report = null;
    if (!meta.unlocked.includes(this.selZone)) this.selZone = 'station';
    const classCards = CLASSES.map(c => {
      const prog = meta.classes[c.id];
      const spec = prog.spec !== -1 ? c.specs[prog.spec].name : prog.level >= SPEC_LEVEL ? 'Spécialisation à choisir' : `Spécialisation au niv. ${SPEC_LEVEL}`;
      const pts = availablePoints(meta, c.id);
      return `<button class="card class-card ${this.selClass === c.id ? 'sel' : ''}" data-class="${c.id}" style="--c:${c.color}">
        <div class="card-head"><b>${c.name}</b><span class="lvl">Niv. ${prog.level}</span></div>
        <small class="role">${c.role}</small>
        <p>${esc(c.lore)}</p>
        <ul><li>⌁ ${esc(c.weapon.name)}</li><li>✦ ${esc(c.ability.name)}</li><li>◈ ${esc(spec)}</li></ul>
        ${pts > 0 ? `<span class="badge">${pts} point${pts > 1 ? 's' : ''} à dépenser</span>` : ''}
      </button>`;
    }).join('');
    const zoneCards = visibleZones().map(z => {
      const ok = meta.unlocked.includes(z.id);
      return `<button class="card zone-card ${this.selZone === z.id ? 'sel' : ''} ${ok ? '' : 'locked'}" data-zone="${z.id}" ${ok ? '' : 'disabled'} style="--c:${z.neon}">
        <div class="card-head"><b>${z.name}</b><span class="lvl">×${z.xpMult} XP</span></div>
        <small class="role">${z.subtitle}</small>
        <p>${ok ? esc(z.lore) : '🔒 ' + esc(unlockText(z))}</p>
        ${ok ? `<small>Record : étage ${meta.best[z.id] ?? 0}</small>` : ''}
      </button>`;
    }).join('');
    const st = computeStats(meta, this.selClass);
    this.show(`
      <div class="panel wide">
        ${this.report ? this.reportHtml(this.report) : ''}
        <h1>${hub ? 'Table tactique — déploiement' : 'Préparer le déploiement'}</h1>
        ${hub ? '<p class="sub">Superviseure Varn : « Choisissez. Le Berceau ne paie pas les hésitations. »</p>' : ''}
        <h3>Opérateur</h3>
        <div class="cards">${classCards}</div>
        <div class="prep-op">
          <canvas id="p-preview" aria-label="Aperçu de l'opérateur"></canvas>
          <div>${this.loadoutHtml()}
          <div class="statline">${statSummary(st)}</div>
          <p class="hint">Tenue modifiable au vestiaire.</p></div>
        </div>
        <h3>Zone</h3>
        <div class="cards">${zoneCards}</div>
        <div class="row end">
          <button class="btn" id="b-back">Retour</button>
          <button class="btn" id="b-tree">Arbre de compétences</button>
          <button class="btn primary" id="b-go">${hub ? 'Valider le déploiement ▸' : 'Lancer la run ▸'}</button>
        </div>
      </div>`);
    // aperçu 3D de l'opérateur choisi, dans sa tenue
    const pv = new WardrobePreview(document.getElementById('p-preview') as HTMLCanvasElement);
    this.cleanup = () => pv.dispose();
    const pc = classById(this.selClass);
    pv.set(meta.outfits?.[this.selClass] ?? DEFAULT_OUTFIT(this.selClass), pc.color, this.selClass);
    this.bind('[data-class]', el => {
      this.selClass = el.dataset.class as ClassId;
      this.prep(hub);
    });
    this.bind('[data-zone]', el => {
      this.selZone = el.dataset.zone as ZoneId;
      this.prep(hub);
    });
    // Berceau : valider règle l'opérateur et la destination ; la capsule fait le reste
    const deploy = () => {
      if (!hub) return this.launch();
      this.hide();
      hub();
      this.game.hubSwitch(this.selClass, this.selZone);
    };
    this.bind('#b-back', () => {
      this.report = null;
      if (hub) {
        this.hide();
        hub();
      } else if (this.game.coop.isHost) this.coopHost();
      else this.title();
    });
    this.bind('#b-closerep', () => {
      this.report = null;
      this.prep(hub);
    });
    this.bind('[data-loadout]', el => {
      const prog = meta.classes[this.selClass];
      const v = el.dataset.loadout as 'base' | 'alt';
      if (v === 'alt' && prog.level < classById(this.selClass).alt.level) return;
      prog.loadout = v;
      saveMeta(meta);
      this.prep(hub);
    });
    this.bind('#b-tree', () => {
      this.hangarTab = 'arbre';
      this.hangar(() => this.prep(hub), hub ? ['arbre', 'armurerie', 'artefacts'] : undefined);
    });
    this.bind('#b-go', deploy);
    this.onKey = e => {
      if (e.code === 'Enter') deploy();
      if (e.code === 'Escape') {
        if (hub) {
          this.hide();
          hub();
        } else this.title();
      }
    };
  }

  private loadoutHtml() {
    const c = classById(this.selClass);
    const prog = this.game.meta.classes[this.selClass];
    const altOk = prog.level >= c.alt.level;
    const cur = altOk && prog.loadout === 'alt' ? 'alt' : 'base';
    const w = (k: 'base' | 'alt', name: string, desc: string, ok: boolean) =>
      `<button class="loadout ${cur === k ? 'sel' : ''}" data-loadout="${k}" ${ok ? '' : 'disabled'} style="--c:${c.color}"><b>${ok ? '' : '🔒 '}${esc(name)}</b><small>${esc(desc)}</small></button>`;
    const kindDesc: Record<string, string> = { rifle: 'Automatique polyvalent', rail: 'Précision perforante', arc: 'Arc électrique à rebonds', shotgun: 'Plombs à courte portée', plasma: 'Cône brûlant à courte portée', minigun: 'Rotative à montée en régime', launcher: 'Grenades explosives', melee: 'Corps à corps, vol de vie', smg: 'Akimbo à très haute cadence' };
    return `<div class="loadouts"><span class="lbl">Arme de départ</span>
      ${w('base', c.weapon.name, kindDesc[c.weapon.kind] ?? '', true)}
      ${w('alt', c.alt.weapon.name, altOk ? kindDesc[c.alt.weapon.kind] ?? '' : `Débloquée au niveau ${c.alt.level}`, altOk)}</div>`;
  }

  private launch() {
    this.report = null;
    audio.unlock();
    this.hide();
    this.game.showMenuScene(false);
    const coop = this.game.coop;
    if (coop.isHost && coop.active) {
      clearRun();
      const seed = (Math.random() * 2 ** 31) | 0;
      coop.myCls = this.selClass;
      coop.startRun(seed, this.selZone);
      this.game.startRun(this.selClass, this.selZone, seed);
    } else this.game.startRun(this.selClass, this.selZone);
  }

  // ---------- Vestiaire
  private wardCls: ClassId = 'sentinelle';
  private wardSlot: Slot = 'head';
  /** Essayage : pièces non possédées portées sur l'aperçu seulement (jamais enregistrées). */
  private wardTrial: Partial<Record<Slot, string>> = {};

  wardrobe(back: () => void) {
    const meta = this.game.meta;
    this.wardCls = this.selClass;
    this.wardTrial = {};
    this.show(`
      <div class="panel wide wardrobe">
        <h1>Vestiaire</h1>
        <div class="ward-grid">
          <div class="ward-left"><canvas id="w-preview"></canvas><p class="hint">Glissez pour faire pivoter.</p></div>
          <div class="ward-right" id="w-side"></div>
        </div>
        <div class="row end"><button class="btn" id="b-back">Retour</button></div>
      </div>`);
    const preview = new WardrobePreview(document.getElementById('w-preview') as HTMLCanvasElement);
    this.cleanup = () => preview.dispose();
    const outfitOf = (cls: ClassId) => {
      meta.outfits = meta.outfits ?? {};
      return (meta.outfits[cls] = meta.outfits[cls] ?? DEFAULT_OUTFIT(cls));
    };
    const render = () => {
      const cls = this.wardCls;
      const c = classById(cls);
      const outfit = outfitOf(cls);
      const trial = this.wardTrial;
      // l'aperçu montre la tenue enregistrée, avec les pièces à l'essai par-dessus
      preview.set({ pieces: { ...outfit.pieces, ...trial }, colors: outfit.colors }, c.color, cls);
      const owned = meta.wardrobe ?? [];
      const floors = meta.classFloors ?? {};
      const slot = this.wardSlot;
      const pieces = OUTFIT_PIECES.filter(p => p.slot === slot).map(p => ({ p, st: pieceState(p, cls, owned, floors) })).filter(x => x.st !== 'other' || slot === 'armor');
      const cards = pieces.map(({ p, st }) => {
        const trying = trial[slot] === p.id;
        const on = !trial[slot] && outfit.pieces[slot] === p.id;
        const tag = trying ? '<b class="trytag">Essai en cours</b>' : st === 'owned' ? (on ? 'Équipé' : 'Disponible')
          : st === 'buy' ? `<span class="core">${p.cost}</span> noyaux`
          : st === 'locked' ? `Étage ${p.floor}${p.cls ? ` avec ${esc(classById(p.cls).name)}` : ''}`
          : `Réservé : ${esc(classById(p.cls!).name)}`;
        return `<button class="card ward-piece ${on ? 'sel' : ''} ${trying ? 'trial' : ''} ${(st === 'locked' || st === 'other') && !trying ? 'locked' : ''}" data-piece="${p.id}" style="--c:${p.cls ? classById(p.cls).color : '#4fd1ff'}">
          <b>${esc(p.name)}</b><small>${tag}</small>${p.desc ? `<p>${esc(p.desc)}</p>` : ''}</button>`;
      }).join('');
      const trialBar = () => {
        const id = trial[slot];
        if (!id) return '';
        const p = OUTFIT_PIECES.find(x => x.id === id)!;
        const st = pieceState(p, cls, owned, floors);
        const action = st === 'buy'
          ? `<button class="btn small primary" id="w-buy" ${meta.cores >= (p.cost ?? 0) ? '' : 'disabled'}>Acheter et équiper · <span class="core">${p.cost}</span></button>`
          : `<small>Se débloque à l'étage ${p.floor}${p.cls ? ` avec ${esc(classById(p.cls).name)}` : ''}.</small>`;
        return `<div class="ward-trial"><span>Essai : <b>${esc(p.name)}</b></span>${action}<button class="btn small" id="w-cancel">Annuler l'essai</button></div>`;
      };
      const swatches = OUTFIT_COLORS.map(col => `<button class="swatch ${outfit.colors[slot] === col ? 'sel' : ''}" data-col="${col}" style="background:${col}" aria-label="Couleur ${col}"></button>`).join('');
      document.getElementById('w-side')!.innerHTML = `
        <div class="tabs">${CLASSES.map(k => `<button class="tab ${k.id === cls ? 'sel' : ''}" data-wcls="${k.id}" style="--c:${k.color}">${esc(k.name)} <small>étage max ${floors[k.id] ?? 0}</small></button>`).join('')}</div>
        <div class="tabs">${SLOTS.map(s => `<button class="tab ${s.id === slot ? 'sel' : ''}" data-wslot="${s.id}">${s.name}</button>`).join('')}</div>
        <p class="sub">Noyaux : <b class="core">${meta.cores}</b> · les tenues s'achètent, les équipements se débloquent en atteignant des étages. Cliquez sur une pièce pour l'essayer.</p>
        ${trialBar()}
        <div class="cards ward-cards">${cards}</div>
        <h4>Couleur — ${SLOTS.find(s => s.id === slot)!.name}</h4>
        <div class="swatches">${swatches}</div>`;
      const side = document.getElementById('w-side')!;
      side.querySelector('#w-cancel')?.addEventListener('click', () => {
        delete this.wardTrial[slot];
        audio.play('ui');
        render();
      });
      side.querySelector('#w-buy')?.addEventListener('click', () => {
        const p = OUTFIT_PIECES.find(x => x.id === trial[slot])!;
        if (meta.cores < (p.cost ?? 0)) return;
        meta.cores -= p.cost ?? 0;
        meta.wardrobe = [...(meta.wardrobe ?? []), p.id];
        outfit.pieces[slot] = p.id;
        delete this.wardTrial[slot];
        saveMeta(meta);
        audio.play('core');
        render();
      });
      side.querySelectorAll<HTMLElement>('[data-wcls]').forEach(el => el.addEventListener('click', () => {
        this.wardCls = el.dataset.wcls as ClassId;
        this.wardTrial = {};
        audio.play('ui');
        render();
      }));
      side.querySelectorAll<HTMLElement>('[data-wslot]').forEach(el => el.addEventListener('click', () => {
        this.wardSlot = el.dataset.wslot as Slot;
        audio.play('ui');
        render();
      }));
      side.querySelectorAll<HTMLElement>('[data-piece]').forEach(el => el.addEventListener('click', () => {
        const p = OUTFIT_PIECES.find(x => x.id === el.dataset.piece)!;
        const st = pieceState(p, cls, meta.wardrobe ?? [], meta.classFloors ?? {});
        if (st === 'other') {
          audio.play('empty');
          return;
        }
        audio.play('ui');
        if (st === 'owned') {
          // pièce possédée : équipée et enregistrée, l'essai éventuel s'arrête
          delete this.wardTrial[p.slot];
          outfit.pieces[p.slot] = p.id;
          saveMeta(meta);
        } else this.wardTrial[p.slot] = p.id; // à acheter ou verrouillée : essayage seulement
        render();
      }));
      side.querySelectorAll<HTMLElement>('[data-col]').forEach(el => el.addEventListener('click', () => {
        outfit.colors[slot] = el.dataset.col!;
        saveMeta(meta);
        audio.play('ui');
        render();
      }));
    };
    render();
    this.bind('#b-back', back);
    this.onKey = e => {
      if (e.code === 'Escape') back();
    };
  }

  // ---------- Coopération
  private coopView: 'host' | 'join' | null = null;
  private invite: { code: string; accept: (a: string) => Promise<void>; answer: string; status: string } | null = null;
  private joinState = { invite: '', answer: '', status: '' };

  /** État du serveur de coopération affiché dans le menu. */
  private srvState: 'idle' | 'wait' | 'ok' | 'down' | 'off' = 'idle';
  private coopBusy = '';
  private coopErr = '';
  private coopCode = '';

  private coopMenu() {
    const coop = this.game.coop;
    this.coopView = null;
    coop.onLobby = () => {};
    const meta = this.game.meta;
    if (!meta.unlocked.includes(this.selZone)) this.selZone = 'station';
    const lvl = meta.classes[this.selClass].level;
    const srv = coop.srv;
    const st = srv?.stats;
    const status =
      this.srvState === 'off' ? 'Serveur de coopération désactivé : codes manuels uniquement.'
      : this.srvState === 'down' ? 'Serveur injoignable pour le moment : les codes manuels marchent toujours.'
      : this.srvState === 'ok' && st ? `Serveur en ligne · ${st.online} joueur${st.online > 1 ? 's' : ''} connecté${st.online > 1 ? 's' : ''} · ${st.searching} en partie publique`
      : 'Connexion au serveur…';
    const ready = this.srvState === 'ok' && !this.coopBusy;
    const zones = visibleZones().filter(z => meta.unlocked.includes(z.id));
    this.show(`
      <div class="panel">
        <h1>Coopération</h1>
        <p class="sub">Jusqu'à 4 joueurs ; chacun garde sa propre progression. La partie se joue d'un joueur à l'autre : le serveur ne sert qu'à se retrouver.</p>
        <h3>Votre opérateur</h3>
        ${this.classPicker()}
        <h3>Zone</h3>
        <div class="coop-list">${zones.map(z => `<button class="btn ${this.selZone === z.id ? 'primary' : ''}" data-cz="${z.id}" style="--c:${z.neon}">${esc(z.name)}</button>`).join('')}</div>
        <div class="menu-col">
          <button class="btn primary" id="b-quick" ${ready ? '' : 'disabled'}>Partie rapide<small>rejoindre des joueurs de niveau proche (niv. ${lvl}) dans cette zone, ou ouvrir une partie publique</small></button>
          <button class="btn" id="b-private" ${ready ? '' : 'disabled'}>Créer une partie privée<small>un code court à donner à vos amis</small></button>
          <div class="row coop-coderow">
            <input class="coop-input" id="c-code" maxlength="8" placeholder="Code (ex. K7F-3QX)" value="${esc(this.coopCode)}" autocomplete="off" spellcheck="false">
            <button class="btn" id="b-code" ${ready ? '' : 'disabled'}>Rejoindre</button>
          </div>
          ${this.coopBusy ? `<p class="sub">${esc(this.coopBusy)}</p>` : ''}
          ${this.coopErr ? `<p class="coop-err">${esc(this.coopErr)}</p>` : ''}
          <button class="btn ghost" id="b-manual">Sans serveur : codes manuels</button>
          <button class="btn ghost" id="b-back">Retour</button>
        </div>
        <p class="hint" id="c-srv">${esc(status)}</p>
        <p class="hint">À terre, un allié peut vous relever (maintenir l'interaction). Si toute l'équipe tombe, la run s'arrête. Les artefacts reviennent au premier qui les ramasse.</p>
      </div>`);
    // connexion au serveur à l'ouverture du menu (sans bloquer)
    if (this.srvState === 'idle' || (this.srvState === 'ok' && !coop.srv?.connected)) {
      this.srvState = 'wait';
      coop.server().then(
        () => {
          this.srvState = 'ok';
          if (this.coopView === null && document.getElementById('b-quick')) this.coopMenu();
        },
        (err: Error) => {
          this.srvState = /désactivé/.test(err.message) ? 'off' : 'down';
          if (this.coopView === null && document.getElementById('b-quick')) this.coopMenu();
        },
      );
    }
    this.bind('[data-cc]', el => {
      this.selClass = el.dataset.cc as ClassId;
      this.coopMenu();
    });
    this.bind('[data-cz]', el => {
      this.selZone = el.dataset.cz as ZoneId;
      this.coopMenu();
    });
    const run = async (label: string, fn: () => Promise<void>) => {
      this.coopBusy = label;
      this.coopErr = '';
      this.coopMenu();
      try {
        await fn();
        this.coopBusy = '';
      } catch (err) {
        this.coopBusy = '';
        this.coopErr = (err as Error).message;
        this.coopMenu();
      }
    };
    this.bind('#b-quick', () =>
      run('Recherche d\'une partie…', async () => {
        const role = await coop.quick(this.selClass, this.selZone, lvl);
        if (role === 'host') this.coopHost();
        else this.coopJoin();
      }),
    );
    this.bind('#b-private', () =>
      run('Création de la partie…', async () => {
        await coop.hostOnline(this.selClass, false, this.selZone, lvl);
        this.coopHost();
      }),
    );
    const input = document.getElementById('c-code') as HTMLInputElement | null;
    input?.addEventListener('input', () => (this.coopCode = input.value));
    const joinCode = () => {
      const code = this.coopCode.trim();
      if (code.replace(/[^a-z0-9]/gi, '').length < 6) {
        this.coopErr = 'Le code fait 6 caractères (ex. K7F-3QX).';
        this.coopMenu();
        return;
      }
      void run('Connexion à la partie…', async () => {
        await coop.joinOnline(code, this.selClass);
        this.coopJoin();
      });
    };
    this.bind('#b-code', joinCode);
    input?.addEventListener('keydown', e => {
      if (e.key === 'Enter') joinCode();
    });
    this.bind('#b-manual', () => this.coopManual());
    this.bind('#b-back', () => this.title());
    this.onKey = e => {
      if (e.code === 'Escape') this.title();
    };
  }

  /** Coopération sans serveur : échange des codes de connexion à la main. */
  private coopManual() {
    this.coopView = null;
    this.show(`
      <div class="panel">
        <h1>Codes manuels</h1>
        <p class="sub">Sans serveur : l'hôte crée une invitation par joueur, les codes s'échangent à la main (messagerie, mail…). Utile si le serveur est injoignable.</p>
        <div class="menu-col">
          <button class="btn primary" id="b-host">Héberger une partie</button>
          <button class="btn" id="b-join">Rejoindre une partie</button>
          <button class="btn ghost" id="b-back">Retour</button>
        </div>
      </div>`);
    this.bind('#b-host', () => {
      this.game.coop.host(this.selClass);
      this.coopHost();
    });
    this.bind('#b-join', () => {
      this.joinState = { invite: '', answer: '', status: '' };
      this.coopJoin();
    });
    this.bind('#b-back', () => this.coopMenu());
    this.onKey = e => {
      if (e.code === 'Escape') this.coopMenu();
    };
  }

  private classPicker() {
    return `<div class="coop-list">${CLASSES.map(c => `<button class="btn ${this.selClass === c.id ? 'primary' : ''}" data-cc="${c.id}" style="--c:${c.color}">${esc(c.name)} <small>niv. ${this.game.meta.classes[c.id].level}</small></button>`).join('')}</div>`;
  }

  private lobbyHtml() {
    return `<div class="coop-list">${this.game.coop.lobby().map(p => `<span style="--c:${p.color}">${esc(p.name)}${p.me ? ' (vous)' : ''}</span>`).join('')}</div>`;
  }

  private copyBtn(sel: string, btn: string) {
    this.bind(btn, async () => {
      const ta = document.querySelector<HTMLTextAreaElement>(sel);
      if (!ta) return;
      ta.select();
      try {
        await navigator.clipboard.writeText(ta.value);
      } catch {
        document.execCommand('copy');
      }
      const b = document.querySelector(btn);
      if (b) b.textContent = 'Copié ✓';
    });
  }

  private coopHost() {
    const coop = this.game.coop;
    this.coopView = 'host';
    coop.onLobby = () => {
      if (this.coopView === 'host' && !this.game.run) this.coopHost();
    };
    const n = coop.lobby().length;
    const inv = this.invite;
    this.show(`
      <div class="panel">
        <h1>Héberger</h1>
        ${coop.online ? `
          <div class="coop-online">
            <p>${coop.online.public ? 'Partie publique : les joueurs en partie rapide de niveau proche vous rejoignent automatiquement. Code à partager aussi :' : 'Partie privée : donnez ce code à vos amis.'}</p>
            <div class="coop-bigcode" id="c-room">${esc(coop.online.code)}</div>
            <button class="btn" id="b-copycode">Copier le code</button>
            ${n < 4 ? '<p class="sub">En attente de joueurs…</p>' : ''}
          </div>` : ''}
        <h3>Équipe (${n}/4)</h3>
        ${this.lobbyHtml()}
        ${feature('v3') ? `<h3>Choix final au fond du Puits</h3>
        <div class="coop-list">
          <button class="btn ${this.game.meta.settings.coopVote ? '' : 'primary'}" data-cvote="0">Décidé par l'hôte<small>vous choisissez pour l'équipe</small></button>
          <button class="btn ${this.game.meta.settings.coopVote ? 'primary' : ''}" data-cvote="1">Vote démocratique<small>la majorité ; en cas d'égalité, votre vote</small></button>
        </div>` : ''}
        <h3>Votre opérateur</h3>
        ${this.classPicker()}
        ${n < 4 ? inv ? `
          <div class="coop-step"><p>1. Envoyez ce code d'invitation au joueur :</p>
            <textarea class="coop-code" id="c-offer" readonly>${inv.code}</textarea>
            <button class="btn" id="b-copy">Copier</button></div>
          <div class="coop-step"><p>2. Collez ici le code de réponse qu'il vous renvoie :</p>
            <textarea class="coop-code" id="c-answer" placeholder="NPC1…">${esc(inv.answer)}</textarea>
            <button class="btn primary" id="b-accept">Connecter</button>
            <p class="coop-err">${esc(inv.status)}</p></div>` : `<div class="row"><button class="btn ${coop.online ? 'ghost' : ''}" id="b-invite">${coop.online ? 'Inviter sans serveur (code manuel)' : 'Inviter un joueur'}</button></div>` : '<p class="hint">Salon complet.</p>'}
        <div class="row end">
          <button class="btn ghost" id="b-leave">Quitter le salon</button>
          <button class="btn primary" id="b-prep" ${coop.active ? '' : 'disabled'}>Choisir la zone et lancer ▸</button>
        </div>
      </div>`);
    this.bind('[data-cc]', el => {
      this.selClass = el.dataset.cc as ClassId;
      coop.setClass(this.selClass);
      this.coopHost();
    });
    this.bind('[data-cvote]', el => {
      this.game.meta.settings.coopVote = el.dataset.cvote === '1';
      saveMeta(this.game.meta);
      coop.refreshLobby();
      this.coopHost();
    });
    this.bind('#b-invite', async () => {
      try {
        const r = await coop.invite();
        this.invite = { ...r, answer: '', status: '' };
      } catch (err) {
        this.invite = null;
        this.game.hud.notify(String((err as Error).message), '#ff3355', 3);
      }
      this.coopHost();
    });
    this.copyBtn('#c-offer', '#b-copy');
    this.bind('#b-copycode', async () => {
      try {
        await navigator.clipboard.writeText(coop.online?.code ?? '');
        const b = document.getElementById('b-copycode');
        if (b) b.textContent = 'Copié ✓';
      } catch {
        // presse-papiers refusé : le code reste affiché
      }
    });
    document.getElementById('c-answer')?.addEventListener('input', e => {
      if (this.invite) this.invite.answer = (e.target as HTMLTextAreaElement).value;
    });
    this.bind('#b-accept', async () => {
      const inv2 = this.invite;
      if (!inv2) return;
      try {
        await inv2.accept(inv2.answer.trim());
        inv2.status = 'Connexion en cours…';
        // l'invitation est consommée : la suivante repartira de zéro
        setTimeout(() => {
          if (this.invite === inv2) this.invite = null;
          if (this.coopView === 'host' && !this.game.run) this.coopHost();
        }, 1500);
      } catch (err) {
        inv2.status = `Code refusé : ${(err as Error).message}`;
      }
      this.coopHost();
    });
    this.bind('#b-leave', () => {
      coop.leave();
      this.invite = null;
      this.coopView = null;
      this.coopMenu();
    });
    this.bind('#b-prep', () => {
      if (!coop.active) return;
      this.coopView = null;
      this.prep();
    });
    this.onKey = null;
  }

  private coopJoin() {
    const coop = this.game.coop;
    const js = this.joinState;
    this.coopView = 'join';
    coop.onLobby = () => {
      if (this.coopView === 'join' && !this.game.run) this.coopJoin();
    };
    coop.onStart = (seed, zone) => {
      this.coopView = null;
      this.report = null;
      audio.unlock();
      this.hide();
      this.game.showMenuScene(false);
      clearRun();
      this.game.startRun(coop.myCls, zone, seed);
    };
    const connected = coop.isGuest && coop.active;
    this.show(`
      <div class="panel">
        <h1>Rejoindre</h1>
        <h3>Votre opérateur</h3>
        ${this.classPicker()}
        ${connected ? `
          <h3>Équipe</h3>${this.lobbyHtml()}
          ${feature('v3') ? `<p class="hint">Choix final au fond du Puits : ${coop.vote ? 'vote démocratique (majorité ; égalité : l\'hôte)' : 'décidé par l\'hôte'}.</p>` : ''}
          <p class="sub">Connecté${coop.relayed(0) ? ' (liaison relayée par le serveur : connexion directe impossible)' : ''}. En attente du lancement par l'hôte…</p>` : coop.online || coop.linkStatus ? `
          ${coop.online ? `<p class="sub">Partie ${esc(coop.online.code)}</p>` : ''}
          <p class="sub">${esc(coop.linkStatus || 'Connexion…')}</p>` : `
          <div class="coop-step"><p>1. Collez le code d'invitation reçu de l'hôte :</p>
            <textarea class="coop-code" id="c-invite" placeholder="NPC1…">${esc(js.invite)}</textarea>
            <button class="btn primary" id="b-answer">Générer ma réponse</button></div>
          ${js.answer ? `<div class="coop-step"><p>2. Renvoyez ce code de réponse à l'hôte, puis attendez la connexion :</p>
            <textarea class="coop-code" id="c-reply" readonly>${js.answer}</textarea>
            <button class="btn" id="b-copy">Copier</button></div>` : ''}
          <p class="coop-err">${esc(js.status)}</p>`}
        <div class="row end"><button class="btn ghost" id="b-leave">Quitter</button></div>
      </div>`);
    this.bind('[data-cc]', el => {
      this.selClass = el.dataset.cc as ClassId;
      coop.setClass(this.selClass);
      if (!coop.isGuest) coop.myCls = this.selClass;
      this.coopJoin();
    });
    document.getElementById('c-invite')?.addEventListener('input', e => (js.invite = (e.target as HTMLTextAreaElement).value));
    this.bind('#b-answer', async () => {
      js.status = 'Préparation de la réponse…';
      this.coopJoin();
      try {
        js.answer = await coop.join(js.invite.trim(), this.selClass);
        js.status = 'En attente de la connexion de l\'hôte…';
      } catch (err) {
        js.status = `Code refusé : ${(err as Error).message}`;
      }
      this.coopJoin();
    });
    this.copyBtn('#c-reply', '#b-copy');
    this.bind('#b-leave', () => {
      coop.leave();
      this.coopView = null;
      this.coopMenu();
    });
    this.onKey = null;
  }

  // ---------- Hangar
  hangar(back: () => void = () => this.title(), only?: HangarTab[]) {
    const meta = this.game.meta;
    if (only) this.hangarTabs = only;
    else if (back !== this.hangarBack) this.hangarTabs = ['arbre', 'armurerie', 'artefacts', 'succes', 'codex'];
    this.hangarBack = back;
    const allow = this.hangarTabs;
    if (!allow.includes(this.hangarTab)) this.hangarTab = allow[0];
    const has = (t: HangarTab) => allow.includes(t);
    const tabs = `<div class="tabs">
      ${has('arbre') ? CLASSES.map(c => `<button class="tab ${this.hangarTab === 'arbre' && this.selClass === c.id ? 'sel' : ''}" data-tabclass="${c.id}" style="--c:${c.color}">${c.name} <small>niv. ${meta.classes[c.id].level}</small></button>`).join('') : ''}
      ${has('armurerie') ? `<button class="tab ${this.hangarTab === 'armurerie' ? 'sel' : ''}" id="tab-arm" style="--c:#ffb347">Armurerie <small>${(meta.armory?.owned ?? []).length}/${MOD_PARTS.length}</small></button>` : ''}
      ${has('artefacts') ? `<button class="tab ${this.hangarTab === 'artefacts' ? 'sel' : ''}" id="tab-art" style="--c:#ff4fd8">Artefacts <small>${Object.keys(meta.artifacts).length}/${ARTIFACTS.length}</small></button>` : ''}
      ${has('classement') ? `<button class="tab ${this.hangarTab === 'classement' ? 'sel' : ''}" id="tab-board" style="--c:#ffb347">Classement <small>${(meta.board ?? []).length}</small></button>` : ''}
      ${has('succes') ? `<button class="tab ${this.hangarTab === 'succes' ? 'sel' : ''}" id="tab-ach" style="--c:#ffd400">Succès <small>${Object.keys(meta.achievements ?? {}).length}/${ACHIEVEMENTS.length}</small></button>` : ''}
      ${has('codex') ? `<button class="tab ${this.hangarTab === 'codex' ? 'sel' : ''}" id="tab-codex" style="--c:#9be7ff">Codex <small>${codexCount(meta)}/${codexTotal()}</small></button>` : ''}
    </div>`;
    const body = this.hangarTab === 'arbre' ? this.treeHtml(this.selClass) : this.hangarTab === 'armurerie' ? this.armoryHtml() : this.hangarTab === 'codex' ? this.codexHtml() : this.hangarTab === 'succes' ? this.achievementsHtml() : this.hangarTab === 'classement' ? this.boardHtml(this.boardZone) : this.artifactsHtml();
    this.show(`<div class="panel wide">${tabs}${body}<div class="row end"><button class="btn" id="b-back">Retour</button></div></div>`);
    this.bind('[data-tabclass]', el => {
      this.hangarTab = 'arbre';
      this.selClass = el.dataset.tabclass as ClassId;
      this.hangar(back);
    });
    this.bind('#tab-ach', () => {
      this.hangarTab = 'succes';
      this.hangar(back);
    });
    this.bind('#tab-board', () => {
      this.hangarTab = 'classement';
      this.hangar(back);
    });
    this.bind('[data-bz]', el => {
      this.boardZone = el.dataset.bz as ZoneId | 'tous';
      this.hangar(back);
    });
    this.bind('[data-cos]', el => {
      const [slot, id] = el.dataset.cos!.split(':');
      if (!cosmeticUnlocked(meta, id)) return;
      meta.settings.cosmetic[slot as 'weapon' | 'hud'] = id;
      saveMeta(meta);
      applyHudColor(meta);
      this.hangar(back);
    });
    this.bind('#tab-codex', () => {
      this.hangarTab = 'codex';
      this.hangar(back);
    });
    this.bind('#tab-art', () => {
      this.hangarTab = 'artefacts';
      this.hangar(back);
    });
    this.bind('#tab-arm', () => {
      this.hangarTab = 'armurerie';
      this.hangar(back);
    });
    if (this.hangarTab === 'armurerie') this.bindArmory(() => this.hangar(back));
    this.bind('#b-back', back);
    // un clic sélectionne le nœud (détail lisible sur mobile), le bouton l'achète
    this.bind('[data-node]', el => {
      this.selNode = el.dataset.node!;
      this.hangar(back);
    });
    this.bind('#b-buy', () => {
      const c = classById(this.selClass);
      const node = c.tree.find(n => n.id === this.selNode);
      if (node && buyNode(meta, this.selClass, node)) {
        saveMeta(meta);
        audio.play('levelup');
      }
      this.hangar(back);
    });
    this.bind('[data-spec]', el => {
      meta.classes[this.selClass].spec = Number(el.dataset.spec) as 0 | 1;
      saveMeta(meta);
      this.hangar(back);
    });
    this.bind('#b-reset', () => {
      resetTree(meta, this.selClass);
      saveMeta(meta);
      this.hangar(back);
    });
    this.bind('[data-scene]', el => {
      const id = el.dataset.scene!;
      back();
      setTimeout(() => this.game.replayScene(id), 60);
    });
    this.bind('[data-art]', el => {
      const id = el.dataset.art!;
      const lvl = meta.artifacts[id] ?? 0;
      const cost = artifactUpgradeCost(lvl);
      if (lvl > 0 && lvl < ARTIFACT_MAX_LEVEL && meta.cores >= cost) {
        meta.cores -= cost;
        meta.artifacts[id] = lvl + 1;
        saveMeta(meta);
        audio.play('artifact');
      }
      this.hangar(back);
    });
    this.onKey = e => {
      if (e.code === 'Escape') back();
    };
  }

  private treeHtml(classId: ClassId) {
    const meta = this.game.meta;
    const c = classById(classId);
    const prog = meta.classes[classId];
    const pts = availablePoints(meta, classId);
    const need = prog.level >= MAX_CLASS_LEVEL ? 0 : xpForLevel(prog.level);
    const xpPct = need ? Math.min(100, (prog.xp / need) * 100) : 100;
    const specBtns = c.specs.map((s, k) => `<button class="spec ${prog.spec === k ? 'sel' : ''}" data-spec="${k}" ${prog.level < SPEC_LEVEL ? 'disabled' : ''} style="--c:${s.color}"><b>${s.name}</b><small>${esc(s.desc)}</small></button>`).join('');
    // positions : 5 colonnes ; la hauteur suit la dernière ligne de l'arbre
    const ymax = Math.max(...c.tree.map(n => n.y));
    const ky = 85 / ymax;
    const top = (y: number) => y * ky + 5;
    const nodes = c.tree.map(n => {
      const r = prog.ranks[n.id] ?? 0;
      const st = nodeState(meta, classId, n);
      const val = n.value(Math.max(1, r));
      const desc = n.desc.replace('{v}', val);
      const color = n.spec !== undefined ? c.specs[n.spec].color : c.color;
      return `<button class="node ${st} ${n.keystone ? 'key' : ''} ${this.selNode === n.id ? 'picked' : ''}" data-node="${n.id}" style="--x:${n.x};--top:${top(n.y).toFixed(2)}%;--c:${color}" title="${esc(n.name)} — ${esc(desc)}">
        <b>${esc(n.name)}</b><small>${esc(desc)}</small><span class="rank">${n.minLevel && meta.classes[classId].level < n.minLevel ? `🔒 niv. ${n.minLevel}` : `${r}/${n.maxRank}${n.cost > 1 ? ` · ${n.cost} pts` : ''}`}</span></button>`;
    }).join('');
    // liens
    const links = c.tree.flatMap(n => n.requires.map(rid => {
      const r = c.tree.find(x => x.id === rid)!;
      const on = (prog.ranks[rid] ?? 0) > 0;
      return `<line x1="${r.x * 20 + 10}" y1="${top(r.y)}" x2="${n.x * 20 + 10}" y2="${top(n.y)}" class="${on ? 'on' : ''}"/>`;
    })).join('');
    const st = computeStats(meta, classId);
    return `
      <div class="tree-head" style="--c:${c.color}">
        <div><h2>${c.name} <small>niveau ${prog.level}</small></h2>
        <div class="xpbar"><div style="width:${xpPct}%"></div><span>${need ? `${prog.xp} / ${need} XP` : 'Niveau max'}</span></div></div>
        <div class="points"><b>${pts}</b> point${pts > 1 ? 's' : ''}</div>
      </div>
      <div class="specs">${specBtns}</div>
      <p class="hint">${prog.level < SPEC_LEVEL ? `Les spécialisations se débloquent au niveau ${SPEC_LEVEL}.` : prog.spec === -1 ? 'Choisissez une spécialisation (changement gratuit à tout moment).' : 'Seuls les nœuds de la spécialisation active s\'appliquent. Changement gratuit.'}</p>
      ${this.nodeDetail(classId)}
      <div class="tree" style="height:${Math.round(100 * (ymax + 1))}px"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${links}</svg>${nodes}</div>
      <div class="statline">${statSummary(st)}</div>
      <div class="row"><button class="btn small" id="b-reset">Réinitialiser l'arbre (gratuit)</button></div>`;
  }

  private nodeDetail(classId: ClassId) {
    const meta = this.game.meta;
    const c = classById(classId);
    const n = c.tree.find(x => x.id === this.selNode) ?? c.tree[0];
    this.selNode = n.id;
    const r = meta.classes[classId].ranks[n.id] ?? 0;
    const st = nodeState(meta, classId, n);
    const cur = r > 0 ? n.desc.replace('{v}', n.value(r)) : '—';
    const next = r < n.maxRank ? n.desc.replace('{v}', n.value(r + 1)) : 'Rang maximal';
    const why: Record<string, string> = {
      maxed: 'Nœud au rang maximal.',
      buyable: '',
      locked: 'Débloquez d\'abord un nœud relié au-dessus.',
      nopoints: 'Pas assez de points : gagnez des niveaux en jouant des runs.',
      otherspec: 'Appartient à l\'autre spécialisation (changez-la ci-dessus, gratuitement).',
      nospec: `Spécialisation requise (niveau ${SPEC_LEVEL}).`,
      level: `Niveau de classe ${n.minLevel} requis.`,
    };
    const color = n.spec !== undefined ? c.specs[n.spec].color : c.color;
    return `<div class="node-detail" style="--c:${color}">
      <div><b>${esc(n.name)}</b>${n.keystone ? ' <span class="kw">clé de voûte</span>' : ''}${n.spec !== undefined ? ` <span class="kw">${esc(c.specs[n.spec].name)}</span>` : ''}
      <p>Actuel : ${esc(cur)}<br>Rang suivant : ${esc(next)}</p>
      <small>${why[st]}</small></div>
      <button class="btn primary small" id="b-buy" ${st === 'buyable' ? '' : 'disabled'}>Améliorer · ${n.cost} pt${n.cost > 1 ? 's' : ''} <span class="rank">${r}/${n.maxRank}</span></button>
    </div>`;
  }

  private achievementsHtml() {
    const meta = this.game.meta;
    const list = ACHIEVEMENTS.map(a => {
      const done = !!meta.achievements?.[a.id];
      const cos = a.cosmetic ? COSMETICS.find(c => c.id === a.cosmetic) : null;
      return `<div class="ach ${done ? 'on' : ''}"><b>${done ? '🏆' : '🔒'} ${esc(a.name)}</b><small>${esc(a.desc)}</small>
        <span class="rew">+${a.xp} XP${cos ? ` · couleur « ${esc(cos.name)} »` : ''}</span></div>`;
    }).join('');
    const swatches = (slot: 'weapon' | 'hud') => COSMETICS.map(c => {
      const ok = cosmeticUnlocked(meta, c.id);
      const sel = meta.settings.cosmetic[slot] === c.id;
      const bg = c.color === 'prisme' ? 'conic-gradient(#ff2e88, #ffd400, #39ff9f, #25d8ff, #b44dff, #ff2e88)' : c.color || 'linear-gradient(135deg, #4fd1ff, #c77dff, #ffd166)';
      return `<button class="swatch ${sel ? 'sel' : ''}" data-cos="${slot}:${c.id}" ${ok ? '' : 'disabled'} title="${esc(c.name)}${ok ? '' : ' (verrouillé)'}" style="--bg:${bg}">${ok ? '' : '🔒'}</button>`;
    }).join('');
    const l = meta.lifetime;
    return `<h2>Succès</h2>
      <p class="hint">Vérifiés à la fin de chaque run. L'XP va à la classe jouée ; certaines récompenses sont des couleurs cosmétiques.</p>
      <div class="statline"><span>Éliminations <b>${l.kills}</b></span><span>Boss <b>${l.bosses}</b></span><span>Défis <b>${l.challenges}</b></span><span>Extractions <b>${l.extractions}</b></span><span>Runs <b>${meta.runs}</b></span></div>
      <div class="achs-grid">${list}</div>
      <h3>Cosmétiques</h3>
      <p class="hint">Lueur de l'arme principale :</p><div class="swatches">${swatches('weapon')}</div>
      <p class="hint">Couleur d'accent de l'interface :</p><div class="swatches">${swatches('hud')}</div>`;
  }

  private codexHtml() {
    const meta = this.game.meta;
    const kindLabel: Record<EnemyKind, string> = { rusher: 'Assaut', gunner: 'Tireur', flyer: 'Volant', heavy: 'Lourd', kamikaze: 'Kamikaze', sniper: 'Tireur d\'élite', shielder: 'Bouclier', summoner: 'Invocateur', charger: 'Chargeur', leaper: 'Sauteur', mortar: 'Artillerie', healer: 'Soigneur', swarm: 'Essaim', cloaker: 'Camouflé', splitter: 'Scissipare', boss: 'Boss' };
    const zones = visibleZones().map(z => {
      const open = meta.unlocked.includes(z.id);
      const kinds: EnemyKind[] = ['rusher', 'gunner', 'flyer', 'heavy', ...z.extra];
      const beasts = kinds.map(k => {
        const n = meta.codex[`${z.id}:${k}`];
        const name = k === 'boss' ? z.boss : z.enemies[k] ?? k;
        if (n === undefined) return `<div class="beast locked"><b>???</b><small>${kindLabel[k]} — pas encore rencontré</small></div>`;
        const e = BESTIARY[z.id][k] ?? { lore: '', tip: '' };
        return `<div class="beast" style="--c:${k === 'boss' ? z.neon2 : z.neon}"><b>${esc(name)}</b><small class="kind">${kindLabel[k]} · ${n} éliminé${n > 1 ? 's' : ''}</small><p>${esc(e.lore)}</p><p class="tip">▸ ${esc(e.tip)}</p>${pellNote(meta, `${z.id}:${k}`)}</div>`;
      }).join('');
      // hôtes de la Dérive : les 5 boss de la zone, dans l'ordre de rencontre
      const hosts = BOSSES.filter(b => b.zone === z.id).map((b, k) => {
        const n = meta.codex[`boss:${b.id}`];
        if (n === undefined) return `<div class="beast locked"><b>???</b><small>Hôte n° ${k + 1} — étage ${(k + 1) * 5}</small></div>`;
        const arch = (meta.logs ?? []).includes(`boss:${b.id}`);
        return `<div class="beast" style="--c:${z.neon2}"><b>${esc(b.name)}</b><small class="kind">${esc(b.title)} · étage ${(k + 1) * 5} · ${n} victoire${n > 1 ? 's' : ''}</small><p>${esc(b.lore)}</p><p class="tip">▸ ${esc(b.tip)}</p>${pellNote(meta, `boss:${b.id}`)}${arch ? `<p class="archive"><b>${esc(b.archive.title)}</b><br>${esc(b.archive.text)}</p>` : '<p class="hint">Archive : vaincre cet hôte.</p>'}</div>`;
      }).join('');
      return `<section class="codex-zone" style="--c:${z.neon}">
        <h3>${esc(z.name)} <small>${esc(z.subtitle)}</small></h3>
        <p class="lore">${open ? esc(z.lore) : '🔒 ' + esc(unlockText(z))}</p>
        <div class="beasts">${beasts}</div>
        <h4>Hôtes de la Dérive</h4>
        <div class="beasts">${hosts}</div></section>`;
    }).join('');
    const arts = ARTIFACTS.filter(a => meta.artifacts[a.id]).map(a => `<div class="beast" style="--c:${a.color}"><b>◆ ${esc(a.name)}</b><p>${esc(ARTIFACT_LORE[a.id] ?? '')}</p></div>`).join('');
    const logs = visibleZones().flatMap(z => LOGS[z.id].map((l, k) => ({ z, l, k }))).filter(x => (meta.logs ?? []).includes(`${x.z.id}:${x.k}`))
      .map(x => `<div class="beast" style="--c:${x.z.neon}"><b>${esc(x.l.title)}</b><small class="kind">${esc(x.z.name)}</small><p>${esc(x.l.text)}</p></div>`).join('');
    const logCount = (meta.logs ?? []).filter(l => !l.startsWith('boss:') && !l.startsWith('titan:')).length;
    // programme Titan : lore du Juggernaut (fiche, journal de la Colonie, épave de la Ruche)
    const titan = TITAN_LORE.map(t => (meta.logs ?? []).includes(titanKey(t.id))
      ? `<div class="beast" style="--c:#ff6b3d"><b>${esc(t.title)}</b><p>${esc(t.text)}</p></div>`
      : `<div class="beast locked"><b>???</b><small>${esc(t.hint)}</small></div>`).join('');
    const titanCount = TITAN_LORE.filter(t => (meta.logs ?? []).includes(titanKey(t.id))).length;
    return `<h2>Codex</h2><p class="hint">Les entrées se débloquent en rencontrant les ennemis et les hôtes de la Dérive, et en trouvant les artefacts. La Dérive est une infection micro-organique dont les colonies communiquent par signaux électriques : elles lisent et contrôlent leurs hôtes, et pilotent les machines. Chaque hôte vaincu livre une archive.</p>
      ${feature('story') ? this.storyCodexHtml() : ''}${zones}
      <section class="codex-zone" style="--c:#25d8ff"><h3>Journaux des terminaux <small>${logCount}/${visibleZones().reduce((n, z) => n + LOGS[z.id].length, 0)}</small></h3><div class="beasts">${logs || '<p class="hint">Lisez les terminaux trouvés pendant les runs.</p>'}</div></section>
      <section class="codex-zone" style="--c:#ff6b3d"><h3>Programme Titan <small>${titanCount}/${TITAN_LORE.length}</small></h3><div class="beasts">${titan}</div></section>
      <section class="codex-zone" style="--c:#ff4fd8"><h3>Archives des artefacts</h3><div class="beasts">${arts || '<p class="hint">Aucun artefact découvert.</p>'}</div></section>`;
  }

  /** Codex v2.0 : chronologie, personnages, lieux, échos recueillis, glyphes relevés. */
  private storyCodexHtml() {
    const meta = this.game.meta;
    const list = (title: string, color: string, entries: ChronicleEntry[], numbered = false) => {
      const open = entries.filter(e => entryOpen(meta, e)).length;
      const cards = entries.map((e, k) => entryOpen(meta, e)
        ? `<div class="beast" style="--c:${color}"><b>${numbered ? `${k + 1}. ` : ''}${esc(e.title)}</b><small class="kind">${esc(e.tag)}</small><p>${esc(e.text)}</p></div>`
        : `<div class="beast locked"><b>${numbered ? `${k + 1}. ` : ''}???</b><small>${esc(e.tag)}</small></div>`).join('');
      return `<section class="codex-zone" style="--c:${color}"><h3>${title} <small>${open}/${entries.length}</small></h3><div class="beasts">${cards}</div></section>`;
    };
    const got = meta.story.echoes;
    const echoes: { z: { name: string }; e: ReturnType<typeof echoesOf>[number] }[] = [
      ...visibleZones().flatMap(z => echoesOf(z.id).map(e => ({ z, e }))),
      ...echoesOf('berceau').map(e => ({ z: { name: 'Le Berceau' }, e })),
    ];
    const echoCards = echoes.map(({ z, e }) => got.includes(e.id)
      ? `<div class="beast" style="--c:${e.color ?? '#7df9ff'}"><b>${esc(e.title)}</b><small class="kind">${esc(z.name)}</small><p>${e.lines.map(l => `<i>${esc(l.who)}</i> — ${esc(l.text)}`).join('<br>')}</p></div>`
      : `<div class="beast locked"><b>???</b><small>Écho — ${esc(z.name)}</small></div>`).join('');
    const nGlyph = meta.story.flags.glyphes ?? 0;
    const glyphCards = GLYPH_SENTENCES.map(gs => {
      const seen = !!meta.story.flags[`glyphe:${gs.id}`];
      const read = seen && nGlyph >= gs.reveal;
      const signs = gs.glyphs.map(k => GLYPH_CHARS[k]).join(' ');
      return seen
        ? `<div class="beast" style="--c:#f0d9a0"><b class="glyphs">${signs}</b><small class="kind">${read ? 'Déchiffré' : `Sens à ${gs.reveal} glyphes relevés`}</small><p>${read ? esc(gs.meaning) : '…'}</p></div>`
        : '<div class="beast locked"><b>???</b><small>Phrase non relevée</small></div>';
    }).join('');
    // scènes vues : rejouables depuis les archives du Berceau
    const inHub = !!this.game.run?.hub;
    const seen = SCENES.filter(sc => sc.replayable && meta.story.scenes.includes(sc.id));
    const scenes = seen.length
      ? `<section class="codex-zone" style="--c:#b8a0ff"><h3>Scènes <small>${seen.length}</small></h3><div class="beasts">${seen.map(sc => `<div class="beast" style="--c:#b8a0ff"><b>${esc(sc.title)}</b>${inHub ? `<p><button class="btn small" data-scene="${sc.id}">Rejouer ▸</button></p>` : '<small>Rejouable depuis les archives du Berceau</small>'}</div>`).join('')}</div></section>`
      : '';
    return `${scenes}${list('Chronologie', '#9fb4d8', CHRONOLOGY, true)}
      ${list('Personnages', '#ffc27a', CHARACTERS)}
      ${list('Lieux', '#7dffc4', PLACES)}
      <section class="codex-zone" style="--c:#7df9ff"><h3>Échos de la Dérive <small>${echoes.filter(x => got.includes(x.e.id)).length}/${echoes.length}</small></h3><div class="beasts">${echoCards}</div></section>
      <section class="codex-zone" style="--c:#f0d9a0"><h3>Glyphes des Bâtisseurs <small>${nGlyph} relevé${nGlyph > 1 ? 's' : ''}</small></h3><p class="hint">Les mêmes signes reviennent d'une zone à l'autre. Plus on en relève, plus le sens se dessine.</p><div class="beasts">${glyphCards}</div></section>`;
  }

  // ---------- Armurerie (v3.1) : accessoires des armes de classe
  private armWeapon(key: WeaponKey): WeaponDef {
    const [cid, lo] = key.split(':') as [ClassId, 'base' | 'alt'];
    const c = classById(cid);
    return lo === 'alt' ? c.alt.weapon : c.weapon;
  }

  private armoryHtml() {
    const meta = this.game.meta;
    const arm = (meta.armory ??= emptyArmory());
    const key = (this.armKey ??= `${this.selClass}:base`);
    const [cid, lo] = key.split(':') as [ClassId, 'base' | 'alt'];
    const cls = classById(cid);
    const base = this.armWeapon(key);
    const fit = arm.fit[key] ?? {};
    const w = applyFit(base, fit);
    const melee = base.kind === 'melee';
    // choix de l'arme : départ et alternative de chaque classe
    const picker = CLASSES.map(c => (['base', 'alt'] as const).map(l => {
      const k = `${c.id}:${l}` as WeaponKey;
      const def = l === 'alt' ? c.alt.weapon : c.weapon;
      const locked = l === 'alt' && meta.classes[c.id].level < c.alt.level;
      const n = Object.values(arm.fit[k] ?? {}).filter(id => id && id !== STD).length;
      return `<button class="tab arm-w ${k === key ? 'sel' : ''}" data-armw="${k}" style="--c:${c.color}" ${locked ? 'disabled' : ''}>${locked ? '🔒 ' : ''}${esc(def.name)}<small>${esc(c.name)}${locked ? ` · niv. ${c.alt.level}` : n ? ` · ${n} pièce${n > 1 ? 's' : ''}` : ''}</small></button>`;
    }).join('')).join('');
    // fiche : valeur montée, écart avec l'arme d'origine (vert = mieux, rouge = moins bien)
    const pct = (a: number, b: number) => (b ? Math.round((a / b - 1) * 100) : 0);
    const row = (label: string, val: string, d: number, goodUp = true) => {
      const cls2 = !d ? '' : (d > 0) === goodUp ? 'up' : 'down';
      return `<tr><td>${label}</td><td>${val}</td><td class="${cls2}">${d ? `${d > 0 ? '+' : ''}${d} %` : ''}</td></tr>`;
    };
    const dmg = base.pellets ? `${Math.round(w.damage)} × ${base.pellets}` : `${Math.round(w.damage)}`;
    const rows = [
      row('Dégâts', dmg, pct(w.damage, base.damage)),
      row(melee ? 'Frappes / min' : 'Cadence (coups / min)', `${Math.round(w.rpm)}`, pct(w.rpm, base.rpm)),
      melee ? '' : row('Chargeur', `${w.mag}`, pct(w.mag, base.mag)),
      melee ? '' : row('Rechargement', `${w.reload.toFixed(2)} s`, pct(w.reload, base.reload), false),
      melee || !base.spread ? '' : row('Dispersion', `${(w.spread * 1000).toFixed(1)} mrad`, pct(w.spread, base.spread), false),
      melee ? '' : row('Recul', `${(w.recoil * 100).toFixed(1)}`, pct(w.recoil, base.recoil), false),
      row(melee ? 'Allonge' : 'Portée', `${Math.round(w.range * 10) / 10} m`, pct(w.range, base.range)),
      melee ? '' : row('Mise en visée', `×${(w.adsSpeed ?? 1).toFixed(2)}`, Math.round(((w.adsSpeed ?? 1) - 1) * 100)),
      melee ? '' : row('Déplacement en visée', `×${(w.adsMove ?? 1).toFixed(2)}`, Math.round(((w.adsMove ?? 1) - 1) * 100)),
      melee ? '' : row('Viseur', (w.scope ?? nativeScope(base)) ? 'lunette' : 'mire', 0),
    ].join('');
    // emplacements et pièces
    const slots = slotsFor(base).map(slot => {
      const cur = fit[slot] ?? STD;
      const stdName = slot === 'viseur' && nativeScope(base) ? 'Lunette d\'origine' : 'D\'origine';
      const card = (id: string, name: string, desc: string, chips: string, cost: number) => {
        const owned = id === STD || arm.owned.includes(id);
        const on = cur === id;
        const act = on ? '<span class="arm-on">Monté</span>'
          : owned ? `<button class="btn small" data-armfit="${slot}:${id}">Monter</button>`
          : `<button class="btn small" data-armbuy="${slot}:${id}" ${meta.cores >= cost ? '' : 'disabled'}>Acheter · <span class="core">${cost}</span></button>`;
        return `<div class="arm-part ${on ? 'on' : ''}"><b>${esc(name)}</b>${chips ? `<div class="arm-fx">${chips}</div>` : ''}<small>${esc(desc)}</small>${act}</div>`;
      };
      const cards = [card(STD, stdName, 'La pièce montée à l\'impression de la Réplique : ni avantage ni défaut.', '', 0),
        ...partsFor(slot).map(p => card(p.id, p.name, p.desc, this.fxChips(p.fx, melee), p.cost))].join('');
      return `<div class="arm-slot"><h3>${SLOT_NAMES[slot]}</h3><div class="arm-parts">${cards}</div></div>`;
    }).join('');
    return `<div class="art-head"><h2>Armurerie</h2><div class="points"><b class="core">${meta.cores}</b> noyaux</div></div>
      <p class="hint">Chaque pièce a ses avantages et ses défauts. Une pièce achetée sert à toutes les armes de sa famille ; chaque arme garde son montage.</p>
      <div class="tabs arm-picker">${picker}</div>
      <div class="arm-top"><div class="arm-view"><canvas id="arm-preview"></canvas><p class="hint">${esc(w.name)} — ${esc(cls.name)}${lo === 'alt' ? ' (arme alternative)' : ''}. Glissez pour faire pivoter.</p></div>
        <table class="arm-stats">${rows}</table></div>
      ${slots}`;
  }

  /** Effets d'une pièce, en pastilles vertes (avantage) ou rouges (défaut). */
  private fxChips(fx: ModFx, melee: boolean) {
    const L: [keyof ModFx, string, boolean][] = [
      ['damage', 'dégâts', true], ['rpm', melee ? 'vitesse de frappe' : 'cadence', true], ['mag', 'chargeur', true],
      ['reload', 'rechargement', false], ['spread', 'dispersion', false], ['recoil', 'recul', false],
      ['range', melee ? 'allonge' : 'portée', true], ['zoom', 'grossissement', true], ['adsSpeed', 'mise en visée', true], ['adsMove', 'déplacement en visée', true],
    ];
    const out: string[] = [];
    if (fx.scope) out.push('<i class="info">lunette</i>');
    for (const [k, label, goodUp] of L) {
      const v = fx[k] as number | undefined;
      if (!v) continue;
      const good = (v > 0) === goodUp;
      out.push(`<i class="${good ? 'good' : 'bad'}">${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)} % ${label}</i>`);
    }
    return out.join('');
  }

  private bindArmory(again: () => void) {
    const meta = this.game.meta;
    const arm = (meta.armory ??= emptyArmory());
    const key = (this.armKey ??= `${this.selClass}:base`);
    const base = this.armWeapon(key);
    const canvas = document.getElementById('arm-preview') as HTMLCanvasElement | null;
    if (canvas) {
      const pv = new ArmoryPreview(canvas);
      if (this.armYaw !== null) pv.yaw = this.armYaw;
      pv.set(applyFit(base, arm.fit[key]), classById(key.split(':')[0] as ClassId).color);
      this.cleanup = () => {
        this.armYaw = pv.yaw;
        pv.dispose();
      };
    }
    this.bind('[data-armw]', el => {
      this.armKey = el.dataset.armw as WeaponKey;
      again();
    });
    const mount = (slot: ModSlot, id: string) => {
      const f = (arm.fit[key] ??= {});
      if (id === STD) delete f[slot];
      else f[slot] = id;
      saveMeta(meta);
      audio.play('reload');
      again();
    };
    this.bind('[data-armfit]', el => {
      const [slot, id] = el.dataset.armfit!.split(':') as [ModSlot, string];
      mount(slot, id);
    });
    this.bind('[data-armbuy]', el => {
      const [slot, id] = el.dataset.armbuy!.split(':') as [ModSlot, string];
      const p = partById(id);
      if (!p || arm.owned.includes(id) || meta.cores < p.cost) return;
      meta.cores -= p.cost;
      arm.owned.push(id);
      audio.play('levelup');
      mount(slot, id);
    });
  }

  private artifactsHtml() {
    const meta = this.game.meta;
    const cards = ARTIFACTS.map(a => {
      const lvl = meta.artifacts[a.id] ?? 0;
      if (!lvl) return `<div class="art locked"><div class="gem" style="--c:#333"></div><b>???</b><small>Non découvert — trouvez-le dans une salle-coffre ou sur un boss.</small></div>`;
      const cost = artifactUpgradeCost(lvl);
      const max = lvl >= ARTIFACT_MAX_LEVEL;
      const next = max ? '' : ` → ${a.value(lvl + 1)}`;
      return `<div class="art" style="--c:${a.color}"><div class="gem"></div><b>${esc(a.name)}</b><small>${esc(a.desc.replace('{v}', a.value(lvl)))}${next}</small>
        <div class="pips">${Array.from({ length: ARTIFACT_MAX_LEVEL }, (_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('')}</div>
        ${max ? '<span class="maxed">MAX</span>' : `<button class="btn small" data-art="${a.id}" ${meta.cores >= cost ? '' : 'disabled'}>Améliorer · <span class="core">${cost}</span></button>`}
      </div>`;
    }).join('');
    const sets = ARTIFACT_SETS.map(set => {
      const have = set.pieces.filter(p => (meta.artifacts[p] ?? 0) > 0).length;
      const done = have === set.pieces.length;
      const names = set.pieces.map(p => {
        const a = ARTIFACTS.find(x => x.id === p)!;
        return (meta.artifacts[p] ?? 0) > 0 ? esc(a.name) : '???';
      }).join(' · ');
      return `<div class="set ${done ? 'on' : ''}"><b>${esc(set.name)}</b> <small>${have}/${set.pieces.length}</small><p>${names}</p><p class="tip">${done ? '✓ ' : ''}${esc(set.desc)}</p></div>`;
    }).join('');
    return `<div class="art-head"><h2>Artefacts</h2><div class="points"><b class="core">${meta.cores}</b> noyaux</div></div>
      <p class="hint">Les artefacts sont permanents et actifs pour toutes les classes. Les noyaux se récoltent sur les ennemis pendant les runs.</p>
      <div class="arts">${cards}</div>
      <h3>Ensembles</h3><p class="hint">Possédez toutes les pièces d'un ensemble pour activer son bonus.</p><div class="sets">${sets}</div>`;
  }

  // ---------- Options
  /** Sous-menu des options graphiques détaillées (appliquées à chaud). */
  graphics(back: () => void) {
    const s = this.game.meta.settings;
    const g = s.gfx;
    const chk = (id: string, label: string, on: boolean, note = '') => `<label class="opt">${label} <input type="checkbox" id="${id}" ${on ? 'checked' : ''}></label>${note ? `<p class="gfx-note">${note}</p>` : ''}`;
    const caps = [0, 30, 60, 90, 120, 144, 165, 240];
    this.show(`
      <div class="panel">
        <h1>Graphismes</h1>
        <h3>Préréglage et résolution</h3>
        <label class="opt">Qualité <select id="g-q">${[['auto', 'Auto (s\'adapte aux performances)'], ['bas', 'Basse (sans post-traitement)'], ['moyen', 'Moyenne'], ['haut', 'Haute']].map(([v, n]) => `<option value="${v}" ${v === s.quality ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="opt">Échelle de rendu <input type="range" id="g-scale" min="0.5" max="1" step="0.05" value="${g.renderScale}"><output>${Math.round(g.renderScale * 100)} %</output></label>
        <label class="opt">Distance d'affichage <input type="range" id="g-dist" min="0.7" max="1.5" step="0.05" value="${g.viewDistance}"><output>${Math.round(g.viewDistance * 100)} %</output></label>
        <h3>Images par seconde</h3>
        ${chk('g-vsync', 'Synchronisation verticale', g.vsync, 'Activée : une image par rafraîchissement de l\'écran. Désactivée : le jeu calcule sans attendre l\'écran (latence un peu plus faible, plus de chauffe) ; le navigateur affiche toujours à la fréquence de l\'écran, sans déchirure.')}
        <label class="opt">Limiteur d'images <select id="g-cap">${caps.map(c => `<option value="${c}" ${c === g.fpsCap ? 'selected' : ''}>${c ? `${c} i/s` : 'Illimité'}</option>`).join('')}</select></label>
        ${chk('g-fps', 'Afficher le compteur d\'images', g.showFps)}
        <h3>Effets</h3>
        ${chk('g-retro', 'Style rétro PS1 (tramage, sommets tremblants)', s.retro)}
        ${chk('g-fxaa', 'Anticrénelage FXAA', g.fxaa, 'Adoucit les arêtes ; estompe un peu les textures en gros pixels.')}
        ${chk('g-bloom', 'Halo lumineux (bloom)', g.bloom)}
        <label class="opt">Intensité du halo <input type="range" id="g-bloomk" min="0.3" max="1.6" step="0.05" value="${g.bloomStrength}"><output>${Math.round(g.bloomStrength * 100)} %</output></label>
        ${chk('g-refl', 'Reflets des métaux et sols', g.reflections)}
        ${chk('g-blob', 'Ombres de contact sous les ennemis', g.contactShadows)}
        ${chk('g-ao', 'Occlusion ambiante (pied des murs, plafonds)', g.ambientOcclusion)}
        ${chk('g-shafts', 'Faisceaux de lumière sous les lampes', g.lightShafts)}
        ${chk('g-grade', 'Étalonnage des couleurs par zone et vignette', g.grading)}
        ${chk('g-grain', 'Grain de pellicule', g.grain)}
        <label class="opt">Densité des particules <input type="range" id="g-part" min="0.25" max="1" step="0.05" value="${g.particles}"><output>${Math.round(g.particles * 100)} %</output></label>
        <p class="hint">Les réglages s'appliquent immédiatement. Qualité basse : sans post-traitement (ni halo, ni FXAA, ni étalonnage).</p>
        <div class="row end">
          <button class="btn small" id="g-reset">Valeurs par défaut</button>
          <button class="btn primary" id="b-back">Retour</button>
        </div>
      </div>`);
    const meta = this.game.meta;
    const val = (id: string) => document.getElementById(id) as HTMLInputElement;
    const upd = (e: Event) => {
      const id = (e.target as HTMLElement).id;
      const before = { q: s.quality, scale: g.renderScale, fxaa: g.fxaa, retro: s.retro, k: g.bloomStrength, vsync: g.vsync, cap: g.fpsCap };
      s.quality = (document.getElementById('g-q') as HTMLSelectElement).value as typeof s.quality;
      g.renderScale = Number(val('g-scale').value);
      g.viewDistance = Number(val('g-dist').value);
      g.vsync = val('g-vsync').checked;
      g.fpsCap = Number((document.getElementById('g-cap') as HTMLSelectElement).value);
      g.showFps = val('g-fps').checked;
      s.retro = val('g-retro').checked;
      g.fxaa = val('g-fxaa').checked;
      g.bloom = val('g-bloom').checked;
      g.bloomStrength = Number(val('g-bloomk').value);
      g.reflections = val('g-refl').checked;
      g.contactShadows = val('g-blob').checked;
      g.ambientOcclusion = val('g-ao').checked;
      g.lightShafts = val('g-shafts').checked;
      g.grading = val('g-grade').checked;
      g.grain = val('g-grain').checked;
      g.particles = Number(val('g-part').value);
      screen.querySelectorAll('label.opt').forEach(l => {
        const i = l.querySelector('input[type=range]') as HTMLInputElement | null;
        const o = l.querySelector('output');
        if (i && o) o.textContent = `${Math.round(Number(i.value) * 100)} %`;
      });
      saveMeta(meta);
      // le post-traitement n'est reconstruit que si nécessaire
      const rebuild = before.q !== s.quality || before.scale !== g.renderScale || before.fxaa !== g.fxaa || before.retro !== s.retro;
      if (rebuild && (e.type === 'change' || id !== 'g-scale')) this.game.applyQuality();
      else this.game.applyGfx();
      if (before.vsync !== g.vsync || before.cap !== g.fpsCap) this.game.startLoop();
    };
    screen.querySelectorAll('input[type=checkbox],select').forEach(el => el.addEventListener('change', upd));
    screen.querySelectorAll('input[type=range]').forEach(el => {
      el.addEventListener('input', upd);
      el.addEventListener('change', upd);
    });
    this.bind('#g-reset', () => {
      s.gfx = { ...DEFAULT_GFX };
      s.retro = true;
      s.quality = 'auto';
      saveMeta(meta);
      this.game.applyQuality();
      this.game.startLoop();
      this.graphics(back);
    });
    this.bind('#b-back', back);
    this.onKey = e => {
      if (e.code === 'Escape') back();
    };
  }

  options(back: () => void) {
    const s = this.game.meta.settings;
    this.show(`
      <div class="panel">
        <h1>Options</h1>
        <label class="opt">Sensibilité <input type="range" id="o-sens" min="0.2" max="3" step="0.05" value="${s.sensitivity}"><output>${s.sensitivity.toFixed(2)}</output></label>
        <label class="opt">Champ de vision <input type="range" id="o-fov" min="60" max="105" step="1" value="${s.fov}"><output>${s.fov}°</output></label>
        <label class="opt">Volume général <input type="range" id="o-vol" min="0" max="1" step="0.05" value="${s.volume}"><output>${Math.round(s.volume * 100)} %</output></label>
        <label class="opt">Musique <input type="range" id="o-music" min="0" max="1" step="0.05" value="${s.musicVolume}"><output>${Math.round(s.musicVolume * 100)} %</output></label>
        <div class="row"><button class="btn" id="b-gfx">Graphismes…</button><span class="hint">Qualité, synchro verticale, limiteur d'images, effets</span></div>
        <label class="opt">Inverser l'axe vertical <input type="checkbox" id="o-inv" ${s.invertY ? 'checked' : ''}></label>
        <label class="opt">Visée à la mire (clic droit) : basculer au lieu de maintenir <input type="checkbox" id="o-aimtoggle" ${s.aimToggle ? 'checked' : ''}></label>
        <h3>Touches <small>(position physique : ZQSD en AZERTY = WASD en QWERTY)</small></h3>
        <div class="keys">${(Object.keys(ACTION_LABELS) as Action[]).map(a => `<button class="keybind" data-act="${a}"><span>${ACTION_LABELS[a]}</span><kbd>${keyName(s.keys[a])}</kbd></button>`).join('')}</div>
        <div class="row"><button class="btn small" id="b-keyreset">Touches par défaut</button></div>
        <h3>Manette <small>(disposition standard Xbox / PlayStation ; sticks : déplacement et visée)</small></h3>
        <label class="opt">Sensibilité manette <input type="range" id="o-psens" min="0.3" max="2.5" step="0.05" value="${s.padSens}"><output>${Math.round(s.padSens * 100)} %</output></label>
        <div class="keys">${(Object.keys(PAD_LABELS) as PadAction[]).map(a => `<button class="keybind" data-pad="${a}"><span>${PAD_LABELS[a]}</span><kbd>${padButtonName(s.padMap[a])}</kbd></button>`).join('')}</div>
        <div class="row"><button class="btn small" id="b-padreset">Manette par défaut</button></div>
        <h3>Commandes tactiles</h3>
        <div class="row"><button class="btn small" id="b-touchlayout">Modifier la disposition des boutons</button><button class="btn small" id="b-touchreset">Disposition par défaut</button></div>
        <h3>Accessibilité</h3>
        <label class="opt">Secousses d'écran <input type="range" id="o-shake" min="0" max="1" step="0.05" value="${s.shake}"><output>${Math.round(s.shake * 100)} %</output></label>
        <label class="opt">Visée assistée (tactile, manette) <input type="range" id="o-aim" min="0" max="1" step="0.05" value="${s.aimAssist}"><output>${Math.round(s.aimAssist * 100)} %</output></label>
        <label class="opt">Sensibilité tactile <input type="range" id="o-tsens" min="0.4" max="2.5" step="0.05" value="${s.touchSens}"><output>${Math.round(s.touchSens * 100)} %</output></label>
        <label class="opt">Lampe frontale allumée (touche L, croix haut, bouton ✦) <input type="checkbox" id="o-lamp" ${s.flashlight !== false ? 'checked' : ''}></label>
        <label class="opt">Tyroliennes extérieures (station) : certains couloirs passent par l'extérieur, en apesanteur <input type="checkbox" id="o-zip" ${s.ziplines !== false ? 'checked' : ''}></label>
        <label class="opt">Tir automatique (tactile) : tire quand un ennemi est sous le réticule <input type="checkbox" id="o-autofire" ${s.autoFire ? 'checked' : ''}></label>
        <label class="opt">Réduire les flashs lumineux <input type="checkbox" id="o-flash" ${s.reduceFlashes ? 'checked' : ''}></label>
        <label class="opt">Parasites de l'interface (contamination) <input type="checkbox" id="o-hudfx" ${s.hudGlitch !== false ? 'checked' : ''}></label>
        <label class="opt">Projectiles ennemis haute visibilité <input type="checkbox" id="o-shots" ${s.visibleShots ? 'checked' : ''}></label>
        <label class="opt">Indicateurs de menace (flèches, lasers) <input type="checkbox" id="o-threats" ${s.threats ? 'checked' : ''}></label>
        <div class="row"><button class="btn small" id="b-tuto">Revoir le tutoriel</button></div>
        <h3>Sauvegarde</h3>
        <p class="hint">Copiez ce code pour transférer votre progression (niveaux, artefacts, succès) vers un autre appareil ou navigateur.</p>
        <textarea id="o-save" rows="3" spellcheck="false" placeholder="Code de sauvegarde (NP1:…)"></textarea>
        <div class="row"><button class="btn small" id="b-export">Exporter (copier)</button><button class="btn small" id="b-import">Importer le code collé</button><span id="o-save-msg" class="hint"></span></div>
        <div class="row end">
          <button class="btn danger small" id="b-wipe">Effacer toute la progression</button>
          <button class="btn primary" id="b-back">Retour</button>
        </div>
      </div>`);
    const meta = this.game.meta;
    const upd = () => {
      s.sensitivity = Number((document.getElementById('o-sens') as HTMLInputElement).value);
      s.fov = Number((document.getElementById('o-fov') as HTMLInputElement).value);
      s.volume = Number((document.getElementById('o-vol') as HTMLInputElement).value);
      s.musicVolume = Number((document.getElementById('o-music') as HTMLInputElement).value);
      music.setVolume(s.musicVolume);
      audio.volume = s.volume;
      audio.applyVolume();
      s.invertY = (document.getElementById('o-inv') as HTMLInputElement).checked;
      s.aimToggle = (document.getElementById('o-aimtoggle') as HTMLInputElement).checked;
      s.shake = Number((document.getElementById('o-shake') as HTMLInputElement).value);
      s.aimAssist = Number((document.getElementById('o-aim') as HTMLInputElement).value);
      s.padSens = Number((document.getElementById('o-psens') as HTMLInputElement).value);
      s.touchSens = Number((document.getElementById('o-tsens') as HTMLInputElement).value);
      s.autoFire = (document.getElementById('o-autofire') as HTMLInputElement).checked;
      s.ziplines = (document.getElementById('o-zip') as HTMLInputElement).checked;
      s.flashlight = (document.getElementById('o-lamp') as HTMLInputElement).checked;
      if (this.game.run && this.game.state !== 'menu') this.game.applyFlashlight();
      this.game.input.touchSens = s.touchSens;
      s.reduceFlashes = (document.getElementById('o-flash') as HTMLInputElement).checked;
      s.visibleShots = (document.getElementById('o-shots') as HTMLInputElement).checked;
      s.hudGlitch = (document.getElementById('o-hudfx') as HTMLInputElement).checked;
      this.game.hud.fx.apply();
      s.threats = (document.getElementById('o-threats') as HTMLInputElement).checked;
      screen.querySelectorAll('label.opt').forEach(l => {
        const i = l.querySelector('input[type=range]') as HTMLInputElement | null;
        const o = l.querySelector('output');
        if (i && o) o.textContent = i.id === 'o-fov' ? `${i.value}°` : i.id === 'o-sens' ? Number(i.value).toFixed(2) : `${Math.round(Number(i.value) * 100)} %`;
      });
      saveMeta(meta);
    };
    screen.querySelectorAll('input,select').forEach(el => el.addEventListener('input', upd));
    this.bind('#b-back', () => {
      this.game.applyQuality();
      back();
    });
    this.bind('#b-gfx', () => this.graphics(() => this.options(back)));
    const msg = (t: string) => {
      const el = document.getElementById('o-save-msg');
      if (el) el.textContent = t;
    };
    this.bind('#b-export', () => {
      const code = exportSave(meta);
      (document.getElementById('o-save') as HTMLTextAreaElement).value = code;
      navigator.clipboard?.writeText(code).then(() => msg('Code copié ✓'), () => msg('Code affiché ci-dessus'));
    });
    this.bind('#b-import', () => {
      const code = (document.getElementById('o-save') as HTMLTextAreaElement).value;
      if (!code.trim()) return msg('Collez d\'abord un code.');
      if (!confirm('Remplacer la progression actuelle par celle du code ?')) return;
      if (importSave(code)) location.reload();
      else msg('Code invalide.');
    });
    this.bind('#b-tuto', el => {
      meta.tutorial = {};
      saveMeta(meta);
      el.textContent = 'Tutoriel réactivé ✓';
    });
    this.bind('#b-wipe', () => {
      if (!confirm('Effacer définitivement toute la progression (niveaux, artefacts, noyaux) ?')) return;
      resetAll();
      location.reload();
    });
    // remappage des touches
    this.bind('[data-act]', el => {
      this.capturing = el.dataset.act as Action;
      el.classList.add('wait');
      el.querySelector('kbd')!.textContent = 'Appuyez…';
    });
    this.bind('#b-keyreset', () => {
      s.keys = { ...DEFAULT_KEYS };
      saveMeta(meta);
      this.options(back);
    });
    // remappage manette : le prochain bouton pressé est attribué (échange en cas de conflit)
    this.bind('[data-pad]', el => {
      const act = el.dataset.pad as PadAction;
      el.classList.add('wait');
      el.querySelector('kbd')!.textContent = 'Bouton…';
      this.game.input.pad.capture = btn => {
        const other = (Object.keys(s.padMap) as PadAction[]).find(a => a !== act && s.padMap[a] === btn);
        if (other) s.padMap[other] = s.padMap[act];
        s.padMap[act] = btn;
        saveMeta(meta);
        this.options(back);
      };
    });
    this.bind('#b-padreset', () => {
      s.padMap = { ...DEFAULT_PAD };
      saveMeta(meta);
      this.options(back);
    });
    this.bind('#b-touchlayout', () => {
      editTouchLayout(s, () => {
        saveMeta(meta);
        this.options(back);
      });
    });
    this.bind('#b-touchreset', () => {
      s.touchLayout = {};
      applyTouchLayout(s.touchLayout);
      saveMeta(meta);
    });
    this.onKey = e => {
      if (this.capturing) {
        e.preventDefault();
        const act = this.capturing;
        this.capturing = null;
        if (e.code !== 'Escape') {
          // échange si la touche est déjà utilisée
          const other = (Object.keys(s.keys) as Action[]).find(a => a !== act && s.keys[a] === e.code);
          if (other) s.keys[other] = s.keys[act];
          s.keys[act] = e.code;
          saveMeta(meta);
        }
        this.options(back);
        return;
      }
      if (e.code === 'Escape') {
        this.game.applyQuality();
        back();
      }
    };
  }

  // ---------- Pause
  pause() {
    const g = this.game;
    const run = g.run!;
    if (run.hub) return this.hubPause();
    this.show(`
      <div class="panel">
        <h1>Pause</h1>
        <p class="sub">${esc(g.zone.name)} — étage ${run.floor} · ${formatTime(run.stats.time)}</p>
        <div class="statline">${statSummary(g.stats)}</div>
        <div class="music-pick">
          <label>♪ Exploration <select id="m-calm">${['auto', ...CALM_TRACKS].map(id => `<option value="${id}" ${g.meta.settings.musicCalm === id ? 'selected' : ''}>${id === 'auto' ? 'Automatique (selon la zone)' : esc(trackLabel(id))}</option>`).join('')}</select></label>
          <label>♪ Combat <select id="m-combat">${['auto', ...COMBAT_TRACKS].map(id => `<option value="${id}" ${g.meta.settings.musicCombat === id ? 'selected' : ''}>${id === 'auto' ? 'Automatique (selon la zone)' : esc(trackLabel(id))}</option>`).join('')}</select></label>
          <small id="m-now">${esc(music.current)}</small>
        </div>
        <div class="menu-col">
          <button class="btn primary" id="b-resume">Reprendre</button>
          <button class="btn" id="b-opt">Options</button>
          <button class="btn" id="b-quit">Sauvegarder et quitter<small>Reprise au début de l'étage</small></button>
          <button class="btn danger" id="b-abandon">Abandonner la run<small>XP convertie à 85 %</small></button>
        </div>
      </div>`);
    const resume = () => {
      this.hide();
      g.resume();
    };
    this.bind('#b-resume', resume);
    // choix des pistes : appliqué tout de suite, en fondu, et conservé
    for (const id of ['m-calm', 'm-combat']) {
      document.getElementById(id)?.addEventListener('change', () => {
        const st = g.meta.settings;
        st.musicCalm = (document.getElementById('m-calm') as HTMLSelectElement).value;
        st.musicCombat = (document.getElementById('m-combat') as HTMLSelectElement).value;
        saveMeta(g.meta);
        music.choose(st.musicCalm, st.musicCombat);
        const now = document.getElementById('m-now');
        if (now) now.textContent = music.current;
      });
    }
    this.bind('#b-opt', () => this.options(() => this.pause()));
    this.bind('#b-quit', () => {
      g.quitToTitle();
      this.title();
    });
    this.bind('#b-abandon', () => {
      if (confirm('Abandonner cette run ?')) g.abandon();
    });
    this.onKey = e => {
      if (e.code === 'KeyP' || e.code === 'Escape') resume();
    };
  }

  // ---------- Choix d'implant
  choice(options: ImplantDef[], floor: number, extractBonus: number | null = null) {
    const cards = options.map(o => `<button class="card implant" data-imp="${o.id}" style="--c:${RARITY_COLORS[o.rarity]}">
      <small class="rar">${RARITY_NAMES[o.rarity]}</small><b>${esc(o.name)}</b><p>${esc(o.desc)}</p>
      <small>Possédé : ${this.game.run!.implants[o.id] ?? 0}/${o.max}</small></button>`).join('');
    this.show(`
      <div class="panel">
        <h1>Étage ${floor} terminé</h1>
        <p class="sub">Choisissez un implant pour la suite de la run.</p>
        ${this.game.meta.tutorial.implant ? '' : '<p class="hint tuto">Les implants sont des bonus <b>temporaires</b> : ils se cumulent pendant la run et disparaissent à la mort. La progression permanente vient des points de compétence et des artefacts.</p>'}
        <div class="cards three">${cards || '<p>Aucun implant disponible.</p>'}</div>
        ${cards ? '' : '<div class="row end"><button class="btn primary" id="b-skip">Continuer</button></div>'}
        <p class="hint">Touches 1, 2, 3 pour choisir.</p>
        ${extractBonus !== null ? `<div class="extract">
          <div><b>Extraction disponible</b><small>La navette peut vous évacuer maintenant : la run se termine et l'XP gagnée reçoit <b>+${Math.round(extractBonus * 100)} %</b>. Plus vous battez de boss avant de partir, plus le bonus grandit (max +80 %).</small></div>
          <button class="btn" id="b-extract">⇪ S'extraire (+${Math.round(extractBonus * 100)} % XP)</button></div>` : ''}
      </div>`);
    this.game.meta.tutorial.implant = true;
    saveMeta(this.game.meta);
    const pick = (id: string | null) => {
      this.hide();
      this.game.chooseImplant(id);
    };
    this.bind('[data-imp]', el => pick(el.dataset.imp!));
    this.bind('#b-skip', () => pick(null));
    this.bind('#b-extract', () => {
      if (!confirm(`S'extraire maintenant ? La run se termine avec +${Math.round((extractBonus ?? 0) * 100)} % d'XP.`)) return;
      this.hide();
      this.game.extract();
    });
    this.onKey = e => {
      const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (k >= 0 && options[k]) pick(options[k].id);
    };
  }

  // ---------- Boutique (noyaux de la run)
  shop(offers: ShopOffer[], cores: () => number, buy: (i: number) => boolean, close: () => void) {
    const render = () => {
      const c = cores();
      const cards = offers.map((o, k) => {
        const imp = o.kind === 'implant' && o.id ? implantById(o.id) : null;
        const wdef = o.kind === 'weapon' && o.id ? weaponById(o.id) : null;
        const color = imp ? RARITY_COLORS[imp.rarity] : wdef ? wdef.color ?? '#fff' : o.kind === 'heal' ? '#3dff8b' : '#7df9ff';
        return `<button class="card implant ${o.sold ? 'locked' : ''}" data-buy="${k}" style="--c:${color}" ${o.sold || c < o.price ? 'disabled' : ''}>
          <small class="rar">${imp ? RARITY_NAMES[imp.rarity] : wdef ? 'Arme' : 'Service'}</small><b>${esc(o.name)}</b><p>${esc(o.desc)}</p>
          <span class="price">${o.sold ? 'Vendu' : `<span class="core">◆ ${o.price}</span>`}</span></button>`;
      }).join('');
      this.show(`<div class="panel wide">
        <h1>Boutique du marché noir</h1>
        <p class="sub">Payée avec les noyaux de cette run : ce que vous dépensez ici ne sera pas conservé au hangar.</p>
        <div class="points"><b class="core">${c}</b> noyaux disponibles</div>
        <div class="cards shop">${cards}</div>
        <div class="row end"><button class="btn primary" id="b-close">Reprendre ▸</button></div></div>`);
      this.bind('[data-buy]', el => {
        if (buy(Number(el.dataset.buy))) render();
      });
      this.bind('#b-close', done);
    };
    const done = () => {
      this.hide();
      close();
    };
    render();
    this.onKey = e => {
      if (e.code === 'Escape') done();
    };
  }

  // ---------- Autel maudit
  altar(pacts: PactDef[], pick: (id: string | null) => void) {
    const cards = pacts.map(p => `<button class="card implant pact" data-pact="${p.id}" style="--c:#b44dff">
      <small class="rar">Pacte</small><b>${esc(p.name)}</b><p class="curse">▼ ${esc(p.curse)}</p><p class="boon">▲ ${esc(p.boon)}</p></button>`).join('');
    this.show(`<div class="panel">
      <h1 style="color:#b44dff">Autel maudit</h1>
      <p class="sub">Une voix murmure une offre. Le pacte dure jusqu'à la fin de la run.</p>
      <div class="cards three">${cards}</div>
      <div class="row end"><button class="btn" id="b-refuse">Refuser</button></div></div>`);
    const done = (id: string | null) => {
      this.hide();
      pick(id);
    };
    this.bind('[data-pact]', el => done(el.dataset.pact!));
    this.bind('#b-refuse', () => done(null));
    this.onKey = e => {
      if (e.code === 'Escape') done(null);
    };
  }

  // ---------- Terminal
  terminal(title: string, text: string, isNew: boolean, close: () => void, header?: string) {
    this.show(`<div class="panel terminal">
      <p class="sub">${esc(header ?? `TERMINAL // ${isNew ? 'nouveau journal ajouté au codex' : 'journal déjà archivé'} · carte de l'étage téléchargée`)}</p>
      <h1>${esc(title)}</h1>
      <p class="log">${esc(text)}</p>
      <div class="row end"><button class="btn primary" id="b-close">Fermer</button></div></div>`);
    const done = () => {
      this.hide();
      close();
    };
    this.bind('#b-close', done);
    this.onKey = e => {
      if (e.code === 'Escape' || e.code === 'Enter') done();
    };
  }

  // ---------- Récompense de défi
  reward(options: ImplantDef[], pick: (id: string | null) => void) {
    const cards = options.map(o => `<button class="card implant" data-imp="${o.id}" style="--c:${RARITY_COLORS[o.rarity]}">
      <small class="rar">${RARITY_NAMES[o.rarity]}</small><b>${esc(o.name)}</b><p>${esc(o.desc)}</p></button>`).join('');
    this.show(`<div class="panel"><h1>Défi réussi</h1><p class="sub">Choisissez un implant offert.</p>
      <div class="cards three">${cards}</div>
      ${cards ? '' : '<div class="row end"><button class="btn primary" id="b-skip">Continuer</button></div>'}</div>`);
    const done = (id: string | null) => {
      this.hide();
      pick(id);
    };
    this.bind('[data-imp]', el => done(el.dataset.imp!));
    this.bind('#b-skip', () => done(null));
    this.onKey = e => {
      const k = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code);
      if (k >= 0 && options[k]) done(options[k].id);
    };
  }

  // ---------- Classement local
  board(zoneFilter: ZoneId | 'tous' = 'tous') {
    this.show(`<div class="panel wide"><h1>Classement local</h1>${this.boardHtml(zoneFilter)}
      <div class="row end"><button class="btn" id="b-back">Retour</button></div></div>`);
    this.bind('[data-bz]', el => this.board(el.dataset.bz as ZoneId | 'tous'));
    this.bind('#b-back', () => this.title());
    this.onKey = e => {
      if (e.code === 'Escape') this.title();
    };
  }

  private boardHtml(zoneFilter: ZoneId | 'tous') {
    const meta = this.game.meta;
    const rows = (meta.board ?? []).filter(b => zoneFilter === 'tous' || b.zone === zoneFilter).slice(0, 15);
    const tabs = [['tous', 'Toutes les zones'], ...visibleZones().map(z => [z.id, z.name])].map(([id, name]) =>
      `<button class="tab ${zoneFilter === id ? 'sel' : ''}" data-bz="${id}" style="--c:#25d8ff">${esc(name)}</button>`).join('');
    const body = rows.length ? rows.map((b, k) => {
      const c = classById(b.classId);
      return `<tr><td>${k + 1}</td><td style="color:${c.color}">${esc(c.name)}</td><td>${esc(zoneById(b.zone).name)}</td><td><b>${b.floor}</b>${b.extracted ? ' <span title="Extraction" style="color:#3dff8b">⇪</span>' : ''}</td><td>${b.score}</td><td>${b.kills}</td><td>${formatTime(b.time)}</td><td>${new Date(b.date).toLocaleDateString('fr-FR')}</td></tr>`;
    }).join('') : '<tr><td colspan="8" class="hint">Aucune run terminée pour l\'instant.</td></tr>';
    return `<div class="tabs">${tabs}</div>
      <table class="board"><tr><th>#</th><th>Classe</th><th>Zone</th><th>Étage</th><th>Score</th><th>Élim.</th><th>Durée</th><th>Date</th></tr>${body}</table>`;
  }

  // ---------- Fin de run : retour direct à la sélection, avec le rapport
  end(r: EndReport) {
    this.lastReport = r;
    this.selClass = r.classId;
    this.selZone = r.zone;
    this.report = r;
    this.game.showMenuScene(true);
    if (r.levelsGained) audio.play('levelup');
    this.prep();
  }

  // ---------- v2.0 : le Berceau
  private hangarBack: (() => void) | null = null;

  /** Menu principal quand le Berceau est actif : opérateur, coopération, options. */
  private hubTitle() {
    const run = loadRun();
    const meta = this.game.meta;
    const cont = run
      ? `<button class="btn primary" id="b-continue">Reprendre la run<small>${esc(classById(run.classId).name)} — ${esc(zoneById(run.zone).name)}, étage ${run.floor}</small></button>`
      : '';
    this.show(`
      <div class="title-wrap">
        <div class="logo"><span>NÉANT</span><em>//</em><span>PROTOCOLE</span></div>
        <p class="tagline">FPS roguelite — chaque mort vous rend plus fort.</p>
        <div class="menu-col">
          ${cont}
          <button class="btn ${run ? '' : 'primary'}" id="b-op">Rejoindre le Berceau<small>Choisir l'opérateur, puis rejoindre le vaisseau</small></button>
          <button class="btn" id="b-coop">Coopération<small>2 à 4 joueurs, hébergée par un joueur</small></button>
          <button class="btn" id="b-options">Options</button>
          <a class="btn ghost" href="../../">← Jeux</a>
        </div>
        <div class="title-stats">
          <span>Meilleur score <b>${meta.bestScore}</b></span>
          <span>Noyaux <b class="core">${meta.cores}</b></span>
          <span>Répliques <b>${meta.runs}</b></span>
          <span class="ver">v${GAME_VERSION}</span>
        </div>
        <p class="controls-hint">ZQSD/WASD · Souris · Clic : tir · Clic droit : visée · R : recharger · E : capacité · Maj : sprint · Espace : saut · F : interagir · Échap : pause</p>
      </div>`, 'title');
    this.bind('#b-continue', () => {
      if (!run) return;
      audio.unlock();
      this.hide();
      this.game.showMenuScene(false);
      this.game.continueRun(run);
    });
    this.bind('#b-op', () => {
      if (run && !confirm('Une run est en cours. Rejoindre le Berceau l\'abandonne (sans XP). Continuer ?')) return;
      if (run) clearRun();
      this.operator();
    });
    this.bind('#b-coop', () => (this.game.coop.role === 'host' ? this.coopHost() : this.game.coop.role === 'guest' ? this.coopJoin() : this.coopMenu()));
    this.bind('#b-options', () => this.options(() => this.title()));
    this.onKey = null;
  }

  /** Sélection de l'opérateur (menu principal), puis entrée dans le Berceau. */
  operator(pick?: (cls: ClassId) => void, title = 'Choisir l\'opérateur') {
    const meta = this.game.meta;
    const cards = CLASSES.map(c => {
      const prog = meta.classes[c.id];
      const pts = availablePoints(meta, c.id);
      return `<button class="card class-card ${this.selClass === c.id ? 'sel' : ''}" data-class="${c.id}" style="--c:${c.color}">
        <div class="card-head"><b>${c.name}</b><span class="lvl">Niv. ${prog.level}</span></div>
        <small class="role">${c.role}</small>
        <p>${esc(c.lore)}</p>
        ${pts > 0 ? `<span class="badge">${pts} point${pts > 1 ? 's' : ''} à dépenser</span>` : ''}
      </button>`;
    }).join('');
    this.show(`
      <div class="panel wide">
        <h1>${esc(title)}</h1>
        <div class="cards">${cards}</div>
        <div class="prep-op">
          <canvas id="p-preview" aria-label="Aperçu de l'opérateur"></canvas>
          <div>${this.loadoutHtml()}
          <div class="statline">${statSummary(computeStats(meta, this.selClass))}</div>
          <p class="hint">${pick ? 'L\'opérateur choisi est imprimé sur place.' : 'Arme, zone, tenue et compétences se règlent à bord du Berceau.'}</p></div>
        </div>
        <div class="row end">
          <button class="btn" id="b-back">Retour</button>
          <button class="btn primary" id="b-go">${pick ? 'Prendre cet opérateur ▸' : 'Entrer dans le Berceau ▸'}</button>
        </div>
      </div>`);
    const pv = new WardrobePreview(document.getElementById('p-preview') as HTMLCanvasElement);
    this.cleanup = () => pv.dispose();
    pv.set(meta.outfits?.[this.selClass] ?? DEFAULT_OUTFIT(this.selClass), classById(this.selClass).color, this.selClass);
    const back = () => (pick ? pick(this.game.run!.classId) : this.title());
    const go = () => {
      if (pick) return pick(this.selClass);
      audio.unlock();
      this.hide();
      this.game.showMenuScene(false);
      if (!meta.unlocked.includes(this.selZone)) this.selZone = 'station';
      this.game.startHub(this.selClass, this.selZone, 'menu');
    };
    this.bind('[data-class]', el => {
      this.selClass = el.dataset.class as ClassId;
      this.operator(pick, title);
    });
    this.bind('[data-loadout]', el => {
      const prog = meta.classes[this.selClass];
      const v = el.dataset.loadout as 'base' | 'alt';
      if (v === 'alt' && prog.level < classById(this.selClass).alt.level) return;
      prog.loadout = v;
      saveMeta(meta);
      this.operator(pick, title);
    });
    this.bind('#b-back', back);
    this.bind('#b-go', go);
    this.onKey = e => {
      if (e.code === 'Enter') go();
      if (e.code === 'Escape') back();
    };
  }

  /** Postes du Berceau : chaque poste ouvre l'écran correspondant en surimpression. */
  hubPanel(id: HubStationId, close: () => void) {
    const g = this.game;
    const run = g.run!;
    const done = () => {
      this.hide();
      close();
    };
    this.selClass = run.classId;
    this.selZone = run.zone;
    switch (id) {
      case 'vestiaire':
        return this.wardrobe(done);
      case 'hangar':
        this.hangarTab = 'arbre';
        return this.hangar(done, ['arbre', 'armurerie', 'artefacts']);
      case 'archives':
        this.hangarTab = 'codex';
        return this.hangar(done, ['codex']);
      case 'pertes':
        this.hangarTab = 'classement';
        return this.hangar(done, ['classement', 'succes']);
      case 'tactique':
        return this.prep(close);
      case 'stand':
        return this.operator(cls => {
          this.hide();
          close();
          g.hubSwitch(cls);
        }, 'Stand de tir — essayer un opérateur');
      case 'coursive':
        return this.terminal('Thessa-IV, orbite haute', 'En contrebas, Thessa-IV tourne lentement, couverte de nuages couleur de rouille. Le point lumineux qui la longe en orbite basse, c\'est Kessler-9. Plus bas encore, invisibles d\'ici : la colonie, puis le forage 7, puis ce que les mineurs ont ouvert.\n\nLa vitre est froide. Personne n\'a jamais demandé aux Répliques ce qu\'elles voyaient par ici.', false, close, 'COURSIVE D\'OBSERVATION // longue-vue');
      case 'labo':
        if (feature('v3') && laboOpen(this.game.meta)) return this.laboPanel(done);
        return this.terminal('Laboratoire de rétro-ingénierie', 'Cellule de confinement : vide.\nProtocole d\'étude : prêt.\nSpécimen attendu : un Cortex, bio-ordinateur de la Dérive, capturé vivant.\n\nNote de Pell, scotchée sur la vitre : « Si ça bouge quand ça arrive, je veux pas être de garde. »', false, close, 'LABORATOIRE // en attente de spécimen');
      case 'cuve':
        return this.cuvePanel(done);
      case 'antenne':
        // v3.1, étape 6 : console de l'antenne pirate (pièces, fragments, cadrans de fréquence)
        return antennaPanel({ show: h => this.show(h), bind: (sel, fn) => this.bind(sel, fn), setKey: fn => { this.onKey = fn; } }, g, done);
    }
  }

  /** v3.0 : laboratoire de rétro-ingénierie (recherches payées en échantillons de Dérive). */
  private laboPanel(done: () => void) {
    const meta = this.game.meta;
    const samples = meta.samples ?? 0;
    const n = researchCount(meta);
    const node = (r: Research) => {
      const st = researchState(meta, r);
      const label = st === 'done' ? 'Terminée' : st === 'locked' ? 'Verrouillée' : `Lancer · <b>${r.cost}</b> éch.`;
      return `<div class="labo-node ${st}">
        <div class="labo-name">${esc(r.name)}</div>
        <p>${esc(r.desc)}${r.later ? ' <em>(effet dans le Puits)</em>' : ''}</p>
        <button class="btn small ${st === 'buyable' ? 'primary' : ''}" data-res="${r.id}" ${st === 'buyable' ? '' : 'disabled'}>${label}</button>
      </div>`;
    };
    this.show(`<div class="panel wide">
      <p class="sub">LABORATOIRE // spécimen : Cortex-Archiviste · confinement stable</p>
      <h1>Rétro-ingénierie</h1>
      <div class="statline">
        <span>Échantillons de Dérive <b class="labo-samples">${samples}</b></span>
        <span>Recherches <b>${n}/${RESEARCH.length}</b></span>
      </div>
      <p class="log">« On en prélève sur les élites et les hôtes, là-bas. Ramène-m'en. Lui, il ne m'en donne pas de bon cœur. » — Pell</p>
      <div class="labo-grid">${BRANCHES.map(b => `<section class="labo-branch" style="--c:${b.color}">
        <h3>${esc(b.name)}</h3><p class="sub">${esc(b.desc)}</p>
        ${RESEARCH.filter(r => r.branch === b.id).sort((a, c) => a.rank - c.rank).map(node).join('')}
      </section>`).join('')}</div>
      ${meta.story.scenes.includes('labo:seance1') ? `<details class="labo-journal"><summary>Journal d'entretien de la cuve</summary>
        <p>Cycle 4 117 — 03 h 12 — écriture hors protocole, matrice R-${String(meta.runs + 347).padStart(4, '0')} — opérateur : P.</p>
        <p>Cycle 4 118 — 03 h 47 — écriture hors protocole, matrice R-${String(meta.runs + 348).padStart(4, '0')} — opérateur : P.</p>
        <p>Cycle 4 119 — 03 h 05 — écriture hors protocole — opérateur : P. — annotation : « elle a le droit de savoir ».</p>
        <p>Cycle 4 120 — 08 h 00 — contrôle de conformité demandé par la Superviseure Varn. Résultat : anomalie de matrice.</p>
      </details>` : ''}
      <div class="row end"><button class="btn primary" id="b-close">Fermer</button></div></div>`);
    this.bind('[data-res]', el => {
      const r = RESEARCH.find(x => x.id === el.dataset.res);
      if (!r || !buyResearch(meta, r)) return;
      saveMeta(meta);
      audio.play('levelup', 0.6);
      this.laboPanel(done);
    });
    // en fermant : la séance de Pell que l'avancement a débloquée
    const close = () => {
      const due = dueSeance(meta);
      done();
      if (due) setTimeout(() => this.game.replayScene(due), 80);
    };
    this.bind('#b-close', close);
    this.onKey = e => {
      if (e.code === 'Escape') close();
    };
  }

  /** Console de la cuve : état de la lignée de Répliques et dernier rapport. */
  private cuvePanel(done: () => void) {
    const meta = this.game.meta;
    const r = this.lastReport;
    const lost = meta.board?.filter(b => !b.extracted).length ?? 0;
    this.show(`<div class="panel">
      <p class="sub">CUVE DE RÉIMPRESSION // console de Pell</p>
      <h1>Lignée de Répliques</h1>
      <div class="statline">
        <span>Répliques déployées <b>${meta.runs}</b></span>
        <span>Pertes enregistrées <b>${lost}</b></span>
        <span>Extractions <b>${meta.lifetime.extractions}</b></span>
        <span>Noyaux <b class="core">${meta.cores}</b></span>
        <span>Meilleur score <b>${meta.bestScore}</b></span>
      </div>
      <p class="log">« Chaque copie garde ce que la précédente a appris. Pas ce qu'elle a ressenti. C'est mieux comme ça, paraît-il. » — Pell</p>
      ${r ? this.reportHtml(r) : ''}
      <div class="row end"><button class="btn primary" id="b-close">Fermer</button></div></div>`);
    screen.querySelector('#b-closerep')?.remove();
    this.bind('#b-close', done);
    this.onKey = e => {
      if (e.code === 'Escape' || e.code === 'Enter') done();
    };
  }

  /** Rapport de la run précédente, affiché au réveil dans le Berceau. */
  hubReport(r: EndReport, close: () => void) {
    this.lastReport = r;
    this.selClass = r.classId;
    this.selZone = r.zone;
    if (r.levelsGained) audio.play('levelup');
    const done = () => {
      this.hide();
      close();
    };
    this.show(`<div class="panel wide">${this.reportHtml(r)}
      <div class="row end"><button class="btn primary" id="b-close">Continuer</button></div></div>`);
    this.bind('#b-closerep', done);
    this.bind('#b-close', done);
    this.onKey = e => {
      if (e.code === 'Escape' || e.code === 'Enter') done();
    };
  }

  /** Pause dans le Berceau : aucune run n'est en jeu. */
  private hubPause() {
    const g = this.game;
    this.show(`
      <div class="panel">
        <h1>Pause</h1>
        <p class="sub">Le Berceau — prochain largage : ${esc(zoneById(g.run!.zone).name)}</p>
        <div class="menu-col">
          <button class="btn primary" id="b-resume">Reprendre</button>
          <button class="btn" id="b-opt">Options</button>
          <button class="btn" id="b-quit">Menu principal<small>Opérateur, coopération</small></button>
        </div>
      </div>`);
    const resume = () => {
      this.hide();
      g.resume();
    };
    this.bind('#b-resume', resume);
    this.bind('#b-opt', () => this.options(() => this.pause()));
    this.bind('#b-quit', () => {
      this.hide();
      g.leaveHub();
    });
    this.onKey = e => {
      if (e.code === 'KeyP' || e.code === 'Escape') resume();
    };
  }


  private reportHtml(r: EndReport) {
    const c = classById(r.classId);
    const z = zoneById(r.zone);
    const titles = { mort: 'Opérateur perdu', abandon: 'Run abandonnée', extraction: 'Extraction réussie' };
    const lines = r.xp.lines.filter(l => l.value > 0).map(l => `<tr><td>${esc(l.label)}</td><td>+${l.value}</td></tr>`).join('');
    const arts = r.artifacts.length
      ? `<div class="found">${r.artifacts.map(id => {
        const a = ARTIFACTS.find(x => x.id === id)!;
        return `<span style="--c:${a.color}">◆ ${esc(a.name)}</span>`;
      }).join('')}</div>`
      : '';
    const prog = this.game.meta.classes[r.classId];
    const need = prog.level >= MAX_CLASS_LEVEL ? 0 : xpForLevel(prog.level);
    const pts = r.levelsGained * POINTS_PER_LEVEL;
    return `
      <div class="report" style="--c:${c.color}">
        <div class="report-head">
          <h2 class="${r.outcome}">${titles[r.outcome]}</h2>
          <button class="btn small ghost" id="b-closerep">Masquer ✕</button>
        </div>
        <p class="sub">${esc(c.name)} · ${esc(z.name)} · étage ${r.floor} atteint · ${formatTime(r.stats.time)}${r.outcome === 'mort' && r.stats.killedBy ? ` · tué par <b>${esc(r.stats.killedBy)}</b>` : ''}</p>
        <div class="end-grid">
          <table class="xp">${lines}
            <tr class="mult"><td>Multiplicateur (zone, profondeur, bonus${r.outcome === 'abandon' ? ', abandon' : r.outcome === 'extraction' ? `, extraction +${Math.round(extractionBonus(r.stats.bosses) * 100)} %` : ''})</td><td>×${r.xp.mult.toFixed(2)}</td></tr>
            <tr class="total"><td>XP ${esc(c.name)}</td><td>+${r.xp.total}</td></tr>
          </table>
          <div class="end-side">
            <div class="convert ${pts ? 'on' : ''}">
              <b>+${pts}</b> point${pts > 1 ? 's' : ''} de compétence
              <small>${pts ? `${esc(c.name)} passe niveau ${r.newLevel}` : `Prochain niveau (+${POINTS_PER_LEVEL} points) dans ${need - prog.xp} XP`}</small>
            </div>
            <div class="xpbar"><div style="width:${need ? (prog.xp / need) * 100 : 100}%"></div><span>${need ? `${prog.xp} / ${need} XP` : 'max'}</span></div>
            ${r.unlocked ? `<div class="big">Nouvelle zone <b>${esc(zoneById(r.unlocked).name)}</b></div>` : ''}
            <div class="big">Score <b>${r.score}</b>${r.best ? '<em>Nouveau record !</em>' : ''}</div>
            <div class="big">Noyaux <b class="core">+${r.cores}</b></div>
            ${arts}
            ${r.achievements.length ? `<div class="achs">${r.achievements.map(a => `<span>🏆 <b>${esc(a.name)}</b> +${a.xp} XP${a.cosmetic ? ' · couleur débloquée' : ''}</span>`).join('')}</div>` : ''}
          </div>
        </div>
      </div>`;
  }
}

function statSummary(s: Stats) {
  const items: [string, string][] = [
    ['PV', String(s.maxHp)],
    ['Armure', `${Math.round(s.armor * 100)} %`],
    ['Bouclier', String(s.shieldMax)],
    ['Dégâts', `×${s.damage.toFixed(2)}`],
    ['Cadence', `×${s.fireRate.toFixed(2)}`],
    ['Critique', `${Math.round(s.critChance * 100)} %`],
    ['Vitesse', s.moveSpeed.toFixed(1)],
    ['Régén.', `${s.regen.toFixed(1)}/s`],
  ];
  if (s.lifesteal > 0) items.push(['Vol de vie', `${(s.lifesteal * 100).toFixed(1)} %`]);
  if (s.explosiveChance > 0) items.push(['Explosion', `${Math.round(s.explosiveChance * 100)} %`]);
  if (s.chainChance > 0) items.push(['Rebond', `${Math.round(s.chainChance * 100)} %`]);
  if (s.dodge > 0) items.push(['Esquive', `${Math.round(s.dodge * 100)} %`]);
  if (s.pierce > 0) items.push(['Perforation', String(s.pierce)]);
  return items.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join('');
}

/** Applique la couleur d'accent cosmétique de l'interface. */
export function applyHudColor(meta: { settings: { cosmetic: { hud: string } } }) {
  const c = COSMETICS.find(x => x.id === meta.settings.cosmetic.hud);
  const col = c && c.color && c.color !== 'prisme' ? c.color : '';
  if (col) document.documentElement.style.setProperty('--accent', col);
  else document.documentElement.style.removeProperty('--accent');
}
