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
      // la vraie marchandise, une fois le cercle de pierres libéré
      { id: 'lame_aube', if: 'gardien_vaincu' }, { id: 'crocs_brume', if: 'gardien_vaincu' },
      { id: 'sceptre_aube', if: 'gardien_vaincu' }, { id: 'cristal_chant', if: 'gardien_vaincu' },
    ],
  },
};
