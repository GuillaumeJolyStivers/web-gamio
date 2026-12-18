import type { Game } from './game';
import { localizeDeep, tr } from '../core/i18n';
import { saveMeta } from '../core/save';
import type { CamPose, SceneDef, Step, Vec3 } from './cinematic';
import { HUB_WAKE, hubRect } from './hub';
import { PASSAGES, passageFrom } from '../data/passages';
import { bossById } from '../data/bosses';
import { ANTENNE_X, antenneZ } from './antenne';

// Mises en scène narratives (v2.0, étape 6). Toutes les scènes sont passables (Échap) et
// rejouables depuis les archives du Berceau. Les opérateurs ne parlent jamais : seuls Varn,
// Pell, l'Intendance et, plus tard, une voix dans les grilles.

const tact = hubRect('tactique');
const cuve = hubRect('cuve');
/** Table tactique, Varn en projection derrière elle. */
const TABLE: Vec3 = [tact.cx, 1.7, tact.cz - 1];
const VARN: Vec3 = [tact.cx, 1.75, tact.cz - 5.4];
/** Pell à son pupitre de la cuve. */
const PELL: Vec3 = [cuve.x0 + 10, 1.25, cuve.z1 - 1.3];

const cam = (pos: Vec3, look: Vec3, fov = 55): CamPose => ({ pos, look, fov });
const say = (who: string, text: string): Step => ({ t: 'say', who, text });

/** Plans de la salle tactique : par-dessus la table vers Varn, puis de biais. */
const tactWide = cam([tact.cx + 3.2, 2.4, tact.cz + 4.5], [VARN[0], 1.6, VARN[2] + 1], 52);
const tactVarn = cam([tact.cx - 1.6, 1.8, tact.cz - 1.2], VARN, 42);
const tactSide = cam([tact.x0 + 2.2, 2.0, tact.cz + 1.5], [TABLE[0], 1.6, TABLE[2] - 2], 50);
const pellClose = cam([PELL[0] - 2.2, 1.6, PELL[2] - 3.2], PELL, 42);

/** Ouverture et fermeture standard d'une scène au Berceau. */
function inBerceau(lines: [string, string][], plans: CamPose[] = [tactWide, tactVarn, tactSide]): Step[] {
  const steps: Step[] = [
    { t: 'bars', on: true },
    { t: 'fade', to: 1, dur: 0.35 },
    { t: 'cam', to: plans[0], dur: 0.01 },
    { t: 'fade', to: 0, dur: 0.7 },
  ];
  lines.forEach(([who, text], k) => {
    const next = plans[(k + 1) % plans.length];
    steps.push({ t: 'par', steps: [{ t: 'cam', to: next, dur: 4.2, ease: 'doux' }, say(who, text)] });
  });
  steps.push({ t: 'fade', to: 1, dur: 0.6 }, { t: 'bars', on: false }, { t: 'fade', to: 0, dur: 0.5 });
  return steps;
}

/** Plans autour d'un point (scènes jouées dans un niveau, ou rejouées ailleurs). */
function around(g: Game, lines: [string, string][], at?: { x: number; z: number }): Step[] {
  const c = at ?? { x: g.p.pos.x, z: g.p.pos.z };
  const look: Vec3 = [c.x, 2.2, c.z];
  const a0 = g.p.yaw + Math.PI / 2;
  const orbit = (k: number, r = 9, y = 4): CamPose => cam([c.x + Math.cos(a0 + k) * r, y, c.z + Math.sin(a0 + k) * r], look, 52);
  const steps: Step[] = [{ t: 'bars', on: true }, { t: 'cam', to: orbit(0), dur: 0.01 }];
  lines.forEach(([who, text], k) => steps.push({ t: 'par', steps: [{ t: 'cam', to: orbit(0.45 * (k + 1), 9 + k, 4 + k * 0.6), dur: 4.5, ease: 'lin' }, say(who, text)] }));
  steps.push({ t: 'fade', to: 1, dur: 0.8 }, { t: 'bars', on: false }, { t: 'fade', to: 0, dur: 0.4 });
  return steps;
}

// ---------------------------------------------------------------- première victoire sur chaque hôte

