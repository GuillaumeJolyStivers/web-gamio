import type { Cond } from '../game/flags';

/** Boutiques : liste d'articles (consommables ou équipement), parfois soumis à condition. */
export interface ShopDef {
  name: string;
  keeper: string;
  stock: Array<{ id: string; if?: Cond }>;
}

export const SHOPS: Record<string, ShopDef> = {
  echoppe: {
    name: 'Échoppe de la Mèche',
    keeper: 'tobiel',
    stock: [
      { id: 'rosee' }, { id: 'sel_clair' }, { id: 'eau_vive' }, { id: 'meche' }, { id: 'braise_flacon' },
      { id: 'epee_courte' }, { id: 'epee_garde' }, { id: 'dagues_fer' }, { id: 'dagues_vif' },
      { id: 'baton_saule' }, { id: 'baton_lueur' }, { id: 'orbe_verre' }, { id: 'grimoire_vent' },
      { id: 'maille' }, { id: 'cuir' }, { id: 'robe_lin' }, { id: 'cuir_renforce' }, { id: 'robe_etoilee' },
      { id: 'anneau_ambre' }, { id: 'pierre_lune' }, { id: 'noeud_ronce' },
    ],
  },
  orrin: {
    name: 'La besace d’Orrin',
    keeper: 'orrin',
    stock: [
      { id: 'grande_rosee' }, { id: 'eau_vive' },
      { id: 'plume_vent' }, { id: 'cloche_eveil' }, { id: 'larme_brume' }, { id: 'braise_scellee' },
      { id: 'harnois' },
      // la vraie marchandise, une fois la carriole réparée
      { id: 'lame_aube', if: 'orrin_roue' }, { id: 'crocs_brume', if: 'orrin_roue' },
      { id: 'sceptre_aube', if: 'orrin_roue' }, { id: 'cristal_chant', if: 'orrin_roue' },
    ],
  },
  pilotis: {
    name: 'Le comptoir de Margolle',
    keeper: 'margolle',
    stock: [{ id: 'rosee' }, { id: 'grande_rosee' }, { id: 'sel_clair' }, { id: 'eau_vive' }, { id: 'meche' }, { id: 'braise_flacon' }],
  },
  sel: {
    name: 'Échoppe du Sel',
    keeper: 'salome',
    stock: [
      { id: 'grande_rosee' }, { id: 'eau_vive' }, { id: 'meche' }, { id: 'sel_clair' }, { id: 'elixir' },
      { id: 'conque_chant' }, { id: 'cuirasse_sel' }, { id: 'manteau_ecume' }, { id: 'voile_nacre' }, { id: 'coeur_lanterne' },
    ],
  },
};
