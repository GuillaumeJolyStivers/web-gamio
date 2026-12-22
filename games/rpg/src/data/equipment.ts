import type { Element, StatusId } from './skills';

/** Équipement : une arme, une armure, deux talismans par héros. */
export type Slot = 'arme' | 'armure' | 'talisman';
export type EquipSlot = 'arme' | 'armure' | 'talisman1' | 'talisman2';
export const EQUIP_SLOTS: EquipSlot[] = ['arme', 'armure', 'talisman1', 'talisman2'];
export const SLOT_NAMES: Record<EquipSlot, string> = { arme: 'Arme', armure: 'Armure', talisman1: 'Talisman', talisman2: 'Talisman' };

export type ClassKey = 'veilleur' | 'lamevent' | 'tisseuse' | 'chantebrume';

export interface EquipStats {
  hp?: number;
  mp?: number;
  atk?: number;
  def?: number;
  mag?: number;
  res?: number;
  spd?: number;
  crit?: number;
}

export interface EquipDef {
  id: string;
  name: string;
  slot: Slot;
  price: number;
  desc: string;
  /** Classes autorisées (toutes si absent). */
  classes?: ClassKey[];
  stats: EquipStats;
  /** Arme : élément des attaques simples. */
  element?: Element;
  /** Arme : altération infligée par les attaques simples. */
  onHit?: { status: StatusId; chance: number };
  /** Immunités. */
  immune?: StatusId[];
  /** Bonus aux soins prodigués (0.15 = +15 %). */
  healBonus?: number;
}

const V: ClassKey[] = ['veilleur'];
const L: ClassKey[] = ['lamevent'];
const T: ClassKey[] = ['tisseuse'];
const C: ClassKey[] = ['chantebrume'];