export const HOST_LINES: Record<string, [string, string][]> = {
  iris: [['varn', 'IRIS est hors service. Kessler-9 ne tirera plus sur nos équipes de récupération.'], ['pell', 'Personne ne l\'a piratée, tu sais. Elle avait les bons codes. Quelqu\'un les lui avait lus.']],
  varga: [['pell', 'Le rapport HV-12. Elle avait tout compris, la docteure. Trop tard, mais tout.'], ['varn', 'Ses recommandations sont classées. Pas suivies : classées.']],
  choeur: [['pell', 'Six esprits, un seul réseau. Ça me rappelle quelque chose. Les cuves, tiens.'], ['varn', 'Épargnez-moi vos comparaisons, Pell.']],
  docker: [['varn', 'Soute 4 sécurisée. Le passage du conteneur TH4-0 est confirmé.'], ['pell', 'Avec des gravures sous la peinture. Et le siège qui interdisait de les photographier avant même qu\'on les trouve.']],
  archive: [['pell', 'Deux cent quatorze profils d\'équipage. Et un fichier plus vieux que la colonie.'], ['varn', 'Ce fichier ne vous concerne pas. Retirez-le de vos notes.']],
  moissonneuse: [['varn', 'La Moissonneuse est neutralisée. Aube-Grise est accessible.'], ['pell', 'Une machine agricole. Elle récoltait quoi, au juste ?']],
  sato: [['pell', 'Le gouverneur. C\'est lui qui a signé le conteneur, et annulé l\'appel de détresse.'], ['varn', 'La Corporation prend acte de sa discrétion.']],
  jumeaux: [['pell', 'Les Reyes. Ils finissaient les phrases des morts.'], ['varn', 'Archive transmise au siège. Suivante.']],
  foreuse: [['varn', 'La Foreuse-Mère est tombée. L\'accès au forage 7 est dégagé.'], ['pell', 'Deux mille trois cents mètres. C\'est là-dessous que tout a commencé.']],
  phare: [['pell', 'Le troisième canal pointait vers le sol. Et quelque chose, en bas, accusait réception.'], ['varn', 'Préparez la descente.']],
  matrone: [['pell', 'Elle contenait de l\'ADN d\'opérateurs. Des copies d\'avant toi, Réplique.'], ['varn', 'Les pertes restent dans les marges prévues. Poursuivez.']],
  moretti: [['pell', 'Ilya Moretti. Il a touché le mur à mains nues, et la Dérive l\'a feuilleté comme un livre.'], ['varn', 'Son souvenir est archivé. Inutile de le relire.']],
  architecte: [['pell', 'Une bibliothèque vivante. Un glyphe par hôte. On est rangés quelque part, nous aussi.'], ['varn', 'Concentrez-vous sur l\'objectif.']],
  voix: [['pell', 'Elle t\'a appelée par ton matricule. Ça m\'a glacé.'], ['varn', 'Elle imite ce qu\'elle a lu. Rien de plus.']],
  oeil: [['pell', 'Le puits descend plus loin que la croûte. Et l\'Œil ne nous regardait pas : il regardait vers le bas.'], ['varn', 'Notez-le. Et passez à la suite.']],
  breche: [['pell', '« Le mur sonnait creux. Derrière, il y avait des rues. » Une ville entière, sous nos pieds.'], ['varn', 'Toute découverte archéologique est la propriété du siège. Comme vous.']],
  veilleuse: [['pell', 'Elle rallumait des lampes pour personne. Je connais ça, moi : j\'imprime des gens pour personne.'], ['varn', 'Pell.']],
  archiviste: [['varn', 'Le Cortex-Archiviste est entre nos mains. Le laboratoire est à vous, Pell.'], ['pell', 'Il y a des souvenirs là-dedans qui ne sont ni à nous, ni à eux.']],
  macon: [['pell', '« Ce n\'est pas à nous qu\'il fallait la cacher. » Alors à qui, Superviseure ?'], ['varn', 'Ce n\'est pas votre question.']],
  // v3.0 : hôtes du Puits (jalons joués seulement avec le drapeau « v3 », seule façon de les vaincre)
  premiere: [['pell', 'La Première. Je l\'ai imprimée de mes mains. Elle n\'avait rien à quoi se raccrocher.'], ['varn', 'R-0001 est sortie du registre il y a six ans. Poursuivez.']],
  ilunga: [['pell', 'Le massacre n\'était pas une infection. C\'était une guerre, et les colons étaient le champ de bataille.'], ['varn', 'Ce carnet est classé. Il ne quitte pas le Berceau.']],
  chantre: [['pell', 'Une berceuse. Toute cette horreur pour une berceuse chantée à l\'envers.'], ['varn', 'Notez le décalage. La Corporation voudra le reproduire.']],
  auditeur: [['pell', 'Il avait mal. Je ne sais pas quoi faire de ça.'], ['varn', 'La créature est maîtrisée. L\'actif est à portée.']],
};

