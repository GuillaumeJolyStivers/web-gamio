import { tr } from '../core/i18n';
// v3.1 étape 2 — Armurerie : accessoires des armes de classe.
//
// Chaque arme de classe (arme de départ et arme alternative des cinq classes ; Commando : montage identique sur ses deux armes, sans viseur) a des emplacements :
// - armes à feu : viseur, canon, poignée, crosse, chargeur ;
// - armes de mêlée (Juggernaut) : tête, manche, vérins.
// Chaque emplacement reçoit une pièce : « d'origine » (aucun effet, le modèle d'origine de l'arme) ou un
// accessoire avec ses avantages et ses défauts (ex. canon long : +dégâts, −cadence). Une pièce achetée
// (noyaux) sert à toutes les armes de sa famille ; chaque arme garde son propre montage.
// Le montage change aussi l'arme à l'écran : voir game/weaponParts.ts (modèles) et game/viewmodel.ts.
import type { ClassId, WeaponDef } from './classes';

export type GunSlot = 'viseur' | 'canon' | 'poignee' | 'crosse' | 'chargeur';
export type MeleeSlot = 'tete' | 'manche' | 'verins';
export type ModSlot = GunSlot | MeleeSlot;
export type ModFamily = 'gun' | 'melee';

export const GUN_SLOTS: GunSlot[] = ['viseur', 'canon', 'poignee', 'crosse', 'chargeur'];
export const MELEE_SLOTS: MeleeSlot[] = ['tete', 'manche', 'verins'];
export const SLOT_NAMES: Record<ModSlot, string> = {
  viseur: 'Viseur', canon: 'Canon', poignee: 'Poignée', crosse: 'Crosse', chargeur: 'Chargeur',
  tete: 'Tête de frappe', manche: 'Manche', verins: 'Vérins',
};

/**
 * Effets d'une pièce, en multiplicateurs relatifs (+0,15 = +15 %).
 * - damage : dégâts par coup ; rpm : cadence (ou vitesse de frappe en mêlée) ; mag : capacité du chargeur ;
 * - reload : durée de rechargement (négatif = plus rapide) ; spread : dispersion ; recoil : recul ;
 * - range : portée (allonge en mêlée) ; zoom : grossissement en visée ;
 * - adsSpeed : vitesse de mise en visée ; adsMove : vitesse de déplacement en visée.
 * `scope` : le viseur est une lunette (vue dans l'optique en visée), `holo` : il n'en est pas une.
 */
export interface ModFx {
  damage?: number;
  rpm?: number;
  mag?: number;
  reload?: number;
  spread?: number;
  recoil?: number;
  range?: number;
  zoom?: number;
  adsSpeed?: number;
  adsMove?: number;
  scope?: boolean;
}

export interface ModPart {
  id: string;
  slot: ModSlot;
  name: string;
  /** Une phrase d'ambiance (les chiffres sont affichés à part). */
  desc: string;
  cost: number;
  fx: ModFx;
}

/** Pièce « d'origine » de chaque emplacement : aucun effet, modèle d'origine de l'arme. */
export const STD = 'std';