export const EQUIPMENT: Record<string, EquipDef> = {
  // Veilleur : épées
  epee_courte: { id: 'epee_courte', name: 'Épée courte', slot: 'arme', price: 60, classes: V, stats: { atk: 4 }, desc: 'Une lame honnête, sans histoire.' },
  epee_garde: { id: 'epee_garde', name: 'Épée de garde', slot: 'arme', price: 190, classes: V, stats: { atk: 8, def: 2 }, desc: 'Large garde : protège la main.' },
  lame_aube: { id: 'lame_aube', name: 'Lame d’aube', slot: 'arme', price: 440, classes: V, stats: { atk: 13 }, element: 'braise', desc: 'Ses attaques brûlent comme la braise.' },
  // Lame-Vent : dagues
  dagues_fer: { id: 'dagues_fer', name: 'Dagues de fer', slot: 'arme', price: 60, classes: L, stats: { atk: 4, spd: 1 }, desc: 'Une paire équilibrée.' },
  dagues_vif: { id: 'dagues_vif', name: 'Dagues du vif', slot: 'arme', price: 180, classes: L, stats: { atk: 7, crit: 0.05 }, desc: 'Trouvent les failles (+5 % critique).' },
  crocs_brume: { id: 'crocs_brume', name: 'Crocs de brume', slot: 'arme', price: 420, classes: L, stats: { atk: 11, spd: 2 }, onHit: { status: 'saignement', chance: 0.2 }, desc: 'Peuvent faire saigner à chaque coup.' },
  // Tisseuse : bâtons
  baton_saule: { id: 'baton_saule', name: 'Bâton de saule', slot: 'arme', price: 55, classes: T, stats: { mag: 3, atk: 2 }, desc: 'Souple et léger.' },
  baton_lueur: { id: 'baton_lueur', name: 'Bâton de lueur', slot: 'arme', price: 170, classes: T, stats: { mag: 6, res: 2 }, healBonus: 0.1, desc: 'Soins +10 %.' },
  sceptre_aube: { id: 'sceptre_aube', name: 'Sceptre d’aube', slot: 'arme', price: 400, classes: T, stats: { mag: 10, mp: 8 }, healBonus: 0.2, desc: 'Soins +20 %.' },
  // Chante-Brume : focalisateurs
  orbe_verre: { id: 'orbe_verre', name: 'Orbe de verre', slot: 'arme', price: 60, classes: C, stats: { mag: 4 }, desc: 'La brume s’y enroule docilement.' },
  grimoire_vent: { id: 'grimoire_vent', name: 'Grimoire du vent', slot: 'arme', price: 190, classes: C, stats: { mag: 8, spd: 1 }, desc: 'Les pages tournent seules.' },
  cristal_chant: { id: 'cristal_chant', name: 'Cristal chantant', slot: 'arme', price: 430, classes: C, stats: { mag: 12, mp: 10 }, desc: 'Vibre d’une note très grave.' },
  // Armures
  maille: { id: 'maille', name: 'Cotte de mailles', slot: 'armure', price: 90, classes: V, stats: { def: 6 }, desc: 'Lourde mais sûre.' },
  harnois: { id: 'harnois', name: 'Harnois de veille', slot: 'armure', price: 280, classes: V, stats: { def: 11, hp: 20 }, desc: 'Forgé pour les longues nuits.' },
  cuir: { id: 'cuir', name: 'Veste de cuir', slot: 'armure', price: 70, classes: ['lamevent', 'veilleur'], stats: { def: 4, spd: 1 }, desc: 'Ne gêne pas les mouvements.' },
  cuir_renforce: { id: 'cuir_renforce', name: 'Cuir renforcé', slot: 'armure', price: 210, classes: ['lamevent', 'veilleur'], stats: { def: 7, spd: 2 }, desc: 'Cousu de plaques fines.' },
  robe_lin: { id: 'robe_lin', name: 'Robe de lin', slot: 'armure', price: 60, classes: ['tisseuse', 'chantebrume'], stats: { def: 2, res: 4 }, desc: 'Simple et fraîche.' },
  robe_etoilee: { id: 'robe_etoilee', name: 'Robe étoilée', slot: 'armure', price: 230, classes: ['tisseuse', 'chantebrume'], stats: { def: 4, res: 8, mp: 6 }, desc: 'Brodée de fils d’argent.' },
  // Talismans (tous)
  anneau_ambre: { id: 'anneau_ambre', name: 'Anneau d’ambre', slot: 'talisman', price: 80, stats: { hp: 20 }, desc: 'PV +20.' },
  pierre_lune: { id: 'pierre_lune', name: 'Pierre de lune', slot: 'talisman', price: 110, stats: { res: 5 }, desc: 'Résistance magique +5.' },
  noeud_ronce: { id: 'noeud_ronce', name: 'Nœud de ronce', slot: 'talisman', price: 100, stats: {}, immune: ['poison'], desc: 'Immunise contre le poison.' },
  plume_vent: { id: 'plume_vent', name: 'Plume de vent', slot: 'talisman', price: 130, stats: { spd: 3 }, desc: 'Vitesse +3.' },
  cloche_eveil: { id: 'cloche_eveil', name: 'Clochette d’éveil', slot: 'talisman', price: 140, stats: {}, immune: ['sommeil'], desc: 'Immunise contre le sommeil.' },
  larme_brume: { id: 'larme_brume', name: 'Larme de brume', slot: 'talisman', price: 130, stats: { mp: 12 }, desc: 'Lueur +12.' },
  braise_scellee: { id: 'braise_scellee', name: 'Braise scellée', slot: 'talisman', price: 150, stats: { atk: 2, mag: 2 }, immune: ['gel'], desc: 'Immunise contre le gel. ATQ et MAG +2.' },
  // Trouvailles de l'archipel (coffres des donjons, Port-Sel)
  marteau_phare: { id: 'marteau_phare', name: 'Marteau du phare', slot: 'arme', price: 720, classes: V, stats: { atk: 19, def: 3 }, desc: 'Lourd comme une nuit de tempête.' },
  lames_maree: { id: 'lames_maree', name: 'Lames de marée', slot: 'arme', price: 700, classes: L, stats: { atk: 16, spd: 4, crit: 0.05 }, element: 'givre', desc: 'Froides comme le large. Critique +5 %.' },
  baton_corail: { id: 'baton_corail', name: 'Bâton de corail', slot: 'arme', price: 680, classes: T, stats: { mag: 15, mp: 14 }, healBonus: 0.3, desc: 'Soins +30 %.' },
  conque_chant: { id: 'conque_chant', name: 'Conque chantante', slot: 'arme', price: 700, classes: C, stats: { mag: 18, mp: 16 }, desc: 'On y entend la mer, et autre chose.' },
  cuirasse_sel: { id: 'cuirasse_sel', name: 'Cuirasse de sel', slot: 'armure', price: 520, classes: V, stats: { def: 16, hp: 45 }, desc: 'Le sel l’a rendue dure comme la pierre.' },
  manteau_ecume: { id: 'manteau_ecume', name: 'Manteau d’écume', slot: 'armure', price: 460, classes: ['lamevent', 'veilleur'], stats: { def: 10, spd: 4, res: 4 }, desc: 'Léger, il sèche en un instant.' },
  voile_nacre: { id: 'voile_nacre', name: 'Voile de nacre', slot: 'armure', price: 480, classes: ['tisseuse', 'chantebrume'], stats: { def: 7, res: 13, mp: 12 }, desc: 'Irisé comme l’intérieur d’un coquillage.' },
  coeur_lanterne: { id: 'coeur_lanterne', name: 'Cœur de lanterne', slot: 'talisman', price: 360, stats: { hp: 50, res: 5 }, desc: 'Une braise tiède enfermée dans du verre.' },
  oeil_maree: { id: 'oeil_maree', name: 'Œil de marée', slot: 'talisman', price: 340, stats: { spd: 4, crit: 0.06 }, desc: 'Vitesse +4, critique +6 %.' },
};

export function canEquip(def: EquipDef, cls: ClassKey): boolean {
  return !def.classes || def.classes.includes(cls);
}

export function slotOf(s: EquipSlot): Slot {
  return s === 'talisman1' || s === 'talisman2' ? 'talisman' : s;
}