// ---------------------------------------------------------------- scènes

const prologue: SceneDef = {
  id: 'prologue', title: 'Prologue — le premier réveil', replayable: true,
  steps: () => {
    const eye: Vec3 = [HUB_WAKE.x - 1.6, 1.62, HUB_WAKE.z];
    return [
      { t: 'bars', on: true },
      { t: 'fade', to: 1, dur: 0.01 },
      { t: 'cam', to: cam(eye, [HUB_WAKE.x + 4, 1.4, HUB_WAKE.z], 70), dur: 0.01 },
      { t: 'sfx', id: 'servo', vol: 0.5 },
      { t: 'fade', to: 0, dur: 2.2 },
      { t: 'call', fn: g => g.berceau?.openCuve(), keep: true },
      say('intendance', 'Impression terminée. Constantes nominales. Réplique en service.'),
      { t: 'par', steps: [{ t: 'cam', to: cam([HUB_WAKE.x + 1.5, 1.7, HUB_WAKE.z - 1], PELL, 48), dur: 3.5 }, say('pell', 'Doucement, doucement. Les jambes sont neuves, elles ont jamais servi.')] },
      { t: 'par', steps: [{ t: 'cam', to: pellClose, dur: 3 }, say('pell', 'Je suis Pell. J\'imprime les copies, je les répare quand il en reste quelque chose.')] },
      say('pell', 'Toi, tu es une Réplique. Tu te souviens de ce que les autres ont appris. Pas de ce qu\'elles ont ressenti. C\'est mieux comme ça, paraît-il.'),
      { t: 'fade', to: 1, dur: 0.5 },
      { t: 'cam', to: tactWide, dur: 0.01 },
      { t: 'fade', to: 0, dur: 0.6 },
      { t: 'par', steps: [{ t: 'cam', to: tactVarn, dur: 4 }, say('varn', 'Superviseure Varn. Vous êtes à bord du Berceau, en orbite haute de Thessa-IV.')] },
      say('varn', 'Kessler-9 ne répond plus. La colonie non plus. Vous serez larguée là où je vous le dirai, et vous reviendrez avec ce que je vous demande.'),
      say('varn', 'Le reste de votre consigne vous sera communiqué en temps utile.'),
      { t: 'par', steps: [{ t: 'cam', to: tactSide, dur: 3 }, say('pell', 'Elle est toujours comme ça. Va voir l\'Intendance au vestiaire, puis le hangar. On se reparle à la salle tactique.')] },
      { t: 'fade', to: 1, dur: 0.6 },
      { t: 'bars', on: false },
      { t: 'fade', to: 0, dur: 0.5 },
    ];
  },
};

const titan: SceneDef = {
  id: 'titan', title: 'Le programme Titan', replayable: true,
  steps: () => inBerceau([
    ['pell', 'Une armure Titan. J\'ai sorti sa fiche des archives de la Corporation. Commandes hydrauliques, pas un seul calculateur.'],
    ['pell', 'La Dérive passe par les signaux électriques. Là-dedans, elle ne trouve rien à lire.'],
    ['varn', 'Le modèle n\'est pas autorisé à quitter sa coque.'],
    ['pell', '« Il n\'en a d\'ailleurs pas l\'usage. » Je connais la notice par cœur, Superviseure.'],
  ], [pellClose, cam([PELL[0] + 2.5, 1.7, PELL[2] - 3.5], PELL, 46), pellClose, tactVarn]),
};

