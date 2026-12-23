// Volet « Graphismes » du menu Pause : préréglages, réglages fins, confort, compteur.
// Tout est fait de boutons et de curseurs : souris, tactile, clavier et manette.

import './graphics-panel.css';
import type { Graphics } from '../render/graphics';
import { ECHELLE_MAX, ECHELLE_MIN, type QualityMode, type Reglages } from '../render/graphics-reglages';

type Choix = [valeur: string, libelle: string];

interface Ligne {
  id: string;
  titre: string;
  aide?: string;
  /** Réglage qui coûte cher. */
  lourd?: boolean;
  choix: () => Choix[];
  valeur: () => string;
  poser: (v: string) => void;
}

const PREREGLAGES: Choix[] = [['auto', 'Auto'], ['basse', 'Basse'], ['moyenne', 'Moyenne'], ['haute', 'Haute'], ['ultra', 'Ultra']];
const OUI_NON: Choix[] = [['non', 'Non'], ['oui', 'Oui']];

export class PanneauGraphismes {
  private boutons: { ligne: Ligne; el: HTMLElement }[] = [];
  private info = document.createElement('p');
  private echelle!: HTMLInputElement;
  private echelleOut!: HTMLOutputElement;
  private secousses!: HTMLInputElement;
  private secoussesOut!: HTMLOutputElement;
  private plein: HTMLButtonElement | null = null;

  constructor(
    private g: Graphics,
    private blip: (pitch?: number) => void,
  ) {
    const racine = document.getElementById('gfxPanel')!;
    const bool = (id: 'halo' | 'nettete' | 'etalonnage' | 'vignette' | 'vapeur', titre: string, aide?: string, lourd?: boolean): Ligne => ({
      id,
      titre,
      aide,
      lourd,
      choix: () => OUI_NON,
      valeur: () => (g.effectifs[id] ? 'oui' : 'non'),
      poser: (v) => g.regler({ [id]: v === 'oui' }),
    });

    this.ligne(racine, {
      id: 'quality',
      titre: 'Préréglage',
      aide: 'Auto ajuste la résolution selon la fluidité.',
      choix: () => (g.mode === 'perso' ? [...PREREGLAGES, ['perso', 'Personnalisé']] : PREREGLAGES),
      valeur: () => g.mode,
      poser: (v) => g.setMode(v as QualityMode),
    });
    this.info.className = 'hint gx-info';
    this.info.id = 'qualityInfo';
    racine.appendChild(this.info);

    this.titre(racine, 'Image');
    this.ligne(racine, {
      id: 'aa',
      titre: 'Anticrénelage',
      aide: 'Lisse les contours. FXAA : léger, un peu flou. MSAA : net, plus coûteux au-delà de ×4.',
      choix: () => {
        const c: Choix[] = [['aucun', 'Aucun'], ['fxaa', 'FXAA']];
        for (const n of [2, 4, 8]) if (g.msaaMax >= n) c.push([`msaa${n}`, `MSAA ×${n}`]);
        return c;
      },
      valeur: () => g.effectifs.aa,
      poser: (v) => g.regler({ aa: v as Reglages['aa'] }),
    });
    [this.echelle, this.echelleOut] = this.curseur(racine, 'gfxEchelle', 'Échelle de rendu', ECHELLE_MIN * 100, ECHELLE_MAX * 100, 5,
      'Au-delà de 100 %, l’image est calculée en plus grand puis réduite : le plus beau lissage.', true);
    this.echelle.addEventListener('change', () => g.regler({ echelle: Number(this.echelle.value) / 100 }));
    this.echelle.addEventListener('input', () => (this.echelleOut.textContent = `${this.echelle.value} %`));
    this.ligne(racine, bool('nettete', 'Netteté', 'Ravive les détails, surtout sous 100 % ou avec FXAA.'));
    this.ligne(racine, {
      id: 'aniso',
      titre: 'Filtrage du sol',
      aide: 'Garde le carrelage net au loin.',
      choix: () => [1, 4, 8].filter((n) => n <= g.anisoMax).map((n): Choix => [String(n), n === 1 ? 'Simple' : `×${n}`]),
      valeur: () => String(Math.min(g.effectifs.aniso, g.anisoMax)),
      poser: (v) => g.regler({ aniso: Number(v) as Reglages['aniso'] }),
    });

    this.titre(racine, 'Effets');
    this.ligne(racine, {
      id: 'ombres',
      titre: 'Ombres',
      lourd: true,
      aide: 'Portées : la silhouette des personnages sur le sol (coûteux).',
      choix: () => [['aucune', 'Aucune'], ['douces', 'Douces'], ['portees', 'Portées']],
      valeur: () => g.effectifs.ombres,
      poser: (v) => g.regler({ ombres: v as Reglages['ombres'] }),
    });
    this.ligne(racine, bool('halo', 'Halo lumineux', 'Un léger rayonnement autour des lampes, des flammes et des couleurs vives.', true));
    this.ligne(racine, bool('etalonnage', 'Couleurs soutenues', 'Contraste et saturation un peu relevés.'));
    this.ligne(racine, bool('vignette', 'Vignette', 'Bords de l’écran assombris.'));
    this.ligne(racine, bool('vapeur', 'Vapeur et bulles'));
    this.ligne(racine, {
      id: 'detail',
      titre: 'Détail du décor',
      aide: 'Réduit : modèles plus simples, sans contre-jour, brume ni ombres de contact.',
      choix: () => [['bas', 'Réduit'], ['haut', 'Complet']],
      valeur: () => g.effectifs.detail,
      poser: (v) => g.regler({ detail: v as Reglages['detail'] }),
    });

    this.titre(racine, 'Confort');
    [this.secousses, this.secoussesOut] = this.curseur(racine, 'gfxSecousses', 'Secousses de caméra', 0, 100, 10);
    this.secousses.addEventListener('input', () => g.conforter({ secousses: Number(this.secousses.value) }));
    this.ligne(racine, {
      id: 'limite',
      titre: 'Limite d’images',
      aide: 'Limiter épargne la batterie.',
      choix: () => [['30', '30'], ['60', '60'], ['0', 'Aucune']],
      valeur: () => String(g.confort.limite),
      poser: (v) => g.conforter({ limite: Number(v) as 0 | 30 | 60 }),
    });
    this.ligne(racine, {
      id: 'compteur',
      titre: 'Compteur d’images',
      choix: () => [['aucun', 'Aucun'], ['fps', 'FPS'], ['detail', 'Détaillé']],
      valeur: () => g.confort.compteur,
      poser: (v) => g.conforter({ compteur: v as 'aucun' | 'fps' | 'detail' }),
    });

    const bas = document.createElement('div');
    bas.className = 'p-row gx-bas';
    if (document.fullscreenEnabled) {
      this.plein = this.bouton(bas, 'gfxPlein', () => {
        const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
        p.catch(() => {});
      });
    }
    this.bouton(bas, 'gfxDefaut', () => g.parDefaut()).textContent = 'Réglages par défaut';
    racine.appendChild(bas);
  }

