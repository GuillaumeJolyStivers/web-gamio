// Interface téléphone (« le passe-plat ») : une barre de navigation unique et un tiroir où
// s'ouvrent tous les écrans, le combat restant visible à côté. L'ordinateur n'est pas concerné.
//
// Contrat entre les écrans : `body.tel` est posé quand cette interface est active, avec
// `tel-p` (portrait) ou `tel-l` (paysage). Le tiroir est un RECTANGLE décrit par des
// variables CSS sur <body> : --d-top, --d-left, --d-width, --d-height. Chaque écran (boutique,
// carte, vestiaire, pause…) s'y pose lui-même en position fixe ; rien n'est déplacé dans le DOM.

/** Écrans de la barre de navigation, plus la Pause. */
export type Ecran = 'up' | 'combo' | 'gear' | 'map' | 'wardrobe' | 'pause';

const REQUETE = window.matchMedia('(max-width: 600px), (max-height: 520px)');

export const estTel = (): boolean => REQUETE.matches;
export const enPortrait = (): boolean => window.innerHeight >= window.innerWidth;

/** Appelle `cb` tout de suite, puis à chaque changement de format. */
export function suivreFormat(cb: () => void): void {
  const poser = () => {
    const c = document.body.classList;
    c.toggle('tel', estTel());
    c.toggle('tel-p', estTel() && enPortrait());
    c.toggle('tel-l', estTel() && !enPortrait());
    cb();
  };
  REQUETE.addEventListener('change', poser);
  window.addEventListener('resize', poser);
  poser();
}

// --- La coque : barre de navigation et commandes du tiroir ---------------------
//
// Ce que les écrans peuvent lire : `body[data-ecran]` (up, combo, gear, map, wardrobe,
// pause ; absent : tiroir fermé), `body.tiroir` (ouvert), `body.tiroir-plein`.

const ICONES: Record<string, string> = {
  up: '<path d="M12 3l7 7h-4v6H9v-6H5z"/><path d="M6 20h12"/>',
  combo: '<path d="M4 17L17 4l3 0 0 3L7 20z"/><path d="M4 8l4-4M3 13l2-2"/>',
  gear: '<path d="M8 4l-5 4 3 4 2-1v9h8v-9l2 1 3-4-5-4c-1 3-7 3-8 0z"/>',
  map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
  wardrobe: '<path d="M12 9V8c2 0 3-1 3-2.5S13.700 3 12 3 9.500 4 9.500 5.500"/><path d="M12 9l9 7c1 1 .5 2-1 2H4c-1.500 0-2-1-1-2z"/>',
};
const NOMS: [Exclude<Ecran, 'pause'>, string][] = [
  ['up', 'Améliorer'], ['combo', 'Combos'], ['gear', 'Équipement'], ['map', 'Carte'], ['wardrobe', 'Vestiaire'],
];
const trait = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${d}</svg>`;

export interface EtatCoque {
  /** Barre visible (en service : pas au titre ni sur les écrans de récap). */
  barre: boolean;
  ecran: Ecran | null;
  /** Entrées déjà présentées par Gaspard. */
  ouvertes: Record<Exclude<Ecran, 'pause'>, boolean>;
  pastilles: Record<Exclude<Ecran, 'pause'>, boolean>;
}

export interface CoqueHooks {
  /** Toucher une entrée de la barre (l'active : referme). */
  aller(e: Exclude<Ecran, 'pause'>): void;
  fermer(): void;
  /** La hauteur du tiroir a changé. */
  taille(): void;
}

export class Coque {
  plein = false;
  private nav = document.createElement('nav');
  private tete = document.createElement('div');
  private vu = '';

  constructor(private hooks: CoqueHooks) {
    this.nav.id = 'telNav';
    this.nav.setAttribute('aria-label', 'Écrans');
    this.nav.hidden = true;
    this.nav.innerHTML = NOMS.map(([id, nom]) => `<button type="button" data-nav="${id}">${trait(ICONES[id])}<span>${nom}</span><i class="pastille" hidden>!</i></button>`).join('');
    this.tete.id = 'telTiroir';
    this.tete.hidden = true;
    this.tete.innerHTML =
      '<div class="tt-poignee" aria-hidden="true"><i></i></div>' +
      `<div class="tt-boutons"><button type="button" class="tt-taille">${trait('<path class="haut" d="M6 15l6-6 6 6"/><path class="bas" d="M6 9l6 6 6-6"/><path class="large" d="M15 6l-6 6 6 6"/><path class="etroit" d="M9 6l6 6-6 6"/>')}</button>` +
      `<button type="button" class="tt-fermer" aria-label="Fermer le panneau">${trait('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>`;
    document.body.append(this.tete, this.nav);
    this.nav.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-nav]');
      if (b) hooks.aller(b.dataset.nav as Exclude<Ecran, 'pause'>);
    });
    this.tete.querySelector('.tt-taille')!.addEventListener('click', () => this.agrandir(!this.plein));
    this.tete.querySelector('.tt-fermer')!.addEventListener('click', () => hooks.fermer());
    this.glisser();
  }

  agrandir(plein: boolean): void {
    this.plein = plein;
    document.body.classList.toggle('tiroir-plein', plein);
    this.tete.querySelector('.tt-taille')!.setAttribute('aria-label', plein ? 'Réduire le panneau' : 'Agrandir le panneau');
    this.hooks.taille();
  }

  /** Poignée et rangée du haut : vers le haut agrandit, vers le bas réduit puis ferme. */
  private glisser(): void {
    let y0: number | null = null;
    let id = -1;
    // Écouté sur la fenêtre : la rangée du haut appartient à l'écran ouvert, sous la poignée.
    window.addEventListener('pointerdown', (e) => {
      y0 = null;
      if (this.tete.hidden || !estTel() || !enPortrait()) return;
      const r = this.tete.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) return;
      y0 = e.clientY;
      id = e.pointerId;
    }, { capture: true, passive: true });
    const fin = (e: PointerEvent) => {
      if (y0 === null || e.pointerId !== id) return;
      const dy = e.clientY - y0;
      y0 = null;
      if (dy < -40 && !this.plein) this.agrandir(true);
      else if (dy > 40) {
        if (this.plein && document.body.dataset.ecran !== 'pause') this.agrandir(false);
        else this.hooks.fermer();
      }
    };
    window.addEventListener('pointerup', fin, { capture: true, passive: true });
    window.addEventListener('pointermove', (e) => {
      // Le défilement peut reprendre la main avant le lâcher : on juge dès le seuil.
      if (y0 !== null && Math.abs(e.clientY - y0) > 56) fin(e);
    }, { capture: true, passive: true });
  }

  /** Appelé à chaque image : ne touche au DOM que si quelque chose a changé. */
  sync(e: EtatCoque): void {
    const tel = estTel();
    const sig = `${tel}|${e.barre}|${e.ecran}|${NOMS.map(([id]) => `${+e.ouvertes[id]}${+e.pastilles[id]}`).join('')}`;
    if (sig === this.vu) return;
    this.vu = sig;
    const ecran = tel ? e.ecran : null;
    if (ecran) document.body.dataset.ecran = ecran;
    else delete document.body.dataset.ecran;
    document.body.classList.toggle('tiroir', !!ecran);
    document.body.classList.toggle('tel-barre', tel && e.barre);
    this.nav.hidden = !(tel && e.barre);
    this.tete.hidden = !ecran;
    for (const [id] of NOMS) {
      const b = this.nav.querySelector<HTMLElement>(`[data-nav="${id}"]`)!;
      b.hidden = !e.ouvertes[id];
      const actif = ecran === id;
      b.setAttribute('aria-pressed', String(actif));
      b.querySelector<HTMLElement>('.pastille')!.hidden = !e.pastilles[id] || actif;
    }
    this.hooks.taille();
  }
}