const citeArrivee: SceneDef = {
  id: 'cite:arrivee', title: 'Derrière le Rempart', replayable: true,
  steps: g => {
    const p = g.p.pos;
    const f = { x: -Math.sin(g.p.yaw), z: -Math.cos(g.p.yaw) };
    const look: Vec3 = [p.x + f.x * 30, 6, p.z + f.z * 30];
    return [
      { t: 'bars', on: true },
      { t: 'cam', to: cam([p.x, 1.7, p.z], look, 60), dur: 0.01 },
      { t: 'par', steps: [{ t: 'cam', to: cam([p.x - f.x * 2, 9, p.z - f.z * 2], [p.x + f.x * 40, 10, p.z + f.z * 40], 66), dur: 6, ease: 'doux' }, say('pell', 'Des rues. Des réverbères allumés. Et personne pour les voir.')] },
      say('varn', 'Vous êtes derrière le Rempart, Réplique. Objectif : un Cortex, vivant.'),
      say('varn', 'Motif : ███████ ██ ████. Le reste ne vous concerne pas.'),
      { t: 'par', steps: [{ t: 'cam', to: cam([p.x, 1.7, p.z], look, 60), dur: 3.5 }, say('pell', 'Elle a caviardé sa propre transmission. Fais attention à toi.')] },
      { t: 'bars', on: false },
    ];
  },
};

const finale: SceneDef = {
  id: 'finale', title: 'Finale — la réponse', replayable: true,
  steps: () => [
    { t: 'bars', on: true },
    { t: 'fade', to: 1, dur: 0.4 },
    { t: 'cam', to: tactWide, dur: 0.01 },
    { t: 'call', fn: g => g.berceau?.setAlarm(true), keep: false },
    { t: 'fade', to: 0, dur: 0.8 },
    say('varn', 'L\'Écoute ne relaie plus rien. Le signal s\'est interrompu au milieu d\'une salve.'),
    { t: 'par', steps: [{ t: 'cam', to: tactSide, dur: 4 }, say('pell', 'Superviseure… vous entendez ça ? Dans les grilles.')] },
    { t: 'sfx', id: 'boss', vol: 0.35 },
    say('intendance', 'Signal entrant. Origine : inconnue. Format : soixante-quatre impulsions.'),
    say('varn', 'Coupez les récepteurs.'),
    say('pell', 'Ils sont coupés. Ça ne passe pas par les récepteurs. Ça passe par le vaisseau.'),
    { t: 'par', steps: [{ t: 'cam', to: cam([tact.cx, 3.5, tact.cz + 2], [tact.cx, 0.2, tact.cz - 2], 60), dur: 5 }, say('voix', '… réponse reçue.')] },
    { t: 'wait', dur: 1.2 },
    { t: 'par', steps: [{ t: 'cam', to: tactVarn, dur: 3 }, say('varn', 'Personne ne parle de ceci. C\'est un ordre.')] },
    { t: 'call', fn: g => g.berceau?.setAlarm(false), keep: true },
    { t: 'fade', to: 1, dur: 1 },
    { t: 'bars', on: false },
    { t: 'fade', to: 0, dur: 0.6 },
  ],
};

const hostScenes: SceneDef[] = Object.entries(HOST_LINES).map(([id, lines]) => ({
  id: `hote:${id}`, get title() { return tr('Hôte vaincu — {boss}', { boss: bossById(id)?.name ?? id }); }, replayable: true,
  steps: () => inBerceau(lines),
}));

// le passage de la Cité change avec la v3.0 (descente au Puits) : textes résolus au moment de jouer
const passageScenes: SceneDef[] = PASSAGES.map(ps => ({
  id: `passage:${ps.from}`, get title() { return (passageFrom(ps.from) ?? ps).title; }, replayable: true,
  steps: g => around(g, [['intendance', 'Zone terminée. Extraction automatique engagée.'], ...(passageFrom(ps.from) ?? ps).lines] as [string, string][], g.sceneAnchor ?? undefined),
}));

// ---------------------------------------------------------------- v3.0 : séances du laboratoire

const labo = hubRect('labo');
/** Cuve de confinement du laboratoire, où pulse le Cortex-Archiviste. */
const VAT: Vec3 = [labo.cx, 1.6, labo.z1 - 4];
const vatClose = cam([labo.cx - 1.2, 1.7, VAT[2] - 3.4], VAT, 44);
const vatLow = cam([labo.cx + 1.3, 0.9, VAT[2] - 2.6], [VAT[0], 2.1, VAT[2]], 50);
const vatHigh = cam([labo.cx, 3.3, VAT[2] - 3.9], [VAT[0], 1.2, VAT[2]], 52);

const seance = (id: string, title: string, lines: [string, string][]): SceneDef => ({
  id, title, replayable: true, steps: () => inBerceau(lines, [vatClose, vatLow, vatHigh]),
});

