import { check, type Cond, getFlag } from '../game/flags';
import { party } from '../game/party';

/** Journal de quêtes : chaque quête montre la première étape dont la condition est vraie. */
export interface QuestDef {
  id: string;
  title: string;
  main?: boolean;
  /** Apparaît dans le journal quand c'est vrai (toujours si absent). */
  start?: Cond;
  done: Cond;
  steps: Array<[Cond | null, string | (() => string)]>;
}

export const QUESTS: QuestDef[] = [
  {
    id: 'lanternes',
    title: 'Les trois Lanternes',
    main: true,
    done: 'lanterne_sanctuaire',
    steps: [
      ['!quete_lanternes', 'Parler à Odon le scribe, dans la maison au toit bleu de Vieille-Mèche.'],
      ['groupe:taille<4', () => `Rassembler Sarn, Ilore et Vesperin sur la place du hameau (${party.members.length}/4).`],
      ['!gardien_vaincu', 'Traverser la Lisière des Chuchotis : le cercle de pierres retient la brume.'],
      ['!lanterne_grotte', 'Rallumer la Lanterne de la Grotte des Échos, au nord du Bois des Murmures.'],
      ['!lanterne_tour', 'Rallumer la Lanterne de la Tour Engloutie, au nord du Marais des Pilotis.'],
      [null, 'Rallumer la Lanterne du Sanctuaire Muet, sur l’île au large de Port-Sel.'],
    ],
  },
  {
    id: 'toupie',
    title: 'La toupie de Pipo',
    start: 'pipo_toupie',
    done: 'toupie_rendue',
    steps: [
      ['item:toupie>=1', 'Rapporter sa toupie à Pipo, sur la place du hameau.'],
      [null, 'Retrouver la toupie de Pipo, tout au nord-ouest de la Lisière.'],
    ],
  },
  {
    id: 'herbes',
    title: 'Les herbes de lune',
    start: 'brunelle_herbes',
    done: 'herbes_rendues',
    steps: [
      ['item:herbe_lune>=3', 'Rapporter les trois herbes de lune à Grand-mère Brunelle.'],
      [null, () => `Cueillir des herbes de lune dans le Marais des Pilotis (${party.count('herbe_lune')}/3).`],
    ],
  },
  {
    id: 'roue',
    title: 'La carriole d’Orrin',
    start: 'orrin_roue_demande',
    done: 'orrin_roue',
    steps: [
      ['item:roue>=1', 'Rapporter la roue à Orrin, dans la Lisière.'],
      [null, 'Retrouver la roue de la carriole d’Orrin, dans le Bois des Murmures.'],
    ],
  },
  {
    id: 'steles',
    title: 'Les stèles d’Odon',
    start: 'odon_steles',
    done: 'steles_rendues',
    steps: [
      ['steles>=3', 'Montrer les trois inscriptions recopiées à Odon.'],
      [null, () => `Recopier les stèles de l’archipel : bois, grotte, tour (${Number(getFlag('steles')) || 0}/3).`],
    ],
  },
  {
    id: 'crapaud',
    title: 'Le Crapaud-roi',
    start: 'q_crapaud',
    done: 'crapaud_recompense',
    steps: [
      ['crapaud_roi_vaincu', 'Annoncer la nouvelle à Margolle, à l’auberge des Pilotis.'],
      [null, 'Faire taire le Crapaud-roi, au nord-est du marais.'],
    ],
  },
  {
    id: 'huile',
    title: 'Le feu du vieux phare',
    start: 'q_huile',
    done: 'huile_rendue',
    steps: [
      ['item:huile>=1', 'Rapporter l’huile à Maëlle, au vieux phare de Port-Sel.'],
      [null, 'Trouver une jarre d’huile claire dans la Tour Engloutie.'],
    ],
  },
];

export interface QuestView {
  def: QuestDef;
  done: boolean;
  step: string;
}

/** Quêtes visibles dans le journal : en cours d'abord, puis terminées. */
export function questLog(): QuestView[] {
  const out: QuestView[] = [];
  for (const q of QUESTS) {
    if (!check(q.start)) continue;
    const done = check(q.done);
    const s = q.steps.find(([c]) => check(c));
    const raw = s?.[1] ?? '';
    out.push({ def: q, done, step: done ? 'Terminée.' : typeof raw === 'function' ? raw() : raw });
  }
  return out.sort((a, b) => Number(a.done) - Number(b.done));
}
