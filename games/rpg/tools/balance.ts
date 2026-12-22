/**
 * Simulation d'équilibrage (outil de développement, hors jeu).
 * Usage : npx esbuild tools/balance.ts --bundle --platform=node --outfile=/tmp/balance.cjs && node /tmp/balance.cjs
 * Pour chaque étape du voyage : niveau et équipement attendus, puis N combats joués
 * « bien » (soins, faiblesses, compétences de zone) et « mal » (attaque simple seulement).
 */
import { Battle, type Combatant, type Action, skillCost } from '../src/battle/engine';
import { ENEMIES } from '../src/data/enemies';
import { SKILLS } from '../src/data/skills';
import { Party, xpForLevel } from '../src/game/party';

interface Stage {
  name: string;
  level: number;
  gear: Record<string, Record<string, string>>;
  items: Record<string, number>;
  fights: Array<{ troop: string[]; n?: number }>;
}

const G1 = {
  bram: { arme: 'epee_garde', armure: 'maille', talisman1: 'anneau_ambre' },
  sarn: { arme: 'dagues_vif', armure: 'cuir_renforce', talisman1: 'noeud_ronce' },
  ilore: { arme: 'baton_lueur', armure: 'robe_etoilee', talisman1: 'pierre_lune' },
  vesperin: { arme: 'grimoire_vent', armure: 'robe_lin', talisman1: 'pierre_lune' },
};
const G2 = {
  bram: { arme: 'lame_aube', armure: 'harnois', talisman1: 'anneau_ambre', talisman2: 'braise_scellee' },
  sarn: { arme: 'crocs_brume', armure: 'cuir_renforce', talisman1: 'plume_vent', talisman2: 'noeud_ronce' },
  ilore: { arme: 'sceptre_aube', armure: 'voile_nacre', talisman1: 'pierre_lune', talisman2: 'cloche_eveil' },
  vesperin: { arme: 'cristal_chant', armure: 'robe_etoilee', talisman1: 'pierre_lune', talisman2: 'larme_brume' },
};
const G3 = {
  bram: { arme: 'marteau_phare', armure: 'cuirasse_sel', talisman1: 'coeur_lanterne', talisman2: 'braise_scellee' },
  sarn: { arme: 'lames_maree', armure: 'manteau_ecume', talisman1: 'oeil_maree', talisman2: 'plume_vent' },
  ilore: { arme: 'baton_corail', armure: 'voile_nacre', talisman1: 'pierre_lune', talisman2: 'cloche_eveil' },
  vesperin: { arme: 'conque_chant', armure: 'voile_nacre', talisman1: 'larme_brume', talisman2: 'pierre_lune' },
};

const STAGES: Stage[] = [
  { name: 'Gardien (niv. 3)', level: 3, gear: {}, items: { rosee: 4, meche: 1 }, fights: [{ troop: ['gardien'] }] },
  {
    name: 'Bois (niv. 5)', level: 5, gear: G1, items: { rosee: 3 },
    fights: [{ troop: ['loup', 'lueur', 'lueur'] }, { troop: ['ronce', 'ronce', 'brumelin'] }, { troop: ['chauve_echo', 'chauve_echo'] }],
  },
  {
    name: 'Grotte (niv. 7)', level: 7, gear: G1, items: { rosee: 4, grande_rosee: 2, meche: 1, eau_vive: 2 },
    fights: [{ troop: ['gravillon', 'feu_glace'] }, { troop: ['chauve_echo', 'gravillon', 'chauve_echo'] }, { troop: ['echo'] }],
  },
  {
    name: 'Marais (niv. 8)', level: 8, gear: G1, items: { grande_rosee: 3, meche: 1, eau_vive: 2 },
    fights: [{ troop: ['crapaud', 'vasard', 'vasard'] }, { troop: ['ronce_marais', 'ronce_marais'] }, { troop: ['crapaud_roi'] }],
  },
  {
    name: 'Tour (niv. 10)', level: 10, gear: G2, items: { grande_rosee: 4, meche: 2, eau_vive: 3, elixir: 1 },
    fights: [{ troop: ['armure_vide', 'armure_vide'] }, { troop: ['noye', 'silure'] }, { troop: ['capitaine'] }],
  },
  {
    name: 'Côte (niv. 11)', level: 11, gear: G2, items: { grande_rosee: 4 },
    fights: [{ troop: ['loup_embrun', 'loup_embrun'] }, { troop: ['murene', 'lueur_salee'] }],
  },
  {
    name: 'Sanctuaire (niv. 13)', level: 13, gear: G3, items: { grande_rosee: 5, meche: 2, eau_vive: 3, elixir: 2 },
    fights: [
      { troop: ['ombre_muette', 'aile_silence', 'ombre_muette'] }, { troop: ['sentinelle', 'sentinelle'] },
      { troop: ['colosse_sel'] }, { troop: ['coeur'] },
    ],
  },
];