  private bouton(dans: HTMLElement, id: string, action: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ibtn';
    b.id = id;
    b.addEventListener('click', () => {
      this.blip();
      action();
    });
    dans.appendChild(b);
    return b;
  }

  private titre(dans: HTMLElement, texte: string): void {
    const h = document.createElement('h3');
    h.className = 'gx-titre';
    h.textContent = texte;
    dans.appendChild(h);
  }

  private entete(bloc: HTMLElement, id: string, titre: string, lourd?: boolean): HTMLElement {
    const nom = document.createElement('span');
    nom.className = 'gx-nom';
    nom.id = `${id}Label`;
    nom.textContent = titre;
    if (lourd) {
      const em = document.createElement('em');
      em.textContent = 'coûteux';
      nom.appendChild(em);
    }
    bloc.appendChild(nom);
    return nom;
  }

  private aide(bloc: HTMLElement, texte?: string): void {
    if (!texte) return;
    const p = document.createElement('p');
    p.className = 'gx-aide';
    p.textContent = texte;
    bloc.appendChild(p);
  }

  private ligne(dans: HTMLElement, l: Ligne): void {
    const bloc = document.createElement('div');
    bloc.className = 'gx-ligne';
    this.entete(bloc, l.id, l.titre, l.lourd);
    const groupe = document.createElement('div');
    groupe.className = 'seg';
    groupe.id = l.id;
    groupe.setAttribute('role', 'group');
    groupe.setAttribute('aria-labelledby', `${l.id}Label`);
    groupe.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      this.blip();
      l.poser(b.dataset.q!);
      // « Personnalisé » disparaît avec le préréglage : le focus reste dans le groupe.
      if (!document.activeElement || document.activeElement === document.body) b.focus({ preventScroll: true });
    });
    bloc.appendChild(groupe);
    this.aide(bloc, l.aide);
    dans.appendChild(bloc);
    this.boutons.push({ ligne: l, el: groupe });
  }

  private curseur(dans: HTMLElement, id: string, titre: string, min: number, max: number, step: number, aide?: string, lourd?: boolean): [HTMLInputElement, HTMLOutputElement] {
    const bloc = document.createElement('div');
    bloc.className = 'gx-ligne';
    this.entete(bloc, id, titre, lourd);
    const rang = document.createElement('div');
    rang.className = 'gx-curseur';
    const c = document.createElement('input');
    Object.assign(c, { type: 'range', id, min: String(min), max: String(max), step: String(step) });
    c.setAttribute('aria-labelledby', `${id}Label`);
    const o = document.createElement('output');
    rang.append(c, o);
    bloc.appendChild(rang);
    this.aide(bloc, aide);
    dans.appendChild(bloc);
    return [c, o];
  }

  sync(): void {
    for (const { ligne, el } of this.boutons) {
      const choix = ligne.choix();
      // Les boutons sont gardés d'une fois sur l'autre pour ne pas perdre le focus.
      for (const b of [...el.children] as HTMLElement[]) if (!choix.some((c) => c[0] === b.dataset.q)) b.remove();
      for (const [v, libelle] of choix) {
        let b = el.querySelector<HTMLButtonElement>(`[data-q="${v}"]`);
        if (!b) {
          b = document.createElement('button');
          b.type = 'button';
          b.dataset.q = v;
          b.textContent = libelle;
          el.appendChild(b);
        }
        b.setAttribute('aria-pressed', String(v === ligne.valeur()));
      }
    }
    const r = this.g.effectifs;
    const pct = Math.round(r.echelle * 100);
    this.echelle.value = String(pct);
    this.echelleOut.textContent = `${pct} %`;
    this.secousses.value = String(this.g.confort.secousses);
    this.secoussesOut.textContent = `${this.g.confort.secousses} %`;
    if (this.plein) this.plein.textContent = document.fullscreenElement ? 'Quitter le plein écran' : 'Plein écran';
    const w = Math.round(window.innerWidth * this.g.ratio);
    const h = Math.round(window.innerHeight * this.g.ratio);
    this.info.textContent = `Rendu en ${w}×${h}${this.g.mode === 'auto' ? ', ajusté selon la fluidité' : ''}`;
  }
}