export const MOD_PARTS: ModPart[] = [
  // --- Viseurs
  { id: 'v-reflex', slot: 'viseur', name: 'Point rouge compact', cost: 450, desc: 'Un point lumineux sans cadre : on épaule plus vite, on voit moins loin.', fx: { adsSpeed: 0.35, zoom: -0.45 } },
  { id: 'v-holo', slot: 'viseur', name: 'Mire holographique', cost: 450, desc: 'La mire standard des Répliques : cadre large, grossissement modéré, pas de lunette.', fx: { scope: false } },
  { id: 'v-lunette', slot: 'viseur', name: 'Lunette ×3,5', cost: 1600, desc: 'Optique de tireur : on vise dans la lunette, lentement, et on se déplace moins vite.', fx: { scope: true, adsSpeed: -0.35, adsMove: -0.2, spread: -0.15 } },
  // --- Canons
  { id: 'c-long', slot: 'canon', name: 'Canon long', cost: 900, desc: 'Plus de longueur, plus de vitesse à la bouche : chaque coup porte plus, la cadence baisse.', fx: { damage: 0.15, rpm: -0.12, range: 0.25, adsSpeed: -0.1 } },
  { id: 'c-court', slot: 'canon', name: 'Canon court', cost: 700, desc: 'Plus maniable, plus nerveux : la cadence monte, la précision et les dégâts baissent.', fx: { rpm: 0.12, damage: -0.08, spread: 0.2, adsSpeed: 0.15, range: -0.15 } },
  { id: 'c-frein', slot: 'canon', name: 'Frein de bouche', cost: 800, desc: 'Les gaz partent sur les côtés : moins de recul, un peu moins de dégâts.', fx: { recoil: -0.35, spread: -0.1, damage: -0.05 } },
  // --- Poignées
  { id: 'p-verticale', slot: 'poignee', name: 'Poignée verticale', cost: 600, desc: 'La main avant tient l\'arme : moins de recul, mise en visée plus lente.', fx: { recoil: -0.25, adsSpeed: -0.1 } },
  { id: 'p-angle', slot: 'poignee', name: 'Poignée d\'angle', cost: 600, desc: 'Le poignet reste droit : on épaule plus vite, l\'arme bouge un peu plus.', fx: { adsSpeed: 0.25, recoil: 0.08 } },
  { id: 'p-stab', slot: 'poignee', name: 'Stabilisateur', cost: 1100, desc: 'Un contrepoids gyroscopique : tirs groupés, mais on se déplace moins vite en visée.', fx: { spread: -0.3, adsMove: -0.15 } },
  // --- Crosses
  { id: 's-lourde', slot: 'crosse', name: 'Crosse lourde', cost: 700, desc: 'Bien calée dans l\'épaule : le recul fond, l\'arme se lève plus lentement.', fx: { recoil: -0.3, adsSpeed: -0.12, adsMove: -0.08 } },
  { id: 's-squelette', slot: 'crosse', name: 'Crosse squelette', cost: 700, desc: 'Allégée au maximum : visée et déplacements rapides, plus de recul.', fx: { adsSpeed: 0.2, adsMove: 0.15, recoil: 0.15 } },
  { id: 's-pliante', slot: 'crosse', name: 'Crosse repliée', cost: 500, desc: 'Repliée contre la carcasse : l\'arme se manie comme un pistolet, mais tire moins juste.', fx: { adsSpeed: 0.3, adsMove: 0.2, spread: 0.25, recoil: 0.2 } },
  // --- Chargeurs
  { id: 'm-etendu', slot: 'chargeur', name: 'Chargeur étendu', cost: 800, desc: 'Plus de munitions, plus de poids à remettre en place.', fx: { mag: 0.4, reload: 0.2 } },
  { id: 'm-rapide', slot: 'chargeur', name: 'Chargeur à languette', cost: 700, desc: 'Une languette pour l\'arracher : rechargement éclair, un peu moins de capacité.', fx: { reload: -0.3, mag: -0.15 } },
  { id: 'm-tambour', slot: 'chargeur', name: 'Chargeur tambour', cost: 1500, desc: 'Deux fois plus de munitions, une arme lourde et lente à recharger.', fx: { mag: 1, reload: 0.45, adsSpeed: -0.15, adsMove: -0.05 } },
  // --- Mêlée (Juggernaut) : têtes de frappe
  { id: 't-lourde', slot: 'tete', name: 'Tête lestée', cost: 900, desc: 'Du tungstène coulé dans la masse : chaque coup écrase, les coups s\'espacent.', fx: { damage: 0.22, rpm: -0.15 } },
  { id: 't-lame', slot: 'tete', name: 'Arêtes tranchantes', cost: 800, desc: 'Des arêtes affûtées au lieu d\'une surface plane : on frappe plus vite, moins fort.', fx: { rpm: 0.15, damage: -0.1 } },
  // --- Mêlée : manches
  { id: 'h-long', slot: 'manche', name: 'Manche allongé', cost: 700, desc: 'Plus de bras de levier : l\'allonge augmente, le geste est plus lent.', fx: { range: 0.3, rpm: -0.08 } },
  { id: 'h-court', slot: 'manche', name: 'Manche court', cost: 600, desc: 'Tenu au plus près : des coups rapides, une allonge réduite.', fx: { rpm: 0.12, range: -0.15 } },
  // --- Mêlée : vérins
  { id: 'r-renfort', slot: 'verins', name: 'Vérins renforcés', cost: 1000, desc: 'Plus de pression dans les pistons : plus de dégâts, une frappe un peu plus lente.', fx: { damage: 0.12, rpm: -0.06 } },
  { id: 'r-rapide', slot: 'verins', name: 'Vérins à détente rapide', cost: 1000, desc: 'Des pistons qui reviennent aussitôt : la cadence de frappe monte.', fx: { rpm: 0.18, damage: -0.04 } },
];