function makeParty(st: Stage): Party {
  const p = new Party();
  p.members = st.level <= 3 ? ['bram', 'sarn', 'ilore', 'vesperin'] : ['bram', 'sarn', 'ilore', 'vesperin'];
  p.items = new Map(Object.entries(st.items));
  for (const h of p.heroes) {
    h.xp = xpForLevel(st.level);
    h.gainXp(0);
    if (st.gear[h.id]) h.equip = { ...st.gear[h.id] };
    // arbre : apprend tout ce qui est possible, actifs d'abord
    for (let k = 0; k < 40; k++) {
      const n = [...h.tree].sort((a, b) => Number(b.kind === 'skill') - Number(a.kind === 'skill')).find((t) => h.nodeState(t).ok);
      if (!n) break;
      h.learn(n);
    }
    h.hp = h.maxHp;
    h.mp = h.maxMp;
  }
  return p;
}

function expected(b: Battle, actor: Combatant, id: string, tgts: Combatant[]): number {
  const sk = SKILLS[id];
  if (sk.kind !== 'phys' && sk.kind !== 'mag') return 0;
  let tot = 0;
  for (const t of tgts) {
    const a = sk.kind === 'phys' ? actor.atk : actor.mag;
    const d = sk.kind === 'phys' ? t.def : t.res;
    let dmg = (sk.power ?? 1) * (sk.hits ?? 1) * a * 1.5 * (50 / (50 + d * 2.2));
    const el = id === 'attaque' ? actor.mods.weaponElement : sk.element;
    if (el && t.weak.includes(el)) dmg *= 1.6;
    if (el && t.resist.includes(el)) dmg *= 0.5;
    tot += Math.min(dmg, t.hp * 1.1);
  }
  return tot;
}