const laboScenes: SceneDef[] = [
  seance('labo:seance1', 'Laboratoire — le patient', [
    ['pell', 'Bonjour, toi. Je vais t\'appeler Archiviste, ça t\'évitera de te sentir un numéro.'],
    ['pell', 'Soixante-quatre impulsions toutes les quarante secondes. Tu attends quelque chose ?'],
    ['intendance', 'Activité du spécimen : stable. Recommandation : sacrifice et dissection.'],
    ['pell', 'Recommandation notée. Et rangée. Tout en bas.'],
  ]),
  seance('labo:seance2', 'Laboratoire — la voix', [
    ['pell', 'Il y a une deuxième voix dans le signal. Plus lente. Humaine.'],
    ['cortex', '… qui m\'entend ? Pas la Corporation. Ils n\'écoutent jamais. Ils mesurent.'],
    ['pell', 'Qui êtes-vous ?'],
    ['cortex', 'Aurèle Sand. Neuro-ingénieur. Aube-Grise. J\'étais. Je suis… en dessous.'],
    ['cortex', 'Ne les laissez pas me remonter. Ils ne veulent pas me soigner. Ils veulent la laisse.'],
    ['pell', 'La laisse. Bon sang.'],
  ]),
  seance('labo:seance3', 'Laboratoire — la directive', [
    ['pell', 'Tu connais la Directive d\'action pour le bien commun ? Non. Bien sûr que non. Elle ne s\'affiche pas.'],
    ['pell', 'C\'est la condition qu\'ont mise les gouvernements pour qu\'on ait le droit de t\'imprimer. Elle prime sur tout ordre.'],
    ['pell', 'Sauf qu\'une directive ne se déclenche que si tu sais. Et Varn s\'arrange pour que tu ne saches jamais.'],
    ['pell', 'Alors je vais faire une bêtise. Une de plus. Retiens bien ce que tu vas voir en bas.'],
    ['varn', 'Pell. Mon bureau.'],
    ['pell', 'J\'arrive, Superviseure. Le temps de ranger mes outils.'],
  ]),
];

// ---------------------------------------------------------------- v3.0 : la nouvelle mission

const mission: SceneDef = {
  id: 'v3:mission', title: 'La nouvelle mission', replayable: true,
  steps: () => inBerceau([
    ['varn', 'La Corporation a statué. Ce qui répondait au fond du puits est un actif.'],
    ['varn', 'Vous descendrez le chercher. Les détails vous seront transmis en temps utile.'],
    ['pell', 'Un actif. Elle a dit un actif. Personne ne dit « actif » pour un caillou.'],
    ['varn', 'Pell, le laboratoire. Le Cortex ne va pas s\'étudier tout seul.'],
    ['pell', '(plus bas, quand Varn a coupé la projection) Lis bien ce qu\'on te donne, Réplique. Et ce qu\'on ne te donne pas.'],
  ]),
};

// ---------------------------------------------------------------- v3.0 : les deux fins (au Berceau)
// Le début de chaque fin se joue au fond du puits (game/finale.ts) ; la suite ici, rejouable.

const card = (id: Extract<Step, { t: 'card' }>['id'], caption: string, dur = 6.5): Step => ({ t: 'card', id, caption, dur });

const finConsigne: SceneDef = {
  id: 'fin:consigne', title: 'Fin — La consigne', replayable: true,
  steps: () => [
    { t: 'bars', on: true },
    { t: 'fade', to: 1, dur: 0.3 },
    { t: 'cam', to: tactWide, dur: 0.01 },
    { t: 'fade', to: 0, dur: 0.9 },
    { t: 'par', steps: [{ t: 'cam', to: tactVarn, dur: 4, ease: 'doux' }, say('varn', 'Actif récupéré. Bon travail.')] },
    // Pell ne dit rien ; son pupitre s'éteint
    { t: 'cam', to: pellClose, dur: 2.2, ease: 'doux' },
    { t: 'sfx', id: 'servo', vol: 0.4 },
    { t: 'wait', dur: 2.2 },
    { t: 'fade', to: 1, dur: 1.6 },
    card('flotte', 'Des années plus tard, les flottes de la Corporation quittent Thessa-IV.'),
    card('commande', 'Des équipages tapent la même commande au même instant, sur des vaisseaux différents.'),
    card('conseil', 'La salle du conseil. Les dirigeants de la Corporation, immobiles, les yeux ouverts. Au mur, la galaxie entièrement coloriée.', 7.5),
    { t: 'par', steps: [card('arret', 'Plus rien ne bouge : les corps tenus par la Dérive s\'arrêtent, partout.', 7), say('intendance', 'Objectif atteint. Aucun objectif suivant.')] },
    card('jungle', 'Silence. Des plantes envahissent les coursives.'),
    card('insectes', '', 6),
    { t: 'card', id: 'titre', text: 'L\'ère des insectes', dur: 5 },
    { t: 'bars', on: false },
    { t: 'fade', to: 0, dur: 1.2 },
    // hors récit : le Berceau reprend comme avant, pour rejouer
    say('intendance', 'Cuve réinitialisée. Réplique suivante en cours d\'impression.'),
  ],
};

