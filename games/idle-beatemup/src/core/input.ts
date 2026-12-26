// Entrées : clavier, manette (Gamepad API) et navigation des menus.
// Le combat est automatique : les entrées servent aux menus, à la pause et aux capacités.

export type Action =
  | 'pause' | 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'tabPrev' | 'tabNext' | 'advance' | 'mute'
  /** Capacités, dans l'ordre de la barre ; `autoAbility` : lancement automatique. */
  | 'ability1' | 'ability2' | 'ability3' | 'ability4' | 'autoAbility'
  /** Manette seulement : la 4e capacité à trois (stick droit vers le haut). */
  | 'ability5'
  /** Vitesse ×1 / ×2. */
  | 'speed';

// Capacités au clavier : rangée de repos, mêmes lettres en AZERTY et en QWERTY, libres
// (1-6, M, C, E et P sont déjà pris). V : vitesse.
const ABILITY_KEYS: Record<string, Action> = { f: 'ability1', g: 'ability2', h: 'ability3', j: 'ability4', k: 'autoAbility', v: 'speed' };

type Listener = (a: Action) => void;

// Correspondance standard (manette « standard » de la Gamepad API).
const PAD_BUTTONS: Record<number, Action> = {
  0: 'confirm', // A / Croix
  1: 'back', // B / Rond
  2: 'ability2', // X / Carré : Pause café
  6: 'ability1', // LT / L2 : Coup de feu
  7: 'ability3', // RT / R2 : Flambé
  10: 'autoAbility', // L3 (clic du stick gauche) : lancement automatique
  11: 'ability4', // R3 (clic du stick droit) : Service !
  3: 'advance', // Y / Triangle : Avancer / Farmer
  4: 'tabPrev', // LB / L1
  5: 'tabNext', // RB / R1
  8: 'mute', // Select / Partage
  9: 'pause', // Start / Options
  12: 'up',
  13: 'down',
  14: 'left',
  15: 'right',
};

export class Input {
  private listeners: Listener[] = [];
  private prevPad = new Map<number, boolean>();
  private hautDroit = false;
  /** L'action en cours vient d'une manette (et non du clavier). */
  manette = false;
  private axisHeld: Action | null = null;
  private axisRepeat = 0;
  /** Stick droit (-1 à 1), relevé par `pollGamepads` : il fait tourner l'aperçu du Vestiaire. */
  readonly stick = { x: 0, y: 0 };

  constructor() {
    window.addEventListener('keydown', (e) => {
      const a = this.keyAction(e);
      if (!a) return;
      // Laisser Entrée/Espace aux boutons focalisés (clic natif).
      if (a === 'confirm' && document.activeElement instanceof HTMLButtonElement) return;
      e.preventDefault();
      this.emit(a);
    });
  }

  on(fn: Listener): void {
    this.listeners.push(fn);
  }

  private emit(a: Action): void {
    for (const fn of this.listeners) fn(a);
  }

  private keyAction(e: KeyboardEvent): Action | null {
    // Saisie d'une sauvegarde : le champ garde ses touches, Échap ferme la pause.
    if (e.target instanceof HTMLTextAreaElement && e.key !== 'Escape') return null;
    // Nom d'un build : de même, mais haut et bas permettent de sortir du champ.
    if (e.target instanceof HTMLInputElement && e.target.type === 'text' && !['Escape', 'ArrowUp', 'ArrowDown'].includes(e.key)) return null;
    if (e.repeat && (e.key === 'Escape' || e.key === 'p' || e.key === 'P')) return null;
    switch (e.key) {
      case 'Escape':
      case 'p':
      case 'P':
        return 'pause';
      case 'ArrowUp':
        return 'up';
      case 'ArrowDown':
        return 'down';
      case 'ArrowLeft':
        return 'left';
      case 'ArrowRight':
        return 'right';
      case 'Enter':
      case ' ':
        return 'confirm';
      case 'Backspace':
        return 'back';
      default: {
        const a = ABILITY_KEYS[e.key.toLowerCase()];
        // Pas pendant la saisie dans une liste, ni avec un raccourci du navigateur.
        if (!a || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLSelectElement) return null;
        return a;
      }
    }
  }

  /** Interroge les manettes ; à appeler à chaque image. */
  pollGamepads(dt: number): void {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let axis: Action | null = null;
    this.stick.x = this.stick.y = 0;
    for (const pad of pads) {
      if (!pad) continue;
      for (const [idx, action] of Object.entries(PAD_BUTTONS)) {
        const i = Number(idx);
        const pressed = !!pad.buttons[i]?.pressed;
        const key = pad.index * 100 + i;
        if (pressed && !this.prevPad.get(key)) {
          this.manette = true;
          this.emit(action);
          this.manette = false;
        }
        this.prevPad.set(key, pressed);
      }
      const dead = (v: number) => (Math.abs(v) > 0.25 ? v : 0);
      this.stick.x += dead(pad.axes[2] ?? 0);
      this.stick.y += dead(pad.axes[3] ?? 0);
      // Impulsion du stick droit vers le haut : une seule fois par poussée.
      const haut = (pad.axes[3] ?? 0) < -0.75;
      if (haut && !this.hautDroit) {
        this.manette = true;
        this.emit('ability5');
        this.manette = false;
      }
      this.hautDroit = haut || (this.hautDroit && (pad.axes[3] ?? 0) < -0.3);
      const x = pad.axes[0] ?? 0;
      const y = pad.axes[1] ?? 0;
      if (y < -0.6) axis = 'up';
      else if (y > 0.6) axis = 'down';
      else if (x < -0.6) axis = 'left';
      else if (x > 0.6) axis = 'right';
    }
    // Stick analogique : première impulsion immédiate puis répétition.
    if (axis !== this.axisHeld) {
      this.axisHeld = axis;
      this.axisRepeat = 0.4;
      if (axis) this.emit(axis);
    } else if (axis) {
      this.axisRepeat -= dt;
      if (this.axisRepeat <= 0) {
        this.axisRepeat = 0.15;
        this.emit(axis);
      }
    }
  }
}

/** Déplace le focus parmi les boutons visibles d'un conteneur (clavier / manette). */
export function moveFocus(container: HTMLElement, dir: 1 | -1): void {
  const items = Array.from(container.querySelectorAll<HTMLElement>('button:not([disabled]), select:not([disabled]), input:not([type=file]), textarea, a[href], [tabindex="0"]')).filter(
    (el) => el.offsetParent !== null,
  );
  if (!items.length) return;
  const i = items.indexOf(document.activeElement as HTMLElement);
  const next = i < 0 ? 0 : (i + dir + items.length) % items.length;
  items[next].focus();
}