function heroAction(b: Battle, c: Combatant, smart: boolean): Action {
  const foes = b.alive('enemy');
  const weakest = [...foes].sort((a, x) => a.hp - x.hp)[0];
  if (!smart) return { kind: 'skill', actor: c, skill: 'attaque', targets: [weakest] };
  const allies = b.heroes;
  const hurt = allies.filter((h) => h.hp > 0 && h.hp / h.maxHp < 0.5);
  const ko = allies.filter((h) => h.hp <= 0);
  const skills = c.hero!.skills.filter((id) => SKILLS[id] && c.mp >= skillCost(c, SKILLS[id].cost));
  const has = (kind: string) => skills.filter((id) => SKILLS[id].kind === kind);
  if (ko.length) {
    const rv = has('revive')[0];
    if (rv) return { kind: 'skill', actor: c, skill: rv, targets: [ko[0]] };
    if (b.party.count('meche') > 0 && c.hero!.cls !== 'tisseuse') return { kind: 'item', actor: c, item: 'meche', targets: [ko[0]] };
  }
  if (hurt.length) {
    const heals = has('heal');
    const group = heals.find((id) => SKILLS[id].target === 'allAllies');
    if (group && hurt.length >= 2) return { kind: 'skill', actor: c, skill: group, targets: allies };
    const single = heals.find((id) => SKILLS[id].target === 'ally');
    const low = [...hurt].sort((a, x) => a.hp / a.maxHp - x.hp / x.maxHp)[0];
    if (single) return { kind: 'skill', actor: c, skill: single, targets: [low] };
    if (low.hp / low.maxHp < 0.3 && c.hero!.cls !== 'tisseuse') {
      for (const it of ['elixir', 'grande_rosee', 'rosee']) if (b.party.count(it) > 0) return { kind: 'item', actor: c, item: it, targets: [low] };
    }
  }
  if (c.mp < 6 && b.party.count('eau_vive') > 0 && (c.hero!.cls === 'tisseuse' || c.hero!.cls === 'chantebrume'))
    return { kind: 'item', actor: c, item: 'eau_vive', targets: [c] };
  let best: { id: string; v: number; t: Combatant[] } = { id: 'attaque', v: expected(b, c, 'attaque', [weakest]), t: [weakest] };
  for (const id of skills) {
    const sk = SKILLS[id];
    if (sk.kind === 'buff' && sk.status?.id === 'provoc' && !c.status.has('provoc') && foes.length) {
      if (b.round % 3 === 0) return { kind: 'skill', actor: c, skill: id, targets: [c] };
      continue;
    }
    if (sk.target === 'enemy') {
      for (const f of foes) {
        const v = expected(b, c, id, [f]) - skillCost(c, sk.cost) * 0.8;
        if (v > best.v) best = { id, v, t: [f] };
      }
    } else if (sk.target === 'allEnemies') {
      const v = expected(b, c, id, foes) - skillCost(c, sk.cost) * 0.8;
      if (v > best.v) best = { id, v, t: foes };
    }
  }
  return { kind: 'skill', actor: c, skill: best.id, targets: best.t };
}

function fight(st: Stage, troop: string[], smart: boolean): { win: boolean; rounds: number; hpLeft: number } {
  const p = makeParty(st);
  const b = new Battle(p, troop);
  for (let r = 0; r < 60; r++) {
    for (const c of b.order('hero')) {
      if (b.outcome()) break;
      const s = b.startTurn(c);
      if (s.skip || c.hp <= 0) continue;
      b.resolve(heroAction(b, c, smart));
    }
    for (const e of b.order('enemy')) {
      if (b.outcome()) break;
      const s = b.startTurn(e);
      if (s.skip || e.hp <= 0) continue;
      b.resolve(b.enemyAction(e));
    }
    b.endRound();
    const o = b.outcome();
    if (o) {
      const hpLeft = b.heroes.reduce((s, h) => s + h.hp, 0) / b.heroes.reduce((s, h) => s + h.maxHp, 0);
      return { win: o === 'win', rounds: r + 1, hpLeft };
    }
  }
  return { win: false, rounds: 60, hpLeft: 0 };
}

const N = 300;
for (const st of STAGES) {
  console.log(`\n== ${st.name}`);
  const p = makeParty(st);
  console.log('  ' + p.heroes.map((h) => `${h.name} ${h.maxHp}PV atk${h.stats.atk} def${h.stats.def} mag${h.stats.mag}`).join(' · '));
  for (const f of st.fights) {
    for (const smart of [true, false]) {
      let w = 0, rounds = 0, hp = 0;
      for (let i = 0; i < N; i++) {
        const r = fight(st, f.troop, smart);
        if (r.win) w++;
        rounds += r.rounds;
        hp += r.hpLeft;
      }
      console.log(`  ${smart ? 'bien' : 'mal '} ${f.troop.join('+').padEnd(34)} victoire ${String(Math.round((w / N) * 100)).padStart(3)} %  rounds ${(rounds / N).toFixed(1).padStart(4)}  PV restants ${Math.round((hp / N) * 100)} %`);
    }
  }
  void ENEMIES;
}