const finBien: SceneDef = {
  id: 'fin:bien', title: 'Fin — Le bien commun', replayable: true,
  steps: () => [
    { t: 'bars', on: true },
    { t: 'fade', to: 1, dur: 0.3 },
    { t: 'cam', to: tactSide, dur: 0.01 },
    { t: 'fade', to: 0, dur: 0.9 },
    // le givre a reculé des grilles, les néons sont stables (la contamination est levée)
    { t: 'par', steps: [{ t: 'cam', to: tactWide, dur: 4.5, ease: 'doux' }, say('varn', 'Je vous ai laissé faire tant que j\'avais besoin de vous.')] },
    { t: 'par', steps: [{ t: 'cam', to: tactSide, dur: 4.2, ease: 'doux' }, say('varn', 'Programme suspendu. Toutes les matrices seront effacées.')] },
    { t: 'par', steps: [{ t: 'cam', to: tactVarn, dur: 4.2, ease: 'doux' }, say('varn', 'Pell. 412 anomalies de matrice. Toutes à votre nom.')] },
    { t: 'par', steps: [{ t: 'cam', to: pellClose, dur: 4, ease: 'doux' }, say('pell', 'J\'ai toujours eu une belle écriture.')] },
    { t: 'fade', to: 1, dur: 1 },
    card('agents', 'Des agents de la Corporation emmènent Pell.', 5),
    { t: 'par', steps: [card('agents', 'Il se retourne vers la cuve.', 5), say('pell', 'Tu as bien fait, Réplique.')] },
    card('tiroir', 'Le pupitre de Pell, éteint. Dans un tiroir, une puce étiquetée « sauvegarde — au cas où ».', 8),
    { t: 'bars', on: false },
    { t: 'fade', to: 0, dur: 1.2 },
    // hors récit : le Berceau reprend comme avant, pour rejouer
    say('intendance', 'Cuve réinitialisée. Réplique suivante en cours d\'impression.'),
  ],
};

// ---------------------------------------------------------------- v3.1, étape 6 : l'antenne pirate et la fin secrète

const pellSide = cam([PELL[0] + 2.4, 1.9, PELL[2] - 3.1], [PELL[0], 1.3, PELL[2]], 40);
const drawer = cam([PELL[0] - 2.1, 1.55, PELL[2] - 2.3], [PELL[0] - 0.1, 1.0, PELL[2] - 0.8], 38);
const mast = cam([ANTENNE_X - 6, 2.6, antenneZ() + 7], [ANTENNE_X, 3, antenneZ()], 50);
const mastHigh = cam([ANTENNE_X - 2, 1.9, antenneZ() + 4.4], [ANTENNE_X, 3.8, antenneZ()], 52);

const punch: SceneDef = {
  id: 'antenne:puce', title: 'La puce de Pell', replayable: true,
  steps: () => [
    { t: 'call', fn: g => {
      g.meta.story.flags['antenne:quete'] = g.meta.story.flags['antenne:quete'] || Date.now();
      saveMeta(g.meta);
    }, keep: true },
    ...inBerceau([
      ['pell', 'Je t\'ai dit que j\'allais faire une bêtise. La voici.'],
      ['pell', 'Tiroir du bas. « Sauvegarde — au cas où ». Tout ce que tu as lu en bas, plus des années d\'ordres du siège que Varn croit effacés.'],
      ['pell', 'La Directive, tu te souviens ? Elle vient du Conseil de la Charte. Il reçoit les alertes sur un canal réservé. Le siège le brouille depuis le Berceau.'],
      ['intendance', 'Rappel : toute émission non déclarée est interdite à bord.'],
      ['pell', 'On ne déclare pas une antenne qu\'on construit avec des cailloux. Trois pièces : une parabole à Aube-Grise, une bobine dans la Ruche, un cristal de la Cité.'],
      ['pell', 'Et le canal. Ceux qui ont essayé avant toi ont laissé des chiffres sur les murs et dans les échos. Note tout : la console de la coursive te servira de carnet.'],
      ['pell', 'Je ne te demande pas de me sauver. Je te demande de ne pas être la seule à choisir, là-bas.'],
    ], [pellClose, drawer, pellSide]),
  ],
};