// --- La place libre pour le combat ----------------------------------------------

/** Rectangle en pixels CSS. */
export interface Rect { x0: number; y0: number; x1: number; y1: number }

/** Coin haut droit occupé (bouton posé sur le combat) : rien à partir de `x0`, jusqu'à `y1`. */
export const coin = { x0: Infinity, y1: 0, /** Annonce affichée : la bulle passe dessous. */ annonce: null as DOMRect | null };

/** Rectangle retenu par la caméra : les chiffres et les bulles y restent. */
export const libre: Rect = { x0: 0, y0: 0, x1: window.innerWidth, y1: window.innerHeight };

const boite = (sel: string): DOMRect | null => {
  const el = document.querySelector<HTMLElement>(sel);
  const r = el?.getBoundingClientRect();
  return r && r.width > 0 && r.height > 0 ? r : null;
};

/**
 * Mesure ce qui est posé sur le combat (à appeler quelques fois par seconde, pas à chaque
 * image). Rend les places possibles : au-dessus du bloc héros et, en paysage, à sa droite.
 * `null` : rien à changer (ordinateur, ou tiroir en plein : le combat n'est plus visible).
 */
export function mesurer(): Rect[] | null {
  const c = document.body.classList;
  if (!c.contains('tel') || c.contains('tiroir-plein')) return null;
  const W = window.innerWidth;
  const H = window.innerHeight;
  const portrait = c.contains('tel-p');
  // La barre du caïd est sous la ligne du haut, ou en bas à droite en paysage.
  let haut = boite('#hud .ticket')?.bottom ?? 0;
  const caid = boite('#hud .bossbar');
  const caidBas = caid && caid.top > H / 2 ? caid.top - 4 : null;
  if (caid && caidBas === null) haut = Math.max(haut, caid.bottom);
  const tiroir = boite('#telTiroir');
  const nav = boite('#telNav');
  const droite = !portrait ? (tiroir?.left ?? nav?.left ?? W) : W;
  const bas = portrait ? (tiroir?.top ?? nav?.top ?? H) : H;
  let blocHaut = bas;
  let blocDroite = 0;
  for (const s of ['#hud .heropanel', '#abilities', '#irisAbilities', '#trio']) {
    const r = boite(s);
    if (!r) continue;
    blocHaut = Math.min(blocHaut, r.top - 6);
    blocDroite = Math.max(blocDroite, r.right + 8);
  }
  // À trois, « Avancer » est en haut à droite : les bulles l'évitent.
  const avance = c.contains('a-trois') ? boite('#hud #advanceBtn') : null;
  coin.x0 = avance?.left ?? Infinity;
  coin.y1 = avance?.bottom ?? 0;
  coin.annonce = c.contains('a-trois') ? boite('#hud .toast') : null;
  document.body.style.setProperty('--bloc-haut', `${Math.round(H - blocHaut)}px`);
  const places: Rect[] = [{ x0: 0, y0: haut, x1: droite, y1: Math.max(haut + 60, Math.min(blocHaut, caidBas ?? H)) }];
  if (!portrait && blocDroite && droite - blocDroite > 200) places.push({ x0: blocDroite, y0: haut, x1: droite, y1: caidBas ?? bas });
  return places;
}