export const partById = (id: string) => MOD_PARTS.find(p => p.id === id);

export type WeaponKey = `${ClassId}:${'base' | 'alt'}`;
export type Fit = Partial<Record<ModSlot, string>>;

/** Sauvegarde de l'armurerie (meta.armory). */
export interface ArmorySave {
  /** Pièces achetées (valables pour toutes les armes de leur famille). */
  owned: string[];
  /** Montage de chaque arme de classe. */
  fit: Partial<Record<WeaponKey, Fit>>;
}

export const emptyArmory = (): ArmorySave => ({ owned: [], fit: {} });

export const familyOf = (w: WeaponDef): ModFamily => (w.kind === 'melee' ? 'melee' : 'gun');
/**
 * Emplacements d'une arme. Akimbo (Commando) : pas de viseur (pas de visée à la mire, le clic droit est le
 * tir croisé) ; les autres pièces se montent sur les deux armes, identiques.
 */
export const slotsFor = (w: WeaponDef): ModSlot[] => (familyOf(w) === 'melee' ? MELEE_SLOTS : w.akimbo ? GUN_SLOTS.filter(s => s !== 'viseur') : GUN_SLOTS);
export const partsFor = (slot: ModSlot) => MOD_PARTS.filter(p => p.slot === slot);

/** L'arme d'origine a-t-elle une lunette ? (Aiguille du Spectre) */
/** (comparaison sur le nom source ET sur sa traduction : le nom affiché change avec la langue) */
export const nativeScope = (w: WeaponDef) => w.kind === 'rail' && w.name !== 'Fusil à fléchettes Écho' && w.name !== tr('Fusil à fléchettes Écho');

/** Effets cumulés d'un montage. */
export function fitFx(fit: Fit | undefined): ModFx {
  const out: ModFx = {};
  for (const id of Object.values(fit ?? {})) {
    const p = id && id !== STD ? partById(id) : undefined;
    if (!p) continue;
    for (const [k, v] of Object.entries(p.fx) as [keyof ModFx, number | boolean][]) {
      if (typeof v === 'number') (out as Record<string, number>)[k] = ((out as Record<string, number>)[k] ?? 0) + v;
      else (out as Record<string, boolean>)[k] = v;
    }
  }
  return out;
}

/**
 * Arme montée : l'arme de classe avec les effets de ses pièces (champs ads*, zoom, scope en plus).
 * Les multiplicateurs ne descendent jamais sous 20 % de la valeur d'origine.
 */
export function applyFit(w: WeaponDef, fit: Fit | undefined): WeaponDef {
  const clean: Fit = {};
  for (const s of slotsFor(w)) {
    const id = fit?.[s];
    if (id && id !== STD && partById(id)?.slot === s) clean[s] = id;
  }
  if (!Object.keys(clean).length) return w;
  const fx = fitFx(clean);
  const m = (v: number | undefined) => Math.max(0.2, 1 + (v ?? 0));
  const sight = clean.viseur ? partById(clean.viseur) : undefined;
  const scope = sight ? !!sight.fx.scope : nativeScope(w);
  return {
    ...w,
    damage: w.damage * m(fx.damage),
    rpm: w.rpm * m(fx.rpm),
    mag: Math.max(1, Math.round(w.mag * m(fx.mag))),
    reload: w.reload * m(fx.reload),
    spread: w.spread * m(fx.spread),
    recoil: w.recoil * m(fx.recoil),
    recoilMul: m(fx.recoil),
    range: w.range * m(fx.range),
    adsZoom: m(fx.zoom),
    adsSpeed: m(fx.adsSpeed),
    adsMove: m(fx.adsMove),
    scope,
    mods: clean,
  };
}