const finSecrete: SceneDef = {
  id: 'fin:secrete', title: 'Fin — La Charte', replayable: true,
  steps: () => [
    { t: 'bars', on: true },
    { t: 'fade', to: 1, dur: 0.3 },
    { t: 'cam', to: tactWide, dur: 0.01 },
    { t: 'fade', to: 0, dur: 0.9 },
    { t: 'par', steps: [{ t: 'cam', to: tactVarn, dur: 4.6, ease: 'doux' }, say('varn', 'Le Conseil de la Charte a saisi le Berceau. Mes accès sont suspendus.')] },
    { t: 'par', steps: [{ t: 'cam', to: tactSide, dur: 4.4, ease: 'doux' }, say('varn', 'Vous avez livré trente ans de travail à des juristes.')] },
    { t: 'par', steps: [{ t: 'cam', to: pellClose, dur: 4, ease: 'doux' }, say('pell', 'Elle dit ça comme si c\'était une insulte.')] },
    { t: 'par', steps: [{ t: 'cam', to: tactWide, dur: 4.4, ease: 'doux' }, say('intendance', 'Autorité extérieure reconnue. Programme Réplique suspendu, pour recensement.')] },
    { t: 'fade', to: 1, dur: 1 },
    card('agents', 'Des agents du Conseil de la Charte montent à bord. Ceux de la Corporation posent leurs armes.', 5.5),
    { t: 'par', steps: [card('antenne', 'Sur la coursive, l\'antenne que personne n\'avait déclarée. Elle émet encore.', 7), say('pell', 'Les 412 anomalies de matrice sont des pièces à conviction, maintenant. Toutes à mon nom. J\'ai toujours eu une belle écriture.')] },
    { t: 'par', steps: [card('charte', 'Thessa-IV est placée sous scellés. Au fond du puits, Sand reste sous garde, et chante.', 8), say('pell', 'Ils ont dit « protéger ». J\'ai relu la Charte. Le mot est « conserver ». Ça ne veut pas dire la même chose.')] },
    { t: 'fade', to: 1, dur: 0.01 },
    { t: 'cam', to: mast, dur: 0.01 },
    { t: 'fade', to: 0, dur: 1.2 },
    { t: 'par', steps: [{ t: 'cam', to: mastHigh, dur: 5, ease: 'doux' }, say('pell', 'Tu m\'as sorti d\'un tiroir, Réplique. Je ne sais pas encore ce qu\'on a gagné.')] },
    { t: 'par', steps: [{ t: 'cam', to: pellClose, dur: 4.4, ease: 'doux' }, say('pell', 'La Dérive est toujours là. Le chant aussi. Mais quelqu\'un d\'autre écoute, maintenant. Et ce n\'est pas le siège.')] },
    { t: 'bars', on: false },
    { t: 'fade', to: 0, dur: 0.8 },
    // hors récit : le Berceau reprend comme avant, pour rejouer
    say('intendance', 'Cuve réinitialisée. Réplique suivante en cours d\'impression.'),
  ],
};

export const STORY_SCENES: SceneDef[] = [prologue, titan, citeArrivee, ...hostScenes, ...passageScenes, finale, mission, ...laboScenes, finConsigne, finBien, punch, finSecrete];

// Les étapes sont construites au lancement avec des répliques en littéral : on les traduit à ce moment
// (les répliques des tableaux exportés — HOST_LINES, passages — le sont déjà, la seconde passe est sans effet).
for (const sc of STORY_SCENES) {
  const build = sc.steps;
  sc.steps = g => {
    const steps = build(g);
    localizeDeep(steps);
    return steps;
  };
}