/**
 * Ordinateur, à trois : ce que laissent le panneau de droite, le bloc et le haut de l'écran
 * (au-dessus du bloc, ou à sa droite). `null` : rien à réserver.
 */
export function mesurerBureau(): Rect[] | null {
  const c = document.body.classList;
  if (c.contains('tel') || !c.contains('a-trois')) return null;
  const W = window.innerWidth;
  const H = window.innerHeight;
  let haut = 0;
  for (const s of ['#hud .bossbar', '#hud .ticket']) haut = Math.max(haut, boite(s)?.bottom ?? 0);
  const droite = boite('#shop')?.left ?? W;
  const bloc = boite('#trio');
  if (!bloc) return [{ x0: 0, y0: haut, x1: droite, y1: H }];
  const places: Rect[] = [{ x0: 0, y0: haut, x1: droite, y1: bloc.top - 4 }];
  if (droite - bloc.right > 300) places.push({ x0: bloc.right + 4, y0: haut, x1: droite, y1: H });
  return places;
}

// --- Raccourcis : achat éclair et objet à équiper -------------------------------

export class Raccourcis {
  private boite = document.createElement('div');
  private eclair = document.createElement('button');
  private objet = document.createElement('button');
  private vu = '';
  private fin = 0;
  private idObjet = 0;

  constructor(acheter: () => void, private equiper: (id: number) => void) {
    this.boite.className = 'tel-raccourcis';
    for (const [b, cls] of [[this.objet, 'rc-objet'], [this.eclair, 'rc-eclair']] as const) {
      b.type = 'button';
      b.className = cls;
      b.hidden = true;
      this.boite.append(b);
    }
    document.body.append(this.boite);
    this.eclair.addEventListener('click', () => acheter());
    this.objet.addEventListener('click', () => {
      this.equiper(this.idObjet);
      this.objet.hidden = true;
    });
  }

  /** La meilleure amélioration abordable, ou rien. */
  achat(a: { nom: string; prix: string } | null): void {
    const sig = a ? `${a.nom}|${a.prix}` : '';
    if (sig === this.vu) return;
    this.vu = sig;
    this.eclair.hidden = !a;
    if (!a) return;
    this.eclair.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M13 2L4 14h6l-1 8 9-12h-6z"/></svg><b></b><em></em>';
    this.eclair.querySelector('b')!.textContent = a.nom;
    this.eclair.querySelector('em')!.textContent = a.prix;
    this.eclair.setAttribute('aria-label', `Acheter : ${a.nom}, ${a.prix} pièces`);
  }

  /** Un objet meilleur que celui porté vient de tomber. */
  proposer(id: number, nom: string, gain: string): void {
    this.idObjet = id;
    this.objet.innerHTML = '<b></b><em></em>';
    this.objet.querySelector('b')!.textContent = `${nom} ${gain}`;
    this.objet.querySelector('em')!.textContent = 'Équiper';
    this.objet.hidden = false;
    this.fin = performance.now() + 9000;
  }

  /** Retire la proposition périmée (temps écoulé, objet vendu ou déjà porté). */
  trier(valable: (id: number) => boolean): void {
    if (!this.objet.hidden && (performance.now() > this.fin || !valable(this.idObjet))) this.objet.hidden = true;
  }
}

/** Consignes qui changent d'endroit sur téléphone. */
const CONSIGNES: Record<string, string> = {
  vitesse: 'Ouvre la Pause (en haut à droite) : « Vitesse du combat », ×2.',
  irisCapacites: 'Ses capacités sont en violet, sous les miennes. « Auto » vaut pour nous deux.',
};

/** Consigne d'une présentation de Gaspard : sans les touches du clavier sur téléphone. */
export function consigne(id: string, texte: string): string {
  if (!estTel()) return texte;
  return CONSIGNES[id] ?? texte.replace(/ \((?:touches? [^)]*|[A-Z](?:, [A-Z])*)\)/g, '');
}
