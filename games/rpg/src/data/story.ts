import type { Dialogue } from './dialogues';

/**
 * Trame principale et quêtes (étape 8).
 * Drapeaux principaux : quete_lanternes · groupe:<héros> · gardien_vaincu · echo_vaincu ·
 * lanterne_grotte · capitaine_vaincu · lanterne_tour · coeur_vaincu · lanterne_sanctuaire.
 * Quêtes : pipo_toupie/toupie_rendue · brunelle_herbes/herbes_rendues · orrin_roue_demande/orrin_roue ·
 * odon_steles/steles/steles_rendues · q_crapaud/crapaud_roi_vaincu/crapaud_recompense · q_huile/huile_rendue.
 */
export const STORY: Record<string, Dialogue> = {
  // ------------------------------------------------------------------ Vieille-Mèche

  odon: {
    who: 'odon',
    start: [
      ['!quete_lanternes', 'first'],
      [['steles>=3', '!steles_rendues'], 'steles'],
      ['lanterne_tour', 'deux'],
      ['lanterne_grotte', 'une'],
      ['groupe:taille<4', 'rassemble'],
      [null, 'after'],
    ],
    nodes: {
      first: {
        lines: ['Silence, je recopie. Ah, c’est toi. Tant mieux, j’ai une question.', 'Combien de Lanternes crois-tu qu’il reste sur l’archipel ?'],
        choices: [
          { text: 'Trois.', next: 'trois' },
          { text: 'Aucune.', next: 'aucune' },
          { text: 'Je ne sais pas.', next: 'sais' },
        ],
      },
      trois: { lines: ['Trois ! C’est aussi ce que disent mes vieux registres.'], next: 'liste' },
      aucune: { lines: ['Pessimiste. Mes registres en comptent trois, cachées là où plus personne n’ose aller.'], next: 'liste' },
      sais: { lines: ['Personne ne sait, c’est bien le problème. Mes registres en mentionnent trois.'], next: 'liste' },
      liste: {
        lines: [
          'La Grotte des Échos, la Tour Engloutie et le Sanctuaire Muet.',
          'Tant qu’elles dorment, la brume avance. Elle a déjà mangé deux hameaux sur la côte, et le chant des oiseaux depuis l’hiver dernier.',
          'La Lanterne de notre place est la mère des trois autres. Rallume-les, et elle brillera de nouveau. Toi, tu es Veilleur : c’est ton métier, non ?',
          '@hero Garder une flamme, oui. Pas traverser l’archipel.',
          'Alors ne pars pas seul. Sarn manie les lames, Ilore recoud les blessures, et Vesperin… Vesperin parle à la brume. Va les trouver, sur la place.',
          'Et une dernière chose : en chemin, cherche les stèles gravées. Recopie-les pour moi. Les mots aussi, ça se perd dans la brume.',
        ],
        set: { quete_lanternes: true, odon_steles: true },
      },
      rassemble: {
        lines: ['Sarn, Ilore, Vesperin. Les trois sur la place. La route de l’est ne pardonne pas aux voyageurs solitaires.'],
      },
      after: {
        lines: ['La Grotte des Échos, la Tour Engloutie, le Sanctuaire Muet.', 'Je te les répète, au cas où la brume t’aurait mangé la mémoire.'],
        next: 'steles_info',
      },
      une: {
        lines: [
          'Bram ! Cette nuit, la Lanterne de la place a battu comme un cœur. Une fois, très fort.',
          'J’ai tout noté. La Grotte des Échos brûle de nouveau, n’est-ce pas ? Reste la Tour Engloutie, au-delà du marais.',
        ],
        next: 'steles_info',
      },
      deux: {
        lines: [
          'Deux battements, maintenant. Les enfants dansaient autour de la Lanterne sans savoir pourquoi.',
          'Le Sanctuaire Muet se dresse sur une île au large de Port-Sel. C’est de là que vient la brume. Mes registres ne disent rien de plus : la page est blanche, comme effacée.',
        ],
        next: 'steles_info',
      },
      steles_info: {
        lines: [],
        choices: [
          { text: 'Les stèles ?', next: 'steles_compte', if: '!steles_rendues' },
          { text: 'À bientôt.', next: 'bye' },
        ],
      },
      steles_compte: {
        lines: ['Trois stèles, d’après mes registres : une dans les bois, une sous la terre, une sous l’eau. Recopie-les toutes, et je te récompenserai.'],
      },
      steles: {
        lines: [
          'Tu as recopié les trois stèles ? Fais voir, fais voir !',
          '« Nous avons fait taire la mer. » « La mer s’est tue en nous. » « Qui rendra sa voix au silence ? »',
          'Par mes encres… La brume n’est pas une malédiction. C’est une voix qu’on a fait taire, il y a très longtemps.',
          'Prends ceci. Et souviens-toi de ces mots, quand tu seras au Sanctuaire.',
        ],
        set: { steles_rendues: true },
        action: 'xp:120;gold:200',
      },
      bye: { lines: ['Reviens entier. Je déteste raturer.'] },
    },
  },

  sarn: {
    who: 'sarn',
    start: [['quete_lanternes', 'join'], ['sarn_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Hé, le Veilleur. Tu as vu le ciel, ce matin ?', 'La brume monte plus tôt chaque jour. Elle avale les sons, d’abord. Ensuite, les gens.'],
        choices: [
          { text: 'Tu crois qu’elle est vivante ?', next: 'vivante', set: { sarn_met: true } },
          { text: 'Les Lanternes la retiendront.', next: 'lanternes', set: { sarn_met: true } },
          { text: 'Je n’ai pas peur.', next: 'peur', set: { sarn_met: true } },
        ],
      },
      vivante: { lines: ['Vivante, non. Affamée, oui.', 'Il y a une différence. Mais elle est mince.'] },
      lanternes: { lines: ['Les Lanternes sont éteintes, Bram. Toutes.', 'À moins que quelqu’un se décide enfin à les rallumer…'] },
      peur: { lines: ['Tant mieux. Moi, si. C’est pour ça que mes lames sont toujours affûtées.'] },
      after: { lines: ['Si tu pars vers la forêt, préviens-moi.', 'Je ne laisse personne marcher seul dans la brume.'] },
      join: {
        lines: [
          'Odon t’a parlé des Lanternes, hein ? Ça se lit sur ta figure : tu as l’air d’un homme qui vient d’accepter une très mauvaise idée.',
          'Je viens. Quelqu’un doit couvrir tes arrières, et tes arrières sont larges.',
        ],
        action: 'join:sarn',
      },
    },
  },

  ilore: {
    who: 'ilore',
    start: [['quete_lanternes', 'join'], ['ilore_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Bonsoir, Bram. Tu as l’air de quelqu’un qui n’a pas dormi depuis trois lunes.'],
        choices: [
          { text: 'Je vais bien.', next: 'bien', set: { ilore_met: true } },
          { text: 'C’est vrai, je suis épuisé.', next: 'fatigue', set: { ilore_met: true } },
        ],
      },
      bien: { lines: ['Menteur. Mais un menteur poli, c’est déjà ça.'] },
      fatigue: {
        lines: ['Viens là. Ne bouge pas.', '@ Une chaleur douce coule de ses mains, comme une lampe qu’on approche.', 'Voilà. Ça ne remplace pas le sommeil, mais ça aide à marcher.'],
        action: 'repos',
      },
      after: { lines: ['Si tu croises des blessés, envoie-les-moi.', 'Ou mieux : ramène-les-moi entiers.'] },
      join: {
        lines: [
          'Les trois Lanternes… Ma mère disait qu’elles tissaient la lumière entre les îles, comme un métier à tisser tend ses fils.',
          'Si quelqu’un doit recoudre ce ciel, autant que ce soit une Tisseuse. Je prends mon sac.',
        ],
        action: 'join:ilore',
      },
    },
  },

  vesperin: {
    who: 'vesperin',
    start: [
      [['vesperin_enigme', 'quete_lanternes'], 'join'],
      ['vesperin_enigme', 'after'],
      ['vesperin_essais>=1', 'again'],
      [null, 'first'],
    ],
    nodes: {
      first: {
        lines: ['Ah, un auditeur.', 'Dis-moi, Veilleur : qu’est-ce qui grandit quand on le partage, et meurt quand on le garde pour soi ?'],
        next: 'choix',
      },
      again: { lines: ['Alors, cette énigme ? Ce qui grandit quand on le partage…'], next: 'choix' },
      choix: {
        lines: [],
        choices: [
          { text: 'L’or.', next: 'or', set: { vesperin_essais: { add: 1 } } },
          { text: 'Une flamme.', next: 'juste', set: { vesperin_enigme: true } },
          { text: 'Un secret.', next: 'secret', set: { vesperin_essais: { add: 1 } } },
        ],
      },
      or: { lines: ['L’or ? L’or ne grandit jamais. Il change seulement de poche.'], next: 'retry' },
      secret: { lines: ['Un secret partagé meurt, au contraire. Presque, presque.'], next: 'retry' },
      retry: { lines: ['Reviens quand la réponse te brûlera les doigts.'] },
      juste: {
        lines: ['Une flamme. Allume une bougie à une autre : aucune des deux ne perd rien.', 'Tu feras peut-être un bon gardien de Lanterne, finalement.'],
        choices: [
          { text: 'Viens avec nous, Vesperin.', next: 'join', if: 'quete_lanternes' },
          { text: 'Merci pour l’énigme.', next: 'merci' },
        ],
      },
      merci: { lines: ['Merci à toi. Les bonnes réponses sont rares, par ici.'] },
      after: { lines: ['La brume chante, tu sais. Une note grave, très lente.', 'Un jour, je trouverai la note qui lui répond.'] },
      join: {
        lines: [
          'Les Lanternes ? Alors c’est maintenant que tout commence.',
          'Je viens, bien sûr. Si la brume chante, il lui faut quelqu’un qui écoute. Et quelqu’un qui réponde.',
        ],
        action: 'join:vesperin',
      },
    },
  },

  faline: {
    who: 'faline',
    start: [['lanterne_grotte', 'espoir'], ['faline_met', 'after'], [null, 'first']],
    nodes: {
      first: {
        lines: [
          'Ah, Bram ! Quand j’étais petite, la grande Lanterne brillait si fort qu’on lisait la nuit sur la place.',
          'Maintenant, elle couve à peine. Comme un cœur qui hésite.',
        ],
        set: { faline_met: true },
      },
      after: { lines: ['Ne reste pas planté là, tu vas prendre racine. Va donc voir Odon, il sait des choses sur les Lanternes.'] },
      espoir: { lines: ['Tu as vu ? La Lanterne bat plus fort. J’ai ressorti mes livres. Je n’arrive plus à lire, mais c’est l’intention qui compte.'] },
    },
  },

  pipo: {
    who: 'pipo',
    start: [['toupie_rendue', 'merci'], ['item:toupie>=1', 'rend'], ['pipo_toupie', 'attend'], ['pipo_n>=2', 'demande'], ['pipo_n==1', 'b'], [null, 'a']],
    nodes: {
      a: { lines: ['Tu sais quoi ? Si on crie très fort dans la brume, elle crie pas en retour.', 'Elle mange les cris !'], set: { pipo_n: { add: 1 } } },
      b: { lines: ['Maman dit qu’il faut pas toucher la Lanterne. Moi je l’ai touchée.', 'Elle était tiède !'], set: { pipo_n: { add: 1 } } },
      demande: {
        lines: [
          'Bram… J’ai fait une bêtise. J’ai suivi un écureuil jusqu’à la Lisière, et j’ai perdu ma toupie.',
          'Elle a roulé tout au nord-ouest, par un petit passage entre les arbres. J’ai eu peur d’y aller. Tu la retrouves ? Dis, tu la retrouves ?',
        ],
        set: { pipo_toupie: true },
      },
      attend: { lines: ['Ma toupie est dans la Lisière, au nord-ouest. Elle est rouge et elle tourne très, très longtemps.'] },
      rend: {
        lines: ['MA TOUPIE ! Tu l’as retrouvée !', 'Tiens, c’est toutes mes économies. Enfin, presque toutes. Je garde un sou pour les bonbons.'],
        set: { toupie_rendue: true },
        action: 'take:toupie;gold:60',
      },
      merci: { lines: ['Un jour, je serai Lame-Vent, comme Sarn. Je m’entraîne sur les poules.', 'Et je ferai tourner ma toupie sur la tête des monstres.'] },
    },
  },

  brunelle: {
    who: 'brunelle',
    start: [['herbes_rendues', 'merci'], ['item:herbe_lune>=3', 'rend'], ['brunelle_herbes', 'attend'], ['brunelle_met', 'demande'], [null, 'first']],
    nodes: {
      first: {
        lines: ['Entre, entre, et ferme la porte : la brume s’invite partout.'],
        choices: [
          { text: 'Que savez-vous de la brume ?', next: 'brume', set: { brunelle_met: true } },
          { text: 'Je ne faisais que passer.', next: 'passer', set: { brunelle_met: true } },
        ],
      },
      brume: {
        lines: [
          'Ma grand-mère disait qu’elle vient d’en dessous. Pas du ciel, pas de la mer : d’en dessous.',
          'Elle disait aussi qu’on pouvait la faire reculer avec une chanson. Mais elle chantait faux, alors on n’a jamais su.',
        ],
        next: 'demande',
      },
      passer: { lines: ['Alors passe donc. Mais prends une pomme, tu es tout pâle.'], next: 'demande' },
      demande: {
        lines: [
          'Dis-moi, si jamais tes pas te mènent au Marais des Pilotis… Il y pousse l’herbe de lune. Elle luit dans les coins oubliés.',
          'Trois brins, et je te fais un talisman comme on n’en fait plus. Mes jambes ne me portent plus jusque là-bas.',
        ],
        set: { brunelle_herbes: true },
      },
      attend: { lines: ['Trois brins d’herbe de lune, du Marais des Pilotis. Cherche dans les coins, là où personne ne va.'] },
      rend: {
        lines: [
          'Oh ! Elles luisent encore. Assieds-toi, ça ne prend qu’un instant.',
          '@ Elle tresse les brins autour d’un éclat de verre, souffle dessus. Une petite braise s’y allume et ne s’éteint pas.',
          'Voilà. Un Cœur de lanterne. Garde-le près de toi, il te gardera aussi.',
        ],
        set: { herbes_rendues: true },
        action: 'take:herbe_lune:3;give:coeur_lanterne',
      },
      merci: { lines: ['Le feu ne s’éteint jamais, ici. C’est la seule promesse que je tiens depuis cinquante ans.'] },
    },
  },

  sortie_village: {
    start: [['!quete_lanternes', 'a'], [null, 'b']],
    nodes: {
      a: { lines: ['@hero Pas si vite. Avant de m’aventurer vers l’est, je devrais parler à Odon le scribe. Il sait des choses sur les Lanternes.'] },
      b: { lines: ['@hero Seul, je n’irai pas loin dans la brume. Sarn, Ilore et Vesperin sont sur la place.'] },
    },
  },

  // ------------------------------------------------------------------ Lisière

  orrin: {
    who: 'orrin',
    start: [['orrin_roue', 'again'], ['item:roue>=1', 'rend'], [null, 'first']],
    nodes: {
      first: { lines: ['Holà ! Orrin, marchand ambulant, pour vous servir. Enfin… pour vous servir bientôt.'], next: 'menu' },
      again: { lines: ['Mon meilleur client ! La carriole roule, la besace déborde. Qu’est-ce qui vous ferait plaisir ?'], next: 'menu' },
      menu: {
        lines: [],
        choices: [
          { text: 'Que vendez-vous ?', next: 'vend' },
          { text: 'Que faites-vous si loin ?', next: 'loin', if: '!orrin_roue' },
          { text: 'Au revoir.', next: 'bye' },
        ],
      },
      vend: {
        lines: ['Voyons ce que j’ai sous la main.'],
        action: 'shop:orrin',
      },
      loin: {
        lines: [
          'Je suivais la route quand ma carriole a perdu une roue, quelque part dans le Bois des Murmures, à l’est.',
          'Le temps que je revienne la chercher, la brume s’était refermée. Mes plus belles pièces sont coincées dans la carriole. Si vous trouvez la roue…',
        ],
        set: { orrin_roue_demande: true },
        next: 'menu',
      },
      rend: {
        lines: [
          'Ma roue ! Avec son cercle de fer et sa petite fente, là, c’est bien elle !',
          'Je file réparer la carriole. Désormais, ma réserve vous est ouverte : lames d’aube, crocs de brume, tout ce qui brille.',
        ],
        set: { orrin_roue: true },
        action: 'take:roue',
        next: 'menu',
      },
      bye: { lines: ['Gardez votre lanterne allumée !'] },
    },
  },

  // ------------------------------------------------------------------ Stèles

  stele_bois: {
    start: [['stele_a', 'lu'], [null, 'new']],
    nodes: {
      new: {
        lines: ['@ Une stèle couverte de lichen. Les lettres sont anciennes, mais lisibles :', '@ « NOUS AVONS FAIT TAIRE LA MER. »', '@ Tu recopies l’inscription pour Odon.'],
        set: { stele_a: true, steles: { add: 1 } },
      },
      lu: { lines: ['@ « Nous avons fait taire la mer. » Tu l’as déjà recopiée.'] },
    },
  },
  stele_grotte: {
    start: [['stele_b', 'lu'], [null, 'new']],
    nodes: {
      new: {
        lines: ['@ Une stèle de pierre noire, tiède au toucher. Chaque lettre résonne quand on la lit à voix haute :', '@ « LA MER S’EST TUE EN NOUS. »', '@ Tu recopies l’inscription pour Odon.'],
        set: { stele_b: true, steles: { add: 1 } },
      },
      lu: { lines: ['@ « La mer s’est tue en nous. » Tu l’as déjà recopiée.'] },
    },
  },
  stele_tour: {
    start: [['stele_c', 'lu'], [null, 'new']],
    nodes: {
      new: {
        lines: ['@ Une stèle couverte de coquillages. L’eau a presque effacé le texte :', '@ « QUI RENDRA SA VOIX AU SILENCE ? »', '@ Tu recopies l’inscription pour Odon.'],
        set: { stele_c: true, steles: { add: 1 } },
      },
      lu: { lines: ['@ « Qui rendra sa voix au silence ? » Tu l’as déjà recopiée.'] },
    },
  },

  // ------------------------------------------------------------------ Grotte des Échos

  echo_intro: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Devant la Lanterne, une silhouette sans visage se déplie. Elle ouvre une bouche immense… et rien n’en sort.',
          '@ Puis tous les sons de la grotte reviennent d’un coup : tes pas, ta respiration, les mots que tu n’as pas encore dits.',
          '@vesperin Elle vole les voix ! Bouchez-vous les oreilles et frappez fort !',
        ],
      },
    },
  },
  lanterne_grotte: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ La flamme jaillit d’un coup, blanche puis dorée. Dans toute la grotte, les échos se taisent enfin, apaisés.',
          '@ilore Tu sens ? L’air est plus léger. Comme une fenêtre qu’on ouvre.',
          '@sarn Regardez, par la fissure : vers l’est, la brume du marais se retire. On a ouvert une route.',
          '@vesperin La note de la brume a changé. Un demi-ton plus haut. Elle… écoute.',
          '@ Désormais, cette Lanterne te permet de te reposer et de voyager vers les autres Lanternes allumées.',
        ],
      },
    },
  },

  // ------------------------------------------------------------------ Marais des Pilotis

  gus: {
    who: 'gus',
    start: [['capitaine_vaincu', 'apres'], [null, 'a']],
    nodes: {
      a: {
        lines: [
          'Des voyageurs ? Par ici ? Ça faisait une saison qu’on n’avait vu que des crapauds.',
          'La Tour, au nord, sur l’eau ? Mon grand-père disait qu’un capitaine y attend son navire depuis cent ans. Il a oublié que c’est la tour qui a coulé, pas le navire.',
          'Si vous y allez, prenez des bottes. Et du courage. Surtout des bottes.',
        ],
      },
      apres: { lines: ['Le capitaine a enfin quitté son poste ? Pauvre vieux. J’espère qu’il a retrouvé la mer.'] },
    },
  },
  nella: {
    who: 'nella',
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          'Tu cherches de l’herbe de lune ? Elle pousse dans les coins les plus perdus du marais : au nord-ouest, à l’est, et près des vases du nord.',
          'Et méfie-toi du coin nord-est. Le Crapaud-roi y tient sa cour. Il a avalé une barque entière, une fois. Avec le rameur.',
        ],
      },
    },
  },
  margolle: {
    who: 'margolle',
    start: [[null, 'hello']],
    nodes: {
      hello: { lines: ['Bienvenue aux Pilotis ! Essuyez vos pieds, ou ne les essuyez pas, de toute façon tout est mouillé.'], next: 'menu' },
      menu: {
        lines: [],
        choices: [
          { text: 'Une nuit à l’auberge (30 pièces)', next: 'dort', if: 'groupe:or>=30' },
          { text: 'Une nuit à l’auberge (30 pièces)', next: 'pauvre', if: 'groupe:or<30' },
          { text: 'Voir le comptoir', next: 'shop' },
          { text: 'Le Crapaud-roi ?', next: 'crapaud', if: ['!q_crapaud', '!crapaud_roi_vaincu'] },
          { text: 'Le Crapaud-roi est vaincu !', next: 'recompense', if: ['crapaud_roi_vaincu', '!crapaud_recompense'] },
          { text: 'Au revoir.', next: 'bye' },
        ],
      },
      dort: { lines: ['Des lits de plumes de héron, une soupe aux racines. Vous dormirez comme des souches.'], action: 'gold:-30;auberge' },
      pauvre: { lines: ['Trente pièces, mon cœur. Je fais crédit aux héros morts, pas aux vivants.'], next: 'menu' },
      shop: { lines: ['Tout ce qu’il faut pour ne pas finir dans le ventre d’un crapaud.'], action: 'shop:pilotis' },
      crapaud: {
        lines: [
          'Le Crapaud-roi ! Une bête grosse comme ma cuisine, au nord-est du marais. Il coasse si fort que mes casseroles tombent des étagères.',
          'Celui qui le fait taire, je lui donne mon plus beau trésor : un Œil de marée, que la mer a laissé sur le ponton un matin.',
        ],
        set: { q_crapaud: true },
        next: 'menu',
      },
      recompense: {
        lines: ['Plus un coassement depuis ce matin ! Mes casseroles vous remercient. Et moi aussi. Tenez, l’Œil de marée est à vous.'],
        set: { crapaud_recompense: true },
        action: 'give:oeil_maree;gold:150',
        next: 'menu',
      },
      bye: { lines: ['Revenez avant qu’il fasse nuit. Ou après, on ne ferme jamais.'] },
    },
  },
  crapaud_intro: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Sur un trône de vase, une couronne de nénuphars sur la tête, le Crapaud-roi te fixe de ses yeux d’or.',
          '@ Il gonfle sa gorge. Toute la boue du marais se met à trembler.',
          '@sarn Majesté, on vient vous demander de baisser le son.',
        ],
      },
    },
  },

  // ------------------------------------------------------------------ Tour Engloutie

  capitaine_intro: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Une armure couverte de coquillages se tient à la barre d’un navire qui n’existe plus. L’eau ruisselle de son heaume.',
          '@ « Tenez… le cap… La brume… nous a promis… le silence… »',
          '@ilore Il ne nous voit même pas. Il se bat encore contre une tempête d’il y a cent ans.',
          '@hero Alors aidons-le à jeter l’ancre.',
        ],
      },
    },
  },
  lanterne_tour: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ La Lanterne s’embrase. L’eau qui noyait la tour se met à luire, puis à refluer, marche après marche.',
          '@ Du capitaine, il ne reste qu’un heaume vide, posé avec soin face à la mer.',
          '@vesperin Deux notes, maintenant. Elle répond, Bram. La brume nous répond.',
          '@sarn Au sud, la brume se déchire. On voit la côte, et des toits. Port-Sel, sûrement.',
          '@ilore Et au large… une île toute blanche. Le Sanctuaire.',
        ],
      },
    },
  },

  // ------------------------------------------------------------------ Côte des Brisants

  ancien: {
    who: 'ancien',
    start: [['lanterne_sanctuaire', 'fin'], [null, 'a']],
    nodes: {
      a: {
        lines: [
          'Des étrangers venus du nord ? La brume a donc reculé… Je croyais ne jamais revoir le marais.',
          'L’île blanche, au large, c’est le Sanctuaire Muet. Nos ancêtres y ont enfermé la voix de la mer, pour qu’elle cesse de chanter les tempêtes.',
          'Depuis, la mer est calme. Mais elle est triste. Et sa tristesse monte en brume, chaque année un peu plus.',
          'Le passeur, au bout du ponton, peut vous y mener. S’il veut bien parler. Il ne parle pas beaucoup.',
        ],
      },
      fin: { lines: ['La mer chante de nouveau. Je l’entends dans mes vieux os.'] },
    },
  },
  maelle: {
    who: 'maelle',
    start: [['huile_rendue', 'merci'], ['item:huile>=1', 'rend'], ['q_huile', 'attend'], [null, 'first']],
    nodes: {
      first: {
        lines: [
          'Mon phare… Il ne reste que ce brasier, et il s’éteint chaque nuit faute d’huile.',
          'Avant, on la faisait venir de la Tour Engloutie, au nord du marais : les anciens y stockaient des jarres d’huile claire, scellées à la cire.',
          'Si tu en trouves une, rapporte-la-moi. Les barques de Port-Sel rentreraient de nouveau la nuit.',
        ],
        set: { q_huile: true },
      },
      attend: { lines: ['Une jarre d’huile claire, de la Tour Engloutie. Sans elle, mon feu ne tiendra pas jusqu’à l’aube.'] },
      rend: {
        lines: [
          'De l’huile de la Tour ! Elle sent encore la cire et le sel.',
          '@ Maëlle verse l’huile dans le brasier. La flamme bondit, haute et claire, et un cri de joie monte du port.',
          'Prends ce bâton. Mon père l’a taillé dans du corail, il disait qu’il guérissait les marins. Ta Tisseuse en fera meilleur usage que moi.',
        ],
        set: { huile_rendue: true },
        action: 'take:huile;give:baton_corail',
      },
      merci: { lines: ['Regarde-le briller. Tant que ce feu brûle, personne ne se perd au large.'] },
    },
  },
  passeur: {
    who: 'passeur',
    start: [['lanterne_sanctuaire', 'fin'], [null, 'a']],
    nodes: {
      a: {
        lines: ['…', 'L’île ?'],
        choices: [
          { text: 'Emmène-nous au Sanctuaire.', next: 'go' },
          { text: 'Pas encore.', next: 'non' },
        ],
      },
      go: { lines: ['@ Le passeur détache la barque sans un mot. La rame ne fait aucun bruit dans l’eau.'], action: 'warp:sanct_1:quai' },
      non: { lines: ['…'] },
      fin: { lines: ['La mer chante. Je n’ai plus besoin de me taire.', 'Merci.'] },
    },
  },
  passeur_ile: {
    who: 'passeur',
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: ['… Port-Sel ?'],
        choices: [
          { text: 'Retour à Port-Sel.', next: 'go' },
          { text: 'On reste.', next: 'non' },
        ],
      },
      go: { lines: ['@ La barque glisse sur une eau immobile comme un miroir.'], action: 'warp:cote:quai' },
      non: { lines: ['… J’attends.'] },
    },
  },
  mousse: {
    who: 'mousse',
    start: [['mousse_n>=1', 'b'], [null, 'a']],
    nodes: {
      a: { lines: ['Moi, quand je serai grand, je serai capitaine ! Ou crapaud. J’hésite encore.'], set: { mousse_n: 1 } },
      b: { lines: ['Salomé, à l’échoppe, vend des conques. Quand on souffle dedans, on entend la mer qui pleure. C’est beau et c’est triste.'] },
    },
  },
  salome: {
    who: 'salome',
    start: [[null, 'a']],
    nodes: {
      a: { lines: ['Bienvenue à l’Échoppe du Sel. Ce que la mer rapporte, je le vends. Ce qu’elle prend, je le regrette.'], next: 'menu' },
      menu: {
        lines: [],
        choices: [
          { text: 'Voir la marchandise', next: 'shop' },
          { text: 'Au revoir.', next: 'bye' },
        ],
      },
      shop: { lines: ['Prenez votre temps.'], action: 'shop:sel' },
      bye: { lines: ['Que le vent vous soit doux.'] },
    },
  },

  // ------------------------------------------------------------------ Île du Silence et Sanctuaire

  colosse_intro: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Un géant de sel cristallisé garde un coffre. Des siècles d’embruns l’ont sculpté, couche après couche.',
          '@ Il se lève dans un crissement de glace, et la mer elle-même semble retenir son souffle.',
        ],
      },
    },
  },
  coeur_intro: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ Au fond du Sanctuaire, un cœur de brume cristallisée flotte au-dessus de la Lanterne. Il bat sans un bruit.',
          '@ Tout autour, gravés dans le marbre, des milliers de mots effacés. Le silence est si épais qu’il fait mal aux oreilles.',
          '@vesperin C’est elle. La voix de la mer, enfermée, qui n’a plus que la brume pour pleurer.',
          '@hero Alors on la libère. Ensemble.',
          '@ Le cœur s’ouvre comme un œil. Le silence devient hurlement.',
        ],
      },
    },
  },
  lanterne_sanctuaire: {
    start: [[null, 'a']],
    nodes: {
      a: {
        lines: [
          '@ La dernière Lanterne s’allume. Vesperin ferme les yeux et chante une note grave, très lente : la note qui répond.',
          '@ Les éclats du cœur se dissolvent en pluie fine. Et pour la première fois depuis des siècles, la mer se met à chanter.',
          '@ Très loin, au nord, quatre lumières répondent : la Grotte, la Tour, et la grande Lanterne de Vieille-Mèche, qui bat plus fort que toutes.',
          '@ilore On a recousu le ciel, Bram.',
          '@sarn Et personne n’a marché seul.',
          '@vesperin Écoutez. Elle ne nous en veut pas. Elle est simplement… contente qu’on l’entende enfin.',
          '@hero Rentrons. Je crois que le hameau a préparé une fête.',
        ],
        action: 'fin',
      },
    },
  },
};
